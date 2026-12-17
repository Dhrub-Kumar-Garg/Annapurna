"""Engine 3: AWS Strands Agents SDK + Bedrock Nova Lite orchestrator with ContextVar trace."""

from __future__ import annotations

import json
import logging
import os
import time
from contextvars import ContextVar
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from strands import Agent, tool
from strands.models import BedrockModel

from common.db import PalaGuardRepository
from common.models import (
    AgentTraceStep,
    AgrometAdvisory,
    ClusterInfo,
    LangLiteral,
    ModeLiteral,
    PlotState,
    PostFrostState,
    PumpSlot,
    SlotRequestBody,
    VillageState,
    WeatherSummary,
)
from common.seed_data import CLUSTER_BASE_LAT, CLUSTER_BASE_LON, TIMELINE_HOURS
from engines.agromet_rules import build_agromet_advisory, build_post_frost_state
from engines.borewell_scheduler import (
    build_initial_schedule,
    resolve_slot_request,
    sync_plots_with_slots,
)
from engines.frost_scorer import score_village_frost
from engines.open_meteo import (
    fetch_hourly_forecast,
    fetch_plot_elevation_tpi,
    get_simulated_frost_forecast,
)

logger = logging.getLogger(__name__)
IST = timezone(timedelta(hours=5, minutes=30))

_SYSTEM_PROMPT = """You are the PalaGuard orchestrator for Bharatpur smallholder frost protection.
Execute these 4 tools ONCE in exact order, with no retries or extra chatter:
1. score_village_frost_pockets(cluster_id, mode)
2. allocate_borewell_slots(cluster_id, conflict_plot_id, requested_start, action)
3. generate_agromet_guardrails(plot_id)
4. trigger_post_frost_protocol(plot_id, active)
After all 4 tools succeed, respond with a 1-sentence concise summary."""

# Lazy module-level BedrockModel singleton for warm AWS Lambda reuse
_bedrock_model: BedrockModel | None = None


def _get_bedrock_model() -> BedrockModel:
    global _bedrock_model
    if _bedrock_model is None:
        _bedrock_model = BedrockModel(
            model_id=os.getenv("BEDROCK_MODEL_ID", "apac.amazon.nova-lite-v1:0"),
            region_name=os.getenv("AWS_REGION", "ap-south-1"),
            max_tokens=1024,
            temperature=0.2,
        )
    return _bedrock_model


@dataclass
class AgentExecutionContext:
    """Per-request isolated execution state held via ContextVar."""

    repo: PalaGuardRepository
    cluster_id: str
    mode: ModeLiteral
    lang: LangLiteral
    selected_plot_id: str
    conflict_request: dict[str, Any] | None = None
    cluster_info: ClusterInfo | None = None
    timeline_hours: list[str] = field(default_factory=lambda: list(TIMELINE_HOURS))
    plots: list[PlotState] | None = None
    weather_summary: WeatherSummary | None = None
    pump_slots: list[PumpSlot] | None = None
    advisory: AgrometAdvisory | None = None
    post_frost: PostFrostState | None = None
    trace: list[AgentTraceStep] = field(default_factory=list)
    executed_tools: set[str] = field(default_factory=set)


_agent_ctx_var: ContextVar[AgentExecutionContext | None] = ContextVar(
    "palaguard_agent_ctx", default=None
)


def _get_ctx() -> AgentExecutionContext:
    ctx = _agent_ctx_var.get()
    if ctx is None:
        raise RuntimeError("AgentExecutionContext is not initialized")
    return ctx


def record_trace(
    tool_name: str,
    summary_en: str,
    summary_hi: str,
    start_ts: float,
) -> AgentTraceStep:
    """Append a timed AgentTraceStep to the current ContextVar trace list."""
    ctx = _get_ctx()
    duration_ms = max(1, int((time.perf_counter() - start_ts) * 1000))
    step = AgentTraceStep(
        step=len(ctx.trace) + 1,
        tool=tool_name,
        summary_en=summary_en,
        summary_hi=summary_hi,
        duration_ms=duration_ms,
    )
    ctx.trace.append(step)
    return step


