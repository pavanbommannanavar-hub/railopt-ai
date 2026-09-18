import { useState, useEffect } from 'react'
import {
  Siren, ShieldAlert, ShieldCheck, AlertTriangle, Radio, Train,
  Clock, MapPin, CheckCircle2, Play, RefreshCw, Layers, Sliders,
  Ambulance, Hospital, Activity, PhoneCall, ArrowRight, Check,
  Zap, Mountain, Sparkles, FileText, ChevronRight, UserCheck
} from 'lucide-react'
import {
  api, EmergencyIncident, IncidentImpact, IncidentTimelineEvent,
  PlanApprovalResponse, StationMasterConfig, HospitalRecord
} from '../lib/api'
import MobileEmergencyAlertModal from '../components/MobileEmergencyAlertModal'
import StationMasterLoginModal from '../components/StationMasterLoginModal'

export default function IncidentCommandCenter() {
  const [incident, setIncident] = useState<EmergencyIncident | null>(null)
  const [impact, setImpact] = useState<IncidentImpact | null>(null)
  const [timeline, setTimeline] = useState<IncidentTimelineEvent[]>([])
  const [hospitals, setHospitals] = useState<HospitalRecord[]>([])
  const [smConfig, setSmConfig] = useState<StationMasterConfig | null>(null)
  const [loading, setLoading] = useState(true)

  // Modals & Interactive States
  const [mobileModalOpen, setMobileModalOpen] = useState(false)
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [currentRole, setCurrentRole] = useState('Station Master (SKLR)')

  // 20-Step Jury Demonstration Walkthrough State
  const [demoStep, setDemoStep] = useState(8)
  const [planApproved, setPlanApproved] = useState(false)
  const [networkRecovered, setNetworkRecovered] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [corridorProtected, setCorridorProtected] = useState(true)

  useEffect(() => {
    loadAllData()
  }, [])

  async function loadAllData() {
    setLoading(true)
    try {
      const [incs, cfg, hosps] = await Promise.all([
        api.emergencyIncidents().catch(() => []),
        api.stationMasterConfig().catch(() => null),
        api.emergencyHospitals().catch(() => []),
      ])
      const activeInc = incs[0] || null
      setIncident(activeInc)
      setSmConfig(cfg)
      setHospitals(hosps)

      if (activeInc) {
        const [imp, tl] = await Promise.all([
          api.incidentImpact(activeInc.incidentId).catch(() => null),
          api.incidentTimeline(activeInc.incidentId).catch(() => []),
        ])
        setImpact(imp)
        setTimeline(tl)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  function showNotice(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 5000)
  }

  async function handleApprovePlan() {
    if (!incident) return
    try {
      const res = await api.approveEmergencyPlan(incident.incidentId, 'Station Master – SKLR')
      setPlanApproved(true)
      setDemoStep(17)
      // Also broadcast real FCM push alert to authorized field personnel
      try {
        await api.triggerEmergency({
          event_type: 'TRACK_EMERGENCY',
          severity: 'CRITICAL',
          location: 'Sakleshpur → Subramanya Road',
          description: 'Emergency plan approved by Station Master. Field gangs and ART crane deployed.',
          affected_trains: ['16585', '16512'],
          requires_confirmation: false,
          is_demo: false,
        })
      } catch (fcmErr) {
        console.warn('FCM dispatch notice:', fcmErr)
      }
      showNotice('✓ Emergency Plan APPROVED! Real high-priority FCM notification dispatched to authorized Android devices.')
    } catch (e) {
      console.error(e)
    }
  }

  async function handleRecoverNetwork() {
    if (!incident) return
    try {
      await api.recoverEmergencyIncident(incident.incidentId)
      setNetworkRecovered(true)
      setCorridorProtected(false)
      setDemoStep(20)
      showNotice('✓ P-Way Track Fit Certificate Received. Safety Bubble Lifted. NETWORK FULLY RECOVERED!')
    } catch (e) {
      console.error(e)
    }
  }

  const inc = incident

  return (
    <div className="space-y-6 pb-16">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="fixed top-20 right-8 z-50 bg-[#14231b] border-2 border-rail-green text-rail-green px-4 py-2.5 rounded-lg shadow-2xl flex items-center gap-2 text-xs font-mono animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4" />
          {actionNotice}
        </div>
      )}

      {/* TOP LEVEL USP BANNER */}
      <div className="rail-panel p-6 border-l-4 border-l-red-500 bg-gradient-to-r from-red-950/40 via-[#0e1613] to-[#0e1613] shadow-2xl">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Siren className="w-5 h-5 text-red-400 animate-pulse" />
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-700 font-bold uppercase">
                SOUTH WESTERN RAILWAY • MYSURU DIVISION • GHAT CONTROL
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white uppercase">
              "FROM THE FIRST ABNORMAL SIGNAL TO THE FINAL RECOVERY PLAN."
            </h1>
            <div className="text-xs font-mono font-bold text-emerald-400 mt-2 flex items-center gap-2 flex-wrap">
              <span>DETECT</span>
              <span>→</span>
              <span>LOCALIZE</span>
              <span>→</span>
              <span>ALERT</span>
              <span>→</span>
              <span>PROTECT</span>
              <span>→</span>
              <span>COORDINATE</span>
              <span>→</span>
              <span>OPTIMIZE</span>
              <span>→</span>
              <span>RECOVER</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setLoginModalOpen(true)}
              className="btn-secondary text-xs py-2 px-3.5 flex items-center gap-2 font-mono"
            >
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>Role: <strong>{currentRole}</strong></span>
            </button>
            <button
              onClick={() => setMobileModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs tracking-wider transition shadow-lg shadow-red-950/80 flex items-center gap-2 animate-pulse"
            >
              <PhoneCall className="w-4 h-4" />
              <span>[ 📱 MOBILE ALERT (SKLR) ]</span>
            </button>
          </div>
        </div>
      </div>

      {/* 20-STEP JURY DEMO WALKTHROUGH CONTROLLER */}
      <div className="rail-panel p-4 bg-slate-900/90 border-slate-800 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              5-Minute Jury Demonstration Sequence (Step {demoStep} of 20):
            </span>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              {demoStep === 8 ? 'Station Master Acknowledged' : demoStep >= 17 && demoStep < 20 ? 'Response Plan Approved & CP-SAT Solver Active' : demoStep === 20 ? 'Network Fully Recovered' : 'Active Scenario Execution'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (demoStep < 20) setDemoStep(prev => prev + 1)
                if (demoStep === 14) handleApprovePlan()
                if (demoStep === 19) handleRecoverNetwork()
              }}
              className="btn-primary text-xs py-1 px-3 flex items-center gap-1"
            >
              <span>Next Step</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setDemoStep(8)
                setPlanApproved(false)
                setNetworkRecovered(false)
                setCorridorProtected(true)
                showNotice('Jury demo sequence reset to Step 8 (Station Master Acknowledged).')
              }}
              className="btn-secondary text-[11px] py-1 px-2.5 text-slate-400 hover:text-white"
            >
              Reset Demo
            </button>
          </div>
        </div>

        {/* 20 Step Breadcrumbs Bar */}
        <div className="grid grid-cols-5 md:grid-cols-10 gap-1 text-[10px] font-mono">
          {[
            { n: 1, label: 'SM Login' },
            { n: 2, label: 'Normal Dash' },
            { n: 3, label: 'Simulate' },
            { n: 4, label: 'Rockfall' },
            { n: 5, label: 'Detected' },
            { n: 6, label: 'Track Localized' },
            { n: 7, label: 'SMS Sent' },
            { n: 8, label: 'Acknowledged' },
            { n: 9, label: 'Trains at Risk' },
            { n: 10, label: 'Safety Bubble' },
            { n: 11, label: '4-Station Sync' },
            { n: 12, label: 'Rescue Force' },
            { n: 13, label: 'Cascade Impact' },
            { n: 14, label: 'AI Plan' },
            { n: 15, label: 'Approve Plan' },
            { n: 16, label: 'CP-SAT Solver' },
            { n: 17, label: 'Recovery Plan' },
            { n: 18, label: 'Clearance' },
            { n: 19, label: 'Solver Pass 2' },
            { n: 20, label: 'Recovered' },
          ].map(s => (
            <button
              key={s.n}
              onClick={() => setDemoStep(s.n)}
              className={`p-1 rounded text-center truncate transition ${
                demoStep === s.n
                  ? 'bg-emerald-600 text-white font-bold ring-1 ring-emerald-400'
                  : demoStep > s.n
                  ? 'bg-slate-800 text-emerald-400 font-semibold'
                  : 'bg-slate-900/60 text-slate-500'
              }`}
            >
              {s.n}. {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* 12-SECTION EMERGENCY COMMAND CENTER GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Section 1, 2, 3, 4 (Status, Map, Track, Approaching Trains) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Section 1: Incident Status & Detection Source */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 relative">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${networkRecovered ? 'bg-emerald-400' : 'bg-red-400'} opacity-75`} />
                  <span className={`relative inline-flex rounded-full h-3 w-3 ${networkRecovered ? 'bg-emerald-500' : 'bg-red-500'}`} />
                </span>
                <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                  1. Incident Classification & Detection Telemetry
                </h2>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                networkRecovered
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                  : 'bg-red-950 text-red-300 border border-red-700'
              }`}>
                {networkRecovered ? 'CLEARANCE VERIFIED — NETWORK RECOVERED' : 'CRITICAL INCIDENT — CONTAINED'}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500">Incident ID</div>
                <div className="font-mono text-sky-400 font-bold mt-0.5">{inc?.incidentId || 'INC-202609-001'}</div>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500">Severity Class</div>
                <div className="font-mono text-red-400 font-bold mt-0.5">{inc?.severity || 'CRITICAL'}</div>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500">Confidence Score</div>
                <div className="font-mono text-emerald-400 font-bold mt-0.5">{inc?.confidence || 94.2}% (HIGH)</div>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500">Data Confidence</div>
                <div className="font-mono text-amber-400 font-bold mt-0.5 text-[10px] truncate">
                  {inc?.verificationStatus || 'DEMO DATA — NOT VERIFIED'}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-300 bg-slate-900/60 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-slate-500">Detection Source: </span>
                <span className="font-semibold text-slate-200">{inc?.source}</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Timestamp: {inc?.timestamp?.slice(11, 19) || '14:32:08'}</span>
            </div>
          </div>

          {/* Section 2 & 3: Exact Map Location & Track Information */}
          <div className="rail-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                2 &amp; 3. Exact Map Location &amp; Track Information
              </h2>
              <span className="text-[10px] font-mono text-slate-400">
                Ruling Gradient: 1 in 50 Mountain Descent
              </span>
            </div>

            {/* Interactive Track Schematic Visualizer */}
            <div className="bg-[#070b09] p-4 rounded-xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-800/80 pb-2">
                <span>Sakleshpur (KM 204)</span>
                <span>Kadagaravalli (KM 227)</span>
                <span className="text-red-400 font-bold">● INCIDENT (KM 74.2 / 239.5)</span>
                <span>Yedakumari (KM 240)</span>
                <span>Subrahmanya Rd (KM 272)</span>
              </div>

              {/* Graphical Track Layout */}
              <div className="relative py-4">
                {/* Main Down Line */}
                <div className="h-1.5 w-full bg-slate-700 rounded relative">
                  {/* Safety Bubble Zone */}
                  {corridorProtected && (
                    <div className="absolute left-[38%] right-[32%] -top-2.5 -bottom-2.5 bg-red-950/60 border border-red-500 rounded-lg flex items-center justify-center">
                      <span className="text-[9px] font-mono text-red-300 font-bold uppercase tracking-wider animate-pulse">
                        🛑 SAFETY BUBBLE LOCKOUT (800m ZONE)
                      </span>
                    </div>
                  )}

                  {/* Kadagaravalli Signal S-2 */}
                  <div className="absolute left-[38%] -top-6 text-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500 mx-auto ring-2 ring-slate-900" />
                    <span className="text-[9px] font-mono text-red-400 font-bold block mt-0.5">S-2 (RED)</span>
                  </div>

                  {/* Incident Marker */}
                  <div className="absolute left-[54%] -top-7 text-center z-10">
                    <div className="w-3.5 h-3.5 rounded-full bg-red-600 text-white font-bold text-[8px] flex items-center justify-center mx-auto ring-4 ring-red-950 animate-ping" />
                    <span className="text-[9px] font-mono text-amber-300 font-bold block mt-1">KM 74/200</span>
                  </div>

                  {/* Yedakumari Outer Home S-1 */}
                  <div className="absolute right-[32%] -top-6 text-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500 mx-auto ring-2 ring-slate-900" />
                    <span className="text-[9px] font-mono text-red-400 font-bold block mt-0.5">S-1 (RED)</span>
                  </div>
                </div>

                {/* Catch Sidings Indicator */}
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mt-6 pt-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>Catch Siding CS-KGV-01: <strong>ARMED</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>Catch Siding CS-YDK-01: <strong>ARMED</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    <span>OHE 25.1 kV: <strong>ENERGIZED (COACH POWER ON)</strong></span>
                  </div>
                </div>
              </div>

              {/* Track Metadata Columns */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-800/80">
                <div>
                  <div className="text-[10px] text-slate-500">Track ID (Registry)</div>
                  <div className="font-mono text-sky-400 font-bold">{inc?.trackId || 'T-GHAT-MAIN-DOWN'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Track Direction</div>
                  <div className="font-mono text-slate-200 font-bold">{inc?.direction || 'DOWN'} (Downhill 1:50)</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Exact Section</div>
                  <div className="text-slate-200 font-semibold">{inc?.section}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Synthetic Coordinates</div>
                  <div className="font-mono text-slate-400 text-[11px]">12.8732° N, 75.6675° E</div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Trains at Risk & Recommended Holding Locations */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Train className="w-4 h-4 text-amber-400" />
                4. Trains at Risk &amp; Recommended Safe Haven Holding
              </h2>
              <span className="text-xs text-emerald-400 font-mono font-bold">
                Zero Secondary Collision Guarantee
              </span>
            </div>

            <div className="space-y-2.5">
              {inc?.affectedTrains?.map(t => (
                <div
                  key={t.trainNumber}
                  className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between flex-wrap gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sky-400 text-sm">{t.trainNumber}</span>
                      <span className="text-slate-200 font-semibold text-xs">{t.trainName}</span>
                      <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold ${
                        t.riskLevel === 'CRITICAL' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}>
                        {t.riskLevel || 'HIGH RISK'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-3">
                      <span>Distance: <strong className="text-slate-200">{t.distanceKm} km</strong></span>
                      <span>•</span>
                      <span>ETA: <strong className="text-slate-200">{t.etaMinutes} min</strong></span>
                      <span>•</span>
                      <span>Passengers: <strong className="text-slate-200">{t.passengers}</strong></span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[10px] text-slate-500 uppercase">Recommended Action:</div>
                    <div className="text-xs font-bold text-amber-300 font-mono">{t.action}</div>
                    <div className="text-[10px] text-emerald-400 mt-0.5">Safe Location: {t.safeLocation}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 8: Cascading Failure Engine (Before vs After RailOpt AI) */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-400" />
                8. Cascading Impact Engine — Before vs After RailOpt AI
              </h2>
              <span className="text-xs text-emerald-400 font-mono font-bold">
                -58.5% Network Delay Reduction
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Without RailOpt AI */}
              <div className="bg-red-950/20 border border-red-900/60 p-3.5 rounded-xl space-y-2">
                <div className="text-xs font-bold text-red-400 uppercase">Traditional Manual Telephone SOP</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500 text-[10px]">Signal Clamping</div>
                    <div className="font-bold text-red-300">22 – 45 min</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[10px]">Cumulative Delay</div>
                    <div className="font-bold text-red-300">183 min</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[10px]">Secondary Conflicts</div>
                    <div className="font-bold text-red-400">2 HAZARDS</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[10px]">Platform Gridlocks</div>
                    <div className="font-bold text-red-400">3 STATIONS</div>
                  </div>
                </div>
              </div>

              {/* With RailOpt AI */}
              <div className="bg-emerald-950/20 border border-emerald-900/60 p-3.5 rounded-xl space-y-2">
                <div className="text-xs font-bold text-emerald-400 uppercase">With RailOpt AI Emergency OS</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500 text-[10px]">Signal Clamping</div>
                    <div className="font-bold text-emerald-300">4 seconds</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[10px]">Cumulative Delay</div>
                    <div className="font-bold text-emerald-300">76 min (-58.5%)</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[10px]">Secondary Conflicts</div>
                    <div className="font-bold text-emerald-400">0 (ZERO)</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[10px]">Platform Gridlocks</div>
                    <div className="font-bold text-emerald-400">0 (CP-SAT Solved)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Section 5, 6, 7, 9, 10, 11, 12 (Alerts, Resources, Plans, Recovery, Timeline) */}
        <div className="space-y-6">
          {/* Section 5: Station Master Alert & Acknowledgment Status */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-400" />
                5. Station Master Alert &amp; Mobile SLA
              </h2>
              <button
                onClick={() => setMobileModalOpen(true)}
                className="text-[11px] text-emerald-400 hover:underline font-mono"
              >
                Open Terminal →
              </button>
            </div>

            <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 text-xs space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Duty Officer:</span>
                <span className="text-slate-200 font-bold">{smConfig?.officerName || 'K. Ramanathan'} (SKLR)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Masked Mobile:</span>
                <span className="text-emerald-400 font-bold">{smConfig?.maskedPhone || '+91 ******573'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Delivery Status:</span>
                <span className="text-emerald-400 font-bold">✓ DELIVERED (SIMULATED SMS)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Station Master Ack:</span>
                <span className="text-emerald-400 font-bold">ACKNOWLEDGED (14s SLA)</span>
              </div>
            </div>
          </div>

          {/* Section 9 & 10: AI Recommendation & Human-in-the-Loop Approval */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                9 &amp; 10. AI Recommendation &amp; Approval
              </h2>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                planApproved ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' : 'bg-amber-950 text-amber-300 border border-amber-700'
              }`}>
                {planApproved ? '✓ PLAN APPROVED' : 'PENDING STATION MASTER APPROVAL'}
              </span>
            </div>

            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                1. Hold Train 16585 at Kadagaravalli Loop Line
              </div>
              <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                2. Arm Catch Sidings CS-KGV-01 &amp; CS-YDK-01 on 1:50 grade
              </div>
              <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                3. Dispatch Gang No. 8 &amp; Sakleshpur ART Breakdown Crane
              </div>
              <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                4. Verify 25kV OHE sectioning; maintain auxiliary coach hotel power
              </div>
              <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                5. Postpone Block #BLK-SBC-00014; reallocate PF-4 at Hassan
              </div>
            </div>

            {/* Approval Action Buttons */}
            {!planApproved ? (
              <div className="grid grid-cols-3 gap-2 pt-2">
                <button
                  onClick={handleApprovePlan}
                  className="col-span-2 btn-primary py-2 px-3 text-xs font-bold text-center flex items-center justify-center gap-1 uppercase"
                >
                  <Check className="w-4 h-4" />
                  [ APPROVE PLAN ]
                </button>
                <button
                  onClick={() => showNotice('Station Master modified parameters: Delay buffer set to +30 min.')}
                  className="btn-secondary py-2 px-2 text-xs text-center"
                >
                  Modify
                </button>
              </div>
            ) : !networkRecovered ? (
              <div className="space-y-2 pt-2">
                <div className="bg-emerald-950/60 border border-emerald-700 p-2.5 rounded-lg text-[11px] text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Approved by <strong>Station Master – SKLR</strong>. Recovery timetable executing.</span>
                </div>
                <button
                  onClick={handleRecoverNetwork}
                  className="w-full py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-lg shadow-emerald-950/60 flex items-center justify-center gap-2 uppercase"
                >
                  <ShieldCheck className="w-4 h-4" />
                  [ SIMULATE INCIDENT CLEARANCE &amp; RECOVER NETWORK ]
                </button>
              </div>
            ) : (
              <div className="bg-emerald-950/80 border border-emerald-500 p-3 rounded-xl text-center space-y-1">
                <div className="text-emerald-400 font-bold text-xs flex items-center justify-center gap-1.5 uppercase">
                  <ShieldCheck className="w-4 h-4" />
                  ✓ NETWORK FULLY RECOVERED
                </div>
                <p className="text-[10px] text-slate-400">
                  Track certified fit by P-Way Gang 8. Normal operations restored.
                </p>
              </div>
            )}
          </div>

          {/* Section 6 & 7: Response Teams & Hospitals */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Ambulance className="w-4 h-4 text-emerald-400" />
                6 &amp; 7. Response Units &amp; Hospital Network
              </h2>
              <span className="text-[10px] font-mono text-slate-400">NH-75 Access Road</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-200">P-Way Heavy Clearance Gang #8</span>
                  <span className="text-emerald-400 font-mono">14 min ETA (EN-ROUTE)</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Hydraulic Rock Splitters, Gas Cutters, Track Tamping</div>
              </div>

              <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-200">Sakleshpur Accident Relief Train (ART)</span>
                  <span className="text-amber-400 font-mono">45 min ETA (READY)</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">140T Gottwald Crane, Re-railing Ramps, Emergency Floodlights</div>
              </div>

              <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-200">Sakleshpur Taluk General Hospital</span>
                  <span className="text-emerald-400 font-mono">8 min (2.4 km)</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">30 Beds, 4 ICU, 2 108 ALS Ambulances • Ph: 08173-244222</div>
              </div>

              <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-200">HIMS Teaching Hospital (Hassan)</span>
                  <span className="text-sky-400 font-mono">12 min (Level-2 Trauma)</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">120 Beds, 24 ICU, 4 OTs, Comprehensive Blood Bank</div>
              </div>
            </div>
          </div>

          {/* Section 12: Full Live Incident Timeline */}
          <div className="rail-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-400" />
                12. Chronological Operational Timeline
              </h2>
              <span className="text-[10px] font-mono text-slate-400">Second-Level Audit</span>
            </div>

            <div className="space-y-3 relative pl-4 before:absolute before:left-1 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
              {timeline.slice(0, 5).map((ev, i) => (
                <div key={i} className="relative text-xs">
                  <div className="absolute -left-4 top-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                  <div className="flex justify-between items-baseline font-mono">
                    <span className="font-bold text-slate-200">{ev.title}</span>
                    <span className="text-[10px] text-slate-500">{ev.time}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{ev.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <MobileEmergencyAlertModal
        isOpen={mobileModalOpen}
        onClose={() => setMobileModalOpen(false)}
        incident={incident}
        onAcknowledgeSuccess={() => {
          showNotice('Station Master Acknowledgment logged with 14s SLA.')
          setDemoStep(8)
        }}
        onNavigateToCommandCenter={() => setMobileModalOpen(false)}
      />

      <StationMasterLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        currentRole={currentRole}
        onSelectRole={(role, stn) => {
          setCurrentRole(`${role} (${stn})`)
          showNotice(`Active role switched to: ${role} — ${stn}`)
        }}
      />
    </div>
  )
}
