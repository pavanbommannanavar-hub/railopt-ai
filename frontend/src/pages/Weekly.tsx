import { useEffect, useState } from 'react'
import { api, ScheduleEntry } from '../lib/api'
import WhyPanel from '../components/WhyPanel'

const DEPTS = ['ENGINEERING', 'S&T', 'TRACTION']

export default function Weekly() {
  const [plan, setPlan] = useState<Record<string, ScheduleEntry[]>>({})
  const [whyEntry, setWhyEntry] = useState<ScheduleEntry | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.weeklyPlan().then(setPlan).finally(() => setLoading(false))
  }, [])

  const days = Object.keys(plan).sort()

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-700 text-white">Weekly Block Planner</h2>
        <p className="text-sm text-rail-muted mt-0.5">Click a block to see tasks, priority and reasoning.</p>
      </div>

      {loading ? (
        <p className="text-sm text-rail-muted">Loading weekly plan…</p>
      ) : (
        <div className="rail-panel p-4 overflow-x-auto">
          <div className="min-w-[900px] grid" style={{ gridTemplateColumns: `120px repeat(${days.length}, 1fr)` }}>
            <div />
            {days.map((d) => (
              <div key={d} className="text-center text-[11px] text-rail-muted font-mono pb-2 border-b border-rail-line">
                {new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}
              </div>
            ))}
            {[...DEPTS, 'COMBINED'].map((row) => (
              <RowLine key={row} row={row} days={days} plan={plan} onSelect={setWhyEntry} />
            ))}
          </div>
        </div>
      )}

      {whyEntry && <WhyPanel entry={whyEntry} onClose={() => setWhyEntry(null)} />}
    </div>
  )
}

function RowLine({ row, days, plan, onSelect }: { row: string; days: string[]; plan: Record<string, ScheduleEntry[]>; onSelect: (e: ScheduleEntry) => void }) {
  return (
    <>
      <div className="text-xs text-rail-muted py-3 border-b border-rail-line/60 flex items-center">
        {row === 'COMBINED' ? 'Combined Blocks' : row}
      </div>
      {days.map((d) => {
        const entries = (plan[d] || []).filter((e) =>
          row === 'COMBINED' ? e.multi_department_block : e.department === row
        )
        return (
          <div key={d} className="border-b border-rail-line/60 py-2 px-1 flex flex-wrap gap-1 min-h-[48px] items-center">
            {entries.slice(0, 4).map((e) => (
              <button
                key={e.task_id}
                onClick={() => onSelect(e)}
                title={e.task_id}
                className={`text-[9px] font-mono px-1.5 py-1 rounded border truncate max-w-[70px] transition ${
                  e.multi_department_block ? 'border-rail-green/40 text-rail-green bg-rail-green/5' : 'border-rail-line text-rail-muted hover:text-rail-text'
                }`}
              >
                {e.zone.split(' ')[1] ?? e.zone.slice(0, 4)}
              </button>
            ))}
          </div>
        )
      })}
    </>
  )
}
