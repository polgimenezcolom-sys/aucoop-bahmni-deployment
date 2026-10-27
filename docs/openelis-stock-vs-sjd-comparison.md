# OpenELIS: Stock (Bahmni Standard) vs. SJD Simplified Deployment

> Thesis annex — full comparison between OpenELIS Global as shipped with Bahmni Standard
> (docker image `bahmni/openelis:1.0.0`, "Haiti clinical" build) and the simplified
> configuration designed for Hospital San Juan de Dios (SJD), Lunsar, Sierra Leone.
> Suggested use: condensed summary + Table 1 in §4.3 (Bahmni Phase 2); this document as annex.

## 1. Design goal and constraints

**Goal.** A laboratory technician with low-to-zero IT literacy must operate the LIS with no
training beyond a one-page guide: *find the waiting test → enter the result → validate → print*.
Anything on screen that is not one of those four verbs is cognitive load that pushes staff back
to paper.

**Engineering constraints** (all changes respect these):
1. **Hide, don't delete** — no OpenELIS source/WAR modification; the full product remains intact.
2. **Configuration over code** — every change is data (SQL/Liquibase), declarative config (CSS/JSON),
   or a small injected overlay; all version-controlled in the deployment repository.
3. **Upgrade-safe** — an image upgrade or container rebuild re-applies everything automatically
   (Liquibase `runOnChange` changesets + a start-time overlay wrapper); nothing needs remembering.
4. **Reversible** — each change can be undone by deleting one changeset / CSS rule / SQL file.
5. **No failure modes requiring external IT** — the system must not be able to enter an error
   state that a technician cannot recover from (the decisive constraint for a rural hospital).

## 2. Side-by-side comparison

| Dimension | Stock OpenELIS (Bahmni Standard) | SJD simplified |
|---|---|---|
| **Login accounts** | Shared `admin`/`user` accounts; the working account holds 8 roles incl. User Admin, QC, audit | Dedicated **`lab`** operator (same username as the Bahmni lab account; one credential set for staff); roles = Results entry, Validation, Reports, Dashboard only; `admin` kept as escape hatch |
| **Top menu** | 11 tabs: Home, Lab Dashboard, Sample, Patient, Results, Validation, Reports, Non-Conformity, Upload, Administration, Help | **4 tabs + Home**: Results, Validation, Reports (Administration/Sample hidden for operators only — admin still sees them) |
| **Menu depth** | Up to 3 levels; Results→Enter fans into one logbook per department (6); Reports→3 groups | **≤1 level**: Results▾ (By Patient / By Accession); Validation and Reports are one-click tabs |
| **Home screen** | 5 static, non-clickable image tiles (incl. Patient, Inventory) | 3 tiles (Sample-flow relevant only) that are **clickable** — the picture is the button |
| **Order arrival from Bahmni** | Samples arrive with **no accession number** → invisible to result entry ("No appropriate tests were found") | **Auto-accession trigger**: every arriving sample is numbered instantly and is immediately workable |
| **Sync robustness** | 94 of 622 catalog tests lack a sample-type mapping; ordering any of them crashes the feed (NPE in `GroupBySampleTypeFeedProcessor`) and strands the order | **Crash-proofed**: every test guaranteed a sample type; no order can break the sync |
| **Result entry access** | Technician sees no tests until test-section assignments exist (none by default) | `lab` assigned to all six sections with full entry/validation rights |
| **Manual sample creation** | Possible (Sample→Add) → tests can exist that Bahmni never sees (missing from record/reports) | **Blocked** (Intake role removed + tab hidden): Bahmni is the single ordering path |
| **Result history in EMR** | Latest accession only, if configured | Bahmni dashboard widget shows **full collapsible history** of all lab orders |
| **Error surfaces** | Cryptic dead-ends ("You are not allow to access to this module", raw `Order.type.cannot.determine`) reachable by normal clicks | Dead-end entry points hidden; remaining messages reworded in plain language via i18n; interactive staff Message Helper + Lab Journey guide |
| **Staff documentation** | 118-page French Haiti PDF behind "Help" | Interactive click-through **Lab Test Journey** guide (EN), bilingual Help Center in Bahmni |

## 3. What was changed, mechanism by mechanism

### 3.1 Database-level (Liquibase changesets, `openelis/migrations/liquibase.xml`)
- `sjd-create-lab-minimal-2026` — creates the `lab` operator with minimal roles (no Intake, no admin).
- `sjd-trim-openelis-menu-2026` — deletes clutter menu rows (Patient, Non-Conformity, Upload, Lab
  Dashboard, Help, surplus report types). The `menu` table drives the top bar globally.
