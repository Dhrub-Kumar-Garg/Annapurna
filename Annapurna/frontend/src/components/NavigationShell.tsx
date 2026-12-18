import { type ReactNode, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Droplets,
  Home,
  Megaphone,
  ShieldAlert,
  Smartphone,
  ThermometerSnowflake,
} from 'lucide-react'
import { LAST_STATE_CACHE_KEY } from '../api/client'
import { STRINGS } from '../i18n/strings'
import { usePwaInstall } from '../hooks/usePwaInstall'
import type { DesktopView, NavTab } from '../hooks/useVillageState'
import type { Lang, VillageState } from '../types/api'

export interface NavigationShellProps {
  activeTab: NavTab
  desktopView: DesktopView
  lang: Lang
  onSelectTab: (tab: NavTab) => void
  children: ReactNode
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function downloadOfflineSummaryFile(lang: Lang) {
  let clusterTitle = 'Kumher Cluster, Bharatpur'
  let appTemp = '—'
  let canopyTemp = '—'
  let rowsHtml = ''

  try {
    const raw = localStorage.getItem(LAST_STATE_CACHE_KEY)
    if (raw) {
      const state = JSON.parse(raw) as VillageState
      clusterTitle = escapeHtml(
        lang === 'hi' ? state.cluster.name_hi : state.cluster.name_en,
      )
      appTemp = `${state.weather_summary.standard_app_temp_c.toFixed(1)}°C`
      canopyTemp = `${state.weather_summary.lowest_canopy_c.toFixed(1)}°C`
      rowsHtml = state.plots
        .map((p) => {
          const name = escapeHtml(lang === 'hi' ? p.farmer_name_hi : p.farmer_name_en)
          const crop = escapeHtml(lang === 'hi' ? p.crop_label_hi : p.crop_label_en)
          const risk = escapeHtml(p.risk_level)
          const slot = escapeHtml(
            p.assigned_slot
              ? `${p.assigned_slot.start}-${p.assigned_slot.end} (${p.assigned_slot.pump_id})`
              : '—',
          )
          return `<tr><td>${name}</td><td>${crop}</td><td>${p.min_canopy_c.toFixed(1)}°C</td><td>${risk}</td><td>${slot}</td></tr>`
        })
        .join('')
    }
  } catch {
    // Fallback to clean header-only offline notice if cache not present yet
  }

  const html = `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><title>Annapurna — Offline Alerts</title>
<style>body{font-family:system-ui,sans-serif;background:#FAF7F0;color:#242926;padding:24px;max-width:760px;margin:auto}h1{color:#2A643B}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #6E7B73;padding:8px;text-align:left;font-size:14px}th{background:#F2ECE1}</style>
</head>
<body>
<h1>Annapurna (अन्नपूर्णा) — Offline Frost & Borewell Alerts</h1>
<p><strong>Cluster:</strong> ${clusterTitle} | <strong>Weather App 2m:</strong> ${appTemp} | <strong>Lowest Canopy:</strong> ${canopyTemp}</p>
${rowsHtml ? `<table><thead><tr><th>Farmer</th><th>Crop</th><th>Min Canopy</th><th>Risk</th><th>Water Slot</th></tr></thead><tbody>${rowsHtml}</tbody></table>` : '<p>Open Annapurna online once to sync live cluster plots into this offline file.</p>'}
</body></html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'Annapurna-Offline-Alerts.html'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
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
  const [downloadedNotice, setDownloadedNotice] = useState(false)
  const { canInstall, triggerInstall } = usePwaInstall()

  const handleInstallOrDownload = async () => {
    if (canInstall) {
      await triggerInstall()
      return
    }
    downloadOfflineSummaryFile(lang)
    setDownloadedNotice(true)
    window.setTimeout(() => setDownloadedNotice(false), 3000)
  }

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
    {
      id: 'community',
      label: t.tabs.community,
      subLabel: t.tabs.communitySub,
      icon: Megaphone,
      activeTone:
        'bg-[#3B5B78] text-[#FAF7F0] ring-1 ring-[#3B5B78] shadow-sm',
      railTone:
        'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0] shadow-sm',
    },
  ]

  const coordinatorTabs: Array<{
    id: 'home' | 'damage' | 'community'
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
      isActive: activeTab !== 'damage' && activeTab !== 'community',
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
    {
      id: 'community',
      targetTab: 'community',
      isActive: activeTab === 'community',
      label: t.tabs.community,
      subLabel: t.tabs.communitySub,
      icon: Megaphone,
      railTone:
        'border-[#3B5B78] bg-[#3B5B78] text-[#FAF7F0] shadow-sm',
    },
  ]

  const isCoordinatorDesktop = desktopView === 'coordinator'

  return (
    <div className="flex flex-1">
      {/* Desktop (>= 1024px) stable collapsible sidebar — Coordinator view only */}
      {isCoordinatorDesktop && (
      <aside
        aria-label="Desktop navigation sidebar"
        className={`no-print hidden lg:flex lg:shrink-0 lg:flex-col lg:border-r lg:border-[#6E7B73]/25 lg:bg-[#F2ECE1] transition-[width] duration-200 ${
          sidebarExpanded ? 'lg:w-60' : 'lg:w-20'
        }`}
      >
        <div className="sticky top-20 self-start flex max-h-[calc(100vh-5.5rem)] w-full flex-col gap-3 overflow-y-auto p-3">
          {/* Top expand/collapse control */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarExpanded((prev) => !prev)}
              aria-expanded={sidebarExpanded}
              aria-label={
                sidebarExpanded
                  ? t.pwa.collapseSidebar
                  : t.pwa.expandSidebar
              }
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#6E7B73]/30 bg-[#FAF7F0] text-xs font-extrabold text-[#242926] shadow-xs transition hover:border-[#3E8E55] hover:bg-[#E5F2E8] ${
                sidebarExpanded ? 'w-full px-3' : 'w-14'
              }`}
            >
              {sidebarExpanded ? (
                <>
                  <ArrowLeft className="h-4 w-4 shrink-0 text-[#2A643B]" />
                  <span className="truncate">{t.pwa.collapseSidebar}</span>
                </>
              ) : (
                <ArrowRight className="h-4 w-4 shrink-0 text-[#2A643B]" />
              )}
            </button>
          </div>

