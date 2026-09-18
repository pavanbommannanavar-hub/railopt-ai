import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Scan, Crosshair } from 'lucide-react'
import { api, Task } from '../lib/api'
import AITrackInspectionModal from '../components/AITrackInspectionModal'

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'text-rail-muted border-rail-line',
  OVERDUE: 'text-rail-red border-rail-red/30 bg-rail-red/5',
  SCHEDULED: 'text-rail-amber border-rail-amber/30 bg-rail-amber/5',
  COMPLETED: 'text-rail-green border-rail-green/30 bg-rail-green/5',
}

export default function Maintenance() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [dept, setDept] = useState('')
  const [status, setStatus] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false)

  function loadTasks() {
    setLoading(true)
    api.tasks({ ...(dept ? { department: dept } : {}), ...(status ? { status } : {}) })
      .then((t) => setTasks(t.slice(0, 150)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadTasks()
  }, [dept, status])

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-xl font-700 text-white">Maintenance Task Management</h2>
          <p className="text-sm text-rail-muted mt-0.5">TMS / SMMS / TDMS tasks, ranked by AI priority score.</p>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <button
            onClick={() => setInspectionModalOpen(true)}
            className="h-8 px-3 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-700 hover:border-emerald-500 transition text-xs font-mono font-bold flex items-center gap-1.5 shrink-0"
          >
            <Scan className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>AI Track Inspection</span>
          </button>
          <select value={dept} onChange={(e) => setDept(e.target.value)} className="h-8 bg-rail-panel border border-rail-line rounded-md text-xs px-2.5 text-rail-text">
            <option value="">All departments</option>
            <option value="ENGINEERING">Engineering</option>
            <option value="S&T">S&T</option>
            <option value="TRACTION">Traction</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-8 bg-rail-panel border border-rail-line rounded-md text-xs px-2.5 text-rail-text">
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="OVERDUE">Overdue</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      <div className="rail-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-rail-muted border-b border-rail-line">
              <th className="px-4 py-2.5">Task</th>
              <th className="px-4 py-2.5">Dept</th>
              <th className="px-4 py-2.5">Zone</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Overdue</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Priority</th>
            </tr>
          </thead>
          <tbody>
            {!loading && tasks.map((t) => (
              <>
                <tr
                  key={t.task_id}
                  onClick={() => setExpanded(expanded === t.task_id ? null : t.task_id)}
                  className="border-b border-rail-line/60 hover:bg-white/[0.02] cursor-pointer transition"
                >
                  <td className="px-4 py-2.5 font-mono text-rail-green text-xs">{t.task_id}</td>
                  <td className="px-4 py-2.5 text-rail-text text-xs">{t.department}</td>
                  <td className="px-4 py-2.5 text-rail-muted text-xs">{t.zone}</td>
                  <td className="px-4 py-2.5 text-rail-text text-xs">{t.task_type}</td>
                  <td className="px-4 py-2.5 text-xs">
                    {t.overdue_days > 0 ? <span className="text-rail-amber">{t.overdue_days}d</span> : <span className="text-rail-muted">—</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${STATUS_COLOR[t.status]}`}>{t.status}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-rail-green font-600">{t.priority_score}</td>
                </tr>
                {expanded === t.task_id && (
                  <tr className="bg-white/[0.015] border-b border-rail-line/60">
                    <td colSpan={7} className="px-4 py-3">
                      <p className="text-xs text-rail-text mb-2">{t.defect_description}</p>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-2">
                        {Object.entries(t.priority_breakdown).map(([k, v]) => (
                          <div key={k}>
                            <p className="text-[10px] uppercase text-rail-muted">{k.replace('_', ' ')}</p>
                            <p className="text-xs font-mono text-rail-green">{v}</p>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {t.priority_reasons.map((r, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded border border-rail-line text-rail-muted">{r}</span>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
        </div>
        {loading && <p className="text-center text-xs text-rail-muted py-6">Loading tasks…</p>}
      </div>

      <AITrackInspectionModal
        isOpen={inspectionModalOpen}
        onClose={() => setInspectionModalOpen(false)}
        onFeedSuccess={() => loadTasks()}
      />
    </div>
  )
}
