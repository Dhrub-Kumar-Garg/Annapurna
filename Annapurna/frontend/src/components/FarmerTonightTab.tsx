import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Droplets,
  Flame,
  Info,
  Layers,
  Shovel,
  Snowflake,
  Square,
  Sun,
  Volume2,
} from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { VoiceSource } from '../hooks/useVoicePlayer'
import type { AgrometAdvisory, Lang, PlotState } from '../types/api'

export interface FarmerTonightTabProps {
  plots: PlotState[]
  selectedPlot: PlotState | null
  agrometAdvisory: AgrometAdvisory
  lang: Lang
  isSpeaking?: boolean
  voiceSource?: VoiceSource
  onSelectPlot: (plotId: string) => void
  onSpeak: (text: string) => void
  onViewWaterSlot: () => void
}

function formatSlotTime(hhmm: string, lang: Lang): string {
  const [hStr, mStr] = hhmm.split(':')
  const hour = Number(hStr)
  if (Number.isNaN(hour)) return hhmm
  const period =
    hour >= 12 ? (lang === 'hi' ? 'शाम' : 'PM') : lang === 'hi' ? 'सुबह' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return lang === 'hi' ? `${hour12}:${mStr}` : `${hour12}:${mStr} ${period}`
}

function formatSlotWindow(start: string, end: string, lang: Lang): string {
  if (lang === 'hi') {
    return `${formatSlotTime(start, lang)} – ${formatSlotTime(end, lang)} शाम`
  }
  return `${formatSlotTime(start, lang)} – ${formatSlotTime(end, lang)}`
}

function renderDontIcon(index: number) {
  const InnerIcon = index === 0 ? Flame : index === 1 ? Shovel : Layers
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C8643B]/50 bg-[#F9EBE4] text-[#C8643B]">
      <InnerIcon className="h-4 w-4 opacity-75" />
      <Ban
        className="absolute inset-0 m-auto h-7 w-7 text-[#C8643B]"
        strokeWidth={2.2}
      />
    </span>
  )
}