def _resolve_target_plot(plots: list[PlotState], plot_id: str) -> PlotState:
    by_id = {p.id: p for p in plots}
    if plot_id in by_id:
        return by_id[plot_id]
    return plots[0]


@tool
def score_village_frost_pockets(cluster_id: str, mode: str) -> str:
    """Score 18h canopy frost pockets across all plots in the village cluster."""
    start_ts = time.perf_counter()
    ctx = _get_ctx()

    if "score_village_frost_pockets" in ctx.executed_tools and ctx.plots is not None:
        return json.dumps({"status": "already_scored", "cluster_id": ctx.cluster_id})

    eff_cluster = ctx.cluster_id or cluster_id
    eff_mode: ModeLiteral = ctx.mode

    cluster_dict, plot_dicts = ctx.repo.ensure_seeded(eff_cluster)

    # Fetch and cache 90 m Copernicus DEM elevation once if not yet cached on plots
    if any("raw_tpi_m" not in p or p.get("raw_tpi_m") is None for p in plot_dicts):
        elevation_map = fetch_plot_elevation_tpi(plot_dicts)
        ctx.repo.update_plot_elevations(eff_cluster, elevation_map)
        for p in plot_dicts:
            pid = str(p.get("id") or p.get("plot_id"))
            if pid in elevation_map:
                p["elevation_m"] = elevation_map[pid]["elevation_m"]
                p["raw_tpi_m"] = elevation_map[pid]["raw_tpi_m"]

    if eff_mode in ("simulate_frost", "post_frost"):
        forecast = get_simulated_frost_forecast()
    else:
        lat = float(cluster_dict.get("lat", CLUSTER_BASE_LAT))
        lon = float(cluster_dict.get("lon", CLUSTER_BASE_LON))
        forecast = fetch_hourly_forecast(lat, lon)

    scored_plots, weather_summary = score_village_frost(
        plot_dicts, forecast, mode=eff_mode
    )
    evaluated_at = datetime.now(IST).isoformat(timespec="seconds")
    ctx.repo.save_cluster_evaluation(
        eff_cluster,
        eff_mode,
        evaluated_at,
        weather_summary,
        plot_min_canopy={p.id: p.min_canopy_c for p in scored_plots},
    )

    ctx.cluster_info = ClusterInfo.model_validate(
        {
            **cluster_dict,
            "mode": eff_mode,
            "evaluated_at": evaluated_at,
        }
    )
    ctx.timeline_hours = list(forecast.get("timeline_hours") or TIMELINE_HOURS)
    ctx.plots = scored_plots
    ctx.weather_summary = weather_summary
    ctx.executed_tools.add("score_village_frost_pockets")

    red_count = sum(1 for p in scored_plots if p.risk_level == "RED")
    amber_count = sum(1 for p in scored_plots if p.risk_level == "AMBER")
    green_count = sum(1 for p in scored_plots if p.risk_level == "GREEN")

    record_trace(
        "score_village_frost_pockets",
        (
            f"Scored {len(scored_plots)} plots ({red_count} RED, {amber_count} AMBER, "
            f"{green_count} GREEN); lowest canopy {weather_summary.lowest_canopy_c:.1f}°C "
            f"(2m app {weather_summary.standard_app_temp_c:.1f}°C)."
        ),
        (
            f"{len(scored_plots)} खेतों का पाला मूल्यांकन ({red_count} RED, {amber_count} AMBER, "
            f"{green_count} GREEN); न्यूनतम कैनोपी {weather_summary.lowest_canopy_c:.1f}°C "
            f"(सामान्य ऐप {weather_summary.standard_app_temp_c:.1f}°C)।"
        ),
        start_ts,
    )

    return json.dumps(
        {
            "cluster_id": eff_cluster,
            "mode": eff_mode,
            "red": red_count,
            "amber": amber_count,
            "green": green_count,
            "lowest_canopy_c": weather_summary.lowest_canopy_c,
            "standard_app_temp_c": weather_summary.standard_app_temp_c,
        },
        ensure_ascii=False,
    )


