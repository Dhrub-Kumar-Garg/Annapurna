import { AlertTriangle, CheckCircle2, CloudSun, Snowflake } from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { AppMode, Lang, PlotState, WeatherSummary } from '../types/api'

export interface BeforeAfterBannerProps {
  weatherSummary: WeatherSummary
  selectedPlot: PlotState | null
  mode: AppMode
  lang: Lang
}

function formatTemp(value: number): string {
  return `${value.toFixed(1)}°C`
}

function formatTpi(tpi: number): string {
  return `${tpi > 0 ? `+${tpi.toFixed(1)}` : tpi.toFixed(1)}m`
}

export function BeforeAfterBanner({
  weatherSummary,
  selectedPlot,
  mode,
  lang,
}: BeforeAfterBannerProps) {
  const t = STRINGS[lang]
  const canopyTemp = selectedPlot?.min_canopy_c ?? weatherSummary.lowest_canopy_c
  const plotTpi = selectedPlot?.tpi_m ?? -2.4
  const risk = selectedPlot?.risk_level ?? (canopyTemp <= 0.5 ? 'RED' : canopyTemp <= 2.0 ? 'AMBER' : 'GREEN')
  const isFrostDeception = mode !== 'live' && (risk === 'RED' || risk === 'AMBER')

  const terrainLabel =
    plotTpi <= -1.2
      ? t.tonight.basinLow
      : plotTpi <= 0.5
        ? t.tonight.basinMid
        : t.tonight.basinHigh

  const rightCardClasses =
    risk === 'RED'
      ? 'border-rose-400 bg-gradient-to-br from-red-700 via-red-800 to-slate-900 text-white shadow-[0_0_24px_rgba(225,29,72,0.35)]'
      : risk === 'AMBER'
        ? 'border-amber-300 bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.28)]'
        : 'border-emerald-400/70 bg-gradient-to-br from-emerald-700 to-emerald-900 text-white shadow-lg'

  const rightBadgeClasses =
    risk === 'AMBER'
      ? 'bg-slate-950/15 text-slate-950 border border-slate-950/25'
      : 'bg-black/25 text-white border border-white/20'

  return (
    <section
      aria-label="Standard weather app vs PalaGuard canopy temperature comparison"
      className="grid w-full min-w-0 grid-cols-2 gap-2 sm:gap-4"
    >
      {/* Left panel: Muted/struck standard 2m weather app */}
      <div
        className={`relative min-w-0 overflow-hidden rounded-2xl border p-3 sm:p-4 ${
          isFrostDeception
            ? 'border-slate-700/90 bg-slate-900/90 text-slate-300'
            : 'border-slate-800 bg-slate-900/70 text-slate-200'
        }`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[11px] font-bold leading-snug text-slate-300 sm:text-xs">
            {t.tonight.beforeAppTitle}
          </span>
          <CloudSun className="h-4 w-4 shrink-0 text-slate-400" />
        </div>

        <div className="mt-2 flex items-baseline gap-1.5">
          <span
            className={`text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl ${
              isFrostDeception
                ? 'text-slate-400 line-through decoration-rose-500/90 decoration-2'
                : 'text-slate-100'
            }`}
          >
            {formatTemp(weatherSummary.standard_app_temp_c)}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/90 px-2 py-0.5 text-[10px] font-semibold text-slate-300 sm:text-[11px]">
            {isFrostDeception && (
              <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
            )}
            <span className="truncate">{t.tonight.beforeAppRisk}</span>
          </span>
        </div>
      </div>

      {/* Right panel: Bold high-contrast PalaGuard canopy frost readout */}
      <div
        className={`relative min-w-0 overflow-hidden rounded-2xl border p-3 transition-colors sm:p-4 ${rightCardClasses}`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[11px] font-extrabold leading-snug sm:text-xs">
            {t.tonight.afterPalaTitle}
          </span>
          {risk === 'RED' ? (
            <Snowflake className="h-4 w-4 shrink-0 animate-pulse text-cyan-200" />
          ) : risk === 'GREEN' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-slate-950" />
          )}
        </div>

        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl">
            {formatTemp(canopyTemp)}
          </span>
        </div>

        <div className="mt-2">
          <span
            className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold sm:text-[11px] ${rightBadgeClasses}`}
          >
            <span className="truncate">
              TPI {formatTpi(plotTpi)} • {terrainLabel}
            </span>
          </span>
        </div>
      </div>
    </section>
  )
}
