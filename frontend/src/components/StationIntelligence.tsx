import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X, Activity, ShieldCheck, AlertTriangle, Clock, Blocks as BlocksIcon,
  Sparkles, Train, Zap, Radio, CheckCircle2, ChevronRight, Layers,
  Compass, RefreshCw, Cpu, Flame, ExternalLink, ArrowRight, CheckCircle,
  AlertOctagon, Info, Sliders
} from 'lucide-react'
import { api, OptimizeResult } from '../lib/api'
import { StationData, getStationByCode, ROUTE_NETWORK } from '../lib/routeNetwork'

interface StationIntelligenceProps {
  stationCode: string | null
  isOpen: boolean
  onClose: () => void
  onNavigateTab?: (route: string) => void
}

export default function StationIntelligence({
  stationCode,
  isOpen,
  onClose,
  onNavigateTab,
}: StationIntelligenceProps) {
  const navigate = useNavigate()
  const [station, setStation] = useState<StationData | null>(null)
  const [showAllDefects, setShowAllDefects] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [optimizeResult, setOptimizeResult] = useState<OptimizeResult | null>(null)
  const [optimizeError, setOptimizeError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DEFECTS' | 'MAINTENANCE' | 'OPTIMIZATION'>('OVERVIEW')
  const [lastUpdated, setLastUpdated] = useState<string>('')

  useEffect(() => {
    if (stationCode) {
      const data = getStationByCode(stationCode) || ROUTE_NETWORK.stations[0]
      setStation(data)
      setShowAllDefects(false)
      setOptimizeResult(null)
      setOptimizeError(null)
      setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour12: false }) + ' IST')
    }
  }, [stationCode])

  if (!isOpen || !station) return null

  const handleRunOptimization = async () => {
    setOptimizing(true)
    setOptimizeError(null)
    setOptimizeResult(null)
    try {
      const result = await api.optimize()
      setOptimizeResult(result)
    } catch (err: any) {
      setOptimizeError(err.message || 'Optimization failed')
    } finally {
      setOptimizing(false)
    }
  }

  const handleActionNavigate = (path: string) => {
    onClose()
    if (onNavigateTab) {
      onNavigateTab(path)
    } else {
      navigate(path)
    }
  }

  const displayedDefects = showAllDefects
    ? station.activeDefects
    : station.activeDefects.slice(0, 3)

  const statusColorMap = {
    GREEN: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/60',
    YELLOW: 'text-amber-400 bg-amber-950/40 border-amber-800/60',
    RED: 'text-rose-400 bg-rose-950/40 border-rose-800/60',
    BLUE: 'text-sky-400 bg-sky-950/40 border-sky-800/60',
  }

  const severityBadgeMap = {
    CRITICAL: 'bg-rose-950/80 text-rose-300 border-rose-700/80 animate-pulse',
    HIGH: 'bg-amber-950/80 text-amber-300 border-amber-700/80',
    MEDIUM: 'bg-yellow-950/70 text-yellow-300 border-yellow-700/70',
    LOW: 'bg-slate-800 text-slate-300 border-slate-700',
  }

  const riskBadgeMap = {
    CRITICAL: 'bg-rose-950 text-rose-300 border-rose-600',
    HIGH: 'bg-orange-950 text-orange-300 border-orange-600',
    MODERATE: 'bg-amber-950 text-amber-300 border-amber-700',
    LOW: 'bg-emerald-950 text-emerald-300 border-emerald-700',
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-panel-title"
    >
      {/* Centered Modal / Panel Container */}
      <div
        className="relative bg-[#0b120e] border border-rail-line/90 rounded-xl shadow-2xl flex flex-col overflow-hidden text-rail-text font-body w-[95vw] md:w-[85vw] max-w-[820px] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ===================================================
            1. FIXED PANEL HEADER
            =================================================== */}
        <div className="shrink-0 px-5 py-3.5 bg-[#0e1713] border-b border-rail-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-950/70 border border-emerald-600/40 flex items-center justify-center shrink-0">
              <Train className="w-5 h-5 text-rail-green" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="station-panel-title"
                  className="font-display font-700 text-base md:text-lg text-white uppercase tracking-tight truncate"
                >
                  {station.name} ({station.stationCode})
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-700/80 font-bold shrink-0">
                  ● {station.operationalStatus}
                </span>
              </div>
              <p className="text-[11px] text-rail-muted font-mono flex items-center gap-1.5 truncate mt-0.5">
                <span className="text-white font-semibold">Station Intelligence</span>
                <span>•</span>
                <span className="truncate">{station.division}</span>
                <span>•</span>
                <span className="text-emerald-400 font-semibold">{station.railwayZone}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Station Intelligence Panel"
            className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition border border-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ===================================================
            2. SCROLLABLE CONTENT REGION (Vertical Only)
            =================================================== */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-5 space-y-4 custom-scrollbar">
          {/* 7. COMPACT KEY METRICS (2-column responsive grid) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-lg bg-[#0e1612] border border-rail-line">
              <div className="text-[10px] uppercase font-bold text-rail-muted tracking-wider flex items-center justify-between">
                <span>Asset Health</span>
                <Activity className="w-3 h-3 text-rail-green" />
              </div>
              <div className="mt-1 text-xl font-display font-700 text-rail-green">
                {station.assetHealthPct}%
              </div>
              <div className="text-[10px] text-slate-400 font-mono">Availability Index</div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#0e1612] border border-rail-line">
              <div className="text-[10px] uppercase font-bold text-rail-muted tracking-wider flex items-center justify-between">
                <span>Ghat Risk</span>
                <AlertTriangle className="w-3 h-3 text-amber-400" />
              </div>
              <div className="mt-1">
                <span className={`text-xs font-mono px-2 py-0.5 rounded border font-bold ${riskBadgeMap[station.riskLevel]}`}>
                  {station.riskLevel}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono mt-1">Ruling Gradient 1:50</div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#0e1612] border border-rail-line">
              <div className="text-[10px] uppercase font-bold text-rail-muted tracking-wider flex items-center justify-between">
                <span>Open Tasks</span>
                <Clock className="w-3 h-3 text-sky-400" />
              </div>
              <div className="mt-1 text-xl font-display font-700 text-sky-400">
                {String(station.openTasks).padStart(2, '0')}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">TMS / SMMS / TDMS</div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#0e1612] border border-rail-line">
              <div className="text-[10px] uppercase font-bold text-rail-muted tracking-wider flex items-center justify-between">
                <span>Active Blocks</span>
                <BlocksIcon className="w-3 h-3 text-amber-400" />
              </div>
              <div className="mt-1 text-xl font-display font-700 text-amber-400">
                {String(station.activeBlocks).padStart(2, '0')}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">Possessions in Force</div>
            </div>
          </div>

          {/* 8. STATION OVERVIEW */}
          <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2">
            <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
              <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-rail-green" /> Station Overview
              </span>
              <span className="text-[10px] font-mono text-emerald-400">
                KM {station.kmFromSbc} from SBC • Elev. {station.elevationMeters}m
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <span className="text-[10px] uppercase text-rail-muted block">Station Name</span>
                <span className="text-white font-semibold">{station.fullName}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-rail-muted block">Station Code</span>
                <span className="text-emerald-300 font-mono font-bold">{station.stationCode}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-rail-muted block">Division / Zone</span>
                <span className="text-slate-300">{station.division} • {station.railwayZone}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-rail-muted block">Current Operational Status</span>
                <span className="text-emerald-400 font-semibold font-mono">● {station.operationalStatus}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-rail-muted block">Asset Availability</span>
                <span className="text-white font-mono font-bold">{station.assetHealthPct}%</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-rail-muted block">Current Risk Level</span>
                <span className="text-amber-400 font-semibold font-mono">{station.riskLevel}</span>
              </div>
            </div>
          </div>

          {/* 9. TRACK & INFRASTRUCTURE */}
          <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2">
            <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
              <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400" /> Track &amp; Infrastructure
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {station.tracks} Tracks • {station.platforms} Platforms
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">Track Layout &amp; Status</span>
                <span className="text-slate-200">{station.trackStatus}</span>
              </div>
              <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">Block Sections</span>
                <span className="text-slate-200">{station.blockSections}</span>
              </div>
              <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">25 kV OHE Electrification</span>
                <span className="text-emerald-300 font-mono">{station.electrificationStatus}</span>
              </div>
              <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">Signalling System</span>
                <span className="text-slate-200">{station.signallingStatus}</span>
              </div>
              <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">Telecom &amp; OFC Trunk</span>
                <span className="text-slate-200">{station.telecomStatus}</span>
              </div>
              <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">Points &amp; Crossings</span>
                <span className="text-slate-200">{station.pointsAndCrossings}</span>
              </div>
            </div>
          </div>

          {/* 10. ASSET HEALTH */}
          <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2.5">
            <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
              <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-400" /> Asset Health Status
              </span>
              <div className="flex items-center gap-2 text-[10px] font-mono">
                <span className="text-emerald-400 flex items-center gap-1">● Normal</span>
                <span className="text-amber-400 flex items-center gap-1">● Warning</span>
                <span className="text-rose-400 flex items-center gap-1">● Critical</span>
                <span className="text-sky-400 flex items-center gap-1">● Maintenance</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {station.assetHealth.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded border text-xs flex items-start justify-between gap-2 ${statusColorMap[item.status]}`}
                >
                  <div>
                    <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                      <span>{item.name}</span>
                      <span className="text-[9px] font-mono uppercase px-1 rounded bg-black/40 border border-current">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{item.summary}</p>
                  </div>
                  <span className="font-mono font-bold text-xs shrink-0">{item.healthScore}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* 11. ACTIVE DEFECTS (Max 3 initially + toggle) */}
          <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2.5">
            <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-400" /> Active Defects
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-800">
                  {station.activeDefects.length} Recorded
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Showing {displayedDefects.length} of {station.activeDefects.length}
              </span>
            </div>

            <div className="space-y-2">
              {displayedDefects.map((d) => (
                <div
                  key={d.defectId}
                  className="p-2.5 rounded bg-black/40 border border-rail-line/70 hover:border-slate-700 transition space-y-1.5"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-rail-green">{d.defectId}</span>
                      <span className="text-xs font-semibold text-white">{d.defectType}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border font-bold uppercase ${severityBadgeMap[d.severity]}`}>
                        {d.severity}
                      </span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {d.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-300 font-mono">
                    <div>
                      <span className="text-[9px] text-rail-muted uppercase block">Asset</span>
                      <span className="truncate block text-slate-200">{d.assetAffected}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-rail-muted uppercase block">Location</span>
                      <span className="truncate block text-slate-200">{d.location}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-rail-muted uppercase block">Department</span>
                      <span className="text-sky-300">{d.responsibleDepartment}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-rail-muted uppercase block">Due</span>
                      <span className="text-amber-300">{d.dueDate}</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 bg-white/[0.02] p-1.5 rounded border border-white/[0.04] flex items-center gap-1.5">
                    <Info className="w-3 h-3 text-amber-400 shrink-0" />
                    <span><strong className="text-slate-300">Operational Impact:</strong> {d.operationalImpact}</span>
                  </div>
                </div>
              ))}
            </div>

            {station.activeDefects.length > 3 && (
              <div className="pt-1 text-center">
                <button
                  onClick={() => setShowAllDefects(!showAllDefects)}
                  className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 border border-slate-700 transition"
                >
                  {showAllDefects ? 'COLLAPSE DEFECTS' : `VIEW ALL DEFECTS (${station.activeDefects.length})`}
                </button>
              </div>
            )}
          </div>

          {/* 12. MAINTENANCE & 13. TRAIN IMPACT (Side-by-Side on md+) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* 12. MAINTENANCE */}
            <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2.5">
              <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
                <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" /> Maintenance Tasks
                </span>
                <span className="text-[10px] font-mono text-rail-green">
                  {station.maintenance.openTasksCount} Total Tasks
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                  <div className="text-[10px] text-rail-muted uppercase font-mono">Engineering</div>
                  <div className="text-base font-mono font-bold text-emerald-400">
                    {String(station.maintenance.engineeringTasks).padStart(2, '0')} tasks
                  </div>
                </div>
                <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                  <div className="text-[10px] text-rail-muted uppercase font-mono">Traction</div>
                  <div className="text-base font-mono font-bold text-sky-400">
                    {String(station.maintenance.tractionTasks).padStart(2, '0')} tasks
                  </div>
                </div>
                <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                  <div className="text-[10px] text-rail-muted uppercase font-mono">Signal &amp; Telecom</div>
                  <div className="text-base font-mono font-bold text-amber-400">
                    {String(station.maintenance.signalTelecomTasks).padStart(2, '0')} tasks
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono text-center pt-1">
                <div className="p-1 rounded bg-slate-900 border border-slate-800">
                  <span className="text-rail-muted block">Open</span>
                  <span className="text-white font-bold">{station.maintenance.openTasksCount}</span>
                </div>
                <div className="p-1 rounded bg-rose-950/40 border border-rose-900/60">
                  <span className="text-rose-400 block">Critical</span>
                  <span className="text-rose-300 font-bold">{station.maintenance.criticalTasksCount}</span>
                </div>
                <div className="p-1 rounded bg-amber-950/40 border border-amber-900/60">
                  <span className="text-amber-400 block">Overdue</span>
                  <span className="text-amber-300 font-bold">{station.maintenance.overdueTasksCount}</span>
                </div>
                <div className="p-1 rounded bg-emerald-950/40 border border-emerald-900/60">
                  <span className="text-emerald-400 block">Planned Blocks</span>
                  <span className="text-emerald-300 font-bold">{station.maintenance.requiredBlocksCount}</span>
                </div>
              </div>
            </div>

            {/* 13. TRAIN IMPACT */}
            <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2.5">
              <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
                <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5 text-sky-400" /> Train Impact
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  station.trainImpact.blockImpact === 'HIGH'
                    ? 'bg-rose-950 text-rose-300 border-rose-700'
                    : station.trainImpact.blockImpact === 'MEDIUM'
                    ? 'bg-amber-950 text-amber-300 border-amber-700'
                    : 'bg-emerald-950 text-emerald-300 border-emerald-700'
                }`}>
                  Impact: {station.trainImpact.blockImpact}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                  <div className="text-[10px] text-rail-muted uppercase font-mono">Affected Trains</div>
                  <div className="text-base font-mono font-bold text-white">
                    {String(station.trainImpact.affectedTrains).padStart(2, '0')}
                  </div>
                </div>
                <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                  <div className="text-[10px] text-rail-muted uppercase font-mono">Expected Delay</div>
                  <div className="text-base font-mono font-bold text-amber-400">
                    {String(station.trainImpact.expectedDelayMin).padStart(2, '0')} min
                  </div>
                </div>
                <div className="p-2 rounded bg-black/30 border border-rail-line/60">
                  <div className="text-[10px] text-rail-muted uppercase font-mono">Active Conflicts</div>
                  <div className="text-base font-mono font-bold text-rose-400">
                    {String(station.trainImpact.activeConflicts).padStart(2, '0')}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-300 bg-white/[0.02] p-2 rounded border border-white/[0.04]">
                <span className="text-[10px] text-rail-muted uppercase block font-mono">Timetable Traffic Summary</span>
                <span>{station.trainImpact.trainSummary}</span>
              </div>
            </div>
          </div>

          {/* 14. RAILOPT AI RECOMMENDATION & LIVE OPTIMIZATION */}
          <div className="p-4 rounded-lg bg-gradient-to-r from-emerald-950/30 via-[#101914] to-[#101914] border border-emerald-700/50 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rail-green" />
                <span className="font-display font-700 text-sm text-white tracking-tight">
                  🤖 RAILOPT AI RECOMMENDATION
                </span>
              </div>
              <button
                onClick={handleRunOptimization}
                disabled={optimizing}
                className="px-3.5 py-1.5 rounded-md bg-rail-green text-[#06140c] text-xs font-bold font-mono hover:brightness-110 active:scale-95 disabled:opacity-60 transition flex items-center gap-2 shadow-lg shadow-emerald-950/50"
              >
                {optimizing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{optimizing ? 'OPTIMIZING PIPELINE…' : 'RUN AI OPTIMIZATION'}</span>
              </button>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed font-sans bg-black/40 p-2.5 rounded border border-emerald-900/40">
              "{station.aiRecommendation}"
            </p>

            {optimizeError && (
              <div className="text-xs text-rose-400 bg-rose-950/40 p-2 rounded border border-rose-800">
                {optimizeError}
              </div>
            )}

            {optimizeResult && (
              <div className="p-3 rounded bg-emerald-950/40 border border-emerald-600/50 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-300 font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-rail-green" />
                    Optimization Run Complete ({optimizeResult.engine})
                  </span>
                  <span className="text-slate-400">Run ID: {optimizeResult.run_id.slice(0, 8)}…</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div className="p-1.5 bg-black/40 rounded">
                    <span className="text-[10px] text-rail-muted block">Tasks Considered</span>
                    <span className="text-white font-bold">{optimizeResult.considered_tasks}</span>
                  </div>
                  <div className="p-1.5 bg-black/40 rounded">
                    <span className="text-[10px] text-rail-muted block">Blocks Evaluated</span>
                    <span className="text-white font-bold">{optimizeResult.considered_blocks}</span>
                  </div>
                  <div className="p-1.5 bg-black/40 rounded">
                    <span className="text-[10px] text-rail-muted block">Tasks Scheduled</span>
                    <span className="text-rail-green font-bold">{optimizeResult.scheduled_count}</span>
                  </div>
                  <div className="p-1.5 bg-black/40 rounded">
                    <span className="text-[10px] text-rail-muted block">Multi-Dept Blocks</span>
                    <span className="text-rail-green font-bold">{optimizeResult.multi_department_blocks}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 15. AI DECISION EXPLANATION */}
          <div className="p-3.5 rounded-lg bg-[#0e1612] border border-rail-line space-y-2.5">
            <div className="flex items-center justify-between text-xs border-b border-rail-line/60 pb-2">
              <span className="font-bold text-white tracking-wide text-[11px] uppercase flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-rail-green" /> AI Decision Explanation
              </span>
              <span className="text-[10px] font-mono text-emerald-400">
                End-to-End Decision Chain
              </span>
            </div>

            {/* Visual Pipeline Hierarchy */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5 text-center text-[10px] font-mono">
              <div className="p-2 rounded bg-black/40 border border-slate-800">
                <span className="text-rail-muted block text-[9px]">ASSET</span>
                <span className="text-slate-200 font-bold truncate block">{station.aiDecisionExplanation.asset}</span>
              </div>
              <div className="p-2 rounded bg-black/40 border border-slate-800">
                <span className="text-rose-400 block text-[9px]">DEFECT</span>
                <span className="text-rose-200 font-bold truncate block">{station.aiDecisionExplanation.defect}</span>
              </div>
              <div className="p-2 rounded bg-black/40 border border-slate-800">
                <span className="text-amber-400 block text-[9px]">MAINTENANCE</span>
                <span className="text-amber-200 font-bold truncate block">{station.aiDecisionExplanation.maintenanceTask}</span>
              </div>
              <div className="p-2 rounded bg-black/40 border border-slate-800">
                <span className="text-sky-400 block text-[9px]">BLOCK</span>
                <span className="text-sky-200 font-bold truncate block">{station.aiDecisionExplanation.blockRequirement}</span>
              </div>
              <div className="p-2 rounded bg-black/40 border border-slate-800">
                <span className="text-orange-400 block text-[9px]">TRAIN IMPACT</span>
                <span className="text-orange-200 font-bold truncate block">{station.aiDecisionExplanation.trainImpact}</span>
              </div>
              <div className="p-2 rounded bg-emerald-950/50 border border-emerald-800">
                <span className="text-emerald-400 block text-[9px]">OPTIMIZATION</span>
                <span className="text-emerald-200 font-bold truncate block">{station.aiDecisionExplanation.aiOptimization}</span>
              </div>
              <div className="p-2 rounded bg-emerald-950/70 border border-emerald-600">
                <span className="text-emerald-300 block text-[9px]">AVAILABILITY</span>
                <span className="text-emerald-100 font-bold truncate block">{station.aiDecisionExplanation.assetAvailability}</span>
              </div>
            </div>

            <div className="text-xs text-slate-300 bg-white/[0.02] p-2.5 rounded border border-white/[0.04] leading-relaxed">
              <strong className="text-rail-green font-mono">Operational Rationale:</strong>{' '}
              {station.aiDecisionExplanation.rationale}
            </div>
          </div>
        </div>

        {/* ===================================================
            16. PANEL FOOTER (Fixed, Compact Action Buttons)
            17. LIVE / SIMULATED / SYNTHETIC STATUS
            =================================================== */}
        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#0a100d] border-t border-rail-line flex flex-col sm:flex-row items-center justify-between gap-2.5">
          {/* Status & Timestamp */}
          <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400 self-start sm:self-auto">
            <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/80 font-bold">
              ● {station.dataStatus}
            </span>
            <span className="text-slate-500">Last updated: {lastUpdated}</span>
          </div>

          {/* Action Buttons (Responsive wrapping, no overflow) */}
          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto justify-end">
            <button
              onClick={() => handleActionNavigate('/assets')}
              className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 hover:border-slate-600 text-xs font-mono text-slate-200 border border-slate-800 transition flex items-center gap-1"
            >
              <span>ASSETS</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
            <button
              onClick={() => handleActionNavigate('/maintenance')}
              className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 hover:border-slate-600 text-xs font-mono text-slate-200 border border-slate-800 transition flex items-center gap-1"
            >
              <span>MAINTENANCE</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
            <button
              onClick={() => handleActionNavigate('/blocks')}
              className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 hover:border-slate-600 text-xs font-mono text-slate-200 border border-slate-800 transition flex items-center gap-1"
            >
              <span>BLOCKS</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
            <button
              onClick={() => handleActionNavigate('/simulation')}
              className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 hover:border-slate-600 text-xs font-mono text-slate-200 border border-slate-800 transition flex items-center gap-1"
            >
              <span>CONFLICTS</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
