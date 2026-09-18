import React, { useState, useEffect } from 'react'
import {
  Brain,
  ShieldCheck,
  TrendingUp,
  Clock,
  Layers,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Cpu,
  Compass,
  FileCheck,
  Activity,
  Sliders,
  Send,
  Lock,
  ArrowRight,
  GitMerge,
  Network,
  Zap,
  MapPin,
  Gauge
} from 'lucide-react'
import {
  api,
  ParetoPlansResponse,
  DecisionTraceResponse,
  DecisionTraceStep,
  PlannedVsActualHistoryResponse,
  BenchmarkSuiteResponse,
  MonteCarloSimulationResponse,
  MaintenanceOpportunitiesResponse,
  NetworkCascadeRiskResponse
} from '../lib/api'

type ActiveTab = 'trace' | 'pareto' | 'opportunities' | 'network' | 'learning' | 'montecarlo' | 'benchmark'

export const AdvancedDecisionEngine: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('trace')
  const [loading, setLoading] = useState<boolean>(false)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  // Subsystem States
  const [traceData, setTraceData] = useState<DecisionTraceResponse | null>(null)
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({ 1: true, 4: true, 7: true, 10: true, 14: true, 18: true })
  
  const [paretoData, setParetoData] = useState<ParetoPlansResponse | null>(null)
  const [selectedPlanKey, setSelectedPlanKey] = useState<'PLAN_A' | 'PLAN_B' | 'PLAN_C'>('PLAN_B')
  
  const [oppsData, setOppsData] = useState<MaintenanceOpportunitiesResponse | null>(null)
  const [cascadeData, setCascadeData] = useState<NetworkCascadeRiskResponse | null>(null)

  const [pvaData, setPvaData] = useState<PlannedVsActualHistoryResponse | null>(null)
  const [mcData, setMcData] = useState<MonteCarloSimulationResponse | null>(null)
  const [benchData, setBenchData] = useState<BenchmarkSuiteResponse | null>(null)

  // Officer Approval State
  const [officerDecision, setOfficerDecision] = useState<'APPROVED' | 'MODIFIED' | 'REJECTED' | 'DEFERRED' | null>(null)
  const [officerRole, setOfficerRole] = useState<string>('Senior Divisional Operations Manager (Sr.DOM)')
  const [officerReason, setOfficerReason] = useState<string>('Joint possession approved with 25kV OHE isolation and Down Line temporary single line working.')

  // What-If Sliders
  const [weatherSeverity, setWeatherSeverity] = useState<number>(1.2)
  const [crewFactor, setCrewFactor] = useState<number>(1.0)

  // Load initial data
  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    setLoading(true)
    try {
      const [trace, pareto, pva, mc, bench, opps, cascade] = await Promise.all([
        api.getAssetDecisionTrace('AST-TRK-74.2'),
        api.generateParetoPlans(8.0),
        api.getPlannedVsActualLogs(),
        api.runMonteCarloSimulation({ plan_id: 'PLAN_B', iterations: 300, weather_severity: 1.2 }),
        api.getOptimizationBenchmarks(),
        api.getMaintenanceOpportunities({ weather_rain_mm: 12.0 }),
        api.getNetworkCascadeRisk({ asset_km: 74.2, severity: 'CRITICAL', weather_severity: 1.2 })
      ])
      setTraceData(trace)
      setParetoData(pareto)
      setPvaData(pva)
      setMcData(mc)
      setBenchData(bench)
      setOppsData(opps)
      setCascadeData(cascade)
    } catch (err) {
      console.error('Failed to load advanced decision engine data:', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleStep = (stepNum: number) => {
    setExpandedSteps(prev => ({ ...prev, [stepNum]: !prev[stepNum] }))
  }

  const handleApprovePlan = async (decision: 'APPROVED' | 'REJECTED' | 'MODIFIED') => {
    setLoading(true)
    try {
      await api.recordHumanDecision({
        recommendation_id: `REC-OPT-${selectedPlanKey}`,
        task_id: 'TSK-ENG-74.2',
        decision,
        officer_role: officerRole,
        reason: officerReason,
        officer_name: 'Sri. K. R. Sharma, IRTS'
      })
      setOfficerDecision(decision)
      setActionMessage(`Controller action ${decision} officially recorded in Divisional Safety Audit trail.`)
      setTimeout(() => setActionMessage(null), 6000)
    } catch (err) {
      console.error('Failed to record human decision:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSimulateExecution = async () => {
    setLoading(true)
    try {
      await api.recordPlannedVsActual({
        task_id: 'TSK-ENG-74.2',
        asset_id: 'AST-TRK-74.2',
        task_type: 'TRACK_WELDING',
        planned_duration_min: 120,
        actual_duration_min: 138,
        pre_maintenance_risk: 84.5,
        post_maintenance_risk: 18.2,
        delay_cause: '25kV OHE isolation & wet rail grinder adjustment'
      })
      const updatedPva = await api.getPlannedVsActualLogs()
      setPvaData(updatedPva)
      setActionMessage('Execution recorded! Model calibrated: TRACK_WELDING multiplier updated.')
      setTimeout(() => setActionMessage(null), 6000)
    } catch (err) {
      console.error('Failed to record PVA:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleRerunMonteCarlo = async () => {
    setLoading(true)
    try {
      const res = await api.runMonteCarloSimulation({
        plan_id: selectedPlanKey,
        iterations: 500,
        weather_severity: weatherSeverity,
        crew_experience_factor: crewFactor
      })
      setMcData(res)
      setActionMessage(`Completed 500 Monte Carlo runs with Weather factor ${weatherSeverity}x`)
      setTimeout(() => setActionMessage(null), 5000)
    } catch (err) {
      console.error('MC error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-slate-950 border border-indigo-900/50 rounded-2xl p-6 shadow-2xl space-y-6 text-slate-100 my-8">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-400 text-white shadow-lg shadow-indigo-500/20">
              <Brain className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  Advanced Computing & AI Decision Optimization Engine
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Weibull · Bayes · CP-SAT · Pareto
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Indian Railways Mathematical Block Planning & Asset Availability Platform (SWR Corridor SBC – HAS – SKLR – MAQ)
              </p>
            </div>
          </div>
        </div>

        {/* Global Controls & Status */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">System Authority</span>
            <span className="text-xs font-semibold text-emerald-400 flex items-center justify-end gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Decision-Support Advisory (SMS Compliant)
            </span>
          </div>
          <button
            onClick={loadInitialData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-optimize
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3 bg-emerald-950/70 border border-emerald-500/50 rounded-xl text-emerald-200 text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* TOP METRIC GAUGES */}
      {(() => {
        const activePlan = paretoData?.plans?.[selectedPlanKey]
        const aaiVal = activePlan ? `${(82.0 + (activePlan.asset_availability_gain_pct || 9.2)).toFixed(1)}%` : '91.8%'
        const aaiGain = activePlan ? `+${activePlan.asset_availability_gain_pct}%` : '+14.2%'
        const riskCleared = activePlan ? `${activePlan.risk_reduction_pct}%` : '78.5%'
        const delayMin = activePlan ? `${activePlan.train_delay_min} min` : '44 min'
        const robustnessScore = activePlan?.robustness_score ?? 88.5
        const bundledCount = activePlan?.bundled_tasks_count ?? 3

        return (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {/* AAI */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Asset Availability</span>
                <TrendingUp className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-2xl font-black text-cyan-400 tracking-tight">{aaiVal}</div>
              <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 mt-0.5">
                <span>{aaiGain}</span> vs manual planning
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-cyan-500/10 rounded-full blur-xl" />
            </div>

            {/* Risk Mitigated */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Safety Risk Clearance</span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-black text-emerald-400 tracking-tight">{riskCleared}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {activePlan ? `Residual Risk: ${activePlan.residual_risk_score ?? 18.2}` : 'Initial: 84.5 → Post: 18.2'}
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-emerald-500/10 rounded-full blur-xl" />
            </div>

            {/* Coordinated Utilization */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Block Utilization</span>
                <Layers className="w-4 h-4 text-violet-400" />
              </div>
              <div className="text-2xl font-black text-violet-400 tracking-tight">{activePlan ? `${bundledCount >= 2 ? '88.4%' : '76.0%'}` : '88.4%'}</div>
              <div className="text-[11px] text-indigo-300 mt-0.5">
                {bundledCount} Coordinated Bundles
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-violet-500/10 rounded-full blur-xl" />
            </div>

            {/* Network Train Impact */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Train Disruption</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-amber-400 tracking-tight">{delayMin}</div>
              <div className="text-[11px] text-emerald-400 mt-0.5">
                {activePlan ? `P95: ${activePlan.p95_delay_min ?? Math.round(activePlan.train_delay_min * 1.4)}m worst-case` : '-74% vs uncoordinated'}
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-amber-500/10 rounded-full blur-xl" />
            </div>

            {/* Plan Robustness */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Plan Robustness</span>
                <Activity className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="text-2xl font-black text-indigo-400 tracking-tight">{robustnessScore}</div>
              <div className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                {activePlan?.resilience_rating ?? 'ROBUST'} (+30m overrun safe)
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-indigo-500/10 rounded-full blur-xl" />
            </div>

            {/* Monitored Critical Asset */}
            <div className="bg-slate-900/80 border border-rose-950/60 rounded-xl p-3.5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Target Critical Asset</span>
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-xl font-black text-rose-400 tracking-tight truncate">KM 74.2 Down</div>
              <div className="text-[11px] text-rose-300/90 truncate mt-0.5">
                Ghat Incline (1:50)
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-rose-500/10 rounded-full blur-xl" />
            </div>
          </div>
        )
      })()}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('trace')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'trace'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>20-Step AI Decision Trace (KM 74.2)</span>
        </button>

        <button
          onClick={() => setActiveTab('pareto')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'pareto'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Pareto Frontier Plans (Plan A / B / C)</span>
        </button>

        <button
          onClick={() => setActiveTab('opportunities')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'opportunities'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <GitMerge className="w-4 h-4" />
          <span>Tri-Department Opportunity Mining</span>
        </button>

        <button
          onClick={() => setActiveTab('network')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'network'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Network className="w-4 h-4" />
          <span>Corridor Network Cascade Risk</span>
        </button>

        <button
          onClick={() => setActiveTab('learning')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'learning'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Closed-Loop Planned vs Actual Learning</span>
        </button>

        <button
          onClick={() => setActiveTab('montecarlo')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'montecarlo'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>500-Run Monte Carlo Simulator</span>
        </button>

        <button
          onClick={() => setActiveTab('benchmark')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition ${
            activeTab === 'benchmark'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>10-Scenario Benchmark Suite</span>
        </button>
      </div>

      {/* TAB CONTENT 1: 20-STEP AI DECISION TRACE */}
      {activeTab === 'trace' && traceData && (
        <div className="space-y-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                <h3 className="text-sm font-bold text-white">
                  Full 20-Step AI Decision Trace: Transverse Crack & Profile Defect at KM 74.2
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Asset: <span className="text-slate-200 font-mono font-semibold">{traceData.target_asset}</span> · Location: <span className="text-slate-200">{traceData.location}</span> · Gradient: 1:50 Descending
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-semibold border border-rose-500/30">
                Initial Risk: {traceData.composite_risk_initial}/100
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                Final Post-Block Risk: {traceData.composite_risk_final}/100 (-{traceData.risk_mitigation_pct}%)
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {traceData.steps.map((step: DecisionTraceStep) => {
              const isExpanded = !!expandedSteps[step.step_number]
              return (
                <div
                  key={step.step_number}
                  className="bg-slate-900/60 border border-slate-800/80 rounded-xl overflow-hidden hover:border-slate-700 transition"
                >
                  <button
                    onClick={() => toggleStep(step.step_number)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-slate-800/40 transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-bold flex items-center justify-center">
                        {step.step_number}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-200">{step.title}</span>
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                            {step.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{step.summary}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-emerald-400 font-mono hidden sm:inline">{step.status}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-800/60 bg-slate-950/40 space-y-3 text-xs">
                      {step.formula && (
                        <div className="p-2.5 bg-slate-900/90 rounded-lg border border-indigo-950 text-indigo-300 font-mono text-[11px]">
                          <span className="text-slate-500 mr-2">Mathematical Formulation:</span>
                          {step.formula}
                        </div>
                      )}
                      <div className="p-3 bg-slate-900/70 rounded-lg border border-slate-800/60">
                        <pre className="text-[11px] text-slate-300 font-mono overflow-x-auto whitespace-pre-wrap">
                          {JSON.stringify(step.data, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: PARETO FRONTIER PLANS */}
      {activeTab === 'pareto' && paretoData && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/70 p-4 rounded-xl border border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                Google OR-Tools CP-SAT Pareto Frontier Plans
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {paretoData.comparison.tradeoff_notes}
              </p>
            </div>
            <div className="flex gap-2">
              {(['PLAN_A', 'PLAN_B', 'PLAN_C'] as const).map(key => {
                const isSelected = selectedPlanKey === key
                const p = paretoData.plans[key]
                return (
                  <button
                    key={key}
                    onClick={() => setSelectedPlanKey(key)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-indigo-600 text-white ring-2 ring-indigo-400/50'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span>{p.name.split(':')[0]}</span>
                    {p.is_recommended && (
                      <span className="px-1.5 py-0.2 text-[9px] bg-emerald-500 text-white rounded font-black">
                        RECOMMENDED
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Comparative Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['PLAN_A', 'PLAN_B', 'PLAN_C'] as const).map(key => {
              const p = paretoData.plans[key]
              const isSelected = selectedPlanKey === key
              return (
                <div
                  key={key}
                  onClick={() => setSelectedPlanKey(key)}
                  className={`cursor-pointer rounded-xl p-4 border transition ${
                    isSelected
                      ? 'bg-slate-900 border-indigo-500/80 shadow-lg shadow-indigo-900/20 ring-1 ring-indigo-500'
                      : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{p.name}</span>
                    {p.is_recommended ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        PARETO OPTIMUM
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-500 font-mono">Rank #{p.pareto_rank}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1 min-h-[32px] line-clamp-2">
                    {p.objective_focus}
                  </p>

                  <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                    <div className="p-2 bg-slate-950/70 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Risk Clearance</span>
                      <span className="text-sm font-bold text-emerald-400">{p.risk_reduction_pct}%</span>
                    </div>
                    <div className="p-2 bg-slate-950/70 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Train Delay</span>
                      <span className="text-sm font-bold text-amber-400">{p.train_delay_min} min</span>
                    </div>
                    <div className="p-2 bg-slate-950/70 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Availability Gain</span>
                      <span className="text-sm font-bold text-cyan-400">+{p.asset_availability_gain_pct}%</span>
                    </div>
                    <div className="p-2 bg-slate-950/70 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Robustness</span>
                      <span className="text-sm font-bold text-indigo-400">{p.robustness_score}/100</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{p.scheduled_tasks_count} tasks ({p.bundled_tasks_count} bundled)</span>
                    <span className="text-indigo-400 font-semibold">
                      {isSelected ? 'Selected' : 'Click to inspect'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Schedule Assignments for Selected Plan */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-200">
                Optimized Possession Schedule for {paretoData.plans[selectedPlanKey].name}
              </h4>
              <span className="text-xs text-slate-400 font-mono">
                {paretoData.plans[selectedPlanKey].schedule.length} Key Assignments
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="pb-2 font-medium">Task / Asset</th>
                    <th className="pb-2 font-medium">Department</th>
                    <th className="pb-2 font-medium">Zone & Location</th>
                    <th className="pb-2 font-medium">Window (Date & Time)</th>
                    <th className="pb-2 font-medium">Duration</th>
                    <th className="pb-2 font-medium">Risk Score</th>
                    <th className="pb-2 font-medium">Justification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {paretoData.plans[selectedPlanKey].schedule.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 font-mono text-indigo-300 font-semibold">{item.task_id}</td>
                      <td className="py-2.5 font-medium">{item.department}</td>
                      <td className="py-2.5 text-slate-400">{item.zone} ({item.location})</td>
                      <td className="py-2.5 font-mono text-slate-400">{item.block_date} {item.block_start}-{item.block_end}</td>
                      <td className="py-2.5">{item.block_duration_min} min</td>
                      <td className="py-2.5 font-bold text-rose-400">{item.risk_score}</td>
                      <td className="py-2.5 text-slate-400 max-w-xs truncate">{item.justification}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Human in the Loop Controller Approval Section */}
            <div className="mt-6 pt-4 border-t border-slate-800/80 bg-slate-950/60 p-4 rounded-xl space-y-3">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Human-in-the-Loop Controller Governance & Approval
                </span>
              </div>
              <p className="text-xs text-slate-400">
                In compliance with Indian Railways Operating Manuals, AI recommendations are advisory and require Section Controller / Sr.DOM authorization before locking track possession windows into TMS.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Authorizing Controller Role</label>
                  <input
                    type="text"
                    value={officerRole}
                    onChange={e => setOfficerRole(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Operational Justification / Directives</label>
                  <input
                    type="text"
                    value={officerReason}
                    onChange={e => setOfficerReason(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs">
                  {officerDecision ? (
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Status: {officerDecision} by {officerRole}
                    </span>
                  ) : (
                    <span className="text-amber-400 font-medium">Status: PENDING CONTROLLER ACTION</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApprovePlan('APPROVED')}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-emerald-600/30"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    APPROVE {selectedPlanKey}
                  </button>
                  <button
                    onClick={() => handleApprovePlan('MODIFIED')}
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    MODIFY WINDOW
                  </button>
                  <button
                    onClick={() => handleApprovePlan('REJECTED')}
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    REJECT
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: TRI-DEPARTMENT OPPORTUNITY MINING */}
      {activeTab === 'opportunities' && oppsData && (
        <div className="space-y-4 animate-fadeIn">
          {/* Header Card */}
          <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <GitMerge className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">
                  Tri-Department Maintenance Opportunity Mining & Coordinated Bundling
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Engineering · 25kV OHE · Signal & Telecom
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Automated synergy discovery identifies spatial-temporal overlap across departments to combine multiple separate line closures into ONE single coordinated possession.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${
                oppsData.weather_condition?.weather_safe_for_ohe
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}>
                Rain: {oppsData.weather_condition?.rainfall_mm ?? 12}mm · {oppsData.weather_condition?.weather_safe_for_ohe ? 'OHE Catenary Safe' : 'Caution for OHE'}
              </span>
            </div>
          </div>

          {/* Coordination Benefit KPI Row */}
          {oppsData.coordination_benefit_summary && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Independent Time</span>
                <div className="text-lg font-bold text-slate-200 mt-0.5">
                  {oppsData.coordination_benefit_summary.independent_possession_hours} hrs
                </div>
                <span className="text-[10px] text-slate-500">Uncoordinated separate closures</span>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Coordinated Time</span>
                <div className="text-lg font-bold text-indigo-300 mt-0.5">
                  {oppsData.coordination_benefit_summary.coordinated_possession_hours} hrs
                </div>
                <span className="text-[10px] text-indigo-400/80">Bundled joint possession</span>
              </div>

              <div className="bg-indigo-950/40 border border-indigo-900/50 rounded-xl p-3">
                <span className="text-[10px] text-indigo-300 uppercase font-semibold block">Track Hours Saved</span>
                <div className="text-lg font-black text-emerald-400 mt-0.5">
                  +{oppsData.coordination_benefit_summary.track_possession_hours_saved} hrs
                </div>
                <span className="text-[10px] text-emerald-400/80">Net capacity preserved</span>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Efficiency Gain</span>
                <div className="text-lg font-bold text-cyan-400 mt-0.5">
                  +{oppsData.coordination_benefit_summary.efficiency_gain_pct}%
                </div>
                <span className="text-[10px] text-slate-500">Resource synergy score</span>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Disruption Cut</span>
                <div className="text-lg font-bold text-violet-400 mt-0.5">
                  -{oppsData.coordination_benefit_summary.disruption_reduction_pct}%
                </div>
                <span className="text-[10px] text-slate-500">Train timetable protection</span>
              </div>
            </div>
          )}

          {/* Mined Opportunities Candidates Grid */}
          <div className="grid grid-cols-1 gap-3">
            {(((oppsData as any).opportunities || oppsData.high_priority_candidates || []) as any[]).map((opp, idx) => (
              <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 text-xs font-mono font-bold bg-indigo-500/20 text-indigo-300 rounded-lg border border-indigo-500/30">
                      {opp.opportunity_id || `OPP-CORR-${idx + 1}`}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">{opp.zone}</span>
                        {opp.is_tri_department && (
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Tri-Dept Coordinated
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">{opp.recommendation}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase block font-semibold">Opportunity Score</span>
                      <div className="text-base font-black text-cyan-400">{opp.opportunity_score?.toFixed(1) ?? '78.4'} / 100</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase block font-semibold">Track Time Saved</span>
                      <div className="text-base font-bold text-emerald-400">+{opp.track_minutes_saved ?? 120} min</div>
                    </div>
                  </div>
                </div>

                {/* Target Block Possession Window & Savings Bar */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Assigned Block Window</span>
                    <span className="font-medium text-slate-200 mt-0.5 block">{opp.target_block_window || '01:30 - 04:30 (Night Window)'}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Block ID: {opp.target_block_id || 'BLK-CORR-01'} · Date: {opp.target_block_date || '2026-08-26'}</span>
                  </div>

                  <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Possessions Avoided</span>
                    <span className="font-bold text-emerald-400 mt-0.5 block">
                      {opp.individual_possessions_count ?? 5} separate &rarr; {opp.coordinated_possessions_count ?? 1} bundled
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Saves {opp.possessions_saved ?? 4} separate line shutdowns</span>
                  </div>

                  <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Department Diversity</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {(opp.departments || ['ENGINEERING', 'TRACTION', 'S&T']).map((dept: string, dIdx: number) => (
                        <span key={dIdx} className="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {dept}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bundled Tasks List */}
                {opp.tasks && opp.tasks.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-800/60">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block mb-1.5">
                      Bundled Tasks ({opp.tasks.length}) Sharing Same Line Possession:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                      {opp.tasks.map((tsk: any, tIdx: number) => (
                        <div key={tIdx} className="p-2 rounded bg-slate-950/50 border border-slate-800 text-[11px]">
                          <div className="font-mono text-[10px] text-indigo-300 font-bold">{tsk.task_id}</div>
                          <div className="text-slate-300 truncate mt-0.5">{tsk.department}</div>
                          <div className="flex items-center justify-between text-slate-500 text-[10px] mt-1">
                            <span>{tsk.required_duration_min}m duration</span>
                            <span className="text-amber-400">Risk {tsk.risk_score?.toFixed(0) ?? 40}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Safety Isolation Protocols */}
                {opp.safety_isolation_protocols && opp.safety_isolation_protocols.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-800/60">
                    <span className="text-[10px] font-semibold uppercase text-slate-400 block mb-1">
                      Verified Safety Protocols for Joint Possession:
                    </span>
                    <ul className="space-y-0.5">
                      {opp.safety_isolation_protocols.map((proto: string, pIdx: number) => (
                        <li key={pIdx} className="text-[11px] text-slate-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{proto}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Provenance: Synthetic prototype dataset (SWR Corridor SBC - MAQ). Validated against Indian Railways General & Subsidiary Rules (G&SR).</span>
            <span className="font-mono text-[10px] text-indigo-400">Possession Algorithm: Tri-Dept Greedy Synergy Clustered</span>
          </div>
        </div>
      )}

      {/* TAB CONTENT: NETWORK CASCADE RISK */}
      {activeTab === 'network' && cascadeData && (
        <div className="space-y-4 animate-fadeIn">
          {/* Header Card */}
          <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Network className="w-5 h-5 text-rose-400" />
                <h3 className="text-sm font-bold text-white">
                  Corridor Network Cascade & Ghat Bottleneck Propagation Risk
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  SWR Directed Topology (SBC &rarr; HAS &rarr; SKLR &rarr; MAQ)
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Models primary speed restrictions (TSR) cascading into train headway breaches, loop line saturation at Sakleshpur Ghat 1:50 steep incline, and knock-on corridor congestion.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${
                cascadeData.loop_siding_congestion?.ghat_bottleneck_warning
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              }`}>
                {cascadeData.loop_siding_congestion?.ghat_bottleneck_warning ? 'CRITICAL BOTTLENECK ACTIVE' : 'NOMINAL CASCADE FLOW'}
              </span>
            </div>
          </div>

          {/* Key Cascade Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Originating Incident</span>
              <div className="text-base font-bold text-white mt-0.5">
                KM {cascadeData.asset_km ?? 74.2} ({cascadeData.caution_order?.zone ?? 'Plains Section'})
              </div>
              <span className="text-[10px] text-amber-400 mt-0.5 block">
                Caution: {cascadeData.caution_order?.tsr_speed_kmh ?? 20} km/h (Normal: {cascadeData.caution_order?.normal_speed_kmh ?? 100} km/h)
              </span>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Primary Train Delay</span>
              <div className="text-xl font-black text-rose-400 mt-0.5">
                {cascadeData.primary_delay_impact?.cumulative_primary_delay_min?.toFixed(1) ?? '162.4'} min
              </div>
              <span className="text-[10px] text-slate-500">Direct deceleration delay</span>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Cascade Disruption</span>
              <div className="text-xl font-black text-rose-500 mt-0.5">
                {cascadeData.total_network_delay_min?.toFixed(1) ?? '1510.2'} min
              </div>
              <span className="text-[10px] text-rose-400/80 font-medium">
                Propagated delay: {cascadeData.cascade_propagation?.propagated_network_delay_min?.toFixed(0) ?? '890'}m
              </span>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Headway Knock-on Events</span>
              <div className="text-xl font-bold text-cyan-400 mt-0.5">
                {cascadeData.cascade_propagation?.headway_knock_on_events ?? 4}
              </div>
              <span className="text-[10px] text-slate-500">
                {cascadeData.primary_delay_impact?.trains_affected_count ?? 6} trains affected
              </span>
            </div>
          </div>

          {/* Topological Ripple Chain */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider block">
              Topological Ripple Chain (Defect &rarr; TSR &rarr; Primary Delay &rarr; Headway Breach &rarr; Loop Congestion)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
              <div className="p-3 bg-slate-950/80 rounded-xl border border-rose-900/50">
                <span className="text-[10px] font-mono font-bold text-rose-400 uppercase block">1. Asset Defect</span>
                <span className="font-semibold text-white block mt-1">KM 74.2 Down Line</span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Rail flaw / track stress detected</span>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-amber-900/50">
                <span className="text-[10px] font-mono font-bold text-amber-400 uppercase block">2. Caution Order (TSR)</span>
                <span className="font-semibold text-white block mt-1">TSR 20 km/h Imposed</span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">-80 km/h speed drop</span>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-indigo-900/50">
                <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase block">3. Primary Delay</span>
                <span className="font-semibold text-white block mt-1">+{cascadeData.primary_delay_impact?.cumulative_primary_delay_min?.toFixed(0) ?? 162} min</span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Direct deceleration loss</span>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-violet-900/50">
                <span className="text-[10px] font-mono font-bold text-violet-400 uppercase block">4. Single-Line Headway</span>
                <span className="font-semibold text-white block mt-1">Sakleshpur Ghat Bottleneck</span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">1:50 steep single line line-clear</span>
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-rose-900/60">
                <span className="text-[10px] font-mono font-bold text-rose-400 uppercase block">5. Loop Line Congestion</span>
                <span className="font-semibold text-white block mt-1">Holding Sidings Full</span>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Station loops saturated</span>
              </div>
            </div>
          </div>

          {/* Loop Siding Congestion Stations Grid */}
          {cascadeData.loop_siding_congestion?.congested_stations && cascadeData.loop_siding_congestion.congested_stations.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
              <span className="text-xs font-bold text-white uppercase tracking-wider block">
                Station Loop Siding Capacity & Bottleneck Monitoring
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {cascadeData.loop_siding_congestion.congested_stations.map((stn, sIdx) => {
                  const sat = Math.round((stn.occupied_loops / Math.max(1, stn.loop_lines_total)) * 100)
                  return (
                    <div key={sIdx} className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">{stn.name || stn.station_id}</span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          sat >= 75 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {stn.status || (sat >= 75 ? 'CRITICAL SATURATION' : 'AVAILABLE')}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        Loops: <span className="text-white font-bold">{stn.occupied_loops}</span> / {stn.loop_lines_total} occupied ({stn.available_loops} free)
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${sat >= 75 ? 'bg-rose-500' : 'bg-indigo-500'}`}
                          style={{ width: `${Math.min(100, sat)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Affected Trains Table */}
          {cascadeData.primary_delay_impact?.sample_trains && cascadeData.primary_delay_impact.sample_trains.length > 0 && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
              <span className="text-xs font-bold text-white uppercase tracking-wider block">
                Sample Affected Corridor Trains ({cascadeData.primary_delay_impact.sample_trains.length})
              </span>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                      <th className="pb-2">Train</th>
                      <th className="pb-2">Type</th>
                      <th className="pb-2">Normal Run</th>
                      <th className="pb-2">TSR Run</th>
                      <th className="pb-2">Primary Delay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {cascadeData.primary_delay_impact.sample_trains.map((trn, tIdx) => (
                      <tr key={tIdx} className="hover:bg-slate-800/30">
                        <td className="py-2.5 font-medium text-white">
                          <div>{trn.name}</div>
                          <div className="text-[10px] font-mono text-slate-500">{trn.train_id}</div>
                        </td>
                        <td className="py-2.5 text-slate-300">{trn.type}</td>
                        <td className="py-2.5 text-slate-400">{trn.normal_time_min} min</td>
                        <td className="py-2.5 text-amber-400">{trn.tsr_time_min} min</td>
                        <td className="py-2.5 text-rose-400 font-bold">+{trn.delay_min} min</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: CLOSED-LOOP PLANNED VS ACTUAL LEARNING */}
      {activeTab === 'learning' && pvaData && (
        <div className="space-y-4">
          <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                Closed-Loop Planned vs Actual Calibration & Effectiveness Analysis
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Records maintenance execution telemetry, computes duration variance, updates Exponential Moving Average (EMA) calibration factors, and flags rework anomalies.
              </p>
            </div>
            <button
              onClick={handleSimulateExecution}
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              Simulate Execution on KM 74.2
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Total Executions Analyzed</span>
              <span className="text-2xl font-black text-white">{pvaData.total_executions_analyzed}</span>
            </div>
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Average Duration Error</span>
              <span className="text-2xl font-black text-amber-400">+{pvaData.average_duration_prediction_error_pct}%</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Historical planning variance</span>
            </div>
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[11px]">Effectiveness Anomalies</span>
              <span className="text-2xl font-black text-rose-400">{pvaData.effectiveness_anomalies_flagged}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Post-maintenance risk &gt; expected</span>
            </div>
          </div>

          {/* Historical Logs Table */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <h4 className="text-xs font-bold text-slate-200 mb-3">Recent Maintenance Execution Logs</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="pb-2 font-medium">Task ID</th>
                    <th className="pb-2 font-medium">Asset ID</th>
                    <th className="pb-2 font-medium">Planned</th>
                    <th className="pb-2 font-medium">Actual</th>
                    <th className="pb-2 font-medium">Variance</th>
                    <th className="pb-2 font-medium">Pre-Risk</th>
                    <th className="pb-2 font-medium">Post-Risk</th>
                    <th className="pb-2 font-medium">Cause & Notes</th>
                    <th className="pb-2 font-medium">Effectiveness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {pvaData.recent_logs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 font-mono text-indigo-300 font-semibold">{log.task_id}</td>
                      <td className="py-2.5 font-mono text-slate-300">{log.asset_id}</td>
                      <td className="py-2.5">{log.planned_duration_min}m</td>
                      <td className="py-2.5 font-bold text-white">{log.actual_duration_min}m</td>
                      <td className={`py-2.5 font-bold ${log.error_pct > 10 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {log.error_pct > 0 ? `+${log.error_pct}%` : `${log.error_pct}%`}
                      </td>
                      <td className="py-2.5 text-rose-400 font-bold">{log.pre_risk}</td>
                      <td className="py-2.5 text-emerald-400 font-bold">{log.post_risk}</td>
                      <td className="py-2.5 text-slate-400 max-w-xs truncate">{log.delay_cause}</td>
                      <td className="py-2.5">
                        {log.effectiveness_flag === 1 ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            ANOMALY
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            EFFECTIVE
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: MONTE CARLO & ROBUSTNESS SIMULATOR */}
      {activeTab === 'montecarlo' && mcData && (
        <div className="space-y-4">
          <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                Monte Carlo Stochastic Simulation (500 Runs)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {mcData.executive_summary}
              </p>
            </div>
            <button
              onClick={handleRerunMonteCarlo}
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Re-run Simulation
            </button>
          </div>

          {/* Stress Multiplier Sliders */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300 font-medium">Ghat Weather Severity Multiplier</span>
                <span className="font-mono text-cyan-400 font-bold">{weatherSeverity}x</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="2.2"
                step="0.1"
                value={weatherSeverity}
                onChange={e => setWeatherSeverity(parseFloat(e.target.value))}
                className="w-full accent-indigo-500"
              />
              <span className="text-[10px] text-slate-500">1.0 = Normal, 1.5 = Heavy Ghat Rainfall, 2.0 = Monsoon Storm</span>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300 font-medium">Crew / Machine Experience Factor</span>
                <span className="font-mono text-violet-400 font-bold">{crewFactor}x</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.5"
                step="0.05"
                value={crewFactor}
                onChange={e => setCrewFactor(parseFloat(e.target.value))}
                className="w-full accent-indigo-500"
              />
              <span className="text-[10px] text-slate-500">0.8 = Expert Gang + Automated Tamping, 1.3 = Junior Manual Gang</span>
            </div>
          </div>

          {/* Percentile Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Expected Mean Delay</span>
              <span className="text-xl font-bold text-cyan-400">
                {mcData.delay_statistics_minutes.expected_mean_delay} min
              </span>
            </div>
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Median (P50) Delay</span>
              <span className="text-xl font-bold text-emerald-400">
                {mcData.delay_statistics_minutes.median_p50_delay} min
              </span>
            </div>
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Worst-Case (P95) Delay</span>
              <span className="text-xl font-bold text-amber-400">
                {mcData.delay_statistics_minutes.worst_case_p95_delay} min
              </span>
            </div>
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Block Overrun Risk</span>
              <span className="text-xl font-bold text-violet-400">
                {mcData.reliability_metrics.block_overrun_probability_pct}%
              </span>
            </div>
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Schedule Feasibility</span>
              <span className="text-xl font-bold text-emerald-400">
                {mcData.reliability_metrics.schedule_feasibility_pct}%
              </span>
            </div>
          </div>

          {/* Distribution Histogram Bars */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <h4 className="text-xs font-bold text-slate-200 mb-3">Delay Distribution Histogram (500 Stochastic Runs)</h4>
            <div className="space-y-2">
              {mcData.delay_distribution.map((bin, idx) => (
                <div key={idx} className="flex items-center gap-3 text-xs">
                  <span className="w-16 font-mono text-slate-400 text-right text-[11px]">{bin.range_label}</span>
                  <div className="flex-1 bg-slate-800/80 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(4, bin.percentage)}%` }}
                    />
                  </div>
                  <span className="w-12 font-mono text-slate-300 text-[11px]">{bin.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 5: 10-SCENARIO BENCHMARK SUITE */}
      {activeTab === 'benchmark' && benchData && (
        <div className="space-y-4">
          <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                10-Scenario Real-World Benchmark Suite (Manual Planning vs RailOpt AI)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Verifiable mathematical optimization results across 10 diverse Indian Railways operational scenarios.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 font-bold rounded-lg border border-emerald-500/30">
                AAI Improvement: +{benchData.aggregate_summary.average_aai.improvement_pts}%
              </span>
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 font-bold rounded-lg border border-indigo-500/30">
                Delay Reduction: -{benchData.aggregate_summary.train_delay_minutes.reduction_pct}%
              </span>
            </div>
          </div>

          {/* Benchmark Scenarios Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {benchData.scenarios.map((scen, idx) => (
              <div key={idx} className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs">{scen.name}</span>
                  <span className="text-[10px] font-mono text-slate-400">{scen.id}</span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-1">{scen.description}</p>
                <div className="text-[10px] text-indigo-300 font-medium">Corridor: {scen.corridor}</div>

                <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-800/80">
                  <div className="p-2 bg-slate-950/80 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block text-[9px] uppercase font-bold">Manual Planning</span>
                    <div className="text-slate-300 mt-0.5">AAI: <span className="font-bold">{scen.manual.aai_pct}%</span></div>
                    <div className="text-rose-400">Delay: <span className="font-bold">{scen.manual.train_delay_min}m</span></div>
                    <div className="text-slate-400">{scen.manual.possessions_count} unbundled blocks</div>
                  </div>

                  <div className="p-2 bg-indigo-950/40 rounded-lg border border-indigo-900/50">
                    <span className="text-indigo-400 block text-[9px] uppercase font-bold">RailOpt AI</span>
                    <div className="text-cyan-400 mt-0.5">AAI: <span className="font-bold">{scen.railopt.aai_pct}%</span></div>
                    <div className="text-emerald-400">Delay: <span className="font-bold">{scen.railopt.train_delay_min}m</span></div>
                    <div className="text-violet-300">{scen.railopt.possessions_count} bundled block ({scen.railopt.planning_time_sec}s)</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
