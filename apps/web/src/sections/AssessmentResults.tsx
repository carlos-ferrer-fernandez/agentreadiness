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
  Download,
  Loader2,
  Package,
  XCircle,
  AlertCircle,
  Check,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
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
  'Per-rule evidence: exact URLs and content snippets that fail each rule',
  'Actionable recommendations for every rule',
  'Priority matrix: fix RED issues first, then ORANGE',
  'Confidence scores showing how reliable each finding is',
  'Exportable audit report you can share with your team',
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

  const handleDownload = () => {
    if (!currentAssessment) return
    window.open(assessmentsApi.getDownloadUrl(currentAssessment.id), '_blank')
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

        {/* Download Ready Banner */}
        {isOptimizationDone && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 rounded-lg border border-green-500/30 bg-green-500/5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <Package className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-green-900">Your full audit report is ready!</p>
                  <p className="text-sm text-muted-foreground">
                    {optimizationMetadata?.pages_optimized || pageCount} pages audited with detailed evidence and recommendations.
                  </p>
                </div>
              </div>
              <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700">
                <Download className="w-4 h-4 mr-2" />
                Download Report
              </Button>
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

        {/* FOMO Banner (only if not paid) */}
        {!hasPaid && (redRules > 0 || orangeRules > 0) && (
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
                Unlock Full Report · $99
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
                    <span className="font-medium">{pageCount}</span>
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
                  Each rule is evaluated across all {pageCount} pages of your documentation.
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
                                        >
                                          <EyeOff className="w-3 h-3 mr-2" />
                                          Unlock Evidence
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
                                        >
                                          <EyeOff className="w-3 h-3 mr-2" />
                                          Unlock Recommendations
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

            {/* CTA Card */}
            {!hasPaid && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <h3 className="text-xl font-bold mb-2">Unlock Your Full Audit Report</h3>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                      Get evidence (exact URLs and snippets), actionable fix recommendations, and a priority matrix for every rule.
                    </p>
                    <Button
                      size="lg"
                      onClick={() => useAssessmentStore.getState().showPaywallModal()}
                    >
                      <Unlock className="w-4 h-4 mr-2" />
                      Get Full Report · $99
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
              Get evidence, specific URLs, and actionable fix recommendations for every rule. Share the report with your team.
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
                <span className="text-3xl font-bold">$99</span>
              </div>
              <p className="text-sm font-medium text-emerald-600 mt-2">
                One-time payment · No subscription
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {pageCount} pages audited. Evidence + recommendations for every rule.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              Secure payment via Stripe
            </div>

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
                  Unlock Full Report · $99
                </>
              )}
            </Button>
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
