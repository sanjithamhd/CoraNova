# CoraNova: proof of the working MVP

**Team Anthos Terra · Tatweer Hackathon Edition 2 · Track 1: Environment**

A technical walkthrough of CoraNova: the live system, its architecture, what is new, and where to find it in the code. It also shows clearly which parts run on real data, which were tested with sample entries, and which are still planned.

For the complete project documentation, see [README.md](README.md).

> [!IMPORTANT]
> CoraNova gives **early warning, not diagnosis**. It flags water whose colour is unusual for that place and season. Only a laboratory result can confirm a harmful algal bloom, and the app enforces this.

---

## 1. See it working (5 minutes)

| What to open | Link | What you should see |
|---|---|---|
| Satellite console | https://coranova.projects.earthengine.app/view/coranova | Real Sentinel-2 imagery of the Mirfa–Marawah coast. Pick a date and unusual-colour patches appear, each with priority and reasons. Press **Take the tour** for an 11-step guide. |
| Staff app (Investigations) | https://coranova.vercel.app/staff/ | Sign in with the demo account below. Under **Satellite alerts**, choose **2026-12-06** to see the 17 real patches with confidence, z-score bars and 8 evidence checks. Press **Take the tour**. |
| Citizen app (Report to Protect) | https://coranova.vercel.app/citizen/ | Open on a phone. Arabic or English, no sign-up: choose what you saw, add a photo, location and smell, and send. |
| Website and platform | https://coranova.vercel.app · https://coranova.vercel.app/platform/ | Product overview in Arabic and English, accessibility options, guided platform tour. |
| Demo video | https://canva.link/4wakj36zspf9zt9 | The full flow from satellite detection to lab result. |
| Pitch deck | https://coranova-pitch.vercel.app/#1 | 8 slides. |

**Staff demo account** (for judges and reviewers; the password will be changed after judging)

| | |
|---|---|
| Email | `vahithuthaspeeha@gmail.com` |
| Password | `hello1` |

**A full run-through to try:** in the staff app, open a 6 Dec 2026 alert → create a *"Satellite asks you"* request (link, QR code, WhatsApp text) → open the link on a phone and send a citizen report → back in the staff app, see the report matched to the alert with its distance → open an investigation, enter O₂ / NH₃ / H₂S readings → try to mark **Bloom confirmed** without a lab result: the app refuses.

### Hardware

CoraNova has **no hardware**. It is software only: free satellite data, a web app and a phone browser. Proof that it works is in the live links above, the demo video and these screenshots:

| Screenshot | Shows |
|---|---|
| [`docs/evidence/staff-17-patches.png`](docs/evidence/staff-17-patches.png) | The 17 real patches of 6 Dec 2026 imported into the staff app |
| [`docs/evidence/evidence-checks.png`](docs/evidence/evidence-checks.png) | An alert card: confidence, evidence score, z-score bars and the 8 checks |
| [`docs/evidence/alert-journey.png`](docs/evidence/alert-journey.png) | The progress tracker of one alert, from detection to lab result |
| [`docs/evidence/citizen-report.png`](docs/evidence/citizen-report.png) | The citizen form on a phone |
| [`screenshots/`](screenshots/) | The citizen app on three phone sizes, in Arabic and English, every step |

---

## 2. How it works

### Data flow

```mermaid
flowchart LR
    subgraph EE["Google Earth Engine"]
        S2[Sentinel-2 L2A<br/>+ Cloud Score+] --> PREP[prep / qualityMask<br/>clouds, haze, coast, edges]
        PREP --> BASE[baseline<br/>same tile, orbit, season<br/>2021–2025 median + MAD]
        BASE --> Z[analyseImage<br/>robust z for NDCI, red, FAI]
        Z --> CL[classify + clusters<br/>z ≥ 3 → patches]
        CL --> CON[Console app<br/>priority, reasons,<br/>scientist tools]
        CL --> CSV[export_alerts.js<br/>CSV of patches]
    end
    CSV -->|import| ALERTS[(alerts)]
    subgraph SB["Supabase (PostgreSQL + PostGIS, Row Level Security)"]
        ALERTS
        REQ[(verification_requests)]
        REP[(reports + photos)]
        INV[(investigations)]
        HIST[(status_history)]
    end
    ALERTS --> STAFF[Staff app<br/>evidence checks,<br/>confidence, map]
    STAFF -->|"Satellite asks you"<br/>link · QR · WhatsApp| REQ
    REQ --> CIT[Citizen app<br/>photo, location, smell]
    CIT --> REP
    REP --> STAFF
    STAFF --> INV
    INV -->|lab result required<br/>to confirm a bloom| HIST
```

