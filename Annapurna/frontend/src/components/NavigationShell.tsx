import type { ReactNode } from 'react'
import { Droplets, ShieldAlert, ThermometerSnowflake } from 'lucide-react'
import { STRINGS } from '../i18n/strings'
import type { NavTab } from '../hooks/useVillageState'
import type { Lang } from '../types/api'

export interface NavigationShellProps {
  activeTab: NavTab
  lang: Lang
  onSelectTab: (tab: NavTab) => void
  children: ReactNode
}

export function NavigationShell({
  activeTab,
  lang,
  onSelectTab,
  children,
}: NavigationShellProps) {
  const t = STRINGS[lang]

  const tabs: Array<{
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
        'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/50 shadow-sm',
      railTone:
        'border-cyan-400/70 bg-cyan-500/20 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.22)]',
    },
    {
      id: 'water',
      label: t.tabs.water,
      subLabel: t.tabs.waterSub,
      icon: Droplets,
      activeTone:
        'bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/50 shadow-sm',
      railTone:
        'border-emerald-400/70 bg-emerald-500/20 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.22)]',
    },
    {
      id: 'damage',
      label: t.tabs.damage,
      subLabel: t.tabs.damageSub,
      icon: ShieldAlert,
      activeTone:
        'bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/50 shadow-sm',
      railTone:
        'border-amber-400/70 bg-amber-500/20 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.22)]',
    },
  ]

  return (
    <div className="flex flex-1">
      {/* Desktop (>= 1024px) left vertical icon rail (w-20, 64x64px buttons + hover tooltips) */}
      <aside
        aria-label="Desktop navigation rail"
        className="no-print hidden lg:flex lg:w-20 lg:shrink-0 lg:flex-col lg:items-center lg:border-r lg:border-slate-800 lg:bg-slate-950"
      >
        <nav className="sticky top-24 flex flex-col items-center gap-3 py-4">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <div key={tab.id} className="group relative flex items-center">
                <button
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={tab.label}
                  className={`flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-2xl border transition active:scale-[0.97] ${
                    isActive
                      ? tab.railTone
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:bg-slate-900 hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0" />
                  <span className="max-w-[56px] truncate text-[10px] font-bold leading-none">
                    {tab.label}
                  </span>
                </button>

                {/* Hover & focus tooltip in active language */}
                <div
                  role="tooltip"
                  className="pointer-events-none absolute left-full z-40 ml-3 whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white opacity-0 shadow-xl transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  <span>{tab.label}</span>
                  <span className="ml-1.5 text-[11px] font-medium text-slate-400">
                    ({tab.subLabel})
                  </span>
                </div>
              </div>
            )
          })}
        </nav>
      </aside>

      {/* Main content area */}
      <main className="min-w-0 flex-1 overflow-x-hidden pb-24 lg:pb-8">
        {children}
      </main>

      {/* Mobile & Tablet (< 1024px) fixed bottom navigation bar with 64px touch targets */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-3 gap-1.5 px-2 py-1.5">
          {tabs.map((tab) => {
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
                    : 'text-slate-400 hover:bg-slate-900/70 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate text-xs font-bold leading-tight">
                  {tab.label}
                </span>
                <span className="max-w-full truncate text-[10px] font-medium text-slate-400 leading-none">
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
