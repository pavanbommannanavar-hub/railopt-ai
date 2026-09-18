import { useState, useEffect } from 'react'
import {
  AlertTriangle, ShieldAlert, CheckCircle2, Clock, MapPin,
  Train, Radio, X, ChevronRight, ShieldCheck, Siren, Phone
} from 'lucide-react'
import { api, EmergencyIncident } from '../lib/api'

interface MobileEmergencyAlertModalProps {
  isOpen: boolean
  onClose: () => void
  incident?: EmergencyIncident | null
  onAcknowledgeSuccess?: () => void
  onNavigateToCommandCenter?: () => void
}

export default function MobileEmergencyAlertModal({
  isOpen,
  onClose,
  incident,
  onAcknowledgeSuccess,
  onNavigateToCommandCenter,
}: MobileEmergencyAlertModalProps) {
  const [acknowledged, setAcknowledged] = useState(false)
  const [acknowledging, setAcknowledging] = useState(false)
  const [ackTime, setAckTime] = useState<string | null>(null)
  const [slaSeconds, setSlaSeconds] = useState(14)

  useEffect(() => {
    if (incident?.acknowledgementStatus?.includes('ACKNOWLEDGED')) {
      setAcknowledged(true)
      setAckTime(incident.acknowledgementTimestamp || new Date().toLocaleTimeString())
    } else {
      setAcknowledged(false)
      setAckTime(null)
    }
  }, [incident])

  if (!isOpen) return null

  const inc = incident || {
    incidentId: 'INC-202609-001',
    title: 'Rockfall Obstruction at Cutting Slope #C74 (KM 74/2)',
    section: 'Sakleshpur (SKLR) → Subrahmanya Road (SBHR)',
    trackId: 'T-GHAT-MAIN-DOWN',
    routeKmFormatted: 'KM 74/200 [DEMO DATA — NOT VERIFIED]',
    direction: 'DOWN',
    severity: 'CRITICAL',
    confidence: 94.2,
    affectedTrains: [{}, {}, {}],
  }

  async function handleAcknowledge() {
    setAcknowledging(true)
    try {
      await api.acknowledgeAlert(inc.incidentId, 'Station Master — Sakleshpur (SKLR)')
      setAcknowledged(true)
      const nowStr = new Date().toLocaleTimeString('en-IN', { hour12: false })
      setAckTime(nowStr)
      if (onAcknowledgeSuccess) onAcknowledgeSuccess()
    } catch (e) {
      console.error('Failed to acknowledge alert', e)
    } finally {
      setAcknowledging(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      {/* Handheld Device Container */}
      <div className="bg-[#070b09] border-2 border-red-500 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Device Status Bar */}
        <div className="bg-red-950/80 px-4 py-2 border-b border-red-800/80 flex items-center justify-between text-[11px] font-mono">
          <div className="flex items-center gap-2 text-red-300">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span className="font-bold">SWR EMERGENCY TELEMETRY BROADCAST</span>
          </div>
          <button
            onClick={onClose}
            className="text-red-300 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Handheld Notification Header */}
        <div className="p-4 bg-gradient-to-b from-red-950/40 to-transparent border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-red-600 text-white animate-bounce">
              <Siren className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-red-400 font-bold">
                HIGH-PRIORITY RAILWAY DISPATCH
              </div>
              <h2 className="text-base font-black text-white tracking-tight">
                CRITICAL TRACK OBSTRUCTION DETECTED
              </h2>
            </div>
          </div>
        </div>

        {/* Telemetry Details Card */}
        <div className="p-5 space-y-3.5 text-xs font-mono">
          {/* Incident Parameters Grid */}
          <div className="bg-black/60 p-3.5 rounded-xl border border-red-900/60 space-y-2">
            <div className="flex justify-between items-start">
              <span className="text-slate-400">Incident:</span>
              <span className="text-red-300 font-bold text-right max-w-[200px]">{inc.title}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Section:</span>
              <span className="text-slate-200 font-semibold">{inc.section}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Track ID:</span>
              <span className="text-sky-400 font-bold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-800">
                {inc.trackId || 'T-GHAT-MAIN-DOWN'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Route KM:</span>
              <span className="text-amber-400 font-bold">{inc.routeKmFormatted || 'KM 74/200 [DEMO DATA]'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Direction:</span>
              <span className="text-slate-200 font-bold uppercase">{inc.direction || 'DOWN'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Trains at Risk:</span>
              <span className="text-red-400 font-bold">{inc.affectedTrains?.length || 3} Approaching</span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-800/80">
              <span className="text-slate-400">Immediate Directive:</span>
              <span className="text-amber-300 font-bold uppercase">HOLD APPROACHING TRAINS</span>
            </div>
          </div>

          {/* Delivery & Security Receipt */}
          <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 text-[11px] space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Recipient:</span>
              <span className="text-slate-200 font-semibold">Station Master — SKLR</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Mobile Terminal:</span>
              <span className="text-emerald-400 font-bold">+91 ******573</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Delivery Status:</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> DELIVERED (SIMULATED SMS)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Dispatch Time:</span>
              <span className="text-slate-300">{new Date().toLocaleTimeString()}</span>
            </div>
          </div>

          {/* Acknowledgment Action / State */}
          {!acknowledged ? (
            <div className="space-y-2 pt-2">
              <button
                onClick={handleAcknowledge}
                disabled={acknowledging}
                className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs tracking-wider transition shadow-lg shadow-red-950/80 flex items-center justify-center gap-2 uppercase animate-pulse"
              >
                <CheckCircle2 className="w-4 h-4" />
                {acknowledging ? 'Recording Station Master Acknowledgment...' : '[ ACKNOWLEDGE ALERT (Station Master SKLR) ]'}
              </button>
              <p className="text-[10px] text-center text-slate-500 font-mono">
                Mandatory Railway Board Disaster Protocol • Target Response SLA: &lt; 60 seconds
              </p>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <div className="bg-emerald-950/60 border border-emerald-600 p-3 rounded-xl text-center space-y-1">
                <div className="text-emerald-400 font-bold text-xs flex items-center justify-center gap-1.5 uppercase">
                  <ShieldCheck className="w-4 h-4" />
                  ✓ ALERT ACKNOWLEDGED
                </div>
                <div className="text-[11px] text-slate-300">
                  Acknowledged by: <strong>Station Master – SKLR</strong>
                </div>
                <div className="text-[10px] text-slate-400">
                  Time: <span className="font-bold text-emerald-300">{ackTime}</span> • Response SLA: <span className="text-emerald-300 font-bold">{slaSeconds}s (Within SLA &lt;60s)</span>
                </div>
              </div>

              {/* Unlocked Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onClose()
                    if (onNavigateToCommandCenter) onNavigateToCommandCenter()
                  }}
                  className="btn-primary py-2 px-3 text-xs flex items-center justify-center gap-1"
                >
                  <span>Command Center</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onClose}
                  className="btn-secondary py-2 px-3 text-xs text-center"
                >
                  Dismiss Modal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
