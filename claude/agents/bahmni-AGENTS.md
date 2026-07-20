# AGENTS.md — AUCOOP Bahmni Deployment

> Durable project memory for AI assistants working in this repository.
> Read this first, every session. It replaces the context that used to live in
> Antigravity chat history. When something here goes stale, update it.

## 1. What this project is

Master's thesis (UPC Barcelona, MSc Telecommunications Engineering) by **Pol Giménez Colom**,
with **AUCOOP**. Title: *Methodological Guide for the Implementation of Open-Source Hospital
Information Systems (HIS) in Resource-Limited Settings.*

The thesis deploys **two** open-source HIS side by side so they can be compared:
- **Bahmni** (this repo) — `aucoop-bahmni-deployment`
- **GNU Health** — `aucoop-gnuhealth-deployment`

Both target the same **model hospital**: Hospital San Juan de Dios (St. John of God),
Lunsar, Sierra Leone — **25 beds**; departments OPD, Maternity, Pediatrics, Surgery, Dental,
Laboratory, Pharmacy, Administration; ~100–150 OPD visits/day and 20–25 inpatients at a time;
staff: 6 doctors, 25 nurses, 3 lab technicians, 2 pharmacists, 2 clerks.

> Note: the repo READMEs and phase guides currently still say "100 beds / 3 doctors / 15 nurses".
> The correct figure is **25 beds** with the staffing above — the READMEs need a cleanup pass to match.

Guiding principle throughout: **operational pragmatism over technical over-engineering** —
favour simple, decoupled, low-maintenance setups that survive unstable power/network and
low IT literacy, and add complexity only as staff adoption grows. Deployment follows the
WHO Digital Transformation Handbook order: registration → clinical → lab/pharmacy →
billing → reporting.

## 2. This repo's role

This is the **configuration repository** for the Bahmni deployment. It does **not** contain
the Bahmni Docker stack itself — that lives separately (see paths below). What is version-
controlled here is the SJD-specific configuration, per-phase, plus the model-hospital
reference data and phase guides.

Platform: **Bahmni Standard (Docker)** = OpenMRS (EMR, MySQL) + Odoo 16 (pharmacy/ERP,
PostgreSQL) + OpenELIS (lab, PostgreSQL) + Reports/Metabase, behind an Apache reverse proxy.

## 3. Current status (keep this section current)

| Phase | Name | Status |
|---|---|---|
| Phase 1 | Registration & Basic EMR | ✅ Complete |
| Phase 2 | Laboratory & Pharmacy | 🟡 Mostly complete — one critical bug open (see §6) |
| Phase 3 | Billing & Administration | ❌ Not started |
| Phase 4 | Reporting & Epidemiology | ❌ Not started |

**Phase 1 delivered:** 18 custom SJD clinical forms (Implementer Interface); custom
white-header SJD CSS theme + logo; custom landing/home pages; patient dashboard (Vitals,
Observations, Allergies, Visits); consultation limited to Observations/Diagnosis/Disposition/
Summary; `visit.json` showing SJD concepts; board reports with privilege-based access; board
roles auto-provisioned via Liquibase; EN/ES translations.

**Phase 2 delivered:** Lab (OpenELIS) and Pharmacy home tiles (open in new tab);
Medications + Orders consultation tabs; Treatments dashboard widget; Pharmacy Queue search;
privilege-gated tiles (`app:laboratory`, `app:pharmacy`).

**Pharmacy — two approaches, documented as a thesis comparison** (settled decision):
- **Odoo 16** (the tightly-integrated option): `odoo-connect` atomfeed sync pushes OpenMRS
  prescriptions to Odoo as draft quotations, dedicated `emrsync` Odoo user, pharmacist confirms/
  delivers → stock decrements. Built-in Bahmni integration, heavier (~RAM), more moving parts.
