"""Tests for Bharatpur seed data, coordinates, mutation safety, and SVG geometry."""

from __future__ import annotations

import math

from common.seed_data import (
    CLUSTER_BASE_LAT,
    CLUSTER_BASE_LON,
    get_default_cluster,
    get_default_plots,
    get_timeline_hours,
)


def _parse_polygon(svg_polygon: str) -> list[tuple[float, float]]:
    vertices: list[tuple[float, float]] = []
    for pair in svg_polygon.strip().split():
        x_str, y_str = pair.split(",")
        vertices.append((float(x_str), float(y_str)))
    return vertices


def _point_strictly_in_polygon(px: float, py: float, poly: list[tuple[float, float]]) -> bool:
    """Return True iff (px, py) is strictly inside the polygon (not on boundary)."""
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        cross = (px - x1) * (y2 - y1) - (py - y1) * (x2 - x1)
        if abs(cross) < 1e-9:
            min_x, max_x = min(x1, x2), max(x1, x2)
            min_y, max_y = min(y1, y2), max(y1, y2)
            if min_x - 1e-9 <= px <= max_x + 1e-9 and min_y - 1e-9 <= py <= max_y + 1e-9:
                return False

    inside = False
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > py) != (yj > py):
            x_intersect = (xj - xi) * (py - yi) / (yj - yi) + xi
            if px < x_intersect:
                inside = not inside
        j = i
    return inside


def _point_to_segment_distance(
    px: float, py: float, x1: float, y1: float, x2: float, y2: float
) -> float:
    dx, dy = x2 - x1, y2 - y1
    len_sq = dx * dx + dy * dy
    if len_sq == 0:
        return math.hypot(px - x1, py - y1)
    t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / len_sq))
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))


def _segments_intersect(
    a1: tuple[float, float],
    a2: tuple[float, float],
    b1: tuple[float, float],
    b2: tuple[float, float],
) -> bool:
    def _orient(p: tuple[float, float], q: tuple[float, float], r: tuple[float, float]) -> float:
        return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])

    o1 = _orient(a1, a2, b1)
    o2 = _orient(a1, a2, b2)
    o3 = _orient(b1, b2, a1)
    o4 = _orient(b1, b2, a2)
    return (o1 * o2 <= 0) and (o3 * o4 <= 0) and max(min(a1[0], a2[0]), min(b1[0], b2[0])) <= min(
        max(a1[0], a2[0]), max(b1[0], b2[0])
    ) and max(min(a1[1], a2[1]), min(b1[1], b2[1])) <= min(
        max(a1[1], a2[1]), max(b1[1], b2[1])
    )


def _min_polygon_distance(
    poly_a: list[tuple[float, float]], poly_b: list[tuple[float, float]]
) -> float:
    na, nb = len(poly_a), len(poly_b)
    for i in range(na):
        for j in range(nb):
            if _segments_intersect(
                poly_a[i], poly_a[(i + 1) % na], poly_b[j], poly_b[(j + 1) % nb]
            ):
                return 0.0
    for pt in poly_a:
        if _point_strictly_in_polygon(pt[0], pt[1], poly_b):
            return 0.0
    for pt in poly_b:
        if _point_strictly_in_polygon(pt[0], pt[1], poly_a):
            return 0.0

    best = float("inf")
    for pt in poly_a:
        for j in range(nb):
            b1, b2 = poly_b[j], poly_b[(j + 1) % nb]
            best = min(best, _point_to_segment_distance(pt[0], pt[1], b1[0], b1[1], b2[0], b2[1]))
    for pt in poly_b:
        for i in range(na):
            a1, a2 = poly_a[i], poly_a[(i + 1) % na]
            best = min(best, _point_to_segment_distance(pt[0], pt[1], a1[0], a1[1], a2[0], a2[1]))
    return best


