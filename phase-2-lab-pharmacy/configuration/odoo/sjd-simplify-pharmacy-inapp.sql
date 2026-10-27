-- =====================================================================
-- SJD (Phase 2): in-app simplification of the Odoo pharmacy screens
-- ---------------------------------------------------------------------
-- Runs ON TOP of sjd-simplify-pharmacy.sql (app-level trim). Goal (Pol,
-- 2026-07-23): the `pharmacy` operator does exactly TWO things, nothing
-- else on screen —
--   A. PETITIONS  : the prescriptions Bahmni pushes in arrive as draft
--                   sale orders. Open one, press ONE button ("Dispense")
--                   -> stock goes down. No prices, taxes, invoices,
--                   balances, chatter — none of it.
--   B. MEDICINE STOCK : see how much of each medicine is left, and when
--                   new stock arrives, open the medicine and type the new
--                   count ("Update Quantity" on hand).
--
-- Billing/invoicing is DELIBERATELY OFF for this phase (dispensing only);
-- it can be switched back on later (see section 8). This keeps the whole
-- accounting surface out of the operator's way.
--
-- Design constraints (unchanged): data/config only, NO addon/source edits,
-- idempotent + re-runnable, upgrade-safe. All SJD-created records carry an
-- ir_model_data xmlid under module 'sjd' so re-runs are guarded and revert
-- is findable. View archs are refreshed on every run (INSERT-if-missing +
-- UPDATE arch) so editing this file and re-running takes effect.
--
-- IMPORTANT: the Odoo image's default command re-imports all module data
-- on boot (`-u all`) and would REVERT everything here. The bahmni-docker
-- compose `odoo` service is pinned to `command: ["odoo","-d","odoo"]` so it
-- does not. After a real image upgrade: boot once with the image's original
-- `-u all -i ...` command, then re-apply BOTH sjd SQL files.
--
-- Apply:  docker exec -i bahmni-standard-odoodb-1 \
--           psql -U odoo -d odoo < sjd-simplify-pharmacy-inapp.sql
--         docker restart bahmni-standard-odoo-1     # view/menu cache
-- =====================================================================

-- =====================================================================
-- 1) PETITIONS list — what arrives from Bahmni
-- =====================================================================

-- 1.1 Demo quotations (REF0001..) — fresh-install noise, if any.
DELETE FROM sale_order WHERE name ~ '^REF\d+$' AND state IN ('draft','sent','cancel');

-- 1.2 The Quotations action (sale.action_quotations_with_onboarding) is used
--     by the Bahmni pharmacy hub deep link AND Sales > Orders. Open it on the
--     "Quotations" (draft/sent) filter so synced prescriptions show at once
--     (the stock default "Today Quotations" hid anything synced earlier).
UPDATE ir_act_window
SET context = '{''search_default_draft'': 1}'
WHERE id = (SELECT res_id FROM ir_model_data
            WHERE module='sale' AND name='action_quotations_with_onboarding');

-- 1.3 Pharmacy lands on that list at login (Discuss, the stock default, is
--     deactivated app-wide by sjd-simplify-pharmacy.sql).
UPDATE res_users
SET action_id = (SELECT res_id FROM ir_model_data
                 WHERE module='sale' AND name='action_quotations_with_onboarding')
WHERE login='pharmacy';

-- 1.4 Pharmacy must SEE the synced orders: Bahmni's `emrsync` user is the
--     salesperson on every order and the "Own Documents Only" record rule
--     hides other people's. Grant Sales/"User: All Documents".
INSERT INTO res_groups_users_rel (gid, uid)
SELECT d.res_id, u.id
FROM ir_model_data d, res_users u
WHERE d.module='sales_team' AND d.name='group_sale_salesman_all_leads'
  AND u.login='pharmacy'
  AND NOT EXISTS (SELECT 1 FROM res_groups_users_rel r
                  WHERE r.gid=d.res_id AND r.uid=u.id);

