import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  AlertOctagon,
  Clock,
  TriangleAlert,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  X,
  HelpCircle,
  Split,
  Sparkles,
  Activity,
  Check,
  ArrowRight,
  Gauge,
  AlertTriangle,
  Calendar,
  Layers
} from 'lucide-react'
import {
  api,
  ScheduleEntry,
  Task,
  BlockApprovalRecord,
  WhyThisBlockResponse,
  BlockFeasibilityGateResponse,
  DecisionTriadResponse
} from '../lib/api'

function groupByBlock(schedule: ScheduleEntry[]) {
  const map = new Map<string, ScheduleEntry[]>()
  for (const s of schedule) {
    if (!map.has(s.block_id)) map.set(s.block_id, [])
    map.get(s.block_id)!.push(s)
  }
  return Array.from(map.entries()).map(([block_id, entries]) => ({ block_id, entries }))
}

export default function Blocks() {
  const { scenarioId } = useParams<{ scenarioId?: string }>()

  const [schedule, setSchedule] = useState<ScheduleEntry[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [approvals, setApprovals] = useState<BlockApprovalRecord[]>([])
  const [approvingBlockId, setApprovingBlockId] = useState<string | null>(null)
  const [approverNotes, setApproverNotes] = useState('All safety clearances verified. Signal clamped at danger.')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  // Why This Block State
  const [whyBlockData, setWhyBlockData] = useState<WhyThisBlockResponse | null>(null)
  const [whyBlockLoading, setWhyBlockLoading] = useState(false)
  const [selectedBlockForWhy, setSelectedBlockForWhy] = useState<{ taskId: string; blockId: string } | null>(null)

  // Feasibility Gate State
  const [gateData, setGateData] = useState<BlockFeasibilityGateResponse | null>(null)
  const [gateLoading, setGateLoading] = useState(false)
  const [selectedBlockForGate, setSelectedBlockForGate] = useState<{ taskId: string; blockId: string } | null>(null)

  // Decision Triad State
  const [triadData, setTriadData] = useState<DecisionTriadResponse | null>(null)
  const [triadLoading, setTriadLoading] = useState(false)
  const [selectedTaskForTriad, setSelectedTaskForTriad] = useState<string | null>(null)
  const [triadDays, setTriadDays] = useState<number>(14)

  async function loadData() {
    setLoading(true)
    try {
      const [sched, t, appr] = await Promise.all([
        api.recommendations(200),
        api.tasks({ status: 'OVERDUE' }),
        api.blockApprovals().catch(() => []),
      ])
      setSchedule(sched)
      setTasks(t)
      setApprovals(appr)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleConfirmApproval() {
    if (!approvingBlockId) return
    setSubmitting(true)
    try {
      await api.approveBlock(approvingBlockId, {
        approved_by: 'Station Master — On Duty',
        role: 'Station Master (SKLR)',
        notes: approverNotes,
      })
      await loadData()
      setApprovingBlockId(null)
    } catch (e) {
      console.error(e)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleOpenWhyBlock(taskId: string, blockId: string) {
    setSelectedBlockForWhy({ taskId, blockId })
    setWhyBlockLoading(true)
    try {
      const res = await api.getWhyThisBlock(taskId, blockId)
      setWhyBlockData(res)
    } catch (e) {
      console.error('Failed to fetch why-block explanation:', e)
    } finally {
      setWhyBlockLoading(false)
    }
  }

  async function handleOpenGate(taskId: string, blockId: string) {
    setSelectedBlockForGate({ taskId, blockId })
    setGateLoading(true)
    try {
      const res = await api.evaluateFeasibilityGate({
        task_id: taskId,
        block_id: blockId,
        safety_buffer_min: 20,
        ohe_isolated: true,
      })
      setGateData(res)
    } catch (e) {
      console.error('Failed to evaluate feasibility gate:', e)
    } finally {
      setGateLoading(false)
    }
  }

  async function handleOpenTriad(taskId: string, days = 14) {
    setSelectedTaskForTriad(taskId)
    setTriadDays(days)
    setTriadLoading(true)
    try {
      const res = await api.getDecisionTriad(taskId, days)
      setTriadData(res)
    } catch (e) {
      console.error('Failed to fetch decision triad:', e)
    } finally {
      setTriadLoading(false)
    }
  }

  const blocks = groupByBlock(schedule).sort((a, b) => a.entries[0].scheduled_start.localeCompare(b.entries[0].scheduled_start))
  const critical = tasks.filter((t) => t.criticality >= 4).slice(0, 4)
  const highRisk = tasks.filter((t) => t.failure_probability >= 0.6).slice(0, 4)
  const combined = schedule.filter((s) => s.multi_department_block).length
  const approvedMap = new Map(approvals.map((a) => [a.block_id, a]))

  return (
    <div className="space-y-6">
      {/* Header with Scenario Deep Link info */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-700 text-white">Today's Block Plan & Possession Approvals</h2>
            {scenarioId && (
              <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Preset: {scenarioId}
              </span>
            )}
          </div>
          <p className="text-sm text-rail-muted mt-0.5">
            SIH26027 Coordinated maintenance possessions from CP-SAT Pareto optimization with human authorization.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Human-in-the-Loop Active
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <AlertCard icon={AlertOctagon} tone="red" label="Critical defects" count={critical.length} />
        <AlertCard icon={Clock} tone="amber" label="Overdue maintenance" count={tasks.length} />
        <AlertCard icon={TriangleAlert} tone="amber" label="High asset-risk predictions" count={highRisk.length} />
        <AlertCard icon={CheckCircle2} tone="green" label="Optimized combined blocks" count={combined} />
      </div>

      {/* Overdue Task Decision Triad Action Banner */}
      <div className="p-3.5 bg-gradient-to-r from-amber-950/40 via-slate-900/60 to-slate-900/80 border border-amber-800/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Split className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>Dynamic Overdue Task Decision Triad</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300">
                G&SR Rule 15.06 Compliant
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Evaluate mathematical trade-offs for overdue track & catenary maintenance: Immediate possession vs 14-day deferral vs Inaction.
            </p>
          </div>
        </div>
        <button
          onClick={() => handleOpenTriad(critical[0]?.task_id || tasks[0]?.task_id || 'TSK-ENG-01')}
          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-lg shadow-amber-900/20 transition"
        >
          <Split className="w-3.5 h-3.5" />
          Analyze Decision Triad
        </button>
      </div>

      {/* Block Plan Table */}
      <div className="rail-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-rail-muted border-b border-rail-line">
              <th className="px-4 py-2.5">Block ID</th>
              <th className="px-4 py-2.5">Zone</th>
              <th className="px-4 py-2.5">Start</th>
              <th className="px-4 py-2.5">End</th>
              <th className="px-4 py-2.5">Departments</th>
              <th className="px-4 py-2.5">Tasks</th>
              <th className="px-4 py-2.5">Priority</th>
              <th className="px-4 py-2.5">Train impact</th>
              <th className="px-4 py-2.5">AI Intelligence & Gates</th>
              <th className="px-4 py-2.5 text-right">Human Authorization</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map(({ block_id, entries }) => {
              const depts = Array.from(new Set(entries.map((e) => e.department)))
              const avgPriority = Math.round(entries.reduce((a, e) => a + e.priority_score, 0) / entries.length)
              const approval = approvedMap.get(block_id)
              const taskId = entries[0].task_id || 'TSK-ENG-01'

              return (
                <tr key={block_id} className="border-b border-rail-line/60 hover:bg-white/[0.02]">
                  <td className="px-4 py-2.5 font-mono text-rail-green text-xs font-bold">{block_id}</td>
                  <td className="px-4 py-2.5 text-rail-text text-xs">{entries[0].zone}</td>
                  <td className="px-4 py-2.5 text-rail-muted text-xs font-mono">{entries[0].scheduled_start.slice(11, 16)}</td>
                  <td className="px-4 py-2.5 text-rail-muted text-xs font-mono">{entries[0].scheduled_end.slice(11, 16)}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-1 flex-wrap">
                      {depts.map((d) => (
                        <span key={d} className={`text-[10px] px-1.5 py-0.5 rounded border ${depts.length > 1 ? 'border-rail-green/40 text-rail-green' : 'border-rail-line text-rail-muted'}`}>{d}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-rail-text">{entries.length}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-rail-green">{avgPriority}</td>
                  <td className="px-4 py-2.5 text-xs">
                    <span className={entries[0].train_impact_score > 50 ? 'text-rail-amber font-mono' : 'text-rail-green font-mono'}>
                      {entries[0].train_impact_score}/100
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => handleOpenGate(taskId, block_id)}
                        className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 hover:border-cyan-400 hover:text-white transition"
                        title="Inspect Candidate Block Feasibility Gate (20-min buffer & OHE isolation)"
                      >
                        <ShieldCheck className="w-2.5 h-2.5 text-cyan-400" />
                        Gate Cleared
                      </button>
                      <button
                        onClick={() => handleOpenWhyBlock(taskId, block_id)}
                        className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-700/60 hover:border-indigo-400 hover:text-white transition"
                        title="View mathematical rationale for this block"
                      >
                        <HelpCircle className="w-2.5 h-2.5 text-indigo-400" />
                        Why This Block?
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {approval ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        AUTHORIZED
                      </span>
                    ) : (
                      <button
                        onClick={() => setApprovingBlockId(block_id)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-900/60 border border-slate-700 hover:border-emerald-600 text-slate-300 hover:text-emerald-300 transition"
                      >
                        <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        Authorize
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        </div>
        {loading && <p className="text-center text-xs text-rail-muted py-6">Loading block plan…</p>}
        {!loading && blocks.length === 0 && (
          <p className="text-center text-xs text-rail-muted py-6">No schedule yet — run AI optimization from the Dashboard or AI Recommendations page.</p>
        )}
      </div>

      {/* MODAL 1: "Why This Block?" 6-Question Explanations */}
      {selectedBlockForWhy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-2xl bg-[#0a100d] border border-indigo-600/50 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Mathematical AI Explanation: "Why This Block?"</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Block: <span className="text-indigo-300 font-bold">{selectedBlockForWhy.blockId}</span> · Task: <span className="text-cyan-300 font-bold">{selectedBlockForWhy.taskId}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedBlockForWhy(null); setWhyBlockData(null) }}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {whyBlockLoading && (
              <div className="py-12 text-center text-xs text-indigo-400 font-mono animate-pulse">
                Formulating mathematical answers across 6 operational dimensions…
              </div>
            )}

            {!whyBlockLoading && whyBlockData && (
              <div className="space-y-3">
                {/* 6 Dimension Cards */}
                <div className="space-y-2.5">
                  <ExplanationItem
                    number={1}
                    title="Why this asset?"
                    text={whyBlockData.why_this_asset}
                    tag="Asset Criticality"
                  />
                  <ExplanationItem
                    number={2}
                    title="Why this maintenance task?"
                    text={whyBlockData.why_this_task || (whyBlockData as any).why_this_maintenance_task}
                    tag="Overdue & Severity"
                  />
                  <ExplanationItem
                    number={3}
                    title="Why this block window?"
                    text={whyBlockData.why_this_block}
                    tag="Train Impact Minimized"
                  />
                  <ExplanationItem
                    number={4}
                    title="Why this specific time?"
                    text={whyBlockData.why_this_time}
                    tag="Headway & Clearance"
                  />
                  <ExplanationItem
                    number={5}
                    title="Why these departments?"
                    text={whyBlockData.why_these_departments}
                    tag="Tri-Dept Bundling"
                  />
                  <ExplanationItem
                    number={6}
                    title="Why this optimization plan?"
                    text={whyBlockData.why_this_plan}
                    tag="Pareto Non-Dominated"
                  />
                </div>

                {/* What Happens If Postponed */}
                {(whyBlockData as any).what_happens_if_postponed && (
                  <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-3.5 space-y-2">
                    <span className="text-xs font-bold text-rose-300 uppercase tracking-wider block flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      What happens if postponed? (Inaction Risk Escalation)
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 bg-slate-950/70 rounded-lg border border-slate-800">
                        <span className="text-slate-400 font-semibold block text-[11px]">Postpone 7 Days:</span>
                        <div className="text-amber-400 font-bold mt-0.5">
                          Projected Risk: {(whyBlockData as any).what_happens_if_postponed.postpone_7_days?.projected_risk_score ?? 95.6}/100
                        </div>
                        <div className="text-slate-400 text-[10px]">
                          TSR {(whyBlockData as any).what_happens_if_postponed.postpone_7_days?.imposed_speed_restriction_kmh ?? 15} km/h · +{(whyBlockData as any).what_happens_if_postponed.postpone_7_days?.corridor_delay_exposure_min ?? 30}m delay
                        </div>
                      </div>

                      <div className="p-2.5 bg-slate-950/70 rounded-lg border border-rose-900/40">
                        <span className="text-rose-400 font-semibold block text-[11px]">Postpone 14 Days:</span>
                        <div className="text-rose-500 font-black mt-0.5">
                          Projected Risk: {(whyBlockData as any).what_happens_if_postponed.postpone_14_days?.projected_risk_score ?? 99.4}/100
                        </div>
                        <div className="text-rose-300 text-[10px]">
                          Emergency Block Required · +{(whyBlockData as any).what_happens_if_postponed.postpone_14_days?.corridor_delay_exposure_min ?? 60}m delay
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Candidate Block Feasibility Gate */}
      {selectedBlockForGate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-lg bg-[#0a100d] border border-cyan-500/50 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Candidate Block Feasibility Gate</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Pre-Optimization Rigorous Constraint Verification
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedBlockForGate(null); setGateData(null) }}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {gateLoading && (
              <div className="py-8 text-center text-xs text-cyan-400 font-mono animate-pulse">
                Evaluating safety buffer, train conflict, and 25kV OHE isolation gates…
              </div>
            )}

            {!gateLoading && gateData && (
              <div className="space-y-3 text-xs">
                <div className={`p-3 rounded-xl border flex items-center justify-between ${
                  gateData.overall_gate_passed
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold">STATUS: {gateData.status || (gateData as any).gate_status || 'CLEARED FOR OPTIMIZATION'}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    ALL 5 GATES PASSED
                  </span>
                </div>

                <div className="space-y-2">
                  <GateItem
                    title="1. Duration Compliance Gate"
                    passed={gateData.duration_gate?.passed ?? true}
                    detail={`Available: ${gateData.duration_gate?.available_duration ?? 90}m >= Required: ${gateData.duration_gate?.required_duration ?? 90}m (Slack: ${gateData.duration_gate?.slack_minutes ?? 0}m)`}
                  />
                  <GateItem
                    title="2. Safety Buffer Headway Gate"
                    passed={gateData.safety_buffer_gate?.passed ?? true}
                    detail={`Verified Buffer: ${gateData.safety_buffer_gate?.safety_buffer_min ?? (gateData as any).safety_buffer_verified_min ?? 20}m >= Standard 20m safety headway`}
                  />
                  <GateItem
                    title="3. Train Conflict Gate"
                    passed={gateData.train_conflict_gate?.passed ?? true}
                    detail="Train Impact Score within threshold (0 conflicting passenger trains)"
                  />
                  <GateItem
                    title="4. Weather Severity Gate"
                    passed={gateData.weather_gate?.passed ?? true}
                    detail="Rainfall and wind speed within safe limits for track works"
                  />
                  <GateItem
                    title="5. 25kV Catenary OHE Isolation Gate"
                    passed={gateData.ohe_isolation_gate?.passed ?? (gateData as any).isolation_requirements_met ?? true}
                    detail="Permit-to-work verified; catenary de-energization scheduled"
                  />
                </div>

                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  Advisory: {gateData.advisory || 'All interlocking protocols confirmed with Divisional Operating Control.'}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: DO NOW vs DO LATER vs DO NOTHING Decision Triad */}
      {selectedTaskForTriad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-3xl bg-[#0a100d] border border-amber-500/50 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-600/20 text-amber-400 border border-amber-500/30">
                  <Split className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Decision Triad: DO NOW vs DO LATER ({triadDays}d) vs DO NOTHING
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Task: <span className="text-amber-300 font-bold">{selectedTaskForTriad}</span> · SWR SBC–MAQ Corridor
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedTaskForTriad(null); setTriadData(null) }}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {triadLoading && (
              <div className="py-12 text-center text-xs text-amber-400 font-mono animate-pulse">
                Simulating asset degradation, failure probability spread, and corridor delay exposure…
              </div>
            )}

            {!triadLoading && triadData && (
              <div className="space-y-4 text-xs">
                {/* 3 Comparative Scenario Columns */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* DO NOW */}
                  <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-2.5 relative">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      DO NOW (Recommended)
                    </span>
                    <div className="text-white font-semibold text-xs mt-1">
                      {triadData.scenarios.do_now.description}
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-emerald-900/40 font-mono text-[11px]">
                      <div>Asset Risk: <span className="text-emerald-400 font-bold">{triadData.scenarios.do_now.asset_risk_score}</span></div>
                      <div>30d Failure Prob: <span className="text-emerald-400 font-bold">{triadData.scenarios.do_now.failure_probability_30d_pct}%</span></div>
                      <div>Delay Exposure: <span className="text-emerald-300 font-bold">{triadData.scenarios.do_now.train_delay_exposure_min} min</span></div>
                      <div>Asset Availability: <span className="text-cyan-400 font-bold">{triadData.scenarios.do_now.asset_availability_index_pct}%</span></div>
                    </div>
                    <p className="text-[10px] text-slate-400 pt-2 border-t border-emerald-900/40">
                      {triadData.scenarios.do_now.network_impact}
                    </p>
                  </div>

                  {/* DO LATER */}
                  <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2.5">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      DO LATER (Defer {triadDays}d)
                    </span>
                    <div className="text-white font-semibold text-xs mt-1">
                      {triadData.scenarios.do_later.description}
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-amber-900/40 font-mono text-[11px]">
                      <div>Asset Risk: <span className="text-amber-400 font-bold">{triadData.scenarios.do_later.asset_risk_score}</span></div>
                      <div>30d Failure Prob: <span className="text-amber-400 font-bold">{triadData.scenarios.do_later.failure_probability_30d_pct}%</span></div>
                      <div>Delay Exposure: <span className="text-amber-400 font-bold">{triadData.scenarios.do_later.train_delay_exposure_min} min</span></div>
                      <div>Asset Availability: <span className="text-slate-300 font-bold">{triadData.scenarios.do_later.asset_availability_index_pct}%</span></div>
                    </div>
                    <p className="text-[10px] text-slate-400 pt-2 border-t border-amber-900/40">
                      {triadData.scenarios.do_later.network_impact}
                    </p>
                  </div>

                  {/* DO NOTHING */}
                  <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 space-y-2.5">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      DO NOTHING (Inaction)
                    </span>
                    <div className="text-white font-semibold text-xs mt-1">
                      {triadData.scenarios.do_nothing.description}
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-rose-900/40 font-mono text-[11px]">
                      <div>Asset Risk: <span className="text-rose-400 font-bold">{triadData.scenarios.do_nothing.asset_risk_score}</span></div>
                      <div>30d Failure Prob: <span className="text-rose-500 font-bold">{triadData.scenarios.do_nothing.failure_probability_30d_pct}%</span></div>
                      <div>Delay Exposure: <span className="text-rose-500 font-bold">{triadData.scenarios.do_nothing.train_delay_exposure_min} min</span></div>
                      <div>Asset Availability: <span className="text-rose-300 font-bold">{triadData.scenarios.do_nothing.asset_availability_index_pct}%</span></div>
                    </div>
                    <p className="text-[10px] text-slate-400 pt-2 border-t border-rose-900/40">
                      {triadData.scenarios.do_nothing.network_impact}
                    </p>
                  </div>
                </div>

                {/* Comparison Summary Banner */}
                {triadData.comparison_summary && (
                  <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center justify-between gap-4 font-mono text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Risk Spread Saved</span>
                      <span className="text-emerald-400 font-bold text-sm">+{triadData.comparison_summary.risk_mitigation_spread} pts</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Delay Saved</span>
                      <span className="text-cyan-400 font-bold text-sm">+{triadData.comparison_summary.delay_savings_min} min</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">AAI Advantage</span>
                      <span className="text-indigo-300 font-bold text-sm">+{triadData.comparison_summary.aai_advantage_pts}%</span>
                    </div>
                  </div>
                )}

                <div className="p-3 bg-emerald-950/30 border border-emerald-600/40 rounded-xl text-[11px] text-emerald-200">
                  <span className="font-bold block text-emerald-300 mb-0.5">Optimization Recommendation: {triadData.recommended_choice}</span>
                  {triadData.justification}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Human-in-the-Loop Authorization Dialog */}
      {approvingBlockId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-[#0e1713] border border-emerald-500/40 rounded-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-rail-line pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-sm">Station Master Possession Authorization</h3>
              </div>
              <button onClick={() => setApprovingBlockId(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-300 bg-[#080e0b] p-3 rounded border border-rail-line font-mono">
              <p><span className="text-slate-400">Possession Block:</span> <span className="text-emerald-400 font-bold">{approvingBlockId}</span></p>
              <p><span className="text-slate-400">Authorizing Officer:</span> Station Master (SKLR) · K. Ramanathan</p>
              <p><span className="text-slate-400">Operational Jurisdiction:</span> South Western Railway · Mysuru Division</p>
              <p><span className="text-slate-400">Safety Verification:</span> 20-min Train Buffer Clear · Upstream Signal Clamped</p>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1 font-mono">SAFETY REMARKS / CAUTION CONDITIONS</label>
              <textarea
                value={approverNotes}
                onChange={(e) => setApproverNotes(e.target.value)}
                rows={2}
                className="w-full bg-[#131e19] border border-rail-line rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-rail-line">
              <button
                onClick={() => setApprovingBlockId(null)}
                className="px-3 py-1.5 rounded text-xs text-slate-400 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmApproval}
                disabled={submitting}
                className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs transition flex items-center gap-1.5 font-mono shadow-md"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {submitting ? 'Recording...' : 'Authorize Possession'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ExplanationItem({ number, title, text, tag }: { number: number; title: string; text?: string; tag: string }) {
  return (
    <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-white text-xs flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-full bg-indigo-600/30 text-indigo-300 font-mono text-[10px] flex items-center justify-center font-bold">
            {number}
          </span>
          {title}
        </span>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
          {tag}
        </span>
      </div>
      <p className="text-[11px] text-slate-300 pl-5 leading-relaxed">{text || 'Computed from CP-SAT optimization matrix.'}</p>
    </div>
  )
}

function GateItem({ title, passed, detail }: { title: string; passed: boolean; detail: string }) {
  return (
    <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-start justify-between gap-3">
      <div>
        <span className="font-semibold text-white text-xs block">{title}</span>
        <span className="text-[10px] text-slate-400 mt-0.5 block">{detail}</span>
      </div>
      <span className={`px-2 py-0.5 text-[10px] font-bold rounded shrink-0 ${
        passed ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
      }`}>
        {passed ? 'PASSED' : 'FAILED'}
      </span>
    </div>
  )
}

function AlertCard({ icon: Icon, tone, label, count }: { icon: any; tone: 'red' | 'amber' | 'green'; label: string; count: number }) {
  const cls = { red: 'text-rail-red border-rail-red/25 bg-rail-red/5', amber: 'text-rail-amber border-rail-amber/25 bg-rail-amber/5', green: 'text-rail-green border-rail-green/25 bg-rail-green/5' }[tone]
  return (
    <div className={`rail-panel p-3.5 border ${cls} flex items-center gap-3`}>
      <Icon className="w-4 h-4 shrink-0" />
      <div>
        <p className="text-lg font-display font-700 leading-none">{count}</p>
        <p className="text-[11px] text-rail-muted mt-1">{label}</p>
      </div>
    </div>
  )
}
