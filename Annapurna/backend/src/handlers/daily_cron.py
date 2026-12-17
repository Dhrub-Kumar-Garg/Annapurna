"""AWS Lambda handler triggered daily at 14:00 IST (cron(30 8 * * ? *)) via EventBridge."""

from __future__ import annotations

import json
import logging
import os
from typing import Any

from agent.palaguard_agent import run_palaguard_orchestration
from common.db import PalaGuardRepository
from common.models import ModeLiteral

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

_VALID_MODES: tuple[ModeLiteral, ...] = ("live", "simulate_frost", "post_frost")
_warm_repo: PalaGuardRepository | None = None


def _get_repository() -> PalaGuardRepository:
    global _warm_repo
    if os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
        if _warm_repo is None:
            _warm_repo = PalaGuardRepository()
        return _warm_repo
    return PalaGuardRepository()


def lambda_handler(event: dict[str, Any] | None = None, context: Any = None) -> dict[str, Any]:
    """Run daily village frost evaluation, persist summary, and emit structured CloudWatch JSON."""
    del context
    payload = event if isinstance(event, dict) else {}
    detail = payload.get("detail") if isinstance(payload.get("detail"), dict) else {}

    cluster_id = (
        str(payload.get("cluster_id") or detail.get("cluster_id") or "bharatpur-01").strip()
        or "bharatpur-01"
    )
    raw_mode = str(payload.get("mode") or detail.get("mode") or "live").strip() or "live"
    if raw_mode not in _VALID_MODES:
        raise ValueError(f"Invalid mode '{raw_mode}'. Must be one of {_VALID_MODES}.")
    mode: ModeLiteral = raw_mode  # type: ignore[assignment]

    repo = _get_repository()
    state = run_palaguard_orchestration(
        repo=repo,
        cluster_id=cluster_id,
        mode=mode,
        lang="hi",
        plot_id="plot-1",
    )

    repo.save_cluster_evaluation(
        cluster_id,
        mode,
        state.cluster.evaluated_at,
        state.weather_summary,
        plot_min_canopy={p.id: p.min_canopy_c for p in state.plots},
    )

    summary: dict[str, Any] = {
        "event": "daily_frost_evaluation_complete",
        "cluster_id": state.cluster.id,
        "mode": state.cluster.mode,
        "evaluated_at": state.cluster.evaluated_at,
        "red_plots_count": sum(1 for p in state.plots if p.risk_level == "RED"),
        "amber_plots_count": sum(1 for p in state.plots if p.risk_level == "AMBER"),
        "green_plots_count": sum(1 for p in state.plots if p.risk_level == "GREEN"),
        "lowest_canopy_c": state.weather_summary.lowest_canopy_c,
        "standard_app_temp_c": state.weather_summary.standard_app_temp_c,
        "slots_scheduled": sum(1 for s in state.pump_slots if s.status != "CANCELLED"),
        "agent_tools_executed": [step.tool for step in state.agent_trace],
    }
    logger.info(json.dumps(summary, ensure_ascii=False))
    return summary
