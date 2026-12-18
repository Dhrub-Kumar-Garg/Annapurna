"""Locked Pydantic v2 domain, request, and response schemas for PalaGuard."""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

_SAFE_ID_RE = re.compile(r"^[A-Za-z0-9_-]+$")

ModeLiteral = Literal["live", "simulate_frost", "post_frost"]
LangLiteral = Literal["hi", "en"]
PumpIdLiteral = Literal["pump-1", "pump-2"]
SlotStatusLiteral = Literal["CONFIRMED", "SHIFTED", "CANCELLED"]
RiskLevelLiteral = Literal["RED", "AMBER", "GREEN"]


class FeederWindow(BaseModel):
    start: str
    end: str


class ClusterInfo(BaseModel):
    id: str
    name_en: str
    name_hi: str
    district: str
    feeder_window: FeederWindow
    max_concurrent_pumps: int
    mode: ModeLiteral
    evaluated_at: str


class WeatherSummary(BaseModel):
    standard_app_temp_c: float
    standard_app_label_en: str
    standard_app_label_hi: str
    lowest_canopy_c: float
    cloud_cover_low_pct: float
    wind_speed_10m_kmh: float
    dew_point_2m_c: float
    soil_temp_0cm_c: float
    soil_moisture_0_to_1cm: float
    source: str


class AssignedSlot(BaseModel):
    slot_id: str
    pump_id: PumpIdLiteral
    start: str
    end: str
    duration_min: int
    status: SlotStatusLiteral
    note_en: str
    note_hi: str


class PlotState(BaseModel):
    id: str
    farmer_name_en: str
    farmer_name_hi: str
    crop: str
    crop_label_en: str
    crop_label_hi: str
    sensitivity_weight: float
    lat: float
    lon: float
    elevation_m: float
    tpi_m: float
    soil_moisture: float
    min_canopy_c: float
    risk_level: RiskLevelLiteral
    priority_score: float
    hourly_canopy_c: list[float] = Field(..., min_length=18, max_length=18)
    svg_polygon: str
    svg_centroid: tuple[int, int]
    assigned_slot: AssignedSlot | None = None


class PumpSlot(BaseModel):
    slot_id: str
    plot_id: str
    farmer_name_en: str
    farmer_name_hi: str
    crop: str
    pump_id: PumpIdLiteral
    start: str
    end: str
    duration_min: int
    status: SlotStatusLiteral
    priority_score: float
    note_en: str
    note_hi: str


class BilingualText(BaseModel):
    hi: str
    en: str


class AgrometAdvisory(BaseModel):
    plot_id: str
    headline_hi: str
    headline_en: str
    do_list: list[BilingualText]
    dont_list: list[BilingualText]
    spray_guidance: BilingualText


class AgentTraceStep(BaseModel):
    step: int
    tool: str
    summary_en: str
    summary_hi: str
    duration_ms: int


class ScoutingAlert(BaseModel):
    crop: str
    pest_en: str
    pest_hi: str
    action_en: str
    action_hi: str


class PostFrostState(BaseModel):
    active: bool
    frost_event_iso: str
    days_since_frost: int
    prune_lock_days_remaining: int
    pmfby_hours_remaining: int
    helpline_primary: str
    helpline_secondary: str
    scouting_alerts: list[ScoutingAlert]
    peril_notice_hi: str
    peril_notice_en: str


class VillageState(BaseModel):
    cluster: ClusterInfo
    weather_summary: WeatherSummary
    timeline_hours: list[str] = Field(..., min_length=18, max_length=18)
    plots: list[PlotState]
    pump_slots: list[PumpSlot]
    agromet_advisory: AgrometAdvisory
    agent_trace: list[AgentTraceStep]
    post_frost: PostFrostState


class SlotRequestBody(BaseModel):
    plot_id: str = Field(..., min_length=1)
    requested_start: str
    action: Literal["request", "cancel"]
    mode: ModeLiteral = "live"
    lang: LangLiteral = "hi"

    @field_validator("plot_id")
    @classmethod
    def _validate_plot_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("plot_id must not be empty")
        return stripped


class TtsRequestBody(BaseModel):
    text: str = Field(..., min_length=1)
    lang: LangLiteral = "hi"

    @field_validator("text")
    @classmethod
    def _validate_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("text must not be empty")
        if len(stripped) > 600:
            raise ValueError("text exceeds maximum length of 600 characters")
        return stripped


class TtsResponse(BaseModel):
    audio_url: str
    voice: Literal["Kajal"] = "Kajal"
    engine: Literal["neural"] = "neural"
    cached: bool


class EvidenceRequestBody(BaseModel):
    cluster_id: str = Field(..., min_length=1)
    plot_id: str = Field(..., min_length=1)
    lat: float = Field(..., ge=-90.0, le=90.0)
    lon: float = Field(..., ge=-180.0, le=180.0)
    captured_at: str = Field(..., min_length=1)
    notes: str = ""
    image_base64: str = Field(..., min_length=1)

    @field_validator("cluster_id", "plot_id")
    @classmethod
    def _validate_safe_id(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped or not _SAFE_ID_RE.match(stripped):
            raise ValueError("identifier must match ^[A-Za-z0-9_-]+$")
        return stripped

    @field_validator("captured_at", "image_base64")
    @classmethod
    def _validate_non_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("field must not be empty")
        return stripped


class EvidenceRecord(BaseModel):
    evidence_id: str
    cluster_id: str
    plot_id: str
    lat: float
    lon: float
    captured_at: str
    notes: str
    photo_url: str
    pmfby_deadline_iso: str
    recorded_canopy_c: float
    recorded_station_c: float


class EvidenceResponse(BaseModel):
    evidence_id: str
    photo_url: str
    pmfby_deadline_iso: str
    recorded_canopy_c: float
    recorded_station_c: float
    saved: bool


class EvidenceListResponse(BaseModel):
    items: list[EvidenceRecord]
