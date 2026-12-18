import { type ChangeEvent, useRef, useState } from 'react'
import {
  Bug,
  Camera,
  CheckCircle2,
  CheckSquare,
  Clock,
  CloudUpload,
  FileText,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { VoiceSource } from '../hooks/useVoicePlayer'
import type { SubmitEvidenceInput } from '../hooks/useVillageState'
import type {
  EvidenceRecord,
  EvidenceResponse,
  Lang,
  PlotState,
  PostFrostState,
} from '../types/api'

export interface DamagePmfbyTabProps {
  clusterId: string
  plots: PlotState[]
  selectedPlot: PlotState | null
  postFrost: PostFrostState
  evidenceRecords: EvidenceRecord[]
  lang: Lang
  mutating?: boolean
  isSpeaking?: boolean
  voiceSource?: VoiceSource
  onSelectPlot: (plotId: string) => void
  onSpeak?: (text: string) => void
  onSubmitEvidence: (input: SubmitEvidenceInput) => Promise<EvidenceResponse>
}

interface CapturedPhoto {
  dataUrl: string
  sizeKb: number
  lat: number
  lon: number
  isFallbackGps: boolean
  capturedAt: string
}

async function compressImageToJpeg(
  file: File,
): Promise<{ dataUrl: string; sizeKb: number }> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Failed to load selected image'))
      el.src = objectUrl
    })

    const maxWidth = 1024
    const scale = Math.min(1, maxWidth / Math.max(1, img.naturalWidth))
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale))
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable')
    }
    ctx.drawImage(img, 0, 0, targetW, targetH)

    let dataUrl = canvas.toDataURL('image/jpeg', 0.75)
    let sizeKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024))

    // Ensure payload remains fast (< 200 KB) for AWS Lambda
    if (sizeKb > 195) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.58)
      sizeKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024))
    }

    return { dataUrl, sizeKb }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function getCurrentPositionWithFallback(
  fallbackLat: number,
  fallbackLon: number,
): Promise<{ lat: number; lon: number; isFallback: boolean }> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ lat: fallbackLat, lon: fallbackLon, isFallback: true })
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lon: Number(pos.coords.longitude.toFixed(5)),
          isFallback: false,
        })
      },
      () => {
        resolve({ lat: fallbackLat, lon: fallbackLon, isFallback: true })
      },
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 60000 },
    )
  })
}

