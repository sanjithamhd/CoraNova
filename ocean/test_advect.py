"""Unit tests for the advection maths only (synthetic fields used purely to check the code, never shown as data)."""
import math
import numpy as np
from advect import advect, bilinear, point_in_ring, seed_points


def grid(u_val, v_val):
    lats = np.linspace(23.8, 25.0, 15)
    lons = np.linspace(52.4, 54.0, 20)
    u = np.full((len(lats), len(lons)), u_val)
    v = np.full((len(lats), len(lons)), v_val)
    return lats, lons, u, v


def test_uniform_east_flow_moves_expected_distance():
    lats, lons, u, v = grid(0.1, 0.0)            # 0.1 m/s east for 24 h = 8.64 km
    path, stranded = advect(24.3, 53.0, u, v, lats, lons, 24)
    lat1, lon1 = path[-1]
    km = (lon1 - 53.0) * 111.32 * math.cos(math.radians(24.3))
    assert not stranded
    assert abs(km - 8.64) < 0.05, km
    assert abs(lat1 - 24.3) < 1e-9


def test_windage_adds_drift():
    lats, lons, u, v = grid(0.0, 0.0)
    path, _ = advect(24.3, 53.0, u, v, lats, lons, 24, wind=(0.0, 5.0), windage=0.03)  # 0.15 m/s north
    km = (path[-1][0] - 24.3) * 111.195
    assert abs(km - 12.96) < 0.05, km


def test_land_strands_particle():
    lats, lons, u, v = grid(0.5, 0.0)
    u[:, 12:] = np.nan                              # "land" east of a column
    path, stranded = advect(24.3, 53.0, u, v, lats, lons, 48)
    assert stranded


def test_bilinear_and_polygon():
    lats, lons, u, v = grid(0.2, -0.1)
    assert abs(bilinear(u, lats, lons, 24.0, 53.0) - 0.2) < 1e-12
    assert math.isnan(bilinear(u, lats, lons, 30.0, 53.0))
    sq = [[53.0, 24.0], [53.1, 24.0], [53.1, 24.1], [53.0, 24.1], [53.0, 24.0]]
    assert point_in_ring(53.05, 24.05, sq) and not point_in_ring(53.2, 24.05, sq)
    pts = seed_points({"type": "Polygon", "coordinates": [sq]}, n=30)
    assert len(pts) == 30 and all(24.0 <= p[0] <= 24.1 and 53.0 <= p[1] <= 53.1 for p in pts)


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn(); print("PASS", name)
