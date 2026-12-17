import type { ReactNode } from 'react'
import {
  BatteryCharging,
  Droplets,
  ShieldAlert,
  Signal,
  Snowflake,
  Sunrise,
  ThermometerSnowflake,
  WifiOff,
} from 'lucide-react'
import type { NavTab } from '../hooks/useVillageState'
import { STRINGS } from '../i18n/strings'
import type { AppMode, ClusterInfo, Lang } from '../types/api'

export interface PhoneFrameWrapperProps {
  cluster: ClusterInfo | null | undefined
  mode: AppMode
  lang: Lang
  activeTab: NavTab
  isOffline: boolean
  onSelectTab: (tab: NavTab) => void
  onToggleLanguage: () => void
  children: ReactNode
}

export function PhoneFrameWrapper({
  cluster,
  mode,
  lang,
  activeTab,
  isOffline,
  onSelectTab,
  onToggleLanguage,
  children,
}: PhoneFrameWrapperProps) {
  const t = STRINGS[lang]
  const clusterName =
    lang === 'hi'
      ? (cluster?.name_hi ?? t.brand.clusterFallback)
      : (cluster?.name_en ?? t.brand.clusterFallback)

  const tabs: Array<{
    id: NavTab
    label: string
    icon: typeof ThermometerSnowflake
    activeTone: string
  }> = [
    {
      id: 'tonight',
      label: t.tabs.tonight,
      icon: ThermometerSnowflake,
      activeTone: 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/50',
    },
    {
      id: 'water',
      label: t.tabs.water,
      icon: Droplets,
      activeTone: 'bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/50',
    },
    {
      id: 'damage',
      label: t.tabs.damage,
      icon: ShieldAlert,
      activeTone: 'bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/50',
    },
  ]

  return (
    <div className="flex flex-col items-center">
      {/* Realistic 360x680 Android Screen Bezel */}
      <div className="w-[376px] shrink-0 rounded-[2.5rem] border-[8px] border-slate-800 bg-slate-950 shadow-2xl ring-1 ring-cyan-500/25">
        <div className="flex h-[680px] w-[360px] flex-col overflow-hidden rounded-[2rem] bg-slate-950 text-slate-100">
          {/* Android Status Bar + Speaker Notch */}
          <div className="relative flex shrink-0 items-center justify-between border-b border-slate-900 bg-slate-950 px-4 pt-2 pb-1.5 text-[10px] font-bold text-slate-300">
            <span>4:00 PM</span>

            {/* Speaker / Camera Notch */}
            <div
              aria-hidden="true"
              className="flex h-3.5 w-20 items-center justify-center gap-1.5 rounded-full bg-slate-900 ring-1 ring-slate-800"
            >
              <span className="h-1 w-8 rounded-full bg-slate-700" />
              <span className="h-1.5 w-1.5 rounded-full bg-slate-700" />
            </div>

            <div className="flex items-center gap-1.5">
              {isOffline ? (
                <WifiOff className="h-3 w-3 text-amber-400" />
              ) : (
                <Signal className="h-3 w-3 text-emerald-400" />
              )}
              <span>4G</span>
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
              <span>84%</span>
            </div>
          </div>

          {/* TopCompactFarmerHeader */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src="/icon-192.svg"
                alt="PalaGuard"
                className="h-7 w-7 shrink-0 rounded-lg border border-slate-700"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-white">
                  {clusterName}
                </div>
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  {mode === 'simulate_frost' ? (
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <Snowflake className="h-2.5 w-2.5 text-cyan-300" />
                      {t.modes.simulate_frost.short}
                    </span>
                  ) : mode === 'post_frost' ? (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Sunrise className="h-2.5 w-2.5" />
                      {t.modes.post_frost.short}
                    </span>
                  ) : (
                    <span className="text-emerald-300">{t.modes.live.short}</span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="shrink-0 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] font-extrabold text-slate-200 transition hover:border-slate-500"
            >
              {lang === 'hi' ? 'हिंदी • EN' : 'EN • हिंदी'}
            </button>
          </div>

          {/* Internal Scrollable Farmer Screen Body */}
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
            {children}
          </div>

          {/* Bottom 3-Tab Bar inside Phone */}
          <nav
            aria-label="Phone frame navigation"
            className="grid shrink-0 grid-cols-3 gap-1 border-t border-slate-800 bg-slate-950 px-2 py-1.5"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex h-16 min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition ${
                    isActive
                      ? tab.activeTone
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="max-w-full truncate text-[10px] font-bold leading-tight">
                    {tab.label}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Caption below phone */}
      <p className="mt-2.5 text-center text-xs font-semibold text-slate-400">
        {t.desktopShell.phoneCaption}
      </p>
    </div>
  )
}