@tool
def allocate_borewell_slots(
    cluster_id: str,
    conflict_plot_id: str = "",
    requested_start: str = "",
    action: str = "request",
) -> str:
    """Load or resolve conflict-free 14:00-18:00 borewell pump slots in DynamoDB."""
    start_ts = time.perf_counter()
    ctx = _get_ctx()

    if "allocate_borewell_slots" in ctx.executed_tools and ctx.pump_slots is not None:
        return json.dumps({"status": "already_allocated", "slots": len(ctx.pump_slots)})

    if ctx.plots is None:
        score_village_frost_pockets(ctx.cluster_id, ctx.mode)
    assert ctx.plots is not None

    eff_cluster = ctx.cluster_id or cluster_id
    saved_slot_dicts = ctx.repo.get_slots(eff_cluster, ctx.mode)

    if saved_slot_dicts:
        saved_slots = [PumpSlot.model_validate(item) for item in saved_slot_dicts]
        scheduled_plots, pump_slots = sync_plots_with_slots(ctx.plots, saved_slots)
    else:
        scheduled_plots, pump_slots = build_initial_schedule(ctx.plots)

    req = ctx.conflict_request
    if req is not None:
        req_plot_id = str(req["plot_id"])
        req_start = str(req.get("requested_start", ""))
        req_action: Literal["request", "cancel"] = (
            "cancel" if req.get("action") == "cancel" else "request"
        )
    elif conflict_plot_id:
        req_plot_id = conflict_plot_id
        req_start = requested_start
        req_action = "cancel" if action == "cancel" else "request"
    else:
        req_plot_id = ""
        req_start = ""
        req_action = "request"

    if req_plot_id:
        scheduled_plots, pump_slots, resolution = resolve_slot_request(
            scheduled_plots,
            pump_slots,
            plot_id=req_plot_id,
            requested_start=req_start,
            action=req_action,
        )
        ctx.repo.save_slots(eff_cluster, ctx.mode, pump_slots)
        winner_id = resolution.get("winner_plot_id")
        shifted_id = resolution.get("shifted_plot_id")
        summary_en = str(resolution["summary_en"])
        summary_hi = str(resolution["summary_hi"])
    else:
        if not saved_slot_dicts:
            ctx.repo.save_slots(eff_cluster, ctx.mode, pump_slots)
        active_slots = [s for s in pump_slots if s.status != "CANCELLED"]
        prime_holder = next(
            (s.plot_id for s in active_slots if s.start == "17:15" and s.pump_id == "pump-1"),
            active_slots[0].plot_id if active_slots else "none",
        )
        winner_id = prime_holder
        shifted_id = None
        summary_en = (
            f"Scheduled {len(active_slots)} conflict-free borewell slots; "
            f"{prime_holder} holds prime 17:15-18:00 pump-1."
        )
        summary_hi = (
            f"{len(active_slots)} बिना-टकराव बोरवेल स्लॉट तय; "
            f"{prime_holder} को सर्वोत्तम 17:15-18:00 पंप-1 स्लॉट मिला।"
        )

    ctx.plots = scheduled_plots
    ctx.pump_slots = pump_slots
    ctx.executed_tools.add("allocate_borewell_slots")

    record_trace("allocate_borewell_slots", summary_en, summary_hi, start_ts)

    return json.dumps(
        {
            "cluster_id": eff_cluster,
            "winner_plot_id": winner_id,
            "shifted_plot_id": shifted_id,
            "active_slots": sum(1 for s in pump_slots if s.status != "CANCELLED"),
        },
        ensure_ascii=False,
    )


