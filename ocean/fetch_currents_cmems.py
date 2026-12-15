"""
CoastWatch – fetch real surface currents for the Mirfa–Marawah region from Copernicus Marine.

Why this script exists: Google Earth Engine has no live surface-current data
(HYCOM ended in Sept 2024; the Copernicus Marine physics dataset in Earth Engine has no uo/vo bands).

Dataset: Global Ocean Physics Analysis and Forecast (GLOBAL_ANALYSISFORECAST_PHY_001_024),
         currents sub-dataset  cmems_mod_glo_phy-cur_anfc_0.083deg_P1D-m  (uo, vo; daily mean; 1/12°)
         doi:10.48670/moi-00016
Check the exact dataset_id in the Copernicus Marine catalogue if this one is renamed.

Setup (once):
    pip install copernicusmarine xarray netCDF4 numpy
    copernicusmarine login          # free account at marine.copernicus.eu

Run:
    python fetch_currents_cmems.py --start 2026-12-01 --end 2026-12-10

Outputs (in ./out):
    currents.nc                     raw NetCDF subset
    currents_points.csv             lon, lat, time_ms, date, u, v, speed  (upload to Earth Engine as a table asset,
                                    then set CONFIG.CURRENTS_ASSET in coastwatch_lib.js)
"""
import argparse
import os

# Study window: bounding box that contains the Marawah reserve (WDPA) and 20 km around the Mirfa complex.
# Kept slightly larger than the Earth Engine AOI so particles near the edge still have data.
BBOX = dict(minimum_longitude=52.4, maximum_longitude=54.0, minimum_latitude=23.8, maximum_latitude=25.0)
DATASET_ID = "cmems_mod_glo_phy-cur_anfc_0.083deg_P1D-m"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", required=True, help="YYYY-MM-DD")
    ap.add_argument("--end", required=True, help="YYYY-MM-DD (forecast days allowed, up to +10 days)")
    ap.add_argument("--out", default="out")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    import copernicusmarine  # imported here so the rest of the repo works without it
    import xarray as xr
    import numpy as np

    nc = os.path.join(a.out, "currents.nc")
    copernicusmarine.subset(
        dataset_id=DATASET_ID, variables=["uo", "vo"],
        start_datetime=a.start + "T00:00:00", end_datetime=a.end + "T23:59:59",
        minimum_depth=0, maximum_depth=1,
        output_filename=os.path.basename(nc), output_directory=a.out, **BBOX)

    ds = xr.open_dataset(nc)
    ds = ds.isel(depth=0) if "depth" in ds.dims else ds
    rows = ["lon,lat,time_ms,date,u,v,speed"]
    for t in ds.time.values:
        sl = ds.sel(time=t)
        u, v = sl.uo.values, sl.vo.values
        ms = int(np.datetime64(t, "ms").astype("int64"))
        date = str(np.datetime_as_string(t, unit="D"))
        for i, lat in enumerate(ds.latitude.values):
            for j, lon in enumerate(ds.longitude.values):
                if np.isfinite(u[i, j]) and np.isfinite(v[i, j]):
                    rows.append(f"{lon:.4f},{lat:.4f},{ms},{date},{u[i, j]:.4f},{v[i, j]:.4f},{np.hypot(u[i, j], v[i, j]):.4f}")
    out_csv = os.path.join(a.out, "currents_points.csv")
    with open(out_csv, "w") as f:
        f.write("\n".join(rows))
    print(f"Wrote {nc} and {out_csv} ({len(rows) - 1} points). Source: Copernicus Marine Service, {DATASET_ID}.")


if __name__ == "__main__":
    main()
