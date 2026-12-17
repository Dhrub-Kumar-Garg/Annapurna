import {
  FlaskConical,
  Monitor,
  Smartphone,
  Snowflake,
  Sunrise,
  WifiOff,
  Zap,
} from 'lucide-react'
import { IS_LIVE_AWS } from '../api/client'
import { STRINGS } from '../i18n/strings'
import type { DesktopView } from '../hooks/useVillageState'
import type { AppMode, ClusterInfo, Lang } from '../types/api'

export interface TopControlBarProps {
  cluster: ClusterInfo | null | undefined
  mode: AppMode
  lang: Lang
  desktopView: DesktopView
  isOffline: boolean
  onToggleFrost: () => void
  onTogglePostFrost: () => void
  onToggleLanguage: () => void
  onSelectDesktopView: (view: DesktopView) => void
}

export function TopControlBar({
  cluster,
  mode,
  lang,
  desktopView,
  isOffline,
  onToggleFrost,
  onTogglePostFrost,
  onToggleLanguage,
  onSelectDesktopView,
}: TopControlBarProps) {
  const t = STRINGS[lang]
  const isFrostActive = mode === 'simulate_frost'
  const isPostFrostActive = mode === 'post_frost'

  const clusterName =
    lang === 'hi'
      ? (cluster?.name_hi ?? t.brand.clusterFallback)
      : (cluster?.name_en ?? t.brand.clusterFallback)

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#6E7B73]/30 bg-[#242926] text-[#FAF7F0] shadow-sm">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-3 py-2 sm:px-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-3 lg:px-5 lg:py-2.5">
        {/* Left: Brand emblem, active village, and offline badge */}
        <div className="flex items-center justify-between gap-2 lg:justify-start lg:gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Annapurna"
              className="h-12 w-auto shrink-0 object-contain drop-shadow-[0_1px_4px_rgba(250,247,240,0.45)] lg:h-14"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-bold tracking-tight text-[#FAF7F0] sm:text-base">
                  {clusterName}
                </span>
                <span
                  className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold lg:inline-flex ${
                    IS_LIVE_AWS
                      ? 'border-[#3E8E55]/70 bg-[#2A643B]/60 text-[#E5F2E8]'
                      : 'border-[#6E7B73]/50 bg-[#242926] text-[#F2ECE1]'
                  }`}
                >
                  {IS_LIVE_AWS ? (
                    <Zap className="h-3 w-3 text-[#E8B931]" />
                  ) : (
                    <FlaskConical className="h-3 w-3 text-[#E8B931]" />
                  )}
                  <span>
                    {IS_LIVE_AWS ? t.pwa.liveAwsBadge : t.pwa.localMockBadge}
                  </span>
                </span>
                {isOffline && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 rounded-full border border-[#E8B931]/60 bg-[#E8B931]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#FAF7F0]"
                  >
                    <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#E8B931]" />
                    <span>{t.topBar.offlineBadge}</span>
                  </span>
                )}
              </div>
              <p className="hidden truncate text-[11px] text-[#E5F2E8]/80 sm:block">
                {t.brand.title}
              </p>
            </div>
          </div>

          {/* Mobile/tablet quick language pill right-aligned in row 1 */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Toggle language Hindi / English"
              className="inline-flex min-h-[64px] items-center gap-1 rounded-xl border border-[#6E7B73]/50 bg-[#1B1F1D] p-1.5 text-xs font-bold transition hover:border-[#3E8E55] active:scale-[0.98]"
            >
              <span
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  lang === 'en'
                    ? 'bg-[#3E8E55] text-[#FAF7F0] shadow-sm'
                    : 'text-[#F2ECE1]/80'
                }`}
              >
                EN
              </span>
              <span
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  lang === 'hi'
                    ? 'bg-[#3E8E55] text-[#FAF7F0] shadow-sm'
                    : 'text-[#F2ECE1]/80'
                }`}
              >
                हिंदी
              </span>
            </button>
          </div>
        </div>

        {/* Right / Row 2: Mode toggles, desktop language pill, and Coordinator / Farmer Phone switcher */}
        <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-center lg:gap-2">
          {/* Desktop language pill switch */}
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Toggle language Hindi / English (Shortcut L)"
            className="hidden min-h-[48px] items-center gap-1.5 rounded-xl border border-[#6E7B73]/50 bg-[#1B1F1D] px-1.5 py-1 text-xs font-bold transition hover:border-[#3E8E55] lg:inline-flex"
          >
            <span
              className={`rounded-lg px-2.5 py-1.5 transition ${
                lang === 'en'
                  ? 'bg-[#3E8E55] text-[#FAF7F0] shadow-sm'
                  : 'text-[#F2ECE1]/75 hover:text-[#FAF7F0]'
              }`}
            >
              EN
            </span>
            <span
              className={`rounded-lg px-2.5 py-1.5 transition ${
                lang === 'hi'
                  ? 'bg-[#3E8E55] text-[#FAF7F0] shadow-sm'
                  : 'text-[#F2ECE1]/75 hover:text-[#FAF7F0]'
              }`}
            >
              हिंदी
            </span>
            <kbd className="mr-1 hidden rounded border border-[#6E7B73]/50 bg-[#242926] px-1.5 py-0.5 text-[10px] font-semibold text-[#F2ECE1] lg:inline-flex">
              L
            </kbd>
          </button>

          {/* Simulate Frost toggle (Slate Denim cool sky + Terracotta freeze emphasis) */}
          <button
            type="button"
            onClick={onToggleFrost}
            aria-pressed={isFrostActive}
            className={`inline-flex min-h-[64px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-[0.98] sm:text-sm lg:min-h-[48px] lg:px-3.5 ${
              isFrostActive
                ? 'border-[#E8B931] bg-[#3B5B78] text-[#FAF7F0] shadow-md ring-1 ring-[#C8643B]'
                : 'border-[#6E7B73]/50 bg-[#1B1F1D] text-[#FAF7F0] hover:border-[#3B5B78] hover:bg-[#3B5B78]/40'
            }`}
          >
            <Snowflake
              className={`h-4 w-4 shrink-0 ${
                isFrostActive ? 'animate-pulse text-[#E8B931]' : 'text-[#E5F2E8]'
              }`}
            />
            <span className="text-center leading-tight lg:text-left">
              {t.topBar.simulateFrostBtn}
            </span>
            <kbd className="hidden rounded border border-[#6E7B73]/60 bg-[#242926]/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#F2ECE1] lg:inline-flex">
              F
            </kbd>
          </button>

          {/* Morning After / Post-Frost toggle (Golden Grain harvest warmth) */}
          <button
            type="button"
            onClick={onTogglePostFrost}
            aria-pressed={isPostFrostActive}
            className={`inline-flex min-h-[64px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-[0.98] sm:text-sm lg:min-h-[48px] lg:px-3.5 ${
              isPostFrostActive
                ? 'border-[#E8B931] bg-[#E8B931] text-[#242926] shadow-md'
                : 'border-[#6E7B73]/50 bg-[#1B1F1D] text-[#FAF7F0] hover:border-[#E8B931] hover:bg-[#E8B931]/15'
            }`}
          >
            <Sunrise
              className={`h-4 w-4 shrink-0 ${
                isPostFrostActive ? 'text-[#242926]' : 'text-[#E8B931]'
              }`}
            />
            <span className="text-center leading-tight lg:text-left">
              {t.topBar.morningAfterBtn}
            </span>
            <kbd
              className={`hidden rounded border px-1.5 py-0.5 text-[10px] font-semibold lg:inline-flex ${
                isPostFrostActive
                  ? 'border-[#242926]/30 bg-[#FAF7F0]/40 text-[#242926]'
                  : 'border-[#6E7B73]/60 bg-[#242926]/90 text-[#F2ECE1]'
              }`}
            >
              M
            </kbd>
          </button>

          {/* Desktop-only segmented view switcher (Coordinator | Farmer Phone) */}
          <div
            role="group"
            aria-label="Desktop view switcher"
            className="hidden min-h-[48px] items-center gap-1 rounded-xl border border-[#6E7B73]/50 bg-[#1B1F1D] p-1 lg:flex"
          >
            <button
              type="button"
              onClick={() => onSelectDesktopView('coordinator')}
              aria-pressed={desktopView === 'coordinator'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                desktopView === 'coordinator'
                  ? 'bg-[#3E8E55] text-[#FAF7F0] shadow-sm'
                  : 'text-[#F2ECE1]/80 hover:bg-[#242926] hover:text-[#FAF7F0]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>{t.topBar.coordinatorView}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectDesktopView('farmer')}
              aria-pressed={desktopView === 'farmer'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                desktopView === 'farmer'
                  ? 'bg-[#3E8E55] text-[#FAF7F0] shadow-sm'
                  : 'text-[#F2ECE1]/80 hover:bg-[#242926] hover:text-[#FAF7F0]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{t.topBar.farmerView}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
