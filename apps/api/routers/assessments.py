"""
Assessments Router

Public endpoints for the documentation audit flow (no auth required).
Evaluates documentation against 10 agent-readiness audit rules that determine
whether AI agents (Claude, OpenAI, Cursor, etc.) can effectively use the docs.
"""

import asyncio

from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, HttpUrl
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import io
import os
import logging

from database import get_db
from models import Assessment
from config import get_settings
from pricing import calculate_report_price

router = APIRouter()
settings = get_settings()
logger = logging.getLogger(__name__)


class AssessmentRequest(BaseModel):
    url: HttpUrl
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None


class AssessmentResponse(BaseModel):
    id: str
    url: str
    site_name: str
    score: int
    grade: str
    components: dict
    rule_results: list[dict]  # Per-rule breakdown (10 audit rules)
    query_count: int
    pass_rate: float
    avg_latency_ms: int
    page_count: int
    top_issues: list[dict]
    estimated_price_eur: int
    has_paid: bool
    audit_version: int = 1
    optimization_status: Optional[str] = None
    optimization_progress: float = 0.0
    optimization_stage: Optional[str] = None
    optimization_metadata: Optional[dict] = None
    report_data: Optional[dict] = None  # Full audit report (paid only)
    crawl_warning: Optional[str] = None  # JS-rendered site warning
    created_at: str

    model_config = {"from_attributes": True}


class PromoCodeRequest(BaseModel):
    assessment_id: str
    code: str


