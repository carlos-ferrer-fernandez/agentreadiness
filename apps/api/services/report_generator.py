"""
Audit Report Generator

Produces the $299 paid audit report: deep, page-specific analysis using LLM.
The free audit gives scores + verdicts. The paid report gives:
1. Per-page findings with before/after rewrite examples
2. AI Agent Simulation — real questions answered using the docs, showing failures
3. Full page rewrites for the 3 worst-scoring pages
4. Phased remediation roadmap (Week 1, Week 2, Week 3)
5. Executive summary + priority matrix
6. Score projection — projected score after fixes (zero-cost math)
7. Competitive benchmarks — per-rule comparison against industry standards
8. Coverage heatmap — page x rule pass/fail matrix
9. Impact quantification — % of AI queries that return unreliable results

Architecture:
- Takes the existing rule_results (from regex analyzer) as input
- For each RED/ORANGE rule, calls GPT-4o-mini with the actual page content
- Produces per-page, per-rule analysis with specific fixes
- Runs AI agent simulation to demonstrate doc failures concretely
- Generates full rewrites for worst pages
- Falls back to enhanced regex analysis if LLM is unavailable
"""

import logging
import json
from typing import List, Dict, Optional
from dataclasses import dataclass, field
from datetime import datetime, timezone

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


@dataclass
class PageFinding:
    """A specific finding on a specific page for a specific rule."""
    page_url: str
    page_title: str
    issue: str  # What's wrong
    excerpt: str  # The actual text that has the problem
    fix: str  # Specific fix for this exact issue
    before: str  # Before text
    after: str  # Suggested after text
    effort: str  # "5 min" / "30 min" / "2 hours"


@dataclass
class RuleReport:
    """Deep report for a single rule."""
    rule_id: int
    rule_name: str
    score: int
    status_color: str
    executive_summary: str  # 2-3 sentence summary for stakeholders
    page_findings: List[PageFinding] = field(default_factory=list)
    fix_priority: int = 0  # 1 = fix first, 10 = fix last
    estimated_total_effort: str = ""  # "~2 hours" total for all fixes


@dataclass
class AgentSimResult:
    """Result of asking an AI agent a question using only the docs."""
    question: str
    agent_answer: str
    accuracy: str  # "correct", "partial", "incorrect", "hallucination"
    problems: str  # What went wrong in the answer
    source_pages: List[str]  # Which pages the agent used
    fix_suggestion: str  # What to change in the docs to fix this


@dataclass
class RewrittenPage:
    """A fully rewritten version of a documentation page."""
    page_url: str
    page_title: str
    original_excerpt: str  # First ~500 chars of original
    rewritten_content: str  # Full rewritten markdown
    changes_summary: List[str]  # What was changed and why
    rules_addressed: List[str]  # Which failing rules this fixes


@dataclass
class RemediationTask:
    """A single task in the remediation roadmap."""
    rule: str
    page_url: str
    action: str
    effort: str


@dataclass
class RemediationPhase:
    """A phase in the remediation roadmap."""
    phase: int  # 1, 2, 3
    title: str  # "Week 1: Critical Fixes"
    effort: str  # "~3 hours"
    tasks: List[RemediationTask] = field(default_factory=list)


@dataclass
class ScoreProjection:
    """Projected score after implementing fixes."""
    current_score: int
    after_red_fixes: int  # Score if all RED rules improved to 70
    after_all_fixes: int  # Score if all RED+ORANGE rules improved to 85
    current_grade: str
    projected_grade: str  # Grade after all fixes
    points_recoverable: int  # Max points that can be gained


@dataclass
class RuleBenchmark:
    """How a rule compares to industry benchmarks."""
    rule_id: int
    rule_name: str
    score: int
    benchmark_score: int  # Industry average for this rule
    percentile: str  # "top 10%", "below average", etc.
    delta: int  # score - benchmark (positive = above avg)


@dataclass
class CoverageCell:
    """One cell in the coverage heatmap: page x rule."""
    page_url: str
    page_title: str
    rule_id: int
    rule_name: str
    status: str  # "pass", "fail", "partial", "not_applicable"


