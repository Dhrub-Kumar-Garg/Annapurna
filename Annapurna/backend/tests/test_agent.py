"""Tests for Strands Agents + Bedrock Nova Lite orchestrator and self-healing."""

from __future__ import annotations

import pytest
from botocore.exceptions import ClientError
from strands.models import BedrockModel

import agent.palaguard_agent as pa
from common.db import PalaGuardRepository
from common.models import SlotRequestBody, VillageState


@pytest.fixture(autouse=True)
def _reset_bedrock_singleton(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(pa, "_bedrock_model", None)


@pytest.fixture
def _mock_dem(monkeypatch: pytest.MonkeyPatch) -> None:
    """Avoid external network latency in unit tests by stubbing DEM elevation fetch."""

    def fake_dem(plots):
        return {
            (p["id"] if isinstance(p, dict) else p.id): {
                "elevation_m": float(p["elevation_m"] if isinstance(p, dict) else p.elevation_m),
                "raw_tpi_m": -0.05,
            }
            for p in plots
        }

    monkeypatch.setattr(pa, "fetch_plot_elevation_tpi", fake_dem)


def test_orchestration_simulate_frost_and_slot_conflict_without_bedrock(
    monkeypatch: pytest.MonkeyPatch,
    _mock_dem: None,
) -> None:
    monkeypatch.setenv("ENABLE_BEDROCK", "false")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "true")

    repo = PalaGuardRepository()

    state = pa.run_palaguard_orchestration(
        repo=repo,
        cluster_id="bharatpur-01",
        mode="simulate_frost",
        lang="hi",
        plot_id="plot-1",
    )

    assert isinstance(state, VillageState)
    assert state.cluster.id == "bharatpur-01"
    assert state.cluster.mode == "simulate_frost"
    assert len(state.plots) == 8
    assert len(state.pump_slots) == 8
    assert state.post_frost.active is False

    # Verify 4 ordered trace steps
    assert [step.step for step in state.agent_trace] == [1, 2, 3, 4]
    assert [step.tool for step in state.agent_trace] == [
        "score_village_frost_pockets",
        "allocate_borewell_slots",
        "generate_agromet_guardrails",
        "trigger_post_frost_protocol",
    ]
    for step in state.agent_trace:
        assert step.duration_ms >= 1
        assert step.summary_en.strip()
        assert step.summary_hi.strip()

    plots_by_id = {p.id: p for p in state.plots}
    assert plots_by_id["plot-1"].risk_level == "RED"
    assert plots_by_id["plot-1"].min_canopy_c == -0.7
    assert plots_by_id["plot-1"].assigned_slot is not None
    assert plots_by_id["plot-1"].assigned_slot.start == "17:15"
    assert plots_by_id["plot-1"].assigned_slot.pump_id == "pump-1"

    # Now simulate 16:30 slot conflict where plot-3 displaces plot-7
    conflict_body = SlotRequestBody(
        plot_id="plot-3",
        requested_start="16:30",
        action="request",
        mode="simulate_frost",
        lang="hi",
    )
    conflict_state = pa.run_palaguard_orchestration(
        repo=repo,
        cluster_id="bharatpur-01",
        mode="simulate_frost",
        lang="hi",
        plot_id="plot-3",
        slot_request=conflict_body,
    )

    assert [step.step for step in conflict_state.agent_trace] == [1, 2, 3, 4]
    alloc_step = conflict_state.agent_trace[1]
    assert "plot-3" in alloc_step.summary_en
    assert "plot-7" in alloc_step.summary_en

    c_plots = {p.id: p for p in conflict_state.plots}
    assert c_plots["plot-3"].assigned_slot is not None
    assert c_plots["plot-3"].assigned_slot.start == "16:30"
    assert c_plots["plot-3"].assigned_slot.pump_id == "pump-2"
    assert c_plots["plot-3"].assigned_slot.status == "CONFIRMED"

    assert c_plots["plot-7"].assigned_slot is not None
    assert c_plots["plot-7"].assigned_slot.start == "15:00"
    assert c_plots["plot-7"].assigned_slot.pump_id == "pump-2"
    assert c_plots["plot-7"].assigned_slot.status == "SHIFTED"


