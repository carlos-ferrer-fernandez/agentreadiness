import { useState, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { useNavigate, Link } from 'react-router-dom'
import {
  ArrowRight,
  Menu,
  X,
  Zap,
  BookOpen,
  Code2,
  AlertOctagon,
  Table2,
  Layers,
  FileCheck,
  Link2,
  Eye,
  ShieldAlert,
  Loader2,
  Check,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { assessmentsApi } from '@/lib/api'
import { useAssessmentStore } from '@/store/assessment'

// ------------------------------------------------------------------
// Fade-in-on-scroll wrapper
// ------------------------------------------------------------------
function FadeIn({ children, className = '', delay = 0 }: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0, 0, 0.2, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ------------------------------------------------------------------
// Audit form component
// ------------------------------------------------------------------
function AuditForm({ id, buttonLabel = 'Audit Your Docs' }: {
  id?: string
  buttonLabel?: string
}) {
  const navigate = useNavigate()
  const { startAssessment, setAssessmentStage, setAssessmentResult, setAssessmentError } = useAssessmentStore()
  const [docsUrl, setDocsUrl] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const validate = () => {
    if (!docsUrl.trim() || !docsUrl.startsWith('http')) return 'Enter a valid URL starting with http'
    if (!email.trim() || !email.includes('@') || !email.includes('.')) return 'Enter a valid email'
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)
    setLoading(true)
    startAssessment()
    setAssessmentStage(1)

    try {
      const res = await assessmentsApi.analyze({
        url: docsUrl.trim(),
        email: email.trim(),
      })

      const data = res.data
      setAssessmentResult({
        id: data.id,
        url: data.url,
        siteName: data.site_name,
        score: data.score,
        grade: data.grade,
        components: data.components,
        ruleResults: data.rule_results,
        queryCount: data.query_count,
        passRate: data.pass_rate,
        avgLatencyMs: data.avg_latency_ms,
        pageCount: data.page_count,
        topIssues: data.top_issues as Array<{ category: string; title: string; severity: 'high' | 'medium' | 'low'; rule_id?: number; score?: number }>,
        estimatedPriceEur: data.estimated_price_eur,
        hasPaid: data.has_paid,
        optimizationStatus: data.optimization_status,
        optimizationProgress: data.optimization_progress || 0,
        optimizationStage: data.optimization_stage || null,
        optimizationMetadata: data.optimization_metadata || null,
        reportData: data.report_data || null,
        createdAt: data.created_at,
      })
      navigate('/assessment')
    } catch (err: any) {
      const detail = err?.response?.data?.detail
      const message = detail || 'Something went wrong. Please try again.'
      setError(message)
      setAssessmentError(message)
      setLoading(false)
    }
  }

  return (
    <form id={id} onSubmit={handleSubmit} className="space-y-3">
      <Input
        placeholder="https://docs.example.com"
        value={docsUrl}
        onChange={(e) => setDocsUrl(e.target.value)}
        className="h-11 bg-white border-[#E2E2DC] rounded-lg text-[15px] placeholder:text-[#A1A1AA]"
      />
      <Input
        type="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-11 bg-white border-[#E2E2DC] rounded-lg text-[15px] placeholder:text-[#A1A1AA]"
      />
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
      <Button
        type="submit"
        disabled={loading}
        className="w-full h-11 bg-[#1A7A4C] hover:bg-[#145E3A] text-white rounded-lg text-[15px] font-medium"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
        ) : (
          <Search className="w-4 h-4 mr-2" />
        )}
        {loading ? 'Auditing...' : buttonLabel}
        {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
      </Button>
    </form>
  )
}

// ------------------------------------------------------------------
// 10 audit rules data
// ------------------------------------------------------------------
const AUDIT_RULES = [
  { icon: BookOpen, title: 'Self-contained sections', desc: 'Can an agent use a section without needing 3 other pages?' },
  { icon: Eye, title: 'Clear headings & hierarchy', desc: 'Do headings describe what the section actually covers?' },
  { icon: Table2, title: 'Structured parameters & fields', desc: 'Are API params in tables, not buried in prose?' },
  { icon: Code2, title: 'Runnable examples', desc: 'Are there copy-paste-ready code blocks with expected outputs?' },
  { icon: FileCheck, title: 'Explicit prerequisites', desc: 'Does each guide state what\'s needed before starting?' },
  { icon: AlertOctagon, title: 'Error handling guidance', desc: 'Are common errors and fixes documented?' },
  { icon: Layers, title: 'Consistent terminology', desc: 'Same term = same meaning across all docs?' },
  { icon: ShieldAlert, title: 'Versioning & freshness', desc: 'Are docs dated? Do they reference specific versions?' },
  { icon: Code2, title: 'Machine-readable assets', desc: 'OpenAPI specs, JSON schemas, llms.txt?' },
  { icon: Link2, title: 'Semantic & crawlable structure', desc: 'Clean URLs, heading anchors, no JS-only rendering?' },
]

// ------------------------------------------------------------------
// Main component
// ------------------------------------------------------------------
export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const scrollToHero = () => {
    document.getElementById('hero-form')?.scrollIntoView({ behavior: 'smooth' })
    setMobileMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#18181B]">
      {/* ============================================================ */}
      {/*  NAVIGATION                                                  */}
      {/* ============================================================ */}
      <nav className="sticky top-0 z-50 bg-[#FAFAF8]/80 backdrop-blur-xl border-b border-[#E2E2DC]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#1A7A4C] rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold font-serif">GrounDocs</span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-6">
            <a href="#rules" className="text-sm text-[#71717A] hover:text-[#18181B] transition-colors">
              10 Rules
            </a>
            <a href="#pricing" className="text-sm text-[#71717A] hover:text-[#18181B] transition-colors">
              Pricing
            </a>
            <Link to="/blog" className="text-sm text-[#71717A] hover:text-[#18181B] transition-colors">
              Blog
            </Link>
            <Button
              size="sm"
              onClick={scrollToHero}
              className="bg-[#1A7A4C] hover:bg-[#145E3A] text-white rounded-lg text-sm"
            >
              Audit Your Docs
            </Button>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#71717A] hover:text-[#18181B]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile slide-out */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-white border-b border-[#E2E2DC] px-4 pb-4 space-y-3"
          >
            <a href="#rules" onClick={() => setMobileMenuOpen(false)} className="block text-sm py-2 text-[#71717A]">10 Rules</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block text-sm py-2 text-[#71717A]">Pricing</a>
            <Link to="/blog" onClick={() => setMobileMenuOpen(false)} className="block text-sm py-2 text-[#71717A]">Blog</Link>
            <Button
              onClick={scrollToHero}
              className="w-full bg-[#1A7A4C] hover:bg-[#145E3A] text-white rounded-lg text-sm"
            >
              Audit Your Docs
            </Button>
          </motion.div>
        )}
      </nav>

      {/* ============================================================ */}
      {/*  HERO                                                        */}
      {/* ============================================================ */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
            {/* Left: copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0, 0, 0.2, 1] }}
            >
              <h1 className="font-serif text-[42px] sm:text-[54px] leading-[1.0] tracking-[-0.02em] mb-5">
                Is your documentation ready for AI agents?
              </h1>
              <p className="text-lg text-[#71717A] leading-relaxed max-w-[540px]">
                GrounDocs audits your docs against 10 rules that determine whether
                Claude, OpenAI, Cursor, and agent builders can use your product.
              </p>
            </motion.div>

            {/* Right: form card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: [0, 0, 0.2, 1] }}
            >
              <div className="bg-white rounded-2xl shadow-[0_4px_12px_rgba(24,24,27,0.08),0_2px_4px_rgba(24,24,27,0.04)] p-6 sm:p-8">
                <AuditForm id="hero-form" />
                <p className="text-xs text-[#A1A1AA] text-center mt-4">
                  Free instant audit. No credit card required.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  YC SOCIAL PROOF                                             */}
      {/* ============================================================ */}
      <section className="py-16 sm:py-20 border-t border-[#E2E2DC]">
        <div className="max-w-[900px] mx-auto px-4 sm:px-6">
          <FadeIn>
            <div className="text-center mb-8">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#1A7A4C] mb-3">
                Why this matters
              </p>
              <blockquote className="font-serif text-2xl sm:text-[32px] leading-[1.25] tracking-[-0.01em] text-[#18181B]">
                &ldquo;Documentation is going to be the front door for all those agents recommending devtools.&rdquo;
              </blockquote>
              <p className="mt-4 text-sm text-[#71717A]">
                Diana Hu, General Partner at Y Combinator
              </p>
            </div>
          </FadeIn>

          <FadeIn delay={0.15}>
            <div className="relative aspect-video rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(24,24,27,0.12)] border border-[#E2E2DC]">
              <iframe
                src="https://www.youtube.com/embed/Q8wVMdwhlh4?start=578"
                title="Diana Hu on documentation as the front door for AI agents"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 w-full h-full"
              />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  PROBLEM                                                     */}
      {/* ============================================================ */}
      <section className="py-16 sm:py-20 border-t border-[#E2E2DC]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          <FadeIn>
            <h2 className="font-serif text-3xl sm:text-[38px] leading-[1.15] tracking-[-0.01em] text-center mb-12">
              Your docs weren't built for AI agents
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-6">
            {[
              {
                title: "Agents can't guess prerequisites",
                body: 'They need explicit setup steps, not "simply configure your environment" hand-waving.',
              },
              {
                title: 'Agents take instructions literally',
                body: 'Incomplete code examples, missing imports, and "click here" links break agent workflows.',
              },
              {
                title: "You don't know what's broken",
                body: 'Your docs look fine to humans. But agents are silently failing. You need an audit.',
              },
            ].map((card, i) => (
              <FadeIn key={card.title} delay={i * 0.1}>
                <div className="bg-white rounded-xl p-6 shadow-[0_1px_3px_rgba(24,24,27,0.06),0_1px_2px_rgba(24,24,27,0.04)] border border-[#E2E2DC]">
                  <h3 className="font-semibold text-[17px] mb-2">{card.title}</h3>
                  <p className="text-sm text-[#71717A] leading-relaxed">{card.body}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  HOW IT WORKS                                                */}
      {/* ============================================================ */}
      <section className="py-16 sm:py-20 border-t border-[#E2E2DC]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          <FadeIn>
            <h2 className="font-serif text-3xl sm:text-[38px] leading-[1.15] tracking-[-0.01em] text-center mb-4">
              How it works
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-8 mt-12">
            {[
              {
                step: '1',
                title: 'Enter your docs URL',
                body: 'We crawl your documentation pages, analyzing content, structure, code blocks, and metadata.',
              },
              {
                step: '2',
                title: 'We audit against 10 rules',
                body: 'Each rule checks a specific dimension: self-containment, headings, parameters, code quality, errors, and more.',
              },
              {
                step: '3',
                title: 'Get your scorecard',
                body: 'Instant RED/ORANGE/GREEN results. Unlock the full report ($299) for evidence, AI agent simulation, page rewrites, and a remediation roadmap.',
              },
            ].map((item, i) => (
              <FadeIn key={item.step} delay={i * 0.1}>
                <div className="text-center sm:text-left">
                  <div className="w-10 h-10 rounded-full bg-[#D1F0E1] text-[#1A7A4C] font-semibold text-sm flex items-center justify-center mx-auto sm:mx-0 mb-4">
                    {item.step}
                  </div>
                  <h3 className="font-semibold text-[17px] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#71717A] leading-relaxed">{item.body}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  10 AUDIT RULES                                              */}
      {/* ============================================================ */}
      <section id="rules" className="py-16 sm:py-20 border-t border-[#E2E2DC]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          <FadeIn>
            <div className="text-center mb-12">
              <h2 className="font-serif text-3xl sm:text-[38px] leading-[1.15] tracking-[-0.01em] mb-3">
                The 10 audit rules
              </h2>
              <p className="text-[#71717A] text-lg">
                What we check to determine if your docs are agent-ready
              </p>
            </div>
          </FadeIn>

          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5 max-w-[900px] mx-auto">
            {AUDIT_RULES.map((item, i) => (
              <FadeIn key={item.title} delay={i * 0.04}>
                <div className="flex gap-4 items-start">
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#F3F3F0] flex items-center justify-center">
                    <span className="text-xs font-mono font-medium text-[#71717A]">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[15px] mb-0.5">{item.title}</h3>
                    <p className="text-sm text-[#71717A]">{item.desc}</p>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  PRICING                                                     */}
      {/* ============================================================ */}
      <section id="pricing" className="py-16 sm:py-20 border-t border-[#E2E2DC]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          <FadeIn>
            <h2 className="font-serif text-3xl sm:text-[38px] leading-[1.15] tracking-[-0.01em] text-center mb-12">
              Simple pricing
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-2 gap-6 max-w-[700px] mx-auto">
            {/* Free tier */}
            <FadeIn delay={0}>
              <div className="bg-white rounded-xl p-6 sm:p-8 shadow-[0_1px_3px_rgba(24,24,27,0.06),0_1px_2px_rgba(24,24,27,0.04)] border border-[#E2E2DC]">
                <h3 className="font-semibold text-[17px] mb-1">Free Audit</h3>
                <p className="text-sm text-[#71717A] mb-5">Instant scores + top 3 issues</p>
                <div className="mb-6">
                  <span className="text-3xl font-serif">$0</span>
                </div>
                <ul className="space-y-2.5 text-sm text-[#71717A]">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    10-rule scorecard (RED/ORANGE/GREEN)
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    Top 3 issues identified
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    No credit card required
                  </li>
                </ul>
              </div>
            </FadeIn>

            {/* Paid tier */}
            <FadeIn delay={0.1}>
              <div className="bg-white rounded-xl p-6 sm:p-8 shadow-[0_4px_12px_rgba(24,24,27,0.08),0_2px_4px_rgba(24,24,27,0.04)] border-2 border-[#1A7A4C] relative">
                <div className="absolute -top-3 left-6 bg-[#1A7A4C] text-white text-xs font-medium px-3 py-1 rounded-full">
                  Recommended
                </div>
                <h3 className="font-semibold text-[17px] mb-1">Full Report</h3>
                <p className="text-sm text-[#71717A] mb-5">Evidence, rewrites, AI simulation</p>
                <div className="mb-6">
                  <span className="text-3xl font-serif">$299</span>
                  <span className="text-sm text-[#71717A] ml-1">one-time</span>
                </div>
                <ul className="space-y-2.5 text-sm text-[#71717A]">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    AI agent simulation: see what agents get wrong
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    3 fully rewritten pages, copy-paste ready
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    Score projection + competitive benchmarks
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    Coverage heatmap: pages × rules at a glance
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    Before/after fixes + remediation roadmap
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1A7A4C] mt-0.5 flex-shrink-0" />
                    Impact quantification for stakeholders
                  </li>
                </ul>
                <p className="text-xs text-[#A1A1AA] mt-5">
                  Run a free audit first, then unlock the full report
                </p>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  FINAL CTA                                                   */}
      {/* ============================================================ */}
      <section className="py-16 sm:py-20 border-t border-[#E2E2DC]">
        <div className="max-w-[520px] mx-auto px-4 sm:px-6">
          <FadeIn>
            <h2 className="font-serif text-3xl sm:text-[38px] leading-[1.15] tracking-[-0.01em] text-center mb-8">
              Audit your docs today
            </h2>
          </FadeIn>

          <FadeIn delay={0.1}>
            <div className="bg-white rounded-2xl shadow-[0_4px_12px_rgba(24,24,27,0.08),0_2px_4px_rgba(24,24,27,0.04)] p-6 sm:p-8">
              <AuditForm buttonLabel="Audit Your Docs" />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  FOOTER                                                      */}
      {/* ============================================================ */}
      <footer className="border-t border-[#E2E2DC] py-10">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#1A7A4C] rounded-lg flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-semibold font-serif">GrounDocs</span>
            </div>

            <div className="flex items-center gap-6">
              <Link to="/blog" className="text-sm text-[#71717A] hover:text-[#18181B] transition-colors">
                Blog
              </Link>
              <Link to="/support" className="text-sm text-[#71717A] hover:text-[#18181B] transition-colors">
                Support
              </Link>
              <a href="mailto:hello@groundocs.com" className="text-sm text-[#71717A] hover:text-[#18181B] transition-colors">
                Contact
              </a>
            </div>

            <p className="text-sm text-[#A1A1AA]">
              &copy; 2026 GrounDocs
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
