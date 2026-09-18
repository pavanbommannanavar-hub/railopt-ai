import { ReactNode, useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Wrench, Blocks as BlocksIcon, CalendarRange, CalendarDays,
  Sparkles, GitCompareArrows, Database, Map, Train, TowerControl, Presentation as PresentationIcon,
  Siren, Network, Zap, CloudRain, BellRing, HeartPulse, Sliders, FileText,
  ShieldCheck, ShieldAlert, Mountain, UserCheck, Crosshair, Menu, X
} from 'lucide-react'
import { api, GhatRiskResponse, EmergencyStatusResponse } from '../lib/api'
import StationMasterLoginModal from './StationMasterLoginModal'
import RailwayCopilotModal from './RailwayCopilotModal'
import SihDemoStoryModal from './SihDemoStoryModal'

interface NavItem {
  to: string
  label: string
  icon: any
  badge?: string
  isEmergency?: boolean
  isSpecial?: boolean
}

const OPERATIONS_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/maintenance', label: 'Maintenance Tasks', icon: Wrench },
  { to: '/blocks', label: 'Block Planner', icon: BlocksIcon },
  { to: '/weekly', label: 'Weekly Schedule', icon: CalendarRange },
  { to: '/monthly', label: 'Monthly Master', icon: CalendarDays },
  { to: '/ai', label: 'AI Recommendations', icon: Sparkles },
  { to: '/simulation', label: 'Manual vs AI', icon: GitCompareArrows },
  { to: '/assets', label: 'Asset Health', icon: Train },
  { to: '/map', label: 'Zone Map', icon: Map },
  { to: '/data', label: 'Data Integration', icon: Database },
  { to: '/presentation', label: 'Executive Deck', icon: PresentationIcon },
]

const SAFETY_OS_NAV: NavItem[] = [
  { to: '/command-center', label: 'Incident Command Center', icon: Siren, isEmergency: true, badge: '12-SEC' },
  { to: '/track-inspection', label: 'AI Track Inspection', icon: Crosshair, badge: 'AI-GIS', isSpecial: true },
  { to: '/wildlife-safety', label: 'AI Wildlife Track Safety', icon: ShieldAlert, badge: 'ECO-AI', isSpecial: true },
  { to: '/emergency', label: 'Emergency Response', icon: Siren, isEmergency: true },
  { to: '/digital-twin', label: 'Network Digital Twin', icon: Network, badge: 'SWR 1:50' },
  { to: '/traction-ohe', label: 'Traction & 25kV OHE', icon: Zap },
  { to: '/ghat-safety', label: 'Ghat Safety Intel', icon: CloudRain, badge: 'IoT' },
  { to: '/alert-center', label: 'Alert Center & Roles', icon: BellRing, badge: '4-Stn' },
  { to: '/emergency-resources', label: 'Emergency Resources', icon: HeartPulse },
  { to: '/simulator', label: 'What-If Simulator', icon: Sliders },
  { to: '/incident-history', label: 'Incident History & Audit', icon: FileText },
]

