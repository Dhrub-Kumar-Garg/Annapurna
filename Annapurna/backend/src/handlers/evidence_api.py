"""AWS Lambda HTTP API v2 handler for 72-hr PMFBY geotagged crop damage photo evidence."""

from __future__ import annotations

import base64
import binascii
import json
import logging
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from pydantic import ValidationError

from common.db import PalaGuardRepository
from common.http_utils import (
    create_regional_s3_client,
    extract_method,
    extract_path,
    json_response,
    options_response,
    parse_json_body,
)
from common.models import (
    EvidenceListResponse,
    EvidenceRecord,
    EvidenceRequestBody,
    EvidenceResponse,
)

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

IST = timezone(timedelta(hours=5, minutes=30))

_POST_EVIDENCE_RE = re.compile(r"^/api/damage/evidence/?$")
_GET_EVIDENCE_RE = re.compile(r"^/api/damage/evidence/(?P<cluster_id>[^/]+)/?$")
_DATA_URI_RE = re.compile(r"^data:([^;,]+);base64,(.*)$", re.IGNORECASE | re.DOTALL)

_MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
_PRESIGNED_TTL_SECONDS = 86400
_DEFAULT_CANOPY_C = -0.7
_DEFAULT_STATION_C = 4.0

_CONTENT_TYPE_TO_EXT: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

_warm_repo: PalaGuardRepository | None = None
_warm_s3_client: Any = None


def _get_region() -> str:
    return os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION") or "ap-south-1"


def _get_media_bucket() -> str:
    return os.getenv("MEDIA_BUCKET") or "palaguard-media"


def _get_repository() -> PalaGuardRepository:
    global _warm_repo
    if os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
        if _warm_repo is None:
            _warm_repo = PalaGuardRepository()
        return _warm_repo
    return PalaGuardRepository()


def _get_s3_client() -> Any:
    global _warm_s3_client
    region = _get_region()
    if os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
        if _warm_s3_client is None:
            _warm_s3_client = create_regional_s3_client(region)
        return _warm_s3_client
    return create_regional_s3_client(region)


def _decode_image_base64(raw_value: str) -> tuple[bytes, str, str]:
    """Decode base64 image payload (with optional data URI prefix) and validate size/type."""
    stripped = raw_value.strip()
    content_type = "image/jpeg"
    b64_payload = stripped

    match = _DATA_URI_RE.match(stripped)
    if match:
        mime = match.group(1).strip().lower()
        b64_payload = match.group(2).strip()
        if mime not in _CONTENT_TYPE_TO_EXT:
            raise ValueError(
                f"Unsupported image content type '{mime}'. Allowed: jpeg, png, webp."
            )
        content_type = "image/jpeg" if mime == "image/jpg" else mime

    compact_b64 = re.sub(r"\s+", "", b64_payload)
    if not compact_b64:
        raise ValueError("image_base64 payload must not be empty")

    try:
        image_bytes = base64.b64decode(compact_b64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError(f"Invalid base64 image payload: {exc}") from exc

    if not image_bytes:
        raise ValueError("Decoded image payload is empty")
    if len(image_bytes) > _MAX_IMAGE_BYTES:
        raise ValueError("Decoded image exceeds 5 MB limit")

    extension = _CONTENT_TYPE_TO_EXT.get(content_type, "jpg")
    return image_bytes, content_type, extension


def _compute_pmfby_deadline_iso(captured_at: str) -> str:
    """Parse captured_at ISO timestamp and add 72 hours for PMFBY reporting deadline."""
    raw = captured_at.strip()
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"Invalid ISO-8601 captured_at timestamp: '{captured_at}'") from exc
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=IST)
    return (dt + timedelta(hours=72)).isoformat()


def _lookup_recorded_temperatures(
    repo: PalaGuardRepository,
    cluster_id: str,
    plot_id: str,
) -> tuple[float, float]:
    """Read latest evaluated canopy & 2m station temperature, falling back to (-0.7, 4.0)."""
    try:
        cluster_item, plot_item = repo.get_cluster_and_plot(cluster_id, plot_id)
    except Exception as exc:
        logger.warning("Could not read cluster/plot temperatures (%s); using defaults", exc)
        return _DEFAULT_CANOPY_C, _DEFAULT_STATION_C

    weather_summary = (cluster_item or {}).get("weather_summary")
    if not isinstance(weather_summary, dict):
        return _DEFAULT_CANOPY_C, _DEFAULT_STATION_C

    station_c = float(weather_summary.get("standard_app_temp_c", _DEFAULT_STATION_C))
    if plot_item and plot_item.get("min_canopy_c") is not None:
        canopy_c = float(plot_item["min_canopy_c"])
    else:
        canopy_c = float(weather_summary.get("lowest_canopy_c", _DEFAULT_CANOPY_C))
    return canopy_c, station_c


