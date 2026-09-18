import { useState, useEffect } from 'react'
import {
  Scan, Crosshair, AlertTriangle, ShieldCheck, ShieldAlert,
  Compass, Train, CheckCircle2, Clock, MapPin, Layers, Radio,
  Wrench, RefreshCw, ChevronRight, Play, Sparkles, Siren, Zap,
  Activity, Eye, Camera, ArrowRight, Sliders, Send
} from 'lucide-react'
import {
  api, SimulateInspectionResponse, TrackDefect,
  LocalizationResult, AffectedTrainRisk,
  LiveIncident, LiveIncidentScenario, MultiTrackGeometry
} from '../lib/api'
import TrackDefectMap from '../components/TrackDefectMap'
import AITrackInspectionModal from '../components/AITrackInspectionModal'
import LiveIncidentDetailModal from '../components/LiveIncidentDetailModal'

export default function TrackInspection() {
  const [defects, setDefects] = useState<TrackDefect[]>([])
  const [selectedDefect, setSelectedDefect] = useState<TrackDefect | null>(null)
  const [corridorWaypoints, setCorridorWaypoints] = useState<any[]>([])
  const [trainsAtRisk, setTrainsAtRisk] = useState<AffectedTrainRisk[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  // Live Incident & Multi-Track State
  const [liveIncident, setLiveIncident] = useState<LiveIncident | null>(null)
  const [multiTracks, setMultiTracks] = useState<MultiTrackGeometry | null>(null)
  const [incidentScenarios, setIncidentScenarios] = useState<LiveIncidentScenario[]>([])
  const [liveIncidentModalOpen, setLiveIncidentModalOpen] = useState(false)
  const [switchingLiveScenario, setSwitchingLiveScenario] = useState<string | null>(null)

  // Custom GPS inspector inputs
  const [customLat, setCustomLat] = useState('12.8755')
  const [customLon, setCustomLon] = useState('75.6690')
  const [customInspecting, setCustomInspecting] = useState(false)
  const [scheduledEntry, setScheduledEntry] = useState<any>(null)
  const [schedulingDefect, setSchedulingDefect] = useState<boolean>(false)

  async function loadData() {
    setLoading(true)
    try {
      const [defectList, geo, liveInc, mt, sc, sensorMeta] = await Promise.all([
        api.getTrackDefects(),
        api.getCorridorGeometry().catch(() => ({ waypoints: [] })),
        api.getLiveIncident().catch(() => null),
        api.getMultiTrackGeometry().catch(() => null),
        api.getIncidentScenarios().catch(() => ({ scenarios: [], incident_types: [] })),
        api.getSensorIncidentTypes().catch(() => null),
      ])
      setDefects(defectList)
      setCorridorWaypoints(geo.waypoints || [])
      if (liveInc) setLiveIncident(liveInc)
      if (mt) setMultiTracks(mt)
      if (sensorMeta?.scenarios && sensorMeta.scenarios.length > 0) {
        setIncidentScenarios(sensorMeta.scenarios as any)
      } else if (sc?.scenarios) {
        setIncidentScenarios(sc.scenarios)
      }

      if (defectList.length > 0) {
        setSelectedDefect(defectList[0])
        if (defectList[0].scheduled_entry) {
          setScheduledEntry(defectList[0].scheduled_entry)
        } else {
          setScheduledEntry(null)
        }
        const trains = await api.getTrackDefectAffectedTrains(defectList[0].id).catch(() => [])
        setTrainsAtRisk(trains)
      }
    } catch (e) {
      console.error('Failed to load track inspection data', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleSelectLiveScenario(scenarioId: string) {
    setSwitchingLiveScenario(scenarioId)
    try {
      let updated: LiveIncident
      try {
        updated = await api.simulateSensorFusionScenario(scenarioId)
      } catch {
        updated = await api.simulateLiveIncident({ scenario_id: scenarioId })
      }
      setLiveIncident(updated)
      showMessage(`⚡ Multi-Sensor Incident activated: ${updated.title} on ${updated.track_number}`)
    } catch (e: any) {
      showMessage(`Error switching scenario: ${e.message}`)
    } finally {
      setSwitchingLiveScenario(null)
    }
  }

  async function selectDefect(d: TrackDefect) {
    setSelectedDefect(d)
    try {
      const fullDefect = await api.getTrackDefect(d.id).catch(() => null)
      if (fullDefect?.scheduled_entry) {
        setScheduledEntry(fullDefect.scheduled_entry)
      } else if (d.scheduled_entry) {
        setScheduledEntry(d.scheduled_entry)
      } else {
        setScheduledEntry(null)
      }
      const trains = await api.getTrackDefectAffectedTrains(d.id).catch(() => [])
      setTrainsAtRisk(trains)
    } catch (e) {
      console.error(e)
    }
  }

  function showMessage(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 5000)
  }

  async function handleFeedToMaintenance(defectId: string) {
    setSchedulingDefect(true)
    try {
      const res = await api.feedDefectToMaintenance(defectId)
      if (res.scheduled_entry) {
        setScheduledEntry(res.scheduled_entry)
      }
      showMessage(`✓ ${res.message}`)
      await loadData()
      if (selectedDefect && selectedDefect.id === defectId) {
        setSelectedDefect((prev) => (prev ? { ...prev, status: 'SCHEDULED' } : null))
      }
    } catch (e: any) {
      showMessage(`Error queueing maintenance: ${e.message}`)
    } finally {
      setSchedulingDefect(false)
    }
  }

  async function handleTriggerEmergency(defectId: string) {
    try {
      const res = await api.triggerDefectEmergency(defectId)
      showMessage(`🛑 ${res.message}`)
      loadData()
    } catch (e: any) {
      showMessage(`Error engaging emergency: ${e.message}`)
    }
  }

  async function handleCustomCoordinateInspect() {
    const lat = parseFloat(customLat)
    const lon = parseFloat(customLon)
    if (isNaN(lat) || isNaN(lon)) {
      showMessage('Please enter valid numeric coordinates')
      return
    }
    setCustomInspecting(true)
    try {
      const res = await api.simulateTrackInspection({
        scenario_id: 'ghat_rail_fracture',
        latitude: lat,
        longitude: lon,
        source: 'User Field Coordinate Inspection',
      })
      showMessage(`✓ Localized to ${res.localization.railway_mapped_location.section} (${res.localization.railway_mapped_location.chainage_formatted})`)
      await loadData()
      setSelectedDefect(res.defect)
    } catch (e: any) {
      showMessage(`Localization error: ${e.message}`)
    } finally {
      setCustomInspecting(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Action Toast */}
      {actionNotice && (
        <div className="fixed top-20 right-8 z-50 bg-[#12241a] border-2 border-emerald-500 text-emerald-300 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="rail-panel p-5 border-l-4 border-l-emerald-500 bg-gradient-to-r from-emerald-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wide">
              <Crosshair className="w-4 h-4" />
              INTELLIGENT RAILWAY SURVEILLANCE &amp; GEO-SPATIAL LOCALIZATION
            </div>
            <h2 className="text-2xl font-display font-700 text-white mt-1">
              AI Track Defect Detection &amp; Geo-Spatial Localization Module
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              Automatic defect classification, GNSS-to-railway track mapping, chainage projection, and real-time conflict shielding.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setLiveIncidentModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-mono font-bold text-xs shadow-lg flex items-center gap-2 transition"
            >
              <Zap className="w-4 h-4 animate-pulse" />
              LIVE INCIDENT RADAR
            </button>
            <button
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-mono font-bold text-xs shadow-lg flex items-center gap-2 transition"
            >
              <AlertTriangle className="w-4 h-4 animate-bounce" />
              SIMULATE DEFECT (JURY DEMO)
            </button>
            <button
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-bold text-xs shadow-lg flex items-center gap-2 transition"
            >
              <Scan className="w-4 h-4" />
              AI TRACK INSPECTION
            </button>
          </div>
        </div>

        {/* Quick Corridor Status Banner */}
        <div className="mt-4 pt-3 border-t border-rail-line flex items-center justify-between flex-wrap gap-3 text-xs font-mono text-rail-muted">
          <div className="flex items-center gap-3">
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> SWR MYSURU &amp; BENGALURU DIVISIONS
            </span>
            <span>• 355 km Corridors Active</span>
            <span>• 57 Ghat Tunnels Monitored</span>
          </div>
          <div className="text-slate-400">
            Linear Referencing: <strong className="text-white">KM 0.000 (SBC) ➔ KM 355.000 (MAQ)</strong>
          </div>
        </div>
      </div>

      {/* LIVE INCIDENT & EXACT TRACK GEO-LOCATION RADAR BANNER */}
      <div className="rail-panel p-4 border-2 border-red-500/70 bg-gradient-to-r from-red-950/40 via-[#121914] to-[#0d1612] space-y-3 shadow-xl">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-red-500 animate-ping absolute" />
              <div className="w-3 h-3 rounded-full bg-red-600 border border-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-red-400 uppercase tracking-wider">
                <span>⚡ MULTI-SENSOR AI INCIDENT DETECTION &amp; SENSOR FUSION</span>
                <span className="text-slate-500">•</span>
                <span className="text-emerald-400">EXACT MULTI-TRACK MAPPING</span>
                <span className="text-slate-500">•</span>
                <span className="text-amber-300 font-normal">DEMO SENSOR MODE</span>
              </div>
              <div className="text-sm sm:text-base font-bold text-white flex items-center gap-2 flex-wrap mt-0.5">
                <span>{liveIncident?.title || 'Fused Multi-Sensor Incident Detection'}</span>
                {liveIncident && (
                  <span className="px-2 py-0.5 rounded bg-red-950 border border-red-600 text-red-300 text-[10px] font-bold">
                    {liveIncident.severity}
                  </span>
                )}
                {liveIncident?.sensor_sources && (
                  <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-emerald-300 text-[10px] font-bold">
                    {liveIncident.sensor_sources.length} SENSORS FUSED
                  </span>
                )}
              </div>
              {/* Sensor Health Telemetry Chips */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[9px] font-mono text-slate-400">
                <span className="text-emerald-400 font-bold">Sensors Ingested:</span>
                <span className="px-1.5 py-0.5 rounded bg-black/60 border border-emerald-800 text-emerald-300">Camera (4K/Thermal)</span>
                <span className="px-1.5 py-0.5 rounded bg-black/60 border border-emerald-800 text-emerald-300">LiDAR (64-Beam)</span>
                <span className="px-1.5 py-0.5 rounded bg-black/60 border border-sky-800 text-sky-300">RTK GNSS (±1.2cm)</span>
                <span className="px-1.5 py-0.5 rounded bg-black/60 border border-emerald-800 text-emerald-300">PAUT / GPR</span>
                <span className="px-1.5 py-0.5 rounded bg-black/60 border border-emerald-800 text-emerald-300">IoT (Vib / Tilt / Water)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {liveIncident && (
              <div className="px-3 py-1.5 rounded-lg bg-black/60 border border-slate-800 text-[11px] font-mono text-slate-300">
                Exact Track: <strong className={liveIncident.track_number.includes('UNCERTAIN') ? 'text-amber-300' : 'text-emerald-400'}>{liveIncident.track_number}</strong>
                <span className="mx-2 text-slate-600">|</span>
                Chainage: <strong className="text-emerald-400">{liveIncident.chainage_formatted}</strong>
              </div>
            )}
            <button
              onClick={() => setLiveIncidentModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-mono font-bold text-xs shadow-md transition flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              Inspect Sensor Fusion &amp; Telemetry
            </button>
          </div>
        </div>

        {/* 10 Multi-Sensor Simulation Scenarios Bar */}
        <div className="pt-2.5 border-t border-rail-line/80 flex items-center gap-2 overflow-x-auto text-[11px] font-mono">
          <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-emerald-400" /> Multi-Sensor Scenarios:
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {incidentScenarios.map((sc) => (
              <button
                key={sc.scenario_id}
                disabled={switchingLiveScenario !== null}
                onClick={() => handleSelectLiveScenario(sc.scenario_id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                  liveIncident?.scenario_id === sc.scenario_id
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'bg-black/50 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                {sc.title.split('—')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid: Map & Active Defect Detail */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column: Interactive Map */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rail-panel p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 text-white font-bold">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>ACTIVE DEFECT GIS DIGITAL TWIN &amp; ATTENTION ZONE</span>
              </div>
              {selectedDefect && (
                <span className="text-slate-400">
                  Inspecting: <strong className="text-emerald-400">{selectedDefect.id}</strong>
                </span>
              )}
            </div>

            <TrackDefectMap
              defect={selectedDefect}
              liveIncident={liveIncident}
              multiTracks={multiTracks}
              onIncidentClick={() => setLiveIncidentModalOpen(true)}
              affectedTrains={trainsAtRisk}
              corridorWaypoints={corridorWaypoints}
              height="460px"
              showSafetyBubble={true}
              interactive={true}
            />
          </div>

          {/* Trains at Risk Section */}
          <div className="rail-panel p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-rail-line pb-2 text-xs font-mono">
              <div className="flex items-center gap-2 text-white font-bold">
                <Train className="w-4 h-4 text-emerald-400" />
                <span>DYNAMIC TRAINS-AT-RISK CONFLICT RADAR</span>
              </div>
              <span className="text-slate-400">
                Corridor Section: <strong className="text-white">{selectedDefect?.section || 'Western Ghats'}</strong>
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {trainsAtRisk.map((t) => (
                <div
                  key={t.train_number}
                  className="p-3 rounded-xl bg-[#0a100d] border border-rail-line space-y-2 text-xs font-mono"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">🚆 {t.train_number} {t.train_name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.risk_level === 'CRITICAL' ? 'bg-red-950 text-red-300 border border-red-800' : (
                        t.risk_level === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-sky-950 text-sky-300 border border-sky-800'
                      )
                    }`}>
                      {t.risk_level}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-400">
                    <div>Distance: <strong className="text-white">{t.distance_km} km</strong></div>
                    <div>ETA: <strong className="text-white">{t.eta_minutes} min</strong></div>
                    <div className="col-span-2">Status: <strong className="text-emerald-400">{t.current_status}</strong></div>
                  </div>
                  <div className="text-[10px] text-red-300 bg-red-950/40 p-1.5 rounded border border-red-900/60">
                    Protocol: {t.action_required}
                  </div>
                </div>
              ))}
              {trainsAtRisk.length === 0 && (
                <div className="col-span-2 py-6 text-center text-xs font-mono text-slate-500">
                  Select a defect to inspect affected train telemetry.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Active Defect Telemetry & Localization Card */}
        <div className="space-y-4">
          {selectedDefect ? (
            <div className="rail-panel p-5 space-y-4 border-2 border-emerald-500/70">
              <div className="flex items-center justify-between border-b border-rail-line pb-3">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold tracking-widest">
                    SELECTED DEFECT
                  </span>
                  <h3 className="text-base font-display font-700 text-white mt-0.5">
                    {selectedDefect.defect_type}
                  </h3>
                </div>
                <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded border ${
                  selectedDefect.severity === 'CRITICAL'
                    ? 'bg-red-950 text-red-300 border-red-700 animate-pulse'
                    : 'bg-amber-950 text-amber-300 border-amber-700'
                }`}>
                  {selectedDefect.severity}
                </span>
              </div>

              {/* Dual Positioning Comparison */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase text-rail-muted font-bold tracking-wider">
                  Geo-Spatial Localization Coordinates:
                </div>

                <div className="p-3 rounded-lg bg-black/50 border border-slate-800 space-y-1 text-xs font-mono">
                  <div className="text-sky-400 font-bold text-[11px] flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" /> GPS Position
                  </div>
                  <div className="text-white">
                    {selectedDefect.latitude.toFixed(6)}° N, {selectedDefect.longitude.toFixed(6)}° E
                  </div>
                  <div className="text-[10px] text-slate-400">Sensor: {selectedDefect.source}</div>
                </div>

                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-700/60 space-y-1 text-xs font-mono">
                  <div className="text-emerald-400 font-bold text-[11px] flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5" /> Railway-Mapped Location
                  </div>
                  <div className="text-white font-bold">
                    {selectedDefect.section}
                  </div>
                  <div className="text-emerald-300">
                    Track: <strong>{selectedDefect.track_number}</strong>
                  </div>
                  <div className="text-emerald-400 font-bold text-sm">
                    KM {selectedDefect.chainage_km.toFixed(3)}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Nearest Station: <strong>{selectedDefect.nearest_station}</strong>
                  </div>
                  <div className="text-[10px] text-amber-300">
                    Nearest Asset: {selectedDefect.asset_type} ({selectedDefect.distance_to_asset_m.toFixed(0)}m)
                  </div>
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-rail-line text-xs font-mono">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Detection Confidence:</span>
                  <strong className="text-emerald-400">{(selectedDefect.confidence * 100).toFixed(1)}%</strong>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Resolution Status:</span>
                  <strong className={
                    selectedDefect.status === 'PROTECTED' ? 'text-red-400' : (
                      selectedDefect.status === 'SCHEDULED' ? 'text-emerald-400' : 'text-amber-400'
                    )
                  }>
                    {selectedDefect.status}
                  </strong>
                </div>

                <div className="space-y-2 pt-3">
                  {selectedDefect.severity === 'CRITICAL' && (
                    <button
                      disabled={selectedDefect.status === 'PROTECTED'}
                      onClick={() => handleTriggerEmergency(selectedDefect.id)}
                      className={`w-full py-2.5 px-3 rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-2 transition ${
                        selectedDefect.status === 'PROTECTED'
                          ? 'bg-red-950 text-red-300 border border-red-800 cursor-not-allowed'
                          : 'bg-red-600 hover:bg-red-500 text-white shadow-lg'
                      }`}
                    >
                      <Siren className="w-4 h-4" />
                      {selectedDefect.status === 'PROTECTED'
                        ? '✓ CORRIDOR PROTECTED'
                        : 'ENGAGE EMERGENCY SAFETY BUBBLE'}
                    </button>
                  )}

                  <button
                    disabled={schedulingDefect || selectedDefect.status === 'SCHEDULED'}
                    onClick={() => handleFeedToMaintenance(selectedDefect.id)}
                    className={`w-full py-2.5 px-3 rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-2 transition ${
                      selectedDefect.status === 'SCHEDULED'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg'
                    }`}
                  >
                    <Wrench className="w-4 h-4" />
                    {schedulingDefect
                      ? 'SOLVING WITH OR-TOOLS CP-SAT...'
                      : selectedDefect.status === 'SCHEDULED'
                      ? '✓ SCHEDULED IN CP-SAT'
                      : 'FEED TO MAINTENANCE BLOCK OPTIMIZER'}
                  </button>

                  {scheduledEntry && (
                    <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-700/70 font-mono text-xs space-y-1.5 animate-in fade-in">
                      <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                        <span>OR-TOOLS CP-SAT SCHEDULE:</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-900 text-emerald-200 border border-emerald-600 text-[10px]">
                          OPTIMAL
                        </span>
                      </div>
                      <div className="text-white text-[11px]">
                        Block: <strong className="text-emerald-300">{scheduledEntry.block_id}</strong> ({scheduledEntry.zone})
                      </div>
                      <div className="text-slate-300 text-[10px]">
                        Window: {scheduledEntry.scheduled_start?.replace('T', ' ')} → {scheduledEntry.scheduled_end?.split('T')[1]}
                      </div>
                      {scheduledEntry.explanation && scheduledEntry.explanation.length > 0 && (
                        <div className="text-[10px] text-emerald-300/80 italic border-t border-emerald-800/40 pt-1">
                          {scheduledEntry.explanation[0]}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rail-panel p-8 text-center text-slate-500 text-xs font-mono">
              Select or simulate a defect to view localization details.
            </div>
          )}

          {/* Custom Coordinate Inspector Widget */}
          <div className="rail-panel p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-white font-bold">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>CUSTOM GNSS COORDINATE INSPECTOR</span>
            </div>
            <p className="text-[11px] text-rail-muted">
              Input any coordinate along Karnataka rail corridors to project exact railway chainage and section.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">LATITUDE (°N)</label>
                <input
                  type="number"
                  step="0.0001"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  className="w-full bg-black/60 border border-rail-line rounded px-2 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">LONGITUDE (°E)</label>
                <input
                  type="number"
                  step="0.0001"
                  value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)}
                  className="w-full bg-black/60 border border-rail-line rounded px-2 py-1.5 text-white"
                />
              </div>
            </div>

            <button
              disabled={customInspecting}
              onClick={handleCustomCoordinateInspect}
              className="w-full py-2 rounded-xl bg-emerald-950 border border-emerald-700 hover:bg-emerald-900 text-emerald-300 font-mono font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Crosshair className="w-3.5 h-3.5" />
              {customInspecting ? 'Localizing Coordinate...' : 'Project onto Railway GIS'}
            </button>
          </div>
        </div>
      </div>

      {/* Historical Defect Ingestion Log */}
      <div className="rail-panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-rail-line flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-white">
            <Scan className="w-4 h-4 text-emerald-400" />
            <span>AI TRACK DEFECT INGESTION LOG (SQLite `track_defects`)</span>
          </div>
          <button
            onClick={loadData}
            className="text-xs font-mono text-emerald-400 hover:underline flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Log
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-left">
            <thead className="bg-[#0b120e] text-rail-muted uppercase text-[10px] border-b border-rail-line">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Defect Type</th>
                <th className="px-4 py-2.5">Severity</th>
                <th className="px-4 py-2.5">Corridor / Section</th>
                <th className="px-4 py-2.5">Track</th>
                <th className="px-4 py-2.5">Chainage</th>
                <th className="px-4 py-2.5">Confidence</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rail-line/60">
              {defects.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => selectDefect(d)}
                  className={`cursor-pointer transition hover:bg-white/[0.03] ${
                    selectedDefect?.id === d.id ? 'bg-emerald-950/30' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-bold text-emerald-400">{d.id}</td>
                  <td className="px-4 py-2.5 text-white font-bold">{d.defect_type}</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      d.severity === 'CRITICAL' ? 'bg-red-950 text-red-300 border border-red-800' : (
                        d.severity === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-sky-950 text-sky-300 border border-sky-800'
                      )
                    }`}>
                      {d.severity}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-300">{d.section}</td>
                  <td className="px-4 py-2.5 text-emerald-300">{d.track_number}</td>
                  <td className="px-4 py-2.5 text-white font-bold">KM {d.chainage_km.toFixed(3)}</td>
                  <td className="px-4 py-2.5 text-emerald-400">{(d.confidence * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                      d.status === 'PROTECTED' ? 'text-red-300 bg-red-950' : (
                        d.status === 'SCHEDULED' ? 'text-emerald-300 bg-emerald-950' : 'text-amber-300 bg-amber-950'
                      )
                    }`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        selectDefect(d)
                        setModalOpen(true)
                      }}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[10px]"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {defects.length === 0 && !loading && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No track defects recorded. Click &ldquo;SIMULATE DEFECT&rdquo; above to run inspection.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Jury Motto Banner */}
      <div className="rail-panel p-5 text-center space-y-1.5 bg-gradient-to-r from-emerald-950/40 via-[#101c16] to-[#0c1410] border-2 border-emerald-600/70">
        <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest">
          RAILOPT AI PHILOSOPHY
        </div>
        <p className="text-sm md:text-base text-white font-medium italic">
          &ldquo;RailOpt AI doesn&rsquo;t simply tell the railway that a problem exists. It identifies where the problem is, which track and asset are affected, which trains are at risk, who must respond, and how the network can recover.&rdquo;
        </p>
      </div>

      {/* Embedded Jury Demo Modal */}
      <AITrackInspectionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onFeedSuccess={(msg) => {
          showMessage(msg)
          loadData()
        }}
        onEmergencySuccess={(msg) => {
          showMessage(msg)
          loadData()
        }}
      />

      {/* Live Incident & Exact Track Detail Modal */}
      <LiveIncidentDetailModal
        isOpen={liveIncidentModalOpen}
        onClose={() => setLiveIncidentModalOpen(false)}
        incident={liveIncident}
        scenarios={incidentScenarios}
        onScenarioSelect={handleSelectLiveScenario}
        onLocationUpdate={(updated) => {
          setLiveIncident(updated)
          showMessage(`✓ Updated Live Location to: ${updated.chainage_formatted} (${updated.track_number})`)
        }}
      />
    </div>
  )
}