export default function Layout({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(new Date())
  const [ghatData, setGhatData] = useState<GhatRiskResponse | null>(null)
  const [emergencyData, setEmergencyData] = useState<EmergencyStatusResponse | null>(null)
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [copilotModalOpen, setCopilotModalOpen] = useState(false)
  const [sihDemoModalOpen, setSihDemoModalOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname])

  useEffect(() => {
    async function loadTelemetry() {
      try {
        const [g, em] = await Promise.all([
          api.ghatRisk().catch(() => null),
          api.emergencyStatus().catch(() => null),
        ])
        if (g) setGhatData(g)
        if (em) setEmergencyData(em)
      } catch (e) {
        // silent fallback
      }
    }
    loadTelemetry()
    const interval = setInterval(loadTelemetry, 15000)
    return () => clearInterval(interval)
  }, [location.pathname])

  const isEmergency = emergencyData?.mode === 'EMERGENCY'
  const ghatScore = ghatData?.ghatRiskScore ?? 38
  const ghatLevel = ghatData?.classification ?? 'MODERATE'

  return (
    <div className="min-h-screen flex text-rail-text font-body bg-[#080d0b]">
      {/* Mobile Backdrop Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`w-64 shrink-0 border-r border-rail-line bg-[#0a100d] flex flex-col h-screen z-50 transition-transform duration-200 ease-in-out ${
          mobileNavOpen
            ? 'fixed inset-y-0 left-0 translate-x-0 shadow-2xl'
            : '-translate-x-full lg:translate-x-0 fixed lg:sticky top-0'
        }`}
      >
        {/* Brand Header — Standardized to h-16 (64px) for pixel-perfect alignment with toolbar */}
        <div className="h-16 px-5 border-b border-rail-line flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <TowerControl className="w-5 h-5 text-rail-green shrink-0" strokeWidth={2} />
              <span className="font-display font-700 text-lg tracking-tight text-white truncate">RailOpt AI</span>
            </div>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-rail-muted font-mono truncate">
              SWR MYSURU · BENGALURU
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700 block">
                SIH26027
              </span>
              <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block mt-0.5">
                MoR AI
              </span>
            </div>
            <button
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Close navigation drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 py-3 px-2 space-y-3 overflow-y-auto custom-scrollbar">
          {/* Section 1: Operations & Maintenance */}
          <div>
            <div className="px-3 mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Operations & Maintenance</span>
              <span className="text-slate-600 font-mono">11</span>
            </div>
            <div className="space-y-0.5">
              {OPERATIONS_NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-1.5 rounded-md text-xs transition-colors ${
                      isActive
                        ? 'bg-rail-green/15 text-rail-green border border-rail-green/30 font-semibold'
                        : 'text-rail-muted hover:text-slate-200 hover:bg-white/[0.03] border border-transparent'
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span className="truncate">{label}</span>
                  </div>
                </NavLink>
              ))}
            </div>
          </div>

          {/* ============================================================
              KSR TO MANGLORE — SINGLE SIDEBAR NAVIGATION ITEM
              Placement: Executive Deck -> 🚆 KSR TO MANGLORE -> Safety & Emergency OS
              ============================================================ */}
          <div className="pt-0.5 pb-0.5">
            <NavLink
              to="/ksr-to-mangalore"
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-1.5 rounded-md text-xs transition-colors ${
                  isActive
                    ? 'bg-rail-green/15 text-rail-green border border-rail-green/30 font-semibold'
                    : 'text-rail-muted hover:text-slate-200 hover:bg-white/[0.03] border border-transparent'
                }`
              }
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-xs shrink-0">🚆</span>
                <span className="truncate font-semibold tracking-tight">KSR TO MANGLORE</span>
              </div>
            </NavLink>
          </div>

          {/* Section 2: Safety & Emergency OS */}
          <div>
            <div className="px-3 mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-red-400/90">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                Safety & Emergency OS
              </span>
              <span className="text-red-400/70 font-mono">{SAFETY_OS_NAV.length}</span>
            </div>
            <div className="space-y-0.5">
              {SAFETY_OS_NAV.map(({ to, label, icon: Icon, badge, isEmergency: isEm }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-1.5 rounded-md text-xs transition-colors ${
                      isActive
                        ? isEm
                          ? 'bg-red-950/40 text-red-400 border border-red-700 font-bold'
                          : 'bg-sky-950/40 text-sky-400 border border-sky-700 font-semibold'
                        : isEm
                          ? 'text-red-300 hover:text-red-200 hover:bg-red-950/30 border border-red-900/50 bg-red-950/15'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.03] border border-transparent'
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isEm ? 'text-red-400' : 'text-sky-400'}`} strokeWidth={2} />
                    <span className="truncate">{label}</span>
                  </div>
                  {badge && (
                    <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                      {badge}
                    </span>
                  )}
                  {isEm && (
                    <span className="flex h-2 w-2 relative shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rail-red opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rail-red" />
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-rail-line bg-[#070b09] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-slate-400">CORRIDOR</span>
            <span className="text-emerald-400 font-bold">SBC ↔ MAQ (356 KM)</span>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-slate-400">DATA REGISTRY</span>
            <span className="text-sky-400">AUTHORITATIVE SWR</span>
          </div>
          <div className="pt-1 flex items-center gap-1.5 text-[9px] text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            Decision-Support Only · Non-Commanding
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ============================================================
            1. TOP HEADER — CLEAN UP
            Shows ONLY: KSR Bengaluru City Junction (SBC)
            Optional Subtitle: South Western Railway • Bengaluru Division
            ============================================================ */}
        <header className="h-16 shrink-0 border-b border-rail-line bg-[#0a100d]/95 backdrop-blur flex items-center justify-between px-3 sm:px-4 md:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 mr-2">
            {/* Hamburger Button on Mobile / Tablet (< lg) */}
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg transition shrink-0"
              aria-label="Open navigation drawer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="font-display font-700 text-sm sm:text-base md:text-lg text-white leading-tight truncate">
                  KSR Bengaluru City Junction (SBC)
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-400 border border-emerald-500/40 hidden xl:inline-flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  SIH26027 · Ministry of Railways
                </span>
              </div>
              <p className="text-[11px] text-rail-muted font-mono hidden sm:block truncate">
                Automatic Block Planning to Maximize Asset Availability · SWR Bengaluru Division
              </p>
            </div>
          </div>

          {/* Right Header Status Telemetry */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* SIH26027 16-Step Demo Story Button */}
            <button
              onClick={() => setSihDemoModalOpen(true)}
              className="h-8 shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 rounded bg-amber-950/70 border border-amber-500/60 hover:bg-amber-900/70 text-amber-300 text-xs transition font-mono shadow-sm"
              title="Run SIH26027 16-Step End-to-End Problem Demonstration Story"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
              <span className="font-bold hidden xs:inline sm:inline">SIH Demo</span>
              <span className="font-bold hidden sm:inline">Story</span>
            </button>

            {/* Railway AI Copilot Button */}
            <button
              onClick={() => setCopilotModalOpen(true)}
              className="h-8 shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 rounded bg-emerald-950/60 border border-emerald-600/50 hover:bg-emerald-900/60 text-emerald-300 text-xs transition font-mono shadow-sm"
              title="Open RailOpt AI Copilot Assistant"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin-slow shrink-0" />
              <span className="font-bold hidden xs:inline sm:inline">AI Copilot</span>
            </button>

            {/* Station Master Role Badge */}
            <button
              onClick={() => setLoginModalOpen(true)}
              className="hidden xl:flex h-8 shrink-0 items-center gap-2 px-2.5 rounded bg-slate-900 border border-slate-800 hover:border-emerald-500 text-xs transition font-mono"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-400">Duty:</span>
              <span className="font-bold text-emerald-300">Station Master (SKLR)</span>
              <span className="text-[10px] text-slate-500">+91 ******573</span>
            </button>

            {/* Ghat Risk Badge */}
            <NavLink
              to="/ghat-safety"
              className="hidden lg:flex h-8 shrink-0 items-center gap-1.5 px-2.5 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs transition font-mono"
            >
              <Mountain className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-slate-400">Ghat:</span>
              <span className={`font-bold ${
                ghatLevel === 'CRITICAL' ? 'text-red-400' : ghatLevel === 'HIGH' ? 'text-orange-400' : 'text-emerald-400'
              }`}>
                {ghatScore} ({ghatLevel})
              </span>
            </NavLink>

            {/* Mode Indicator */}
            <div className="h-8 shrink-0 flex items-center gap-1.5 px-2.5 rounded bg-slate-900 border border-slate-800 text-xs font-mono">
              <span className={`w-2 h-2 rounded-full shrink-0 ${isEmergency ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`} />
              <span className="text-slate-400 hidden sm:inline">Mode:</span>
              <span className={`font-bold ${isEmergency ? 'text-red-400' : 'text-emerald-400'}`}>
                {isEmergency ? 'EMERGENCY' : 'NORMAL'}
              </span>
            </div>

            {/* Live Clock */}
            <div className="h-8 shrink-0 flex flex-col justify-center text-right font-mono text-xs text-rail-green pl-2.5 border-l border-slate-800">
              <div className="font-bold leading-tight">{now.toLocaleTimeString('en-IN', { hour12: false })}</div>
              <div className="text-[9px] text-slate-500 leading-tight">
                {now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto rail-grid-bg min-w-0">
          <div className="w-full max-w-[1600px] mx-auto px-3.5 sm:px-5 md:px-6 py-4 sm:py-6 min-w-0">
            {children}
          </div>
        </main>
      </div>

      {/* Station Master Role Login Modal */}
      <StationMasterLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        currentRole="Station Master (SKLR)"
        onSelectRole={() => {}}
      />

      {/* Railway AI Copilot Interactive Modal */}
      <RailwayCopilotModal
        isOpen={copilotModalOpen}
        onClose={() => setCopilotModalOpen(false)}
      />

      {/* SIH26027 16-Step Problem Demonstration Story Modal */}
      <SihDemoStoryModal
        isOpen={sihDemoModalOpen}
        onClose={() => setSihDemoModalOpen(false)}
      />
    </div>
  )
}

