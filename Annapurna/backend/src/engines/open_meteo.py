"""Open-Meteo hourly forecast and 90 m Copernicus DEM elevation client."""

from __future__ import annotations

import math
from collections.abc import Mapping, Sequence
from typing import Any

import httpx

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
ELEVATION_URL = "https://api.open-meteo.com/v1/elevation"

HOURLY_VARIABLES = (
    "temperature_2m,dew_point_2m,cloud_cover_low,cloud_cover,"
    "wind_speed_10m,soil_temperature_0cm,soil_moisture_0_to_1cm"
)

TIMELINE_HOURS: tuple[str, ...] = (
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "18:00",
    "19:00",
    "20:00",
    "21:00",
    "22:00",
    "23:00",
    "00:00",
    "01:00",
    "02:00",
    "03:00",
    "04:00",
    "05:00",
    "06:00",
    "07:00",
)

# ~90 m spacing around ~27.2 N (Bharatpur) for 3x3 TPI stencil
_TPI_DELTA_LAT = 0.00081
_TPI_DELTA_LON = 0.00091

_FALLBACK_TIMESTAMPS: tuple[str, ...] = (
    "2026-12-16T14:00",
    "2026-12-16T15:00",
    "2026-12-16T16:00",
    "2026-12-16T17:00",
    "2026-12-16T18:00",
    "2026-12-16T19:00",
    "2026-12-16T20:00",
    "2026-12-16T21:00",
    "2026-12-16T22:00",
    "2026-12-16T23:00",
    "2026-12-17T00:00",
    "2026-12-17T01:00",
    "2026-12-17T02:00",
    "2026-12-17T03:00",
    "2026-12-17T04:00",
    "2026-12-17T05:00",
    "2026-12-17T06:00",
    "2026-12-17T07:00",
)

_SIMULATED_FROST_CURVE: dict[str, Any] = {
    "timeline_hours": list(TIMELINE_HOURS),
    "timestamps": list(_FALLBACK_TIMESTAMPS),
    "temperature_2m": [
        16.5, 14.6, 12.2, 10.5, 9.3, 8.4,
        7.8, 7.0, 6.3, 5.7, 5.2, 4.8,
        4.5, 4.2, 4.0, 4.0, 4.6, 5.8,
    ],
    "dew_point_2m": [
        3.2, 2.8, 2.2, 1.7, 1.2, 0.8,
        0.5, 0.2, 0.0, -0.2, -0.3, -0.4,
        -0.4, -0.5, -0.5, -0.5, -0.1, 0.4,
    ],
    "cloud_cover_low": [
        8.0, 7.0, 6.0, 5.0, 5.0, 4.0,
        4.0, 3.0, 3.0, 3.0, 3.0, 4.0,
        4.0, 4.0, 5.0, 5.0, 6.0, 6.0,
    ],
    "cloud_cover": [
        10.0, 9.0, 8.0, 7.0, 6.0, 5.0,
        5.0, 4.0, 4.0, 4.0, 4.0, 5.0,
        5.0, 5.0, 6.0, 6.0, 7.0, 7.0,
    ],
    "wind_speed_10m": [
        5.4, 4.8, 4.2, 3.8, 3.4, 3.2,
        3.1, 3.0, 2.9, 2.8, 2.7, 2.6,
        2.6, 2.5, 2.5, 2.7, 3.1, 3.8,
    ],
    "soil_temperature_0cm": [
        15.0, 13.1, 10.8, 8.9, 7.3, 6.1,
        5.2, 4.4, 3.7, 3.1, 2.6, 2.1,
        1.7, 1.4, 1.2, 1.2, 1.9, 3.4,
    ],
    "soil_moisture_0_to_1cm": [0.14] * 18,
    "source": "open-meteo-simulated",
}

_LIVE_FALLBACK_CURVE: dict[str, Any] = {
    "timeline_hours": list(TIMELINE_HOURS),
    "timestamps": list(_FALLBACK_TIMESTAMPS),
    "temperature_2m": [
        18.2, 16.4, 14.3, 12.6, 11.4, 10.5,
        9.8, 9.1, 8.5, 8.0, 7.6, 7.3,
        7.0, 6.8, 6.7, 6.9, 7.4, 8.6,
    ],
    "dew_point_2m": [
        5.8, 5.4, 4.9, 4.5, 4.2, 4.0,
        3.8, 3.6, 3.5, 3.4, 3.3, 3.2,
        3.1, 3.0, 3.0, 3.2, 3.6, 4.1,
    ],
    "cloud_cover_low": [
        22.0, 20.0, 19.0, 18.0, 18.0, 17.0,
        16.0, 16.0, 15.0, 16.0, 17.0, 18.0,
        18.0, 19.0, 20.0, 20.0, 22.0, 24.0,
    ],
    "cloud_cover": [
        25.0, 24.0, 22.0, 21.0, 20.0, 19.0,
        19.0, 18.0, 18.0, 19.0, 20.0, 20.0,
        21.0, 22.0, 22.0, 23.0, 25.0, 27.0,
    ],
    "wind_speed_10m": [
        7.2, 6.8, 6.4, 6.0, 5.8, 5.5,
        5.4, 5.2, 5.1, 5.0, 5.0, 5.1,
        5.2, 5.3, 5.5, 5.7, 6.1, 6.8,
    ],
    "soil_temperature_0cm": [
        16.8, 15.0, 13.0, 11.4, 10.0, 9.0,
        8.2, 7.5, 7.0, 6.5, 6.1, 5.8,
        5.5, 5.3, 5.2, 5.4, 6.0, 7.2,
    ],
    "soil_moisture_0_to_1cm": [0.18] * 18,
    "source": "open-meteo-fallback",
}