export function FarmerTonightTab({
  plots,
  selectedPlot,
  agrometAdvisory,
  lang,
  isSpeaking = false,
  voiceSource = null,
  onSelectPlot,
  onSpeak,
  onViewWaterSlot,
}: FarmerTonightTabProps) {
  const t = STRINGS[lang]
  const currentPlot = selectedPlot ?? plots[0] ?? null
  const risk = currentPlot?.risk_level ?? 'GREEN'

  const heroStyles =
    risk === 'RED'
      ? 'border-[#9F4420] bg-[#C8643B] text-[#FAF7F0] shadow-md'
      : risk === 'AMBER'
        ? 'border-[#B88D16] bg-[#E8B931] text-[#242926] shadow-md'
        : 'border-[#2A643B] bg-[#2A643B] text-[#FAF7F0] shadow-md'

  const voiceBtnStyles =
    risk === 'AMBER'
      ? 'bg-[#242926] text-[#FAF7F0] hover:bg-[#1B1F1D] border-[#242926] shadow-sm'
      : 'bg-[#FAF7F0] text-[#242926] hover:bg-[#F2ECE1] border-[#FAF7F0] shadow-sm'

  const headline =
    lang === 'hi' ? agrometAdvisory.headline_hi : agrometAdvisory.headline_en

  const assignedSlot = currentPlot?.assigned_slot ?? null
  const pumpLabel =
    assignedSlot?.pump_id === 'pump-1'
      ? lang === 'hi'
        ? 'पंप 1'
        : 'Pump 1'
      : lang === 'hi'
        ? 'पंप 2'
        : 'Pump 2'

  const buildSpokenSummary = (): string => {
    const farmer = currentPlot
      ? lang === 'hi'
        ? currentPlot.farmer_name_hi
        : currentPlot.farmer_name_en
      : ''
    const riskText = t.risk[risk].label
    const canopySentence = currentPlot
      ? lang === 'hi'
        ? `${farmer}, ${riskText}। खेत की पत्तियों का न्यूनतम तापमान ${currentPlot.min_canopy_c.toFixed(1)} डिग्री सेल्सियस है।`
        : `${farmer}, ${riskText}. Estimated canopy minimum is ${currentPlot.min_canopy_c.toFixed(1)} degrees Celsius.`
      : headline
    const slotSentence = assignedSlot
      ? lang === 'hi'
        ? `आपकी सिंचाई बारी ${assignedSlot.start} से ${assignedSlot.end} बजे ${pumpLabel} पर तय है।`
        : `Your borewell turn is reserved from ${assignedSlot.start} to ${assignedSlot.end} on ${pumpLabel}.`
      : ''
    const firstDo = agrometAdvisory.do_list[0]
      ? lang === 'hi'
        ? agrometAdvisory.do_list[0].hi
        : agrometAdvisory.do_list[0].en
      : ''
    const firstDont = agrometAdvisory.dont_list[0]
      ? lang === 'hi'
        ? agrometAdvisory.dont_list[0].hi
        : agrometAdvisory.dont_list[0].en
      : ''
    return [canopySentence, slotSentence, firstDo, firstDont]
      .filter(Boolean)
      .join(' ')
  }

  return (
    <div className="w-full min-w-0 space-y-3 @sm:space-y-4">
      {/* 1. Compact Farmer Plot Picker Pill Strip */}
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
            const shortCrop =
              (lang === 'hi' ? plot.crop_label_hi : plot.crop_label_en).split(
                ' ',
              )[0] ?? plot.crop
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
                    {firstName} • {shortCrop}
                  </span>
                </div>
                <span className="mt-1 text-xs font-bold tabular-nums text-[#3B5B78]">
                  {plot.min_canopy_c > 0
                    ? `+${plot.min_canopy_c.toFixed(1)}°C`
                    : `${plot.min_canopy_c.toFixed(1)}°C`}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 2. Full-Bleed Risk Hero Card with Giant >= 64px Voice Button */}
      <section
        aria-label="Frost Risk Status Hero"
        className={`w-full min-w-0 rounded-2xl border p-3.5 @sm:p-6 ${heroStyles}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${
                risk === 'AMBER'
                  ? 'bg-[#242926]/12 text-[#242926]'
                  : 'bg-[#242926]/25 text-[#FAF7F0]'
              }`}
            >
              {risk === 'RED' ? (
                <Snowflake className="h-4 w-4 animate-pulse" />
              ) : risk === 'GREEN' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Snowflake className="h-4 w-4" />
              )}
              <span>{t.risk[risk].label}</span>
            </span>

            {currentPlot && (
              <p
                className={`mt-2 text-xs font-bold ${
                  risk === 'AMBER' ? 'text-[#242926]/90' : 'text-[#FAF7F0]/90'
                }`}
              >
                {lang === 'hi'
                  ? `${currentPlot.farmer_name_hi} • ${currentPlot.crop_label_hi}`
                  : `${currentPlot.farmer_name_en} • ${currentPlot.crop_label_en}`}
              </p>
            )}
          </div>

          {currentPlot && (
            <div
              className={`shrink-0 rounded-xl px-2.5 py-1.5 text-right ${
                risk === 'AMBER' ? 'bg-[#242926]/12' : 'bg-[#242926]/25'
              }`}
            >
              <div className="text-lg font-extrabold tabular-nums leading-none @sm:text-2xl">
                {currentPlot.min_canopy_c.toFixed(1)}°C
              </div>
              <div className="mt-0.5 text-[10px] font-bold opacity-90">
                {t.risk[risk].badge}
              </div>
            </div>
          )}
        </div>

        <h1 className="mt-2.5 text-base font-extrabold leading-snug @sm:mt-3 @sm:text-xl">
          {headline}
        </h1>

        {/* Giant 64px+ Voice Button */}
        <button
          type="button"
          onClick={() => onSpeak(buildSpokenSummary())}
          aria-pressed={isSpeaking}
          className={`mt-3.5 flex min-h-[64px] w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-extrabold transition active:scale-[0.98] @sm:mt-4 @sm:px-4 @sm:py-3 @sm:text-base ${voiceBtnStyles}`}
        >
          <span className="flex min-w-0 items-center gap-3">
            {isSpeaking ? (
              <Square className="h-5 w-5 shrink-0 fill-[#C8643B] text-[#C8643B]" />
            ) : (
              <Volume2
                className={`h-6 w-6 shrink-0 ${
                  risk === 'AMBER'
                    ? 'text-[#E8B931]'
                    : risk === 'RED'
                      ? 'text-[#C8643B]'
                      : 'text-[#2A643B]'
                }`}
              />
            )}
            <span className="truncate">
              {isSpeaking
                ? `${t.tonight.voiceStopBtn} / Stop`
                : `🔊 ${t.tonight.voiceBtn} / Listen Advice`}
            </span>
          </span>

          {/* Voice source micro-badge + animated waveform bars */}
          <span className="flex shrink-0 items-center gap-2">
            {isSpeaking && voiceSource && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                  voiceSource === 'polly'
                    ? 'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0]'
                    : 'border-[#6E7B73]/40 bg-[#F2ECE1] text-[#242926]'
                }`}
              >
                {voiceSource === 'polly'
                  ? `✨ ${t.tonight.voiceSourcePolly}`
                  : t.tonight.voiceSourceBrowser}
              </span>
            )}

            <span
              aria-hidden="true"
              className="flex h-6 shrink-0 items-end gap-1"
            >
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
                      ? risk === 'AMBER'
                        ? 'animate-voice-wave bg-[#E8B931]'
                        : risk === 'RED'
                          ? 'animate-voice-wave bg-[#C8643B]'
                          : 'animate-voice-wave bg-[#3E8E55]'
                      : 'bg-[#6E7B73]/50'
                  }`}
                />
              ))}
            </span>
          </span>
        </button>
      </section>

      {/* 3. Primary Single-Decision CTA Card: 45-min Borewell Window */}
      <section
        aria-label="Reserved borewell irrigation slot"
        className="w-full min-w-0 rounded-2xl border border-[#3E8E55]/45 bg-[#F2ECE1] p-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wide text-[#2A643B]">
              {t.tonight.reservedSlotTitle}
            </p>
            {assignedSlot ? (
              <p className="mt-1 text-base font-extrabold text-[#242926] tabular-nums @sm:mt-1.5 @sm:text-xl">
                {formatSlotWindow(assignedSlot.start, assignedSlot.end, lang)} •{' '}
                {pumpLabel}
              </p>
            ) : (
              <p className="mt-1 text-sm font-bold text-[#242926] @sm:mt-1.5 @sm:text-base">
                {t.tonight.noSlotAssigned}
              </p>
            )}
            {assignedSlot && (
              <p className="mt-1 text-xs text-[#6E7B73]">
                {lang === 'hi' ? assignedSlot.note_hi : assignedSlot.note_en}
              </p>
            )}
          </div>

          {assignedSlot && (
            <span className="shrink-0 rounded-full border border-[#3E8E55]/50 bg-[#E5F2E8] px-2.5 py-1 text-[11px] font-extrabold text-[#2A643B]">
              {t.slotStatus[assignedSlot.status]}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onViewWaterSlot}
          className="mt-3 flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl bg-[#2A643B] px-4 py-3 text-sm font-extrabold text-[#FAF7F0] shadow-sm transition hover:bg-[#3E8E55] active:scale-[0.98] @sm:mt-3.5 @sm:text-base"
        >
          <span className="flex items-center gap-2.5">
            <Droplets className="h-5 w-5 shrink-0" />
            <span>{t.tonight.viewWaterSlotBtn}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" />
        </button>
      </section>

      {/* 4. Visual DO / DON'T Agronomic Guardrail Cards */}
      <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
        {/* Green DO Card */}
        <section
          aria-label="Agronomic DO list"
          className="min-w-0 rounded-2xl border border-[#3E8E55]/45 bg-[#E5F2E8] p-3.5 @sm:p-4"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2 @sm:mb-3">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#2A643B] @sm:text-base">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3E8E55] @sm:h-5 @sm:w-5" />
              <span>{t.tonight.doBadge}</span>
            </h2>
          </div>

          <ul className="space-y-2.5 @sm:space-y-3">
            {agrometAdvisory.do_list.map((item, index) => {
              const Icon = index % 2 === 0 ? Droplets : Sun
              return (
                <li
                  key={index}
                  className="flex items-start gap-2.5 rounded-xl border border-[#3E8E55]/25 bg-[#FAF7F0] p-2.5 @sm:gap-3 @sm:p-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#3E8E55]/35 bg-[#E5F2E8] text-[#2A643B] @sm:h-9 @sm:w-9">
                    <Icon className="h-4 w-4 @sm:h-5 @sm:w-5" />
                  </span>
                  <span className="text-xs font-semibold leading-relaxed text-[#242926] @sm:text-sm">
                    {lang === 'hi' ? item.hi : item.en}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Terracotta DON'T Card */}
        <section
          aria-label="Agronomic DONT list"
          className="min-w-0 rounded-2xl border border-[#C8643B]/45 bg-[#F9EBE4] p-3.5 @sm:p-4"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2 @sm:mb-3">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#9F4420] @sm:text-base">
              <Ban className="h-4 w-4 shrink-0 text-[#C8643B] @sm:h-5 @sm:w-5" />
              <span>{t.tonight.dontBadge}</span>
            </h2>
            <span className="rounded-full border border-[#C8643B]/40 bg-[#FAF7F0] px-2.5 py-0.5 text-[10px] font-bold text-[#9F4420] @sm:text-[11px]">
              {t.tonight.faoTag}
            </span>
          </div>

          <ul className="space-y-2.5 @sm:space-y-3">
            {agrometAdvisory.dont_list.map((item, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 rounded-xl border border-[#C8643B]/25 bg-[#FAF7F0] p-2.5 @sm:gap-3 @sm:p-3"
              >
                {renderDontIcon(index)}
                <span className="text-xs font-semibold leading-relaxed text-[#242926] @sm:text-sm">
                  {lang === 'hi' ? item.hi : item.en}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 5. Agromet Spray Note */}
      <aside
        aria-label={t.tonight.sprayNoteTitle}
        className="flex w-full min-w-0 items-start gap-2.5 rounded-2xl border border-[#3B5B78]/35 bg-[#E8EFF5] p-3.5 text-[#242926] @sm:gap-3 @sm:p-4"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5B78] @sm:h-5 @sm:w-5" />
        <div className="min-w-0">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-[#3B5B78] @sm:text-xs">
            {t.tonight.sprayNoteTitle}
          </h3>
          <p className="mt-1 text-xs font-medium leading-relaxed text-[#242926] @sm:text-sm">
            {lang === 'hi'
              ? agrometAdvisory.spray_guidance.hi
              : agrometAdvisory.spray_guidance.en}
          </p>
        </div>
      </aside>
    </div>
  )
}
