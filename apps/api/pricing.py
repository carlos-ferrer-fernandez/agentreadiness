"""
Flat pricing for documentation audit report.

One price for everyone: €253 ($299 USD). No tiers, no complexity.
One-time payment. No subscription. No recurring fees.

The $299 report includes:
- Per-page findings with before/after fix examples
- AI agent simulation (5 questions answered using the docs)
- 3 fully rewritten pages, copy-paste ready
- Week-by-week remediation roadmap
- Executive summary + priority matrix
"""

from config import get_settings


def calculate_report_price(page_count: int) -> int:
    """
    Return the flat price in EUR.

    We keep page_count as a parameter for API compatibility,
    but the price is always the same: €253 ($299 USD).
    """
    return 253  # €253 (~$299 USD)


def get_price_breakdown(page_count: int) -> dict:
    """Return a price breakdown for API responses.

    Note: We intentionally don't expose cost structure or margin.
    The customer sees page count and final price — that's it.
    """
    price = calculate_report_price(page_count)

    return {
        "page_count": page_count,
        "price_eur": price,
    }
