import { Pause, Play, Snowflake } from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { Lang, PlotState, WeatherSummary } from '../types/api'

export interface VillageSvgMapProps {
  plots: PlotState[]
  timelineHours: string[]
  weatherSummary: WeatherSummary
  selectedPlotId: string
  scrubberIndex: number
  isPlaying: boolean
  lang: Lang
  onSelectPlot: (plotId: string) => void
  onScrub: (index: number) => void
  onTogglePlay: () => void
}

interface PlotColorTheme {
  fill: string
  stroke: string
  strokeWidth: number
  isFrost: boolean
}

function getPlotColorTheme(tempC: number, isSelected: boolean): PlotColorTheme {
  if (tempC <= 0.5) {
    return {
      fill: '#dc2626',
      stroke: isSelected ? '#e0f2fe' : '#38bdf8',
      strokeWidth: isSelected ? 4 : 2.5,
      isFrost: true,
    }
  }
  if (tempC <= 2.0) {
    return {
      fill: '#d97706',
      stroke: isSelected ? '#e0f2fe' : '#fde68a',
      strokeWidth: isSelected ? 4 : 1.75,
      isFrost: false,
    }
  }
  if (tempC <= 5.0) {
    return {
      fill: '#0d9488',
      stroke: isSelected ? '#e0f2fe' : '#5eead4',
      strokeWidth: isSelected ? 4 : 1.5,
      isFrost: false,
    }
  }
  return {
    fill: '#15803d',
    stroke: isSelected ? '#e0f2fe' : '#86efac',
    strokeWidth: isSelected ? 4 : 1.5,
    isFrost: false,
  }
}

function formatHourBadge(hhmm: string, lang: Lang): string {
  const [hStr, mStr] = hhmm.split(':')
  const hour = Number(hStr)
  if (Number.isNaN(hour)) return hhmm
  const period =
    hour >= 18 || hour < 5
      ? lang === 'hi'
        ? 'रात'
        : hour >= 12
          ? 'PM'
          : 'AM'
      : hour >= 12
        ? lang === 'hi'
          ? 'दोपहर'
          : 'PM'
        : lang === 'hi'
          ? 'सुबह'
          : 'AM'
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return lang === 'hi' ? `${hhmm} (${h12}:${mStr} ${period})` : `${h12}:${mStr} ${period}`
}