- **OpenBoxes** (the decoupled/pragmatic option): stripped-down UI (Dashboard/Inventory/Products
  only), no automatic API sync — the pharmacist reads pending prescriptions from a Bahmni SQL
  report and logs stock adjustments manually. Resilient to network/DB failures; illustrates the
  thesis's "operational pragmatism" argument and phased adoption.

The thesis presents both as alternatives/an evolution rather than a single "winner". Confirm with
Pol which one the **live demo instance** should currently be running before Phase 2/3 pharmacy work.

## 4. Where things live (device paths, Windows)

| Component | Path |
|---|---|
| Config repo (this repo) | `D:\Bahmni\aucoop-bahmni-deployment\` |
| Bahmni Docker stack | `D:\Bahmni\bahmni-docker\bahmni-standard\` |
| Docker compose | `D:\Bahmni\bahmni-docker\bahmni-standard\docker-compose.yml` |
| Env file | `D:\Bahmni\bahmni-docker\bahmni-standard\.env` |
| Active phase config (Phase 1) | `phase-1-registration\configuration\` |

Full container list, credentials, and command reference are in
[`docs/project_handoff.md`](docs/project_handoff.md) — treat that as the detailed companion
to this file (do not duplicate secrets here).

## 5. How to work in this repo

**Phase switching** is done by pointing `CONFIG_VOLUME` in the Docker `.env` at the desired
phase's `configuration/` folder, then `docker compose up -d`, then hard-refresh the browser
(`Ctrl+F5`) to clear cached JSON config. OpenMRS takes **3–12 min** to become healthy after
a restart — watch `docker logs bahmni-standard-openmrs-1 --tail 20` for `Done refreshing Context`.

**Config file map** (under `openmrs/apps/`): `home/extension.json` = home tiles;
`clinical/extension.json` = consultation tabs + patient search; `clinical/dashboard.json` =
dashboard widgets; `clinical/visit.json` = visit page; `clinical/forms/` = form JSON.
Config-only edits need just a hard-refresh, not a Docker restart (directories are bind-mounted).

**Git workflow (important — how this environment works):** this sandbox cannot reach the
private GitHub repo over the network. Work happens through the connected local folder: the
assistant edits files in place, and **Pol runs `git add/commit/push` from his machine**
(or the assistant prepares the exact commands). GitHub stays the source of truth. Use the
existing tag convention `phase-N-complete` at each milestone.

## 6. Known issues

- 🔴 **CRITICAL — NullPointerException on saving observations / ordering labs (Phase 2).**
  `ObsMapper.mapObservationProperties` NPE (emrapi). Likely a concept missing from the OpenMRS
  dictionary or a null concept datatype; secondary error is a missing
  `observationsAdder/CurrentMonthOfTreatment.groovy`. This blocks end-to-end Phase 2 testing and
  is the top priority to fix. Candidate fixes: add a placeholder Groovy file; verify every form's
  concepts exist; check for state left over from Phase 1↔2 switching.
- 🟡 Order Set filter in Orders tab doesn't filter on type (appears to be stock Bahmni behaviour).
- 🟢 Browser aggressively caches config JSON — always hard-refresh after edits (workaround only).

## 7. Pending work

Fix the Phase 2 NPE; test end-to-end pharmacy (prescribe → Odoo → confirm → deliver → stock
decrement) and lab (order → OpenELIS → result → EMR) flows; build Phase 3 (Odoo invoicing +
service pricing + inpatient/bed mgmt) and Phase 4 (Bahmni Reports epi queries, Metabase
dashboards, DHIS2 export notes); capture annotated screenshots for the thesis appendix;
record RAM comparison vs GNU Health.

## 8. Settled decisions (confirmed 2026-07-14)

1. **Pharmacy = both Odoo and OpenBoxes**, documented as a comparison/evolution in the thesis (see
   §3). Not a single choice. Still confirm which one the live demo instance runs at any given time.
2. **Model hospital = 25 beds** with the staffing in §1. The repo READMEs (100 beds) are stale and
   should be corrected in a cleanup pass.