-- 1.5 Single ordering path: pharmacy cannot CREATE sale orders (Bahmni is the
--     only source, like the lab). Revoke create on the salesman base ACL;
--     `emrsync` is Sales/Administrator and keeps create.
UPDATE ir_model_access SET perm_create = false
WHERE model_id = (SELECT id FROM ir_model WHERE model='sale.order')
  AND group_id = (SELECT res_id FROM ir_model_data
                  WHERE module='sales_team' AND name='group_sale_salesman');

-- =====================================================================
-- 2) The "SJD Pharmacy" group — scopes the view trims to the operator only
--    (admin is NOT a member, so admin keeps the full stock screens).
-- =====================================================================
WITH ins AS (
  INSERT INTO res_groups (name, share)
  SELECT jsonb_build_object('en_US','SJD Pharmacy'), false
  WHERE NOT EXISTS (SELECT 1 FROM ir_model_data
                    WHERE module='sjd' AND name='group_sjd_pharmacy')
  RETURNING id
)
INSERT INTO ir_model_data (module, name, model, res_id, noupdate)
SELECT 'sjd', 'group_sjd_pharmacy', 'res.groups', id, true FROM ins;

INSERT INTO res_groups_users_rel (gid, uid)
SELECT d.res_id, u.id
FROM ir_model_data d, res_users u
WHERE d.module='sjd' AND d.name='group_sjd_pharmacy' AND u.login='pharmacy'
  AND NOT EXISTS (SELECT 1 FROM res_groups_users_rel r
                  WHERE r.gid=d.res_id AND r.uid=u.id);

-- =====================================================================
-- 3) Make the "Dispense" (Confirm) button actually work for a non-admin.
--    bahmni_sale.action_confirm -> validate_delivery() reads a config
--    parameter WITHOUT sudo (sale_order.py: env.ref('bahmni_sale.
--    validate_delivery_when_order_confirmed').value), so a plain user hits
--    an AccessError. No source edits allowed -> grant READ on
--    ir.config_parameter, fenced by a record rule to the 5 harmless
--    bahmni_sale workflow keys (nothing secret becomes readable).
-- =====================================================================
WITH ins AS (
  INSERT INTO ir_model_access (name, model_id, group_id, perm_read, perm_write, perm_create, perm_unlink, active)
  SELECT 'sjd.pharmacy.icp.read',
         (SELECT id FROM ir_model WHERE model='ir.config_parameter'),
         (SELECT res_id FROM ir_model_data WHERE module='sjd' AND name='group_sjd_pharmacy'),
         true, false, false, false, true
  WHERE NOT EXISTS (SELECT 1 FROM ir_model_data
                    WHERE module='sjd' AND name='access_pharmacy_icp_read')
  RETURNING id
)
INSERT INTO ir_model_data (module, name, model, res_id, noupdate)
SELECT 'sjd', 'access_pharmacy_icp_read', 'ir.model.access', id, true FROM ins;

WITH ins AS (
  INSERT INTO ir_rule (name, model_id, domain_force, active, perm_read, perm_write, perm_create, perm_unlink, global)
  SELECT 'SJD Pharmacy: bahmni_sale workflow parameters only',
         (SELECT id FROM ir_model WHERE model='ir.config_parameter'),
         '[(''key'',''in'',[''validate_delivery_when_order_confirmed'',''allow_negative_stock'',''sale_price_basedon_cost_price_markup'',''auto_register_invoice_payment_for_dispensed'',''auto_create_customer_address_levels''])]',
         true, true, false, false, false, false
  WHERE NOT EXISTS (SELECT 1 FROM ir_model_data
                    WHERE module='sjd' AND name='rule_pharmacy_icp_keys')
  RETURNING id
),
md AS (
  INSERT INTO ir_model_data (module, name, model, res_id, noupdate)
  SELECT 'sjd', 'rule_pharmacy_icp_keys', 'ir.rule', id, true FROM ins
  RETURNING res_id
)
INSERT INTO rule_group_rel (rule_group_id, group_id)
SELECT md.res_id, (SELECT res_id FROM ir_model_data
                   WHERE module='sjd' AND name='group_sjd_pharmacy')
FROM md;

-- =====================================================================
-- 4) No customer email crash on dispense. Confirm tried to email the patient
--    a delivery reminder (group "Send an automatic reminder email to confirm
--    delivery", inherited from the template user) -> "configure the sender's
--    email address" (SJD has no SMTP). Strip that group; give the operator a
--    placeholder sender so any residual mail path queues instead of raising.
-- =====================================================================
DELETE FROM res_groups_users_rel
WHERE uid=(SELECT id FROM res_users WHERE login='pharmacy')
  AND gid IN (SELECT id FROM res_groups
              WHERE name->>'en_US'='Send an automatic reminder email to confirm delivery');

UPDATE res_partner SET email='pharmacy@sjd-lunsar.local'
WHERE id=(SELECT partner_id FROM res_users WHERE login='pharmacy')
  AND (email IS NULL OR email='');

-- =====================================================================
-- 5) MEDICINE STOCK — let pharmacy top up stock the simplest way:
--    "Update Quantity" on the medicine (type the new on-hand count).
--    Applying an inventory count is HARD-gated to Inventory/Administrator in
--    stock code (stock_quant._apply_inventory: user_has_groups(
--    'stock.group_stock_manager') -> UserError otherwise), so grant it.
--    This is a single-site pharmacy Odoo (admin = IT); the only side effect
--    is extra Inventory menus, which section 9 locks away.
-- =====================================================================
INSERT INTO res_groups_users_rel (gid, uid)
SELECT d.res_id, u.id
FROM ir_model_data d, res_users u
WHERE d.module='stock' AND d.name='group_stock_manager' AND u.login='pharmacy'
  AND NOT EXISTS (SELECT 1 FROM res_groups_users_rel r
                  WHERE r.gid=d.res_id AND r.uid=u.id);

-- =====================================================================
-- 6) Turn OFF auto-invoicing for this phase (dispensing only). With this
--    False, action_confirm does the delivery (stock out) but creates NO
--    invoice -> pharmacy needs no accounting rights and the billing surface
--    disappears. Re-enable later by setting value='True' + re-granting the
--    Billing group + un-hiding the Invoicing menu (section 9).
--    NB1: stored in ir_config_parameter; the pinned odoo command (no -u all)
--    means a normal boot won't reset it.
--    NB2: bahmni_sale tests this with bool(get_param(...)) — and in Python
--    bool('False') is TRUE (any non-empty string is), so the value must be
--    EMPTY to disable it. Re-enable later with value='True' (or any non-empty).
--    NB3: get_param is ormcache'd; changing it by SQL needs an odoo restart
--    to take effect on the running process.
-- =====================================================================
UPDATE ir_config_parameter SET value=''
WHERE key='bahmni_sale.is_invoice_automated';

