import { useEffect, useState } from 'react'
import {
  Zap, ZapOff, Activity, ShieldCheck, AlertTriangle, RefreshCw,
  Gauge, Radio, Power, CheckCircle2, Wrench, HelpCircle
} from 'lucide-react'
import { api, InfrastructureOHE } from '../lib/api'

export default function TractionOHE() {
  const [oheList, setOheList] = useState<InfrastructureOHE[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSub, setSelectedSub] = useState<InfrastructureOHE | null>(null)
  const [simulatingFault, setSimulatingFault] = useState(false)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    api.infrastructureOHE()
      .then((data) => {
        setOheList(data)
        if (data.length > 0) setSelectedSub(data[0])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function triggerFaultSimulation(subId: string) {
    setSimulatingFault(true)
    setActionNotice(`Simulated OHE Catenary Tension Loss on ${subId}. Protective trip engaged.`)
    setTimeout(() => {
      setSimulatingFault(false)
    }, 4000)
    setTimeout(() => setActionNotice(null), 6000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-rail-amber animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Toast */}
      {actionNotice && (
        <div className="fixed top-20 right-8 z-50 bg-[#241710] border-2 border-rail-amber text-rail-amber px-5 py-3 rounded-lg shadow-2xl flex items-center gap-3 backdrop-blur text-xs font-mono">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-rail-amber bg-gradient-to-r from-amber-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-rail-amber uppercase tracking-wide">
              <Zap className="w-4 h-4" />
              ELECTRIFICATION &amp; TRACTION DISTRIBUTION (TRD) OS
            </div>
            <h2 className="text-2xl font-display font-700 text-white mt-1">
              25 kV AC 50 Hz Traction Monitoring — Sakleshpur–Subrahmanya Ghat
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              Real-time telemetry for 2 Traction Substations (TSS), Sectioning Post (SP), and 2 Sub-Sectioning Posts (SSP).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-3 py-1 rounded bg-rail-green/10 text-rail-green border border-rail-green/30">
              CORRIDOR ENERGIZED: 25.2 kV (NORMAL)
            </span>
          </div>
        </div>
      </div>

      {/* Switching Stations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {oheList.map((sub) => {
          const isSelected = selectedSub?.id === sub.id
          return (
            <div
              key={sub.id}
              onClick={() => setSelectedSub(sub)}
              className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                isSelected
                  ? 'border-rail-amber bg-amber-950/30 shadow-lg shadow-amber-950/20'
                  : 'border-rail-line bg-black/40 hover:border-rail-muted'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-700 ${
                    sub.type === 'TSS' ? 'bg-amber-500/20 text-amber-400' :
                    sub.type === 'SP' ? 'bg-sky-500/20 text-sky-400' :
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {sub.type}
                  </span>
                  <span className="text-[10px] font-mono text-rail-green flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rail-green animate-pulse" />
                    LIVE
                  </span>
                </div>

                <h4 className="text-xs font-700 text-white leading-tight font-display">{sub.name}</h4>
                <p className="text-[10px] font-mono text-rail-muted mt-1">KM {sub.kmLocation} · {sub.stationCode}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-rail-line space-y-1 text-xs font-mono">
                <div className="flex justify-between text-rail-muted">
                  <span>Voltage:</span>
                  <span className="text-rail-green font-700">{sub.voltageTelemetryKV} kV</span>
                </div>
                {sub.loadCurrentA && (
                  <div className="flex justify-between text-rail-muted">
                    <span>Load:</span>
                    <span className="text-white">{sub.loadCurrentA} A</span>
                  </div>
                )}
                <div className="flex justify-between text-rail-muted">
                  <span>Breaker:</span>
                  <span className="text-rail-green font-600">CLOSED</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Selected Switching Station Inspector */}
      {selectedSub && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rail-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-rail-line pb-3">
              <div>
                <span className="text-xs font-mono text-rail-amber uppercase">{selectedSub.type} DETAILED TELEMETRY</span>
                <h3 className="text-lg font-display font-700 text-white">{selectedSub.name}</h3>
              </div>

              <button
                onClick={() => triggerFaultSimulation(selectedSub.id)}
                className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 text-xs font-mono rounded transition flex items-center gap-1.5"
              >
                <ZapOff className="w-3.5 h-3.5 text-rail-red" />
                Simulate OHE Trip
              </button>
            </div>

            {/* Telemetry Gauges Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Bus Voltage</span>
                <span className="text-2xl font-bold text-rail-green font-display">{selectedSub.voltageTelemetryKV} kV</span>
                <span className="text-[10px] text-rail-muted block">Nominal: 25.0 kV</span>
              </div>

              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Catenary Tension</span>
                <span className="text-2xl font-bold text-white font-display">980 kgf</span>
                <span className="text-[10px] text-rail-green block">Regulated Auto-Tension</span>
              </div>

              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Circuit Breaker</span>
                <span className="text-sm font-bold text-rail-green block mt-1">CLOSED (ENERGIZED)</span>
                <span className="text-[10px] text-rail-muted">Vacuum Interrupter</span>
              </div>

              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Feeding Zone</span>
                <span className="text-xs font-bold text-white block mt-1">{selectedSub.section}</span>
                <span className="text-[10px] text-sky-400">Sector Active</span>
              </div>
            </div>

            {/* OHE Diagram */}
            <div className="p-4 bg-black/60 rounded-lg border border-rail-line">
              <h4 className="text-xs font-mono text-rail-muted mb-2 uppercase">Ghat Catenary &amp; Contact Wire Status</h4>
              <div className="space-y-2 font-mono text-xs">
                <div className="flex justify-between items-center p-2 bg-[#121c16] rounded border border-rail-line">
                  <span className="text-white">Contact Wire (107 mm² Hard-drawn Copper)</span>
                  <span className="text-rail-green font-700">WEAR: 4.2% (SAFE)</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-[#121c16] rounded border border-rail-line">
                  <span className="text-white">Catenary Wire (65 mm² Cadmium Copper)</span>
                  <span className="text-rail-green font-700">TENSION: 1000 KGF (NORMAL)</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-[#121c16] rounded border border-rail-line">
                  <span className="text-white">Droppers &amp; Jumpers (Every 9m interval)</span>
                  <span className="text-rail-green font-700">INSPECTED: 100% HEALTHY</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Technical Specification & Audit Record */}
          <div className="rail-panel p-5 space-y-4">
            <h3 className="font-display font-600 text-white text-sm border-b border-rail-line pb-2">
              TRD Asset Record &amp; Verification
            </h3>

            <div className="space-y-2 font-mono text-xs">
              <div className="p-2.5 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Grid Power Source:</span>
                <span className="text-white font-700">{selectedSub.gridSupply || 'KPTCL 220 kV Netravati Feed'}</span>
              </div>
              <div className="p-2.5 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Transformer Capacity:</span>
                <span className="text-white font-700">{selectedSub.transformerRatingMVA || 'N/A (Switching Post)'}</span>
              </div>
              <div className="p-2.5 bg-black/40 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Last TRD Inspection:</span>
                <span className="text-rail-green font-700">{selectedSub.lastMaintenance}</span>
              </div>
            </div>

            {/* Official Source Box */}
            <div className="p-3 bg-black/60 rounded border border-rail-line space-y-1 text-[10px] font-mono">
              <div className="flex justify-between">
                <span className="text-rail-muted">Source:</span>
                <span className="text-white text-right max-w-xs">{selectedSub.source}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-rail-muted">Last Verified:</span>
                <span className="text-rail-green">{selectedSub.verifiedAt}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-rail-line">
                <span className="text-rail-muted">Data Confidence:</span>
                <span className="px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-700">
                  {selectedSub.verificationStatus}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
