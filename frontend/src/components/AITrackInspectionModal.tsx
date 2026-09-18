import { useState, useEffect } from 'react'
import {
  Scan, AlertTriangle, ShieldCheck, ShieldAlert, Crosshair,
  Compass, Train, CheckCircle2, Clock, MapPin, Layers, X,
  Radio, Wrench, RefreshCw, ChevronRight, Play, Sparkles, Siren, Zap
} from 'lucide-react'
import {
  api, SimulateInspectionResponse, TrackDefect,
  LocalizationResult, AffectedTrainRisk
} from '../lib/api'
import TrackDefectMap from './TrackDefectMap'

interface AITrackInspectionModalProps {
  isOpen: boolean
  onClose: () => void
  initialScenario?: string
  onFeedSuccess?: (msg: string) => void
  onEmergencySuccess?: (msg: string) => void
}

const AI_PIPELINE_STEPS = [
  { step: 1, title: 'AI Inspection Started', icon: '🔍', desc: 'Autonomous sensor sweep initialized' },
  { step: 2, title: 'Inspection Data Received', icon: '📷', desc: 'Optical CV, USFD & IMU telemetry ingest' },
  { step: 3, title: 'Defect Detected', icon: '⚠️', desc: 'Deep learning classification & anomaly scoring' },
  { step: 4, title: 'Localizing Incident', icon: '📍', desc: 'GNSS projection onto SWR GIS alignment' },
  { step: 5, title: 'Track Identified', icon: '🛤️', desc: 'Track 1 / 2 / Single Mountain Ghat gradient' },
  { step: 6, title: 'Chainage Calculated', icon: '📏', desc: 'High-precision chainage KM XXX.XXX' },
  { step: 7, title: 'Asset Identified', icon: '🎯', desc: 'Tunnel, Bridge, OHE Mast & Station query' },
  { step: 8, title: 'Trains at Risk Identified', icon: '🚆', desc: 'Dynamic spatial conflict & approach analysis' },
  { step: 9, title: 'Safety Bubble Generated', icon: '🛡️', desc: '2 km virtual containment & signal red hold' },
  { step: 10, title: 'Maintenance / Recovery Updated', icon: '🧠', desc: 'OR-Tools CP-SAT block queue & dispatch' },
]

