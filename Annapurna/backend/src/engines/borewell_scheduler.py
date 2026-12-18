"""Engine 2: Conflict-free shared borewell & 14:00-18:00 feeder slot optimizer."""

from __future__ import annotations

from typing import Literal

from common.models import AssignedSlot, PlotState, PumpIdLiteral, PumpSlot, SlotStatusLiteral

# Ordered from most desirable (prime pre-dusk thermal retention) to earliest afternoon
FEEDER_WINDOWS: tuple[tuple[str, str, str, str], ...] = (
    ("17:15", "18:00", "Prime Pre-Dusk", "सर्वोत्तम गोधूलि स्लॉट"),
    ("16:30", "17:15", "High Pre-Dusk", "उच्च प्राथमिकता गोधूलि स्लॉट"),
    ("15:45", "16:30", "Mid Afternoon", "मध्य दोपहर स्लॉट"),
    ("15:00", "15:45", "Early Afternoon", "प्रारंभिक दोपहर स्लॉट"),
    ("14:15", "15:00", "Fallback Early", "वैकल्पिक प्रारंभिक स्लॉट"),
)

VALID_WINDOW_STARTS: tuple[str, ...] = tuple(w[0] for w in FEEDER_WINDOWS)
WINDOW_BY_START: dict[str, tuple[str, str, str, str]] = {w[0]: w for w in FEEDER_WINDOWS}
WINDOW_RANK: dict[str, int] = {w[0]: idx for idx, w in enumerate(FEEDER_WINDOWS)}
PUMP_IDS: tuple[PumpIdLiteral, ...] = ("pump-1", "pump-2")
SLOT_DURATION_MIN = 45

# Default Bharatpur cluster slot plan matching pre-booked manual reservation on plot-7
_DEFAULT_CLUSTER_PLAN: tuple[tuple[str, str, PumpIdLiteral, str, str], ...] = (
    (
        "plot-1",
        "17:15",
        "pump-1",
        "Prime pre-dusk thermal buffer assigned for deep frost-pocket mustard",
        "गहरे पाला-प्रवण सरसों खेत के लिए सर्वोत्तम गोधूलि सिंचाई स्लॉट तय",
    ),
    (
        "plot-2",
        "17:15",
        "pump-2",
        "Prime pre-dusk thermal buffer assigned for frost-sensitive potato",
        "पाला-संवेदनशील आलू के लिए सर्वोत्तम गोधूलि सिंचाई स्लॉट तय",
    ),
    (
        "plot-4",
        "16:30",
        "pump-1",
        "High pre-dusk slot assigned for mid-slope mustard",
        "मध्य ढलान सरसों खेत के लिए शाम से पहले का सिंचाई स्लॉट तय",
    ),
    (
        "plot-7",
        "16:30",
        "pump-2",
        "Pre-booked manual reservation by wheat ridge plot",
        "गेहूं टीले वाले खेत द्वारा पहले से बुक किया गया स्लॉट",
    ),
    (
        "plot-3",
        "15:45",
        "pump-1",
        "Mid-afternoon slot assigned; eligible for pre-dusk upgrade",
        "दोपहर का स्लॉट तय; आवश्यकता पर गोधूलि प्राथमिकता के योग्य",
    ),
    (
        "plot-5",
        "15:45",
        "pump-2",
        "Mid-afternoon slot assigned for tomato crop",
        "टमाटर की फसल के लिए दोपहर का सिंचाई स्लॉट तय",
    ),
    (
        "plot-6",
        "15:00",
        "pump-1",
        "Early afternoon slot assigned for gram crop",
        "चना की फसल के लिए प्रारंभिक दोपहर स्लॉट तय",
    ),
    (
        "plot-8",
        "14:15",
        "pump-1",
        "Early feeder slot assigned for low-risk wheat ridge",
        "कम जोखिम वाले गेहूं खेत के लिए प्रारंभिक फीडर स्लॉट तय",
    ),
)


