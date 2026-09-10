import { useEffect, useState } from 'react'
import { api, Asset, Task } from '../lib/api'

const ZONE_POS: Record<string, { x: number; y: number }> = {
  'SBC North Approach': { x: 260, y: 40 },
  'SBC South Approach': { x: 260, y: 400 },
  'SBC East Approach': { x: 470, y: 220 },
  'SBC West Approach': { x: 50, y: 220 },
  'Yard Zone A': { x: 150, y: 130 },
  'Yard Zone B': { x: 370, y: 130 },
  'Platform Zone': { x: 260, y: 220 },
  'Stabling Zone': { x: 260, y: 310 },
}

export default function ZoneMap() {
  const [selected, setSelected] = useState<string>('Platform Zone')
  const [assets, setAssets] = useState<Asset[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    api.assets({ zone: selected }).then((a) => setAssets(a.slice(0, 6)))
    api.tasks({ zone: selected }).then((t) => setTasks(t.slice(0, 6)))
  }, [selected])

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-700 text-white">Illustrative Zone Map</h2>
        <p className="text-sm text-rail-muted mt-0.5">
          Schematic only — does not represent the real KSR Bengaluru track layout. Click a zone for details.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="rail-panel p-4 md:col-span-2">
          <svg viewBox="0 0 520 460" className="w-full h-auto">
            <line x1="260" y1="20" x2="260" y2="440" stroke="#22322b" strokeWidth="3" />
            <line x1="30" y1="220" x2="490" y2="220" stroke="#22322b" strokeWidth="3" />
            {Object.entries(ZONE_POS).map(([zone, pos]) => (
              <g key={zone} onClick={() => setSelected(zone)} className="cursor-pointer">
                <circle
                  cx={pos.x} cy={pos.y} r={selected === zone ? 26 : 20}
                  fill={selected === zone ? 'rgba(63,214,122,0.18)' : 'rgba(255,255,255,0.03)'}
                  stroke={selected === zone ? '#3fd67a' : '#22322b'}
                  strokeWidth={selected === zone ? 2 : 1}
                />
                <text x={pos.x} y={pos.y + 4} textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill={selected === zone ? '#3fd67a' : '#7d9186'}>
                  {zone.replace('SBC ', '').replace(' Approach', '')}
                </text>
              </g>
            ))}
            <text x="260" y="230" textAnchor="middle" fontSize="8" fill="#3fd67a" fontFamily="IBM Plex Mono">SBC</text>
          </svg>
        </div>

        <div className="rail-panel p-4">
          <h3 className="font-mono text-rail-green text-sm mb-3">{selected}</h3>
          <p className="text-[11px] uppercase text-rail-muted mb-1.5">Assets</p>
          <div className="space-y-1 mb-3">
            {assets.map((a) => (
              <div key={a.asset_id} className="flex justify-between text-xs">
                <span className="text-rail-text font-mono">{a.asset_id}</span>
                <span className={a.health_score < 60 ? 'text-rail-amber' : 'text-rail-green'}>{a.health_score}</span>
              </div>
            ))}
            {assets.length === 0 && <p className="text-xs text-rail-muted">No assets in this zone.</p>}
          </div>
          <p className="text-[11px] uppercase text-rail-muted mb-1.5">Open tasks</p>
          <div className="space-y-1">
            {tasks.map((t) => (
              <div key={t.task_id} className="flex justify-between text-xs">
                <span className="text-rail-text font-mono">{t.task_id}</span>
                <span className="text-rail-green">{t.priority_score}</span>
              </div>
            ))}
            {tasks.length === 0 && <p className="text-xs text-rail-muted">No open tasks in this zone.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
