# AUCOOP Bahmni Deployment — Project Handoff Document

> **Purpose**: This document captures the complete context of a multi-week Antigravity conversation for continuing work in a new account. It covers architecture, everything accomplished, known issues, and pending work.

---

## 1. Project Overview

| Field | Value |
|---|---|
| **Project** | Master's Thesis — Phased hospital digitalization using Bahmni |
| **Author** | Pol Gibert — MSc Telecommunications Engineering, UPC Barcelona |
| **Organization** | AUCOOP (Associació per a la Universitat, la Cooperació i el Desenvolupament) |
| **Hospital** | Hospital San Juan de Dios (St. John of God), Lunsar, Sierra Leone |
| **Hospital Size** | 100 beds, 3 doctors, 15 nurses, 2 lab techs, 2 pharmacy staff |
| **Platform** | Bahmni Standard (Docker) — OpenMRS + Odoo 16 + OpenELIS |
| **GitHub Repo** | `https://github.com/polgimenezcolom-sys/aucoop-bahmni-deployment` |
| **Comparison** | Side-by-side with [GNU Health deployment](https://github.com/polgimenezcolom-sys/aucoop-gnuhealth-deployment) |

The project follows the WHO Digital Transformation Handbook recommendation of beginning with patient registration and progressively activating clinical, pharmacy, billing, and reporting modules.

---

## 2. Local Environment & File Paths

| Component | Path |
|---|---|
| **Bahmni Docker** | `D:\Bahmni\bahmni-docker\bahmni-standard\` |
| **Docker Compose** | `D:\Bahmni\bahmni-docker\bahmni-standard\docker-compose.yml` |
| **Environment File** | `D:\Bahmni\bahmni-docker\bahmni-standard\.env` |
| **Configuration Repo** | `D:\Bahmni\aucoop-bahmni-deployment\` |
| **Phase 1 Config** | `D:\Bahmni\aucoop-bahmni-deployment\phase-1-registration\configuration\` |
| **Phase 2 Config** | `D:\Bahmni\aucoop-bahmni-deployment\phase-2-lab-pharmacy\configuration\` |
| **OS** | Windows 10/11 with Docker Desktop (WSL2 backend) |

### How Phase Switching Works
The `.env` file has a `CONFIG_VOLUME` variable that points to the active phase configuration folder:
```env
# Phase 1:
CONFIG_VOLUME=D:/Bahmni/aucoop-bahmni-deployment/phase-1-registration/configuration

# Phase 2:
CONFIG_VOLUME=D:/Bahmni/aucoop-bahmni-deployment/phase-2-lab-pharmacy/configuration
```
After changing the path, run `docker compose up -d` to recreate containers with the new volume mounts, then **hard-refresh the browser** (`Ctrl+F5`) to clear cached JSON config files.

> [!IMPORTANT]
> OpenMRS takes **3–12 minutes** to fully start after a container restart. During this time, the Bahmni web interface will show connection errors. Monitor startup with: `docker logs bahmni-standard-openmrs-1 --tail 20` and wait for `Server startup in XXXXX ms` or `Done refreshing Context`.

---

## 3. Architecture & Docker Services

### Active Docker Profiles
```env
COMPOSE_PROFILES=emr,openelis,reports,bahmni-mart,metabase,odoo
```

### Key Containers
| Container | Service | Purpose |
|---|---|---|
| `bahmni-standard-openmrs-1` | OpenMRS | Core EMR backend (Java/Tomcat) |
| `bahmni-standard-openmrsdb-1` | MySQL | OpenMRS database |
| `bahmni-standard-bahmni-web-1` | Apache httpd | Serves static config files (bahmni_config) |
| `bahmni-standard-bahmni-apps-frontend-1` | Apache httpd | Bahmni Angular frontend |
| `bahmni-standard-proxy-1` | Apache httpd | Reverse proxy (ports 80/443) |
| `bahmni-standard-odoo-1` | Odoo 16 | Pharmacy/stock management |
| `bahmni-standard-odoodb-1` | PostgreSQL | Odoo database |
| `bahmni-standard-odoo-connect-1` | Node.js | Atomfeed sync (OpenMRS → Odoo) |
| `bahmni-standard-openelis-1` | OpenELIS | Laboratory information system |
| `bahmni-standard-openelisdb-1` | PostgreSQL | OpenELIS database |
| `bahmni-standard-reports-1` | Reports | Bahmni Reports module |
| `bahmni-standard-metabase-1` | Metabase | BI dashboards |

### Key Credentials
| System | Username | Password |
|---|---|---|
| Bahmni EMR | `superman` | [default — see .env; change before real use] |
| Odoo 16 | `emrsync` | [default — see .env; change before real use] |
| OpenELIS | `atomfeed` | [default — see .env; change before real use] |
| Metabase | `admin@mybahmni.org` | [default — see .env; change before real use] |
| MySQL root | `root` | [default — see .env; change before real use] |

### Odoo Sync User (`emrsync`)
A dedicated user was created in Odoo for the atomfeed sync pipeline. The `.env` variables are:
```env
ODOO_ATOMFEED_USER=emrsync
ODOO_ATOMFEED_PASSWORD=<set in .env, not in this document>
```

---

## 4. Phased Deployment Plan

### Phase 1 — Registration & Basic EMR ✅ COMPLETE
**Scope**: Patient identity, clinical encounters, basic demographics reporting.

**What was configured**:
- **18 custom clinical forms** built via the Implementer Interface, covering: OPD, Maternity, Pediatrics, Emergency, Ward, Surgery (Theatre), Neonatal, ANC, Delivery, Dressing, X-Ray, Echo, Dental, Vaccination, Death Notes, Bed State, Morbidity, and more.
- **Custom SJD Hospital CSS theme**: White header with SJD logo, clean modern styling replacing default Bahmni branding.
- **Landing page** (`landing-index.html`): Custom hospital landing page with SJD branding.
- **Home page** (`home-index.html`): Custom with redirect scripts for new-tab tile behavior.
- **Patient dashboard**: Shows Vitals, Observations, Allergies, and Visits widgets (Treatments widget removed for Phase 1).
- **Clinical consultation tabs**: Only Observations, Diagnosis, Disposition, and Consultation Summary (Medications and Orders tabs removed for Phase 1).
- **Visit page** (`visit.json`): Configured to show Vitals and all SJD custom observation concepts, with `defaultSectionsExcludes` hiding diagnosis, disposition, treatment, labOrders, radiology, etc.
- **Reports**: Custom board reports with privilege-based access control.
- **Board roles**: Automated via Liquibase database initialization script.
- **Translations**: Spanish/English where applicable.

**Key config files (Phase 1)**:
- `openmrs/apps/clinical/extension.json` — Consultation tabs (NO Medications/Orders)
- `openmrs/apps/clinical/dashboard.json` — Patient dashboard widgets (NO Treatments)
- `openmrs/apps/clinical/visit.json` — Visit page sections
- `openmrs/apps/clinical/app.json` — Clinical app settings
- `openmrs/apps/home/extension.json` — Home dashboard tiles (Registration, Clinical, Reports only)
- `openmrs/customDisplayControl/` — Custom display widgets
- `openmrs/apps/registration/` — Registration app config

---

### Phase 2 — Laboratory & Pharmacy ✅ MOSTLY COMPLETE (see Known Issues)
**Scope**: Lab ordering/results (OpenELIS), medication management (Odoo), stock tracking.

**What was configured**:
- **Lab (OpenELIS) tile** on home dashboard — opens in new tab.
- **Pharmacy (Odoo) tile** on home dashboard — opens in new tab, redirects to `http://localhost:8069`.
- **Medications tab** in clinical consultation — allows prescribing drugs via the `treatment` board.
- **Orders tab** in clinical consultation — allows ordering lab tests via the `orders` board.
- **Treatments widget** on patient dashboard — shows prescribed medications.
- **Pharmacy Queue** search tab — custom patient search board for pharmacy workflow.
- **Odoo integration**: 
  - `odoo-connect` service listens to OpenMRS atomfeed and syncs drug prescriptions as Odoo draft quotations.
  - Dedicated `emrsync` user created in Odoo with appropriate permissions.
  - Pharmacist workflow: view quotation in Odoo → Confirm → Deliver → stock is deducted.
- **New-tab redirect script** in `home-index.html`: Detects links to OpenELIS (`openelis`), Odoo (`8069`, `odoo`), and OpenBoxes (`8082`) and forces them to open in a new browser tab.
- **Privilege-based access**: `app:laboratory` and `app:pharmacy` privileges control tile visibility.

**Key config differences (Phase 2 vs Phase 1)**:
- `openmrs/apps/clinical/extension.json` — Adds Medications tab, Orders tab, and Pharmacy Queue search.
- `openmrs/apps/clinical/dashboard.json` — Adds Treatments widget and Chronic Treatment Chart to patient dashboard.
- `openmrs/apps/home/extension.json` — Adds Laboratory and Pharmacy tiles.

---

### Phase 3 — Billing & Administration ❌ NOT STARTED
**Scope**: Service pricing (Odoo), invoicing, inpatient management, financial reporting.

### Phase 4 — Reporting & Epidemiology ❌ NOT STARTED
**Scope**: Epidemiological surveillance, dashboards, DHIS2 integration notes.

---

## 5. Key Decisions & Design Choices Made

1. **Odoo over OpenBoxes**: Initially explored OpenBoxes for pharmacy management, but switched to **Odoo 16** because Bahmni has built-in integration (`odoo-connect` atomfeed sync), eliminating custom development. OpenBoxes containers remain in docker-compose but are dormant.

2. **RAM Optimization for Odoo**: Configured single-process mode (`workers = 0`) and Docker memory limits (`512M`) to keep Odoo's footprint under ~200MB since the deployment target is a resource-limited environment.

3. **Phase separation via directory mounts**: Each phase has its own config directory in the Git repo. Switching phases is done by changing the `CONFIG_VOLUME` path in `.env`. No config is lost when switching.

4. **Custom CSS theming**: Bahmni's default styling was replaced with a clean, white-header SJD Hospital theme using CSS overrides in `styles/` and custom SVG logo.

5. **New-tab behavior for external services**: Lab (OpenELIS) and Pharmacy (Odoo) tiles open in new browser tabs using a JavaScript hook in `home-index.html`, since Bahmni's default config doesn't support `target="_blank"`.

6. **Privilege-based tile visibility**: Custom OpenMRS privileges (`app:laboratory`, `app:pharmacy`) control who can see Lab and Pharmacy tiles.

---

## 6. Known Issues & Bugs (as of 2026-07-08)

### 6.1 NullPointerException when saving observations (CRITICAL)
**Status**: 🔴 Unresolved

When saving an observation form or ordering a lab test in Phase 2, the server returns:
```
There was an unexpected issue on the server. Please try again.
An error has occurred on the server. Information not saved.
```

**Root cause from OpenMRS logs**:
```
ERROR - BaseRestController.handleException(124) | null
java.lang.NullPointerException: null
    at org.openmrs.module.emrapi.encounter.mapper.ObsMapper.mapObservationProperties(ObsMapper.java:101)
    at org.openmrs.module.emrapi.encounter.mapper.ObsMapper1_12.mapObservationProperties(ObsMapper1_12.java:42)
    at org.openmrs.module.emrapi.encounter.mapper.ObsMapper.transformEtObs(ObsMapper.java:54)
    at org.openmrs.module.emrapi.encounter.EncounterObservationServiceHelper.update(EncounterObservationServiceHelper.java:61)
    at org.openmrs.module.emrapi.encounter.EmrEncounterServiceImpl.saveInternal(EmrEncounterServiceImpl.java:132)
```

**Additional error**:
```
ERROR - BahmniExtensions.getExtension(32) | File not found 
    /openmrs/data/bahmni_config/openmrs/observationsAdder/CurrentMonthOfTreatment.groovy
```

**Analysis**: The `ObsMapper.mapObservationProperties` NullPointerException at line 101 typically occurs when a concept referenced in an observation doesn't exist in the OpenMRS database, or when the observation's concept data type is null. The missing `CurrentMonthOfTreatment.groovy` file is a secondary issue (Bahmni tries to run Groovy scripts that auto-calculate treatment month but the file doesn't exist in our config).

**Possible fixes to investigate**:
1. Create a placeholder `CurrentMonthOfTreatment.groovy` file in the configuration.
2. Check if the observation form references a concept that doesn't exist in the database.
3. Verify the concept dictionary is complete for the forms being used.
4. This may be caused by switching between Phase 1 and Phase 2 and back — some observations recorded during Phase 2 (with treatment concepts) may fail to map when the system is in a different state.

### 6.2 Order Set filter not working
**Status**: 🟡 Unresolved (minor)

The Order Set filter in the Orders tab doesn't filter results when typing. This appears to be a default Bahmni behavior issue, not specific to our configuration.

### 6.3 Browser caching of config files
**Status**: 🟢 Resolved (workaround)

Bahmni's static config JSON files (`extension.json`, `dashboard.json`, etc.) are aggressively cached by the browser. After any config change, users must **hard-refresh** (`Ctrl+F5` or `Cmd+Shift+R`) to see updates. No Docker restart is needed for config-only changes since the directories are bind-mounted.

---

## 7. Git Commit History (chronological)

```
bd9dd9c Initial commit: repo structure, model hospital data, phase READMEs
05ebda6 Complete Phase 1: 18 clinical forms, database concepts, SJD CSS theme
c2dfac4 Update visit.json for custom SJD observations
4959146 Fix Dashboard observations translation and display
904981f Replace navy header with white design + SJD logo branding
e7d9f70 Simplify visit page, style Registration header
09802e5 Point SJD logo to root landing page
d6fc7ba Add viewBox to sjd-logo.svg for scaling
24c48d7 Fix header branding, search page button, close visit redirect
... (multiple CSS/styling iterations) ...
6ec07f1 Document Phase 1 configuration scripts and reports
da55f92 Automate board role database init via Liquibase
cf68c26 Update README Quick Start with CONFIG_VOLUME guide
a559f14 Save Phase 1 config with custom UI, landing page, forms, masterdata
10d0967 Backup docker-compose.yml and .env for phase-1 reproducibility
e16e3fa Build Phase 2 config inheriting Phase 1 UI/UX
3c91fc7 Add Lab (OpenELIS) and Pharmacy (OpenBoxes) tiles to Phase 2
b7b1fc1 Fix OpenELIS and OpenBoxes URLs
252a0ab Fix OpenELIS landing URL
2e5be0c Restrict Lab/Pharmacy tiles using custom privileges
5a466ab Force Lab/Pharmacy tiles to open in new tab
de8a229 Override home index.html with new tab link behaviors
456c20f Implement custom Pharmacy Queue, Dispensing form, simplify UI
ff3dd81 Restore clinical dashboard tabs (Medications, Orders, Diagnosis, etc.)
37fc231 Migrate Pharmacy tile from OpenBoxes to Odoo
a9e4e5e Add Treatments (medications) widget to patient dashboard
def05dc Fix: remove Medications and Orders tabs from Phase 1
bf94bea Fix: remove Treatments and Chronic Treatment Chart from Phase 1 dashboard
440824f Fix: remove Treatments widget from General dashboard tab in Phase 1
```

---

## 8. Useful Commands Reference

### Docker Management
```bash
# Start all services
docker compose up -d

# Check container status
docker compose ps

# View OpenMRS logs (check startup or errors)
docker logs bahmni-standard-openmrs-1 --tail 100

# View proxy logs (check HTTP errors)
docker logs bahmni-standard-proxy-1 --tail 50

# Check Odoo logs
docker logs bahmni-standard-odoo-1 --tail 50

# Monitor RAM usage
docker stats --no-stream
```

### Database Access
```bash
# OpenMRS MySQL
docker exec -it bahmni-standard-openmrsdb-1 mysql -u root -padminAdmin!123 openmrs

# Odoo PostgreSQL
docker exec -it bahmni-standard-odoodb-1 psql -U odoo -d odoo
```

### Configuration Validation
```bash
# Validate JSON config files
python -c "import json; json.load(open(r'path\to\file.json'))"

# Check git status
cd D:\Bahmni\aucoop-bahmni-deployment
git status
git log --oneline -10
```

---

## 9. Pending Work & Next Steps

### Immediate (Before Thesis Submission)
1. **Fix the NullPointerException** when saving observations — this is the most critical blocking issue.
2. **Create the `CurrentMonthOfTreatment.groovy`** placeholder script or remove references to it.
3. **Test end-to-end pharmacy workflow**: Prescribe drug in EMR → verify it appears in Odoo → Confirm → Deliver → verify stock deduction.
4. **Test end-to-end lab workflow**: Order lab test in EMR → verify it appears in OpenELIS → enter results → verify results show in EMR.

### Phase 3 — Billing & Administration
5. Configure Odoo billing modules (minimal: Invoicing).
6. Set up service pricing in Odoo.
7. Configure inpatient management (bed management, admission/discharge).

### Phase 4 — Reporting & Epidemiology
8. Configure Bahmni Reports with epidemiological queries.
9. Set up Metabase dashboards for data visualization.
10. Document DHIS2 integration approach (theoretical if no DHIS2 instance available).

### Documentation & Thesis
11. Take annotated screenshots of each phase for the thesis appendix.
12. Document RAM usage comparisons between Bahmni and GNU Health.
13. Write comparison analysis between both platforms.

---

## 10. Important Configuration Patterns

### How Bahmni configuration files work
Bahmni reads configuration from `/etc/bahmni_config/` (mounted from `CONFIG_VOLUME`):

| File | Purpose |
|---|---|
| `openmrs/apps/home/extension.json` | Home dashboard tiles |
| `openmrs/apps/clinical/extension.json` | Consultation tabs + patient search tabs |
| `openmrs/apps/clinical/dashboard.json` | Patient dashboard widgets (General, Trends, Patient Summary tabs) |
| `openmrs/apps/clinical/visit.json` | Visit page layout |
| `openmrs/apps/clinical/app.json` | Clinical app general settings |
| `openmrs/apps/clinical/medication.json` | Medication tab config |
| `openmrs/apps/clinical/forms/` | Clinical form JSON definitions |
| `openmrs/apps/registration/` | Registration module config |
| `landing-index.html` | Main landing page (before login) |
| `home-index.html` | Home page (after login, contains new-tab JS) |

### How to add/remove a clinical consultation tab
Edit `openmrs/apps/clinical/extension.json` and add/remove entries with:
```json
"extensionPointId": "org.bahmni.clinical.consultation.board"
```

### How to add/remove a dashboard widget
Edit `openmrs/apps/clinical/dashboard.json` and add/remove entries under the `"sections"` key of the desired tab (`"general"`, `"trends"`, or `"patientSummary"`).

### How to add a home dashboard tile
Edit `openmrs/apps/home/extension.json` and add entries with:
```json
"extensionPointId": "org.bahmni.home.dashboard"
```

---

## 11. Files Modified Outside the Configuration Repo

These files were modified in the Docker infrastructure directory (`D:\Bahmni\bahmni-docker\bahmni-standard\`), NOT in the Git configuration repo:

| File | Change |
|---|---|
| `.env` | Added `odoo` to `COMPOSE_PROFILES`, set `CONFIG_VOLUME` path, configured `ODOO_ATOMFEED_USER=emrsync` |
| `docker-compose.yml` | Memory limits added to Odoo service (`512M`) |

> [!WARNING]
> These changes are NOT tracked in the Git repo. If you reinstall `bahmni-docker`, you'll need to reapply them. A backup of these files was committed to the repo under `phase-1-registration/` for reference.

---

## 12. Appendix: Conversation Topics Covered

This conversation spanned approximately 3 weeks (June 16 – July 14, 2026) and covered:

1. **Docker Desktop installation** on Windows with WSL2
2. **Bahmni initial setup** from the official Docker release
3. **Phase 1 complete build**: 18 clinical forms, CSS theming, logo branding, visit page simplification, landing page, home page, reports, board roles, concept creation, patient registration workflow
4. **Phase 2 build**: Lab and Pharmacy tile configuration, OpenELIS integration, OpenBoxes evaluation and rejection, Odoo 16 integration, RAM optimization
5. **Odoo pharmacy integration**: Creating `emrsync` user, configuring atomfeed sync, testing prescription flow, redirecting pharmacy tile to Odoo
6. **Phase switching bug**: Medications/Orders/Treatments appearing in Phase 1 due to config being copied between phases — fixed by removing pharmacy-specific config from Phase 1 files
7. **Server errors**: NullPointerException when saving observations (unresolved), missing Groovy script errors
8. **Git workflow**: Committing and pushing all configuration changes to GitHub repo