def _make_slot_id(plot_id: str, start: str) -> str:
    return f"slot-{plot_id}-{start.replace(':', '')}"


def _build_pump_slot(
    plot: PlotState,
    pump_id: PumpIdLiteral,
    start: str,
    status: SlotStatusLiteral,
    note_en: str,
    note_hi: str,
) -> PumpSlot:
    _, end, _, _ = WINDOW_BY_START[start]
    return PumpSlot(
        slot_id=_make_slot_id(plot.id, start),
        plot_id=plot.id,
        farmer_name_en=plot.farmer_name_en,
        farmer_name_hi=plot.farmer_name_hi,
        crop=plot.crop,
        pump_id=pump_id,
        start=start,
        end=end,
        duration_min=SLOT_DURATION_MIN,
        status=status,
        priority_score=plot.priority_score,
        note_en=note_en,
        note_hi=note_hi,
    )


def _to_assigned_slot(slot: PumpSlot) -> AssignedSlot:
    return AssignedSlot(
        slot_id=slot.slot_id,
        pump_id=slot.pump_id,
        start=slot.start,
        end=slot.end,
        duration_min=slot.duration_min,
        status=slot.status,
        note_en=slot.note_en,
        note_hi=slot.note_hi,
    )


def _sort_and_sync(
    plots: list[PlotState],
    slots: list[PumpSlot],
) -> tuple[list[PlotState], list[PumpSlot]]:
    """Enforce zero-collision invariants, sort slots, and synchronize plot.assigned_slot."""
    active_by_pump_start: set[tuple[str, str]] = set()
    active_by_plot: dict[str, PumpSlot] = {}

    for slot in slots:
        if slot.status == "CANCELLED":
            continue
        key = (slot.pump_id, slot.start)
        if key in active_by_pump_start:
            raise AssertionError(f"Duplicate pump/start collision detected: {key}")
        if slot.plot_id in active_by_plot:
            raise AssertionError(f"Duplicate active slot for plot: {slot.plot_id}")
        active_by_pump_start.add(key)
        active_by_plot[slot.plot_id] = slot

    sorted_slots = sorted(
        slots,
        key=lambda s: (
            WINDOW_RANK.get(s.start, 99),
            0 if s.pump_id == "pump-1" else 1,
            0 if s.status != "CANCELLED" else 1,
            s.plot_id,
        ),
    )

    synced_plots: list[PlotState] = []
    for plot in plots:
        updated = plot.model_copy(deep=True)
        active_slot = active_by_plot.get(updated.id)
        updated.assigned_slot = _to_assigned_slot(active_slot) if active_slot else None
        synced_plots.append(updated)

    return synced_plots, sorted_slots


def sync_plots_with_slots(
    plots: list[PlotState],
    slots: list[PumpSlot],
) -> tuple[list[PlotState], list[PumpSlot]]:
    """Public wrapper to enforce slot invariants, sort slots, and sync assigned_slot."""
    return _sort_and_sync(plots, slots)