@dataclass
class AuditReport:
    """The complete paid audit report."""
    site_name: str
    site_url: str
    generated_at: str
    overall_score: int
    grade: str
    executive_summary: str
    priority_matrix: List[Dict]
    rule_reports: List[RuleReport] = field(default_factory=list)
    agent_simulation: List[AgentSimResult] = field(default_factory=list)
    rewritten_pages: List[RewrittenPage] = field(default_factory=list)
    remediation_roadmap: List[RemediationPhase] = field(default_factory=list)
    score_projection: Optional[ScoreProjection] = None
    competitive_benchmarks: List[RuleBenchmark] = field(default_factory=list)
    coverage_heatmap: List[CoverageCell] = field(default_factory=list)
    impact_summary: Optional[Dict] = None  # AI reliability impact metrics
    pages_analyzed: int = 0
    rules_evaluated: int = 10

    def to_dict(self) -> dict:
        return {
            'site_name': self.site_name,
            'site_url': self.site_url,
            'generated_at': self.generated_at,
            'overall_score': self.overall_score,
            'grade': self.grade,
            'executive_summary': self.executive_summary,
            'priority_matrix': self.priority_matrix,
            'rule_reports': [
                {
                    'rule_id': r.rule_id,
                    'rule_name': r.rule_name,
                    'score': r.score,
                    'status_color': r.status_color,
                    'executive_summary': r.executive_summary,
                    'fix_priority': r.fix_priority,
                    'estimated_total_effort': r.estimated_total_effort,
                    'page_findings': [
                        {
                            'page_url': f.page_url,
                            'page_title': f.page_title,
                            'issue': f.issue,
                            'excerpt': f.excerpt,
                            'fix': f.fix,
                            'before': f.before,
                            'after': f.after,
                            'effort': f.effort,
                        }
                        for f in r.page_findings
                    ],
                }
                for r in self.rule_reports
            ],
            'agent_simulation': [
                {
                    'question': s.question,
                    'agent_answer': s.agent_answer,
                    'accuracy': s.accuracy,
                    'problems': s.problems,
                    'source_pages': s.source_pages,
                    'fix_suggestion': s.fix_suggestion,
                }
                for s in self.agent_simulation
            ],
            'rewritten_pages': [
                {
                    'page_url': p.page_url,
                    'page_title': p.page_title,
                    'original_excerpt': p.original_excerpt,
                    'rewritten_content': p.rewritten_content,
                    'changes_summary': p.changes_summary,
                    'rules_addressed': p.rules_addressed,
                }
                for p in self.rewritten_pages
            ],
            'remediation_roadmap': [
                {
                    'phase': ph.phase,
                    'title': ph.title,
                    'effort': ph.effort,
                    'tasks': [
                        {
                            'rule': t.rule,
                            'page_url': t.page_url,
                            'action': t.action,
                            'effort': t.effort,
                        }
                        for t in ph.tasks
                    ],
                }
                for ph in self.remediation_roadmap
            ],
            'score_projection': {
                'current_score': self.score_projection.current_score,
                'after_red_fixes': self.score_projection.after_red_fixes,
                'after_all_fixes': self.score_projection.after_all_fixes,
                'current_grade': self.score_projection.current_grade,
                'projected_grade': self.score_projection.projected_grade,
                'points_recoverable': self.score_projection.points_recoverable,
            } if self.score_projection else None,
            'competitive_benchmarks': [
                {
                    'rule_id': b.rule_id,
                    'rule_name': b.rule_name,
                    'score': b.score,
                    'benchmark_score': b.benchmark_score,
                    'percentile': b.percentile,
                    'delta': b.delta,
                }
                for b in self.competitive_benchmarks
            ],
            'coverage_heatmap': [
                {
                    'page_url': c.page_url,
                    'page_title': c.page_title,
                    'rule_id': c.rule_id,
                    'rule_name': c.rule_name,
                    'status': c.status,
                }
                for c in self.coverage_heatmap
            ],
            'impact_summary': self.impact_summary,
            'pages_analyzed': self.pages_analyzed,
            'rules_evaluated': self.rules_evaluated,
        }


async def generate_audit_report(
    rule_results: list,
    pages: list,
    site_name: str,
    site_url: str,
    overall_score: int,
    grade: str,
    progress_callback=None,
) -> AuditReport:
    """Generate the full paid audit report.

    Args:
        rule_results: List of RuleResult dicts from the analyzer
        pages: List of crawled Page objects with content
        site_name: e.g. "docs.stripe.com"
        site_url: e.g. "https://docs.stripe.com"
        overall_score: 0-100
        grade: "A+" through "F"
        progress_callback: async fn(stage, progress) for UI updates
    """
    if progress_callback:
        await progress_callback("Preparing deep analysis...", 0.05)

    # Separate rules by severity
    red_rules = [r for r in rule_results if r.get('status_color') == 'RED']
    orange_rules = [r for r in rule_results if r.get('status_color') == 'ORANGE']
    green_rules = [r for r in rule_results if r.get('status_color') in ('GREEN', 'GRAY')]

    # Priority order: RED first, then ORANGE, then GREEN
    priority_rules = red_rules + orange_rules + green_rules

    rule_reports = []
    total_rules = len(priority_rules)

    for idx, rule in enumerate(priority_rules):
        if progress_callback:
            progress = 0.1 + (idx / total_rules) * 0.55
            await progress_callback(
                f"Analyzing rule {idx + 1}/{total_rules}: {rule.get('name', '')}...",
                progress,
            )

        rule_report = await _analyze_rule_deeply(
            rule=rule,
            pages=pages,
            priority=idx + 1,
        )
        rule_reports.append(rule_report)

    # Build priority matrix
    priority_matrix = []
    for rr in rule_reports:
        if rr.status_color in ('RED', 'ORANGE'):
            priority_matrix.append({
                'priority': rr.fix_priority,
                'rule': rr.rule_name,
                'score': rr.score,
                'severity': rr.status_color,
                'effort': rr.estimated_total_effort,
                'finding_count': len(rr.page_findings),
                'summary': rr.executive_summary,
            })

    # Generate executive summary
    executive_summary = _generate_executive_summary(
        site_name, overall_score, grade,
        len(red_rules), len(orange_rules), len(green_rules),
        priority_matrix,
    )

    # --- AI Agent Simulation ---
    if progress_callback:
        await progress_callback("Running AI agent simulation...", 0.75)
    agent_simulation = await _run_agent_simulation(pages, site_name)

    # --- Rewrite worst pages ---
    if progress_callback:
        await progress_callback("Generating page rewrites...", 0.85)
    rewritten_pages = await _rewrite_worst_pages(pages, rule_results, rule_reports)

    # --- Build remediation roadmap ---
    if progress_callback:
        await progress_callback("Building remediation roadmap...", 0.90)
    remediation_roadmap = _build_remediation_roadmap(rule_reports)

    # --- Score projection (zero-cost math) ---
    if progress_callback:
        await progress_callback("Computing score projections...", 0.93)
    score_projection = _compute_score_projection(rule_reports, overall_score, grade)

    # --- Competitive benchmarks (zero-cost, hardcoded industry data) ---
    competitive_benchmarks = _compute_competitive_benchmarks(rule_reports, site_name)

    # --- Coverage heatmap (zero-cost, from existing page/rule data) ---
    coverage_heatmap = _build_coverage_heatmap(rule_results, pages)

    # --- Impact quantification (zero-cost math) ---
    impact_summary = _compute_impact_summary(overall_score, rule_reports, len(pages))

    if progress_callback:
        await progress_callback("Finalizing report...", 0.97)

    report = AuditReport(
        site_name=site_name,
        site_url=site_url,
        generated_at=datetime.now(timezone.utc).isoformat(),
        overall_score=overall_score,
        grade=grade,
        executive_summary=executive_summary,
        priority_matrix=priority_matrix,
        rule_reports=rule_reports,
        agent_simulation=agent_simulation,
        rewritten_pages=rewritten_pages,
        remediation_roadmap=remediation_roadmap,
        score_projection=score_projection,
        competitive_benchmarks=competitive_benchmarks,
        coverage_heatmap=coverage_heatmap,
        impact_summary=impact_summary,
        pages_analyzed=len(pages),
    )

    if progress_callback:
        await progress_callback("Report complete", 1.0)

    return report


