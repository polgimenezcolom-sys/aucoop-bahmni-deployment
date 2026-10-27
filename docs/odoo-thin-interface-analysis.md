# Deep analysis — a simplified interface layer over Odoo for the SJD pharmacy

**Hospital San Juan de Dios, Lunsar · Bahmni deployment · Phase 2 (Lab & Pharmacy)**
Author: engineering notes for the TFM. Date: 2026-07-24.

> **Question analysed.** Is it feasible and wise to build a small, easy-to-use interface *above*
> Odoo that (a) shows, in a simple way, what Odoo holds, and (b) lets low-IT staff run the few
> tasks they need — while **Odoo remains the single source of truth** and the interface can be
> **removed later**, once staff graduate to Odoo itself? And critically: does it create ongoing
> problems on Odoo/Bahmni upgrades, and a maintenance dependency on us?

---

## 1. Executive summary (the verdict first)

**Yes — it is feasible, low-risk, and it is the architecturally correct way to deliver a simple
experience without creating lock-in.** The pattern is a *thin presentation layer over a stable API*:
the interface stores no data and encodes no business logic; it only **reads from** and **issues
standard commands to** Odoo. Odoo stays the system of record for stock (and, later, accounting/HR).

The feasibility is not theoretical for this deployment: **every operation such an interface needs was
executed successfully against this exact Odoo instance during the Phase-2 work** — authenticate, list
pending prescriptions, dispense (stock decrements, no invoice), read stock, and top up stock. The
"hard question" (does Odoo cooperate over its API?) is already answered *yes*.

The honest caveats are two, both **bounded and survivable**:

1. There is **one genuine engineering care-point**: the browser page and Odoo's API must share an
   origin / an authenticated session (§5.2). This is standard but must be set up deliberately.
2. There is a **small, contained maintenance touch-point** on a *major* Odoo upgrade — a handful of
   API call names may need checking (§6). Because Odoo remains fully usable underneath, any breakage
   is **degraded, never down** (§7). This is the *lowest* dependency of any option that still yields a
   simple UX (§9).

Recommendation: build a **removable prototype** (§10–11), solving the auth care-point first.

---

## 2. The idea, precisely

### 2.1 What it is
A **thin client** (a.k.a. *presentation layer* / *backend-for-frontend*): a small web page that talks
to Odoo through Odoo's **external API** (JSON-RPC over HTTP — the same API Odoo's own web client uses).
It renders only what the pharmacy needs and turns two or three big buttons into standard Odoo actions.

### 2.2 What it is **not**
- **Not** a fork of Odoo, and **not** a new copy of the data. It has no database. If deleted, nothing
  is lost — Odoo still holds every record.
- **Not** a re-implementation of pharmacy logic. Confirming an order, decrementing stock, applying an
  inventory count — all of that stays *inside Odoo*. The interface only *calls* those behaviours.
- **Not** permanent. It is explicitly **training wheels**: designed to be switched off when staff are
  ready to use Odoo directly, with zero migration (the data was always in Odoo).

### 2.3 The design invariant that makes it safe
> The interface may only do things the `pharmacy` user could already do by hand in Odoo.

Because it authenticates *as the pharmacy operator*, it inherits exactly that user's permissions
(the groups/record-rules/ACLs already configured in `sjd-simplify-pharmacy*.sql`). It cannot do more
than the operator; it just makes the same actions easier. This is a strong security and safety
property — the interface adds **no new privilege surface**.

---

## 3. Why it fits SJD's constraints

