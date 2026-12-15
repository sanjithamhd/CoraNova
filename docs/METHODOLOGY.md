# Scientific methodology (v1)

CoastWatch detects **unusual changes in water colour** on the Mirfa–Marawah coast and helps people decide what to investigate.
It does **not** detect harmful algal blooms on its own. Only field sampling and laboratory analysis can confirm one.

## 1. Study area

- **Marawah Marine Biosphere Reserve** boundary from the World Database on Protected Areas (`WCMC/WDPA/current/polygons`, filtered on `ISO3 = ARE` and a name containing "Marawah").
- **Mirfa power & water complex** plant site at 24.121° N, 53.447° E (Global Energy Monitor, gem.wiki). The seawater intake location is not public, so it is not drawn.
- **Analysis window** = bounding box of the reserve + 20 km around the Mirfa site. If WDPA returns nothing, a fallback rectangle is used and flagged as non-authoritative in the App.

## 2. Data per image (Sentinel-2 L2A, `COPERNICUS/S2_SR_HARMONIZED`)

**Quality mask (pixel is rejected if any is true):**
- Cloud Score+ `cs_cdf` < 0.65 (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`)
- Scene Classification (SCL) = cloud shadow (3), cloud medium/high (8, 9), thin cirrus (10), snow (11)
- Within **300 m** of any of the above (cloud-edge and adjacency artefacts)
- Non-physical reflectance (B2, B4, B5 ≤ 0, or B3 ≥ 0.3)
- Not classified as water (SCL ≠ 6)

**Indices:**

| Index | Formula | What it responds to |
|---|---|---|
| NDCI | (B5 − B4) / (B5 + B4) | Chlorophyll-a (red-edge vs red; Mishra & Mishra 2012) |
| Red reflectance | B4 | Suspended sediment / turbidity |
| FAI | B8A − [B4 + (B11 − B4)·(865−665)/(1610−665)] | Material at the surface (scum, floating algae, debris; Hu 2009 adapted to Sentinel-2) |
| Green reflectance | B3 | Used only for the optically-shallow flag |

## 3. Baseline (per pixel, per Sentinel-2 tile)

For a target image of tile *T* on date *D*:

- History = all images of **the same tile *T***, years **2019–2025**, within **±30 days of the same day-of-year**, excluding anything within 20 days of *D*.
- Per pixel: **median** *m* and **median absolute deviation** MAD of each index.
- Robust spread *s* = max(1.4826 · MAD, floor), with floors NDCI 0.01, red 0.002, FAI 0.002.
- **Valid observation count** *n* and **water frequency** (share of valid past observations classified as water).

A pixel is used only if *n* ≥ 8 **and** water frequency ≥ 80%. Otherwise it is shown as "no reliable baseline", never as normal.

Comparing each tile with its own history removes tile-to-tile processing differences, the straight-edge artefact we saw in early tests.

## 4. Anomaly score

    z = (x − m) / s          (robust z-score, per index)

**Whole-scene shift check:** the median NDCI z over all reliable water pixels. If |median| > 1.0, the whole scene has shifted (haze, glint or processing). The shift is subtracted before thresholding and reported in the App.

**Pixel classes** (threshold *k*, default 3):

| Level | Rule | Label |
|---|---|---|
| 1 | Any index z ≥ k | Observed water-colour anomaly |
| 2 | NDCI z ≥ k, red z < k (not sediment-like), not optically shallow | Possible elevated chlorophyll signal |
| 3 | Level 2 cluster that also appears on the previous or next Sentinel-2 date | Potential algal bloom (repeated chlorophyll signal) |
| 4 | Laboratory-confirmed species/toxins | Confirmed harmful algal bloom: **set by staff only, with a lab result** |

**Optically shallow flag:** seasonal median green reflectance > 0.06. In these pixels the sea floor (sand, seagrass) can change the colour, so they are never promoted to level 2.

## 5. Clusters

Anomalous pixels are grouped (8-connected) and kept if ≥ 25 pixels (1 ha at 20 m). Each cluster gets: area, mean/max/min of the z-scores, observed vs baseline NDCI, minimum baseline count, share of level-2 pixels, distance to the Mirfa site, and whether it intersects the Marawah reserve. ID format: `CW-YYYYMMDD-<lat>N<lon>E` (centroid).

## 6. Verification status (no probabilities)

| Status | When |
|---|---|
| Rejected | Insufficient history for part of the cluster |
| Unverified | Seen on one date only (the App says whether the previous/next pass was clear or cloudy) |
| Repeated observation | Also anomalous on the previous or next Sentinel-2 date within 12 days |
| Under review | Set by staff (investigation opened) |
| Independently corroborated | Set by staff after a citizen photo, field visit or other independent evidence supports it |

Every status shows the reasons that produced it.

## 7. Priority (ordinal, explained)

- **High:** repeated observation **and** (inside the Marawah reserve **or** ≤ 10 km from the Mirfa site)
- **Medium:** repeated observation, **or** inside the reserve, **or** ≤ 10 km from Mirfa, **or** peak z ≥ 6
- **Low:** otherwise. Rejected anomalies are not prioritised.

Habitat area is calculated **only** where the Allen Coral Atlas actually maps seagrass in the study area (checked at runtime). Otherwise the App says it is not available.

## 8. Ocean conditions (Predict, indicative)

- **ERA5 hourly** 10 m wind at the overpass time (reanalysis, several days behind real time).
- **GFS 0.25°** latest run, forecast hours 0 / 24 / 48 at the anomaly centroid.
- **Indicative wind drift** = 3% × 10 m wind. This is a common first approximation for surface drift, **not** a validated transport model.
- **Currents:** Copernicus Marine `cmems_mod_glo_phy-cur_anfc_0.083deg_P1D-m` (uo, vo) via `ocean/fetch_currents_cmems.py`, outside Earth Engine. `ocean/advect.py` moves particles with RK2 through the daily current field (plus optional windage) for 24 h / 48 h and labels results **MODEL OUTPUT – INDICATIVE**. It ignores tides below daily scale, mixing, shoreline effects and bloom growth or decay, and its ~9 km grid is coarse near islands.

## 9. Known scientific limitations

- NDCI responds to chlorophyll but also to some sediment and bottom effects in shallow, bright Gulf waters. The sediment and shallow flags reduce but do not remove this.
- Dust and high aerosol in the Gulf affect atmospheric correction. The scene-shift check helps; per-pixel residual errors remain.
- 2019–2025 baselines may include past bloom events, which widens the "normal" range (a conservative bias: fewer alerts).
- No in-situ data has been used yet to calibrate thresholds. **No detection accuracy is claimed** until ground-truth validation is done.
- Independent sensors (Sentinel-3 OLCI, Landsat 8/9) are not yet used for automatic corroboration.

## References

- Mishra, S. & Mishra, D.R. (2012). Normalized difference chlorophyll index. *Remote Sensing of Environment* 117, 394–406.
- Hu, C. (2009). A novel ocean color index to detect floating algae in the global oceans. *Remote Sensing of Environment* 113, 2118–2129.
- Pasquarella, V.J. et al. (2023). Cloud Score+ (Google Earth Engine).
- E.U. Copernicus Marine Service (2024). Global Ocean Physics Analysis and Forecast. doi:10.48670/moi-00016
- Hersbach, H. et al. (2020). The ERA5 global reanalysis. *QJRMS* 146, 1999–2049.
- Environment Agency – Abu Dhabi. Marine Water Quality Annual Report 2024.
