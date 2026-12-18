"""Unit tests for Engine 2 shared borewell & feeder slot scheduler."""

from __future__ import annotations

import pytest

from common.models import PlotState, PumpSlot
from common.seed_data import get_default_plots
from engines.borewell_scheduler import build_initial_schedule, resolve_slot_request
from engines.frost_scorer import score_village_frost
from engines.open_meteo import get_simulated_frost_forecast


def _assert_invariants(plots: list[PlotState], slots: list[PumpSlot]) -> None:
    active_slots = [s for s in slots if s.status != "CANCELLED"]
    pump_start_keys = [(s.pump_id, s.start) for s in active_slots]
    assert len(pump_start_keys) == len(set(pump_start_keys)), "Collision on (pump_id, start)"

    active_plot_ids = [s.plot_id for s in active_slots]
    assert len(active_plot_ids) == len(set(active_plot_ids)), "Duplicate active slot for plot"

    active_by_plot = {s.plot_id: s for s in active_slots}
    for plot in plots:
        if plot.id in active_by_plot:
            slot = active_by_plot[plot.id]
            assert plot.assigned_slot is not None
            assert plot.assigned_slot.slot_id == slot.slot_id
            assert plot.assigned_slot.pump_id == slot.pump_id
            assert plot.assigned_slot.start == slot.start
            assert plot.assigned_slot.end == slot.end
            assert plot.assigned_slot.status == slot.status
        else:
            assert plot.assigned_slot is None


def _scored_simulate_frost_plots() -> list[PlotState]:
    plots = get_default_plots()
    forecast = get_simulated_frost_forecast()
    scored, _ = score_village_frost(plots, forecast, mode="simulate_frost")
    return scored


def test_initial_schedule_no_collisions_and_plot1_prime_slot() -> None:
    scored = _scored_simulate_frost_plots()
    plots, slots = build_initial_schedule(scored)

    _assert_invariants(plots, slots)
    assert len(slots) == 8

    by_id = {p.id: p for p in plots}
    assert by_id["plot-1"].assigned_slot is not None
    assert by_id["plot-1"].assigned_slot.pump_id == "pump-1"
    assert by_id["plot-1"].assigned_slot.start == "17:15"
    assert by_id["plot-1"].assigned_slot.end == "18:00"
    assert by_id["plot-1"].assigned_slot.status == "CONFIRMED"

    assert by_id["plot-7"].assigned_slot is not None
    assert by_id["plot-7"].assigned_slot.pump_id == "pump-2"
    assert by_id["plot-7"].assigned_slot.start == "16:30"


def test_plot3_requests_1630_displaces_plot7_to_1500_pump2() -> None:
    scored = _scored_simulate_frost_plots()
    plots, slots = build_initial_schedule(scored)

    updated_plots, updated_slots, summary = resolve_slot_request(
        plots, slots, plot_id="plot-3", requested_start="16:30", action="request"
    )
    _assert_invariants(updated_plots, updated_slots)

    by_id = {p.id: p for p in updated_plots}
    assert by_id["plot-3"].assigned_slot is not None
    assert by_id["plot-3"].assigned_slot.start == "16:30"
    assert by_id["plot-3"].assigned_slot.pump_id == "pump-2"
    assert by_id["plot-3"].assigned_slot.status == "CONFIRMED"

    assert by_id["plot-7"].assigned_slot is not None
    assert by_id["plot-7"].assigned_slot.start == "15:00"
    assert by_id["plot-7"].assigned_slot.pump_id == "pump-2"
    assert by_id["plot-7"].assigned_slot.status == "SHIFTED"

    assert summary["winner_plot_id"] == "plot-3"
    assert summary["shifted_plot_id"] == "plot-7"
    assert summary["summary_en"]
    assert summary["summary_hi"]


