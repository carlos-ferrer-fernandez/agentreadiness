"""
Application configuration using pydantic-settings.

Loads from environment variables with sensible defaults for development.
"""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_name: str = "GrounDocs API"
    app_version: str = "0.2.0"
    debug: bool = False

    # Stored as comma-separated string to avoid pydantic-settings JSON parsing.
    # Use the .cors_origins property to get the parsed list.
    allowed_origins: str = "http://localhost:3000,http://localhost:5173,https://groundocs.com,https://www.groundocs.com,https://groundocs-web.onrender.com,https://agentreadiness-web.onrender.com"

    @property
    def cors_origins(self) -> list[str]:
        """Parse allowed_origins string into a list."""
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    # Database
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/agentreadiness"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # Auth
    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expiration_minutes: int = 60 * 24 * 7  # 1 week
    github_client_id: str = ""
    github_client_secret: str = ""

    # OpenAI / LLM Provider
    openai_api_key: str = ""
    openai_base_url: str = ""  # Leave empty for direct OpenAI. Set for proxies (e.g. AIML API)
    openai_model: str = "gpt-5.4"  # OpenAI's frontier model (1M context, best quality). Override via OPENAI_MODEL env var.

    # Stripe
    stripe_secret_key: str = ""
    stripe_publishable_key: str = ""
    stripe_webhook_secret: str = ""

    # Promo codes, comma-separated. Empty = no codes accepted.
    # Set these in the hosting dashboard only: this repo is public.
    promo_free_codes: str = ""      # 100% off, skips Stripe
    promo_discount_codes: str = ""  # reduces the price to EUR 1

    @staticmethod
    def _parse_codes(raw: str) -> set[str]:
        return {c.strip().upper() for c in raw.split(",") if c.strip()}

    def is_free_code(self, code: str) -> bool:
        return code.strip().upper() in self._parse_codes(self.promo_free_codes)

    def is_discount_code(self, code: str) -> bool:
        return code.strip().upper() in self._parse_codes(self.promo_discount_codes)

    # Dynamic pricing (EUR)
    # Price = max(min_price, ceil(estimated_api_cost * margin_multiplier))
    # estimated_api_cost = base_cost + per_page_cost * page_count
    # Costs based on GPT-5.4 via OpenAI (check current pricing)
    # ~6K tokens in + ~3K tokens out per page ≈ $0.10/page
    pricing_base_cost: float = 3.0        # Fixed overhead: assessment scan, server, Stripe fees
    pricing_per_page_cost: float = 0.08   # Per-page optimization ($0.06 actual + buffer)
    pricing_margin_multiplier: float = 3.0  # 3x margin on API costs
    pricing_min_eur: int = 253             # Flat price (€253 / $299 USD)
    pricing_max_eur: int = 253             # Flat price — no tiers, no complexity

    # Crawler
    # 20 pages for paid tier. At ~$0.15/page GPT-4o-mini cost (simulation + rewrites),
    # 20 pages = $3.00 → 56x margin on €169.
    # Override via MAX_CRAWL_PAGES env var to serve larger sites.
    max_crawl_pages: int = 10
    crawl_delay_seconds: float = 0.3

    # SMTP (OVH)
    smtp_host: str = "ssl0.ovh.net"
    smtp_port: int = 465
    smtp_user: str = ""       # e.g. carlos@groundocs.com
    smtp_password: str = ""   # OVH email password
    contact_email: str = "carlos@groundocs.com"

    # Rate limiting
    rate_limit_per_minute: int = 60

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
    }


@lru_cache
def get_settings() -> Settings:
    return Settings()
