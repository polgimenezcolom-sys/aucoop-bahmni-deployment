# AUCOOP Bahmni Deployment — Phased Hospital Digitalization

> **Master's Thesis Project** — Universitat Politècnica de Catalunya (UPC)  
> Progressive deployment of [Bahmni](https://www.bahmni.org/) for resource-limited hospitals  
> Based on the real-world case of **St. John of God Hospital**, Lunsar, Sierra Leone

## 🎯 Purpose

This repository demonstrates a **phased approach to hospital digitalization** using Bahmni, an open-source Hospital Information System built on OpenMRS, Odoo, and OpenELIS. It serves as both:

1. **A practical deployment guide** — step-by-step instructions to configure Bahmni for the model hospital below
2. **A thesis reference implementation** — reproducible configurations with annotated screenshots

This is the **Bahmni counterpart** to the [GNU Health deployment](https://github.com/polgimenezcolom-sys/aucoop-gnuhealth-deployment), enabling a side-by-side comparison of both platforms in the thesis.

The deployment follows the [WHO Digital Transformation Handbook](https://www.who.int/publications/i/item/9789240093362) recommendation of beginning with patient registration and progressively activating clinical, pharmacy, billing, and reporting modules.

## 🏥 Model Hospital

| Attribute | Value |
|---|---|
| **Name** | Hospital San Juan de Dios (St. John of God) |
| **Location** | Lunsar, Sierra Leone |
| **Size** | 85 beds in three wards: general (30), paediatrics (35), maternity (20) |
| **Units** | OPD, Emergency, ANC and Triage, Maternity, Paediatrics, General Ward, Theatre, Dental; plus registration desk, laboratory and pharmacy |
| **Staff (2024)** | 4 medical officers, 38 diploma registered nurses, 25 community health nurses, 5 midwives, 6 laboratory technicians, 1 pharmacist, 1 IT technician, 1 statistician |
| **Platform** | Bahmni Standard (Docker) — OpenMRS + Odoo + OpenELIS |

## 📋 Phases

Each phase is a separate `configuration/` directory, selected with `CONFIG_VOLUME`; all phases run on the same Bahmni containers and database. Figures for the model hospital follow the thesis (§5.6).

| Phase | Name | Status (October 2026) | Description |
|---|---|---|---|
| **Phase 1** | Registration & Basic EMR | Configured on a test instance; not yet used by hospital staff | Patient identity, clinical encounters, basic demographics reporting |
| **Phase 2** | Laboratory & Pharmacy | Open: laboratory simplified; pharmacy launcher built, not validated; two defects open | Lab ordering/results (OpenELIS), medication management (Odoo), stock tracking |
| **Phase 3** | Billing & Administration | Not configured (starts with the decision on the incumbent accounting system) | Service pricing (Odoo), invoicing, inpatient management, financial reporting |
| **Phase 4** | Reporting & Epidemiology | Not configured | Epidemiological surveillance, dashboards, DHIS2 integration notes |

> **Each phase includes mini-reports** that demonstrate immediate value from the data collected.

## 🚀 Quick Start

### Prerequisites
- Windows 10/11 with Docker Desktop (WSL2 backend)
- External SSD with 20+ GB free space
- 8+ GB RAM (24 GB recommended for running alongside GNU Health)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/polgimenezcolom-sys/aucoop-bahmni-deployment.git
   ```

2. **Follow the Docker Setup Guide**:
   Follow [install/README.md](install/README.md) to set up Docker Desktop, download the official `bahmni-docker` release, and configure your basic environments.

3. **Link SJD Custom Configuration**:
   In your `bahmni-docker/bahmni-standard/.env` file, point the `CONFIG_VOLUME` variable to the cloned repository configuration folder:
   ```env
   CONFIG_VOLUME=C:/path/to/aucoop-bahmni-deployment/phase-1-registration/configuration
   ```
   *(Note: Change the path to match the absolute directory where you cloned the repository on your machine, using forward slashes `/`)*

4. **Start Bahmni**:
   From the `bahmni-docker/bahmni-standard` directory, start the services:
   ```bash
   docker compose up -d
   ```
   On first boot, the system will take 15-25 minutes to initialize. All database tables and role configurations will be run automatically via registered database migrations (Liquibase).

5. **Open Bahmni**:
   Access the system at `http://localhost/` with Bahmni's default administrator account (see the bahmni-docker documentation). Change all default passwords before any real use.

### Phase Details & Manual Configurations
Once running, follow each phase folder's guide in order to perform manual administrative setup (such as setting up users, locations, and provider accounts):
* [Phase 1: Registration & Basic EMR](phase-1-registration/README.md)
* [Phase 2: Lab & Pharmacy](phase-2-lab-pharmacy/README.md)
* [Phase 3: Billing & Admin](phase-3-billing/README.md)
* [Phase 4: Reporting & Epi](phase-4-reporting/README.md)


## 📂 Repository Structure

```
aucoop-bahmni-deployment/
├── README.md                        # This file
├── LICENSE                          # GPL-3.0
├── model-hospital/                  # Shared reference data (same as GNU Health repo)
│   ├── hospital-profile.md          # Hospital specification
│   ├── medications.csv              # WHO Essential Medicines subset
│   ├── lab-tests.csv                # Common lab tests + normal ranges
│   └── demo-patients.md             # Demo patient profiles
├── install/                         # Docker-based installation guide
├── phase-1-registration/            # Phase 1: Registration & EMR
├── phase-2-lab-pharmacy/            # Phase 2: Lab & Pharmacy
├── phase-3-billing/                 # Phase 3: Billing & Admin
├── phase-4-reporting/               # Phase 4: Reporting & Epi
└── docs/                            # Architecture & bibliography
```

## 🔄 Comparison with GNU Health

This repo is designed for **direct comparison** with the [GNU Health deployment](https://github.com/polgimenezcolom-sys/aucoop-gnuhealth-deployment):

| Aspect | GNU Health | Bahmni |
|---|---|---|
| Installation | Native (WSL2 / openSUSE) | Docker Compose |
| Architecture | Tryton ERP + PostgreSQL | OpenMRS + Odoo + OpenELIS + MySQL/PostgreSQL |
| Web Client | Tryton SAO | Bahmni EMR (Angular) |
| Form Designer | Tryton XML views | Implementer Interface (visual) |
| Lab Module | health_lab (built-in) | OpenELIS (separate service) |
| Pharmacy | health_stock (built-in) | Odoo (separate service) |
| RAM Usage | ~1-2 GB | ~6-8 GB |

## 📚 References

- [Bahmni Documentation](https://bahmni.atlassian.net/wiki/spaces/BAH/overview) — Official docs
- [Bahmni Docker Repository](https://github.com/Bahmni/bahmni-docker) — Installation
- [OpenMRS Wiki](https://wiki.openmrs.org/) — EMR documentation
- [WHO Essential Medicines List](https://www.who.int/groups/expert-committee-on-selection-and-use-of-essential-medicines/essential-medicines-lists)
- [ICD-10 Classification](https://icd.who.int/browse10/)
- [WHO Digital Health Guidelines](https://www.who.int/publications/i/item/9789240093362)

## 📄 License

This project is licensed under the GNU General Public License v3.0 — see [LICENSE](LICENSE) for details.

Bahmni is developed by [Bahmni Coalition](https://www.bahmni.org/) with support from [ThoughtWorks](https://www.thoughtworks.com/).

## 👤 Author

Pol Giménez Colom — MSc Telecommunications Engineering, UPC Barcelona  
AUCOOP (Associació per a la Universitat, la Cooperació i el Desenvolupament)
