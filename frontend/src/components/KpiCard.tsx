import { LucideIcon } from 'lucide-react'

export default function KpiCard({
  label, value, suffix = '', icon: Icon, tone = 'green',
}: {
  label: string
  value: string | number
  suffix?: string
  icon: LucideIcon
  tone?: 'green' | 'amber' | 'red' | 'neutral'
}) {
  const toneClasses = {
    green: 'text-rail-green border-rail-green/20 bg-rail-green/5',
    amber: 'text-rail-amber border-rail-amber/20 bg-rail-amber/5',
    red: 'text-rail-red border-rail-red/20 bg-rail-red/5',
    neutral: 'text-rail-text border-rail-line bg-white/[0.02]',
  }[tone]

  return (
    <div className="rail-panel p-4 flex items-start justify-between min-h-[92px] min-w-0">
      <div className="min-w-0 mr-2">
        <p className="text-[11px] uppercase tracking-wide text-rail-muted mb-1.5 truncate" title={label}>{label}</p>
        <p className="font-display text-2xl font-700 text-white truncate">
          {value}
          <span className="text-sm text-rail-muted ml-0.5 font-normal">{suffix}</span>
        </p>
      </div>
      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${toneClasses}`}>
        <Icon className="w-4.5 h-4.5" strokeWidth={2} />
      </div>
    </div>
  )
}