| Priority (stated by the team) | How the thin layer satisfies it |
|---|---|
| **No vendor lock-in** | Odoo (open-source) stays the engine and the data owner. The layer is a disposable file. |
| **Hospital must not depend on us** | The layer is tiny, standard (HTML + vanilla JS + a documented public API), version-controlled — maintainable by *any* developer, and its failure falls back to plain Odoo. |
| **Usable now by low-IT staff** | Two-verb UX (Dispense / Add stock) with plain-language state, far simpler than even a trimmed Odoo. |
| **Scales as staff mature** | Remove the layer → they use Odoo's own (already-simplified) screens. No data move, no retraining on a *new* system. |
| **Future functionality (accounting, HR)** | Lives in Odoo, untouched and available the day the team wants it. The layer simply doesn't surface it yet. |
| **Data-only / upgrade-safe philosophy** | The layer touches no Odoo source; it only calls the public API (same philosophy as the current SQL config). |

---

## 4. Feasibility — evidence from this deployment

Every call the interface needs has already been run successfully against `bahmni-standard-odoo-1`
during Phase 2 (see the Appendix for exact payloads):

| Task the nurse sees | Odoo call already validated here | Result observed |
|---|---|---|
| Log in | `POST /web/session/authenticate` (pharmacy account) | session established |
| "Waiting to dispense" list | `sale.order` · `search_read` (state ∈ draft/sent) | returned the real synced petitions (e.g. S00002/S00008) |
| **Dispense** | `sale.order` · `action_confirm` | delivery auto-validated → **stock −56**, **no invoice** (billing off) |
| "Medicine stock" | `stock.quant` / `product.template` · `search_read` | on-hand quantities per medicine |
| **Add stock** | `stock.quant` · write `inventory_quantity` + `action_apply_inventory` | on-hand set to the new count |

So the interface would be a *thinner, friendlier skin over calls that already work*. The existing
**Pharmacy hub** (`openmrs/apps/pharmacy/index.html`) is effectively version 0 of this idea — it
already presents three big buttons; it just *deep-links into* Odoo screens instead of *rendering the
data itself*. Evolving it into a data-rendering page is an increment, not a new system.

---

## 5. Architecture

### 5.1 Components
1. **A static page** (one HTML file + inline JS/CSS), served exactly like the current hub, from the
   Bahmni config (`openmrs/apps/...`) — version-controlled in this repo.
2. **Odoo's JSON-RPC API** — unchanged, standard.
3. **The already-configured `pharmacy` Odoo user** — the identity the page acts as.

No database, no build pipeline, no long-running service to babysit.

### 5.2 The one real care-point: authentication & same-origin

