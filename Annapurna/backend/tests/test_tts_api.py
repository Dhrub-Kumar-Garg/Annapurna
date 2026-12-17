"""Tests for Amazon Polly Kajal neural TTS + S3 SHA-256 caching handler."""

from __future__ import annotations

import hashlib
import io
import json
from typing import Any
from unittest.mock import MagicMock, patch

import boto3
import pytest
from moto import mock_aws

import handlers.tts_api as tts_api
from common.models import TtsResponse


def _apigw_tts_event(
    method: str,
    raw_path: str = "/api/tts",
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
    if body is not None:
        event["body"] = json.dumps(body, ensure_ascii=False) if isinstance(body, dict) else body
    return event


def _assert_cors(headers: dict[str, str]) -> None:
    assert headers["Access-Control-Allow-Origin"] == "*"
    assert "POST" in headers["Access-Control-Allow-Methods"]
    assert "OPTIONS" in headers["Access-Control-Allow-Methods"]


@pytest.fixture
def tts_env(monkeypatch: pytest.MonkeyPatch) -> str:
    bucket = "palaguard-test-media"
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_SESSION_TOKEN", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "ap-south-1")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")
    monkeypatch.setenv("MEDIA_BUCKET", bucket)
    monkeypatch.setattr(tts_api, "_warm_s3_client", None)
    monkeypatch.setattr(tts_api, "_warm_polly_client", None)
    return bucket


def test_tts_hindi_synthesizes_caches_and_reuses_s3(tts_env: str) -> None:
    hindi_text = "आज शाम 5:15 से 6:00 बजे हल्की सिंचाई करें — तापमान -0.7°C है।"
    fake_mp3 = b"ID3-fake-kajal-hi-mp3-audio"

    mock_polly = MagicMock()
    mock_polly.synthesize_speech.side_effect = lambda **kwargs: {
        "AudioStream": io.BytesIO(fake_mp3)
    }

    with mock_aws():
        s3 = boto3.client("s3", region_name="ap-south-1")
        s3.create_bucket(
            Bucket=tts_env,
            CreateBucketConfiguration={"LocationConstraint": "ap-south-1"},
        )

        with patch("handlers.tts_api._get_polly_client", return_value=mock_polly):
            # 1st call -> cache miss, invokes Polly Kajal neural hi-IN
            resp1 = tts_api.lambda_handler(
                _apigw_tts_event("POST", body={"text": hindi_text, "lang": "hi"}),
                None,
            )
            assert resp1["statusCode"] == 200
            _assert_cors(resp1["headers"])

            parsed1 = TtsResponse.model_validate_json(resp1["body"])
            assert parsed1.voice == "Kajal"
            assert parsed1.engine == "neural"
            assert parsed1.cached is False
            assert "X-Amz-Expires=86400" in parsed1.audio_url

            mock_polly.synthesize_speech.assert_called_once_with(
                Text=hindi_text,
                OutputFormat="mp3",
                VoiceId="Kajal",
                Engine="neural",
                LanguageCode="hi-IN",
            )

            digest = hashlib.sha256(f"hi:{hindi_text}".encode("utf-8")).hexdigest()
            s3_key = f"tts/{digest}.mp3"
            obj = s3.get_object(Bucket=tts_env, Key=s3_key)
            assert obj["Body"].read() == fake_mp3
            assert obj["ContentType"] == "audio/mpeg"

            # 2nd identical call (with surrounding whitespace) -> S3 cache hit, no Polly call
            resp2 = tts_api.lambda_handler(
                _apigw_tts_event("POST", body={"text": f"  {hindi_text}  ", "lang": "hi"}),
                None,
            )
            assert resp2["statusCode"] == 200
            _assert_cors(resp2["headers"])

            parsed2 = TtsResponse.model_validate_json(resp2["body"])
            assert parsed2.cached is True
            assert parsed2.voice == "Kajal"
            assert parsed2.engine == "neural"
            assert mock_polly.synthesize_speech.call_count == 1


def test_tts_english_uses_en_in_language_code(tts_env: str) -> None:
    en_text = "Run light irrigation 5:15-6:00 PM today on mustard plot-1."
    mock_polly = MagicMock()
    mock_polly.synthesize_speech.return_value = {"AudioStream": io.BytesIO(b"ID3-en")}

    with mock_aws():
        s3 = boto3.client("s3", region_name="ap-south-1")
        s3.create_bucket(
            Bucket=tts_env,
            CreateBucketConfiguration={"LocationConstraint": "ap-south-1"},
        )

        with patch("handlers.tts_api._get_polly_client", return_value=mock_polly):
            resp = tts_api.lambda_handler(
                _apigw_tts_event("POST", body={"text": en_text, "lang": "en"}),
                None,
            )

        assert resp["statusCode"] == 200
        parsed = TtsResponse.model_validate_json(resp["body"])
        assert parsed.cached is False
        mock_polly.synthesize_speech.assert_called_once_with(
            Text=en_text,
            OutputFormat="mp3",
            VoiceId="Kajal",
            Engine="neural",
            LanguageCode="en-IN",
        )


def test_tts_validation_errors_options_and_404(tts_env: str) -> None:
    # Empty text -> 400
    resp_empty = tts_api.lambda_handler(
        _apigw_tts_event("POST", body={"text": "", "lang": "hi"}), None
    )
    assert resp_empty["statusCode"] == 400
    _assert_cors(resp_empty["headers"])

    # Whitespace-only text -> 400
    resp_ws = tts_api.lambda_handler(
        _apigw_tts_event("POST", body={"text": "   \n\t ", "lang": "hi"}), None
    )
    assert resp_ws["statusCode"] == 400
    _assert_cors(resp_ws["headers"])

    # > 600 chars -> 400
    resp_long = tts_api.lambda_handler(
        _apigw_tts_event("POST", body={"text": "x" * 601, "lang": "en"}), None
    )
    assert resp_long["statusCode"] == 400
    _assert_cors(resp_long["headers"])

    # OPTIONS preflight -> 204
    resp_opt = tts_api.lambda_handler(_apigw_tts_event("OPTIONS"), None)
    assert resp_opt["statusCode"] == 204
    _assert_cors(resp_opt["headers"])

    # Wrong method / path -> 404
    resp_404 = tts_api.lambda_handler(_apigw_tts_event("GET"), None)
    assert resp_404["statusCode"] == 404
    _assert_cors(resp_404["headers"])