@tool
def generate_agromet_guardrails(plot_id: str) -> str:
    """Generate deterministic bilingual agronomic advisory and guardrails for a plot."""
    start_ts = time.perf_counter()
    ctx = _get_ctx()

    if "generate_agromet_guardrails" in ctx.executed_tools and ctx.advisory is not None:
        return json.dumps({"status": "already_generated", "plot_id": ctx.advisory.plot_id})

    if ctx.plots is None:
        score_village_frost_pockets(ctx.cluster_id, ctx.mode)
    if ctx.pump_slots is None:
        allocate_borewell_slots(ctx.cluster_id)
    assert ctx.plots is not None

    target_plot = _resolve_target_plot(ctx.plots, ctx.selected_plot_id or plot_id)
    advisory = build_agromet_advisory(target_plot)
    ctx.advisory = advisory
    ctx.executed_tools.add("generate_agromet_guardrails")

    slot_label = (
        f"{target_plot.assigned_slot.start}-{target_plot.assigned_slot.end} ({target_plot.assigned_slot.pump_id})"
        if target_plot.assigned_slot is not None
        else "unassigned"
    )
    record_trace(
        "generate_agromet_guardrails",
        (
            f"Built bilingual advisory for {target_plot.id} ({slot_label}) with "
            f"{len(advisory.dont_list)} mandatory anti-smoke/anti-hoeing guardrails."
        ),
        (
            f"{target_plot.id} ({slot_label}) के लिए धुआं-रोधी व निराई-गुड़ाई निषेध सहित "
            f"{len(advisory.dont_list)} अनिवार्य सुरक्षा निर्देश तैयार।"
        ),
        start_ts,
    )

    return json.dumps(
        {
            "plot_id": target_plot.id,
            "slot": slot_label,
            "guardrails_count": len(advisory.dont_list),
        },
        ensure_ascii=False,
    )


@tool
def trigger_post_frost_protocol(plot_id: str, active: bool) -> str:
    """Generate 7-day prune-lock, scouting alerts, and 72-hour PMFBY peril checklist."""
    start_ts = time.perf_counter()
    ctx = _get_ctx()

    if "trigger_post_frost_protocol" in ctx.executed_tools and ctx.post_frost is not None:
        return json.dumps({"status": "already_triggered", "active": ctx.post_frost.active})

    if ctx.plots is None:
        score_village_frost_pockets(ctx.cluster_id, ctx.mode)
    assert ctx.plots is not None

    target_plot = _resolve_target_plot(ctx.plots, ctx.selected_plot_id or plot_id)
    eff_active = ctx.mode == "post_frost"
    now_iso = ctx.cluster_info.evaluated_at if ctx.cluster_info else None
    post_frost = build_post_frost_state(target_plot, active=eff_active, now_iso=now_iso)

    ctx.post_frost = post_frost
    ctx.executed_tools.add("trigger_post_frost_protocol")

    record_trace(
        "trigger_post_frost_protocol",
        (
            f"Post-frost protocol active={post_frost.active}: 7-day no-pruning lock "
            f"({post_frost.prune_lock_days_remaining}d left) and 72-hr PMFBY window "
            f"({post_frost.pmfby_hours_remaining}h left, helpline {post_frost.helpline_primary})."
        ),
        (
            f"पाला-उपरांत प्रोटोकॉल active={post_frost.active}: 7-दिवसीय कटाई रोक "
            f"({post_frost.prune_lock_days_remaining} दिन शेष) व 72-घंटे PMFBY सीमा "
            f"({post_frost.pmfby_hours_remaining} घंटे शेष, हेल्पलाइन {post_frost.helpline_primary})।"
        ),
        start_ts,
    )

    return json.dumps(
        {
            "active": post_frost.active,
            "prune_lock_days_remaining": post_frost.prune_lock_days_remaining,
            "pmfby_hours_remaining": post_frost.pmfby_hours_remaining,
        },
        ensure_ascii=False,
    )


