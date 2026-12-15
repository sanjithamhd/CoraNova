"""
CoastWatch – INDICATIVE surface-drift scenario (exploratory, not an operational forecast).

Moves particles seeded inside each anomaly polygon with real Copernicus Marine daily surface
currents (from fetch_currents_cmems.py) plus an optional wind-drift term, and writes where
they could be after 24 h and 48 h.

What this is NOT: a validated hydrodynamic or bloom-transport model. It ignores vertical mixing,
tides at sub-daily scale (daily-mean currents), shoreline interaction, growth and decay of the bloom,
and the coarse 1/12° (~9 km) grid near islands and shallows. Results are labelled MODEL OUTPUT – INDICATIVE.

Usage:
    python advect.py --currents out/currents.nc --clusters coastwatch_clusters_20261206.geojson \
        --start 2026-12-06T07:00 [--wind-u 4.2 --wind-v -1.0 --windage 0.03]
Output: out/drift_<date>.geojson  (24 h and 48 h particle positions + hulls)
"""
import json
import math
import argparse
import numpy as np

R_EARTH = 6371000.0


def bilinear(field, lats, lons, lat, lon):
    """Bilinear interpolation on a regular lat/lon grid. Returns nan outside the grid or next to land (nan)."""
    if lat < lats[0] or lat > lats[-1] or lon < lons[0] or lon > lons[-1]:
        return float("nan")
    i = min(np.searchsorted(lats, lat) - 1, len(lats) - 2)
    j = min(np.searchsorted(lons, lon) - 1, len(lons) - 2)
    i, j = max(i, 0), max(j, 0)
    ty = (lat - lats[i]) / (lats[i + 1] - lats[i])
    tx = (lon - lons[j]) / (lons[j + 1] - lons[j])
    q = field[i:i + 2, j:j + 2]
    if not np.all(np.isfinite(q)):
        return float("nan")
    return float((1 - ty) * ((1 - tx) * q[0, 0] + tx * q[0, 1]) + ty * ((1 - tx) * q[1, 0] + tx * q[1, 1]))


def step(lat, lon, u, v, dt):
    """Move a point by velocity (u east, v north, m/s) for dt seconds on a sphere (small-step approximation)."""
    dlat = (v * dt) / R_EARTH
    dlon = (u * dt) / (R_EARTH * math.cos(math.radians(lat)))
    return lat + math.degrees(dlat), lon + math.degrees(dlon)


def advect(lat, lon, u_field, v_field, lats, lons, hours, dt_s=3600.0, wind=(0.0, 0.0), windage=0.0):
    """RK2 (midpoint) advection through a steady field for `hours`. Returns list of (lat, lon) per hour.
    A particle that hits land/no-data stays where it is (flagged as stranded)."""
    path, stranded = [(lat, lon)], False
    for _ in range(int(hours * 3600 / dt_s)):
        u1 = bilinear(u_field, lats, lons, lat, lon)
        v1 = bilinear(v_field, lats, lons, lat, lon)
        if not (math.isfinite(u1) and math.isfinite(v1)):
            stranded = True
            path.append((lat, lon))
            continue
        u1 += windage * wind[0]; v1 += windage * wind[1]
        mlat, mlon = step(lat, lon, u1, v1, dt_s / 2)
        u2 = bilinear(u_field, lats, lons, mlat, mlon)
        v2 = bilinear(v_field, lats, lons, mlat, mlon)
        if not (math.isfinite(u2) and math.isfinite(v2)):
            u2, v2 = u1 - windage * wind[0], v1 - windage * wind[1]
        u2 += windage * wind[0]; v2 += windage * wind[1]
        lat, lon = step(lat, lon, u2, v2, dt_s)
        path.append((lat, lon))
    return path, stranded


def seed_points(geom, n=40, rng=None):
    """Random points inside a GeoJSON Polygon/MultiPolygon (rejection sampling on the bounding box)."""
    rng = rng or np.random.default_rng(0)
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    rings = [p[0] for p in polys]
    xs = [c[0] for r in rings for c in r]; ys = [c[1] for r in rings for c in r]
    out, tries = [], 0
    while len(out) < n and tries < n * 200:
        tries += 1
        x, y = rng.uniform(min(xs), max(xs)), rng.uniform(min(ys), max(ys))
        if any(point_in_ring(x, y, r) for r in rings):
            out.append((y, x))
    return out


def point_in_ring(x, y, ring):
    inside, j = False, len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-15) + xi:
            inside = not inside
        j = i
    return inside


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--currents", required=True)
    ap.add_argument("--clusters", required=True)
    ap.add_argument("--start", required=True, help="ISO time of the satellite observation, e.g. 2026-12-06T07:00")
    ap.add_argument("--wind-u", type=float, default=0.0, help="10 m wind east component m/s (e.g. from GFS in the App)")
    ap.add_argument("--wind-v", type=float, default=0.0)
    ap.add_argument("--windage", type=float, default=0.0, help="fraction of wind added to drift, e.g. 0.03")
    ap.add_argument("--out", default="out")
    a = ap.parse_args()

    import xarray as xr
    ds = xr.open_dataset(a.currents)
    ds = ds.isel(depth=0) if "depth" in ds.dims else ds
    sl = ds.sel(time=np.datetime64(a.start), method="nearest")
    lats, lons = sl.latitude.values, sl.longitude.values
    u, v = sl.uo.values, sl.vo.values
    used_time = str(sl.time.values)[:16]

    clusters = json.load(open(a.clusters))
    feats = []
    for f in clusters["features"]:
        pid = f["properties"].get("id", "cluster")
        for h in (24, 48):
            pts, stranded_n = [], 0
            for lat0, lon0 in seed_points(f["geometry"]):
                path, stranded = advect(lat0, lon0, u, v, lats, lons, h, wind=(a.wind_u, a.wind_v), windage=a.windage)
                pts.append([path[-1][1], path[-1][0]]); stranded_n += int(stranded)
            feats.append({"type": "Feature", "geometry": {"type": "MultiPoint", "coordinates": pts},
                          "properties": {"id": pid, "hours": h, "stranded_particles": stranded_n,
                                         "currents_time": used_time, "wind_u": a.wind_u, "wind_v": a.wind_v,
                                         "windage": a.windage, "data_type": "MODEL OUTPUT – INDICATIVE",
                                         "source": "Copernicus Marine cmems_mod_glo_phy-cur_anfc_0.083deg_P1D-m"}})
    import os
    os.makedirs(a.out, exist_ok=True)
    out = os.path.join(a.out, "drift_" + a.start[:10].replace("-", "") + ".geojson")
    json.dump({"type": "FeatureCollection", "features": feats}, open(out, "w"))
    print("Wrote", out)


if __name__ == "__main__":
    main()
