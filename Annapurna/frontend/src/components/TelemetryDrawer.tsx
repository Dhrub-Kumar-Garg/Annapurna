import { useState } from 'react'
import { ChevronDown, Database, Info, Mountain, Thermometer } from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { Lang, PlotState, WeatherSummary } from '../types/api'

export interface TelemetryDrawerProps {
  weatherSummary: WeatherSummary
  selectedPlot: PlotState | null
  lang: Lang
}

export function TelemetryDrawer({
  weatherSummary,
  selectedPlot,
  lang,
}: TelemetryDrawerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const t = STRINGS[lang]

  const tpiVal = selectedPlot?.tpi_m ?? -2.4
  // Map TPI [-3.0 .. +3.0] -> 0% .. 100% along visual depression-vs-ridge bar
  const clampedTpi = Math.max(-3, Math.min(3, tpiVal))
  const tpiMarkerPct = ((clampedTpi + 3) / 6) * 100

  const weatherGrid = [
    {
      key: 'temperature_2m',
      value: `${weatherSummary.standard_app_temp_c.toFixed(1)}°C`,
    },
    {
      key: 'dew_point_2m',
      value: `${weatherSummary.dew_point_2m_c.toFixed(1)}°C`,
    },
    {
      key: 'cloud_cover_low',
      value: `${weatherSummary.cloud_cover_low_pct.toFixed(0)}%`,
    },
    {
      key: 'wind_speed_10m',
      value: `${weatherSummary.wind_speed_10m_kmh.toFixed(1)} km/h`,
    },
    {
      key: 'soil_temperature_0cm',
      value: `${weatherSummary.soil_temp_0cm_c.toFixed(1)}°C`,
    },
    {
      key: 'soil_moisture_0_to_1cm',
      value: `${weatherSummary.soil_moisture_0_to_1cm.toFixed(2)} m³/m³`,
    },
  ]

  return (
    <section
      aria-label={t.telemetry.title}
      className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-lg"
    >
      {/* Compact 1-Line Collapsible Summary Bar */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-slate-800/60"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Database className="h-4 w-4 shrink-0 text-cyan-400" />
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-slate-100">
              {t.telemetry.title}
            </div>
            <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
              2m: {weatherSummary.standard_app_temp_c.toFixed(1)}°C | Dew:{' '}
              {weatherSummary.dew_point_2m_c.toFixed(1)}°C | Cloud:{' '}
              {weatherSummary.cloud_cover_low_pct.toFixed(0)}% | Wind:{' '}
              {weatherSummary.wind_speed_10m_kmh.toFixed(1)} km/h | TPI:{' '}
              {tpiVal > 0 ? `+${tpiVal.toFixed(1)}` : tpiVal.toFixed(1)}m
            </div>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-cyan-300' : ''
          }`}
        />
      </button>

      {/* Expanded Telemetry Details */}
      {isOpen && (
        <div className="space-y-4 border-t border-slate-800 bg-slate-950/60 p-4">
          {/* Open-Meteo Weather Grid */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-200">
                <Thermometer className="h-3.5 w-3.5 text-sky-400" />
                <span>{t.telemetry.weatherGridTitle}</span>
              </h3>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                {weatherSummary.source}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {weatherGrid.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2"
                >
                  <div className="truncate font-mono text-[10px] text-slate-400">
                    {item.key}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-white">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Copernicus DEM GLO-90 Breakdown */}
          {selectedPlot && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-200">
                <Mountain className="h-3.5 w-3.5 text-emerald-400" />
                <span>
                  {t.telemetry.demTitle} ({selectedPlot.id})
                </span>
              </h3>

              {/* Visual Depression vs Ridge Bar */}
              <div className="mb-2.5 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold">
                  <span className="text-rose-300">
                    {t.telemetry.depressionLabel}
                  </span>
                  <span className="font-mono text-cyan-300">
                    TPI: {tpiVal > 0 ? `+${tpiVal.toFixed(1)}` : tpiVal.toFixed(1)}m
                  </span>
                  <span className="text-emerald-300">
                    {t.telemetry.ridgeLabel}
                  </span>
                </div>

                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-rose-600/70 via-amber-500/60 to-emerald-500/70">
                  <div
                    style={{ left: '50%' }}
                    className="absolute inset-y-0 w-0.5 bg-slate-950/80"
                  />
                  <div
                    style={{ left: `calc(${tpiMarkerPct}% - 6px)` }}
                    className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400 shadow"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
                  <div className="truncate text-[10px] text-slate-400">
                    {t.telemetry.coordsLabel}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-bold text-white">
                    {selectedPlot.lat.toFixed(4)}, {selectedPlot.lon.toFixed(4)}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
                  <div className="truncate text-[10px] text-slate-400">
                    {t.telemetry.elevationLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-white">
                    {selectedPlot.elevation_m.toFixed(1)} m
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
                  <div className="truncate text-[10px] text-slate-400">
                    {t.telemetry.tpiLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-cyan-300">
                    {selectedPlot.tpi_m > 0
                      ? `+${selectedPlot.tpi_m.toFixed(1)}`
                      : selectedPlot.tpi_m.toFixed(1)}{' '}
                    m
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
                  <div className="truncate text-[10px] text-slate-400">
                    {t.telemetry.soilMoistureLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-white">
                    {selectedPlot.soil_moisture.toFixed(2)}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
                  <div className="truncate text-[10px] text-slate-400">
                    {t.telemetry.sensitivityLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-white">
                    {selectedPlot.sensitivity_weight.toFixed(2)}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2">
                  <div className="truncate text-[10px] text-slate-400">
                    {t.telemetry.priorityLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-amber-300">
                    {Math.round(selectedPlot.priority_score)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Physics Formula Footnote */}
          <p className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-[11px] leading-relaxed text-slate-300">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span>{t.telemetry.formulaFootnote}</span>
          </p>
        </div>
      )}
    </section>
  )
}
