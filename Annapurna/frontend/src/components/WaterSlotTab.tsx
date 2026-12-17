import { useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Droplets,
  RefreshCw,
  RotateCcw,
  Square,
  Sun,
  Users,
  Volume2,
  XCircle,
} from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { VoiceSource } from '../hooks/useVoicePlayer'
import type { Lang, PlotState, PumpId, PumpSlot, SlotStatus } from '../types/api'

export interface WaterSlotTabProps {
  plots: PlotState[]
  pumpSlots: PumpSlot[]
  selectedPlot: PlotState | null
  lang: Lang
  mutating?: boolean
  isSpeaking?: boolean
  voiceSource?: VoiceSource
  onSelectPlot: (plotId: string) => void
  onSpeak: (text: string) => void
  onRequestSlot: (
    plotId: string,
    requestedStart: string,
    action: 'request' | 'cancel',
  ) => Promise<void>
  onResetDemo?: () => Promise<void>
}

const ARC_CX = 180
const ARC_CY = 152
const ARC_R = 118
const WINDOW_START_MIN = 14 * 60 // 14:00 (840)
const WINDOW_END_MIN = 18 * 60 // 18:00 (1080)
const WINDOW_SPAN_MIN = WINDOW_END_MIN - WINDOW_START_MIN // 240
const SUNSET_MIN = 17 * 60 + 35 // 17:35 (5:35 PM)

function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (Number.isNaN(h) || Number.isNaN(m)) return WINDOW_START_MIN
  return h * 60 + m
}

function minutesToArcPoint(minutes: number, radius = ARC_R) {
  const clamped = Math.max(WINDOW_START_MIN, Math.min(WINDOW_END_MIN, minutes))
  const fraction = (clamped - WINDOW_START_MIN) / WINDOW_SPAN_MIN
  const theta = Math.PI * (1 - fraction)
  return {
    x: ARC_CX + radius * Math.cos(theta),
    y: ARC_CY - radius * Math.sin(theta),
  }
}

function buildArcPath(startMin: number, endMin: number, radius = ARC_R): string {
  const p1 = minutesToArcPoint(startMin, radius)
  const p2 = minutesToArcPoint(endMin, radius)
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
}

function format12Hour(hhmm: string, lang: Lang): string {
  const [hStr, mStr] = hhmm.split(':')
  const hour = Number(hStr)
  if (Number.isNaN(hour)) return hhmm
  const period =
    hour >= 12 ? (lang === 'hi' ? 'शाम' : 'PM') : lang === 'hi' ? 'सुबह' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return lang === 'hi' ? `${hour12}:${mStr}` : `${hour12}:${mStr} ${period}`
}

function formatWindow(start: string, end: string, lang: Lang): string {
  if (lang === 'hi') {
    return `${format12Hour(start, lang)} – ${format12Hour(end, lang)} शाम`
  }
  return `${format12Hour(start, lang)} – ${format12Hour(end, lang)}`
}

function formatPump(pumpId: PumpId, lang: Lang): string {
  if (pumpId === 'pump-1') return lang === 'hi' ? 'पंप 1' : 'Pump 1'
  return lang === 'hi' ? 'पंप 2' : 'Pump 2'
}

function statusBadgeStyle(status: SlotStatus): string {
  if (status === 'CONFIRMED') {
    return 'border-[#3E8E55]/50 bg-[#E5F2E8] text-[#2A643B]'
  }
  if (status === 'SHIFTED') {
    return 'border-[#B88D16]/60 bg-[#FCF4D9] text-[#242926]'
  }
  return 'border-[#C8643B]/60 bg-[#F9EBE4] text-[#9F4420]'
}