def test_low_priority_plot8_cannot_displace_plot1_or_plot2_at_1715() -> None:
    scored = _scored_simulate_frost_plots()
    plots, slots = build_initial_schedule(scored)

    updated_plots, updated_slots, summary = resolve_slot_request(
        plots, slots, plot_id="plot-8", requested_start="17:15", action="request"
    )
    _assert_invariants(updated_plots, updated_slots)

    by_id = {p.id: p for p in updated_plots}
    assert by_id["plot-1"].assigned_slot is not None
    assert by_id["plot-1"].assigned_slot.start == "17:15"
    assert by_id["plot-1"].assigned_slot.pump_id == "pump-1"

    assert by_id["plot-2"].assigned_slot is not None
    assert by_id["plot-2"].assigned_slot.start == "17:15"
    assert by_id["plot-2"].assigned_slot.pump_id == "pump-2"

    assert by_id["plot-8"].assigned_slot is not None
    assert by_id["plot-8"].assigned_slot.start != "17:15"
    assert by_id["plot-8"].assigned_slot.status == "SHIFTED"
    assert summary["shifted_plot_id"] == "plot-8"


def test_cancel_plot1_promotes_next_highest_priority_plot() -> None:
    scored = _scored_simulate_frost_plots()
    plots, slots = build_initial_schedule(scored)

    updated_plots, updated_slots, summary = resolve_slot_request(
        plots, slots, plot_id="plot-1", requested_start="", action="cancel"
    )
    _assert_invariants(updated_plots, updated_slots)

    by_id = {p.id: p for p in updated_plots}
    assert by_id["plot-1"].assigned_slot is None

    cancelled = [s for s in updated_slots if s.plot_id == "plot-1"]
    assert len(cancelled) == 1
    assert cancelled[0].status == "CANCELLED"

    # plot-3 (110.6) was highest-priority plot in an earlier window (15:45)
    assert by_id["plot-3"].assigned_slot is not None
    assert by_id["plot-3"].assigned_slot.start == "17:15"
    assert by_id["plot-3"].assigned_slot.pump_id == "pump-1"
    assert by_id["plot-3"].assigned_slot.status == "CONFIRMED"
    assert summary["winner_plot_id"] == "plot-3"


def test_open_lane_request_and_validation_errors() -> None:
    scored = _scored_simulate_frost_plots()
    plots, slots = build_initial_schedule(scored)

    # 15:00 pump-2 is initially open -> plot-8 can take it directly
    updated_plots, updated_slots, summary = resolve_slot_request(
        plots, slots, plot_id="plot-8", requested_start="15:00", action="request"
    )
    _assert_invariants(updated_plots, updated_slots)
    by_id = {p.id: p for p in updated_plots}
    assert by_id["plot-8"].assigned_slot is not None
    assert by_id["plot-8"].assigned_slot.start == "15:00"
    assert by_id["plot-8"].assigned_slot.pump_id == "pump-2"
    assert by_id["plot-8"].assigned_slot.status == "CONFIRMED"
    assert summary["winner_plot_id"] == "plot-8"

    with pytest.raises(ValueError, match="Unknown plot_id"):
        resolve_slot_request(plots, slots, plot_id="plot-99", requested_start="15:00", action="request")

    with pytest.raises(ValueError, match="Invalid requested_start"):
        resolve_slot_request(plots, slots, plot_id="plot-3", requested_start="19:00", action="request")


def test_resolve_slot_request_refreshes_stale_cached_priority_scores() -> None:
    scored = _scored_simulate_frost_plots()
    plots, slots = build_initial_schedule(scored)

    # Inject an artificially inflated stale priority score on cached plot-7 slot
    for s in slots:
        if s.plot_id == "plot-7":
            s.priority_score = 999.0

    updated_plots, updated_slots, summary = resolve_slot_request(
        plots, slots, plot_id="plot-3", requested_start="16:30", action="request"
    )
    _assert_invariants(updated_plots, updated_slots)
    assert summary["winner_plot_id"] == "plot-3"
    assert summary["shifted_plot_id"] == "plot-7"