export default function AITrackInspectionModal({
  isOpen,
  onClose,
  initialScenario = 'ghat_rail_fracture',
  onFeedSuccess,
  onEmergencySuccess,
}: AITrackInspectionModalProps) {
  const [activeScenario, setActiveScenario] = useState<string>(initialScenario)
  const [customLat, setCustomLat] = useState<string>('')
  const [customLon, setCustomLon] = useState<string>('')
  const [showCustomCoords, setShowCustomCoords] = useState(false)

  const [simulating, setSimulating] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [result, setResult] = useState<SimulateInspectionResponse | null>(null)
  const [corridorWaypoints, setCorridorWaypoints] = useState<any[]>([])

  const [feedLoading, setFeedLoading] = useState(false)
  const [emergencyLoading, setEmergencyLoading] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      // Load corridor geometry once
      api.getCorridorGeometry()
        .then((geo) => setCorridorWaypoints(geo.waypoints || []))
        .catch(console.error)

      // Automatically run simulated inspection on open if no result yet
      if (!result) {
        runInspection(initialScenario)
      }
    }
  }, [isOpen])

  function showMessage(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 5000)
  }

  async function runInspection(scenarioId: string, lat?: number, lon?: number) {
    setSimulating(true)
    setCurrentStep(1)
    setActionNotice(null)

    // Animated progression sequence across the 10 AI steps
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < 10) return prev + 1
        clearInterval(stepInterval)
        return 10
      })
    }, 180)

    try {
      const payload: any = { scenario_id: scenarioId }
      if (lat !== undefined && lon !== undefined && !isNaN(lat) && !isNaN(lon)) {
        payload.latitude = lat
        payload.longitude = lon
      }
      const data = await api.simulateTrackInspection(payload)
      // Allow slight delay so the user sees the rapid 10-step AI processing sequence
      setTimeout(() => {
        setResult(data)
        setSimulating(false)
        setCurrentStep(10)
      }, 1900)
    } catch (err: any) {
      console.error(err)
      clearInterval(stepInterval)
      setSimulating(false)
      showMessage('Simulation error: Could not reach backend API')
    }
  }

  async function handleFeedToMaintenance() {
    if (!result?.defect?.id) return
    setFeedLoading(true)
    try {
      const res = await api.feedDefectToMaintenance(result.defect.id)
      showMessage(`✓ ${res.message}`)
      if (onFeedSuccess) onFeedSuccess(res.message)
      // Refresh defect state
      const updated = await api.getTrackDefect(result.defect.id)
      if (res.scheduled_entry && updated) {
        updated.scheduled_entry = res.scheduled_entry
      }
      setResult((prev) => (prev ? { ...prev, defect: updated } : null))
    } catch (e: any) {
      showMessage(`Failed to schedule maintenance block: ${e.message}`)
    } finally {
      setFeedLoading(false)
    }
  }

  async function handleTriggerEmergency() {
    if (!result?.defect?.id) return
    setEmergencyLoading(true)
    try {
      const res = await api.triggerDefectEmergency(result.defect.id)
      showMessage(`🛑 ${res.message}`)
      if (onEmergencySuccess) onEmergencySuccess(res.message)
      const updated = await api.getTrackDefect(result.defect.id)
      setResult((prev) => (prev ? { ...prev, defect: updated } : null))
    } catch (e: any) {
      showMessage(`Emergency trigger error: ${e.message}`)
    } finally {
      setEmergencyLoading(false)
    }
  }

  if (!isOpen) return null

  const defect = result?.defect
  const loc = result?.localization
  const trains = result?.trains_at_risk || []
  const geo = loc?.railway_mapped_location
  const gps = loc?.gps_position
  const isCritical = defect?.severity === 'CRITICAL'

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#090f0c] border-2 border-emerald-600/70 rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col my-auto max-h-[94vh]">
        {/* Top Title Bar */}
        <div className="bg-[#0f1a14] px-5 py-3.5 border-b border-rail-line flex items-center justify-between shrink-0 relative z-20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-950 border border-emerald-700 text-emerald-400">
              <Crosshair className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base md:text-lg font-display font-700 text-white">
                  AI Track Defect Detection &amp; Geo-Spatial Localization
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700 font-bold">
                  SWR CORRIDOR DIGITAL TWIN
                </span>
              </div>
              <p className="text-xs text-rail-muted mt-0.5">
                Multi-Sensor AI Ingestion • Railway Centerline Projection • Chainage KM • Train Risk Radar
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Notice Alert Banner */}
        {actionNotice && (
          <div className="bg-emerald-950/90 border-b border-emerald-700 px-5 py-2.5 text-xs font-mono text-emerald-300 flex items-center gap-2 shrink-0 relative z-20">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{actionNotice}</span>
          </div>
        )}

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Preset Scenario Selector Buttons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-rail-muted font-bold tracking-wider">
                Simulated Defect Inspection Scenarios (Jury Demo Mode):
              </span>
              <button
                onClick={() => setShowCustomCoords(!showCustomCoords)}
                className="text-[11px] font-mono text-emerald-400 hover:underline flex items-center gap-1"
              >
                <Compass className="w-3.5 h-3.5" />
                {showCustomCoords ? 'Hide Custom GPS' : 'Input Custom GPS'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'ghat_rail_fracture', label: 'Ghat Rail Fracture', badge: 'CRITICAL', color: 'border-red-600' },
                { id: 'kadagaravalli_rockfall', label: 'Rockfall Obstruction', badge: 'CRITICAL', color: 'border-red-600' },
                { id: 'donigal_ohe_snap', label: '25kV OHE Catenary Snap', badge: 'HIGH', color: 'border-amber-600' },
                { id: 'kunigal_fastener_defect', label: 'Missing Rail Clips (ERC)', badge: 'MEDIUM', color: 'border-sky-600' },
                { id: 'bridge92_scour', label: 'Bridge 92 Pier Scour', badge: 'HIGH', color: 'border-amber-600' },
              ].map((s) => (
                <button
                  key={s.id}
                  disabled={simulating}
                  onClick={() => {
                    setActiveScenario(s.id)
                    runInspection(s.id)
                  }}
                  className={`p-2.5 rounded-xl border text-left transition relative flex flex-col justify-between ${
                    activeScenario === s.id
                      ? 'bg-emerald-950/50 border-emerald-400 shadow-md ring-1 ring-emerald-400'
                      : 'bg-[#0c1410] border-rail-line hover:border-slate-600'
                  }`}
                >
                  <span className="text-[11px] font-bold text-white leading-tight">{s.label}</span>
                  <span className={`text-[9px] font-mono font-bold mt-2 px-1.5 py-0.5 rounded w-fit ${
                    s.badge === 'CRITICAL' ? 'bg-red-950 text-red-300 border border-red-800' : (
                      s.badge === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-sky-950 text-sky-300 border border-sky-800'
                    )
                  }`}>
                    {s.badge}
                  </span>
                </button>
              ))}
            </div>

            {/* Custom Coordinate Input Drawer */}
            {showCustomCoords && (
              <div className="p-3 bg-[#0e1713] rounded-xl border border-rail-line flex items-center gap-3 flex-wrap text-xs font-mono">
                <span className="text-slate-400 font-bold">Custom GNSS Coordinates:</span>
                <input
                  type="number"
                  step="0.0001"
                  placeholder="Latitude (e.g. 12.8755)"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  className="bg-black/60 border border-rail-line rounded px-2.5 py-1 text-white w-36"
                />
                <input
                  type="number"
                  step="0.0001"
                  placeholder="Longitude (e.g. 75.6690)"
                  value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)}
                  className="bg-black/60 border border-rail-line rounded px-2.5 py-1 text-white w-36"
                />
                <button
                  disabled={simulating}
                  onClick={() => {
                    const lat = parseFloat(customLat)
                    const lon = parseFloat(customLon)
                    if (!isNaN(lat) && !isNaN(lon)) {
                      runInspection(activeScenario, lat, lon)
                    } else {
                      showMessage('Please enter valid numeric latitude and longitude')
                    }
                  }}
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-black font-bold transition flex items-center gap-1.5"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Localize GPS Point
                </button>
              </div>
            )}
          </div>

          {/* 10-Step AI Processing Pipeline Progress Bar */}
          <div className="p-3.5 rounded-xl bg-[#0c1410] border border-rail-line space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                10-STEP REAL-TIME AI PROCESSING SEQUENCE
              </span>
              <span className="text-slate-400">
                Step <strong>{currentStep}</strong> / 10 • {simulating ? 'Processing...' : 'Complete'}
              </span>
            </div>

            {/* Step Indicators */}
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 pt-1">
              {AI_PIPELINE_STEPS.map((s) => (
                <div
                  key={s.step}
                  className={`p-1.5 rounded-lg border text-center transition flex flex-col items-center justify-center ${
                    s.step <= currentStep
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-black/40 border-slate-800 text-slate-600'
                  }`}
                  title={`${s.step}. ${s.title}: ${s.desc}`}
                >
                  <span className="text-xs">{s.icon}</span>
                  <span className="text-[9px] font-mono font-bold mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis w-full">
                    #{s.step}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <span className="text-emerald-400 font-bold">
                Active Step: {AI_PIPELINE_STEPS[Math.min(9, Math.max(0, currentStep - 1))].title}
              </span>
              <span>— {AI_PIPELINE_STEPS[Math.min(9, Math.max(0, currentStep - 1))].desc}</span>
            </div>
          </div>

          {/* DUAL POSITIONING: GPS POSITION vs RAILWAY-MAPPED LOCATION */}
          {loc && (
            <div className="grid md:grid-cols-2 gap-4 relative z-10">
              {/* Box 1: GPS Position */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#0e1713] to-[#0a100d] border border-rail-line space-y-3">
                <div className="flex items-center justify-between border-b border-rail-line pb-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-bold">
                    <Radio className="w-4 h-4 text-sky-400" />
                    <span>RAW GNSS / GPS POSITION</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
                    SATELLITE TELEMETRY
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  <div className="bg-black/40 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Latitude</div>
                    <div className="text-sm font-bold text-white">{gps?.latitude.toFixed(6)}° N</div>
                  </div>
                  <div className="bg-black/40 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Longitude</div>
                    <div className="text-sm font-bold text-white">{gps?.longitude.toFixed(6)}° E</div>
                  </div>
                  <div className="bg-black/40 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Fix Accuracy</div>
                    <div className="text-xs font-bold text-emerald-400">RTK Fixed (&plusmn;0.08m)</div>
                  </div>
                  <div className="bg-black/40 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Track Centerline Offset</div>
                    <div className="text-xs font-bold text-amber-400">{geo?.offset_from_centerline_meters} meters</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 italic">
                  Raw GNSS provides geographic points. RailOpt AI maps this onto railway linear referencing geometry.
                </p>
              </div>

              {/* Box 2: Railway-Mapped Location */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#121c17] to-[#0d1612] border-2 border-emerald-500/70 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-emerald-800/80 pb-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                    <Crosshair className="w-4 h-4 text-emerald-400" />
                    <span>RAILWAY-MAPPED LOCATION</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                    geo?.localization_status === 'EXACT_MAPPED'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                      : 'bg-amber-950 text-amber-300 border-amber-700'
                  }`}>
                    {geo?.localization_label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                  <div className="bg-black/50 p-2 rounded-lg border border-emerald-900/60">
                    <div className="text-[10px] text-slate-400 uppercase">Corridor</div>
                    <div className="text-[11px] font-bold text-white truncate">{geo?.corridor}</div>
                  </div>
                  <div className="bg-black/50 p-2 rounded-lg border border-emerald-900/60">
                    <div className="text-[10px] text-slate-400 uppercase">Section</div>
                    <div className="text-[11px] font-bold text-emerald-300">{geo?.section}</div>
                  </div>
                  <div className="bg-black/50 p-2 rounded-lg border border-emerald-900/60">
                    <div className="text-[10px] text-slate-400 uppercase">Track Identified</div>
                    <div className="text-[11px] font-bold text-white">{geo?.track_number}</div>
                  </div>
                  <div className="bg-black/50 p-2 rounded-lg border border-emerald-900/60">
                    <div className="text-[10px] text-slate-400 uppercase">Railway Chainage</div>
                    <div className="text-sm font-bold text-emerald-400">{geo?.chainage_formatted}</div>
                  </div>
                  <div className="bg-black/50 p-2 rounded-lg border border-emerald-900/60">
                    <div className="text-[10px] text-slate-400 uppercase">Nearest Station</div>
                    <div className="text-[11px] font-bold text-sky-300">{loc?.nearest_station.description}</div>
                  </div>
                  <div className="bg-black/50 p-2 rounded-lg border border-emerald-900/60">
                    <div className="text-[10px] text-slate-400 uppercase">Nearest Asset</div>
                    <div className="text-[11px] font-bold text-amber-300 truncate">
                      {loc?.nearest_asset.asset_name} ({loc?.nearest_asset.distance_m.toFixed(0)}m)
                    </div>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-emerald-300/90 bg-emerald-950/40 p-2 rounded border border-emerald-800/60">
                  {geo?.accuracy_detail}
                </div>
              </div>
            </div>
          )}

          {/* Interactive Leaflet Map */}
          <div className="space-y-2 relative isolate z-0 w-full max-w-full">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-300 font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                GEO-SPATIAL MAP: DEFECT LOCATION, AFFECTED TRACK &amp; SAFETY BUBBLE
              </span>
              <span className="text-slate-400">OpenStreetMap / CartoDB Dark Matter</span>
            </div>

            <TrackDefectMap
              defect={defect}
              affectedTrains={trains}
              corridorWaypoints={corridorWaypoints}
              height="380px"
              showSafetyBubble={true}
              interactive={true}
            />
          </div>

          {/* Trains at Risk & Maintenance Assessment */}
          <div className="grid md:grid-cols-2 gap-4 relative z-10">
            {/* Trains at Risk Card */}
            <div className="p-4 rounded-xl bg-[#0c1410] border border-rail-line space-y-3">
              <div className="flex items-center justify-between border-b border-rail-line pb-2">
                <div className="flex items-center gap-2 text-xs font-mono text-white font-bold">
                  <Train className="w-4 h-4 text-rail-green" />
                  <span>TRAINS AT RISK (CONFLICT RADAR)</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800">
                  {trains.length} TRAINS DETECTED
                </span>
              </div>

              <div className="space-y-2">
                {trains.map((t) => (
                  <div
                    key={t.train_number}
                    className="p-2.5 rounded-lg bg-black/50 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-white">🚆 {t.train_number} — {t.train_name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        t.risk_level === 'CRITICAL' ? 'bg-red-950 text-red-300 border border-red-800' : (
                          t.risk_level === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-sky-950 text-sky-300 border border-sky-800'
                        )
                      }`}>
                        {t.risk_level}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Distance: <strong className="text-white">{t.distance_km} km</strong></span>
                      <span>ETA: <strong className="text-white">{t.eta_minutes} min</strong></span>
                      <span>Status: <strong className="text-emerald-400">{t.current_status}</strong></span>
                    </div>
                    <div className="text-[10px] font-mono text-red-300/90 pt-1 border-t border-slate-800">
                      Action: {t.action_required}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Priority & Decision Support Integration */}
            <div className="p-4 rounded-xl bg-[#0c1410] border border-rail-line space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-rail-line pb-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-white font-bold">
                    <Wrench className="w-4 h-4 text-emerald-400" />
                    <span>AI PRIORITY &amp; BLOCK INTEGRATION</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                    PRIORITY: {result?.maintenance_priority?.priority_score.toFixed(1)} / 100
                  </span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  <div className="bg-black/50 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Defect Classification</div>
                    <div className="text-sm font-bold text-white mt-0.5">{defect?.defect_type} ({defect?.severity})</div>
                    <div className="text-[11px] text-slate-300 mt-1">{result?.recommended_action}</div>
                  </div>

                  <div className="bg-black/50 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Priority Breakdown Factors</div>
                    <div className="grid grid-cols-3 gap-2 mt-1.5 text-[10px]">
                      <div>Criticality: <strong className="text-emerald-400">{result?.maintenance_priority?.priority_breakdown?.criticality || 25}</strong></div>
                      <div>Safety Risk: <strong className="text-emerald-400">{result?.maintenance_priority?.priority_breakdown?.safety_risk || 20}</strong></div>
                      <div>Failure Risk: <strong className="text-emerald-400">{result?.maintenance_priority?.priority_breakdown?.failure_risk || 20}</strong></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Emergency OS vs Maintenance Scheduler */}
              <div className="pt-3 border-t border-rail-line space-y-2">
                {isCritical && (
                  <button
                    disabled={emergencyLoading || defect?.status === 'PROTECTED'}
                    onClick={handleTriggerEmergency}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-2 transition ${
                      defect?.status === 'PROTECTED'
                        ? 'bg-red-950/80 text-red-300 border border-red-800 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-red-500 text-white shadow-lg animate-pulse'
                    }`}
                  >
                    <Siren className="w-4 h-4" />
                    {emergencyLoading
                      ? 'Engaging Corridor Protection...'
                      : defect?.status === 'PROTECTED'
                      ? '✓ CORRIDOR PROTECTED (SAFETY BUBBLE ACTIVE)'
                      : 'ENGAGE EMERGENCY SAFETY BUBBLE & LOCK SIGNALS'}
                  </button>
                )}

                <button
                  disabled={feedLoading || defect?.status === 'SCHEDULED'}
                  onClick={handleFeedToMaintenance}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-2 transition ${
                    defect?.status === 'SCHEDULED'
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800 cursor-not-allowed'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  {feedLoading
                    ? 'Queueing into CP-SAT Optimizer...'
                    : defect?.status === 'SCHEDULED'
                    ? '✓ SCHEDULED IN CP-SAT BLOCK PLANNER'
                    : 'SCHEDULE AI MAINTENANCE BLOCK (OR-TOOLS)'}
                </button>

                {defect?.scheduled_entry && (
                  <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-700/70 font-mono text-xs space-y-1.5 animate-in fade-in">
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                      <span>OR-TOOLS CP-SAT SCHEDULE:</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-900 text-emerald-200 border border-emerald-600 text-[10px]">
                        OPTIMAL
                      </span>
                    </div>
                    <div className="text-white text-[11px]">
                      Block: <strong className="text-emerald-300">{defect.scheduled_entry.block_id}</strong> ({defect.scheduled_entry.zone})
                    </div>
                    <div className="text-slate-300 text-[10px]">
                      Window: {defect.scheduled_entry.scheduled_start?.replace('T', ' ')} → {defect.scheduled_entry.scheduled_end?.split('T')[1]}
                    </div>
                    {defect.scheduled_entry.explanation && defect.scheduled_entry.explanation.length > 0 && (
                      <div className="text-[10px] text-emerald-300/80 italic border-t border-emerald-800/40 pt-1">
                        {defect.scheduled_entry.explanation[0]}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Official Jury Motto Banner */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/60 via-[#101c16] to-[#0c1410] border border-emerald-600/60 text-center space-y-1">
            <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest">
              RAILOPT AI PHILOSOPHY
            </div>
            <p className="text-xs md:text-sm text-slate-200 font-medium italic">
              &ldquo;RailOpt AI doesn&rsquo;t simply tell the railway that a problem exists. It identifies where the problem is, which track and asset are affected, which trains are at risk, who must respond, and how the network can recover.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
