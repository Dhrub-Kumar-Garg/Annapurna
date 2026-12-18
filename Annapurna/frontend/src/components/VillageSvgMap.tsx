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
  textColor: string
  badgeBg: string
  badgeText: string
  isFrost: boolean
}

function getPlotColorTheme(tempC: number, isSelected: boolean): PlotColorTheme {
  if (tempC <= 0.5) {
    return {
      fill: '#C8643B',
      stroke: isSelected ? '#242926' : '#FAF7F0',
      strokeWidth: isSelected ? 4 : 2,
      textColor: '#FAF7F0',
      badgeBg: '#242926',
      badgeText: '#FAF7F0',
      isFrost: true,
    }
  }
  if (tempC <= 2.0) {
    return {
      fill: '#E8B931',
      stroke: isSelected ? '#242926' : '#A67C13',
      strokeWidth: isSelected ? 4 : 1.75,
      textColor: '#242926',
      badgeBg: '#FAF7F0',
      badgeText: '#242926',
      isFrost: false,
    }
  }
  if (tempC <= 5.0) {
    return {
      fill: '#3B5B78',
      stroke: isSelected ? '#242926' : '#FAF7F0',
      strokeWidth: isSelected ? 4 : 1.5,
      textColor: '#FAF7F0',
      badgeBg: '#242926',
      badgeText: '#FAF7F0',
      isFrost: false,
    }
  }
  return {
    fill: '#3E8E55',
    stroke: isSelected ? '#242926' : '#2A643B',
    strokeWidth: isSelected ? 4 : 1.5,
    textColor: '#FAF7F0',
    badgeBg: '#2A643B',
    badgeText: '#FAF7F0',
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
  return lang === 'hi'
    ? `${hhmm} (${h12}:${mStr} ${period})`
    : `${h12}:${mStr} ${period}`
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
  const sunsetIdx =
    timelineHours.indexOf('17:00') !== -1
      ? timelineHours.indexOf('17:00')
      : timelineHours.indexOf('18:00') !== -1
        ? timelineHours.indexOf('18:00')
        : 0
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
      label: `${timelineHours[0] ?? '14:00'} • ${t.villageMap.markerStart}`,
    },
    {
      key: 'sunset',
      index: sunsetIdx,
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
      className="w-full min-w-0 overflow-hidden rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] shadow-md"
    >
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#6E7B73]/25 bg-[#F2ECE1] px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-[#242926] sm:text-base">
            {t.villageMap.title}
          </h2>
          <p className="text-xs text-[#6E7B73]">{t.villageMap.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold tabular-nums ${
              lowestAtHour <= 0.5
                ? 'border-[#C8643B] bg-[#C8643B] text-[#FAF7F0]'
                : lowestAtHour <= 2.0
                  ? 'border-[#B88D16] bg-[#E8B931] text-[#242926]'
                  : 'border-[#3E8E55] bg-[#E5F2E8] text-[#2A643B]'
            }`}
          >
            <Snowflake className="h-3.5 w-3.5 shrink-0" />
            <span>
              {currentHour} • {lowestAtHour.toFixed(1)}°C
            </span>
          </span>
        </div>
      </div>

      {/* Single-Line Canopy Temperature Legend & Weather App Strip ABOVE Map */}
      <div
        aria-label="Canopy temperature color legend"
        className="no-scrollbar flex w-full flex-nowrap items-center justify-between gap-3 overflow-x-auto whitespace-nowrap border-b border-[#6E7B73]/20 bg-[#FAF7F0] px-4 py-2 text-[11px] font-bold text-[#242926]"
      >
        <div className="flex shrink-0 flex-nowrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#3E8E55]" />
            <span>{t.villageMap.bandSafe}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#3B5B78]" />
            <span>{t.villageMap.bandCool}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#E8B931]" />
            <span>{t.villageMap.bandWarn}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#C8643B]" />
            <span>{t.villageMap.bandFrost}</span>
          </span>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#6E7B73]/30 bg-[#F2ECE1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#242926]">
          <span className="text-[#6E7B73]">{t.villageMap.standardAppRef}</span>
          <span className="tabular-nums text-[#C8643B]">
            {weatherSummary.standard_app_temp_c.toFixed(1)}°C
          </span>
        </div>
      </div>

      {/* Topographic SVG Canvas (viewBox extended top/bottom so headers never overlap polygons) */}
      <div className="w-full bg-[#FAF7F0]">
        <svg
          viewBox="0 -30 600 462"
          role="img"
          aria-label="Kumher village 8-plot topographic frost map"
          className="block h-auto w-full select-none"
        >
          <defs>
            <radialGradient id="basinPoolGrad" cx="50%" cy="52%" r="52%">
              <stop offset="0%" stopColor="#3B5B78" stopOpacity="0.16" />
              <stop offset="65%" stopColor="#3B5B78" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FAF7F0" stopOpacity="0" />
            </radialGradient>

            <filter id="selectedGlow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="3.5"
                floodColor="#242926"
                floodOpacity="0.35"
              />
            </filter>
          </defs>

          {/* Subtle Earth & Terrain Contours */}
          <rect x="0" y="-30" width="600" height="462" fill="#FAF7F0" />
          <ellipse cx="296" cy="216" rx="224" ry="142" fill="url(#basinPoolGrad)" />

          <ellipse
            cx="296"
            cy="216"
            rx="276"
            ry="184"
            fill="none"
            stroke="#D8D0C1"
            strokeWidth="1.3"
            strokeDasharray="6 5"
          />
          <ellipse
            cx="296"
            cy="216"
            rx="202"
            ry="132"
            fill="none"
            stroke="#3B5B78"
            strokeWidth="1.2"
            strokeDasharray="5 4"
            opacity="0.35"
          />
          <ellipse
            cx="296"
            cy="216"
            rx="132"
            ry="84"
            fill="none"
            stroke="#3B5B78"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.45"
          />

          {/* Cold air drainage flow arrows along bund gaps */}
          <g stroke="#3B5B78" strokeWidth="1.4" strokeDasharray="3 4" opacity="0.5">
            <line x1="210" y1="126" x2="226" y2="144" />
            <line x1="380" y1="126" x2="366" y2="144" />
            <line x1="158" y1="216" x2="178" y2="216" />
            <line x1="432" y1="216" x2="412" y2="216" />
          </g>

          {/* Shared Borewell Pump House & Pipe Lines routed cleanly along bund gaps */}
          <g>
            <path
              d="M 152 -12 L 299 -12 L 299 134 L 304 234 L 174 236 M 304 234 L 414 238 M 304 234 L 298 308"
              fill="none"
              stroke="#3B5B78"
              strokeWidth="1.6"
              strokeDasharray="4 4"
              opacity="0.55"
            />
            <rect
              x="16"
              y="-23"
              width="136"
              height="22"
              rx="11"
              fill="#F2ECE1"
              stroke="#3B5B78"
              strokeWidth="1.4"
            />
            <circle cx="29" cy="-12" r="4.5" fill="#3B5B78" />
            <text
              x="89"
              y="-8.5"
              textAnchor="middle"
              fill="#242926"
              fontSize="10"
              fontWeight="800"
            >
              {t.villageMap.pumpHouseLabel}
            </text>
          </g>

          {/* Topographic Zone Captions in dedicated non-overlapping top & bottom bands */}
          <text
            x="338"
            y="-8.5"
            textAnchor="middle"
            fill="#6E7B73"
            fontSize="10.5"
            fontWeight="700"
          >
            {t.villageMap.upperRidgeZone}
          </text>

          <text
            x="298"
            y="416"
            textAnchor="middle"
            fill="#3B5B78"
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
                  fillOpacity={isSelected ? 1 : 0.9}
                  stroke={theme.stroke}
                  strokeWidth={theme.strokeWidth}
                  strokeLinejoin="round"
                  style={{ transition: 'fill 300ms ease, stroke 200ms ease' }}
                />

                {/* Centroid High-Contrast Labels */}
                <text
                  x={cx}
                  y={cy - 13}
                  textAnchor="middle"
                  fill={theme.textColor}
                  fontSize="10"
                  fontWeight="700"
                >
                  {firstName} • {shortCrop}
                </text>

                <text
                  x={cx}
                  y={cy + 5}
                  textAnchor="middle"
                  fill={theme.textColor}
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
                  fill={theme.badgeBg}
                  fillOpacity="0.88"
                />
                <text
                  x={cx}
                  y={cy + 21.5}
                  textAnchor="middle"
                  fill={theme.badgeText}
                  fontSize="9"
                  fontWeight="700"
                >
                  {tpiText}
                </text>

                {/* Snowflake Badge on Sub-0.5°C Frost Plots (compact inside polygon) */}
                {theme.isFrost && (
                  <g className="animate-pulse">
                    <circle
                      cx={cx + 38}
                      cy={cy - 16}
                      r="8"
                      fill="#FAF7F0"
                      stroke="#242926"
                      strokeWidth="1.2"
                    />
                    <text
                      x={cx + 38}
                      y={cy - 12.5}
                      textAnchor="middle"
                      fill="#3B5B78"
                      fontSize="10"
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

      {/* Interactive 18-Hour Time Scrubber Bar */}
      <div className="border-t border-[#6E7B73]/25 bg-[#F2ECE1] px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-pressed={isPlaying}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#3B5B78] bg-[#3B5B78] px-4 py-2 text-xs font-extrabold text-[#FAF7F0] shadow-xs transition hover:bg-[#2E4860] active:scale-[0.98] sm:text-sm"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 shrink-0" />
            ) : (
              <Play className="h-4 w-4 shrink-0" />
            )}
            <span>
              {isPlaying ? t.villageMap.pauseLabel : t.villageMap.playLabel}
            </span>
            <kbd className="rounded border border-[#FAF7F0]/30 bg-[#242926]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#FAF7F0]">
              Space
            </kbd>
          </button>

          {/* Live Current-Hour Readout Chip */}
          <div className="inline-flex items-center gap-2 rounded-xl border border-[#6E7B73]/30 bg-[#FAF7F0] px-3 py-2 text-xs font-extrabold text-[#242926] tabular-nums">
            <span className="h-2 w-2 rounded-full bg-[#3B5B78]" />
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
            className="h-2.5 w-full cursor-pointer accent-[#3B5B78]"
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
                    ? 'border-[#B88D16]/60 bg-[#E8B931]/25 text-[#242926] hover:bg-[#E8B931]/40'
                    : isNear
                      ? 'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0]'
                      : 'border-[#6E7B73]/25 bg-[#FAF7F0] text-[#6E7B73] hover:border-[#3E8E55] hover:text-[#242926]'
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
