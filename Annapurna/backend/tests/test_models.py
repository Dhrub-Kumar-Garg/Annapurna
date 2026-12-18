"""Tests for locked Pydantic v2 models in common.models."""

from __future__ import annotations

import json

import pytest
from pydantic import ValidationError

from common.models import (
    AgentTraceStep,
    AgrometAdvisory,
    AssignedSlot,
    BilingualText,
    ClusterInfo,
    EvidenceListResponse,
    EvidenceRecord,
    EvidenceRequestBody,
    EvidenceResponse,
    FeederWindow,
    PlotState,
    PostFrostState,
    PumpSlot,
    ScoutingAlert,
    SlotRequestBody,
    TtsRequestBody,
    TtsResponse,
    VillageState,
    WeatherSummary,
)


def _sample_hourly_temps() -> list[float]:
    return [
        11.2, 8.6, 6.4, 4.7, 3.3, 2.0,
        0.9, 0.1, -0.4, -0.7, -0.9, -0.6,
        0.3, 2.4, 5.8, 9.1, 12.0, 14.3,
    ]


def _sample_timeline_hours() -> list[str]:
    return [
        "18:00", "19:00", "20:00", "21:00", "22:00", "23:00",
        "00:00", "01:00", "02:00", "03:00", "04:00", "05:00",
        "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
    ]


def _sample_plot(*, with_slot: bool = True) -> PlotState:
    slot = (
        AssignedSlot(
            slot_id="slot-plot-1-0330",
            pump_id="pump-1",
            start="03:30",
            end="04:30",
            duration_min=60,
            status="CONFIRMED",
            note_en="Pre-dawn frost peak mitigation on Pump 1",
            note_hi="पंप 1 पर भोर के पाले से बचाव के लिए सिंचाई तय",
        )
        if with_slot
        else None
    )
    return PlotState(
        id="plot-1" if with_slot else "plot-2",
        farmer_name_en="Rameshwar Singh",
        farmer_name_hi="रामेश्वर सिंह",
        crop="mustard",
        crop_label_en="Mustard (Sarson)",
        crop_label_hi="सरसों",
        sensitivity_weight=1.35,
        lat=27.3182,
        lon=77.3674,
        elevation_m=173.4,
        tpi_m=-1.8,
        soil_moisture=0.16,
        min_canopy_c=-0.9,
        risk_level="RED",
        priority_score=92.4,
        hourly_canopy_c=_sample_hourly_temps(),
        svg_polygon="40,40 160,35 170,120 45,130",
        svg_centroid=(104, 81),
        assigned_slot=slot,
    )


