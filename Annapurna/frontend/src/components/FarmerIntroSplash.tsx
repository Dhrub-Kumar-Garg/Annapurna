import { useCallback, useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Lang } from '../types/api'

export interface FarmerIntroSplashProps {
  lang: Lang
  onComplete: () => void
  className?: string
}

export function FarmerIntroSplash({
  lang,
  onComplete,
  className = '',
}: FarmerIntroSplashProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const finish = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    onCompleteRef.current()
  }, [])

  useEffect(() => {
    const el = videoRef.current
    if (el) {
      el.currentTime = 0
      void el.play().catch(() => {
        // Fallback timer completes cleanly if autoplay is blocked
      })
    }

    const fallbackTimer = window.setTimeout(() => {
      finish()
    }, 4000)

    return () => window.clearTimeout(fallbackTimer)
  }, [finish])

  return (
    <div
      role="dialog"
      aria-label={lang === 'hi' ? 'अन्नपूर्णा परिचय वीडियो' : 'Annapurna intro video'}
      className={`flex items-center justify-center overflow-hidden bg-[#FAF7F0] ${className}`}
    >
      <video
        ref={videoRef}
        src="/intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
        className="h-full w-full object-cover"
      />

      <button
        type="button"
        onClick={finish}
        className="absolute right-3 bottom-4 z-10 inline-flex items-center gap-1 rounded-full border border-[#6E7B73]/35 bg-[#242926]/80 px-3 py-1.5 text-xs font-bold text-[#FAF7F0] backdrop-blur-xs transition hover:bg-[#242926]"
      >
        <span>{lang === 'hi' ? 'छोड़ें' : 'Skip'}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
