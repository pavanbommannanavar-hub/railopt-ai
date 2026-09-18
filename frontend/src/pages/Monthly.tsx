import { useEffect, useState } from 'react'
import { api } from '../lib/api'

interface DayInfo { date: string; available_blocks: number; departments: string[] }

export default function Monthly() {
  const [days, setDays] = useState<DayInfo[]>([])
  const [meta, setMeta] = useState<{ overdue_tasks: number; critical_tasks: number } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.monthlyPlan().then((r) => {
      setDays(r.days)
      setMeta({ overdue_tasks: r.overdue_tasks, critical_tasks: r.critical_tasks })
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl font-700 text-white">Monthly Maintenance Outlook</h2>
          <p className="text-sm text-rail-muted mt-0.5">Available maintenance windows and workload across the generated 30-day horizon.</p>
        </div>
        {meta && (
          <div className="flex gap-4 text-xs">
            <span className="text-rail-red">{meta.critical_tasks} critical tasks</span>
            <span className="text-rail-amber">{meta.overdue_tasks} overdue</span>
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-rail-muted">Loading monthly plan…</p>
      ) : (
        <div className="rail-panel p-4 overflow-x-auto">
          <div className="min-w-[560px] md:min-w-0 grid grid-cols-7 gap-2">
            {days.map((d) => {
              const dt = new Date(d.date)
              const intensity = Math.min(1, d.available_blocks / 12)
              return (
                <div
                  key={d.date}
                  className="rounded-md border border-rail-line p-2 min-h-[76px]"
                  style={{ background: `rgba(63,214,122,${0.04 + intensity * 0.14})` }}
                >
                  <p className="text-[10px] text-rail-muted font-mono">{dt.getDate()} {dt.toLocaleDateString('en-IN', { month: 'short' })}</p>
                  <p className="text-sm text-rail-green font-600 mt-1">{d.available_blocks}</p>
                  <p className="text-[9px] text-rail-muted">blocks avail.</p>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
