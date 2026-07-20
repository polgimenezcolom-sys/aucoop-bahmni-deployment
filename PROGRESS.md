# PROGRESS LOG — Bahmni deployment

> Rolling log of what changed. **Newest entry on top.** The engineer appends here after every
> meaningful change; the thesis-writer and reviewers read it to stay in sync.
> Entry format: `## YYYY-MM-DD — <title>` then: what changed · files touched · phase · verification · status.

## 2026-07-20 — Fixed unit worklists opening patient/null/dashboard (wrong SQL column aliases)
- **What:** Clicking a patient in any unit worklist tab navigated to `#/default/patient/null/dashboard`
  ("The requested information does not exist"). Cause: the clinical tile view fills the tab's
  `forwardUrl` `{{patientUuid}}` from the result row's **`uuid`** field (and visit from
  **`activeVisitUuid`**) — verified in `clinical.min...js`: `{patientUuid: patient.uuid, visitUuid:
  patient.activeVisitUuid}`. Our `unitQueue*` queries (and the pre-existing **pharmacyQueue**) aliased
  those columns `patient_uuid` / `visit_uuid`, so `uuid` was undefined → `null` in the URL. The stock
  `emrapi.sqlSearch.activePatients` aliases `p.uuid AS uuid` / `v.uuid AS activeVisitUuid`, which is why
  Active/All worked and the custom tabs didn't.
- **Fix:** renamed the aliases to `uuid` and `activeVisitUuid` in all 8 unit queries + pharmacyQueue.
- **Cache gotcha (important):** the `bahmnicore/sql` endpoint **caches each query by name on first read
  and never invalidates it** — confirmed by probing a brand-new GP name (read fresh) vs. an existing one
  (stayed stale) even after busting the OpenMRS global-property cache via the systemsetting REST API.
  So editing an existing `emrapi.sqlSearch.*` query requires an **OpenMRS restart** to take effect live.
  Restarted `bahmni-standard-openmrs-1` at 14:22.
- **Files (phase-1 AND phase-2):** `masterdata/.../globalproperties/gp_clinical.xml`,
  `openmrs/migrations/sjd_unit_visit_types_locations.xml`. Live DB updated too. XML re-validated.
- **Verification / next:** after openmrs finishes starting, click a patient in the Emergency tab →
  should open `.../patient/<uuid>/dashboard`, not `/null/`. Same now works for the Pharmacy Queue tab.
- **Status:** ✅ code+DB fixed both phases; ⏳ pending openmrs startup + Pol's click test.

## 2026-07-20 — "Show All Patients" button fixed blue; thesis reference copies of the logs
- **What:** Two small items.
  1. **Button colour:** the registration search page's **Show All Patients** button (a custom control
     injected by JS, not a Bahmni-native button) now stays a fixed SJD blue and no longer changes on
     hover. Changed base colour to `#07245c` (the shade it previously only showed on hover) and removed the
     mouseover/mouseout handlers and the transition. **Root cause of the persistent grey:** Bahmni's base
     `registration.min.css` paints every `<button>` with `background: linear-gradient(to bottom,#FFF,#DDD)`
     — a background-*image* that sits on top of any `background-color`, so a colour-only override still
     looked grey (the white button text already applied, which was the tell). Fix: set the **`background`
     shorthand** with `!important` (`style.setProperty('background', '#07245c', 'important')`), which clears
     the gradient so the solid blue shows, at rest and on hover. Same fix mirrored to the "Close Visit"
     button was **not** made (left red as-is) — only Show All was requested.
  2. **Thesis copies:** placed reference copies of `PROGRESS.md` and `DECISIONS.md` at
     `TFM/4_Deployment/Bahmni/Project_Logs/` (chosen because that folder already holds the Bahmni
     deployment materials — user guide, "How to switch.txt"), with a `README.md` documenting that they
     are **dated snapshots** and the git repo remains the source of truth.
