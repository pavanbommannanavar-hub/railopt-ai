import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { api, ScheduleEntry, OptimizeResult } from '../lib/api'
import RunOptimization from '../components/RunOptimization'
import WhyPanel, { WhyButton } from '../components/WhyPanel'

export default function AIRecommendations() {
  const [recs, setRecs] = useState<ScheduleEntry[]>([])
  const [whyEntry, setWhyEntry] = useState<ScheduleEntry | null>(null)

  async function load() {
    const r = await api.recommendations(12)
    setRecs(r)
  }
  useEffect(() => { load() }, [])

  function onOptimized(r: OptimizeResult) {
    setRecs(r.schedule.sort((a, b) => b.priority_score - a.priority_score).slice(0, 12))
  }

  const coordinated = recs.find((r) => r.multi_department_block)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-700 text-white">AI Recommendations</h2>
        <p className="text-sm text-rail-muted mt-0.5">Top block-plan recommendations from the optimizer, with full reasoning.</p>
      </div>

      <RunOptimization onComplete={onOptimized} />

      {coordinated && (
        <div className="rail-panel p-5 scanline-sweep">
          <p className="text-[11px] uppercase tracking-wide text-rail-muted mb-3">Multi-Department Coordination — Before vs After</p>
          <div className="grid md:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              {coordinated.coordinated_departments.map((d) => (
                <div key={d} className="flex items-center justify-between text-xs border border-rail-line rounded-md px-3 py-2">
                  <span className="text-rail-text">{d}</span>
                  <span className="text-rail-muted font-mono">Block {d.slice(0, 1)}</span>
                </div>
              ))}
              <p className="text-[10px] text-rail-muted pt-1">Manual planning: {coordinated.coordinated_departments.length} separate blocks</p>
            </div>
            <div className="flex flex-col items-center">
              <ArrowRight className="w-5 h-5 text-rail-green mb-2 hidden md:block" />
              <div className="border border-rail-green/40 bg-rail-green/5 rounded-md px-4 py-3 text-center">
                <p className="font-mono text-rail-green text-sm">{coordinated.block_id}</p>
                <p className="text-[10px] text-rail-green mt-1">ONE COORDINATED BLOCK</p>
                <p className="text-[10px] text-rail-muted mt-1">{coordinated.zone} · {coordinated.scheduled_start.slice(11, 16)}–{coordinated.scheduled_end.slice(11, 16)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {recs.map((r) => (
          <div key={r.task_id} className="rail-panel p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="font-mono text-rail-green text-xs">{r.task_id}</p>
                <p className="text-xs text-rail-muted mt-0.5">{r.zone} · {r.department}</p>
              </div>
              <span className="font-display text-lg font-700 text-white">{r.priority_score}<span className="text-xs text-rail-muted">/100</span></span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mb-3">
              {r.coordinated_departments.map((d) => (
                <span key={d} className="text-[10px] px-1.5 py-0.5 rounded border border-rail-green/30 text-rail-green">{d} ✓</span>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-rail-muted font-mono">{r.scheduled_start.slice(11, 16)}–{r.scheduled_end.slice(11, 16)} · impact {r.train_impact_score}</p>
              <WhyButton onClick={() => setWhyEntry(r)} />
            </div>
          </div>
        ))}
        {recs.length === 0 && <p className="text-sm text-rail-muted col-span-2">No recommendations yet — run the optimizer above.</p>}
      </div>

      {whyEntry && <WhyPanel entry={whyEntry} onClose={() => setWhyEntry(null)} />}
    </div>
  )
}
