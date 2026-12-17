import { useEffect, useState } from 'react'
import { Download, RefreshCw, WifiOff, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { STRINGS } from '../i18n/strings'
import type { Lang } from '../types/api'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

export interface PwaStatusBarProps {
  lang: Lang
  isOfflineFallback?: boolean
}

export function PwaStatusBar({
  lang,
  isOfflineFallback = false,
}: PwaStatusBarProps) {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  const [browserOffline, setBrowserOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [installDismissed, setInstallDismissed] = useState(false)

  useEffect(() => {
    const handleOnline = () => setBrowserOffline(false)
    const handleOffline = () => setBrowserOffline(true)
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const handleAppInstalled = () => {
      setInstallPrompt(null)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const t = STRINGS[lang]
  const showOffline = browserOffline || isOfflineFallback
  const showInstall = Boolean(installPrompt) && !installDismissed

  if (!showOffline && !showInstall && !needRefresh) {
    return null
  }

  const handleInstallClick = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null)
    }
  }

  return (
    <div className="no-print w-full space-y-1.5 border-b border-slate-800 bg-slate-950/95 px-3 py-2 sm:px-4 lg:px-5">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {/* High-contrast Offline Mode Strip */}
        {showOffline && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-500/20 px-3 py-2 text-xs font-extrabold text-amber-100"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{t.pwa.offlineStrip}</span>
          </div>
        )}

        {/* Dismissible Install App Banner */}
        {showInstall && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/50 bg-cyan-950/60 px-3 py-1.5">
            <span className="hidden text-xs font-semibold text-cyan-100 sm:inline">
              {t.pwa.installHint}
            </span>
            <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-300 active:scale-[0.98] sm:flex-initial"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>📲 {t.pwa.installBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setInstallDismissed(true)}
                aria-label={t.pwa.dismissLabel}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* SW Update Pill */}
        {needRefresh && (
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-3 py-1.5 text-xs font-extrabold text-emerald-100 transition hover:bg-emerald-500/30"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pwa.updateReadyBtn}</span>
          </button>
        )}
      </div>
    </div>
  )
}
