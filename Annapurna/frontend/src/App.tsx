import { useCallback, useRef } from 'react'
import { FlaskConical, Loader2, Sunrise, Zap } from 'lucide-react'
import { IS_LIVE_AWS } from './api/client'
import { BeforeAfterBanner } from './components/BeforeAfterBanner'
import { CoordinatorDashboard } from './components/CoordinatorDashboard'
import { DamagePmfbyTab } from './components/DamagePmfbyTab'
import { FarmerTonightTab } from './components/FarmerTonightTab'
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
    desktopView,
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
        <div className="h-24 rounded-2xl border border-slate-800 bg-slate-900/90" />
        <div className="h-24 rounded-2xl border border-slate-800 bg-slate-900/90" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        <div className="h-16 w-32 shrink-0 rounded-2xl bg-slate-900/90" />
        <div className="h-16 w-32 shrink-0 rounded-2xl bg-slate-900/90" />
        <div className="h-16 w-32 shrink-0 rounded-2xl bg-slate-900/90" />
      </div>
      <div className="h-56 rounded-2xl border border-slate-800 bg-slate-900/90" />
      <div className="h-32 rounded-2xl border border-slate-800 bg-slate-900/90" />
    </div>
  )

  const renderCoordinatorSkeleton = () => (
    <div
      aria-busy="true"
      aria-label="Loading village coordinator dashboard"
      className="w-full min-w-0 animate-pulse space-y-4"
    >
      <div className="h-24 rounded-2xl border border-slate-800 bg-slate-900/90" />
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 h-[420px] rounded-2xl border border-slate-800 bg-slate-900/90" />
        <div className="col-span-5 space-y-4">
          <div className="h-56 rounded-2xl border border-slate-800 bg-slate-900/90" />
          <div className="h-48 rounded-2xl border border-slate-800 bg-slate-900/90" />
        </div>
      </div>
    </div>
  )

  const renderFarmerPhoneBody = () => {
    if (!villageState) {
      return loading ? (
        renderFarmerSkeleton()
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center text-sm text-slate-400">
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

    return (
      <div className="w-full min-w-0 space-y-3.5 sm:space-y-4">
        <BeforeAfterBanner
          weatherSummary={villageState.weather_summary}
          selectedPlot={selectedPlot}
          mode={mode}
          lang={lang}
        />

        {mode === 'post_frost' && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-950/60 p-3.5 text-amber-100">
            <div className="flex items-start gap-2.5">
              <Sunrise className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold">
                  {t.banners.postFrostTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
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
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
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
      onSelectTab={setActiveTab}
      onToggleLanguage={handleToggleLanguage}
    >
      {renderFarmerPhoneBody()}
    </PhoneFrameWrapper>
  )

  return (
    <>
      <div className="no-print flex min-h-screen flex-col overflow-x-clip bg-slate-950 text-slate-100">
      <TopControlBar
        cluster={villageState?.cluster}
        mode={mode}
        lang={lang}
        desktopView={desktopView}
        isOffline={isOffline}
        onToggleFrost={handleToggleFrost}
        onTogglePostFrost={handleTogglePostFrost}
        onToggleLanguage={handleToggleLanguage}
        onSelectDesktopView={setDesktopView}
      />

      <PwaStatusBar lang={lang} isOfflineFallback={isOffline} />

      {(loading || mutating) && (
        <div
          role="status"
          className="no-print border-b border-cyan-500/20 bg-slate-950/95 px-3 py-1.5 sm:px-5"
        >
          <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-2 text-xs font-bold text-cyan-200">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-cyan-400" />
              <span>
                {IS_LIVE_AWS
                  ? `${STRINGS.hi.pwa.strandsLoading} / ${STRINGS.en.pwa.strandsLoading}`
                  : t.pwa.strandsLoading}
              </span>
            </span>
          </div>
          <div className="mt-1 h-0.5 w-full overflow-hidden rounded bg-slate-900">
            <div className="h-full w-1/3 animate-pulse bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400" />
          </div>
        </div>
      )}

      <NavigationShell
        activeTab={activeTab}
        lang={lang}
        onSelectTab={setActiveTab}
      >
        <div className="mx-auto w-full max-w-[1520px] p-3 sm:p-5 lg:p-5">
          {/* Mobile & Tablet (< 1024px): native full-bleed Farmer PWA (never phone-in-phone) */}
          <div className="lg:hidden">{renderFarmerPhoneBody()}</div>

          {/* Desktop (>= 1024px): Coordinator | Farmer Phone | Split Demo */}
          <div className="hidden lg:block">
            {desktopView === 'coordinator' && renderCoordinator(false)}

            {desktopView === 'farmer' && (
              <div className="flex items-start justify-center gap-6 py-2">
                {renderPhoneFrame()}

                {/* Quick Plot Switcher Strip for Judges */}
                {villageState && (
                  <aside
                    aria-label={t.desktopShell.judgePlotsTitle}
                    className="w-72 shrink-0 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-xl"
                  >
                    <h2 className="text-sm font-extrabold text-white">
                      {t.desktopShell.judgePlotsTitle}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {t.desktopShell.judgePlotsHint}
                    </p>

                    <div className="mt-3 space-y-2">
                      {villageState.plots.map((plot) => {
                        const isSelected = plot.id === selectedPlotId
                        const riskDot =
                          plot.risk_level === 'RED'
                            ? 'bg-rose-400'
                            : plot.risk_level === 'AMBER'
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                        return (
                          <button
                            key={plot.id}
                            type="button"
                            onClick={() => handleSelectPlot(plot.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                              isSelected
                                ? 'border-cyan-400 bg-cyan-500/15 text-white'
                                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${riskDot}`}
                                />
                                <span className="truncate text-xs font-extrabold">
                                  {lang === 'hi'
                                    ? plot.farmer_name_hi
                                    : plot.farmer_name_en}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-slate-400">
                                {lang === 'hi'
                                  ? plot.crop_label_hi
                                  : plot.crop_label_en}{' '}
                                • TPI {plot.tpi_m > 0 ? `+${plot.tpi_m}` : plot.tpi_m}m
                              </div>
                            </div>
                            <span className="shrink-0 text-xs font-extrabold tabular-nums text-cyan-300">
                              {plot.min_canopy_c.toFixed(1)}°C
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </aside>
                )}
              </div>
            )}

            {desktopView === 'split' && (
              <div className="flex items-start gap-5">
                {/* Left: Fixed 360px Android Phone Frame */}
                <div className="shrink-0">{renderPhoneFrame()}</div>

                {/* Right: Live Coordinator Dashboard */}
                <div className="min-w-0 flex-1">{renderCoordinator(true)}</div>
              </div>
            )}
          </div>
        </div>
      </NavigationShell>

      {/* Subtle Desktop Footer Status Pill */}
      <footer className="no-print hidden border-t border-slate-900 bg-slate-950 px-6 py-2 text-[11px] text-slate-400 lg:flex lg:items-center lg:justify-between">
        <span>PalaGuard — पाला सुरक्षा • {villageState?.cluster.district ?? 'Bharatpur, Rajasthan'}</span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-bold ${
            IS_LIVE_AWS
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          {IS_LIVE_AWS ? (
            <Zap className="h-3 w-3 text-emerald-300" />
          ) : (
            <FlaskConical className="h-3 w-3 text-amber-300" />
          )}
          <span>{IS_LIVE_AWS ? t.pwa.liveAwsBadge : t.pwa.localMockBadge}</span>
        </span>
      </footer>
      </div>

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
