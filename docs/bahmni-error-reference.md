# Bahmni Error & Message Reference — SJD Deployment

> A living catalogue of the error messages Bahmni can show at St John of God Hospital, what each
> one **means**, whether it is the **user's** mistake or a **system/config** problem, and **how to
> resolve it**. Written for a low-IT setting: start at [§0 First response](#0-first-response-to-any-error),
> find your message below, follow the fix.
>
> **Two versions, one content:** this Markdown is the **full technical source** (for you, the thesis,
> and IT — it includes docker commands and log-reading). A **staff-facing interactive version** — a
> searchable, plain-language web page with a traffic-light system and *no* technical internals — is
> published as an Artifact ("Bahmni Message Helper"); see `PROGRESS.md` (2026-07-21) for the link.
> Keep the two in sync when you add an error.

## How to read this

- **There is no single official Bahmni "error catalogue."** Messages come from four different
  systems — OpenMRS (EMR core), the Bahmni modules (bahmnicore/emrapi), OpenELIS (lab) and Odoo
  (pharmacy) — and are scattered across the wiki, the OpenMRS Talk forum and source code. This
  document collects the ones that matter for **this** deployment. It is expected to **grow**: when a
  new error appears, diagnose it with [§3](#3-how-to-diagnose-a-new-error), then add an entry.
- **Confidence tag on every entry:**
  - ✅ **Verified here** — seen in this deployment and the cause/fix confirmed.
  - 🔎 **Found in code** — the message/key exists in the Bahmni app source we inspected; cause is
    understood, exact trigger may vary.
  - 📖 **Known Bahmni error** — documented on the wiki or reported by the community; not (yet) hit here.
- **Category:** 🙋 **User** (a user action caused it; a *different action* fixes it) vs 🛠 **System/Config**
  (data, configuration or infrastructure; an **admin** must fix it).

---

## 0. First response to ANY error

Before looking anything up:

1. **Read the message and click `Copy Error`** (the red pop-up has this button). The short text is
   usually a generic *key*, not the real cause.
2. **The real cause is in the server log, not the screen.** For anything that fails on *save* or
   *load*, look at OpenMRS:
   ```bash
   docker logs bahmni-standard-openmrs-1 --since 5m 2>&1 | grep -iE "error|exception|warn" | tail -40
   ```
   Other services: `bahmni-standard-proxy-1` (HTTP/routing), `bahmni-standard-openelis-1` (lab),
   `bahmni-standard-odoo-1` (pharmacy).
3. **Hard-refresh first (`Ctrl+F5`).** A large share of "it's broken" reports are just the browser
   serving a **cached** config file after a change. No restart needed for config-only changes.
4. **Just restarted? Wait.** OpenMRS takes **3–12 minutes** to boot; during that time every page
   shows connection/`502`/`503` errors. That is normal — see [§2.5](#25-connection-errors-right-after-a-restart).

---

## 1. User errors 🙋

*Caused by what was selected/entered. The system is working; the fix is a different action.*

### 1.1 `Order.type.cannot.determine` ✅ 🙋
- **Where:** Clinical → **Orders** (lab tests) or **Medications**, on **Save**.
- **Why:** A selected order points at a concept whose *class* isn't mapped to any order type, so
  OpenMRS can't decide what kind of order it is. In this deployment the "All Orderables" list (full
  CIEL catalogue) exposes **result-component tiles** — e.g. *Type of organism, Antibiotic tested,
  Specimen source, Temperature (C), Fresh frozen plasma* — that look like tests but are class
  `Question`/`Finding`/`Misc`. Clicking one poisons the save.
- **Key trap:** Bahmni saves the **whole consultation in one transaction**. One bad order makes
  *every* save fail — even adding a perfectly valid drug (e.g. omeprazole). It looks like the good
  item failed; it didn't.
- **How to fix (user):** Click OK → **deselect the odd/non-test tiles** (or discard the consultation
  and start fresh) → order only real tests/panels (CBC, malaria, urine panels, etc.) → Save.
- **Permanent fix (admin):** trim SJD's orderable menu so result-components aren't clickable, *or*
  map the leaked classes to "Lab Order". See `PROGRESS.md` (2026-07-20) — fix pending.

### 1.2 `The requested information does not exist` ✅🔎 🙋/🛠
- **Where:** A red pop-up, or a blank/404 page. Seen here when a patient tile linked to
  `…/patient/**null**/dashboard`.
- **Why:** The URL is missing a valid id (patient/encounter/visit) — the server was asked for a record
  that doesn't exist. Common causes: (a) a custom worklist query didn't return the `uuid` column, so
  the link built `…/null/…` (✅ fixed here — see `PROGRESS.md`); (b) a stale bookmark/link to a
  deleted record; (c) at the **login/home** page, a broken `bahmni_config` path or OpenMRS still
  starting (📖 community-reported as a 404 on config).
- **How to fix:** Go **Home** and re-open the patient from search. If it happens for *everyone* on a
  specific screen, it's a config/data problem for an admin (check the id in the URL isn't `null`,
  check the referenced record exists, hard-refresh).

### 1.3 `Active visit of this patient at the same location already exists` 🔎 🙋
- *(message key `VISIT_OF_THIS_PATIENT_AT_SAME_LOCATION_EXISTS`, found in the registration app)*
- **Where:** Registration, when starting a visit.
- **Why:** The patient already has an **open visit** at that unit/location; Bahmni allows only one.
- **How to fix:** Find the patient (they'll show under **Active**), continue that visit, or **close**
  the existing visit before starting a new one. (With our unit model, "location" = the unit.)

### 1.4 `No location tagged as visit location` 🔎 🛠→🙋
- *(message key `NO_LOCATION_TAGGED_TO_VISIT_LOCATION`, found in the registration app)*
- **Where:** Registration, on starting a visit.
- **Why:** The login location has no ancestor tagged **"Visit Location"**, so the visit can't be
  placed. Usually a location-setup gap.
- **How to fix (admin):** ensure the facility ("St John of God Hospital") carries the **Visit
  Location** tag and each unit sits under it (see `locations.csv`). Then log in again.

### 1.5 Field validation errors (e.g. *"Should be a valid Sierra Leone phone number (8–10 digits)"*) ✅ 🙋
- **Where:** Registration, on Save.
- **Why:** A field failed a rule defined in `openmrs/apps/registration/app.json` /
  `fieldValidation.js` (phone pattern, name characters, address min length, mandatory last name…).
- **How to fix (user):** correct the highlighted field to match the rule. The message states the rule.

### 1.6 Duplicate / already-used patient identifier 📖 🙋
- **Where:** Registration, on Save, when typing an ID manually.
- **Why:** The identifier is already assigned to another patient.
- **How to fix:** search for the existing patient instead of re-registering, or let Bahmni
  auto-generate the ID (don't tick "Enter ID").

### 1.7 Session expired / "You are not logged in" 📖 🙋
- **Why:** Inactivity timeout, or OpenMRS restarted underneath an open tab.
- **How to fix:** log in again (the current unsaved screen may be lost — re-enter it).

---

## 2. System / configuration errors 🛠

*Data, configuration or infrastructure. A user action won't fix it; an admin must.*

### 2.1 `An error has occurred on the server. Information not saved.` / `There was an unexpected issue on the server. Please try again.` ✅ 🛠
- **Where:** Clinical, on saving an observation form or ordering.
- **Why (this deployment):** a `NullPointerException` in
  `ObsMapper.mapObservationProperties` — a form references a **concept UUID that doesn't exist** in
  the OpenMRS DB (an un-imported CIEL concept or an un-created coded answer), so the concept resolves
  to `null`. The 18 SJD forms reference ~170 concept UUIDs; any missing one triggers this.
- **How to fix (admin):** read the OpenMRS log for the failing concept, create the missing concept
  (and export it to masterdata CSV for reproducibility). See `PROGRESS.md` (2026-07-14).
- **Note:** this is a *generic* 500 message — the same text can wrap **any** server exception, so
  always confirm the real cause in the log before assuming it's the concept issue.

### 2.2 Search tabs / dashboard items showing `[object Object] (...)` ✅ 🛠
- **Where:** Clinical patient-search tabs (and any custom extension label).
- **Why:** A custom `org.bahmni.patient.search` extension has no readable title — the clinical app
  drops the top-level `label`, and its `titleTranslate` filter only reads
  `translationKey | dashboardName | title | label | display` from `extensionParams`.
- **How to fix:** add `"display": "<Tab Name>"` inside the extension's `extensionParams` (fixed here
  for all unit tabs + Pharmacy Queue; see `PROGRESS.md`).

### 2.3 `File not found …/observationsAdder/CurrentMonthOfTreatment.groovy` ✅ 🛠 (benign)
- **Where:** OpenMRS log, around consultation load/save.
- **Why:** Bahmni tries to run an optional obs-calculation Groovy script that this config doesn't
  ship. It is a **leftover from the default config** and is **non-blocking** — it does *not* cause a
  failed save on its own (it often appears next to a real error and gets blamed by mistake).
- **How to fix:** ignore it, or add an empty placeholder script to silence the log line.

### 2.4 Config change doesn't appear ✅ 🛠→🙋
- **Why:** Bahmni serves `extension.json`/`dashboard.json`/`app.json` etc. from `bahmni_config`, and
  browsers cache them aggressively. Custom JS (e.g. `fieldValidation.js`) is cached too.
- **How to fix:** **hard-refresh (`Ctrl+F5`)**. No Docker restart is needed for config-only files
  (they're bind-mounted). *Exception:* masterdata (visit types, locations, global properties) and
  `emrapi.sqlSearch.*` queries need an **OpenMRS restart** — see [§2.5](#25-connection-errors-right-after-a-restart)
  and the cache note in `PROGRESS.md` (2026-07-20).

### 2.5 Connection errors right after a restart ✅ 🛠 (expected)
- **Symptom:** `502`/`503`, "connection refused", blank pages for several minutes after
  `docker restart bahmni-standard-openmrs-1`.
- **Why:** OpenMRS cold start = Spring context + Liquibase + ~40 modules + Lucene search-index
  rebuild = **3–12 min** (observed ~26 min once, with a large search-index rebuild).
- **How to fix:** wait. Confirm readiness:
  ```bash
  docker logs bahmni-standard-openmrs-1 --tail 5      # look for "Server startup in … ms" / "Done refreshing Context"
  curl -sk -o /dev/null -w "%{http_code}\n" https://localhost/openmrs/ws/rest/v1/session   # 200 = up
  ```

### 2.6 Orders tab errors due to **request header too large** 📖 🛠
- **Symptom:** Errors (often on opening the **Orders** tab); OpenMRS log shows
  `java.lang.IllegalArgumentException: Request header is too large` / `Error parsing HTTP request header`.
  Frequently caused by browser add-ons injecting large headers.
- **How to fix:** first test in **incognito** (no add-ons) to confirm. If that's it, either disable the
  offending extension, or raise Tomcat's limit inside the OpenMRS container — add
  `maxHttpHeaderSize="65536"` to the **un-commented** `<Connector port="8080" …>` in
  `/usr/local/tomcat/conf/server.xml`, then restart the container. *(Bahmni Common Troubleshooting Guide.)*

### 2.7 Very slow saves / general lag 📖 🛠
- **Cause reported by community:** global property `search.caseSensitiveDatabaseStringComparison` set
  to `TRUE`.
- **How to fix:** set it to `FALSE` and restart OpenMRS. *(OpenMRS Talk.)*

### 2.8 Registration save fails on an **address not in the hierarchy** 📖 🛠/🙋
- **Why:** A typed address value doesn't exist in the configured address hierarchy (stricter with
  Bahmni Connect / offline).
- **How to fix:** pick an address from the autocomplete, or add the value to the address hierarchy
  masterdata. *(OpenMRS Talk.)*

### 2.11 Prescribed drug doesn't reach the pharmacy (Odoo) 🛠
- **Why:** the `odoo-connect` atomfeed sync isn't running or the `emrsync` Odoo user/credentials are
  wrong. No error may show in the EMR — the order just never appears in Odoo.
- **How to fix:** check `docker logs bahmni-standard-odoo-connect-1` and the `ODOO_ATOMFEED_USER`/
  `PASSWORD` in `.env`. *(See `project_handoff.md`.)*

### 2.12 `404` on a service (patient documents, implementer-interface…) after switching phases 📖 🛠 ⚠️ HIGH RELEVANCE
- **Symptom:** After a `docker compose up -d` (e.g. **switching phase 1 ↔ phase 2** via `CONFIG_VOLUME`,
  which recreates containers), some Bahmni service returns **404 / not found**, or pages that worked
  before now error.
- **Why:** recreated containers get **new internal IPs**, and the `proxy` service is still pointing at
  the old ones, so it can't route the request.
- **How to fix:** `docker compose restart proxy` (run from the `bahmni-standard` folder). Worth doing
  **every time** you switch phases. *(Bahmni Common Troubleshooting Guide.)*

### 2.13 `The OpenMRS service is currently unavailable` on the Bahmni login page 📖 🛠→🙋
- **Why:** usually OpenMRS isn't up yet, **or** a first-time cookie/cache issue in the browser.
- **How to fix:** open `https://localhost/openmrs/`, log into the OpenMRS admin UI once (e.g.
  `superman`/`Admin123`), log out, then reload the Bahmni login page. If it persists, clear
  cookies/cache or use **incognito** to confirm it's a browser-cache issue. *(Bahmni Common Troubleshooting Guide.)*

### 2.14 Everything is up, but **entering/saving data** errors 📖 🛠
- **Why:** the OpenMRS **search index** wasn't built (a one-time setup step; also relevant after a
  fresh DB or a Lucene reset).
- **How to fix:** rebuild the search index in OpenMRS (Admin → *Manage Search Index*, or the
  documented setup step). Note the index also rebuilds automatically during the 3–12 min startup
  ([§2.5](#25-connection-errors-right-after-a-restart)). *(Bahmni Common Troubleshooting Guide.)*

### 2.15 First CSV upload in Admin shows `There was an issue in the server. Please try again.` 📖 🛠 (benign)
- **Symptom:** On a fresh instance, the first masterdata/CSV upload's *status* call returns 500 with
  this message, whether or not the import actually worked.
- **Why:** a MySQL `Zero Date value Prohibited` exception on empty/null datetime fields (the JDBC
  connector's default `zeroDateTimeBehavior`).
- **How to fix:** click **refresh** — the real statuses then display; and/or set the DB connector's
  `zeroDateTimeBehavior` to `convertToNull`. *(Bahmni Common Troubleshooting Guide.)*

---

## 3. How to diagnose a NEW error

When the message isn't in this document:

1. **Capture it:** click `Copy Error`; note the exact text and the **URL** in the address bar (a
   `null`/missing id there is often the whole story).
2. **Read the server log** while reproducing:
   ```bash
   docker logs bahmni-standard-openmrs-1 --since 3m 2>&1 | grep -iE "error|exception" -A15 | tail -60
   ```
   The **stack trace** names the class and often the concept/record at fault.
3. **Turn on debug** for the suspect area when the log is too quiet (OpenMRS ships at `warn`). Set the
   `log.level` global property via REST, reproduce, then **set it back**:
   ```bash
   # find the setting's uuid
   curl -sk -u superman:Admin123 "https://localhost/openmrs/ws/rest/v1/systemsetting?q=log.level&v=default"
   # raise it (example: order service), then POST {"value":"..."} to /systemsetting/<uuid>
   #   debug:  org.openmrs.api:warn,org.openmrs.api.impl.OrderServiceImpl:debug
   #   restore: org.openmrs.api:warn
   ```
4. **Common root causes to check:** referenced **concept exists** and its **class is mapped** (orders);
   the **record id** in the URL is real; **hard-refresh** for config; **isolate** with an incognito
   window (rules out browser add-ons); confirm OpenMRS finished **starting**.
5. **Add the finding here** with a confidence tag, and log it in `PROGRESS.md`.

---

## 4. Message improvements — prevent & reword

Approach for every error: **(1) prevent** it where config can make it impossible; **(2) reword** the
message via i18n where it can still legitimately happen; **(3)** leave true catch-alls to [§3](#3-how-to-diagnose-a-new-error).

**Mechanism (verified):** server error toasts render through `{{error.value | translate}}`
(`common/ui-helper/messages.html`), and Bahmni **merges** `bahmni_config/openmrs/i18n/<app>/locale_en.json`
over the bundled translations. So adding a key **equal to the raw message** replaces the displayed text.
Config-only — hard-refresh, no restart. (localStorage may cache locales; an empty-cache reload guarantees it.)

**Reworded (live, both phases):**

| Raw message / key | i18n file | Now reads (plain language) |
|---|---|---|
| `Order.type.cannot.determine` | `i18n/clinical/locale_en.json` | "One of the selected items can't be ordered as a test or medicine. Remove any unusual (non-test) item… then Save again." |
| `VISIT_OF_THIS_PATIENT_AT_SAME_LOCATION_EXISTS` | `i18n/registration/locale_en.json` | "This patient already has an open visit in this unit. Open them from the Active list…" |
| `NO_LOCATION_TAGGED_TO_VISIT_LOCATION` | `i18n/registration/locale_en.json` | "This login location can't start visits yet. Please tell IT…" |

**Prevention pending:**
- `Order.type.cannot.determine` — the *real* fix removes the non-test tiles from the orderable menu so
  they can't be picked at all (see [§1.1](#11-ordertypecannotdetermine)). Needs SJD's real lab-test list,
  or a decision to prune the unused CIEL panels (arterial blood gas, TB culture/smear/drug-sensitivity,
  antibiotic susceptibility). Until then, the reworded message above covers it.

**Not reworded on purpose:** generic catch-alls such as *"An error has occurred on the server.
Information not saved."* wrap many different causes — a specific wording would mislead. Diagnose via §3.

## 5. Sources & maintenance

This document is maintained alongside the deployment. Add new entries as they're diagnosed; keep the
confidence tags honest (don't upgrade 📖/🔎 to ✅ until confirmed on this instance).

Primary references (community/official — treat as leads, verify against our instance):
- Bahmni Wiki — [Common Troubleshooting Guide](https://bahmni.atlassian.net/wiki/spaces/BAH/pages/3119710209/Common+Troubleshooting+Guide)
  — *read in full and incorporated* (items §2.6, §2.12–§2.15 come from here, updated Apr 2025)
- Bahmni Wiki — [Troubleshooting Installation Issues](https://bahmni.atlassian.net/wiki/spaces/BAH/pages/71860313/Troubleshooting+Installation+Issues)
- Bahmni — [Other FAQ](https://www.bahmni.org/faq)
- OpenMRS Talk — [The requested information does not exist](https://talk.openmrs.org/t/the-requested-information-does-not-exist/13112)
- OpenMRS Talk — [requested information error (long thread)](https://talk.openmrs.org/t/bahmni-emr-requested-information-error/11734)
- OpenMRS Talk — ["requested information does not exist" at Bahmni Home](https://talk.openmrs.org/t/how-to-solve-the-requested-information-does-not-exist-error-at-bahmni-home/45912)
- OpenMRS Talk — [Null error message from Bahmni Clinical Module](https://talk.openmrs.org/t/null-error-message-from-bahmni-clinical-module/16043)
- OpenMRS Talk — [Slow consultation save / dashboard](https://talk.openmrs.org/t/saving-consultation-and-opening-patient-dashboard-takes-huge-time-and-throws-error-on-bahmni-emr-frontend/32680)

In-repo companions: `PROGRESS.md` (chronological fixes with verification), `docs/project_handoff.md`
(architecture, known issues), `DECISIONS.md` (why choices were made).
