"""
Payments Router

Stripe integration for handling payments.
After successful payment, triggers the audit report pipeline
to generate a deep, LLM-powered audit report with per-page findings,
before/after examples, and a priority matrix.
"""

from fastapi import APIRouter, HTTPException, Request, Header, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
import stripe
import logging
from datetime import datetime, timezone

from database import get_db, async_session_factory
from models import Assessment
from config import get_settings
from auth import get_optional_user

logger = logging.getLogger(__name__)
router = APIRouter()

settings = get_settings()
stripe.api_key = settings.stripe_secret_key


class CreateCheckoutRequest(BaseModel):
    assessment_id: str
    success_url: str
    cancel_url: str


async def _claim_payment(db: AsyncSession, assessment_id: str, session_id: str) -> bool:
    """Mark an assessment as paid. Returns True only for the first caller.

    Stripe's webhook and the customer's return page both report the same payment.
    The conditional UPDATE lets exactly one of them start the report.
    """
    result = await db.execute(
        update(Assessment)
        .where(Assessment.id == assessment_id, Assessment.has_paid.is_not(True))
        .values(
            has_paid=True,
            paid_plan="audit_report",
            stripe_session_id=session_id,
            optimization_status="queued",
        )
    )
    await db.commit()  # Commit BEFORE the background task starts
    return result.rowcount == 1


