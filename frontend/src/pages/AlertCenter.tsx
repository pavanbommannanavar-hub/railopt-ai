import { useEffect, useState } from 'react'
import {
  Bell, Siren, CheckCircle2, ShieldAlert, Send, Clock, UserCheck,
  AlertTriangle, Radio, Shield, PhoneCall, Building2, RefreshCw, Flame
} from 'lucide-react'
import {
  api, EmergencyIncident, MultiAgencyContact, FourStationNetwork
} from '../lib/api'

export default function AlertCenter() {
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([])
  const [multiAgency, setMultiAgency] = useState<MultiAgencyContact[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedInc, setSelectedInc] = useState<EmergencyIncident | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  async function loadData() {
    setLoading(true)
    try {
      const [incs, ma] = await Promise.all([
        api.emergencyIncidents(),
        api.emergencyMultiAgency(),
      ])
      setIncidents(incs)
      setMultiAgency(ma)
      if (incs.length > 0) setSelectedInc(incs[0])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  function showNotice(msg: string) {
    setActionNotice(msg)
    setTimeout(() => setActionNotice(null), 4000)
  }

  async function handleAcknowledge() {
    if (!selectedInc) return
    try {
      const res = await api.acknowledgeAlert(selectedInc.incidentId, 'Station Master — On Duty')
      showNotice(res.message)
      await loadData()
    } catch (e) {
      console.error(e)
    }
  }

  async function handleEscalate() {
    if (!selectedInc) return
    try {
      const res = await api.escalateAlert(selectedInc.incidentId)
      showNotice(`Escalated to ${res.escalatedRecipient}`)
      await loadData()
    } catch (e) {
      console.error(e)
    }
  }

  if (loading || !selectedInc) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-rail-red animate-spin" />
      </div>
    )
  }

  const fsn = selectedInc.fourStationNetwork

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="fixed top-20 right-8 z-50 bg-[#16251e] border-2 border-rail-green text-rail-green px-5 py-3 rounded-lg shadow-2xl flex items-center gap-3 backdrop-blur text-xs font-mono">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-rail-red bg-gradient-to-r from-red-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-rail-red uppercase tracking-wide">
              <Siren className="w-4 h-4" />
              FOUR-STATION ALERT NETWORK &amp; MULTI-AGENCY ESCALATION OS
            </div>
            <h2 className="text-2xl font-display font-700 text-white mt-1">
              Automated Railway Dispatch &amp; Role-Based Alert Routing
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              Ranked by operational responsibility, section, train-control relevance, and response jurisdiction.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAcknowledge}
              className="px-4 py-2 bg-rail-green text-black font-700 text-xs rounded hover:brightness-110 transition flex items-center gap-1.5"
            >
              <UserCheck className="w-4 h-4" />
              Acknowledge as Station Master
            </button>
            <button
              onClick={handleEscalate}
              className="px-3 py-2 bg-rail-amber text-black font-700 text-xs rounded hover:brightness-110 transition flex items-center gap-1.5"
            >
              <AlertTriangle className="w-4 h-4" />
              Simulate Timeout Escalation
            </button>
          </div>
        </div>
      </div>

      {/* FOUR-STATION ALERT NETWORK CARDS (USER REQUIREMENT #8) */}
      <div className="rail-panel p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h3 className="font-display font-600 text-white text-sm flex items-center gap-2">
              <Radio className="w-4 h-4 text-sky-400" />
              🚨 ALERT DISTRIBUTION — Four Relevant Operational Control Points
            </h3>
            <p className="text-xs text-rail-muted">
              Dynamically localized to Sakleshpur–Subrahmanya Ghat corridor incident: {selectedInc.title}
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-1 rounded bg-sky-500/20 text-sky-400">
            ESCALATION STATUS: LEVEL {selectedInc.escalationLevel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Primary */}
          <div className="p-4 rounded-xl bg-black/40 border-2 border-rail-red/80 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rail-red text-white font-700">
                1. PRIMARY CONTROL
              </span>
              <span className="text-[10px] font-mono text-rail-green font-700">
                {fsn.primaryControl.ackStatus}
              </span>
            </div>
            <h4 className="text-sm font-700 text-white font-display">{fsn.primaryControl.stationName} ({fsn.primaryControl.stationCode})</h4>
            <p className="text-[10px] font-mono text-rail-muted">{fsn.primaryControl.division}</p>
            <p className="text-xs text-rail-amber font-body">{fsn.primaryControl.role}</p>
            <div className="pt-2 border-t border-rail-line text-[11px] text-white">
              Action: {fsn.primaryControl.action}
            </div>
          </div>

          {/* Secondary */}
          <div className="p-4 rounded-xl bg-black/40 border-2 border-rail-amber/80 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rail-amber text-black font-700">
                2. SECONDARY CONTROL
              </span>
              <span className="text-[10px] font-mono text-rail-green font-700">
                {fsn.secondaryControl.ackStatus}
              </span>
            </div>
            <h4 className="text-sm font-700 text-white font-display">{fsn.secondaryControl.stationName} ({fsn.secondaryControl.stationCode})</h4>
            <p className="text-[10px] font-mono text-rail-muted">{fsn.secondaryControl.division}</p>
            <p className="text-xs text-sky-400 font-body">{fsn.secondaryControl.role}</p>
            <div className="pt-2 border-t border-rail-line text-[11px] text-white">
              Action: {fsn.secondaryControl.action}
            </div>
          </div>

          {/* Upstream */}
          <div className="p-4 rounded-xl bg-black/40 border border-rail-line space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-700">
                3. UPSTREAM STATION
              </span>
              <span className="text-[10px] font-mono text-rail-green font-700">
                {fsn.upstreamStation.ackStatus}
              </span>
            </div>
            <h4 className="text-sm font-700 text-white font-display">{fsn.upstreamStation.stationName} ({fsn.upstreamStation.stationCode})</h4>
            <p className="text-[10px] font-mono text-rail-muted">{fsn.upstreamStation.division}</p>
            <p className="text-xs text-rail-muted font-body">{fsn.upstreamStation.role}</p>
            <div className="pt-2 border-t border-rail-line text-[11px] text-white">
              Action: {fsn.upstreamStation.action}
            </div>
          </div>

          {/* Downstream */}
          <div className="p-4 rounded-xl bg-black/40 border border-rail-line space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-700">
                4. DOWNSTREAM STATION
              </span>
              <span className="text-[10px] font-mono text-rail-green font-700">
                {fsn.downstreamStation.ackStatus}
              </span>
            </div>
            <h4 className="text-sm font-700 text-white font-display">{fsn.downstreamStation.stationName} ({fsn.downstreamStation.stationCode})</h4>
            <p className="text-[10px] font-mono text-rail-muted">{fsn.downstreamStation.division}</p>
            <p className="text-xs text-rail-muted font-body">{fsn.downstreamStation.role}</p>
            <div className="pt-2 border-t border-rail-line text-[11px] text-white">
              Action: {fsn.downstreamStation.action}
            </div>
          </div>
        </div>
      </div>

      {/* 2-COLUMN: ON-DUTY PERSONNEL ROLES & CONCISE AI ALERT NOTIFICATION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* On-Duty Personnel Directory & Alert Lifecycle */}
        <div className="rail-panel p-5 space-y-4">
          <h3 className="font-display font-600 text-white text-sm flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-rail-green" />
            Authorized On-Duty Personnel Dispatch Directory
          </h3>

          <div className="space-y-2 font-mono text-xs">
            {[
              { role: 'Station Master — On Duty (SKLR)', status: 'ACKNOWLEDGED', time: '10:14:02' },
              { role: 'Section Controller (Ghat) — Mysuru', status: 'ACKNOWLEDGED', time: '10:14:15' },
              { role: 'TRD (Traction) Controller — On Duty', status: 'DELIVERED', time: '10:14:22' },
              { role: 'Engineering Controller — P-Way SWR', status: 'ACKNOWLEDGED', time: '10:14:30' },
              { role: 'RPF Post Commander (SKLR / SBHR)', status: 'ALERTED_EN_ROUTE', time: '10:14:45' },
            ].map((usr, i) => (
              <div key={i} className="flex justify-between items-center p-2.5 bg-black/40 rounded border border-rail-line">
                <span className="text-white font-body text-xs">{usr.role}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-rail-muted">{usr.time}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-700">
                    {usr.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-black/60 rounded border border-rail-line text-[11px] text-rail-muted space-y-1">
            <strong>Escalation Protocol:</strong>
            <p>Level 1 (Station Master) ➔ Timeout 180s ➔ Level 2 (Section Controller) ➔ Timeout 300s ➔ Level 3 (Chief Controller / Divisional Emergency Control).</p>
          </div>
        </div>

        {/* CONCISE AI ALERT NOTIFICATION (USER REQUIREMENT #17) */}
        <div className="rail-panel p-5 border-2 border-rail-red/80 space-y-3 bg-gradient-to-br from-red-950/30 to-[#101714]">
          <div className="flex items-center justify-between border-b border-rail-line pb-2">
            <span className="text-xs font-mono text-rail-red font-700 uppercase flex items-center gap-1.5">
              <Flame className="w-4 h-4 animate-bounce" />
              🚨 RAILOPT AI — CRITICAL EMERGENCY NOTIFICATION
            </span>
            <span className="text-[10px] font-mono text-rail-muted">BROADCAST #AI-889</span>
          </div>

          <div className="font-mono text-xs space-y-1.5 bg-black/60 p-4 rounded-lg border border-rail-line">
            <p className="text-white font-bold text-sm">Possible track obstruction detected.</p>
            <div className="flex justify-between pt-1">
              <span className="text-rail-muted">Location:</span>
              <span className="text-white font-bold">Sakleshpur–Subrahmanya Road (KM 74/2)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-muted">Track:</span>
              <span className="text-rail-red font-bold">T-GHAT-MAIN — Single Line (1 in 50)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-muted">Cause:</span>
              <span className="text-rail-amber">Possible rockfall dislodged from Cutting C74</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-muted">Confidence:</span>
              <span className="text-rail-green font-bold">94.2%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-muted">Approaching trains:</span>
              <span className="text-rail-red font-bold">Train 16585 (Murdeshwar Exp) — 5.8 km</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rail-muted">Nearest control:</span>
              <span className="text-white">Sakleshpur (SKLR) / Mysuru Division</span>
            </div>
            <div className="pt-2 border-t border-rail-line text-yellow-300 font-sans text-xs">
              <strong>Recommended response:</strong> Verify incident and initiate applicable railway protection procedure (Hold Train 16585 at Kadagaravalli).
            </div>
            <div className="pt-1 text-[10px] text-rail-green">
              Status: {selectedInc.acknowledgementStatus}
            </div>
          </div>
        </div>
      </div>

      {/* MULTI-AGENCY COORDINATION BOARD */}
      <div className="rail-panel p-5">
        <h3 className="font-display font-600 text-white text-sm mb-3 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-sky-400" />
          Multi-Agency Disaster Coordination Network (Karnataka State Administration)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
          {multiAgency.map((ag, i) => (
            <div key={i} className="p-3 bg-black/40 rounded border border-rail-line space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold font-body text-xs">{ag.agency}</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-400 font-700">
                  {ag.status}
                </span>
              </div>
              <p className="text-[11px] text-rail-muted font-body">{ag.role}</p>
              <div className="text-[10px] text-rail-green">
                Channel: {ag.channel} · {ag.contactRole}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
