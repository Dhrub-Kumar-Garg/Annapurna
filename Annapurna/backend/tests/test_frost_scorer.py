"""Unit tests for Engine 1 sub-canopy frost-pocket scorer."""

from __future__ import annotations

from common.seed_data import get_default_plots
from engines.frost_scorer import score_village_frost
from engines.open_meteo import get_simulated_frost_forecast


def test_simulate_frost_calibration_and_weather_summary() -> None:
    plots = [p.model_dump() for p in get_default_plots()]
    forecast = get_simulated_frost_forecast()

    scored, summary = score_village_frost(plots, forecast, mode="simulate_frost")

    assert len(scored) == 8
    for plot in scored:
        assert len(plot.hourly_canopy_c) == 18
        # At 14:00 (idx 0) and 15:00 (idx 1), f_night == 0.0 -> matches 2m temp
        assert plot.hourly_canopy_c[0] == forecast["temperature_2m"][0]
        assert plot.hourly_canopy_c[1] == forecast["temperature_2m"][1]

    by_id = {p.id: p for p in scored}

    assert summary.standard_app_temp_c == 4.0
    assert summary.standard_app_label_en == "Low Risk"
    assert summary.standard_app_label_hi == "कम जोखिम"
    assert summary.source == "open-meteo-simulated"
    assert summary.cloud_cover_low_pct == 5.0
    assert summary.wind_speed_10m_kmh == 2.6
    assert summary.dew_point_2m_c == -0.5
    assert summary.soil_temp_0cm_c == 1.2
    assert summary.soil_moisture_0_to_1cm == 0.14

    # Bowl plots: plot-1 at -0.7C (-0.9..-0.5), plot-2 & plot-3 <= 0.0C -> RED
    assert by_id["plot-1"].risk_level == "RED"
    assert -0.9 <= by_id["plot-1"].min_canopy_c <= -0.5
    assert by_id["plot-1"].min_canopy_c == -0.7
    assert summary.lowest_canopy_c == by_id["plot-1"].min_canopy_c

    assert by_id["plot-2"].risk_level == "RED"
    assert by_id["plot-2"].min_canopy_c <= 0.0
    assert by_id["plot-3"].risk_level == "RED"
    assert by_id["plot-3"].min_canopy_c <= 0.0

    # Mid-slope plots: AMBER (0.5 < min_canopy_c <= 2.0)
    for pid in ("plot-4", "plot-5", "plot-6"):
        assert by_id[pid].risk_level == "AMBER"
        assert 0.5 < by_id[pid].min_canopy_c <= 2.0

    # Wheat ridge plots: GREEN (> 2.0C)
    for pid in ("plot-7", "plot-8"):
        assert by_id[pid].risk_level == "GREEN"
        assert by_id[pid].min_canopy_c > 2.0

    # Priority ordering: plot-1 (bowl, mustard) >> plot-8 (ridge, wheat)
    assert by_id["plot-1"].priority_score > by_id["plot-4"].priority_score
    assert by_id["plot-4"].priority_score > by_id["plot-8"].priority_score


def test_high_wind_and_overcast_sky_dramatically_reduce_cooling() -> None:
    plots = get_default_plots()
    clear_forecast = get_simulated_frost_forecast()
    clear_scored, _ = score_village_frost(plots, clear_forecast, mode="simulate_frost")
    clear_plot1 = clear_scored[0].min_canopy_c

    windy_forecast = get_simulated_frost_forecast()
    windy_forecast["wind_speed_10m"] = [20.0] * 18
    windy_scored, _ = score_village_frost(plots, windy_forecast, mode="simulate_frost")
    windy_plot1 = windy_scored[0].min_canopy_c

    cloudy_forecast = get_simulated_frost_forecast()
    cloudy_forecast["cloud_cover_low"] = [95.0] * 18
    cloudy_scored, _ = score_village_frost(plots, cloudy_forecast, mode="simulate_frost")
    cloudy_plot1 = cloudy_scored[0].min_canopy_c

    assert windy_plot1 - clear_plot1 >= 2.0
    assert cloudy_plot1 - clear_plot1 >= 2.0


def test_tpi_resolution_preserves_copernicus_elevation_and_handles_flat_dem() -> None:
    plots = [p.model_dump() for p in get_default_plots()]
    forecast = get_simulated_frost_forecast()

    dem_flat = {
        p["id"]: {"elevation_m": 179.4, "raw_tpi_m": -0.10}
        for p in plots
    }
    scored_flat, _ = score_village_frost(
        plots, forecast, mode="live", elevation_tpi=dem_flat
    )
    assert scored_flat[0].elevation_m == 179.4
    assert scored_flat[0].tpi_m == -2.4  # fell back to seed micro-depression TPI

    dem_steep = {
        p["id"]: {"elevation_m": 180.2, "raw_tpi_m": -1.50}
        for p in plots
    }
    scored_live_steep, _ = score_village_frost(
        plots, forecast, mode="live", elevation_tpi=dem_steep
    )
    assert scored_live_steep[0].elevation_m == 180.2
    assert scored_live_steep[0].tpi_m == -1.50

    scored_sim_steep, _ = score_village_frost(
        plots, forecast, mode="simulate_frost", elevation_tpi=dem_steep
    )
    assert scored_sim_steep[0].elevation_m == 180.2
    assert scored_sim_steep[0].tpi_m == -2.4  # simulate_frost uses seed TPI


def test_cold_alert_label_when_standard_temp_below_3_5() -> None:
    plots = get_default_plots()
    forecast = get_simulated_frost_forecast()
    forecast["temperature_2m"] = [t - 1.0 for t in forecast["temperature_2m"]]

    _, summary = score_village_frost(plots, forecast, mode="live")
    assert summary.standard_app_temp_c == 3.0
    assert summary.standard_app_label_en == "Cold Alert"
    assert summary.standard_app_label_hi == "शीतलहर चेतावनी"


def test_negative_cloud_or_wind_readings_clamp_cleanly() -> None:
    plots = get_default_plots()
    baseline = get_simulated_frost_forecast()
    zero_fc = get_simulated_frost_forecast()
    zero_fc["cloud_cover_low"] = [0.0] * 18
    zero_fc["wind_speed_10m"] = [0.0] * 18

    neg_fc = get_simulated_frost_forecast()
    neg_fc["cloud_cover_low"] = [-25.0] * 18
    neg_fc["wind_speed_10m"] = [-10.0] * 18

    zero_scored, _ = score_village_frost(plots, zero_fc, mode="simulate_frost")
    neg_scored, _ = score_village_frost(plots, neg_fc, mode="simulate_frost")
    assert neg_scored[0].hourly_canopy_c == zero_scored[0].hourly_canopy_c
    assert len(baseline["temperature_2m"]) == 18
