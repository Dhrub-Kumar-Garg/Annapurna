import { useCallback, useEffect, useRef, useState } from 'react'
import { FlaskConical, Loader2, Sunrise, Zap } from 'lucide-react'
import { IS_LIVE_AWS } from './api/client'
import {
  type AuthSession,
  loadStoredSession,
  saveStoredSession,
} from './auth/credentials'
import { BeforeAfterBanner } from './components/BeforeAfterBanner'
import { CommunityTab } from './components/CommunityTab'
import { CoordinatorDashboard } from './components/CoordinatorDashboard'
import { DamagePmfbyTab } from './components/DamagePmfbyTab'
import { FarmerIntroSplash } from './components/FarmerIntroSplash'
import { FarmerTonightTab } from './components/FarmerTonightTab'
import { LoginPage } from './components/LoginPage'
import { NavigationShell } from './components/NavigationShell'
import { PhoneFrameWrapper } from './components/PhoneFrameWrapper'
import { PmfbyPrintPacket } from './components/PmfbyPrintPacket'
import { PwaStatusBar } from './components/PwaStatusBar'
import { TopControlBar } from './components/TopControlBar'
import { WaterSlotTab } from './components/WaterSlotTab'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useVillageState } from './hooks/useVillageState'
import { useVoicePlayer } from './hooks/useVoicePlayer'
import { STRINGS } from './i18n/strings'