-- pharmacy no longer needs Billing (was granted only to survive auto-invoice)
DELETE FROM res_groups_users_rel
WHERE uid=(SELECT id FROM res_users WHERE login='pharmacy')
  AND gid=(SELECT res_id FROM ir_model_data
           WHERE module='account' AND name='group_account_invoice');

-- =====================================================================
-- 7) PETITIONS list view (pharmacy-only): no NEW/import; drop the
--    accounting/CRM columns. Extends sale.view_quotation_tree at priority 99
--    (after the bahmni_sale extension that ADDS these fields). Arch refreshed
--    on every run.
-- =====================================================================
WITH parent AS (SELECT res_id vid FROM ir_model_data
                WHERE module='sale' AND name='view_quotation_tree'),
ins AS (
  INSERT INTO ir_ui_view (name, model, type, mode, inherit_id, priority,
                          active, arch_db, arch_updated, customize_show)
  SELECT 'sjd.pharmacy.quotation.tree.trim', 'sale.order', 'tree', 'extension',
         parent.vid, 99, true, jsonb_build_object('en_US','<data/>'), false, false
  FROM parent
  WHERE NOT EXISTS (SELECT 1 FROM ir_model_data
                    WHERE module='sjd' AND name='view_pharmacy_quotation_tree_trim')
  RETURNING id
),
md AS (
  INSERT INTO ir_model_data (module, name, model, res_id, noupdate)
  SELECT 'sjd', 'view_pharmacy_quotation_tree_trim', 'ir.ui.view', id, true FROM ins
  RETURNING res_id
)
INSERT INTO ir_ui_view_group_rel (view_id, group_id)
SELECT md.res_id, (SELECT res_id FROM ir_model_data
                   WHERE module='sjd' AND name='group_sjd_pharmacy')
