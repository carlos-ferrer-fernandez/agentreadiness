"""Regression tests for bugs found before the December 2026 relaunch."""

import httpx
import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, AsyncSession

from config import Settings
from database import to_async_url
from models import Assessment
from routers import assessments, payments
from services.crawler.crawler import DocumentationCrawler


def _html(links: str) -> str:
    return f"<html><body><main><h1>Docs</h1><p>{'word ' * 100}</p>{links}</main></body></html>"


@pytest.mark.asyncio
async def test_crawler_counts_anchor_links_as_one_page():
    """docs.python-requests.org was reported as 10 pages: one page, 10 anchors."""
    anchors = "".join(f'<a href="/guide/#s{i}">s{i}</a>' for i in range(60))
    pages = {
        "/": _html(anchors + '<a href="/api/">api</a>'),
        "/guide/": _html(""),
        "/api/": _html(""),
    }

    def handler(request: httpx.Request) -> httpx.Response:
        body = pages.get(request.url.path)
        return httpx.Response(200, html=body) if body else httpx.Response(404)

    crawler = DocumentationCrawler("https://docs.example.com/#intro", max_pages=10, delay=0)
    crawler.client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    result = await crawler.crawl()
    await crawler.client.aclose()

    assert sorted(p.url for p in result) == [
        "https://docs.example.com/",
        "https://docs.example.com/api/",
        "https://docs.example.com/guide/",
    ]


def test_no_promo_codes_by_default():
    s = Settings(_env_file=None, promo_free_codes="", promo_discount_codes="")
    for code in ("FREE100", "AGENT2025", "LAUNCH2025", "BETA2025", ""):
        assert not s.is_free_code(code)
        assert not s.is_discount_code(code)


def test_promo_codes_come_from_env(monkeypatch):
    monkeypatch.setenv("PROMO_FREE_CODES", "secret-one, two")
    monkeypatch.setenv("PROMO_DISCOUNT_CODES", "half")
    s = Settings(_env_file=None)
    assert s.is_free_code(" Secret-One ") and s.is_free_code("TWO")
    assert s.is_discount_code("HALF") and not s.is_free_code("HALF")


async def _make_assessment(db_engine) -> str:
    factory = async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as db:
        a = Assessment(
            url="https://docs.example.com", site_name="docs.example.com", score=50, grade="C",
            components={}, rule_results=[], query_count=10, pass_rate=0.5, avg_latency_ms=0,
            page_count=3, top_issues=[], estimated_price_eur=253,
        )
        db.add(a)
        await db.commit()
        return a.id


@pytest.mark.asyncio
async def test_old_public_promo_code_is_rejected(client, db_engine, monkeypatch):
    monkeypatch.setattr(assessments.settings, "promo_free_codes", "")
    monkeypatch.setattr(assessments.settings, "promo_discount_codes", "")
    aid = await _make_assessment(db_engine)
    r = await client.post(
        f"/api/assessments/{aid}/verify-promo", json={"assessment_id": aid, "code": "FREE100"}
    )
    assert r.status_code == 400
    assert (await client.get(f"/api/assessments/{aid}")).json()["has_paid"] is False


@pytest.mark.asyncio
async def test_payment_starts_one_report(client, db_engine, monkeypatch):
    """Reloading the success page used to start another paid LLM run each time."""
    aid = await _make_assessment(db_engine)
    runs = []

    async def fake_pipeline(assessment_id, url):
        runs.append(assessment_id)

    class PaidSession:
        payment_status = "paid"
        metadata = {"assessment_id": aid}
        amount_total = 25300
        currency = "eur"

    monkeypatch.setattr(payments, "_run_report_pipeline", fake_pipeline)
    monkeypatch.setattr(payments.stripe, "api_key", "sk_test_dummy")
    monkeypatch.setattr(payments.stripe.checkout.Session, "retrieve", lambda _id: PaidSession)

    for _ in range(3):
        r = await client.get("/api/payments/verify", params={"session_id": "cs_test_1"})
        assert r.status_code == 200 and r.json()["paid"] is True
    assert runs == [aid]


@pytest.mark.asyncio
async def test_health_reports_storage(client):
    services = (await client.get("/api/health")).json()["services"]
    assert services["database"] == "up"
    assert services["database_storage"] in ("persistent", "temporary")


@pytest.mark.parametrize("given, expected", [
    ("postgres://u:p@host/db", "postgresql+asyncpg://u:p@host/db"),
    ("postgresql://u:p@host/db", "postgresql+asyncpg://u:p@host/db"),
    ("postgresql://u:p@host/db?sslmode=require", "postgresql+asyncpg://u:p@host/db?ssl=require"),
    ("postgresql+asyncpg://u:p@host/db", "postgresql+asyncpg://u:p@host/db"),
    ("sqlite+aiosqlite:///./x.db", "sqlite+aiosqlite:///./x.db"),
])
def test_provider_database_urls_work(given, expected):
    assert to_async_url(given) == expected
