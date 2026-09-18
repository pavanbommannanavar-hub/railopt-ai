import { useState, useEffect } from 'react'
import {
  Shield, UserCheck, X, CheckCircle2, Phone, Building,
  KeyRound, Info, ArrowRight, ShieldCheck, TowerControl
} from 'lucide-react'
import { api, StationMasterConfig } from '../lib/api'

interface StationMasterLoginModalProps {
  isOpen: boolean
  onClose: () => void
  currentRole: string
  onSelectRole: (role: string, station: string) => void
}

export default function StationMasterLoginModal({
  isOpen,
  onClose,
  currentRole,
  onSelectRole,
}: StationMasterLoginModalProps) {
  const [config, setConfig] = useState<StationMasterConfig | null>(null)

  useEffect(() => {
    api.stationMasterConfig()
      .then(setConfig)
      .catch(console.error)
  }, [])

  if (!isOpen) return null

  const roles = [
    {
      id: 'SM_SBC',
      role: 'Station Master',
      stationCode: 'SBC',
      stationName: 'KSR Bengaluru Junction',
      officer: config?.officerName || 'Laura Desoizaa',
      maskedPhone: config?.maskedPhone || '+91 ******5723',
      division: 'Mysuru Division (SWR)',
      isDefault: true,
      desc: 'Primary mountain control hub. Authorizes downhill departures, arms catch sidings, and executes initial emergency containment.',
    },
    {
      id: 'SM_SKLR',
      role: 'Station Master',
      stationCode: 'SKLR',
      stationName: 'Sakleshpur Junction',
      officer: config?.officerName || 'K. Ramanathan',
      maskedPhone: config?.maskedPhone || '+91 ******5723',
      division: 'Mysuru Division (SWR)',
      isDefault: false,
      desc: 'Primary mountain control hub. Authorizes downhill departures, arms catch sidings, and executes initial emergency containment.',
    },
    {
      id: 'SC_MYS',
      role: 'Section Controller',
      stationCode: 'MYS_CTL',
      stationName: 'Divisional Control Office, Mysuru',
      officer: 'V. Sundaram',
      maskedPhone: '+91 ******841',
      division: 'Operating Control (SWR)',
      isDefault: false,
      desc: 'Supervises train paths, holds upstream traffic at Hassan & Arasikere, and coordinates inter-divisional diversions.',
    },
    {
      id: 'DSO_SWR',
      role: 'Divisional Safety Officer',
      stationCode: 'SWR_HQ',
      stationName: 'Mysuru Divisional HQ',
      officer: 'Dr. A. N. Rao, IRTS',
      maskedPhone: '+91 ******209',
      division: 'Safety & Disaster Cell',
      isDefault: false,
      desc: 'Statutory railway safety oversight, Level 2/3 disaster mobilization, and post-incident investigation sign-off.',
    },
    {
      id: 'SSE_PWAY',
      role: 'Senior Section Engineer (P-Way)',
      stationCode: 'PWAY_SKLR',
      stationName: 'Sakleshpur Engineering Depot',
      officer: 'B. M. Patil',
      maskedPhone: '+91 ******420',
      division: 'Civil Engineering (P-Way)',
      isDefault: false,
      desc: 'Track inspection, Gang No. 8 deployment, geotechnical slope clearance, and Track Fit certification.',
    },
  ]

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0b120f] border border-slate-700 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-emerald-950/30 via-slate-900 to-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-400">
              <TowerControl className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Railway Role Selector & Demo Login</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                  HACKATHON DEMO
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Select your authorized duty role to inspect Station Master workflows and emergency escalation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Security & Notification Mode Banner */}
        <div className="p-4 bg-slate-900/60 border-b border-slate-800 text-xs text-slate-300 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Secure Demo Mode Active (NOTIFICATION_MODE=demo)
            </span>
            <span className="font-mono text-[10px] text-slate-500">Zero Carrier Cost</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Emergency SMS alerts are simulated with audit timestamps. Personal phone numbers are strictly masked across all UI and API views (<span className="font-mono text-emerald-300">{config?.maskedPhone || '+91 ******573'}</span>).
          </p>
        </div>

        {/* Primary Recommended Station Master Card */}
        <div className="p-5 space-y-3">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Select Operational Duty Role:
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {roles.map(r => {
              const isCurrent = currentRole.includes(r.role) && currentRole.includes(r.stationCode)
              return (
                <div
                  key={r.id}
                  onClick={() => {
                    onSelectRole(r.role, r.stationCode)
                    onClose()
                  }}
                  className={`p-4 rounded-xl border transition cursor-pointer relative ${
                    r.isDefault
                      ? 'bg-gradient-to-r from-emerald-950/40 via-slate-900/90 to-slate-900 border-emerald-500/80 hover:border-emerald-400'
                      : 'bg-slate-900/50 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-100">{r.role}</span>
                        <span className="text-xs font-mono text-emerald-400 font-semibold">— {r.stationName}</span>
                        {r.isDefault && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/80 text-emerald-300 border border-emerald-600">
                            JURY DEMO DEFAULT
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-3">
                        <span>Officer: <strong className="text-slate-200">{r.officer}</strong></span>
                        <span>•</span>
                        <span className="font-mono text-emerald-300/90">Mobile: {r.maskedPhone}</span>
                        <span>•</span>
                        <span>{r.division}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        {r.desc}
                      </p>
                    </div>

                    <button
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                        r.isDefault
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/60'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <span>Select</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#070b09] flex items-center justify-between text-xs text-slate-400">
          <span>Role is stored locally for this demonstration session.</span>
          <button
            onClick={() => {
              onSelectRole('Station Master', 'SKLR')
              onClose()
            }}
            className="text-emerald-400 hover:underline font-semibold"
          >
            Reset to Sakleshpur Station Master
          </button>
        </div>
      </div>
    </div>
  )
}
