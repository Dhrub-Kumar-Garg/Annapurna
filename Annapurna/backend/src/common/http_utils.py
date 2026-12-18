"""Shared HTTP API Gateway v2 request parsing and CORS response utilities."""

from __future__ import annotations

import base64
import binascii
import json
from typing import Any

import boto3
from botocore.config import Config

CORS_HEADERS: dict[str, str] = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Requested-With",
}

JSON_HEADERS: dict[str, str] = {
    **CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
}


def options_response() -> dict[str, Any]:
    """Return an HTTP 204 CORS preflight response."""
    return {
        "statusCode": 204,
        "headers": dict(CORS_HEADERS),
        "body": "",
    }


def json_response(status_code: int, payload: Any) -> dict[str, Any]:
    """Return a UTF-8 JSON API Gateway v2 response with CORS headers."""
    return {
        "statusCode": status_code,
        "headers": dict(JSON_HEADERS),
        "body": json.dumps(payload, ensure_ascii=False),
    }


def extract_method(event: dict[str, Any]) -> str:
    """Extract uppercase HTTP method from API Gateway v2 or v1 events."""
    http_ctx = (event.get("requestContext") or {}).get("http") or {}
    method = http_ctx.get("method") or event.get("httpMethod")
    if not method and isinstance(event.get("routeKey"), str) and " " in event["routeKey"]:
        method = event["routeKey"].split(" ", 1)[0]
    return str(method or "").upper()


def extract_path(event: dict[str, Any]) -> str:
    """Extract normalized request path, stripping a named non-$default stage prefix."""
    req_ctx = event.get("requestContext") or {}
    http_ctx = req_ctx.get("http") or {}
    raw_path = str(
        event.get("rawPath")
        or http_ctx.get("path")
        or event.get("path")
        or "/"
    )
    stage = req_ctx.get("stage")
    if isinstance(stage, str) and stage and stage != "$default":
        prefix = f"/{stage}"
        if raw_path == prefix:
            return "/"
        if raw_path.startswith(f"{prefix}/"):
            return raw_path[len(prefix) :]
    return raw_path


def parse_json_body(event: dict[str, Any]) -> dict[str, Any]:
    """Decode and parse a JSON object request body (supporting base64-encoded payloads)."""
    raw_body = event.get("body")
    if raw_body is None:
        raise ValueError("Request body is required")
    if isinstance(raw_body, dict):
        return raw_body
    if not isinstance(raw_body, str):
        raise ValueError("Request body must be a JSON string")

    if event.get("isBase64Encoded"):
        try:
            raw_body = base64.b64decode(raw_body).decode("utf-8")
        except (binascii.Error, UnicodeDecodeError) as exc:
            raise ValueError(f"Invalid base64-encoded UTF-8 body: {exc}") from exc

    if not raw_body.strip():
        raise ValueError("Request body cannot be empty")

    try:
        parsed = json.loads(raw_body)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Malformed JSON body: {exc.msg}") from exc

    if not isinstance(parsed, dict):
        raise ValueError("JSON request body must be an object")
    return parsed


def create_regional_s3_client(region_name: str) -> Any:
    """Create an S3 client bound to the regional SigV4 endpoint for valid presigned URLs."""
    return boto3.client(
        "s3",
        region_name=region_name,
        endpoint_url=f"https://s3.{region_name}.amazonaws.com",
        config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}),
    )
