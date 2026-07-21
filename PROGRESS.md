# PROGRESS LOG — Bahmni deployment

> Rolling log of what changed. **Newest entry on top.** The engineer appends here after every
> meaningful change; the thesis-writer and reviewers read it to stay in sync.
> Entry format: `## YYYY-MM-DD — <title>` then: what changed · files touched · phase · verification · status.

## 2026-07-21 — C (reword half): cryptic error toasts now plain-language via i18n (mechanism verified)
- **Verified mechanism:** server error toasts render via `{{error.value | translate}}`
  (`common/ui-helper/messages.html`), and Bahmni **merges** `bahmni_config/openmrs/i18n/<app>/locale_en.json`
  over the bundled translations — so a key equal to the raw message replaces the text. Config-only
  (hard-refresh; localStorage may cache locales → empty-cache reload guarantees it). No restart.
- **Reworded (both phases), served & confirmed live:**
  - `Order.type.cannot.determine` → clinical: "One of the selected items can't be ordered as a test or
    medicine. Remove any unusual (non-test) item… then Save again."
  - `VISIT_OF_THIS_PATIENT_AT_SAME_LOCATION_EXISTS` → registration: "This patient already has an open
    visit in this unit…"
  - `NO_LOCATION_TAGGED_TO_VISIT_LOCATION` → registration: "This login location can't start visits yet…"
- **Deliberately NOT reworded:** generic catch-alls (e.g. "An error has occurred on the server.
  Information not saved.") — specific wording would mislead; diagnose via the doc's §3.
- **Files:** `openmrs/i18n/clinical/locale_en.json` + `openmrs/i18n/registration/locale_en.json`
  (phase-1 AND phase-2). `docs/bahmni-error-reference.md` §4 documents the approach.
- **Prevent half (pending Pol):** `Order.type.cannot.determine` — remove the non-test tiles from the
  orderable menu so it's impossible. Needs SJD's lab-test list OR a decision to prune unused CIEL panels
  (arterial blood gas, TB culture/smear/drug-sensitivity, antibiotic/antiviral susceptibility, stool O&P,
  and the leaked "Vital signs"→Temperature edge). Reword covers the interim.
- **Status:** ✅ reword done + verified; ⏳ prevent (orderables curation) awaiting Pol's decision.

## 2026-07-21 — Error-reference enriched from official wiki + published interactive "Bahmni Message Helper"
- **A (research):** read the official **Bahmni Common Troubleshooting Guide** (Confluence) directly via
  the in-app browser (WebFetch was bot-blocked) and folded verified items into `docs/bahmni-error-reference.md`:
  §2.6 request-header-too-large (concrete `maxHttpHeaderSize` fix), and new §2.12 **404 after phase
  switch → `docker compose restart proxy`** (high relevance — container recreation reassigns IPs),
  §2.13 "OpenMRS service unavailable" at login (cookie/incognito), §2.14 data-entry errors → search
  index, §2.15 first-CSV-upload 500 / zero-date. Removed the now-redundant CSV entries.
- **B (staff page):** built a self-contained, searchable **interactive helper** for clinical staff and
  published it as an Artifact — **"Bahmni Message Helper"**:
  https://claude.ai/code/artifact/f3806dcc-b2f8-423a-b86c-8c1977d595fe (private to Pol's claude.ai;
  share from the page's menu). 14 messages, plain language, **traffic-light** system (🟢 you can fix /
  🟠 try then IT / 🔴 tell IT), live search + filter chips, native expand (works with JS off), light/dark,
  print stylesheet, **no docker/passwords** (those stay in the Markdown). SJD-blue palette. **Source now
  version-controlled** at `docs/bahmni-message-helper.html` (+ copy in `TFM/.../Project_Logs/`). To update
  the live page on the SAME URL, re-publish the Artifact with `url=<that link>` (a bare re-publish from a
  new path mints a new URL). Later tweak: split the sticky header so only search+chips stay pinned and the
  title/legend scroll away (was eating the viewport). Update workflow documented in the Project_Logs README.