@router.post("/create-checkout")
async def create_checkout_session(
    request: CreateCheckoutRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Create a Stripe checkout session with dynamic pricing.
    The price is determined by the assessment's page_count (stored at scan time).
    """
    if not stripe.api_key or stripe.api_key == "":
        logger.error("STRIPE_SECRET_KEY is not set!")
        raise HTTPException(
            status_code=503,
            detail="Payment system not configured. Please set STRIPE_SECRET_KEY in Render environment variables."
        )

    # Look up the assessment to get the calculated price
    result = await db.execute(
        select(Assessment).where(Assessment.id == request.assessment_id)
    )
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    if assessment.has_paid:
        raise HTTPException(status_code=400, detail="Already purchased")

    # Allow overriding price via env var for testing (e.g. STRIPE_TEST_PRICE_EUR=0.50)
    import os
    test_price = os.getenv("STRIPE_TEST_PRICE_EUR")
    if test_price:
        price_eur = float(test_price)
    else:
        price_eur = assessment.estimated_price_eur or 84
    amount_cents = int(price_eur * 100)  # Stripe requires integer cents

    if amount_cents < 50:
        raise HTTPException(status_code=400, detail=f"Price €{price_eur:.2f} is below Stripe minimum (€0.50)")

    logger.info(f"Creating checkout: assessment={request.assessment_id}, price=€{price_eur}, cents={amount_cents}")

    try:
        checkout_session = stripe.checkout.Session.create(
            line_items=[{
                "price_data": {
                    "currency": "eur",
                    "product_data": {
                        "name": "Full Audit Report",
                        "description": (
                            f"Deep agent-readiness audit for {assessment.site_name} "
                            f"({assessment.page_count} pages) — per-page findings, "
                            f"before/after fixes, priority matrix"
                        ),
                    },
                    "unit_amount": amount_cents,
                },
                "quantity": 1,
            }],
            mode="payment",
            allow_promotion_codes=True,
            success_url=request.success_url + "?session_id={CHECKOUT_SESSION_ID}",
            cancel_url=request.cancel_url,
            metadata={
                "assessment_id": request.assessment_id,
                "page_count": str(assessment.page_count),
                "price_eur": str(price_eur),
            },
        )

        logger.info(f"Checkout created: {checkout_session.id}")
        return {"session_id": checkout_session.id, "url": checkout_session.url}

    except stripe.error.StripeError as e:
        logger.error(f"Stripe error creating checkout: {e}")
        raise HTTPException(status_code=400, detail=f"Stripe error: {str(e)}")
    except Exception as e:
        logger.error(f"Unexpected error creating checkout: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Checkout error: {str(e)}")


@router.get("/verify")
async def verify_payment(
    session_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """Verify a payment was successful and kick off documentation optimization."""
    if not stripe.api_key:
        raise HTTPException(status_code=503, detail="Stripe is not configured")

    try:
        session = stripe.checkout.Session.retrieve(session_id)

        if session.payment_status == "paid":
            assessment_id = session.metadata.get("assessment_id")

            if assessment_id:
                result = await db.execute(
                    select(Assessment).where(Assessment.id == assessment_id)
                )
                assessment = result.scalar_one_or_none()
                if assessment:
                    if await _claim_payment(db, assessment_id, session_id):
                        logger.info(f"Payment verified for {assessment_id}, triggering report generation")
                        background_tasks.add_task(
                            _run_report_pipeline,
                            assessment_id,
                            assessment.url,
                        )
                else:
                    logger.error(f"Assessment {assessment_id} not found during payment verify")

            return {
                "paid": True,
                "amount": session.amount_total,
                "currency": session.currency,
                "assessment_id": assessment_id,
                "optimization_status": "queued",
            }

        logger.warning(f"Payment not yet paid for session {session_id}: {session.payment_status}")
        return {"paid": False, "status": session.payment_status}

    except stripe.error.StripeError as e:
        logger.error(f"Stripe error: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    stripe_signature: Optional[str] = Header(None, alias="Stripe-Signature"),
    db: AsyncSession = Depends(get_db),
):
    """Handle Stripe webhooks."""
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=503, detail="Webhook secret not configured")

    payload = await request.body()

    try:
        event = stripe.Webhook.construct_event(
            payload, stripe_signature, settings.stripe_webhook_secret
        )
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        assessment_id = session.get("metadata", {}).get("assessment_id")

        if assessment_id:
            result = await db.execute(
                select(Assessment).where(Assessment.id == assessment_id)
            )
            assessment = result.scalar_one_or_none()
            if assessment and await _claim_payment(db, assessment_id, session.get("id")):
                background_tasks.add_task(
                    _run_report_pipeline,
                    assessment_id,
                    assessment.url,
                )
                logger.info(f"Report generation queued for assessment {assessment_id}")

    elif event["type"] == "payment_intent.payment_failed":
        payment_intent = event["data"]["object"]
        logger.warning(f"Payment failed: {payment_intent.get('id')}")

    return JSONResponse(content={"status": "success"})


@router.get("/config")
async def get_stripe_config():
    """Get Stripe publishable key for frontend + diagnostic info."""
    return {
        "publishable_key": settings.stripe_publishable_key or None,
        "stripe_configured": bool(settings.stripe_secret_key),
        "webhook_configured": bool(settings.stripe_webhook_secret),
    }


async def _run_report_pipeline(assessment_id: str, url: str):
    """
    Run the full audit report pipeline in background.

    Re-crawls the site (up to 20 pages for paid tier), then uses GPT-4o-mini
    to produce per-page, per-rule findings with before/after fix examples.
    Stores the report as JSON in the assessment's report_data column.
    """
    import os
    import asyncio
    from services.crawler.crawler import DocumentationCrawler
    from services.evaluator.rule_analyzer import AgentReadinessAnalyzer
    from services.report_generator import generate_audit_report

    logger.info(f"=== REPORT PIPELINE STARTED for {assessment_id} ===")
    logger.info(f"URL to analyze: {url}")

    async with async_session_factory() as db:
        try:
            result = await db.execute(
                select(Assessment).where(Assessment.id == assessment_id)
            )
            assessment = result.scalar_one_or_none()
            if not assessment:
                logger.error(f"Assessment {assessment_id} not found")
                return

            assessment.optimization_status = "running"
            assessment.optimization_started_at = datetime.now(timezone.utc)
            await db.commit()

            async def progress_callback(stage: str, progress: float):
                """Update DB with real-time progress so frontend can poll."""
                try:
                    async with async_session_factory() as progress_db:
                        r = await progress_db.execute(
                            select(Assessment).where(Assessment.id == assessment_id)
                        )
                        a = r.scalar_one_or_none()
                        if a:
                            a.optimization_progress = progress
                            a.optimization_stage = stage
                            await progress_db.commit()
                except Exception:
                    pass  # Progress updates are best-effort

            # Step 1: Re-crawl with higher page limit for paid tier
            await progress_callback("Crawling documentation (paid tier)...", 0.02)
            async with DocumentationCrawler(
                start_url=url,
                max_pages=20,
                delay=0.3,
            ) as crawler:
                pages = await asyncio.wait_for(crawler.crawl(), timeout=120)

            if not pages:
                raise Exception("Could not crawl the documentation URL")

            # Step 2: Re-run the analyzer on expanded page set
            await progress_callback("Running rule analysis...", 0.08)
            analyzer = AgentReadinessAnalyzer()
            analysis = analyzer.analyze(pages)
            rule_results = [r.to_dict() for r in analysis.rule_results]

            # Step 3: Generate the deep audit report (LLM-powered)
            report = await asyncio.wait_for(
                generate_audit_report(
                    rule_results=rule_results,
                    pages=pages,
                    site_name=assessment.site_name,
                    site_url=url,
                    overall_score=analysis.overall_score,
                    grade=analysis.grade,
                    progress_callback=progress_callback,
                ),
                timeout=480,  # 8 minutes max for LLM calls
            )

            report_dict = report.to_dict()

            # Step 4: Store report and update assessment
            result = await db.execute(
                select(Assessment).where(Assessment.id == assessment_id)
            )
            assessment = result.scalar_one_or_none()
            if assessment:
                assessment.optimization_status = "complete"
                assessment.optimization_progress = 1.0
                assessment.optimization_stage = "complete"
                assessment.report_data = report_dict
                assessment.optimization_metadata = {
                    "pages_analyzed": report.pages_analyzed,
                    "rules_evaluated": report.rules_evaluated,
                    "priority_items": len(report.priority_matrix),
                    "total_findings": sum(
                        len(rr.page_findings) for rr in report.rule_reports
                    ),
                }
                assessment.optimization_completed_at = datetime.now(timezone.utc)
                # Update scores from expanded crawl
                assessment.score = analysis.overall_score
                assessment.grade = analysis.grade
                assessment.rule_results = rule_results
                assessment.page_count = len(pages)
                await db.commit()

            logger.info(
                f"=== REPORT COMPLETE for {assessment_id}: "
                f"{len(pages)} pages, {len(report.rule_reports)} rules ==="
            )

        except Exception as e:
            logger.error(f"=== REPORT FAILED for {assessment_id}: {e} ===", exc_info=True)
            try:
                result = await db.execute(
                    select(Assessment).where(Assessment.id == assessment_id)
                )
                assessment = result.scalar_one_or_none()
                if assessment:
                    assessment.optimization_status = "failed"
                    assessment.optimization_error = str(e)[:500]
                    await db.commit()
            except Exception:
                logger.error(f"Failed to update error status for {assessment_id}")


# Keep old name as alias for backward compat (promo code handler references it)
_run_optimization_pipeline = _run_report_pipeline
