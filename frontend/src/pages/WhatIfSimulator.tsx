import { useState, useEffect } from 'react'
import {
  Play, RefreshCw, AlertTriangle, ShieldCheck, ShieldAlert,
  Clock, Zap, Activity, ArrowRight, CheckCircle2, History,
  Info, BarChart2, Radio, MapPin, Sliders
} from 'lucide-react'
import { api, WhatIfResponse, RetrospectiveScenario, TrackBlockWhatIfResponse } from '../lib/api'

interface IncidentTypeOption {
  id: string
  name: string
  category: string
  defaultSeverity: string
  description: string
}

export default function WhatIfSimulator() {
  const [activeTab, setActiveTab] = useState<'interactive' | 'operational_closure' | 'retrospective'>('operational_closure')
  const [incidentTypes, setIncidentTypes] = useState<IncidentTypeOption[]>([])
  const [selectedType, setSelectedType] = useState('rockfall')
  const [selectedLocation, setSelectedLocation] = useState('KM 74.2 — Between Kadagaravalli & Yedakumari (1 in 50 Ghat)')
  const [timeHorizon, setTimeHorizon] = useState<number>(30)
  const [loading, setLoading] = useState(false)
  const [simulationResult, setSimulationResult] = useState<WhatIfResponse | null>(null)
  const [retrospective, setRetrospective] = useState<RetrospectiveScenario | null>(null)
  const [selectedRetroScenario, setSelectedRetroScenario] = useState<'shiradi_2018' | 'balasore_2023'>('shiradi_2018')
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  // Operational Track Block What-If States
  const [opZone, setOpZone] = useState('Platform Zone')
  const [opTrack, setOpTrack] = useState('PF-01')
  const [opDuration, setOpDuration] = useState<number>(60)
  const [opLoading, setOpLoading] = useState(false)
  const [opResult, setOpResult] = useState<TrackBlockWhatIfResponse | null>(null)

  useEffect(() => {
    loadIncidentTypes()
    loadRetrospective('shiradi_2018')
    runSimulation('rockfall', 30)
    runOperationalWhatIf('Platform Zone', 'PF-01', 60)
  }, [])

  async function runOperationalWhatIf(zone = opZone, track = opTrack, duration = opDuration) {
    setOpLoading(true)
    try {
      const res = await api.trackBlockWhatIf({
        zone,
        track_id: track,
        duration_minutes: duration,
      })
      setOpResult(res)
    } catch (e) {
      console.error('Operational What-If failed', e)
    } finally {
      setOpLoading(false)
    }
  }

  async function loadIncidentTypes() {
    try {
      const types = await api.emergencyTypes()
      setIncidentTypes(types)
    } catch (e) {
      console.error('Failed to load incident types', e)
    }
  }

  async function loadRetrospective(scenarioId: 'shiradi_2018' | 'balasore_2023' = selectedRetroScenario) {
    try {
      const data = await api.retrospectiveSimulation(scenarioId)
      setRetrospective(data)
      setSelectedRetroScenario(scenarioId)
    } catch (e) {
      console.error('Failed to load retrospective simulation', e)
    }
  }

  async function runSimulation(typeId = selectedType, horizon = timeHorizon) {
    setLoading(true)
    try {
      // Map type to available backend scenario
      let scenarioId = 'rockfall'
      if (typeId.includes('loco') || typeId.includes('immobil')) scenarioId = 'engine_failure'
      else if (typeId.includes('ohe') || typeId.includes('traction')) scenarioId = 'ohe_trip'
      else if (typeId.includes('derail') || typeId.includes('obstruction') || typeId.includes('landslide')) scenarioId = 'derailment_hazard'
      
      const res = await api.emergencySimulate(scenarioId, horizon)
      setSimulationResult(res)
    } catch (e) {
      console.error('Simulation failed', e)
    } finally {
      setLoading(false)
    }
  }

  const presetScenarios = [
    {
      id: 'rockfall',
      label: 'Cutting Rockfall at KM 74/2',
      location: 'KM 74.2 — Kadagaravalli–Yedakumari Ghat',
      severity: 'CRITICAL',
    },
    {
      id: 'locomotive_failure',
      label: 'Downhill Banker Loco Failure (1 in 50)',
      location: 'KM 68.4 — Sakleshpur–Donigal Section',
      severity: 'HIGH',
    },
    {
      id: 'ohe_failure',
      label: '25 kV OHE Catenary Snap',
      location: 'KM 234.0 — Sakleshpur TSS Feeder Sector',
      severity: 'HIGH',
    },
    {
      id: 'landslide',
      label: 'Monsoon Embankment Slip (Bridge 92)',
      location: 'KM 79.5 — Gundya River Gorge Approach',
      severity: 'CRITICAL',
    },
    {
      id: 'wildlife_obstruction',
      label: 'Wild Elephant Herd Crossing',
      location: 'KM 94.0 — Subrahmanya Forest Corridor',
      severity: 'HIGH',
    },
  ]

  const categories = ['ALL', ...Array.from(new Set(incidentTypes.map(t => t.category)))]

  const filteredTypes = selectedCategory === 'ALL'
    ? incidentTypes
    : incidentTypes.filter(t => t.category === selectedCategory)

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-sky-500 bg-gradient-to-r from-sky-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🧪</span>
              <h1 className="text-xl font-bold text-slate-100">What-If Emergency & Cascading Impact Simulator</h1>
              <span className="text-xs bg-sky-900/60 text-sky-300 border border-sky-600 px-2 py-0.5 rounded font-mono">
                CP-SAT PREDICTIVE PROJECTION
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Simulate operational impact, secondary risk prevention, and compare traditional Manual Phone SOP vs RailOpt AI automated containment.
            </p>
          </div>
          {/* Tab buttons */}
          <div className="flex items-center bg-slate-900/80 p-1 rounded-lg border border-slate-700 text-xs font-medium gap-1 flex-wrap">
            <button
              onClick={() => setActiveTab('operational_closure')}
              className={`px-3 py-1.5 rounded transition flex items-center gap-1.5 ${
                activeTab === 'operational_closure'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Operational Track Block
            </button>
            <button
              onClick={() => setActiveTab('interactive')}
              className={`px-3 py-1.5 rounded transition flex items-center gap-1.5 ${
                activeTab === 'interactive'
                  ? 'bg-sky-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Emergency Scenario Lab
            </button>
            <button
              onClick={() => setActiveTab('retrospective')}
              className={`px-3 py-1.5 rounded transition flex items-center gap-1.5 ${
                activeTab === 'retrospective'
                  ? 'bg-amber-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Retrospective Case Studies
            </button>
          </div>
        </div>
      </div>

      {/* Decision Support Advisory Notice */}
      <div className="bg-slate-900/80 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-200/90 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300">DEMO DECISION-SUPPORT ADVISORY: </span>
          All comparative metrics and safety bubble lockouts are generated as predictive simulations for railway controllers and dispatchers. 
          RailOpt AI provides decision recommendations requiring authorized human operational verification.
        </div>
      </div>

      {activeTab === 'operational_closure' ? (
        <div className="space-y-6">
          {/* Operational Block Parameter Controls */}
          <div className="rail-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Track Block Possession Parameter Configuration
              </h2>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                “What happens if this track is blocked for N minutes?”
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-mono">CORRIDOR ZONE</label>
                <select
                  value={opZone}
                  onChange={(e) => setOpZone(e.target.value)}
                  className="w-full bg-[#131e19] border border-rail-line rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                >
                  <option value="Platform Zone">Platform Zone (SBC)</option>
                  <option value="Hassan Approach">Hassan Approach (HAS)</option>
                  <option value="Ghat Section">Western Ghats (SKLR–SBHR 1:50)</option>
                  <option value="Yard & Shunting">Yard & Shunting Lines</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1 font-mono">TRACK IDENTIFIER</label>
                <select
                  value={opTrack}
                  onChange={(e) => setOpTrack(e.target.value)}
                  className="w-full bg-[#131e19] border border-rail-line rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                >
                  <option value="PF-01">PF-01 (Mainline Express Platform)</option>
                  <option value="PF-02">PF-02 (Down Passenger Berth)</option>
                  <option value="PF-05">PF-05 (Island Platform Berth)</option>
                  <option value="T-GHAT-MAIN">T-GHAT-MAIN (1 in 50 Single Track)</option>
                  <option value="HAS-MAIN-UP">HAS-MAIN-UP (Hassan Up Main)</option>
                  <option value="HAS-MAIN-DN">HAS-MAIN-DN (Hassan Down Main)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1 font-mono">POSSESSION DURATION</label>
                <select
                  value={opDuration}
                  onChange={(e) => setOpDuration(Number(e.target.value))}
                  className="w-full bg-[#131e19] border border-rail-line rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                >
                  <option value={30}>30 Minutes (Rapid Inspection / Patch)</option>
                  <option value={60}>60 Minutes (Standard Tamping Window)</option>
                  <option value={90}>90 Minutes (Major Point / OHE Overhaul)</option>
                  <option value={120}>120 Minutes (Coordinated Multi-Dept Possession)</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={() => runOperationalWhatIf()}
                  disabled={opLoading}
                  className="w-full py-2 px-4 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2 transition shadow-md"
                >
                  {opLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  Calculate Impact
                </button>
              </div>
            </div>
          </div>

          {/* Results Display */}
          {opResult && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="rail-panel p-4 border border-rail-line">
                  <span className="text-[11px] font-mono text-slate-400">OPERATIONAL IMPACT</span>
                  <div className={`text-xl font-bold mt-1 ${
                    opResult.impact_level === 'HIGH' ? 'text-red-400' : opResult.impact_level === 'MODERATE' ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    {opResult.impact_level}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Based on 20-min buffer conflict score</p>
                </div>

                <div className="rail-panel p-4 border border-rail-line">
                  <span className="text-[11px] font-mono text-slate-400">CUMULATIVE DELAY</span>
                  <div className="text-xl font-bold text-amber-400 mt-1">
                    {opResult.total_estimated_delay_min} <span className="text-xs text-slate-400">mins</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Sum of train holding & regulation</p>
                </div>

                <div className="rail-panel p-4 border border-rail-line">
                  <span className="text-[11px] font-mono text-slate-400">AFFECTED TRAIN MOVEMENTS</span>
                  <div className="text-xl font-bold text-sky-400 mt-1">
                    {opResult.affected_trains_count} <span className="text-xs text-slate-400">trains</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">Scheduled services during window</p>
                </div>

                <div className="rail-panel p-4 border border-rail-line">
                  <span className="text-[11px] font-mono text-slate-400">MAINTENANCE OPPORTUNITY</span>
                  <div className="text-xl font-bold text-emerald-400 mt-1">
                    {opResult.maintenance_benefit.eligible_tasks_count} <span className="text-xs text-slate-400">tasks</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {opResult.maintenance_benefit.total_duration_utilized_min}/{opResult.requested_duration_min} min ({opResult.maintenance_benefit.utilization_pct}%)
                  </p>
                </div>
              </div>

              {/* AI Recommendation Summary */}
              <div className="p-4 rounded-lg border border-emerald-500/40 bg-emerald-950/20 text-xs text-emerald-200 space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  AI DECISION RECOMMENDATION:
                </div>
                <p className="leading-relaxed">{opResult.ai_recommendation}</p>
                <p className="text-[10px] text-slate-400 italic pt-1">{opResult.disclaimer}</p>
              </div>

              {/* Affected Trains Table */}
              <div className="rail-panel p-5 space-y-3">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 font-mono">
                  <Activity className="w-4 h-4 text-sky-400" />
                  Affected Train Movements & Recommended Sequencing
                </h3>

                {opResult.affected_trains.length === 0 ? (
                  <p className="text-xs text-emerald-400 py-3 font-mono">
                    ✓ Zero trains intersect this {opResult.requested_duration_min}-minute block window. Free corridor passage.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-rail-line text-slate-400 font-mono text-[11px]">
                          <th className="py-2 px-3">Train No. & Name</th>
                          <th className="py-2 px-3">Type</th>
                          <th className="py-2 px-3">Sched. Time</th>
                          <th className="py-2 px-3">Priority</th>
                          <th className="py-2 px-3">Predicted Delay</th>
                          <th className="py-2 px-3">Conflict Severity</th>
                          <th className="py-2 px-3">Sequencing Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {opResult.affected_trains.map((t) => (
                          <tr key={t.train_id} className="border-b border-white/[0.04] hover:bg-white/[0.02]">
                            <td className="py-2 px-3 font-mono font-bold text-white">
                              {t.train_id} <span className="font-normal text-slate-300">{t.train_name}</span>
                            </td>
                            <td className="py-2 px-3 text-slate-400">{t.train_type}</td>
                            <td className="py-2 px-3 font-mono text-slate-300">
                              {t.scheduled_arrival} – {t.scheduled_departure}
                            </td>
                            <td className="py-2 px-3 font-mono text-amber-400">{t.priority}/5</td>
                            <td className="py-2 px-3 font-mono text-red-400 font-bold">+{t.estimated_delay_minutes} min</td>
                            <td className="py-2 px-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                                t.conflict_severity === 'HIGH' ? 'bg-red-950 text-red-300 border border-red-700' : 'bg-amber-950 text-amber-300 border border-amber-700'
                              }`}>
                                {t.conflict_severity}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono text-emerald-300">{t.recommended_action}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Opportunistic Maintenance Tasks */}
              <div className="rail-panel p-5 space-y-3">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 font-mono">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  Opportunistic Maintenance Tasks Accommodated
                </h3>

                {opResult.maintenance_benefit.tasks.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 font-mono">
                    No pending tasks fit within this window for {opResult.zone}.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-rail-line text-slate-400 font-mono text-[11px]">
                          <th className="py-2 px-3">Task ID</th>
                          <th className="py-2 px-3">Asset ID</th>
                          <th className="py-2 px-3">Department</th>
                          <th className="py-2 px-3">Task Type</th>
                          <th className="py-2 px-3">Duration</th>
                          <th className="py-2 px-3">Priority Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {opResult.maintenance_benefit.tasks.map((task) => (
                          <tr key={task.task_id} className="border-b border-white/[0.04]">
                            <td className="py-2 px-3 font-mono text-emerald-400 font-bold">{task.task_id}</td>
                            <td className="py-2 px-3 font-mono text-slate-300">{task.asset_id}</td>
                            <td className="py-2 px-3 text-slate-400">{task.department}</td>
                            <td className="py-2 px-3 text-slate-300">{task.task_type}</td>
                            <td className="py-2 px-3 font-mono text-slate-300">{task.required_duration} min</td>
                            <td className="py-2 px-3 font-mono text-emerald-400 font-bold">{task.priority_score}/100</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Alternative Windows */}
              <div className="rail-panel p-5 space-y-3">
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 font-mono">
                  <Sliders className="w-4 h-4 text-purple-400" />
                  Alternative Feasible Windows in {opResult.zone}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  {opResult.alternative_windows.map((w, idx) => (
                    <div key={w.block_id} className="p-3.5 rounded bg-[#131e19] border border-rail-line space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-emerald-400">{w.block_id}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          Rank #{idx + 1}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 font-mono">
                        {w.date} · {w.start_time}–{w.end_time} ({w.duration} min)
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-rail-line">
                        <span className="text-slate-400">Conflicts: {w.train_conflicts}</span>
                        <span className="font-mono text-emerald-400 font-bold">{w.feasibility_score}% Feasible</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'interactive' ? (
        <div className="space-y-6">
          {/* Scenario Configuration Controls */}
          <div className="rail-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-400" />
                Scenario Parameter Configuration
              </h2>
              <span className="text-xs text-slate-400">18 Indian Railways Incident Types Supported</span>
            </div>

            {/* Quick Presets */}
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider font-semibold block mb-2">
                Quick Ghat Presets:
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-2">
                {presetScenarios.map(p => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelectedType(p.id)
                      setSelectedLocation(p.location)
                      runSimulation(p.id, timeHorizon)
                    }}
                    className={`text-left p-2.5 rounded-lg border text-xs transition ${
                      selectedType === p.id
                        ? 'bg-sky-950/40 border-sky-500 text-sky-200 font-semibold'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                        p.severity === 'CRITICAL' ? 'bg-red-950/60 text-red-400 border border-red-800' : 'bg-amber-950/60 text-amber-400 border border-amber-800'
                      }`}>
                        {p.severity}
                      </span>
                    </div>
                    <div className="font-medium text-slate-200 truncate">{p.label}</div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{p.location}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter & Incident Type Dropdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider font-semibold block mb-1.5">
                  Category Filter
                </label>
                <select
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:border-sky-500 focus:outline-none"
                >
                  {categories.map(c => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider font-semibold block mb-1.5">
                  Emergency Incident Type ({filteredTypes.length} Available)
                </label>
                <select
                  value={selectedType}
                  onChange={e => setSelectedType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:border-sky-500 focus:outline-none"
                >
                  {filteredTypes.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.defaultSeverity}] {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider font-semibold block mb-1.5">
                  Incident Location along SWR Corridor
                </label>
                <select
                  value={selectedLocation}
                  onChange={e => setSelectedLocation(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:border-sky-500 focus:outline-none"
                >
                  <option value="KM 74.2 — Between Kadagaravalli & Yedakumari (1 in 50 Ghat)">
                    KM 74.2 — Kadagaravalli–Yedakumari Ghat (Cutting C74)
                  </option>
                  <option value="KM 68.4 — Sakleshpur to Donigal Ghat Approach">
                    KM 68.4 — Sakleshpur–Donigal (Gradient 1 in 50)
                  </option>
                  <option value="KM 82.1 — Yedakumari to Siribagilu (Tunnel 22 Approach)">
                    KM 82.1 — Yedakumari–Siribagilu (Tunnel 22)
                  </option>
                  <option value="KM 88.7 — Gundya River Bridge 114">
                    KM 88.7 — Gundya River Gorge (Major Bridge 114)
                  </option>
                  <option value="KM 96.0 — Subrahmanya Road Yard Outer Approach">
                    KM 96.0 — Subrahmanya Road (SBHR) Approach
                  </option>
                  <option value="KM 142.5 — Kabaka Puttur to Bantawala Section">
                    KM 142.5 — Kabaka Puttur–Bantawala
                  </option>
                  <option value="KM 210.0 — Mangaluru Junction Terminal Outer">
                    KM 210.0 — Mangaluru Junction (MAJN) Outer
                  </option>
                </select>
              </div>
            </div>

            {/* Time Horizon Selector & Run Button */}
            <div className="flex items-center justify-between flex-wrap gap-4 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  Time Horizon Projection:
                </span>
                {[5, 15, 30, 60].map(m => (
                  <button
                    key={m}
                    onClick={() => {
                      setTimeHorizon(m)
                      runSimulation(selectedType, m)
                    }}
                    className={`px-3 py-1 text-xs rounded font-mono transition ${
                      timeHorizon === m
                        ? 'bg-sky-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    +{m} min
                  </button>
                ))}
              </div>

              <button
                onClick={() => runSimulation(selectedType, timeHorizon)}
                disabled={loading}
                className="btn-primary flex items-center gap-2 text-xs py-2 px-4 shadow-lg shadow-sky-900/30"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Simulating CP-SAT Cascade...
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Run What-If Simulation
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Comparative Simulation Results: Before AI vs With RailOpt AI */}
          {simulationResult && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Traditional Manual Phone SOP */}
                <div className="rail-panel p-5 border-t-4 border-t-rose-500 bg-gradient-to-b from-rose-950/15 to-transparent space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                        <AlertTriangle className="w-4 h-4" />
                        TRADITIONAL MANUAL PHONE & PAPER SOP
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Human telephone chain, delayed situational awareness, sequential notifications
                      </div>
                    </div>
                    <span className="text-xs bg-rose-950/80 text-rose-300 border border-rose-800 px-2 py-0.5 rounded font-mono">
                      UNOPTIMIZED BASELINE
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Detection & Clamping</div>
                      <div className="text-lg font-bold text-rose-400 mt-0.5">22 – 45 min</div>
                      <div className="text-[10px] text-slate-500 mt-1">Manual phone calls between Station Masters</div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Secondary Conflict Risk</div>
                      <div className="text-lg font-bold text-rose-400 mt-0.5">
                        {simulationResult.before_ai.major_conflicts} HAZARDS
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">Downhill following trains at risk on 1:50 grade</div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Cumulative Network Delay</div>
                      <div className="text-lg font-bold text-rose-400 mt-0.5">
                        {simulationResult.before_ai.network_delay_minutes} min
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        ~{simulationResult.before_ai.average_passenger_delay_minutes} min avg per passenger train
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Trains Trapped / Impacted</div>
                      <div className="text-lg font-bold text-rose-400 mt-0.5">
                        {simulationResult.before_ai.trains_affected} TRAINS
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">Trains backed up onto single-line sections</div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Rescue Mobilization</div>
                      <div className="text-lg font-bold text-rose-400 mt-0.5">
                        {simulationResult.before_ai.rescue_dispatch_time_minutes} min
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">Manual road vehicle & gang coordination</div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Station Platform Choke</div>
                      <div className="text-lg font-bold text-rose-400 mt-0.5">
                        {simulationResult.before_ai.platform_gridlocks} STATIONS
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">Hassan & Sakleshpur platforms occupied</div>
                    </div>
                  </div>
                </div>

                {/* RailOpt AI Emergency OS */}
                <div className="rail-panel p-5 border-t-4 border-t-emerald-500 bg-gradient-to-b from-emerald-950/15 to-transparent space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                        <ShieldCheck className="w-4 h-4" />
                        WITH RAILOPT AI EMERGENCY OS
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Instant algorithmic safety bubble, 4-station sync, automated hold & reroute
                      </div>
                    </div>
                    <span className="text-xs bg-emerald-950/80 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono">
                      OPTIMIZED CONTAINMENT
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Detection & Clamping</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">4 seconds</div>
                      <div className="text-[10px] text-slate-500 mt-1">Instant electronic red signal hold advisory</div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Secondary Conflict Risk</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">0 (ZERO)</div>
                      <div className="text-[10px] text-emerald-500/80 mt-1">Catch sidings armed & safety bubble verified</div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Cumulative Network Delay</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">
                        {simulationResult.with_ai.network_delay_minutes} min
                      </div>
                      <div className="text-[10px] text-emerald-400/80 mt-1 font-semibold">
                        -{simulationResult.improvements.delay_reduction_pct}% delay reduction
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Trains Trapped / Impacted</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">
                        {simulationResult.with_ai.trains_affected} TRAINS
                      </div>
                      <div className="text-[10px] text-emerald-400/80 mt-1 font-semibold">
                        Held safely at station platforms & loops
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Rescue Mobilization</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">
                        {simulationResult.with_ai.rescue_dispatch_time_minutes} min
                      </div>
                      <div className="text-[10px] text-emerald-400/80 mt-1 font-semibold">
                        {simulationResult.improvements.rescue_dispatch_speedup} speedup
                      </div>
                    </div>

                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">Station Platform Choke</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">0 (ZERO)</div>
                      <div className="text-[10px] text-emerald-400/80 mt-1 font-semibold">
                        CP-SAT dynamic platform & loop reallocation
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cascade Timeline Breakdown */}
              <div className="rail-panel p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-4 h-4 text-sky-400" />
                    Predicted Incident Cascade & AI Mitigation Sequence (+{timeHorizon} min horizon)
                  </h3>
                  <span className="text-xs text-sky-400 font-mono">Location: {selectedLocation}</span>
                </div>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-4 ring-slate-900" />
                    <div className="text-xs font-mono text-red-400 font-bold">T + 00:00 (Incident Occurrence)</div>
                    <div className="text-sm font-semibold text-slate-200 mt-0.5">
                      Wayside sensors flag anomaly; RailOpt AI creates instant Safety Bubble
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Signal clamps automatically recommended for Kadagaravalli Starter S-2 and Yedakumari Outer Home S-1.
                      Adjacent tracks in double-line sections alerted immediately.
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-slate-900" />
                    <div className="text-xs font-mono text-amber-400 font-bold">T + 00:30 (4-Station Alert Sync)</div>
                    <div className="text-sm font-semibold text-slate-200 mt-0.5">
                      Simultaneous notification to Primary (SKLR), Secondary (SBHR), Upstream (KGV), and Downstream (YDK)
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Catch sidings CS-KGV-01 and CS-YDK-01 verified armed. Downhill train 16585 safely stopped at KGV loop line before entering gradient.
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-slate-900" />
                    <div className="text-xs font-mono text-sky-400 font-bold">T + 05:00 (Resource Mobilization)</div>
                    <div className="text-sm font-semibold text-slate-200 mt-0.5">
                      Targeted dispatch of P-Way Heavy Gang Hut #8 & Sakleshpur ART
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Hassan and Puttur civil hospitals alerted with road accessibility status via NH-75 and Shiradi roadhead.
                    </p>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-slate-900" />
                    <div className="text-xs font-mono text-emerald-400 font-bold">T + {timeHorizon}:00 (Stabilized Network State)</div>
                    <div className="text-sm font-semibold text-emerald-300 mt-0.5">
                      Corridor isolated; {simulationResult.improvements.delay_reduction_pct}% passenger delay saved; 0 secondary conflicts
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      CP-SAT solver re-optimizes freight holds at Arasikere and Hassan; passenger services regulated to avoid gridlock.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Retrospective Case Study Tab */
        <div className="space-y-6">
          {/* Scenario Switcher */}
          <div className="flex flex-wrap items-center gap-2 p-2 bg-slate-900/90 rounded-xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 px-2 uppercase tracking-wider">Select Study:</span>
            <button
              type="button"
              onClick={() => loadRetrospective('shiradi_2018')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 ${
                selectedRetroScenario === 'shiradi_2018'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>⛰️</span>
              <span>Shiradi Ghat Monsoon Earthslip (Aug 2018)</span>
            </button>
            <button
              type="button"
              onClick={() => loadRetrospective('balasore_2023')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 ${
                selectedRetroScenario === 'balasore_2023'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>⚡</span>
              <span>Bahanaga Bazar Interlocking Point Discrepancy (Jun 2023)</span>
            </button>
          </div>

          <div className="rail-panel p-6 border-l-4 border-l-amber-500 bg-slate-900/60 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="text-xs font-mono bg-amber-950/80 text-amber-300 border border-amber-700 px-2 py-0.5 rounded">
                  HISTORICAL BENCHMARK & EDUCATIONAL CASE STUDY
                </span>
                <h2 className="text-lg font-bold text-slate-100 mt-2">
                  {retrospective?.title || 'Historical Shiradi Ghat Monsoon Earthslip (August 2018)'}
                </h2>
                <div className="text-xs text-slate-400 flex items-center gap-4 mt-1">
                  <span>📅 Date: {retrospective?.date}</span>
                  <span>📍 Location: {retrospective?.location}</span>
                </div>
              </div>
            </div>

            {/* Ethical Disclaimer */}
            <div className="bg-amber-950/30 border border-amber-700/50 rounded-lg p-3 text-xs text-amber-200">
              <div className="font-semibold text-amber-300 mb-1">EDUCATIONAL & HISTORICAL SIMULATION DISCLAIMER:</div>
              {retrospective?.disclaimer}
            </div>

            {/* Historical Facts */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                What Happened Historically:
              </h3>
              <ul className="space-y-2">
                {retrospective?.historicalFacts.map((fact, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-900/80 p-2.5 rounded border border-slate-800">
                    <span className="text-amber-400 font-bold">•</span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* How RailOpt AI Operates */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                How RailOpt AI Multi-Tier Safety OS Operates on Historical Sensor Profiles:
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-900/90 p-3.5 rounded-lg border border-slate-800 space-y-1">
                  <div className="text-[11px] font-bold text-sky-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    Stage 1: Early Warning & Pre-Saturation Alert
                  </div>
                  <p className="text-xs text-slate-300">
                    {retrospective?.railoptApplicationDemonstration?.earlyWarningStage}
                  </p>
                </div>

                <div className="bg-slate-900/90 p-3.5 rounded-lg border border-slate-800 space-y-1">
                  <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Stage 2: Geotechnical IoT Localization
                  </div>
                  <p className="text-xs text-slate-300">
                    {retrospective?.railoptApplicationDemonstration?.localizationStage}
                  </p>
                </div>

                <div className="bg-slate-900/90 p-3.5 rounded-lg border border-slate-800 space-y-1">
                  <div className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Stage 3: Upstream Corridor Containment
                  </div>
                  <p className="text-xs text-slate-300">
                    {retrospective?.railoptApplicationDemonstration?.containmentStage}
                  </p>
                </div>

                <div className="bg-slate-900/90 p-3.5 rounded-lg border border-slate-800 space-y-1">
                  <div className="text-[11px] font-bold text-purple-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-purple-400" />
                    Stage 4: Multi-Agency Disaster Coordination
                  </div>
                  <p className="text-xs text-slate-300">
                    {retrospective?.railoptApplicationDemonstration?.resourceCoordinationStage}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
