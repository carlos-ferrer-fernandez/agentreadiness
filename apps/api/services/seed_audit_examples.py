"""
Seed Audit Examples

Pre-populates realistic audit results for Stripe, Twilio, Vercel, and Notion
so the landing page and results view have demo data.
"""

import logging
from sqlalchemy import select
from database import async_session_factory
from models import Assessment

logger = logging.getLogger(__name__)

SEED_AUDITS = [
    {
        "id": "audit-stripe-seed",
        "url": "https://docs.stripe.com",
        "site_name": "docs.stripe.com",
        "email": "demo@groundocs.com",
        "score": 82,
        "grade": "B",
        "audit_version": 2,
        "has_paid": True,
        "page_count": 10,
        "query_count": 10,
        "pass_rate": 0.6,
        "avg_latency_ms": 0,
        "estimated_price_eur": 253,
        "components": {
            "self_contained": 90,
            "clear_headings": 85,
            "structured_params": 95,
            "runnable_examples": 88,
            "explicit_prerequisites": 75,
            "error_handling": 80,
            "consistent_terminology": 78,
            "versioning_freshness": 70,
            "machine_readable": 90,
            "semantic_structure": 72,
        },
        "rule_results": [
            {
                "rule_id": 1, "name": "Self-Contained Sections", "short_name": "self_contained",
                "category": "structure", "score": 90, "status_color": "GREEN",
                "short_verdict": "9/10 pages are self-contained",
                "evidence_found": [{"url": "https://docs.stripe.com/payments/accept-a-payment", "snippet": "One page references 'the setup step above' without context"}],
                "why_it_matters": "AI agents retrieve individual pages or sections. If a section says 'see above,' the agent gets incomplete context.",
                "recommendation": "Replace the vague reference on the Accept a Payment page with inline context.",
                "confidence": "high", "pages_checked": 10, "pages_passing": 9,
                "status": "pass", "finding": "9/10 pages are self-contained",
            },
            {
                "rule_id": 2, "name": "Clear Headings & Hierarchy", "short_name": "clear_headings",
                "category": "structure", "score": 85, "status_color": "GREEN",
                "short_verdict": "42/50 headings are task-oriented; 8/10 pages explain purpose before mechanics",
                "evidence_found": [{"url": "https://docs.stripe.com/api", "snippet": 'Heading: "Introduction" — not task-oriented'}],
                "why_it_matters": "AI agents use headings to find relevant sections. Vague headings force agents to read entire pages.",
                "recommendation": "Rename 'Introduction' headings to describe the task, e.g., 'Get Started with the Stripe API'.",
                "confidence": "high", "pages_checked": 10, "pages_passing": 8,
                "status": "pass", "finding": "42/50 headings are task-oriented",
            },
            {
                "rule_id": 3, "name": "Structured Parameters & Fields", "short_name": "structured_params",
                "category": "api", "score": 95, "status_color": "GREEN",
                "short_verdict": "8/8 pages with parameters use structured tables",
                "evidence_found": [],
                "why_it_matters": "Agents need to extract parameter names, types, and requirements to generate correct API calls.",
                "recommendation": "Excellent — all parameter docs are in structured tables.",
                "confidence": "high", "pages_checked": 8, "pages_passing": 8,
                "status": "pass", "finding": "8/8 pages with parameters use structured tables",
            },
            {
                "rule_id": 4, "name": "Runnable Examples", "short_name": "runnable_examples",
                "category": "code", "score": 88, "status_color": "GREEN",
                "short_verdict": "7/8 pages have complete code examples; 6/8 show expected outputs",
                "evidence_found": [{"url": "https://docs.stripe.com/webhooks", "snippet": "Code blocks lack language tags and import statements"}],
                "why_it_matters": "Agents generate code by adapting examples. Incomplete examples cause agents to produce broken code.",
                "recommendation": "Add language tags and import statements to webhook examples.",
                "confidence": "high", "pages_checked": 8, "pages_passing": 7,
                "status": "pass", "finding": "7/8 pages have complete code examples",
            },
            {
                "rule_id": 5, "name": "Explicit Prerequisites", "short_name": "explicit_prerequisites",
                "category": "clarity", "score": 75, "status_color": "GREEN",
                "short_verdict": "6/8 guide pages state prerequisites and use precise language",
                "evidence_found": [
                    {"url": "https://docs.stripe.com/connect/quickstart", "snippet": "no prerequisites stated"},
                    {"url": "https://docs.stripe.com/billing/subscriptions", "snippet": "2 vague phrases ('simply', 'obviously')"},
                ],
                "why_it_matters": "When an agent follows a guide without knowing prerequisites, it generates instructions that fail at step 1.",
                "recommendation": "Add 'Before you begin' sections to the Connect quickstart and Subscriptions guide.",
                "confidence": "high", "pages_checked": 8, "pages_passing": 6,
                "status": "pass", "finding": "6/8 guide pages state prerequisites explicitly",
            },
            {
                "rule_id": 6, "name": "Error Handling Guidance", "short_name": "error_handling",
                "category": "code", "score": 80, "status_color": "GREEN",
                "short_verdict": "4/5 pages with error references include resolution steps",
                "evidence_found": [{"url": "https://docs.stripe.com/connect/payouts", "snippet": "Error codes mentioned but no resolution steps provided"}],
                "why_it_matters": "When agents encounter errors, they need documented solutions. Without them, agents hallucinate fixes.",
                "recommendation": "Add resolution steps to payout error documentation.",
                "confidence": "high", "pages_checked": 10, "pages_passing": 4,
                "status": "pass", "finding": "4/5 pages with error references include resolution steps",
            },
            {
                "rule_id": 7, "name": "Consistent Terminology", "short_name": "consistent_terminology",
                "category": "clarity", "score": 78, "status_color": "GREEN",
                "short_verdict": "0 terminology conflicts; 2 pages with marketing language; 3/3 content types separated",
                "evidence_found": [{"url": "https://docs.stripe.com/payments", "snippet": 'Marketing language: "seamlessly"'}],
                "why_it_matters": "Inconsistent terminology confuses agents. Marketing language wastes agent context.",
                "recommendation": "Remove marketing language from technical docs. Replace 'seamlessly integrate' with specific integration steps.",
                "confidence": "medium", "pages_checked": 10, "pages_passing": 8,
                "status": "pass", "finding": "0 terminology conflicts; 2 pages with marketing language",
            },
            {
                "rule_id": 8, "name": "Versioning & Freshness", "short_name": "versioning_freshness",
                "category": "trust", "score": 70, "status_color": "GREEN",
                "short_verdict": "7/10 pages reference versions; 6/10 have metadata",
                "evidence_found": [
                    {"url": "https://docs.stripe.com/keys", "snippet": "No version info, dates, or metadata found"},
                    {"url": "https://docs.stripe.com/testing", "snippet": "No version info, dates, or metadata found"},
                ],
                "why_it_matters": "Agents need to know which API version documentation refers to. Undated docs lead to deprecated recommendations.",
                "recommendation": "Add API version references to the API Keys and Testing pages.",
                "confidence": "high", "pages_checked": 10, "pages_passing": 7,
                "status": "pass", "finding": "7/10 pages reference versions",
            },
            {
                "rule_id": 9, "name": "Machine-Readable Assets", "short_name": "machine_readable",
                "category": "agent_compat", "score": 90, "status_color": "GREEN",
                "short_verdict": "Machine-readable assets: API spec, 6 pages with structured data",
                "evidence_found": [{"url": "", "snippet": "No llms.txt file referenced"}],
                "why_it_matters": "Machine-readable formats let agents understand your API programmatically.",
                "recommendation": "Add an llms.txt file for AI agent discovery. Stripe's OpenAPI spec is excellent.",
                "confidence": "medium", "pages_checked": 10, "pages_passing": 6,
                "status": "pass", "finding": "Machine-readable assets: API spec, 6 pages with structured data",
            },
            {
                "rule_id": 10, "name": "Semantic & Crawlable Structure", "short_name": "semantic_structure",
                "category": "agent_compat", "score": 72, "status_color": "GREEN",
                "short_verdict": "5/10 pages use callouts; 10/10 clean URLs; 7/10 well-structured pages; 6 pages document safety boundaries",
                "evidence_found": [],
                "why_it_matters": "Agents crawl and index docs like search engines. Good structure improves discoverability.",
                "recommendation": "Add callouts (note, warning, tip) to more pages. Currently only 5 of 10 pages use them.",
                "confidence": "high", "pages_checked": 10, "pages_passing": 7,
                "status": "pass", "finding": "5/10 pages use callouts; 10/10 clean URLs",
            },
        ],
        "top_issues": [
            {"category": "trust", "title": "Versioning & Freshness — 7/10 pages reference versions; 6/10 have metadata", "severity": "medium", "rule_id": 8, "rule_name": "versioning_freshness", "score": 70, "status_color": "GREEN"},
            {"category": "agent_compat", "title": "Semantic & Crawlable Structure — 5/10 pages use callouts", "severity": "medium", "rule_id": 10, "rule_name": "semantic_structure", "score": 72, "status_color": "GREEN"},
        ],
    },
    {
        "id": "audit-twilio-seed",
        "url": "https://www.twilio.com/docs",
        "site_name": "twilio.com",
        "email": "demo@groundocs.com",
        "score": 68,
        "grade": "C-",
        "audit_version": 2,
        "has_paid": True,
        "page_count": 10,
        "query_count": 10,
        "pass_rate": 0.4,
        "avg_latency_ms": 0,
        "estimated_price_eur": 253,
        "components": {
            "self_contained": 70,
            "clear_headings": 65,
            "structured_params": 80,
            "runnable_examples": 72,
            "explicit_prerequisites": 60,
            "error_handling": 55,
            "consistent_terminology": 65,
            "versioning_freshness": 55,
            "machine_readable": 85,
            "semantic_structure": 68,
        },
        "rule_results": [
            {"rule_id": 1, "name": "Self-Contained Sections", "short_name": "self_contained", "category": "structure", "score": 70, "status_color": "GREEN", "short_verdict": "7/10 pages are self-contained", "evidence_found": [{"url": "https://www.twilio.com/docs/sms/quickstart", "snippet": "vague reference: 'see above'"}], "why_it_matters": "AI agents retrieve individual pages. Vague references break context.", "recommendation": "Replace vague references with inline context.", "confidence": "high", "pages_checked": 10, "pages_passing": 7, "status": "pass", "finding": "7/10 pages self-contained"},
            {"rule_id": 2, "name": "Clear Headings & Hierarchy", "short_name": "clear_headings", "category": "structure", "score": 65, "status_color": "ORANGE", "short_verdict": "30/50 headings are task-oriented", "evidence_found": [{"url": "https://www.twilio.com/docs/voice", "snippet": 'Heading: "Overview" — not task-oriented'}], "why_it_matters": "Vague headings force agents to read entire pages.", "recommendation": "Rewrite headings to describe tasks.", "confidence": "high", "pages_checked": 10, "pages_passing": 6, "status": "warning", "finding": "30/50 headings task-oriented"},
            {"rule_id": 3, "name": "Structured Parameters & Fields", "short_name": "structured_params", "category": "api", "score": 80, "status_color": "GREEN", "short_verdict": "6/7 pages with parameters use tables", "evidence_found": [{"url": "https://www.twilio.com/docs/usage/api", "snippet": "Parameters in prose, not tables"}], "why_it_matters": "Parameters in prose are frequently missed by agents.", "recommendation": "Convert prose parameters to tables.", "confidence": "high", "pages_checked": 7, "pages_passing": 6, "status": "pass", "finding": "6/7 pages use tables"},
            {"rule_id": 4, "name": "Runnable Examples", "short_name": "runnable_examples", "category": "code", "score": 72, "status_color": "GREEN", "short_verdict": "6/8 have complete code; 5/8 show outputs", "evidence_found": [{"url": "https://www.twilio.com/docs/voice/make-calls", "snippet": "Code blocks lack imports"}], "why_it_matters": "Incomplete examples produce broken code.", "recommendation": "Add imports to all code examples.", "confidence": "high", "pages_checked": 8, "pages_passing": 6, "status": "pass", "finding": "6/8 complete code"},
            {"rule_id": 5, "name": "Explicit Prerequisites", "short_name": "explicit_prerequisites", "category": "clarity", "score": 60, "status_color": "ORANGE", "short_verdict": "5/8 guide pages state prerequisites", "evidence_found": [{"url": "https://www.twilio.com/docs/sms/send-messages", "snippet": "no prerequisites stated"}, {"url": "https://www.twilio.com/docs/voice/twiml", "snippet": "3 vague phrases"}], "why_it_matters": "Missing prerequisites cause step-1 failures.", "recommendation": "Add 'Before you begin' to all guides.", "confidence": "high", "pages_checked": 8, "pages_passing": 5, "status": "warning", "finding": "5/8 state prerequisites"},
            {"rule_id": 6, "name": "Error Handling Guidance", "short_name": "error_handling", "category": "code", "score": 55, "status_color": "ORANGE", "short_verdict": "Error codes mentioned on 4 pages but limited resolution docs", "evidence_found": [{"url": "https://www.twilio.com/docs/api/errors", "snippet": "Error codes listed but fixes are vague"}], "why_it_matters": "Without error docs, agents hallucinate fixes.", "recommendation": "Add specific resolution steps to error documentation.", "confidence": "high", "pages_checked": 10, "pages_passing": 2, "status": "warning", "finding": "Limited error resolution docs"},
            {"rule_id": 7, "name": "Consistent Terminology", "short_name": "consistent_terminology", "category": "clarity", "score": 65, "status_color": "ORANGE", "short_verdict": "1 terminology conflict; 3 pages with marketing language; 2/3 content types separated", "evidence_found": [{"url": "https://www.twilio.com/docs", "snippet": 'Marketing language: "world-class"'}], "why_it_matters": "Marketing language wastes agent context.", "recommendation": "Remove marketing language from technical docs.", "confidence": "medium", "pages_checked": 10, "pages_passing": 6, "status": "warning", "finding": "1 conflict, 3 pages marketing language"},
            {"rule_id": 8, "name": "Versioning & Freshness", "short_name": "versioning_freshness", "category": "trust", "score": 55, "status_color": "ORANGE", "short_verdict": "4/10 pages reference versions; 5/10 have metadata", "evidence_found": [{"url": "https://www.twilio.com/docs/sms", "snippet": "No version info or dates found"}], "why_it_matters": "Undated docs lead to deprecated recommendations.", "recommendation": "Add version numbers and dates to all pages.", "confidence": "high", "pages_checked": 10, "pages_passing": 4, "status": "warning", "finding": "4/10 reference versions"},
            {"rule_id": 9, "name": "Machine-Readable Assets", "short_name": "machine_readable", "category": "agent_compat", "score": 85, "status_color": "GREEN", "short_verdict": "Machine-readable assets: API spec, sitemap.xml, 5 pages with structured data", "evidence_found": [{"url": "", "snippet": "No llms.txt file referenced"}], "why_it_matters": "Machine-readable formats improve API comprehension.", "recommendation": "Add llms.txt for AI agent discovery.", "confidence": "medium", "pages_checked": 10, "pages_passing": 5, "status": "pass", "finding": "API spec and sitemap present"},
            {"rule_id": 10, "name": "Semantic & Crawlable Structure", "short_name": "semantic_structure", "category": "agent_compat", "score": 68, "status_color": "ORANGE", "short_verdict": "4/10 use callouts; 9/10 clean URLs; 6/10 well-structured", "evidence_found": [{"url": "https://www.twilio.com/docs/usage/webhooks", "snippet": "URL contains query parameters"}], "why_it_matters": "Good structure improves discoverability.", "recommendation": "Add callouts and clean up URLs.", "confidence": "high", "pages_checked": 10, "pages_passing": 6, "status": "warning", "finding": "4/10 use callouts"},
        ],
        "top_issues": [
            {"category": "code", "title": "Error Handling Guidance — limited resolution docs", "severity": "medium", "rule_id": 6, "rule_name": "error_handling", "score": 55, "status_color": "ORANGE"},
            {"category": "trust", "title": "Versioning & Freshness — 4/10 pages reference versions", "severity": "medium", "rule_id": 8, "rule_name": "versioning_freshness", "score": 55, "status_color": "ORANGE"},
            {"category": "clarity", "title": "Explicit Prerequisites — 5/8 state prerequisites", "severity": "medium", "rule_id": 5, "rule_name": "explicit_prerequisites", "score": 60, "status_color": "ORANGE"},
        ],
    },
    {
        "id": "audit-vercel-seed",
        "url": "https://vercel.com/docs",
        "site_name": "vercel.com",
        "email": "demo@groundocs.com",
        "score": 76,
        "grade": "C+",
        "audit_version": 2,
        "has_paid": True,
        "page_count": 10,
        "query_count": 10,
        "pass_rate": 0.5,
        "avg_latency_ms": 0,
        "estimated_price_eur": 253,
        "components": {
            "self_contained": 85, "clear_headings": 80, "structured_params": 75,
            "runnable_examples": 78, "explicit_prerequisites": 70, "error_handling": 65,
            "consistent_terminology": 82, "versioning_freshness": 65, "machine_readable": 70,
            "semantic_structure": 80,
        },
        "rule_results": [
            {"rule_id": 1, "name": "Self-Contained Sections", "short_name": "self_contained", "category": "structure", "score": 85, "status_color": "GREEN", "short_verdict": "8/10 pages self-contained", "evidence_found": [], "why_it_matters": "Vague references break agent context.", "recommendation": "Fix remaining 2 pages.", "confidence": "high", "pages_checked": 10, "pages_passing": 8, "status": "pass", "finding": "8/10 self-contained"},
            {"rule_id": 2, "name": "Clear Headings & Hierarchy", "short_name": "clear_headings", "category": "structure", "score": 80, "status_color": "GREEN", "short_verdict": "38/48 headings task-oriented", "evidence_found": [], "why_it_matters": "Vague headings waste tokens.", "recommendation": "Improve remaining headings.", "confidence": "high", "pages_checked": 10, "pages_passing": 8, "status": "pass", "finding": "38/48 task-oriented"},
            {"rule_id": 3, "name": "Structured Parameters & Fields", "short_name": "structured_params", "category": "api", "score": 75, "status_color": "GREEN", "short_verdict": "5/7 pages with parameters use tables", "evidence_found": [{"url": "https://vercel.com/docs/cli", "snippet": "Parameters in prose"}], "why_it_matters": "Parameters in prose get missed.", "recommendation": "Convert CLI docs to tables.", "confidence": "high", "pages_checked": 7, "pages_passing": 5, "status": "pass", "finding": "5/7 use tables"},
            {"rule_id": 4, "name": "Runnable Examples", "short_name": "runnable_examples", "category": "code", "score": 78, "status_color": "GREEN", "short_verdict": "6/7 have complete code; 5/7 show outputs", "evidence_found": [], "why_it_matters": "Incomplete examples cause broken code.", "recommendation": "Add outputs to remaining examples.", "confidence": "high", "pages_checked": 7, "pages_passing": 6, "status": "pass", "finding": "6/7 complete code"},
            {"rule_id": 5, "name": "Explicit Prerequisites", "short_name": "explicit_prerequisites", "category": "clarity", "score": 70, "status_color": "GREEN", "short_verdict": "6/8 guide pages state prerequisites", "evidence_found": [{"url": "https://vercel.com/docs/functions", "snippet": "no prerequisites stated"}], "why_it_matters": "Missing prerequisites cause failures.", "recommendation": "Add prerequisites to Functions docs.", "confidence": "high", "pages_checked": 8, "pages_passing": 6, "status": "pass", "finding": "6/8 state prerequisites"},
            {"rule_id": 6, "name": "Error Handling Guidance", "short_name": "error_handling", "category": "code", "score": 65, "status_color": "ORANGE", "short_verdict": "3/5 pages with errors include resolution steps", "evidence_found": [{"url": "https://vercel.com/docs/errors", "snippet": "Error codes listed without fixes"}], "why_it_matters": "Without fixes, agents hallucinate solutions.", "recommendation": "Add resolution steps to error pages.", "confidence": "high", "pages_checked": 10, "pages_passing": 3, "status": "warning", "finding": "3/5 include resolution"},
            {"rule_id": 7, "name": "Consistent Terminology", "short_name": "consistent_terminology", "category": "clarity", "score": 82, "status_color": "GREEN", "short_verdict": "0 conflicts; 1 page with marketing language; 3/3 content types", "evidence_found": [], "why_it_matters": "Good terminology helps agents.", "recommendation": "Remove marketing from 1 remaining page.", "confidence": "medium", "pages_checked": 10, "pages_passing": 9, "status": "pass", "finding": "Consistent terminology"},
            {"rule_id": 8, "name": "Versioning & Freshness", "short_name": "versioning_freshness", "category": "trust", "score": 65, "status_color": "ORANGE", "short_verdict": "5/10 pages reference versions; 6/10 have metadata", "evidence_found": [{"url": "https://vercel.com/docs/deployments", "snippet": "No version info found"}], "why_it_matters": "Undated docs lead to outdated recommendations.", "recommendation": "Add version references to deployment docs.", "confidence": "high", "pages_checked": 10, "pages_passing": 5, "status": "warning", "finding": "5/10 reference versions"},
            {"rule_id": 9, "name": "Machine-Readable Assets", "short_name": "machine_readable", "category": "agent_compat", "score": 70, "status_color": "GREEN", "short_verdict": "Machine-readable assets: sitemap.xml, 4 pages with structured data", "evidence_found": [{"url": "", "snippet": "No OpenAPI spec detected"}, {"url": "", "snippet": "No llms.txt file referenced"}], "why_it_matters": "Machine-readable formats improve comprehension.", "recommendation": "Add OpenAPI spec and llms.txt.", "confidence": "medium", "pages_checked": 10, "pages_passing": 4, "status": "pass", "finding": "Sitemap and structured data present"},
            {"rule_id": 10, "name": "Semantic & Crawlable Structure", "short_name": "semantic_structure", "category": "agent_compat", "score": 80, "status_color": "GREEN", "short_verdict": "6/10 use callouts; 10/10 clean URLs; 8/10 well-structured", "evidence_found": [], "why_it_matters": "Good structure improves discoverability.", "recommendation": "Add callouts to remaining pages.", "confidence": "high", "pages_checked": 10, "pages_passing": 8, "status": "pass", "finding": "6/10 use callouts; good structure"},
        ],
        "top_issues": [
            {"category": "code", "title": "Error Handling Guidance — 3/5 include resolution", "severity": "medium", "rule_id": 6, "rule_name": "error_handling", "score": 65, "status_color": "ORANGE"},
            {"category": "trust", "title": "Versioning & Freshness — 5/10 reference versions", "severity": "medium", "rule_id": 8, "rule_name": "versioning_freshness", "score": 65, "status_color": "ORANGE"},
        ],
    },
    {
        "id": "audit-notion-seed",
        "url": "https://developers.notion.com",
        "site_name": "developers.notion.com",
        "email": "demo@groundocs.com",
        "score": 62,
        "grade": "D",
        "audit_version": 2,
        "has_paid": True,
        "page_count": 10,
        "query_count": 10,
        "pass_rate": 0.3,
        "avg_latency_ms": 0,
        "estimated_price_eur": 253,
        "components": {
            "self_contained": 65, "clear_headings": 60, "structured_params": 70,
            "runnable_examples": 55, "explicit_prerequisites": 50, "error_handling": 45,
            "consistent_terminology": 72, "versioning_freshness": 60, "machine_readable": 65,
            "semantic_structure": 70,
        },
        "rule_results": [
            {"rule_id": 1, "name": "Self-Contained Sections", "short_name": "self_contained", "category": "structure", "score": 65, "status_color": "ORANGE", "short_verdict": "6/10 pages self-contained", "evidence_found": [{"url": "https://developers.notion.com/reference/create-a-page", "snippet": "vague reference: 'as mentioned earlier'"}, {"url": "https://developers.notion.com/reference/patch-page", "snippet": "non-descriptive link: 'learn more'"}], "why_it_matters": "Vague references break agent context.", "recommendation": "Replace vague references with inline context on 4 pages.", "confidence": "high", "pages_checked": 10, "pages_passing": 6, "status": "warning", "finding": "6/10 self-contained"},
            {"rule_id": 2, "name": "Clear Headings & Hierarchy", "short_name": "clear_headings", "category": "structure", "score": 60, "status_color": "ORANGE", "short_verdict": "25/45 headings task-oriented; 5/10 explain purpose first", "evidence_found": [{"url": "https://developers.notion.com/reference", "snippet": 'Heading: "Reference" — not task-oriented'}], "why_it_matters": "Vague headings waste tokens.", "recommendation": "Rewrite headings to describe tasks.", "confidence": "high", "pages_checked": 10, "pages_passing": 5, "status": "warning", "finding": "25/45 task-oriented"},
            {"rule_id": 3, "name": "Structured Parameters & Fields", "short_name": "structured_params", "category": "api", "score": 70, "status_color": "GREEN", "short_verdict": "5/7 pages with parameters use tables", "evidence_found": [{"url": "https://developers.notion.com/reference/search", "snippet": "Parameters in prose, not tables"}], "why_it_matters": "Parameters in prose get missed.", "recommendation": "Convert search API params to tables.", "confidence": "high", "pages_checked": 7, "pages_passing": 5, "status": "pass", "finding": "5/7 use tables"},
            {"rule_id": 4, "name": "Runnable Examples", "short_name": "runnable_examples", "category": "code", "score": 55, "status_color": "ORANGE", "short_verdict": "4/7 have complete code; 3/7 show outputs", "evidence_found": [{"url": "https://developers.notion.com/reference/create-a-database", "snippet": "Code blocks lack language tags"}, {"url": "https://developers.notion.com/reference/query-a-database", "snippet": "No expected output shown"}], "why_it_matters": "Incomplete examples produce broken code.", "recommendation": "Add language tags, imports, and expected outputs to all code examples.", "confidence": "high", "pages_checked": 7, "pages_passing": 4, "status": "warning", "finding": "4/7 complete code"},
            {"rule_id": 5, "name": "Explicit Prerequisites", "short_name": "explicit_prerequisites", "category": "clarity", "score": 50, "status_color": "ORANGE", "short_verdict": "4/8 guide pages state prerequisites", "evidence_found": [{"url": "https://developers.notion.com/docs/getting-started", "snippet": "no prerequisites stated"}, {"url": "https://developers.notion.com/docs/working-with-databases", "snippet": "4 vague phrases"}], "why_it_matters": "Missing prerequisites cause step-1 failures.", "recommendation": "Add 'Before you begin' sections listing API keys, permissions, and installed packages.", "confidence": "high", "pages_checked": 8, "pages_passing": 4, "status": "warning", "finding": "4/8 state prerequisites"},
            {"rule_id": 6, "name": "Error Handling Guidance", "short_name": "error_handling", "category": "code", "score": 45, "status_color": "ORANGE", "short_verdict": "Error codes mentioned on 3 pages but limited resolution docs", "evidence_found": [{"url": "https://developers.notion.com/reference/errors", "snippet": "Error codes listed but no resolution steps"}], "why_it_matters": "Without fixes, agents hallucinate solutions.", "recommendation": "Create dedicated troubleshooting page with error codes, causes, and fixes.", "confidence": "high", "pages_checked": 10, "pages_passing": 1, "status": "warning", "finding": "Limited error resolution docs"},
            {"rule_id": 7, "name": "Consistent Terminology", "short_name": "consistent_terminology", "category": "clarity", "score": 72, "status_color": "GREEN", "short_verdict": "0 conflicts; 1 page with marketing language; 3/3 content types", "evidence_found": [], "why_it_matters": "Good terminology helps agents.", "recommendation": "Remove marketing language from 1 page.", "confidence": "medium", "pages_checked": 10, "pages_passing": 9, "status": "pass", "finding": "Consistent terminology"},
            {"rule_id": 8, "name": "Versioning & Freshness", "short_name": "versioning_freshness", "category": "trust", "score": 60, "status_color": "ORANGE", "short_verdict": "5/10 pages reference versions; 4/10 have metadata", "evidence_found": [{"url": "https://developers.notion.com/docs", "snippet": "No version info or dates found"}], "why_it_matters": "Undated docs lead to outdated recommendations.", "recommendation": "Add API version references and last-updated dates.", "confidence": "high", "pages_checked": 10, "pages_passing": 5, "status": "warning", "finding": "5/10 reference versions"},
            {"rule_id": 9, "name": "Machine-Readable Assets", "short_name": "machine_readable", "category": "agent_compat", "score": 65, "status_color": "ORANGE", "short_verdict": "Machine-readable assets: 3 pages with structured data", "evidence_found": [{"url": "", "snippet": "No OpenAPI spec detected"}, {"url": "", "snippet": "No llms.txt file referenced"}, {"url": "", "snippet": "No sitemap.xml referenced"}], "why_it_matters": "Machine-readable formats improve API comprehension.", "recommendation": "Publish OpenAPI spec, add llms.txt and sitemap.xml.", "confidence": "medium", "pages_checked": 10, "pages_passing": 3, "status": "warning", "finding": "No API spec or llms.txt"},
            {"rule_id": 10, "name": "Semantic & Crawlable Structure", "short_name": "semantic_structure", "category": "agent_compat", "score": 70, "status_color": "GREEN", "short_verdict": "5/10 use callouts; 9/10 clean URLs; 7/10 well-structured", "evidence_found": [], "why_it_matters": "Good structure improves discoverability.", "recommendation": "Add callouts to more pages.", "confidence": "high", "pages_checked": 10, "pages_passing": 7, "status": "pass", "finding": "5/10 use callouts; good URLs"},
        ],
        "top_issues": [
            {"category": "code", "title": "Error Handling Guidance — limited resolution docs", "severity": "high", "rule_id": 6, "rule_name": "error_handling", "score": 45, "status_color": "ORANGE"},
            {"category": "clarity", "title": "Explicit Prerequisites — 4/8 state prerequisites", "severity": "medium", "rule_id": 5, "rule_name": "explicit_prerequisites", "score": 50, "status_color": "ORANGE"},
            {"category": "code", "title": "Runnable Examples — 4/7 have complete code", "severity": "medium", "rule_id": 4, "rule_name": "runnable_examples", "score": 55, "status_color": "ORANGE"},
        ],
    },
]


async def seed_audit_examples():
    """Seed example audit results for demo purposes."""
    async with async_session_factory() as session:
        for audit_data in SEED_AUDITS:
            result = await session.execute(
                select(Assessment).where(Assessment.id == audit_data["id"])
            )
            if result.scalar_one_or_none():
                continue  # Already seeded

            assessment = Assessment(
                id=audit_data["id"],
                url=audit_data["url"],
                site_name=audit_data["site_name"],
                email=audit_data["email"],
                score=audit_data["score"],
                grade=audit_data["grade"],
                audit_version=audit_data["audit_version"],
                has_paid=audit_data["has_paid"],
                page_count=audit_data["page_count"],
                query_count=audit_data["query_count"],
                pass_rate=audit_data["pass_rate"],
                avg_latency_ms=audit_data["avg_latency_ms"],
                estimated_price_eur=audit_data["estimated_price_eur"],
                components=audit_data["components"],
                rule_results=audit_data["rule_results"],
                top_issues=audit_data["top_issues"],
            )
            session.add(assessment)

        await session.commit()
        logger.info("Seeded %d audit examples", len(SEED_AUDITS))