def test_orchestration_post_frost_mode_activates_protocol(
    monkeypatch: pytest.MonkeyPatch,
    _mock_dem: None,
) -> None:
    monkeypatch.setenv("ENABLE_BEDROCK", "false")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "true")

    repo = PalaGuardRepository()
    state = pa.run_palaguard_orchestration(
        repo=repo,
        cluster_id="bharatpur-01",
        mode="post_frost",
        lang="hi",
        plot_id="plot-2",
    )
    assert state.post_frost.active is True
    assert state.post_frost.prune_lock_days_remaining == 6
    assert state.post_frost.pmfby_hours_remaining == 68
    assert state.agromet_advisory.plot_id == "plot-2"


def test_bedrock_client_error_throttling_triggers_self_healing_fallback(
    monkeypatch: pytest.MonkeyPatch,
    _mock_dem: None,
    caplog: pytest.LogCaptureFixture,
) -> None:
    monkeypatch.setenv("ENABLE_BEDROCK", "true")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "true")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")

    stream_calls = 0

    class _ThrottledBedrockModel(BedrockModel):
        async def stream(self, *args, **kwargs):
            nonlocal stream_calls
            stream_calls += 1
            raise ClientError(
                {
                    "Error": {
                        "Code": "ThrottlingException",
                        "Message": "Too many requests, please wait before trying again.",
                    }
                },
                "ConverseStream",
            )
            yield  # pragma: no cover

    monkeypatch.setattr(pa, "BedrockModel", _ThrottledBedrockModel)

    repo = PalaGuardRepository()
    with caplog.at_level("WARNING"):
        state = pa.run_palaguard_orchestration(
            repo=repo,
            cluster_id="bharatpur-01",
            mode="simulate_frost",
            lang="en",
            plot_id="plot-1",
        )

    assert stream_calls >= 1
    assert any("ThrottlingException" in rec.message for rec in caplog.records)
    assert isinstance(state, VillageState)
    assert [step.step for step in state.agent_trace] == [1, 2, 3, 4]
    assert [step.tool for step in state.agent_trace] == [
        "score_village_frost_pockets",
        "allocate_borewell_slots",
        "generate_agromet_guardrails",
        "trigger_post_frost_protocol",
    ]
    assert len(state.plots) == 8
    assert len(state.pump_slots) == 8
    assert state.agromet_advisory.plot_id == "plot-1"


def test_bedrock_partial_execution_before_throttle_heals_remaining_steps(
    monkeypatch: pytest.MonkeyPatch,
    _mock_dem: None,
) -> None:
    monkeypatch.setenv("ENABLE_BEDROCK", "true")
    monkeypatch.setenv("LOCAL_IN_MEMORY", "true")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_REGION", "ap-south-1")

    stream_calls = 0

    class _PartialFailingModel(BedrockModel):
        async def stream(self, *args, **kwargs):
            nonlocal stream_calls
            stream_calls += 1
            # Simulate tool 1 running before Bedrock throttles on subsequent turn
            pa.score_village_frost_pockets("bharatpur-01", "simulate_frost")
            raise ClientError(
                {"Error": {"Code": "ThrottlingException", "Message": "Rate exceeded"}},
                "ConverseStream",
            )
            yield  # pragma: no cover

    monkeypatch.setattr(pa, "BedrockModel", _PartialFailingModel)

    repo = PalaGuardRepository()
    state = pa.run_palaguard_orchestration(
        repo=repo,
        cluster_id="bharatpur-01",
        mode="simulate_frost",
        lang="hi",
        plot_id="plot-1",
    )

    assert stream_calls >= 1
    # Step 1 ran inside stream(), steps 2-4 healed cleanly with zero duplicate steps
    assert [step.step for step in state.agent_trace] == [1, 2, 3, 4]
    assert [step.tool for step in state.agent_trace] == [
        "score_village_frost_pockets",
        "allocate_borewell_slots",
        "generate_agromet_guardrails",
        "trigger_post_frost_protocol",
    ]
