import { useEffect, useState } from 'react'
import { Database, CheckCircle2 } from 'lucide-react'
import { api, Meta } from '../lib/api'

const SOURCES = [
  { key: 'TMS', name: 'Track Management System', desc: 'Track defects, rail defects, geometry issues, overdue inspections.' },
  { key: 'SMMS', name: 'Signal & Telecom MMS', desc: 'Signal defects, point-machine maintenance, interlocking, telecom equipment.' },
  { key: 'TDMS', name: 'Traction Distribution MMS', desc: 'OHE maintenance, traction defects, electrical inspection, isolation needs.' },
  { key: 'COA', name: 'Control Office Application', desc: 'Train timetable, block windows, movements, goods forecast, corridor occupancy.' },
]

export default function DataIntegration() {
  const [meta, setMeta] = useState<Meta | null>(null)
  useEffect(() => { api.meta().then(setMeta) }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-700 text-white">Data Integration Layer</h2>
        <p className="text-sm text-rail-muted mt-0.5">Simulated connectors feeding the Common Maintenance Database.</p>
      </div>

      {meta && (
        <div className="rail-panel p-4 border border-rail-amber/25 bg-rail-amber/5 text-xs text-rail-amber leading-relaxed">
          {meta.disclaimer}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {SOURCES.map((s) => (
          <div key={s.key} className="rail-panel p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-rail-green" />
                <span className="font-mono text-rail-green text-sm">{s.key}</span>
              </div>
              <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border border-rail-green/30 text-rail-green">
                <CheckCircle2 className="w-3 h-3" /> SIMULATED — CONNECTED
              </span>
            </div>
            <p className="text-sm text-rail-text">{s.name}</p>
            <p className="text-xs text-rail-muted mt-1">{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="rail-panel p-5">
        <h3 className="font-display font-600 text-white mb-4 text-sm">Pipeline</h3>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-rail-muted">
          {['TMS', 'SMMS', 'TDMS', 'Data Integration Layer', 'Common Maintenance DB', 'AI Risk & Priority Engine', 'Timetable + Blocks + Forecast', 'OR-Tools CP-SAT', 'Optimized Schedule', 'Dashboard'].map((step, i, arr) => (
            <span key={step} className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded border border-rail-line text-rail-text">{step}</span>
              {i < arr.length - 1 && <span className="text-rail-green">→</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
