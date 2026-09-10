import { useEffect, useState } from 'react'
import { AlertOctagon, Clock, TriangleAlert, CheckCircle2 } from 'lucide-react'
import { api, ScheduleEntry, Task } from '../lib/api'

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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.recommendations(200), api.tasks({ status: 'OVERDUE' })])
      .then(([sched, t]) => {
        setSchedule(sched)
        setTasks(t)
      })
      .finally(() => setLoading(false))
  }, [])

  const blocks = groupByBlock(schedule).sort((a, b) => a.entries[0].scheduled_start.localeCompare(b.entries[0].scheduled_start))
  const critical = tasks.filter((t) => t.criticality >= 4).slice(0, 4)
  const highRisk = tasks.filter((t) => t.failure_probability >= 0.6).slice(0, 4)
  const combined = schedule.filter((s) => s.multi_department_block).length

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-700 text-white">Today's Block Plan</h2>
        <p className="text-sm text-rail-muted mt-0.5">Coordinated maintenance possessions from the latest AI optimization run.</p>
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
              <th className="px-4 py-2.5 text-right">Train impact</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map(({ block_id, entries }) => {
              const depts = Array.from(new Set(entries.map((e) => e.department)))
              const avgPriority = Math.round(entries.reduce((a, e) => a + e.priority_score, 0) / entries.length)
              return (
                <tr key={block_id} className="border-b border-rail-line/60 hover:bg-white/[0.02]">
                  <td className="px-4 py-2.5 font-mono text-rail-green text-xs">{block_id}</td>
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
                  <td className="px-4 py-2.5 text-right text-xs">
                    <span className={entries[0].train_impact_score > 50 ? 'text-rail-amber' : 'text-rail-green'}>
                      {entries[0].train_impact_score}
                    </span>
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
