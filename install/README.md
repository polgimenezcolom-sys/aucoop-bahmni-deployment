# Installation Guide — Bahmni Standard (Docker)

> Step-by-step guide to install Bahmni Standard on Windows using Docker Desktop with data stored on an external SSD.

## 📋 Prerequisites

| Requirement | Minimum | Recommended |
|---|---|---|
| **OS** | Windows 10 (21H2+) | Windows 11 |
| **RAM** | 8 GB | 16–24 GB |
| **CPU** | Quad-core x86_64 | 8-core |
| **Storage** | 20 GB free on SSD | 50+ GB free on SSD |
| **Software** | WSL2 enabled | WSL2 + Ubuntu installed |

## 🔧 Step 1: Install Docker Desktop

### 1.1 Download Docker Desktop

Download the installer from [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) or use PowerShell:

```powershell
Invoke-WebRequest -Uri "https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe" `
  -OutFile "D:\Bahmni\DockerDesktopInstaller.exe"
```

### 1.2 Install to External SSD

To store Docker data on the external SSD instead of C:\, install with custom paths:

```cmd
# Run as Administrator
"D:\Bahmni\DockerDesktopInstaller.exe" install --accept-license ^
  --installation-dir="D:\Bahmni\Docker" ^
  --wsl-default-data-root="D:\Bahmni\Docker\wsl"
```

### 1.3 Configure Docker Desktop

After installation, open Docker Desktop and configure:

1. **Settings → General**: Ensure "Use the WSL 2 based engine" is checked
2. **Settings → Resources → Advanced**: Set memory limit to **8 GB** minimum
3. **Settings → Resources → WSL Integration**: Enable integration with your Ubuntu distribution

## 📦 Step 2: Clone Bahmni Docker Repository

```bash
cd D:\Bahmni
git clone https://github.com/Bahmni/bahmni-docker.git
cd bahmni-docker
```

## ⚙️ Step 3: Configure Bahmni Standard

Navigate to the standard distribution:

```bash
cd bahmni-standard
```

Edit the `.env` file:

```env
# Set timezone
TZ=Europe/Madrid

# Enable the standard profiles (Phase 2: EMR + lab + pharmacy)
COMPOSE_PROFILES=emr,openelis,odoo,reports

# Point Bahmni at this repo's phase configuration (absolute path)
CONFIG_VOLUME=D:/Bahmni/aucoop-bahmni-deployment/phase-2-lab-pharmacy/configuration
```

Then copy the SJD override file next to `docker-compose.yml` (see Step 3b — this step is **required**):

```powershell
copy D:\Bahmni\aucoop-bahmni-deployment\install\docker-compose.override.yml D:\Bahmni\bahmni-docker\bahmni-standard\
```

## 🧩 Step 3b: The SJD override file (`docker-compose.override.yml`)

Docker Compose automatically merges `docker-compose.override.yml` on top of the upstream
`docker-compose.yml`. Keeping all SJD changes in this one file leaves the official
`bahmni-docker` repo untouched, so it can be updated with `git pull` without conflicts.

| Override | Why it is needed |
|---|---|
| `bahmni-config` → profile `disabled` | The upstream `bahmni-config` container copies the default Bahmni configuration into `CONFIG_VOLUME` on start. With `CONFIG_VOLUME` pointing at this repo, it **overwrites the SJD configuration files** (they show up as modified in `git status`). This repo *is* the configuration, so the container is not needed. If it ever ran by mistake: `git checkout -- . && git clean -fd` in this repo. |
| `openelis` → custom `command` | Runs `openelis/custom/start-with-overlay.sh` (UI simplification CSS/JS) before the normal start. Falls back to the stock start if the active phase has no overlay (Phase 1). |
| `odoo` → `command: odoo -d odoo` | The image's default command re-imports all module data on **every** boot, which reverts the SJD simplifications (`configuration/odoo/sjd-simplify-pharmacy*.sql`) and adds ~10 min to start-up. After a real image upgrade, run once with the image's original command, then re-apply both SQL files. |
| `openelisdb`, `odoodb` → longer healthchecks | Slow hardware needs more time on first start; avoids dependants giving up too early. |
| Memory limits (Odoo 1 GB, `odoodb` / `odoo-connect` 512 MB) | Keeps the stack inside an 8 GB host. |
| `bahmni-web` → mounts `landing-index.html` and `home-index.html` | Serves the SJD landing page and home page from the phase configuration. |

Check the merged result before starting:

```bash
docker compose config --quiet && echo "OVERRIDE OK"
```

## 🚀 Step 4: Start Bahmni

```bash
docker compose pull
docker compose up -d
```

**First startup takes 15–25 minutes** as all services initialize their databases.

Monitor progress:
```bash
docker compose logs -f
```

## ✅ Step 5: Verify Installation

### Check all containers are running:
```bash
docker compose ps
```

Expected services (Bahmni Standard):
- `proxy` (nginx reverse proxy)
- `bahmni-web` (EMR frontend)
- `openmrs` (OpenMRS backend)
- `openmrsdb` (MySQL for OpenMRS)
- `odoo` (ERP/Pharmacy)
- `odoo-connect` (OpenMRS → Odoo sync)
- `odoodb` (PostgreSQL for Odoo)
- `openelis` (Laboratory)
- `openelisdb` (PostgreSQL for OpenELIS)
- `reports` (Bahmni Reports)
- `reportsdb` (MySQL for Reports)

### Access the web interface:

| Service | URL | Credentials |
|---|---|---|
| **Bahmni EMR** | http://localhost/ | Bahmni default admin account (see bahmni-docker docs) |
| **OpenMRS Admin** | http://localhost/openmrs/ | same account as Bahmni EMR |
| **Odoo** | http://localhost:8069/ | Odoo default admin account |

## 🛑 Step 6: Stop / Restart

```bash
# Stop all services
docker compose stop

