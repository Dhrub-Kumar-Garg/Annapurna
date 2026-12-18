import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_CLUSTER_ID,
  fetchVillageState,
  listDamageEvidence,
  requestBorewellSlot,
  seedVillage,
  submitDamageEvidence,
} from '../api/client'
import type {
  AppMode,
  EvidenceRecord,
  EvidenceRequestBody,
  EvidenceResponse,
  Lang,
  PlotState,
  VillageState,
} from '../types/api'

export type NavTab = 'tonight' | 'water' | 'damage' | 'community'
export type DesktopView = 'coordinator' | 'farmer'

export type SubmitEvidenceInput = Omit<EvidenceRequestBody, 'cluster_id'> & {
  cluster_id?: string
}

function getInitialMode(): AppMode {
  if (typeof window === 'undefined') return 'live'
  const params = new URLSearchParams(window.location.search)
  return params.get('demo') === '1' ? 'simulate_frost' : 'live'
}

function getInitialOnlineStatus(): boolean {
  if (typeof navigator === 'undefined') return true
  return navigator.onLine
}

export interface UseVillageStateReturn {
  clusterId: string
  mode: AppMode
  lang: Lang
  selectedPlotId: string
  selectedPlot: PlotState | null
  activeTab: NavTab
  desktopView: DesktopView
  scrubberIndex: number
  isPlaying: boolean
  loading: boolean
  mutating: boolean
  isOffline: boolean
  villageState: VillageState | null
  evidenceRecords: EvidenceRecord[]
  setActiveTab: (tab: NavTab) => void
  setDesktopView: (view: DesktopView) => void
  setScrubberIndex: (index: number) => void
  setIsPlaying: (playing: boolean) => void
  togglePlaying: () => void
  toggleFrostSimulation: () => void
  togglePostFrost: () => void
  toggleLanguage: () => void
  selectPlot: (plotId: string) => void
  triggerSlotRequest: (
    plotId: string,
    requestedStart: string,
    action?: 'request' | 'cancel',
  ) => Promise<void>
  resetDemoSeed: () => Promise<void>
  submitEvidence: (input: SubmitEvidenceInput) => Promise<EvidenceResponse>
  refreshState: () => Promise<void>
}

