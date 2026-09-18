import { useState, useEffect } from 'react'
import {
  ShieldAlert, ShieldCheck, AlertTriangle, Radio, Train,
  Play, Sparkles, X, CheckCircle2, ChevronRight, Gauge,
  Volume2, Eye, Compass, MapPin, RefreshCw, Send, Siren
} from 'lucide-react'
import {
  api, SimulateWildlifeResponse, WildlifeDetection,
  WildlifeHotspot, WildlifeRiskScoreResponse
} from '../lib/api'
import WildlifeSafetyMap from './WildlifeSafetyMap'

interface WildlifeSafetyModalProps {
  isOpen: boolean
  onClose: () => void
  initialScenario?: string
  onAlertSuccess?: (msg: string) => void
  onProtectSuccess?: (msg: string) => void
}

const AI_WILDLIFE_STEPS = [
  { step: 1, title: 'AI Vision Sweep Started', icon: '🔭', desc: 'Optical & thermal camera scan initialized' },
  { step: 2, title: 'Wildlife Movement Detected', icon: '🐾', desc: 'Wayside seismic & infrared perimeter trigger' },
  { step: 3, title: 'AI Species Classification', icon: '🐘', desc: 'Species ID (Asian Elephant, Deer, Boar) & herd size' },
  { step: 4, title: 'Railway Track Intrusion', icon: '🛤️', desc: 'Track 1 / 2 / single mountain line mapped' },
  { step: 5, title: 'Geo-Spatial Localization', icon: '📍', desc: 'Exact chainage KM XXX.XXX & nearest station' },
  { step: 6, title: 'Approaching Train Hazard', icon: '🚆', desc: 'Locomotive distance, speed & collision ETA' },
  { step: 7, title: 'Collision Risk Evaluated', icon: '⚠️', desc: 'CRITICAL / HIGH risk categorization' },
  { step: 8, title: 'Loco Pilot Alert Generated', icon: '📢', desc: 'Locomotive cab telemetry alarm dispatched' },
  { step: 9, title: 'Intelligent Speed Advisory', icon: '⚡', desc: 'Calculated deceleration & continuous whistle' },
  { step: 10, title: 'Emergency OS Protection', icon: '🛡️', desc: 'Safety bubble & Station Master caution order' },
]

