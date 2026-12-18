# CoraNova · From Space to Shore

**An early-warning system for harmful algal blooms on the Mirfa–Marawah coast, Al Dhafra, UAE.**
Tatweer Hackathon Edition 2 · Track 1: Environment · Team Anthos Terra

- **Live demo:** https://coranova.vercel.app
- **Satellite console:** https://coranova.projects.earthengine.app/view/coranova
- **Staff Sign In** coranovaapp16@gmail.com, hello26@

## The problem at Mirfa

Off the coast of Al Mirfa lies one of the most important stretches of sea on Earth. The Marawah Marine Biosphere Reserve, the UAE's first UNESCO marine biosphere reserve, covers 4,255 sq km of seagrass, coral reef and mangrove. Its meadows feed most of Abu Dhabi's dugongs, and Bu Tinah, inside the reserve, holds the densest dugong population in the world. On the shore, the Mirfa desalination plant turns this same seawater into Al Dhafra's drinking water. One coast protects a vulnerable species and a region's water supply.

Harmful algal blooms threaten both. Abu Dhabi recorded 23 incidents in 2023, up from 19 in 2021. A bloom drains oxygen, kills fish and clouds the water until the seagrass starves of light. Blooms have shut beaches and desalination plants in Abu Dhabi.

Yet this whole stretch is watched from just two points. Two buoys cannot cover 4,255 sq km, so a bloom can start between them and only be noticed once it drifts onto a sensor. The Mirfa coast, where the desalination intake sits, relies on sampling visits four times a year. Damage is still found afterwards, once fish have already died.

**Two buoys. 4,255 sq km. Four visits a year at Mirfa. That gap is what CoraNova is built to close.**

## What CoraNova does

CoraNova watches the whole coast from space. It looks for patches of water whose colour is changing in a way that is unusual for that place and season, and turns them into a clear message for the people who protect this sea: **"this patch is changing, go here, now."**

It connects three steps:

- **See:** a view of the whole stretch between the buoys and between the sampling visits, not only at fixed points.
- **Check:** each warning comes with the reasons behind it, so the team can judge how seriously to take it and where to send a boat first.
- **Act:** people already on the coast, such as fishermen, beach visitors and residents, can be asked to look at a specific spot and send a photo, and can report anything unusual themselves.

CoraNova gives early warning, not a diagnosis. Only a laboratory test can confirm a harmful algal bloom. CoraNova's job is to make sure the right people know where to test, sooner.

## Built for the people on this coast

- **Rangers** at the Bu Tinah ranger station, who decide where boats go and when to raise the alarm.
- **Field scientists** who sample the water at Mirfa and across the reserve, and need to know where and when to take samples.
- **People on the shore:** fishermen, beach visitors and residents, who often see the first signs and can now help, in Arabic or English, with no sign-up needed.
- **The wider community** of Al Dhafra, whose drinking water and marine life depend on this coast staying healthy.

## Our goal

To move from finding damage after it happens to spotting change while there is still time to act, so the reserve's seagrass and dugongs and the region's water supply are protected by a view of the whole sea, not just two points in it.

## How it works

1. **Detect:** every new Sentinel-2 image (about every 5 days) is compared with the same spot's 2021–2025 seasonal history. Unusual chlorophyll, turbidity or floating-algae signals are flagged (robust z-score of 3 or more).
2. **Clean up:** clouds, haze, tide, shallow sea floor, shoreline pixels and satellite artefacts are removed or labelled, to avoid false alarms.
3. **Verify and rank:** each patch is checked on the previous and next satellite pass and ranked High, Medium or Low with written reasons.
4. **Ask the shore:** staff turn a patch into a "Satellite asks you" request with a link and QR code; people nearby reply with a photo.
5. **Act:** staff review the photos and run a field investigation. Only a lab result can confirm a bloom.

## What is in this prototype

| Part | What it does | Folder |
|---|---|---|
| Satellite console | Detection, clean-up, ranking with reasons, scientist tools (spectral fingerprint, nearby habitat, sea temperature, sampling plan) | `earth-engine/` (Google Earth Engine) |
| Home page | Overview and links, Arabic and English | `index.html` |
| Report to Protect | Citizen reporting: photo, location, category; Arabic first, no sign-up | `citizen/` |
| Investigations | Staff page: satellite alerts, one-click requests with QR code, citizen reports, field investigations | `staff/` |
| Database | Tables, security rules, photo storage, alerts, datasets used by the model | `supabase/` |
| Shared design | Theme, icons, logo | `shared/` |

Built on public data only: Copernicus Sentinel-2, Cloud Score+, WDPA, Allen Coral Atlas, NOAA OISST, ERA5 and GFS. Details: [`docs/DATASETS.md`](docs/DATASETS.md).

## Status

- **Working:** satellite console on real data; citizen and staff pages live and connected to Supabase; satellite alerts imported into the staff page; requests with QR codes; field investigations with a lab-result rule.
- **Tested** by two people outside the team (a senior lecturer in computer science, and an AI and data science engineer) through the live link.
- **Simulation:** the satellite detection uses real data; the field response in testing was simulated, because testers were not on the Mirfa coast.
- **Limits:**
  - CoraNova detects unusual water colour; it does not predict blooms or identify species.
  - Results are not yet validated against field or lab data; we have asked EAD for historical observations to do this.
  - Satellite patches reach the staff page by CSV export, and request links are shared by hand.

## Run it yourself

1. Create a Supabase project and run `supabase/schema.sql`, then `alerts.sql`, then `datasets.sql`.
2. Put the project URL and **publishable** key in `config.js`. Never use the secret key in the browser.
3. Serve the folder (`python3 -m http.server 8000`) and open `http://localhost:8000`.

Full steps: [`docs/SETUP.md`](docs/SETUP.md).

## Team Anthos Terra

| Name | Role | Programme and institution |
|---|---|---|
| Syeda Nizalia | Satellite analysis (Google Earth Engine) | BSc (Hons) Computer Science, University of West London, Ras Al Khaimah |
| Sanjitha Mohammed Furkan | Front end and UI | BSc (Hons) Computer Science, University of West London, Ras Al Khaimah |
| Thaspeeha | Back end (database and integration) | BSc (Hons) Computer Science, University of West London, Ras Al Khaimah |
| Insia | Testing and documentation | BSc (Hons) Computer Science, University of West London, Ras Al Khaimah |
| Saima Tanim | Site research and geographical analysis | Dubai College of Tourism; Level 3 in Tourism Operations |