FROM md;

UPDATE ir_ui_view SET arch_db = jsonb_build_object('en_US',
'<data>
  <xpath expr="//tree" position="attributes">
    <attribute name="create">false</attribute>
    <attribute name="import">false</attribute>
  </xpath>
  <xpath expr="//field[@name=''user_id'']" position="replace"/>
  <xpath expr="//field[@name=''activity_ids'']" position="replace"/>
  <xpath expr="//field[@name=''partner_village'']" position="replace"/>
  <xpath expr="//field[@name=''total_outstanding_balance'']" position="replace"/>
  <xpath expr="//field[@name=''provider_name'']" position="replace"/>
  <xpath expr="//field[@name=''disc_acc_id'']" position="replace"/>
  <xpath expr="//field[@name=''care_setting'']" position="replace"/>
  <xpath expr="//field[@name=''amount_untaxed'']" position="replace"/>
  <xpath expr="//field[@name=''amount_tax'']" position="replace"/>
  <xpath expr="//field[@name=''amount_total'']" position="replace"/>
  <xpath expr="//field[@name=''shop_id'']" position="replace"/>
</data>')
WHERE id = (SELECT res_id FROM ir_model_data
            WHERE module='sjd' AND name='view_pharmacy_quotation_tree_trim');

-- =====================================================================
-- 8) PETITION form view (pharmacy-only): the big declutter. Keep the patient,
--    the medicines + quantities, and ONE button renamed "Dispense". Hide
--    prices, taxes, totals, outstanding balances, pricelist/payment/shop,
--    discount, the Optional Products + Other Info tabs, the invoice/preview
--    smart buttons, and the whole chatter panel. Extends sale.view_order_form
--    at priority 99; arch refreshed on every run.
-- =====================================================================
WITH parent AS (SELECT res_id vid FROM ir_model_data
                WHERE module='sale' AND name='view_order_form'),
ins AS (
  INSERT INTO ir_ui_view (name, model, type, mode, inherit_id, priority,
                          active, arch_db, arch_updated, customize_show)
  SELECT 'sjd.pharmacy.order.form.simplify', 'sale.order', 'form', 'extension',
         parent.vid, 99, true, jsonb_build_object('en_US','<data/>'), false, false
  FROM parent
  WHERE NOT EXISTS (SELECT 1 FROM ir_model_data
                    WHERE module='sjd' AND name='view_pharmacy_order_form_nocreate')
  RETURNING id
),
md AS (
  INSERT INTO ir_model_data (module, name, model, res_id, noupdate)
  SELECT 'sjd', 'view_pharmacy_order_form_nocreate', 'ir.ui.view', id, true FROM ins
  RETURNING res_id
)
INSERT INTO ir_ui_view_group_rel (view_id, group_id)
SELECT md.res_id, (SELECT res_id FROM ir_model_data
                   WHERE module='sjd' AND name='group_sjd_pharmacy')
FROM md;

