import { useState } from 'react'
import { AlertCircle, Droplets, RotateCcw, Zap } from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { Lang, PlotState, PumpId, PumpSlot } from '../types/api'

export interface BorewellTimelineProps {
  plots: PlotState[]
  pumpSlots: PumpSlot[]
  selectedPlotId: string
  lang: Lang
  mutating?: boolean
  onSelectPlot: (plotId: string) => void
  onSimulateConflict: () => Promise<void>
  onResetDemo: () => Promise<void>
}

const TRACK_START_MIN = 14 * 60 // 14:00 (840)
const TRACK_END_MIN = 18 * 60 // 18:00 (1080)
const TRACK_SPAN_MIN = TRACK_END_MIN - TRACK_START_MIN // 240
const SUNSET_MIN = 17 * 60 + 35 // 17:35 (1055)

function toMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (Number.isNaN(h) || Number.isNaN(m)) return TRACK_START_MIN
  return h * 60 + m
}

function toPercent(minutes: number): number {
  const clamped = Math.max(TRACK_START_MIN, Math.min(TRACK_END_MIN, minutes))
  return ((clamped - TRACK_START_MIN) / TRACK_SPAN_MIN) * 100
}

const RULER_MARKS: Array<{ hhmm: string; align: string }> = [
  { hhmm: '14:15', align: '-translate-x-1/2' },
  { hhmm: '15:00', align: '-translate-x-1/2' },
  { hhmm: '15:45', align: '-translate-x-1/2' },
  { hhmm: '16:30', align: '-translate-x-1/2' },
  { hhmm: '17:15', align: '-translate-x-1/2' },
  { hhmm: '18:00', align: '-translate-x-full' },
]