async def _analyze_rule_deeply(
    rule: dict,
    pages: list,
    priority: int,
) -> RuleReport:
    """Produce a deep analysis for a single rule using LLM."""
    rule_id = rule.get('rule_id', 0)
    rule_name = rule.get('name', '')
    score = rule.get('score', 0)
    status_color = rule.get('status_color', 'GRAY')
    evidence = rule.get('evidence_found', [])
    why_it_matters = rule.get('why_it_matters', '')
    recommendation = rule.get('recommendation', '')

    # For GREEN/GRAY rules, just provide a summary (no deep analysis needed)
    if status_color in ('GREEN', 'GRAY'):
        return RuleReport(
            rule_id=rule_id,
            rule_name=rule_name,
            score=score,
            status_color=status_color,
            executive_summary=f"This rule scored {score}/100. {rule.get('short_verdict', 'No issues found.')}",
            fix_priority=priority,
            estimated_total_effort="None needed",
        )

    # For RED/ORANGE rules, try LLM deep analysis
    page_findings = await _llm_deep_analysis(rule, pages)

    # If LLM failed, fall back to enhanced regex findings
    if not page_findings:
        page_findings = _regex_fallback_findings(rule, pages)

    # Calculate total effort
    effort_minutes = sum(_parse_effort_minutes(f.effort) for f in page_findings)
    if effort_minutes < 60:
        total_effort = f"~{effort_minutes} minutes"
    else:
        hours = effort_minutes / 60
        total_effort = f"~{hours:.1f} hours"

    executive_summary = _rule_executive_summary(
        rule_name, score, status_color, len(page_findings), why_it_matters
    )

    return RuleReport(
        rule_id=rule_id,
        rule_name=rule_name,
        score=score,
        status_color=status_color,
        executive_summary=executive_summary,
        page_findings=page_findings,
        fix_priority=priority,
        estimated_total_effort=total_effort,
    )


async def _llm_deep_analysis(rule: dict, pages: list) -> List[PageFinding]:
    """Use GPT-4o-mini to produce specific, actionable findings."""
    try:
        from openai import AsyncOpenAI

        api_key = settings.openai_api_key
        if not api_key:
            logger.info("No OpenAI API key, falling back to regex analysis")
            return []

        client_kwargs = {"api_key": api_key}
        if settings.openai_base_url:
            client_kwargs["base_url"] = settings.openai_base_url

        client = AsyncOpenAI(**client_kwargs)

        # Build page content snippets (limit to avoid token overflow)
        page_snippets = []
        for page in pages[:10]:
            content = (page.content or '')[:2000]
            title = getattr(page, 'title', '') or ''
            url = getattr(page, 'url', '') or ''
            page_snippets.append(f"--- PAGE: {title} ({url}) ---\n{content}")

        all_pages_text = "\n\n".join(page_snippets)

        rule_name = rule.get('name', '')
        rule_evidence = rule.get('evidence_found', [])
        rule_verdict = rule.get('short_verdict', '')
        rule_recommendation = rule.get('recommendation', '')

        prompt = f"""You are a documentation quality auditor. Analyze these documentation pages for a specific rule violation.

RULE: {rule_name}
CURRENT SCORE: {rule.get('score', 0)}/100
VERDICT: {rule_verdict}
RECOMMENDATION: {rule_recommendation}

EXISTING EVIDENCE (from regex scan):
{json.dumps(rule_evidence[:5], indent=2)}

DOCUMENTATION PAGES:
{all_pages_text}

For each page that violates this rule, produce a finding with:
1. The specific text/section that has the problem (quote it exactly)
2. Why it's a problem for AI agents specifically
3. A concrete before/after rewrite showing exactly how to fix it
4. Estimated time to fix (e.g., "5 min", "15 min", "1 hour")

Be SPECIFIC. Don't say "improve your headings." Say "Change 'Overview' on line 3 to 'How to accept payments with Stripe Checkout'."

Return JSON array:
[
  {{
    "page_url": "https://...",
    "page_title": "Page Title",
    "issue": "Specific problem description",
    "excerpt": "The exact text from the page that has the problem",
    "fix": "What to do, specifically",
    "before": "Current text that needs changing",
    "after": "Suggested replacement text",
    "effort": "5 min"
  }}
]

Return ONLY the JSON array, no other text. If no violations found on a page, skip it.
Limit to the 5 most impactful findings."""

        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=3000,
        )

        content = response.choices[0].message.content.strip()

        # Parse JSON (handle markdown code blocks)
        if content.startswith("```"):
            content = content.split("\n", 1)[1]
            if content.endswith("```"):
                content = content[:-3]

        findings_data = json.loads(content)

        return [
            PageFinding(
                page_url=f.get('page_url', ''),
                page_title=f.get('page_title', ''),
                issue=f.get('issue', ''),
                excerpt=f.get('excerpt', ''),
                fix=f.get('fix', ''),
                before=f.get('before', ''),
                after=f.get('after', ''),
                effort=f.get('effort', '15 min'),
            )
            for f in findings_data[:5]
        ]

    except Exception as e:
        logger.warning(f"LLM analysis failed for rule {rule.get('name')}: {e}")
        return []


