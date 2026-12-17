"""Tests for 72-hr PMFBY geotagged photo evidence Lambda handler using moto."""

from __future__ import annotations

import base64
import json
from typing import Any

import boto3
import pytest
from moto import mock_aws

import agent.palaguard_agent as pa
import handlers.evidence_api as evidence_api
import handlers.village_api as village_api
from common.models import EvidenceListResponse, EvidenceResponse

# Minimal valid JPEG bytes (SOI + APP0 + EOI) and PNG header bytes
_TINY_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
_TINY_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00"


def _create_aws_resources(ddb_client: Any, s3_client: Any, bucket: str) -> None:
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
    s3_client.create_bucket(
        Bucket=bucket,
        CreateBucketConfiguration={"LocationConstraint": "ap-south-1"},
    )


def _apigw_event(
    method: str,
    raw_path: str,
    *,
    path_params: dict[str, str] | None = None,
    query_params: dict[str, str] | None = None,
    body: dict[str, Any] | str | None = None,
) -> dict[str, Any]:
    event: dict[str, Any] = {
        "version": "2.0",
        "routeKey": f"{method} {raw_path}",
        "rawPath": raw_path,
        "headers": {"content-type": "application/json"},
        "requestContext": {
            "stage": "$default",
            "http": {"method": method, "path": raw_path},
        },
        "isBase64Encoded": False,
    }
    if path_params is not None:
        event["pathParameters"] = path_params
    if query_params is not None:
        event["queryStringParameters"] = query_params
    if body is not None:
        event["body"] = json.dumps(body, ensure_ascii=False) if isinstance(body, dict) else body
    return event


def _assert_cors(headers: dict[str, str]) -> None:
    assert headers["Access-Control-Allow-Origin"] == "*"
    assert "GET" in headers["Access-Control-Allow-Methods"]
    assert "POST" in headers["Access-Control-Allow-Methods"]


@pytest.fixture
def evidence_env(monkeypatch: pytest.MonkeyPatch) -> str:
    bucket = "palaguard-test-media"
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_SESSION_TOKEN", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "ap-south-1")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")
    monkeypatch.setenv("ENABLE_BEDROCK", "false")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "false")
    monkeypatch.setenv("MEDIA_BUCKET", bucket)
    monkeypatch.setenv("CLUSTERS_TABLE", "PalaGuardClusters")
    monkeypatch.setenv("PLOTS_TABLE", "PalaGuardPlots")
    monkeypatch.setenv("SLOTS_TABLE", "PalaGuardSlots")
    monkeypatch.setenv("EVIDENCE_TABLE", "PalaGuardEvidence")
    monkeypatch.setattr(evidence_api, "_warm_repo", None)
    monkeypatch.setattr(evidence_api, "_warm_s3_client", None)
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
    return bucket


def test_post_and_get_evidence_with_s3_and_dynamodb_fallback_temps(evidence_env: str) -> None:
    with mock_aws():
        ddb = boto3.client("dynamodb", region_name="ap-south-1")
        s3 = boto3.client("s3", region_name="ap-south-1")
        _create_aws_resources(ddb, s3, evidence_env)

        jpeg_b64 = base64.b64encode(_TINY_JPEG).decode("ascii")
        post_event = _apigw_event(
            "POST",
            "/api/damage/evidence",
            body={
                "cluster_id": "bharatpur-01",
                "plot_id": "plot-1",
                "lat": 27.2144,
                "lon": 77.5028,
                "captured_at": "2026-12-16T07:15:00+05:30",
                "notes": "सरसों की फलियों पर सफेद पाले की परत दिखी",
                "image_base64": f"data:image/jpeg;base64,{jpeg_b64}",
            },
        )
        post_resp = evidence_api.lambda_handler(post_event, None)
        assert post_resp["statusCode"] == 200
        _assert_cors(post_resp["headers"])

        parsed_post = EvidenceResponse.model_validate_json(post_resp["body"])
        assert parsed_post.saved is True
        assert parsed_post.evidence_id.startswith("ev-")
        assert parsed_post.pmfby_deadline_iso == "2026-12-19T07:15:00+05:30"
        assert parsed_post.recorded_canopy_c == -0.7
        assert parsed_post.recorded_station_c == 4.0
        assert "X-Amz-Expires=86400" in parsed_post.photo_url

        # Verify JPEG exists in S3
        s3_key = f"evidence/bharatpur-01/{parsed_post.evidence_id}.jpg"
        obj = s3.get_object(Bucket=evidence_env, Key=s3_key)
        assert obj["Body"].read() == _TINY_JPEG
        assert obj["ContentType"] == "image/jpeg"

        # GET /api/damage/evidence/bharatpur-01
        get_event = _apigw_event(
            "GET",
            "/api/damage/evidence/bharatpur-01",
            path_params={"clusterId": "bharatpur-01"},
        )
        get_resp = evidence_api.lambda_handler(get_event, None)
        assert get_resp["statusCode"] == 200
        _assert_cors(get_resp["headers"])

        ev_list = EvidenceListResponse.model_validate_json(get_resp["body"])
        assert len(ev_list.items) == 1
        item = ev_list.items[0]
        assert item.evidence_id == parsed_post.evidence_id
        assert item.notes == "सरसों की फलियों पर सफेद पाले की परत दिखी"
        assert item.pmfby_deadline_iso == "2026-12-19T07:15:00+05:30"
        assert "X-Amz-Expires=86400" in item.photo_url