- **Where the button lives:** `openmrs/apps/registration/fieldValidation.js` — the SJD DOM-poller that
  injects Show All Patients, Close Visit, the header branding and the theme `<style>` block. (Discovered
  the button is not in Bahmni's stock `registration/views/search.html`; it is created client-side here.)
- **Files (phase-1 AND phase-2, identical):** `openmrs/apps/registration/fieldValidation.js`. JS syntax
  re-validated with `node -c`.
- **Verification / next:** Pol hard-refreshes the registration Search page → Show All Patients is solid
  blue and does not lighten/darken on hover. Config-only change (served from bahmni_config), no restart.
  The TFM copies are snapshots — re-copy after future log edits (or ask Claude to refresh them).
- **Status:** ✅ done both phases + thesis copies placed; pending Pol's visual check.

## 2026-07-20 — Units = the real SJD units; registration redirects home; fixed [object Object] tabs
- **What:** Three changes on top of the per-unit worklist work:
  1. **Visit types now match the hospital's actual units** (source: `TFM/2_Research/Forms/Units
     description/Unit Credentials.docx`): OPD, Emergency, ANC and Triage, Maternity, Paediatrics,
     General Ward, Theatre, Dental. Legacy `IPD`, `Special OPD`, `Follow Up` retired (kept for later
     phases); `EMERGENCY` renamed `Emergency` (UUID kept, so old visits follow). The earlier
     provisional names "Pediatrics"/"Surgery" became "Paediatrics"/"Theatre" per the hospital's docs.
     Note: the registration `visitTypes` app.json key is **ignored by Bahmni** (verified in minified
     app code) — the Start-visit dropdown always lists all non-retired DB visit types, so retiring
     rows is the only real lever; the bogus key was removed from app.json.
  2. **Login locations aligned to the same units** (+ Registration Desk kept): renamed OPD-1→OPD,
     Pediatric Ward→Paediatrics, Bahmni Hospital→St John of God Hospital; retired OPD-2; created
     ANC and Triage, Maternity, Theatre, Dental (Login Location tag). Admission/OT sub-locations kept.
  3. **After registering, the user lands on the home dashboard**: `forwardUrlsForVisitTypes` now has
     an entry per unit → clicking "Start <Unit> visit" creates the visit and jumps straight to
     `../home/index.html#/dashboard`, **skipping the visit-details page entirely** (verified in
     registration app code: `createVisit()` navigates to the matched forwardUrl).
  4. **Fixed the `[object Object]` search tabs**: the clinical app maps extension `label`→`name`, and
     the `titleTranslate` filter only reads `translationKey|dashboardName|title|label|display` — none
     existed on the searchType, so Angular printed the object. Fix: `extensionParams.display` on every
     unit tab **and the Pharmacy Queue tab** (which had the same latent bug). The accompanying "server
     error" toast was the tabs' `unitQueue*` global properties not yet existing in the DB.
- **Applied live via SQL** (no restart needed): visit types, locations+tags, and the 8
  `emrapi.sqlSearch.unitQueue*` global properties. Verified: REST `bahmnicore/sql?q=…unitQueueEmergency`
  returns the open test visit (Mahmud Kolonga); OPD/Maternity return `[]` (no open visits) with no 500.
- **Files (phase-2 AND ported to phase-1):** `masterdata/.../visittypes/visittypes.csv` (now with
  UUIDs), `masterdata/.../locations/locations.csv`, `masterdata/.../globalproperties/gp_clinical.xml`,
  `openmrs/apps/registration/app.json`, `openmrs/apps/clinical/extension.json`,
  `openmrs/migrations/sjd_unit_visit_types_locations.xml` (idempotent changesets, included from
  `liquibase.xml`) — reproducible on a fresh install.