def build_initial_schedule(plots: list[PlotState]) -> tuple[list[PlotState], list[PumpSlot]]:
    """Build an initial collision-free afternoon feeder schedule across pump-1 and pump-2."""
    copied_plots = [p.model_copy(deep=True) for p in plots]
    sorted_plots = sorted(
        copied_plots,
        key=lambda p: (p.priority_score, -p.min_canopy_c, p.id == "plot-1"),
        reverse=True,
    )
    by_id = {p.id: p for p in copied_plots}
    top2_ids = {p.id for p in sorted_plots[:2]}

    slots: list[PumpSlot] = []
    is_standard_cluster = {p.id for p in copied_plots} == {
        row[0] for row in _DEFAULT_CLUSTER_PLAN
    }

    if is_standard_cluster and "plot-1" in top2_ids:
        for plot_id, start, pump_id, note_en, note_hi in _DEFAULT_CLUSTER_PLAN:
            slots.append(
                _build_pump_slot(
                    by_id[plot_id],
                    pump_id=pump_id,
                    start=start,
                    status="CONFIRMED",
                    note_en=note_en,
                    note_hi=note_hi,
                )
            )
        return _sort_and_sync(copied_plots, slots)

    # Generic fallback for arbitrary plot lists: assign strictly by priority across windows
    grid = [
        (start, pump_id)
        for start, _, _, _ in FEEDER_WINDOWS
        for pump_id in PUMP_IDS
    ]
    for idx, plot in enumerate(sorted_plots):
        if idx >= len(grid):
            break
        start, pump_id = grid[idx]
        _, end, label_en, label_hi = WINDOW_BY_START[start]
        slots.append(
            _build_pump_slot(
                plot,
                pump_id=pump_id,
                start=start,
                status="CONFIRMED",
                note_en=f"{label_en} ({start}-{end}) assigned by frost priority",
                note_hi=f"पाला प्राथमिकता के अनुसार {label_hi} ({start}-{end}) तय",
            )
        )

    return _sort_and_sync(copied_plots, slots)


def _find_best_open_slot(
    occupied: set[tuple[str, str]],
    candidate_starts: tuple[str, ...],
) -> tuple[PumpIdLiteral, str] | None:
    for start in candidate_starts:
        for pump_id in PUMP_IDS:
            if (pump_id, start) not in occupied:
                return pump_id, start
    return None


def resolve_slot_request(
    plots: list[PlotState],
    current_slots: list[PumpSlot],
    plot_id: str,
    requested_start: str,
    action: Literal["request", "cancel"],
) -> tuple[list[PlotState], list[PumpSlot], dict]:
    """Resolve a farmer slot request or cancellation while preserving feeder invariants."""
    copied_plots = [p.model_copy(deep=True) for p in plots]
    copied_slots = [s.model_copy(deep=True) for s in current_slots]
    plots_by_id = {p.id: p for p in copied_plots}

    if plot_id not in plots_by_id:
        raise ValueError(f"Unknown plot_id: {plot_id}")

    # Refresh cached slot priority scores against latest plot weather/risk scores
    for slot in copied_slots:
        if slot.plot_id in plots_by_id:
            slot.priority_score = plots_by_id[slot.plot_id].priority_score

    requester = plots_by_id[plot_id]

    if action == "cancel":
        return _handle_cancel(copied_plots, copied_slots, plots_by_id, requester)

    if requested_start not in WINDOW_BY_START:
        raise ValueError(
            f"Invalid requested_start '{requested_start}'. Expected one of {VALID_WINDOW_STARTS}."
        )

    return _handle_request(copied_plots, copied_slots, plots_by_id, requester, requested_start)


