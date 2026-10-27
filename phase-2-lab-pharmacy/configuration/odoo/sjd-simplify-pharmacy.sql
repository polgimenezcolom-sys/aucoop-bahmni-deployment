-- =====================================================================
-- SJD (Phase 2): simplify Odoo 16 for the pharmacy operator
-- ---------------------------------------------------------------------
-- Goal: the `pharmacy` user sees ONLY the 2 apps of the dispensing loop:
--   1. Sales      -> Quotations = prescriptions arriving from Bahmni (emrsync)
--   2. Inventory  -> Deliveries (dispense; stock decrements) + Products (stock)
-- `admin` keeps the full product (menus restricted to the Settings group).
--
-- Mechanism: Odoo menus are visible if the user belongs to ANY group on the
-- menu (OR logic); menus with no groups are visible to everyone. So:
--   a) clutter menus with no groups  -> add base.group_system (admin-only)
--   b) menus granted to Internal User (Dashboards, Discuss) -> remove that grant
--   c) strip leftover technical groups (Multi Currencies, Technical Features)
--      from the pharmacy user (also hides Link Tracker)
-- Idempotent; re-run safe. Revert = delete the added rel rows / re-add groups.
-- After running: docker restart bahmni-standard-odoo-1  (menu cache).
--
-- Apply:  docker exec -i bahmni-standard-odoodb-1 \
--           psql -U odoo -d odoo < sjd-simplify-pharmacy.sql
-- =====================================================================

-- a) admin-only for clutter menus: Dashboards(1), Apps(5), Tests(19),
--    Dashboards-2(112), Reports(218), Bahmni(304), Discuss(82)
WITH adm AS (select res_id as gid from ir_model_data where module='base' and name='group_system')
INSERT INTO ir_ui_menu_group_rel (menu_id, gid)
SELECT m.id, adm.gid FROM adm, ir_ui_menu m
WHERE m.parent_id IS NULL
  AND m.id NOT IN (select menu_id from ir_ui_menu_group_rel r, adm where r.gid=adm.gid)
  AND (m.id IN (1,5,19,82,112,218,304));

-- b) remove the Internal-User grant that kept Dashboards/Discuss visible
DELETE FROM ir_ui_menu_group_rel r
USING ir_model_data d
WHERE d.module='base' AND d.name='group_user' AND r.gid=d.res_id AND r.menu_id IN (1,82);

-- c) strip technical leftovers from the pharmacy login
DELETE FROM res_groups_users_rel
WHERE uid=(select id from res_users where login='pharmacy')
  AND gid IN (select id from res_groups where name->>'en_US' in ('Multi Currencies','Technical Features'));

-- d) menus useless at SJD for ALL users (chat/meetings, app store, dev tests):
--    group-hiding was not enough for Discuss/Apps (still rendered), so they are
--    deactivated outright. Reversible: UPDATE ir_ui_menu SET active=true ...
--    Admin management continues via the Settings menu.
UPDATE ir_ui_menu SET active=false
WHERE id IN (select res_id from ir_model_data where model='ir.ui.menu' and (module,name) in
             (('mail','menu_root_discuss'),('base','menu_management'),('base','menu_tests')))
   OR id IN (82, 5, 19);