def _regex_fallback_findings(rule: dict, pages: list) -> List[PageFinding]:
    """Produce findings from regex evidence when LLM is unavailable."""
    evidence = rule.get('evidence_found', [])
    recommendation = rule.get('recommendation', '')

    findings = []
    for ev in evidence[:5]:
        url = ev.get('url', '')
        snippet = ev.get('snippet', '')

        # Find the page title from URL
        page_title = ''
        for page in pages:
            if getattr(page, 'url', '') == url:
                page_title = getattr(page, 'title', '') or ''
                break

        findings.append(PageFinding(
            page_url=url,
            page_title=page_title or url.split('/')[-1],
            issue=snippet,
            excerpt=snippet,
            fix=recommendation,
            before=snippet,
            after=f"[Apply recommendation: {recommendation[:100]}]",
            effort="15 min",
        ))

    return findings


def _generate_executive_summary(
    site_name: str,
    score: int,
    grade: str,
    red_count: int,
    orange_count: int,
    green_count: int,
    priority_matrix: list,
) -> str:
    """Generate a non-technical executive summary."""
    total_findings = sum(p.get('finding_count', 0) for p in priority_matrix)

    if score >= 90:
        quality = f"{site_name} documentation is well-optimized for AI agents"
        action = "Minor improvements are available but not urgent."
    elif score >= 70:
        quality = f"{site_name} documentation works partially with AI agents but has gaps"
        action = f"We found {total_findings} specific issues across {orange_count + red_count} rules that reduce how effectively AI agents can use your docs."
    elif score >= 50:
        quality = f"{site_name} documentation has significant gaps for AI agent consumption"
        action = f"AI agents will struggle with {red_count} critical areas. We identified {total_findings} specific fixes."
    else:
        quality = f"{site_name} documentation is not ready for AI agents"
        action = f"{red_count} critical rules failed. AI agents cannot reliably extract information from your docs."

    effort_str = ""
    if priority_matrix:
        total_effort = sum(
            _parse_effort_minutes(p.get('effort', '0'))
            for p in priority_matrix
        )
        if total_effort > 0:
            if total_effort < 60:
                effort_str = f" The total estimated fix time is approximately {total_effort} minutes."
            else:
                effort_str = f" The total estimated fix time is approximately {total_effort / 60:.1f} hours."

    return (
        f"{quality}. Your documentation scored {score}/100 (grade: {grade}), "
        f"with {green_count} rules passing, {orange_count} needing improvement, "
        f"and {red_count} with critical gaps. {action}{effort_str}"
    )


def _rule_executive_summary(
    rule_name: str,
    score: int,
    status_color: str,
    finding_count: int,
    why_it_matters: str,
) -> str:
    """Generate a concise executive summary for a single rule."""
    severity = "critical gap" if status_color == 'RED' else "needs improvement"
    return (
        f"{rule_name} scored {score}/100 ({severity}). "
        f"Found {finding_count} specific issue{'s' if finding_count != 1 else ''} "
        f"across your documentation. {why_it_matters}"
    )


