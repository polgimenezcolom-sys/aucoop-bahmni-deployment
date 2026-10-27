# OpenELIS Global — UI/UX Simplification Roadmap (Phase 2, SJD Lunsar)

> Engineering roadmap to reduce OpenELIS Global's cognitive load for low-IT-literacy lab
> technicians in a resource-limited setting (Hospital San Juan de Dios, Lunsar, Sierra Leone).
> Grounded in the *actual deployed build*, not the generic product.

## 0. Ground truth about the deployed build (verified)

| Fact | Evidence | Consequence |
|---|---|---|
| Legacy **Struts 1 + JSP** stack (server-side rendered) | `banner.jsp` "haiti clinical", Superfish/Prototype/Scriptaculous, `Build number: --`, DB changelog `201603021148` | No Angular/React SPA. Simplify via **DB config + CSS + server-emitted HTML**, not JS framework state. |
| Top menu **not role-aware** | `MenuUtil.getMenuAsHTML()` renders all `menu` rows for every user | Menu visibility is controlled at the **DB `menu` table** level (global), *not* by role. |
| Roles = authorization only | Lab user clicking Administration → "You are not allowed to access this module" | Roles stop *actions*, not *clutter*. Both layers must be addressed. |
| Each tab = `<a id="menu_xxx">` | string constants in `MenuUtil.class` | Tabs/menu items are **individually CSS-targetable**. |
| Home tiles are **static JSP** | `homeMenuContents.jsp` = hardcoded `<table>` of 5 `<img>` tiles (Sample/Patient/Results/Inventory/Reports), not links, not role-filtered | Second nav surface; only removable via **CSS** (or JSP override). |
| In-repo config hook exists | `run-implementation-openelis-implementation.sh` runs `liquibase update` on `/var/www/bahmni_config/openelis/migrations/liquibase.xml` at container start | **The supported, upgrade-safe injection point** for all DB-level changes. |
| Webapp is exploded to ephemeral `/run` | `/run/bahmni-lab/bahmni-lab/css/openElisCore.css`, re-created from WAR each start | Frontend asset overrides must be (re)applied **at container start**, not edited in place. |

## Part A — Comparative & Contextual Analysis

### A.1 Clinical core flow (the irreducible minimum)

The technician's entire daily job in software is a 4-verb loop. Everything else is noise.

| # | Step | OpenELIS screen (this build) | Data action |
|---|---|---|---|
| 1 | **Receive** the sample for an order placed in Bahmni | `Sample` → SamplePatientEntry (accession) | Confirm patient + tests, assign accession no. |
| 2 | **Enter** results | `Results` → By Patient / By Accession / Logbook | Type numeric/text/coded result |
| 3 | **Validate** (release) results | `Result Validation` → All Sections | Approve → this is the trigger that pushes results back to Bahmni |
| 4 | **Print** report (only if paper copy needed) | `Reports` → Test Status by Patient | Generate patient report PDF |

Everything outside these four verbs — Patient management, Non-Conformity/QA, Inventory, Analyzer imports,
Workplan, Study/Referred-out, Administration/Master-lists, Upload, Audit, Lab Dashboard — is **not part of
the daily loop** and should be removed from the technician's surface.

### A.2 RLS case studies — what the codebase itself tells us

OpenELIS Global's own architecture is the strongest evidence of how it is adapted to different settings.
It has a first-class **"site type" abstraction** baked into the code:

- `PasswordValidationFactory` branches on `MINN_SITE`, `HAITI_SITE`, `CDI_SITE`.
  - **MINN** = Minnesota Dept. of Health (`us.mn.state.health.lims`), the origin of the codebase.
  - **HAITI** = the Haiti national laboratory network (LNSP) deployment — I-TECH/University of Washington + CDC.
    **Your build ships the `HaitiClinical` configuration** (French display keys, `documentation/HaitiClinical_fr.pdf`).
  - **CDI** = Côte d'Ivoire (RETRO-CI / CDC lab).

**Interpretation for the thesis:** the "right" way to adapt OpenELIS to an RLS is *not* to fork the UI —
it is to drive behaviour from **site-scoped configuration** (`site_information`, the `menu` table, role/module
tables, message bundles). The Haiti deployment your build is derived from already did exactly this: a French,
low-connectivity, national-lab configuration layered on the same core. Our SJD simplification is the same
pattern, one notch further (fewer menu rows, one operator role).

