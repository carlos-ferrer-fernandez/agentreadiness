# GrounDocs — Claude Code Instructions

## Project Overview
GrounDocs audits a product's documentation against 10 rules that determine whether AI agents (Claude, OpenAI, Cursor, agent builders) can actually use it. A visitor submits a docs URL and an email, GrounDocs crawls the docs, and returns a score with a RED/ORANGE/GREEN/GRAY result per rule.

- **Free audit:** crawls up to 10 pages, rule-based (no LLM call), shows scores and top issues.
- **Full report ($299, charged as EUR 253, one-time via Stripe):** crawls up to 20 pages and uses OpenAI for per-page findings, before/after fixes, an AI agent simulation, 3 rewritten pages, score projection, benchmarks and a remediation roadmap.

Built with React/Vite/TypeScript (frontend) and Python/FastAPI (backend).

Earlier products (hosted agent pages at $99, documentation packages, the docs optimizer, the logged-in dashboard) still have code and routes, but the homepage does not sell them. Do not extend them unless asked.

## Repository Structure
```
apps/web/    — React/Vite/TypeScript frontend (landing page + audit results)
apps/api/    — Python/FastAPI backend (crawler, rule engine, report generator, Stripe)
render.yaml  — Render.com deployment config
```

## Development
```bash
# Frontend
cd apps/web && npm run dev      # dev server
cd apps/web && npm run build    # production build

# Backend
cd apps/api && python main.py   # dev server (port 8000)
cd apps/api && pytest tests     # tests (in-memory SQLite, no services needed)
```

## Design System
Always read `apps/web/DESIGN.md` before making any visual or UI decisions.

**Key rules:**
- Display/hero text: Instrument Serif
- Body/UI text: Plus Jakarta Sans
- All data, scores, rule names, code: Berkeley Mono (dev: JetBrains Mono)
- Background: `#FAFAF8` (warm off-white — never pure white)
- Brand accent: `#1A7A4C` (deep forest green)
- Border radius is hierarchical — see DESIGN.md for the scale
- No purple gradients, no generic icon grids, no blob decorations

In QA mode, flag any code that doesn't match DESIGN.md.

## Key Files
- `apps/web/src/sections/LandingPage.tsx`: marketing page, audit form, pricing
- `apps/web/src/sections/AssessmentResults.tsx`: scorecard, paywall, paid report
- `apps/web/src/lib/api.ts`: API client (Axios, 120s timeout)
- `apps/web/src/data/blogPosts.ts`: blog content
- `apps/web/index.html`: OG/Twitter meta tags
- `apps/api/routers/assessments.py`: runs the free audit, promo codes, report status and retry
- `apps/api/routers/payments.py`: Stripe checkout, webhook, and the paid report pipeline
- `apps/api/services/crawler/crawler.py`: page discovery, content extraction, JS-rendered site detection
- `apps/api/services/evaluator/rule_analyzer.py`: the 10 audit rules
- `apps/api/services/report_generator.py`: LLM-written paid report
- `apps/api/pricing.py`: the flat price
- `apps/api/models.py`: `Assessment` holds the audit, payment state and report

## Architecture
- Free audit: crawl (httpx + BeautifulSoup) -> 10-rule analyzer -> saved `Assessment`
- Paid report: Stripe checkout -> webhook or return page marks it paid -> background task in the API process -> `report_data` on the `Assessment`; the frontend polls `/optimization-status`
- Sites that need JavaScript to render are detected, and the paid report is not offered for them

## Deployment
- Render deploys both services from `main`: `groundocs-web` (static site) and `groundocs-api` (Docker). Merging to `main` is a production deploy.
- `agentreadiness-web` and `agentreadiness-api` on Render are an old duplicate pair. Do not use them.
- The domain `groundocs.com` is registered at OVH, and its DNS is managed there.
- Secrets live only in the Render dashboard. This repository is public: never commit keys or promo codes.
- Promo codes come from `PROMO_FREE_CODES` and `PROMO_DISCOUNT_CODES` (comma-separated). Unset means none are accepted.

## Known Architecture Notes
- Without a real `DATABASE_URL`, the API on Render falls back to SQLite on the container disk, which loses all audits and paid reports on restart. `/api/health` reports `database_storage: temporary` when that happens.
- Reports run in-process, so a restart interrupts them. Startup marks interrupted reports `failed`, which gives the customer the retry button.
- The Stripe webhook and the return page both confirm the same payment. `_claim_payment` ensures only one starts the report; keep it that way.
- Page URLs are compared without `#fragments`, otherwise one page counts as many.
- Clear the polling interval in `AssessmentResults.tsx` on unmount.

## Skill routing

When the user's request matches an available skill, ALWAYS invoke it using the Skill
tool as your FIRST action. Do NOT answer directly, do NOT use other tools first.
The skill has specialized workflows that produce better results than ad-hoc answers.

Key routing rules:
- Product ideas, "is this worth building", brainstorming → invoke office-hours
- Ship, deploy, push, create PR → invoke gstack-ship
- QA, test the site, find bugs → invoke qa
- Code review, check my diff → invoke review
- Update docs after shipping → invoke document-release
- Weekly retro → invoke retro
- Design system, brand → invoke design-consultation
- Visual audit, design polish → invoke design-review
- Architecture review → invoke plan-eng-review