- **Verification / next:** Pol: hard-refresh (Ctrl+F5) registration + clinical. Expect: (1) Start-visit
  dropdown shows exactly the 8 units; (2) after "Start X visit" you land on home dashboard; (3) login
  location dropdown lists the 9 SJD locations; (4) clinical tabs show real names, no server error;
  (5) today's test patient appears under **Emergency**. Note: existing IPD/Special OPD/Follow Up visits
  keep their (retired) type — history intact. TODO: per-unit throughput board report.
- **Status:** ✅ applied live + version-controlled both phases; pending Pol's visual check.

## 2026-07-15 — OpenELIS menu is NOT role-aware → trimmed top bar globally via liquibase
- **What:** Discovered (by reading the WAR: `MenuUtil.getMenuAsHTML`) that this OpenELIS build renders
  the top menu bar straight from the `menu` table with **no per-user/role filtering** — roles only
  gate authorization, never menu visibility. So restricting the `lab` user's roles did NOT hide any
  tabs (confirmed live: `lab` still saw Patient/Administration/etc.). Per-user hiding would require
  injecting JS at the Bahmni proxy (Apache), but the proxy has no config volume mounted → would mean
  editing bahmni-docker compose + mod_substitute + gzip handling = fragile, out-of-repo. Rejected on
  "no over-engineering" grounds. Instead trimmed the menu **globally** by deleting rows: removed
  Patient, Non Conformity, Upload, Lab Dashboard, Help, and the Reports sub-items (nonconformity,
  aggregate, audit). Kept: Home, Sample, Results, Result Validation, Reports(patient printout),
  Administration. Trade: affects admin too, but Administration + Home kept so admin workflow survives.
- **Files:** `phase-2-lab-pharmacy/configuration/openelis/migrations/liquibase.xml` (changeSet
  `sjd-trim-openelis-menu-2026`, deletes by `element_id`, `runAlways="true"` to survive any menu re-seed).
- **Verification / next:** hard-refresh OpenELIS → expect 6 top tabs. OPEN DECISIONS: (a) also hide
  Administration from lab? (only per-user proxy JS can hide it from lab while keeping it for admin —
  not recommended); (b) trim Results sub-items Status/Referred-out?; (c) restart OpenELIS once to
  confirm rows stay deleted (re-seed check). Each tab renders `<a id="menu_xxx">` (CSS-targetable) if
  we ever revisit per-user hiding.
- **Status:** ✅ clutter removed live + version-controlled; pending Pol's review + Administration decision.

## 2026-07-15 — Per-unit patient worklists (unit = Visit Type, selected at registration)
- **What:** Replaced the "any unit sees any patient" model with per-unit worklists, per the thesis
  director's request to differentiate by unit and track patient throughput. Each of 8 units (OPD,
  Emergency, ANC and Triage, Maternity, Pediatrics, General Ward, Surgery, Dental) is now an OpenMRS
  **Visit Type**. The central registration desk selects the unit from a native visit-type dropdown; each
  unit gets its own **worklist tab** in the clinical patient-search area, backed by a SQL global property
  that lists patients with an **open visit of that type**. Segregation is **soft** — the "All" search
  stays global so misclicks/transfers are recoverable. See `DECISIONS.md` for the Visit-Type-vs-observation
  rationale.
- **Files (phase-2 only so far):**
  - `masterdata/configuration/visittypes/visittypes.csv` — added 7 unit visit types (OPD already existed).
  - `openmrs/apps/registration/app.json` — `visitTypes` now lists all 8; `forwardUrlsForVisitTypes` covers each.
  - `masterdata/configuration/globalproperties/gp_clinical.xml` — 8 `emrapi.sqlSearch.unitQueue*` queries.
  - `openmrs/apps/clinical/extension.json` — 8 worklist tabs (order 4–11), `requiredPrivilege: app:clinical`.
