import { useEffect, useState } from 'react'
import { AlertTriangle, Brain, Cpu, Layers, TrendingUp, Rocket, ArrowRight } from 'lucide-react'
import { api, SimulationResponse } from '../lib/api'

const CARD = 'bg-rail-panel border border-rail-line rounded-lg p-5'

export default function Presentation() {
  const [sim, setSim] = useState<SimulationResponse | null>(null)

  useEffect(() => {
    api.simulation().then(setSim).catch(() => {})
  }, [])

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="font-display text-xl text-white">Hackathon Presentation</h2>
        <p className="text-sm text-rail-muted mt-1">
          RailOpt AI — AI-Powered Automatic Block Planning for Maximizing Asset Availability at
          KSR Bengaluru City Junction (SBC). All figures below are computed live from the
          synthetic dataset and the current optimizer run — nothing on this page is hard-coded.
        </p>
      </div>

      <Section icon={AlertTriangle} title="Problem" color="text-rail-red">
        Engineering, Signal &amp; Telecommunication, and Traction Distribution departments plan
        maintenance blocks independently. That decentralized process produces duplicate blocks
        for the same corridor, avoidable train conflicts, and unnecessarily long asset downtime —
        because no single system sees defects, asset risk, the timetable, and block availability
        together at once.
      </Section>

      <Section icon={Brain} title="Solution" color="text-rail-green">
        RailOpt AI ingests simulated TMS, SMMS, TDMS and Control Office (COA) feeds into one
        Common Maintenance Database, scores every task with a transparent AI priority engine,
        estimates asset failure risk with a demo ML model, and hands the whole candidate set to
        Google OR-Tools CP-SAT, which finds the block allocation that maximizes coordinated,
        low-train-impact maintenance under hard safety constraints.
      </Section>

      <Section icon={Layers} title="Innovation — Multi-Department Coordination" color="text-rail-amber">
        The optimizer doesn't just schedule tasks — it looks for tasks from different departments
        that share a zone, are safety-compatible, and fit inside one block, and merges them into a
        single coordinated possession instead of three separate ones. See{' '}
        <span className="text-rail-text">AI Recommendations</span> and{' '}
        <span className="text-rail-text">Manual vs AI</span> for live examples.
      </Section>

      <Section icon={Cpu} title="Technology" color="text-sky-400">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
          {['React + TypeScript + Tailwind', 'FastAPI + Pydantic', 'SQLite (Postgres-ready schema)', 'Google OR-Tools CP-SAT', 'Scikit-learn risk model', 'Recharts', 'Leaflet / OpenStreetMap', 'Synthetic data generator'].map((t) => (
            <div key={t} className="text-xs bg-black/20 border border-rail-line rounded px-3 py-2 text-rail-text">{t}</div>
          ))}
        </div>
      </Section>

      <Section icon={TrendingUp} title="Results (this run)" color="text-rail-green">
        {sim ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
            <Stat label="Blocks reduced" value={`${sim.improvement.blocks_reduced_pct}%`} />
            <Stat label="Block-hours reduced" value={`${sim.improvement.block_hours_reduced_pct}%`} />
            <Stat label="Train conflicts reduced" value={`${sim.improvement.train_conflicts_reduced_pct}%`} />
            <Stat label="Availability gain" value={`+${sim.improvement.availability_gain_pct_points} pts`} />
          </div>
        ) : (
          <p className="text-xs text-rail-muted mt-2">Run an optimization on the Dashboard to populate live results here.</p>
        )}
      </Section>

      <Section icon={Rocket} title="Future" color="text-purple-400">
        With authorized access and validated safety sign-off, the same architecture accepts real
        TMS/SMMS/TDMS/COA feeds behind the existing Data Integration Layer — no redesign needed,
        since simulated connectors and real ones share the same Common Maintenance Database
        schema. Any production rollout would require formal safety certification and Indian
        Railways authorization; this prototype issues no real operational instructions.
      </Section>

      <div className={CARD}>
        <p className="text-xs text-rail-muted flex items-center gap-2">
          <ArrowRight className="w-3.5 h-3.5" /> This is a prototype using synthetic / demonstration
          data only. It has no real-time connection to any Indian Railways or South Western
          Railway system.
        </p>
      </div>
    </div>
  )
}

function Section({ icon: Icon, title, color, children }: { icon: any; title: string; color: string; children: React.ReactNode }) {
  return (
    <div className={CARD}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${color}`} />
        <h3 className="font-display text-sm text-white">{title}</h3>
      </div>
      <div className="text-sm text-rail-muted leading-relaxed">{children}</div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-black/20 border border-rail-line rounded px-3 py-3 text-center">
      <div className="text-lg font-mono text-rail-green">{value}</div>
      <div className="text-[10px] text-rail-muted mt-1 uppercase tracking-wide">{label}</div>
    </div>
  )
}
