import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity, Gauge, AlertTriangle, Clock, Blocks as BlocksIcon, Users,
  ShieldCheck, Siren, ShieldAlert, RefreshCw, ChevronRight, CheckCircle2,
  Zap, CloudRain, Mountain, Sparkles, Sliders, Radio, Play, UserCheck,
  PhoneCall, X, ArrowRight, Flame, Layers, Anchor, DoorClosed, Smartphone,
  Scan, Crosshair, Brain
} from 'lucide-react'
import {
  api, DashboardResponse, OptimizeResult, EmergencyStatusResponse,
  GhatRiskResponse, StationMasterConfig, EmergencyIncident
} from '../lib/api'
import KpiCard from '../components/KpiCard'
import RunOptimization from '../components/RunOptimization'
import StationMasterLoginModal from '../components/StationMasterLoginModal'
import MobileEmergencyAlertModal from '../components/MobileEmergencyAlertModal'
import MobileNotificationPanel from '../components/MobileNotificationPanel'
import AITrackInspectionModal from '../components/AITrackInspectionModal'
import WildlifeSafetyModal from '../components/WildlifeSafetyModal'
import { AdvancedDecisionEngine } from '../components/AdvancedDecisionEngine'

export default function Dashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [emergencyData, setEmergencyData] = useState<EmergencyStatusResponse | null>(null)
  const [incident, setIncident] = useState<EmergencyIncident | null>(null)
  const [ghatData, setGhatData] = useState<GhatRiskResponse | null>(null)
  const [smConfig, setSmConfig] = useState<StationMasterConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [emergencyBannerOpen, setEmergencyBannerOpen] = useState(true)
  const [quickActionNotice, setQuickActionNotice] = useState<string | null>(null)

  // Station Master Cockpit State
  const [stationMasterMode, setStationMasterMode] = useState(true)
  const [cockpitView, setCockpitView] = useState<'NORMAL' | 'EMERGENCY'>('NORMAL')
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [mobileModalOpen, setMobileModalOpen] = useState(false)
  const [simulatorModalOpen, setSimulatorModalOpen] = useState(false)
  const [trackInspectionModalOpen, setTrackInspectionModalOpen] = useState(false)
  const [wildlifeSafetyModalOpen, setWildlifeSafetyModalOpen] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const [d, em, ghat, cfg, incs] = await Promise.all([
        api.dashboard(),
        api.emergencyStatus().catch(() => null),
        api.ghatRisk().catch(() => null),
        api.stationMasterConfig().catch(() => null),
        api.emergencyIncidents().catch(() => []),
      ])
      setData(d)
      setEmergencyData(em)
      setGhatData(ghat)
      setSmConfig(cfg)
      if (incs && incs.length > 0) {
        setIncident(incs[0])
      }
      if (em?.mode === 'EMERGENCY') {
        setCockpitView('EMERGENCY')
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function onOptimized(_: OptimizeResult) {
    load()
  }

  function showQuickNotice(msg: string) {
    setQuickActionNotice(msg)
    setTimeout(() => setQuickActionNotice(null), 4000)
  }

  async function handleQuickProtect() {
    try {
      await api.emergencyProtect()
      const em = await api.emergencyStatus()
      setEmergencyData(em)
      showQuickNotice('Corridor Protected! Safety Bubble locked at Danger.')
    } catch (e) {
      console.error(e)
    }
  }

  async function handleQuickRescue() {
    try {
      await api.emergencyDispatch()
      const em = await api.emergencyStatus()
      setEmergencyData(em)
      showQuickNotice('Rescue Force & ARME Medical Van Dispatched!')
    } catch (e) {
      console.error(e)
    }
  }

  async function handleQuickRecover() {
    try {
      await api.emergencyRecover()
      const em = await api.emergencyStatus()
      setEmergencyData(em)
      showQuickNotice('CP-SAT Recovery Solver Re-optimized Network!')
    } catch (e) {
      console.error(e)
    }
  }

  async function triggerScenario(scenId: string, scenTitle: string) {
    try {
      await api.emergencySetScenario(scenId)
      await api.emergencySetMode('EMERGENCY')
      await load()
      setSimulatorModalOpen(false)
      setCockpitView('EMERGENCY')
      setMobileModalOpen(true)
      showQuickNotice(`🚨 Incident Triggered: ${scenTitle}. Mobile alert dispatched to Station Master SKLR.`)
    } catch (e) {
      console.error(e)
    }
  }

  const k = data?.kpis
  const sc = emergencyData?.active_scenario
  const isEmergency = emergencyData?.mode === 'EMERGENCY' || cockpitView === 'EMERGENCY'
  const riskScore = ghatData?.ghatRiskScore ?? 38
  const riskLevel = ghatData?.classification ?? 'MODERATE'

  const emergencyScenarios = [
    {
      id: 'rockfall',
      title: 'Ghat Corridor Rockfall + Track Obstruction',
      desc: 'Dislodged boulders at Yedakumari Cutting C74 (KM 74/2) on 1:50 steep grade.',
      severity: 'CRITICAL',
      isDefault: true,
    },
    {
      id: 'engine_failure',
      title: 'Locomotive Failure / Banker Trip',
      desc: 'Loss of tractive effort on 1 in 50 gradient between Sakleshpur and Donigal.',
      severity: 'HIGH',
      isDefault: false,
    },
    {
      id: 'ohe_trip',
      title: '25 kV OHE Catenary Snap / Tripping',
      desc: 'Traction Substation breaker trip at Sakleshpur TSS (KM 234.0).',
      severity: 'HIGH',
      isDefault: false,
    },
    {
      id: 'derailment_hazard',
      title: 'Train Derailment / Point Clearance Breach',
      desc: 'Wheels off track at Kadagaravalli trailing turnout requiring ART crane.',
      severity: 'CRITICAL',
      isDefault: false,
    },
    {
      id: 'landslide',
      title: 'Monsoon Landslide / Embankment Subsidence',
      desc: 'Pore pressure threshold breach near Gundya River gorge approach.',
      severity: 'CRITICAL',
      isDefault: false,
    },
    {
      id: 'signal_failure',
      title: 'Electronic Interlocking / Signal Blanking',
      desc: 'Track circuit S&T glitch forcing Starter and Advanced Starter to Red.',
      severity: 'MEDIUM',
      isDefault: false,
    },
    {
      id: 'flash_flood',
      title: 'Track Submersion / Culvert Flash Flood',
      desc: 'Water level exceeding Danger Mark at Bridge 92 pier.',
      severity: 'HIGH',
      isDefault: false,
    },
    {
      id: 'multi_asset_failure',
      title: 'Multi-Asset Failure (OHE + Track Fracture)',
      desc: 'Simultaneous contact wire drop and track circuit discontinuity.',
      severity: 'CRITICAL',
      isDefault: false,
    },
    {
      id: 'balasore_retrospective',
      title: 'Accident Retrospective: Balasore Point Mismatch',
      desc: 'Educational benchmark: Electronic Interlocking point-signal discrepancy.',
      severity: 'CRITICAL',
      isDefault: false,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Quick Action Toast */}
      {quickActionNotice && (
        <div className="fixed top-20 right-8 z-50 bg-[#14231b] border-2 border-rail-green text-rail-green px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 text-xs font-mono">
          <CheckCircle2 className="w-4 h-4" />
          {quickActionNotice}
        </div>
      )}

      {/* Header & Quick Action Buttons */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl font-700 text-white">Control Room Overview</h2>
            <button
              onClick={() => setLoginModalOpen(true)}
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-950/80 text-emerald-300 border border-emerald-700 hover:border-emerald-500 transition flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Role: <strong>Station Master (SKLR)</strong> · +91 ******573 [DEMO]</span>
            </button>
          </div>
          <p className="text-sm text-rail-muted mt-0.5">
            RailOpt AI — Intelligent Railway Maintenance, Operations, Safety &amp; Emergency Response OS
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <button
            onClick={() => {
              const el = document.getElementById('run-opt-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono tracking-wide transition shadow-lg shadow-emerald-950/60 flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>[ RUN AI OPTIMIZATION ]</span>
          </button>

          <button
            onClick={() => {
              const el = document.getElementById('advanced-decision-engine')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            className="h-9 px-3.5 rounded-lg bg-gradient-to-r from-indigo-900/90 to-violet-900/90 hover:from-indigo-800 hover:to-violet-800 text-indigo-200 border border-indigo-500/60 text-xs font-bold font-mono tracking-wide transition shadow-lg flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Brain className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>[ 🧠 ADVANCED DECISION ENGINE ]</span>
          </button>

          <Link
            to="/command-center"
            className="h-9 px-3.5 rounded-lg bg-rail-red hover:bg-red-600 text-white text-xs font-bold font-mono tracking-wide transition shadow-lg shadow-red-950/60 flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap animate-pulse"
          >
            <Siren className="w-3.5 h-3.5 shrink-0" />
            <span>[ 🚨 COMMAND CENTER ]</span>
          </Link>

          <button
            onClick={() => setTrackInspectionModalOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 border border-emerald-500/60 text-xs font-bold font-mono tracking-wide transition shadow-lg flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Scan className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>[ AI TRACK INSPECTION ]</span>
          </button>

          <button
            onClick={() => setWildlifeSafetyModalOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-amber-900/70 hover:bg-amber-800 text-amber-200 border border-amber-500/60 text-xs font-bold font-mono tracking-wide transition shadow-lg flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <span className="shrink-0">🐘</span>
            <span>[ AI WILDLIFE SAFETY ]</span>
          </button>

          <button
            onClick={() => setSimulatorModalOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold font-mono tracking-wide transition shadow-lg shadow-sky-950/60 flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>[ 🚨 EMERGENCY SIMULATOR ]</span>
          </button>

          <button
            onClick={() => {
              const el = document.getElementById('mobile-notification-panel')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            className="h-9 px-3.5 rounded-lg bg-emerald-950/90 hover:bg-emerald-900/90 text-emerald-300 border border-emerald-500/40 text-xs font-bold font-mono tracking-wide transition shadow-lg flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>[ 📱 MOBILE FCM PANEL ]</span>
          </button>
        </div>
      </div>

      {/* STATION MASTER COCKPIT BANNER (USER REQUIREMENT) */}
      <div className="rail-panel p-4 border-l-4 border-l-emerald-500 bg-gradient-to-r from-emerald-950/30 via-[#0e1613] to-[#0e1613] shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-950/80 border border-emerald-700 text-emerald-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-100">Station Master Cockpit — Sakleshpur (SKLR)</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                  DUTY CONTROLLER ACTIVE
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Officer: <strong className="text-slate-200">{smConfig?.officerName || 'K. Ramanathan'}</strong> • Mobile: <strong className="font-mono text-emerald-400">{smConfig?.maskedPhone || '+91 ******573'}</strong> • Target Response SLA: &lt;60s
              </p>
            </div>
          </div>

          {/* Normal vs Emergency Cockpit View Toggle */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setCockpitView('NORMAL')}
              className={`px-3 py-1.5 rounded transition ${
                cockpitView === 'NORMAL'
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🟢 NORMAL OPERATIONS
            </button>
            <button
              onClick={() => {
                setCockpitView('EMERGENCY')
                setMobileModalOpen(true)
              }}
              className={`px-3 py-1.5 rounded transition flex items-center gap-1.5 ${
                cockpitView === 'EMERGENCY'
                  ? 'bg-red-600 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Siren className="w-3.5 h-3.5" />
              🚨 EMERGENCY RESPONSE
            </button>
          </div>
        </div>
      </div>

      {/* LIVE SAFETY STATUS SECTION */}
      <div className="rail-panel p-4 border-l-4 border-l-emerald-500 bg-gradient-to-r from-emerald-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-800/80 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-3 w-3 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isEmergency ? 'bg-red-500' : 'bg-emerald-500'} opacity-75`} />
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isEmergency ? 'bg-red-500' : 'bg-emerald-500'}`} />
            </span>
            <span className="text-xs uppercase font-mono tracking-wider text-slate-400 font-bold">
              LIVE SAFETY STATUS:
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded font-mono font-bold ${
              isEmergency
                ? 'bg-red-950/80 text-red-400 border border-red-700'
                : 'bg-emerald-950/80 text-emerald-400 border border-emerald-700'
            }`}>
              {isEmergency ? '🚨 ACTIVE INCIDENT CONTAINMENT' : '🟢 NORMAL OPERATIONS MODE'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
            <span>Route: SBC → HAS → SKLR → SBHR → MAQ</span>
            <button
              onClick={load}
              className="text-slate-400 hover:text-white transition flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              Sync
            </button>
          </div>
        </div>

        {/* Live Safety Status Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {/* Active Warnings */}
          <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-semibold">
              <span>Active Warnings</span>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-xl font-bold text-amber-400 mt-1">2</div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">Monsoon Ghat Caution</div>
          </div>

          {/* Active Emergencies */}
          <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-semibold">
              <span>Active Emergencies</span>
              <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
            </div>
            <div className={`text-xl font-bold mt-1 ${isEmergency ? 'text-red-400' : 'text-slate-300'}`}>
              {isEmergency ? '1' : '0'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
              {isEmergency ? 'Corridor Locked' : 'No Critical Alarms'}
            </div>
          </div>

          {/* Blocked Tracks */}
          <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-semibold">
              <span>Blocked Tracks</span>
              <BlocksIcon className="w-3.5 h-3.5 text-orange-400" />
            </div>
            <div className="text-xl font-bold text-orange-400 mt-1">
              {isEmergency ? '1' : '0'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
              {isEmergency ? 'KM 74/2 Single Line' : 'All Clear'}
            </div>
          </div>

          {/* Electrical Faults */}
          <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-semibold">
              <span>Electrical Faults</span>
              <Zap className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1">0</div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">25kV TSS Normal</div>
          </div>

          {/* Ghat Risk Score Gauge */}
          <Link
            to="/ghat-safety"
            className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 hover:border-sky-500 transition group"
          >
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-semibold">
              <span>Ghat Risk Score</span>
              <Mountain className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-xl font-bold text-sky-400 mt-1 group-hover:text-white flex items-center gap-1.5">
              <span>{riskScore}</span>
              <span className="text-xs text-slate-500">/100</span>
            </div>
            <div className="text-[10px] text-amber-400 mt-0.5 font-semibold">
              {riskLevel} RISK →
            </div>
          </Link>

          {/* Trains at Risk / Protected */}
          <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-semibold">
              <span>Trains Shielded</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1">
              {isEmergency ? '3' : '0'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
              {isEmergency ? 'Safe at Loops / Stns' : 'Nominal Headway'}
            </div>
          </div>
        </div>
      </div>

      {/* Real Mobile Push Notification System Panel (FCM) */}
      <MobileNotificationPanel />

      {/* Advanced Computing, AI & Mathematical Optimization Decision Engine */}
      <div id="advanced-decision-engine">
        <AdvancedDecisionEngine />
      </div>

      {/* Routine AI Optimization Component */}
      <div id="run-opt-section">
        <RunOptimization onComplete={onOptimized} />
      </div>

      {/* KPI Cards & Normal Network Overview */}
      {loading || !k ? (
        <div className="text-rail-muted text-sm">Loading KPIs…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="Asset Availability" value={k.asset_availability_pct} suffix="%" icon={Gauge} tone="green" />
            <KpiCard label="Block Utilization" value={k.block_utilization_pct} suffix="%" icon={Activity} tone="green" />
            <KpiCard label="Critical Tasks" value={k.critical_tasks} icon={AlertTriangle} tone="red" />
            <KpiCard label="Overdue Tasks" value={k.overdue_tasks} icon={Clock} tone="amber" />
            <KpiCard label="Blocks Optimized" value={k.blocks_optimized} icon={BlocksIcon} tone="neutral" />
            <KpiCard label="Multi-Dept Blocks" value={k.multi_department_blocks} icon={Users} tone="green" />
            <KpiCard label="Train Conflicts Avoided" value={k.train_conflicts_avoided} icon={ShieldCheck} tone="green" />
            <KpiCard label="Tasks Scheduled" value={k.tasks_scheduled} suffix={`/ ${k.tasks_pending_total}`} icon={Activity} tone="neutral" />
          </div>

          <div className="rail-panel p-5">
            <h3 className="font-display font-600 text-white mb-4">Network Overview — Zones around SBC</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {data!.zones.map((z) => (
                <div key={z.zone} className="border border-rail-line rounded-lg p-3 bg-white/[0.015]">
                  <p className="text-xs text-rail-text font-500">{z.zone}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-rail-muted">Open tasks</span>
                    <span className="text-rail-text font-mono">{z.open_tasks}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-rail-muted">Overdue</span>
                    <span className="text-rail-amber font-mono">{z.overdue_tasks}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-rail-muted">Avg priority</span>
                    <span className="text-rail-green font-mono">{z.avg_priority}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* EMERGENCY SIMULATOR SCENARIO PICKER MODAL */}
      {simulatorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0b120f] border border-slate-700 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-red-950/30 via-slate-900 to-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-950/80 border border-red-700 text-red-400">
                  <Play className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Railway Emergency Simulation Lab</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Select a scenario to test automated detection, exact localization, SMS alert, and CP-SAT recovery.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSimulatorModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {emergencyScenarios.map(s => (
                  <div
                    key={s.id}
                    onClick={() => triggerScenario(s.id, s.title)}
                    className={`p-4 rounded-xl border transition cursor-pointer space-y-2 ${
                      s.isDefault
                        ? 'bg-red-950/30 border-red-500/80 hover:border-red-400 ring-1 ring-red-500/40'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        s.severity === 'CRITICAL' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}>
                        {s.severity}
                      </span>
                      {s.isDefault && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-700 font-bold">
                          PRIMARY DEMO SCENARIO
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-200 text-xs">{s.title}</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{s.desc}</p>
                    <div className="pt-2 flex justify-between items-center text-[10px] text-sky-400 font-mono">
                      <span>Click to Execute Scenario</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <MobileEmergencyAlertModal
        isOpen={mobileModalOpen}
        onClose={() => setMobileModalOpen(false)}
        incident={incident}
        onAcknowledgeSuccess={() => {
          showQuickNotice('Station Master SKLR Acknowledged! SLA response recorded.')
        }}
        onNavigateToCommandCenter={() => navigate('/command-center')}
      />

      <StationMasterLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        currentRole="Station Master (SKLR)"
        onSelectRole={(role, stn) => {
          showQuickNotice(`Active role switched to: ${role} (${stn})`)
        }}
      />

      <AITrackInspectionModal
        isOpen={trackInspectionModalOpen}
        onClose={() => setTrackInspectionModalOpen(false)}
        onFeedSuccess={(msg) => {
          showQuickNotice(msg)
          load()
        }}
        onEmergencySuccess={(msg) => {
          showQuickNotice(msg)
          load()
        }}
      />

      <WildlifeSafetyModal
        isOpen={wildlifeSafetyModalOpen}
        onClose={() => setWildlifeSafetyModalOpen(false)}
        onAlertSuccess={(msg) => {
          showQuickNotice(msg)
          load()
        }}
        onProtectSuccess={(msg) => {
          showQuickNotice(msg)
          load()
        }}
      />
    </div>
  )
}