- **C (next):** the "prevent-then-reword" pass — for each error, (1) make it impossible via config where
  we can (e.g. clean the orderables menu so un-orderable tiles vanish → the Order.type error can't
  happen), else (2) reword via i18n locale files, else (3) leave to the diagnose playbook. Not started.
- **Status:** ✅ A + B done; ⏳ C pending.

## 2026-07-21 — Fixed OpenELIS crash-loop (liquibase checksum) + restored the hardcoded logbook row
- **Symptoms:** after Docker Desktop restarted, `bahmni-standard-openelis-1` crash-looped (exit 255); logs
  showed `Migration Failed: Validation Failed ... sjd-trim-openelis-menu-2026`. Separately the flatten step
  had DELETED `menu_results_logbook`, which OpenELIS `MenuUtil` hardcodes → menu-render NPE after login.
- **Root cause:** I used `runAlways="true"`, which does NOT exist in Liquibase **1.9.5** (the openelis image) —
  so the changesets were run-once; later editing the trim changeset (added By Status/Referred-out) changed its
  checksum → validation aborts the whole migration → `start.sh` (`set -e`) exits → restart loop.
- **Fix:** (a) `runAlways`→`runOnChange` on both SJD menu changesets (1.9-valid; re-applies on edit, no
  checksum abort); (b) rewrote `sjd-flatten` to KEEP `menu_results_logbook` (guarded INSERT) and hide it via
  `custom-simplify.css` (`li:has(> a#menu_results_logbook){display:none}`), and to LEAVE Validation as OpenELIS
  ships it (also MenuUtil-managed) — only Reports stays a one-click link; all statements idempotent;
  (c) `UPDATE databasechangelog SET md5sum=NULL WHERE id LIKE 'sjd-%'` to clear stale checksums; (d) `docker
  restart` → migration validated, container stable (`restarts=0`), HTTP 200, menu correct.
- **Gotcha:** Windows Docker bind-mount lag made the start wrapper append a STALE custom-simplify.css on the
  restart right after a host edit (logbook rule missing) → re-applied live. Only bites edit-then-immediate-restart.
- **Files:** `openelis/migrations/liquibase.xml`, `openelis/custom/custom-simplify.css`.
- **Status:** ✅ OpenELIS stable + serving; menu = Home/Sample/Results(By Patient·By Accession)/Validation/
  Reports, Administration hidden per-user; pending Pol's empty-cache reload to view the final flat menu.

## 2026-07-20 — OpenELIS UI simplified: menu flattened + per-user CSS/JS overlay (home tiles, admin tab)
- **What:** Completed the OpenELIS operator-view simplification. (a) DB `menu` table flattened via
  liquibase (runAlways): Results dropdown → just "By Patient"/"By Accession" (removed the Search grouping
  and the "Enter"/logbook branch that exploded into one item per test-section department); Validation and
  Reports became **one-click tabs** (action_url set on the parent, children removed). (b) Frontend overlay
  (`openelis/custom/custom-simplify.css` + `.js`) injected at container start by a wrapper
  (`start-with-overlay.sh`, wired via the openelis `command:` in bahmni-docker compose): hides the static
  home-page Patient+Inventory tiles, and hides the Administration tab **per-user** (JS tags non-admin
  sessions `body.oe-operator`; `admin` keeps full access). Operator now sees Home · Sample · Results ·
  Validation · Reports — the 4-verb loop only.
- **Key gotcha:** OpenELIS serves assets as `...?ver=` with an EMPTY build number → Chrome caches them
  hard; JS/CSS changes need an *empty-cache* reload (DevTools → Empty Cache and Hard Reload) to appear.
- **Files:** `openelis/migrations/liquibase.xml` (changesets `sjd-trim-`/`sjd-flatten-openelis-menu`,
  runAlways), `openelis/custom/{custom-simplify.css,.js,start-with-overlay.sh}`, bahmni-docker
  `docker-compose.yml` (openelis `command:` — the only out-of-repo line), `docs/openelis-simplification-roadmap.md`.
- **Verification:** container recreated; menu trim persisted; overlay re-applied by wrapper (marker
  present); Pol confirmed via screenshots (3 tiles, no Administration tab for `lab`).
