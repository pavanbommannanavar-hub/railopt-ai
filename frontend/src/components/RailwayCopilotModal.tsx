import { useState } from 'react'
import {
  Sparkles, X, Send, Bot, ShieldCheck, CheckCircle2,
  AlertTriangle, Clock, Activity, ArrowRight, HelpCircle, CornerDownLeft
} from 'lucide-react'
import { api, CopilotQueryResponse } from '../lib/api'

interface RailwayCopilotModalProps {
  isOpen: boolean
  onClose: () => void
}

const SAMPLE_PROMPTS = [
  'Which assets are currently critical?',
  'Why was this block selected?',
  'What trains will be affected if Track 1 is blocked for 60 min?',
  'Give me the best maintenance window',
  'Explain corridor conflict resolution',
  'Show high-risk Western Ghats telemetry',
]

export default function RailwayCopilotModal({ isOpen, onClose }: RailwayCopilotModalProps) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<CopilotQueryResponse | null>(null)

  if (!isOpen) return null

  async function handleSend(queryText = query) {
    if (!queryText.trim()) return
    setLoading(true)
    try {
      const res = await api.copilotQuery(queryText)
      setResponse(res)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-3xl bg-[#0b120f] border border-emerald-500/30 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-rail-line bg-[#0e1713] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">RailOpt AI Copilot</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live SQLite State
                </span>
              </div>
              <p className="text-xs text-slate-400">Operational Decision-Support & Explainable Reasoning Engine</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Quick Prompt Chips */}
          <div>
            <p className="text-xs text-slate-400 mb-2 font-mono flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
              SELECT AN OPERATIONAL QUERY OR TYPE BELOW:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setQuery(p)
                    handleSend(p)
                  }}
                  className="text-xs px-3 py-1.5 rounded-md bg-[#131e19] border border-rail-line hover:border-emerald-500/50 hover:bg-emerald-950/30 text-slate-300 hover:text-emerald-300 transition text-left"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* AI Response Card */}
          {loading && (
            <div className="p-8 rounded-lg border border-rail-line bg-[#0e1713]/80 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <p className="text-xs text-slate-400 font-mono">
                Querying corridor database, checking CP-SAT schedules & risk models…
              </p>
            </div>
          )}

          {!loading && response && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="p-5 rounded-lg border border-emerald-500/30 bg-[#0e1713] space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold text-white text-sm">{response.title}</h3>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/50">
                    Confidence: {response.confidence}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-[#0a100d] p-3 rounded border border-rail-line">
                  {response.summary}
                </p>

                {/* Findings List */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Key Evidence & Findings:</p>
                  <div className="space-y-1">
                    {response.findings.map((f, i) => (
                      <div key={i} className="text-xs text-slate-200 bg-white/[0.02] px-3 py-1.5 rounded border border-white/[0.04] font-mono">
                        {f}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Decision Factors */}
                {response.decision_factors && (
                  <div className="pt-2 border-t border-rail-line">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-1.5">
                      Decision Factors (Why This Was Selected):
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {response.decision_factors.map((df, i) => (
                        <div key={i} className="text-[11px] text-slate-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{df}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommended Action */}
                {response.recommended_action && (
                  <div className="pt-2 border-t border-rail-line flex items-start gap-2 text-xs text-emerald-300 bg-emerald-950/20 p-2.5 rounded border border-emerald-800/40">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Recommended Action: </span>
                      {response.recommended_action}
                    </div>
                  </div>
                )}

                {/* Disclaimer */}
                <p className="text-[10px] text-slate-500 font-mono italic">
                  {response.disclaimer}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Query Input Bar */}
        <div className="p-4 border-t border-rail-line bg-[#0e1713]">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask RailOpt Copilot anything about corridor blocks, conflicts, or assets…"
              className="flex-1 bg-[#131e19] border border-rail-line focus:border-emerald-500 rounded-lg px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition font-mono"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition shrink-0"
            >
              <span>Ask</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
