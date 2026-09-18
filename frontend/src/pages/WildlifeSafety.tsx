import { useState, useEffect } from 'react'
import {
  ShieldAlert, ShieldCheck, AlertTriangle, Radio, Train,
  Play, Sparkles, X, CheckCircle2, ChevronRight, Gauge,
  Volume2, Eye, Compass, MapPin, RefreshCw, Send, Siren,
  Activity, Layers, Info
} from 'lucide-react'
import {
  api, WildlifeDetection, WildlifeHotspot, WildlifeRiskScoreResponse
} from '../lib/api'
import WildlifeSafetyMap from '../components/WildlifeSafetyMap'
import WildlifeSafetyModal from '../components/WildlifeSafetyModal'

export default function WildlifeSafety() {
  const [detections, setDetections] = useState<WildlifeDetection[]>([])
  const [selectedDetection, setSelectedDetection] = useState<WildlifeDetection | null>(null)
  const [hotspots, setHotspots] = useState<WildlifeHotspot[]>([])
  const [corridorWaypoints, setCorridorWaypoints] = useState<any[]>([])
  const [riskScore, setRiskScore] = useState<WildlifeRiskScoreResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  // Action loading states
  const [notifyingDriver, setNotifyingDriver] = useState(false)
  const [protectingCorridor, setProtectingCorridor] = useState(false)

  async function loadData() {
    setLoading(true)
    try {
      const [dets, hots, geo] = await Promise.all([
        api.getWildlifeDetections().catch(() => []),
        api.getWildlifeHotspots().catch(() => []),
        api.getCorridorGeometry().catch(() => ({ waypoints: [] })),
      ])

      setDetections(dets)
      setHotspots(hots)
      setCorridorWaypoints(geo.waypoints || [])

      if (dets.length > 0) {
        setSelectedDetection(dets[0])
        const risk = await api.getWildlifeRiskScore(dets[0].chainage_km).catch(() => null)
        setRiskScore(risk)
      } else if (hots.length > 0) {
        const risk = await api.getWildlifeRiskScore(hots[0].start_km).catch(() => null)
        setRiskScore(risk)
      }
    } catch (e) {
      console.error('Failed to load wildlife safety data', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  function showMessage(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 5000)
  }

  async function selectDetection(d: WildlifeDetection) {
    setSelectedDetection(d)
    try {
      const risk = await api.getWildlifeRiskScore(d.chainage_km).catch(() => null)
      setRiskScore(risk)
    } catch (e) {
      console.error(e)
    }
  }

  async function handleNotifyDriver(detectionId: string) {
    setNotifyingDriver(true)
    try {
      const res = await api.notifyDriverWildlife(detectionId)
      showMessage(`✓ ${res.message}`)
      loadData()
    } catch (e: any) {
      showMessage(`Error notifying driver: ${e.message}`)
    } finally {
      setNotifyingDriver(false)
    }
  }

  async function handleProtectCorridor(detectionId: string) {
    setProtectingCorridor(true)
    try {
      const res = await api.protectWildlifeCorridor(detectionId)
      showMessage(`🛡️ ${res.message}`)
      loadData()
    } catch (e: any) {
      showMessage(`Error protecting corridor: ${e.message}`)
    } finally {
      setProtectingCorridor(false)
    }
  }

  // Summary Metrics
  const activeIntrusionsCount = detections.filter((d) => d.status === 'ACTIVE' || d.status === 'ALERTED').length
  const criticalCount = detections.filter((d) => d.risk_level === 'CRITICAL').length
  const topAdvisory = selectedDetection ? selectedDetection.speed_advisory : 'Normal Ghat Speed (30 km/h)'
  const locoStatus = selectedDetection?.driver_alert_status || 'ALL CREW ALERTED'

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-rail-line">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-xl shadow-inner">
              🐘
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold font-mono tracking-tight text-slate-100 uppercase">
                  AI Wildlife Track Safety & Train Safety Alert
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold">
                  PILLAR 04
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  WESTERN GHATS
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Real-time Wildlife Intrusion Detection &bull; Driver Cab Awareness Alerts &bull; Intelligent Speed Advisories &bull; Autonomous Corridor Protection
              </p>
            </div>
          </div>
        </div>

        {/* Header Action: Open Simulator Modal */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-mono font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all hover:scale-105 active:scale-95"
          >
            <Sparkles className="w-4 h-4 fill-black" />
            <span>SIMULATE WILDLIFE CROSSING</span>
          </button>
        </div>
      </div>

      {/* Action Notice Toast */}
      {actionNotice && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-mono flex items-center justify-between animate-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Active Wildlife Intrusions */}
        <div className="p-4 rounded-xl border border-rail-line bg-[#09110d] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>ACTIVE INTRUSIONS</span>
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-100">{activeIntrusionsCount}</span>
            <span className="text-xs font-mono text-red-400 font-bold">({criticalCount} CRITICAL)</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            Bisle Ghat & Donigal migratory sections
          </div>
        </div>

        {/* KPI 2: Loco Pilot Alert Cab Status */}
        <div className="p-4 rounded-xl border border-rail-line bg-[#09110d] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>LOCO PILOT CAB TELEMETRY</span>
            <Radio className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold font-mono text-sky-300 truncate">
              {locoStatus}
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            Twin-beam high lamp &bull; Continuous whistling
          </div>
        </div>

        {/* KPI 3: Intelligent Speed Advisory */}
        <div className="p-4 rounded-xl border border-rail-line bg-[#09110d] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>SPEED ADVISORY STATUS</span>
            <Gauge className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold font-mono text-amber-300 truncate">
              {selectedDetection?.train_speed_kmh ? `RESTRICTED (MAX 15-20 KM/H)` : 'MONITORED'}
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 truncate" title={topAdvisory}>
            {topAdvisory}
          </div>
        </div>

        {/* KPI 4: Hotspot Risk Score */}
        <div className="p-4 rounded-xl border border-rail-line bg-[#09110d] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>HOTSPOT RISK INDEX</span>
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">
              {riskScore?.wildlife_risk_score.toFixed(1) || '84.0'}
            </span>
            <span className="text-xs font-mono text-slate-400">/ 100</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            {riskScore?.time_band || 'CREPUSCULAR PEAK CROSSING'}
          </div>
        </div>

      </div>

      {/* Main Grid: Interactive Radar Map (Left) & Inspector + Telemetry (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left 7 Columns: GIS Wildlife Radar Map */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-1 rounded-2xl border border-rail-line bg-[#080e0a]">
            <WildlifeSafetyMap
              detection={selectedDetection}
              hotspots={hotspots}
              corridorWaypoints={corridorWaypoints}
              height="500px"
              showEarlyWarningZones={true}
            />
          </div>

          {/* Quick Details of Currently Selected Intrusion */}
          {selectedDetection && (
            <div className="p-4 rounded-xl border border-rail-line bg-[#09130e] font-mono text-xs space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🐘</span>
                  <span className="font-bold text-slate-200">{selectedDetection.animal_type}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedDetection.risk_level === 'CRITICAL'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    {selectedDetection.risk_level}
                  </span>
                </div>
                <span className="text-slate-400 text-[11px]">
                  ID: {selectedDetection.id}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <span className="text-slate-500 text-[10px] block">CORRIDOR / SECTION</span>
                  <span className="text-slate-200 font-bold">{selectedDetection.section}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">CHAINAGE KM</span>
                  <span className="text-emerald-400 font-bold">KM {selectedDetection.chainage_km.toFixed(3)}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">TRACK NUMBER</span>
                  <span className="text-amber-300 font-bold">{selectedDetection.track_number}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">NEAREST STATION</span>
                  <span className="text-slate-200 font-bold">{selectedDetection.nearest_station}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Selected Detection Telemetry, Cab Alert & Protection */}
        <div className="lg:col-span-5 space-y-4">
          
          {selectedDetection ? (
            <div className="space-y-4 font-mono">
              
              {/* Loco Pilot Cab Telemetry Card */}
              <div className={`p-4 rounded-xl border ${
                selectedDetection.risk_level === 'CRITICAL' ? 'border-red-500/50 bg-red-950/20' : 'border-amber-500/50 bg-amber-950/20'
              } shadow-xl space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Train className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-bold text-slate-200 uppercase">
                      Loco Pilot Cab Telemetry
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 animate-pulse">
                    {selectedDetection.driver_alert_status}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-black/60 border border-rail-line space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Approaching Train:</span>
                    <span className="font-bold text-sky-400">{selectedDetection.approaching_train}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800">
                    <div>
                      <span className="text-[9px] text-slate-500 block">DISTANCE</span>
                      <span className="text-amber-300 font-bold text-sm">{selectedDetection.train_distance_km.toFixed(1)} km</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">CURRENT SPEED</span>
                      <span className="text-emerald-400 font-bold text-sm">{Math.round(selectedDetection.train_speed_kmh)} km/h</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">COLLISION ETA</span>
                      <span className="text-red-400 font-bold text-sm">{selectedDetection.time_to_reach_min.toFixed(1)} min</span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-300 space-y-1">
                  <span className="text-amber-400 font-bold text-[10px] uppercase block">Crew Safety Directives:</span>
                  <div className="flex items-start gap-1.5 text-[10.5px]">
                    <span className="text-amber-400">•</span>
                    <span>Sound continuous loud rhythmic horn whistle.</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-[10.5px]">
                    <span className="text-amber-400">•</span>
                    <span>Switch locomotive twin-beam headlamp to high intensity.</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-[10.5px]">
                    <span className="text-amber-400">•</span>
                    <span>Be prepared to stop short of any track obstruction.</span>
                  </div>
                </div>

                <button
                  onClick={() => handleNotifyDriver(selectedDetection.id)}
                  disabled={notifyingDriver || selectedDetection.driver_alert_status === 'LOCO_ALERT_CONFIRMED'}
                  className="w-full py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{selectedDetection.driver_alert_status === 'LOCO_ALERT_CONFIRMED' ? 'CAB ALERT CONFIRMED & ACKNOWLEDGED' : 'DISPATCH LOCO CAB ALERT'}</span>
                </button>
              </div>

              {/* Speed Advisory Card */}
              <div className="p-4 rounded-xl border border-rail-line bg-[#0a1410] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                  <span className="flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-amber-400" />
                    <span>INTELLIGENT SPEED ADVISORY</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    RESTRICT SPEED
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-500/30 text-amber-200 text-xs leading-relaxed font-sans">
                  "{selectedDetection.speed_advisory}"
                </div>

                <div className="text-[10.5px] text-slate-400 flex items-center justify-between">
                  <span>Warning Perimeter: <strong className="text-slate-200">{selectedDetection.warning_zone} ZONE</strong></span>
                  <span>Source: <strong className="text-emerald-400">{selectedDetection.source}</strong></span>
                </div>
              </div>

              {/* Hotspot Intelligence Risk Box */}
              {riskScore && (
                <div className="p-3.5 rounded-xl border border-rail-line bg-[#09120e] text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 uppercase text-[10px] font-bold">Corridor Hotspot Intelligence</span>
                    <span className="text-amber-400 font-bold">{riskScore.wildlife_risk_score.toFixed(1)} / 100</span>
                  </div>

                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-rail-line">
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${Math.min(100, riskScore.wildlife_risk_score)}%` }}
                    />
                  </div>

                  <div className="text-[10.5px] text-slate-400">
                    Diurnal Transit: <strong className="text-slate-200">{riskScore.time_band}</strong>
                  </div>

                  <div className="space-y-1 text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                    <span className="text-slate-400 block font-bold">Active Detection Sensors:</span>
                    {riskScore.mitigation_features?.slice(0, 2).map((f, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-slate-400">
                        <span className="text-emerald-400">&bull;</span>
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Corridor Protection Action */}
              <button
                onClick={() => handleProtectCorridor(selectedDetection.id)}
                disabled={protectingCorridor || selectedDetection.status === 'CORRIDOR_PROTECTED'}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-900/30 transition-all disabled:opacity-50"
              >
                <Siren className="w-4 h-4" />
                <span>
                  {selectedDetection.status === 'CORRIDOR_PROTECTED'
                    ? 'CORRIDOR SAFETY BUBBLE ACTIVE'
                    : 'ENGAGE CORRIDOR PROTECTION & SAFETY BUBBLE'}
                </span>
              </button>

            </div>
          ) : (
            <div className="p-8 rounded-xl border border-rail-line bg-[#09110d] text-center text-slate-500 font-mono text-xs">
              No wildlife detection selected. Choose a detection from the list below or click "SIMULATE WILDLIFE CROSSING".
            </div>
          )}

        </div>

      </div>

      {/* Detections List Feed Table */}
      <div className="p-5 rounded-2xl border border-rail-line bg-[#080f0b] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">📋</span>
            <h2 className="text-sm font-bold font-mono text-slate-200 uppercase tracking-wider">
              Wildlife Intrusion Detection Log
            </h2>
            <span className="text-xs font-mono text-slate-500">({detections.length} recorded events)</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs text-left">
            <thead>
              <tr className="border-b border-rail-line text-slate-400 text-[11px] uppercase">
                <th className="py-2.5 px-3">Wildlife Detected</th>
                <th className="py-2.5 px-3">Corridor / Section</th>
                <th className="py-2.5 px-3">Track</th>
                <th className="py-2.5 px-3">Chainage</th>
                <th className="py-2.5 px-3">Approaching Train</th>
                <th className="py-2.5 px-3">Risk Level</th>
                <th className="py-2.5 px-3">Cab Telemetry</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {detections.map((d) => {
                const isSelected = selectedDetection?.id === d.id
                return (
                  <tr
                    key={d.id}
                    onClick={() => selectDetection(d)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-amber-500/10 text-amber-200' : 'hover:bg-slate-900/50 text-slate-300'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-100 flex items-center gap-1.5">
                      <span>{d.animal_type.includes('Elephant') ? '🐘' : d.animal_type.includes('Deer') ? '🦌' : '🐗'}</span>
                      <span>{d.animal_type}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">{d.section}</td>
                    <td className="py-2.5 px-3 text-amber-300">{d.track_number}</td>
                    <td className="py-2.5 px-3 text-emerald-400 font-bold">KM {d.chainage_km.toFixed(1)}</td>
                    <td className="py-2.5 px-3 text-sky-400">{d.approaching_train}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        d.risk_level === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}>
                        {d.risk_level}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      <span className="text-[10px] font-bold text-sky-400">{d.driver_alert_status}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] font-bold ${
                        d.status === 'CORRIDOR_PROTECTED' ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          selectDetection(d)
                          setModalOpen(true)
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hotspots Registry Table */}
      <div className="p-5 rounded-2xl border border-rail-line bg-[#080f0b] space-y-3 font-mono">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">🌲</span>
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
              Western Ghats & SWR Wildlife Sanctuary Corridors Registry
            </h2>
          </div>
          <span className="text-xs text-slate-400">Reserve Forest Pass Intelligence</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {hotspots.map((h) => (
            <div key={h.hotspot_id} className="p-3.5 rounded-xl border border-rail-line bg-[#09120e] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-amber-400 font-bold">{h.hotspot_id}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  MAX {h.recommended_speed_limit} KM/H
                </span>
              </div>
              <div className="font-bold text-slate-200 text-xs line-clamp-1">{h.name}</div>
              <div className="text-[10.5px] text-slate-400">{h.section} (KM {h.start_km} – {h.end_km})</div>
              <div className="text-[10px] text-slate-500 line-clamp-2">{h.primary_wildlife}</div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                <span>Sightings: <strong className="text-slate-200">{h.historical_sightings_count}</strong></span>
                <span>Risk Index: <strong className="text-amber-400">{h.seasonal_risk_index}/100</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Official 4 Pillars Architecture & Motto Footer Banner */}
      <div className="p-5 rounded-2xl border border-rail-line bg-gradient-to-r from-[#06110a] via-[#0c1812] to-[#06110a] font-mono space-y-3">
        <div className="flex items-center justify-between border-b border-rail-line pb-2">
          <span className="text-xs font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>The 4 Pillars of RailOpt AI — Autonomous Network Recovery</span>
          </span>
          <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
            ENTERPRISE SAFETY PLATFORM
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-black/40 border border-rail-line">
            <div className="text-[11px] text-emerald-400 font-bold">01 MAINTENANCE OPTIMIZATION</div>
            <div className="text-[10.5px] text-slate-400 mt-1">
              TMS/SMMS/TDMS &bull; AI Priority Engine &bull; OR-Tools CP-SAT Block Planning
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-rail-line">
            <div className="text-[11px] text-sky-400 font-bold">02 OPERATIONS OPTIMIZATION</div>
            <div className="text-[10.5px] text-slate-400 mt-1">
              Train Conflict Resolver &bull; Dynamic Alternative Pathing &bull; SBC Platform Planner
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-rail-line">
            <div className="text-[11px] text-red-400 font-bold">03 EMERGENCY RESPONSE OS</div>
            <div className="text-[10.5px] text-slate-400 mt-1">
              Incident Detection &bull; Dynamic Safety Bubble &bull; Multi-Agency Disaster Coordination
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-amber-500/40 bg-amber-950/15">
            <div className="text-[11px] text-amber-400 font-bold">04 WILDLIFE TRACK SAFETY</div>
            <div className="text-[10.5px] text-slate-300 mt-1">
              Elephant & Wildlife Detection &bull; Exact Railway Chainage &bull; Loco Cab Alerts &bull; Speed Advisories
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-rail-line text-center text-xs text-slate-300 italic font-sans px-4">
          "RailOpt AI doesn't simply detect a railway problem. It identifies where the problem is, which track and asset are affected, which trains are at risk, whether wildlife is entering the corridor, who must be alerted, and how the railway can safely respond and recover."
        </div>
      </div>

      {/* Simulator Modal */}
      <WildlifeSafetyModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          loadData()
        }}
        initialScenario="elephant_herd_crossing"
        onAlertSuccess={(msg) => {
          showMessage(msg)
          loadData()
        }}
        onProtectSuccess={(msg) => {
          showMessage(msg)
          loadData()
        }}
      />

    </div>
  )
}