def _sample_village_state() -> VillageState:
    plot_one = _sample_plot(with_slot=True)
    plot_two = _sample_plot(with_slot=False)
    return VillageState(
        cluster=ClusterInfo(
            id="bharatpur-01",
            name_en="Kumher Cluster, Bharatpur",
            name_hi="कुम्हेर क्लस्टर, भरतपुर",
            district="Bharatpur",
            feeder_window=FeederWindow(start="01:00", end="06:00"),
            max_concurrent_pumps=2,
            mode="simulate_frost",
            evaluated_at="2026-12-16T19:30:00+05:30",
        ),
        weather_summary=WeatherSummary(
            standard_app_temp_c=4.8,
            standard_app_label_en="Standard App (2m Shelter): 4.8°C — Safe",
            standard_app_label_hi="सामान्य मौसम ऐप (2m): 4.8°C — सुरक्षित दिखाता है",
            lowest_canopy_c=-0.9,
            cloud_cover_low_pct=6.0,
            wind_speed_10m_kmh=2.4,
            dew_point_2m_c=1.2,
            soil_temp_0cm_c=2.1,
            soil_moisture_0_to_1cm=0.19,
            source="open-meteo+physics-model",
        ),
        timeline_hours=_sample_timeline_hours(),
        plots=[plot_one, plot_two],
        pump_slots=[
            PumpSlot(
                slot_id="slot-plot-1-0330",
                plot_id="plot-1",
                farmer_name_en="Rameshwar Singh",
                farmer_name_hi="रामेश्वर सिंह",
                crop="mustard",
                pump_id="pump-1",
                start="03:30",
                end="04:30",
                duration_min=60,
                status="CONFIRMED",
                priority_score=92.4,
                note_en="Pre-dawn frost peak mitigation on Pump 1",
                note_hi="पंप 1 पर भोर के पाले से बचाव के लिए सिंचाई तय",
            )
        ],
        agromet_advisory=AgrometAdvisory(
            plot_id="plot-1",
            headline_hi="चेतावनी: सरसों की फसल पर आज रात -0.9°C पाले का खतरा",
            headline_en="Alert: -0.9°C canopy frost risk tonight on Mustard",
            do_list=[
                BilingualText(
                    hi="03:30 से 04:30 के बीच हल्की सिंचाई करें।",
                    en="Run light irrigation between 03:30 and 04:30.",
                )
            ],
            dont_list=[
                BilingualText(
                    hi="पाले के तुरंत बाद झुलसी टहनियों की कटाई-छंटाई न करें।",
                    en="Do not prune frost-singed branches immediately after frost.",
                )
            ],
            spray_guidance=BilingualText(
                hi="सुबह धूप निकलने के बाद ही छिड़काव पर निर्णय लें।",
                en="Defer foliar sprays until after morning sun warms canopy.",
            ),
        ),
        agent_trace=[
            AgentTraceStep(
                step=1,
                tool="compute_canopy_physics",
                summary_en="Computed 18h canopy cooling across cluster plots.",
                summary_hi="खेतों के 18 घंटे के कैनोपी तापमान की गणना की।",
                duration_ms=42,
            )
        ],
        post_frost=PostFrostState(
            active=False,
            frost_event_iso="2026-12-16T04:00:00+05:30",
            days_since_frost=0,
            prune_lock_days_remaining=0,
            pmfby_hours_remaining=72,
            helpline_primary="14447",
            helpline_secondary="1800-180-1551",
            scouting_alerts=[
                ScoutingAlert(
                    crop="mustard",
                    pest_en="Painted Bug & Alternaria Blight watch",
                    pest_hi="चितकबरा कीड़ा और अल्टरनेरिया झुलसा की निगरानी",
                    action_en="Inspect lower leaves 48h after thaw.",
                    action_hi="पाला छंटने के 48 घंटे बाद निचली पत्तियों की जांच करें।",
                )
            ],
            peril_notice_hi="PMFBY के तहत 72 घंटे के भीतर सूचना दर्ज करें।",
            peril_notice_en="Report frost damage under PMFBY within 72 hours.",
        ),
    )


def test_village_state_json_serialization_and_roundtrip() -> None:
    state = _sample_village_state()
    dumped = state.model_dump(mode="json")

    assert dumped["cluster"]["id"] == "bharatpur-01"
    assert dumped["cluster"]["name_hi"] == "कुम्हेर क्लस्टर, भरतपुर"
    assert dumped["plots"][0]["svg_centroid"] == [104, 81]
    assert dumped["plots"][0]["assigned_slot"]["pump_id"] == "pump-1"
    assert dumped["plots"][1]["assigned_slot"] is None
    assert len(dumped["plots"][0]["hourly_canopy_c"]) == 18

    json_text = json.dumps(dumped, ensure_ascii=False)
    restored = VillageState.model_validate_json(json_text)
    assert restored == state


def test_request_and_response_models_json_serialization() -> None:
    slot_req = SlotRequestBody(
        plot_id="plot-1",
        requested_start="03:00",
        action="request",
        mode="simulate_frost",
        lang="hi",
    )
    assert slot_req.model_dump(mode="json") == {
        "plot_id": "plot-1",
        "requested_start": "03:00",
        "action": "request",
        "mode": "simulate_frost",
        "lang": "hi",
    }

    tts_req = TtsRequestBody(text="चेतावनी: आज रात पाले का खतरा है।", lang="hi")
    tts_res = TtsResponse(
        audio_url="https://example.s3.ap-south-1.amazonaws.com/tts/abc.mp3",
        cached=False,
    )
    assert tts_req.model_dump(mode="json")["lang"] == "hi"
    assert tts_res.model_dump(mode="json") == {
        "audio_url": "https://example.s3.ap-south-1.amazonaws.com/tts/abc.mp3",
        "voice": "Kajal",
        "engine": "neural",
        "cached": False,
    }

    ev_req = EvidenceRequestBody(
        cluster_id="bharatpur-01",
        plot_id="plot-1",
        lat=27.3182,
        lon=77.3674,
        captured_at="2026-12-16T07:15:00+05:30",
        notes="सरसों की फलियों पर सफेद पाला",
        image_base64="data:image/jpeg;base64,/9j/4AAQ",
    )
    ev_rec = EvidenceRecord(
        evidence_id="ev-001",
        cluster_id="bharatpur-01",
        plot_id="plot-1",
        lat=27.3182,
        lon=77.3674,
        captured_at="2026-12-16T07:15:00+05:30",
        notes=ev_req.notes,
        photo_url="https://example.s3.ap-south-1.amazonaws.com/ev-001.jpg",
        pmfby_deadline_iso="2026-12-19T04:00:00+05:30",
        recorded_canopy_c=-0.9,
        recorded_station_c=4.8,
    )
    ev_res = EvidenceResponse(
        evidence_id="ev-001",
        photo_url=ev_rec.photo_url,
        pmfby_deadline_iso="2026-12-19T04:00:00+05:30",
        recorded_canopy_c=-0.9,
        recorded_station_c=4.8,
        saved=True,
    )
    ev_list = EvidenceListResponse(items=[ev_rec])

    assert ev_res.model_dump(mode="json")["saved"] is True
    assert len(ev_list.model_dump(mode="json")["items"]) == 1