- `sjd-flatten-openelis-menu-2026` — flattens Results to two options; Validation/Reports become
  one-click links.
- `sjd-labtech-sections-2026` — assigns `lab` to all test sections (prerequisite for result entry).
- All `runOnChange="true"` (Liquibase 1.9-compatible), idempotent, re-applied on every deploy.

### 3.2 Documented SQL (applied at install; kept out of Liquibase 1.9.5 deliberately)
- `sjd-auto-accession.sql` — `BEFORE INSERT` trigger numbering any accession-less sample.
- `sjd-crashproof-sampletypes.sql` — default sample type for every unmapped test (the NPE fix).

### 3.3 Frontend overlay (no WAR edits; injected at container start)
- `custom-simplify.css` + `custom-simplify.js` + `start-with-overlay.sh`, wired by one `command:`
  line on the openelis service. Provides: per-user hiding (operators lose Administration/Sample;
  admin unaffected), hidden logbook entry, clickable home tiles, removal of Patient/Inventory tiles.
- Per-user hiding works by tagging non-admin sessions with a CSS class (`body.oe-operator`) read
  from the page header — the only per-user lever available, since OpenELIS's menu is not role-aware.

### 3.4 Bahmni-side companions
- Patient dashboard: new **Lab Results** widget (labOrders control), full collapsible history.
- i18n rewording of lab-related error toasts; Lab Test Journey interactive guide; Help Center.
- Credentials unified with the Bahmni users document (single `lab` / `LabUnit2026!` pair).

## 4. Problems encountered (and what they teach)

1. **OpenELIS's menu is not role-aware.** `MenuUtil.getMenuAsHTML()` renders every `menu` row for
   every user; roles only gate *authorization* (the "not allowed" page), never *visibility*.
   → Visibility had to be solved globally in the DB plus per-user via the CSS/JS overlay.
   *Lesson: in legacy HIS, authorization ≠ presentation; simplification needs both layers.*
2. **Liquibase 1.9.5 fragility.** `runAlways` does not exist in 1.9; an edited changeset changed its
   checksum and the failed validation crash-looped the container. Fixed with `runOnChange` +
   clearing stale checksums. plpgsql (`$$` quoting) is also unsafe in 1.9 — hence separate SQL files.
   *Lesson: the migration tool itself is part of the legacy surface; test the failure path.*
3. **Hardcoded menu identifiers.** `MenuUtil` hardcodes `menu_results_logbook`; deleting that row
   broke menu rendering for all users. Restored and hidden with CSS instead.
   *Lesson: "hide, don't delete" is not only cleaner — sometimes deletion is actually unsafe.*
4. **Integration defects surfaced only under load-testing the loop**: no accession numbers ever
   assigned by the sync; 94 unmapped tests each able to kill the feed; zero section assignments.
   None of these are visible in a demo of OpenELIS alone — they appear only when driving the full
   Bahmni→OpenELIS→Bahmni loop.
   *Lesson: validate the end-to-end clinical loop, not each application in isolation.*
5. **Aggressive asset caching.** OpenELIS versions its assets with an empty build number
   (`?ver=`), so browsers cache stale JS/CSS indefinitely; changes need an empty-cache reload.
6. **Non-test concepts in the orderable catalog** (e.g. *Fresh frozen plasma*) produce
   `Order.type.cannot.determine`. Interim: reworded message. Definitive fix (open item): curate the
   orderable set to SJD's ~20 real tests via masterdata CSVs.

## 5. Quantified summary

| Metric | Stock | SJD |
|---|---|---|
| Top-level menu tabs (operator view) | 11 | 5 |
| Maximum menu depth | 3 | 1 |
| Distinct clickable menu destinations (operator) | ~40 | 7 |
| Roles on the daily-use account | 8 | 4 |
| Tests able to crash the order sync | 94 | 0 |
| Orders arriving ready-to-work (accessioned) | 0% | 100% |
| Ordering paths that bypass the EMR record | 1 (manual) | 0 |
| OpenELIS source files modified | — | **0** |

## 6. Reversal / evolution procedure (for future implementers)

- **Add/remove a menu item**: edit the changeset (or add one) → restart openelis container.
- **Return a hidden tab to operators**: delete one CSS rule in `custom-simplify.css`.
- **Give the tech more rights**: add a role row in `sjd-create-lab-minimal-2026` (or via Admin UI).
- **Full revert to stock**: remove the SJD changesets + the `command:` line in docker-compose →
  redeploy. The stock WAR was never touched.
- **After a major OpenELIS upgrade**: the liquibase + overlay re-apply automatically; re-run the two
  documented SQL files if the upgrade re-seeded the test catalog. Nothing else.
