import { useEffect, useState } from 'react'
import {
  Database, CheckCircle2, Camera, Radio, Activity,
  AlertTriangle, ShieldCheck, Play, RefreshCw, Cpu
} from 'lucide-react'
import { api, Meta, CVInspectionRecord, IoTSensorRecord } from '../lib/api'

const SOURCES = [
  { key: 'TMS', name: 'Track Management System', desc: 'Track defects, rail defects, geometry issues, overdue inspections.' },
  { key: 'SMMS', name: 'Signal & Telecom MMS', desc: 'Signal defects, point-machine maintenance, interlocking, telecom equipment.' },
  { key: 'TDMS', name: 'Traction Distribution MMS', desc: 'OHE maintenance, traction defects, electrical inspection, isolation needs.' },
  { key: 'COA', name: 'Control Office Application', desc: 'Train timetable, block windows, movements, goods forecast, corridor occupancy.' },
]

export default function DataIntegration() {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [activeSubTab, setActiveSubTab] = useState<'enterprise' | 'cviot'>('cviot')
  const [inspections, setInspections] = useState<CVInspectionRecord[]>([])
  const [sensors, setSensors] = useState<IoTSensorRecord[]>([])
  const [scanning, setScanning] = useState(false)
  const [scanNotice, setScanNotice] = useState<string | null>(null)

  useEffect(() => {
    api.meta().then(setMeta)
    loadCvIot()
  }, [])

  async function loadCvIot() {
    try {
      const [ins, sens] = await Promise.all([
        api.cvInspections().catch(() => []),
        api.iotSensors().catch(() => []),
      ])
      setInspections(ins)
      setSensors(sens)
    } catch (e) {
      console.error(e)
    }
  }

  async function handleTriggerScan() {
    setScanning(true)
    try {
      const res = await api.cvSimulateScan('TRK-SBC-04', 'Track Inspection Trolley — Optical & USFD')
      setScanNotice(`Scan completed for TRK-SBC-04: ${res.record.defect_detected} (${res.record.severity}). Human verification required.`)
      await loadCvIot()
      setTimeout(() => setScanNotice(null), 5000)
    } catch (e) {
      console.error(e)
    } finally {
      setScanning(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="font-display text-xl font-700 text-white">Data Integration & Sensing Architecture</h2>
          <p className="text-sm text-rail-muted mt-0.5">Enterprise railway system connectors, Computer Vision inspection feeds & IoT wayside telemetry.</p>
        </div>

        <div className="flex items-center bg-slate-900/80 p-1 rounded-lg border border-slate-700 text-xs font-medium gap-1">
          <button
            onClick={() => setActiveSubTab('cviot')}
            className={`px-3 py-1.5 rounded transition flex items-center gap-1.5 ${
              activeSubTab === 'cviot'
                ? 'bg-emerald-600 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Computer Vision & IoT Telemetry
          </button>
          <button
            onClick={() => setActiveSubTab('enterprise')}
            className={`px-3 py-1.5 rounded transition flex items-center gap-1.5 ${
              activeSubTab === 'enterprise'
                ? 'bg-sky-600 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Enterprise Railway Systems (TMS/COA)
          </button>
        </div>
      </div>

      {meta && (
        <div className="rail-panel p-4 border border-rail-amber/25 bg-rail-amber/5 text-xs text-rail-amber leading-relaxed flex items-center justify-between flex-wrap gap-2">
          <span>{meta.disclaimer}</span>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-950 border border-amber-800 text-amber-300">
            PROVIDER INTERFACE ARCHITECTURE
          </span>
        </div>
      )}

      {scanNotice && (
        <div className="p-3.5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 text-xs text-emerald-300 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{scanNotice}</span>
        </div>
      )}

      {activeSubTab === 'cviot' ? (
        <div className="space-y-6">
          {/* IoT Wayside Telemetry Section */}
          <div className="rail-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-rail-line pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                  <Radio className="w-4 h-4 text-emerald-400" />
                  Wayside IoT Sensor Telemetry & Anomaly Detection
                </h3>
                <p className="text-xs text-slate-400">Track vibration, catenary tension, rail temperature, and landslide displacement.</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                6 WAYSIDE STATIONS
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {sensors.map((s) => (
                <div
                  key={s.sensor_id}
                  className={`p-3.5 rounded-lg border ${
                    s.anomaly_detected
                      ? 'border-red-500/40 bg-red-950/15'
                      : 'border-rail-line bg-[#101814]'
                  } space-y-2`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-white">{s.sensor_id}</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      s.anomaly_detected
                        ? 'bg-red-950 text-red-300 border border-red-700'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                    }`}>
                      {s.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{s.sensor_type}</p>
                  <div className="flex items-baseline justify-between pt-1 border-t border-white/[0.04]">
                    <div>
                      <span className="text-lg font-mono font-bold text-white">{s.value}</span>
                      <span className="text-xs text-slate-400 ml-1">{s.unit}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Safe: {s.normal_range_min}–{s.normal_range_max} {s.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Computer Vision Automated Defect Detection Feed */}
          <div className="rail-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-rail-line pb-3 flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                  <Camera className="w-4 h-4 text-sky-400" />
                  Computer Vision Automated Defect Detection Ingestion Feed
                </h3>
                <p className="text-xs text-slate-400">High-res optical trolley, drone corridor sweeps & loco-mounted thermal feeds.</p>
              </div>

              <button
                onClick={handleTriggerScan}
                disabled={scanning}
                className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition font-mono"
              >
                {scanning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                Run Simulated Inspection Sweep
              </button>
            </div>

            <div className="space-y-2.5">
              {inspections.map((insp) => (
                <div
                  key={insp.inspection_id}
                  className="p-3.5 rounded-lg border border-rail-line bg-[#101814] flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-emerald-400 font-bold">{insp.inspection_id}</span>
                      <span className="text-xs text-slate-400">· Asset:</span>
                      <span className="font-mono text-xs text-white">{insp.asset_id}</span>
                      <span className="text-xs text-slate-500 font-mono">(KM {insp.location_km})</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                        insp.severity === 'CRITICAL'
                          ? 'bg-red-950 text-red-300 border border-red-700'
                          : insp.severity === 'HIGH'
                          ? 'bg-orange-950 text-orange-300 border border-orange-700'
                          : 'bg-amber-950 text-amber-300 border border-amber-700'
                      }`}>
                        {insp.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 font-semibold">{insp.defect_detected}</p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Source: {insp.inspection_type} · Timestamp: {insp.timestamp.slice(0, 16).replace('T', ' ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right font-mono">
                      <div className="text-xs text-emerald-400 font-bold">{Math.round(insp.confidence * 100)}% Confidence</div>
                      <div className="text-[10px] text-slate-500">AI Detection Model</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded text-[10px] font-mono ${
                      insp.verification_status.includes('REQUIRES')
                        ? 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                    }`}>
                      {insp.verification_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            {SOURCES.map((s) => (
              <div key={s.key} className="rail-panel p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-rail-green" />
                    <span className="font-mono text-rail-green text-sm">{s.key}</span>
                  </div>
                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border border-rail-green/30 text-rail-green">
                    <CheckCircle2 className="w-3 h-3" /> SIMULATED — CONNECTED
                  </span>
                </div>
                <p className="text-sm text-rail-text">{s.name}</p>
                <p className="text-xs text-rail-muted mt-1">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="rail-panel p-5">
            <h3 className="font-display font-600 text-white mb-4 text-sm">Pipeline</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-rail-muted">
              {['TMS', 'SMMS', 'TDMS', 'Data Integration Layer', 'Common Maintenance DB', 'AI Risk & Priority Engine', 'Timetable + Blocks + Forecast', 'OR-Tools CP-SAT', 'Optimized Schedule', 'Dashboard'].map((step, i, arr) => (
                <span key={step} className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded border border-rail-line text-rail-text">{step}</span>
                  {i < arr.length - 1 && <span className="text-rail-green">→</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