UPDATE ir_ui_view SET arch_db = jsonb_build_object('en_US',
'<data>
  <!-- no NEW button (create also blocked at the ACL) -->
  <xpath expr="//form" position="attributes">
    <attribute name="create">false</attribute>
  </xpath>
  <!-- plain-language status banner (answers "is this dispensed yet?") -->
  <xpath expr="//sheet" position="before">
    <div class="alert alert-warning text-center" role="alert" style="margin:0;font-size:1.05rem" attrs="{''invisible'':[(''state'',''not in'',[''draft'',''sent''])]}">
      &#9203; <strong>Not dispensed yet.</strong> Press the green <strong>Dispense</strong> button (top-left) to give this medicine to the patient and reduce the stock.
    </div>
    <div class="alert alert-success text-center" role="alert" style="margin:0;font-size:1.05rem" attrs="{''invisible'':[(''state'',''in'',[''draft'',''sent'',''cancel''])]}">
      &#10004; <strong>Dispensed.</strong> This medicine has already been given to the patient and the stock was reduced. Nothing more to do.
    </div>
  </xpath>
  <!-- header: hide every button except Confirm; rename Confirm -> Dispense -->
  <xpath expr="//button[@id=''create_invoice'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@id=''create_invoice_percentage'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''payment_action_capture'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''payment_action_void'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''action_quotation_send''][@class]" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''action_quotation_send''][not(@class)]" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''action_cancel'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''action_draft'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@id=''action_confirm'']" position="attributes"><attribute name="string">Dispense</attribute></xpath>
  <xpath expr="//button[@name=''action_confirm''][not(@id)]" position="attributes"><attribute name="string">Dispense</attribute><attribute name="class">btn-primary</attribute></xpath>
  <!-- smart buttons: keep Delivery, hide Invoices + Customer Preview -->
  <xpath expr="//button[@name=''action_view_invoice'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//button[@name=''action_preview_sale_order'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <!-- patient block: hide the CRM/registration extras -->
  <xpath expr="//field[@name=''partner_village'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//field[@name=''care_setting'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//field[@name=''provider_name'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <!-- order details (pricelist / payment terms / shop / validity): all gone -->
  <xpath expr="//group[@name=''order_details'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <!-- money footer + terms (subtotal, tax, discount, totals, balances): gone -->
  <xpath expr="//group[@name=''note_group'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <!-- order lines: keep Description / Quantity / Delivered / UoM; hide money + batch -->
  <xpath expr="//field[@name=''order_line'']/tree/field[@name=''price_unit'']" position="replace"/>
  <xpath expr="//field[@name=''order_line'']/tree/field[@name=''tax_id'']" position="replace"/>
  <xpath expr="//field[@name=''order_line'']/tree/field[@name=''price_subtotal'']" position="replace"/>
  <xpath expr="//field[@name=''order_line'']/tree/field[@name=''qty_invoiced'']" position="replace"/>
  <xpath expr="//field[@name=''order_line'']/tree/field[@name=''lot_id'']" position="replace"/>
  <xpath expr="//field[@name=''order_line'']/tree/field[@name=''expiry_date'']" position="replace"/>
  <!-- notebook: drop the two extra pages -->
  <xpath expr="//page[@name=''optional_products'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <xpath expr="//page[@name=''other_information'']" position="attributes"><attribute name="invisible">1</attribute></xpath>
  <!-- chatter / messaging panel -->
  <xpath expr="//div[hasclass(''oe_chatter'')]" position="attributes"><attribute name="invisible">1</attribute></xpath>
</data>')
WHERE id = (SELECT res_id FROM ir_model_data
            WHERE module='sjd' AND name='view_pharmacy_order_form_nocreate');

-- =====================================================================
-- 9) MENUS — strip to the two screens. Helper: lock a menu to base.
--    group_system (System) only, so pharmacy (no System) loses it while
--    admin keeps it. Applied to the clutter menus below.
--    Revert = restore each menu's original group grants.
-- =====================================================================
-- 9.1 remove all group grants from the clutter menus
DELETE FROM ir_ui_menu_group_rel r
USING ir_model_data d
WHERE d.model='ir.ui.menu' AND d.res_id=r.menu_id
  AND (d.module,d.name) IN (
    -- Sales: keep only Orders > Quotations(Petitions)
    ('sale','menu_sale_order'),                 -- Sales > Orders (confirmed)
    ('sale','res_partner_menu'),                -- Sales > Customers
    ('sale','menu_sale_invoicing'),             -- Sales > To Invoice
    ('sale','product_menu_catalog'),            -- Sales > Products
    -- Inventory: keep only Products (medicine stock)
    ('stock','stock_picking_type_menu'),        -- Inventory > Overview (dashboard)
    ('stock','menu_stock_warehouse_mgmt'),      -- Inventory > Operations
    ('stock','menu_stock_config_settings'),     -- Inventory > Configuration
    ('stock','menu_warehouse_report'),          -- Inventory > Reporting
    ('stock','menu_action_production_lot_form'),-- Inventory > Medicine stock > Lots/Serial
    -- Invoicing app root (billing off this phase)
    ('account','menu_finance')
  );

