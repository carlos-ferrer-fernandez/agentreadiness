import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Unlock,
  CheckCircle2,
  Zap,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Shield,
  Clock,
  Gift,
  AlertTriangle,
  ArrowRight,
  Loader2,
  XCircle,
  AlertCircle,
  Check,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  FileText,
  Target,
  Wrench,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { ScoreCard } from '@/components/score/ScoreCard'
import { cn, getScoreInterpretation } from '@/lib/utils'
import { useAssessmentStore } from '@/store/assessment'
import { useUIStore } from '@/store'
import { assessmentsApi, paymentsApi } from '@/lib/api'
import type { RuleResult } from '@/lib/api'

// Color system
const colorConfig: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  RED: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500', label: 'Critical Gap' },
  ORANGE: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500', label: 'Needs Improvement' },
  GREEN: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', dot: 'bg-green-500', label: 'Agent-Ready' },
  GRAY: { bg: 'bg-gray-50', text: 'text-gray-600', border: 'border-gray-200', dot: 'bg-gray-400', label: 'Not Enough Data' },
}

function getColor(rule: RuleResult) {
  return rule.status_color || (rule.status === 'pass' ? 'GREEN' : rule.status === 'warning' ? 'ORANGE' : 'RED')
}

function RuleStatusIcon({ color }: { color: string }) {
  if (color === 'GREEN') return <Check className="w-4 h-4 text-green-600" />
  if (color === 'ORANGE') return <AlertCircle className="w-4 h-4 text-orange-600" />
  if (color === 'GRAY') return <Info className="w-4 h-4 text-gray-400" />
  return <XCircle className="w-4 h-4 text-red-500" />
}

function RuleStatusBadge({ color }: { color: string }) {
  const cfg = colorConfig[color] || colorConfig.GRAY
  return <Badge className={cn(cfg.bg, cfg.text, cfg.border)}>{cfg.label}</Badge>
}

const deliverableFeatures = [
  'AI agent simulation: see exactly what agents get wrong about your product',
  '3 fully rewritten pages, copy-paste ready to deploy',
  'Score projection: see your score after fixes (e.g. 62 → 87)',
  'Competitive benchmarks: how you rank vs Stripe, Twilio, Vercel',
  'Coverage heatmap: which pages fail which rules at a glance',
  'Before/after fix examples for every finding',
  'Week-by-week remediation roadmap with effort estimates',
]