def test_plot_hourly_canopy_requires_exact_length_18() -> None:
    plot_data = _sample_plot().model_dump(mode="json")

    too_short = dict(plot_data, hourly_canopy_c=[1.0] * 17)
    with pytest.raises(ValidationError):
        PlotState.model_validate(too_short)

    too_long = dict(plot_data, hourly_canopy_c=[1.0] * 19)
    with pytest.raises(ValidationError):
        PlotState.model_validate(too_long)


def test_invalid_literals_and_malformed_inputs_raise_validation_error() -> None:
    with pytest.raises(ValidationError):
        SlotRequestBody(
            plot_id="plot-1",
            requested_start="03:00",
            action="delete",  # type: ignore[arg-type]
            mode="live",
            lang="hi",
        )

    with pytest.raises(ValidationError):
        SlotRequestBody(
            plot_id="",
            requested_start="03:00",
            action="request",
            mode="live",
            lang="hi",
        )

    with pytest.raises(ValidationError):
        TtsRequestBody(text="", lang="hi")

    with pytest.raises(ValidationError):
        TtsRequestBody(text="Hello", lang="fr")  # type: ignore[arg-type]

    with pytest.raises(ValidationError):
        TtsResponse(audio_url="https://example.com/a.mp3", voice="Other", cached=True)  # type: ignore[arg-type]

    with pytest.raises(ValidationError):
        EvidenceRequestBody(
            cluster_id="bharatpur-01",
            plot_id="plot-1",
            lat=120.0,
            lon=77.3674,
            captured_at="2026-12-16T07:15:00+05:30",
            notes="",
            image_base64="abc",
        )

    with pytest.raises(ValidationError):
        EvidenceRequestBody(
            cluster_id="bharatpur-01",
            plot_id="plot-1",
            lat=27.3182,
            lon=-200.0,
            captured_at="2026-12-16T07:15:00+05:30",
            notes="",
            image_base64="abc",
        )

    plot_data = _sample_plot().model_dump(mode="json")
    with pytest.raises(ValidationError):
        PlotState.model_validate(dict(plot_data, risk_level="CRITICAL"))

    with pytest.raises(ValidationError):
        PlotState.model_validate(dict(plot_data, svg_centroid=[1, 2, 3]))

    village_data = _sample_village_state().model_dump(mode="json")
    village_data.pop("weather_summary")
    with pytest.raises(ValidationError):
        VillageState.model_validate(village_data)

    bad_timeline = _sample_village_state().model_dump(mode="json")
    bad_timeline["timeline_hours"] = ["14:00"] * 17
    with pytest.raises(ValidationError):
        VillageState.model_validate(bad_timeline)

    with pytest.raises(ValidationError):
        SlotRequestBody(
            plot_id="   ",
            requested_start="16:30",
            action="request",
            mode="live",
            lang="hi",
        )

    with pytest.raises(ValidationError):
        TtsRequestBody(text="   \n\t ", lang="hi")

    with pytest.raises(ValidationError):
        TtsRequestBody(text="x" * 601, lang="hi")

    with pytest.raises(ValidationError):
        EvidenceRequestBody(
            cluster_id="../escape",
            plot_id="plot-1",
            lat=27.2144,
            lon=77.5028,
            captured_at="2026-12-16T07:15:00+05:30",
            notes="",
            image_base64="abc",
        )