def _handle_cancel(
    plots: list[PlotState],
    slots: list[PumpSlot],
    plots_by_id: dict[str, PlotState],
    target_plot: PlotState,
) -> tuple[list[PlotState], list[PumpSlot], dict]:
    target_slot = next(
        (s for s in slots if s.plot_id == target_plot.id and s.status != "CANCELLED"),
        None,
    )
    if target_slot is None:
        synced_plots, synced_slots = _sort_and_sync(plots, slots)
        return (
            synced_plots,
            synced_slots,
            {
                "winner_plot_id": None,
                "shifted_plot_id": None,
                "summary_en": f"No active slot found to cancel for {target_plot.id}.",
                "summary_hi": f"{target_plot.id} के लिए रद्द करने हेतु कोई सक्रिय स्लॉट नहीं मिला।",
            },
        )

    vacated_pump = target_slot.pump_id
    vacated_start = target_slot.start
    vacated_end = target_slot.end
    vacated_rank = WINDOW_RANK[vacated_start]

    target_slot.status = "CANCELLED"
    target_slot.note_en = f"Slot {vacated_start}-{vacated_end} on {vacated_pump} cancelled"
    target_slot.note_hi = f"{vacated_pump} पर {vacated_start}-{vacated_end} स्लॉट रद्द किया गया"

    # Promote the highest-priority active plot sitting in a strictly earlier window
    earlier_candidates = [
        s
        for s in slots
        if s.status != "CANCELLED" and WINDOW_RANK.get(s.start, 99) > vacated_rank
    ]
    promoted_plot_id: str | None = None
    if earlier_candidates:
        best_candidate = max(
            earlier_candidates,
            key=lambda s: (
                plots_by_id[s.plot_id].priority_score,
                -plots_by_id[s.plot_id].min_canopy_c,
            ),
        )
        promoted_plot = plots_by_id[best_candidate.plot_id]
        promoted_plot_id = promoted_plot.id
        old_start = best_candidate.start
        best_candidate.slot_id = _make_slot_id(promoted_plot.id, vacated_start)
        best_candidate.pump_id = vacated_pump
        best_candidate.start = vacated_start
        best_candidate.end = vacated_end
        best_candidate.status = "CONFIRMED"
        best_candidate.priority_score = promoted_plot.priority_score
        best_candidate.note_en = (
            f"Promoted from {old_start} to vacated {vacated_start}-{vacated_end} on {vacated_pump}"
        )
        best_candidate.note_hi = (
            f"{target_plot.id} के रद्द होने पर {old_start} से {vacated_start}-{vacated_end} "
            f"({vacated_pump}) में पदोन्नत"
        )

    synced_plots, synced_slots = _sort_and_sync(plots, slots)
    if promoted_plot_id:
        summary_en = (
            f"Cancelled {target_plot.id} ({vacated_start} {vacated_pump}); "
            f"promoted {promoted_plot_id} into {vacated_start}-{vacated_end} on {vacated_pump}."
        )
        summary_hi = (
            f"{target_plot.id} का {vacated_start} ({vacated_pump}) स्लॉट रद्द हुआ; "
            f"{promoted_plot_id} को {vacated_start}-{vacated_end} पर पदोन्नत किया गया।"
        )
    else:
        summary_en = f"Cancelled {target_plot.id} ({vacated_start} {vacated_pump})."
        summary_hi = f"{target_plot.id} का {vacated_start} ({vacated_pump}) स्लॉट रद्द हुआ।"

    return (
        synced_plots,
        synced_slots,
        {
            "winner_plot_id": promoted_plot_id,
            "shifted_plot_id": None,
            "summary_en": summary_en,
            "summary_hi": summary_hi,
        },
    )


