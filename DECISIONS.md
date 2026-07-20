# DECISIONS LOG — Bahmni deployment

> Why choices were made — so the thesis can cite the reasoning and reviewers understand intent.
> Entry format: `## <decision>` then: **Context** · **Decision** · **Rationale** · **Thesis relevance**.

## 2026-07-20 — Phase 1-2 visit types = ONLY the 8 real SJD units (no IPD/Follow Up/Special OPD)
- **Context:** Pol wants phases 1-2 as simple as possible: a visit is opened *as the unit treating the
  patient*, nothing else. Distinctions like new-vs-follow-up or OPD-vs-IPD are deferred to later phases.
- **Decision:** Retire `IPD`, `Special OPD`, `Follow Up` (not delete — later phases can un-retire).
  Rename `EMERGENCY`→`Emergency` keeping its UUID. Create the missing units so the full set is exactly
  the hospital's real units per `Unit Credentials.docx`: OPD, Emergency, ANC and Triage, Maternity,
  Paediatrics, General Ward, Theatre, Dental. Login locations mirror the same list (+ Registration
  Desk). Hospital spelling wins: **Paediatrics** (not Pediatrics), **Theatre** (not Surgery).
- **Rationale:** One mental model for staff — "your unit" is your login location, your visit type, and
  your worklist tab. Losing the follow-up/IPD semantics is acceptable now and reversible later
  (retired, not deleted). Visit-type counts still give the director per-unit throughput directly.
- **Thesis relevance:** Progressive-complexity argument: phase 1-2 collapses the EMR's visit taxonomy
  to the hospital's organizational reality, richer semantics deferred until adoption is established.

## 2026-07-15 — Per-unit patient worklists via Visit Type (unit selected at registration)
- **Context:** Original design had no unit discrimination — any user could open/consult any patient with an
  open visit. Chosen deliberately to avoid misclick-a-unit errors and painful visit close/reopen on
  transfer. Thesis director asked to differentiate per unit so registration routes a patient to a specific
  unit and only that unit sees them on its worklist — mainly for **tracking patient throughput per unit**.
- **Decision:** Model each of the 8 units (OPD, Emergency, ANC and Triage, Maternity, Pediatrics, General
  Ward, Surgery, Dental) as an OpenMRS **Visit Type**. The central registration desk picks the unit from a
  native visit-type dropdown. Each unit gets a **worklist tab** in the clinical app backed by an
  `emrapi.sqlSearch.unitQueue*` global property filtering open visits by visit type. Segregation is **soft**:
  the global "All" search stays available, so misclicks/transfers remain recoverable.
- **Rationale:** Visit Type is the most robust, reproducible option — no new concepts and no fragile form2
  editing (the project's known concept/NPE risk area). Per-unit throughput reporting becomes a trivial
  count-by-visit-type. Chosen over a coded "Attending Unit" observation, which would keep a single visit
  (frictionless transfers) but needs 9 new concepts + registration-form surgery. Trade-off accepted:
  moving a patient between units mid-visit means closing and reopening the visit; outpatient units rarely
  transfer and inpatients use the Ward/ADT admission flow.
- **Thesis relevance:** Direct example of adapting the EMR's information model to a hospital's
  organizational structure, and of the tracking-vs-workflow-friction trade-off in low-resource settings.

## 2026-07-14 — Pharmacy: document BOTH Odoo and OpenBoxes (comparison, not a single choice)
- **Context:** Handoff notes contradicted each other (one said Odoo chosen, one said OpenBoxes).
- **Decision:** Present both as a comparison / evolution in the thesis. Odoo 16 = the tightly-integrated
  option (atomfeed sync, heavier); OpenBoxes = the decoupled/pragmatic option (stripped UI, manual
  reconciliation, resilient). Confirm which the live demo runs at any given time.
- **Rationale:** They illustrate the core tension the thesis argues about — integration vs operational
  pragmatism / phased adoption.
- **Thesis relevance:** Central to the "operational pragmatism over over-engineering" argument.

## 2026-07-14 — Model hospital = 25 beds
- **Context:** Repo READMEs said 100 beds; the TFM-root handover said 25.
- **Decision:** 25 beds (with 6 doctors, 25 nurses, 3 lab techs, 2 pharmacists, 2 clerks; ~100–150
  OPD/day; 20–25 inpatients). Repo READMEs are stale and need a cleanup pass.
- **Rationale:** Matches the real St. John of God profile Pol confirmed.
- **Thesis relevance:** The model hospital sizing underpins infrastructure, cost, and staffing analysis.