- **⚠️ RESUME HERE (next session, top priority):**
  1. **Docker daemon went unresponsive** at end of session (`docker version` timed out) — host overload,
     likely the parallel OpenMRS ~26-min search-index rebuild starving Windows/Docker Desktop. Fix:
     wait for load to drop or restart Docker Desktop; containers auto-restart (`unless-stopped`), no data
     lost. OpenELIS needs 3–12 min after restart.
  2. **KNOWN BUG I introduced — must fix before OpenELIS is usable:** the flatten step DELETED
     `menu_results_logbook`, but OpenELIS `MenuUtil` **hardcodes** that element_id (string constants
     `menu_results_logbook` / `MENU_RESULTS_LOGBOOK` in `MenuUtil.class`) to attach test-section children.
     A missing row → NPE while rendering the menu → every post-login page errors → "cannot enter". FIX:
     (a) re-INSERT `menu_results_logbook` (id 180, parent=menu_results, display_key
     `banner.menu.results.logbook`) — guarded INSERT ... WHERE NOT EXISTS; (b) HIDE it via CSS instead
     (`custom-simplify.css`: `li:has(> a#menu_results_logbook){display:none!important}`); (c) EDIT changeset
     `sjd-flatten-openelis-menu-2026` to NOT delete `menu_results_logbook` (keep row, rely on CSS) so a
     fresh deploy never hits the NPE. Same caution applies to `menu_resultvalidation` (kept — ok).
- **Also open:** confirm result-entry style (By Patient/Accession vs department-register); optionally trim
  `test_section`s to SJD's real departments; then move to Odoo/pharmacy simplification.
- **Status:** 🟡 simplification applied + version-controlled, BUT the logbook-row deletion is a latent
  crash — RESTORE IT FIRST next session, then verify OpenELIS loads for `lab`.

## 2026-07-20 — New doc: Bahmni Error & Message Reference (troubleshooting catalogue)
- **What:** Created `docs/bahmni-error-reference.md` — a living catalogue of the error messages Bahmni
  can show at SJD, each tagged User (🙋) vs System/Config (🛠) and by confidence (✅ verified here /
  🔎 found in app code / 📖 known from wiki/forums). Sections: §0 first-response triage, §1 user
  errors, §2 system/config errors, §3 how-to-diagnose playbook (server logs + the `log.level` debug
  technique), §4 sources. Seeded from this deployment's verified errors (Order.type.cannot.determine,
  ObsMapper NPE, [object Object] tabs, patient/null, CurrentMonthOfTreatment.groovy, restart 502s) plus
  message keys found in the registration app (VISIT_..._EXISTS, NO_LOCATION_TAGGED_TO_VISIT_LOCATION)
  and community-documented ones (request-header-too-large on Orders, caseSensitive GP, CSV first-upload,
  zero-date, address-hierarchy). Noted there is NO single official Bahmni error catalogue — hence the doc.
- **Files:** `docs/bahmni-error-reference.md` (+ reference copy in `TFM/4_Deployment/Bahmni/Project_Logs/`).
- **Verification / next:** grows over time; keep confidence tags honest. Web sources (wiki/Talk) were
  partly bot-blocked (403/truncated) so entries are our own summaries with links, not copied text.
- **Status:** ✅ v1 written + thesis copy placed.

## 2026-07-20 — Diagnosed "Order.type.cannot.determine" on lab orders (unmapped concept classes) — FIX PENDING
- **Symptom:** Saving a lab test order (and, by knock-on, any consultation that still has a stuck lab
  order in its draft) fails with `Order.type.cannot.determine`.
- **Root cause (confirmed via debug stack trace, OpenMRS 2.5.14):** `OrderServiceImpl.ensureOrderTypeIsSet`
  calls `getOrderTypeByConceptClass(concept.class)`; a Bahmni lab order is a plain `org.openmrs.Order`
  (not `TestOrder`), so there's no UUID fallback → if the concept's class isn't mapped to an order type,
  it throws. Walking the **"All Orderables"** set (what the Orders tab loads), these classes are **NOT
  mapped** and blow up when ordered: `Misc`(19), `Specimen`(19), `Anatomy`(11), `Question`(10),
  `Finding`(6), `ConvSet`(5). Mapped and working: `Test`+`LabSet`→Lab Order, `Radiology`, `Procedure`,
  `Drug`. The unmapped ones are mostly container folders (Lab Samples, Radiology/Procedure Orders,
  "… specialty" sets) and stray CIEL detail concepts (Findings/Questions) that leaked into the tree.
