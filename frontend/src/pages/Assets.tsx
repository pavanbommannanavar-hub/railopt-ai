import { useEffect, useState } from 'react'
import { api, Asset } from '../lib/api'

export default function Assets() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [dept, setDept] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.assets(dept ? { department: dept } : {}).then((a) => {
      setAssets(a.sort((x, y) => y.failure_probability - x.failure_probability).slice(0, 100))
    }).finally(() => setLoading(false))
  }, [dept])

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl font-700 text-white">Asset Health & Risk</h2>
          <p className="text-sm text-rail-muted mt-0.5">
            <span className="text-rail-amber">DEMO ML PREDICTION</span> — failure probability from a model trained live on the synthetic dataset.
          </p>
        </div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className="h-8 bg-rail-panel border border-rail-line rounded-md text-xs px-2.5 text-rail-text">
          <option value="">All departments</option>
          <option value="ENGINEERING">Engineering</option>
          <option value="S&T">S&T</option>
          <option value="TRACTION">Traction</option>
        </select>
      </div>

      <div className="rail-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-rail-muted border-b border-rail-line">
              <th className="px-4 py-2.5">Asset</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Zone</th>
              <th className="px-4 py-2.5">Health</th>
              <th className="px-4 py-2.5">Availability</th>
              <th className="px-4 py-2.5">7d</th>
              <th className="px-4 py-2.5">30d</th>
              <th className="px-4 py-2.5 text-right">60d</th>
            </tr>
          </thead>
          <tbody>
            {!loading && assets.map((a) => (
              <tr key={a.asset_id} className="border-b border-rail-line/60 hover:bg-white/[0.02]">
                <td className="px-4 py-2.5 font-mono text-rail-green text-xs">{a.asset_id}</td>
                <td className="px-4 py-2.5 text-rail-text text-xs">{a.asset_type}</td>
                <td className="px-4 py-2.5 text-rail-muted text-xs">{a.zone}</td>
                <td className="px-4 py-2.5 text-xs">
                  <span className={a.health_score < 50 ? 'text-rail-red' : a.health_score < 75 ? 'text-rail-amber' : 'text-rail-green'}>{a.health_score}</span>
                </td>
                <td className="px-4 py-2.5 text-xs text-rail-text">{a.availability}%</td>
                <td className="px-4 py-2.5 text-xs font-mono text-rail-muted">{a.ml_prediction?.day_7 ?? '—'}%</td>
                <td className="px-4 py-2.5 text-xs font-mono text-rail-amber">{a.ml_prediction?.day_30 ?? '—'}%</td>
                <td className="px-4 py-2.5 text-xs font-mono text-rail-red text-right">{a.ml_prediction?.day_60 ?? '—'}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        {loading && <p className="text-center text-xs text-rail-muted py-6">Loading assets…</p>}
      </div>
    </div>
  )
}
