import { useEffect, useState } from 'react'
import {
  CloudRain, Mountain, Activity, AlertTriangle, Play, RefreshCw,
  ShieldAlert, ShieldCheck, Gauge, Layers, Droplets, Wind, ArrowRight, CheckCircle2
} from 'lucide-react'
import { api, GhatRiskResponse, GhatDrillResponse } from '../lib/api'

export default function GhatSafety() {
  const [riskData, setRiskData] = useState<GhatRiskResponse | null>(null)
  const [drillData, setDrillData] = useState<GhatDrillResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [drillRunning, setDrillRunning] = useState(false)
  const [drillStepIdx, setDrillStepIdx] = useState(0)

  async function loadRisk() {
    setLoading(true)
    try {
      const r = await api.ghatRisk()
      setRiskData(r)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRisk()
  }, [])

  async function startGhatDrill() {
    setDrillRunning(true)
    setDrillStepIdx(1)
    try {
      const res = await api.ghatDrill()
      setDrillData(res)
      await loadRisk()
    } catch (e) {
      console.error(e)
    }
  }

  async function resetDrill() {
    setDrillRunning(false)
    setDrillData(null)
    setDrillStepIdx(0)
    try {
      await api.ghatReset()
      await loadRisk()
    } catch (e) {
      console.error(e)
    }
  }

  if (loading || !riskData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
      </div>
    )
  }

  const r = riskData
  const tel = r.rawTelemetry

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-rail-red bg-gradient-to-r from-red-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-rail-red uppercase tracking-wide">
              <Mountain className="w-4 h-4" />
              WESTERN GHATS SAFETY INTELLIGENCE &amp; RISK ENGINE
            </div>
            <h2 className="text-2xl font-display font-700 text-white mt-1">
              Shiradi Ghat (Sakleshpur ➔ Subrahmanya Road) Monsoon &amp; Terrain Safety
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              1 in 50 ruling gradient · 57 tunnels · 110 viaducts · Heavy rainfall &amp; landslide risk assessment.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={startGhatDrill}
              disabled={drillRunning}
              className="px-4 py-2 bg-rail-red hover:bg-red-600 text-white font-700 text-xs rounded transition flex items-center gap-2 shadow-lg shadow-red-950/60 animate-pulse"
            >
              <Play className="w-4 h-4" />
              ⚡ RUN "GHAT EMERGENCY DRILL"
            </button>
            {drillRunning && (
              <button
                onClick={resetDrill}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 text-rail-muted text-xs font-mono rounded border border-rail-line"
              >
                Reset Drill
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TOP ROW: 0-100 GHAT RISK SCORE & COMPONENT BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Score Gauge Card */}
        <div className="rail-panel p-5 text-center flex flex-col justify-between">
          <div>
            <span className="text-xs font-mono text-rail-muted uppercase">COMPOSITE GHAT RISK SCORE</span>
            <div className="text-5xl font-display font-800 text-rail-red mt-2">
              {r.ghatRiskScore} <span className="text-base text-rail-muted font-normal">/ 100</span>
            </div>
            <span className={`inline-block mt-3 px-3 py-1 rounded-full text-xs font-700 font-mono tracking-wider ${
              r.classification === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
              r.classification === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
              'bg-green-500/20 text-green-400'
            }`}>
              GHAT RISK: {r.classification}
            </span>
          </div>

          <div className="mt-4 p-3 bg-black/40 rounded border border-rail-line text-left text-xs font-mono space-y-1">
            <span className="text-rail-muted block">Operational Advisory:</span>
            <p className="text-white font-body leading-relaxed">{r.actionSummary}</p>
          </div>
        </div>

        {/* 4 Multi-Factor Risk Bars */}
        <div className="lg:col-span-2 rail-panel p-5 space-y-4">
          <h3 className="font-display font-600 text-white text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-400" />
            Multi-Domain Environmental Risk Factors
          </h3>

          <div className="space-y-3 font-mono text-xs">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rail-muted flex items-center gap-1.5 font-body">
                  <CloudRain className="w-3.5 h-3.5 text-sky-400" /> Weather &amp; Precipitation Factor
                </span>
                <span className="text-white font-700">{r.components.weatherRisk} / 100</span>
              </div>
              <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                <div className="h-full bg-sky-400 rounded-full" style={{ width: `${r.components.weatherRisk}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rail-muted flex items-center gap-1.5 font-body">
                  <Mountain className="w-3.5 h-3.5 text-rail-red" /> Geological Landslide &amp; Rockfall Risk
                </span>
                <span className="text-white font-700">{r.components.geologicalRisk} / 100</span>
              </div>
              <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                <div className="h-full bg-rail-red rounded-full" style={{ width: `${r.components.geologicalRisk}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rail-muted flex items-center gap-1.5 font-body">
                  <Layers className="w-3.5 h-3.5 text-rail-amber" /> Track Geometry &amp; Drainage Siltation
                </span>
                <span className="text-white font-700">{r.components.trackCivilRisk} / 100</span>
              </div>
              <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                <div className="h-full bg-rail-amber rounded-full" style={{ width: `${r.components.trackCivilRisk}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-rail-muted flex items-center gap-1.5 font-body">
                  <Droplets className="w-3.5 h-3.5 text-yellow-400" /> Tunnel Water Ingress &amp; Pier Scour
                </span>
                <span className="text-white font-700">{r.components.structuresRisk} / 100</span>
              </div>
              <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-rail-line">
                <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${r.components.structuresRisk}%` }} />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-rail-line flex justify-between items-center text-[10px] text-rail-muted font-mono">
            <span>Threshold: &gt;80.0 mandates immediate patrol clamp &amp; catch siding arming</span>
            <span className="text-rail-green">Verification: {r.verificationStatus}</span>
          </div>
        </div>
      </div>

      {/* DETAILED WEATHER & GEOLOGICAL GAUGES */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rail-panel p-4 space-y-1 font-mono">
          <span className="text-[10px] text-rail-muted uppercase">Current Rainfall Intensity</span>
          <div className="text-2xl font-bold text-sky-400 font-display">{tel.weather.currentRainfallMmHr} mm/hr</div>
          <span className="text-xs text-white font-sans">{tel.weather.rainfallIntensity}</span>
          <span className="text-[10px] text-rail-muted block">24h Cum: {tel.weather.cumulativeRainfall24hMm} mm</span>
        </div>

        <div className="rail-panel p-4 space-y-1 font-mono">
          <span className="text-[10px] text-rail-muted uppercase">Soil Moisture Saturation</span>
          <div className="text-2xl font-bold text-rail-amber font-display">{tel.geological.soilMoistureSaturationPct}%</div>
          <span className="text-xs text-white font-sans">Near Hydrostatic Head</span>
          <span className="text-[10px] text-rail-muted block">Pore Pressure Alert Active</span>
        </div>

        <div className="rail-panel p-4 space-y-1 font-mono">
          <span className="text-[10px] text-rail-muted uppercase">Slope Inclinometer Drift</span>
          <div className="text-2xl font-bold text-rail-red font-display">{tel.geological.slopeInclinometerDisplacementMm} mm</div>
          <span className="text-xs text-white font-sans">{tel.geological.criticalKmLocation}</span>
          <span className="text-[10px] text-rail-red block font-700">Acoustic Sensor: ACTIVE ALERT</span>
        </div>

        <div className="rail-panel p-4 space-y-1 font-mono">
          <span className="text-[10px] text-rail-muted uppercase">Tunnel Water Ingress</span>
          <div className="text-2xl font-bold text-sky-400 font-display">{tel.structures.tunnelWaterIngressLitersMin} L/min</div>
          <span className="text-xs text-white font-sans">Tunnel #22 (KM 238)</span>
          <span className="text-[10px] text-rail-muted block">Drain Capacity: 60 L/min</span>
        </div>
      </div>

      {/* ONE-CLICK "GHAT EMERGENCY DRILL" SIMULATION PLAYBACK */}
      {drillData && (
        <div className="rail-panel p-6 border-2 border-rail-red shadow-2xl bg-gradient-to-b from-red-950/30 to-[#101714]">
          <div className="flex items-center justify-between border-b border-rail-line pb-4 mb-4 flex-wrap gap-2">
            <div>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-rail-red/20 text-rail-red font-700">
                ACTIVE DRILL PLAYBACK: {drillData.drillId}
              </span>
              <h3 className="text-lg font-display font-700 text-white mt-1">
                {drillData.scenarioName}
              </h3>
            </div>
            <span className="text-xs font-mono text-rail-green">
              Status: 100% CONTAINED · ZERO SECONDARY CONFLICTS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            {/* Step 1 & 2 */}
            <div className="p-4 bg-black/50 rounded-lg border border-rail-line space-y-2">
              <span className="text-rail-red font-700 block">{drillData.step_1_detect.title}</span>
              <p className="text-white font-body">{drillData.step_1_detect.trigger}</p>
              <div className="text-[11px] text-rail-muted">
                Confidence: <strong className="text-rail-green">{drillData.step_1_detect.confidence}</strong> · Source: {drillData.step_1_detect.source}
              </div>
            </div>

            <div className="p-4 bg-black/50 rounded-lg border border-rail-line space-y-2">
              <span className="text-sky-400 font-700 block">{drillData.step_2_localize.title}</span>
              <p className="text-white font-body">
                Location: <strong className="text-white">{drillData.step_2_localize.exactLocation}</strong>
              </p>
              <p className="text-rail-muted">
                Track: {drillData.step_2_localize.exactTrack}
              </p>
              <p className="text-rail-amber text-[11px]">
                Asset: {drillData.step_2_localize.exactAsset}
              </p>
            </div>

            {/* Step 3: Train Protection */}
            <div className="p-4 bg-black/50 rounded-lg border border-rail-line space-y-2">
              <span className="text-rail-green font-700 block">{drillData.step_3_identify_affected_trains.title}</span>
              <div className="text-white font-body">
                Approaching: <strong>Train {drillData.step_3_identify_affected_trains.approachingTrain.trainNumber} ({drillData.step_3_identify_affected_trains.approachingTrain.trainName})</strong>
              </div>
              <div className="p-2 bg-red-950/40 border border-red-800/40 rounded text-red-300 text-[11px]">
                {drillData.step_3_identify_affected_trains.approachingTrain.recommendedAction}
              </div>
            </div>

            {/* Step 5: OHE Status */}
            <div className="p-4 bg-black/50 rounded-lg border border-rail-line space-y-2">
              <span className="text-rail-amber font-700 block">{drillData.step_5_ohe_status.title}</span>
              <p className="text-rail-green font-bold">{drillData.step_5_ohe_status.oheCondition}</p>
              <p className="text-rail-muted text-[11px] font-body">
                {drillData.step_5_ohe_status.decisionRecommendation}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