export function AssessmentResults() {
  const navigate = useNavigate()
  const { addNotification } = useUIStore()
  const {
    currentAssessment,
    showPaywall,
    markAsPaid,
    hidePaywallModal,
    setOptimizationStatus,
    setOptimizationComplete,
  } = useAssessmentStore()

  const [expandedRule, setExpandedRule] = useState<number | null>(null)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoError, setPromoError] = useState<string | null>(null)
  const [showPromoInput, setShowPromoInput] = useState(false)
  const [isApplyingPromo, setIsApplyingPromo] = useState(false)
  const [isRetrying, setIsRetrying] = useState(false)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Poll optimization status when paid + not complete
  useEffect(() => {
    if (!currentAssessment?.hasPaid) return
    if (!currentAssessment.optimizationStatus) return
    if (currentAssessment.optimizationStatus === 'complete') return
    if (currentAssessment.optimizationStatus === 'failed') return

    const poll = async () => {
      try {
        const res = await assessmentsApi.getOptimizationStatus(currentAssessment.id)
        const data = res.data
        if (data.status === 'complete') {
          // Fetch the full assessment to get report_data
          try {
            const fullRes = await assessmentsApi.get(currentAssessment.id)
            const fullData = fullRes.data
            if (fullData.report_data) {
              useAssessmentStore.getState().setReportData(fullData.report_data)
            }
          } catch {
            // Non-critical: report data will load on next page visit
          }
          setOptimizationComplete(data.metadata || {})
          if (pollingRef.current) clearInterval(pollingRef.current)
        } else if (data.status === 'failed') {
          setOptimizationStatus('failed')
          if (pollingRef.current) clearInterval(pollingRef.current)
        } else {
          setOptimizationStatus(data.status, data.progress, data.stage)
        }
      } catch {
        // Silently retry
      }
    }

    poll()
    pollingRef.current = setInterval(poll, 3000)

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
    }
  }, [currentAssessment?.hasPaid, currentAssessment?.optimizationStatus, currentAssessment?.id])

  // Check for payment return (Stripe redirect)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    if (!sessionId || !currentAssessment || currentAssessment.hasPaid) return

    const verify = async () => {
      try {
        const res = await paymentsApi.verify(sessionId)
        if (res.data.paid) {
          markAsPaid()
          addNotification({
            type: 'success',
            message: 'Payment successful! Full audit report unlocked.',
          })
          window.history.replaceState({}, '', window.location.pathname)
        }
      } catch {
        addNotification({
          type: 'error',
          message: 'Could not verify payment. Please contact support.',
        })
      }
    }

    verify()
  }, [currentAssessment?.id])

  if (!currentAssessment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">No Audit Found</h1>
          <p className="text-muted-foreground mb-6">Start a new audit to see your results.</p>
          <Button onClick={() => navigate('/')}>Audit Your Docs</Button>
        </div>
      </div>
    )
  }

  const handlePayment = async () => {
    if (!currentAssessment) return
    setIsProcessingPayment(true)
    try {
      const response = await paymentsApi.createCheckout({
        assessment_id: currentAssessment.id,
        success_url: `${window.location.origin}/assessment`,
        cancel_url: `${window.location.origin}/assessment`,
      })
      if (response.data.url) {
        window.location.href = response.data.url
      }
    } catch (err: any) {
      console.error('Payment error:', err.response?.data || err.message || err)
      const detail = err.response?.data?.detail
      const message = detail
        ? `Payment error: ${detail}`
        : err.message?.includes('Network')
          ? 'Cannot reach payment server. Please try again.'
          : 'Payment failed. Please try again.'
      addNotification({ type: 'error', message })
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const handlePromoCode = async () => {
    if (!promoCode || !currentAssessment) return
    setIsApplyingPromo(true)
    setPromoError(null)
    try {
      const promoResponse = await assessmentsApi.verifyPromo(currentAssessment.id, promoCode)
      setPromoCode('')
      setShowPromoInput(false)
      hidePaywallModal()

      if (promoResponse.data.free) {
        markAsPaid()
        addNotification({
          type: 'success',
          message: 'Promo applied! Full audit report unlocked.',
        })
      } else {
        const discountedPrice = promoResponse.data.discounted_price_eur
        addNotification({
          type: 'success',
          message: `Promo code applied! Price reduced to €${discountedPrice}. Redirecting to checkout...`,
        })
        const response = await paymentsApi.createCheckout({
          assessment_id: currentAssessment.id,
          success_url: `${window.location.origin}/assessment`,
          cancel_url: `${window.location.origin}/assessment`,
        })
        if (response.data.url) {
          window.location.href = response.data.url
        }
      }
    } catch (err: any) {
      setPromoError(err.response?.data?.detail || 'Invalid promo code')
    } finally {
      setIsApplyingPromo(false)
    }
  }

  const {
    score,
    grade,
    ruleResults,
    siteName,
    url,
    pageCount,
    hasPaid,
    optimizationStatus,
    optimizationProgress,
    optimizationMetadata,
    reportData,
  } = currentAssessment

  const rules = ruleResults || []
  const isOptimizing = hasPaid && optimizationStatus && !['complete', 'failed'].includes(optimizationStatus)
  const isOptimizationDone = hasPaid && optimizationStatus === 'complete'
  const isOptimizationFailed = hasPaid && optimizationStatus === 'failed'

  // Color-based counts
  const greenRules = rules.filter(r => getColor(r) === 'GREEN').length
  const orangeRules = rules.filter(r => getColor(r) === 'ORANGE').length
  const redRules = rules.filter(r => getColor(r) === 'RED').length
  const grayRules = rules.filter(r => getColor(r) === 'GRAY').length

  // JS-rendered site detection: if fewer than 3 pages were crawled,
  // the site likely uses client-side rendering and our httpx crawler
  // can't extract meaningful content. Block payment and show warning.
  const effectivePageCount = reportData?.pages_analyzed || pageCount
  const isLowCoverage = effectivePageCount < 3

  const getFOMOMessage = (): string => {
    if (redRules === 0 && orangeRules === 0) return 'Your docs are agent-ready. Unlock the full report to see evidence and recommendations.'
    if (redRules >= 3) return 'Critical: AI agents cannot meaningfully use your documentation. Multiple rules are failing.'
    if (redRules >= 1) return 'AI agents are hitting critical gaps in your docs. Fix these to get recommended by Claude, Cursor, and others.'
    if (orangeRules >= 3) return 'Your docs work but have significant gaps. Agents are likely recommending competitors with better docs.'
    return 'Good foundation, but gaps remain. Unlock the full report to see exactly what to fix.'
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/70 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold">GrounDocs</span>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/')}>
              New Audit
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Results Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-xs">10 Audit Rules</Badge>
            <span className="text-sm text-muted-foreground">
              {new Date(currentAssessment.createdAt).toLocaleDateString()}
            </span>
          </div>
          <h1 className="text-3xl font-bold">{siteName}</h1>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-primary transition-colors"
          >
            {url}
          </a>
        </div>

        {/* Optimization Progress Banner */}
        {isOptimizing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 rounded-lg border border-primary/30 bg-primary/5"
          >
            <div className="flex items-center gap-3 mb-4">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
              <div>
                <p className="font-medium">Generating your full audit report...</p>
                <p className="text-xs text-muted-foreground">
                  This usually takes 1-2 minutes.
                </p>
              </div>
            </div>
            <Progress value={(optimizationProgress || 0) * 100} className="h-2" />
          </motion.div>
        )}

        {/* Report Ready Banner */}
        {isOptimizationDone && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 rounded-lg border border-green-500/30 bg-green-500/5"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-green-900">Your full audit report is ready</p>
                <p className="text-sm text-muted-foreground">
                  {optimizationMetadata?.pages_analyzed || pageCount} pages analyzed
                  {optimizationMetadata?.total_findings ? ` · ${optimizationMetadata.total_findings} findings` : ''}
                  {optimizationMetadata?.priority_items ? ` · ${optimizationMetadata.priority_items} priority fixes` : ''}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Optimization Failed Banner */}
        {isOptimizationFailed && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 rounded-lg border border-destructive/30 bg-destructive/5"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm">Report generation failed. You can retry or contact support.</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your payment is safe. We'll either fix this or issue a full refund.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  disabled={isRetrying}
                  onClick={async () => {
                    if (!currentAssessment) return
                    setIsRetrying(true)
                    try {
                      await assessmentsApi.retryOptimization(currentAssessment.id)
                      setOptimizationStatus('queued', 0, 'queued')
                    } catch {
                      // ignore
                    } finally {
                      setIsRetrying(false)
                    }
                  }}
                >
                  {isRetrying ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Retry
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* JS-Rendered Site Warning */}
        {isLowCoverage && !hasPaid && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 rounded-lg border border-amber-300 bg-amber-50"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm text-amber-900">Limited audit: this site uses JavaScript rendering</p>
                <p className="text-xs text-amber-700 mt-1">
                  Our crawler could only extract content from {effectivePageCount} page{effectivePageCount !== 1 ? 's' : ''}.
                  Most pages on this site are rendered with JavaScript, which our crawler cannot process.
                  The scores above are based on limited data and may not reflect your full documentation quality.
                </p>
                <p className="text-xs text-amber-700 mt-2">
                  Try submitting a more specific URL (e.g. a single docs page instead of the docs homepage),
                  or contact us at <span className="font-medium">hello@groundocs.com</span> for a full audit of JS-rendered sites.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* FOMO Banner (only if not paid and not low-coverage) */}
        {!hasPaid && !isLowCoverage && (redRules > 0 || orangeRules > 0) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 rounded-lg border border-destructive/30 bg-destructive/5"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm">{getFOMOMessage()}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {redRules > 0 && `${redRules} critical gap${redRules > 1 ? 's' : ''}`}
                  {redRules > 0 && orangeRules > 0 && ', '}
                  {orangeRules > 0 && `${orangeRules} need${orangeRules === 1 ? 's' : ''} improvement`}
                  . Unlock the full report to see evidence and fix recommendations.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => useAssessmentStore.getState().showPaywallModal()}
              >
                Unlock Full Report · $299
              </Button>
            </div>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Score & Summary */}
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-center">
                  <ScoreCard
                    score={score}
                    grade={grade}
                    components={{}}
                    size="lg"
                  />
                </div>
                <div className="mt-6 p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground text-center">
                    {getScoreInterpretation(grade)}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Audit Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Audit Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { color: 'GREEN', count: greenRules },
                  { color: 'ORANGE', count: orangeRules },
                  { color: 'RED', count: redRules },
                  { color: 'GRAY', count: grayRules },
                ].filter(item => item.count > 0).map(item => (
                  <div key={item.color} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className={cn("w-3 h-3 rounded-full", colorConfig[item.color].dot)} />
                      <span className="text-sm">{colorConfig[item.color].label}</span>
                    </div>
                    <span className={cn("font-bold", colorConfig[item.color].text)}>{item.count}</span>
                  </div>
                ))}
                <div className="pt-3 border-t">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Pages Analyzed</span>
                    <span className="font-medium">{reportData?.pages_analyzed || pageCount}</span>
                  </div>
                  <div className="flex justify-between mt-2">
                    <span className="text-sm text-muted-foreground">Rules Evaluated</span>
                    <span className="font-medium">{rules.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Top Issues (free tier) */}
            {currentAssessment.topIssues && currentAssessment.topIssues.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Top Issues</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentAssessment.topIssues.slice(0, 3).map((issue, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <div className={cn(
                        "w-2 h-2 rounded-full mt-1.5 flex-shrink-0",
                        issue.severity === 'high' ? 'bg-red-500' : 'bg-orange-500'
                      )} />
                      <p className="text-sm text-muted-foreground">{issue.title}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Middle + Right Column - Rule-by-Rule Breakdown */}
          <div className="lg:col-span-2 space-y-6">
            {/* Audit Rules */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Audit Results ({rules.length} Rules)</CardTitle>
                  <Badge variant="outline" className="text-xs">
                    AI Agent Readiness Audit
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Each rule is evaluated across all {reportData?.pages_analyzed || pageCount} pages of your documentation.
                  {!hasPaid && ' Unlock the full report for evidence and recommendations.'}
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {rules.map((rule) => {
                    const color = getColor(rule)
                    const cfg = colorConfig[color] || colorConfig.GRAY
                    const verdict = rule.short_verdict || rule.finding || ''
                    const evidence = rule.evidence_found || []
                    const whyItMatters = rule.why_it_matters || ''
                    const recommendation = rule.recommendation || ''
                    const confidence = rule.confidence || 'medium'

                    return (
                      <div
                        key={rule.rule_id}
                        className="border rounded-lg overflow-hidden"
                      >
                        <button
                          onClick={() => setExpandedRule(expandedRule === rule.rule_id ? null : rule.rule_id)}
                          className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <RuleStatusIcon color={color} />
                            <div className="text-left">
                              <span className="font-medium text-sm">
                                {rule.rule_id}. {rule.name}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={cn(
                              "text-sm font-bold tabular-nums",
                              cfg.text
                            )}>
                              {rule.score}
                            </span>
                            <RuleStatusBadge color={color} />
                            {expandedRule === rule.rule_id ? (
                              <ChevronUp className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            )}
                          </div>
                        </button>

                        <AnimatePresence>
                          {expandedRule === rule.rule_id && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: 'auto' }}
                              exit={{ height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="p-4 pt-0 border-t bg-muted/30 space-y-3">
                                {/* Verdict (always visible) */}
                                <p className="text-sm text-muted-foreground">
                                  {verdict}
                                </p>

                                {/* Why it matters (always visible) */}
                                {whyItMatters && (
                                  <div className="text-sm bg-blue-50 border border-blue-100 rounded-md p-3">
                                    <p className="font-medium text-blue-900 text-xs mb-1">Why it matters</p>
                                    <p className="text-blue-800">{whyItMatters}</p>
                                  </div>
                                )}

                                {/* Pages progress (always visible) */}
                                {rule.pages_checked > 0 && (
                                  <div className="flex items-center gap-4">
                                    <div className="text-xs text-muted-foreground">
                                      <span className="font-medium">{rule.pages_passing}</span> / {rule.pages_checked} pages passing
                                    </div>
                                    <Progress
                                      value={rule.pages_checked > 0 ? (rule.pages_passing / rule.pages_checked) * 100 : 0}
                                      className="h-1.5 flex-1"
                                    />
                                  </div>
                                )}

                                {/* Evidence (paid only) */}
                                {evidence.length > 0 && (
                                  hasPaid ? (
                                    <div className="space-y-2">
                                      <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                                        <Eye className="w-3 h-3" /> Evidence ({evidence.length} finding{evidence.length !== 1 ? 's' : ''})
                                      </p>
                                      {evidence.map((e, idx) => (
                                        <div key={idx} className="text-sm bg-white border rounded-md p-2.5">
                                          {e.url && (
                                            <a
                                              href={e.url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-xs text-primary hover:underline flex items-center gap-1 mb-1"
                                            >
                                              <ExternalLink className="w-3 h-3" />
                                              {e.url}
                                            </a>
                                          )}
                                          <p className="text-muted-foreground text-xs">{e.snippet}</p>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="relative">
                                      <div className="blur-sm select-none pointer-events-none space-y-2 opacity-50">
                                        <p className="text-xs font-medium text-muted-foreground">Evidence ({evidence.length} findings)</p>
                                        <div className="text-sm bg-white border rounded-md p-2.5">
                                          <p className="text-xs text-muted-foreground">https://docs.example.com/page...</p>
                                          <p className="text-xs">Finding details hidden...</p>
                                        </div>
                                      </div>
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="bg-background/90 shadow-sm"
                                          onClick={() => useAssessmentStore.getState().showPaywallModal()}
                                          disabled={isLowCoverage}
                                        >
                                          <EyeOff className="w-3 h-3 mr-2" />
                                          {isLowCoverage ? 'Limited Coverage' : 'Unlock Evidence'}
                                        </Button>
                                      </div>
                                    </div>
                                  )
                                )}

                                {/* Recommendation (paid only) */}
                                {recommendation && (
                                  hasPaid ? (
                                    <div className="bg-green-50 border border-green-100 rounded-md p-3">
                                      <p className="text-xs font-medium text-green-900 mb-1">Recommendation</p>
                                      <p className="text-sm text-green-800">{recommendation}</p>
                                    </div>
                                  ) : color !== 'GREEN' ? (
                                    <div className="relative">
                                      <div className="blur-sm select-none pointer-events-none opacity-50 bg-green-50 border border-green-100 rounded-md p-3">
                                        <p className="text-xs font-medium">Recommendation</p>
                                        <p className="text-sm">Fix recommendation hidden...</p>
                                      </div>
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="bg-background/90 shadow-sm"
                                          onClick={() => useAssessmentStore.getState().showPaywallModal()}
                                          disabled={isLowCoverage}
                                        >
                                          <EyeOff className="w-3 h-3 mr-2" />
                                          {isLowCoverage ? 'Limited Coverage' : 'Unlock Recommendations'}
                                        </Button>
                                      </div>
                                    </div>
                                  ) : null
                                )}

                                {/* Confidence badge */}
                                {hasPaid && (
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-xs">
                                      Confidence: {confidence}
                                    </Badge>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* ===== FULL AUDIT REPORT (paid) ===== */}
            {hasPaid && reportData && (
              <>
                {/* Executive Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Executive Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {reportData.executive_summary}
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-4">
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">{reportData.pages_analyzed}</div>
                        <div className="text-xs text-muted-foreground">Pages Analyzed</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">{reportData.rules_evaluated}</div>
                        <div className="text-xs text-muted-foreground">Rules Evaluated</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">
                          {reportData.rule_reports.reduce((sum, r) => sum + r.page_findings.length, 0)}
                        </div>
                        <div className="text-xs text-muted-foreground">Specific Findings</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ===== IMPACT SUMMARY ===== */}
                {reportData.impact_summary && (
                  <Card className="border-red-200 bg-red-50/30">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <AlertTriangle className="w-5 h-5 text-red-500" />
                        AI Reliability Impact
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                        <div className="text-center p-3 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-red-600">
                            ~{reportData.impact_summary.unreliable_query_pct}%
                          </div>
                          <div className="text-xs text-muted-foreground">Unreliable AI Responses</div>
                        </div>
                        <div className="text-center p-3 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-orange-600">
                            {reportData.impact_summary.critical_page_count}
                          </div>
                          <div className="text-xs text-muted-foreground">Pages with Critical Gaps</div>
                        </div>
                        <div className="text-center p-3 bg-white rounded-lg border">
                          <div className="text-2xl font-bold">
                            {reportData.impact_summary.total_findings}
                          </div>
                          <div className="text-xs text-muted-foreground">Issues Found</div>
                        </div>
                        <div className="text-center p-3 bg-white rounded-lg border">
                          <div className="text-2xl font-bold text-blue-600">
                            ~{reportData.impact_summary.total_fix_effort_hours}h
                          </div>
                          <div className="text-xs text-muted-foreground">To Fix Everything</div>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {reportData.impact_summary.agent_confidence_description}.{' '}
                        {reportData.impact_summary.recommendation}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* ===== SCORE PROJECTION ===== */}
                {reportData.score_projection && reportData.score_projection.points_recoverable > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <ArrowRight className="w-5 h-5" />
                        Score Projection
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Your projected score after implementing fixes
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4">
                        {/* Current */}
                        <div className="text-center flex-1">
                          <div className={cn(
                            "text-3xl font-bold",
                            reportData.score_projection.current_score >= 80 ? "text-green-600" :
                            reportData.score_projection.current_score >= 60 ? "text-yellow-600" : "text-red-600"
                          )}>
                            {reportData.score_projection.current_score}
                          </div>
                          <div className="text-xs text-muted-foreground">Current ({reportData.score_projection.current_grade})</div>
                        </div>

                        <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />

                        {/* After RED fixes */}
                        <div className="text-center flex-1">
                          <div className={cn(
                            "text-3xl font-bold",
                            reportData.score_projection.after_red_fixes >= 80 ? "text-green-600" :
                            reportData.score_projection.after_red_fixes >= 60 ? "text-yellow-600" : "text-red-600"
                          )}>
                            {reportData.score_projection.after_red_fixes}
                          </div>
                          <div className="text-xs text-muted-foreground">After RED Fixes</div>
                        </div>

                        <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />

                        {/* After all fixes */}
                        <div className="text-center flex-1">
                          <div className="text-3xl font-bold text-green-600">
                            {reportData.score_projection.after_all_fixes}
                          </div>
                          <div className="text-xs text-muted-foreground">After All Fixes ({reportData.score_projection.projected_grade})</div>
                        </div>
                      </div>

                      <div className="mt-4 p-3 bg-green-50 border border-green-100 rounded-lg text-center">
                        <p className="text-sm text-green-800">
                          <span className="font-bold">+{reportData.score_projection.points_recoverable} points</span> recoverable.
                          Grade improvement: {reportData.score_projection.current_grade} → {reportData.score_projection.projected_grade}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ===== COMPETITIVE BENCHMARKS ===== */}
                {reportData.competitive_benchmarks && reportData.competitive_benchmarks.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Target className="w-5 h-5" />
                        Competitive Benchmarks
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        How your documentation compares to industry standards for each rule
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {reportData.competitive_benchmarks.map(bench => {
                          const isAbove = bench.delta >= 0
                          return (
                            <div key={bench.rule_id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                              <div className="w-8 text-right">
                                <span className={cn(
                                  "text-sm font-bold",
                                  bench.score >= 80 ? "text-green-600" :
                                  bench.score >= 60 ? "text-yellow-600" : "text-red-600"
                                )}>
                                  {bench.score}
                                </span>
                              </div>

                              {/* Bar visualization */}
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs font-medium truncate">{bench.rule_name}</span>
                                  <span className={cn(
                                    "text-xs font-medium",
                                    isAbove ? "text-green-600" : "text-red-600"
                                  )}>
                                    {isAbove ? '+' : ''}{bench.delta} vs avg
                                  </span>
                                </div>
                                <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className={cn(
                                      "absolute h-full rounded-full",
                                      bench.score >= 80 ? "bg-green-500" :
                                      bench.score >= 60 ? "bg-yellow-500" : "bg-red-500"
                                    )}
                                    style={{ width: `${Math.min(100, bench.score)}%` }}
                                  />
                                  {/* Benchmark marker */}
                                  <div
                                    className="absolute top-0 h-full w-0.5 bg-gray-800"
                                    style={{ left: `${Math.min(100, bench.benchmark_score)}%` }}
                                    title={`Industry avg: ${bench.benchmark_score}`}
                                  />
                                </div>
                              </div>

                              <Badge variant="outline" className={cn(
                                "text-xs flex-shrink-0 w-24 justify-center",
                                bench.percentile === 'Top 10%' ? 'bg-green-50 text-green-700' :
                                bench.percentile === 'Above average' ? 'bg-green-50/50 text-green-600' :
                                bench.percentile === 'Average' ? 'bg-gray-50 text-gray-600' :
                                bench.percentile === 'Below average' ? 'bg-orange-50 text-orange-600' :
                                'bg-red-50 text-red-600'
                              )}>
                                {bench.percentile}
                              </Badge>
                            </div>
                          )
                        })}
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">
                        Black line = peer average. Your site is excluded from its own benchmark. Peers: Stripe, Twilio, Vercel, Notion, Resend.
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* ===== COVERAGE HEATMAP ===== */}
                {reportData.coverage_heatmap && reportData.coverage_heatmap.length > 0 && (() => {
                  // Build page x rule matrix
                  const pages = [...new Set(reportData.coverage_heatmap.map(c => c.page_url))]
                  const ruleIds = [...new Set(reportData.coverage_heatmap.map(c => c.rule_id))].sort((a, b) => a - b)
                  const cellMap = new Map<string, string>()
                  reportData.coverage_heatmap.forEach(c => {
                    cellMap.set(`${c.page_url}:${c.rule_id}`, c.status)
                  })
                  const pageTitles = new Map<string, string>()
                  reportData.coverage_heatmap.forEach(c => {
                    if (!pageTitles.has(c.page_url)) pageTitles.set(c.page_url, c.page_title)
                  })

                  const statusColors: Record<string, string> = {
                    pass: 'bg-green-400',
                    fail: 'bg-red-400',
                    partial: 'bg-yellow-400',
                    not_applicable: 'bg-gray-200',
                  }

                  return (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Eye className="w-5 h-5" />
                          Coverage Heatmap
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Which pages pass which rules. Red = failing, Green = passing, Yellow = partial.
                        </p>
                      </CardHeader>
                      <CardContent>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr>
                                <th className="text-left p-1 font-medium text-muted-foreground sticky left-0 bg-background">Page</th>
                                {ruleIds.map(id => (
                                  <th key={id} className="p-1 text-center font-medium text-muted-foreground w-8">
                                    R{id}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {pages.slice(0, 12).map(pageUrl => (
                                <tr key={pageUrl} className="border-t">
                                  <td className="p-1 truncate max-w-[200px] sticky left-0 bg-background" title={pageUrl}>
                                    {pageTitles.get(pageUrl) || pageUrl.split('/').pop()}
                                  </td>
                                  {ruleIds.map(ruleId => {
                                    const status = cellMap.get(`${pageUrl}:${ruleId}`) || 'not_applicable'
                                    return (
                                      <td key={ruleId} className="p-1 text-center">
                                        <div className={cn(
                                          "w-5 h-5 rounded-sm mx-auto",
                                          statusColors[status]
                                        )} title={`Rule ${ruleId}: ${status}`} />
                                      </td>
                                    )
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm bg-green-400" /> Pass</div>
                          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm bg-yellow-400" /> Partial</div>
                          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm bg-red-400" /> Fail</div>
                          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-sm bg-gray-200" /> N/A</div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })()}

                {/* Priority Matrix */}
                {reportData.priority_matrix.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5" />
                        Priority Matrix — Fix in This Order
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Ranked by severity and impact. Fix RED items first.
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {reportData.priority_matrix.map((item, idx) => {
                          const sevCfg = colorConfig[item.severity] || colorConfig.GRAY
                          return (
                            <div key={idx} className={cn(
                              "flex items-center justify-between p-3 rounded-lg border",
                              sevCfg.bg, sevCfg.border,
                            )}>
                              <div className="flex items-center gap-3">
                                <div className={cn(
                                  "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white",
                                  item.severity === 'RED' ? 'bg-red-500' : 'bg-orange-500',
                                )}>
                                  {idx + 1}
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{item.rule}</p>
                                  <p className="text-xs text-muted-foreground">{item.summary}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 text-right">
                                <div>
                                  <div className={cn("text-sm font-bold", sevCfg.text)}>{item.score}/100</div>
                                  <div className="text-xs text-muted-foreground">{item.finding_count} findings</div>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  <Clock className="w-3 h-3 mr-1" />
                                  {item.effort}
                                </Badge>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Deep Rule Reports with Before/After */}
                {reportData.rule_reports
                  .filter(rr => rr.page_findings.length > 0)
                  .map(rr => {
                    const rrCfg = colorConfig[rr.status_color] || colorConfig.GRAY
                    return (
                      <Card key={rr.rule_id}>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-base">
                              <Wrench className="w-4 h-4" />
                              Rule {rr.rule_id}: {rr.rule_name}
                            </CardTitle>
                            <div className="flex items-center gap-2">
                              <span className={cn("text-sm font-bold", rrCfg.text)}>{rr.score}/100</span>
                              <RuleStatusBadge color={rr.status_color} />
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{rr.executive_summary}</p>
                          {rr.estimated_total_effort && rr.estimated_total_effort !== 'None needed' && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              Estimated fix time: {rr.estimated_total_effort}
                            </div>
                          )}
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {rr.page_findings.map((finding, fIdx) => (
                              <div key={fIdx} className="border rounded-lg p-4 space-y-3">
                                {/* Finding header */}
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1">
                                    <a
                                      href={finding.page_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-sm text-primary hover:underline flex items-center gap-1 font-medium"
                                    >
                                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                      {finding.page_title || finding.page_url}
                                    </a>
                                    <p className="text-sm text-muted-foreground mt-1">{finding.issue}</p>
                                  </div>
                                  <Badge variant="outline" className="text-xs flex-shrink-0">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {finding.effort}
                                  </Badge>
                                </div>

                                {/* Problem excerpt */}
                                {finding.excerpt && (
                                  <div className="bg-red-50 border border-red-100 rounded-md p-3">
                                    <p className="text-xs font-medium text-red-900 mb-1">Problem found:</p>
                                    <p className="text-sm text-red-800 font-mono whitespace-pre-wrap">{finding.excerpt}</p>
                                  </div>
                                )}

                                {/* Fix recommendation */}
                                {finding.fix && (
                                  <div className="bg-blue-50 border border-blue-100 rounded-md p-3">
                                    <p className="text-xs font-medium text-blue-900 mb-1">How to fix:</p>
                                    <p className="text-sm text-blue-800">{finding.fix}</p>
                                  </div>
                                )}

                                {/* Before / After */}
                                {(finding.before || finding.after) && (
                                  <div className="grid grid-cols-2 gap-3">
                                    {finding.before && (
                                      <div className="bg-red-50/50 border border-red-100 rounded-md p-3">
                                        <p className="text-xs font-medium text-red-800 mb-1">Before:</p>
                                        <p className="text-xs text-red-700 font-mono whitespace-pre-wrap">{finding.before}</p>
                                      </div>
                                    )}
                                    {finding.after && (
                                      <div className="bg-green-50/50 border border-green-100 rounded-md p-3">
                                        <p className="text-xs font-medium text-green-800 mb-1">After:</p>
                                        <p className="text-xs text-green-700 font-mono whitespace-pre-wrap">{finding.after}</p>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                {/* ===== AI AGENT SIMULATION ===== */}
                {reportData.agent_simulation && reportData.agent_simulation.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="w-5 h-5" />
                        AI Agent Simulation
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        We asked an AI agent 5 real questions using only your documentation. Here's what happened.
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {reportData.agent_simulation.map((sim, idx) => {
                          const accuracyConfig: Record<string, { bg: string; text: string; label: string }> = {
                            correct: { bg: 'bg-green-50', text: 'text-green-700', label: 'Correct' },
                            partial: { bg: 'bg-yellow-50', text: 'text-yellow-700', label: 'Partial' },
                            incorrect: { bg: 'bg-red-50', text: 'text-red-700', label: 'Incorrect' },
                            hallucination: { bg: 'bg-purple-50', text: 'text-purple-700', label: 'Hallucination' },
                          }
                          const acc = accuracyConfig[sim.accuracy] || accuracyConfig.partial

                          return (
                            <div key={idx} className="border rounded-lg p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium flex-1">
                                  Q: {sim.question}
                                </p>
                                <Badge className={cn(acc.bg, acc.text, "border", `border-${sim.accuracy === 'correct' ? 'green' : sim.accuracy === 'partial' ? 'yellow' : sim.accuracy === 'hallucination' ? 'purple' : 'red'}-200`)}>
                                  {acc.label}
                                </Badge>
                              </div>

                              <div className="bg-muted rounded-md p-3">
                                <p className="text-xs font-medium text-muted-foreground mb-1">Agent's answer:</p>
                                <p className="text-sm">{sim.agent_answer}</p>
                              </div>

                              {sim.problems && sim.accuracy !== 'correct' && (
                                <div className="bg-red-50 border border-red-100 rounded-md p-3">
                                  <p className="text-xs font-medium text-red-900 mb-1">What went wrong:</p>
                                  <p className="text-sm text-red-800">{sim.problems}</p>
                                </div>
                              )}

                              {sim.fix_suggestion && sim.accuracy !== 'correct' && (
                                <div className="bg-blue-50 border border-blue-100 rounded-md p-3">
                                  <p className="text-xs font-medium text-blue-900 mb-1">Fix in your docs:</p>
                                  <p className="text-sm text-blue-800">{sim.fix_suggestion}</p>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {/* Simulation summary */}
                      <div className="mt-4 p-3 bg-muted rounded-lg">
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-green-500" />
                            <span>{reportData.agent_simulation.filter(s => s.accuracy === 'correct').length} correct</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-yellow-500" />
                            <span>{reportData.agent_simulation.filter(s => s.accuracy === 'partial').length} partial</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-red-500" />
                            <span>{reportData.agent_simulation.filter(s => ['incorrect', 'hallucination'].includes(s.accuracy)).length} failed</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ===== REWRITTEN PAGES ===== */}
                {reportData.rewritten_pages && reportData.rewritten_pages.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Rewritten Pages — Copy-Paste Ready
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Your {reportData.rewritten_pages.length} worst-scoring pages, fully rewritten for AI agent consumption.
                        Copy the markdown and deploy.
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {reportData.rewritten_pages.map((rp, idx) => (
                          <div key={idx} className="border rounded-lg overflow-hidden">
                            <div className="p-4 bg-muted/50 border-b">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <a
                                    href={rp.page_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    {rp.page_title}
                                  </a>
                                  {rp.rules_addressed.length > 0 && (
                                    <p className="text-xs text-muted-foreground mt-1">
                                      Fixes: {rp.rules_addressed.join(', ')}
                                    </p>
                                  )}
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    navigator.clipboard.writeText(rp.rewritten_content)
                                    addNotification({ type: 'success', message: 'Copied to clipboard!' })
                                  }}
                                >
                                  Copy Markdown
                                </Button>
                              </div>

                              {rp.changes_summary.length > 0 && (
                                <div className="mt-3 space-y-1">
                                  <p className="text-xs font-medium text-muted-foreground">Changes made:</p>
                                  {rp.changes_summary.map((change, cIdx) => (
                                    <div key={cIdx} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                                      <Check className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
                                      {change}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="p-4 max-h-64 overflow-y-auto">
                              <pre className="text-xs font-mono whitespace-pre-wrap text-muted-foreground leading-relaxed">
                                {rp.rewritten_content}
                              </pre>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* ===== REMEDIATION ROADMAP ===== */}
                {reportData.remediation_roadmap && reportData.remediation_roadmap.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5" />
                        Remediation Roadmap
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        A phased plan to fix your documentation, ordered by priority.
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {reportData.remediation_roadmap.map((phase) => (
                          <div key={phase.phase} className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium text-sm flex items-center gap-2">
                                <div className={cn(
                                  "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white",
                                  phase.phase === 1 ? 'bg-red-500' : phase.phase === 2 ? 'bg-orange-500' : 'bg-green-500',
                                )}>
                                  {phase.phase}
                                </div>
                                {phase.title}
                              </h4>
                              <Badge variant="outline" className="text-xs">
                                <Clock className="w-3 h-3 mr-1" />
                                {phase.effort}
                              </Badge>
                            </div>

                            <div className="space-y-1.5 ml-8">
                              {phase.tasks.map((task, tIdx) => (
                                <div key={tIdx} className="flex items-start gap-2 text-sm">
                                  <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-1.5 flex-shrink-0" />
                                  <div className="flex-1">
                                    <span className="text-muted-foreground">{task.action}</span>
                                    {task.page_url && (
                                      <a
                                        href={task.page_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs text-primary hover:underline ml-1"
                                      >
                                        ({task.page_url.split('/').slice(-2).join('/')})
                                      </a>
                                    )}
                                  </div>
                                  <span className="text-xs text-muted-foreground flex-shrink-0">{task.effort}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            {/* CTA Card */}
            {!hasPaid && !isLowCoverage && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <h3 className="text-xl font-bold mb-2">Unlock Your Full Audit Report</h3>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                      Get per-page findings with before/after fix examples, a priority matrix, and executive summary. Share the report with your team.
                    </p>
                    <Button
                      size="lg"
                      onClick={() => useAssessmentStore.getState().showPaywallModal()}
                    >
                      <Unlock className="w-4 h-4 mr-2" />
                      Get Full Report · $299
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Paywall Modal */}
      <Dialog open={showPaywall} onOpenChange={hidePaywallModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl">Unlock Your Full Audit Report</DialogTitle>
            <DialogDescription>
              AI agent simulation, rewritten pages, before/after fixes, and a week-by-week remediation roadmap. Share the report with your team.
            </DialogDescription>
          </DialogHeader>

          {/* Score reminder */}
          <div className="flex items-center gap-4 p-4 rounded-lg bg-muted">
            <div className="text-center">
              <div className={cn(
                "text-2xl font-bold",
                score >= 80 ? "text-green-600" :
                score >= 60 ? "text-yellow-600" : "text-red-600"
              )}>
                {score}
              </div>
              <div className="text-xs text-muted-foreground">Score</div>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className="flex-1 text-sm text-muted-foreground ml-2">
              <p className="font-medium">
                {redRules > 0 && <span className="text-red-600">{redRules} critical</span>}
                {redRules > 0 && orangeRules > 0 && ' + '}
                {orangeRules > 0 && <span className="text-orange-600">{orangeRules} need improvement</span>}
              </p>
              <p className="text-xs">{getFOMOMessage()}</p>
            </div>
          </div>

          {/* What's included */}
          <div className="space-y-3">
            <h4 className="font-medium text-sm">What's in the full report:</h4>
            <ul className="space-y-2">
              {deliverableFeatures.map(f => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 space-y-4">
            <div className="text-center">
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-3xl font-bold">$299</span>
              </div>
              <p className="text-sm font-medium text-emerald-600 mt-2">
                One-time payment · No subscription
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {reportData?.pages_analyzed || pageCount} pages audited. AI simulation + page rewrites + remediation roadmap.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              Secure payment via Stripe
            </div>

            {isLowCoverage ? (
              <div className="text-center p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-amber-600 mx-auto mb-2" />
                <p className="text-sm text-amber-800 font-medium">Report unavailable for this site</p>
                <p className="text-xs text-amber-700 mt-1">
                  Our crawler could only extract {effectivePageCount} page{effectivePageCount !== 1 ? 's' : ''} of content. Try a more specific docs URL or contact us for help.
                </p>
              </div>
            ) : (
              <Button
                className="w-full"
                size="lg"
                onClick={handlePayment}
                disabled={isProcessingPayment}
              >
                {isProcessingPayment ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Redirecting to checkout...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Unlock Full Report · $299
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Promo Code */}
          <div className="mt-4 pt-4 border-t">
            {!showPromoInput ? (
              <button
                onClick={() => setShowPromoInput(true)}
                className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-2"
              >
                <Gift className="w-4 h-4" />
                Have a promo code?
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium">Enter promo code:</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter code..."
                    value={promoCode}
                    onChange={(e) => { setPromoCode(e.target.value); setPromoError(null) }}
                    onKeyDown={(e) => e.key === 'Enter' && handlePromoCode()}
                    disabled={isApplyingPromo}
                  />
                  <Button onClick={handlePromoCode} variant="outline" disabled={isApplyingPromo}>
                    {isApplyingPromo ? 'Applying...' : 'Apply'}
                  </Button>
                </div>
                {promoError && <p className="text-sm text-red-600">{promoError}</p>}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