# Start again
docker compose start

# Full reset (WARNING: deletes all data!)
docker compose down -v
```

## 🔍 Troubleshooting

### Containers fail to start (out of memory)
- Open Docker Desktop → Settings → Resources → increase memory to 8+ GB
- Restart Docker Desktop

### Port 80 already in use
- Check: `netstat -ano | findstr :80`
- Stop conflicting service or change Bahmni's port in docker-compose.yml

### OpenMRS takes very long to start
- Normal on first run (database initialization)
- Check logs: `docker compose logs -f openmrs`
- Wait for "Started OpenMRS" message

### External SSD disconnected
- Docker will lose access to all volumes
- Reconnect SSD and restart Docker Desktop
- Run `docker compose start` to resume

### OpenELIS keeps restarting: `Validation Failed: ... change sets check sum`
- The OpenELIS database recorded the SJD Liquibase changesets (`openelis/migrations/liquibase.xml`)
  with a different version of the file than the one now mounted.
- Usual cause: the configuration repo on this machine is behind the one the database came from.
  `git pull` (and `git push` on the source machine) so both use the same commit, then
  `docker compose restart openelis`.

## 🐧 Linux server deployment (Proxmox VM)

Tested on a Proxmox VE 9 host with an Ubuntu Server 24.04 LTS VM (4 vCPU, 7 GB RAM, 4 GB swap,
100 GB disk). With `COMPOSE_PROFILES=emr,openelis,odoo` the whole stack uses about 4 GB of RAM.

```bash
# Docker Engine (official repository, not the snap)
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER        # log out and back in afterwards

git clone https://github.com/Bahmni/bahmni-docker.git
git clone https://github.com/polgimenezcolom-sys/aucoop-bahmni-deployment.git
cp aucoop-bahmni-deployment/install/docker-compose.override.yml bahmni-docker/bahmni-standard/

cd bahmni-docker/bahmni-standard
sed -i 's|^COMPOSE_PROFILES=.*|COMPOSE_PROFILES=emr,openelis,odoo|' .env
sed -i 's|^TZ=.*|TZ=Europe/Prague|' .env
sed -i "s|^CONFIG_VOLUME=.*|CONFIG_VOLUME=$HOME/aucoop-bahmni-deployment/phase-2-lab-pharmacy/configuration|" .env
docker compose config --quiet && echo "OVERRIDE OK"
docker compose pull && docker compose up -d
```

Bahmni is then reachable from the LAN at `https://<vm-ip>/`. In Proxmox, set the VM to
*Options → Start at boot* so the system comes back after a power cut.

