"""AWS Lambda HTTP API Gateway v2 handler for PalaGuard village, slot, and seed endpoints."""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Any

from pydantic import ValidationError

from agent.palaguard_agent import run_palaguard_orchestration
from common.db import PalaGuardRepository
from common.http_utils import (
    extract_method,
    extract_path,
    json_response,
    options_response,
    parse_json_body,
)
from common.models import LangLiteral, ModeLiteral, SlotRequestBody

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

_VALID_MODES: tuple[ModeLiteral, ...] = ("live", "simulate_frost", "post_frost")
_VALID_LANGS: tuple[LangLiteral, ...] = ("hi", "en")

_STATE_ROUTE_RE = re.compile(r"^/api/village/(?P<cluster_id>[^/]+)/state/?$")
_SLOTS_ROUTE_RE = re.compile(r"^/api/village/(?P<cluster_id>[^/]+)/slots/request/?$")
_SEED_ROUTE_RE = re.compile(r"^/api/village/(?P<cluster_id>[^/]+)/seed/?$")

_warm_repo: PalaGuardRepository | None = None


def _get_repository() -> PalaGuardRepository:
    """Reuse repository across warm Lambda containers while keeping unit tests isolated."""
    global _warm_repo
    if os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
        if _warm_repo is None:
            _warm_repo = PalaGuardRepository()
        return _warm_repo
    return PalaGuardRepository()


def _extract_cluster_id(event: dict[str, Any], matched: re.Match[str]) -> str:
    path_params = event.get("pathParameters") or {}
    cluster_id = path_params.get("clusterId") or matched.group("cluster_id")
    return str(cluster_id).strip() or "bharatpur-01"


def _parse_mode_and_lang(query_params: dict[str, Any]) -> tuple[ModeLiteral, LangLiteral]:
    raw_mode = str(query_params.get("mode") or "live")
    if raw_mode not in _VALID_MODES:
        raise ValueError(f"Invalid mode '{raw_mode}'. Must be one of {_VALID_MODES}.")
    raw_lang = str(query_params.get("lang") or "hi")
    if raw_lang not in _VALID_LANGS:
        raise ValueError(f"Invalid lang '{raw_lang}'. Must be one of {_VALID_LANGS}.")
    return raw_mode, raw_lang  # type: ignore[return-value]


def lambda_handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    """Route API Gateway v2 village state, borewell slot request, and seed calls."""
    del context
    try:
        method = extract_method(event)
        if method == "OPTIONS":
            return options_response()

        path = extract_path(event)
        query_params = event.get("queryStringParameters") or {}
        repo = _get_repository()

        if method == "GET":
            match = _STATE_ROUTE_RE.match(path)
            if match:
                cluster_id = _extract_cluster_id(event, match)
                mode, lang = _parse_mode_and_lang(query_params)
                plot_id = str(query_params.get("plot_id") or "plot-1").strip() or "plot-1"
                try:
                    state = run_palaguard_orchestration(
                        repo=repo,
                        cluster_id=cluster_id,
                        mode=mode,
                        lang=lang,
                        plot_id=plot_id,
                    )
                except ValueError as exc:
                    msg = str(exc)
                    if "Unknown cluster_id" in msg:
                        return json_response(404, {"error": "not_found", "detail": msg})
                    return json_response(400, {"error": "validation_error", "detail": msg})
                return json_response(200, state.model_dump(mode="json"))

        if method == "POST":
            slots_match = _SLOTS_ROUTE_RE.match(path)
            if slots_match:
                cluster_id = _extract_cluster_id(event, slots_match)
                try:
                    payload = parse_json_body(event)
                    body = SlotRequestBody.model_validate(payload)
                    state = run_palaguard_orchestration(
                        repo=repo,
                        cluster_id=cluster_id,
                        mode=body.mode,
                        lang=body.lang,
                        plot_id=body.plot_id,
                        slot_request=body,
                    )
                except ValidationError as exc:
                    return json_response(
                        400,
                        {"error": "validation_error", "detail": json.loads(exc.json(include_url=False))},
                    )
                except ValueError as exc:
                    msg = str(exc)
                    if "Unknown cluster_id" in msg:
                        return json_response(404, {"error": "not_found", "detail": msg})
                    return json_response(400, {"error": "validation_error", "detail": msg})
                return json_response(200, state.model_dump(mode="json"))

            seed_match = _SEED_ROUTE_RE.match(path)
            if seed_match:
                cluster_id = _extract_cluster_id(event, seed_match)
                try:
                    _, lang = _parse_mode_and_lang(query_params)
                    plot_id = str(query_params.get("plot_id") or "plot-1").strip() or "plot-1"
                    repo.reset_and_seed(cluster_id)
                    state = run_palaguard_orchestration(
                        repo=repo,
                        cluster_id=cluster_id,
                        mode="simulate_frost",
                        lang=lang,
                        plot_id=plot_id,
                    )
                except ValueError as exc:
                    msg = str(exc)
                    if "Unknown cluster_id" in msg:
                        return json_response(404, {"error": "not_found", "detail": msg})
                    return json_response(400, {"error": "validation_error", "detail": msg})
                return json_response(200, state.model_dump(mode="json"))

        return json_response(
            404,
            {"error": "not_found", "detail": f"Route not found: {method} {path}"},
        )
    except ValueError as exc:
        return json_response(400, {"error": "validation_error", "detail": str(exc)})
    except Exception:
        logger.exception("Unhandled error in village_api lambda_handler")
        return json_response(
            500,
            {"error": "internal_error", "detail": "Internal server error"},
        )