- **Phase:** applies to registration+clinical (Phase 1 concept); implemented in Phase 2 config first.
- **Verification / next:** (1) Re-run masterdata import so the new visit types + global properties load
  (restart `bahmni-standard-openmrs-1`, or trigger config import); config-only files (extension.json,
  app.json) just need a browser hard-refresh. (2) Register a patient, pick e.g. "Maternity" → confirm the
  patient appears under the **Maternity** worklist tab and NOT under other unit tabs, but is still findable
  via **All**. (3) Add a "patients per unit" board report (count visits grouped by visit type) for the
  director's tracking goal — TODO. (4) Port the same 4 edits to **phase-1** config once validated.
  Optional cleanup: retire legacy duplicate visit types (`EMERGENCY`, `IPD`, `Special OPD`, `Follow Up`).
- **Status:** ✅ config written & JSON/XML validated; ⏳ pending live import + Pol's end-to-end test.

## 2026-07-15 — Simplified OpenELIS: minimal 'lab' operator (4 functions only) + matched Bahmni creds
- **What:** To keep the lab UI as simple as possible for a low-IT setting, created a dedicated
  OpenELIS operator restricted via role-based access to only the four core functions:
  Order/sample reception (Intake), Results entry, Result validation, Reports. OpenELIS is purely
  role-driven (no `is_active` on the `menu` table), so the menu is trimmed by revoking roles — no
  menu/code hacking. Superuser `admin` (is_admin=Y) left fully powered as the escape hatch; `user`
  (106, 8 roles) left as-is. Applied live (system_user id 123).
- **Credentials:** Account named **`lab`** to match the Bahmni "Lab User" login (doc: `👤 Bahmni
  Application Users.docx`, now in `TFM/4_Deployment/Bahmni/`). Target password **`LabUnit2026!`**
  (the doc's `LabUnit2026` + `!`, because OpenELIS's HAITI complexity policy requires a special char
  from `*$#!`). Password hashing is base64(MD5(salt+pw)) with an un-recovered salt, so it can't be
  set via SQL — must be set once via the OpenELIS Admin UI (policy-compliant). Until then `lab` logs
  in with the admin password (copied hash placeholder). Doc's service-credentials table updated to
  `lab`/`LabUnit2026!` (+ kept an admin/superuser row); timestamped backup saved alongside.
- **Files:** `phase-2-lab-pharmacy/configuration/openelis/migrations/liquibase.xml` (idempotent
  changeSet, joins roles by name, MARK_RAN precondition; TODO: after password is set via UI, read the
  real hash and bake the literal into the login_user insert for full reproducibility).
- **Phase:** 2 (Lab & Pharmacy).
- **Verification / next:** log in as `labtech` (incognito) and confirm the menu shows only the 4
  functions. Two known "leaks" to check visually: Intake also enables the Patient-management screen;
  Reports may enable report types beyond the patient printout — trim those roles if unwanted. If
  results-entry sections appear empty, may need `system_user_section` assignments. Pharmacy (Odoo)
  simplification via a restricted security group still TODO.
- **Status:** ✅ created & version-controlled; pending Pol's visual review of role scope.

## 2026-07-14 — Diagnosed the Phase 2 "save observation" NullPointerException
- **What:** Traced the `ObsMapper.mapObservationProperties` NPE (on saving an obs / ordering a lab
  test). Root cause: the 18 SJD forms reference **170 concept UUIDs** (41 questions + 129 coded
  answers) that exist only in the live OpenMRS DB — **none are in version-controlled masterdata**.
  Any referenced UUID missing from the DB (e.g. an un-imported CIEL concept or an uncreated coded
  answer) yields a null concept → the NPE. The missing `CurrentMonthOfTreatment.groovy` is a separate,
  non-blocking default-config leftover (referenced by none of our forms).
- **Files:** analysis only (no repo changes yet). Produced `phase2_missing_concepts_check.sql`.
- **Phase:** 2 (Lab & Pharmacy).
- **Verification / next:** run the SQL against `bahmni-standard-openmrsdb-1` to list the exact missing
  concepts; then create them and **export to masterdata CSV** for reproducibility.
- **Status:** 🔍 diagnosed, fix pending live-DB confirmation.
