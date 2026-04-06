"""
Agent-Readiness Audit Analyzer

Evaluates documentation pages against 10 audit rules that determine whether
AI agents (Claude, OpenAI, Cursor, etc.) can effectively use the documentation.

This is the CORE evaluation engine used by:
- Free audit: scores + top 3 issues
- Paid audit ($99): per-rule evidence, recommendations, priority matrix
"""

import re
import logging
from typing import List, Dict
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)


@dataclass
class RuleResult:
    """Result of evaluating a single audit rule across all pages."""
    rule_id: int
    name: str
    short_name: str
    category: str
    score: int  # 0-100
    status_color: str  # RED/ORANGE/GREEN/GRAY
    short_verdict: str  # 1-line summary
    evidence_found: list = field(default_factory=list)  # [{url, snippet}]
    why_it_matters: str = ''
    recommendation: str = ''
    confidence: str = 'medium'  # high/medium/low
    pages_checked: int = 0
    pages_passing: int = 0
    # Legacy compat fields
    status: str = ''  # pass/warning/fail (derived)
    finding: str = ''  # alias for short_verdict

    def to_dict(self) -> dict:
        return {
            'rule_id': self.rule_id,
            'name': self.name,
            'short_name': self.short_name,
            'category': self.category,
            'score': self.score,
            'status_color': self.status_color,
            'short_verdict': self.short_verdict,
            'evidence_found': self.evidence_found,
            'why_it_matters': self.why_it_matters,
            'recommendation': self.recommendation,
            'confidence': self.confidence,
            'pages_checked': self.pages_checked,
            'pages_passing': self.pages_passing,
            # Legacy
            'status': self.status,
            'finding': self.finding,
        }


@dataclass
class RuleAnalysisResult:
    """Complete result of analyzing documentation against all 10 audit rules."""
    rule_results: List[RuleResult]
    overall_score: int
    grade: str
    components: Dict[str, int]  # {rule_short_name: score} for 10 rules
    top_issues: List[dict]

    def to_dict(self) -> dict:
        return {
            'rule_results': [r.to_dict() for r in self.rule_results],
            'overall_score': self.overall_score,
            'grade': self.grade,
            'components': self.components,
            'top_issues': self.top_issues,
        }


GRADE_BOUNDARIES = [
    (97, 'A+'), (93, 'A'), (90, 'A-'),
    (87, 'B+'), (83, 'B'), (80, 'B-'),
    (77, 'C+'), (73, 'C'), (70, 'C-'),
    (60, 'D'), (0, 'F'),
]


def _score_to_color(score: int, has_data: bool = True) -> str:
    """Convert a 0-100 score to RED/ORANGE/GREEN/GRAY."""
    if not has_data:
        return 'GRAY'
    if score < 30:
        return 'RED'
    if score < 70:
        return 'ORANGE'
    return 'GREEN'


def _color_to_legacy_status(color: str) -> str:
    """Convert color to legacy pass/warning/fail for backward compat."""
    if color == 'GREEN':
        return 'pass'
    if color == 'ORANGE':
        return 'warning'
    return 'fail'