export function WaterSlotTab({
  plots,
  pumpSlots,
  selectedPlot,
  lang,
  mutating = false,
  isSpeaking = false,
  voiceSource = null,
  onSelectPlot,
  onSpeak,
  onRequestSlot,
  onResetDemo,
}: WaterSlotTabProps) {
  const t = STRINGS[lang]
  const currentPlot = selectedPlot ?? plots[0] ?? null
  const assignedSlot = currentPlot?.assigned_slot ?? null
  const hasActiveSlot =
    Boolean(assignedSlot) && assignedSlot?.status !== 'CANCELLED'

  const confirmContextKey = `${currentPlot?.id ?? ''}:${assignedSlot?.start ?? ''}:${assignedSlot?.pump_id ?? ''}:${assignedSlot?.status ?? ''}`
  const [confirmedKey, setConfirmedKey] = useState<string | null>(null)
  const isLocallyConfirmed = confirmedKey === confirmContextKey

  const plotMap = new Map(plots.map((p) => [p.id, p]))

  // Sun-Arc geometry
  const fullArcPath = buildArcPath(WINDOW_START_MIN, WINDOW_END_MIN)
  const duskArcPath = buildArcPath(SUNSET_MIN, WINDOW_END_MIN)
  const sunsetPt = minutesToArcPoint(SUNSET_MIN)
  const duskEndPt = minutesToArcPoint(WINDOW_END_MIN)
  const duskWedgePath = `M ${ARC_CX} ${ARC_CY} L ${sunsetPt.x.toFixed(2)} ${sunsetPt.y.toFixed(2)} A ${ARC_R} ${ARC_R} 0 0 1 ${duskEndPt.x.toFixed(2)} ${duskEndPt.y.toFixed(2)} Z`

  const slotStartMin = assignedSlot ? timeToMinutes(assignedSlot.start) : 0
  const slotEndMin = assignedSlot ? timeToMinutes(assignedSlot.end) : 0
  const slotArcPath =
    hasActiveSlot && assignedSlot
      ? buildArcPath(slotStartMin, slotEndMin)
      : null
  const slotStartPt = hasActiveSlot ? minutesToArcPoint(slotStartMin) : null
  const slotEndPt = hasActiveSlot ? minutesToArcPoint(slotEndMin) : null

  const hourTicks = [
    {
      hhmm: '14:00',
      label: lang === 'hi' ? '2:00' : '2 PM',
      anchor: 'middle' as const,
    },
    { hhmm: '15:00', label: '3:00', anchor: 'end' as const },
    { hhmm: '16:00', label: '4:00', anchor: 'middle' as const },
    { hhmm: '17:00', label: '5:00', anchor: 'start' as const },
    {
      hhmm: '18:00',
      label: lang === 'hi' ? '6:00' : '6 PM',
      anchor: 'middle' as const,
    },
  ]

  const alreadyHolding430 =
    hasActiveSlot && assignedSlot?.start === '16:30'

  const buildSpokenSlotText = (): string => {
    if (!currentPlot) return ''
    const farmer =
      lang === 'hi' ? currentPlot.farmer_name_hi : currentPlot.farmer_name_en
    if (!assignedSlot || assignedSlot.status === 'CANCELLED') {
      return lang === 'hi'
        ? `${farmer}, आज आपकी कोई सक्रिय बोरवेल बारी नहीं है। आप नीचे से नया समय मांग सकते हैं।`
        : `${farmer}, you currently have no active borewell turn today. You can request a slot below.`
    }
    const pump = formatPump(assignedSlot.pump_id, lang)
    const note = lang === 'hi' ? assignedSlot.note_hi : assignedSlot.note_en
    return lang === 'hi'
      ? `${farmer}, आपकी 45 मिनट की बोरवेल बारी ${pump} पर ${assignedSlot.start} से ${assignedSlot.end} बजे तय है। सूर्यास्त 5:35 से पहले हल्की सिंचाई पूरी करें ताकि रात के पाले से पहले पत्तियां सूख जाएं। ${note}`
      : `${farmer}, your 45-minute borewell turn is on ${pump} from ${assignedSlot.start} to ${assignedSlot.end}. Finish light irrigation before sunset at 5:35 PM so foliage dries before freezing. ${note}`
  }

  const handleConfirmClick = () => {
    if (!currentPlot) return
    if (!hasActiveSlot) {
      void onRequestSlot(currentPlot.id, '16:30', 'request')
      return
    }
    setConfirmedKey(confirmContextKey)
  }

  const sortedQueue = [...pumpSlots].sort((a, b) => {
    if (a.status === 'CANCELLED' && b.status !== 'CANCELLED') return 1
    if (b.status === 'CANCELLED' && a.status !== 'CANCELLED') return -1
    if (a.start !== b.start) return b.start.localeCompare(a.start)
    return a.pump_id.localeCompare(b.pump_id)
  })

  return (
    <div className="w-full min-w-0 space-y-3 @sm:space-y-4">
      {/* Compact Farmer Plot Picker Pill Strip */}
      <div className="w-full min-w-0">
        <div
          role="tablist"
          aria-label={t.controls.selectPlot}
          className="no-scrollbar flex w-full gap-2 overflow-x-auto pb-1"
        >
          {plots.map((plot) => {
            const isSelected = plot.id === currentPlot?.id
            const firstName =
              (lang === 'hi' ? plot.farmer_name_hi : plot.farmer_name_en).split(
                ' ',
              )[0] ?? plot.id
            const slotBadge =
              plot.assigned_slot && plot.assigned_slot.status !== 'CANCELLED'
                ? plot.assigned_slot.start
                : '--:--'
            const riskDot =
              plot.risk_level === 'RED'
                ? 'bg-[#C8643B]'
                : plot.risk_level === 'AMBER'
                  ? 'bg-[#E8B931]'
                  : 'bg-[#3E8E55]'

            return (
              <button
                key={plot.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectPlot(plot.id)}
                className={`flex min-h-[64px] shrink-0 flex-col justify-center rounded-2xl border px-3.5 py-2 text-left transition active:scale-[0.98] ${
                  isSelected
                    ? 'border-[#2A643B] bg-[#E5F2E8] text-[#242926] shadow-xs ring-1 ring-[#3E8E55]'
                    : 'border-[#6E7B73]/30 bg-[#F2ECE1] text-[#242926] hover:border-[#3E8E55]/60'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${riskDot}`} />
                  <span className="text-xs font-extrabold whitespace-nowrap">
                    {firstName}
                  </span>
                </div>
                <span className="mt-1 text-xs font-bold tabular-nums text-[#2A643B]">
                  {slotBadge} •{' '}
                  {plot.assigned_slot
                    ? formatPump(plot.assigned_slot.pump_id, lang)
                    : '—'}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 1. Custom Responsive SVG Sun-Arc (14:00 -> 18:00 IST) */}
      <section
        aria-label={t.waterTab.arcTitle}
        className="w-full min-w-0 rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-3 shadow-sm @sm:p-5"
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-sm font-extrabold text-[#242926] @sm:text-lg">
              <Sun className="h-4 w-4 shrink-0 text-[#E8B931] @sm:h-5 @sm:w-5" />
              <span className="truncate">{t.waterTab.arcTitle}</span>
            </h1>
            <p className="mt-0.5 text-xs leading-snug text-[#6E7B73]">
              {t.waterTab.arcSubtitle}
            </p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[420px]">
          <svg
            viewBox="0 0 360 202"
            role="img"
            aria-label="14:00 to 18:00 borewell Sun-Arc showing sunset at 5:35 PM and assigned 45-minute irrigation slot"
            className="h-auto w-full select-none"
          >
            <defs>
              <linearGradient id="sunSkyTrack" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#E8B931" />
                <stop offset="55%" stopColor="#C8643B" />
                <stop offset="100%" stopColor="#3B5B78" />
              </linearGradient>

              <linearGradient id="slotArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B5B78" />
                <stop offset="100%" stopColor="#3E8E55" />
              </linearGradient>

              <linearGradient id="duskWedgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C8643B" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#3B5B78" stopOpacity="0.22" />
              </linearGradient>
            </defs>

            {/* Dusk boundary shading after sunset (17:35 -> 18:00) */}
            <path d={duskWedgePath} fill="url(#duskWedgeGrad)" />

            {/* Horizon baseline */}
            <line
              x1="36"
              y1={ARC_CY}
              x2="324"
              y2={ARC_CY}
              stroke="#6E7B73"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            {/* Full golden-to-dusk sky semicircle track */}
            <path
              d={fullArcPath}
              fill="none"
              stroke="url(#sunSkyTrack)"
              strokeWidth="8"
              strokeLinecap="round"
              opacity="0.4"
            />

            {/* Deeper twilight rim along 17:35 -> 18:00 */}
            <path
              d={duskArcPath}
              fill="none"
              stroke="#3B5B78"
              strokeWidth="8"
              strokeLinecap="round"
              opacity="0.7"
            />

            {/* Hour tick marks and time labels */}
            {hourTicks.map((tick) => {
              const min = timeToMinutes(tick.hhmm)
              const inner = minutesToArcPoint(min, ARC_R - 6)
              const outer = minutesToArcPoint(min, ARC_R + 6)
              const labelPt = minutesToArcPoint(min, ARC_R + 18)
              const isEndpoint = tick.hhmm === '14:00' || tick.hhmm === '18:00'
              return (
                <g key={tick.hhmm}>
                  <line
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#6E7B73"
                    strokeWidth="1.5"
                  />
                  <text
                    x={labelPt.x}
                    y={isEndpoint ? ARC_CY + 18 : labelPt.y + 3}
                    textAnchor={tick.anchor}
                    fill="#242926"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {tick.label}
                  </text>
                </g>
              )
            })}

            {/* Highlighted 45-minute assigned borewell slot */}
            {slotArcPath && slotStartPt && slotEndPt && (
              <g>
                <path
                  d={slotArcPath}
                  fill="none"
                  stroke="#E5F2E8"
                  strokeWidth="18"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                <path
                  d={slotArcPath}
                  fill="none"
                  stroke="url(#slotArcGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <circle
                  cx={slotStartPt.x}
                  cy={slotStartPt.y}
                  r="5.5"
                  fill="#FAF7F0"
                  stroke="#3B5B78"
                  strokeWidth="2.5"
                />
                <circle
                  cx={slotEndPt.x}
                  cy={slotEndPt.y}
                  r="5.5"
                  fill="#FAF7F0"
                  stroke="#2A643B"
                  strokeWidth="2.5"
                />
              </g>
            )}

            {/* Glowing Sunset Marker (5:35 PM) */}
            <g>
              <line
                x1={ARC_CX}
                y1={ARC_CY}
                x2={sunsetPt.x}
                y2={sunsetPt.y}
                stroke="#C8643B"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              <circle
                cx={sunsetPt.x}
                cy={sunsetPt.y}
                r="13"
                fill="#E8B931"
                opacity="0.35"
              />
              <circle
                cx={sunsetPt.x}
                cy={sunsetPt.y}
                r="6.5"
                fill="#C8643B"
                stroke="#FAF7F0"
                strokeWidth="2"
              />
              {/* Sunset pill positioned cleanly inside arch headroom */}
              <line
                x1="280"
                y1="98"
                x2={sunsetPt.x - 4}
                y2={sunsetPt.y - 4}
                stroke="#C8643B"
                strokeWidth="1.5"
              />
              <rect
                x="182"
                y="78"
                width="106"
                height="22"
                rx="11"
                fill="#FAF7F0"
                stroke="#C8643B"
                strokeWidth="1.4"
              />
              <text
                x="235"
                y="93"
                textAnchor="middle"
                fill="#242926"
                fontSize="10.5"
                fontWeight="800"
              >
                {t.waterTab.sunsetLabel}
              </text>
            </g>

            {/* Center slot readout inside semicircle */}
            {hasActiveSlot && assignedSlot ? (
              <g>
                <text
                  x={ARC_CX}
                  y="129"
                  textAnchor="middle"
                  fill="#242926"
                  fontSize="16"
                  fontWeight="800"
                >
                  {formatWindow(assignedSlot.start, assignedSlot.end, lang)}
                </text>
                <text
                  x={ARC_CX}
                  y="146"
                  textAnchor="middle"
                  fill="#2A643B"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {formatPump(assignedSlot.pump_id, lang)} •{' '}
                  {t.slotStatus[assignedSlot.status]}
                </text>
              </g>
            ) : (
              <text
                x={ARC_CX}
                y="138"
                textAnchor="middle"
                fill="#6E7B73"
                fontSize="12.5"
                fontWeight="700"
              >
                {t.waterTab.noActiveTurn}
              </text>
            )}

            {/* Dusk zone footer label */}
            <text
              x="312"
              y="188"
              textAnchor="end"
              fill="#3B5B78"
              fontSize="10"
              fontWeight="700"
            >
              {t.waterTab.duskZoneLabel}
            </text>
          </svg>
        </div>
      </section>

      {/* 2. Assigned Borewell Ticket Card */}
      <section
        aria-label="Assigned borewell ticket"
        className="w-full min-w-0 rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {assignedSlot ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B5B78]/35 bg-[#E8EFF5] px-2.5 py-1 text-xs font-extrabold text-[#3B5B78]">
                  <Droplets className="h-3.5 w-3.5" />
                  <span>{formatPump(assignedSlot.pump_id, lang)}</span>
                </span>
              ) : null}

              {assignedSlot && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${statusBadgeStyle(assignedSlot.status)}`}
                >
                  {t.slotStatus[assignedSlot.status]}
                </span>
              )}
            </div>

            <p className="mt-2 text-lg font-extrabold tabular-nums text-[#242926] @sm:mt-2.5 @sm:text-2xl">
              {hasActiveSlot && assignedSlot
                ? formatWindow(assignedSlot.start, assignedSlot.end, lang)
                : t.waterTab.noActiveTurn}
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#2A643B]">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{t.waterTab.ticketDuration}</span>
            </p>
          </div>
        </div>

        {assignedSlot && (
          <p className="mt-2.5 rounded-xl border border-[#6E7B73]/25 bg-[#FAF7F0] p-2.5 text-xs font-medium leading-relaxed text-[#242926] @sm:mt-3 @sm:p-3 @sm:text-sm">
            {lang === 'hi' ? assignedSlot.note_hi : assignedSlot.note_en}
          </p>
        )}

        {/* 64px Speak Slot Button */}
        <button
          type="button"
          onClick={() => onSpeak(buildSpokenSlotText())}
          aria-pressed={isSpeaking}
          className="mt-3 flex min-h-[64px] w-full items-center justify-between gap-2.5 rounded-2xl border border-[#3B5B78]/45 bg-[#E8EFF5] px-3.5 py-2.5 text-left text-sm font-extrabold text-[#242926] transition hover:bg-[#3B5B78] hover:text-[#FAF7F0] active:scale-[0.98] @sm:mt-3.5 @sm:px-4 @sm:py-3 @sm:text-base"
        >
          <span className="flex min-w-0 items-center gap-3">
            {isSpeaking ? (
              <Square className="h-5 w-5 shrink-0 fill-[#C8643B] text-[#C8643B]" />
            ) : (
              <Volume2 className="h-6 w-6 shrink-0 text-[#3B5B78]" />
            )}
            <span className="truncate">
              {isSpeaking
                ? `${t.tonight.voiceStopBtn} / Stop`
                : `🔊 ${t.waterTab.speakSlotBtn} / Speak Slot`}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-2">
            {isSpeaking && voiceSource && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                  voiceSource === 'polly'
                    ? 'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0]'
                    : 'border-[#6E7B73]/40 bg-[#FAF7F0] text-[#242926]'
                }`}
              >
                {voiceSource === 'polly'
                  ? `✨ ${t.tonight.voiceSourcePolly}`
                  : t.tonight.voiceSourceBrowser}
              </span>
            )}

            <span aria-hidden="true" className="flex h-6 shrink-0 items-end gap-1">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  style={{
                    animationDelay: `${bar * 120}ms`,
                    height: isSpeaking
                      ? `${[18, 24, 14, 22, 16][bar]}px`
                      : `${[8, 13, 10, 14, 8][bar]}px`,
                  }}
                  className={`w-1 rounded-full transition-all ${
                    isSpeaking
                      ? 'animate-voice-wave bg-[#3B5B78]'
                      : 'bg-[#6E7B73]/45'
                  }`}
                />
              ))}
            </span>
          </span>
        </button>
      </section>

      {/* 3. One-Tap Action Buttons (all min-h-[64px]) */}
      <section
        aria-label="Borewell slot actions"
        className="w-full min-w-0 space-y-2.5"
      >
        {isLocallyConfirmed && hasActiveSlot && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-[#3E8E55] bg-[#E5F2E8] px-4 py-3 text-sm font-bold text-[#2A643B]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#3E8E55]" />
            <span>{t.waterTab.confirmedToast}</span>
          </div>
        )}

        <button
          type="button"
          disabled={mutating || !currentPlot}
          onClick={handleConfirmClick}
          className={`flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold shadow-sm transition active:scale-[0.98] disabled:opacity-50 @sm:text-base ${
            isLocallyConfirmed && hasActiveSlot
              ? 'border-2 border-[#2A643B] bg-[#3E8E55] text-[#FAF7F0]'
              : 'bg-[#2A643B] text-[#FAF7F0] hover:bg-[#3E8E55]'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>✅ {t.waterTab.confirmSlotBtn}</span>
        </button>

        <button
          type="button"
          disabled={mutating || !currentPlot || alreadyHolding430}
          onClick={() =>
            currentPlot && void onRequestSlot(currentPlot.id, '16:30', 'request')
          }
          className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl border border-[#B88D16] bg-[#E8B931] px-4 py-3 text-sm font-extrabold text-[#242926] transition hover:brightness-95 active:scale-[0.98] disabled:opacity-60 @sm:text-base"
        >
          <RefreshCw
            className={`h-5 w-5 shrink-0 ${mutating ? 'animate-spin' : ''}`}
          />
          <span>
            🔄{' '}
            {alreadyHolding430
              ? t.waterTab.already430Note
              : t.waterTab.request430Btn}
          </span>
        </button>

        <button
          type="button"
          disabled={mutating || !currentPlot || !hasActiveSlot}
          onClick={() =>
            currentPlot && void onRequestSlot(currentPlot.id, '', 'cancel')
          }
          className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C8643B]/70 bg-[#F9EBE4] px-4 py-3 text-sm font-extrabold text-[#9F4420] transition hover:bg-[#C8643B] hover:text-[#FAF7F0] active:scale-[0.98] disabled:opacity-50 @sm:text-base"
        >
          <XCircle className="h-5 w-5 shrink-0" />
          <span>❌ {t.waterTab.releaseSlotBtn}</span>
        </button>

        {onResetDemo && (
          <button
            type="button"
            disabled={mutating}
            onClick={() => void onResetDemo()}
            className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl border border-[#6E7B73]/35 bg-[#F2ECE1] px-4 py-3 text-sm font-bold text-[#242926] transition hover:border-[#3E8E55] active:scale-[0.98] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4 shrink-0 text-[#6E7B73]" />
            <span>{t.waterTab.resetQueueBtn}</span>
          </button>
        )}
      </section>

      {/* 4. Village Queue Mini-List */}
      <section
        aria-label={t.waterTab.queueTitle}
        className="w-full min-w-0 rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-4"
      >
        <div className="mb-3 flex items-start gap-2.5">
          <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#3B5B78]" />
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#242926] @sm:text-base">
              {t.waterTab.queueTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#6E7B73]">
              {t.waterTab.queueSubtitle}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {sortedQueue.map((slot) => {
            const plot = plotMap.get(slot.plot_id)
            const isSelected = slot.plot_id === currentPlot?.id
            const riskColor =
              plot?.risk_level === 'RED'
                ? 'bg-[#C8643B]'
                : plot?.risk_level === 'AMBER'
                  ? 'bg-[#E8B931]'
                  : 'bg-[#3E8E55]'

            return (
              <button
                key={slot.slot_id}
                type="button"
                onClick={() => onSelectPlot(slot.plot_id)}
                className={`flex min-h-[64px] w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                  isSelected
                    ? 'border-[#2A643B] bg-[#E5F2E8]'
                    : 'border-[#6E7B73]/25 bg-[#FAF7F0] hover:border-[#3E8E55]/60'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${riskColor}`} />
                    <span className="truncate text-xs font-bold text-[#242926] @sm:text-sm">
                      {lang === 'hi' ? slot.farmer_name_hi : slot.farmer_name_en}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[#6E7B73]">
                      (
                      {plot
                        ? lang === 'hi'
                          ? plot.crop_label_hi.split(' ')[0]
                          : plot.crop_label_en.split(' ')[0]
                        : slot.crop}
                      )
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6E7B73]">
                    <span>
                      {t.waterTab.whyHerePrefix}{' '}
                      {plot
                        ? `${plot.tpi_m > 0 ? `+${plot.tpi_m}` : plot.tpi_m}m • ${plot.min_canopy_c}°C`
                        : '--'}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-[#3B5B78]">
                      {formatPump(slot.pump_id, lang)}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-xs font-extrabold tabular-nums text-[#3B5B78]">
                    {slot.start}–{slot.end}
                  </div>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadgeStyle(slot.status)}`}
                  >
                    {t.slotStatus[slot.status]}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
