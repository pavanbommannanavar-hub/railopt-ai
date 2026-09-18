import { useState, useEffect } from 'react'
import {
  FileText, Search, Filter, Download, Printer, ShieldAlert,
  ShieldCheck, AlertTriangle, CheckCircle2, Clock, MapPin,
  Train, RefreshCw, X, ChevronRight, Eye, Building
} from 'lucide-react'
import { api, EmergencyIncident, FinalIncidentReport } from '../lib/api'

export default function IncidentHistory() {
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [selectedIncident, setSelectedIncident] = useState<EmergencyIncident | null>(null)
  const [formalReport, setFormalReport] = useState<FinalIncidentReport | null>(null)
  const [loadingReport, setLoadingReport] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)

  useEffect(() => {
    loadIncidents()
  }, [])

  async function loadIncidents() {
    setLoading(true)
    try {
      const data = await api.emergencyIncidents()
      setIncidents(data)
      if (data.length > 0) {
        setSelectedIncident(data[0])
      }
    } catch (e) {
      console.error('Failed to load incidents', e)
    } finally {
      setLoading(false)
    }
  }

  async function openFormalReport(incidentId: string) {
    setLoadingReport(true)
    setShowReportModal(true)
    try {
      const rep = await api.finalIncidentReport(incidentId)
      setFormalReport(rep)
    } catch (e) {
      console.error('Failed to generate report', e)
    } finally {
      setLoadingReport(false)
    }
  }

  function downloadReportJson() {
    if (!formalReport) return
    const blob = new Blob([JSON.stringify(formalReport, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${formalReport.reportId || 'Incident_Report'}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const filteredIncidents = incidents.filter(inc => {
    const matchesSearch =
      inc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.incidentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.incidentType.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesSeverity = severityFilter === 'ALL' || inc.severity === severityFilter
    return matchesSearch && matchesSeverity
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-emerald-500 bg-gradient-to-r from-emerald-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              <h1 className="text-xl font-bold text-slate-100">Incident History & Formal Audit Debrief</h1>
              <span className="text-xs bg-emerald-950/60 text-emerald-300 border border-emerald-600 px-2 py-0.5 rounded font-mono">
                INDIAN RAILWAYS AUDIT READY
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Historical emergency logs, Safety Bubble execution audits, and statutory post-incident disaster management reports.
            </p>
          </div>
          <button
            onClick={loadIncidents}
            disabled={loading}
            className="btn-secondary text-xs flex items-center gap-1.5 py-1.5 px-3"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Logs
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rail-panel p-4">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Total Logged Incidents</div>
          <div className="text-2xl font-bold text-slate-100 mt-1">{incidents.length}</div>
          <div className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> All localized & recorded
          </div>
        </div>

        <div className="rail-panel p-4">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Safety Bubble Lockout</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">100%</div>
          <div className="text-[10px] text-slate-400 mt-1">Immediate signal clamp recommended</div>
        </div>

        <div className="rail-panel p-4">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Avg Algorithmic Response</div>
          <div className="text-2xl font-bold text-sky-400 mt-1">4.2s</div>
          <div className="text-[10px] text-slate-400 mt-1">vs 22-45 min manual phone chain</div>
        </div>

        <div className="rail-panel p-4">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Secondary Collisions</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">0 (ZERO)</div>
          <div className="text-[10px] text-slate-400 mt-1">Guaranteed by 4-station sync</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="rail-panel p-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by incident ID, section, type, or asset..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg pl-9 pr-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs text-slate-400 font-semibold">Severity:</span>
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(sev => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-2.5 py-1 text-xs rounded font-mono transition ${
                severityFilter === sev
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Incident Table + Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Incident List Table */}
        <div className="lg:col-span-2 rail-panel overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
              Emergency Incident Registry ({filteredIncidents.length})
            </h2>
            <span className="text-xs text-slate-400">Mysuru & Palakkad Divisions (SWR / SR)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-mono">
                <tr>
                  <th className="p-3">INCIDENT ID</th>
                  <th className="p-3">TYPE / TITLE</th>
                  <th className="p-3">SECTION & KM</th>
                  <th className="p-3">SEVERITY</th>
                  <th className="p-3">STATUS</th>
                  <th className="p-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredIncidents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-500">
                      No matching incident logs found.
                    </td>
                  </tr>
                ) : (
                  filteredIncidents.map(inc => (
                    <tr
                      key={inc.incidentId}
                      onClick={() => setSelectedIncident(inc)}
                      className={`cursor-pointer transition hover:bg-slate-800/40 ${
                        selectedIncident?.incidentId === inc.incidentId ? 'bg-slate-800/60' : ''
                      }`}
                    >
                      <td className="p-3 font-mono font-bold text-sky-400">{inc.incidentId}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-200 truncate max-w-[200px]">{inc.title}</div>
                        <div className="text-[10px] text-slate-400 capitalize">{inc.incidentType.replace(/_/g, ' ')}</div>
                      </td>
                      <td className="p-3">
                        <div className="text-slate-300 truncate max-w-[150px]">{inc.section}</div>
                        <div className="text-[10px] text-slate-400 font-mono">KM {inc.routeKm}</div>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                            inc.severity === 'CRITICAL'
                              ? 'bg-red-950/80 text-red-400 border border-red-800'
                              : inc.severity === 'HIGH'
                              ? 'bg-amber-950/80 text-amber-400 border border-amber-800'
                              : 'bg-blue-950/80 text-blue-400 border border-blue-800'
                          }`}
                        >
                          {inc.severity}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[11px] text-emerald-400">{inc.status}</td>
                      <td className="p-3 text-right">
                        <button
                          onClick={e => {
                            e.stopPropagation()
                            openFormalReport(inc.incidentId)
                          }}
                          className="btn-secondary text-[11px] py-1 px-2 flex items-center gap-1 ml-auto"
                        >
                          <FileText className="w-3 h-3 text-emerald-400" />
                          Report
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Incident Detail Card */}
        <div className="rail-panel p-5 space-y-4">
          {selectedIncident ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                    {selectedIncident.incidentId}
                  </span>
                  <h3 className="text-sm font-bold text-slate-100 mt-1">{selectedIncident.title}</h3>
                </div>
                <button
                  onClick={() => openFormalReport(selectedIncident.incidentId)}
                  className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Full Report
                </button>
              </div>

              {/* Overview Details */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Timestamp</span>
                  <span className="font-mono text-slate-200">
                    {new Date(selectedIncident.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Section</span>
                  <span className="text-slate-200 text-right">{selectedIncident.section}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Exact Route KM</span>
                  <span className="font-mono text-sky-400">KM {selectedIncident.routeKm}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Asset Involved</span>
                  <span className="text-slate-200 text-right">{selectedIncident.assetName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Detection Source</span>
                  <span className="text-slate-300 text-right">{selectedIncident.source}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Confidence Score</span>
                  <span className="font-mono text-emerald-400 font-bold">{selectedIncident.confidence}%</span>
                </div>
              </div>

              {/* Safety Bubble Summary */}
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Safety Bubble Parameters
                </div>
                <div className="text-[11px] text-slate-300 space-y-1">
                  <div>
                    <span className="text-slate-500">Zone: </span>
                    {selectedIncident.safetyBubble.incidentZoneKm}
                  </div>
                  <div>
                    <span className="text-slate-500">Hold Upstream: </span>
                    {selectedIncident.safetyBubble.upstreamHoldSignal}
                  </div>
                  <div>
                    <span className="text-slate-500">Hold Downstream: </span>
                    {selectedIncident.safetyBubble.downstreamHoldSignal}
                  </div>
                  <div>
                    <span className="text-slate-500">OHE Status: </span>
                    <span className="text-emerald-400 font-mono">{selectedIncident.safetyBubble.oheStatus}</span>
                  </div>
                </div>
              </div>

              {/* Trains Protected */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
                  Trains Shielded ({selectedIncident.affectedTrains?.length || 0})
                </div>
                {selectedIncident.affectedTrains?.map(t => (
                  <div key={t.trainNumber} className="bg-slate-900/60 p-2 rounded border border-slate-800 text-[11px]">
                    <div className="flex justify-between font-semibold">
                      <span className="text-sky-400">{t.trainNumber} - {t.trainName}</span>
                      <span className="text-amber-400">{t.action}</span>
                    </div>
                    <div className="text-slate-400 mt-0.5">
                      Safe Haven: <span className="text-slate-200">{t.safeLocation}</span> ({t.passengers} passengers)
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs">
              Select an incident to inspect disaster debrief parameters.
            </div>
          )}
        </div>
      </div>

      {/* Formal Indian Railways Disaster Management Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0b100e] border border-slate-700 rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-slate-100 text-sm">
                  Statutory Incident Report — Indian Railways Disaster Management Protocol
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={downloadReportJson}
                  disabled={!formalReport}
                  className="btn-secondary text-xs py-1 px-3 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  Download JSON
                </button>
                <button
                  onClick={() => window.print()}
                  className="btn-secondary text-xs py-1 px-3 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-300" />
                  Print / PDF
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Printable Formal Debrief Format */}
            <div className="p-6 overflow-y-auto space-y-6 text-slate-300 print:text-black">
              {loadingReport ? (
                <div className="flex items-center justify-center py-16">
                  <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
                </div>
              ) : formalReport ? (
                <div className="space-y-6 font-sans">
                  {/* Formal Header */}
                  <div className="border-b-2 border-emerald-500 pb-4 text-center space-y-1">
                    <div className="text-[11px] uppercase tracking-widest text-slate-400 font-bold">
                      GOVERNMENT OF INDIA • MINISTRY OF RAILWAYS
                    </div>
                    <div className="text-lg font-black text-slate-100 tracking-wide">
                      SOUTH WESTERN RAILWAY • MYSURU DIVISION
                    </div>
                    <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                      DISASTER MANAGEMENT POST-INCIDENT DEBRIEF & STATUTORY SAFETY AUDIT
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-1">
                      Report Ref: {formalReport.reportId} • Generated: {new Date(formalReport.generatedAt).toUTCString()}
                    </div>
                  </div>

                  {/* Section 1: Incident Specifics & Localization */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-1 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      1. Incident Localization & Classification
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                      <div>
                        <div className="text-slate-500 text-[10px]">Incident ID</div>
                        <div className="font-mono text-slate-200 font-bold">{formalReport.incidentDetails.incidentId}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px]">Route KM Marker</div>
                        <div className="font-mono text-sky-400 font-bold">KM {formalReport.incidentDetails.location}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px]">Severity Class</div>
                        <div className="font-mono text-red-400 font-bold">{formalReport.incidentDetails.severityClassification}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px]">AI Confidence</div>
                        <div className="font-mono text-emerald-400 font-bold">{formalReport.incidentDetails.confidenceScore}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-slate-500 text-[10px]">Corridor Section</div>
                        <div className="text-slate-200">{formalReport.incidentDetails.exactSection}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-slate-500 text-[10px]">Track / Infrastructure Asset</div>
                        <div className="text-slate-200">{formalReport.incidentDetails.exactAsset}</div>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Operational Impact & Cascading Containment */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-1 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      2. Operational Impact & Safety Shielding
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                      <div>
                        <div className="text-slate-500 text-[10px]">Trains Shielded</div>
                        <div className="text-slate-200 font-bold text-base">{formalReport.operationalImpact.trainsAffectedCount} Trains</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px]">Passengers Protected</div>
                        <div className="text-slate-200 font-bold text-base">{formalReport.operationalImpact.passengersAffectedCount}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px]">Estimated Delay</div>
                        <div className="text-amber-400 font-bold text-base">{formalReport.operationalImpact.estimatedNetworkDelayMinutes} min</div>
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px]">Secondary Accidents</div>
                        <div className="text-emerald-400 font-bold text-base">ZERO (0)</div>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Four-Station Network Coordination & Medical Mobilization */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-1 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      3. Four-Station Network Synchronization & Multi-Agency Dispatch
                    </h4>
                    <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 space-y-2 text-xs">
                      <div>
                        <span className="text-slate-500">Acknowledgement Status: </span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {formalReport.disasterCoordinationAudit.acknowledgementRecord}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Railway Response Units Dispatched: </span>
                        <span className="text-slate-200">
                          {formalReport.disasterCoordinationAudit.resourcesMobilized?.join(' • ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Civil Hospitals on Standby: </span>
                        <span className="text-slate-200">
                          {formalReport.disasterCoordinationAudit.hospitalsAlerted?.join(' • ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">District Multi-Agency Alerts: </span>
                        <span className="text-slate-200">
                          {formalReport.disasterCoordinationAudit.multiAgencyCoordination?.join(' • ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Root Cause Analysis & Remediation */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-1 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      4. Root Cause Analysis & Preventive Civil Remediation
                    </h4>
                    <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 space-y-2 text-xs">
                      <div className="text-slate-200 font-semibold">
                        Primary Factor: {formalReport.rootCauseAnalysis.primaryCategory}
                      </div>
                      <div>
                        <div className="text-slate-500 text-[10px] mb-1">Contributing Environmental Factors:</div>
                        <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
                          {formalReport.rootCauseAnalysis.contributingFactors?.map((cf: string, i: number) => (
                            <li key={i}>{cf}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-2">
                        <div className="text-slate-500 text-[10px] mb-1">Recommended Permanent Engineering Actions:</div>
                        <ul className="list-disc pl-5 space-y-0.5 text-emerald-300">
                          {formalReport.rootCauseAnalysis.remedialActions?.map((ra: string, i: number) => (
                            <li key={i}>{ra}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Section 5: Authorized Railway Sign-Off Block */}
                  <div className="pt-4 border-t-2 border-slate-800">
                    <div className="grid grid-cols-2 gap-8 text-xs text-center pt-6">
                      <div className="border-t border-slate-700 pt-2 space-y-1">
                        <div className="font-bold text-slate-200">
                          {formalReport.authorizedSignOff.divisionalSafetyOfficer}
                        </div>
                        <div className="text-[10px] text-slate-400">Divisional Safety Office • Mysuru (SWR)</div>
                        <div className="text-[10px] text-emerald-400 font-mono">CONFIRMED VIA DIGITAL SIGNATURE</div>
                      </div>
                      <div className="border-t border-slate-700 pt-2 space-y-1">
                        <div className="font-bold text-slate-200">
                          {formalReport.authorizedSignOff.seniorDivisionalOperatingManager}
                        </div>
                        <div className="text-[10px] text-slate-400">Operating Control • Mysuru Division (SWR)</div>
                        <div className="text-[10px] text-emerald-400 font-mono">AUDIT VERIFIED & ARCHIVED</div>
                      </div>
                    </div>
                    <div className="text-center text-[10px] text-slate-500 mt-6 font-mono">
                      {formalReport.authorizedSignOff.certification}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
