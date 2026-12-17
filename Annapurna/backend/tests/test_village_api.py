"""Tests for Village API Gateway v2 Lambda handler using moto DynamoDB."""

from __future__ import annotations

import base64
import json
from typing import Any

import boto3
import pytest
from moto import mock_aws

import agent.palaguard_agent as pa
import handlers.village_api as village_api
from common.db import PalaGuardRepository
from common.models import VillageState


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


def _apigw_v2_event(
    method: str,
    raw_path: str,
    *,
    query_params: dict[str, str] | None = None,
    path_params: dict[str, str] | None = None,
    body: str | None = None,
    is_base64: bool = False,
) -> dict[str, Any]:
    event: dict[str, Any] = {
        "version": "2.0",
        "routeKey": f"{method} {raw_path}",
        "rawPath": raw_path,
        "rawQueryString": "",
        "headers": {"content-type": "application/json"},
        "requestContext": {
            "accountId": "138067046268",
            "apiId": "palaguard-test",
            "stage": "$default",
            "http": {
                "method": method,
                "path": raw_path,
                "protocol": "HTTP/1.1",
            },
        },
        "isBase64Encoded": is_base64,
    }
    if query_params is not None:
        event["queryStringParameters"] = query_params
    if path_params is not None:
        event["pathParameters"] = path_params
    if body is not None:
        event["body"] = body
    return event


def _assert_cors_headers(headers: dict[str, str]) -> None:
    assert headers["Access-Control-Allow-Origin"] == "*"
    assert "GET" in headers["Access-Control-Allow-Methods"]
    assert "POST" in headers["Access-Control-Allow-Methods"]
    assert "OPTIONS" in headers["Access-Control-Allow-Methods"]
    assert "Content-Type" in headers["Access-Control-Allow-Headers"]


@pytest.fixture
def api_env(monkeypatch: pytest.MonkeyPatch) -> None:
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
    monkeypatch.setattr(village_api, "_warm_repo", None)

    def fake_dem(plots):
        return {
            (p["id"] if isinstance(p, dict) else p.id): {
                "elevation_m": float(p["elevation_m"] if isinstance(p, dict) else p.elevation_m),
                "raw_tpi_m": -0.05,
            }
            for p in plots
        }

    monkeypatch.setattr(pa, "fetch_plot_elevation_tpi", fake_dem)


def test_options_preflight_returns_204_with_cors(api_env: None) -> None:
    resp = village_api.lambda_handler(
        _apigw_v2_event("OPTIONS", "/api/village/bharatpur-01/state"), None
    )
    assert resp["statusCode"] == 204
    _assert_cors_headers(resp["headers"])
    assert resp["body"] == ""


def test_get_state_post_slot_conflict_and_seed_with_moto_dynamodb(api_env: None) -> None:
    with mock_aws():
        ddb_client = boto3.client("dynamodb", region_name="ap-south-1")
        _create_tables(ddb_client)

        # 1. GET /api/village/bharatpur-01/state?mode=simulate_frost&lang=hi&plot_id=plot-1
        get_event = _apigw_v2_event(
            "GET",
            "/api/village/bharatpur-01/state",
            query_params={"mode": "simulate_frost", "lang": "hi", "plot_id": "plot-1"},
            path_params={"clusterId": "bharatpur-01"},
        )
        get_resp = village_api.lambda_handler(get_event, None)
        assert get_resp["statusCode"] == 200
        _assert_cors_headers(get_resp["headers"])

        state = VillageState.model_validate_json(get_resp["body"])
        assert state.cluster.id == "bharatpur-01"
        assert state.cluster.mode == "simulate_frost"
        assert len(state.plots) == 8
        assert state.plots[0].min_canopy_c == -0.7
        assert state.plots[0].risk_level == "RED"
        assert "रमेश" in state.plots[0].farmer_name_hi

        # 2. POST /api/village/bharatpur-01/slots/request (base64-encoded JSON body)
        req_payload = json.dumps(
            {
                "plot_id": "plot-3",
                "requested_start": "16:30",
                "action": "request",
                "mode": "simulate_frost",
                "lang": "hi",
            }
        )
        b64_body = base64.b64encode(req_payload.encode("utf-8")).decode("ascii")
        slot_event = _apigw_v2_event(
            "POST",
            "/api/village/bharatpur-01/slots/request",
            path_params={"clusterId": "bharatpur-01"},
            body=b64_body,
            is_base64=True,
        )
        slot_resp = village_api.lambda_handler(slot_event, None)
        assert slot_resp["statusCode"] == 200
        _assert_cors_headers(slot_resp["headers"])

        updated_state = VillageState.model_validate_json(slot_resp["body"])
        slots_by_plot = {s.plot_id: s for s in updated_state.pump_slots}
        assert slots_by_plot["plot-3"].start == "16:30"
        assert slots_by_plot["plot-3"].pump_id == "pump-2"
        assert slots_by_plot["plot-3"].status == "CONFIRMED"
        assert slots_by_plot["plot-7"].start == "15:00"
        assert slots_by_plot["plot-7"].pump_id == "pump-2"
        assert slots_by_plot["plot-7"].status == "SHIFTED"

        # Confirm conflict result persisted in DynamoDB
        persisted = {
            s["plot_id"]: s
            for s in PalaGuardRepository().get_slots("bharatpur-01", "simulate_frost")
        }
        assert persisted["plot-3"]["start"] == "16:30"
        assert persisted["plot-3"]["status"] == "CONFIRMED"
        assert persisted["plot-7"]["start"] == "15:00"
        assert persisted["plot-7"]["status"] == "SHIFTED"

        # 3. POST /api/village/bharatpur-01/seed resets slots cleanly
        seed_event = _apigw_v2_event(
            "POST",
            "/api/village/bharatpur-01/seed",
            path_params={"clusterId": "bharatpur-01"},
        )
        seed_resp = village_api.lambda_handler(seed_event, None)
        assert seed_resp["statusCode"] == 200
        _assert_cors_headers(seed_resp["headers"])

        reset_state = VillageState.model_validate_json(seed_resp["body"])
        reset_slots = {s.plot_id: s for s in reset_state.pump_slots}
        assert reset_slots["plot-7"].start == "16:30"
        assert reset_slots["plot-7"].status == "CONFIRMED"
        assert reset_slots["plot-3"].start == "15:45"
        assert reset_slots["plot-3"].status == "CONFIRMED"


