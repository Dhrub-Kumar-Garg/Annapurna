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
  const period = hour >= 12 ? (lang === 'hi' ? 'शाम' : 'PM') : lang === 'hi' ? 'सुबह' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return lang === 'hi'
    ? `${hour12}:${mStr}`
    : `${hour12}:${mStr} ${period}`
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
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-400/50 bg-rose-950 text-rose-200">
      <InnerIcon className="h-4 w-4 opacity-70" />
      <Ban className="absolute inset-0 m-auto h-7 w-7 text-rose-400" strokeWidth={2.2} />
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
      ? 'border-red-300/40 bg-red-700 text-white shadow-xl'
      : risk === 'AMBER'
        ? 'border-amber-200/60 bg-amber-600 text-slate-950 shadow-xl'
        : 'border-emerald-300/40 bg-emerald-700 text-white shadow-xl'

  const voiceBtnStyles =
    risk === 'AMBER'
      ? 'bg-slate-950 text-white hover:bg-slate-900 border-slate-900 shadow-lg'
      : 'bg-white text-slate-950 hover:bg-slate-100 border-white/80 shadow-lg'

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
    <div className="w-full min-w-0 space-y-3.5 sm:space-y-4">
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
                ? 'bg-rose-400'
                : plot.risk_level === 'AMBER'
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'

            return (
              <button
                key={plot.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectPlot(plot.id)}
                className={`flex min-h-[64px] shrink-0 flex-col justify-center rounded-2xl border px-3.5 py-2 text-left transition active:scale-[0.98] ${
                  isSelected
                    ? 'border-cyan-400 bg-slate-800 text-white shadow-md ring-1 ring-cyan-400/60'
                    : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${riskDot}`} />
                  <span className="text-xs font-extrabold whitespace-nowrap">
                    {firstName} • {shortCrop}
                  </span>
                </div>
                <span className="mt-1 text-xs font-bold tabular-nums text-cyan-300">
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
        className={`w-full min-w-0 rounded-2xl border p-4 sm:p-6 ${heroStyles}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${
                risk === 'AMBER'
                  ? 'bg-slate-950/15 text-slate-950'
                  : 'bg-black/25 text-white'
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
                  risk === 'AMBER' ? 'text-slate-900/90' : 'text-white/90'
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
                risk === 'AMBER' ? 'bg-slate-950/15' : 'bg-black/25'
              }`}
            >
              <div className="text-xl font-extrabold tabular-nums leading-none sm:text-2xl">
                {currentPlot.min_canopy_c.toFixed(1)}°C
              </div>
              <div className="mt-0.5 text-[10px] font-bold opacity-85">
                {t.risk[risk].badge}
              </div>
            </div>
          )}
        </div>

        <h1 className="mt-3 text-lg font-extrabold leading-snug sm:text-xl">
          {headline}
        </h1>

        {/* Giant 64px+ Voice Button */}
        <button
          type="button"
          onClick={() => onSpeak(buildSpokenSummary())}
          aria-pressed={isSpeaking}
          className={`mt-4 flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-base font-extrabold transition active:scale-[0.98] ${voiceBtnStyles}`}
        >
          <span className="flex min-w-0 items-center gap-3">
            {isSpeaking ? (
              <Square className="h-5 w-5 shrink-0 fill-rose-600 text-rose-600" />
            ) : (
              <Volume2
                className={`h-6 w-6 shrink-0 ${
                  risk === 'AMBER' ? 'text-amber-400' : 'text-red-700'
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
                    ? 'border-indigo-400/70 bg-indigo-600 text-white'
                    : 'border-cyan-500/50 bg-slate-900 text-cyan-200'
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
                        ? 'animate-voice-wave bg-amber-400'
                        : 'animate-voice-wave bg-red-600'
                      : 'bg-slate-400'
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
        className="w-full min-w-0 rounded-2xl border border-emerald-500/40 bg-slate-900 p-4 shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
              {t.tonight.reservedSlotTitle}
            </p>
            {assignedSlot ? (
              <p className="mt-1.5 text-lg font-extrabold text-white tabular-nums sm:text-xl">
                {formatSlotWindow(assignedSlot.start, assignedSlot.end, lang)} •{' '}
                {pumpLabel}
              </p>
            ) : (
              <p className="mt-1.5 text-base font-bold text-slate-200">
                {t.tonight.noSlotAssigned}
              </p>
            )}
            {assignedSlot && (
              <p className="mt-1 text-xs text-slate-300">
                {lang === 'hi' ? assignedSlot.note_hi : assignedSlot.note_en}
              </p>
            )}
          </div>

          {assignedSlot && (
            <span className="shrink-0 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200">
              {t.slotStatus[assignedSlot.status]}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onViewWaterSlot}
          className="mt-3.5 flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl bg-emerald-500 px-4 py-3 text-base font-extrabold text-slate-950 shadow-md transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5">
            <Droplets className="h-5 w-5 shrink-0" />
            <span>{t.tonight.viewWaterSlotBtn}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" />
        </button>
      </section>

      {/* 4. Visual DO / DON'T Agronomic Guardrail Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Green DO Card */}
        <section
          aria-label="Agronomic DO list"
          className="min-w-0 rounded-2xl border border-emerald-500/40 bg-emerald-950/50 p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>{t.tonight.doBadge}</span>
            </h2>
          </div>

          <ul className="space-y-3">
            {agrometAdvisory.do_list.map((item, index) => {
              const Icon = index % 2 === 0 ? Droplets : Sun
              return (
                <li
                  key={index}
                  className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-slate-950/60 p-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold leading-relaxed text-slate-100">
                    {lang === 'hi' ? item.hi : item.en}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Red DON'T Card */}
        <section
          aria-label="Agronomic DONT list"
          className="min-w-0 rounded-2xl border border-rose-500/45 bg-rose-950/50 p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-rose-200">
              <Ban className="h-5 w-5 shrink-0 text-rose-400" />
              <span>{t.tonight.dontBadge}</span>
            </h2>
            <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
              {t.tonight.faoTag}
            </span>
          </div>

          <ul className="space-y-3">
            {agrometAdvisory.dont_list.map((item, index) => (
              <li
                key={index}
                className="flex items-start gap-3 rounded-xl border border-rose-500/25 bg-slate-950/65 p-3"
              >
                {renderDontIcon(index)}
                <span className="text-sm font-semibold leading-relaxed text-slate-100">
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
        className="flex w-full min-w-0 items-start gap-3 rounded-2xl border border-sky-500/35 bg-sky-950/40 p-4 text-sky-100"
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
        <div className="min-w-0">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-sky-300">
            {t.tonight.sprayNoteTitle}
          </h3>
          <p className="mt-1 text-sm font-medium leading-relaxed text-slate-100">
            {lang === 'hi'
              ? agrometAdvisory.spray_guidance.hi
              : agrometAdvisory.spray_guidance.en}
          </p>
        </div>
      </aside>
    </div>
  )
}
