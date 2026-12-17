"""Unit, mocked, and live integration tests for engines.open_meteo."""

from __future__ import annotations

from datetime import date, timedelta

import httpx
import pytest

from common.seed_data import CLUSTER_BASE_LAT, CLUSTER_BASE_LON, get_default_plots
from engines.open_meteo import (
    ELEVATION_URL,
    FORECAST_URL,
    TIMELINE_HOURS,
    fetch_hourly_forecast,
    fetch_plot_elevation_tpi,
    get_simulated_frost_forecast,
)


def _build_48h_open_meteo_payload() -> dict:
    day0 = date(2026, 12, 16)
    day1 = day0 + timedelta(days=1)
    times = [f"{day0.isoformat()}T{h:02d}:00" for h in range(24)] + [
        f"{day1.isoformat()}T{h:02d}:00" for h in range(24)
    ]

    # Put distinct None values inside the 14:00..07:00 slice (indices 14..31)
    ccl = [20.0 + (i % 5) for i in range(48)]
    cc = [30.0 + (i % 7) for i in range(48)]
    soil_m = [0.21 for _ in range(48)]

    ccl[14] = None  # falls back to cc[14] == 30.0
    ccl[15] = None
    cc[15] = None  # both None -> falls back to 15.0
    soil_m[16] = None  # falls back to 0.18

    return {
        "hourly": {
            "time": times,
            "temperature_2m": [10.0 + (i % 10) * 0.5 for i in range(48)],
            "dew_point_2m": [2.0 + (i % 6) * 0.3 for i in range(48)],
            "cloud_cover_low": ccl,
            "cloud_cover": cc,
            "wind_speed_10m": [4.0 + (i % 4) * 0.4 for i in range(48)],
            "soil_temperature_0cm": [8.0 + (i % 8) * 0.4 for i in range(48)],
            "soil_moisture_0_to_1cm": soil_m,
        }
    }


def test_simulated_frost_forecast_profile_and_copy_safety() -> None:
    sim = get_simulated_frost_forecast()

    assert sim["source"] == "open-meteo-simulated"
    assert sim["timeline_hours"] == list(TIMELINE_HOURS)
    assert sim["timeline_hours"][0] == "14:00"
    assert sim["timeline_hours"][-1] == "07:00"

    for key in (
        "timeline_hours",
        "timestamps",
        "temperature_2m",
        "dew_point_2m",
        "cloud_cover_low",
        "cloud_cover",
        "wind_speed_10m",
        "soil_temperature_0cm",
        "soil_moisture_0_to_1cm",
    ):
        assert len(sim[key]) == 18

    temps = sim["temperature_2m"]
    assert temps[0] == 16.5
    assert temps[2] == 12.2
    assert temps[6] == 7.8
    assert temps[10] == 5.2
    assert temps[14] == 4.0
    assert temps[15] == 4.0
    assert temps[17] == 5.8
    assert min(temps) == 4.0

    assert min(sim["dew_point_2m"]) == -0.5
    assert min(sim["soil_temperature_0cm"]) == 1.2
    assert sim["soil_moisture_0_to_1cm"] == [0.14] * 18

    # Overnight hours 18:00 (idx 4) through 06:00 (idx 16)
    overnight_clouds = sim["cloud_cover_low"][4:17]
    overnight_winds = sim["wind_speed_10m"][4:17]
    assert all(3.0 <= c <= 6.0 for c in overnight_clouds)
    assert all(2.5 <= w <= 3.5 for w in overnight_winds)

    sim["temperature_2m"][0] = 99.9
    assert get_simulated_frost_forecast()["temperature_2m"][0] == 16.5


def test_fetch_hourly_forecast_mocked_parsing_fallbacks_and_retry() -> None:
    captured_requests: list[httpx.Request] = []
    payload = _build_48h_open_meteo_payload()

    def handler(request: httpx.Request) -> httpx.Response:
        captured_requests.append(request)
        if len(captured_requests) == 1:
            raise httpx.ConnectTimeout("Transient timeout", request=request)
        return httpx.Response(200, json=payload)

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport, timeout=6.0) as client:
        forecast = fetch_hourly_forecast(CLUSTER_BASE_LAT, CLUSTER_BASE_LON, client=client)

    assert len(captured_requests) == 2
    query = dict(captured_requests[1].url.params)
    assert "cloud_cover_low" in query["hourly"]
    assert "cloudcover_low" not in query["hourly"]
    assert query["forecast_days"] == "2"
    assert query["timezone"] == "Asia/Kolkata"

    assert forecast["source"] == "open-meteo-live"
    assert forecast["timeline_hours"] == list(TIMELINE_HOURS)
    assert len(forecast["temperature_2m"]) == 18
    assert forecast["cloud_cover_low"][0] == 30.0  # None -> cloud_cover[14]
    assert forecast["cloud_cover_low"][1] == 15.0  # both None -> 15.0
    assert forecast["soil_moisture_0_to_1cm"][2] == 0.18  # None -> 0.18