export function useVillageState(
  clusterId: string = DEFAULT_CLUSTER_ID,
): UseVillageStateReturn {
  const [mode, setMode] = useState<AppMode>(getInitialMode)
  const [lang, setLang] = useState<Lang>('en')
  const [selectedPlotId, setSelectedPlotId] = useState<string>('plot-1')
  const [activeTab, setActiveTab] = useState<NavTab>('tonight')
  const [desktopView, setDesktopView] = useState<DesktopView>('coordinator')
  const [scrubberIndex, setScrubberIndexState] = useState<number>(10)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [mutating, setMutating] = useState<boolean>(false)
  const [networkOnline, setNetworkOnline] = useState<boolean>(
    getInitialOnlineStatus,
  )
  const [fallbackOffline, setFallbackOffline] = useState<boolean>(false)
  const [villageState, setVillageState] = useState<VillageState | null>(null)
  const [evidenceRecords, setEvidenceRecords] = useState<EvidenceRecord[]>([])

  const lastNonPostModeRef = useRef<AppMode>(
    mode === 'post_frost' ? 'simulate_frost' : mode,
  )
  const selectedPlotIdRef = useRef<string>(selectedPlotId)
  useEffect(() => {
    selectedPlotIdRef.current = selectedPlotId
  }, [selectedPlotId])
  const fetchSeqRef = useRef<number>(0)
  const hasInitializedScrubberRef = useRef<boolean>(false)

  // Track browser connectivity changes
  useEffect(() => {
    const handleOnline = () => setNetworkOnline(true)
    const handleOffline = () => setNetworkOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const loadState = useCallback(
    async (
      targetMode: AppMode,
      targetLang: Lang,
      targetPlotId: string,
    ): Promise<void> => {
      const seq = ++fetchSeqRef.current
      setLoading(true)
      try {
        const result = await fetchVillageState(
          clusterId,
          targetMode,
          targetLang,
          targetPlotId,
        )
        if (seq !== fetchSeqRef.current) return
        setVillageState(result)
        setFallbackOffline(Boolean(result.isOfflineFallback))
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoading(false)
        }
      }
    },
    [clusterId],
  )

  useEffect(() => {
    const seq = ++fetchSeqRef.current
    void fetchVillageState(clusterId, mode, lang, selectedPlotId)
      .then((result) => {
        if (seq !== fetchSeqRef.current) return
        setVillageState(result)
        setFallbackOffline(Boolean(result.isOfflineFallback))
        if (!hasInitializedScrubberRef.current) {
          hasInitializedScrubberRef.current = true
          const peakIdx = result.timeline_hours.indexOf('04:00')
          if (peakIdx >= 0) {
            setScrubberIndexState(peakIdx)
          }
        }
      })
      .finally(() => {
        if (seq === fetchSeqRef.current) {
          setLoading(false)
        }
      })
  }, [clusterId, mode, lang, selectedPlotId])

  useEffect(() => {
    let cancelled = false
    void listDamageEvidence(clusterId).then((res) => {
      if (!cancelled) {
        setEvidenceRecords(res.items)
      }
    })
    return () => {
      cancelled = true
    }
  }, [clusterId])

  // Animate scrubber index across the 18-hour timeline every 450 ms when playing
  const timelineLength = villageState?.timeline_hours.length ?? 18
  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      setScrubberIndexState((prev) => (prev + 1) % timelineLength)
    }, 450)
    return () => window.clearInterval(timer)
  }, [isPlaying, timelineLength])

  const setScrubberIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(timelineLength - 1, index))
      setScrubberIndexState(clamped)
    },
    [timelineLength],
  )

  const togglePlaying = useCallback(() => {
    setIsPlaying((prev) => !prev)
  }, [])

  const toggleFrostSimulation = useCallback(() => {
    setLoading(true)
    setMode((prev) => {
      const next: AppMode = prev === 'simulate_frost' ? 'live' : 'simulate_frost'
      lastNonPostModeRef.current = next
      return next
    })
  }, [])

  const togglePostFrost = useCallback(() => {
    setLoading(true)
    setMode((prev) => {
      if (prev === 'post_frost') {
        return lastNonPostModeRef.current === 'post_frost'
          ? 'simulate_frost'
          : lastNonPostModeRef.current
      }
      lastNonPostModeRef.current = prev
      return 'post_frost'
    })
  }, [])

  const toggleLanguage = useCallback(() => {
    setLoading(true)
    setLang((prev) => (prev === 'hi' ? 'en' : 'hi'))
  }, [])

  const selectPlot = useCallback((plotId: string) => {
    if (!plotId || plotId === selectedPlotIdRef.current) return
    selectedPlotIdRef.current = plotId
    setLoading(true)
    setSelectedPlotId(plotId)
  }, [])

  const triggerSlotRequest = useCallback(
    async (
      plotId: string,
      requestedStart: string,
      action: 'request' | 'cancel' = 'request',
    ) => {
      setMutating(true)
      try {
        const result = await requestBorewellSlot(clusterId, {
          plot_id: plotId,
          requested_start: requestedStart,
          action,
          mode,
          lang,
        })
        setVillageState(result)
        setFallbackOffline(Boolean(result.isOfflineFallback))
      } finally {
        setMutating(false)
      }
    },
    [clusterId, mode, lang],
  )

  const resetDemoSeed = useCallback(async () => {
    setMutating(true)
    try {
      await seedVillage(clusterId)
      const fresh = await fetchVillageState(
        clusterId,
        mode,
        lang,
        selectedPlotId,
      )
      setVillageState(fresh)
      setFallbackOffline(Boolean(fresh.isOfflineFallback))
    } finally {
      setMutating(false)
    }
  }, [clusterId, mode, lang, selectedPlotId])

  const submitEvidence = useCallback(
    async (input: SubmitEvidenceInput): Promise<EvidenceResponse> => {
      setMutating(true)
      try {
        const payload: EvidenceRequestBody = {
          ...input,
          cluster_id: input.cluster_id ?? clusterId,
        }
        const response = await submitDamageEvidence(payload)
        if (response.saved) {
          const listRes = await listDamageEvidence(payload.cluster_id)
          if (listRes.items.length > 0) {
            setEvidenceRecords(listRes.items)
          } else {
            setEvidenceRecords((prev) => [
              {
                evidence_id: response.evidence_id,
                cluster_id: payload.cluster_id,
                plot_id: payload.plot_id,
                lat: payload.lat,
                lon: payload.lon,
                captured_at: payload.captured_at,
                notes: payload.notes,
                photo_url: response.photo_url,
                pmfby_deadline_iso: response.pmfby_deadline_iso,
                recorded_canopy_c: response.recorded_canopy_c,
                recorded_station_c: response.recorded_station_c,
              },
              ...prev,
            ])
          }
        }
        return response
      } finally {
        setMutating(false)
      }
    },
    [clusterId],
  )

  const refreshState = useCallback(async () => {
    await loadState(mode, lang, selectedPlotId)
  }, [loadState, mode, lang, selectedPlotId])

  const selectedPlot =
    villageState?.plots.find((plot) => plot.id === selectedPlotId) ??
    villageState?.plots[0] ??
    null

  return {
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
    isOffline: !networkOnline || fallbackOffline,
    villageState,
    evidenceRecords,
    setActiveTab,
    setDesktopView,
    setScrubberIndex,
    setIsPlaying,
    togglePlaying,
    toggleFrostSimulation,
    togglePostFrost,
    toggleLanguage,
    selectPlot,
    triggerSlotRequest,
    resetDemoSeed,
    submitEvidence,
    refreshState,
  }
}
