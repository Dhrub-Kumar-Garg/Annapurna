"""AWS Lambda HTTP API v2 handler for Amazon Polly Kajal neural TTS + S3 SHA-256 caching."""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
from typing import Any

import boto3
from botocore.exceptions import ClientError
from pydantic import ValidationError

from common.http_utils import (
    create_regional_s3_client,
    extract_method,
    extract_path,
    json_response,
    options_response,
    parse_json_body,
)
from common.models import TtsRequestBody, TtsResponse

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

_TTS_ROUTE_RE = re.compile(r"^/api/tts/?$")
_MAX_TTS_CHARS = 600
_PRESIGNED_TTL_SECONDS = 86400

_warm_s3_client: Any = None
_warm_polly_client: Any = None


def _get_region() -> str:
    return os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION") or "ap-south-1"


def _get_media_bucket() -> str:
    return os.getenv("MEDIA_BUCKET") or "palaguard-media"


def _get_s3_client() -> Any:
    global _warm_s3_client
    region = _get_region()
    if os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
        if _warm_s3_client is None:
            _warm_s3_client = create_regional_s3_client(region)
        return _warm_s3_client
    return create_regional_s3_client(region)


def _get_polly_client() -> Any:
    global _warm_polly_client
    region = _get_region()
    if os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
        if _warm_polly_client is None:
            _warm_polly_client = boto3.client("polly", region_name=region)
        return _warm_polly_client
    return boto3.client("polly", region_name=region)


def _is_s3_not_found(exc: ClientError) -> bool:
    code = str(exc.response.get("Error", {}).get("Code", ""))
    status = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
    return code in {"404", "NoSuchKey", "NotFound"} or status == 404


def lambda_handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    """Handle OPTIONS preflight and POST /api/tts with S3 SHA-256 caching."""
    del context
    try:
        method = extract_method(event)
        if method == "OPTIONS":
            return options_response()

        path = extract_path(event)
        if method != "POST" or not _TTS_ROUTE_RE.match(path):
            return json_response(
                404,
                {"error": "not_found", "detail": f"Route not found: {method} {path}"},
            )

        try:
            payload = parse_json_body(event)
            body = TtsRequestBody.model_validate(payload)
        except ValidationError as exc:
            return json_response(
                400,
                {"error": "validation_error", "detail": json.loads(exc.json(include_url=False))},
            )
        except ValueError as exc:
            return json_response(400, {"error": "validation_error", "detail": str(exc)})

        text = body.text.strip()
        if not text:
            return json_response(
                400,
                {"error": "validation_error", "detail": "text must not be empty"},
            )
        if len(text) > _MAX_TTS_CHARS:
            return json_response(
                400,
                {
                    "error": "validation_error",
                    "detail": f"text exceeds maximum length of {_MAX_TTS_CHARS} characters",
                },
            )

        digest = hashlib.sha256(f"{body.lang}:{text}".encode("utf-8")).hexdigest()
        s3_key = f"tts/{digest}.mp3"

        bucket = _get_media_bucket()
        s3_client = _get_s3_client()

        cached = False
        try:
            s3_client.head_object(Bucket=bucket, Key=s3_key)
            cached = True
        except ClientError as exc:
            if not _is_s3_not_found(exc):
                raise
            language_code = "hi-IN" if body.lang == "hi" else "en-IN"
            polly_client = _get_polly_client()
            polly_resp = polly_client.synthesize_speech(
                Text=text,
                OutputFormat="mp3",
                VoiceId="Kajal",
                Engine="neural",
                LanguageCode=language_code,
            )
            audio_bytes = polly_resp["AudioStream"].read()
            s3_client.put_object(
                Bucket=bucket,
                Key=s3_key,
                Body=audio_bytes,
                ContentType="audio/mpeg",
            )
            cached = False

        presigned_url = s3_client.generate_presigned_url(
            "get_object",
            Params={"Bucket": bucket, "Key": s3_key},
            ExpiresIn=_PRESIGNED_TTL_SECONDS,
        )

        response = TtsResponse(
            audio_url=presigned_url,
            voice="Kajal",
            engine="neural",
            cached=cached,
        )
        return json_response(200, response.model_dump(mode="json"))
    except Exception:
        logger.exception("Unhandled error in tts_api lambda_handler")
        return json_response(
            500,
            {"error": "internal_error", "detail": "Internal server error"},
        )
