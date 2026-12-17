import {
  Columns2,
  FlaskConical,
  Monitor,
  Smartphone,
  Snowflake,
  Sparkles,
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
    <header className="no-print sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-3 py-2 sm:px-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-3 lg:px-5 lg:py-2.5">
        {/* Left: Brand emblem, active village, and offline badge */}
        <div className="flex items-center justify-between gap-2 lg:justify-start lg:gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icon-192.svg"
              alt="PalaGuard"
              className="h-9 w-9 shrink-0 rounded-lg border border-slate-700/80 shadow-sm lg:h-10 lg:w-10"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                  {clusterName}
                </span>
                <span
                  className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold lg:inline-flex ${
                    IS_LIVE_AWS
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {IS_LIVE_AWS ? (
                    <Zap className="h-3 w-3 text-emerald-300" />
                  ) : (
                    <FlaskConical className="h-3 w-3 text-amber-300" />
                  )}
                  <span>
                    {IS_LIVE_AWS ? t.pwa.liveAwsBadge : t.pwa.localMockBadge}
                  </span>
                </span>
                {isOffline && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200"
                  >
                    <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>{t.topBar.offlineBadge}</span>
                  </span>
                )}
              </div>
              <p className="hidden truncate text-[11px] text-slate-400 sm:block">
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
              className="inline-flex min-h-[64px] items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-xs font-bold transition hover:border-slate-600 active:scale-[0.98]"
            >
              <span
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  lang === 'hi'
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'text-slate-300'
                }`}
              >
                हिंदी
              </span>
              <span
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  lang === 'en'
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'text-slate-300'
                }`}
              >
                EN
              </span>
            </button>
          </div>
        </div>

        {/* Right / Row 2: Mode toggles, desktop language pill, and Split Demo switcher */}
        <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-center lg:gap-2">
          {/* Desktop language pill switch */}
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Toggle language Hindi / English (Shortcut L)"
            className="hidden min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-1.5 py-1 text-xs font-bold transition hover:border-slate-500 lg:inline-flex"
          >
            <span
              className={`rounded-lg px-2.5 py-1.5 transition ${
                lang === 'hi'
                  ? 'bg-emerald-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              हिंदी
            </span>
            <span
              className={`rounded-lg px-2.5 py-1.5 transition ${
                lang === 'en'
                  ? 'bg-emerald-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </span>
            <kbd className="mr-1 hidden rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 lg:inline-flex">
              L
            </kbd>
          </button>

          {/* Simulate Frost toggle */}
          <button
            type="button"
            onClick={onToggleFrost}
            aria-pressed={isFrostActive}
            className={`inline-flex min-h-[64px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-[0.98] sm:text-sm lg:min-h-[48px] lg:px-3.5 ${
              isFrostActive
                ? 'border-cyan-400/80 bg-gradient-to-r from-cyan-500/25 via-sky-500/20 to-rose-500/30 text-white shadow-[0_0_24px_rgba(34,211,238,0.28)] ring-1 ring-rose-400/50'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/50 hover:bg-slate-800/90'
            }`}
          >
            <Snowflake
              className={`h-4 w-4 shrink-0 ${
                isFrostActive ? 'animate-pulse text-cyan-300' : 'text-cyan-400'
              }`}
            />
            <span className="text-center leading-tight lg:text-left">
              {t.topBar.simulateFrostBtn}
            </span>
            <kbd className="hidden rounded border border-slate-600/80 bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 lg:inline-flex">
              F
            </kbd>
          </button>

          {/* Morning After / Post-Frost toggle */}
          <button
            type="button"
            onClick={onTogglePostFrost}
            aria-pressed={isPostFrostActive}
            className={`inline-flex min-h-[64px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-[0.98] sm:text-sm lg:min-h-[48px] lg:px-3.5 ${
              isPostFrostActive
                ? 'border-amber-400/80 bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-50 shadow-[0_0_20px_rgba(245,158,11,0.25)] ring-1 ring-amber-400/50'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-500/50 hover:bg-slate-800/90'
            }`}
          >
            <Sunrise
              className={`h-4 w-4 shrink-0 ${
                isPostFrostActive ? 'text-amber-300' : 'text-amber-400'
              }`}
            />
            <span className="text-center leading-tight lg:text-left">
              {t.topBar.morningAfterBtn}
            </span>
            <kbd className="hidden rounded border border-slate-600/80 bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 lg:inline-flex">
              M
            </kbd>
          </button>

          {/* Desktop-only segmented view switcher (Coordinator | Farmer Phone | Split Demo) */}
          <div
            role="group"
            aria-label="Desktop view switcher"
            className="hidden min-h-[48px] items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1 lg:flex"
          >
            <button
              type="button"
              onClick={() => onSelectDesktopView('coordinator')}
              aria-pressed={desktopView === 'coordinator'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                desktopView === 'coordinator'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>{t.topBar.coordinatorView}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectDesktopView('farmer')}
              aria-pressed={desktopView === 'farmer'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                desktopView === 'farmer'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{t.topBar.farmerView}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectDesktopView('split')}
              aria-pressed={desktopView === 'split'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                desktopView === 'split'
                  ? 'border-cyan-400/70 bg-gradient-to-r from-cyan-500/30 to-emerald-500/30 text-white shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                  : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:border-cyan-400/70 hover:bg-cyan-500/20'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5 text-cyan-300" />
              <span>{t.topBar.splitView}</span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                <Sparkles className="h-2.5 w-2.5" />
                {t.topBar.splitBadge}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