-- 9.2 grant each of them to System only
INSERT INTO ir_ui_menu_group_rel (menu_id, gid)
SELECT d.res_id, (SELECT res_id FROM ir_model_data WHERE module='base' AND name='group_system')
FROM ir_model_data d
WHERE d.model='ir.ui.menu'
  AND (d.module,d.name) IN (
    ('sale','menu_sale_order'), ('sale','res_partner_menu'),
    ('sale','menu_sale_invoicing'), ('sale','product_menu_catalog'),
    ('stock','stock_picking_type_menu'), ('stock','menu_stock_warehouse_mgmt'),
    ('stock','menu_stock_config_settings'), ('stock','menu_warehouse_report'),
    ('stock','menu_action_production_lot_form'),
    ('account','menu_finance'))
  AND NOT EXISTS (SELECT 1 FROM ir_ui_menu_group_rel r
                  WHERE r.menu_id=d.res_id
                    AND r.gid=(SELECT res_id FROM ir_model_data WHERE module='base' AND name='group_system'));

-- 9.3 plain-language labels (this is a pharmacy-only Odoo, so global rename
--     is fine and clearer for everyone). jsonb_set keeps other locales.
UPDATE ir_ui_menu SET name = jsonb_set(coalesce(name,'{}'::jsonb), '{en_US}', '"Petitions to dispense"')
WHERE id = (SELECT res_id FROM ir_model_data WHERE module='sale' AND name='menu_sale_quotations');

UPDATE ir_ui_menu SET name = jsonb_set(coalesce(name,'{}'::jsonb), '{en_US}', '"Medicine stock"')
WHERE id = (SELECT res_id FROM ir_model_data WHERE module='stock' AND name='menu_stock_inventory_control');

UPDATE ir_ui_menu SET name = jsonb_set(coalesce(name,'{}'::jsonb), '{en_US}', '"Medicines"')
WHERE id = (SELECT res_id FROM ir_model_data WHERE module='stock' AND name='menu_product_variant_config_stock');

-- 11) "Update Quantity" screen (stock.quant inventory) — trim to the
--     essentials: Location, Product, On Hand, Counted (+ Apply). Hide the
--     Difference / Scheduled Date / User columns. Scoped to SJD Pharmacy.
-- =====================================================================
WITH parent AS (SELECT res_id vid FROM ir_model_data
                WHERE module='stock' AND name='view_stock_quant_tree_inventory_editable'),
ins AS (
  INSERT INTO ir_ui_view (name, model, type, mode, inherit_id, priority,
                          active, arch_db, arch_updated, customize_show)
  SELECT 'sjd.pharmacy.quant.inventory.trim', 'stock.quant', 'tree', 'extension',
         parent.vid, 100, true, jsonb_build_object('en_US','<data/>'), false, false
  FROM parent
  WHERE NOT EXISTS (SELECT 1 FROM ir_model_data
                    WHERE module='sjd' AND name='view_pharmacy_quant_inventory_trim')
  RETURNING id
),
md AS (
  INSERT INTO ir_model_data (module, name, model, res_id, noupdate)
  SELECT 'sjd', 'view_pharmacy_quant_inventory_trim', 'ir.ui.view', id, true FROM ins
  RETURNING res_id
)
INSERT INTO ir_ui_view_group_rel (view_id, group_id)
SELECT md.res_id, (SELECT res_id FROM ir_model_data
                   WHERE module='sjd' AND name='group_sjd_pharmacy')
FROM md;

UPDATE ir_ui_view SET arch_db = jsonb_build_object('en_US',
'<data>
  <xpath expr="//field[@name=''inventory_diff_quantity'']" position="replace"/>
  <xpath expr="//field[@name=''inventory_date'']" position="replace"/>
  <xpath expr="//field[@name=''user_id'']" position="replace"/>
</data>')
WHERE id = (SELECT res_id FROM ir_model_data
            WHERE module='sjd' AND name='view_pharmacy_quant_inventory_trim');