export default function WildlifeSafetyModal({
  isOpen,
  onClose,
  initialScenario = 'elephant_herd_crossing',
  onAlertSuccess,
  onProtectSuccess,
}: WildlifeSafetyModalProps) {
  const [activeScenario, setActiveScenario] = useState<string>(initialScenario)
  const [simulating, setSimulating] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [result, setResult] = useState<SimulateWildlifeResponse | null>(null)
  const [corridorWaypoints, setCorridorWaypoints] = useState<any[]>([])
  const [hotspots, setHotspots] = useState<WildlifeHotspot[]>([])

  const [notifyingDriver, setNotifyingDriver] = useState(false)
  const [protectingCorridor, setProtectingCorridor] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      // Load corridor geometry and hotspots once
      api.getCorridorGeometry()
        .then((geo) => setCorridorWaypoints(geo.waypoints || []))
        .catch(console.error)

      api.getWildlifeHotspots()
        .then((data) => setHotspots(data || []))
        .catch(console.error)

      // Always launch wildlife crossing simulation on modal open
      runSimulation(activeScenario || initialScenario)
    } else {
      // Reset on close to allow clean re-launch
      setResult(null)
      setCurrentStep(0)
    }
  }, [isOpen])

  function showMessage(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 5000)
  }

  async function runSimulation(scenarioId: string) {
    setSimulating(true)
    setCurrentStep(1)
    setActionNotice(null)

    // Animated progression across the 10 AI steps
    let step = 1
    const stepInterval = setInterval(() => {
      step += 1
      setCurrentStep(step)
      if (step >= 10) {
        clearInterval(stepInterval)
      }
    }, 180)

    try {
      const data = await api.simulateWildlifeCrossing({ scenario_id: scenarioId })
      setTimeout(() => {
        clearInterval(stepInterval)
        setResult(data)
        setSimulating(false)
        setCurrentStep(10)
      }, 1900)
    } catch (err: any) {
      clearInterval(stepInterval)
      console.error('Wildlife simulation failed:', err)
      setSimulating(false)
      showMessage('Simulation failed: ' + (err.message || 'API error'))
    }
  }

  async function handleNotifyDriver() {
    if (!result?.detection?.id) return
    setNotifyingDriver(true)
    try {
      const res = await api.notifyDriverWildlife(result.detection.id)
      showMessage(res.message || 'Loco Pilot Awareness Alert sent and acknowledged!')
      if (onAlertSuccess) onAlertSuccess(res.message)
      // Update local state to show LOCO_ALERT_CONFIRMED
      setResult((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          detection: {
            ...prev.detection,
            driver_alert_status: 'LOCO_ALERT_CONFIRMED',
          },
        }
      })
    } catch (err: any) {
      showMessage('Failed to notify driver: ' + (err.message || 'Error'))
    } finally {
      setNotifyingDriver(false)
    }
  }

  async function handleProtectCorridor() {
    if (!result?.detection?.id) return
    setProtectingCorridor(true)
    try {
      const res = await api.protectWildlifeCorridor(result.detection.id)
      showMessage(res.message || 'Corridor Protection Engaged & Safety Bubble active!')
      if (onProtectSuccess) onProtectSuccess(res.message)
      // Update local state
      setResult((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          detection: {
            ...prev.detection,
            status: 'CORRIDOR_PROTECTED',
          },
        }
      })
    } catch (err: any) {
      showMessage('Failed to protect corridor: ' + (err.message || 'Error'))
    } finally {
      setProtectingCorridor(false)
    }
  }

  if (!isOpen) return null

  const det = result?.detection
  const alert = result?.driver_alert
  const speed = result?.intelligent_speed_advisory
  const hotspot = result?.hotspot_intelligence
  const isCritical = det?.risk_level === 'CRITICAL'

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-6xl max-h-[94vh] flex flex-col bg-[#070e0a] border border-rail-line rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rail-line bg-[#0c1611]/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-xl shadow-inner">
              🐘
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold font-mono tracking-tight text-slate-100 uppercase">
                  AI Wildlife Track Safety & Train Safety Alert
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  PILLAR 04
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  SWR BISLE GHAT
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Real-time Wildlife Intrusion Detection • Driver Cab Telemetry Alert • Intelligent Speed Advisories
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Notice Notification Toast */}
        {actionNotice && (
          <div className="px-6 py-2.5 bg-emerald-950/80 border-b border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center justify-between animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{actionNotice}</span>
            </div>
            <button onClick={() => setActionNotice(null)} className="text-emerald-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* Scenario Selector & Jury Simulator Controls */}
          <div className="p-4 rounded-xl border border-rail-line bg-[#0a120e] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Simulate Wildlife Crossing Scenarios (Jury Demonstration)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'elephant_herd_crossing', label: '🐘 Asian Elephant Herd (Ghat KM 239.5)' },
                  { id: 'spotted_deer_donigal', label: '🦌 Spotted Deer Herd (Donigal Curve)' },
                  { id: 'wild_boar_kunigal', label: '🐗 Wild Boar Group (Kunigal Plains)' },
                  { id: 'tusker_stationary', label: '🐘 Solitary Tusker on Single Track' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setActiveScenario(s.id)
                      runSimulation(s.id)
                    }}
                    disabled={simulating}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all border ${
                      activeScenario === s.id
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-md font-bold'
                        : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => runSimulation(activeScenario)}
                disabled={simulating}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
              >
                {simulating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>AI ANALYZING...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-black" />
                    <span>SIMULATE CROSSING</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 10-Step AI Wildlife Detection Visual Sequence */}
          <div className="p-4 rounded-xl border border-rail-line bg-[#09110d]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>10-Step AI Wildlife Detection & Loco Pilot Alert Sequence</span>
              </span>
              <span className="text-[11px] font-mono text-emerald-400 font-bold">
                {currentStep}/10 STEPS COMPLETED
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
              {AI_WILDLIFE_STEPS.map((s) => {
                const isPassed = currentStep >= s.step
                const isCurrent = currentStep === s.step && simulating
                return (
                  <div
                    key={s.step}
                    className={`p-2 rounded-lg border text-center transition-all ${
                      isCurrent
                        ? 'border-amber-400 bg-amber-500/20 shadow-md scale-105'
                        : isPassed
                        ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/30 text-slate-600 opacity-60'
                    }`}
                  >
                    <div className="text-base select-none mb-1">{s.icon}</div>
                    <div className="text-[10px] font-mono font-bold line-clamp-1">{s.title}</div>
                    <div className="text-[8px] font-mono text-slate-400 mt-0.5 line-clamp-1">{s.desc}</div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Main Grid: GIS Wildlife Radar Map & Cab Telemetry / Speed Advisory */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Left 7 Columns: Interactive GIS Radar Map */}
            <div className="lg:col-span-7 space-y-4">
              <WildlifeSafetyMap
                detection={det}
                hotspots={hotspots}
                corridorWaypoints={corridorWaypoints}
                height="450px"
                showEarlyWarningZones={true}
              />

              {/* Geo-Spatial Localization Bar */}
              {det && (
                <div className="p-3.5 rounded-xl border border-rail-line bg-[#09130f] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Track Number</span>
                    <span className="text-amber-300 font-bold">{det.track_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Chainage KM</span>
                    <span className="text-emerald-400 font-bold">KM {det.chainage_km.toFixed(3)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Nearest Station</span>
                    <span className="text-slate-200 font-bold">{det.nearest_station}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Direction Vector</span>
                    <span className="text-slate-300 text-[11px] truncate block" title={det.direction_of_movement}>
                      {det.direction_of_movement}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right 5 Columns: Loco Pilot Cab Card & Intelligent Speed Advisory */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* Driver Cab Awareness Telemetry Card */}
              {alert && (
                <div className={`p-4 rounded-xl border ${
                  isCritical ? 'border-red-500/50 bg-red-950/20' : 'border-amber-500/50 bg-amber-950/20'
                } shadow-xl relative overflow-hidden`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Train className="w-4 h-4 text-sky-400" />
                      <span className="text-xs font-mono font-bold text-slate-200 uppercase">
                        Loco Pilot Cab Telemetry
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
                      {det?.driver_alert_status || 'LOCO ALERT SENT'}
                    </span>
                  </div>

                  <div className="space-y-2 font-mono text-xs text-slate-300">
                    <div className="p-2 rounded bg-black/60 border border-rail-line flex items-center justify-between">
                      <span className="text-slate-400">Approaching Train:</span>
                      <span className="font-bold text-sky-400">{alert.approaching_train || det?.approaching_train || (alert as any).train_target || 'Train 16585 Express'}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2 rounded bg-black/60 border border-rail-line text-center">
                        <span className="text-slate-500 block text-[9px]">DISTANCE</span>
                        <span className="text-amber-300 font-bold text-sm">{(alert.train_distance_km ?? det?.train_distance_km ?? 4.2).toFixed(1)} km</span>
                      </div>
                      <div className="p-2 rounded bg-black/60 border border-rail-line text-center">
                        <span className="text-slate-500 block text-[9px]">SPEED</span>
                        <span className="text-emerald-400 font-bold text-sm">{Math.round(alert.train_speed_kmh ?? det?.train_speed_kmh ?? 30)} km/h</span>
                      </div>
                      <div className="p-2 rounded bg-black/60 border border-rail-line text-center">
                        <span className="text-slate-500 block text-[9px]">COLLISION ETA</span>
                        <span className="text-red-400 font-bold text-sm">{(alert.eta_minutes ?? det?.time_to_reach_min ?? 8.4).toFixed(1)} min</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-300 space-y-1 mt-2">
                      <div className="text-amber-400 font-bold text-[10px] uppercase tracking-wider">
                        Cab Crew Instructions:
                      </div>
                      {(alert.crew_instructions || speed?.crew_instructions || (speed as any)?.operational_instructions || []).map((inst: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-1.5 text-slate-300 text-[10.5px]">
                          <span className="text-amber-400 mt-0.5">•</span>
                          <span>{inst}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cab Action Button */}
                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center gap-2">
                    <button
                      onClick={handleNotifyDriver}
                      disabled={notifyingDriver || det?.driver_alert_status === 'LOCO_ALERT_CONFIRMED'}
                      className="w-full py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{det?.driver_alert_status === 'LOCO_ALERT_CONFIRMED' ? 'CAB ALERT CONFIRMED & ACKNOWLEDGED' : 'SEND LOCO CAB ALERT'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Intelligent Speed Advisory Card */}
              {speed && (
                <div className="p-4 rounded-xl border border-rail-line bg-[#0a1410] font-mono space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase">
                      <Gauge className="w-4 h-4 text-amber-400" />
                      <span>Intelligent Speed Advisory</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {speed.advisory_type}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-black/60 border border-rail-line flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block">CURRENT SPEED</span>
                      <span className="text-sm font-bold text-slate-300">{Math.round(speed.current_train_speed_kmh)} km/h</span>
                    </div>
                    <div className="text-center">
                      <span className="text-xs text-red-400 font-bold">-{Math.round(speed.speed_reduction_delta_kmh)} km/h</span>
                      <div className="text-[9px] text-slate-500">DECELERATION</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">TARGET SPEED</span>
                      <span className="text-sm font-bold text-emerald-400">{speed.recommended_max_speed_kmh} km/h MAX</span>
                    </div>
                  </div>

                  <div className="text-xs text-amber-200/90 font-sans leading-relaxed p-2 rounded bg-amber-950/20 border border-amber-500/30">
                    "{speed.advisory_text}"
                  </div>

                  <div className="text-[10px] text-slate-400">
                    Imposed Limits: <span className="text-slate-200">{speed.zone_limits}</span>
                  </div>
                </div>
              )}

              {/* Hotspot Intelligence Matrix */}
              {hotspot && (
                <div className="p-3.5 rounded-xl border border-rail-line bg-[#09120e] font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[11px]">Corridor Hotspot Risk</span>
                    <span className="text-amber-400 font-bold text-sm">
                      {hotspot.wildlife_risk_score.toFixed(1)} / 100
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-rail-line">
                    <div
                      className={`h-full transition-all duration-700 ${
                        hotspot.wildlife_risk_score > 75
                          ? 'bg-red-500'
                          : hotspot.wildlife_risk_score > 50
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, hotspot.wildlife_risk_score)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Classification: <strong className="text-amber-300">{hotspot.classification}</strong></span>
                    <span>Time Window: <strong className="text-slate-300">{hotspot.time_band}</strong></span>
                  </div>

                  {hotspot.nearest_hotspot && (
                    <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                      Primary Sanctuary: <strong className="text-emerald-400">{hotspot.nearest_hotspot.name}</strong>
                    </div>
                  )}
                </div>
              )}

              {/* Bridge to Emergency Response OS */}
              <div className="pt-1">
                <button
                  onClick={handleProtectCorridor}
                  disabled={protectingCorridor || det?.status === 'CORRIDOR_PROTECTED'}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-mono font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-900/30 transition-all disabled:opacity-50"
                >
                  <Siren className="w-4 h-4" />
                  <span>
                    {det?.status === 'CORRIDOR_PROTECTED'
                      ? 'CORRIDOR SAFETY BUBBLE ACTIVE IN EMERGENCY OS'
                      : 'ENGAGE CORRIDOR PROTECTION & SAFETY BUBBLE'}
                  </span>
                </button>
              </div>

            </div>
          </div>

          {/* Official 4 Pillars Architecture & Motto Footer Banner */}
          <div className="p-4 rounded-xl border border-rail-line bg-gradient-to-r from-[#06110a] via-[#0b1711] to-[#06110a] font-mono space-y-3">
            <div className="flex items-center justify-between border-b border-rail-line pb-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>The 4 Pillars of RailOpt AI — Autonomous Network Recovery</span>
              </span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                TOTAL INTEGRATION
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-black/40 border border-rail-line">
                <div className="text-[10px] text-emerald-400 font-bold">01 MAINTENANCE OPTIMIZATION</div>
                <div className="text-[10px] text-slate-400 mt-1">
                  TMS/SMMS/TDMS &bull; AI Priority Engine &bull; OR-Tools CP-SAT Block Planning
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-rail-line">
                <div className="text-[10px] text-sky-400 font-bold">02 OPERATIONS OPTIMIZATION</div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Train Conflict Resolver &bull; Dynamic Alternative Pathing &bull; SBC Platform Planner
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-rail-line">
                <div className="text-[10px] text-red-400 font-bold">03 EMERGENCY RESPONSE OS</div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Incident Detection &bull; Dynamic Safety Bubble &bull; Multi-Agency Disaster Coordination
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-amber-500/40 bg-amber-950/10">
                <div className="text-[10px] text-amber-400 font-bold">04 WILDLIFE TRACK SAFETY</div>
                <div className="text-[10px] text-slate-300 mt-1">
                  Elephant & Wildlife Intrusion &bull; Exact Location &bull; Loco Pilot Cab Alert & Bull; Speed Advisories
                </div>
              </div>
            </div>

            {/* Final Motto */}
            <div className="pt-2 border-t border-rail-line text-center text-xs text-slate-300 italic font-sans px-4">
              "{result?.official_motto || 'RailOpt AI doesn\'t simply detect a railway problem. It identifies where the problem is, which track and asset are affected, which trains are at risk, whether wildlife is entering the corridor, who must be alerted, and how the railway can safely respond and recover.'}"
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-rail-line bg-[#09110d] flex items-center justify-between text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>OPERATIONAL DECISION-SUPPORT TELEMETRY ONLY (SYNTHETIC SWR DATA)</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Close Radar
          </button>
        </div>

      </div>
    </div>
  )
}