def _normalize_slot_request(
    slot_request: SlotRequestBody | dict[str, Any] | None,
) -> dict[str, Any] | None:
    if slot_request is None:
        return None
    if isinstance(slot_request, SlotRequestBody):
        return slot_request.model_dump(mode="python")
    return dict(slot_request)


def run_palaguard_orchestration(
    repo: PalaGuardRepository,
    cluster_id: str = "bharatpur-01",
    mode: ModeLiteral = "live",
    lang: LangLiteral = "hi",
    plot_id: str = "plot-1",
    slot_request: SlotRequestBody | dict[str, Any] | None = None,
) -> VillageState:
    """Run bounded Strands Agent + Bedrock Nova Lite orchestration with deterministic self-healing."""
    normalized_req = _normalize_slot_request(slot_request)
    ctx = AgentExecutionContext(
        repo=repo,
        cluster_id=cluster_id,
        mode=mode,
        lang=lang,
        selected_plot_id=plot_id,
        conflict_request=normalized_req,
    )
    token = _agent_ctx_var.set(ctx)

    try:
        enable_bedrock = os.getenv("ENABLE_BEDROCK", "false").strip().lower() in {
            "1",
            "true",
            "yes",
        }
        req_plot_id = str(normalized_req["plot_id"]) if normalized_req else ""
        req_start = str(normalized_req.get("requested_start", "")) if normalized_req else ""
        req_action = str(normalized_req.get("action", "request")) if normalized_req else "request"
        is_post_frost = mode == "post_frost"

        if enable_bedrock:
            prompt = (
                f"Orchestrate PalaGuard for cluster_id='{cluster_id}', mode='{mode}', "
                f"lang='{lang}', plot_id='{plot_id}', conflict_plot_id='{req_plot_id}', "
                f"requested_start='{req_start}', action='{req_action}', active={is_post_frost}. "
                "Call the 4 tools once in order and finish."
            )
            try:
                model = _get_bedrock_model()
                agent = Agent(
                    model=model,
                    tools=[
                        score_village_frost_pockets,
                        allocate_borewell_slots,
                        generate_agromet_guardrails,
                        trigger_post_frost_protocol,
                    ],
                    system_prompt=_SYSTEM_PROMPT,
                    callback_handler=None,
                )
                agent(prompt, limits={"turns": 5})
            except ValueError:
                # Re-raise deterministic input/business validation errors (e.g. bad slot/plot)
                raise
            except Exception as exc:
                logger.warning("Bedrock orchestration fallback activated: %s", exc)

        # Self-healing guarantee: ensure all 4 orchestration stages complete deterministically
        if ctx.plots is None or ctx.weather_summary is None or ctx.cluster_info is None:
            score_village_frost_pockets(cluster_id, mode)
        if ctx.pump_slots is None:
            allocate_borewell_slots(cluster_id, req_plot_id, req_start, req_action)
        if ctx.advisory is None:
            generate_agromet_guardrails(plot_id)
        if ctx.post_frost is None:
            trigger_post_frost_protocol(plot_id, is_post_frost)

        assert ctx.cluster_info is not None
        assert ctx.weather_summary is not None
        assert ctx.plots is not None
        assert ctx.pump_slots is not None
        assert ctx.advisory is not None
        assert ctx.post_frost is not None

        return VillageState(
            cluster=ctx.cluster_info,
            weather_summary=ctx.weather_summary,
            timeline_hours=ctx.timeline_hours,
            plots=ctx.plots,
            pump_slots=ctx.pump_slots,
            agromet_advisory=ctx.advisory,
            agent_trace=ctx.trace,
            post_frost=ctx.post_frost,
        )
    finally:
        _agent_ctx_var.reset(token)
