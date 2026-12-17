import type { ReactNode } from 'react'
import { ArrowLeft, Printer, ShieldAlert, Sprout } from 'lucide-react'
import type { NavTab } from '../hooks/useVillageState'
import { STRINGS } from '../i18n/strings'
import type { AppMode, Lang, PlotState, VillageState } from '../types/api'
import { AgentTracePanel } from './AgentTracePanel'
import { BeforeAfterBanner } from './BeforeAfterBanner'
import { BorewellTimeline } from './BorewellTimeline'
import { TelemetryDrawer } from './TelemetryDrawer'
import { VillageSvgMap } from './VillageSvgMap'

export interface CoordinatorDashboardProps {
  villageState: VillageState
  selectedPlotId: string
  selectedPlot: PlotState | null
  mode: AppMode
  lang: Lang
  activeTab: NavTab
  scrubberIndex: number
  isPlaying: boolean
  mutating: boolean
  compact?: boolean
  damageWorkspace?: ReactNode
  onSelectPlot: (plotId: string) => void
  onScrub: (index: number) => void
  onTogglePlay: () => void
  onSimulateConflict: () => Promise<void>
  onResetDemo: () => Promise<void>
  onSelectTab: (tab: NavTab) => void
}

export function CoordinatorDashboard({
  villageState,
  selectedPlotId,
  selectedPlot,
  mode,
  lang,
  activeTab,
  scrubberIndex,
  isPlaying,
  mutating,
  compact = false,
  damageWorkspace,
  onSelectPlot,
  onScrub,
  onTogglePlay,
  onSimulateConflict,
  onResetDemo,
  onSelectTab,
}: CoordinatorDashboardProps) {
  const t = STRINGS[lang]

  if (activeTab === 'damage') {
    return (
      <div className="w-full min-w-0 space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3">
          <button
            type="button"
            onClick={() => onSelectTab('tonight')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-extrabold text-slate-200 transition hover:border-cyan-400/60 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.desktopShell.backToMapBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400"
          >
            <Printer className="h-4 w-4" />
            <span>{t.desktopShell.printPacketBtn}</span>
          </button>
        </div>

        {damageWorkspace ?? (
          <div className="rounded-2xl border border-dashed border-amber-500/40 bg-slate-900/60 p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
              <div>
                <h2 className="text-base font-extrabold text-white">
                  {t.desktopShell.damageWorkspaceTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {t.desktopShell.damageWorkspaceDesc}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Top Strip: BeforeAfterBanner in Frost / Post-Frost mode, calm summary in Live */}
      {mode !== 'live' ? (
        <BeforeAfterBanner
          weatherSummary={villageState.weather_summary}
          selectedPlot={selectedPlot}
          mode={mode}
          lang={lang}
        />
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sprout className="h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h2 className="text-sm font-extrabold text-emerald-100">
                {t.banners.safeNightTitle}
              </h2>
              <p className="text-xs text-slate-300">{t.banners.safeNightBody}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-extrabold text-emerald-200 tabular-nums">
            {villageState.weather_summary.lowest_canopy_c.toFixed(1)}°C min
          </span>
        </div>
      )}

      {/* Main 60% / 40% Grid */}
      <div
        className={`grid gap-4 items-start ${
          compact ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-12'
        }`}
      >
        <section
          className={`min-w-0 ${compact ? 'xl:col-span-7' : 'col-span-7'}`}
        >
          <VillageSvgMap
            plots={villageState.plots}
            timelineHours={villageState.timeline_hours}
            weatherSummary={villageState.weather_summary}
            selectedPlotId={selectedPlotId}
            scrubberIndex={scrubberIndex}
            isPlaying={isPlaying}
            lang={lang}
            onSelectPlot={onSelectPlot}
            onScrub={onScrub}
            onTogglePlay={onTogglePlay}
          />
        </section>

        <aside
          className={`min-w-0 space-y-4 ${
            compact ? 'xl:col-span-5' : 'col-span-5'
          }`}
        >
          <BorewellTimeline
            plots={villageState.plots}
            pumpSlots={villageState.pump_slots}
            selectedPlotId={selectedPlotId}
            lang={lang}
            mutating={mutating}
            onSelectPlot={onSelectPlot}
            onSimulateConflict={onSimulateConflict}
            onResetDemo={onResetDemo}
          />

          <AgentTracePanel agentTrace={villageState.agent_trace} lang={lang} />

          <TelemetryDrawer
            weatherSummary={villageState.weather_summary}
            selectedPlot={selectedPlot}
            lang={lang}
          />
        </aside>
      </div>
    </div>
  )
}