### Data structure

```mermaid
erDiagram
    alerts ||--o{ verification_requests : "asks the shore about"
    verification_requests ||--o{ reports : "answered by"
    alerts ||--o{ investigations : "checked in the field by"
    alerts ||--o{ status_history : "status changes"
    investigations ||--o{ status_history : "status changes"
    alerts {
        text id "patch ID, e.g. CW-20261206-..."
        date obs_date
        float lat_lon
        float z_ndci_z_red_z_fai
        bool near_seam_in_marawah
        text status "forward-only"
    }
    verification_requests {
        uuid id
        float lat_lon "requested point"
        date obs_date
    }
    reports {
        uuid id
        text category_smell
        geometry geom "PostGIS point"
        text photo "Storage path"
    }
    investigations {
        uuid id
        text status "bloom_confirmed needs lab_result"
        float o2_nh3_h2s
        text lab_result
        text response
    }
```

Tables are defined in [`supabase/schema.sql`](supabase/schema.sql) and [`supabase/alerts.sql`](supabase/alerts.sql). The public can only **insert** reports and photos. Only signed-in staff, checked by the `is_staff()` function, can read or change anything.

---

## 3. Technical notes

### Where the code is

| Path | What it does | Key parts to look at |
|---|---|---|
| `earth-engine/coranova_lib.js` (438 lines) | Detection engine | `qualityMask`, `prep` (clean-up), `baseline` (seasonal median and MAD), `analyseImage` (robust z-scores and per-granule haze correction), `classify`, `clusters`, `persistence` |
| `earth-engine/coranova_app.js` (646 lines) | Satellite console (Earth Engine App) | Map, alert list, priority and reasons, guided tour (`TOUR`) |
| `earth-engine/coranova_science.js` (230 lines) | Scientist tools | `spectralFingerprint`, `habitatExposure` (seagrass), `seaTemperature` (marine heatwave), `samplingPlan` |
| `earth-engine/export_alerts.js` | Exports one date's patches as CSV for the staff app | `DATE`, `COLUMNS` |
| `staff/app.js` (682 lines) | Investigations app | `assess` (8 evidence checks and confidence), `csvToAlerts` / `importAlerts`, `drawMap`, `repeatsOf` (repeat sightings within 1 km), `journey` (progress tracker), `drawQr` / `shareText` (requests), `loadInvestigations` (lab-result rule) |
| `citizen/app.js` (268 lines) | Report to Protect | Arabic/English text, `loadPhoto`, `getLocation`, `send`, request card for *"Satellite asks you"* links |
| `supabase/*.sql` | Database | Tables, PostGIS trigger, Row Level Security, storage rules |
| `ocean/advect.py` | Indicative drift model (not in the live flow) | `advect`, with 4 unit tests in `ocean/test_advect.py` |
| `shared/` | Website design, Arabic translation, accessibility panel, tour engine | `home-i18n.js`, `a11y.js`, `tour.js` |

### How detection works in the code

1. `prep` masks clouds and haze with Cloud Score+ and a 300 m buffer, removes pixels near the swath edge and the shoreline, and computes NDCI, red-band turbidity and the Floating Algae Index (FAI).
2. `baseline` takes the **same tile and same orbit** in the same season over 2021–2025 and computes the median and the median absolute deviation (MAD × 1.4826, with a floor).
3. `analyseImage` computes a robust z-score per pixel: (today − normal) ÷ spread. It removes a whole-granule shift if the granule is hazy, and marks optically shallow water.
4. `classify` and `clusters` keep pixels with z ≥ 3 and group them into patches with an ID, area, distance to Mirfa and z statistics.
5. In the staff app, `assess` runs 8 evidence checks on each patch (clouds and haze, past images, tile seam, sea floor and tide, sediment, chlorophyll signal, floating algae, repeat sightings). It gives a rule-based score out of 6 and a High, Medium or Low confidence. This is not a probability.

### Run it yourself

**Quickest: no setup, no accounts**

```bash
git clone <this repository> && cd <repository folder>
python3 -m http.server 8000      # then open http://localhost:8000/preview/
```

The preview runs the real citizen and staff code against a mock database with **sample data** kept in your browser. Nothing is sent anywhere. The staff page opens already signed in, with sample reports, requests and investigations. It is for testing the code only; the live site uses the real database.

**Full setup with your own database**

```bash
# 1. In a Supabase project, run in order:
#    supabase/schema.sql, supabase/alerts.sql, supabase/datasets.sql, supabase/feedback_update.sql
# 2. Put the project URL and publishable (anon) key in config.js
# 3. Serve the folder
python3 -m http.server 8000      # then open http://localhost:8000
```