export function VillageSvgMap({
  plots,
  timelineHours,
  weatherSummary,
  selectedPlotId,
  scrubberIndex,
  isPlaying,
  lang,
  onSelectPlot,
  onScrub,
  onTogglePlay,
}: VillageSvgMapProps) {
  const t = STRINGS[lang]
  const safeMax = Math.max(0, timelineHours.length - 1)
  const clampedIndex = Math.max(0, Math.min(safeMax, scrubberIndex))
  const currentHour = timelineHours[clampedIndex] ?? '04:00'

  const hourTemps = plots.map(
    (p) => p.hourly_canopy_c[clampedIndex] ?? p.min_canopy_c,
  )
  const lowestAtHour =
    hourTemps.length > 0 ? Math.min(...hourTemps) : weatherSummary.lowest_canopy_c

  const midnightIdx = timelineHours.indexOf('00:00')
  const peakFrostIdx =
    timelineHours.indexOf('04:00') !== -1
      ? timelineHours.indexOf('04:00')
      : timelineHours.indexOf('05:00')
  const sunriseIdx =
    timelineHours.indexOf('07:00') !== -1
      ? timelineHours.indexOf('07:00')
      : safeMax

  const markers = [
    {
      key: 'start',
      index: 0,
      label: `${timelineHours[0] ?? '18:00'} • ${t.villageMap.markerStart}`,
    },
    {
      key: 'sunset',
      index: 0,
      label: t.villageMap.markerSunset,
    },
    {
      key: 'midnight',
      index: midnightIdx >= 0 ? midnightIdx : Math.floor(safeMax / 3),
      label: t.villageMap.markerMidnight,
    },
    {
      key: 'peak',
      index: peakFrostIdx >= 0 ? peakFrostIdx : Math.floor((safeMax * 2) / 3),
      label: t.villageMap.markerPeakFrost,
    },
    {
      key: 'morning',
      index: sunriseIdx >= 0 ? sunriseIdx : safeMax,
      label: `${timelineHours[sunriseIdx >= 0 ? sunriseIdx : safeMax] ?? '07:00'} • ${t.villageMap.markerMorning}`,
    },
  ]

  return (
    <section
      aria-label={t.villageMap.title}
      className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl"
    >
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-white sm:text-base">
            {t.villageMap.title}
          </h2>
          <p className="text-xs text-slate-400">{t.villageMap.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
              lowestAtHour <= 0.5
                ? 'border-cyan-400/60 bg-rose-600/25 text-rose-100'
                : lowestAtHour <= 2.0
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-100'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
            }`}
          >
            <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
            <span>
              {currentHour} • {lowestAtHour.toFixed(1)}°C
            </span>
          </span>
        </div>
      </div>

      {/* Topographic SVG Canvas + Floating Legend Pill */}
      <div className="relative w-full bg-[#070E1A]">
        {/* Floating Top-Right Legend Pill */}
        <div
          aria-label="Canopy temperature color legend"
          className="pointer-events-auto absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/90 px-2.5 py-2 text-[10px] font-bold text-slate-200 shadow-lg backdrop-blur-md"
        >
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-1">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#15803d]" />
              <span>{t.villageMap.bandSafe}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0d9488]" />
              <span>{t.villageMap.bandCool}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#d97706]" />
              <span>{t.villageMap.bandWarn}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[#38bdf8] bg-[#dc2626]" />
              <span>{t.villageMap.bandFrost}</span>
            </span>
          </div>
          <div className="border-t border-slate-800 pt-1 text-center text-[10px] font-extrabold text-slate-300">
            {t.villageMap.standardAppRef}{' '}
            <span className="text-amber-300">
              {weatherSummary.standard_app_temp_c.toFixed(1)}°C
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 600 420"
          role="img"
          aria-label="Kumher village 8-plot topographic frost map"
          className="block h-auto w-full select-none"
        >
          <defs>
            <radialGradient id="basinPoolGrad" cx="50%" cy="52%" r="52%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.14" />
              <stop offset="65%" stopColor="#0EA5E9" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#070E1A" stopOpacity="0" />
            </radialGradient>

            <filter id="selectedGlow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="4"
                floodColor="#38BDF8"
                floodOpacity="0.7"
              />
            </filter>
          </defs>

          {/* Subtle Terrain Contours */}
          <rect x="0" y="0" width="600" height="420" fill="#070E1A" />
          <ellipse cx="296" cy="216" rx="220" ry="140" fill="url(#basinPoolGrad)" />

          <ellipse
            cx="296"
            cy="216"
            rx="276"
            ry="184"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.2"
            strokeDasharray="6 5"
          />
          <ellipse
            cx="296"
            cy="216"
            rx="202"
            ry="132"
            fill="none"
            stroke="#1E3A5F"
            strokeWidth="1.2"
            strokeDasharray="5 4"
          />
          <ellipse
            cx="296"
            cy="216"
            rx="132"
            ry="84"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.35"
          />

          {/* Cold air drainage flow lines from upper ridge down into central frost pocket */}
          <g stroke="#38BDF8" strokeWidth="1.4" strokeDasharray="3 4" opacity="0.45">
            <line x1="210" y1="126" x2="226" y2="152" />
            <line x1="380" y1="126" x2="366" y2="152" />
            <line x1="158" y1="216" x2="180" y2="216" />
            <line x1="432" y1="216" x2="412" y2="216" />
          </g>

          {/* Shared Borewell Pump House & Faint Irrigation Pipe Lines along bund gaps */}
          <g>
            <path
              d="M 122 15 L 298 128 L 303 234 L 174 238 M 303 234 L 414 240 M 303 234 L 298 308"
              fill="none"
              stroke="#22D3EE"
              strokeWidth="1.6"
              strokeDasharray="4 4"
              opacity="0.42"
            />
            <rect
              x="14"
              y="5"
              width="122"
              height="21"
              rx="10.5"
              fill="#0F172A"
              stroke="#22D3EE"
              strokeWidth="1.3"
            />
            <circle cx="27" cy="15.5" r="4.5" fill="#22D3EE" />
            <text
              x="80"
              y="19"
              textAnchor="middle"
              fill="#CFFAFE"
              fontSize="10"
              fontWeight="800"
            >
              {t.villageMap.pumpHouseLabel}
            </text>
          </g>

          {/* Topographic Zone Captions */}
          <text
            x="298"
            y="18"
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="10.5"
            fontWeight="700"
          >
            {t.villageMap.upperRidgeZone}
          </text>

          <text
            x="298"
            y="411"
            textAnchor="middle"
            fill="#7DD3FC"
            fontSize="10.5"
            fontWeight="700"
          >
            {t.villageMap.lowBasinZone}
          </text>

          {/* 8 Interactive Farm Polygons */}
          {plots.map((plot) => {
            const isSelected = plot.id === selectedPlotId
            const tempC =
              plot.hourly_canopy_c[clampedIndex] ?? plot.min_canopy_c
            const theme = getPlotColorTheme(tempC, isSelected)
            const [cx, cy] = plot.svg_centroid
            const firstName =
              (lang === 'hi' ? plot.farmer_name_hi : plot.farmer_name_en).split(
                ' ',
              )[0] ?? plot.id
            const shortCrop =
              (lang === 'hi' ? plot.crop_label_hi : plot.crop_label_en).split(
                ' ',
              )[0] ?? plot.crop
            const tpiText = `TPI ${plot.tpi_m > 0 ? `+${plot.tpi_m}` : plot.tpi_m}m`

            return (
              <g
                key={plot.id}
                role="button"
                tabIndex={0}
                aria-label={`${lang === 'hi' ? plot.farmer_name_hi : plot.farmer_name_en}, ${tempC.toFixed(1)}°C, ${tpiText}`}
                aria-pressed={isSelected}
                onClick={() => onSelectPlot(plot.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectPlot(plot.id)
                  }
                }}
                className="cursor-pointer outline-none"
                filter={isSelected ? 'url(#selectedGlow)' : undefined}
              >
                <polygon
                  points={plot.svg_polygon}
                  fill={theme.fill}
                  fillOpacity={isSelected ? 0.96 : 0.85}
                  stroke={theme.stroke}
                  strokeWidth={theme.strokeWidth}
                  strokeLinejoin="round"
                  style={{ transition: 'fill 300ms ease, stroke 200ms ease' }}
                />

                {/* Centroid High-Contrast Labels */}
                <text
                  x={cx}
                  y={cy - 11}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {firstName} • {shortCrop}
                </text>

                <text
                  x={cx}
                  y={cy + 6}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="14.5"
                  fontWeight="800"
                >
                  {tempC > 0 ? `+${tempC.toFixed(1)}°C` : `${tempC.toFixed(1)}°C`}
                </text>

                <rect
                  x={cx - 31}
                  y={cy + 11}
                  width="62"
                  height="15"
                  rx="7.5"
                  fill="#020617"
                  fillOpacity="0.6"
                />
                <text
                  x={cx}
                  y={cy + 21.5}
                  textAnchor="middle"
                  fill="#E2E8F0"
                  fontSize="9.2"
                  fontWeight="700"
                >
                  {tpiText}
                </text>

                {/* Animated Snowflake Badge on Sub-0.5°C Frost Plots */}
                {theme.isFrost && (
                  <g className="animate-pulse">
                    <circle
                      cx={cx + 42}
                      cy={cy - 14}
                      r="9"
                      fill="#0F172A"
                      stroke="#38BDF8"
                      strokeWidth="1.4"
                    />
                    <text
                      x={cx + 42}
                      y={cy - 10.5}
                      textAnchor="middle"
                      fill="#BAE6FD"
                      fontSize="11"
                      fontWeight="800"
                    >
                      ❄
                    </text>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      {/* 2. Interactive 18-Hour Time Scrubber Bar */}
      <div className="border-t border-slate-800 bg-slate-950/90 px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-pressed={isPlaying}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2 text-xs font-extrabold text-cyan-100 transition hover:bg-cyan-500/30 active:scale-[0.98] sm:text-sm"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 shrink-0" />
            ) : (
              <Play className="h-4 w-4 shrink-0" />
            )}
            <span>
              {isPlaying ? t.villageMap.pauseLabel : t.villageMap.playLabel}
            </span>
            <kbd className="rounded border border-cyan-400/40 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
              Space
            </kbd>
          </button>

          {/* Live Current-Hour Readout Chip */}
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-extrabold text-white tabular-nums">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            <span>{formatHourBadge(currentHour, lang)}</span>
          </div>
        </div>

        {/* Range Slider */}
        <div className="mt-3">
          <input
            type="range"
            min={0}
            max={safeMax}
            value={clampedIndex}
            onChange={(e) => onScrub(Number(e.target.value))}
            aria-label="18-hour frost spread timeline scrubber"
            className="h-2.5 w-full cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Visual Timeline Markers */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
          {markers.map((marker) => {
            const isNear =
              marker.key !== 'sunset' && clampedIndex === marker.index
            return (
              <button
                key={marker.key}
                type="button"
                onClick={() => onScrub(marker.index)}
                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                  marker.key === 'sunset'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                    : isNear
                      ? 'border-cyan-400 bg-cyan-500/25 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {marker.label}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