def _haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    radius = 6_371_000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * radius * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def test_default_cluster_metadata() -> None:
    cluster = get_default_cluster()
    assert cluster.id == "bharatpur-01"
    assert cluster.name_en == "Kumher Cluster, Bharatpur"
    assert cluster.name_hi == "कुम्हेर क्लस्टर, भरतपुर"
    assert cluster.district == "Bharatpur, Rajasthan"
    assert cluster.feeder_window.start == "14:00"
    assert cluster.feeder_window.end == "18:00"
    assert cluster.max_concurrent_pumps == 2
    assert len(get_timeline_hours()) == 18


def test_eight_plots_names_coordinates_and_attributes() -> None:
    plots = get_default_plots()
    assert len(plots) == 8

    ids = [p.id for p in plots]
    assert ids == [f"plot-{i}" for i in range(1, 9)]
    assert len(set(ids)) == 8

    for plot in plots:
        assert plot.farmer_name_en.strip()
        assert plot.farmer_name_hi.strip()
        assert plot.crop_label_en.strip()
        assert plot.crop_label_hi.strip()
        assert 173.0 <= plot.elevation_m <= 178.0
        assert len(plot.hourly_canopy_c) == 18

        dist_from_base = _haversine_meters(CLUSTER_BASE_LAT, CLUSTER_BASE_LON, plot.lat, plot.lon)
        assert dist_from_base <= 350.0

    for i, plot_a in enumerate(plots):
        distances = [
            _haversine_meters(plot_a.lat, plot_a.lon, plot_b.lat, plot_b.lon)
            for j, plot_b in enumerate(plots)
            if i != j
        ]
        nearest = min(distances)
        farthest = max(distances)
        assert 100.0 <= nearest <= 250.0
        assert farthest <= 450.0


def test_svg_polygons_bounds_centroids_and_non_overlapping() -> None:
    plots = get_default_plots()
    parsed: dict[str, list[tuple[float, float]]] = {}

    for plot in plots:
        vertices = _parse_polygon(plot.svg_polygon)
        assert len(vertices) >= 4
        xs = [v[0] for v in vertices]
        ys = [v[1] for v in vertices]

        assert min(xs) >= 25.0 and max(xs) <= 575.0
        assert min(ys) >= 25.0 and max(ys) <= 395.0
        assert max(xs) - min(xs) >= 80.0
        assert max(ys) - min(ys) >= 60.0

        cx, cy = plot.svg_centroid
        assert _point_strictly_in_polygon(float(cx), float(cy), vertices)
        parsed[plot.id] = vertices

    plot_ids = list(parsed.keys())
    for i in range(len(plot_ids)):
        for j in range(i + 1, len(plot_ids)):
            gap = _min_polygon_distance(parsed[plot_ids[i]], parsed[plot_ids[j]])
            assert gap >= 8.0, f"{plot_ids[i]} and {plot_ids[j]} gap too small: {gap:.2f}px"

    centroids = {p.id: p.svg_centroid for p in plots}
    ridge_max_y = max(centroids["plot-7"][1], centroids["plot-8"][1])
    slope_min_y = min(centroids["plot-4"][1], centroids["plot-5"][1], centroids["plot-6"][1])
    slope_max_y = max(centroids["plot-4"][1], centroids["plot-5"][1], centroids["plot-6"][1])
    bowl_min_y = min(centroids["plot-1"][1], centroids["plot-2"][1], centroids["plot-3"][1])
    assert ridge_max_y < slope_min_y
    assert slope_max_y < bowl_min_y


def test_helpers_return_fresh_non_aliased_copies() -> None:
    cluster_a = get_default_cluster()
    cluster_a.feeder_window.start = "00:00"
    cluster_a.mode = "simulate_frost"

    cluster_b = get_default_cluster()
    assert cluster_b.feeder_window.start == "14:00"
    assert cluster_b.mode == "live"

    plots_a = get_default_plots()
    plots_a[0].tpi_m = 99.0
    plots_a[0].hourly_canopy_c[0] = -99.0
    plots_a.pop()

    plots_b = get_default_plots()
    assert len(plots_b) == 8
    assert plots_b[0].tpi_m == -2.4
    assert plots_b[0].hourly_canopy_c[0] != -99.0