> Citation note: the site-type abstraction and the Haiti/CDI/Minnesota lineage are verifiable directly in the
> WAR. For formal thesis citations of published RLS deployment experience (Haiti LNSP, Côte d'Ivoire RETRO-CI,
> Kenya/Vietnam OpenELIS rollouts), run a sourced literature pass rather than citing this document.

## Part B — Architectural & UI/UX Simplification Strategy

### B.1 The 80/20 recut — by navigation surface

OpenELIS exposes clutter on **five** surfaces. Treat each with the cheapest sufficient lever:

| Surface | What it is | Lever | Keep | Remove |
|---|---|---|---|---|
| 1. Top menu bar | `menu` table → Superfish `<ul>` | **DB (liquibase)** ✅ done | Home, Sample, Results, Validation, Reports | Patient, Non-Conformity, Upload, Lab Dashboard, Help |
| 2. Menu dropdowns | child rows of `menu` | **DB (liquibase)** | Results→Enter, Validation→All, Reports→patient | Results→Referred-out/Status, Reports→nonconformity/aggregate/audit |
| 3. Home tiles | static `homeMenuContents.jsp` | **CSS overlay** | Sample, Results, Reports | Patient, Inventory |
| 4. Admin master-lists | `MasterListsPage` | **Role gate** (already blocks) + hide tab | — | entire page for operators |
| 5. In-page buttons | form header JSP buttons | **CSS overlay** + role | Save, Search, result fields | Add/Deactivate/Print-batch/etc. not in the 4-verb loop |

Target: operator sees **4 working tabs** (Sample, Results, Validation, Reports) + Home; `admin` keeps everything.

### B.2 Rationale — how each cut reduces cognitive load

- **Choice overload / Hick's Law:** decision time grows with the number of options. Cutting ~40 menu entries
  to ~6 collapses the top-level decision from "which of these do I need?" to "receive → enter → validate → print".
- **Recognition over recall:** a paper-register user recognises a 4-step linear flow; they cannot recall which
  of 10 tabs is irrelevant. Removing (not just disabling) the irrelevant ones makes the correct path the *only*
  visible path.
- **Error prevention over error messages:** the "You are not allowed to access this module" screen is a *failure
  state* reached by a correct-looking click. Every such dead-end erodes trust and is indistinguishable, to a
  low-literacy user, from "the system is broken". Hiding the entry point prevents the error class entirely.
- **Progressive disclosure:** admin/config functions are needed *once* (setup), by *one* person (implementer),
  not daily by the technician. They belong behind the `admin` login, not on the operator's screen.

## Part C — Implementation pathways (ranked by maintainability)

### C.1 Tier 1 — Native DB configuration (BEST; upgrade-safe; in-repo) ✅ partially done

All of this rides the existing hook: `configuration/openelis/migrations/liquibase.xml`, executed by
`run-implementation-openelis-implementation.sh` on every container start. Nothing in the WAR is touched.

**(a) Menu bar + dropdowns — `menu` table.** Already applied (`sjd-trim-openelis-menu-2026`, `runAlways="true"`
so it survives any re-seed). Delete by stable `element_id`:

```xml
<changeSet id="sjd-trim-openelis-menu-2026" author="Pol" runAlways="true">
  <sql>
    DELETE FROM menu WHERE element_id IN (
      'menu_labDashboard','menu_patient','menu_patient_add_or_edit','menu_nonconformity',
      'blah','menu_upload','menu_help',
      'menu_reports_nonconformity','menu_reports_nonconformity_date','menu_reports_nonconformity_section',
      'menu_reports_aggregate','menu_reports_aggregate_all','menu_reports_auditTrail');
  </sql>
</changeSet>
```

**(b) Operator role — `system_user_role`.** The `lab` account holds only Intake / Results entry / Validation /
Reports, so *actions* on anything else are blocked (defence in depth behind the menu cut).

**(c) Feature flags — `site_information`.** Use for coarse behaviour (e.g. `accessionStrategy`,
`roleForPatientOnResults`) rather than code edits.

**Limitation:** the `menu` table is *global* — it cannot show Administration to `admin` while hiding it from
`lab`, because `MenuUtil` does not read the user. Per-user hiding requires Tier 2.

