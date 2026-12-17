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
  const risk =
    selectedPlot?.risk_level ??
    (canopyTemp <= 0.5 ? 'RED' : canopyTemp <= 2.0 ? 'AMBER' : 'GREEN')
  const isFrostDeception = mode !== 'live' && (risk === 'RED' || risk === 'AMBER')

  const terrainLabel =
    plotTpi <= -1.2
      ? t.tonight.basinLow
      : plotTpi <= 0.5
        ? t.tonight.basinMid
        : t.tonight.basinHigh

  const rightCardClasses =
    risk === 'RED'
      ? 'border-[#9F4420] bg-[#C8643B] text-[#FAF7F0] shadow-md'
      : risk === 'AMBER'
        ? 'border-[#B88D16] bg-[#E8B931] text-[#242926] shadow-md'
        : 'border-[#2A643B] bg-[#2A643B] text-[#FAF7F0] shadow-md'

  const rightBadgeClasses =
    risk === 'AMBER'
      ? 'bg-[#242926]/12 text-[#242926] border border-[#242926]/25'
      : 'bg-[#242926]/25 text-[#FAF7F0] border border-[#FAF7F0]/25'

  return (
    <section
      aria-label="Standard weather app vs Annapurna canopy temperature comparison"
      className="grid w-full min-w-0 grid-cols-2 gap-2 @sm:gap-4"
    >
      {/* Left panel: Muted/struck standard 2m weather app */}
      <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-2.5 text-[#242926] @sm:p-4">
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[10px] font-bold leading-snug text-[#6E7B73] @sm:text-xs">
            {t.tonight.beforeAppTitle}
          </span>
          <CloudSun className="h-4 w-4 shrink-0 text-[#6E7B73]" />
        </div>

        <div className="mt-1.5 flex items-baseline gap-1.5 @sm:mt-2">
          <span
            className={`text-xl font-extrabold tabular-nums tracking-tight @sm:text-3xl ${
              isFrostDeception
                ? 'text-[#6E7B73] line-through decoration-[#C8643B] decoration-2'
                : 'text-[#242926]'
            }`}
          >
            {formatTemp(weatherSummary.standard_app_temp_c)}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 @sm:mt-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#6E7B73]/30 bg-[#FAF7F0] px-2 py-0.5 text-[10px] font-semibold text-[#242926] @sm:text-[11px]">
            {isFrostDeception && (
              <AlertTriangle className="h-3 w-3 shrink-0 text-[#C8643B]" />
            )}
            <span className="truncate">{t.tonight.beforeAppRisk}</span>
          </span>
        </div>
      </div>

      {/* Right panel: Bold high-contrast Annapurna canopy frost readout */}
      <div
        className={`relative min-w-0 overflow-hidden rounded-2xl border p-2.5 transition-colors @sm:p-4 ${rightCardClasses}`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[10px] font-extrabold leading-snug @sm:text-xs">
            {t.tonight.afterPalaTitle}
          </span>
          {risk === 'RED' ? (
            <Snowflake className="h-4 w-4 shrink-0 animate-pulse text-[#FAF7F0]" />
          ) : risk === 'GREEN' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E5F2E8]" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#242926]" />
          )}
        </div>

        <div className="mt-1.5 flex items-baseline gap-1.5 @sm:mt-2">
          <span className="text-xl font-extrabold tabular-nums tracking-tight @sm:text-3xl">
            {formatTemp(canopyTemp)}
          </span>
        </div>

        <div className="mt-1.5 @sm:mt-2">
          <span
            className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold @sm:text-[11px] ${rightBadgeClasses}`}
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
