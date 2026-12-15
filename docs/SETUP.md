# Setup

Three parts, each independent: **Earth Engine App** (science), **Supabase** (citizen reports + investigations), **static web pages** (citizen + staff).

---

## A. Earth Engine (≈15 min)

1. In the Code Editor, open your repository **`users/nizalia0206/coastwatch`**.
2. **New → File** `coastwatch_lib` → paste `earth-engine/coastwatch_lib.js` → **Save**.
3. **New → File** `coastwatch_app` → paste `earth-engine/coastwatch_app.js` → **Save** → **Run**.
   - The side panel loads real Sentinel-2 dates for the last 120 days. Pick one and click **Analyse this date**.
   - The first run of a date takes 1–3 minutes (baselines are computed per tile from 2019–2025).
4. **New → File** `export_alerts` → paste `earth-engine/export_alerts.js`. Set `DATE`, **Run**, then start the tasks in the **Tasks** tab to save GeoJSON to Google Drive.
5. **Publish the App:** **Apps** (top bar) → **New App** → name `coastwatch` → source: `coastwatch_app` → project `my-first-project-511818` → **Publish**. You get a public link like `https://my-first-project-511818.projects.earthengine.app/view/coastwatch`.
6. After deploying the citizen page (part C), set `CITIZEN_URL` at the top of `coastwatch_app.js` and re-publish.

If your repository path is different, change the `require(...)` line at the top of the App and export scripts.

**If you see an error:** copy the red text from the Console and fix the line it names. The most likely causes are a wrong `require` path or a dataset ID renamed in the catalogue.

---

## B. Supabase (≈15 min)

1. Create a free project at supabase.com (region: closest to UAE, e.g. Mumbai or Frankfurt).
2. **SQL Editor → New query** → paste `supabase/schema.sql` → **Run**. This creates the tables, PostGIS, security rules and the private `report-photos` bucket.
3. **Authentication → Providers:** keep Email enabled. For testing you can turn off "Confirm email".
4. **Project Settings → API:** copy the **Project URL** and the **anon public** key into `config.js`. **Never** use the `service_role` key in the browser.
5. Open the staff page, click **Create account** for each team member, then add them to the staff list in the SQL Editor:
   ```sql
   select id, email from auth.users;                       -- find the user ids
   insert into staff (user_id, name) values ('<id>', 'Nizalia');
   ```

What citizens can do: **insert** a report and **upload** a photo. They cannot read anything back.
What staff can do: read and update reports, requests, investigations and history; view photos through short-lived signed links.

---

## C. Deploy the pages on Vercel (≈10 min)

1. Push this folder to GitHub (public repo `coastwatch`).
2. vercel.com → **Add New → Project** → import the repo → Framework: **Other** → no build command → **Deploy**.
3. Your pages:
   - Citizen: `https://<project>.vercel.app/citizen/`
   - Staff: `https://<project>.vercel.app/staff/`
4. Put the citizen URL into `config.js` (`CITIZEN_URL`) and into `coastwatch_app.js` (`CITIZEN_URL`), commit and re-publish the App.

GitHub Pages also works (Settings → Pages → main branch). Geolocation requires **https**, which both provide.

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

- `config.js` contains only the Supabase URL and **anon** key (public by design, protected by Row Level Security).
- Never commit: `service_role` key, Copernicus Marine password, Earth Engine service-account JSON.
- `.env.example` lists variables for the upcoming React app.
