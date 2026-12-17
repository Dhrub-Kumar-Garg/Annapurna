"""Seed dataset and 600x420 SVG field layout for Bharatpur cluster (bharatpur-01)."""

from __future__ import annotations

from common.models import ClusterInfo, FeederWindow, ModeLiteral, PlotState

CLUSTER_ID = "bharatpur-01"
CLUSTER_BASE_LAT = 27.2152
CLUSTER_BASE_LON = 77.5030
DEFAULT_EVALUATED_AT = "2026-12-16T18:00:00+05:30"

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

_DEFAULT_CLUSTER = ClusterInfo(
    id=CLUSTER_ID,
    name_en="Kumher Cluster, Bharatpur",
    name_hi="कुम्हेर क्लस्टर, भरतपुर",
    district="Bharatpur, Rajasthan",
    feeder_window=FeederWindow(start="14:00", end="18:00"),
    max_concurrent_pumps=2,
    mode="live",
    evaluated_at=DEFAULT_EVALUATED_AT,
)


def _baseline_curve(tpi_m: float) -> list[float]:
    """Generate a neutral 18-hour baseline canopy curve prior to physics evaluation."""
    base_curve = [
        13.5, 11.4, 9.6, 8.1, 6.8, 5.7,
        4.9, 4.3, 3.9, 3.6, 3.5, 3.8,
        4.6, 6.5, 9.2, 12.1, 14.8, 16.9,
    ]
    offset = round(tpi_m * 0.45, 2)
    return [round(temp + offset, 2) for temp in base_curve]


def _make_plot(
    *,
    plot_id: str,
    farmer_name_en: str,
    farmer_name_hi: str,
    crop: str,
    crop_label_en: str,
    crop_label_hi: str,
    sensitivity_weight: float,
    lat: float,
    lon: float,
    elevation_m: float,
    tpi_m: float,
    soil_moisture: float,
    svg_polygon: str,
    svg_centroid: tuple[int, int],
) -> PlotState:
    hourly = _baseline_curve(tpi_m)
    return PlotState(
        id=plot_id,
        farmer_name_en=farmer_name_en,
        farmer_name_hi=farmer_name_hi,
        crop=crop,
        crop_label_en=crop_label_en,
        crop_label_hi=crop_label_hi,
        sensitivity_weight=sensitivity_weight,
        lat=lat,
        lon=lon,
        elevation_m=elevation_m,
        tpi_m=tpi_m,
        soil_moisture=soil_moisture,
        min_canopy_c=min(hourly),
        risk_level="GREEN",
        priority_score=0.0,
        hourly_canopy_c=hourly,
        svg_polygon=svg_polygon,
        svg_centroid=svg_centroid,
        assigned_slot=None,
    )


