import { X, HelpCircle } from 'lucide-react'
import { ScheduleEntry } from '../lib/api'

export function WhyButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded border border-rail-line text-rail-muted hover:text-rail-green hover:border-rail-green/40 transition"
    >
      <HelpCircle className="w-3 h-3" /> Why?
    </button>
  )
}

export default function WhyPanel({ entry, onClose }: { entry: ScheduleEntry; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="rail-panel max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-rail-muted">Why was this block selected?</p>
            <h3 className="font-mono text-rail-green text-sm mt-0.5">{entry.task_id}</h3>
          </div>
          <button onClick={onClose} className="text-rail-muted hover:text-white"><X className="w-4 h-4" /></button>
        </div>
        <ol className="space-y-2 text-sm">
          {entry.explanation.map((reason, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-rail-green font-mono text-xs mt-0.5">{i + 1}.</span>
              <span className="text-rail-text">{reason}</span>
            </li>
          ))}
        </ol>
        <div className="mt-4 pt-3 border-t border-rail-line grid grid-cols-2 gap-3 text-xs">
          <div><p className="text-rail-muted">Zone</p><p className="text-rail-text">{entry.zone}</p></div>
          <div><p className="text-rail-muted">Block</p><p className="text-rail-text font-mono">{entry.block_id}</p></div>
          <div><p className="text-rail-muted">Priority</p><p className="text-rail-green">{entry.priority_score}/100</p></div>
          <div><p className="text-rail-muted">Train impact</p><p className="text-rail-text">{entry.train_impact_score}/100</p></div>
        </div>
      </div>
    </div>
  )
}
