"""Engine 1: Sub-canopy radiative frost-pocket scorer and 18-hour thermal curve."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Any

from common.models import PlotState, RiskLevelLiteral, WeatherSummary
from engines.open_meteo import TIMELINE_HOURS

# Diurnal radiative cooling multiplier f_night for each hour in 14:00 -> 07:00 IST
_NIGHT_WEIGHT_BY_HOUR: dict[str, float] = {
    "14:00": 0.0,
    "15:00": 0.0,
    "16:00": 0.25,
    "17:00": 0.50,
    "18:00": 1.0,
    "19:00": 1.0,
    "20:00": 1.0,
    "21:00": 1.0,
    "22:00": 1.0,
    "23:00": 1.0,
    "00:00": 1.0,
    "01:00": 1.0,
    "02:00": 1.0,
    "03:00": 1.0,
    "04:00": 1.0,
    "05:00": 1.0,
    "06:00": 1.0,
    "07:00": 0.45,  # post-sunrise warming
}

# Cold-air drainage coefficients (calibrated for Bharatpur Gangetic micro-basins)
_NEG_TPI_COOLING_FACTOR = 0.80
_POS_TPI_DRAINAGE_FACTOR = 0.32
_POS_TPI_DRAINAGE_CAP = 0.70
_DRY_TOPSOIL_THRESHOLD = 0.16
_DRY_TOPSOIL_PENALTY_C = 0.45


def _get_field(obj: Any, key: str, default: Any = None) -> Any:
    if isinstance(obj, Mapping):
        return obj.get(key, default)
    return getattr(obj, key, default)


def _classify_risk(min_canopy_c: float) -> RiskLevelLiteral:
    if min_canopy_c <= 0.5:
        return "RED"
    if min_canopy_c <= 2.0:
        return "AMBER"
    return "GREEN"


def _resolve_tpi_and_elevation(
    plot: Any,
    mode: str,
    elevation_tpi: Mapping[str, Mapping[str, float]] | None,
) -> tuple[float, float]:
    """Select elevation_m (preferring Copernicus DEM) and effective TPI for cooling physics.

    Bharatpur lies in the macroscopically flat Gangetic alluvial plain: at 90 m Copernicus DEM
    resolution, raw 9-point TPI frequently stays near 0.0 m even where local field bunds,
    old drainage channels, and micro-depressions drop 1.0-2.5 m and pool cold katabatic air.
    Therefore, we preserve real Copernicus DEM `elevation_m` whenever fetched, and use the
    seed micro-depression `tpi_m` whenever `mode in ("simulate_frost", "post_frost")` OR
    `abs(raw_tpi_m) < 0.25`.
    """
    plot_id = str(_get_field(plot, "id"))
    seed_elev = float(_get_field(plot, "elevation_m", 175.0))
    seed_tpi = float(_get_field(plot, "tpi_m", 0.0))

    raw_tpi_m = _get_field(plot, "raw_tpi_m", None)
    elevation_m = seed_elev

    if elevation_tpi and plot_id in elevation_tpi:
        dem_entry = elevation_tpi[plot_id]
        if "elevation_m" in dem_entry and dem_entry["elevation_m"] is not None:
            elevation_m = float(dem_entry["elevation_m"])
        if "raw_tpi_m" in dem_entry and dem_entry["raw_tpi_m"] is not None:
            raw_tpi_m = float(dem_entry["raw_tpi_m"])

    if raw_tpi_m is not None:
        raw_tpi_val = float(raw_tpi_m)
    else:
        raw_tpi_val = None

    # Use seed micro-depression TPI in deterministic frost/post-frost modes or when 90 m DEM is flat
    if mode in ("simulate_frost", "post_frost") or raw_tpi_val is None or abs(raw_tpi_val) < 0.25:
        effective_tpi = seed_tpi
    else:
        effective_tpi = raw_tpi_val

    return round(elevation_m, 2), round(effective_tpi, 2)


def _mean_at_indices(values: Sequence[float], indices: Sequence[int], decimals: int) -> float:
    if not values:
        return 0.0
    valid = [float(values[i]) for i in indices if 0 <= i < len(values)]
    if not valid:
        valid = [float(v) for v in values]
    return round(sum(valid) / len(valid), decimals)


def score_village_frost(
    plots: Sequence[Any],
    forecast: Mapping[str, Any],
    mode: str = "live",
    elevation_tpi: Mapping[str, Mapping[str, float]] | None = None,
) -> tuple[list[PlotState], WeatherSummary]:
    """Compute 18-hour sub-canopy temperature curves, risk tiers, priorities, and weather summary."""
    timeline_hours = list(forecast.get("timeline_hours") or TIMELINE_HOURS)
    if len(timeline_hours) != 18:
        raise ValueError(f"Expected 18 timeline hours, got {len(timeline_hours)}")

    temp_2m = [float(v) for v in forecast["temperature_2m"]]
    dew_2m = [float(v) for v in forecast["dew_point_2m"]]
    cloud_low = [float(v) for v in forecast["cloud_cover_low"]]
    wind_10m = [float(v) for v in forecast["wind_speed_10m"]]
    soil_temp_0cm = [float(v) for v in forecast.get("soil_temperature_0cm", temp_2m)]
    soil_moist_series = [float(v) for v in forecast.get("soil_moisture_0_to_1cm", [0.18] * 18)]

    for series_name, series in (
        ("temperature_2m", temp_2m),
        ("dew_point_2m", dew_2m),
        ("cloud_cover_low", cloud_low),
        ("wind_speed_10m", wind_10m),
    ):
        if len(series) != 18:
            raise ValueError(f"Expected 18 points in {series_name}, got {len(series)}")

    scored_plots: list[PlotState] = []

    for plot in plots:
        elevation_m, effective_tpi = _resolve_tpi_and_elevation(plot, mode, elevation_tpi)
        plot_soil_moisture = float(_get_field(plot, "soil_moisture"))
        sensitivity_weight = float(_get_field(plot, "sensitivity_weight"))

        hourly_canopy_c: list[float] = []
        for i in range(18):
            hour_label = timeline_hours[i]
            f_night = _NIGHT_WEIGHT_BY_HOUR.get(hour_label, 1.0)
            f_clear = min(1.0, max(0.0, 1.0 - (cloud_low[i] / 100.0)))
            f_calm = min(1.0, max(0.0, 1.0 - (wind_10m[i] / 16.0)))

            dew_depression = max(0.0, temp_2m[i] - dew_2m[i])
            delta_rad = (
                f_night
                * f_clear
                * f_calm
                * min(3.1, max(0.7, 0.65 * dew_depression))
            )

            if effective_tpi < 0:
                delta_topo = f_night * (abs(effective_tpi) * _NEG_TPI_COOLING_FACTOR)
            else:
                delta_topo = f_night * (-min(_POS_TPI_DRAINAGE_CAP, effective_tpi * _POS_TPI_DRAINAGE_FACTOR))

            delta_soil = (
                f_night * _DRY_TOPSOIL_PENALTY_C
                if plot_soil_moisture < _DRY_TOPSOIL_THRESHOLD
                else 0.0
            )

            canopy_c = round(temp_2m[i] - delta_rad - delta_topo - delta_soil, 1)
            hourly_canopy_c.append(canopy_c)

        min_canopy_c = min(hourly_canopy_c)
        risk_level = _classify_risk(min_canopy_c)
        priority_score = round(
            (sensitivity_weight * 45.0)
            + (max(0.0, 3.0 - min_canopy_c) * 18.0)
            + (max(0.0, 0.25 - plot_soil_moisture) * 80.0),
            1,
        )

        centroid_raw = _get_field(plot, "svg_centroid")
        svg_centroid = (int(centroid_raw[0]), int(centroid_raw[1]))

        assigned_raw = _get_field(plot, "assigned_slot", None)
        scored_plots.append(
            PlotState(
                id=str(_get_field(plot, "id")),
                farmer_name_en=str(_get_field(plot, "farmer_name_en")),
                farmer_name_hi=str(_get_field(plot, "farmer_name_hi")),
                crop=str(_get_field(plot, "crop")),
                crop_label_en=str(_get_field(plot, "crop_label_en")),
                crop_label_hi=str(_get_field(plot, "crop_label_hi")),
                sensitivity_weight=sensitivity_weight,
                lat=float(_get_field(plot, "lat")),
                lon=float(_get_field(plot, "lon")),
                elevation_m=elevation_m,
                tpi_m=effective_tpi,
                soil_moisture=plot_soil_moisture,
                min_canopy_c=min_canopy_c,
                risk_level=risk_level,
                priority_score=priority_score,
                hourly_canopy_c=hourly_canopy_c,
                svg_polygon=str(_get_field(plot, "svg_polygon")),
                svg_centroid=svg_centroid,
                assigned_slot=assigned_raw,
            )
        )

    standard_app_temp_c = round(min(temp_2m), 1)
    if standard_app_temp_c >= 3.5:
        standard_app_label_en = "Low Risk"
        standard_app_label_hi = "कम जोखिम"
    else:
        standard_app_label_en = "Cold Alert"
        standard_app_label_hi = "शीतलहर चेतावनी"

    lowest_canopy_c = min(p.min_canopy_c for p in scored_plots) if scored_plots else standard_app_temp_c

    overnight_indices = [i for i, h in enumerate(timeline_hours) if h in ("04:00", "05:00")]
    if not overnight_indices:
        overnight_indices = [14, 15]

    weather_summary = WeatherSummary(
        standard_app_temp_c=standard_app_temp_c,
        standard_app_label_en=standard_app_label_en,
        standard_app_label_hi=standard_app_label_hi,
        lowest_canopy_c=lowest_canopy_c,
        cloud_cover_low_pct=_mean_at_indices(cloud_low, overnight_indices, 1),
        wind_speed_10m_kmh=_mean_at_indices(wind_10m, overnight_indices, 1),
        dew_point_2m_c=_mean_at_indices(dew_2m, overnight_indices, 1),
        soil_temp_0cm_c=_mean_at_indices(soil_temp_0cm, overnight_indices, 1),
        soil_moisture_0_to_1cm=_mean_at_indices(soil_moist_series, overnight_indices, 2),
        source=str(forecast.get("source", "open-meteo")),
    )

    return scored_plots, weather_summary
