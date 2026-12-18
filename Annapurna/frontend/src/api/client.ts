import type {
  AppMode,
  EvidenceListResponse,
  EvidenceRequestBody,
  EvidenceResponse,
  Lang,
  SlotRequestBody,
  TtsRequestBody,
  TtsResponse,
  VillageState,
  VillageStateResult,
} from '../types/api'
import {
  getMockVillageState,
  listMockDamageEvidence,
  resetMockVillageState,
  resolveMockSlotConflict,
  saveMockDamageEvidence,
} from './mockData'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
export const IS_LIVE_AWS = !USE_MOCK

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
).replace(/\/+$/, '')

export const DEFAULT_CLUSTER_ID =
  import.meta.env.VITE_CLUSTER_ID || 'bharatpur-01'

export const LAST_STATE_CACHE_KEY = 'palaguard_last_state'
const FETCH_TIMEOUT_MS = 12000
const MAX_POLLY_TEXT_LEN = 580

function cacheVillageState(state: VillageState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(LAST_STATE_CACHE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota / private-browsing errors
  }
}

export function readCachedVillageState(): VillageState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(LAST_STATE_CACHE_KEY)
    if (!raw) return null
    return normalizeStateResponse(JSON.parse(raw))
  } catch {
    return null
  }
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${url}`)
    }
    return (await response.json()) as T
  } finally {
    window.clearTimeout(timeoutId)
  }
}

function normalizeStateResponse(payload: unknown): VillageState {
  let raw: unknown = payload
  if (
    raw &&
    typeof raw === 'object' &&
    'state' in raw &&
    (raw as { state?: unknown }).state
  ) {
    raw = (raw as { state: unknown }).state
  } else if (
    raw &&
    typeof raw === 'object' &&
    'village_state' in raw &&
    (raw as { village_state?: unknown }).village_state
  ) {
    raw = (raw as { village_state: unknown }).village_state
  }

  const candidate = (raw ?? {}) as Partial<VillageState>
  const fallback = getMockVillageState(DEFAULT_CLUSTER_ID, 'live')

  const advisory = candidate.agromet_advisory ?? fallback.agromet_advisory
  const postFrost = candidate.post_frost ?? fallback.post_frost

  return {
    cluster: candidate.cluster ?? fallback.cluster,
    weather_summary: candidate.weather_summary ?? fallback.weather_summary,
    timeline_hours: Array.isArray(candidate.timeline_hours)
      ? candidate.timeline_hours
      : fallback.timeline_hours,
    plots: Array.isArray(candidate.plots) ? candidate.plots : fallback.plots,
    pump_slots: Array.isArray(candidate.pump_slots)
      ? candidate.pump_slots
      : fallback.pump_slots,
    agromet_advisory: {
      plot_id: advisory?.plot_id ?? 'plot-1',
      headline_hi: advisory?.headline_hi ?? fallback.agromet_advisory.headline_hi,
      headline_en: advisory?.headline_en ?? fallback.agromet_advisory.headline_en,
      do_list: Array.isArray(advisory?.do_list) ? advisory.do_list : [],
      dont_list: Array.isArray(advisory?.dont_list) ? advisory.dont_list : [],
      spray_guidance:
        advisory?.spray_guidance ?? fallback.agromet_advisory.spray_guidance,
    },
    agent_trace: Array.isArray(candidate.agent_trace)
      ? candidate.agent_trace
      : [],
    post_frost: {
      ...fallback.post_frost,
      ...postFrost,
      scouting_alerts: Array.isArray(postFrost?.scouting_alerts)
        ? postFrost.scouting_alerts
        : [],
    },
  }
}

export async function fetchVillageState(
  clusterId: string = DEFAULT_CLUSTER_ID,
  mode: AppMode = 'simulate_frost',
  lang: Lang = 'hi',
  plotId: string = 'plot-1',
): Promise<VillageStateResult> {
  if (USE_MOCK) {
    const state = getMockVillageState(clusterId, mode, plotId)
    cacheVillageState(state)
    return { ...state, isOfflineFallback: false }
  }

  const params = new URLSearchParams({ mode, lang, plot_id: plotId })
  const url = `${API_BASE_URL}/api/village/${encodeURIComponent(clusterId)}/state?${params.toString()}`

  try {
    const raw = await fetchJson<unknown>(url)
    const state = normalizeStateResponse(raw)
    cacheVillageState(state)
    return { ...state, isOfflineFallback: false }
  } catch {
    const cached = readCachedVillageState()
    if (cached) {
      return { ...cached, isOfflineFallback: true }
    }
    const fallback = getMockVillageState(clusterId, mode, plotId)
    return { ...fallback, isOfflineFallback: true }
  }
}

export async function requestBorewellSlot(
  clusterId: string = DEFAULT_CLUSTER_ID,
  body: SlotRequestBody,
): Promise<VillageStateResult> {
  if (USE_MOCK) {
    const updated = resolveMockSlotConflict(clusterId, body)
    cacheVillageState(updated)
    return { ...updated, isOfflineFallback: false }
  }

  const url = `${API_BASE_URL}/api/village/${encodeURIComponent(clusterId)}/slots/request`

  try {
    const raw = await fetchJson<unknown>(url, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    const state = normalizeStateResponse(raw)
    cacheVillageState(state)
    return { ...state, isOfflineFallback: false }
  } catch {
    const mockResolved = resolveMockSlotConflict(clusterId, body)
    const cached = readCachedVillageState()
    if (cached) {
      const slotByPlot = new Map(
        mockResolved.pump_slots
          .filter((slot) => slot.status !== 'CANCELLED')
          .map((slot) => [slot.plot_id, slot]),
      )
      const updatedCached: VillageState = {
        ...cached,
        pump_slots: mockResolved.pump_slots,
        agent_trace: mockResolved.agent_trace,
        plots: cached.plots.map((plot) => {
          const matched = slotByPlot.get(plot.id)
          return {
            ...plot,
            assigned_slot: matched
              ? {
                  slot_id: matched.slot_id,
                  pump_id: matched.pump_id,
                  start: matched.start,
                  end: matched.end,
                  duration_min: matched.duration_min,
                  status: matched.status,
                  note_en: matched.note_en,
                  note_hi: matched.note_hi,
                }
              : null,
          }
        }),
      }
      cacheVillageState(updatedCached)
      return { ...updatedCached, isOfflineFallback: true }
    }
    cacheVillageState(mockResolved)
    return { ...mockResolved, isOfflineFallback: true }
  }
}

export async function seedVillage(
  clusterId: string = DEFAULT_CLUSTER_ID,
): Promise<VillageStateResult> {
  if (USE_MOCK) {
    const reset = resetMockVillageState(clusterId)
    cacheVillageState(reset)
    return { ...reset, isOfflineFallback: false }
  }

  const url = `${API_BASE_URL}/api/village/${encodeURIComponent(clusterId)}/seed`

  try {
    const raw = await fetchJson<unknown>(url, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    if (
      raw &&
      typeof raw === 'object' &&
      ('plots' in raw || 'state' in raw || 'village_state' in raw)
    ) {
      const state = normalizeStateResponse(raw)
      cacheVillageState(state)
      return { ...state, isOfflineFallback: false }
    }
    return await fetchVillageState(clusterId)
  } catch {
    const cached = readCachedVillageState()
    if (cached) {
      return { ...cached, isOfflineFallback: true }
    }
    const fallback = resetMockVillageState(clusterId)
    return { ...fallback, isOfflineFallback: true }
  }
}

export async function requestTts(body: TtsRequestBody): Promise<TtsResponse> {
  const safeText = body.text.trim().slice(0, MAX_POLLY_TEXT_LEN)
  if (USE_MOCK || !safeText) {
    return {
      audio_url: null,
      voice: 'Kajal',
      engine: 'neural',
      cached: false,
      provider: 'web_speech_fallback',
    }
  }

  try {
    const res = await fetchJson<TtsResponse>(`${API_BASE_URL}/api/tts`, {
      method: 'POST',
      body: JSON.stringify({ text: safeText, lang: body.lang }),
    })
    return {
      ...res,
      provider: res.audio_url ? 'aws_polly' : 'web_speech_fallback',
    }
  } catch {
    return {
      audio_url: null,
      voice: 'Kajal',
      engine: 'neural',
      cached: false,
      provider: 'web_speech_fallback',
    }
  }
}

export async function submitDamageEvidence(
  body: EvidenceRequestBody,
): Promise<EvidenceResponse> {
  if (USE_MOCK) {
    return saveMockDamageEvidence(body)
  }

  try {
    return await fetchJson<EvidenceResponse>(
      `${API_BASE_URL}/api/damage/evidence`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    )
  } catch {
    // Store locally if offline so field evidence is never lost
    return saveMockDamageEvidence(body)
  }
}

export async function listDamageEvidence(
  clusterId: string = DEFAULT_CLUSTER_ID,
): Promise<EvidenceListResponse> {
  if (USE_MOCK) {
    return listMockDamageEvidence(clusterId)
  }

  try {
    const url = `${API_BASE_URL}/api/damage/evidence/${encodeURIComponent(clusterId)}`
    const res = await fetchJson<EvidenceListResponse>(url)
    return {
      items: Array.isArray(res?.items) ? res.items : [],
    }
  } catch {
    return listMockDamageEvidence(clusterId)
  }
}
