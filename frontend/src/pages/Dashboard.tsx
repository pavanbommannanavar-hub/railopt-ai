import { useEffect, useState } from 'react'
import { Activity, Gauge, AlertTriangle, Clock, Blocks as BlocksIcon, Users, ShieldCheck } from 'lucide-react'
import { api, DashboardResponse, OptimizeResult } from '../lib/api'
import KpiCard from '../components/KpiCard'
import RunOptimization from '../components/RunOptimization'

export default function Dashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const d = await api.dashboard()
    setData(d)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function onOptimized(_: OptimizeResult) {
    load()
  }

  const k = data?.kpis

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl font-700 text-white">Control Room Overview</h2>
          <p className="text-sm text-rail-muted mt-0.5">
            AI-powered automatic block planning — maximizing asset availability across Engineering, S&T and Traction.
          </p>
        </div>
      </div>

      <RunOptimization onComplete={onOptimized} />

      {loading || !k ? (
        <div className="text-rail-muted text-sm">Loading KPIs…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="Asset Availability" value={k.asset_availability_pct} suffix="%" icon={Gauge} tone="green" />
            <KpiCard label="Block Utilization" value={k.block_utilization_pct} suffix="%" icon={Activity} tone="green" />
            <KpiCard label="Critical Tasks" value={k.critical_tasks} icon={AlertTriangle} tone="red" />
            <KpiCard label="Overdue Tasks" value={k.overdue_tasks} icon={Clock} tone="amber" />
            <KpiCard label="Blocks Optimized" value={k.blocks_optimized} icon={BlocksIcon} tone="neutral" />
            <KpiCard label="Multi-Dept Blocks" value={k.multi_department_blocks} icon={Users} tone="green" />
            <KpiCard label="Train Conflicts Avoided" value={k.train_conflicts_avoided} icon={ShieldCheck} tone="green" />
            <KpiCard label="Tasks Scheduled" value={k.tasks_scheduled} suffix={`/ ${k.tasks_pending_total}`} icon={Activity} tone="neutral" />
          </div>

          <div className="rail-panel p-5">
            <h3 className="font-display font-600 text-white mb-4">Network Overview — Zones around SBC</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {data!.zones.map((z) => (
                <div key={z.zone} className="border border-rail-line rounded-lg p-3 bg-white/[0.015]">
                  <p className="text-xs text-rail-text font-500">{z.zone}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-rail-muted">Open tasks</span>
                    <span className="text-rail-text font-mono">{z.open_tasks}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-rail-muted">Overdue</span>
                    <span className="text-rail-amber font-mono">{z.overdue_tasks}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-rail-muted">Avg priority</span>
                    <span className="text-rail-green font-mono">{z.avg_priority}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
