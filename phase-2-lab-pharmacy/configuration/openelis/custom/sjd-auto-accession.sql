-- =====================================================================
-- SJD (Phase 2): auto-assign OpenELIS accession numbers
-- ---------------------------------------------------------------------
-- Problem: the Bahmni -> OpenELIS order sync creates samples with an EMPTY
-- accession_number. OpenELIS keys result-entry off the accession, so an
-- un-numbered sample is invisible in "Results -> By Patient" ("No appropriate
-- tests were found"), even though the test synced correctly.
--
-- Fix: a BEFORE INSERT trigger that numbers any sample arriving without an
-- accession. Matches exactly what worked when done by hand (results still flow
-- back to Bahmni). Idempotent; safe to re-run.
--
-- Apply on a fresh install:
--   docker exec -i bahmni-standard-openelisdb-1 \
--     psql -U clinlims -d clinlims < sjd-auto-accession.sql
--
-- NOTE: kept OUT of liquibase.xml on purpose — the OpenELIS image ships
-- Liquibase 1.9.5, which mishandles plpgsql dollar-quoting and would abort the
-- migration (crash-loop). Run this SQL directly instead.
-- =====================================================================

CREATE SEQUENCE IF NOT EXISTS sjd_accession_seq START WITH 200000000100 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION sjd_assign_accession() RETURNS trigger AS $$
BEGIN
  IF NEW.accession_number IS NULL OR btrim(NEW.accession_number) = '' THEN
    NEW.accession_number := nextval('sjd_accession_seq')::text;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS sjd_assign_accession_trg ON sample;
CREATE TRIGGER sjd_assign_accession_trg
  BEFORE INSERT ON sample
  FOR EACH ROW EXECUTE PROCEDURE sjd_assign_accession();

-- backfill any existing accession-less samples
UPDATE sample SET accession_number = nextval('sjd_accession_seq')::text
  WHERE accession_number IS NULL OR btrim(accession_number) = '';