def _presign_photo_url(s3_client: Any, bucket: str, s3_key: str) -> str:
    return s3_client.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket, "Key": s3_key},
        ExpiresIn=_PRESIGNED_TTL_SECONDS,
    )


def lambda_handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    """Route POST /api/damage/evidence and GET /api/damage/evidence/{clusterId}."""
    del context
    try:
        method = extract_method(event)
        if method == "OPTIONS":
            return options_response()

        path = extract_path(event)
        repo = _get_repository()
        s3_client = _get_s3_client()
        bucket = _get_media_bucket()

        if method == "POST" and _POST_EVIDENCE_RE.match(path):
            try:
                payload = parse_json_body(event)
                body = EvidenceRequestBody.model_validate(payload)
                image_bytes, content_type, extension = _decode_image_base64(body.image_base64)
                pmfby_deadline_iso = _compute_pmfby_deadline_iso(body.captured_at)
            except ValidationError as exc:
                return json_response(
                    400,
                    {"error": "validation_error", "detail": json.loads(exc.json(include_url=False))},
                )
            except ValueError as exc:
                return json_response(400, {"error": "validation_error", "detail": str(exc)})

            evidence_id = f"ev-{uuid.uuid4().hex[:10]}"
            s3_key = f"evidence/{body.cluster_id}/{evidence_id}.{extension}"
            s3_client.put_object(
                Bucket=bucket,
                Key=s3_key,
                Body=image_bytes,
                ContentType=content_type,
            )

            recorded_canopy_c, recorded_station_c = _lookup_recorded_temperatures(
                repo, body.cluster_id, body.plot_id
            )
            photo_url = _presign_photo_url(s3_client, bucket, s3_key)

            record = EvidenceRecord(
                evidence_id=evidence_id,
                cluster_id=body.cluster_id,
                plot_id=body.plot_id,
                lat=body.lat,
                lon=body.lon,
                captured_at=body.captured_at,
                notes=body.notes,
                photo_url=photo_url,
                pmfby_deadline_iso=pmfby_deadline_iso,
                recorded_canopy_c=recorded_canopy_c,
                recorded_station_c=recorded_station_c,
            )
            db_item = {
                **record.model_dump(mode="python"),
                "s3_key": s3_key,
            }
            repo.save_evidence(db_item)

            response = EvidenceResponse(
                evidence_id=evidence_id,
                photo_url=photo_url,
                pmfby_deadline_iso=pmfby_deadline_iso,
                recorded_canopy_c=recorded_canopy_c,
                recorded_station_c=recorded_station_c,
                saved=True,
            )
            return json_response(200, response.model_dump(mode="json"))

        get_match = _GET_EVIDENCE_RE.match(path) if method == "GET" else None
        if get_match:
            path_params = event.get("pathParameters") or {}
            cluster_id = str(
                path_params.get("clusterId") or get_match.group("cluster_id")
            ).strip()
            raw_items = repo.list_evidence(cluster_id)
            hydrated: list[EvidenceRecord] = []
            for item in raw_items:
                s3_key = item.get("s3_key")
                if not s3_key:
                    s3_key = f"evidence/{cluster_id}/{item['evidence_id']}.jpg"
                fresh_url = _presign_photo_url(s3_client, bucket, str(s3_key))
                hydrated.append(
                    EvidenceRecord.model_validate({**item, "photo_url": fresh_url})
                )

            list_resp = EvidenceListResponse(items=hydrated)
            return json_response(200, list_resp.model_dump(mode="json"))

        return json_response(
            404,
            {"error": "not_found", "detail": f"Route not found: {method} {path}"},
        )
    except Exception:
        logger.exception("Unhandled error in evidence_api lambda_handler")
        return json_response(
            500,
            {"error": "internal_error", "detail": "Internal server error"},
        )
