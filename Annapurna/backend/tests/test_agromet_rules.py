"""Unit tests for bilingual agronomic guardrails and PMFBY post-frost rules."""

from __future__ import annotations

from common.models import PlotState
from common.seed_data import get_default_plots
from engines.agromet_rules import build_agromet_advisory, build_post_frost_state
from engines.borewell_scheduler import build_initial_schedule
from engines.frost_scorer import score_village_frost
from engines.open_meteo import get_simulated_frost_forecast


def _scheduled_plots() -> dict[str, PlotState]:
    scored, _ = score_village_frost(
        get_default_plots(), get_simulated_frost_forecast(), mode="simulate_frost"
    )
    scheduled, _ = build_initial_schedule(scored)
    return {p.id: p for p in scheduled}


def test_mustard_red_advisory_headlines_and_mandatory_guardrails() -> None:
    plots = _scheduled_plots()
    advisory = build_agromet_advisory(plots["plot-1"])

    assert advisory.plot_id == "plot-1"
    assert "-0.7°C" in advisory.headline_hi
    assert "-0.7°C" in advisory.headline_en
    assert "5:15–6:00" in advisory.headline_hi
    assert "5:15–6:00 PM" in advisory.headline_en
    assert "सरसों" in advisory.headline_hi
    assert "Mustard" in advisory.headline_en

    do_hi = " ".join(item.hi for item in advisory.do_list)
    do_en = " ".join(item.en for item in advisory.do_list)
    assert "हल्की" in do_hi
    assert "light afternoon irrigation" in do_en.lower()

    dont_hi = " ".join(item.hi for item in advisory.dont_list)
    dont_en = " ".join(item.en for item in advisory.dont_list)

    # Anti-smoke / FAO guardrail
    assert "धुआं" in dont_hi and "FAO" in dont_hi
    assert "smoke" in dont_en.lower() and "FAO" in dont_en

    # Anti-hoeing guardrail
    assert "निराई-गुड़ाई" in dont_hi
    assert "hoe" in dont_en.lower()

    # Anti-direct-plastic-contact guardrail
    assert "प्लास्टिक" in dont_hi
    assert "plastic" in dont_en.lower()

    # 7-day wait before pruning
    assert "7 दिन" in dont_hi
    assert "7 days" in dont_en.lower()

    # Mustard spray guidance
    assert "0.1% सल्फ्यूरिक अम्ल" in advisory.spray_guidance.hi
    assert "500 ppm थायोयूरिया" in advisory.spray_guidance.hi
    assert "0.1% sulphuric acid" in advisory.spray_guidance.en
    assert "500 ppm thiourea" in advisory.spray_guidance.en


def test_crop_specific_advisories_for_gram_potato_tomato_and_wheat() -> None:
    plots = _scheduled_plots()

    # Gram also gets 0.1% sulphuric acid / 500 ppm thiourea guidance
    gram_adv = build_agromet_advisory(plots["plot-6"])
    assert "0.1% sulphuric acid" in gram_adv.spray_guidance.en
    assert "500 ppm थायोयूरिया" in gram_adv.spray_guidance.hi

    # Potato & Tomato get bamboo/cloth cover guidance + Late Blight vigilance
    for pid in ("plot-2", "plot-5"):
        veg_adv = build_agromet_advisory(plots[pid])
        do_hi = " ".join(item.hi for item in veg_adv.do_list)
        do_en = " ".join(item.en for item in veg_adv.do_list)
        assert "जूट" in do_hi or "सूती" in do_hi
        assert "bamboo" in do_en.lower() and "cloth" in do_en.lower()
        assert "पछेती झुलसा" in veg_adv.spray_guidance.hi
        assert "Late Blight" in veg_adv.spray_guidance.en

    # Wheat GREEN holds irrigation & requires no emergency spray
    wheat_adv = build_agromet_advisory(plots["plot-8"])
    assert "सिंचाई रोकें" in wheat_adv.headline_hi
    assert "hold irrigation" in wheat_adv.headline_en.lower()
    assert "आवश्यकता नहीं" in wheat_adv.spray_guidance.hi
    assert "no emergency frost spray" in wheat_adv.spray_guidance.en.lower()


def test_post_frost_state_pmfby_checklist_scouting_and_active_flag() -> None:
    plots = _scheduled_plots()

    inactive_state = build_post_frost_state(
        plots["plot-1"], active=False, now_iso="2026-12-17T08:00:00+05:30"
    )
    assert inactive_state.active is False
    assert inactive_state.helpline_primary == "14447"
    assert inactive_state.prune_lock_days_remaining == 6

    active_state = build_post_frost_state(
        plots["plot-1"], active=True, now_iso="2026-12-17T08:00:00+05:30"
    )
    assert active_state.active is True
    assert active_state.frost_event_iso == "2026-12-16T04:30:00+05:30"
    assert active_state.days_since_frost == 1
    assert active_state.prune_lock_days_remaining == 6
    assert active_state.pmfby_hours_remaining == 68
    assert active_state.helpline_primary == "14447"
    assert active_state.helpline_secondary == "1800-200-7710"

    alerts_hi = " ".join(f"{a.pest_hi} {a.action_hi}" for a in active_state.scouting_alerts)
    alerts_en = " ".join(f"{a.pest_en} {a.action_en}" for a in active_state.scouting_alerts)
    assert "माहू" in alerts_hi and "पछेती झुलसा" in alerts_hi
    assert "Aphids" in alerts_en and "Late Blight" in alerts_en

    # Mandatory PMFBY 72-hr, Crop Insurance App, pmfby.gov.in, 14447, written confirmation
    for text, required_tokens in (
        (
            active_state.peril_notice_hi,
            ["72 घंटे", "Crop Insurance App", "pmfby.gov.in", "14447", "लिखित पुष्टि", "7 दिन"],
        ),
        (
            active_state.peril_notice_en,
            ["72 hours", "Crop Insurance App", "pmfby.gov.in", "14447", "written confirmation", "Wait 7 days"],
        ),
    ):
        for token in required_tokens:
            assert token in text
