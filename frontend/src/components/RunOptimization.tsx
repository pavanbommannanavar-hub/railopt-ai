import { useState } from 'react'
import { Sparkles, Loader2, CheckCircle2 } from 'lucide-react'
import { api, OptimizeResult } from '../lib/api'

const STEPS = [
  'Loading synthetic TMS / SMMS / TDMS data',
  'Calculating asset failure-risk (DEMO ML model)',
  'Scoring maintenance priority (0–100)',
  'Identifying available maintenance blocks',
  'Detecting train-timetable conflicts',
  'Finding compatible multi-department tasks',
  'Running OR-Tools CP-SAT optimization',
  'Generating optimized block schedule',
  'Recalculating KPIs',
]

export default function RunOptimization({ onComplete }: { onComplete?: (r: OptimizeResult) => void }) {
  const [running, setRunning] = useState(false)
  const [stepIdx, setStepIdx] = useState(-1)
  const [result, setResult] = useState<OptimizeResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setRunning(true)
    setError(null)
    setResult(null)
    setStepIdx(0)

    const stepTimer = setInterval(() => {
      setStepIdx((i) => (i < STEPS.length - 2 ? i + 1 : i))
    }, 380)

    try {
      const r = await api.optimize()
      clearInterval(stepTimer)
      setStepIdx(STEPS.length - 1)
      setResult(r)
      onComplete?.(r)
    } catch (e: any) {
      clearInterval(stepTimer)
      setError(e.message ?? 'Optimization failed')
    } finally {
      setTimeout(() => setRunning(false), 500)
    }
  }

  return (
    <div className="rail-panel p-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h3 className="font-display font-600 text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rail-green" /> Run AI Optimization
          </h3>
          <p className="text-xs text-rail-muted mt-0.5">
            Runs the live pipeline: risk model → priority engine → conflict detection → OR-Tools CP-SAT.
          </p>
        </div>
        <button
          onClick={run}
          disabled={running}
          className="px-4 py-2 rounded-md bg-rail-green text-[#04140b] text-sm font-600 hover:brightness-110 disabled:opacity-60 transition flex items-center gap-2"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {running ? 'Optimizing…' : 'RUN AI OPTIMIZATION'}
        </button>
      </div>

      {stepIdx >= 0 && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2 text-xs">
              {i < stepIdx || (!running && result) ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-rail-green shrink-0" />
              ) : i === stepIdx ? (
                <Loader2 className="w-3.5 h-3.5 text-rail-amber animate-spin shrink-0" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full border border-rail-line shrink-0" />
              )}
              <span className={i <= stepIdx ? 'text-rail-text' : 'text-rail-muted'}>{s}</span>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-3 text-xs text-rail-red">{error}</p>}

      {result && (
        <div className="mt-4 pt-4 border-t border-rail-line grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div><p className="text-rail-muted text-[11px]">Engine</p><p className="text-rail-text">{result.engine}</p></div>
          <div><p className="text-rail-muted text-[11px]">Tasks scheduled</p><p className="text-rail-green font-600">{result.scheduled_count}</p></div>
          <div><p className="text-rail-muted text-[11px]">Coordinated blocks</p><p className="text-rail-green font-600">{result.multi_department_blocks}</p></div>
          <div><p className="text-rail-muted text-[11px]">Status</p><p className="text-rail-text">{result.status}</p></div>
        </div>
      )}
    </div>
  )
}
