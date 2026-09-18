import { useEffect, useState } from 'react'
import {
  AlertTriangle, ShieldAlert, ShieldCheck, Siren, Activity, Train, Wrench,
  Ambulance, Stethoscope, Clock, ZapOff, CheckCircle2, ArrowRight,
  RefreshCw, Radio, MapPin, Users, PhoneCall, Gauge, Navigation,
  Send, HelpCircle, ChevronRight, Play, Check, Sparkles, Building2, Flame
} from 'lucide-react'
import {
  api, EmergencyStatusResponse, EmergencyScenario, ApproachingTrain,
  RescueResource, Hospital, WhatIfResponse, PassengerAdvisory
} from '../lib/api'

export default function EmergencyResponse() {
  const [data, setData] = useState<EmergencyStatusResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'protection' | 'rescue' | 'simulator' | 'recovery' | 'passengers'>('overview')
  const [simHorizon, setSimHorizon] = useState<number>(30)
  const [simResult, setSimResult] = useState<WhatIfResponse | null>(null)
  const [simLoading, setSimLoading] = useState(false)
  const [commandModalOpen, setCommandModalOpen] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  async function loadStatus() {
    setLoading(true)
    try {
      const res = await api.emergencyStatus()
      setData(res)
      setSimResult(res.what_if_preview)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStatus()
  }, [])

  function showNotice(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 5000)
  }

  async function handleScenarioChange(scenId: string) {
    try {
      const res = await api.emergencySetScenario(scenId)
      setData(res)
      const sim = await api.emergencySimulate(scenId, simHorizon)
      setSimResult(sim)
      showNotice(`Switched to scenario: ${res.active_scenario.title}`)
    } catch (err) {
      console.error(err)
    }
  }

  async function handleProtectCorridor() {
    try {
      const res = await api.emergencyProtect()
      await loadStatus()
      showNotice(`🛑 Corridor Protected! Safety Bubble engaged. Signals S-12 and S-14 locked at Danger.`)
    } catch (err) {
      console.error(err)
    }
  }

  async function handleDispatchRescue() {
    try {
      const res = await api.emergencyDispatch()
      await loadStatus()
      showNotice(`🚑 Rescue Force Mobilized! WAP-7 Rescue Loco, ARME Medical Van & 108 Fleet en-route.`)
    } catch (err) {
      console.error(err)
    }
  }

  async function handleRecoverNetwork() {
    try {
      const res = await api.emergencyRecover()
      await loadStatus()
      showNotice(`🔄 AI Recovery Optimizer complete! Platform and corridor schedules reallocated.`)
    } catch (err) {
      console.error(err)
    }
  }

  async function handleResetNormal() {
    try {
      const res = await api.emergencyReset()
      setData(res)
      showNotice(`Normal Operations Mode restored. Corridors cleared for routine traffic.`)
    } catch (err) {
      console.error(err)
    }
  }

  async function handleHorizonChange(horizon: number) {
    setSimHorizon(horizon)
    setSimLoading(true)
    try {
      const sim = await api.emergencySimulate(data?.active_scenario_id, horizon)
      setSimResult(sim)
    } catch (err) {
      console.error(err)
    } finally {
      setSimLoading(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-rail-red animate-spin mx-auto" />
          <p className="text-sm font-mono text-rail-muted">Loading RailOpt AI — Emergency Response OS…</p>
        </div>
      </div>
    )
  }

  const s = data?.active_scenario
  const sev = data?.severity
  const isEmergency = data?.mode === 'EMERGENCY'
  const isRecovery = data?.mode === 'RECOVERY'

  return (
    <div className="space-y-6 pb-12">
      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="fixed top-20 right-8 z-50 bg-[#16251e] border-2 border-rail-green text-rail-green px-5 py-3 rounded-lg shadow-2xl flex items-center gap-3 backdrop-blur animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-xs font-500">{actionNotice}</span>
        </div>
      )}

      {/* TOP COMMAND HEADER */}
      <div className="rail-panel p-5 border-l-4 border-l-rail-red bg-gradient-to-r from-red-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rail-red opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rail-red"></span>
              </span>
              <h2 className="font-display text-2xl font-700 text-white tracking-tight flex items-center gap-2">
                🚨 RailOpt AI — Emergency Response OS
              </h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rail-red/20 text-rail-red border border-rail-red/30">
                ACTIVE COMMAND CENTER
              </span>
            </div>
            <p className="text-xs text-rail-muted mt-1">
              Autonomous Railway Incident Lifecycle: <strong className="text-white">Detect</strong> → <strong className="text-white">Protect</strong> → <strong className="text-white">Stop Following Trains</strong> → <strong className="text-white">Assess</strong> → <strong className="text-white">Rescue</strong> → <strong className="text-white">Reroute</strong> → <strong className="text-white">Recover</strong>
            </p>
          </div>

          {/* Mode Switcher & Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="bg-black/40 border border-rail-line p-1 rounded-lg flex items-center gap-1 text-xs">
              <button
                onClick={() => api.emergencySetMode('NORMAL').then(loadStatus)}
                className={`px-3 py-1.5 rounded font-600 transition ${
                  data?.mode === 'NORMAL' ? 'bg-rail-green text-black shadow' : 'text-rail-muted hover:text-white'
                }`}
              >
                NORMAL MODE
              </button>
              <button
                onClick={() => api.emergencySetMode('EMERGENCY').then(loadStatus)}
                className={`px-3 py-1.5 rounded font-600 transition flex items-center gap-1.5 ${
                  isEmergency ? 'bg-rail-red text-white shadow animate-pulse' : 'text-rail-muted hover:text-rail-red'
                }`}
              >
                <Siren className="w-3.5 h-3.5" />
                EMERGENCY MODE
              </button>
              <button
                onClick={() => api.emergencySetMode('RECOVERY').then(loadStatus)}
                className={`px-3 py-1.5 rounded font-600 transition flex items-center gap-1.5 ${
                  isRecovery ? 'bg-rail-amber text-black shadow' : 'text-rail-muted hover:text-rail-amber'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                RECOVERY MODE
              </button>
            </div>

            {data?.mode !== 'NORMAL' && (
              <button
                onClick={handleResetNormal}
                className="px-3 py-2 text-xs border border-rail-line hover:border-rail-muted rounded-md text-rail-muted hover:text-white transition"
              >
                Reset Normal
              </button>
            )}
          </div>
        </div>

        {/* Action Bar & Scenario Picker */}
        <div className="mt-4 pt-4 border-t border-rail-line flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-rail-muted font-mono">SIMULATION SCENARIO:</span>
            <select
              value={data?.active_scenario_id}
              onChange={(e) => handleScenarioChange(e.target.value)}
              className="bg-black/60 border border-rail-line text-rail-text rounded px-3 py-1.5 text-xs font-mono focus:border-rail-red outline-none"
            >
              {data?.available_scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title} — {sc.train_name} ({sc.zone})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleProtectCorridor}
              disabled={data?.corridor_protected}
              className={`px-4 py-2 rounded-md text-xs font-700 tracking-wide transition flex items-center gap-2 ${
                data?.corridor_protected
                  ? 'bg-rail-red/20 text-rail-red border border-rail-red/40 cursor-default'
                  : 'bg-rail-red hover:bg-red-600 text-white shadow-lg shadow-red-950/50'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              {data?.corridor_protected ? 'CORRIDOR PROTECTED' : '🛑 PROTECT CORRIDOR'}
            </button>

            <button
              onClick={handleDispatchRescue}
              disabled={data?.rescue_dispatched}
              className={`px-4 py-2 rounded-md text-xs font-700 tracking-wide transition flex items-center gap-2 ${
                data?.rescue_dispatched
                  ? 'bg-rail-amber/20 text-rail-amber border border-rail-amber/40 cursor-default'
                  : 'bg-rail-amber hover:brightness-110 text-black shadow-lg'
              }`}
            >
              <Ambulance className="w-4 h-4" />
              {data?.rescue_dispatched ? 'RESCUE FORCE DISPATCHED' : '🚑 DISPATCH RESCUE & MEDICAL'}
            </button>

            <button
              onClick={handleRecoverNetwork}
              disabled={data?.network_reoptimized}
              className={`px-4 py-2 rounded-md text-xs font-700 tracking-wide transition flex items-center gap-2 ${
                data?.network_reoptimized
                  ? 'bg-rail-green/20 text-rail-green border border-rail-green/40 cursor-default'
                  : 'bg-rail-green hover:brightness-110 text-black shadow-lg'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
              {data?.network_reoptimized ? 'NETWORK RE-OPTIMIZED' : '🔄 RE-OPTIMIZE NETWORK'}
            </button>
          </div>
        </div>
      </div>

      {/* FEATURE 1: ⚠️ AUTOMATIC INCIDENT DETECTION CARD & LIVE SENSOR FEED */}
      {s && (
        <div className="rail-panel p-5 border-2 border-rail-red/60 relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-rail-red/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-rail-red font-mono text-xs uppercase tracking-wider font-700">
                <Siren className="w-4 h-4 animate-bounce" />
                ⚠️ Automatic Incident Detection Active — Telemetry Feed
              </div>
              <h3 className="font-display text-xl font-700 text-white">
                Train {s.train_id} — {s.title}
              </h3>
              <p className="text-xs text-rail-muted">{s.description}</p>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded text-xs font-700 font-mono tracking-wider ${
                s.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                s.severity === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
              }`}>
                SEVERITY: {s.severity}
              </span>
              <button
                onClick={() => setCommandModalOpen(true)}
                className="px-3 py-1 bg-white/5 hover:bg-white/10 text-rail-text text-xs border border-rail-line rounded font-mono transition"
              >
                Command Center ⇗
              </button>
            </div>
          </div>

          {/* Real-time Telemetry Grid */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <div className="p-3 rounded bg-black/40 border border-rail-line">
              <span className="text-[10px] text-rail-muted uppercase font-mono block">Train Identification</span>
              <span className="text-sm font-700 text-white font-mono">{s.train_id}</span>
              <span className="text-[10px] text-rail-muted truncate block">{s.train_name}</span>
            </div>

            <div className="p-3 rounded bg-black/40 border border-rail-line">
              <span className="text-[10px] text-rail-muted uppercase font-mono block">Location / KM Marker</span>
              <span className="text-sm font-700 text-rail-green font-mono">KM {s.location_km.toFixed(1)}</span>
              <span className="text-[10px] text-rail-muted block">{s.zone}</span>
            </div>

            <div className="p-3 rounded bg-black/40 border border-rail-line">
              <span className="text-[10px] text-rail-muted uppercase font-mono block">Speed Drop Event</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-700 text-rail-red font-mono">0 km/h</span>
                <span className="text-[10px] text-rail-muted font-mono line-through">({s.initial_speed_kmh} km/h)</span>
              </div>
              <span className="text-[10px] text-rail-red font-500">Unscheduled Stop</span>
            </div>

            <div className="p-3 rounded bg-black/40 border border-rail-line">
              <span className="text-[10px] text-rail-muted uppercase font-mono block">Assigned Track</span>
              <span className="text-sm font-700 text-white font-mono">{s.track}</span>
              <span className="text-[10px] text-rail-amber">Section Blocked</span>
            </div>

            <div className="p-3 rounded bg-black/40 border border-rail-line">
              <span className="text-[10px] text-rail-muted uppercase font-mono block">Passengers Onboard</span>
              <span className="text-sm font-700 text-white font-mono">{s.passengers.toLocaleString()}</span>
              <span className="text-[10px] text-rail-green font-500">Power/AC Maintained</span>
            </div>

            <div className="p-3 rounded bg-black/40 border border-rail-line">
              <span className="text-[10px] text-rail-muted uppercase font-mono block">Safety Bubble Status</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-2 h-2 rounded-full ${data?.corridor_protected ? 'bg-rail-green animate-pulse' : 'bg-rail-red'}`} />
                <span className={`text-xs font-700 font-mono ${data?.corridor_protected ? 'text-rail-green' : 'text-rail-red'}`}>
                  {data?.corridor_protected ? 'ENGAGED (LOCKED)' : 'UNLOCKED'}
                </span>
              </div>
              <span className="text-[10px] text-rail-muted">S-12/S-14 Signals</span>
            </div>
          </div>
        </div>
      )}

      {/* TABS NAVIGATION FOR MODULES */}
      <div className="border-b border-rail-line flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'overview', label: '🛑 Protect the Corridor', badge: 'STANDOUT' },
          { id: 'protection', label: '🚆 Next Train Protection', count: data?.approaching_trains.length },
          { id: 'rescue', label: '🏥 Golden-Hour Rescue', count: data?.rescue_resources.length },
          { id: 'simulator', label: '🧩 "What If?" Simulator', badge: 'WINNER' },
          { id: 'recovery', label: '🔄 AI Recovery Optimizer' },
          { id: 'passengers', label: '📱 Passenger Protection Layer' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2.5 text-xs font-600 border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
              activeTab === tab.id
                ? 'border-rail-green text-rail-green bg-rail-green/5'
                : 'border-transparent text-rail-muted hover:text-rail-text hover:bg-white/[0.02]'
            }`}
          >
            {tab.label}
            {tab.badge && (
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-rail-amber/20 text-rail-amber font-mono font-700">
                {tab.badge}
              </span>
            )}
            {tab.count !== undefined && (
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white font-mono">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: 🛑 PROTECT THE CORRIDOR (FEATURE 2) + SEVERITY (FEATURE 5) + MAP (FEATURE 9) */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top Row: Safety Bubble Visualizer + AI Incident Severity Engine */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Feature 2: Protect the Corridor Visualizer */}
            <div className="lg:col-span-2 rail-panel p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display font-600 text-white flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rail-red" />
                    🛑 "Protect the Corridor" — Safety Bubble Visualizer
                  </h3>
                  <p className="text-xs text-rail-muted">
                    Automated interlocking lockout: Creates an impenetrable electronic barrier around the disabled train.
                  </p>
                </div>
                <span className="text-[10px] font-mono px-2 py-1 bg-rail-red/10 text-rail-red border border-rail-red/30 rounded">
                  DECISION SUPPORT INTERFACE
                </span>
              </div>

              {/* Safety Bubble Corridor Diagram */}
              <div className="bg-black/60 border border-rail-line rounded-lg p-5">
                <div className="text-center text-xs font-mono text-rail-muted mb-3 flex items-center justify-center gap-4">
                  <span className="flex items-center gap-1.5 text-rail-red">
                    <span className="w-2.5 h-2.5 rounded-full bg-rail-red animate-ping" />
                    🔴 BLOCKED SECTION: KM 4.2 – KM 5.4
                  </span>
                  <span className="text-rail-amber">🟡 ADJACENT TRACK RESTRICTED (30 KM/H)</span>
                  <span className="text-rail-green">🟢 UPSTREAM BUFFER: 1,400M</span>
                </div>

                <div className="relative py-8 px-4 flex flex-col items-center justify-center">
                  {/* Track 1 (DOWN Main) */}
                  <div className="w-full h-8 border-y border-dashed border-rail-amber/40 flex items-center justify-between px-6 bg-yellow-950/10 mb-6 rounded">
                    <span className="text-[10px] font-mono text-rail-amber font-600">DOWN MAIN LINE</span>
                    <span className="text-[10px] font-mono text-rail-amber">CAUTION ORDER #E-481 ACTIVE (30 KM/H MAX)</span>
                    <span className="text-[10px] font-mono text-rail-green">MONITORED BY SENSORS</span>
                  </div>

                  {/* Track 2 (UP Main - INCIDENT TRACK) */}
                  <div className="w-full relative py-4 flex items-center justify-between">
                    {/* Background Rail Lines */}
                    <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-2 bg-[#1b2721] border-y border-rail-line w-full" />

                    {/* Following Train A (Approaching) */}
                    <div className="z-10 bg-[#16251e] border border-rail-red/80 px-3 py-2 rounded shadow-lg text-center">
                      <div className="flex items-center gap-1.5 text-xs text-rail-red font-700 font-mono">
                        <Train className="w-3.5 h-3.5" />
                        Train 12658
                      </div>
                      <span className="text-[10px] text-rail-muted block">ETA: 4 min</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-rail-red text-white font-mono font-700 mt-1 inline-block">
                        🔴 HELD AT S-14
                      </span>
                    </div>

                    {/* Left Buffer Barrier */}
                    <div className="z-10 flex flex-col items-center">
                      <div className="h-10 w-0.5 bg-rail-red animate-pulse" />
                      <span className="text-[9px] font-mono text-rail-red font-700 bg-black/80 px-1 border border-rail-red rounded">
                        SIGNAL S-14 (RED)
                      </span>
                    </div>

                    {/* Center: THE SAFETY BUBBLE (Incident Zone) */}
                    <div className="z-10 bg-gradient-to-b from-red-950/60 to-black border-2 border-rail-red p-4 rounded-xl shadow-2xl shadow-red-950/80 text-center max-w-sm scanline-sweep">
                      <div className="flex items-center justify-center gap-2 text-rail-red font-display font-700 text-sm">
                        <Flame className="w-4 h-4 animate-bounce" />
                        🚨 SAFETY BUBBLE ACTIVE
                      </div>
                      <p className="text-white font-mono font-700 text-xs mt-1">
                        DISABLED TRAIN {s?.train_id}
                      </p>
                      <p className="text-[10px] text-rail-muted">
                        Location: KM {s?.location_km} · {s?.track}
                      </p>
                      <div className="mt-2 text-[10px] font-mono bg-red-900/30 text-red-300 py-1 px-2 rounded border border-red-700/40">
                        OHE FEEDER 4B: DE-ENERGIZED & ISOLATED
                      </div>
                    </div>

                    {/* Right Buffer Barrier */}
                    <div className="z-10 flex flex-col items-center">
                      <div className="h-10 w-0.5 bg-rail-red animate-pulse" />
                      <span className="text-[9px] font-mono text-rail-red font-700 bg-black/80 px-1 border border-rail-red rounded">
                        SIGNAL S-12 (RED)
                      </span>
                    </div>

                    {/* Rescue Route Marker */}
                    <div className="z-10 bg-[#0c1d2e] border border-sky-500/80 px-3 py-2 rounded shadow-lg text-center">
                      <div className="flex items-center gap-1.5 text-xs text-sky-400 font-700 font-mono">
                        <Wrench className="w-3.5 h-3.5" />
                        Rescue Loco
                      </div>
                      <span className="text-[10px] text-rail-muted block">WAP-7 #30541</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-sky-500 text-black font-mono font-700 mt-1 inline-block">
                        🔵 EN ROUTE (19m)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-rail-line text-[11px] text-rail-muted flex items-center justify-between flex-wrap gap-2">
                  <span>Authorized Indian Railways G&SR Interlocking Supervisory Layer</span>
                  <span className="text-rail-green font-mono">Safety Interlock: 100% Non-Overriding Decision Support</span>
                </div>
              </div>
            </div>

            {/* Feature 5: AI Incident Severity Engine */}
            <div className="rail-panel p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-600 text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-rail-green" />
                  🧠 AI Incident Severity Engine
                </h3>
              </div>

              {sev && (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-black/40 border border-rail-line text-center">
                    <span className="text-[11px] font-mono uppercase text-rail-muted block">Composite Emergency Risk Score</span>
                    <div className="text-4xl font-display font-800 text-rail-red mt-1">
                      {sev.composite_score} <span className="text-sm text-rail-muted font-normal">/ 100</span>
                    </div>
                    <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-700 font-mono bg-rail-red/20 text-rail-red border border-rail-red/40">
                      {sev.classification}
                    </span>
                  </div>

                  {/* Sub-score Bars */}
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-rail-muted">Passenger impact</span>
                        <span className="font-mono text-white font-600">{sev.metrics.passenger_impact} / 100</span>
                      </div>
                      <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                        <div className="h-full bg-rail-red rounded-full" style={{ width: `${sev.metrics.passenger_impact}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-rail-muted">Train proximity (approaching traffic)</span>
                        <span className="font-mono text-white font-600">{sev.metrics.train_proximity} / 100</span>
                      </div>
                      <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                        <div className="h-full bg-rail-amber rounded-full" style={{ width: `${sev.metrics.train_proximity}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-rail-muted">Track blockage criticality</span>
                        <span className="font-mono text-white font-600">{sev.metrics.track_blockage} / 100</span>
                      </div>
                      <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                        <div className="h-full bg-rail-red rounded-full" style={{ width: `${sev.metrics.track_blockage}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-rail-muted">Medical requirement risk</span>
                        <span className="font-mono text-white font-600">{sev.metrics.medical_requirement} / 100</span>
                      </div>
                      <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                        <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${sev.metrics.medical_requirement}%` }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-rail-muted">Network disruption factor</span>
                        <span className="font-mono text-white font-600">{sev.metrics.network_disruption} / 100</span>
                      </div>
                      <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                        <div className="h-full bg-rail-red rounded-full" style={{ width: `${sev.metrics.network_disruption}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-rail-muted leading-relaxed pt-2 border-t border-rail-line">
                    AI classification: <strong>RED</strong> requires immediate Safety Bubble locking and Golden-Hour disaster coordination.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Feature 6: Engine Failure Mode ("Stranded Train Protocol") */}
          {data?.stranded_protocol && (
            <div className="rail-panel p-5">
              <h3 className="font-display font-600 text-white flex items-center gap-2 mb-1">
                <Train className="w-4 h-4 text-rail-amber" />
                🚂 Engine Failure Mode — Stranded Train Protocol (5 Steps)
              </h3>
              <p className="text-xs text-rail-muted mb-4">
                Automated multi-department execution pipeline when a train becomes stranded on the main line.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {Object.entries(data.stranded_protocol).map(([key, st]) => (
                  <div key={key} className="p-3 rounded-lg bg-black/40 border border-rail-line flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono text-rail-amber font-700 uppercase">
                          {st.title.split('—')[0]}
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-700 ${
                          st.status === 'COMPLETED' ? 'bg-rail-green/20 text-rail-green' :
                          st.status === 'ACTIVE' || st.status === 'DISPATCHED' ? 'bg-rail-amber/20 text-rail-amber animate-pulse' :
                          'bg-white/10 text-rail-muted'
                        }`}>
                          {st.status}
                        </span>
                      </div>
                      <p className="text-xs font-600 text-white leading-snug">{st.title.split('—')[1] || st.title}</p>
                      <p className="text-[11px] text-rail-muted mt-1 leading-relaxed">{st.summary}</p>
                    </div>

                    <ul className="mt-3 pt-2 border-t border-rail-line text-[10px] text-rail-muted space-y-1">
                      {st.details.slice(0, 2).map((d: string, i: number) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="text-rail-green">•</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Feature 9: Emergency Network Corridor Map */}
          <div className="rail-panel p-5">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div>
                <h3 className="font-display font-600 text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-sky-400" />
                  🗺️ Emergency Network Corridor Map — Live Track Status
                </h3>
                <p className="text-xs text-rail-muted">
                  Interactive corridor status: 🟢 Normal · 🟡 Delayed · 🟠 At Risk · 🔴 Emergency Safety Bubble · 🔵 Rescue Path
                </p>
              </div>
              <span className="text-xs text-sky-400 font-mono">Click Incident Node to Open Command Center</span>
            </div>

            <div className="bg-black/50 border border-rail-line rounded-lg p-4 overflow-x-auto">
              <svg viewBox="0 0 820 280" className="w-full min-w-[700px] h-auto">
                {/* Background tracks */}
                <line x1="60" y1="90" x2="760" y2="90" stroke="#1f2d25" strokeWidth="4" />
                <line x1="60" y1="180" x2="760" y2="180" stroke="#1f2d25" strokeWidth="4" />

                {/* Normal Green Corridors */}
                <line x1="60" y1="90" x2="280" y2="90" stroke="#3fd67a" strokeWidth="3" />
                <line x1="60" y1="180" x2="480" y2="180" stroke="#3fd67a" strokeWidth="3" />

                {/* Yellow Caution Corridor (Following Train Zone) */}
                <line x1="280" y1="90" x2="410" y2="90" stroke="#f2a93b" strokeWidth="4" strokeDasharray="6 3" />

                {/* Red Incident Safety Bubble Section */}
                <line x1="410" y1="90" x2="570" y2="90" stroke="#ef4a4a" strokeWidth="7" />

                {/* Adjacent Route with Caution */}
                <line x1="410" y1="180" x2="570" y2="180" stroke="#f2a93b" strokeWidth="3" strokeDasharray="4 4" />

                {/* Rescue Route (Blue dashed animated path) */}
                <path d="M 680 230 L 620 180 L 530 140 L 490 90" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 4" />

                {/* Nodes / Stations */}
                {/* SBC Junction */}
                <circle cx="120" cy="90" r="14" fill="#121e18" stroke="#3fd67a" strokeWidth="2" />
                <text x="120" y="70" fill="#3fd67a" fontSize="10" fontFamily="IBM Plex Mono" textAnchor="middle" fontWeight="bold">SBC (Bengaluru City)</text>

                {/* Malleswaram */}
                <circle cx="280" cy="90" r="10" fill="#121e18" stroke="#f2a93b" strokeWidth="2" />
                <text x="280" y="70" fill="#f2a93b" fontSize="9" fontFamily="IBM Plex Mono" textAnchor="middle">Malleswaram</text>

                {/* Outer Signal S-14 Hold Point */}
                <rect x="360" y="78" width="24" height="24" rx="4" fill="#3b0f0f" stroke="#ef4a4a" strokeWidth="1.5" />
                <text x="372" y="93" fill="#ef4a4a" fontSize="8" fontFamily="IBM Plex Mono" textAnchor="middle" fontWeight="bold">S-14</text>
                <text x="372" y="118" fill="#ef4a4a" fontSize="8" fontFamily="IBM Plex Mono" textAnchor="middle">Train 12658 (Held)</text>

                {/* INCIDENT TRAIN (Clickable) */}
                <g onClick={() => setCommandModalOpen(true)} className="cursor-pointer">
                  <circle cx="490" cy="90" r="22" fill="#450a0a" stroke="#ef4a4a" strokeWidth="3" className="animate-pulse" />
                  <circle cx="490" cy="90" r="30" fill="none" stroke="#ef4a4a" strokeWidth="1" strokeDasharray="3 3" />
                  <text x="490" y="94" fill="#ffffff" fontSize="11" fontFamily="IBM Plex Mono" textAnchor="middle" fontWeight="bold">🚨</text>
                  <text x="490" y="55" fill="#ef4a4a" fontSize="10" fontFamily="IBM Plex Mono" textAnchor="middle" fontWeight="bold">
                    INCIDENT: {s?.train_id}
                  </text>
                  <text x="490" y="130" fill="#f87171" fontSize="9" fontFamily="IBM Plex Mono" textAnchor="middle">
                    KM 4.8 UP Main (Speed: 0)
                  </text>
                </g>

                {/* Yeshwantpur Junction */}
                <circle cx="680" cy="90" r="12" fill="#121e18" stroke="#3fd67a" strokeWidth="2" />
                <text x="680" y="70" fill="#3fd67a" fontSize="10" fontFamily="IBM Plex Mono" textAnchor="middle" fontWeight="bold">Yeshwantpur Jn (YPR)</text>

                {/* SBC Diesel Trip Shed (Rescue Base) */}
                <rect x="650" y="215" width="90" height="30" rx="6" fill="#072338" stroke="#38bdf8" strokeWidth="1.5" />
                <text x="695" y="234" fill="#38bdf8" fontSize="9" fontFamily="IBM Plex Mono" textAnchor="middle" fontWeight="bold">SBC Trip Shed</text>
                <text x="695" y="260" fill="#7dd3fc" fontSize="8" fontFamily="IBM Plex Mono" textAnchor="middle">Rescue WAP-7 Base</text>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 🚆 NEXT TRAIN PROTECTION (FEATURE 3) */}
      {activeTab === 'protection' && (
        <div className="space-y-6">
          <div className="rail-panel p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="font-display font-600 text-white flex items-center gap-2">
                  <Train className="w-4 h-4 text-rail-green" />
                  🚆 Next Train Protection Matrix — Automated Action Dispatch
                </h3>
                <p className="text-xs text-rail-muted">
                  "The next passengers should not suffer because of the previous incident." Instantly shields following and converging traffic.
                </p>
              </div>
              <span className="text-xs font-mono text-rail-green">
                5 Trains Monitored · 0 Secondary Conflicts
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rail-line text-rail-muted font-mono uppercase text-[10px]">
                    <th className="pb-3 font-500">Train No & Name</th>
                    <th className="pb-3 font-500">Distance</th>
                    <th className="pb-3 font-500">Speed</th>
                    <th className="pb-3 font-500">ETA to Incident</th>
                    <th className="pb-3 font-500">Automated Action</th>
                    <th className="pb-3 font-500">Safe Holding Location / Corridor</th>
                    <th className="pb-3 font-500">Passengers</th>
                    <th className="pb-3 font-500">Target Platform</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rail-line font-mono">
                  {data?.approaching_trains.map((tr) => (
                    <tr key={tr.train_id} className="hover:bg-white/[0.02]">
                      <td className="py-3 font-700 text-white">
                        <div className="font-body text-xs font-600">{tr.train_name}</div>
                        <span className="text-[10px] text-rail-muted">{tr.train_id} · {tr.train_type}</span>
                      </td>
                      <td className="py-3 text-rail-muted">{tr.distance_km} km</td>
                      <td className="py-3 text-rail-muted">{tr.current_speed_kmh} km/h</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-700 ${
                          tr.eta_minutes <= 10 ? 'text-rail-red bg-red-950/40 border border-red-800/40' :
                          tr.eta_minutes <= 25 ? 'text-rail-amber bg-yellow-950/40 border border-yellow-800/40' :
                          'text-rail-green bg-green-950/40 border border-green-800/40'
                        }`}>
                          {tr.eta_minutes} min
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={`px-2.5 py-1 rounded text-xs font-700 inline-flex items-center gap-1 ${
                          tr.action === 'HOLD' ? 'bg-rail-red text-white' :
                          tr.action === 'REROUTE' ? 'bg-rail-amber text-black' :
                          'bg-rail-green text-black'
                        }`}>
                          {tr.action === 'HOLD' && '🔴 HOLD'}
                          {tr.action === 'REROUTE' && '🟡 REROUTE'}
                          {tr.action === 'CONTINUE' && '🟢 CONTINUE'}
                          {tr.action === 'ALTERNATE_ROUTE' && '🟢 ALTERNATE ROUTE'}
                        </span>
                      </td>
                      <td className="py-3 text-rail-text font-body text-xs max-w-xs">
                        {tr.safe_location}
                        <div className="text-[10px] text-rail-muted mt-0.5">{tr.advisory}</div>
                      </td>
                      <td className="py-3 text-white">{tr.passengers.toLocaleString()}</td>
                      <td className="py-3 text-rail-green font-600">{tr.platform_affected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 🏥 GOLDEN-HOUR RESCUE COORDINATOR (FEATURE 4) */}
      {activeTab === 'rescue' && (
        <div className="space-y-6">
          <div className="rail-panel p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="font-display font-600 text-white flex items-center gap-2">
                  <Ambulance className="w-4 h-4 text-rail-red" />
                  🏥 Golden-Hour Rescue Coordinator — Indian Railways Disaster Management
                </h3>
                <p className="text-xs text-rail-muted">
                  Synchronized medical network calculated dynamically from incident location (KM {s?.location_km} SBC Approach).
                </p>
              </div>
              <button
                onClick={handleDispatchRescue}
                className="px-4 py-1.5 bg-rail-red hover:bg-red-600 text-white text-xs font-700 rounded transition flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Alert All Trauma Centres
              </button>
            </div>

            {/* Calculated ETAs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {data?.rescue_resources.map((res) => (
                <div key={res.id} className="p-4 rounded-lg bg-black/40 border border-rail-line">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-rail-muted uppercase">{res.category}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-700 ${
                      res.status === 'DISPATCHED' || res.status === 'EN_ROUTE'
                        ? 'bg-rail-green/20 text-rail-green animate-pulse'
                        : 'bg-white/10 text-rail-muted'
                    }`}>
                      {res.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-700 text-white leading-tight">{res.name}</h4>
                  <div className="text-2xl font-display font-800 text-rail-green mt-2">
                    {res.eta_minutes} min <span className="text-xs font-normal text-rail-muted">ETA</span>
                  </div>
                  <p className="text-[11px] text-rail-muted mt-1">{res.capacity}</p>
                  <div className="mt-3 pt-2 border-t border-rail-line text-[10px] font-mono text-rail-muted">
                    Base: {res.location_base}
                  </div>
                </div>
              ))}
            </div>

            {/* Hospitals Database Table */}
            <h4 className="font-display font-600 text-white text-sm mb-3">
              🏥 Nearest Hospital &amp; Trauma Centre Network (Bengaluru City)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rail-line text-rail-muted font-mono uppercase text-[10px]">
                    <th className="pb-2 font-500">Hospital Facility</th>
                    <th className="pb-2 font-500">Facility Classification</th>
                    <th className="pb-2 font-500">Distance</th>
                    <th className="pb-2 font-500">Available Beds</th>
                    <th className="pb-2 font-500">ICU Capacity</th>
                    <th className="pb-2 font-500">Blood Bank Reserve</th>
                    <th className="pb-2 font-500">Emergency Hot-Line</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rail-line font-mono">
                  {data?.hospitals.map((h) => (
                    <tr key={h.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 font-700 text-white font-body text-xs">{h.name}</td>
                      <td className="py-2.5 text-rail-muted">{h.type}</td>
                      <td className="py-2.5 text-rail-green font-700">{h.base_distance_km} km</td>
                      <td className="py-2.5 text-white font-700">{h.beds_available} beds</td>
                      <td className="py-2.5 text-rail-amber font-700">{h.icu_beds} ICU</td>
                      <td className="py-2.5 text-rail-muted">{h.blood_bank}</td>
                      <td className="py-2.5 text-rail-text font-700">{h.contact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 🧩 "WHAT IF?" SIMULATOR (FEATURE 10) */}
      {activeTab === 'simulator' && simResult && (
        <div className="space-y-6">
          <div className="rail-panel p-5 border-2 border-rail-amber/40">
            <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rail-amber/20 text-rail-amber font-mono font-700 text-xs">
                    UNIQUE HACKATHON INNOVATION
                  </span>
                  <h3 className="font-display font-700 text-lg text-white">
                    🧩 "What If?" Emergency Scenario Simulator
                  </h3>
                </div>
                <p className="text-xs text-rail-muted mt-1">
                  "What happens if Train {s?.train_id} becomes disabled here?" Evaluates the cascade delay curve before vs after RailOpt AI.
                </p>
              </div>

              {/* Time Horizon Selector */}
              <div className="flex items-center gap-1.5 bg-black/50 p-1.5 rounded-lg border border-rail-line">
                <span className="text-xs font-mono text-rail-muted px-2">TIME HORIZON:</span>
                {[5, 15, 30, 60].map((m) => (
                  <button
                    key={m}
                    onClick={() => handleHorizonChange(m)}
                    className={`px-3 py-1 text-xs font-mono rounded font-600 transition ${
                      simHorizon === m
                        ? 'bg-rail-amber text-black font-700 shadow'
                        : 'text-rail-muted hover:text-white'
                    }`}
                  >
                    +{m} min
                  </button>
                ))}
              </div>
            </div>

            {/* Side by Side Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {/* BEFORE AI (Manual Operations) */}
              <div className="p-5 rounded-xl bg-red-950/20 border border-red-800/40">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-700 text-rail-red uppercase tracking-wide">
                    ❌ BEFORE AI (STANDARD MANUAL SOP)
                  </span>
                  <span className="text-[10px] text-rail-muted font-mono">Unassisted Control Room</span>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono">
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Trains Affected</span>
                    <span className="text-2xl font-bold text-rail-red">{simResult.before_ai.trains_affected}</span>
                  </div>
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Headway / Block Conflicts</span>
                    <span className="text-2xl font-bold text-rail-red">{simResult.before_ai.major_conflicts}</span>
                  </div>
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Cascading Network Delay</span>
                    <span className="text-2xl font-bold text-rail-red">{simResult.before_ai.network_delay_minutes} min</span>
                  </div>
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Avg Passenger Delay</span>
                    <span className="text-2xl font-bold text-rail-red">{simResult.before_ai.average_passenger_delay_minutes} min</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-red-900/30 text-xs text-rail-muted space-y-1">
                  <p>• Rescue Dispatch Time: <strong className="text-white">{simResult.before_ai.rescue_dispatch_time_minutes} min</strong> (Telephone calls)</p>
                  <p>• Safety Lockout Speed: <strong className="text-white">{simResult.before_ai.safety_bubble_time}</strong></p>
                  <p>• Platform Choke: <strong className="text-rail-red">{simResult.before_ai.platform_gridlocks} platform bottlenecks</strong> at SBC</p>
                </div>
              </div>

              {/* WITH RAILOPT AI */}
              <div className="p-5 rounded-xl bg-green-950/20 border-2 border-rail-green/60 shadow-xl shadow-green-950/30">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-700 text-rail-green uppercase tracking-wide flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    ✅ WITH RAILOPT AI EMERGENCY OS
                  </span>
                  <span className="text-[10px] font-mono text-rail-green bg-rail-green/20 px-2 py-0.5 rounded">
                    AUTOMATED CORRIDOR SHIELD
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono">
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Trains Affected</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-rail-green">{simResult.with_ai.trains_affected}</span>
                      <span className="text-xs text-rail-green">(-{simResult.improvements.trains_shielded_pct}%)</span>
                    </div>
                  </div>
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Unsafe Conflicts</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-rail-green">0</span>
                      <span className="text-xs text-rail-green">(100% safe)</span>
                    </div>
                  </div>
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Cascading Network Delay</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-rail-green">{simResult.with_ai.network_delay_minutes} min</span>
                      <span className="text-xs text-rail-green">(-{simResult.improvements.delay_reduction_pct}%)</span>
                    </div>
                  </div>
                  <div className="p-3 bg-black/40 rounded border border-rail-line">
                    <span className="text-[10px] text-rail-muted block">Avg Passenger Delay</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-rail-green">{simResult.with_ai.average_passenger_delay_minutes} min</span>
                      <span className="text-xs text-rail-green">(-60%)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-green-900/30 text-xs text-rail-muted space-y-1">
                  <p>• Rescue Dispatch Time: <strong className="text-rail-green">{simResult.with_ai.rescue_dispatch_time_minutes} min</strong> ({simResult.improvements.rescue_dispatch_speedup})</p>
                  <p>• Safety Lockout Speed: <strong className="text-rail-green">{simResult.with_ai.safety_bubble_time}</strong></p>
                  <p>• Platform Choke: <strong className="text-rail-green">0 Gridlocks</strong> (Automated PF swap to 3 &amp; 7)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 🔄 AI RECOVERY OPTIMIZER (FEATURE 7) */}
      {activeTab === 'recovery' && data?.recovery_plan && (
        <div className="space-y-6">
          <div className="rail-panel p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="font-display font-600 text-white flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-rail-green" />
                  🔄 AI Recovery Optimizer — Post-Incident Network Harmonization
                </h3>
                <p className="text-xs text-rail-muted">
                  Powered by Google OR-Tools CP-SAT: Re-optimizes maintenance blocks, train priority paths, and platform allocations.
                </p>
              </div>
              <button
                onClick={handleRecoverNetwork}
                className="px-4 py-2 bg-rail-green text-black font-700 text-xs rounded hover:brightness-110 transition flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Solve Recovery Schedule
              </button>
            </div>

            {/* Recovery Metrics Progression */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-3 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted font-mono uppercase block">Normal Asset Availability</span>
                <span className="text-xl font-bold text-white font-mono">{data.recovery_plan.kpi_recovery_projection.normal_asset_availability_pct}%</span>
              </div>
              <div className="p-3 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted font-mono uppercase block">Emergency Dip</span>
                <span className="text-xl font-bold text-rail-red font-mono">{data.recovery_plan.kpi_recovery_projection.emergency_dip_pct}%</span>
              </div>
              <div className="p-3 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted font-mono uppercase block">Projected Post-Recovery</span>
                <span className="text-xl font-bold text-rail-green font-mono">{data.recovery_plan.kpi_recovery_projection.post_recovery_availability_pct}%</span>
              </div>
              <div className="p-3 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted font-mono uppercase block">Time to Full Recovery</span>
                <span className="text-xl font-bold text-sky-400 font-mono">{data.recovery_plan.kpi_recovery_projection.time_to_full_recovery_min} min</span>
              </div>
            </div>

            {/* Recovery Actions List */}
            <h4 className="font-display font-600 text-white text-sm mb-3">
              Automated Recovery Assignments (CP-SAT Solver Output)
            </h4>
            <div className="space-y-3">
              {data.recovery_plan.actions.map((act, idx) => (
                <div key={idx} className="p-4 rounded-lg bg-black/40 border border-rail-line flex items-start justify-between flex-wrap gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-600">
                      {act.type}
                    </span>
                    <h5 className="text-xs font-700 text-white">{act.action}</h5>
                    <p className="text-[11px] text-rail-muted">{act.rationale}</p>
                  </div>
                  <div className="text-right font-mono text-xs text-rail-green font-600">
                    {act.impact}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 📱 PASSENGER PROTECTION LAYER (FEATURE 8) */}
      {activeTab === 'passengers' && data?.advisories && (
        <div className="space-y-6">
          <div className="rail-panel p-5">
            <h3 className="font-display font-600 text-white flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-sky-400" />
              📱 Passenger Protection Layer — Dynamic Advisory Dispatch Engine
            </h3>
            <p className="text-xs text-rail-muted mb-4">
              Real-time segmented push notifications and station broadcasts to prevent confusion, panic, and stampedes.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.advisories.map((adv, idx) => (
                <div key={idx} className="p-5 rounded-xl bg-black/50 border border-rail-line flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-700 ${
                        adv.badge_color === 'red' ? 'bg-rail-red text-white' :
                        adv.badge_color === 'amber' ? 'bg-rail-amber text-black' :
                        'bg-sky-500 text-black'
                      }`}>
                        {adv.badge}
                      </span>
                      <span className="text-[10px] font-mono text-rail-muted">Refresh: {adv.next_update_seconds}s</span>
                    </div>

                    <h4 className="text-sm font-700 text-white leading-snug">{adv.headline}</h4>
                    <p className="text-xs text-rail-muted mt-2 leading-relaxed">{adv.instruction}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-rail-line space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between text-rail-muted">
                      <span>Expected Delay:</span>
                      <span className="text-rail-amber font-700">{adv.delay_estimate}</span>
                    </div>
                    <div className="flex justify-between text-rail-muted">
                      <span>Platform:</span>
                      <span className="text-rail-green font-700">{adv.platform_action}</span>
                    </div>
                    <div className="text-[11px] text-sky-400 font-body mt-2 bg-sky-950/30 p-2 rounded border border-sky-900/40">
                      💡 {adv.connecting_advice}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INCIDENT COMMAND CENTER MODAL (FEATURE 9) */}
      {commandModalOpen && s && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur flex items-center justify-center p-4">
          <div className="rail-panel max-w-2xl w-full p-6 border-2 border-rail-red relative shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-700 text-rail-red flex items-center gap-1.5">
                  <Siren className="w-4 h-4 animate-spin" />
                  INCIDENT COMMAND CENTER
                </span>
                <h3 className="text-lg font-display font-700 text-white mt-1">
                  Train {s.train_id} ({s.train_name})
                </h3>
              </div>
              <button
                onClick={() => setCommandModalOpen(false)}
                className="text-rail-muted hover:text-white text-sm font-mono px-2 py-1"
              >
                ✕ CLOSE
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-2.5 bg-black/50 rounded border border-rail-line">
                <span className="text-rail-muted text-[10px] block">Location:</span>
                <span className="text-white font-700">KM {s.location_km} · {s.zone}</span>
              </div>
              <div className="p-2.5 bg-black/50 rounded border border-rail-line">
                <span className="text-rail-muted text-[10px] block">Track Condition:</span>
                <span className="text-rail-red font-700">{s.track} (Blocked)</span>
              </div>
              <div className="p-2.5 bg-black/50 rounded border border-rail-line">
                <span className="text-rail-muted text-[10px] block">Diagnostic Cause:</span>
                <span className="text-white font-700">{s.possible_cause}</span>
              </div>
              <div className="p-2.5 bg-black/50 rounded border border-rail-line">
                <span className="text-rail-muted text-[10px] block">Passengers Onboard:</span>
                <span className="text-rail-green font-700">{s.passengers.toLocaleString()}</span>
              </div>
            </div>

            <div className="mt-4 p-3 bg-red-950/30 border border-red-800/40 rounded text-xs text-red-200">
              <strong>Crew Assigned:</strong> {s.crew.join(' · ')}
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => { handleProtectCorridor(); setCommandModalOpen(false); }}
                className="px-4 py-2 bg-rail-red text-white text-xs font-700 rounded hover:bg-red-600 transition"
              >
                Engage Safety Bubble Lock
              </button>
              <button
                onClick={() => { handleDispatchRescue(); setCommandModalOpen(false); }}
                className="px-4 py-2 bg-rail-amber text-black text-xs font-700 rounded hover:brightness-110 transition"
              >
                Mobilize Rescue Crew
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
