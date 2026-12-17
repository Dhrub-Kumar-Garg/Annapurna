import { useEffect, useState } from 'react'
import { RefreshCw, WifiOff } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { STRINGS } from '../i18n/strings'
import type { Lang } from '../types/api'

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

  useEffect(() => {
    const handleOnline = () => setBrowserOffline(false)
    const handleOffline = () => setBrowserOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const t = STRINGS[lang]
  const showOffline = browserOffline || isOfflineFallback

  if (!showOffline && !needRefresh) {
    return null
  }

  return (
    <div className="no-print w-full space-y-1.5 border-b border-[#6E7B73]/25 bg-[#F2ECE1] px-3 py-2 sm:px-4 lg:px-5">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {/* High-contrast Offline Mode Strip */}
        {showOffline && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[#C8643B]/60 bg-[#FAF7F0] px-3 py-2 text-xs font-extrabold text-[#242926]"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-[#C8643B]" />
            <span>{t.pwa.offlineStrip}</span>
          </div>
        )}

        {/* SW Update Pill */}
        {needRefresh && (
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#3E8E55] bg-[#E5F2E8] px-3 py-1.5 text-xs font-extrabold text-[#2A643B] transition hover:bg-[#3E8E55] hover:text-[#FAF7F0]"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pwa.updateReadyBtn}</span>
          </button>
        )}
      </div>
    </div>
  )
}
