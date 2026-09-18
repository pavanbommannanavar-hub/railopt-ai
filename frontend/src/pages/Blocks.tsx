import { useEffect, useState } from 'react'
import { AlertOctagon, Clock, TriangleAlert, CheckCircle2, ShieldCheck, UserCheck, X } from 'lucide-react'
import { api, ScheduleEntry, Task, BlockApprovalRecord } from '../lib/api'

function groupByBlock(schedule: ScheduleEntry[]) {
  const map = new Map<string, ScheduleEntry[]>()
  for (const s of schedule) {
    if (!map.has(s.block_id)) map.set(s.block_id, [])
    map.get(s.block_id)!.push(s)
  }
  return Array.from(map.entries()).map(([block_id, entries]) => ({ block_id, entries }))
}

export default function Blocks() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [approvals, setApprovals] = useState<BlockApprovalRecord[]>([])
  const [approvingBlockId, setApprovingBlockId] = useState<string | null>(null)
  const [approverNotes, setApproverNotes] = useState('All safety clearances verified. Signal clamped at danger.')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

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

  const blocks = groupByBlock(schedule).sort((a, b) => a.entries[0].scheduled_start.localeCompare(b.entries[0].scheduled_start))
  const critical = tasks.filter((t) => t.criticality >= 4).slice(0, 4)
  const highRisk = tasks.filter((t) => t.failure_probability >= 0.6).slice(0, 4)
  const combined = schedule.filter((s) => s.multi_department_block).length
  const approvedMap = new Map(approvals.map((a) => [a.block_id, a]))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl font-700 text-white">Today's Block Plan & Possession Approvals</h2>
          <p className="text-sm text-rail-muted mt-0.5">Coordinated maintenance possessions from the latest AI optimization run with human authorization.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Human-in-the-Loop Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <AlertCard icon={AlertOctagon} tone="red" label="Critical defects" count={critical.length} />
        <AlertCard icon={Clock} tone="amber" label="Overdue maintenance" count={tasks.length} />
        <AlertCard icon={TriangleAlert} tone="amber" label="High asset-risk predictions" count={highRisk.length} />
        <AlertCard icon={CheckCircle2} tone="green" label="Optimized combined blocks" count={combined} />
      </div>

      <div className="rail-panel overflow-hidden">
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
              <th className="px-4 py-2.5 text-right">Human Authorization</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map(({ block_id, entries }) => {
              const depts = Array.from(new Set(entries.map((e) => e.department)))
              const avgPriority = Math.round(entries.reduce((a, e) => a + e.priority_score, 0) / entries.length)
              const approval = approvedMap.get(block_id)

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
        {loading && <p className="text-center text-xs text-rail-muted py-6">Loading block plan…</p>}
        {!loading && blocks.length === 0 && (
          <p className="text-center text-xs text-rail-muted py-6">No schedule yet — run AI optimization from the Dashboard or AI Recommendations page.</p>
        )}
      </div>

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