def test_fetch_hourly_forecast_offline_fallback() -> None:
    def fail_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Offline", request=request)

    with httpx.Client(transport=httpx.MockTransport(fail_handler), timeout=6.0) as client:
        forecast = fetch_hourly_forecast(CLUSTER_BASE_LAT, CLUSTER_BASE_LON, client=client)

    assert forecast["source"] == "open-meteo-fallback"
    assert len(forecast["temperature_2m"]) == 18
    assert forecast["timeline_hours"] == list(TIMELINE_HOURS)


def test_fetch_plot_elevation_tpi_mocked_single_batch_and_fallback() -> None:
    plots = get_default_plots()
    captured_requests: list[httpx.Request] = []

    # Build 72 deterministic elevations: plot i has center 175.0 - i, neighbors 175.0
    elevations: list[float] = []
    for i in range(8):
        center = 175.0 - (i * 0.5)
        neighbors = [175.0] * 8
        elevations.extend([center, *neighbors])

    def handler(request: httpx.Request) -> httpx.Response:
        captured_requests.append(request)
        return httpx.Response(200, json={"elevation": elevations})

    with httpx.Client(transport=httpx.MockTransport(handler), timeout=6.0) as client:
        tpi_map = fetch_plot_elevation_tpi(plots, client=client)

    assert len(captured_requests) == 1
    lats_sent = captured_requests[0].url.params["latitude"].split(",")
    lons_sent = captured_requests[0].url.params["longitude"].split(",")
    assert len(lats_sent) == 72
    assert len(lons_sent) == 72

    assert set(tpi_map.keys()) == {p.id for p in plots}
    assert tpi_map["plot-1"] == {"elevation_m": 175.0, "raw_tpi_m": 0.0}
    assert tpi_map["plot-3"] == {"elevation_m": 174.0, "raw_tpi_m": -1.0}

    def fail_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Offline", request=request)

    with httpx.Client(transport=httpx.MockTransport(fail_handler), timeout=6.0) as client:
        fallback_map = fetch_plot_elevation_tpi(plots, client=client)

    assert fallback_map["plot-1"] == {"elevation_m": 173.0, "raw_tpi_m": -2.4}
    assert fallback_map["plot-8"] == {"elevation_m": 177.3, "raw_tpi_m": 1.9}


def test_live_open_meteo_forecast_and_elevation() -> None:
    plots = get_default_plots()
    try:
        with httpx.Client(timeout=6.0) as client:
            forecast_resp = client.get(
                FORECAST_URL,
                params={
                    "latitude": CLUSTER_BASE_LAT,
                    "longitude": CLUSTER_BASE_LON,
                    "hourly": (
                        "temperature_2m,dew_point_2m,cloud_cover_low,cloud_cover,"
                        "wind_speed_10m,soil_temperature_0cm,soil_moisture_0_to_1cm"
                    ),
                    "forecast_days": 2,
                    "timezone": "Asia/Kolkata",
                },
            )
            assert forecast_resp.status_code == 200
            forecast = fetch_hourly_forecast(CLUSTER_BASE_LAT, CLUSTER_BASE_LON, client=client)
            assert forecast["source"] == "open-meteo-live"
            assert len(forecast["temperature_2m"]) == 18

            # Verify 72 elevation coordinates return HTTP 200 in a single request
            coords_lat: list[str] = []
            coords_lon: list[str] = []
            for p in plots:
                for dlat in (0.0, 0.00081, -0.00081):
                    for dlon in (0.0, 0.00091, -0.00091):
                        coords_lat.append(f"{p.lat + dlat:.6f}")
                        coords_lon.append(f"{p.lon + dlon:.6f}")
            elev_resp = client.get(
                ELEVATION_URL,
                params={"latitude": ",".join(coords_lat), "longitude": ",".join(coords_lon)},
            )
            assert elev_resp.status_code == 200
            assert len(elev_resp.json()["elevation"]) == 72

            tpi_map = fetch_plot_elevation_tpi(plots, client=client)
            assert len(tpi_map) == 8
            for plot in plots:
                assert 150.0 <= tpi_map[plot.id]["elevation_m"] <= 220.0
    except httpx.RequestError as exc:
        pytest.skip(f"Open-Meteo unavailable offline: {exc}")
