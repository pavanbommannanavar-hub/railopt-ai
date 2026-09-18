import React, { useState, useEffect } from 'react'
import {
  X, ChevronRight, ChevronLeft, Play, Pause, RotateCcw, CheckCircle2,
  AlertTriangle, ShieldAlert, Wrench, Layers, Train, Cpu, Sliders,
  ArrowRight, Sparkles, Database, Clock, Activity, FileText
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, WhyThisBlockResponse, NetworkCascadeRiskResponse, MaintenanceOpportunitiesResponse } from '../lib/api'

interface StoryStep {
  stepNumber: number
  title: string
  pillar: 'ASSET' | 'MINING' | 'OPTIMIZER' | 'ROBUSTNESS' | 'REPLANNING' | 'LEARNING'
  pillarColor: string
  summary: string
  details: {
    label: string
    value: string
    sub?: string
    isAccent?: boolean
  }[]
  metrics?: { label: string; value: string; delta?: string; color: string }[]
  deepLink: { url: string; label: string }
}

const DEMO_STEPS: StoryStep[] = [
  {
    stepNumber: 1,
    title: 'Asset Condition Deteriorates at KM 74.2',
    pillar: 'ASSET',
    pillarColor: 'border-rose-500/40 text-rose-400 bg-rose-950/40',
    summary: 'Corridor track sensor telemetry and ultrasonic testing flag high cumulative stress on Down Line rail segment at KM 74.2.',
    details: [
      { label: 'Asset Code', value: 'AST-TRK-74.2' },
      { label: 'Location', value: 'KM 74.2 Down Line (Ghat Approach)' },
      { label: 'Cumulative Loading', value: '48.2 MGT (Axle-load exposure)' },
      { label: 'Defect Type', value: 'Surface micro-fissure & weld fatigue' },
    ],
    metrics: [
      { label: 'Base Health Score', value: '42.5 / 100', color: 'text-amber-400' },
      { label: 'Track Ruling Gradient', value: '1:50 Steep Incline', color: 'text-rose-400' }
    ],
    deepLink: { url: '/asset-intelligence', label: 'Inspect Asset in Asset Intelligence' }
  },
  {
    stepNumber: 2,
    title: 'RailOpt Detects Increasing Failure Risk',
    pillar: 'ASSET',
    pillarColor: 'border-rose-500/40 text-rose-400 bg-rose-950/40',
    summary: 'The 3-tier ML engine computes Weibull survival prior, applies non-linear ML residual, and performs Bayesian evidence updating.',
    details: [
      { label: 'Weibull Prior Hazard', value: '0.412 (β=2.45 wear-out profile)' },
      { label: 'ML Residual Correction', value: '+0.082 (Curvature x Rain interaction)' },
      { label: 'Bayesian Evidence Update', value: 'Likelihood Ratio 2.8 (Ultrasonic flaw)' },
      { label: 'Posterior Failure Probability', value: '76.5% within 30 days', isAccent: true },
    ],
    metrics: [
      { label: '30-Day Failure Risk', value: '76.5%', delta: '+34.2% vs nominal', color: 'text-rose-400' },
      { label: 'Risk Trend', value: 'ACCELERATING', color: 'text-red-400' }
    ],
    deepLink: { url: '/asset-intelligence', label: 'View Failure Prediction Curve' }
  },
  {
    stepNumber: 3,
    title: 'Maintenance Task Created & Prioritized',
    pillar: 'ASSET',
    pillarColor: 'border-amber-500/40 text-amber-400 bg-amber-950/40',
    summary: 'Dynamic priority classification engine ingests risk and operational criticality, automatically generating urgent possession task.',
    details: [
      { label: 'Task ID', value: 'TSK-ENG-01' },
      { label: 'Title', value: 'Track Welded Rail Renewal & Ultrasonic Grinding' },
      { label: 'Department', value: 'Track / Civil Engineering' },
      { label: 'Required Duration', value: '90 minutes block possession' },
    ],
    metrics: [
      { label: 'Priority Score', value: '84.5 / 100', color: 'text-emerald-400' },
      { label: 'Overdue Status', value: '16 Days Past Due', color: 'text-amber-400' }
    ],
    deepLink: { url: '/maintenance', label: 'View in Maintenance Tasks' }
  },
  {
    stepNumber: 4,
    title: 'Possession Opportunity Search Initiated',
    pillar: 'MINING',
    pillarColor: 'border-sky-500/40 text-sky-400 bg-sky-950/40',
    summary: 'Opportunity mining engine scans corridor timetable to identify candidate possession windows with low passenger train conflict.',
    details: [
      { label: 'Candidate Block ID', value: 'BLK-SBC-HAS-03' },
      { label: 'Date & Time Slot', value: '2026-09-20 · 01:30 - 04:30' },
      { label: 'Available Window', value: '180 minutes available' },
      { label: 'Baseline Train Impact', value: '12 / 100 (Off-peak Night Mega Window)' },
    ],
    metrics: [
      { label: 'Block Feasibility', value: 'CLEARED', color: 'text-emerald-400' },
      { label: 'Conflict Headway', value: '35 min safe gap', color: 'text-sky-400' }
    ],
    deepLink: { url: '/block-planner', label: 'Open Block Planner Schedule' }
  },
  {
    stepNumber: 5,
    title: 'Nearby Tri-Department Tasks Identified',
    pillar: 'MINING',
    pillarColor: 'border-sky-500/40 text-sky-400 bg-sky-950/40',
    summary: 'Spatial-temporal cluster analysis detects pending Electrical OHE and Signalling tasks within 1.5 km of the target track section.',
    details: [
      { label: 'Department 1', value: 'Civil/Track: TSK-ENG-01 (KM 74.2 · 90 min)' },
      { label: 'Department 2', value: '25kV OHE: TSK-OHE-04 (KM 74.5 · 60 min)' },
      { label: 'Department 3', value: 'S&T Signalling: TSK-SNT-02 (KM 73.8 · 45 min)' },
      { label: 'Uncoordinated Baseline', value: 'Requires 3 separate line closures (195 min total downtime)' },
    ],
    metrics: [
      { label: 'Spatial Proximity', value: 'Within 700m radius', color: 'text-emerald-400' },
      { label: 'Coordinated Possessions', value: '3 Tasks Collocated', color: 'text-sky-400' }
    ],
    deepLink: { url: '/block-planner', label: 'Inspect Mined Opportunities' }
  },
  {
    stepNumber: 6,
    title: 'Tri-Department Bundling & Opportunity Scoring',
    pillar: 'MINING',
    pillarColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
    summary: 'RailOpt calculates a Maintenance Opportunity Score of 88.5/100, combining 3 independent possessions into ONE coordinated block.',
    details: [
      { label: 'Opportunity Score', value: '88.5 / 100 (High Synergy Combined Possession)', isAccent: true },
      { label: 'Bundled Block Duration', value: '110 minutes (Work executed in parallel)' },
      { label: 'Possessions Avoided', value: '2 redundant track possessions eliminated' },
      { label: 'Track Closure Hours Saved', value: '135 minutes (+2.25 hours corridor availability)' },
    ],
    metrics: [
      { label: 'Possession Savings', value: '135 min saved', color: 'text-emerald-400' },
      { label: 'Bundling Efficiency', value: '+41.5% Gain', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/block-planner', label: 'View Coordinated Possession Window' }
  },
  {
    stepNumber: 7,
    title: 'Timetable & Headway Constraints Enforced',
    pillar: 'OPTIMIZER',
    pillarColor: 'border-indigo-500/40 text-indigo-400 bg-indigo-950/40',
    summary: 'System checks single-line Ghat section occupancy, catching sidings, and schedules 20-minute clearance buffer around Karwar Express.',
    details: [
      { label: 'Corridor Section', value: 'Sakleshpur (SKLR) to Subrahmanya (SBHR)' },
      { label: 'Headway Rule', value: 'Mandatory 20-minute buffer before approaching express' },
      { label: 'OHE Isolation Sector', value: 'Sector SKLR-FP (Power de-energization verified)' },
      { label: 'Protected Trains', value: 'Train 16515 (Karwar Exp), BOXN-91 (Freight)' },
    ],
    metrics: [
      { label: 'Safety Buffer', value: '20 min locked', color: 'text-emerald-400' },
      { label: 'Isolation Status', value: 'POWER CLEAR', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/traction-ohe', label: 'Review Traction & 25kV OHE Isolation' }
  },
  {
    stepNumber: 8,
    title: 'CP-SAT Pareto Optimization Generates 3 Plans',
    pillar: 'OPTIMIZER',
    pillarColor: 'border-indigo-500/40 text-indigo-400 bg-indigo-950/40',
    summary: 'Google OR-Tools CP-SAT executes mathematical multi-objective integer programming, generating genuinely distinct non-dominated plans.',
    details: [
      { label: 'Plan A (Safety Max)', value: 'Risk -88.4% · Train Delay 32 min · 34 Tasks' },
      { label: 'Plan B (Balanced)', value: 'Risk -82.1% · Train Delay 9 min · 28 Tasks · RECOMMENDED', isAccent: true },
      { label: 'Plan C (Throughput Max)', value: 'Risk -71.5% · Train Delay 0 min · 22 Tasks' },
      { label: 'Solver Runtime', value: '< 0.05 seconds (Proven Mathematical Optimality)' },
    ],
    metrics: [
      { label: 'Pareto Plans', value: '3 Feasible Options', color: 'text-emerald-400' },
      { label: 'Hard Conflicts', value: '0 Conflicts', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/control-center', label: 'Inspect Pareto Frontier Chart' }
  },
  {
    stepNumber: 9,
    title: 'Trade-Off & Residual Risk Evaluation',
    pillar: 'OPTIMIZER',
    pillarColor: 'border-indigo-500/40 text-indigo-400 bg-indigo-950/40',
    summary: 'The system transparently displays mathematical trade-offs between asset risk clearance and train operational punctuality.',
    details: [
      { label: 'Plan A Trade-Off', value: 'Maximum safety clearance; slight passenger train holding' },
      { label: 'Plan B Trade-Off', value: 'Optimal multi-objective equilibrium; clears 82% risk with < 10m delay' },
      { label: 'Plan C Trade-Off', value: 'Zero train disruption; defers 6 non-critical tasks to next cycle' },
      { label: 'Asset Availability Impact', value: '+14.2 pts improvement across SWR network' },
    ],
    metrics: [
      { label: 'Plan B Availability Gain', value: '+14.2 pts AAI', color: 'text-emerald-400' },
      { label: 'Residual Risk Score', value: '18.2 / 100', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/control-center', label: 'View Metric Gauges' }
  },
  {
    stepNumber: 10,
    title: 'Monte Carlo Robustness & Overrun Simulation',
    pillar: 'ROBUSTNESS',
    pillarColor: 'border-purple-500/40 text-purple-400 bg-purple-950/40',
    summary: '200 stochastic simulation iterations evaluate uncertainty in crew speed, track packing duration, and weather variance.',
    details: [
      { label: 'Median P50 Delay', value: '8.4 minutes (Normal execution scenario)' },
      { label: 'P90 Worst-Case Delay', value: '14.2 minutes (Minor crew slowdown)' },
      { label: 'P95 Critical Delay', value: '18.5 minutes (Severe Ghat weather & equipment hitch)' },
      { label: 'Robustness Score', value: '92.4 / 100 (Schedule retains buffer under +30m overrun)' },
    ],
    metrics: [
      { label: 'P95 Critical Delay', value: '18.5 min', color: 'text-purple-400' },
      { label: 'Plan Robustness', value: '92.4% Feasible', color: 'text-emerald-400' }
    ],
    deepLink: { url: '/control-center', label: 'View Monte Carlo Distribution' }
  },
  {
    stepNumber: 11,
    title: 'Controller Selection: Plan B Authorized',
    pillar: 'OPTIMIZER',
    pillarColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
    summary: 'Section Controller and Station Master review Plan B as the recommended operational plan, preserving human-in-the-loop governance.',
    details: [
      { label: 'Selected Plan', value: 'Plan B — Maximum Maintenance Opportunity' },
      { label: 'Scheduled Block Window', value: '01:30 - 03:20 (110 minutes)' },
      { label: 'Departments Coordinated', value: 'Engineering, OHE Traction, S&T Signals' },
      { label: 'Human Authorization', value: 'Approved by Station Master (SKLR On Duty)' },
    ],
    metrics: [
      { label: 'Approval Status', value: 'AUTHORIZED', color: 'text-emerald-400' },
      { label: 'Safety Clamped', value: 'Signal at Danger', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/block-planner', label: 'View Approved Block Master' }
  },
  {
    stepNumber: 12,
    title: 'Explainable AI Answers the 6 "Why" Questions',
    pillar: 'OPTIMIZER',
    pillarColor: 'border-cyan-500/40 text-cyan-400 bg-cyan-950/40',
    summary: 'RailOpt generates an auditable, transparent explanation answering Why this asset, task, block, time, departments, and plan.',
    details: [
      { label: 'Why This Asset?', value: 'KM 74.2 Down Line carries 76.5% risk on steep 1:50 gradient' },
      { label: 'Why This Task?', value: 'TSK-ENG-01 is 16 days overdue; clears imminent Caution Order' },
      { label: 'Why This Block & Time?', value: 'Night slot (01:30-03:20) avoids peak express schedules' },
      { label: 'Why Tri-Department?', value: 'Bundling saves 135 minutes of duplicate track closures' },
    ],
    metrics: [
      { label: 'Explainability Audit', value: '100% Transparent', color: 'text-cyan-400' },
      { label: 'Feasibility Gate', value: '5/5 Passed', color: 'text-emerald-400' }
    ],
    deepLink: { url: '/block-planner', label: 'View Explainability Dossier' }
  },
  {
    stepNumber: 13,
    title: 'Event: Karwar Express Encounters +45m Delay',
    pillar: 'REPLANNING',
    pillarColor: 'border-amber-500/40 text-amber-400 bg-amber-950/40',
    summary: 'Real-time telemetry reports Train 16515 delayed by 45 minutes upstream. Its revised departure now intersects the scheduled 01:30 block.',
    details: [
      { label: 'Delayed Train', value: 'Train 16515 (Karwar Express)' },
      { label: 'Delay Magnitude', value: '+45 minutes (Signal check at Kunigal)' },
      { label: 'Revised Arrival at SKLR', value: '02:15 (Old schedule: 01:30)' },
      { label: 'Constraint Conflict', value: 'Directly violates 20-min safety clearance of scheduled block' },
    ],
    metrics: [
      { label: 'Disruption Status', value: 'CONFLICT DETECTED', color: 'text-amber-400' },
      { label: 'Buffer Breach', value: '-15 min buffer breach', color: 'text-rose-400' }
    ],
    deepLink: { url: '/replanning', label: 'Open Dynamic Replanning Engine' }
  },
  {
    stepNumber: 14,
    title: 'Dynamic Real-Time Replanning Reruns CP-SAT',
    pillar: 'REPLANNING',
    pillarColor: 'border-amber-500/40 text-amber-400 bg-amber-950/40',
    summary: 'The backend optimization engine recalculates the schedule, shifts the block forward to 02:45, and restores the 20-minute safety buffer.',
    details: [
      { label: 'Original Block Timing', value: '01:30 - 03:20 (110 min)' },
      { label: 'Revised Block Timing', value: '02:45 - 04:35 (110 min shifted forward)', isAccent: true },
      { label: 'Preserved Tasks', value: 'All 3 tri-department tasks preserved without cancellation' },
      { label: 'Safety Buffer Restored', value: 'Full 20-min buffer maintained before subsequent freight' },
    ],
    metrics: [
      { label: 'Replanning Speed', value: '0.04 seconds', color: 'text-emerald-400' },
      { label: 'Tasks Rescheduled', value: '100% Preserved', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/replanning', label: 'Review Dynamic Re-Plan' }
  },
  {
    stepNumber: 15,
    title: 'Asset Availability Index (AAI) Updated',
    pillar: 'LEARNING',
    pillarColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
    summary: 'System recalculates the corridor Asset Availability Index (AAI = Available Asset-Hours / Total Asset-Hours x 100).',
    details: [
      { label: 'Manual Planning Baseline AAI', value: '77.6% (Fragmented possessions & speed restrictions)' },
      { label: 'RailOpt Coordinated AAI', value: '91.8% (+14.2 pts higher asset availability)', isAccent: true },
      { label: 'Track Possession Time Saved', value: '2.25 hours preserved for active train movement' },
      { label: 'Avoided TSR Loss', value: 'Zero speed restrictions imposed on 1:50 Ghat incline' },
    ],
    metrics: [
      { label: 'Optimized AAI', value: '91.8%', delta: '+14.2 pts', color: 'text-emerald-400' },
      { label: 'Possession Hours Saved', value: '+2.25 hrs', color: 'text-cyan-400' }
    ],
    deepLink: { url: '/control-center', label: 'View AAI Dashboard Metric' }
  },
  {
    stepNumber: 16,
    title: 'Planned-vs-Actual Feedback Stored to Audit Log',
    pillar: 'LEARNING',
    pillarColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
    summary: 'The execution variance is logged to the closed-loop database, calibrating future duration predictions for similar Ghat renewals.',
    details: [
      { label: 'Planned Duration', value: '110 minutes' },
      { label: 'Actual Possession Used', value: '104 minutes (Finished 6 min ahead of buffer)' },
      { label: 'Pre-Maintenance Risk', value: '76.5 / 100 (HIGH)' },
      { label: 'Post-Maintenance Risk', value: '12.4 / 100 (CLEAR / FULL RECOVERY)', isAccent: true },
    ],
    metrics: [
      { label: 'Risk Reduction', value: '-83.8%', color: 'text-emerald-400' },
      { label: 'Calibration Feedback', value: 'STORED IN AUDIT', color: 'text-sky-400' }
    ],
    deepLink: { url: '/audit-learning', label: 'Inspect Audit Log & PVA History' }
  }
]

export default function SihDemoStoryModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [currentStepIdx, setCurrentStepIdx] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const currentStep = DEMO_STEPS[currentStepIdx]

  useEffect(() => {
    let timer: any
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentStepIdx(prev => {
          if (prev >= DEMO_STEPS.length - 1) {
            setIsPlaying(false)
            return prev
          }
          return prev + 1
        })
      }, 4500)
    }
    return () => clearInterval(timer)
  }, [isPlaying])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0b120e] border border-emerald-700/60 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-rail-line bg-[#070b08] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-600/60 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-600/50">
                  SIH26027
                </span>
                <h3 className="text-base font-bold text-white font-display">
                  RailOpt AI — 16-Step End-to-End Problem Demonstration Story
                </h3>
              </div>
              <p className="text-xs text-rail-muted font-mono mt-0.5">
                Ministry of Railways · Automatic Block Planning to Maximize Asset Availability
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-800/80 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Story Progress Bar */}
        <div className="px-6 pt-4 pb-2 bg-[#09100c] border-b border-rail-line">
          <div className="flex items-center justify-between text-xs font-mono mb-2">
            <span className="text-emerald-400 font-bold">
              STAGE {currentStep.stepNumber} OF {DEMO_STEPS.length}
            </span>
            <span className="text-slate-400">
              {Math.round(((currentStep.stepNumber) / DEMO_STEPS.length) * 100)}% COMPLETE
            </span>
          </div>
          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-cyan-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${(currentStep.stepNumber / DEMO_STEPS.length) * 100}%` }}
            />
          </div>

          {/* Micro Step Dots */}
          <div className="flex items-center justify-between mt-2 pt-1 overflow-x-auto pb-1 gap-1">
            {DEMO_STEPS.map((s, idx) => (
              <button
                key={s.stepNumber}
                onClick={() => setCurrentStepIdx(idx)}
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded transition ${
                  idx === currentStepIdx
                    ? 'bg-emerald-500 text-black font-bold ring-2 ring-emerald-400/50'
                    : idx < currentStepIdx
                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}
                title={s.title}
              >
                {s.stepNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <span className={`inline-block text-[11px] font-mono px-2.5 py-0.5 rounded-full border mb-2 font-bold ${currentStep.pillarColor}`}>
                {currentStep.pillar} ENGINE
              </span>
              <h4 className="text-xl font-bold text-white font-display">
                {currentStep.title}
              </h4>
              <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                {currentStep.summary}
              </p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {currentStep.details.map((d, i) => (
              <div
                key={i}
                className={`p-3.5 rounded-xl border ${
                  d.isAccent
                    ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                    : 'bg-slate-900/60 border-slate-800/80 text-slate-300'
                }`}
              >
                <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">{d.label}</div>
                <div className={`text-sm font-semibold mt-1 ${d.isAccent ? 'text-emerald-300 font-bold' : 'text-slate-100'}`}>
                  {d.value}
                </div>
              </div>
            ))}
          </div>

          {/* Key Metrics */}
          {currentStep.metrics && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              {currentStep.metrics.map((m, i) => (
                <div key={i} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">{m.label}</span>
                  <div className="text-right">
                    <span className={`text-base font-bold font-mono ${m.color}`}>{m.value}</span>
                    {m.delta && <span className="block text-[10px] text-emerald-400 font-mono">{m.delta}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="p-4 border-t border-rail-line bg-[#070b08] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{isPlaying ? 'Pause Auto-Play' : 'Auto-Play Story'}</span>
            </button>
            <button
              onClick={() => {
                setCurrentStepIdx(0)
                setIsPlaying(false)
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs font-mono transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <Link
              to={currentStep.deepLink.url}
              onClick={onClose}
              className="hidden sm:inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline font-mono ml-2"
            >
              <span>{currentStep.deepLink.label}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={currentStepIdx === 0}
              onClick={() => setCurrentStepIdx(prev => Math.max(0, prev - 1))}
              className="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs font-mono text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <button
              disabled={currentStepIdx === DEMO_STEPS.length - 1}
              onClick={() => setCurrentStepIdx(prev => Math.min(DEMO_STEPS.length - 1, prev + 1))}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-mono font-bold text-black disabled:opacity-30 disabled:pointer-events-none transition flex items-center gap-1"
            >
              <span>{currentStepIdx === DEMO_STEPS.length - 1 ? 'Finish' : 'Next Step'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