- **Medications are NOT the cause:** omeprazole (concept 483) is class `Drug` → Drug Order, correct.
  The omeprazole save failed only because the earlier **unsaved lab orders were still in the consultation
  draft** — Bahmni commits all orders in one transaction, so the broken lab order fails the whole save.
  Workaround: remove the pending lab orders (or start a fresh consultation) and meds save fine.
- **Diagnosis only — no changes made** beyond temporarily toggling `log.level` debug (restored to warn).
- **Fix options (pending Pol):** need the exact 2 lab tests Pol ordered. Then either (a) reclassify any
  genuinely-orderable-but-miscategorised test to `Test`/`LabSet`, or (b) trim non-orderable concepts out
  of "All Orderables". **Avoid** blindly mapping `Misc`/`Question`/`Finding`/`Anatomy` to an order type —
  that would make junk (e.g. "Free text comment", specialty folders) orderable.
- **Status:** 🔍 diagnosed; ⏳ awaiting the failing test names to apply the minimal correct fix.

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
- **Verification:** openmrs restart finished (~26 min; search-index rebuild + context refresh); session
  endpoint 200. Confirmed the Emergency worklist query now returns `uuid` and `activeVisitUuid` (was
  `patient_uuid`/`visit_uuid`) — so tiles open `.../patient/<uuid>/dashboard`, not `/null/`. Pharmacy
  Queue tab fixed by the same change.
- **Status:** ✅ code+DB fixed both phases, restart applied, query output verified; pending Pol's UI click.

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

## 2026-07-15 — OpenELIS full simplification: DB menu trim + persistent CSS/JS overlay (verified)
- **What:** Completed the OpenELIS UI adaptation for low-IT-literacy lab staff. Two layers:
  (1) **DB tier (liquibase, in-repo):** extended the menu trim to also drop Results→By Status and
  Results→Referred-out. Operator top bar is now Home / Sample / Results (Search + Logbook) /
  Result Validation / Reports. (2) **Frontend overlay (in-repo assets + startup hook):**
  `openelis/custom/custom-simplify.css` hides the Patient + Inventory **home tiles** (static JSP,
  unreachable by the menu table) and hides the **Administration tab per-user** — `custom-simplify.js`
  adds `body.oe-operator` for any session whose #user-info is not the "Open ELIS" superuser, so lab
  operators lose Administration while `admin` keeps it. Injected by appending to the served
  openElisCore.css + jquery file at container start via `openelis/custom/start-with-overlay.sh`
  (backgrounded, idempotent, `exec /start.sh` so it can never block app boot).
- **Files:** `configuration/openelis/migrations/liquibase.xml` (added results sub-items to trim
  changeset); NEW `configuration/openelis/custom/{custom-simplify.css,custom-simplify.js,start-with-overlay.sh}`;
  `D:\Bahmni\bahmni-docker\bahmni-standard\docker-compose.yml` (openelis `command:` → wrapper — the ONLY
  out-of-repo change; overlay assets themselves are version-controlled). Full rationale in
  `docs/openelis-simplification-roadmap.md`.
- **Phase:** 2. **Verification:** recreated `bahmni-standard-openelis-1` → overlay markers re-appeared
  in served css/js on fresh boot (css_marker=1, js_marker=1), OpenELIS returned HTTP 302 (healthy),
  menu trim persisted (6 top tabs). ✅ persistent across restart.
- **Note:** home tiles are hidden globally (admin too); scope to `body.oe-operator` if admin should
  keep them. Architecture is legacy Struts/JSP (NOT AngularJS/React) — no SPA to modify.
- **Status:** ✅ done & verified end-to-end; version-controlled + reproducible.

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
