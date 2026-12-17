import {
  type PointerEvent,
  type ReactNode,
  type RefObject,
  type WheelEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  BatteryCharging,
  Droplets,
  Megaphone,
  Search,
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
import { FarmerIntroSplash } from './FarmerIntroSplash'

export interface PhoneFrameWrapperProps {
  cluster: ClusterInfo | null | undefined
  mode: AppMode
  lang: Lang
  activeTab: NavTab
  isOffline: boolean
  showIntro?: boolean
  onIntroComplete?: () => void
  onSelectTab: (tab: NavTab) => void
  onToggleLanguage: () => void
  children: ReactNode
}

type MagPercent = 25 | 50 | 75

const SCREEN_W = 360
const SCREEN_H = 680
const BEZEL = 8
const PHONE_OUTER_W = SCREEN_W + BEZEL * 2 // 376
const PHONE_OUTER_H = SCREEN_H + BEZEL * 2 // 696

const DOCK_GAP = 28
const DOCK_W = 224
const DOCK_LEFT = PHONE_OUTER_W + DOCK_GAP // 404
const STAGE_W = DOCK_LEFT + DOCK_W // 628

const LENS_SIZE = 180
const LENS_R = LENS_SIZE / 2 // 90
const DOCK_CX = DOCK_LEFT + DOCK_W / 2 // 516
const DOCK_CY = 258

const MAG_OPTIONS: Array<{ pct: MagPercent; factor: number }> = [
  { pct: 25, factor: 1.25 },
  { pct: 50, factor: 1.5 },
  { pct: 75, factor: 1.75 },
]

function computeFitScale(): number {
  if (typeof window === 'undefined') return 1
  const availableH = window.innerHeight - 148
  const availableW = window.innerWidth - 64
  const scaleH = availableH / PHONE_OUTER_H
  const scaleW = availableW / STAGE_W
  return Math.min(1.06, Math.max(0.68, Number(Math.min(scaleH, scaleW).toFixed(3))))
}

export function PhoneFrameWrapper({
  cluster,
  mode,
  lang,
  activeTab,
  isOffline,
  showIntro = false,
  onIntroComplete,
  onSelectTab,
  onToggleLanguage,
  children,
}: PhoneFrameWrapperProps) {
  const t = STRINGS[lang]
  const [fitScale, setFitScale] = useState<number>(computeFitScale)
  const [magPercent, setMagPercent] = useState<MagPercent>(50)
  const [hasMovedMagnifier, setHasMovedMagnifier] = useState<boolean>(false)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [lensPos, setLensPos] = useState<{ x: number; y: number }>({
    x: DOCK_CX,
    y: DOCK_CY,
  })

  const mainScrollRef = useRef<HTMLDivElement | null>(null)
  const cloneScrollRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<{
    pointerId: number
    startClientX: number
    startClientY: number
    startLensX: number
    startLensY: number
  } | null>(null)

  const magFactor =
    MAG_OPTIONS.find((opt) => opt.pct === magPercent)?.factor ?? 1.5

  useEffect(() => {
    const handleResize = () => setFitScale(computeFitScale())
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Keep cloned magnifier scroll position synced on tab / magnification updates
  useEffect(() => {
    if (mainScrollRef.current && cloneScrollRef.current) {
      cloneScrollRef.current.scrollTop = mainScrollRef.current.scrollTop
    }
  }, [activeTab, magPercent])

  const clusterName =
    lang === 'hi'
      ? (cluster?.name_hi ?? t.brand.clusterFallback)
      : (cluster?.name_en ?? t.brand.clusterFallback)

  const handleMainScroll = () => {
    if (mainScrollRef.current && cloneScrollRef.current) {
      cloneScrollRef.current.scrollTop = mainScrollRef.current.scrollTop
    }
  }

  const handleLensWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!mainScrollRef.current) return
    mainScrollRef.current.scrollTop += e.deltaY
    if (cloneScrollRef.current) {
      cloneScrollRef.current.scrollTop = mainScrollRef.current.scrollTop
    }
  }

  const handleLensPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLensX: lensPos.x,
      startLensY: lensPos.y,
    }
  }

  const handleLensPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dx = (e.clientX - drag.startClientX) / fitScale
    const dy = (e.clientY - drag.startClientY) / fitScale

    if (!hasMovedMagnifier && Math.hypot(dx, dy) > 3) {
      setHasMovedMagnifier(true)
    }

    const clampedX = Math.max(24, Math.min(STAGE_W - 24, drag.startLensX + dx))
    const clampedY = Math.max(
      24,
      Math.min(PHONE_OUTER_H - 24, drag.startLensY + dy),
    )
    setLensPos({ x: clampedX, y: clampedY })
  }

  const handleLensPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    dragStateRef.current = null
    setIsDragging(false)
  }

  const returnLensToDock = () => {
    setLensPos({ x: DOCK_CX, y: DOCK_CY })
    setHasMovedMagnifier(false)
  }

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
      activeTone: 'bg-[#3B5B78] text-[#FAF7F0] shadow-xs',
    },
    {
      id: 'water',
      label: t.tabs.water,
      icon: Droplets,
      activeTone: 'bg-[#2A643B] text-[#FAF7F0] shadow-xs',
    },
    {
      id: 'damage',
      label: t.tabs.damage,
      icon: ShieldAlert,
      activeTone: 'bg-[#C8643B] text-[#FAF7F0] shadow-xs',
    },
    {
      id: 'community',
      label: t.tabs.community,
      icon: Megaphone,
      activeTone: 'bg-[#3B5B78] text-[#FAF7F0] shadow-xs',
    },
  ]

  const renderPhoneScreen = (
    scrollRef: RefObject<HTMLDivElement | null>,
    isClone: boolean,
  ) => (
    <div
      aria-hidden={isClone || undefined}
      className={`flex h-[680px] w-[360px] flex-col overflow-hidden rounded-[2rem] bg-[#FAF7F0] text-[#242926] ${
        isClone ? 'pointer-events-none select-none' : ''
      }`}
    >
      {/* Android Status Bar + Speaker Notch */}
      <div className="relative flex shrink-0 items-center justify-between border-b border-[#6E7B73]/25 bg-[#242926] px-4 pt-2 pb-1.5 text-[10px] font-bold text-[#FAF7F0]">
        <span>4:00 PM</span>

        {/* Speaker / Camera Notch */}
        <div
          aria-hidden="true"
          className="flex h-3.5 w-20 items-center justify-center gap-1.5 rounded-full bg-[#1B1F1D] ring-1 ring-[#6E7B73]/40"
        >
          <span className="h-1 w-8 rounded-full bg-[#6E7B73]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#6E7B73]" />
        </div>

        <div className="flex items-center gap-1.5">
          {isOffline ? (
            <WifiOff className="h-3 w-3 text-[#E8B931]" />
          ) : (
            <Signal className="h-3 w-3 text-[#3E8E55]" />
          )}
          <span>4G</span>
          <BatteryCharging className="h-3.5 w-3.5 text-[#3E8E55]" />
          <span>84%</span>
        </div>
      </div>

      {/* TopCompactFarmerHeader */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#6E7B73]/25 bg-[#F2ECE1] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <img
            src="/logo.png"
            alt="Annapurna"
            className="h-10 w-auto shrink-0 object-contain drop-shadow-xs"
          />
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-[#242926]">
              {clusterName}
            </div>
            <div className="flex items-center gap-1 text-[10px] font-bold">
              {mode === 'simulate_frost' ? (
                <span className="inline-flex items-center gap-1 text-[#C8643B]">
                  <Snowflake className="h-2.5 w-2.5 text-[#3B5B78]" />
                  {t.modes.simulate_frost.short}
                </span>
              ) : mode === 'post_frost' ? (
                <span className="inline-flex items-center gap-1 text-[#8F3D1E]">
                  <Sunrise className="h-2.5 w-2.5 text-[#C8643B]" />
                  {t.modes.post_frost.short}
                </span>
              ) : (
                <span className="text-[#2A643B]">{t.modes.live.short}</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          tabIndex={isClone ? -1 : undefined}
          onClick={isClone ? undefined : onToggleLanguage}
          className="shrink-0 rounded-lg border border-[#6E7B73]/35 bg-[#FAF7F0] px-2 py-1 text-[10px] font-extrabold text-[#242926] transition hover:border-[#3E8E55]"
        >
          {lang === 'en' ? 'EN • हिंदी' : 'हिंदी • EN'}
        </button>
      </div>

      {/* Internal Scrollable Farmer Screen Body (@container keeps 360px proportions!) */}
      <div
        ref={scrollRef}
        onScroll={isClone ? undefined : handleMainScroll}
        className="@container no-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 text-[13px]"
      >
        {children}
      </div>

      {/* Bottom 4-Tab Bar inside Phone */}
      <nav
        aria-label={isClone ? undefined : 'Phone frame navigation'}
        className="grid shrink-0 grid-cols-4 gap-1 border-t border-[#6E7B73]/25 bg-[#F2ECE1] px-2 py-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              tabIndex={isClone ? -1 : undefined}
              onClick={isClone ? undefined : () => onSelectTab(tab.id)}
              aria-current={!isClone && isActive ? 'page' : undefined}
              className={`flex h-14 min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition ${
                isActive
                  ? tab.activeTone
                  : 'text-[#6E7B73] hover:bg-[#FAF7F0] hover:text-[#242926]'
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
  )

  const fittedW = Math.round(STAGE_W * fitScale)
  const fittedH = Math.round(PHONE_OUTER_H * fitScale)
  const cloneTranslateX = LENS_R - lensPos.x * magFactor
  const cloneTranslateY = LENS_R - lensPos.y * magFactor
  const isLensOverDock = lensPos.x > PHONE_OUTER_W + 40

  return (
    <div className="flex flex-col items-center">
      {/* Unified Phone + Right-Side Magnifier Dock Stage auto-fitted to viewport */}
      <div
        style={{ width: `${fittedW}px`, height: `${fittedH}px` }}
        className="relative shrink-0"
      >
        <div
          style={{
            width: `${STAGE_W}px`,
            height: `${PHONE_OUTER_H}px`,
            transform: `scale(${fitScale})`,
            transformOrigin: 'top left',
          }}
          className="relative"
        >
          {/* Left: Realistic 360x680 Android Screen Bezel */}
          <div
            style={{ width: `${PHONE_OUTER_W}px`, height: `${PHONE_OUTER_H}px` }}
            className="absolute top-0 left-0 rounded-[2.5rem] border-[8px] border-[#242926] bg-[#242926] shadow-2xl ring-1 ring-[#6E7B73]/40"
          >
            <div className="relative h-[680px] w-[360px] overflow-hidden rounded-[2rem]">
              {renderPhoneScreen(mainScrollRef, false)}

              {showIntro && onIntroComplete && (
                <FarmerIntroSplash
                  lang={lang}
                  onComplete={onIntroComplete}
                  className="absolute inset-0 z-20"
                />
              )}
            </div>
          </div>

          {/* Right: Dedicated Magnifier Dock Card in free space beside the phone */}
          <div
            style={{ left: `${DOCK_LEFT}px`, width: `${DOCK_W}px`, top: '112px' }}
            className="absolute rounded-3xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-4 shadow-md"
          >
            <div className="text-center text-xs font-extrabold uppercase tracking-wider text-[#6E7B73]">
              {t.desktopShell.magnifierTitle}
            </div>

            {/* Circular Resting Dock Slot (shows faded shadow silhouette once lens is moved) */}
            <div
              style={{ width: `${LENS_SIZE}px`, height: `${LENS_SIZE}px` }}
              className="relative mx-auto mt-7 flex items-center justify-center"
            >
              {/* Curved text "move & magnify" wrapped along upper arc (visible on reload until moved) */}
              {!hasMovedMagnifier && (
                <svg
                  width="224"
                  height="120"
                  viewBox="0 0 224 120"
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 overflow-visible"
                >
                  <defs>
                    <path
                      id="magnifierCurvedHintPath"
                      d="M 14 114 A 98 98 0 0 1 210 114"
                    />
                  </defs>
                  <text
                    fill="#3B5B78"
                    fontSize="12.5"
                    fontWeight="800"
                    letterSpacing="0.8"
                  >
                    <textPath
                      href="#magnifierCurvedHintPath"
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      • {t.desktopShell.magnifierHint} •
                    </textPath>
                  </text>
                </svg>
              )}

              {/* Fade Shadow Silhouette left behind once Magnifier is dragged away */}
              <button
                type="button"
                onClick={hasMovedMagnifier ? returnLensToDock : undefined}
                disabled={!hasMovedMagnifier}
                title={
                  hasMovedMagnifier ? t.desktopShell.magnifierResetHint : undefined
                }
                aria-label={t.desktopShell.magnifierResetHint}
                className={`flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-full border-2 border-dashed transition duration-300 ${
                  hasMovedMagnifier
                    ? 'cursor-pointer border-[#6E7B73]/45 bg-[#242926]/8 opacity-55 shadow-[inset_0_4px_14px_rgba(36,41,38,0.12)] hover:opacity-80'
                    : 'pointer-events-none border-transparent bg-transparent opacity-0'
                }`}
              >
                <Search className="h-7 w-7 text-[#6E7B73]/70" />
                <span className="max-w-[120px] text-center text-[10px] font-bold leading-tight text-[#6E7B73]">
                  {t.desktopShell.magnifierResetHint}
                </span>
              </button>
            </div>

            {/* Magnification Tabs: 25% | 50% | 75% */}
            <div className="mt-6">
              <div className="mb-1.5 text-center text-[11px] font-bold text-[#6E7B73]">
                {t.desktopShell.magnificationLabel}
              </div>
              <div
                role="tablist"
                aria-label={t.desktopShell.magnificationLabel}
                className="grid grid-cols-3 gap-1 rounded-xl border border-[#6E7B73]/25 bg-[#FAF7F0] p-1"
              >
                {MAG_OPTIONS.map((opt) => {
                  const isSelected = magPercent === opt.pct
                  return (
                    <button
                      key={opt.pct}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setMagPercent(opt.pct)}
                      className={`rounded-lg py-1.5 text-xs font-extrabold tabular-nums transition ${
                        isSelected
                          ? 'bg-[#3B5B78] text-[#FAF7F0] shadow-xs'
                          : 'text-[#6E7B73] hover:text-[#242926]'
                      }`}
                    >
                      {opt.pct}%
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Movable Circular Mac-Style Screen Magnifying Glass */}
          <div
            style={{
              left: `${lensPos.x - LENS_R}px`,
              top: `${lensPos.y - LENS_R}px`,
              width: `${LENS_SIZE}px`,
              height: `${LENS_SIZE}px`,
            }}
            className="absolute z-30 select-none"
          >
            <div
              role="slider"
              tabIndex={0}
              aria-label={t.desktopShell.magnifierHint}
              aria-valuetext={`${Math.round(lensPos.x)}, ${Math.round(lensPos.y)}`}
              onPointerDown={handleLensPointerDown}
              onPointerMove={handleLensPointerMove}
              onPointerUp={handleLensPointerUp}
              onPointerCancel={handleLensPointerUp}
              onWheel={handleLensWheel}
              onKeyDown={(e) => {
                const step = 20
                if (
                  e.key === 'ArrowLeft' ||
                  e.key === 'ArrowRight' ||
                  e.key === 'ArrowUp' ||
                  e.key === 'ArrowDown'
                ) {
                  e.preventDefault()
                  setHasMovedMagnifier(true)
                  setLensPos((prev) => ({
                    x: Math.max(
                      24,
                      Math.min(
                        STAGE_W - 24,
                        prev.x +
                          (e.key === 'ArrowRight'
                            ? step
                            : e.key === 'ArrowLeft'
                              ? -step
                              : 0),
                      ),
                    ),
                    y: Math.max(
                      24,
                      Math.min(
                        PHONE_OUTER_H - 24,
                        prev.y +
                          (e.key === 'ArrowDown'
                            ? step
                            : e.key === 'ArrowUp'
                              ? -step
                              : 0),
                      ),
                    ),
                  }))
                }
              }}
              className={`relative h-full w-full overflow-hidden rounded-full border-[5px] border-[#242926] bg-[#FAF7F0] shadow-[0_14px_34px_rgba(36,41,38,0.38)] ring-2 ring-[#FAF7F0] touch-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {/* Cloned Full Phone Bezel + Live Screen aligned seamlessly in unified stage space */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: `${PHONE_OUTER_W}px`,
                  height: `${PHONE_OUTER_H}px`,
                  transformOrigin: '0 0',
                  transform: `translate(${cloneTranslateX}px, ${cloneTranslateY}px) scale(${magFactor})`,
                }}
                className="rounded-[2.5rem] border-[8px] border-[#242926] bg-[#242926]"
              >
                {renderPhoneScreen(cloneScrollRef, true)}
              </div>

              {/* Frosted glass cue when resting in dock */}
              {isLensOverDock && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#FAF7F0]/75 backdrop-blur-[1px]"
                >
                  <Search className="h-8 w-8 text-[#3B5B78]" />
                  <span className="text-[11px] font-extrabold text-[#242926]">
                    +{magPercent}%
                  </span>
                </div>
              )}

              {/* Subtle glass sheen & optical rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-white/25 via-transparent to-[#242926]/10 ring-1 ring-inset ring-[#3B5B78]/35"
              />
            </div>

            {/* Tactile Magnifying Glass Handle Accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-7 w-3.5 -rotate-45 rounded-full border-2 border-[#FAF7F0]/90 bg-[#242926] shadow-md"
            />
          </div>
        </div>
      </div>

      {/* Clean caption only (no Magnifier Off button) */}
      <p className="mt-2 text-center text-xs font-semibold text-[#6E7B73]">
        {t.desktopShell.phoneCaption}
      </p>
    </div>
  )
}