## 🔁 Migrating data between instances

Use this to copy patients, users and stock from one deployment (e.g. a development PC) to
another (e.g. a server). Both sides must run the same image versions (`*_IMAGE_TAG` in `.env`)
and the **same commit** of this configuration repo. Migrate the three databases together so the
OpenMRS ↔ OpenELIS ↔ Odoo sync markers stay consistent.

**1. Dump on the source** (PowerShell on Windows; do not use `>` redirection in PowerShell — it
writes UTF-16 and corrupts the dump; compress inside the container and copy the file out):

```powershell
docker exec bahmni-standard-openmrsdb-1 sh -c 'export MYSQL_PWD=$MYSQL_ROOT_PASSWORD; mysqldump -uroot --single-transaction --routines --triggers --databases openmrs | gzip > /tmp/openmrs.sql.gz && ls -l /tmp/openmrs.sql.gz'
docker cp bahmni-standard-openmrsdb-1:/tmp/openmrs.sql.gz .
docker exec bahmni-standard-openelisdb-1 sh -c 'pg_dump -U clinlims -Fc clinlims > /tmp/clinlims.dump && ls -l /tmp/clinlims.dump'
docker cp bahmni-standard-openelisdb-1:/tmp/clinlims.dump .
docker exec bahmni-standard-odoodb-1 sh -c 'pg_dump -U odoo -Fc odoo > /tmp/odoo.dump && ls -l /tmp/odoo.dump'
docker cp bahmni-standard-odoodb-1:/tmp/odoo.dump .
dir
```

Check that each size shown by `ls -l` matches `dir` exactly (an uncompressed `docker cp` of the
OpenMRS dump was once silently truncated). Then `scp` the three files to the target.

**2. Restore on the target** (take a VM snapshot first):

```bash
cd ~/bahmni-docker/bahmni-standard
docker compose stop openmrs openelis odoo odoo-connect

docker cp ~/migracio/openmrs.sql.gz bahmni-standard-openmrsdb-1:/tmp/
docker exec bahmni-standard-openmrsdb-1 sh -c 'export MYSQL_PWD=$MYSQL_ROOT_PASSWORD; mysql -uroot -e "DROP DATABASE openmrs;" && gunzip -c /tmp/openmrs.sql.gz | mysql -uroot'

docker cp ~/migracio/clinlims.dump bahmni-standard-openelisdb-1:/tmp/
docker exec bahmni-standard-openelisdb-1 sh -c 'dropdb -U clinlims clinlims && createdb -U clinlims clinlims && pg_restore -U clinlims -d clinlims /tmp/clinlims.dump'

docker cp ~/migracio/odoo.dump bahmni-standard-odoodb-1:/tmp/
docker exec bahmni-standard-odoodb-1 sh -c 'dropdb -U odoo odoo && createdb -U odoo odoo && pg_restore -U odoo -d odoo /tmp/odoo.dump'

docker compose start openelis odoo odoo-connect openmrs
```

**3. After the restore**
- If Odoo was ever started with the image's default command, re-apply
  `configuration/odoo/sjd-simplify-pharmacy.sql` and `sjd-simplify-pharmacy-inapp.sql`
  (`docker exec -i bahmni-standard-odoodb-1 psql -U odoo -d odoo < file.sql`), then
  `docker compose restart odoo`.
- If patient search returns nothing: OpenMRS admin → *Maintenance → Search Index → Rebuild*.
- Not included: patient document uploads and Odoo filestore (separate Docker volumes).
- Delete the dump files on both sides and in the containers' `/tmp` afterwards — they contain
  patient data.

## 📊 Disk Usage Estimate

| Component | Estimated Size |
|---|---|
| Docker Desktop (engine) | ~2 GB |
| Bahmni Docker images | ~8-10 GB |
| Database volumes (empty) | ~2 GB |
| Database volumes (with data) | ~3-5 GB |
| **Total** | **~15-19 GB** |
