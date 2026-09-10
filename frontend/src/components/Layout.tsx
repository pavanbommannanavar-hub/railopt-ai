import { ReactNode, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Wrench, Blocks as BlocksIcon, CalendarRange, CalendarDays,
  Sparkles, GitCompareArrows, Database, Map, Train, TowerControl, Presentation as PresentationIcon,
} from 'lucide-react'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/blocks', label: 'Block Planner', icon: BlocksIcon },
  { to: '/weekly', label: 'Weekly', icon: CalendarRange },
  { to: '/monthly', label: 'Monthly', icon: CalendarDays },
  { to: '/ai', label: 'AI Recommendations', icon: Sparkles },
  { to: '/simulation', label: 'Manual vs AI', icon: GitCompareArrows },
  { to: '/assets', label: 'Asset Health', icon: Train },
  { to: '/map', label: 'Zone Map', icon: Map },
  { to: '/data', label: 'Data Integration', icon: Database },
  { to: '/presentation', label: 'Presentation', icon: PresentationIcon },
]

export default function Layout({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="min-h-screen flex text-rail-text font-body">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-rail-line bg-[#0c1310] flex flex-col">
        <div className="px-5 py-5 border-b border-rail-line">
          <div className="flex items-center gap-2">
            <TowerControl className="w-6 h-6 text-rail-green" strokeWidth={2} />
            <span className="font-display font-700 text-lg tracking-tight text-white">RailOpt AI</span>
          </div>
          <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-rail-muted">
            KSR Bengaluru City Jn. — SBC
          </p>
        </div>
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive
                    ? 'bg-rail-green/10 text-rail-green border border-rail-green/25'
                    : 'text-rail-muted hover:text-rail-text hover:bg-white/[0.03] border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4" strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-rail-line">
          <div className="flex items-center gap-2 text-[11px] text-rail-amber">
            <span className="w-1.5 h-1.5 rounded-full bg-rail-amber blink-dot" />
            SYNTHETIC / DEMO DATA
          </div>
          <p className="mt-1 text-[10px] text-rail-muted leading-relaxed">
            No connection to real TMS/SMMS/TDMS/COA systems.
          </p>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 shrink-0 border-b border-rail-line bg-[#0c1310]/80 backdrop-blur flex items-center justify-between px-6">
          <div>
            <h1 className="font-display font-600 text-base text-white leading-tight">
              Krantivira Sangolli Rayanna Bengaluru City Junction
            </h1>
            <p className="text-[11px] text-rail-muted font-mono">Station Code: SBC · South Western Railway (context only)</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right font-mono text-sm text-rail-green">
              {now.toLocaleTimeString('en-IN', { hour12: false })}
              <div className="text-[10px] text-rail-muted">{now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto rail-grid-bg">
          <div className="max-w-[1400px] mx-auto px-6 py-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