def test_evidence_reads_evaluated_plot_canopy_temperature_and_png_type(evidence_env: str) -> None:
    with mock_aws():
        ddb = boto3.client("dynamodb", region_name="ap-south-1")
        s3 = boto3.client("s3", region_name="ap-south-1")
        _create_aws_resources(ddb, s3, evidence_env)

        # Evaluate cluster in post_frost mode first (plot-2 min_canopy_c = -0.5, station = 4.0)
        state_resp = village_api.lambda_handler(
            _apigw_event(
                "GET",
                "/api/village/bharatpur-01/state",
                path_params={"clusterId": "bharatpur-01"},
                query_params={"mode": "post_frost", "lang": "hi", "plot_id": "plot-2"},
            ),
            None,
        )
        assert state_resp["statusCode"] == 200

        png_b64 = base64.b64encode(_TINY_PNG).decode("ascii")
        post_resp = evidence_api.lambda_handler(
            _apigw_event(
                "POST",
                "/api/damage/evidence",
                body={
                    "cluster_id": "bharatpur-01",
                    "plot_id": "plot-2",
                    "lat": 27.2142,
                    "lon": 77.5014,
                    "captured_at": "2026-12-16T08:00:00+05:30",
                    "notes": "आलू के पत्तों पर पाले का असर",
                    "image_base64": f"data:image/png;base64,{png_b64}",
                },
            ),
            None,
        )
        assert post_resp["statusCode"] == 200
        parsed = EvidenceResponse.model_validate_json(post_resp["body"])
        assert parsed.recorded_canopy_c == -0.5
        assert parsed.recorded_station_c == 4.0

        obj = s3.get_object(
            Bucket=evidence_env, Key=f"evidence/bharatpur-01/{parsed.evidence_id}.png"
        )
        assert obj["ContentType"] == "image/png"


def test_evidence_validation_errors_options_and_404(evidence_env: str) -> None:
    with mock_aws():
        ddb = boto3.client("dynamodb", region_name="ap-south-1")
        s3 = boto3.client("s3", region_name="ap-south-1")
        _create_aws_resources(ddb, s3, evidence_env)

        base_body = {
            "cluster_id": "bharatpur-01",
            "plot_id": "plot-1",
            "lat": 27.2144,
            "lon": 77.5028,
            "captured_at": "2026-12-16T07:15:00+05:30",
            "notes": "",
            "image_base64": "not-valid-base64!!!",
        }

        # Invalid base64 -> 400
        resp_bad_b64 = evidence_api.lambda_handler(
            _apigw_event("POST", "/api/damage/evidence", body=base_body), None
        )
        assert resp_bad_b64["statusCode"] == 400
        _assert_cors(resp_bad_b64["headers"])

        # Unsupported mime type -> 400
        resp_bad_mime = evidence_api.lambda_handler(
            _apigw_event(
                "POST",
                "/api/damage/evidence",
                body={**base_body, "image_base64": "data:text/plain;base64,SGVsbG8="},
            ),
            None,
        )
        assert resp_bad_mime["statusCode"] == 400
        _assert_cors(resp_bad_mime["headers"])

        # > 5 MB decoded payload -> 400
        oversized_b64 = base64.b64encode(b"a" * (5 * 1024 * 1024 + 1)).decode("ascii")
        resp_big = evidence_api.lambda_handler(
            _apigw_event(
                "POST",
                "/api/damage/evidence",
                body={**base_body, "image_base64": oversized_b64},
            ),
            None,
        )
        assert resp_big["statusCode"] == 400
        _assert_cors(resp_big["headers"])

        # Bad timestamp -> 400
        valid_b64 = base64.b64encode(_TINY_JPEG).decode("ascii")
        resp_bad_ts = evidence_api.lambda_handler(
            _apigw_event(
                "POST",
                "/api/damage/evidence",
                body={**base_body, "captured_at": "not-a-timestamp", "image_base64": valid_b64},
            ),
            None,
        )
        assert resp_bad_ts["statusCode"] == 400
        _assert_cors(resp_bad_ts["headers"])

        # OPTIONS -> 204
        resp_opt = evidence_api.lambda_handler(
            _apigw_event("OPTIONS", "/api/damage/evidence"), None
        )
        assert resp_opt["statusCode"] == 204
        _assert_cors(resp_opt["headers"])

        # Unknown route -> 404
        resp_404 = evidence_api.lambda_handler(
            _apigw_event("DELETE", "/api/damage/evidence"), None
        )
        assert resp_404["statusCode"] == 404
        _assert_cors(resp_404["headers"])
