# Setup

Three parts, each independent: **Earth Engine App** (science), **Supabase** (citizen reports + investigations), **static web pages** (citizen + staff).

---

## A. Earth Engine (≈15 min)

1. In the Code Editor, open the repository **`users/sanjithamhd/coranova`** (or your own; then change the `require(...)` lines at the top of each script).
2. Create four files and paste the matching script into each, then **Save**:
   - `coranova_lib` ← `earth-engine/coranova_lib.js`
   - `coranova_science` ← `earth-engine/coranova_science.js`
   - `coranova_app` ← `earth-engine/coranova_app.js`
   - `export_alerts` ← `earth-engine/export_alerts.js`
3. Open `coranova_app` → **Run**. Pick a Sentinel-2 date and click **Analyse this date**. The first run of a date takes 1–3 minutes (baselines are computed per tile from 2021–2025).
4. **Publish:** **Apps** → **New App** → source `coranova_app` → **Publish**. Ours is `https://coranova.projects.earthengine.app/view/coranova`. A published app is a snapshot: after any change, **Save**, then **Publish** again.
5. `CITIZEN_URL` at the top of `coranova_app.js` must point to the live citizen page, with the trailing slash (`https://coranova.vercel.app/citizen/`).
6. **Alerts for the staff page:** open `export_alerts`, set `DATE`, **Run**, and start the CSV task in **Tasks**. Download `coranova_alerts_<date>.csv` from Google Drive (folder `coastwatch_exports`) and import it on the staff page, Satellite alerts tab.

**If you see an error:** copy the red text from the Console and fix the line it names. The usual cause is a wrong `require` path.

---

## B. Supabase (≈15 min)

1. Create a project at supabase.com.
2. **SQL Editor**: run these files in order, each once:
   1. `supabase/schema.sql`: tables, PostGIS, security rules, the private `report-photos` bucket and Data API grants
   2. `supabase/alerts.sql`: satellite alerts table (staff only)
   3. `supabase/datasets.sql`: the 8 datasets the model uses
   4. `supabase/feedback_update.sql`: smell, response and gas readings; read access to PostGIS's coordinate table
3. **Authentication → Providers:** keep Email enabled.
4. **Project Settings → API Keys:** copy the **Project URL** (`https://<ref>.supabase.co`) and the **publishable** key (`sb_publishable_…`) into `config.js`. **Never** put the secret / `service_role` key in any file.
5. Each staff member clicks **Create account** on the staff page; then add them to the staff list in the SQL Editor:
   ```sql
   insert into staff (user_id, name)
   select id, 'Name' from auth.users where email = 'person@example.com';
   ```

What citizens can do: **insert** a report and **upload** a photo. They cannot read anything back.
What staff can do: read and update reports, alerts, requests, investigations and history; view photos through short-lived signed links.

---

## C. Deploy the pages on Vercel (≈10 min)

1. From the project folder: `vercel --prod` (or import the GitHub repo in Vercel: Framework **Other**, no build command).
2. Pages (ours):
   - Home: `https://coranova.vercel.app`
   - Citizen: `https://coranova.vercel.app/citizen/`
   - Staff: `https://coranova.vercel.app/staff/`
3. `config.js` finds the citizen address by itself, so request links and QR codes work on Vercel and on localhost. `.vercelignore` keeps `earth-engine/`, `ocean/`, `preview/`, `docs/`, `supabase/` and `screenshots/` off the website.

**Local test:** `python3 -m http.server 8000`, then open `http://localhost:8000/staff/`. The `preview/` pages run with sample data and no database (never deployed, never committed).

---

## D. Ocean currents (optional, ≈20 min)

```bash
cd ocean
pip install copernicusmarine xarray netCDF4 numpy
copernicusmarine login                       # free account at marine.copernicus.eu
python fetch_currents_cmems.py --start 2026-12-01 --end 2026-12-12
python advect.py --currents out/currents.nc --clusters <export from Drive>.geojson --start 2026-12-06T07:00 --wind-u 3.1 --wind-v -2.0 --windage 0.03
python test_advect.py                        # maths self-test
```
To show currents in the App: Earth Engine **Assets → New → CSV table** → upload `out/currents_points.csv` (lon/lat columns) → copy the asset ID into `CONFIG.CURRENTS_ASSET`.
(v1 shows the asset status; drawing current arrows from the asset is planned for v2.)

---

## Secrets checklist

- `config.js` contains only the Supabase URL and the **publishable** key (public by design, protected by Row Level Security).
- Never commit: `service_role` key, Copernicus Marine password, Earth Engine service-account JSON.
- `.env.example` shows which values exist; copy it to `.env` for local tools only. `.env` is never committed.
- Before every push: `git grep -nE "sb_se[c]ret_[A-Za-z0-9]|eyJ[A-Za-z0-9_-]{30}|BEGIN PRIV[A]TE KEY"` must print nothing (it finds real secret keys, not the warnings about them).
