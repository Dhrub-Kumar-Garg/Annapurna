export type AppMode = 'live' | 'simulate_frost' | 'post_frost'

export type Lang = 'hi' | 'en'

export type RiskLevel = 'RED' | 'AMBER' | 'GREEN'

export type SlotStatus = 'CONFIRMED' | 'SHIFTED' | 'CANCELLED'

export type PumpId = 'pump-1' | 'pump-2'

export interface FeederWindow {
  start: string
  end: string
}

export interface ClusterInfo {
  id: string
  name_en: string
  name_hi: string
  district: string
  feeder_window: FeederWindow
  max_concurrent_pumps: number
  mode: AppMode
  evaluated_at: string
}

export interface WeatherSummary {
  standard_app_temp_c: number
  standard_app_label_en: string
  standard_app_label_hi: string
  lowest_canopy_c: number
  cloud_cover_low_pct: number
  wind_speed_10m_kmh: number
  dew_point_2m_c: number
  soil_temp_0cm_c: number
  soil_moisture_0_to_1cm: number
  source: string
}

export interface AssignedSlot {
  slot_id: string
  pump_id: PumpId
  start: string
  end: string
  duration_min: number
  status: SlotStatus
  note_en: string
  note_hi: string
}

export interface PlotState {
  id: string
  farmer_name_en: string
  farmer_name_hi: string
  crop: string
  crop_label_en: string
  crop_label_hi: string
  sensitivity_weight: number
  lat: number
  lon: number
  elevation_m: number
  tpi_m: number
  soil_moisture: number
  min_canopy_c: number
  risk_level: RiskLevel
  priority_score: number
  hourly_canopy_c: number[]
  svg_polygon: string
  svg_centroid: [number, number]
  assigned_slot: AssignedSlot | null
}

export interface PumpSlot {
  slot_id: string
  plot_id: string
  farmer_name_en: string
  farmer_name_hi: string
  crop: string
  pump_id: PumpId
  start: string
  end: string
  duration_min: number
  status: SlotStatus
  priority_score: number
  note_en: string
  note_hi: string
}

export interface BilingualText {
  hi: string
  en: string
}

export interface AgrometAdvisory {
  plot_id: string
  headline_hi: string
  headline_en: string
  do_list: BilingualText[]
  dont_list: BilingualText[]
  spray_guidance: BilingualText
}

export interface AgentTraceStep {
  step: number
  tool: string
  summary_en: string
  summary_hi: string
  duration_ms: number
}

export interface ScoutingAlert {
  crop: string
  pest_en: string
  pest_hi: string
  action_en: string
  action_hi: string
}

export interface PostFrostState {
  active: boolean
  frost_event_iso: string
  days_since_frost: number
  prune_lock_days_remaining: number
  pmfby_hours_remaining: number
  helpline_primary: string
  helpline_secondary: string
  scouting_alerts: ScoutingAlert[]
  peril_notice_hi: string
  peril_notice_en: string
}

export interface VillageState {
  cluster: ClusterInfo
  weather_summary: WeatherSummary
  timeline_hours: string[]
  plots: PlotState[]
  pump_slots: PumpSlot[]
  agromet_advisory: AgrometAdvisory
  agent_trace: AgentTraceStep[]
  post_frost: PostFrostState
}

export interface VillageStateResult extends VillageState {
  isOfflineFallback?: boolean
}

export interface SlotRequestBody {
  plot_id: string
  requested_start: string
  action: 'request' | 'cancel'
  mode: AppMode
  lang: Lang
}

export interface TtsRequestBody {
  text: string
  lang: Lang
}

export interface TtsResponse {
  audio_url: string | null
  voice: string
  engine: string
  cached: boolean
  provider?: 'aws_polly' | 'web_speech_fallback'
}

export interface EvidenceRequestBody {
  cluster_id: string
  plot_id: string
  lat: number
  lon: number
  captured_at: string
  notes: string
  image_base64: string
}

export interface EvidenceRecord {
  evidence_id: string
  cluster_id: string
  plot_id: string
  lat: number
  lon: number
  captured_at: string
  notes: string
  photo_url: string
  pmfby_deadline_iso: string
  recorded_canopy_c: number
  recorded_station_c: number
  storage?: 'local_mock' | 's3'
}

export interface EvidenceResponse {
  evidence_id: string
  photo_url: string
  pmfby_deadline_iso: string
  recorded_canopy_c: number
  recorded_station_c: number
  saved: boolean
}

export interface EvidenceListResponse {
  items: EvidenceRecord[]
}
