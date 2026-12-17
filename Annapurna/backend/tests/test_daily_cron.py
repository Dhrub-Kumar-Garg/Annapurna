"""Tests for EventBridge daily 14:00 IST cron Lambda handler using moto."""

from __future__ import annotations

import json
from typing import Any

import boto3
import pytest
from moto import mock_aws

import agent.palaguard_agent as pa
import handlers.daily_cron as daily_cron
from common.db import PalaGuardRepository
from engines.open_meteo import TIMELINE_HOURS


def _create_tables(ddb_client: Any) -> None:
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
def cron_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_SESSION_TOKEN", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "ap-south-1")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")
    monkeypatch.setenv("ENABLE_BEDROCK", "false")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "false")
    monkeypatch.setenv("CLUSTERS_TABLE", "PalaGuardClusters")
    monkeypatch.setenv("PLOTS_TABLE", "PalaGuardPlots")
    monkeypatch.setenv("SLOTS_TABLE", "PalaGuardSlots")
    monkeypatch.setenv("EVIDENCE_TABLE", "PalaGuardEvidence")
    monkeypatch.setattr(daily_cron, "_warm_repo", None)

    def fake_dem(plots):
        return {
            (p["id"] if isinstance(p, dict) else p.id): {
                "elevation_m": float(p["elevation_m"] if isinstance(p, dict) else p.elevation_m),
                "raw_tpi_m": -0.05,
            }
            for p in plots
        }

    def fake_live_forecast(lat: float, lon: float) -> dict[str, Any]:
        del lat, lon
        return {
            "timeline_hours": list(TIMELINE_HOURS),
            "temperature_2m": [
                17.5, 15.8, 13.7, 12.0, 10.6, 9.7,
                8.9, 8.2, 7.6, 7.1, 6.7, 6.3,
                6.0, 5.8, 5.7, 5.9, 6.4, 7.6,
            ],
            "dew_point_2m": [4.0] * 18,
            "cloud_cover_low": [12.0] * 18,
            "cloud_cover": [14.0] * 18,
            "wind_speed_10m": [4.0] * 18,
            "soil_temperature_0cm": [5.0] * 18,
            "soil_moisture_0_to_1cm": [0.16] * 18,
            "source": "open-meteo-live",
        }

    monkeypatch.setattr(pa, "fetch_plot_elevation_tpi", fake_dem)
    monkeypatch.setattr(pa, "fetch_hourly_forecast", fake_live_forecast)


def test_daily_cron_default_eventbridge_empty_payload(
    cron_env: None,
    caplog: pytest.LogCaptureFixture,
) -> None:
    with mock_aws():
        _create_tables(boto3.client("dynamodb", region_name="ap-south-1"))

        with caplog.at_level("INFO", logger="handlers.daily_cron"):
            result = daily_cron.lambda_handler({}, None)

        assert result["event"] == "daily_frost_evaluation_complete"
        assert result["cluster_id"] == "bharatpur-01"
        assert result["mode"] == "live"
        assert result["evaluated_at"]
        assert (
            result["red_plots_count"]
            + result["amber_plots_count"]
            + result["green_plots_count"]
            == 8
        )
        assert result["standard_app_temp_c"] == 5.7
        assert result["slots_scheduled"] == 8
        assert result["agent_tools_executed"] == [
            "score_village_frost_pockets",
            "allocate_borewell_slots",
            "generate_agromet_guardrails",
            "trigger_post_frost_protocol",
        ]

        # Verify structured JSON CloudWatch log line emitted
        cron_logs = [
            json.loads(rec.message)
            for rec in caplog.records
            if rec.name == "handlers.daily_cron"
        ]
        assert len(cron_logs) == 1
        assert cron_logs[0] == result

        # Verify DynamoDB persistence
        cluster_doc, _ = PalaGuardRepository().ensure_seeded("bharatpur-01")
        assert cluster_doc["mode"] == "live"
        assert cluster_doc["evaluated_at"] == result["evaluated_at"]
        assert cluster_doc["weather_summary"]["standard_app_temp_c"] == 5.7


def test_daily_cron_simulate_frost_and_detail_envelope(cron_env: None) -> None:
    with mock_aws():
        _create_tables(boto3.client("dynamodb", region_name="ap-south-1"))

        result = daily_cron.lambda_handler(
            {"cluster_id": "bharatpur-01", "mode": "simulate_frost"},
            None,
        )
        assert result["mode"] == "simulate_frost"
        assert result["red_plots_count"] == 3
        assert result["amber_plots_count"] == 3
        assert result["green_plots_count"] == 2
        assert result["lowest_canopy_c"] == -0.7
        assert result["standard_app_temp_c"] == 4.0
        assert result["slots_scheduled"] == 8

        cluster_doc, plots = PalaGuardRepository().ensure_seeded("bharatpur-01")
        assert cluster_doc["mode"] == "simulate_frost"
        assert cluster_doc["weather_summary"]["lowest_canopy_c"] == -0.7
        assert plots[0]["min_canopy_c"] == -0.7

        # EventBridge detail envelope also works
        env_result = daily_cron.lambda_handler(
            {"detail": {"cluster_id": "bharatpur-01", "mode": "post_frost"}},
            None,
        )
        assert env_result["mode"] == "post_frost"

        with pytest.raises(ValueError, match="Invalid mode"):
            daily_cron.lambda_handler({"mode": "bad_mode"}, None)