export function DamagePmfbyTab({
  clusterId,
  plots,
  selectedPlot,
  postFrost,
  evidenceRecords,
  lang,
  mutating = false,
  isSpeaking = false,
  voiceSource = null,
  onSelectPlot,
  onSpeak,
  onSubmitEvidence,
}: DamagePmfbyTabProps) {
  const t = STRINGS[lang]
  const currentPlot = selectedPlot ?? plots[0] ?? null
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [checkedAlerts, setCheckedAlerts] = useState<Record<string, boolean>>(
    {},
  )
  const [capturedPhoto, setCapturedPhoto] = useState<CapturedPhoto | null>(null)
  const [notes, setNotes] = useState('')
  const [processingPhoto, setProcessingPhoto] = useState(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const pruneDays =
    postFrost.prune_lock_days_remaining > 0
      ? postFrost.prune_lock_days_remaining
      : 6

  const toggleAlert = (cropKey: string) => {
    setCheckedAlerts((prev) => ({
      ...prev,
      [cropKey]: !prev[cropKey],
    }))
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setProcessingPhoto(true)
    setSaveNotice(null)

    try {
      const fallbackLat = currentPlot?.lat ?? 27.2152
      const fallbackLon = currentPlot?.lon ?? 77.503
      const [compressed, gps] = await Promise.all([
        compressImageToJpeg(file),
        getCurrentPositionWithFallback(fallbackLat, fallbackLon),
      ])

      setCapturedPhoto({
        dataUrl: compressed.dataUrl,
        sizeKb: compressed.sizeKb,
        lat: gps.lat,
        lon: gps.lon,
        isFallbackGps: gps.isFallback,
        capturedAt: new Date().toISOString(),
      })
    } finally {
      setProcessingPhoto(false)
    }
  }

  const handleSaveEvidence = async () => {
    if (!capturedPhoto || !currentPlot) return
    setSaveError(null)
    setSaveNotice(null)
    try {
      const res = await onSubmitEvidence({
        cluster_id: clusterId,
        plot_id: currentPlot.id,
        lat: capturedPhoto.lat,
        lon: capturedPhoto.lon,
        captured_at: capturedPhoto.capturedAt,
        notes: notes.trim(),
        image_base64: capturedPhoto.dataUrl,
      })

      if (res.saved) {
        setCapturedPhoto(null)
        setNotes('')
        setSaveNotice(t.damageTab.evidenceSavedSuccess)
      }
    } catch {
      setSaveError(
        lang === 'hi'
          ? 'फोटो प्रमाण सेव करने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Could not save evidence photo. Please try again.',
      )
    }
  }

  const buildSpokenClaimText = (): string => {
    const farmer = currentPlot
      ? lang === 'hi'
        ? currentPlot.farmer_name_hi
        : currentPlot.farmer_name_en
      : ''
    if (lang === 'hi') {
      return `${farmer}, अभी फसल की कटाई-छंटाई न करें — ${pruneDays} दिन कटाई रोक लागू है। PMFBY दावे के लिए ${postFrost.pmfby_hours_remaining} घंटे शेष हैं। जियो-टैग फोटो खींचकर सेव करें और 14447 हेल्पलाइन पर कॉल करें।`
    }
    return `${farmer}, do not prune scorched leaves for ${pruneDays} more days. You have ${postFrost.pmfby_hours_remaining} hours remaining in the 72-hour PMFBY window. Capture a geotagged photo below and call 14447.`
  }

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
                    ? 'border-[#B88D16] bg-[#FCF4D9] text-[#242926] shadow-xs ring-1 ring-[#E8B931]'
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
                  {plot.min_canopy_c.toFixed(1)}°C
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 1. 7-Day No-Pruning Lock Banner (Golden Grain Harvest Protection) */}
      <section
        aria-label={t.damageTab.pruneTitle}
        className="w-full min-w-0 rounded-2xl border-2 border-[#B88D16] bg-[#E8B931] p-4 text-[#242926] shadow-md"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#242926]/12 text-[#242926]">
            <Lock className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[#242926]/12 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide">
              {t.damageTab.pruneTitle}
            </span>
            <h1 className="mt-1 text-base font-black leading-snug @sm:text-xl">
              {pruneDays} {t.damageTab.pruneDaysSuffix}
            </h1>
            <p className="mt-1 text-xs font-bold leading-relaxed text-[#242926]/90 @sm:text-sm">
              {t.damageTab.pruneReason}
            </p>
          </div>
        </div>

        {onSpeak && (
          <button
            type="button"
            onClick={() => onSpeak(buildSpokenClaimText())}
            aria-pressed={isSpeaking}
            className="mt-3 flex min-h-[64px] w-full items-center justify-between gap-2.5 rounded-2xl border border-[#242926] bg-[#242926] px-3.5 py-2.5 text-left text-sm font-extrabold text-[#FAF7F0] shadow-sm transition hover:bg-[#1B1F1D] active:scale-[0.98] @sm:mt-3.5 @sm:px-4 @sm:py-3 @sm:text-base"
          >
            <span className="flex min-w-0 items-center gap-3">
              {isSpeaking ? (
                <Square className="h-5 w-5 shrink-0 fill-[#C8643B] text-[#C8643B]" />
              ) : (
                <Volume2 className="h-6 w-6 shrink-0 text-[#E8B931]" />
              )}
              <span className="truncate">
                {isSpeaking
                  ? `${t.tonight.voiceStopBtn} / Stop`
                  : `🔊 ${t.damageTab.listenClaimBtn}`}
              </span>
            </span>

            <span className="flex shrink-0 items-center gap-2">
              {isSpeaking && voiceSource && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                    voiceSource === 'polly'
                      ? 'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0]'
                      : 'border-[#6E7B73]/50 bg-[#F2ECE1] text-[#242926]'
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
                        ? 'animate-voice-wave bg-[#E8B931]'
                        : 'bg-[#6E7B73]'
                    }`}
                  />
                ))}
              </span>
            </span>
          </button>
        )}
      </section>

      {/* 2. Post-Frost Pest Scouting Checklist */}
      <section
        aria-label={t.damageTab.scoutingTitle}
        className="w-full min-w-0 rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-4"
      >
        <div className="mb-3 flex items-start gap-2.5">
          <Bug className="mt-0.5 h-5 w-5 shrink-0 text-[#C8643B]" />
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#242926] @sm:text-base">
              {t.damageTab.scoutingTitle}
            </h2>
            <p className="text-xs text-[#6E7B73]">
              {t.damageTab.scoutingSubtitle}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {postFrost.scouting_alerts.map((alert) => {
            const key = `${alert.crop}-${alert.pest_en}`
            const isChecked = Boolean(checkedAlerts[key])
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleAlert(key)}
                aria-pressed={isChecked}
                className={`flex min-h-[64px] w-full items-start gap-3 rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                  isChecked
                    ? 'border-[#3E8E55] bg-[#E5F2E8] text-[#2A643B]'
                    : 'border-[#6E7B73]/25 bg-[#FAF7F0] text-[#242926] hover:border-[#3E8E55]/60'
                }`}
              >
                {isChecked ? (
                  <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#3E8E55]" />
                ) : (
                  <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#6E7B73]" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-extrabold @sm:text-sm">
                    {lang === 'hi' ? alert.pest_hi : alert.pest_en}
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-[#6E7B73]">
                    {lang === 'hi' ? alert.action_hi : alert.action_en}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* 3. 72-Hour PMFBY Claim Shield + Insurer Peril Transparency Card */}
      <section
        aria-label={t.damageTab.claimShieldTitle}
        className="w-full min-w-0 rounded-2xl border border-[#3E8E55]/45 bg-[#F2ECE1] p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#242926] @sm:text-base">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#2A643B]" />
            <span>{t.damageTab.claimShieldTitle}</span>
          </h2>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8643B] bg-[#C8643B] px-3 py-1 text-xs font-black text-[#FAF7F0] tabular-nums">
            <Clock className="h-3.5 w-3.5 text-[#FAF7F0]" />
            <span>
              {postFrost.pmfby_hours_remaining} {t.damageTab.hoursRemainingSuffix}
            </span>
          </span>
        </div>

        <p className="mt-3 rounded-xl border border-[#6E7B73]/25 bg-[#FAF7F0] p-3 text-xs font-semibold leading-relaxed text-[#242926] @sm:text-sm">
          {lang === 'hi' ? postFrost.peril_notice_hi : postFrost.peril_notice_en}
        </p>

        {/* 64px Tap-to-Call Button */}
        <a
          href={`tel:${postFrost.helpline_primary}`}
          className="mt-3.5 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2A643B] px-4 py-3 text-sm font-extrabold text-[#FAF7F0] shadow-sm transition hover:bg-[#3E8E55] active:scale-[0.98] @sm:text-base"
        >
          <Phone className="h-5 w-5 shrink-0" />
          <span>📞 {t.damageTab.callPrimaryBtn}</span>
        </a>

        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-xs text-[#6E7B73]">
          <span>{t.damageTab.secondaryHelplineLabel}</span>
          <a
            href={`tel:${postFrost.helpline_secondary.replace(/-/g, '')}`}
            className="font-extrabold text-[#2A643B] underline decoration-[#3E8E55]/60 underline-offset-2"
          >
            {postFrost.helpline_secondary}
          </a>
        </div>
      </section>

      {/* 4. Geotagged Crop-Loss Evidence Capture (clear 3-step workflow + plot context) */}
      <section
        aria-label={t.damageTab.captureSectionTitle}
        className="w-full min-w-0 space-y-3 rounded-2xl border border-[#3B5B78]/35 bg-[#F2ECE1] p-4 shadow-sm"
      >
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#242926] @sm:text-base">
            <Camera className="h-5 w-5 shrink-0 text-[#3B5B78]" />
            <span>{t.damageTab.captureSectionTitle}</span>
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#6E7B73]">
            {t.damageTab.captureLead}
          </p>
        </div>

        {/* Selected Plot Context & Auto-Stamped Metadata Preview */}
        {currentPlot && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6E7B73]/25 bg-[#FAF7F0] px-3 py-2 text-xs">
            <div className="min-w-0">
              <span className="font-bold text-[#6E7B73]">
                {t.damageTab.captureTargetLabel}:{' '}
              </span>
              <span className="font-extrabold text-[#242926]">
                {lang === 'hi'
                  ? `${currentPlot.farmer_name_hi} (${currentPlot.crop_label_hi})`
                  : `${currentPlot.farmer_name_en} (${currentPlot.crop_label_en})`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span
                className={`rounded-full border px-2 py-0.5 tabular-nums ${
                  currentPlot.risk_level === 'RED'
                    ? 'border-[#C8643B]/40 bg-[#F9EBE4] text-[#9F4420]'
                    : currentPlot.risk_level === 'AMBER'
                      ? 'border-[#B88D16]/50 bg-[#FCF4D9] text-[#242926]'
                      : 'border-[#3E8E55]/45 bg-[#E5F2E8] text-[#2A643B]'
                }`}
              >
                {currentPlot.min_canopy_c.toFixed(1)}°C
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#3B5B78]/35 bg-[#E8EFF5] px-2 py-0.5 font-mono text-[#3B5B78]">
                <MapPin className="h-3 w-3 shrink-0" />
                {currentPlot.lat.toFixed(3)}, {currentPlot.lon.toFixed(3)}
              </span>
            </div>
          </div>
        )}

        {currentPlot && currentPlot.risk_level === 'GREEN' && (
          <p className="rounded-xl border border-[#3E8E55]/35 bg-[#E5F2E8] px-3 py-2 text-[11px] font-bold text-[#2A643B]">
            {lang === 'hi'
              ? `वर्तमान लाइव मौसम (${currentPlot.min_canopy_c.toFixed(1)}°C) में पाला नहीं है — पाला दावा रिकॉर्ड करने के लिए ऊपर "पाला सिमुलेट करें" या "पाले के बाद" चुनें।`
              : `Current Live Weather (${currentPlot.min_canopy_c.toFixed(1)}°C) is above frost threshold — switch to Simulate Frost or Morning After before logging frost claim proof.`}
          </p>
        )}

        {/* 3-Step Visual Guide */}
        <div className="grid grid-cols-1 gap-2 @sm:grid-cols-3">
          <div className="rounded-xl border border-[#6E7B73]/20 bg-[#FAF7F0] px-3 py-2 text-[11px] font-bold text-[#242926]">
            {t.damageTab.captureStep1}
          </div>
          <div className="rounded-xl border border-[#6E7B73]/20 bg-[#FAF7F0] px-3 py-2 text-[11px] font-bold text-[#242926]">
            {t.damageTab.captureStep2}
          </div>
          <div className="rounded-xl border border-[#6E7B73]/20 bg-[#FAF7F0] px-3 py-2 text-[11px] font-bold text-[#242926]">
            {t.damageTab.captureStep3}
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />

        <button
          type="button"
          disabled={processingPhoto}
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl border border-[#3B5B78] bg-[#3B5B78] px-4 py-3 text-sm font-extrabold text-[#FAF7F0] shadow-xs transition hover:bg-[#2E4860] active:scale-[0.98] disabled:opacity-50 @sm:text-base"
        >
          <Camera className="h-5 w-5 shrink-0" />
          <span>
            {processingPhoto
              ? t.damageTab.gpsCapturing
              : capturedPhoto
                ? t.damageTab.retakePhotoBtn
                : t.damageTab.capturePhotoBtn}
          </span>
        </button>

        {capturedPhoto && (
          <div className="space-y-3 rounded-xl border border-[#6E7B73]/30 bg-[#FAF7F0] p-3">
            <img
              src={capturedPhoto.dataUrl}
              alt="Captured frost crop damage preview"
              className="max-h-52 w-full rounded-lg object-cover"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#3E8E55]/45 bg-[#E5F2E8] px-2.5 py-0.5 text-[#2A643B]">
                <MapPin className="h-3 w-3" />
                {capturedPhoto.lat.toFixed(4)}, {capturedPhoto.lon.toFixed(4)} •{' '}
                {capturedPhoto.isFallbackGps
                  ? t.damageTab.gpsFallbackTag
                  : t.damageTab.gpsLiveTag}
              </span>
              <span className="rounded-full border border-[#6E7B73]/30 bg-[#F2ECE1] px-2.5 py-0.5 text-[#242926]">
                {capturedPhoto.sizeKb} KB JPEG
              </span>
            </div>

            <div>
              <label
                htmlFor="damage-note-input"
                className="mb-1 block text-xs font-bold text-[#242926]"
              >
                {t.damageTab.noteLabel}
              </label>
              <input
                id="damage-note-input"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.damageTab.notePlaceholder}
                className="w-full rounded-xl border border-[#6E7B73]/40 bg-[#FAF7F0] px-3 py-2.5 text-sm text-[#242926] placeholder-[#6E7B73] focus:border-[#3B5B78] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={mutating}
              onClick={() => void handleSaveEvidence()}
              className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2A643B] px-4 py-3 text-sm font-extrabold text-[#FAF7F0] shadow-sm transition hover:bg-[#3E8E55] active:scale-[0.98] disabled:opacity-50 @sm:text-base"
            >
              <CloudUpload className="h-5 w-5 shrink-0" />
              <span>
                ☁️{' '}
                {mutating
                  ? t.damageTab.savingEvidenceBtn
                  : t.damageTab.saveEvidenceBtn}
              </span>
            </button>
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="rounded-xl border border-[#C8643B]/60 bg-[#F9EBE4] px-3.5 py-2.5 text-xs font-bold text-[#9F4420]"
          >
            {saveError}
          </div>
        )}

        {saveNotice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[#3E8E55] bg-[#E5F2E8] px-3.5 py-2.5 text-xs font-bold text-[#2A643B]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3E8E55]" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Saved Evidence Gallery */}
        <div className="pt-1">
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#6E7B73]">
            {t.damageTab.galleryTitle} ({evidenceRecords.length})
          </h3>

          {evidenceRecords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#6E7B73]/40 bg-[#FAF7F0] p-3 text-xs text-[#6E7B73]">
              {t.damageTab.noPhotosYet}
            </p>
          ) : (
            <div className="space-y-2.5">
              {evidenceRecords.map((rec) => (
                <div
                  key={rec.evidence_id}
                  className="flex gap-3 rounded-xl border border-[#6E7B73]/30 bg-[#FAF7F0] p-2.5"
                >
                  <img
                    src={rec.photo_url}
                    alt={rec.notes || 'Frost damage evidence'}
                    className="h-20 w-20 shrink-0 rounded-lg border border-[#6E7B73]/30 object-cover"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-extrabold text-[#242926]">
                        {rec.plot_id}
                      </span>
                      <span className="rounded bg-[#F9EBE4] px-1.5 py-0.5 text-[10px] font-bold text-[#9F4420] tabular-nums">
                        {t.damageTab.canopyTempTag} {rec.recorded_canopy_c}°C
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[#242926]">
                      {rec.notes}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#6E7B73]">
                      {rec.lat.toFixed(4)}, {rec.lon.toFixed(4)} •{' '}
                      {new Date(rec.captured_at).toLocaleString(
                        lang === 'hi' ? 'hi-IN' : 'en-IN',
                      )}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-[#9F4420]">
                      {t.damageTab.deadlineTag}{' '}
                      {new Date(rec.pmfby_deadline_iso).toLocaleString(
                        lang === 'hi' ? 'hi-IN' : 'en-IN',
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Printable A4 72-Hr PMFBY Evidence Packet Export Button */}
      <button
        type="button"
        onClick={() => window.print()}
        className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl border border-[#B88D16] bg-[#E8B931] px-4 py-3 text-sm font-extrabold text-[#242926] shadow-sm transition hover:brightness-95 active:scale-[0.98] @sm:text-base"
      >
        <FileText className="h-5 w-5 shrink-0" />
        <span>📄 {t.damageTab.exportPdfBtn}</span>
      </button>
    </div>
  )
}
