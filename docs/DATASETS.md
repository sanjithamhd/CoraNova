# Datasets

Checked against the Earth Engine catalogue on 8 Dec 2026. "Status in v1" says what the code really does.

| Dataset | Provider | ID | Resolution | Cadence | Status in v1 |
|---|---|---|---|---|---|
| Sentinel-2 L2A surface reflectance | ESA / Copernicus | `COPERNICUS/S2_SR_HARMONIZED` | 10–20 m | ~5 days | **Used** (detect, baseline, imagery) |
| Cloud Score+ | Google | `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED` (`cs_cdf`) | 10 m | per S2 image | **Used** (cloud/haze mask) |
| Protected areas | UNEP-WCMC (WDPA) | `WCMC/WDPA/current/polygons` | vector | monthly | **Used** (Marawah, Al Yasat boundaries) |
| Benthic habitat (seagrass = class 14) | Allen Coral Atlas | `ACA/reef_habitat/v2_0` | 5 m | static | **Used if mapped**; coverage checked at runtime |
| Sea surface temperature | NOAA (OISST v2.1) | `NOAA/CDR/OISST/V2_1` | 0.25° | daily | **Used on demand** (heatwave check against the 1991–2020 climatology) |
| ERA5 hourly 10 m wind | ECMWF / C3S | `ECMWF/ERA5/HOURLY` | ~31 km | hourly, delayed | **Used** (wind at overpass) |
| GFS 10 m wind forecast | NOAA | `NOAA/GFS0P25` | 0.25° | 6-hourly runs | **Used** (+0/24/48 h) |
| Ocean currents (uo, vo) | Copernicus Marine | `cmems_mod_glo_phy-cur_anfc_0.083deg_P1D-m` (GLOBAL_ANALYSISFORECAST_PHY_001_024) | 1/12° | daily, 10-day forecast | **Script provided**, needs a free Copernicus Marine account; not in Earth Engine |
| Copernicus Marine physics in Earth Engine | Copernicus Marine | `COPERNICUS/MARINE/GLOBAL_ANALYSISFORECAST_PHY_DAILY` | ~9 km | daily | Not used: **no surface-current bands** (only sea level, bottom T/S, ice, mixed layer) |
| HYCOM currents | HYCOM | `HYCOM/sea_water_velocity` | ~9 km | daily | Not used: **ends Sept 2024** |
| Mirfa power & water complex site | Global Energy Monitor | gem.wiki (24.121, 53.447) | point | – | **Used** as plant site; intake location not public |
| Bloom statistics, sampling network | EAD | Marine Water Quality Annual Report 2024 | – | annual | Context in pitch only |
| In-situ buoys (Marawah, Bu Tinah) | EAD | not public | – | 15 min | **Not available**: requested from EAD; not shown |
| Citizen reports, requests, investigations, alerts | CoraNova (Supabase) | tables in `supabase/*.sql` | – | live | **Used**; protected by Row Level Security |

Licences and acknowledgements: Copernicus Sentinel data (ESA); Copernicus Marine Service; Copernicus Climate Change Service (ERA5); NOAA GFS; UNEP-WCMC & IUCN (WDPA, non-commercial use); Allen Coral Atlas (CC BY 4.0); Global Energy Monitor (CC BY 4.0).