def test_error_responses_include_cors_headers(
    api_env: None,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    with mock_aws():
        _create_tables(boto3.client("dynamodb", region_name="ap-south-1"))

        # Malformed JSON -> 400
        bad_json_resp = village_api.lambda_handler(
            _apigw_v2_event(
                "POST",
                "/api/village/bharatpur-01/slots/request",
                path_params={"clusterId": "bharatpur-01"},
                body="{bad-json",
            ),
            None,
        )
        assert bad_json_resp["statusCode"] == 400
        _assert_cors_headers(bad_json_resp["headers"])
        assert json.loads(bad_json_resp["body"])["error"] == "validation_error"

        # Pydantic validation error -> 400
        bad_schema_resp = village_api.lambda_handler(
            _apigw_v2_event(
                "POST",
                "/api/village/bharatpur-01/slots/request",
                path_params={"clusterId": "bharatpur-01"},
                body=json.dumps(
                    {
                        "plot_id": "plot-3",
                        "requested_start": "16:30",
                        "action": "delete",
                        "mode": "simulate_frost",
                        "lang": "hi",
                    }
                ),
            ),
            None,
        )
        assert bad_schema_resp["statusCode"] == 400
        _assert_cors_headers(bad_schema_resp["headers"])
        assert json.loads(bad_schema_resp["body"])["error"] == "validation_error"

        # Unknown route -> 404
        not_found_resp = village_api.lambda_handler(
            _apigw_v2_event("GET", "/api/village/bharatpur-01/unknown"), None
        )
        assert not_found_resp["statusCode"] == 404
        _assert_cors_headers(not_found_resp["headers"])

        # Unknown clusterId -> 404
        missing_cluster_resp = village_api.lambda_handler(
            _apigw_v2_event(
                "GET",
                "/api/village/other-cluster/state",
                path_params={"clusterId": "other-cluster"},
            ),
            None,
        )
        assert missing_cluster_resp["statusCode"] == 404
        _assert_cors_headers(missing_cluster_resp["headers"])

        # Unhandled exception -> 500 with sanitized JSON + CORS + logged traceback
        def boom(*args, **kwargs):
            raise RuntimeError("Simulated crash")

        monkeypatch.setattr(village_api, "run_palaguard_orchestration", boom)
        with caplog.at_level("ERROR"):
            err_resp = village_api.lambda_handler(
                _apigw_v2_event(
                    "GET",
                    "/api/village/bharatpur-01/state",
                    path_params={"clusterId": "bharatpur-01"},
                ),
                None,
            )
        assert err_resp["statusCode"] == 500
        _assert_cors_headers(err_resp["headers"])
        err_body = json.loads(err_resp["body"])
        assert err_body["error"] == "internal_error"
        assert "Simulated crash" not in err_body["detail"]
        assert any("Unhandled error in village_api" in rec.message for rec in caplog.records)