def _copy_forecast_dict(template: dict[str, Any]) -> dict[str, Any]:
    return {
        key: list(value) if isinstance(value, list) else value
        for key, value in template.items()
    }


def get_simulated_frost_forecast() -> dict[str, Any]:
    """Return a deterministic 18-hour clear-night North India December frost profile."""
    return _copy_forecast_dict(_SIMULATED_FROST_CURVE)


def _get_live_fallback_forecast() -> dict[str, Any]:
    return _copy_forecast_dict(_LIVE_FALLBACK_CURVE)


def _request_json_with_retry(
    url: str,
    params: dict[str, Any],
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    def _do_request(http_client: httpx.Client) -> dict[str, Any]:
        for attempt in range(2):
            try:
                response = http_client.get(url, params=params)
                response.raise_for_status()
                payload = response.json()
                if isinstance(payload, dict):
                    return payload
                raise ValueError("Open-Meteo response JSON is not an object")
            except (httpx.RequestError, httpx.HTTPStatusError, ValueError) as exc:
                if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code < 500:
                    raise
                if attempt == 1:
                    raise
        raise RuntimeError("Open-Meteo retry loop exhausted unexpectedly")

    if client is not None:
        return _do_request(client)

    with httpx.Client(timeout=6.0) as owned_client:
        return _do_request(owned_client)


def _safe_float(value: Any, fallback: float) -> float:
    if value is None:
        return fallback
    try:
        parsed = float(value)
        return parsed if math.isfinite(parsed) else fallback
    except (TypeError, ValueError):
        return fallback


def _extract_aligned_slice(hourly: dict[str, Any]) -> dict[str, Any]:
    times: Sequence[str] = hourly.get("time") or []
    start_idx = next(
        (idx for idx, ts in enumerate(times) if isinstance(ts, str) and ts.endswith("T14:00")),
        None,
    )
    if start_idx is None or start_idx + 18 > len(times):
        raise ValueError("Unable to locate aligned 18-hour slice starting at 14:00")

    end_idx = start_idx + 18
    ts_slice = list(times[start_idx:end_idx])
    extracted_hours = [ts.split("T", 1)[1][:5] for ts in ts_slice if "T" in ts]
    if extracted_hours != list(TIMELINE_HOURS):
        raise ValueError(f"Unexpected hourly timeline slice: {extracted_hours}")

    raw_temp = hourly.get("temperature_2m") or []
    raw_dew = hourly.get("dew_point_2m") or []
    raw_ccl = hourly.get("cloud_cover_low") or []
    raw_cc = hourly.get("cloud_cover") or []
    raw_wind = hourly.get("wind_speed_10m") or []
    raw_soil_t = hourly.get("soil_temperature_0cm") or []
    raw_soil_m = hourly.get("soil_moisture_0_to_1cm") or []

    temps: list[float] = []
    dews: list[float] = []
    ccl_list: list[float] = []
    cc_list: list[float] = []
    winds: list[float] = []
    soil_ts: list[float] = []
    soil_ms: list[float] = []

    for offset in range(18):
        i = start_idx + offset
        fallback_temp = _LIVE_FALLBACK_CURVE["temperature_2m"][offset]
        fallback_dew = _LIVE_FALLBACK_CURVE["dew_point_2m"][offset]
        fallback_wind = _LIVE_FALLBACK_CURVE["wind_speed_10m"][offset]
        fallback_soil_t = _LIVE_FALLBACK_CURVE["soil_temperature_0cm"][offset]

        temps.append(_safe_float(raw_temp[i] if i < len(raw_temp) else None, fallback_temp))
        dews.append(_safe_float(raw_dew[i] if i < len(raw_dew) else None, fallback_dew))

        ccl_val = raw_ccl[i] if i < len(raw_ccl) else None
        cc_val = raw_cc[i] if i < len(raw_cc) else None
        if ccl_val is not None:
            resolved_ccl = _safe_float(ccl_val, 15.0)
        elif cc_val is not None:
            resolved_ccl = _safe_float(cc_val, 15.0)
        else:
            resolved_ccl = 15.0

        resolved_cc = (
            _safe_float(cc_val, resolved_ccl) if cc_val is not None else resolved_ccl
        )
        ccl_list.append(resolved_ccl)
        cc_list.append(resolved_cc)

        winds.append(_safe_float(raw_wind[i] if i < len(raw_wind) else None, fallback_wind))
        soil_ts.append(
            _safe_float(raw_soil_t[i] if i < len(raw_soil_t) else None, fallback_soil_t)
        )
        soil_ms.append(
            _safe_float(raw_soil_m[i] if i < len(raw_soil_m) else None, 0.18)
        )

    return {
        "timeline_hours": list(TIMELINE_HOURS),
        "timestamps": ts_slice,
        "temperature_2m": temps,
        "dew_point_2m": dews,
        "cloud_cover_low": ccl_list,
        "cloud_cover": cc_list,
        "wind_speed_10m": winds,
        "soil_temperature_0cm": soil_ts,
        "soil_moisture_0_to_1cm": soil_ms,
        "source": "open-meteo-live",
    }


def fetch_hourly_forecast(
    lat: float,
    lon: float,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Fetch 48h Open-Meteo forecast and extract aligned 14:00->07:00 IST slice."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": HOURLY_VARIABLES,
        "forecast_days": 2,
        "timezone": "Asia/Kolkata",
    }
    try:
        payload = _request_json_with_retry(FORECAST_URL, params=params, client=client)
        hourly = payload.get("hourly")
        if not isinstance(hourly, dict):
            raise ValueError("Missing 'hourly' object in Open-Meteo response")
        return _extract_aligned_slice(hourly)
    except Exception:
        return _get_live_fallback_forecast()


def _get_plot_attr(plot: Any, key: str, default: Any = None) -> Any:
    if isinstance(plot, Mapping):
        return plot.get(key, default)
    return getattr(plot, key, default)


def _offline_elevation_fallback(plots: Sequence[Any]) -> dict[str, dict[str, float]]:
    fallback: dict[str, dict[str, float]] = {}
    for plot in plots:
        plot_id = str(_get_plot_attr(plot, "id"))
        elevation_m = _safe_float(_get_plot_attr(plot, "elevation_m"), 175.0)
        raw_tpi_m = _safe_float(_get_plot_attr(plot, "tpi_m"), 0.0)
        fallback[plot_id] = {
            "elevation_m": round(elevation_m, 2),
            "raw_tpi_m": round(raw_tpi_m, 2),
        }
    return fallback


def _build_9_point_ring(lat: float, lon: float) -> list[tuple[float, float]]:
    return [
        (lat, lon),
        (lat + _TPI_DELTA_LAT, lon - _TPI_DELTA_LON),
        (lat + _TPI_DELTA_LAT, lon),
        (lat + _TPI_DELTA_LAT, lon + _TPI_DELTA_LON),
        (lat, lon - _TPI_DELTA_LON),
        (lat, lon + _TPI_DELTA_LON),
        (lat - _TPI_DELTA_LAT, lon - _TPI_DELTA_LON),
        (lat - _TPI_DELTA_LAT, lon),
        (lat - _TPI_DELTA_LAT, lon + _TPI_DELTA_LON),
    ]


def fetch_plot_elevation_tpi(
    plots: Sequence[Any],
    client: httpx.Client | None = None,
) -> dict[str, dict[str, float]]:
    """Fetch 90 m Copernicus DEM elevations and compute 9-point TPI per plot."""
    if not plots:
        return {}

    coords: list[tuple[float, float]] = []
    plot_ids: list[str] = []
    for plot in plots:
        plot_ids.append(str(_get_plot_attr(plot, "id")))
        lat = float(_get_plot_attr(plot, "lat"))
        lon = float(_get_plot_attr(plot, "lon"))
        coords.extend(_build_9_point_ring(lat, lon))

    # Batched in chunks of <= 90 coords (8 plots = 72 coords -> single GET request)
    elevations: list[float] = []
    try:
        for start in range(0, len(coords), 90):
            batch = coords[start : start + 90]
            params = {
                "latitude": ",".join(f"{pt[0]:.6f}" for pt in batch),
                "longitude": ",".join(f"{pt[1]:.6f}" for pt in batch),
            }
            payload = _request_json_with_retry(ELEVATION_URL, params=params, client=client)
            batch_elev = payload.get("elevation")
            if not isinstance(batch_elev, list) or len(batch_elev) != len(batch):
                raise ValueError("Incomplete elevation array from Open-Meteo")
            elevations.extend(float(val) for val in batch_elev)
    except Exception:
        return _offline_elevation_fallback(plots)

    results: dict[str, dict[str, float]] = {}
    for idx, plot_id in enumerate(plot_ids):
        ring = elevations[idx * 9 : (idx + 1) * 9]
        center_elev = ring[0]
        neighbors_mean = sum(ring[1:9]) / 8.0
        results[plot_id] = {
            "elevation_m": round(center_elev, 2),
            "raw_tpi_m": round(center_elev - neighbors_mean, 2),
        }
    return results