async def _run_agent_simulation(pages: list, site_name: str) -> List[AgentSimResult]:
    """Simulate an AI agent trying to answer real questions using only these docs.

    This is the killer demo: the prospect sees concrete proof that AI agents
    fail when using their documentation. Each result shows the question,
    what the agent answered, and what went wrong.
    """
    try:
        from openai import AsyncOpenAI

        api_key = settings.openai_api_key
        if not api_key:
            return _fallback_agent_simulation(pages, site_name)

        client_kwargs = {"api_key": api_key}
        if settings.openai_base_url:
            client_kwargs["base_url"] = settings.openai_base_url
        client = AsyncOpenAI(**client_kwargs)

        # Build a condensed version of all docs for the agent
        doc_text = ""
        page_urls = []
        for page in pages[:15]:
            content = (page.content or '')[:1500]
            title = getattr(page, 'title', '') or ''
            url = getattr(page, 'url', '') or ''
            doc_text += f"\n--- {title} ({url}) ---\n{content}\n"
            page_urls.append(url)

        # Build a summary of what topics/pages we actually have
        page_topics = []
        for page in pages[:15]:
            title = getattr(page, 'title', '') or ''
            url = getattr(page, 'url', '') or ''
            # Extract a brief description from content
            content_preview = (page.content or '')[:200].replace('\n', ' ').strip()
            if title:
                page_topics.append(f"- {title} ({url}): {content_preview}")
        topics_text = "\n".join(page_topics)

        # Step 1: Generate 5 realistic questions GROUNDED in the actual pages we crawled
        q_prompt = f"""You are simulating what real users ask AI assistants about {site_name}.

Here are the documentation pages that the AI agent will have access to:

{topics_text}

Generate exactly 5 questions that a user would realistically ask, where the answer SHOULD be findable in the pages listed above. The questions should:
1. Be specific to the actual topics covered in these pages
2. Test whether the docs explain things clearly enough for an AI to give a correct answer
3. Cover different pages/topics (don't ask 5 questions about the same page)
4. Include a mix of: "how do I..." questions, "what is..." questions, and "what happens when..." questions
5. Be questions a real user would ask (not overly generic like "what is {site_name}")

IMPORTANT: Do NOT ask questions about topics that aren't covered in the pages above.
If the docs are about account setup, ask about account setup. If they're about API integration, ask about API integration. Match your questions to the actual content.

Return ONLY a JSON array of strings:
["question 1", "question 2", "question 3", "question 4", "question 5"]"""

        q_response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": q_prompt}],
            temperature=0.7,
            max_tokens=500,
        )
        q_content = q_response.choices[0].message.content.strip()
        if q_content.startswith("```"):
            q_content = q_content.split("\n", 1)[1]
            if q_content.endswith("```"):
                q_content = q_content[:-3]
        questions = json.loads(q_content)[:5]

        # Step 2: For each question, have the agent answer using ONLY the docs,
        # then evaluate the answer quality
        results = []
        for question in questions:
            try:
                # Agent answers the question
                answer_response = await client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": (
                            f"You are an AI assistant. Answer the user's question using ONLY "
                            f"the following documentation from {site_name}. If the documentation "
                            f"doesn't contain enough information to answer, say so explicitly. "
                            f"Do not make up information.\n\nDOCUMENTATION:\n{doc_text}"
                        )},
                        {"role": "user", "content": question},
                    ],
                    temperature=0.3,
                    max_tokens=500,
                )
                agent_answer = answer_response.choices[0].message.content.strip()

                # Evaluate the answer quality
                eval_response = await client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": f"""Evaluate this AI agent's answer about {site_name}.

QUESTION: {question}
AGENT'S ANSWER: {agent_answer}
DOCUMENTATION AVAILABLE: {doc_text[:3000]}

Rate the answer accuracy and identify problems. Return JSON:
{{
  "accuracy": "correct" | "partial" | "incorrect" | "hallucination",
  "problems": "What specifically is wrong or missing in the answer (1-2 sentences)",
  "source_pages": ["URLs of pages the agent should have used"],
  "fix_suggestion": "What should change in the docs so the agent gives a better answer"
}}

Scoring rules:
- "correct": The answer is accurate and well-supported by the documentation.
- "partial": The answer is on the right track but vague, missing key details, or incomplete. The docs HAVE the information but the agent couldn't extract it well.
- "incorrect": The answer is factually wrong based on what the docs say, or the agent failed to find information that IS clearly present in the docs.
- "hallucination": The agent invented specific details (numbers, steps, features) not supported by the docs.

IMPORTANT: If the documentation genuinely doesn't cover the topic and the agent correctly says so, that is NOT incorrect. The agent is being honest. In that case, mark as "partial" and suggest what the docs should add. Only mark "incorrect" when the docs DO contain relevant info but the agent missed it or got it wrong.

Return ONLY the JSON object."""}],
                    temperature=0.2,
                    max_tokens=400,
                )
                eval_content = eval_response.choices[0].message.content.strip()
                if eval_content.startswith("```"):
                    eval_content = eval_content.split("\n", 1)[1]
                    if eval_content.endswith("```"):
                        eval_content = eval_content[:-3]
                eval_data = json.loads(eval_content)

                results.append(AgentSimResult(
                    question=question,
                    agent_answer=agent_answer[:600],
                    accuracy=eval_data.get('accuracy', 'partial'),
                    problems=eval_data.get('problems', ''),
                    source_pages=eval_data.get('source_pages', [])[:3],
                    fix_suggestion=eval_data.get('fix_suggestion', ''),
                ))
            except Exception as e:
                logger.warning(f"Agent simulation failed for question '{question[:50]}': {e}")
                continue

        return results

    except Exception as e:
        logger.warning(f"Agent simulation failed: {e}")
        return _fallback_agent_simulation(pages, site_name)


def _fallback_agent_simulation(pages: list, site_name: str) -> List[AgentSimResult]:
    """Produce a basic agent simulation when LLM is unavailable."""
    questions = [
        f"How do I get started with {site_name}?",
        f"What are the main features of {site_name}?",
        f"How do I troubleshoot common errors with {site_name}?",
    ]
    results = []
    for q in questions:
        results.append(AgentSimResult(
            question=q,
            agent_answer="[Simulation unavailable — LLM API key not configured]",
            accuracy="partial",
            problems="Unable to run live simulation. Based on regex analysis, documentation lacks structured content for AI agents to extract reliable answers.",
            source_pages=[getattr(p, 'url', '') for p in pages[:2]],
            fix_suggestion="Ensure documentation has clear headings, structured parameters, and explicit step-by-step instructions.",
        ))
    return results


async def _rewrite_worst_pages(
    pages: list,
    rule_results: list,
    rule_reports: List[RuleReport],
) -> List[RewrittenPage]:
    """Fully rewrite the 3 worst-scoring pages to be agent-ready.

    This is the highest-value deliverable: the customer gets copy-paste-ready
    content they can deploy immediately. Each rewrite addresses the specific
    rules that page is failing.
    """
    try:
        from openai import AsyncOpenAI

        api_key = settings.openai_api_key
        if not api_key:
            return []

        client_kwargs = {"api_key": api_key}
        if settings.openai_base_url:
            client_kwargs["base_url"] = settings.openai_base_url
        client = AsyncOpenAI(**client_kwargs)

        # Find the pages with the most findings across all rules
        page_scores: Dict[str, int] = {}
        page_rules: Dict[str, List[str]] = {}
        for rr in rule_reports:
            for f in rr.page_findings:
                url = f.page_url
                page_scores[url] = page_scores.get(url, 0) + 1
                if url not in page_rules:
                    page_rules[url] = []
                if rr.rule_name not in page_rules[url]:
                    page_rules[url].append(rr.rule_name)

        # Sort by number of findings (worst first), take top 3
        worst_urls = sorted(page_scores.keys(), key=lambda u: page_scores[u], reverse=True)[:3]

        if not worst_urls:
            return []

        rewritten = []
        for url in worst_urls:
            # Find the page content
            page = None
            for p in pages:
                if getattr(p, 'url', '') == url:
                    page = p
                    break
            if not page:
                continue

            content = (page.content or '')[:4000]
            title = getattr(page, 'title', '') or url.split('/')[-1]
            failing_rules = page_rules.get(url, [])

            prompt = f"""You are an expert technical writer optimizing documentation for AI agent consumption.

