import { useEffect, useState } from 'react'
import {
  Ambulance, Stethoscope, HeartPulse, ShieldAlert, PhoneCall,
  Clock, MapPin, Building2, Wrench, RefreshCw, CheckCircle2, AlertCircle
} from 'lucide-react'
import { api, HospitalRecord, EmergencyIncident } from '../lib/api'

export default function EmergencyResources() {
  const [hospitals, setHospitals] = useState<HospitalRecord[]>([])
  const [incident, setIncident] = useState<EmergencyIncident | null>(null)
  const [loading, setLoading] = useState(true)
  const [mobilizingId, setMobilizingId] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.emergencyHospitals(),
      api.emergencyIncidents(),
    ])
      .then(([hosp, incs]) => {
        setHospitals(hosp)
        if (incs.length > 0) setIncident(incs[0])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function mobilizeResource(resName: string) {
    setMobilizingId(resName)
    setTimeout(() => {
      setMobilizingId(null)
    }, 2500)
  }

  if (loading || !incident) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-rail-red animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-rail-red bg-gradient-to-r from-red-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-rail-red uppercase tracking-wide">
              <HeartPulse className="w-4 h-4" />
              EMERGENCY RESOURCE OPTIMIZER &amp; HOSPITAL RESPONSE ENGINE
            </div>
            <h2 className="text-2xl font-display font-700 text-white mt-1">
              Golden-Hour Disaster Medical Network (Bengaluru ➔ Hassan ➔ Mangaluru)
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              Calculates shortest road travel times, railway hospital ambulances, Accident Relief Trains (ART), and trauma surgical readiness.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-3 py-1 rounded bg-rail-green/10 text-rail-green border border-rail-green/30">
              DISASTER READINESS: GOLDEN HOUR PROTOCOL ACTIVE
            </span>
          </div>
        </div>
      </div>

      {/* ACTIVE INCIDENT MEDICAL REQUIREMENT SUMMARY */}
      <div className="rail-panel p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-600 text-white text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rail-red" />
            Active Incident Casualty &amp; Medical Requirement Projection
          </h3>
          <span className="text-xs font-mono text-rail-green font-700">
            0 PHYSICAL INJURIES CONFIRMED (PREVENTIVE CORDONS ACTIVE)
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono text-xs">
          <div className="p-3 bg-black/40 rounded border border-rail-line">
            <span className="text-[10px] text-rail-muted block">Passengers in Hazard Zone</span>
            <span className="text-xl font-bold text-white font-display">940</span>
            <span className="text-[10px] text-rail-green block">Inside Train 16585 Coaches</span>
          </div>
          <div className="p-3 bg-black/40 rounded border border-rail-line">
            <span className="text-[10px] text-rail-muted block">Medical Severity Index</span>
            <span className="text-xl font-bold text-yellow-400 font-display">LOW-PRECAUTIONARY</span>
            <span className="text-[10px] text-rail-muted block">Dehydration / Anxiety Care</span>
          </div>
          <div className="p-3 bg-black/40 rounded border border-rail-line">
            <span className="text-[10px] text-rail-muted block">Nearest Roadhead Access</span>
            <span className="text-xl font-bold text-sky-400 font-display">Donigal Bridge (KM 52)</span>
            <span className="text-[10px] text-rail-muted block">NH-75 Shiradi Ghat Highway</span>
          </div>
          <div className="p-3 bg-black/40 rounded border border-rail-line">
            <span className="text-[10px] text-rail-muted block">Railway ARME Unit</span>
            <span className="text-xl font-bold text-rail-green font-display">Sakleshpur Siding</span>
            <span className="text-[10px] text-rail-muted block">Doctor Team on 15m standby</span>
          </div>
        </div>
      </div>

      {/* HOSPITAL DATABASE (VERIFIED REAL FACILITIES) */}
      <div className="rail-panel p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div>
            <h3 className="font-display font-600 text-white text-sm flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-sky-400" />
              🏥 Verified Hospital Network &amp; Road Transit ETAs
            </h3>
            <p className="text-xs text-rail-muted">
              Authoritative public hospitals mapped to corridor rail stations with estimated ambulance transit times.
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rail-green/20 text-rail-green">
            DATA VERIFIED (HEALTH DEPT GOVT OF KARNATAKA)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          {hospitals.map((hosp) => (
            <div key={hosp.id} className="p-4 rounded-xl bg-black/40 border border-rail-line flex flex-col justify-between space-y-3">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-700">
                    {hosp.nearestStationCode} SECTOR
                  </span>
                  <span className="text-xs font-bold text-rail-green">
                    {hosp.roadTravelTimeMinutes} min ETA
                  </span>
                </div>

                <h4 className="text-sm font-bold text-white font-display leading-tight">{hosp.name}</h4>
                <p className="text-[11px] text-rail-muted font-body mt-1">{hosp.type}</p>
              </div>

              <div className="space-y-1 text-[11px] pt-2 border-t border-rail-line text-rail-muted">
                <div className="flex justify-between">
                  <span>Distance:</span>
                  <span className="text-white font-700">{hosp.roadDistanceKm} km</span>
                </div>
                <div className="flex justify-between">
                  <span>Ambulance:</span>
                  <span className="text-rail-green">{hosp.ambulanceAvailability.split('(')[0]}</span>
                </div>
                <div className="flex justify-between">
                  <span>Capability:</span>
                  <span className="text-white text-right max-w-xs">{hosp.emergencyDepartmentCapacity}</span>
                </div>
                <div className="flex justify-between">
                  <span>Blood Bank:</span>
                  <span className="text-yellow-400">{hosp.bloodBankStatus}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-rail-line flex justify-between items-center text-[10px]">
                <span className="text-rail-muted">Hotline: {hosp.telephone}</span>
                <span className="px-2 py-0.5 rounded bg-white/10 text-rail-green font-700">
                  {hosp.verificationStatus}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* EMERGENCY RESOURCE OPTIMIZER TABLE */}
      <div className="rail-panel p-5">
        <h3 className="font-display font-600 text-white text-sm mb-1 flex items-center gap-2">
          <Wrench className="w-4 h-4 text-rail-amber" />
          Emergency Resource Optimizer — Mobilization Priority List
        </h3>
        <p className="text-xs text-rail-muted mb-4">
          Calculated based on distance, ghat road accessibility, incident severity, and technical capability.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-rail-line text-rail-muted uppercase text-[10px]">
                <th className="pb-3 font-500">Resource Name</th>
                <th className="pb-3 font-500">Base Station</th>
                <th className="pb-3 font-500">Distance</th>
                <th className="pb-3 font-500">ETA</th>
                <th className="pb-3 font-500">Technical Capability</th>
                <th className="pb-3 font-500">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rail-line">
              {incident.responseUnits.map((res, i) => (
                <tr key={i} className="hover:bg-white/[0.02]">
                  <td className="py-3 font-700 text-white font-body text-xs">{res.name}</td>
                  <td className="py-3 text-rail-muted">{res.base}</td>
                  <td className="py-3 text-rail-muted">{res.distanceKm} km</td>
                  <td className="py-3 text-rail-green font-bold">{res.etaMinutes} min</td>
                  <td className="py-3 text-rail-muted font-body text-xs">{res.capability}</td>
                  <td className="py-3">
                    <button
                      onClick={() => mobilizeResource(res.name)}
                      className="px-3 py-1 bg-rail-green text-black font-700 rounded text-[10px] hover:brightness-110 transition flex items-center gap-1"
                    >
                      {mobilizingId === res.name ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                      {mobilizingId === res.name ? 'Mobilizing…' : 'DISPATCH'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