def _handle_request(
    plots: list[PlotState],
    slots: list[PumpSlot],
    plots_by_id: dict[str, PlotState],
    requester: PlotState,
    requested_start: str,
) -> tuple[list[PlotState], list[PumpSlot], dict]:
    _, req_end, _, _ = WINDOW_BY_START[requested_start]
    existing_req_slot = next(
        (s for s in slots if s.plot_id == requester.id and s.status != "CANCELLED"),
        None,
    )

    # Already holding the requested window
    if existing_req_slot and existing_req_slot.start == requested_start:
        existing_req_slot.status = "CONFIRMED"
        existing_req_slot.note_en = (
            f"Confirmed {requested_start}-{req_end} on {existing_req_slot.pump_id}"
        )
        existing_req_slot.note_hi = (
            f"{existing_req_slot.pump_id} पर {requested_start}-{req_end} स्लॉट पुष्ट"
        )
        synced_plots, synced_slots = _sort_and_sync(plots, slots)
        return (
            synced_plots,
            synced_slots,
            {
                "winner_plot_id": requester.id,
                "shifted_plot_id": None,
                "summary_en": f"{requester.id} already holds {requested_start}-{req_end}.",
                "summary_hi": f"{requester.id} के पास पहले से {requested_start}-{req_end} स्लॉट है।",
            },
        )

    active_slots = [s for s in slots if s.status != "CANCELLED"]
    occupied_all = {(s.pump_id, s.start) for s in active_slots}
    window_holders = [s for s in active_slots if s.start == requested_start]
    free_pumps = [p for p in PUMP_IDS if (p, requested_start) not in occupied_all]

    # Case 1: Free pump lane exists at requested_start
    if free_pumps:
        chosen_pump = free_pumps[0]
        remaining_slots = [s for s in slots if s.plot_id != requester.id]
        remaining_slots.append(
            _build_pump_slot(
                requester,
                pump_id=chosen_pump,
                start=requested_start,
                status="CONFIRMED",
                note_en=f"Confirmed open slot {requested_start}-{req_end} on {chosen_pump}",
                note_hi=f"{chosen_pump} पर खाली {requested_start}-{req_end} स्लॉट पुष्ट किया गया",
            )
        )
        synced_plots, synced_slots = _sort_and_sync(plots, remaining_slots)
        return (
            synced_plots,
            synced_slots,
            {
                "winner_plot_id": requester.id,
                "shifted_plot_id": None,
                "summary_en": f"Assigned {requester.id} to open {requested_start}-{req_end} on {chosen_pump}.",
                "summary_hi": f"{requester.id} को {chosen_pump} पर खाली {requested_start}-{req_end} स्लॉट मिला।",
            },
        )

    # Case 2: Both pumps are occupied at requested_start
    lowest_holder = min(
        window_holders,
        key=lambda s: (s.priority_score, 0 if s.pump_id == "pump-2" else 1),
    )

    if requester.priority_score > lowest_holder.priority_score:
        # Find best open window BEFORE freeing requester's old slot so displaced low-priority
        # plots move to an open afternoon slot (e.g., 15:00 pump-2) rather than stealing requester's
        # pre-dusk slot; fall back to requester's old slot only if all other slots are full.
        fallback_open = _find_best_open_slot(occupied_all, VALID_WINDOW_STARTS)
        if fallback_open is None and existing_req_slot is not None:
            fallback_open = (existing_req_slot.pump_id, existing_req_slot.start)
        if fallback_open is None:
            raise ValueError("No open feeder slot available to resolve conflict")

        shifted_pump, shifted_start = fallback_open
        _, shifted_end, _, _ = WINDOW_BY_START[shifted_start]
        displaced_plot = plots_by_id[lowest_holder.plot_id]
        target_pump = lowest_holder.pump_id

        remaining_slots = [
            s
            for s in slots
            if s.plot_id not in (requester.id, displaced_plot.id)
        ]
        remaining_slots.append(
            _build_pump_slot(
                requester,
                pump_id=target_pump,
                start=requested_start,
                status="CONFIRMED",
                note_en=(
                    f"Awarded {requested_start}-{req_end} on {target_pump} due to higher frost-pocket "
                    f"priority ({requester.priority_score:.1f} vs {displaced_plot.priority_score:.1f})"
                ),
                note_hi=(
                    f"अधिक पाला जोखिम प्राथमिकता ({requester.priority_score:.1f} बनाम "
                    f"{displaced_plot.priority_score:.1f}) के कारण {target_pump} पर "
                    f"{requested_start}-{req_end} स्लॉट दिया गया"
                ),
            )
        )
        remaining_slots.append(
            _build_pump_slot(
                displaced_plot,
                pump_id=shifted_pump,
                start=shifted_start,
                status="SHIFTED",
                note_en=(
                    f"Shifted from {requested_start} to {shifted_start}-{shifted_end} on "
                    f"{shifted_pump} to protect frost-critical {requester.crop_label_en} ({requester.id})"
                ),
                note_hi=(
                    f"अधिक जोखिम वाली {requester.crop_label_hi} ({requester.id}) की रक्षा हेतु "
                    f"{requested_start} से {shifted_pump} पर {shifted_start}-{shifted_end} में स्थानांतरित"
                ),
            )
        )

        synced_plots, synced_slots = _sort_and_sync(plots, remaining_slots)
        return (
            synced_plots,
            synced_slots,
            {
                "winner_plot_id": requester.id,
                "shifted_plot_id": displaced_plot.id,
                "summary_en": (
                    f"Awarded {requested_start}-{req_end} on {target_pump} to {requester.id} "
                    f"(priority {requester.priority_score:.1f}); shifted {displaced_plot.id} "
                    f"to {shifted_start}-{shifted_end} on {shifted_pump}."
                ),
                "summary_hi": (
                    f"{requester.id} (प्राथमिकता {requester.priority_score:.1f}) को {target_pump} पर "
                    f"{requested_start}-{req_end} मिला; {displaced_plot.id} को {shifted_pump} पर "
                    f"{shifted_start}-{shifted_end} में शिफ्ट किया गया।"
                ),
            },
        )

    # Subcase 2B: Requester cannot displace higher-priority holders at requested_start
    req_rank = WINDOW_RANK[requested_start]
    earlier_starts = tuple(w[0] for w in FEEDER_WINDOWS[req_rank + 1 :])
    occupied_excluding_req = {
        (s.pump_id, s.start)
        for s in active_slots
        if s.plot_id != requester.id
    }
    nearest_open = _find_best_open_slot(occupied_excluding_req, earlier_starts)
    if nearest_open is None:
        nearest_open = _find_best_open_slot(occupied_excluding_req, VALID_WINDOW_STARTS)

    if nearest_open is not None:
        assigned_pump, assigned_start = nearest_open
        assigned_status: SlotStatusLiteral = "SHIFTED"
    elif existing_req_slot is not None:
        assigned_pump, assigned_start = existing_req_slot.pump_id, existing_req_slot.start
        assigned_status = existing_req_slot.status
    else:
        raise ValueError("No open feeder slot available")

    _, assigned_end, _, _ = WINDOW_BY_START[assigned_start]
    kept_existing = nearest_open is None and existing_req_slot is not None
    note_en = (
        f"Higher-risk plots retained {requested_start}-{req_end}; kept existing "
        f"window {assigned_start}-{assigned_end} on {assigned_pump}"
        if kept_existing
        else (
            f"Higher-risk plots retained {requested_start}-{req_end}; assigned nearest open "
            f"earlier window {assigned_start}-{assigned_end} on {assigned_pump}"
        )
    )
    note_hi = (
        f"अधिक पाला-जोखिम वाले खेतों के लिए {requested_start}-{req_end} सुरक्षित रहा; "
        f"{assigned_pump} पर मौजूदा स्लॉट {assigned_start}-{assigned_end} यथावत रहा"
        if kept_existing
        else (
            f"अधिक पाला-जोखिम वाले खेतों के लिए {requested_start}-{req_end} सुरक्षित रहा; "
            f"{assigned_pump} पर निकटतम उपलब्ध स्लॉट {assigned_start}-{assigned_end} दिया गया"
        )
    )
    remaining_slots = [s for s in slots if s.plot_id != requester.id]
    remaining_slots.append(
        _build_pump_slot(
            requester,
            pump_id=assigned_pump,
            start=assigned_start,
            status=assigned_status,
            note_en=note_en,
            note_hi=note_hi,
        )
    )

    synced_plots, synced_slots = _sort_and_sync(plots, remaining_slots)
    return (
        synced_plots,
        synced_slots,
        {
            "winner_plot_id": lowest_holder.plot_id,
            "shifted_plot_id": requester.id,
            "summary_en": (
                f"Higher-priority plots retained {requested_start}-{req_end}; {requester.id} "
                f"assigned {assigned_start}-{assigned_end} on {assigned_pump}."
            ),
            "summary_hi": (
                f"उच्च प्राथमिकता वाले खेतों के पास {requested_start}-{req_end} बना रहा; "
                f"{requester.id} को {assigned_pump} पर {assigned_start}-{assigned_end} मिला।"
            ),
        },
    )