A browser page may only call an API on the **same origin** (scheme + host + port) unless the server
sends permissive CORS headers. Today: Bahmni serves pages at `https://localhost/...`; Odoo answers at
`:8069` — **different origins.** Deep-links (today's hub) don't care (they're just navigation), but
*API calls* do. This is the crux to solve deliberately. Options:

| Option | How | Pros | Cons | Verdict |
|---|---|---|---|---|
| **A. Reverse-proxy Odoo under the Bahmni host** | Apache `mod_proxy`: expose Odoo at e.g. `https://localhost/odoo/` → `:8069`; serve the UI at `https://localhost/pharmacy/`. Now same-origin. | UI stays a **pure static file** (max removability, min lock-in); no Odoo module. | One-time Bahmni proxy config addition (cookie path / websocket care). | **Recommended** — keeps the layer disposable. |
| **B. Serve the UI from Odoo** | Ship it as an Odoo web asset / QWeb page / tiny module. | Same-origin "for free"; rides the Odoo session. | The UI becomes an **Odoo module** → more coupled to Odoo upgrades, slightly more lock-in. | Fallback if proxy changes are unwanted. |
| **C. Middleware proxy service** | A small Node/Python service holds credentials, exposes a minimal REST. | Full control; can hide credentials server-side. | A **new service to run, secure, and maintain** → most ops burden and lock-in. | **Avoid** for this setting. |
| **D. Credentials-in-page + enable CORS on Odoo** | Hard-code login, open CORS. | Trivial to write. | Insecure; brittle; bad practice. | **Rejected.** |

**Login flow (with Option A).** The page shows a minimal login (operator types the `pharmacy`
password once per shift), calls `authenticate` same-origin, receives the session cookie, and proceeds.
Credentials are never stored in the file. Alternatively it can piggyback an existing Odoo session so
there's a single sign-on feel. `/web/dataset/call_kw` is session-authenticated (no CSRF token needed
for authenticated web-session calls — it is the very endpoint Odoo's own JS uses).

### 5.3 Recommended architecture (summary)
**Static page (Bahmni-served) → Apache reverse-proxy → Odoo JSON-RPC, acting as the `pharmacy` user.**
Read-mostly, with exactly two write actions (dispense, apply-stock). After any write, the page
**re-fetches** from Odoo, so what the user sees is always Odoo's truth — the page never guesses.

### 5.4 The contract surface (and how stable each part is)

This is the entire "surface" that an upgrade could touch — deliberately tiny:

| Call it depends on | Layer | Stability across Odoo versions | Notes |
|---|---|---|---|
| `/web/session/authenticate`, `/web/dataset/call_kw` | transport | **Very high** (unchanged ~v8→v17) | The public contract; safest part. |
| `search_read` / `read` / `write` / `create` | ORM generic | **Very high** | Fundamental methods. |
| Fields `name`, `partner_id`, `state`, `quantity` | data model | **High** | Core, rarely renamed. |
| `sale.order.action_confirm` | core, **overridden by `bahmni_sale`** | **Medium** | Behaviour depends on the bahmni addon (see §6.2). |
| `stock.quant.inventory_quantity` + `action_apply_inventory` | stock | **Medium** | Odoo's *inventory-adjustment* API was reworked around v14→v15; a major upgrade is the main place to re-verify. |

**Risk is concentrated in exactly two calls** (dispense, apply-stock) — everything else is Odoo's most
stable machinery. That concentration is good news: it makes an upgrade check short and specific.

---

## 6. Update & upgrade risk

### 6.1 Odoo upgrades
- **Minor/patch upgrades** (same major version): transport and ORM unchanged → **effectively zero
  impact.**
- **Major upgrades** (e.g. 16 → 17): the two "medium" calls in §5.4 might change names/signatures.
  Impact is **a few lines in one file**, found via a documented checklist — not a rewrite. And because
  we **pin the Odoo image** (`ODOO_IMAGE_TAG`), the hospital never upgrades *by surprise*: an upgrade
  is a planned event where the interface is re-tested first.

### 6.2 Bahmni upgrades
- The interface talks to **Odoo, not Bahmni** → a Bahmni upgrade does **not** directly touch it.
- Bahmni upgrades affect the **Bahmni→Odoo sync** (how prescriptions arrive as sale orders) and the
  `bahmni_sale` addon that overrides `action_confirm`. If that behaviour changed, it would affect
  **plain Odoo too**, not just the interface — so this risk is **shared with the base system**, not
  added by the layer. The interface would inherit whatever the base system does.

### 6.3 Version pinning & upgrade protocol (turns "risk" into "a checklist")
1. Odoo and Bahmni images are **pinned** (already the case). No silent upgrades.
2. Any upgrade is done in a **staging copy** first.
3. Run a **15-minute smoke test** — the ~6 documented calls (Appendix): log in, list, dispense a test
   order, read stock, add stock. Green → ship. Red → the failure is localized to one of two calls.
4. Update the one file if needed; the fallback (plain Odoo) covers the gap in the meantime.

---

## 7. Maintenance & dependency analysis (the honest part)

**Does it create a dependency on us? A little — and less than any other custom option.** Breakdown:

| Failure mode | Likelihood | What the nurse experiences | Recovery |
|---|---|---|---|
| Odoo down / unreachable | rare (infra) | "Pharmacy system unavailable" message | Same as today; not caused by the layer. |
| A call name changed on a **major** upgrade | only at planned upgrades | The page shows "please use the full pharmacy system" + a link | **Fallback = plain Odoo works.** Fix = a few lines, then re-deploy the one file. |
| Auth/session expired | routine | Prompted to log in again | Built-in; expected behaviour. |
| The layer itself has a bug | one-off at build | Localized to that action | Version-controlled file; standard debugging. |

Dependency-reducing properties, by design:
- **Graceful degradation is a feature, not an afterthought**: every failure path ends in "use Odoo
  directly," so the pharmacy is *never blocked*. Odoo remaining the source of truth is what guarantees
  this.
- **Any developer can own it** — it's a single documented static file using a public API, not our
  private cleverness. It could be handed to a local IT hire or a future maintainer.
- **The maintenance cadence is event-driven, not continuous** — there is nothing to run or watch day
  to day; attention is needed only at a *deliberate* Odoo major upgrade.
- **It shrinks over time**: as staff learn Odoo, you remove features from the layer (or delete it),
  *reducing* the surface — the opposite of most software, which accretes.

Compared honestly to the alternatives, this is the **minimum viable dependency** that still buys a
genuinely simple UX.

---

## 8. Risk register

| # | Risk | Likelihood | Impact | Mitigation | Residual |
|---|---|---|---|---|---|
| R1 | CORS/same-origin not solved cleanly | Medium (setup) | High if unsolved | Reverse-proxy Odoo under Bahmni host (§5.2 A); prove in prototype first | Low |
| R2 | `action_confirm` / stock-apply API changes on major Odoo upgrade | Low–Med (only at upgrades) | Medium | Pin versions; staging smoke test; one-file fix; fallback to Odoo | Low |
| R3 | Bahmni changes the sync / `bahmni_sale` | Low | Medium (affects base too) | Shared with base system; smoke test | Low |
| R4 | Session/auth UX friction (re-login) | Medium | Low | SSO-style session reuse; clear prompts | Low |
| R5 | Maintainer knowledge concentrated in us | Medium | Medium | Document the ~6 calls + upgrade checklist; keep it standard so any dev can pick it up | Low–Med |
| R6 | Scope creep (interface grows into a mini-ERP) | Medium | Medium | Enforce the invariant (§2.3); two verbs only; new needs go to Odoo, not the layer | Low |

No risk in the register is *high-residual*; R1 is the one to retire early via a prototype.

---

## 9. Options compared

Rating: ●●● strong · ●● moderate · ● weak.

| Dimension | Raw Odoo | **Simplified Odoo (current)** | **Thin interface (this proposal)** | Custom Odoo module | Separate app + DB |
|---|---|---|---|---|---|
| Usability for low-IT staff | ● | ●● | ●●● | ●●● | ●●● |
| Avoids vendor lock-in | ●●● | ●●● | ●●● | ●● | ● |
| Low maintenance / low dependency on us | ●●● | ●●● | ●● | ●● | ● |
| Odoo/Bahmni upgrade resilience | ●●● | ●●● | ●● | ● | ●● (own stack, but data split) |
| Reversibility (remove later, no migration) | n/a | ●●● | ●●● | ●● | ● |
| Odoo stays single source of truth | ●●● | ●●● | ●●● | ●●● | ● (data risks splitting) |
| Build effort | none | done | **low–moderate** | moderate–high | high |
| Time-to-simple-UX now | — | partial | **best** | good | good |

**Reading of the matrix.** The two live contenders are **"Simplified Odoo (current)"** and **"Thin
interface."** The current approach is maximal on sustainability but capped on usability by Odoo's ERP
shape. The thin interface trades a *small* amount of upgrade-resilience/maintenance for a *large* gain
in usability — while preserving no-lock-in, reversibility, and Odoo-as-truth. The two custom-heavy
options are dominated (they cost more and lock in more). Doing nothing (raw Odoo) is dominated on
usability.

---

## 10. Scope & effort

**Prototype (proof of the crux + the two verbs):**
- Solve R1: reverse-proxy Odoo under the Bahmni host; confirm authenticated `call_kw` from a
  Bahmni-served page.
- Page 1 — *Waiting to dispense*: list (patient · medicine · qty · 🟢/🔴 stock) + a **Dispense**
  button per row; on click → `action_confirm`, re-fetch, row → ✓.
- Page 2 — *Add stock*: pick medicine, type new total, **Add** → apply inventory, show new on-hand.
- Graceful "use full Odoo" fallback everywhere.

**Production hardening (after the prototype earns its place):**
- Error/empty/loading states; session-expiry handling; audit that actions match Odoo.
- The **upgrade smoke-test checklist** written down next to the file.
- Optional: bilingual EN/FR (to match the Help Center), offline-friendly, print stock list.

The effort is dominated by R1 (a one-time proxy/auth setup) and polish — not by novel logic, since the
Odoo calls are already proven.

---

## 11. Recommendation & phased plan

1. **Keep** the current simplified Odoo + status banner + guide (already shipped) — it is the durable
   floor and the fallback.
2. **Build the prototype** (§10), *starting with R1 (auth/same-origin)*. Judge it on the real nurse
   workflow.
3. **If it earns its place**, harden it and treat it as the day-to-day pharmacy face — with Odoo one
   click away for anything beyond the two verbs.
4. **Plan its sunset**: as staff master Odoo, remove features or retire the layer entirely — no
   migration, because the data never left Odoo.

This sequences risk sensibly: nothing is bet before the one real unknown (auth) is retired, and the
hospital is never without a working pharmacy system at any step.

---

## 12. Thesis framing (why this is a contribution, not just a build)

The analysis generalises beyond SJD and is defensible academically:

- **Appropriate technology / progressive disclosure.** Off-the-shelf ERP UIs encode an
  accountant/warehouse mental model unsuitable for clinical dispensing by low-IT staff. A thin,
  *removable* task-shaped layer over the ERP's stable API reconciles *usability now* with
  *institutional ownership and sustainability* — without the lock-in of bespoke software or the
  fragility of forking the ERP.
- **Capacity building as a design goal.** The interface is engineered to be *outgrown*: it shrinks as
  competence grows, making software a scaffold for learning rather than a permanent crutch.
- **Sustainability & dependency minimisation.** By keeping the source of truth in a community-
  maintained open-source system and the custom surface to a single documented file with graceful
  degradation, the design deliberately minimises the hospital's dependence on the original developers —
  a central concern for digital-health projects in low-resource settings.

---

## Appendix — the exact API operations (validated against this instance)

All are `POST` to `/web/dataset/call_kw/<model>/<method>` (JSON-RPC), after
`POST /web/session/authenticate {db:'odoo', login:'pharmacy', password:'…'}`.

| Purpose | Model · method | Key args (as used/verified) |
|---|---|---|
| List waiting petitions | `sale.order` · `search_read` | domain `[['state','in',['draft','sent']]]`, fields `['name','partner_id']` |
| Read one petition's lines | `sale.order.line` · `search_read` | domain `[['order_id','=',id]]`, fields `['product_id','product_uom_qty','qty_delivered']` |
| **Dispense** | `sale.order` · `action_confirm` | args `[[order_id]]` → bahmni_sale auto-validates delivery; stock −qty; no invoice (billing off) |
| Stock on hand | `stock.quant` · `search_read` | domain `[['product_id','=',id],['location_id.usage','=','internal']]`, fields `['location_id','quantity']` |
| Medicine list | `product.template` · `search_read` | fields `['name','qty_available']` |
| **Add stock** | `stock.quant` · write + `action_apply_inventory` | write `{inventory_quantity: N}` then `action_apply_inventory([quant_id])` (requires the Inventory-manager right already granted to `pharmacy`) |

Permissions note: acting as `pharmacy`, the interface is bounded by that user's existing groups /
record-rules / ACLs (configured in `sjd-simplify-pharmacy*.sql`) — it can do nothing the operator
could not already do by hand.