**Satellite console**

1. In the Earth Engine Code Editor, add `coranova_lib.js`, `coranova_science.js` and `coranova_app.js` to a repository.
2. Run `coranova_app.js` to open the console.
3. To feed the staff app, set `DATE` in `export_alerts.js`, run it and start the export task (the CSV goes to Google Drive), then import the CSV under **Satellite alerts** in the staff app.

**Drift model tests**

```bash
cd ocean && pip install numpy pytest && python3 -m pytest test_advect.py     # 4 tests
```

Full setup: [`docs/SETUP.md`](docs/SETUP.md). The repository contains no secret keys; the browser uses only the Supabase publishable key.

---

## 4. Novelty: what is new and where to see it

| What is new | Where judges can see it |
|---|---|
| **Each spot is compared with its own normal.** Not one threshold for the whole sea, but the same tile and orbit, same season, over five years, with robust statistics that ignore outliers. | Code: `baseline` and `analyseImage` in `earth-engine/coranova_lib.js`. App: the z-score bars on each alert card. |
| **Every alert explains itself, for and against.** Eight checks show why a patch might be a bloom and why it might be cloud, seam, sea floor or sediment. On 6 Dec 2026 this correctly ruled out all 17 patches instead of raising false alarms. | Code: `assess` in `staff/app.js`. App: staff app → Satellite alerts → 2026-12-06 → "Evidence checks". |
| **Red-brown blooms are kept, not dismissed.** A patch where chlorophyll and the red band both rise is flagged "possible red-brown bloom or sediment, check on site" (added after tester feedback that not all algae are green). | Code: `redBrown` in `staff/app.js`. |
| **"Satellite asks you": the satellite asks people near a specific patch to check it.** One request becomes a link, a QR code and a bilingual WhatsApp message. Replies are matched to the alert with their distance from the point. | Code: `drawQr`, `shareText`, `requestLink` in `staff/app.js`; request card in `citizen/app.js`. App: any alert → create request. |
| **A tracked path from satellite to lab.** Each alert has a progress tracker (detected → reviewed → request sent → shore reports → investigation → lab result → response). Status only moves forward, and a bloom cannot be confirmed without a lab result. | Code: `journey`, `promoteAlert` (forward-only status) and the lab-result check in `loadInvestigations`, all in `staff/app.js`. App: try to mark "Bloom confirmed" without a lab result. |
| **Smell and gas readings as early signs.** Citizens report smells (fishy, rotten egg, musty, chemical); investigations record O₂, NH₃ and H₂S and flag low oxygen. | Code: `gasFlags` in `staff/app.js`. App: citizen form and investigation form. |

We have not found another tool for this coast that combines these steps. Each part alone exists elsewhere; the combination for the Mirfa–Marawah coast is ours.

---

## 5. What is real and what is not

| Part | Status |
|---|---|
| Sentinel-2 imagery, cloud masking and anomaly detection in the console | **Live, real data.** Not simulated. |
| The 17 patches of 6 Dec 2026 in the staff app | **Real.** Exported from the console and imported as CSV. All 17 were rated Low confidence (13 tile seams, 4 sea floor or tide); no bloom was claimed. |
| Staff app, citizen app, database, photo upload, requests, QR codes, investigations | **Live and working** on Vercel and Supabase. |
| `preview/` folder | **Sample data only**, for running the code locally without a database. Not part of the live site. |
| Citizen reports and the field investigation in our test run | **Test entries.** The testers were not on the Mirfa–Marawah coast, so their photos were not taken there. The app received, matched and tracked them correctly. |
| Laboratory results | **None yet.** No field sampling has been done; the lab-result rule was tested with test entries. |
| Alert delivery from Earth Engine to the staff app | **Working, with one manual step.** Alerts are exported from the console as a CSV file and uploaded in the staff app. Automatic delivery is on the roadmap. |
| Drift model (`ocean/`) | **Built and tested** (4 unit tests pass). Kept outside the live alert flow until it can be checked against field observations, so its results are indicative. |
| Buoy count and sampling frequency (2 buoys, about 4 visits a year) | **From our desk research** on Al Dhafra marine monitoring. To be confirmed with EAD, as monitoring data is not public. |
| EAD and Al Dhafra Municipality | **Early discussions only.** No partnership, agreement or endorsement. See section 10 of the README. |
| Citizen rewards, Sentinel-3, in-situ sensors, automatic delivery | **Future work**, not built. |

---

<sub>CoraNova · From Space to Shore · Team Anthos Terra · 2026</sub>
