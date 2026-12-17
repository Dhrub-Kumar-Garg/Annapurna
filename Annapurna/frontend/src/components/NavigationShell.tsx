import { type ReactNode, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Droplets,
  Home,
  ShieldAlert,
  Smartphone,
  ThermometerSnowflake,
} from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import { usePwaInstall } from '../hooks/usePwaInstall'
import type { DesktopView, NavTab } from '../hooks/useVillageState'
import type { Lang } from '../types/api'

export interface NavigationShellProps {
  activeTab: NavTab
  desktopView: DesktopView
  lang: Lang
  onSelectTab: (tab: NavTab) => void
  children: ReactNode
}

export function NavigationShell({
  activeTab,
  desktopView,
  lang,
  onSelectTab,
  children,
}: NavigationShellProps) {
  const t = STRINGS[lang]
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const { canInstall, triggerInstall } = usePwaInstall()

  const phoneTabs: Array<{
    id: NavTab
    label: string
    subLabel: string
    icon: typeof ThermometerSnowflake
    activeTone: string
    railTone: string
  }> = [
    {
      id: 'tonight',
      label: t.tabs.tonight,
      subLabel: t.tabs.tonightSub,
      icon: ThermometerSnowflake,
      activeTone:
        'bg-[#3B5B78] text-[#FAF7F0] ring-1 ring-[#3B5B78] shadow-sm',
      railTone:
        'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0] shadow-sm',
    },
    {
      id: 'water',
      label: t.tabs.water,
      subLabel: t.tabs.waterSub,
      icon: Droplets,
      activeTone:
        'bg-[#2A643B] text-[#FAF7F0] ring-1 ring-[#3E8E55] shadow-sm',
      railTone:
        'border-[#3E8E55] bg-[#2A643B] text-[#FAF7F0] shadow-sm',
    },
    {
      id: 'damage',
      label: t.tabs.damage,
      subLabel: t.tabs.damageSub,
      icon: ShieldAlert,
      activeTone:
        'bg-[#C8643B] text-[#FAF7F0] ring-1 ring-[#C8643B] shadow-sm',
      railTone:
        'border-[#C8643B] bg-[#C8643B] text-[#FAF7F0] shadow-sm',
    },
  ]

  const coordinatorTabs: Array<{
    id: 'home' | 'damage'
    targetTab: NavTab
    isActive: boolean
    label: string
    subLabel: string
    icon: typeof Home
    railTone: string
  }> = [
    {
      id: 'home',
      targetTab: 'tonight',
      isActive: activeTab !== 'damage',
      label: t.tabs.home,
      subLabel: t.tabs.homeSub,
      icon: Home,
      railTone:
        'border-[#2A643B] bg-[#2A643B] text-[#FAF7F0] shadow-sm',
    },
    {
      id: 'damage',
      targetTab: 'damage',
      isActive: activeTab === 'damage',
      label: t.tabs.damage,
      subLabel: t.tabs.damageSub,
      icon: ShieldAlert,
      railTone:
        'border-[#C8643B] bg-[#C8643B] text-[#FAF7F0] shadow-sm',
    },
  ]

  const isCoordinatorDesktop = desktopView === 'coordinator'

  return (
    <div className="flex flex-1">
      {/* Desktop (>= 1024px) collapsible sidebar — Coordinator view only */}
      {isCoordinatorDesktop && (
      <aside
        aria-label="Desktop navigation sidebar"
        className={`no-print hidden lg:flex lg:shrink-0 lg:flex-col lg:border-r lg:border-[#6E7B73]/25 lg:bg-[#F2ECE1] transition-[width] duration-200 ${
          sidebarExpanded ? 'lg:w-60' : 'lg:w-20'
        }`}
      >
        <div className="sticky top-20 flex h-[calc(100vh-5rem)] flex-col justify-between p-3">
          {/* Top expand/collapse control + navigation items */}
          <div className="space-y-3">
            <div
              className={`flex ${
                sidebarExpanded ? 'justify-end' : 'justify-center'
              }`}
            >
              <button
                type="button"
                onClick={() => setSidebarExpanded((prev) => !prev)}
                aria-expanded={sidebarExpanded}
                aria-label={
                  sidebarExpanded
                    ? t.pwa.collapseSidebar
                    : t.pwa.expandSidebar
                }
                title={
                  sidebarExpanded
                    ? t.pwa.collapseSidebar
                    : t.pwa.expandSidebar
                }
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#6E7B73]/30 bg-[#FAF7F0] px-2.5 text-xs font-extrabold text-[#242926] shadow-xs transition hover:border-[#3E8E55] hover:bg-[#E5F2E8]"
              >
                {sidebarExpanded ? (
                  <>
                    <ArrowLeft className="h-4 w-4 shrink-0 text-[#2A643B]" />
                    <span>{t.pwa.collapseSidebar}</span>
                  </>
                ) : (
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#2A643B]" />
                )}
              </button>
            </div>

            <nav className="flex flex-col gap-2.5">
              {isCoordinatorDesktop
                ? coordinatorTabs.map((tab) => {
                    const Icon = tab.icon
                    return (
                      <div key={tab.id} className="group relative flex items-center">
                        <button
                          type="button"
                          onClick={() => onSelectTab(tab.targetTab)}
                          aria-current={tab.isActive ? 'page' : undefined}
                          aria-label={tab.label}
                          className={`flex transition active:scale-[0.98] ${
                            sidebarExpanded
                              ? 'min-h-[52px] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left'
                              : 'mx-auto h-14 w-14 flex-col items-center justify-center gap-1 rounded-2xl border'
                          } ${
                            tab.isActive
                              ? tab.railTone
                              : 'border-[#6E7B73]/25 bg-[#FAF7F0] text-[#242926] hover:border-[#3E8E55]/60 hover:bg-[#E5F2E8]'
                          }`}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          <span
                            className={
                              sidebarExpanded
                                ? 'truncate text-sm font-extrabold'
                                : 'max-w-[50px] truncate text-[10px] font-bold leading-none'
                            }
                          >
                            {tab.label}
                          </span>
                        </button>

                        {!sidebarExpanded && (
                          <div
                            role="tooltip"
                            className="pointer-events-none absolute left-full z-40 ml-3 whitespace-nowrap rounded-xl border border-[#6E7B73]/30 bg-[#242926] px-3 py-1.5 text-xs font-bold text-[#FAF7F0] opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
                          >
                            <span>{tab.label}</span>
                            <span className="ml-1.5 text-[11px] font-medium text-[#E5F2E8]/80">
                              ({tab.subLabel})
                            </span>
                          </div>
                        )}
                      </div>
                    )
                  })
                : phoneTabs.map((tab) => {
                    const Icon = tab.icon
                    const isActive = activeTab === tab.id
                    return (
                      <div key={tab.id} className="group relative flex items-center">
                        <button
                          type="button"
                          onClick={() => onSelectTab(tab.id)}
                          aria-current={isActive ? 'page' : undefined}
                          aria-label={tab.label}
                          className={`flex transition active:scale-[0.98] ${
                            sidebarExpanded
                              ? 'min-h-[52px] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left'
                              : 'mx-auto h-14 w-14 flex-col items-center justify-center gap-1 rounded-2xl border'
                          } ${
                            isActive
                              ? tab.railTone
                              : 'border-[#6E7B73]/25 bg-[#FAF7F0] text-[#242926] hover:border-[#3E8E55]/60 hover:bg-[#E5F2E8]'
                          }`}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          <span
                            className={
                              sidebarExpanded
                                ? 'truncate text-sm font-extrabold'
                                : 'max-w-[50px] truncate text-[10px] font-bold leading-none'
                            }
                          >
                            {tab.label}
                          </span>
                        </button>

                        {!sidebarExpanded && (
                          <div
                            role="tooltip"
                            className="pointer-events-none absolute left-full z-40 ml-3 whitespace-nowrap rounded-xl border border-[#6E7B73]/30 bg-[#242926] px-3 py-1.5 text-xs font-bold text-[#FAF7F0] opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
                          >
                            <span>{tab.label}</span>
                            <span className="ml-1.5 text-[11px] font-medium text-[#E5F2E8]/80">
                              ({tab.subLabel})
                            </span>
                          </div>
                        )}
                      </div>
                    )
                  })}
            </nav>
          </div>

          {/* Coordinator-only Offline PWA Install Line (moved out of Phone view) */}
          {isCoordinatorDesktop && (
            <div className="pt-3">
              {sidebarExpanded ? (
                <div className="rounded-2xl border border-[#3B5B78]/30 bg-[#FAF7F0] p-3 shadow-xs">
                  <div className="flex items-start gap-2">
                    <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5B78]" />
                    <p className="text-xs font-bold leading-snug text-[#242926]">
                      {t.pwa.installHint}
                    </p>
                  </div>

                  {canInstall ? (
                    <button
                      type="button"
                      onClick={() => void triggerInstall()}
                      className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#2A643B] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F0] transition hover:bg-[#3E8E55] active:scale-[0.98]"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.pwa.installBtn}</span>
                    </button>
                  ) : (
                    <p className="mt-2 rounded-lg bg-[#E5F2E8] px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-[#2A643B]">
                      {t.pwa.installShortcutHint}
                    </p>
                  )}
                </div>
              ) : (
                <div className="group relative flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (canInstall) {
                        void triggerInstall()
                      } else {
                        setSidebarExpanded(true)
                      }
                    }}
                    aria-label={t.pwa.installHint}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#3B5B78]/35 bg-[#FAF7F0] text-[#3B5B78] transition hover:bg-[#E5F2E8] hover:text-[#2A643B]"
                  >
                    <Download className="h-5 w-5" />
                  </button>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute left-full z-40 ml-3 w-56 rounded-xl border border-[#6E7B73]/30 bg-[#242926] px-3 py-2 text-xs font-semibold text-[#FAF7F0] opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
                  >
                    {t.pwa.installHint}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
      )}

      {/* Main content area */}
      <main
        className={`min-w-0 flex-1 overflow-x-hidden ${
          isCoordinatorDesktop ? 'pb-24 lg:pb-8' : 'pb-24 lg:pb-1'
        }`}
      >
        {children}
      </main>

      {/* Mobile & Tablet (< 1024px) fixed bottom navigation bar with 64px touch targets */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#6E7B73]/30 bg-[#FAF7F0]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-3 gap-1.5 px-2 py-1.5">
          {phoneTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex h-16 min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl px-2 transition active:scale-[0.97] ${
                  isActive
                    ? tab.activeTone
                    : 'text-[#6E7B73] hover:bg-[#F2ECE1] hover:text-[#242926]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate text-xs font-bold leading-tight">
                  {tab.label}
                </span>
                <span
                  className={`max-w-full truncate text-[10px] font-medium leading-none ${
                    isActive ? 'text-[#FAF7F0]/85' : 'text-[#6E7B73]'
                  }`}
                >
                  {tab.subLabel}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
