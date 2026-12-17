"""Tests for common.db PalaGuardRepository against moto DynamoDB and in-memory mode."""

from __future__ import annotations

from decimal import Decimal

import boto3
import pytest
from moto import mock_aws

from common.db import PalaGuardRepository, decimals_to_floats, floats_to_decimals
from common.models import (
    ClusterInfo,
    EvidenceRecord,
    PlotState,
    PumpSlot,
    WeatherSummary,
)
from common.seed_data import get_default_plots
from engines.borewell_scheduler import build_initial_schedule
from engines.frost_scorer import score_village_frost
from engines.open_meteo import get_simulated_frost_forecast


def _create_tables(ddb_client) -> None:
    ddb_client.create_table(
        TableName="PalaGuardClusters",
        KeySchema=[{"AttributeName": "cluster_id", "KeyType": "HASH"}],
        AttributeDefinitions=[{"AttributeName": "cluster_id", "AttributeType": "S"}],
        BillingMode="PAY_PER_REQUEST",
    )
    ddb_client.create_table(
        TableName="PalaGuardPlots",
        KeySchema=[
            {"AttributeName": "cluster_id", "KeyType": "HASH"},
            {"AttributeName": "plot_id", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": "cluster_id", "AttributeType": "S"},
            {"AttributeName": "plot_id", "AttributeType": "S"},
        ],
        BillingMode="PAY_PER_REQUEST",
    )
    ddb_client.create_table(
        TableName="PalaGuardSlots",
        KeySchema=[
            {"AttributeName": "cluster_id", "KeyType": "HASH"},
            {"AttributeName": "slot_key", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": "cluster_id", "AttributeType": "S"},
            {"AttributeName": "slot_key", "AttributeType": "S"},
        ],
        BillingMode="PAY_PER_REQUEST",
    )
    ddb_client.create_table(
        TableName="PalaGuardEvidence",
        KeySchema=[{"AttributeName": "evidence_id", "KeyType": "HASH"}],
        AttributeDefinitions=[{"AttributeName": "evidence_id", "AttributeType": "S"}],
        BillingMode="PAY_PER_REQUEST",
    )


@pytest.fixture
def ddb_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_SESSION_TOKEN", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "ap-south-1")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "false")
    monkeypatch.setenv("CLUSTERS_TABLE", "PalaGuardClusters")
    monkeypatch.setenv("PLOTS_TABLE", "PalaGuardPlots")
    monkeypatch.setenv("SLOTS_TABLE", "PalaGuardSlots")
    monkeypatch.setenv("EVIDENCE_TABLE", "PalaGuardEvidence")


def test_decimal_float_roundtrip_helpers() -> None:
    sample = {
        "flag": True,
        "count": 2,
        "tpi_m": -2.4,
        "lat": 27.2144,
        "lon": 77.5028,
        "nested": [{"score": 119.0, "centroid": [300, 320]}],
    }
    as_dec = floats_to_decimals(sample)
    assert as_dec["flag"] is True
    assert isinstance(as_dec["tpi_m"], Decimal)
    assert as_dec["tpi_m"] == Decimal("-2.4")

    restored = decimals_to_floats(as_dec)
    assert restored["flag"] is True
    assert isinstance(restored["count"], int)
    assert restored["tpi_m"] == -2.4
    assert restored["lat"] == 27.2144
    assert restored["lon"] == 77.5028
    assert restored["nested"][0]["centroid"] == [300, 320]


def test_moto_auto_seed_elevations_and_float_decimal_roundtrip(ddb_env: None) -> None:
    with mock_aws():
        client = boto3.client("dynamodb", region_name="ap-south-1")
        _create_tables(client)

        repo = PalaGuardRepository()
        cluster, plots = repo.ensure_seeded("bharatpur-01")

        assert cluster["id"] == "bharatpur-01"
        assert len(plots) == 8
        assert plots[0]["id"] == "plot-1"
        assert plots[0]["tpi_m"] == -2.4
        assert plots[0]["lat"] == 27.2144
        assert plots[0]["lon"] == 77.5028

        # Confirm Pydantic models validate cleanly from returned dicts
        ClusterInfo.model_validate(cluster)
        for p in plots:
            PlotState.model_validate(p)

        # Cache Copernicus DEM elevations and confirm persistence
        repo.update_plot_elevations(
            "bharatpur-01",
            {
                "plot-1": {"elevation_m": 174.12, "raw_tpi_m": -0.09},
                "plot-8": {"elevation_m": 178.45, "raw_tpi_m": 0.41},
            },
        )
        _, reloaded_plots = repo.ensure_seeded("bharatpur-01")
        by_id = {p["id"]: p for p in reloaded_plots}
        assert by_id["plot-1"]["elevation_m"] == 174.12
        assert by_id["plot-1"]["raw_tpi_m"] == -0.09
        assert by_id["plot-8"]["elevation_m"] == 178.45
        assert by_id["plot-8"]["raw_tpi_m"] == 0.41

        with pytest.raises(ValueError, match="Unknown cluster_id"):
            repo.ensure_seeded("nonexistent-cluster")


def test_moto_slots_evaluation_evidence_and_reset(ddb_env: None) -> None:
    with mock_aws():
        client = boto3.client("dynamodb", region_name="ap-south-1")
        _create_tables(client)

        repo = PalaGuardRepository()
        repo.ensure_seeded("bharatpur-01")

        scored, summary = score_village_frost(
            get_default_plots(), get_simulated_frost_forecast(), mode="simulate_frost"
        )
        _, pump_slots = build_initial_schedule(scored)

        repo.save_slots("bharatpur-01", "simulate_frost", pump_slots)
        loaded_slots = repo.get_slots("bharatpur-01", "simulate_frost")
        assert len(loaded_slots) == 8
        for s in loaded_slots:
            PumpSlot.model_validate(s)
        assert repo.get_slots("bharatpur-01", "live") == []

        # Save fewer slots to ensure stale slot_keys for that mode are pruned
        repo.save_slots("bharatpur-01", "simulate_frost", pump_slots[:2])
        assert len(repo.get_slots("bharatpur-01", "simulate_frost")) == 2

        repo.save_cluster_evaluation(
            "bharatpur-01",
            mode="simulate_frost",
            evaluated_at="2026-12-16T20:55:00+05:30",
            weather_summary=summary,
        )
        updated_cluster, _ = repo.ensure_seeded("bharatpur-01")
        assert updated_cluster["mode"] == "simulate_frost"
        assert updated_cluster["evaluated_at"] == "2026-12-16T20:55:00+05:30"
        WeatherSummary.model_validate(updated_cluster["weather_summary"])

        # Evidence save & newest-first sorting
        ev_old = EvidenceRecord(
            evidence_id="ev-1",
            cluster_id="bharatpur-01",
            plot_id="plot-1",
            lat=27.2144,
            lon=77.5028,
            captured_at="2026-12-16T07:05:00+05:30",
            notes="सुबह पाले की पहली तस्वीर",
            photo_url="https://example.s3.ap-south-1.amazonaws.com/ev-1.jpg",
            pmfby_deadline_iso="2026-12-19T04:00:00+05:30",
            recorded_canopy_c=-0.7,
            recorded_station_c=4.0,
        )
        ev_new = EvidenceRecord(
            evidence_id="ev-2",
            cluster_id="bharatpur-01",
            plot_id="plot-2",
            lat=27.2142,
            lon=77.5014,
            captured_at="2026-12-16T08:15:00+05:30",
            notes="आलू के पत्तों पर असर",
            photo_url="https://example.s3.ap-south-1.amazonaws.com/ev-2.jpg",
            pmfby_deadline_iso="2026-12-19T04:00:00+05:30",
            recorded_canopy_c=-0.5,
            recorded_station_c=4.0,
        )
        repo.save_evidence(ev_old)
        repo.save_evidence(ev_new)

        evidence_list = repo.list_evidence("bharatpur-01")
        assert [item["evidence_id"] for item in evidence_list] == ["ev-2", "ev-1"]
        for item in evidence_list:
            EvidenceRecord.model_validate(item)

        # Reset clears cached slots and restores seed plots
        reset_cluster, reset_plots = repo.reset_and_seed("bharatpur-01")
        assert reset_cluster["mode"] == "live"
        assert len(reset_plots) == 8
        assert repo.get_slots("bharatpur-01", "simulate_frost") == []


def test_local_in_memory_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LOCAL_IN_MEMORY", "true")
    repo = PalaGuardRepository()
    assert repo.local_in_memory is True

    cluster, plots = repo.ensure_seeded("bharatpur-01")
    assert cluster["id"] == "bharatpur-01"
    assert len(plots) == 8

    repo.update_plot_elevations("bharatpur-01", {"plot-1": {"elevation_m": 175.5, "raw_tpi_m": -0.12}})
    _, updated_plots = repo.ensure_seeded("bharatpur-01")
    assert updated_plots[0]["elevation_m"] == 175.5
    assert updated_plots[0]["raw_tpi_m"] == -0.12

    scored, summary = score_village_frost(
        get_default_plots(), get_simulated_frost_forecast(), mode="simulate_frost"
    )
    _, slots = build_initial_schedule(scored)
    repo.save_slots("bharatpur-01", "simulate_frost", slots)
    assert len(repo.get_slots("bharatpur-01", "simulate_frost")) == 8

    repo.save_cluster_evaluation("bharatpur-01", "simulate_frost", "2026-12-16T21:00:00+05:30", summary)
    c2, _ = repo.ensure_seeded("bharatpur-01")
    assert c2["mode"] == "simulate_frost"

    repo.save_evidence(
        {
            "evidence_id": "ev-mem-1",
            "cluster_id": "bharatpur-01",
            "plot_id": "plot-1",
            "lat": 27.2144,
            "lon": 77.5028,
            "captured_at": "2026-12-16T07:30:00+05:30",
            "notes": "लोकल टेस्ट साक्ष्य",
            "photo_url": "https://example.local/ev-mem-1.jpg",
            "pmfby_deadline_iso": "2026-12-19T04:00:00+05:30",
            "recorded_canopy_c": -0.7,
            "recorded_station_c": 4.0,
        }
    )
    assert len(repo.list_evidence("bharatpur-01")) == 1

    repo.reset_and_seed("bharatpur-01")
    assert repo.get_slots("bharatpur-01", "simulate_frost") == []