_DEFAULT_PLOTS: tuple[PlotState, ...] = (
    _make_plot(
        plot_id="plot-1",
        farmer_name_en="Ramesh Chaudhary",
        farmer_name_hi="रमेश चौधरी",
        crop="mustard",
        crop_label_en="Mustard (Sarson)",
        crop_label_hi="सरसों",
        sensitivity_weight=0.95,
        lat=27.2144,
        lon=77.5028,
        elevation_m=173.0,
        tpi_m=-2.4,
        soil_moisture=0.13,
        svg_polygon="208,252 392,252 386,388 214,388",
        svg_centroid=(300, 320),
    ),
    _make_plot(
        plot_id="plot-2",
        farmer_name_en="Savita Devi",
        farmer_name_hi="सविता देवी",
        crop="potato",
        crop_label_en="Potato (Aloo)",
        crop_label_hi="आलू",
        sensitivity_weight=1.00,
        lat=27.2142,
        lon=77.5014,
        elevation_m=173.3,
        tpi_m=-2.1,
        soil_moisture=0.12,
        svg_polygon="40,272 186,270 190,384 44,380",
        svg_centroid=(115, 326),
    ),
    _make_plot(
        plot_id="plot-3",
        farmer_name_en="Harish Jat",
        farmer_name_hi="हरीश जाट",
        crop="potato",
        crop_label_en="Potato (Aloo)",
        crop_label_hi="आलू",
        sensitivity_weight=1.00,
        lat=27.2143,
        lon=77.5043,
        elevation_m=173.6,
        tpi_m=-1.8,
        soil_moisture=0.15,
        svg_polygon="414,270 560,272 556,380 410,384",
        svg_centroid=(485, 326),
    ),
    _make_plot(
        plot_id="plot-4",
        farmer_name_en="Mukesh Sharma",
        farmer_name_hi="मुकेश शर्मा",
        crop="mustard",
        crop_label_en="Mustard (Sarson)",
        crop_label_hi="सरसों",
        sensitivity_weight=0.90,
        lat=27.2153,
        lon=77.5012,
        elevation_m=174.3,
        tpi_m=-1.1,
        soil_moisture=0.18,
        svg_polygon="36,144 182,142 174,256 38,252",
        svg_centroid=(108, 198),
    ),
    _make_plot(
        plot_id="plot-5",
        farmer_name_en="Sunita Verma",
        farmer_name_hi="सुनीता वर्मा",
        crop="tomato",
        crop_label_en="Tomato (Tamatar)",
        crop_label_hi="टमाटर",
        sensitivity_weight=0.95,
        lat=27.2155,
        lon=77.5029,
        elevation_m=174.6,
        tpi_m=-0.8,
        soil_moisture=0.16,
        svg_polygon="200,142 400,142 392,234 208,236",
        svg_centroid=(300, 188),
    ),
    _make_plot(
        plot_id="plot-6",
        farmer_name_en="Brijesh Meena",
        farmer_name_hi="बृजेश मीणा",
        crop="gram",
        crop_label_en="Gram (Chana)",
        crop_label_hi="चना",
        sensitivity_weight=0.80,
        lat=27.2154,
        lon=77.5045,
        elevation_m=175.7,
        tpi_m=0.3,
        soil_moisture=0.21,
        svg_polygon="418,142 564,144 562,252 426,256",
        svg_centroid=(492, 198),
    ),
    _make_plot(
        plot_id="plot-7",
        farmer_name_en="Devendra Singh",
        farmer_name_hi="देवेंद्र सिंह",
        crop="wheat",
        crop_label_en="Wheat (Gehun)",
        crop_label_hi="गेहूं",
        sensitivity_weight=0.25,
        lat=27.2165,
        lon=77.5018,
        elevation_m=176.8,
        tpi_m=1.4,
        soil_moisture=0.24,
        svg_polygon="38,38 282,32 276,124 36,126",
        svg_centroid=(158, 80),
    ),
    _make_plot(
        plot_id="plot-8",
        farmer_name_en="Kamla Devi",
        farmer_name_hi="कमला देवी",
        crop="wheat",
        crop_label_en="Wheat (Gehun)",
        crop_label_hi="गेहूं",
        sensitivity_weight=0.25,
        lat=27.2166,
        lon=77.5040,
        elevation_m=177.3,
        tpi_m=1.9,
        soil_moisture=0.26,
        svg_polygon="302,32 562,38 564,126 298,124",
        svg_centroid=(431, 80),
    ),
)


def get_default_cluster(
    mode: ModeLiteral = "live",
    evaluated_at: str | None = None,
) -> ClusterInfo:
    """Return a fresh deep copy of the default bharatpur-01 cluster metadata."""
    cluster = _DEFAULT_CLUSTER.model_copy(deep=True)
    cluster.mode = mode
    if evaluated_at is not None:
        cluster.evaluated_at = evaluated_at
    return cluster


def get_default_plots() -> list[PlotState]:
    """Return fresh deep copies of all 8 Bharatpur seed plots."""
    return [plot.model_copy(deep=True) for plot in _DEFAULT_PLOTS]


def get_timeline_hours() -> list[str]:
    """Return a fresh copy of the 18 hourly timeline labels."""
    return list(TIMELINE_HOURS)