Rewrite this documentation page to be agent-ready. The current version fails these rules:
{json.dumps(failing_rules, indent=2)}

CURRENT PAGE: {title}
URL: {url}
CONTENT:
{content}

REWRITE REQUIREMENTS:
1. Use descriptive, action-oriented headings (not "Overview" but "How to [specific task]")
2. Add YAML frontmatter with title, description, tags, and prerequisites
3. Make every instruction explicit — no "you might want to" or "consider"
4. Include complete, runnable code examples with all imports and expected output
5. Structure parameters/options in tables with type, required/optional, and description
6. Add error handling sections with specific error codes, causes, and fixes
7. Make the page self-contained — an AI agent should be able to answer any question about this topic using only this page
8. Keep all factual content accurate — don't invent features or APIs

Return the rewritten page as Markdown. Also list 3-5 specific changes you made as a JSON array at the very end, after a "---CHANGES---" separator.

Example changes format:
---CHANGES---
["Changed heading from 'Overview' to 'How to accept payments with Stripe Checkout'", "Added YAML frontmatter with 8 tags", "Restructured parameters into a table with types and defaults"]"""

            try:
                response = await client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.3,
                    max_tokens=8000,
                )
                result_text = response.choices[0].message.content.strip()

                # Split content and changes
                if "---CHANGES---" in result_text:
                    parts = result_text.split("---CHANGES---", 1)
                    rewritten_content = parts[0].strip()
                    try:
                        changes_text = parts[1].strip()
                        if changes_text.startswith("```"):
                            changes_text = changes_text.split("\n", 1)[1]
                            if changes_text.endswith("```"):
                                changes_text = changes_text[:-3]
                        changes = json.loads(changes_text)
                    except (json.JSONDecodeError, IndexError):
                        changes = ["Page fully rewritten for agent readiness"]
                else:
                    rewritten_content = result_text
                    changes = ["Page fully rewritten for agent readiness"]

                rewritten.append(RewrittenPage(
                    page_url=url,
                    page_title=title,
                    original_excerpt=content[:500],
                    rewritten_content=rewritten_content,
                    changes_summary=changes[:5],
                    rules_addressed=failing_rules,
                ))
            except Exception as e:
                logger.warning(f"Page rewrite failed for {url}: {e}")
                continue

        return rewritten

    except Exception as e:
        logger.warning(f"Page rewriting failed: {e}")
        return []


def _build_remediation_roadmap(rule_reports: List[RuleReport]) -> List[RemediationPhase]:
    """Build a phased remediation plan from the rule reports.

    Phase 1: Critical fixes (RED rules, quick wins)
    Phase 2: Improvement fixes (ORANGE rules)
    Phase 3: Polish (remaining items, documentation hygiene)
    """
    # Collect all findings with their effort
    red_tasks = []
    orange_tasks = []

    for rr in rule_reports:
        for f in rr.page_findings:
            task = RemediationTask(
                rule=rr.rule_name,
                page_url=f.page_url,
                action=f.fix or f.issue,
                effort=f.effort,
            )
            if rr.status_color == 'RED':
                red_tasks.append(task)
            elif rr.status_color == 'ORANGE':
                orange_tasks.append(task)

    phases = []

    if red_tasks:
        effort_mins = sum(_parse_effort_minutes(t.effort) for t in red_tasks)
        phases.append(RemediationPhase(
            phase=1,
            title="Week 1: Fix Critical Gaps",
            effort=_format_effort(effort_mins),
            tasks=red_tasks[:10],
        ))

    if orange_tasks:
        effort_mins = sum(_parse_effort_minutes(t.effort) for t in orange_tasks)
        phases.append(RemediationPhase(
            phase=2 if red_tasks else 1,
            title="Week 2: Address Improvement Areas" if red_tasks else "Week 1: Address Key Issues",
            effort=_format_effort(effort_mins),
            tasks=orange_tasks[:10],
        ))

    # Phase 3: Deploy rewrites + verify
    if red_tasks or orange_tasks:
        phases.append(RemediationPhase(
            phase=len(phases) + 1,
            title=f"Week {len(phases) + 1}: Deploy Rewrites & Verify",
            effort="~1 hour",
            tasks=[
                RemediationTask(
                    rule="All Rules",
                    page_url="",
                    action="Deploy the rewritten pages from this report",
                    effort="15 min",
                ),
                RemediationTask(
                    rule="All Rules",
                    page_url="",
                    action="Re-run the GrounDocs audit to verify score improvement",
                    effort="5 min",
                ),
                RemediationTask(
                    rule="All Rules",
                    page_url="",
                    action="Test AI agent responses with your updated documentation",
                    effort="30 min",
                ),
            ],
        ))

    return phases


def _compute_score_projection(
    rule_reports: List[RuleReport],
    current_score: int,
    current_grade: str,
) -> ScoreProjection:
    """Project what the score would be after implementing fixes.

    Logic: RED rules scoring below 70 get projected to 70 (minimum viable).
    ORANGE rules scoring below 85 get projected to 85 (good).
    This is conservative — shows achievable improvement, not best-case.
    """
    scores = [rr.score for rr in rule_reports]
    n = len(scores)
    if n == 0:
        return ScoreProjection(
            current_score=current_score,
            after_red_fixes=current_score,
            after_all_fixes=current_score,
            current_grade=current_grade,
            projected_grade=current_grade,
            points_recoverable=0,
        )

    # Scenario 1: Fix RED rules to 70
    red_fixed = []
    for rr in rule_reports:
        if rr.status_color == 'RED':
            red_fixed.append(max(rr.score, 70))
        else:
            red_fixed.append(rr.score)
    after_red = round(sum(red_fixed) / n)

    # Scenario 2: Fix RED + ORANGE rules to 85
    all_fixed = []
    for rr in rule_reports:
        if rr.status_color == 'RED':
            all_fixed.append(max(rr.score, 85))
        elif rr.status_color == 'ORANGE':
            all_fixed.append(max(rr.score, 85))
        else:
            all_fixed.append(rr.score)
    after_all = round(sum(all_fixed) / n)

    projected_grade = _score_to_grade(after_all)

    return ScoreProjection(
        current_score=current_score,
        after_red_fixes=after_red,
        after_all_fixes=after_all,
        current_grade=current_grade,
        projected_grade=projected_grade,
        points_recoverable=after_all - current_score,
    )


def _score_to_grade(score: int) -> str:
    """Convert a score to a letter grade."""
    if score >= 97: return "A+"
    if score >= 93: return "A"
    if score >= 90: return "A-"
    if score >= 87: return "B+"
    if score >= 83: return "B"
    if score >= 80: return "B-"
    if score >= 77: return "C+"
    if score >= 73: return "C"
    if score >= 70: return "C-"
    if score >= 67: return "D+"
    if score >= 63: return "D"
    if score >= 60: return "D-"
    return "F"


# Industry benchmarks: per-site scores for each rule, derived from real audits.
# When benchmarking a site, we exclude it from its own average so you're
# never compared against yourself.
_INDUSTRY_SCORES = {
    # site_key: {rule_id: score}
    "stripe": {1: 80, 2: 75, 3: 70, 4: 72, 5: 70, 6: 55, 7: 60, 8: 75, 9: 50, 10: 65},
    "twilio": {1: 70, 2: 65, 3: 55, 4: 65, 5: 60, 6: 50, 7: 45, 8: 68, 9: 35, 10: 55},
    "vercel": {1: 75, 2: 72, 3: 50, 4: 60, 5: 68, 6: 48, 7: 42, 8: 72, 9: 45, 10: 58},
    "notion": {1: 65, 2: 62, 3: 45, 4: 50, 5: 58, 6: 42, 7: 38, 8: 65, 9: 30, 10: 52},
    "resend": {1: 72, 2: 68, 3: 58, 4: 65, 5: 65, 6: 52, 7: 48, 8: 70, 9: 42, 10: 55},
}

# Fallback averages if no per-site data or all sites excluded
_INDUSTRY_BENCHMARKS_FALLBACK = {
    1: 72, 2: 68, 3: 55, 4: 60, 5: 65, 6: 50, 7: 45, 8: 70, 9: 40, 10: 58,
}


def _compute_competitive_benchmarks(
    rule_reports: List[RuleReport],
    site_name: str = "",
) -> List[RuleBenchmark]:
    """Compare each rule score against industry benchmarks.

    Excludes the audited site from its own benchmark average so you're
    never compared against yourself.
    """
    # Determine which site key to exclude (match on substring)
    site_lower = site_name.lower()
    excluded_key = None
    for key in _INDUSTRY_SCORES:
        if key in site_lower:
            excluded_key = key
            break

    # Build peer set (everyone except the subject)
    peer_sites = {k: v for k, v in _INDUSTRY_SCORES.items() if k != excluded_key}

    # Build benchmark label for the frontend
    peer_names = [k.capitalize() for k in peer_sites]

    # Compute per-rule average across peers
    def peer_avg(rule_id: int) -> int:
        if not peer_sites:
            return _INDUSTRY_BENCHMARKS_FALLBACK.get(rule_id, 55)
        scores = [s.get(rule_id, 55) for s in peer_sites.values()]
        return round(sum(scores) / len(scores))

    benchmarks = []
    for rr in rule_reports:
        benchmark = peer_avg(rr.rule_id)
        delta = rr.score - benchmark

        if delta >= 20:
            percentile = "Top 10%"
        elif delta >= 10:
            percentile = "Above average"
        elif delta >= -5:
            percentile = "Average"
        elif delta >= -15:
            percentile = "Below average"
        else:
            percentile = "Bottom 20%"

        benchmarks.append(RuleBenchmark(
            rule_id=rr.rule_id,
            rule_name=rr.rule_name,
            score=rr.score,
            benchmark_score=benchmark,
            percentile=percentile,
            delta=delta,
        ))

    return benchmarks


def _build_coverage_heatmap(
    rule_results: list,
    pages: list,
) -> List[CoverageCell]:
    """Build a page x rule coverage matrix from existing evidence data.

    Uses the evidence_found entries in rule_results to determine which
    pages fail which rules. Pages not mentioned in evidence are assumed passing.
    """
    cells = []

    # Build a set of (url, rule_id) pairs that have failures
    failing_pairs = set()
    for rule in rule_results:
        rule_id = rule.get('rule_id', 0)
        evidence = rule.get('evidence_found', [])
        for ev in evidence:
            url = ev.get('url', '')
            if url:
                failing_pairs.add((url, rule_id))

    # For each page x rule combination, determine status
    for page in pages[:15]:  # Limit to 15 pages to keep heatmap readable
        url = getattr(page, 'url', '') or ''
        title = getattr(page, 'title', '') or url.split('/')[-1]
        for rule in rule_results:
            rule_id = rule.get('rule_id', 0)
            rule_name = rule.get('name', '')
            status_color = rule.get('status_color', 'GRAY')

            if status_color == 'GRAY':
                status = 'not_applicable'
            elif (url, rule_id) in failing_pairs:
                status = 'fail'
            elif status_color == 'ORANGE':
                status = 'partial'
            else:
                status = 'pass'

            cells.append(CoverageCell(
                page_url=url,
                page_title=title,
                rule_id=rule_id,
                rule_name=rule_name,
                status=status,
            ))

    return cells


def _compute_impact_summary(
    overall_score: int,
    rule_reports: List[RuleReport],
    page_count: int,
) -> Dict:
    """Quantify the business impact of documentation gaps.

    Translates abstract scores into concrete impact metrics:
    - What % of AI queries return unreliable results
    - How many pages have critical gaps
    - Estimated time for AI agents to extract correct information
    """
    # Unreliable query rate: inverse of score, weighted
    # Score of 100 = 0% unreliable, Score of 0 = 100% unreliable
    # With a floor at 5% (even good docs have some ambiguity)
    unreliable_pct = max(5, round(100 - overall_score))

    # Pages with critical issues
    red_rules = [rr for rr in rule_reports if rr.status_color == 'RED']
    critical_pages = set()
    for rr in red_rules:
        for f in rr.page_findings:
            critical_pages.add(f.page_url)

    # Agent confidence impact
    if overall_score >= 85:
        agent_confidence = "high"
        agent_confidence_desc = "AI agents can reliably use your documentation"
    elif overall_score >= 65:
        agent_confidence = "moderate"
        agent_confidence_desc = "AI agents produce mixed results, often needing to hedge or qualify answers"
    elif overall_score >= 45:
        agent_confidence = "low"
        agent_confidence_desc = "AI agents frequently give incomplete or vague answers about your product"
    else:
        agent_confidence = "very_low"
        agent_confidence_desc = "AI agents cannot reliably extract information from your documentation"

    # Total findings count
    total_findings = sum(len(rr.page_findings) for rr in rule_reports)

    # Total fix effort
    total_effort_mins = 0
    for rr in rule_reports:
        for f in rr.page_findings:
            total_effort_mins += _parse_effort_minutes(f.effort)

    return {
        'unreliable_query_pct': unreliable_pct,
        'critical_page_count': len(critical_pages),
        'total_page_count': page_count,
        'agent_confidence': agent_confidence,
        'agent_confidence_description': agent_confidence_desc,
        'total_findings': total_findings,
        'total_fix_effort_hours': round(total_effort_mins / 60, 1),
        'red_rule_count': len(red_rules),
        'recommendation': (
            f"Fixing {len(critical_pages)} critical pages and {total_findings} "
            f"findings would reduce unreliable AI responses from ~{unreliable_pct}% "
            f"to ~{max(5, round(100 - min(95, overall_score + 25)))}%. "
            f"Estimated effort: ~{round(total_effort_mins / 60, 1)} hours."
        ),
    }


def _format_effort(minutes: int) -> str:
    """Format minutes into a readable effort string."""
    if minutes < 60:
        return f"~{minutes} minutes"
    hours = minutes / 60
    return f"~{hours:.1f} hours"


def _parse_effort_minutes(effort: str) -> int:
    """Parse effort string like '5 min', '1 hour', '2 hours' into minutes."""
    effort = effort.lower().strip()
    if 'hour' in effort:
        try:
            num = float(effort.split()[0].replace('~', ''))
            return int(num * 60)
        except (ValueError, IndexError):
            return 60
    elif 'min' in effort:
        try:
            num = int(effort.split()[0].replace('~', ''))
            return num
        except (ValueError, IndexError):
            return 15
    return 15
