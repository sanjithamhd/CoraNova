<div align="center">
 
# 🛰️ CoraNova · From Space to Shore
 
### Satellite early warning for harmful algal blooms on the Mirfa–Marawah coast, Al Dhafra, UAE
 
**Tatweer Hackathon Edition 2 · Track 1: Environment · Team Anthos Terra**
 

[Live website](https://coranova.vercel.app) · [Pitch deck](https://coranova-pitch.vercel.app/#1) · [Satellite console](https://coranova.projects.earthengine.app/view/coranova) · [Demo](https://canva.link/4wakj36zspf9zt9)

</div>

> **Judges:** see [JUDGES.md](JUDGES.md) for the working MVP, architecture, code guide and what is real.

> [!IMPORTANT]
> CoraNova provides **early warning, not diagnosis**. It flags water whose colour is unusual for that place and season. A harmful algal bloom can only be confirmed by laboratory analysis.

---

## Contents

1. [Overview](#1-overview)
2. [Links and how to try it](#2-links-and-how-to-try-it)
3. [Method](#3-method)
4. [Technology](#4-technology)
5. [Testing and validation](#5-testing-and-validation)
6. [Improvements from testing](#6-improvements-from-testing)
7. [Changes since Milestone 3](#7-changes-since-milestone-3)
8. [Novelty](#8-novelty)
9. [Feasibility and cost](#9-feasibility-and-cost)
10. [EAD and Al Dhafra Municipality Discussions](#10-ead-and-al-dhafra-municipality-discussions)
11. [Future work](#11-future-work)
12. [Impact and vision](#12-impact-and-vision)
13. [Repository](#13-repository)
14. [Limitations](#14-limitations)
15. [Data and acknowledgements](#15-data-and-acknowledgements)
16. [AI use](#16-ai-use)
17. [Team](#17-team)

---

## 1. Overview

### Context

The **Marawah Marine Biosphere Reserve**, off Al Mirfa, was the UAE's first UNESCO marine biosphere reserve. It covers **4,255 km²** of seagrass, coral reef and mangrove.

- **Wildlife:** its meadows feed most of Abu Dhabi's dugongs, and Bu Tinah, inside the reserve, holds the densest dugong population in the world.
- **Drinking water:** on the shore, the Mirfa desalination plant draws on the same water to supply Al Dhafra.

### Problem

Harmful algal blooms (HABs) deplete oxygen, kill fish and shade seagrass, and they have closed beaches and desalination plants in Abu Dhabi. Abu Dhabi recorded **23 incidents in 2023**, up from 19 in 2021. Monitoring of this coast relies on a small number of fixed points:

| Indicator | Value |
|---|---|
| Area of the reserve | 4,255 km² |
| Fixed monitoring buoys | 2 |
| Sampling visits per year at Mirfa | ≈ 4 |

<sub>Buoy and sampling figures come from the team's desk research on Al Dhafra marine monitoring.</sub>

A bloom can form between these points and go unnoticed until it reaches a sensor or causes visible damage.

### Approach

CoraNova monitors the whole coast with Sentinel-2 imagery. It compares each location with its own seasonal history and turns unusual water-colour patches into explained alerts. Staff and coastal communities can then act on those alerts.

| Stage | Function | Component |
|---|---|---|
| **See** | Detect unusual water colour across the full coastline | Satellite console (Google Earth Engine) |
| **Check** | Rate each alert High, Medium or Low, with the evidence for and against it | Investigations (staff) |
| **Act** | Ask people on the shore for photos, run field investigations, record the lab result and the response | Report to Protect (citizens) and Investigations |

### Objectives

- **Earlier detection:** detect change before damage, not after it.
- **Wider coverage:** spatial coverage between buoys and between sampling visits.
- **Transparency:** every alert shows its reasoning.
- **Community participation:** bilingual (Arabic and English) community verification, with no sign-up.
- **Scientific integrity:** satellite anomalies are never reported as confirmed blooms.

---

## 2. Links and how to try it

| Resource | URL |
|---|---|
| Live website (MVP) | https://coranova.vercel.app |
| Demo video | https://canva.link/4wakj36zspf9zt9 |
| Pitch deck | https://coranova-pitch.vercel.app/#1 |
| Satellite console | https://coranova.projects.earthengine.app/view/coranova |
| Product walkthrough | https://coranova.vercel.app/platform/ |

### Try it in five minutes

1. **Satellite console:** open the console and choose an observation date. Patches of unusual water colour appear on the map, each compared with the same spot's 2021–2025 normal and listed with its priority and reasons.
2. **Citizen app:** open https://coranova.vercel.app/citizen/ on a phone. Switch between Arabic and English, choose what you saw, add a photo, your location and any smell, and send. No sign-up is needed.
3. **Staff app:** open https://coranova.vercel.app/staff/ and sign in with the staff demo account below. Under **Satellite alerts**, choose **2026-12-06** to see the 17 real patches. Each one shows its confidence, z-score bars and evidence checks. From an alert you can create a *"Satellite asks you"* request (link, QR code, WhatsApp) and open a field investigation.
4. **Walkthrough:** the demo video shows the whole flow, from detection to response.

**Staff demo account (Investigations)**

| | |
|---|---|
| Sign-in page | https://coranova.vercel.app/staff/ |
| Email | `coranovaapp16@gmail.com` |
| Password | `hello26@` |

<sub>A demo account for judges and reviewers, shared for the hackathon review period. Its password will be changed after judging.</sub>

---

## 3. Method

```mermaid
flowchart LR
    A[Sentinel-2 L2A] --> B[Cloud and artefact masking]
    B --> C[Seasonal baseline<br/>2021–2025, robust z ≥ 3]
    C --> D[Evidence checks<br/>High / Medium / Low]
    D --> E[Staff review]
    E --> F[Community request<br/>link · QR · WhatsApp]
    F --> G[Citizen report]
    G --> H[Field investigation<br/>O₂ · NH₃ · H₂S]
    H --> I[Laboratory result<br/>and response]
```

1. **Detection:** each Sentinel-2 acquisition (about every 5 days) is compared with the same location's 2021–2025 seasonal distribution. Three indices are scored:
   - the chlorophyll index (NDCI);
   - turbidity (red band);
   - the Floating Algae Index (FAI).

   Pixels with a robust z-score of 3 or more are grouped into patches.
2. **Clean-up:** clouds and haze (Cloud Score+, with a 300 m buffer), shallow sea floor and tide, shoreline pixels and tile seams are removed or labelled.
3. **Evidence and ranking:** each patch receives eight evidence checks and a rule-based evidence score out of 6. It is then classified **High**, **Medium** or **Low** confidence, with written reasons. The console also checks the previous and next satellite pass.
4. **Community verification:** staff convert a patch into a *"Satellite asks you"* request, with a link, a QR code and a WhatsApp message in Arabic and English. Respondents submit a photo, their location and any smell.
5. **Confirmation:** field investigations record dissolved oxygen, ammonia and hydrogen sulphide. An alert cannot be marked *bloom confirmed* without a laboratory result.

Detailed method: [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md)

---

## 4. Technology

| Layer | Technology | Role |
|---|---|---|
| Imagery | Copernicus Sentinel-2 L2A (`COPERNICUS/S2_SR_HARMONIZED`) | 10–20 m surface reflectance; used for detection and baselines |
| Cloud masking | Cloud Score+ (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`) | Cloud and haze removal before comparison |
| Analysis | Google Earth Engine (JavaScript API, Earth Engine App) | Anomaly detection, clean-up, ranking, the scientist tools and CSV export of alerts. The scientist tools are spectral fingerprint, nearby habitat, sea temperature and sampling plan. |
| Context data | WDPA, Allen Coral Atlas, NOAA OISST v2.1, ERA5, GFS | Protected areas, seagrass habitat, marine heatwave check, wind |
| Database | Supabase (PostgreSQL, PostGIS, Row Level Security, Storage) | Reports, photos, requests, alerts, investigations, lab results, status history |
| Front end | HTML, CSS, JavaScript; Leaflet; qrcode.js | Citizen and staff applications; Arabic-first, right-to-left aware |
| Hosting | Vercel | Website, applications and pitch deck |
| Drift model | Python, Copernicus Marine currents | Indicative patch drift with unit tests; not part of the live alert flow |

The browser uses only the Supabase publishable key. The repository contains no secret keys or credentials.

---

## 5. Testing and validation

> [!NOTE]
> **Evidence is reported in two separate categories.**
>
> | | Satellite-based observation | Physical verification |
> |---|---|---|
> | Definition | Real Sentinel-2 data processed by CoraNova | Field sampling or laboratory confirmation |
> | Status | **Completed** (6 December 2026) | **Not yet conducted** |
> | What it establishes | The detection and evidence pipeline works on real data | Whether a flagged patch was a bloom |

### 5.1 Satellite observations: 6 December 2026

CoraNova was run on real Sentinel-2 observations of the Mirfa–Marawah coast. The resulting patches were imported into the staff application for review.

| Parameter | Result |
|---|---|
| Acquisition date | 6 December 2026 (Sentinel-2 L2A) |
| Baseline | Same location and season, 2021–2025 |
| Patches assessed | **17** |
| Evidence checks per patch | **8**: clouds and haze, past images, tile seam, sea floor and tide, sediment, chlorophyll signal, floating algae, repeat sightings |
| Classification | All 17 rated **Low confidence**: 13 as tile-seam artefacts and 4 as sea-floor or tide effects |
| Interpretation | No bloom was indicated or claimed |

This result is consistent with the system's purpose. In shallow, bright coastal water, the evidence checks suppressed the most common sources of false alarms instead of escalating every anomaly.

<table>
<tr>
<td align="center"><img src="docs/evidence/staff-17-patches.png" width="420" alt="Staff application after importing the 6 Dec 2026 CSV: 17 patches imported"/><br/>17 patches imported for 6 Dec 2026</td>
<td align="center"><img src="docs/evidence/evidence-checks.png" width="420" alt="Alert card for a 6 Dec 2026 patch: Low confidence, evidence score 1/6 and the evidence checks"/><br/>Evidence card: confidence, z-scores and checks</td>
</tr>
</table>

### 5.2 External review: three testers

Three reviewers from outside the development team sent written feedback on 15 December 2026. Two tested the live prototype; the third reviewed the concept and detection approach.

| Reviewer | Background | Scope | Written feedback (summary) |
|---|---|---|---|
| Dr. H. Shaheen | Course Leader & Senior Lecturer in Computer Science, University of West London (RAK) | Full prototype | Praised the *"Satellite asks you"* feature and bilingual reporting. Requested four things: anomaly scores and confidence levels; a way to tell blooms from cloud and sediment; a map with alert history; an end-to-end workflow and validation. |
| Farhana Kamaruddin | AI and data science engineer | Home page, satellite console, citizen page, staff page | Noted that the 6 Dec 2026 data *"effectively flags patch priority levels against the 2021–2025 baseline with clear rationale"*. Found that QR and link requests work seamlessly, and that the lab-result rule *"maintains scientific rigor"*. |
| Sumaya Khan | R&D Engineer (Nanotechnology), Protium Technologies | Concept and detection approach | Noted that *"not all algae are green"*. Suggested odour, gases (H₂S, ammonia) and dissolved oxygen as extra indicators. Supported the Floating Algae Index while noting its limits for blooms below the surface. Asked about the response after detection, such as sonication. |

> *"One of the strongest aspects of your solution is that it recognises the importance of ground verification rather than treating satellite anomalies as confirmed algal blooms."*
> — Dr. H. Shaheen

<table>
<tr>
<td align="center"><img src="docs/evidence/feedback-shaheen.png" width="300" alt="Written feedback from Dr H Shaheen, 15 Dec 2026"/><br/>Feedback: Dr H Shaheen</td>
<td align="center"><img src="docs/evidence/feedback-kamaruddin.png.png" width="300" alt="Written feedback from F. Kamaruddin, 15 Dec 2026"/><br/>Feedback: F. Kamaruddin</td>
<td align="center"><img src="docs/evidence/feedback-sumaya.png" width="300" alt="Written feedback from Sumaya Khan, 15 Dec 2026"/><br/>Feedback: Sumaya Khan</td>
</tr>
</table>

### 5.3 End-to-end workflow

The complete sequence was run on the live system:

1. satellite alert;
2. staff review;
3. community request (link and QR code);
4. citizen report with a photo;
5. field investigation;
6. the laboratory-result rule.

> [!WARNING]
> The satellite data and patch locations were real. The citizen report and field investigation were simulated test entries, because the testers were not on the Mirfa coast.

<table>
<tr>
<td align="center"><img src="docs/evidence/alert-journey.png" width="420" alt="Progress tracker for a real 6 Dec 2026 alert, with simulated shore report and investigation"/><br/>Alert progress tracker (shore report and investigation simulated)</td>
<td align="center"><img src="docs/evidence/citizen-report.png" width="200" alt="Report to Protect citizen form on a phone"/><br/>Citizen report on a phone</td>
</tr>
</table>

### 5.4 Technical checks

| Component | Method | Result |
|---|---|---|
| Citizen application | Headless Chrome on mobile viewports. Checked: Arabic right-to-left layout, request card, photo, geolocation, submission, English switch | Pass |
| Staff application | Reports, status history, requests with QR code, investigations, lab-result guard | Pass |
| Drift model | Unit tests (`ocean/advect.py`) | 4 / 4 pass |
| Responsive layout | Six screen sizes, from 2560×1440 to phone | No overflow |

Details: [`docs/TESTING_AND_LIMITATIONS.md`](docs/TESTING_AND_LIMITATIONS.md)

---

## 6. Improvements from testing

| Feedback | Change implemented |
|---|---|
| Show anomaly scores and confidence | **Confidence classification:** each alert has High, Medium or Low confidence and an evidence score out of 6. Bars show z-scores for NDCI, turbidity and FAI. The score is rule-based, not a probability. |
| Separate blooms from cloud, sediment and other effects | **False-positive detection:** eight evidence checks per alert, each marked for or against. Applied to the 6 Dec 2026 data, all 17 patches were classified as likely false alarms. |
| Not all algae are green | **Red-brown anomalies:** a patch where chlorophyll and the red band both rise is kept as *"possible red-brown bloom or sediment, check on site"*. Before, it was dismissed as sediment. This applies in both the console and the staff application. |
| Odour and gases as early signs | **Reporting options:** citizens can report a smell (fishy, rotten egg, musty or earthy, chemical) and a category. Investigations record dissolved oxygen, ammonia and hydrogen sulphide, and flag low oxygen. |
| Link satellite and ground observations | **Community verification:** *"Satellite asks you"* requests offer a link, a QR code and WhatsApp sharing, with a message in Arabic and English. Reports are matched to their alert, with the distance from the requested point. |
| Map, history and the full workflow | **Alert tracking:** a map of alerts by confidence and of citizen reports, plus repeat-sighting notes within 1 km. Each alert has a progress tracker: detected, reviewed, request sent, shore reports, investigation, lab result, response. Status only moves forward. |
| Response after detection | Investigations record the response decided, with sonication among the options. CoraNova records decisions; it does not start interventions. |

---

## 7. Changes since Milestone 3

| Area | Change |
|---|---|
| Confidence | High / Medium / Low levels, evidence score out of 6, anomaly bars |
| False alarms | Eight evidence checks per alert, shown for and against |
| Red-brown blooms | Chlorophyll and red-band rises are kept for checking, not dismissed |
| Reporting | Smell options for citizens; O₂, NH₃ and H₂S fields in investigations |
| Community verification | WhatsApp sharing and copy link next to the QR code |
| Tracking | Alert map, repeat sightings, progress tracker, forward-only status |
| Response | Response recorded after the laboratory result |
| Website homepage redesign | Redesigned the existing Cora Nova website homepage to be more product-focused, highlighting the environmental challenge, monitoring gap, See → Check → Act workflow, coastal monitoring map.
| Accessibility | An accessibility button on the home page and the platform: three text sizes, high contrast, stop animations, highlight links and a readable font, remembered on the device |
| Guided tours | Step-by-step tours on the platform page (9 steps, Arabic and English), in Investigations (each tab in turn) and in the satellite console (11 steps, with the control being described outlined) |
| Staff sign-in | Show / hide password button, and Enter to sign in |

---

## 8. Novelty

| Existing approach | What it covers | What CoraNova adds |
|---|---|---|
| Fixed buoys and scheduled sampling | Accurate readings at a few points, a few times a year | A view of the whole coast between those points and between visits |
| Regional ocean-colour products (e.g. chlorophyll maps from ocean-colour satellites) | Broad chlorophyll patterns, typically at hundreds of metres to kilometres per pixel | 10–20 m detail near the shore, each spot compared with its **own** seasonal normal, and the evidence for and against each alert |
| General citizen-science apps | Public reports of what people notice | Targeted requests: the satellite asks people near a **specific** flagged patch to check it |

CoraNova's contribution is the **combination** of the following, built for the Mirfa–Marawah coast:

- per-location anomaly detection at high resolution;
- explainable evidence checks;
- targeted community verification;
- a tracked path from detection to laboratory result.

We have not found an existing tool for this coast that combines these steps. We would welcome being pointed to one.

---

## 9. Feasibility and cost

**Who could run it.** A coastal monitoring team, such as rangers and marine scientists responsible for the reserve, would review alerts and send requests. Field teams would sample and record lab results. This is a proposed operating model; no operator has agreed to run CoraNova.

**What it costs to run.** The software runs on public data and standard cloud services:

| Item | Cost (list prices, December 2026) |
|---|---|
| Sentinel-2 imagery and Cloud Score+ | Free |
| Google Earth Engine | Free for noncommercial and research use, within a monthly compute quota. Government operational use needs a commercial licence, billed per compute hour (from $0.40 per EECU-hour, plus a platform fee). |
| Supabase (database, storage) | Free tier for testing; Pro from $25 per month |
| Vercel (hosting) | Hobby plan for non-commercial use; Pro $20 per member per month |
| Field sampling and laboratory tests | Uses existing sampling capacity; costs depend on the operator |

The running cost of the software is small compared with one bloom closing a beach or a desalination intake. The main real-world costs are staff time and field and laboratory work, which CoraNova aims to direct to the right place sooner.

**Who benefits.**

- **Rangers and scientists:** prioritised, explained alerts.
- **The desalination plant and the Al Dhafra community:** earlier warning near the intake.
- **Fishermen and residents:** a simple way to report what they see.
- **The reserve's wildlife:** seagrass, dugongs and turtles.

---

## 10. EAD and Al Dhafra Municipality Discussions

Team Anthos Terra has reached out to the **Environment Agency – Abu Dhabi (EAD)** and **Al Dhafra Municipality** to explore potential collaboration, technical guidance, and local validation opportunities for CoraNova.

| Date | Organisation | Status |
|---|---|---|
| December 2026 | EAD | The team requested an introduction to a marine scientist or remote-sensing specialist familiar with Al Dhafra's coast to review the prototype. The request was forwarded to EAD's research and biodiversity teams. |
| 15 December 2026 | EAD | EAD's ADERN facilitation team requested a cover letter or presentation outlining the team, project scope, required datasets, expected outcomes, and support sought before assessing the meeting request. |
| December 2026 | Al Dhafra Municipality | The team contacted municipality representatives to explore potential collaboration. The municipality indicated that the requested technical support was outside its scope. The team is exploring whether other forms of local coordination or facilitation may be possible. |
| Next | Both | The team will submit the requested information to EAD and continue exploring suitable local collaboration opportunities. |

<p align="center"><img src="docs/evidence/ead-response.png" width="600" alt="Email response from EAD's ADERN facilitation team, 15 Dec 2026"/><br/>EAD response, 15 December 2026</p>

Areas the team hopes to explore with EAD:

- **Environmental research:** bloom history and local conditions.
- **Expert feedback:** review of the detection approach.
- **Field validation:** comparison with historical observations and laboratory results.
- **Coastal monitoring:** complementing the existing buoys and sampling visits.
- **Marine conservation:** seagrass, dugongs and turtles in the Marawah reserve.

### Potential Engagement with Al Dhafra Municipality

- Seeking introductions to relevant local organisations and stakeholders.
- Exploring guidance on suitable local collaboration opportunities.
- Identifying possible connections with community and environmental initiatives.


> [!CAUTION]
> Discussions with both organisations are at an early stage and ongoing. No formal partnership, agreement, endorsement, or approval has been confirmed. Nothing in this repository should be interpreted as official support from EAD or Al Dhafra Municipality.

---

## 11. Future work

| Horizon | Work |
|---|---|
| Near term | **Field validation:** compare flagged patches with historical observations and new field samples |
| | **Laboratory testing:** confirm or reject alerts, and use the outcomes to calibrate thresholds |
| | **Sentinel-3 OLCI integration:** extra bands for bloom pigments, and an independent check on Sentinel-2 alerts |
| | **Red-tide index:** tuned to the dinoflagellate blooms documented in UAE waters |
| | **Sub-surface bloom indicators:** alongside FAI |
| Medium term | **In-situ sensors:** dissolved oxygen, NH₃ and H₂S at high-priority sites, with placement agreed with experts |
| | **Automated delivery:** alerts sent from Earth Engine to the staff application without CSV export |
| | **Citizen rewards:** for example, discounts with local brands |
| Long term | **Other coastlines:** extension across the UAE and beyond |
| | **Learning from outcomes:** status history and lab results are stored for future model training. No model has been trained yet. |

---

## 12. Impact and vision

CoraNova aims to make coastal change visible **while there is still time to act**, across the whole sea rather than at a few fixed points.

- **Coastal protection:** earlier, targeted checks before a bloom spreads over seagrass or reaches shore.
- **Marine biodiversity:** protecting the seagrass meadows that feed dugongs and sea turtles.
- **Water security:** better awareness of water conditions near the Mirfa desalination plant.
- **Community:** a simple bilingual channel for fishermen and residents to contribute observations.
- **Sustainability:** built on free, public satellite data and open tools. CoraNova complements buoys, sampling and expert judgement rather than replacing them, and can be extended at low cost.

---

## 13. Repository

| Path | Contents |
|---|---|
| `earth-engine/` | Satellite console: detection, clean-up, ranking, scientist tools, alert export |
| `index.html`, `shared/` | Website and shared design |
| `platform/` | Platform hub |
| `citizen/` | Report to Protect: citizen reporting, Arabic first, no sign-up |
| `staff/` | Investigations: alerts, map, tracker, requests, reports, field investigations |
| `supabase/` | Schema, Row Level Security, storage, datasets |
| `ocean/` | Indicative drift model |
| `docs/` | Methodology, datasets, setup, testing and limitations |
| `screenshots/` | Citizen app screenshots on three phone sizes, in Arabic and English, with accessibility check results (`_checks.json`) |
| `preview/` | Offline preview for local testing: the citizen and staff apps running on a mock database, so they open without a Supabase project. Not part of the live site. |

**Run locally**

```bash
# 1. In Supabase, run in order: schema.sql, alerts.sql, datasets.sql, feedback_update.sql
# 2. Add the project URL and publishable key to config.js
python3 -m http.server 8000   # then open http://localhost:8000
```

Setup: [`docs/SETUP.md`](docs/SETUP.md) · Data: [`docs/DATASETS.md`](docs/DATASETS.md)

---

## 14. Limitations

- **Scope of detection:** CoraNova detects unusual water colour. It does not predict blooms or identify species.
- **Validation:** results have not yet been validated against field or laboratory data. The thresholds (z ≥ 3, 300 m cloud buffer) are defaults, not calibrated values.
- **Optical confounders:** shallow sea floor, sediment and dust can mimic bloom signals. The evidence checks reduce this but do not remove it.
- **Manual steps:** alerts reach the staff application by CSV export, and requests are shared by hand.
- **Unavailable data:** EAD buoy data and the desalination intake location are not public.
- **Corroboration:** cross-checks against Sentinel-3 and Landsat are not yet automated.

---

## 15. Data and acknowledgements

All data used is public:

- **Satellite imagery:** Copernicus Sentinel-2 (ESA) and Cloud Score+ (Google).
- **Protected areas and habitat:** WDPA (UNEP-WCMC & IUCN) and the Allen Coral Atlas (CC BY 4.0).
- **Ocean and weather:** NOAA OISST v2.1, ERA5 (C3S), NOAA GFS and the Copernicus Marine Service.
- **Infrastructure:** Global Energy Monitor (CC BY 4.0).

Imagery contains modified Copernicus Sentinel data. The team thanks the three external reviewers for their time and written feedback.

---

## 16. AI use

AI tools supported parts of this project. The team directed the work, reviewed every output and is responsible for the final submission.

| Tool | Used for |
|---|---|
| Claude (Anthropic) | Coding assistance and debugging support for the website and Earth Engine scripts |
| Kokoro (open-source text-to-speech) | The AI-generated narration voice in the pitch video |

Scientific claims were checked against the cited sources.

---

## 17. Team

| Member | Role |
|---|---|
| Syeda Nizalia | Satellite Analysis (Google Earth Engine) |
| Sanjitha Mohammed Furkan| Frontend Development and UI |
| Thaspeeha Vahithu | Backend Development (Database and Integration) |
| Insia Syed | Testing and Documentation |
| Saima Tasnim| Site Research and Geographical Analysis |

<sub>Syeda, Sanjitha, Thaspeeha and Insia: BSc (Hons) Computer Science, University of West London, Ras Al Khaimah. Saima: Dubai College of Tourism.</sub>

<div align="center">
<br/>
<sub>CoraNova · From Space to Shore · Team Anthos Terra · 2026</sub>
</div>
