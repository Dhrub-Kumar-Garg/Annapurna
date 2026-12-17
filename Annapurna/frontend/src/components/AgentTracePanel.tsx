import { useEffect, useState } from 'react'
import { CheckCircle2, Cpu, Loader2 } from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { AgentTraceStep, Lang } from '../types/api'

export interface AgentTracePanelProps {
  agentTrace: AgentTraceStep[]
  lang: Lang
}

export function AgentTracePanel({ agentTrace, lang }: AgentTracePanelProps) {
  const t = STRINGS[lang]
  const totalMs = agentTrace.reduce((sum, step) => sum + step.duration_ms, 0)

  const traceKey = agentTrace
    .map((s) => `${s.step}:${s.tool}:${s.duration_ms}:${s.summary_en}`)
    .join('|')

  const [revealProgress, setRevealProgress] = useState<{
    key: string
    completedCount: number
  }>({ key: '', completedCount: 0 })

  const completedCount =
    revealProgress.key === traceKey ? revealProgress.completedCount : 0

  useEffect(() => {
    if (agentTrace.length === 0) return
    let stepDone = 0
    const timer = window.setInterval(() => {
      stepDone += 1
      setRevealProgress({ key: traceKey, completedCount: stepDone })
      if (stepDone >= agentTrace.length) {
        window.clearInterval(timer)
      }
    }, 300)

    return () => window.clearInterval(timer)
  }, [traceKey, agentTrace.length])

  const isAllComplete = completedCount >= agentTrace.length

  return (
    <section
      aria-label={t.agentTrace.header}
      className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xs font-extrabold text-white sm:text-sm">
              {t.agentTrace.header}
            </h2>
            <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-300/90">
              <Cpu className="h-3 w-3 shrink-0" />
              <span>{t.agentTrace.liveBadge}</span>
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-emerald-200">
          {t.agentTrace.totalLabel}: {totalMs} ms
        </span>
      </div>

      {/* Staggered Vertical Stepper */}
      <ol className="mt-3.5 space-y-2.5">
        {agentTrace.map((step, index) => {
          const isVisible = index <= completedCount
          if (!isVisible) return null

          const isDone = index < completedCount || isAllComplete
          const summary = lang === 'hi' ? step.summary_hi : step.summary_en

          return (
            <li
              key={`${step.step}-${step.tool}`}
              className="relative flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3 transition-all duration-200"
            >
              {/* Status Icon */}
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                )}
              </div>

              {/* Tool Badge & Summary */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md border border-indigo-500/30 bg-indigo-950 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-300">
                    @{step.tool}
                  </span>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      isDone
                        ? 'border border-slate-700 bg-slate-900 text-slate-300'
                        : 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                    }`}
                  >
                    {isDone ? `${step.duration_ms} ms` : t.agentTrace.runningLabel}
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {summary}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