@router.post("/analyze", response_model=AssessmentResponse)
async def run_assessment(
    request: AssessmentRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """
    Run a documentation audit on a URL.

    Crawls the site and evaluates it against 10 agent-readiness audit rules.
    Returns per-rule scores with evidence, recommendations, and an overall grade.
    """
    from services.crawler.crawler import DocumentationCrawler
    from services.evaluator.rule_analyzer import AgentReadinessAnalyzer
    from urllib.parse import urlparse

    url = str(request.url)
    parsed = urlparse(url)
    site_name = parsed.netloc.replace("www.", "")

    try:
        # Step 1: Crawl (limited to 10 pages for free assessment, 60s hard timeout)
        try:
            async with DocumentationCrawler(
                start_url=url,
                max_pages=10,
                delay=0.1,
            ) as crawler:
                pages = await asyncio.wait_for(crawler.crawl(), timeout=60)
        except asyncio.TimeoutError:
            raise HTTPException(
                status_code=408,
                detail="Crawl timed out. Try a more specific URL (e.g. https://docs.stripe.com/payments instead of https://docs.stripe.com/).",
            )

        if not pages:
            raise HTTPException(
                status_code=400,
                detail="Could not crawl the provided URL. Please check the URL and try again.",
            )

        # Capture crawl warning (JS-rendered site detection)
        crawl_warning = crawler.stats.warning

        # Step 2: Analyze against 10 agent-readiness audit rules
        analyzer = AgentReadinessAnalyzer()
        analysis = analyzer.analyze(pages)

        # Step 3: Calculate dynamic price based on doc size
        report_price = calculate_report_price(len(pages))

        # Step 4: Compute pass rate (GREEN rules / total rules)
        rules_passing = sum(1 for r in analysis.rule_results if r.status_color == 'GREEN')
        pass_rate = rules_passing / len(analysis.rule_results) if analysis.rule_results else 0.0

        # Step 5: Persist assessment
        assessment = Assessment(
            url=url,
            site_name=site_name,
            email=request.email,
            full_name=request.full_name,
            role=request.role,
            score=analysis.overall_score,
            grade=analysis.grade,
            components=analysis.components,
            rule_results=[r.to_dict() for r in analysis.rule_results],
            query_count=len(analysis.rule_results),  # 10 audit rules
            pass_rate=pass_rate,
            avg_latency_ms=0,
            page_count=len(pages),
            top_issues=analysis.top_issues,
            estimated_price_eur=report_price,
            audit_version=2,
        )
        db.add(assessment)
        await db.flush()
        await db.refresh(assessment)

        logger.info(
            f"New lead: {request.email} | {request.full_name or 'N/A'} | "
            f"{request.role or 'N/A'} | {site_name} | score={analysis.overall_score}"
        )

        response = _build_response(assessment)
        response.crawl_warning = crawl_warning
        return response

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Assessment failed for {url}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Assessment failed: {str(e)}")


@router.get("/{assessment_id}", response_model=AssessmentResponse)
async def get_assessment(assessment_id: str, db: AsyncSession = Depends(get_db)):
    """Retrieve a previously completed assessment."""
    result = await db.execute(select(Assessment).where(Assessment.id == assessment_id))
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    return _build_response(assessment)


@router.post("/{assessment_id}/verify-promo")
async def verify_promo_code(
    assessment_id: str,
    request: PromoCodeRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """Verify a promo code and reduce price to €1 for testing.

    Instead of bypassing Stripe, promo codes set the price to €1
    so the full payment + optimization pipeline is always tested.
    """
    result = await db.execute(select(Assessment).where(Assessment.id == assessment_id))
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    FREE_CODES = {"FREE100"}
    DISCOUNT_CODES = {"AGENT2025", "LAUNCH2025", "BETA2025"}
    code = request.code.upper()

    if code not in FREE_CODES and code not in DISCOUNT_CODES:
        raise HTTPException(status_code=400, detail="Invalid promo code")

    if code in FREE_CODES:
        # 100% off — bypass Stripe entirely, trigger report generation now
        from datetime import datetime, timezone
        assessment.has_paid = True
        assessment.paid_plan = "promo_free"
        assessment.optimization_status = "queued"
        assessment.estimated_price_eur = 0
        await db.commit()

        from routers.payments import _run_report_pipeline
        background_tasks.add_task(_run_report_pipeline, assessment_id, assessment.url)

        return {
            "success": True,
            "free": True,
            "discounted_price_eur": 0,
            "message": "100% promo applied! Generating your full audit report now...",
        }

    # Discount code — reduce to €1, user still goes through Stripe
    assessment.estimated_price_eur = 1
    assessment.paid_plan = "promo"
    await db.flush()

    return {
        "success": True,
        "free": False,
        "discounted_price_eur": 1,
        "message": "Promo code applied! Price reduced to €1. Proceed to checkout.",
    }


@router.get("/{assessment_id}/optimization-status")
async def get_optimization_status(assessment_id: str, db: AsyncSession = Depends(get_db)):
    """Poll optimization progress."""
    result = await db.execute(select(Assessment).where(Assessment.id == assessment_id))
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    if not assessment.has_paid:
        raise HTTPException(status_code=403, detail="Payment required")

    return {
        "status": assessment.optimization_status or "pending",
        "progress": assessment.optimization_progress,
        "stage": assessment.optimization_stage,
        "metadata": assessment.optimization_metadata,
        "error": assessment.optimization_error,
    }


@router.post("/{assessment_id}/retry-optimization")
async def retry_optimization(
    assessment_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """Retry a failed optimization. Only works if status is 'failed'."""
    result = await db.execute(select(Assessment).where(Assessment.id == assessment_id))
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    if not assessment.has_paid:
        raise HTTPException(status_code=403, detail="Payment required")

    if assessment.optimization_status not in ("failed", None):
        raise HTTPException(status_code=400, detail=f"Cannot retry: status is '{assessment.optimization_status}'")

    # Reset status and queue retry
    assessment.optimization_status = "queued"
    assessment.optimization_progress = 0
    assessment.optimization_stage = "queued"
    assessment.optimization_error = None
    await db.commit()

    from routers.payments import _run_report_pipeline
    background_tasks.add_task(
        _run_report_pipeline,
        assessment_id,
        assessment.url,
    )

    logger.info(f"Retrying report generation for {assessment_id}")
    return {"status": "queued", "message": "Report generation retry started"}


@router.get("/{assessment_id}/download")
async def download_optimized_docs(assessment_id: str, db: AsyncSession = Depends(get_db)):
    """Download the optimized documentation ZIP.

    Regenerates the ZIP on-the-fly from DB-stored content so downloads
    survive Render's ephemeral filesystem (redeploys wipe disk).
    """
    result = await db.execute(select(Assessment).where(Assessment.id == assessment_id))
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    if not assessment.has_paid:
        raise HTTPException(status_code=403, detail="Payment required")

    if assessment.optimization_status != "complete":
        raise HTTPException(status_code=400, detail="Optimization not yet complete")

    # Prefer DB-stored docs (survives redeploys); fall back to file path
    if assessment.optimization_docs:
        try:
            import json as _json
            from services.optimizer.document_optimizer import DocumentationOptimizer, OptimizedDoc

            # SQLite TEXT column may store JSON as string; parse if needed
            raw_docs = assessment.optimization_docs
            if isinstance(raw_docs, str):
                raw_docs = _json.loads(raw_docs)

            docs = [
                OptimizedDoc(
                    original_url=d["original_url"],
                    title=d["title"],
                    optimized_content=d["optimized_content"],
                    improvements=d["improvements"],
                    file_name=d["file_name"],
                )
                for d in raw_docs
            ]
            metadata = assessment.optimization_metadata or {}
            if isinstance(metadata, str):
                metadata = _json.loads(metadata)

            optimizer = DocumentationOptimizer()
            zip_path = await optimizer.create_zip_package(docs, metadata)

            filename = f"{assessment.site_name}-optimized-docs.zip"

            # Stream the zip and clean up the temp file after
            def iter_zip():
                with open(zip_path, "rb") as f:
                    yield from iter(lambda: f.read(8192), b"")
                os.unlink(zip_path)

            return StreamingResponse(
                iter_zip(),
                media_type="application/zip",
                headers={"Content-Disposition": f'attachment; filename="{filename}"'},
            )
        except Exception as e:
            import logging
            logging.getLogger(__name__).error(f"ZIP generation failed for {assessment_id}: {e}", exc_info=True)
            raise HTTPException(status_code=500, detail=f"Failed to generate ZIP: {str(e)[:200]}")

    # Legacy fallback: try file path (only works if no redeploy since optimization)
    zip_path = assessment.optimization_zip_path
    if not zip_path or not os.path.exists(zip_path):
        raise HTTPException(status_code=404, detail="Optimized docs file not found. This assessment was completed before a server update. Please contact support.")

    filename = f"{assessment.site_name}-optimized-docs.zip"
    return FileResponse(
        zip_path,
        media_type="application/zip",
        filename=filename,
    )


def _build_response(assessment: Assessment) -> AssessmentResponse:
    """Build a consistent AssessmentResponse from an Assessment model."""
    # Only include report data for paid users with a completed report
    report_data = None
    if assessment.has_paid and assessment.optimization_status == "complete":
        raw = getattr(assessment, 'report_data', None)
        if raw:
            import json as _json
            if isinstance(raw, str):
                try:
                    report_data = _json.loads(raw)
                except (ValueError, TypeError):
                    report_data = None
            else:
                report_data = raw

    return AssessmentResponse(
        id=assessment.id,
        url=assessment.url,
        site_name=assessment.site_name,
        score=assessment.score,
        grade=assessment.grade,
        components=assessment.components,
        rule_results=assessment.rule_results or [],
        query_count=assessment.query_count,
        pass_rate=assessment.pass_rate,
        avg_latency_ms=assessment.avg_latency_ms,
        page_count=assessment.page_count,
        top_issues=assessment.top_issues,
        estimated_price_eur=assessment.estimated_price_eur,
        has_paid=assessment.has_paid,
        audit_version=getattr(assessment, 'audit_version', 1) or 1,
        optimization_status=assessment.optimization_status,
        optimization_progress=assessment.optimization_progress,
        optimization_stage=assessment.optimization_stage,
        optimization_metadata=assessment.optimization_metadata,
        report_data=report_data,
        created_at=assessment.created_at.isoformat(),
    )