export function BorewellTimeline({
  plots,
  pumpSlots,
  selectedPlotId,
  lang,
  mutating = false,
  onSelectPlot,
  onSimulateConflict,
  onResetDemo,
}: BorewellTimelineProps) {
  const t = STRINGS[lang]
  const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null)

  const plotMap = new Map(plots.map((p) => [p.id, p]))
  const activeSlots = pumpSlots.filter((slot) => slot.status !== 'CANCELLED')

  const sunsetPct = toPercent(SUNSET_MIN)

  const inspectedSlot =
    activeSlots.find((s) => s.slot_id === hoveredSlotId) ??
    activeSlots.find((s) => s.plot_id === selectedPlotId) ??
    activeSlots[0] ??
    null

  const shiftedSlots = activeSlots.filter((s) => s.status === 'SHIFTED')
  const primaryShifted = shiftedSlots[0] ?? null
  const promotedWinner =
    activeSlots.find(
      (s) => s.start === '16:30' && s.pump_id === 'pump-2' && s.status === 'CONFIRMED',
    ) ??
    activeSlots.find((s) => s.plot_id === 'plot-3' && s.status === 'CONFIRMED') ??
    null

  const getSlotStyles = (slot: PumpSlot, isSelected: boolean): string => {
    const plot = plotMap.get(slot.plot_id)
    const risk = plot?.risk_level ?? 'GREEN'

    const selectedRing = isSelected
      ? 'ring-2 ring-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
      : ''

    if (slot.status === 'SHIFTED') {
      return `border-amber-400 bg-amber-500/20 text-amber-50 ${selectedRing}`
    }
    if (risk === 'RED') {
      return `border-rose-400/80 bg-rose-600/30 text-white ${selectedRing}`
    }
    if (risk === 'AMBER') {
      return `border-amber-400/60 bg-amber-600/20 text-amber-100 ${selectedRing}`
    }
    return `border-emerald-400/60 bg-emerald-600/20 text-emerald-100 ${selectedRing}`
  }

  const renderPumpLane = (pumpId: PumpId, pumpLabel: string) => {
    const laneSlots = activeSlots
      .filter((slot) => slot.pump_id === pumpId)
      .sort((a, b) => a.start.localeCompare(b.start))

    return (
      <div className="flex items-stretch gap-2">
        {/* Pump Row Header */}
        <div className="flex w-20 shrink-0 flex-col justify-center rounded-xl border border-slate-800 bg-slate-950/90 px-2.5 py-2">
          <span className="flex items-center gap-1 text-xs font-extrabold text-cyan-200">
            <Droplets className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className="truncate">{pumpLabel}</span>
          </span>
        </div>

        {/* Gantt Track (14:00 -> 18:00) */}
        <div className="relative h-16 min-w-0 flex-1 rounded-xl border border-slate-800/90 bg-slate-950/75">
          {/* Subtle 45-min grid lines */}
          {RULER_MARKS.map((mark) => (
            <div
              key={mark.hhmm}
              style={{ left: `${toPercent(toMinutes(mark.hhmm))}%` }}
              className="pointer-events-none absolute inset-y-0 border-l border-slate-800/70"
            />
          ))}

          {/* Sunset 17:35 vertical dashed orange marker */}
          <div
            style={{ left: `${sunsetPct}%` }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-orange-400/80"
          />

          {/* Positioned 45-minute slot blocks */}
          {laneSlots.map((slot) => {
            const startMin = toMinutes(slot.start)
            const endMin = toMinutes(slot.end)
            const leftPct = toPercent(startMin)
            const widthPct = Math.max(
              10,
              toPercent(endMin) - toPercent(startMin),
            )
            const plot = plotMap.get(slot.plot_id)
            const isSelected = slot.plot_id === selectedPlotId
            const firstName =
              (lang === 'hi' ? slot.farmer_name_hi : slot.farmer_name_en).split(
                ' ',
              )[0] ?? slot.plot_id
            const shortCrop = plot
              ? (lang === 'hi' ? plot.crop_label_hi : plot.crop_label_en).split(
                  ' ',
                )[0]
              : slot.crop

            return (
              <button
                key={slot.slot_id}
                type="button"
                onClick={() => onSelectPlot(slot.plot_id)}
                onMouseEnter={() => setHoveredSlotId(slot.slot_id)}
                onMouseLeave={() => setHoveredSlotId(null)}
                onFocus={() => setHoveredSlotId(slot.slot_id)}
                onBlur={() => setHoveredSlotId(null)}
                style={{
                  left: `calc(${leftPct}% + 2px)`,
                  width: `calc(${widthPct}% - 4px)`,
                }}
                title={`${lang === 'hi' ? slot.farmer_name_hi : slot.farmer_name_en} (${slot.start}–${slot.end}) • ${t.borewellTimeline.priorityPrefix} ${slot.priority_score} — ${lang === 'hi' ? slot.note_hi : slot.note_en}`}
                aria-pressed={isSelected}
                className={`absolute inset-y-1 z-20 flex flex-col justify-center overflow-hidden rounded-lg border px-1.5 text-left transition-all duration-300 hover:brightness-110 focus:outline-none ${getSlotStyles(slot, isSelected)}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[11px] font-extrabold leading-tight">
                    {firstName}
                  </span>
                  {slot.status === 'SHIFTED' && (
                    <span className="shrink-0 animate-pulse rounded bg-amber-400 px-1 py-0.5 text-[8.5px] font-black uppercase leading-none text-slate-950">
                      {t.borewellTimeline.shiftedTag}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-1 text-[9.5px] font-semibold opacity-90">
                  <span className="truncate">{shortCrop}</span>
                  <span className="shrink-0 tabular-nums">{slot.start}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const buildConflictSummary = (): string => {
    if (!primaryShifted) return ''
    const shiftedPlot = plotMap.get(primaryShifted.plot_id)
    const shiftedName =
      lang === 'hi'
        ? primaryShifted.farmer_name_hi
        : primaryShifted.farmer_name_en
    const shiftedCrop = shiftedPlot
      ? (lang === 'hi' ? shiftedPlot.crop_label_hi : shiftedPlot.crop_label_en).split(' ')[0]
      : primaryShifted.crop
    const shiftedRisk = shiftedPlot ? t.risk[shiftedPlot.risk_level].short : 'GREEN'

    if (promotedWinner) {
      const winnerPlot = plotMap.get(promotedWinner.plot_id)
      const winnerName =
        lang === 'hi'
          ? promotedWinner.farmer_name_hi
          : promotedWinner.farmer_name_en
      const winnerCrop = winnerPlot
        ? (lang === 'hi' ? winnerPlot.crop_label_hi : winnerPlot.crop_label_en).split(' ')[0]
        : promotedWinner.crop
      const winnerPump =
        promotedWinner.pump_id === 'pump-1'
          ? t.borewellTimeline.pump1
          : t.borewellTimeline.pump2

      if (lang === 'hi') {
        return `${winnerName} (${winnerCrop}, ${winnerPlot ? t.risk[winnerPlot.risk_level].short : ''}, अंक ${Math.round(promotedWinner.priority_score)}) को ${winnerPump} पर ${promotedWinner.start} मिला → ${shiftedName} (${shiftedCrop}, ${shiftedRisk}) ${primaryShifted.start} पर शिफ्ट हुए`
      }
      return `${winnerName} (${winnerCrop}, ${winnerPlot?.risk_level ?? 'RED'}, Priority ${Math.round(promotedWinner.priority_score)}) won ${promotedWinner.start} on ${winnerPump} → ${shiftedName} (${shiftedCrop}, ${shiftedPlot?.risk_level ?? 'GREEN'}) shifted to ${primaryShifted.start}`
    }

    return lang === 'hi' ? primaryShifted.note_hi : primaryShifted.note_en
  }

  return (
    <section
      aria-label={t.borewellTimeline.title}
      className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl"
    >
      {/* 1. Header & One-Click Conflict Simulator */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              {t.borewellTimeline.title}
            </h2>
            <span className="inline-flex items-center rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
              {t.borewellTimeline.feederBadge}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={mutating}
            onClick={() => void onSimulateConflict()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-500/25 to-orange-500/25 px-3.5 py-2 text-xs font-extrabold text-amber-100 shadow-md transition hover:border-amber-300 hover:from-amber-500/35 hover:to-orange-500/35 active:scale-[0.98] disabled:opacity-50"
          >
            <Zap className={`h-4 w-4 shrink-0 text-amber-300 ${mutating ? 'animate-pulse' : ''}`} />
            <span>
              {mutating
                ? t.borewellTimeline.conflictRunningBtn
                : t.borewellTimeline.conflictBtn}
            </span>
          </button>

          <button
            type="button"
            disabled={mutating}
            onClick={() => void onResetDemo()}
            title={t.borewellTimeline.resetBtn}
            aria-label={t.borewellTimeline.resetBtn}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-slate-500 hover:text-white active:scale-[0.98] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>{t.borewellTimeline.resetBtn}</span>
          </button>
        </div>
      </div>

      {/* 2. 2-Lane Horizontal Gantt Timeline (14:00 -> 18:00) */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="min-w-[440px] space-y-2">
          {/* Time Ruler + Sunset Tag */}
          <div className="flex items-end gap-2">
            <div className="w-20 shrink-0" />
            <div className="relative h-7 flex-1">
              {/* Sunset label pill */}
              <div
                style={{ left: `${sunsetPct}%` }}
                className="absolute -top-0.5 -translate-x-1/2 whitespace-nowrap rounded-full border border-orange-400/60 bg-orange-950/90 px-1.5 py-0.5 text-[9.5px] font-extrabold text-orange-200"
              >
                {t.borewellTimeline.sunsetTag}
              </div>

              {RULER_MARKS.map((mark) => (
                <span
                  key={mark.hhmm}
                  style={{ left: `${toPercent(toMinutes(mark.hhmm))}%` }}
                  className={`absolute bottom-0 text-[10px] font-bold tabular-nums text-slate-400 ${mark.align}`}
                >
                  {mark.hhmm}
                </span>
              ))}
            </div>
          </div>

          {renderPumpLane('pump-1', t.borewellTimeline.pump1)}
          {renderPumpLane('pump-2', t.borewellTimeline.pump2)}
        </div>
      </div>

      {/* Hover / Selected Slot Note & Priority Sub-Row */}
      {inspectedSlot && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs">
          <div className="min-w-0 flex-1">
            <span className="font-extrabold text-white">
              {lang === 'hi'
                ? inspectedSlot.farmer_name_hi
                : inspectedSlot.farmer_name_en}{' '}
              ({inspectedSlot.start}–{inspectedSlot.end}):
            </span>{' '}
            <span className="text-slate-300">
              {lang === 'hi' ? inspectedSlot.note_hi : inspectedSlot.note_en}
            </span>
          </div>
          <span className="shrink-0 rounded-lg border border-cyan-500/30 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-extrabold text-cyan-200 tabular-nums">
            {t.borewellTimeline.priorityPrefix} {Math.round(inspectedSlot.priority_score)}
          </span>
        </div>
      )}

      {/* 3. Live Conflict Resolution Callout Strip */}
      {primaryShifted && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-cyan-500/15 px-3.5 py-2.5 text-xs text-amber-50 shadow-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="min-w-0">
            <span className="font-extrabold uppercase tracking-wide text-amber-300">
              {t.borewellTimeline.conflictCalloutTitle}:{' '}
            </span>
            <span className="font-semibold text-white">
              {buildConflictSummary()}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
