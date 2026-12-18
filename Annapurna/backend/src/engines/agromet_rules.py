"""Bilingual agronomic guardrails and 7-day / 72-hour PMFBY post-frost domain rules."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from common.models import (
    AgrometAdvisory,
    BilingualText,
    PlotState,
    PostFrostState,
    ScoutingAlert,
)

IST = timezone(timedelta(hours=5, minutes=30))

_MANDATORY_DONT_LIST: tuple[BilingualText, ...] = (
    BilingualText(
        hi=(
            "खेत में फसल अवशेष न जलाएं और न ही धुआं (धूंआ) करें — FAO के अनुसार धुआं पाले से "
            "बचाव नहीं करता और सर्दियों का वायु प्रदूषण बढ़ाता है।"
        ),
        en=(
            "Never burn crop residue or create smoke (dhuan) — FAO notes smoke does not "
            "prevent frost and worsens winter air pollution."
        ),
    ),
    BilingualText(
        hi=(
            "पाले के दिनों में खेत में निराई-गुड़ाई या मिट्टी ढीली न करें — ढीली सूखी मिट्टी "
            "निचली परतों से ऊपर आने वाली प्राकृतिक ऊष्मा का संचरण रोक देती है।"
        ),
        en=(
            "Never hoe or loosen soil during frost spells — loosened dry topsoil blocks "
            "upward heat conduction from deeper soil layers."
        ),
    ),
    BilingualText(
        hi=(
            "प्लास्टिक की चादर को सीधे फसल की पत्तियों से न छूने दें — सीधा संपर्क रात की "
            "जमा देने वाली ठंड को सीधे पत्तियों में पहुंचा देता है।"
        ),
        en=(
            "Never let plastic sheets touch crop leaves directly — direct contact transfers "
            "freezing cold straight to the foliage."
        ),
    ),
    BilingualText(
        hi=(
            "पाले से झुलसी बाहरी पत्तियों की कटाई-छंटाई 7 दिनों तक न करें — ये झुलसी पत्तियां "
            "अगली ठंडी रात में निचले तने को ठंड से बचाने का कवच (इंसुलेशन) देती हैं।"
        ),
        en=(
            "Wait 7 days before pruning frost-scorched leaves — scorched outer leaves "
            "insulate lower stems during a follow-up frost night."
        ),
    ),
)


def _format_window_12h(start_24: str, end_24: str) -> tuple[str, str]:
    """Convert 24h slot strings (e.g. 17:15-18:00) into natural Hindi & English."""
    sh, sm = (int(part) for part in start_24.split(":", 1))
    eh, em = (int(part) for part in end_24.split(":", 1))
    s12_h = 12 if sh % 12 == 0 else sh % 12
    e12_h = 12 if eh % 12 == 0 else eh % 12
    s12 = f"{s12_h}:{sm:02d}"
    e12 = f"{e12_h}:{em:02d}"
    period_hi = "सुबह" if sh < 12 else ("शाम" if sh >= 16 else "दोपहर")
    s_ampm = "AM" if sh < 12 else "PM"
    e_ampm = "AM" if eh < 12 else "PM"
    en_window = f"{s12}–{e12} {e_ampm}" if s_ampm == e_ampm else f"{s12} {s_ampm}–{e12} {e_ampm}"
    return f"आज {period_hi} {s12}–{e12} बजे", en_window


def _build_headlines(plot: PlotState) -> tuple[str, str]:
    temp_str = f"{plot.min_canopy_c:.1f}°C"
    if plot.risk_level == "GREEN":
        return (
            f"{plot.crop_label_hi} पर पाले का जोखिम कम ({temp_str}) — निचले खेतों के लिए बिजली व पानी बचाने हेतु आज सिंचाई रोकें",
            f"Low frost risk ({temp_str}) on {plot.crop_label_en} — Hold irrigation today to save power and water for low-lying neighbors",
        )

    if plot.assigned_slot is not None:
        slot_hi, slot_en = _format_window_12h(
            plot.assigned_slot.start, plot.assigned_slot.end
        )
        if plot.risk_level == "RED":
            return (
                f"{slot_hi} {plot.crop_label_hi} में हल्की सिंचाई करें — पाले का गंभीर खतरा ({temp_str})",
                f"Run light irrigation {slot_en} today on {plot.crop_label_en} — Severe ground frost ({temp_str})",
            )
        return (
            f"{slot_hi} {plot.crop_label_hi} में हल्की सिंचाई करें — पाला चेतावनी ({temp_str})",
            f"Run light irrigation {slot_en} today on {plot.crop_label_en} — Near-frost watch ({temp_str})",
        )

    if plot.risk_level == "RED":
        return (
            f"{plot.crop_label_hi} पर पाले का गंभीर खतरा ({temp_str}) — दोपहर के फीडर समय में हल्की सिंचाई तय करें",
            f"Severe ground frost ({temp_str}) on {plot.crop_label_en} — Schedule light afternoon irrigation",
        )
    return (
        f"{plot.crop_label_hi} पर पाला चेतावनी ({temp_str}) — नमी बनाए रखने हेतु हल्की सिंचाई पर विचार करें",
        f"Near-frost watch ({temp_str}) on {plot.crop_label_en} — Consider light afternoon wetting",
    )


def _build_do_list(plot: PlotState) -> list[BilingualText]:
    items = [
        BilingualText(
            hi=(
                "केवल हल्की दोपहर सिंचाई करें (भारी जलभराव से बचें), ताकि नम ऊपरी मिट्टी रात भर "
                "ऊष्मा संचित कर धीरे-धीरे छोड़े और शाम से पहले पत्तियां सूख जाएं।"
            ),
            en=(
                "Apply light afternoon irrigation only (avoid heavy flooding) so moist topsoil "
                "retains and releases heat overnight while leaves dry before dusk."
            ),
        ),
    ]

    if plot.crop in ("tomato", "potato"):
        items.append(
            BilingualText(
                hi=(
                    "टमाटर व आलू की नर्सरी/छोटे पौधों को रात में बांस की डंडियों पर जूट या सूती "
                    "कपड़े से ढकें और सुबह धूप निकलने पर ढक्कन हटा दें ताकि पौधे अधिक गर्म न हों।"
                ),
                en=(
                    "Cover vegetable and nursery plants (tomato/potato) overnight with jute or "
                    "cotton cloth on bamboo sticks, and remove covers mid-morning so plants do not overheat."
                ),
            )
        )
    else:
        items.append(
            BilingualText(
                hi=(
                    "उत्तर-पश्चिमी मेड़ पर अस्थायी हवा-रोधी बाड़ (टाट/सूखी घास) सुरक्षित रखें और "
                    "भोर के समय निचले हिस्सों में पाले की नमी जांचें।"
                ),
                en=(
                    "Keep temporary north-west bund windbreaks intact and check low-lying corners "
                    "for frost moisture near dawn."
                ),
            )
        )
    return items


def _build_spray_guidance(plot: PlotState) -> BilingualText:
    if plot.crop in ("mustard", "gram"):
        return BilingualText(
            hi=(
                "कृषि मौसम सलाह (KVK) के अनुसार सरसों/चना में पाले से पूर्व बचाव हेतु 0.1% सल्फ्यूरिक अम्ल "
                "या 500 ppm थायोयूरिया के छिड़काव की जांच करें; तेज हवा या रात की ठंड में छिड़काव न करें।"
            ),
            en=(
                "Check agromet advisory for preventive 0.1% sulphuric acid or 500 ppm thiourea spray "
                "for mustard/gram; avoid spraying during wind or freezing night hours."
            ),
        )
    if plot.crop in ("potato", "tomato"):
        return BilingualText(
            hi=(
                "आलू व टमाटर में पहले नालियों में हल्की सिंचाई व कपड़े से नर्सरी ढकने पर ध्यान दें, "
                "और पाला छंटने के बाद पछेती झुलसा (Late Blight) के लक्षणों की जांच के बाद ही छिड़काव करें।"
            ),
            en=(
                "Focus on light furrow wetting and cloth nursery covers for potato/tomato, and maintain "
                "post-frost Late Blight vigilance before applying any fungicide spray."
            ),
        )
    return BilingualText(
        hi=(
            "गेहूं में ठंड सहन करने की अच्छी क्षमता होती है; वर्तमान तापमान पर किसी आपातकालीन "
            "छिड़काव की आवश्यकता नहीं है।"
        ),
        en=(
            "Wheat has strong cold tolerance; no emergency frost spray is required."
        ),
    )


def build_agromet_advisory(plot: PlotState) -> AgrometAdvisory:
    """Build deterministic bilingual agronomic advisory & mandatory guardrails for a plot."""
    headline_hi, headline_en = _build_headlines(plot)
    return AgrometAdvisory(
        plot_id=plot.id,
        headline_hi=headline_hi,
        headline_en=headline_en,
        do_list=_build_do_list(plot),
        dont_list=list(_MANDATORY_DONT_LIST),
        spray_guidance=_build_spray_guidance(plot),
    )


def build_post_frost_state(
    plot: PlotState,
    active: bool,
    now_iso: str | None = None,
) -> PostFrostState:
    """Build 7-day prune-lock, scouting, and 72-hour PMFBY reporting checklist state."""
    if now_iso:
        try:
            ref_dt = datetime.fromisoformat(now_iso.replace("Z", "+00:00"))
            if ref_dt.tzinfo is None:
                ref_dt = ref_dt.replace(tzinfo=IST)
        except ValueError:
            ref_dt = datetime.now(IST)
    else:
        ref_dt = datetime.now(IST)

    frost_dt = (ref_dt - timedelta(days=1)).replace(
        hour=4, minute=30, second=0, microsecond=0
    )

    mustard_alert = ScoutingAlert(
        crop="mustard",
        pest_en="Aphids (Chepa)",
        pest_hi="माहू (चेपा)",
        action_en="Inspect yellow buds daily for 5 days following cold stress.",
        action_hi="ठंड के बाद 5 दिनों तक रोज़ पीली कलियों की जांच करें।",
    )
    blight_alert = ScoutingAlert(
        crop="potato/tomato",
        pest_en="Late Blight",
        pest_hi="पछेती झुलसा (Late Blight)",
        action_en="Inspect lower leaves for dark water-soaked spots after thaw.",
        action_hi="पाला छंटने के बाद निचली पत्तियों पर गहरे पानी-भीगे धब्बों की जांच करें।",
    )

    scouting_alerts = (
        [blight_alert, mustard_alert]
        if plot.crop in ("potato", "tomato")
        else [mustard_alert, blight_alert]
    )

    return PostFrostState(
        active=active,
        frost_event_iso=frost_dt.isoformat(),
        days_since_frost=1,
        prune_lock_days_remaining=6,
        pmfby_hours_remaining=68,
        helpline_primary="14447",
        helpline_secondary="1800-200-7710",
        scouting_alerts=scouting_alerts,
        peril_notice_hi=(
            "फसल नुकसान की सूचना 72 घंटे के भीतर Crop Insurance App, pmfby.gov.in या हेल्पलाइन 14447 "
            "(वैकल्पिक 1800-200-7710) पर जियो-टैग और समय-अंकित फोटो के साथ दर्ज करें। अपनी बीमा कंपनी से "
            "लिखित पुष्टि (written confirmation) जरूर मांगें कि आपके जिले में पाला राज्य-अधिसूचित स्थानीय आपदा "
            "(localized peril) में शामिल है या सीज़न के अंत में क्षेत्र-उपज कमी (area-yield shortfall) के तहत "
            "निपटारा होगा। साथ ही 7 दिनों तक झुलसी पत्तियां न काटें (6 दिन शेष)।"
        ),
        peril_notice_en=(
            "File crop loss intimation within 72 hours via the Crop Insurance App, pmfby.gov.in, or "
            "helpline 14447 (secondary 1800-200-7710) with geo-tagged timestamped photos. Request written "
            "confirmation from your insurer on whether frost is a state-notified localized peril in your "
            "district or settled under season-end area-yield shortfall. Wait 7 days before pruning scorched "
            "leaves (6 days remaining) as they insulate lower stems against follow-up frost."
        ),
    )
