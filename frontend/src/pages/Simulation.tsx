import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { api, SimulationResponse } from '../lib/api'

export default function Simulation() {
  const [data, setData] = useState<SimulationResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.simulation().then(setData).finally(() => setLoading(false))
  }, [])

  if (loading || !data) return <p className="text-sm text-rail-muted">Running manual-vs-AI simulation…</p>

  const chartData = [
    { metric: 'Total Blocks', Manual: data.manual.total_blocks, 'RailOpt AI': data.ai.total_blocks },
    { metric: 'Block Hours', Manual: data.manual.total_block_hours, 'RailOpt AI': data.ai.total_block_hours },
    { metric: 'Train Conflicts', Manual: data.manual.train_conflicts, 'RailOpt AI': data.ai.train_conflicts },
    { metric: 'Downtime (hrs)', Manual: data.manual.asset_downtime_hours, 'RailOpt AI': data.ai.asset_downtime_hours },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-700 text-white">Manual Planning vs RailOpt AI</h2>
        <p className="text-sm text-rail-muted mt-0.5">All figures calculated live from the current dataset and latest optimizer run.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <SideCard side={data.manual} tone="amber" />
        <SideCard side={data.ai} tone="green" />
      </div>

      <div className="rail-panel p-5">
        <h3 className="font-display font-600 text-white mb-4 text-sm">Side-by-side comparison</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2b25" />
            <XAxis dataKey="metric" stroke="#7d9186" fontSize={11} />
            <YAxis stroke="#7d9186" fontSize={11} />
            <Tooltip contentStyle={{ background: '#101714', border: '1px solid #22322b', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Manual" fill="#f2a93b" radius={[4, 4, 0, 0]} />
            <Bar dataKey="RailOpt AI" fill="#3fd67a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rail-panel p-5">
        <h3 className="font-display font-600 text-white mb-3 text-sm">Improvement summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Improvement label="Fewer blocks" value={data.improvement.blocks_reduced_pct} />
          <Improvement label="Fewer block-hours" value={data.improvement.block_hours_reduced_pct} />
          <Improvement label="Fewer train conflicts" value={data.improvement.train_conflicts_reduced_pct} />
          <Improvement label="Availability gain" value={data.improvement.availability_gain_pct_points} points />
        </div>
      </div>
    </div>
  )
}

function SideCard({ side, tone }: { side: SimulationResponse['manual']; tone: 'amber' | 'green' }) {
  const c = tone === 'green' ? 'border-rail-green/25 text-rail-green' : 'border-rail-amber/25 text-rail-amber'
  return (
    <div className={`rail-panel p-5 border ${c}`}>
      <h3 className="font-display font-600 text-white mb-3">{side.label}</h3>
      <dl className="grid grid-cols-2 gap-y-2 text-sm">
        <Row label="Total blocks" value={side.total_blocks} />
        <Row label="Block hours" value={side.total_block_hours} />
        <Row label="Critical tasks done" value={side.critical_tasks_completed} />
        <Row label="Train conflicts" value={side.train_conflicts} />
        <Row label="Asset downtime (hrs)" value={side.asset_downtime_hours} />
        <Row label="Asset availability" value={`${side.asset_availability_pct}%`} />
        <Row label="Multi-dept blocks" value={side.multi_department_blocks} />
        <Row label="Tasks completed" value={side.tasks_completed} />
      </dl>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <>
      <dt className="text-rail-muted text-xs">{label}</dt>
      <dd className="text-rail-text text-xs text-right font-mono">{value}</dd>
    </>
  )
}

function Improvement({ label, value, points }: { label: string; value: number; points?: boolean }) {
  return (
    <div>
      <p className="font-display text-2xl font-700 text-rail-green">{value > 0 ? '+' : ''}{value}{points ? 'pp' : '%'}</p>
      <p className="text-[11px] text-rail-muted mt-1">{label}</p>
    </div>
  )
}