export function App() {

  const {
    clusterId,
    mode,
    lang,
    selectedPlotId,
    selectedPlot,
    activeTab,
    scrubberIndex,
    isPlaying,
    loading,
    mutating,
    isOffline,
    villageState,
    evidenceRecords,
    setActiveTab,
    setDesktopView,
    setScrubberIndex,
    togglePlaying,
    toggleFrostSimulation,
    togglePostFrost,
    toggleLanguage,
    selectPlot,
    triggerSlotRequest,
    resetDemoSeed,
    submitEvidence,
  } = useVillageState()

  const {
    speak,
    stop: stopVoice,
    isSpeaking,
    activeSource: voiceSource,
  } = useVoicePlayer()
  const lastSpokenTextRef = useRef<string>('')
  const [session, setSession] = useState<AuthSession | null>(loadStoredSession)
  const [farmerIntroDone, setFarmerIntroDone] = useState<boolean>(false)
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  )

  const roleDesktopView =
    session?.role === 'farmer' ? 'farmer' : 'coordinator'

  // Sync plot & desktop view when restoring a stored session on reload
  useEffect(() => {
    if (!session) return
    setDesktopView(session.role === 'farmer' ? 'farmer' : 'coordinator')
    if (session.role === 'farmer' && session.plotId) {
      selectPlot(session.plotId)
    }
  }, [session, selectPlot, setDesktopView])

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 1024)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleLoginSuccess = useCallback(
    (nextSession: AuthSession) => {
      saveStoredSession(nextSession)
      setSession(nextSession)
      setDesktopView(nextSession.role === 'farmer' ? 'farmer' : 'coordinator')
      setActiveTab('tonight')
      if (nextSession.role === 'farmer') {
        setFarmerIntroDone(false)
        if (nextSession.plotId) {
          selectPlot(nextSession.plotId)
        }
      }
    },
    [selectPlot, setActiveTab, setDesktopView],
  )

  const handleLogout = useCallback(() => {
    stopVoice()
    saveStoredSession(null)
    setSession(null)
    setFarmerIntroDone(false)
  }, [stopVoice])

  const handleIntroComplete = useCallback(() => {
    setFarmerIntroDone(true)
    setActiveTab('tonight')
  }, [setActiveTab])

  const handleToggleFrost = useCallback(() => {
    stopVoice()
    toggleFrostSimulation()
  }, [stopVoice, toggleFrostSimulation])

  const handleTogglePostFrost = useCallback(() => {
    stopVoice()
    togglePostFrost()
  }, [stopVoice, togglePostFrost])

  const handleToggleLanguage = useCallback(() => {
    stopVoice()
    toggleLanguage()
  }, [stopVoice, toggleLanguage])

  const handleSelectPlot = useCallback(
    (plotId: string) => {
      stopVoice()
      selectPlot(plotId)
    },
    [selectPlot, stopVoice],
  )

  useKeyboardShortcuts({
    onToggleFrost: handleToggleFrost,
    onTogglePostFrost: handleTogglePostFrost,
    onToggleLanguage: handleToggleLanguage,
    onTogglePlay: togglePlaying,
    enabled: Boolean(session),
  })

  const handleSpeak = useCallback(
    async (text: string) => {
      if (isSpeaking && lastSpokenTextRef.current === text) {
        stopVoice()
        return
      }
      lastSpokenTextRef.current = text
      await speak(text, lang)
    },
    [isSpeaking, lang, speak, stopVoice],
  )

  const t = STRINGS[lang]

  const renderDamageTab = () => {
    if (!villageState) return null
    return (
      <DamagePmfbyTab
        clusterId={clusterId}
        plots={villageState.plots}
        selectedPlot={selectedPlot}
        postFrost={villageState.post_frost}
        evidenceRecords={evidenceRecords}
        lang={lang}
        mutating={mutating}
        isSpeaking={isSpeaking}
        voiceSource={voiceSource}
        onSelectPlot={handleSelectPlot}
        onSpeak={(text) => void handleSpeak(text)}
        onSubmitEvidence={submitEvidence}
      />
    )
  }

  const renderFarmerSkeleton = () => (
    <div
      aria-busy="true"
      aria-label="Loading farmer forecast"
      className="w-full min-w-0 animate-pulse space-y-3.5"
    >
      <div className="grid grid-cols-2 gap-2">
        <div className="h-24 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
        <div className="h-24 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        <div className="h-16 w-32 shrink-0 rounded-2xl bg-[#F2ECE1]" />
        <div className="h-16 w-32 shrink-0 rounded-2xl bg-[#F2ECE1]" />
        <div className="h-16 w-32 shrink-0 rounded-2xl bg-[#F2ECE1]" />
      </div>
      <div className="h-56 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
      <div className="h-32 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
    </div>
  )

  const renderCoordinatorSkeleton = () => (
    <div
      aria-busy="true"
      aria-label="Loading village coordinator dashboard"
      className="w-full min-w-0 animate-pulse space-y-4"
    >
      <div className="h-24 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 h-[420px] rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
        <div className="col-span-5 space-y-4">
          <div className="h-56 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
          <div className="h-48 rounded-2xl border border-[#6E7B73]/20 bg-[#F2ECE1]" />
        </div>
      </div>
    </div>
  )

  const renderFarmerPhoneBody = () => {
    if (!villageState) {
      return loading ? (
        renderFarmerSkeleton()
      ) : (
        <div className="rounded-2xl border border-[#6E7B73]/25 bg-[#F2ECE1] p-6 text-center text-sm text-[#6E7B73]">
          Cluster data unavailable
        </div>
      )
    }

    if (activeTab === 'water') {
      return (
        <WaterSlotTab
          plots={villageState.plots}
          pumpSlots={villageState.pump_slots}
          selectedPlot={selectedPlot}
          lang={lang}
          mutating={mutating}
          isSpeaking={isSpeaking}
          voiceSource={voiceSource}
          onSelectPlot={handleSelectPlot}
          onSpeak={(text) => void handleSpeak(text)}
          onRequestSlot={triggerSlotRequest}
          onResetDemo={resetDemoSeed}
        />
      )
    }

    if (activeTab === 'damage') return renderDamageTab()
    if (activeTab === 'community' && session) {
      return <CommunityTab session={session} lang={lang} />
    }

    return (
      <div className="w-full min-w-0 space-y-3.5 sm:space-y-4">
        <BeforeAfterBanner
          weatherSummary={villageState.weather_summary}
          selectedPlot={selectedPlot}
          mode={mode}
          lang={lang}
        />

        {mode === 'post_frost' && (
          <div className="rounded-2xl border border-[#E8B931] bg-[#FCF4D9] p-3.5 text-[#242926]">
            <div className="flex items-start gap-2.5">
              <Sunrise className="mt-0.5 h-5 w-5 shrink-0 text-[#C8643B]" />
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#242926]">
                  {t.banners.postFrostTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#242926]/85">
                  {t.banners.postFrostBody}
                </p>
              </div>
            </div>
          </div>
        )}

        <FarmerTonightTab
          plots={villageState.plots}
          selectedPlot={selectedPlot}
          agrometAdvisory={villageState.agromet_advisory}
          lang={lang}
          isSpeaking={isSpeaking}
          voiceSource={voiceSource}
          onSelectPlot={handleSelectPlot}
          onSpeak={(text) => void handleSpeak(text)}
          onViewWaterSlot={() => setActiveTab('water')}
        />
      </div>
    )
  }

  const renderCoordinator = (compact = false) => {
    if (!villageState) {
      return loading ? (
        renderCoordinatorSkeleton()
      ) : (
        <div className="rounded-2xl border border-[#6E7B73]/25 bg-[#F2ECE1] p-8 text-center text-sm text-[#6E7B73]">
          Cluster data unavailable
        </div>
      )
    }

    return (
      <CoordinatorDashboard
        villageState={villageState}
        selectedPlotId={selectedPlotId}
        selectedPlot={selectedPlot}
        mode={mode}
        lang={lang}
        activeTab={activeTab}
        scrubberIndex={scrubberIndex}
        isPlaying={isPlaying}
        mutating={mutating}
        compact={compact}
        damageWorkspace={renderDamageTab()}
        communityWorkspace={
          session ? <CommunityTab session={session} lang={lang} /> : null
        }
        onSelectPlot={handleSelectPlot}
        onScrub={setScrubberIndex}
        onTogglePlay={togglePlaying}
        onSimulateConflict={() =>
          triggerSlotRequest('plot-3', '16:30', 'request')
        }
        onResetDemo={resetDemoSeed}
        onSelectTab={setActiveTab}
      />
    )
  }

  const renderPhoneFrame = () => (
    <PhoneFrameWrapper
      cluster={villageState?.cluster}
      mode={mode}
      lang={lang}
      activeTab={activeTab}
      isOffline={isOffline}
      showIntro={!farmerIntroDone && roleDesktopView === 'farmer'}
      onIntroComplete={handleIntroComplete}
      onSelectTab={setActiveTab}
      onToggleLanguage={handleToggleLanguage}
    >
      {renderFarmerPhoneBody()}
    </PhoneFrameWrapper>
  )

  if (!session) {
    return (
      <LoginPage
        lang={lang}
        onToggleLanguage={handleToggleLanguage}
        onLoginSuccess={handleLoginSuccess}
      />
    )
  }

  return (
    <>
      <div className="no-print flex min-h-screen flex-col overflow-x-clip bg-[#FAF7F0] text-[#242926]">
      <TopControlBar
        cluster={villageState?.cluster}
        mode={mode}
        lang={lang}
        session={session}
        isOffline={isOffline}
        onToggleFrost={handleToggleFrost}
        onTogglePostFrost={handleTogglePostFrost}
        onToggleLanguage={handleToggleLanguage}
        onLogout={handleLogout}
      />

      <PwaStatusBar lang={lang} isOfflineFallback={isOffline} />

      {(loading || mutating) && (
        <div
          role="status"
          className="no-print border-b border-[#3B5B78]/25 bg-[#E8EFF5] px-3 py-1.5 sm:px-5"
        >
          <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-2 text-xs font-bold text-[#3B5B78]">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#3B5B78]" />
              <span>
                {IS_LIVE_AWS
                  ? `${STRINGS.en.pwa.strandsLoading} / ${STRINGS.hi.pwa.strandsLoading}`
                  : t.pwa.strandsLoading}
              </span>
            </span>
          </div>
          <div className="mt-1 h-0.5 w-full overflow-hidden rounded bg-[#F2ECE1]">
            <div className="h-full w-1/3 animate-pulse bg-gradient-to-r from-[#3B5B78] via-[#3E8E55] to-[#E8B931]" />
          </div>
        </div>
      )}

      <NavigationShell
        activeTab={activeTab}
        desktopView={roleDesktopView}
        lang={lang}
        onSelectTab={setActiveTab}
      >
        <div
          className={`mx-auto w-full max-w-[1520px] ${
            roleDesktopView === 'farmer'
              ? 'p-2 sm:p-4 lg:px-5 lg:py-2'
              : 'p-3 sm:p-5 lg:p-5'
          }`}
        >
          {/* Mobile & Tablet (< 1024px): Coordinator on tablet or Farmer Phone */}
          <div className="@container lg:hidden">
            {session.role === 'coordinator'
              ? renderCoordinator(true)
              : renderFarmerPhoneBody()}
          </div>

          {/* Desktop (>= 1024px): Strictly role-based Coordinator OR Farmer Phone */}
          <div className="hidden lg:block">
            {roleDesktopView === 'coordinator' && renderCoordinator(false)}

            {roleDesktopView === 'farmer' && (
              <div className="flex items-center justify-center">
                <div className="shrink-0">{renderPhoneFrame()}</div>
              </div>
            )}
          </div>
        </div>
      </NavigationShell>

      {/* Subtle Desktop Footer Status Pill */}
      <footer className="no-print hidden border-t border-[#6E7B73]/20 bg-[#F2ECE1] px-6 py-2 text-[11px] text-[#6E7B73] lg:flex lg:items-center lg:justify-between">
        <span className="font-semibold text-[#242926]">
          Annapurna — अन्नपूर्णा • {villageState?.cluster.district ?? 'Bharatpur, Rajasthan'}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-bold ${
            IS_LIVE_AWS
              ? 'border-[#3E8E55]/50 bg-[#E5F2E8] text-[#2A643B]'
              : 'border-[#6E7B73]/30 bg-[#FAF7F0] text-[#242926]'
          }`}
        >
          {IS_LIVE_AWS ? (
            <Zap className="h-3 w-3 text-[#3E8E55]" />
          ) : (
            <FlaskConical className="h-3 w-3 text-[#C8643B]" />
          )}
          <span>{IS_LIVE_AWS ? t.pwa.liveAwsBadge : t.pwa.localMockBadge}</span>
        </span>
      </footer>
      </div>

      {/* Mobile & Tablet (< 1024px) first-load / reload Farmer Intro Splash */}
      {isMobileViewport && session.role === 'farmer' && !farmerIntroDone && (
        <FarmerIntroSplash
          lang={lang}
          onComplete={handleIntroComplete}
          className="no-print fixed inset-0 z-50 lg:hidden"
        />
      )}

      {/* Print-only 1-page A4 PMFBY Evidence Dossier */}
      <PmfbyPrintPacket
        cluster={villageState?.cluster}
        selectedPlot={selectedPlot}
        weatherSummary={villageState?.weather_summary}
        postFrost={villageState?.post_frost}
        evidenceRecords={evidenceRecords}
      />
    </>
  )
}

export default App
