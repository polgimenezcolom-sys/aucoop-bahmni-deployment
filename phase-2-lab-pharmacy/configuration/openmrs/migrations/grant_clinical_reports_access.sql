-- ============================================================================
-- PHASE 2 REPORTS: WIRE THE CLINICAL (DOCTOR) REPORT TIER
-- Location: St. John of God Hospital (SJD), Sierra Leone
--
-- WHY THIS EXISTS:
-- Phase 1's initialize_board_role.sql set up the Board tier ('app:reports:board')
-- and the base tile privilege ('app:reports:access'), but never actually created
-- 'app:reports:standard' nor granted the clinical tier to the Doctor role. As a
-- result, doctors could not open the Reports tile (it was gated on :board) and saw
-- none of the clinical reports. This changeset completes the two-tier model so that:
--
--   Doctor  -> app:reports:access  (open the Reports tile)
--           -> app:reports:standard (see the clinical reports: Lab Order & Result
--                                    Log, Drug Order / Prescription Log)
--   Board   -> app:reports:access + app:reports:board  (unchanged, set in Phase 1)
--
-- The Reports tile privilege in home/extension.json is 'app:reports:access', shared
-- by both tiers. Per-report requiredPrivilege in reports.json does the segregation.
--
-- Kept as a SEPARATE file/changeset (not an edit to initialize_board_role.sql) so the
-- already-executed Phase 1 changeset keeps its Liquibase checksum.
--
-- To extend the clinical tier to other point-of-care roles later (e.g. lab techs,
-- pharmacists), copy the two Doctor grants below and swap the role name.
-- ============================================================================

-- 1. Ensure the clinical-tier privilege exists (idempotent)
INSERT INTO privilege (privilege, description, uuid)
SELECT 'app:reports:standard', 'Access to standard clinical reports', UUID()
FROM (SELECT 1) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM privilege WHERE privilege = 'app:reports:standard');

-- 2. Ensure the base tile privilege exists (created in Phase 1; guarded here for safety)
INSERT INTO privilege (privilege, description, uuid)
SELECT 'app:reports:access', 'Access to open the Reports App tile', UUID()
FROM (SELECT 1) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM privilege WHERE privilege = 'app:reports:access');

-- 3. Grant the Doctor role access to the Reports tile
INSERT INTO role_privilege (role, privilege)
SELECT 'Doctor', 'app:reports:access'
FROM (SELECT 1) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM role_privilege WHERE role = 'Doctor' AND privilege = 'app:reports:access');

-- 4. Grant the Doctor role the clinical report tier
INSERT INTO role_privilege (role, privilege)
SELECT 'Doctor', 'app:reports:standard'
FROM (SELECT 1) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM role_privilege WHERE role = 'Doctor' AND privilege = 'app:reports:standard');
