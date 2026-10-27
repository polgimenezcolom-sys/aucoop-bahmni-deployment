-- =====================================================================
-- SJD (Phase 2): crash-proof the Bahmni -> OpenELIS lab-order sync
-- ---------------------------------------------------------------------
-- Root cause of the sync crash: the order processor
--   org.bahmni.feed.openelis.feed.event.GroupBySampleTypeFeedProcessor
-- groups ordered tests by sample type, reading it from OpenELIS's own
-- `sampletype_test` table (TypeOfSampleTestDAO). A test with NO row there
-- yields no sample type -> NullPointerException -> the order is left half-
-- created with no accession, invisible for result entry. OpenELIS ships the
-- full CIEL catalog with ~94 tests unmapped, so any of them crashes if ordered.
--
-- Fix (safety net, foolproof): give EVERY test a sample type. Then no order
-- can ever crash, regardless of what a doctor picks -- critical for a hospital
-- with no on-site IT. The ~600 unused tests are unaffected in practice (they
-- are curated out of the orderable menu and never processed).
--
-- Idempotent + re-runnable. Apply on a fresh install / after a major OpenELIS
-- upgrade that re-seeds the test catalog:
--   docker exec -i bahmni-standard-openelisdb-1 \
--     psql -U clinlims -d clinlims < sjd-crashproof-sampletypes.sql
--
-- To UNDO (revert to stock): delete the rows this added, e.g. by tagging them
-- -- here we simply rely on re-running being harmless; a full revert would drop
-- sampletype_test rows whose sample_type is the default for tests you don't use.
-- =====================================================================

INSERT INTO sampletype_test (id, sample_type_id, test_id, is_panel)
SELECT (select coalesce(max(id),0) from sampletype_test) + row_number() over (order by t.id),
       (select id from type_of_sample where description ilike 'blood specimen' order by id limit 1),
       t.id, false
FROM test t
WHERE NOT EXISTS (select 1 from sampletype_test s where s.test_id = t.id);
