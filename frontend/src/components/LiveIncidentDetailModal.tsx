import React, { useState } from 'react'
import {
  X, AlertTriangle, ShieldAlert, Siren, Crosshair, Radio,
  Compass, Train, CheckCircle2, Clock, MapPin, Layers, Send,
  RefreshCw, ChevronRight, Zap, Building2, Flame, HeartPulse,
  Activity, Users, Shield, ArrowRight, CornerDownRight
} from 'lucide-react'
import {
  api, LiveIncident, LiveIncidentScenario,
  IncidentAlertDispatchResult
} from '../lib/api'

interface LiveIncidentDetailModalProps {
  isOpen: boolean
  onClose: () => void
  incident: LiveIncident | null
  scenarios: LiveIncidentScenario[]
  onScenarioSelect: (scenarioId: string) => Promise<void>
  onLocationUpdate: (updatedIncident: LiveIncident) => void
}

export default function LiveIncidentDetailModal({
  isOpen,
  onClose,
  incident,
  scenarios,
  onScenarioSelect,
  onLocationUpdate,
}: LiveIncidentDetailModalProps) {
  const [dispatchResult, setDispatchResult] = useState<IncidentAlertDispatchResult | null>(null)
  const [dispatching, setDispatching] = useState(false)
  const [nudging, setNudging] = useState(false)
  const [activeTab, setActiveTab] = useState<'details' | 'sensors' | 'train' | 'departments' | 'dispatch'>('details')
  const [operatorNotes, setOperatorNotes] = useState('Immediate emergency precaution order; hold trailing movements.')
  const [switchingScenario, setSwitchingScenario] = useState<string | null>(null)

  if (!isOpen || !incident) return null

  const isCritical = incident.severity === 'CRITICAL'
  const isHigh = incident.severity === 'HIGH'

  async function handleDispatch() {
    if (!incident) return
    setDispatching(true)
    try {
      const res = await api.dispatchIncidentAlert(incident.id, operatorNotes)
      setDispatchResult(res)
      setActiveTab('dispatch')
    } catch (e) {
      console.error('Failed to dispatch simulated alert', e)
    } finally {
      setDispatching(false)
    }
  }

  async function handleNudgeGPS() {
    if (!incident) return
    setNudging(true)
    try {
      // Small simulated GNSS delta (~25 meters along track)
      const latDelta = (Math.random() - 0.5) * 0.0004
      const lonDelta = (Math.random() - 0.5) * 0.0004
      const newLat = incident.latitude + latDelta
      const newLon = incident.longitude + lonDelta
      const updated = await api.updateIncidentLocation(incident.id, newLat, newLon)
      onLocationUpdate(updated)
    } catch (e) {
      console.error('Failed to update GNSS location', e)
    } finally {
      setNudging(false)
    }
  }

  async function handleSelectScenario(scenarioId: string) {
    setSwitchingScenario(scenarioId)
    try {
      await onScenarioSelect(scenarioId)
      setDispatchResult(null)
    } catch (e) {
      console.error(e)
    } finally {
      setSwitchingScenario(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-[#0a110d] border-2 border-emerald-500/80 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col font-mono text-xs">
        
        {/* Modal Top Header */}
        <div className="bg-gradient-to-r from-red-950/70 via-[#101914] to-[#0c1410] px-5 py-4 border-b border-rail-line flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/80 flex items-center justify-center text-red-400">
              <Zap className="w-5 h-5 animate-pulse text-red-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-red-950 border border-red-500 text-red-300 text-[10px] font-bold animate-pulse">
                  ⚡ LIVE INCIDENT &amp; EXACT TRACK IDENTIFIER
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-400 text-[11px]">{incident.id}</span>
              </div>
              <h2 className="text-base sm:text-lg font-display font-bold text-white mt-0.5">
                {incident.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg font-bold text-xs border ${
              isCritical
                ? 'bg-red-950 text-red-300 border-red-600 animate-pulse'
                : isHigh
                ? 'bg-amber-950 text-amber-300 border-amber-600'
                : 'bg-sky-950 text-sky-300 border-sky-600'
            }`}>
              {incident.severity} SEVERITY
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Demo Scenario Switcher Ribbon */}
        <div className="bg-[#080d0a] border-b border-rail-line px-5 py-2.5 flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider shrink-0 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-emerald-400" /> Switch Demo Scenario:
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {scenarios.map((sc) => (
              <button
                key={sc.scenario_id}
                onClick={() => handleSelectScenario(sc.scenario_id)}
                disabled={switchingScenario !== null}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition flex items-center gap-1 ${
                  incident.scenario_id === sc.scenario_id
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'bg-black/60 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                {sc.title.split('—')[0].replace('Scenario', 'Scen.')}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#0e1612] border-b border-rail-line px-5 flex items-center gap-4 text-xs font-mono overflow-x-auto">
          <button
            onClick={() => setActiveTab('details')}
            className={`py-2.5 border-b-2 font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'details'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Exact Track &amp; Location (GIS)
          </button>
          <button
            onClick={() => setActiveTab('sensors')}
            className={`py-2.5 border-b-2 font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'sensors'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Sensor Fusion Telemetry ({incident.sensor_sources?.length || 1})
          </button>
          <button
            onClick={() => setActiveTab('train')}
            className={`py-2.5 border-b-2 font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'train'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Train className="w-3.5 h-3.5" />
            Approaching Train Radar ({incident.approaching_train?.distance_km} km)
          </button>
          <button
            onClick={() => setActiveTab('departments')}
            className={`py-2.5 border-b-2 font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'departments'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Response Routing Matrix ({incident.response_departments?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('dispatch')}
            className={`py-2.5 border-b-2 font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'dispatch'
                ? 'border-red-500 text-red-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Alert Dispatch Console {dispatchResult && '✓'}
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 bg-[#0a110d]">

          {/* TAB 1: EXACT TRACK & LOCATION */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              {/* Primary Dual-Grid Breakdown */}
              <div className="grid md:grid-cols-2 gap-4">
                
                {/* Left Card: Exact Track Identification */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-[#0e1713] to-[#070b09] border-2 border-emerald-500/60 space-y-3">
                  <div className="flex items-center justify-between border-b border-rail-line pb-2">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Crosshair className="w-4 h-4" /> EXACT TRACK IDENTIFICATION
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] font-bold border border-emerald-700">
                      CONF: {(incident.track_confidence * 100).toFixed(1)}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="p-3 rounded-lg bg-black/60 border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase">Assigned Railway Track:</div>
                      <div className="text-sm font-bold text-emerald-300 mt-0.5">
                        {incident.track_number}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Classification: <strong className="text-white">{incident.track_classification}</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Direction:</span>
                        <strong className="text-cyan-300">{incident.track_direction}</strong>
                      </div>
                      <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Railway Chainage:</span>
                        <strong className="text-emerald-400 text-xs">{incident.chainage_formatted}</strong>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800 space-y-1">
                      <div className="text-[10px] text-slate-400 uppercase">Track Asset at Location:</div>
                      <div className="text-white font-bold">{incident.nearest_asset}</div>
                      <div className="text-[10px] text-slate-400">Asset ID: {incident.nearest_asset_id}</div>
                    </div>
                  </div>
                </div>

                {/* Right Card: Geographic Coordinates & Station Context */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-[#0e1713] to-[#070b09] border-2 border-sky-500/50 space-y-3">
                  <div className="flex items-center justify-between border-b border-rail-line pb-2">
                    <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Radio className="w-4 h-4" /> GEOGRAPHIC GNSS TELEMETRY
                    </span>
                    <span className="px-2 py-0.5 rounded bg-sky-950 text-sky-300 text-[10px] font-bold border border-sky-700">
                      LOC CONF: {(incident.location_confidence * 100).toFixed(1)}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="p-3 rounded-lg bg-black/60 border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase">Exact GPS Position:</div>
                      <div className="text-xs font-bold text-white mt-0.5">
                        {incident.latitude.toFixed(6)}° N, {incident.longitude.toFixed(6)}° E
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                        <span>Centerline Offset: <strong>{incident.offset_meters.toFixed(1)} m</strong></span>
                        <span>Source: <strong className="text-slate-300">{incident.source}</strong></span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Railway Corridor:</span>
                        <strong className="text-white text-[10px] line-clamp-2">SWR SBC–HAS–MAQ</strong>
                      </div>
                      <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Nearest Station:</span>
                        <strong className="text-emerald-400 text-xs">{incident.nearest_station}</strong>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-black/40 border border-slate-800 space-y-1">
                      <div className="text-[10px] text-slate-400 uppercase">Corridor Section:</div>
                      <div className="text-white font-bold">{incident.section}</div>
                      <div className="text-[10px] text-slate-400">
                        Detected: {new Date(incident.detected_at).toLocaleTimeString()} • Status: <span className="text-red-400 font-bold">{incident.status}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description & Impact Summary */}
              <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-900/60 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-red-300">Incident Description &amp; Kinematic Hazard:</div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    {incident.description}
                  </p>
                </div>
              </div>

              {/* Live Location Nudge Interactive Feature */}
              <div className="p-4 rounded-xl bg-[#0d1612] border border-rail-line flex items-center justify-between flex-wrap gap-3">
                <div className="space-y-0.5">
                  <div className="font-bold text-white text-xs flex items-center gap-1.5">
                    <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${nudging ? 'animate-spin' : ''}`} />
                    Simulate Live Continuous Location Tracking (Moving Marker)
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Nudges the incident GPS location dynamically to verify map-matching &amp; real-time chainage projection without dashboard reload.
                  </p>
                </div>

                <button
                  onClick={handleNudgeGPS}
                  disabled={nudging}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs shadow-md transition flex items-center gap-1.5"
                >
                  <Compass className="w-4 h-4" />
                  {nudging ? 'Updating Position...' : 'Simulate GPS Nudge'}
                </button>
              </div>
            </div>
          )}

          {/* TAB: SENSOR FUSION & MULTI-MODAL AI TELEMETRY */}
          {activeTab === 'sensors' && (
            <div className="space-y-4">
              {/* Three-Tier Confidence Fusion Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#0e1913] to-[#070d09] border border-emerald-500/60 text-center space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                    Detection Confidence (AI)
                  </span>
                  <div className="text-xl font-bold text-emerald-400">
                    {((incident.detection_confidence || incident.confidence || 0.95) * 100).toFixed(1)}%
                  </div>
                  <div className="text-[9px] text-slate-400">Cross-Validated Consensus</div>
                </div>

                <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#0e1913] to-[#070d09] border border-sky-500/60 text-center space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                    Location Precision (GNSS/RTK)
                  </span>
                  <div className="text-xl font-bold text-sky-400">
                    {(incident.location_confidence * 100).toFixed(1)}%
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {incident.sensor_sources?.includes('RTK_GNSS') ? 'Carrier-Phase RTK (±1.2cm)' : 'Multi-Band GNSS (±2.8m)'}
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl bg-gradient-to-br from-[#0e1913] to-[#070d09] border text-center space-y-1 ${
                  incident.track_number.includes('UNCERTAIN') || incident.track_confidence < 0.75
                    ? 'border-amber-500/70'
                    : 'border-emerald-500/60'
                }`}>
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                    Track Certainty
                  </span>
                  <div className={`text-xl font-bold ${
                    incident.track_number.includes('UNCERTAIN') || incident.track_confidence < 0.75
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}>
                    {(incident.track_confidence * 100).toFixed(1)}%
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {incident.track_number.includes('UNCERTAIN') ? '⚠️ Identification Uncertain' : 'Geometry Matched'}
                  </div>
                </div>
              </div>

              {/* Fusion Consensus Rationale Banner */}
              <div className="p-3.5 rounded-xl bg-[#0e1713] border border-emerald-600/50 space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-bold text-white text-xs flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    Multi-Modal Sensor Cross-Correlation Rationale:
                  </span>
                  <span className="px-2 py-0.5 rounded bg-black/60 border border-slate-700 text-slate-300 text-[10px] font-mono">
                    {incident.mode || 'DEMO / SIMULATED'}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-300/90 leading-relaxed">
                  {incident.fusion_rationale || "Co-located multi-sensor telemetry cross-verified across visual, LiDAR, and acoustic modalities before triggering alert."}
                </p>
                <div className="pt-1.5 border-t border-slate-800 text-[10px] text-slate-400 flex items-center gap-2 flex-wrap">
                  <span>Contributing Sensors ({incident.sensor_sources?.length || 1}):</span>
                  {incident.sensor_sources?.map((s) => (
                    <span key={s} className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-emerald-300 font-bold text-[9px]">
                      {s.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>

              {/* Contributing Sensor Observations Breakdown */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-white uppercase tracking-wider flex items-center justify-between">
                  <span>Normalized Sensor Observations:</span>
                  <span className="text-[10px] text-slate-400">Real-Time Ingestion Buffer</span>
                </div>

                <div className="grid md:grid-cols-2 gap-2.5">
                  {incident.contributing_observations && incident.contributing_observations.length > 0 ? (
                    incident.contributing_observations.map((obs, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-black/50 border border-slate-800 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                          <span className="font-bold text-white flex items-center gap-1">
                            <Radio className="w-3.5 h-3.5 text-emerald-400" />
                            {obs.sensor_type.replace('_', ' ')}
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">
                            {(obs.confidence * 100).toFixed(0)}% Conf
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          ID: <strong className="text-slate-300">{obs.sensor_id}</strong> • Model: <span className="text-slate-300">{obs.hardware_model || 'Standard Sensor'}</span>
                        </div>
                        <div className="bg-[#0b120e] p-2 rounded border border-slate-900 font-mono text-[10px] space-y-0.5 max-h-24 overflow-y-auto">
                          {Object.entries(obs.data || {}).map(([k, v]) => (
                            <div key={k} className="flex justify-between text-slate-300">
                              <span className="text-slate-400">{k}:</span>
                              <strong className="text-emerald-300">{String(v)}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    incident.sensor_sources?.map((s, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-black/50 border border-slate-800 space-y-1 text-xs">
                        <div className="font-bold text-white flex items-center justify-between">
                          <span>{s.replace('_', ' ')}</span>
                          <span className="text-emerald-400 font-bold">ACTIVE</span>
                        </div>
                        <div className="text-[10px] text-slate-400">Normalized sensor telemetry ingested through sensor fusion engine.</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Hardware Integration Ready Specification Box */}
              <div className="p-3.5 rounded-xl bg-[#080d0a] border border-slate-800 space-y-1.5 text-[10px]">
                <div className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-sky-400" /> Real-World Hardware Interface Integration Ready:
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-slate-400">
                  <div>• <strong>Optical/Thermal Cameras:</strong> RTSP / GigE Vision / WebRTC streams</div>
                  <div>• <strong>GNSS / RTK:</strong> NMEA 0183 ($GPGGA) / RTCM 3.3 / NTRIP Caster</div>
                  <div>• <strong>IoT Geotechnical:</strong> MQTT / Modbus TCP / 4-20mA HART</div>
                  <div>• <strong>LiDAR &amp; IMU:</strong> ROS2 PointCloud2 / CAN Bus / ZeroMQ UDP</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: APPROACHING TRAIN RADAR */}
          {activeTab === 'train' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0d1612] border border-rail-line space-y-4">
                <div className="flex items-center justify-between border-b border-rail-line pb-2.5">
                  <div className="flex items-center gap-2">
                    <Train className="w-5 h-5 text-amber-400" />
                    <div>
                      <span className="text-xs font-bold text-white">{incident.approaching_train?.train_name}</span>
                      <div className="text-[10px] text-slate-400">Directly approaching active incident footprint</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-red-950 text-red-300 border border-red-700 text-xs font-bold animate-pulse">
                    {incident.approaching_train?.risk_level} CONFLICT
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-black/50 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Distance to Impact</span>
                    <strong className="text-sm text-white">{incident.approaching_train?.distance_km} km</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-black/50 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Estimated Time to Arrive</span>
                    <strong className="text-sm text-amber-400">{incident.approaching_train?.eta_min} min</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-black/50 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Train Current Speed</span>
                    <strong className="text-sm text-emerald-400">{incident.approaching_train?.current_speed_kmh} km/h</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-black/50 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Braking Distance Req.</span>
                    <strong className="text-sm text-sky-400">820 m</strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-900/60 space-y-1">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Siren className="w-4 h-4" /> Recommended Locomotive Pilot &amp; Controller Action:
                  </div>
                  <p className="text-[11px] text-slate-200">
                    {incident.approaching_train?.recommended_driver_action}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AUTOMATED RESPONSE DEPARTMENT ROUTING */}
          {activeTab === 'departments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Auto-routed rescue matrix based on incident category &amp; railway division:</span>
                <span className="text-emerald-400 font-bold">{incident.response_departments.length} Agencies Alerted</span>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                {incident.response_departments.map((dep, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[#0d1612] border border-rail-line space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-emerald-400" />
                        {dep.department}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        dep.priority === 'CRITICAL'
                          ? 'bg-red-950 text-red-300 border border-red-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {dep.priority}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300">
                      {dep.action}
                    </p>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Contact: <strong className="text-slate-200">{dep.contact}</strong></span>
                      <span>SLA: <strong className="text-emerald-400">{dep.sla_minutes} min</strong></span>
                      <span className="text-emerald-400 font-bold">✓ {dep.simulated_status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ALERT DISPATCH CONSOLE */}
          {activeTab === 'dispatch' && (
            <div className="space-y-4">
              {/* Notice Banner */}
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>
                    <strong>DEMO / SIMULATED ALERT MODE:</strong> Alerts are delivered via internal simulated network webhooks. No unauthorized external radio dispatches are made.
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-black/60 border border-amber-500 text-[10px] font-mono font-bold">
                  SIMULATION ONLY
                </span>
              </div>

              {/* Operator Notes Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 uppercase font-bold">
                  Operator Caution Order &amp; Dispatch Instructions:
                </label>
                <input
                  type="text"
                  value={operatorNotes}
                  onChange={(e) => setOperatorNotes(e.target.value)}
                  className="w-full bg-black/60 border border-rail-line rounded-xl px-3 py-2 text-white text-xs font-mono"
                  placeholder="Enter specific controller notes..."
                />
              </div>

              {/* Dispatch Action Button */}
              <button
                onClick={handleDispatch}
                disabled={dispatching}
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold font-mono text-xs shadow-lg transition flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {dispatching ? 'Broadcasting Multi-Agency Alerts...' : 'DISPATCH SIMULATED EMERGENCY ALERT TO ALL ROUTED DEPARTMENTS'}
              </button>

              {/* Dispatch Result Card */}
              {dispatchResult && (
                <div className="p-4 rounded-xl bg-[#09100c] border-2 border-emerald-500/70 space-y-3 mt-4">
                  <div className="flex items-center justify-between border-b border-rail-line pb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-white">DISPATCH CONFIRMATION RECEIPT</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] font-bold border border-emerald-600">
                      {dispatchResult.alert_mode}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] text-slate-300">
                    <div>Incident: <strong className="text-white">{dispatchResult.incident_id}</strong></div>
                    <div>Location: <strong className="text-white">{dispatchResult.exact_location}</strong></div>
                    <div>Track: <strong className="text-emerald-400">{dispatchResult.exact_track}</strong></div>
                    <div>Time: <strong className="text-slate-300">{dispatchResult.dispatched_at}</strong></div>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Agency Delivery Receipts:</div>
                    <div className="space-y-1 max-h-48 overflow-y-auto">
                      {dispatchResult.dispatches.map((d, i) => (
                        <div key={i} className="p-2 rounded bg-black/40 border border-slate-800 flex items-center justify-between text-[10px]">
                          <div>
                            <strong className="text-white">{d.target}</strong>
                            <span className="text-slate-400 ml-1.5">({d.agency})</span>
                            <div className="text-slate-400 text-[9px]">{d.action_ordered}</div>
                          </div>
                          <span className="text-emerald-400 font-bold shrink-0 ml-2">✓ {d.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Bottom Footer */}
        <div className="bg-[#080d0a] border-t border-rail-line px-5 py-3 flex items-center justify-between flex-wrap gap-2 text-[10px] text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>Map Marker Blinking on: <strong>{incident.track_number}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== 'dispatch' && (
              <button
                onClick={() => setActiveTab('dispatch')}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition flex items-center gap-1.5"
              >
                <Send className="w-3 h-3" />
                Dispatch Alert
              </button>
            )}
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