### C.2 Tier 2 — CSS/JS overlay (for surfaces the DB can't reach: home tiles, in-page buttons, per-user hiding)

Because there is **no AngularJS**, the frontend lever is a **static CSS/JS overlay**, not SPA state. Two facts
make this clean: every menu item carries `id="menu_xxx"`, and the header prints the logged-in user
(`<div id="user-info">Lab Technician - Log out</div>`), so we can hide *per role* with a body class.

`custom-simplify.css` (illustrative):

```css
/* Home page (homeMenuContents.jsp): keep Sample/Results/Reports, drop Patient + Inventory.
   Target by image name so it survives column reordering (Chrome supports :has()). */
td:has(> img[src*="mainPatient"]),
td:has(> img[src*="mainInventory"]) { display: none !important; }

/* Per-user: hide the Administration tab ONLY for operators (see JS below) */
body.oe-operator #menu_administration { display: none !important; }

/* In-page: strip batch/admin buttons on the results-entry form for operators */
body.oe-operator input[name="deactivate"],
body.oe-operator input[value="Add"] { display: none !important; }
```

`custom-simplify.js` (illustrative — flags operators so CSS can react):

```js
(function () {
  var u = document.getElementById('user-info');
  var name = u ? u.textContent : '';
  // Anyone who is not the elis 'admin' superuser is treated as a locked-down operator.
  if (name && name.indexOf('Open ELIS') === -1 && name.indexOf('admin') === -1) {
    document.body.classList.add('oe-operator');
  }
})();
```

**Where to inject (the maintainability crux).** The WAR is exploded to the ephemeral `/run/bahmni-lab/bahmni-lab/`
and `menuTemplate.jsp` already links `css/openElisCore.css` on every page. Two upgrade-safe options — **never edit
JSPs in the WAR**:

- **Option 1 — proxy injection (cleanest, app untouched).** The Bahmni Apache proxy fronts `/openelis`. Mount a
  small conf and use `mod_substitute` to insert our tags before `</head>` on OpenELIS HTML. Requires adding a
  volume to the (currently unmounted) proxy service in `bahmni-docker` compose:
  ```apache
  <Location /openelis/>
    AddOutputFilterByType INFLATE;SUBSTITUTE;DEFLATE text/html
    Substitute 's|</head>|<link rel="stylesheet" href="/bahmni-custom/custom-simplify.css"><script src="/bahmni-custom/custom-simplify.js"></script></head>|n'
  </Location>
  ```
- **Option 2 — start-time asset append (no proxy change).** A tiny init step appends our overlay to the served
  core asset after the WAR explodes (runs each start because `/run` is ephemeral):
  ```sh
  cat /etc/bahmni_config/openelis/custom/custom-simplify.css >> /run/bahmni-lab/bahmni-lab/css/openElisCore.css
  ```

Both live outside the OpenELIS source, so **upgrades don't conflict**. Option 1 is the more standard "inject
without touching the app" pattern; Option 2 keeps everything at the container layer with zero proxy risk.

### C.3 Tier 3 — JSP/source edits (AVOID)

Editing `homeMenuContents.jsp`, `banner.jsp`, or `MenuUtil` inside the WAR **breaks upgrade-safety** (every
OpenELIS image bump reverts them) and is not reproducible. Do not go here; Tiers 1–2 cover every surface.

## Recommended execution order

1. ✅ **Tier 1 menu trim** (done) — biggest clutter, zero risk, fully in-repo.
2. **Extend Tier 1** to prune the remaining dropdown children (Results→Referred-out/Status; keep Reports→patient).
3. **Tier 2 CSS overlay** via Option 2 (start-time append) for the home tiles + in-page buttons — one small,
   documented container init, no proxy dependency.
4. Add the per-user JS body-class only if hiding Administration *from operators while keeping it for admin*
   is required; otherwise the global menu cut already suffices.
5. Verify after a container restart (`docker restart bahmni-standard-openelis-1`) that all cuts persist.

## Maintainability summary

- **Tier 1** changes are pure data in the repo's liquibase; they re-apply on every deploy and survive image
  upgrades. `runAlways="true"` defeats any menu re-seed.
- **Tier 2** assets live in `configuration/openelis/custom/` and are injected at the container edge, never in
  OpenELIS source — upgrade-neutral.
- **Zero WAR/source edits**, so `docker pull` of a newer OpenELIS image needs no re-patching.