          {/* Primary Coordinator Navigation Icons */}
          <nav className="flex flex-col gap-2.5">
            {coordinatorTabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.targetTab)}
                  aria-current={tab.isActive ? 'page' : undefined}
                  aria-label={tab.label}
                  className={`flex transition active:scale-[0.98] ${
                    sidebarExpanded
                      ? 'h-14 min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3.5 text-left'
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
              )
            })}
          </nav>

          {/* Coordinator-only Offline PWA Install Section (always visible right below nav) */}
          <div className="border-t border-[#6E7B73]/25 pt-3">
            {sidebarExpanded ? (
              <div className="rounded-2xl border border-[#3B5B78]/30 bg-[#FAF7F0] p-3 shadow-xs">
                <div className="flex items-start gap-2">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5B78]" />
                  <p className="text-xs font-bold leading-snug text-[#242926]">
                    {t.pwa.installHint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleInstallOrDownload()}
                  className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#2A643B] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F0] transition hover:bg-[#3E8E55] active:scale-[0.98]"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.pwa.installBtn}</span>
                </button>

                {downloadedNotice && (
                  <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-[#E5F2E8] px-2.5 py-1.5 text-[11px] font-bold text-[#2A643B]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.pwa.offlineDownloaded}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => void handleInstallOrDownload()}
                  aria-label={t.pwa.installBtn}
                  className="flex h-14 w-14 flex-col items-center justify-center gap-1 rounded-2xl border border-[#3B5B78]/35 bg-[#FAF7F0] text-[#3B5B78] transition hover:bg-[#E5F2E8] hover:text-[#2A643B]"
                >
                  <Download className="h-5 w-5 shrink-0" />
                  <span className="max-w-[50px] truncate text-[10px] font-bold leading-none">
                    {lang === 'hi' ? 'ऐप' : 'App'}
                  </span>
                </button>
              </div>
            )}
          </div>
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
        {isCoordinatorDesktop ? (
          <div className="mx-auto grid max-w-2xl grid-cols-3 gap-1 px-2 py-1.5">
            {coordinatorTabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.targetTab)}
                  aria-current={tab.isActive ? 'page' : undefined}
                  className={`flex h-16 min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border px-2 transition active:scale-[0.97] ${
                    tab.isActive
                      ? tab.railTone
                      : 'border-transparent text-[#6E7B73] hover:bg-[#F2ECE1] hover:text-[#242926]'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="max-w-full truncate text-xs font-bold leading-tight">
                    {tab.label}
                  </span>
                  <span
                    className={`max-w-full truncate text-[10px] font-medium leading-none ${
                      tab.isActive ? 'text-[#FAF7F0]/85' : 'text-[#6E7B73]'
                    }`}
                  >
                    {tab.subLabel}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1 px-2 py-1.5">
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
        )}
      </nav>
    </div>
  )
}