class AgentReadinessAnalyzer:
    """Evaluates documentation against the 10 agent-readiness audit rules.

    Each rule is evaluated across all crawled pages. The result includes:
    - A score per rule (0-100)
    - A status color (RED/ORANGE/GREEN/GRAY)
    - Evidence (specific URLs and snippets)
    - Why it matters (for non-technical stakeholders)
    - Actionable recommendation
    """

    def analyze(self, pages: list) -> RuleAnalysisResult:
        """Analyze pages against all 10 audit rules.

        Args:
            pages: List of crawled Page objects (from crawler.py)

        Returns:
            RuleAnalysisResult with per-rule scores, components, and grade
        """
        if not pages:
            return self._empty_result()

        # Pre-compute cross-page data
        all_content = ' '.join(p.content or '' for p in pages)
        all_content_lower = all_content.lower()

        # Evaluate each rule
        rule_results = [
            self._audit_01_self_contained(pages),
            self._audit_02_clear_headings(pages),
            self._audit_03_structured_params(pages),
            self._audit_04_runnable_examples(pages),
            self._audit_05_explicit_prerequisites(pages),
            self._audit_06_error_handling(pages),
            self._audit_07_consistent_terminology(pages, all_content_lower),
            self._audit_08_versioning_freshness(pages),
            self._audit_09_machine_readable(pages, all_content_lower),
            self._audit_10_semantic_structure(pages),
        ]

        # Calculate components (one entry per rule)
        components = {r.short_name: r.score for r in rule_results}

        # Overall score: equal-weight average of all 10 rules
        overall = round(sum(r.score for r in rule_results) / len(rule_results))

        # Determine grade
        grade = 'F'
        for boundary, g in GRADE_BOUNDARIES:
            if overall >= boundary:
                grade = g
                break

        # Generate top issues from RED/ORANGE rules
        top_issues = self._generate_top_issues(rule_results)

        return RuleAnalysisResult(
            rule_results=rule_results,
            overall_score=overall,
            grade=grade,
            components=components,
            top_issues=top_issues,
        )

    # =========================================================================
    # AUDIT RULE EVALUATORS (10 rules)
    # =========================================================================

    def _audit_01_self_contained(self, pages: list) -> RuleResult:
        """Rule 1: Self-contained sections.

        Can an agent use a section without needing 3 other pages?
        Merges old rules: R1 (vague refs), R11 (cross-refs), R17 (chunk size).
        """
        vague_patterns = re.compile(
            r'\bsee\s+(above|previous|earlier)\b|'
            r'\bas\s+(mentioned|described|noted|shown|discussed)\s+(above|earlier|previously)\b|'
            r'\brefer\s+to\s+(the\s+)?(above|previous)\b|'
            r'\bthe\s+previous\s+(section|example|step)\b',
            re.IGNORECASE
        )
        bad_link_patterns = re.compile(
            r'\b(click\s+here|see\s+here|learn\s+more|read\s+more|more\s+info)\b',
            re.IGNORECASE
        )

        passing = 0
        evidence = []
        for page in pages:
            content = page.content or ''
            has_vague = vague_patterns.search(content)
            has_bad_links = bad_link_patterns.search(content)

            # Also check chunk size (too long = hard for RAG)
            word_count = len(content.split())
            heading_count = len(page.heading_hierarchy or [])
            too_long = word_count > 5000 and (heading_count < 3 if word_count > 2000 else False)

            if not has_vague and not has_bad_links and not too_long:
                passing += 1
            else:
                problems = []
                if has_vague:
                    match = vague_patterns.search(content)
                    problems.append(f'vague reference: "{match.group()}"')
                if has_bad_links:
                    match = bad_link_patterns.search(content)
                    problems.append(f'non-descriptive link: "{match.group()}"')
                if too_long:
                    problems.append(f'page is {word_count} words with only {heading_count} headings')
                if len(evidence) < 5:
                    evidence.append({
                        'url': getattr(page, 'url', ''),
                        'snippet': '; '.join(problems),
                    })

        score = round(passing / len(pages) * 100) if pages else 0
        color = _score_to_color(score)

        return RuleResult(
            rule_id=1,
            name='Self-Contained Sections',
            short_name='self_contained',
            category='structure',
            score=score,
            status_color=color,
            short_verdict=f'{passing}/{len(pages)} pages are self-contained (no vague references or "click here" links)',
            evidence_found=evidence,
            why_it_matters='AI agents retrieve individual pages or sections. If a section says "see above" or "click here," the agent gets incomplete context and produces wrong answers.',
            recommendation='Replace vague references with inline context. Instead of "see above," restate the key point. Instead of "click here," use descriptive link text like "See the Authentication Guide."',
            confidence='high',
            pages_checked=len(pages),
            pages_passing=passing,
            status=_color_to_legacy_status(color),
            finding=f'{passing}/{len(pages)} pages are self-contained',
        )

    def _audit_02_clear_headings(self, pages: list) -> RuleResult:
        """Rule 2: Clear headings & hierarchy.

        Do headings describe what the section covers?
        Merges old rules: R2 (action headings), R18 (intent first).
        """
        action_patterns = re.compile(
            r'\b(how\s+to|create|send|configure|set\s*up|install|authenticate|deploy|'
            r'handle|verify|migrate|troubleshoot|debug|retry|list|get|update|delete|'
            r'build|connect|test|monitor|manage|enable|disable|upgrade)\b',
            re.IGNORECASE
        )

        total_headings = 0
        action_headings = 0
        evidence = []
        non_action_examples = []

        for page in pages:
            if page.heading_hierarchy:
                for h in page.heading_hierarchy:
                    text = h.get('text', '')
                    total_headings += 1
                    if action_patterns.search(text):
                        action_headings += 1
                    elif text and len(non_action_examples) < 5:
                        non_action_examples.append({
                            'url': getattr(page, 'url', ''),
                            'snippet': f'Heading: "{text}" — not task-oriented',
                        })

        # Also check intent-before-mechanics
        intent_pages = 0
        for page in pages:
            content = (page.content or '')[:500].lower()
            if any(kw in content for kw in [
                'this guide', 'this page', 'in this', 'learn how',
                'you can use', 'allows you to', 'enables you to',
                'purpose', 'overview', 'what you\'ll',
            ]):
                intent_pages += 1

        if total_headings == 0:
            score = 0
            verdict = 'No headings found — documentation has no structure'
            evidence = [{'url': '', 'snippet': 'No heading hierarchy detected in any crawled page'}]
        else:
            heading_ratio = action_headings / total_headings
            intent_ratio = intent_pages / len(pages) if pages else 0
            # Weighted: 70% heading quality, 30% intent-first
            score = min(100, round((heading_ratio * 0.7 + intent_ratio * 0.3) * 100 * 1.3))
            verdict = f'{action_headings}/{total_headings} headings are task-oriented; {intent_pages}/{len(pages)} pages explain purpose before mechanics'
            evidence = non_action_examples[:5]

        color = _score_to_color(score, has_data=total_headings > 0)

        return RuleResult(
            rule_id=2,
            name='Clear Headings & Hierarchy',
            short_name='clear_headings',
            category='structure',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='AI agents use headings to find relevant sections. Vague headings like "Overview" or "Details" force agents to read entire pages, wasting tokens and increasing error rates.',
            recommendation='Rewrite headings to describe the task: "Create a Payment Intent" instead of "Payment Intents." Start each page with a 1-sentence purpose statement before diving into code.',
            confidence='high',
            pages_checked=len(pages),
            pages_passing=action_headings,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_03_structured_params(self, pages: list) -> RuleResult:
        """Rule 3: Structured parameters & fields.

        Are API params in tables/lists, not buried in prose?
        """
        param_keywords = re.compile(
            r'\b(parameter|argument|option|field|property|attribute)\b', re.IGNORECASE
        )
        table_pattern = re.compile(r'\|.*\|.*\|')

        pages_with_params = 0
        pages_with_tables = 0
        evidence = []

        for page in pages:
            content = page.content or ''
            if param_keywords.search(content):
                pages_with_params += 1
                has_markdown_table = bool(table_pattern.search(content))
                has_html_table = getattr(page, 'has_tables', False)
                if has_markdown_table or has_html_table:
                    pages_with_tables += 1
                elif len(evidence) < 5:
                    evidence.append({
                        'url': getattr(page, 'url', ''),
                        'snippet': 'Parameters mentioned but not in a table or structured list',
                    })

        if pages_with_params == 0:
            score = 70  # Neutral — no params to document
            verdict = 'No parameter documentation detected'
            color = _score_to_color(score, has_data=False)
            confidence = 'low'
        else:
            ratio = pages_with_tables / pages_with_params
            score = round(ratio * 100)
            verdict = f'{pages_with_tables}/{pages_with_params} pages with parameters use structured tables'
            color = _score_to_color(score)
            confidence = 'high'

        return RuleResult(
            rule_id=3,
            name='Structured Parameters & Fields',
            short_name='structured_params',
            category='api',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='Agents need to extract parameter names, types, and requirements to generate correct API calls. Parameters buried in prose paragraphs are frequently missed or misinterpreted.',
            recommendation='Present every API parameter in a table with columns: Name, Type, Required, Description. Use consistent formatting across all endpoints.',
            confidence=confidence,
            pages_checked=pages_with_params,
            pages_passing=pages_with_tables,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_04_runnable_examples(self, pages: list) -> RuleResult:
        """Rule 4: Runnable examples.

        Are there copy-paste-ready code blocks?
        Merges old rules: R4 (complete code) + R10 (expected outputs).
        """
        import_patterns = re.compile(r'\b(import|require|from|include|using|use)\b')
        output_patterns = re.compile(
            r'\b(response|output|returns?|result|expected\s+output|'
            r'example\s+response|sample\s+response|will\s+return)\b',
            re.IGNORECASE
        )

        pages_with_code = 0
        pages_with_complete = 0
        pages_with_outputs = 0
        evidence = []

        for page in pages:
            if page.code_blocks and len(page.code_blocks) > 0:
                pages_with_code += 1

                has_imports = any(
                    import_patterns.search(cb.get('code', ''))
                    for cb in page.code_blocks
                )
                has_lang = any(
                    cb.get('language') and cb['language'] != 'text'
                    for cb in page.code_blocks
                )
                has_outputs = output_patterns.search(page.content or '')

                if has_imports or has_lang:
                    pages_with_complete += 1
                if has_outputs:
                    pages_with_outputs += 1

                if not (has_imports or has_lang) and len(evidence) < 5:
                    evidence.append({
                        'url': getattr(page, 'url', ''),
                        'snippet': 'Code blocks lack language tags and import statements — not copy-paste ready',
                    })

        if pages_with_code == 0:
            score = 20
            verdict = 'No code examples found in any page'
            evidence = [{'url': '', 'snippet': 'No code blocks detected across all crawled pages'}]
            color = 'RED'
        else:
            code_ratio = pages_with_complete / pages_with_code
            output_ratio = pages_with_outputs / pages_with_code
            # 70% code completeness, 30% output documentation
            score = round((code_ratio * 0.7 + output_ratio * 0.3) * 100)
            verdict = f'{pages_with_complete}/{pages_with_code} pages have complete code examples; {pages_with_outputs}/{pages_with_code} show expected outputs'
            color = _score_to_color(score)

        return RuleResult(
            rule_id=4,
            name='Runnable Examples',
            short_name='runnable_examples',
            category='code',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='Agents generate code by adapting examples from docs. Incomplete examples (missing imports, no language tag, no expected output) cause agents to produce broken code that frustrates developers.',
            recommendation='Every code example should include: (1) language tag on the code block, (2) all necessary import statements, (3) expected output or response. Make every example copy-paste ready.',
            confidence='high' if pages_with_code > 0 else 'low',
            pages_checked=pages_with_code,
            pages_passing=pages_with_complete,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_05_explicit_prerequisites(self, pages: list) -> RuleResult:
        """Rule 5: Explicit prerequisites.

        Does each guide state what's needed before starting?
        Merges old rules: R9 (prerequisites) + R5 (explicit language).
        """
        prereq_patterns = re.compile(
            r'\b(prerequisite|before\s+you\s+begin|before\s+you\s+start|'
            r'requirements?|what\s+you\s+need|what\s+you\'ll\s+need|'
            r'before\s+starting|you\'ll\s+need|you\s+need\s+to\s+have|'
            r'you\s+need\s+a|you\s+must\s+have|must\s+have\s+a|'
            r'make\s+sure\s+you\s+have|make\s+sure\s+you\'ve|'
            r'ensure\s+you\s+have|ensure\s+that\s+you|'
            r'set\s+up\s+your|sign\s+up\s+for|create\s+an?\s+account|'
            r'required|requires?\s+a|need\s+an?\s+account|'
            r'first,?\s+you\s+(need|must|should)|'
            r'to\s+follow\s+this|to\s+complete\s+this|'
            r'to\s+get\s+started|getting\s+started)\b',
            re.IGNORECASE
        )
        vague_patterns = re.compile(
            r'\b(typically|usually|simply|obviously|you\s+may\s+want\s+to|'
            r'it\s+works\s+like|as\s+you\s+might\s+expect|you\s+just\s+need\s+to|'
            r'it\'s\s+easy\s+to)\b',
            re.IGNORECASE
        )

        # Focus on guide/how-to pages
        how_to_pages = [p for p in pages if any(
            kw in (p.title or '').lower()
            for kw in ['how', 'guide', 'tutorial', 'start', 'setup', 'install',
                        'quick', 'get started', 'getting started', 'build',
                        'create', 'set up', 'configure', 'integrate', 'accept']
        )]
        if not how_to_pages:
            how_to_pages = pages

        passing = 0
        evidence = []
        for page in how_to_pages:
            content = page.content or ''
            has_prereqs = prereq_patterns.search(content)
            vague_matches = vague_patterns.findall(content)
            has_vague = len(vague_matches) > 2

            if has_prereqs and not has_vague:
                passing += 1
            else:
                problems = []
                if not has_prereqs:
                    problems.append('no prerequisites stated')
                if has_vague:
                    problems.append(f'{len(vague_matches)} vague phrases (e.g., "{vague_matches[0]}")')
                if len(evidence) < 5:
                    evidence.append({
                        'url': getattr(page, 'url', ''),
                        'snippet': '; '.join(problems),
                    })

        score = round(passing / len(how_to_pages) * 100) if how_to_pages else 0
        color = _score_to_color(score)

        return RuleResult(
            rule_id=5,
            name='Explicit Prerequisites',
            short_name='explicit_prerequisites',
            category='clarity',
            score=score,
            status_color=color,
            short_verdict=f'{passing}/{len(how_to_pages)} guide pages state prerequisites and use precise language',
            evidence_found=evidence,
            why_it_matters='When an agent follows a guide without knowing prerequisites, it generates instructions that fail at step 1. Vague language like "simply" or "obviously" hides missing context.',
            recommendation='Start every guide with a "Prerequisites" or "Before you begin" section listing exactly what\'s needed (API keys, installed packages, permissions). Replace vague phrases with specific instructions.',
            confidence='high',
            pages_checked=len(how_to_pages),
            pages_passing=passing,
            status=_color_to_legacy_status(color),
            finding=f'{passing}/{len(how_to_pages)} guide pages state prerequisites explicitly',
        )

    def _audit_06_error_handling(self, pages: list) -> RuleResult:
        """Rule 6: Error handling guidance.

        Are common errors and fixes documented?
        """
        error_patterns = re.compile(
            r'\b(error\s+code|status\s+code|error\s+message|troubleshoot|'
            r'common\s+errors|error\s+handling|exception|4[0-9]{2}|5[0-9]{2})\b',
            re.IGNORECASE
        )
        fix_patterns = re.compile(
            r'\b(fix|solution|resolve|how\s+to\s+fix|workaround|remedy|'
            r'recovery|retry|fallback)\b',
            re.IGNORECASE
        )

        pages_with_errors = 0
        pages_with_fixes = 0
        evidence = []

        for page in pages:
            content = page.content or ''
            has_errors = error_patterns.search(content)
            has_fixes = fix_patterns.search(content)

            if has_errors:
                pages_with_errors += 1
                if has_fixes:
                    pages_with_fixes += 1
                elif len(evidence) < 5:
                    evidence.append({
                        'url': getattr(page, 'url', ''),
                        'snippet': 'Error codes mentioned but no resolution steps provided',
                    })

        if pages_with_errors > 0 and pages_with_fixes > 0:
            score = min(100, round((pages_with_fixes / max(pages_with_errors, 1)) * 100))
            verdict = f'{pages_with_fixes}/{pages_with_errors} pages with error references include resolution steps'
        elif pages_with_errors > 0:
            score = 35
            verdict = f'Error codes mentioned on {pages_with_errors} pages but no structured fix/resolution docs'
        else:
            score = 15
            verdict = 'No error documentation found'
            evidence = [{'url': '', 'snippet': 'No error codes, status codes, or troubleshooting content detected'}]

        color = _score_to_color(score)

        return RuleResult(
            rule_id=6,
            name='Error Handling Guidance',
            short_name='error_handling',
            category='code',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='When agents encounter errors, they need documented solutions. Without error docs, agents either hallucinate fixes or tell users to "contact support" — neither is helpful.',
            recommendation='Create a dedicated troubleshooting page listing common error codes, what triggers them, and how to resolve each one. Include the exact error message text so agents can match it.',
            confidence='high' if pages_with_errors > 0 else 'medium',
            pages_checked=len(pages),
            pages_passing=pages_with_fixes,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_07_consistent_terminology(self, pages: list, all_content_lower: str) -> RuleResult:
        """Rule 7: Consistent terminology.

        Same term = same meaning across docs?
        Merges old rules: R7 (terminology), R16 (anti-patterns), R12 (content types).
        """
        # Terminology consistency check
        term_groups = [
            (['workspace', 'organization', 'org', 'team', 'project'], 'workspace entity'),
            (['token', 'api key', 'secret', 'credential'], 'authentication credential'),
            (['endpoint', 'route', 'path'], 'API endpoint'),
        ]

        conflicts = 0
        total_groups = 0
        term_evidence = []
        for terms, label in term_groups:
            found = [t for t in terms if re.search(r'\b' + re.escape(t) + r'\b', all_content_lower)]
            if len(found) >= 3:
                total_groups += 1
                conflicts += 1
                term_evidence.append({
                    'url': '',
                    'snippet': f'Terminology conflict ({label}): uses {len(found)} synonyms — {", ".join(found[:4])}',
                })
            elif len(found) >= 1:
                total_groups += 1

        # Anti-pattern check (marketing language)
        antipattern_re = re.compile(
            r'\b(seamlessly|world[\s-]?class|next[\s-]?generation|cutting[\s-]?edge|'
            r'unlock|leverage|synergy|revolutionary|best[\s-]?in[\s-]?class|'
            r'game[\s-]?changing|disruptive|supercharge|contact\s+support)\b',
            re.IGNORECASE
        )
        pages_with_antipatterns = 0
        for page in pages:
            content = page.content or ''
            matches = antipattern_re.findall(content)
            if matches:
                pages_with_antipatterns += 1
                if len(term_evidence) < 5:
                    term_evidence.append({
                        'url': getattr(page, 'url', ''),
                        'snippet': f'Marketing language: "{matches[0]}"',
                    })

        # Content type separation check
        concept_markers = re.compile(r'\b(overview|concept|what\s+is|introduction|about)\b', re.IGNORECASE)
        howto_markers = re.compile(r'\b(how\s+to|guide|tutorial|step[\s-]+by[\s-]+step|walkthrough)\b', re.IGNORECASE)
        ref_markers = re.compile(r'\b(reference|api\s+ref|endpoint|schema|specification)\b', re.IGNORECASE)
        types_found = set()
        for page in pages:
            title = (page.title or '') + ' ' + (page.content or '')[:200]
            if concept_markers.search(title):
                types_found.add('conceptual')
            if howto_markers.search(title):
                types_found.add('how-to')
            if ref_markers.search(title):
                types_found.add('reference')

        # Combined score: terminology (40%) + no antipatterns (30%) + content separation (30%)
        if total_groups == 0:
            term_score = 80
        else:
            term_score = round(((total_groups - conflicts) / total_groups) * 100)

        antipattern_score = round(((len(pages) - pages_with_antipatterns) / len(pages)) * 100) if pages else 0
        content_score = min(100, len(types_found) * 35)

        score = round(term_score * 0.4 + antipattern_score * 0.3 + content_score * 0.3)
        color = _score_to_color(score)

        verdict_parts = []
        if conflicts > 0:
            verdict_parts.append(f'{conflicts} terminology conflict(s)')
        if pages_with_antipatterns > 0:
            verdict_parts.append(f'{pages_with_antipatterns} pages with marketing language')
        content_desc = f'{len(types_found)}/3 content types separated'
        verdict_parts.append(content_desc)
        verdict = '; '.join(verdict_parts)

        return RuleResult(
            rule_id=7,
            name='Consistent Terminology',
            short_name='consistent_terminology',
            category='clarity',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=term_evidence[:5],
            why_it_matters='Inconsistent terminology confuses agents — if "token," "API key," and "credential" mean the same thing, agents may treat them as different concepts. Marketing language wastes agent context with no useful information.',
            recommendation='Choose one term per concept and use it everywhere. Remove marketing language from technical docs. Separate conceptual, how-to, and reference content into distinct sections or pages.',
            confidence='medium' if total_groups == 0 else 'high',
            pages_checked=len(pages),
            pages_passing=len(pages) - conflicts - pages_with_antipatterns,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_08_versioning_freshness(self, pages: list) -> RuleResult:
        """Rule 8: Versioning and freshness signals.

        Are docs dated? Do they reference specific versions?
        Merges old rules: R13 (version clarity) + R8 (frontmatter/metadata).
        """
        version_patterns = re.compile(
            r'\b(v\d+\.?\d*|version\s+\d|api\s+v\d|sdk\s+v\d|'
            r'deprecated|sunset|migration|breaking\s+change)\b',
            re.IGNORECASE
        )

        pages_with_versions = 0
        pages_with_metadata = 0
        evidence = []

        for page in pages:
            content = page.content or ''
            has_version = version_patterns.search(content)
            has_frontmatter = content.strip().startswith('---')
            has_meta = (getattr(page, 'description', None) and len(page.description) > 10) and (page.title and len(page.title) > 3)

            if has_version:
                pages_with_versions += 1
            if has_frontmatter or has_meta:
                pages_with_metadata += 1

            if not has_version and not has_frontmatter and not has_meta and len(evidence) < 5:
                evidence.append({
                    'url': getattr(page, 'url', ''),
                    'snippet': 'No version info, dates, or metadata found',
                })

        # 60% version info, 40% metadata
        version_score = min(90, round((pages_with_versions / len(pages)) * 100)) if pages else 0
        meta_score = round((pages_with_metadata / len(pages)) * 100) if pages else 0
        score = round(version_score * 0.6 + meta_score * 0.4)
        color = _score_to_color(score)

        verdict = f'{pages_with_versions}/{len(pages)} pages reference versions; {pages_with_metadata}/{len(pages)} have metadata'

        return RuleResult(
            rule_id=8,
            name='Versioning & Freshness',
            short_name='versioning_freshness',
            category='trust',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='Agents need to know which API version or SDK version documentation refers to. Undated, unversioned docs lead agents to recommend deprecated methods or incompatible code.',
            recommendation='Add version numbers to API references (e.g., "API v2"). Include last-updated dates. Mark deprecated features clearly. Add frontmatter or meta descriptions to every page.',
            confidence='high',
            pages_checked=len(pages),
            pages_passing=pages_with_versions,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_09_machine_readable(self, pages: list, all_content_lower: str) -> RuleResult:
        """Rule 9: Machine-readable assets.

        OpenAPI specs, JSON schemas, llms.txt?
        This is mostly NEW detection logic (not derived from old rules).
        """
        machine_readable_patterns = re.compile(
            r'\b(openapi|swagger|json\s+schema|graphql\s+schema|'
            r'api\s+specification|api\s+spec|raml|asyncapi)\b',
            re.IGNORECASE
        )
        llms_txt_pattern = re.compile(r'\bllms\.txt\b', re.IGNORECASE)
        sitemap_pattern = re.compile(r'\bsitemap\.xml\b', re.IGNORECASE)

        has_api_spec = bool(machine_readable_patterns.search(all_content_lower))
        has_llms_txt = bool(llms_txt_pattern.search(all_content_lower))
        has_sitemap = bool(sitemap_pattern.search(all_content_lower))

        # Check for structured data in pages (JSON/YAML code blocks)
        pages_with_structured = 0
        for page in pages:
            if page.code_blocks:
                for cb in page.code_blocks:
                    lang = (cb.get('language') or '').lower()
                    if lang in ('json', 'yaml', 'yml', 'xml', 'graphql'):
                        pages_with_structured += 1
                        break

        signals = sum([has_api_spec, has_llms_txt, has_sitemap, pages_with_structured > 0])
        evidence = []

        if not has_api_spec:
            evidence.append({'url': '', 'snippet': 'No OpenAPI/Swagger specification detected'})
        if not has_llms_txt:
            evidence.append({'url': '', 'snippet': 'No llms.txt file referenced'})
        if not has_sitemap:
            evidence.append({'url': '', 'snippet': 'No sitemap.xml referenced'})

        # Score based on signals found
        if signals >= 3:
            score = 90
        elif signals == 2:
            score = 70
        elif signals == 1:
            score = 45
        else:
            score = 20

        color = _score_to_color(score)
        found_items = []
        if has_api_spec:
            found_items.append('API spec')
        if has_llms_txt:
            found_items.append('llms.txt')
        if has_sitemap:
            found_items.append('sitemap.xml')
        if pages_with_structured > 0:
            found_items.append(f'{pages_with_structured} pages with structured data')

        verdict = f'Machine-readable assets: {", ".join(found_items)}' if found_items else 'No machine-readable assets detected'

        return RuleResult(
            rule_id=9,
            name='Machine-Readable Assets',
            short_name='machine_readable',
            category='agent_compat',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='Machine-readable formats (OpenAPI, JSON Schema, llms.txt) let agents understand your API programmatically — no guessing about parameter types, required fields, or valid values.',
            recommendation='Publish an OpenAPI/Swagger spec for your API. Add an llms.txt file for AI agent discovery. Ensure sitemap.xml is available. Use JSON/YAML code blocks for data structures.',
            confidence='medium',
            pages_checked=len(pages),
            pages_passing=pages_with_structured,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    def _audit_10_semantic_structure(self, pages: list) -> RuleResult:
        """Rule 10: Semantic and crawlable structure.

        Clean URLs, heading anchors, no JS-only rendering?
        Merges old rules: R20 (callouts), R15 (safety), R14 (decision docs).
        """
        # Check for callouts/admonitions (semantic markup)
        callout_patterns = re.compile(
            r'(⚠️|❌|💡|ℹ️|warning|caution|note|tip|important|info|'
            r':::warning|:::note|:::tip|:::info|'
            r'>\s*\*\*(warning|note|tip|important))',
            re.IGNORECASE
        )
        # Safety boundaries
        safety_patterns = re.compile(
            r'\b(warning|caution|danger|irreversible|destructive|'
            r'cannot\s+be\s+undone|permanent|rate\s+limit|quota|'
            r'billing|side\s+effect|dry[\s-]?run)\b',
            re.IGNORECASE
        )
        # Decision docs
        decision_patterns = re.compile(
            r'\b(when\s+to\s+use|vs\.?|versus|compared?\s+to|comparison|'
            r'trade[\s-]?offs?|which\s+should|differences?\s+between)\b',
            re.IGNORECASE
        )

        pages_with_callouts = 0
        pages_with_safety = 0
        has_decisions = False
        evidence = []

        for page in pages:
            content = page.content or ''
            if callout_patterns.search(content):
                pages_with_callouts += 1
            if safety_patterns.search(content):
                pages_with_safety += 1
            if decision_patterns.search(content):
                has_decisions = True

        # Check URL quality (clean, no fragments-only pages)
        clean_urls = 0
        for page in pages:
            url = getattr(page, 'url', '')
            if url and '?' not in url and '#' not in url:
                clean_urls += 1
            elif url and len(evidence) < 5:
                evidence.append({
                    'url': url,
                    'snippet': 'URL contains query parameters or fragments — may not be directly addressable',
                })

        # Good heading density (semantic structure)
        well_structured = 0
        for page in pages:
            heading_count = len(page.heading_hierarchy or [])
            word_count = len((page.content or '').split())
            if word_count > 100 and heading_count >= 2:
                well_structured += 1

        # Combined score
        callout_ratio = pages_with_callouts / len(pages) if pages else 0
        url_ratio = clean_urls / len(pages) if pages else 0
        structure_ratio = well_structured / len(pages) if pages else 0
        safety_signal = 1.0 if pages_with_safety > 0 else 0.5
        decision_signal = 1.0 if has_decisions else 0.7

        score = round((
            callout_ratio * 0.2 +
            url_ratio * 0.3 +
            structure_ratio * 0.3 +
            safety_signal * 0.1 +
            decision_signal * 0.1
        ) * 100)
        # Boost since not every page needs callouts
        score = min(100, score + 10)
        color = _score_to_color(score)

        verdict_parts = [
            f'{pages_with_callouts}/{len(pages)} pages use callouts/admonitions',
            f'{clean_urls}/{len(pages)} clean URLs',
            f'{well_structured}/{len(pages)} well-structured pages',
        ]
        if pages_with_safety > 0:
            verdict_parts.append(f'{pages_with_safety} pages document safety boundaries')
        if has_decisions:
            verdict_parts.append('decision docs found')
        verdict = '; '.join(verdict_parts)

        return RuleResult(
            rule_id=10,
            name='Semantic & Crawlable Structure',
            short_name='semantic_structure',
            category='agent_compat',
            score=score,
            status_color=color,
            short_verdict=verdict,
            evidence_found=evidence,
            why_it_matters='Agents crawl and index your docs like search engines do. JS-only rendering, messy URLs, missing heading anchors, and no callouts all reduce discoverability and comprehension.',
            recommendation='Use clean, descriptive URLs. Add callouts (note, warning, tip) for important information. Document safety boundaries (rate limits, destructive actions). Include "when to use X vs Y" comparisons.',
            confidence='high',
            pages_checked=len(pages),
            pages_passing=well_structured,
            status=_color_to_legacy_status(color),
            finding=verdict,
        )

    # =========================================================================
    # HELPERS
    # =========================================================================

    def _generate_top_issues(self, rules: List[RuleResult]) -> List[dict]:
        """Generate top issues from RED/ORANGE rules, sorted by severity."""
        # Sort: RED first (lowest scores), then ORANGE
        color_priority = {'RED': 0, 'ORANGE': 1, 'GREEN': 2, 'GRAY': 3}
        sorted_rules = sorted(rules, key=lambda r: (color_priority.get(r.status_color, 3), r.score))

        issues = []
        for r in sorted_rules:
            if r.status_color in ('RED', 'ORANGE'):
                severity = 'high' if r.status_color == 'RED' else 'medium'
                issues.append({
                    'category': r.category,
                    'title': f'{r.name} — {r.short_verdict}',
                    'severity': severity,
                    'rule_id': r.rule_id,
                    'rule_name': r.short_name,
                    'score': r.score,
                    'status_color': r.status_color,
                })

        if not issues:
            issues.append({
                'category': 'optimization',
                'title': 'All rules passing — your docs are agent-ready',
                'severity': 'low',
                'rule_id': 0,
                'rule_name': 'all_passing',
                'score': 100,
                'status_color': 'GREEN',
            })

        return issues[:5]

    def _empty_result(self) -> RuleAnalysisResult:
        return RuleAnalysisResult(
            rule_results=[],
            overall_score=0,
            grade='F',
            components={},
            top_issues=[{
                'category': 'crawling',
                'title': 'No pages could be analyzed',
                'severity': 'high',
                'rule_id': 0,
                'rule_name': 'no_pages',
                'score': 0,
                'status_color': 'RED',
            }],
        )
