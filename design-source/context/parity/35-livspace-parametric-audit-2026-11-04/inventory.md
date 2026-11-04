# `feat/parametric-integration`: the full inventory

Read 4 Nov 2026, read-only, through git on `origin/*` refs in `/Users/vicky/Documents/GitHub/qanvast-id-tool` (fetched that morning).
Nothing in 1.0 or 2.0 was changed. The summary, the table of jobs and Vicky's questions are in `README.md`.

---

## 1. How the branch was counted

| | |
| --- | --- |
| Tip | `f12b568fd`, 3 Nov 21:51 IST — "fix(livspace-3d): never pass a Livspace error page through the /lsapi proxy" |
| Cut from | `deployment/plg` at `15b028b6f` (27 Oct, PLG's tip then and now). The first commit of its own is 28 Oct 15:30. |
| Merge-base with `deployment/qanvast` | `e65981908`, 6 Jul 2026 (PLG and Qanvast split there) |
| Commits since that merge-base | 3,329 non-merge commits (plus 327 merges) |
| … also on `deployment/qanvast` | 167 (Qanvast work merged into PLG before the cut) |
| … `deployment/plg`'s own | 3,049 (PLG's line, read as `deployment/plg` in the earlier sweeps — not this branch's work) |
| … **this branch's own** | **113**, all by `yashpsliv` (Yash), none of them merges |
| The branch's merges | 0 of its own. All 327 merges came in with PLG. |
| Patch twins elsewhere | None. `git cherry` against `deployment/plg`, `deployment/qanvast` and `main` finds no equivalent of any of the 113. |
| Against the 3 Nov ledger | 87 commits up to `06acfa09d` (2 Nov, the tip the 3 Nov reader saw; the ledger says 88), then 26 on 3 Nov. 87 + 26 = 113. |

Command used for "the branch's own": `git rev-list --no-merges origin/feat/parametric-integration --not <every other origin branch>`.

**Size of the 113.** 806 files changed, +88,412 / −1,894 lines; 591 files added. 240 test files added (162 under
`src/__tests__/livspace/`, 11 under `partner-api/`). 23 migrations, `521`…`543`, each with a `_down.sql`. 69 new API
routes and 43 changed. 12 new pages. Six docs under `docs/features/parametric-integration/` (`spec.md` 262 lines, `rollout.md` 340,
`ui-brief.md` 295, `partner-api.md` 293, `readiness.md` 58, `customer-invoice-check.md` 28) and one under
`docs/features/studio-incentive/spec.md` (303).

**A numbering clash for whoever merges 1.0's lines.** PLG's migrations stopped at `459`. The branch jumps to `521`, but
`deployment/qanvast` already has its own `521_quote_line_items_name_description_color.sql` (the per-line colours in §9 of
`FROM-1.0-TO-2.0.md`). Two different `521`s exist.

---

## 2. What the branch is, in one paragraph

**Livspace Parametric 3D × OpenMaison**, for **Casantro**, Livspace's catalogue and supply arm. Go-live was set for 10 Nov 2026,
**India only** (`spec.md` D6), first for one pilot studio. A designer creates a Livspace 3D design from a quote, designs in
Livspace's parametric tool with Casantro's catalogue, and the export comes back as read-only quote lines priced from Livspace's
catalogue (CMS / Seeker). The studio buys at 50% off MRP (a per-studio admin setting) and sells at any price. After the client
signs, the studio orders the Livspace items, **payment first**: the studio records its bank reference, Casantro's finance team
approves it inside OpenMaison's `/admin`, and only then is the order sent to Livspace's order system `ls-oms`. Then come delivery
dates, receipts, replacements raised by Casantro ops, installation, tracking events, the homeowner's delivery status, and the
Casantro Passport rewards card. A signed **Partner API v1** lets Livspace read a studio's leads, projects, quotes, designs and
orders once the studio grants it. Software is free to studios; Livspace earns on fulfilment. On 2 Nov the 1.0 **Quote Digitizer**,
not Quote Editor v2, became the Livspace editor, with one quote per lead (`spec.md` D2b: "/quotes/[id] (Quote Editor v2) is
unfinished PLG work and is not a Livspace surface").

---

## 3. The jobs

Classes: **L** Livspace-specific · **G** generic · **P** platform / admin (excluded from 2.0) · **I** India / other countries
(on hold). Every commit is listed under its main job in §4; a commit that does two jobs is named in both here.

### L1 · Connect to Livspace safely — L

- **What it does.** One Livspace service account (client-credentials token, cached server-side) for every server call through
  Livspace's public gateway; HMAC request signing "v2" (timestamp · method · path · sorted query · Idempotency-Key · body hash) on
  every inbound Livspace call and every Partner API call, with secret rotation; a global kill switch plus a per-studio switch; an
  audit row for every outbound and inbound Livspace call (ids, endpoint, status, duration; never bodies, tokens, pincodes or
  personal data); two security reviews.
- **Code.** `src/lib/livspace/{token,gateway-fetch,config,inbound-auth,audit,design-access,design-quote-access,session-reauth,image-hosts}.ts`,
  `scripts/livspace/sign-request.mjs` (the reference signer).
- **Tables.** `livspace_audit` (536; 90-day retention cron), index in 541. `livspace_launch_pass_jti` (534).
- **Env.** `LIVSPACE_CLIENT_ID`, `LIVSPACE_CLIENT_SECRET`, `LIVSPACE_TOKEN_URL`, `LIVSPACE_GATEWAY_URL`,
  `LIVSPACE_INTEGRATION_ENABLED`, `LIVSPACE_INBOUND_SECRET` (+ `_PREVIOUS`, `_PREVIOUS_UNTIL`), `LIVSPACE_IMAGE_HOSTS`.
- **Settings.** `studios.settings.features.livspace_3d` (per studio, admin-only since 537).
- **Commits.** `4db71f921` (part), `fe3b0f72d`, `986666fc2`, `94c7b88ac` (audit part), `f72508325` (part).

### L2 · Open Livspace's 3D tool from a quote — L

- **What it does.** "Design in 3D" on a quote creates a Livspace design (source `OPEN_MAISON`, no Livspace project id) and opens
  Livspace's parametric tool in a new tab. Three ways of opening, all built: (1) the tool on Livspace's own domain with a
  two-minute, single-use **launch pass** that our proxy exchanges for a 2-hour session; (2) **hosted mode**
  (`LIVSPACE_3D_HOSTED`, Ganaraj 3 Nov): OpenMaison fetches the tool's page server-side with the service token, rewrites its URLs
  and serves it full screen at `/livspace/3d/[designRecordId]`; (3) a **proxy host** (`LIVSPACE_3D_PROXY_HOST`, e.g.
  `3d.parametric.openmaison.ai`) that Livspace's tool config points at: canvas at the root, API under `/lsapi`, WebSocket under
  `/lsapi-ws`, entry at `/om/start?pass=`. Designs of 100–200 MB save and open through a **WebSocket stream** (512 KB chunks,
  ack-based, nothing stored), on Vercel's WebSocket beta in Mumbai (`bom1`). A fail-closed allowlist of the tool's calls, built
  from a discovery log, named GraphQL operations only, a candidate list from Livspace's caller doc (not switched on), a CSP for the
  tool's CDN hosts and texture host. Room choice at launch; the project's **Designs** tab; studio-wide `/designs`; Open in 3D from
  the list; the tab says what it is doing instead of a blank `about:blank`.
- **Pages.** `/livspace/3d/[designRecordId]` (a route handler outside every layout), `/designs`, the project's Designs tab.
- **API.** `POST /api/livspace/designs`, `GET /api/livspace/designs/list`, `POST /api/livspace/designs/for-project`,
  `POST /api/livspace/designs/[id]/launch`, `POST /api/livspace/3d/session`, `/api/livspace/3d/proxy/[...path]`,
  `/api/livspace/3d/proxy/stream` (WebSocket), `/api/livspace/3d/assets/[...path]`, `/api/livspace/3d/canvas/[...path]`,
  `/api/livspace/3d/host/start`; `src/proxy.ts` routes the proxy host first.
- **Code.** `src/lib/livspace/{create-design,launch-pass,launch-pass-ledger,launch-url,hosted-3d,hosted-3d-rewrite,proxy-host,proxy-policy,proxy-graphql,proxy-rules-candidates,design-stream,stream-protocol,stream-shim,stream-selftest,tool-cors,graphics-client,rooms,designs-list}.ts`;
  `src/components/quotes/editor/livspace/design-3d-panel.tsx`, `src/components/livspace/{designs-list-view,project-designs-view}.tsx`.
- **Tables.** `livspace_designs` (521; quote ↔ Livspace design id, link, business unit, price version, frozen flag), `livspace_launch_pass_jti` (534); RLS tightened in 541.
- **Env.** `LIVSPACE_3D_TOOL_BASE_URL`, `LIVSPACE_3D_TOOL_ORIGINS`, `LIVSPACE_LAUNCH_PASS_SECRET`, `LIVSPACE_3D_LAUNCH_PASS_IN_FRAGMENT`,
  `LIVSPACE_BOQ_VERSION`, `LIVSPACE_DESIGN_CREATE_ROUTE` (beta only), `LIVSPACE_3D_HOSTED`, `LIVSPACE_3D_API_HOSTS`,
  `LIVSPACE_3D_CDN_ORIGINS`, `LIVSPACE_3D_PROXY_HOST`, `LIVSPACE_3D_CANVAS_BASE_URL`, `LIVSPACE_3D_PROXY_DISCOVERY`,
  `LIVSPACE_3D_TOOL_CDN_BRIDGE`, `LIVSPACE_3D_STREAM_SELFTEST`, `LIVSPACE_3D_STREAM_SELFTEST_MB`.
- **Outside services.** Livspace's gateway (APISIX), `livhome-backend` (design create · open · save · `can_access` · session
  invalidate), `graphics/parametric` (catalogue reads, material search), the parametric tool's canvas and CDN, Vercel WebSockets
  (`@vercel/functions` `upgradeWebSocket`).
- **Open at the tip** (`spec.md` §6a–6.z): the tool page 500s on the service account's `access_token`; beta canvas is a private IP;
  group-SKU creation can't be bound to a design without a Livspace change; Look Studio (AI design generation) moved to Phase 2 (D14).
- **Commits.** `4db71f921` (part), `ddb2deaea`, `133227323`, `12fa983a6`, `c980b37db` (part), `17695fe9e` (part), `4b71b4268`,
  `c268cba24`, `133008d45`, `06c1f292c`, `edd4f2a55`, `393d165f7`, `63e8c627a`, `ce3f32640`, `f7a70ebe2`, `eb7402578`, `8648d67ec`,
  `cc15b7af6`, `3f9fe74d3`, `86d7846fc`, `2bee54c77`, `72a10577a`, `d4603f67c`, `cfd76a92a`, `f12b568fd`, `b87bc4c37` (the `/designs` page).

### L3 · Bring a 3D design back as quote lines — L

- **What it does.** Two endpoints Livspace calls: the **design context** (business unit `casantro`, price version, site pincode,
  order type) and the **design export** (the payload Livspace sends its own Canvas). The export is deduped on a SHA-256 of the
  signed body (Livspace sends no idempotency field), older pending exports are superseded, rooms become quote sections. Prices come
  from Livspace's catalogue, never from the export (D 29 Oct): group SKUs from CMS `custom-skus/{code}`, loose SKUs from Seeker
  (`POST /seeker/v2/skus`, 50 a call), with a price cache. A line with no price imports **unpriced** (a TBQ marker), cannot be
  ordered, and the import outcome (priced / unpriced counts and codes) is stored and shown. **Re-import** the newest export from
  the 3D panel, the Digitizer strip, the designs list and admin. A landing page after export, `/livspace/designs/{designId}`,
  scrolls to Items. BOM and cut list were built, then hidden (`SHOW_BOM = false`; Livspace said 2 Nov the export never carries them).
- **API.** `GET /api/livspace/inbound/designs/[designId]/context`, `POST /api/livspace/inbound/designs/[designId]/export`,
  `GET /api/livspace/exports`, `GET /api/livspace/designs/[id]/bom`, `POST /api/livspace/designs/[id]/reimport` (+ the admin twin).
- **Code.** `src/lib/livspace/{inbound-design,export-payload,export-to-quote,apply-export,cms-pricing,catalog-client,price-cache,unpriced-lines,reimport,design-landing,bom-normalise}.ts`;
  `src/components/quotes/editor/livspace/{import-outcome-alert,bom-view}.tsx`; page `src/app/livspace/designs/[designId]/page.tsx`.
- **Tables.** `livspace_design_exports` (521), import status (524), import outcome (533).
- **Env.** `LIVSPACE_PRICE_SOURCE` (`cms` default, `export` for beta), `LIVSPACE_BUYER_CODE`, `LIVSPACE_PRICE_CACHE_TTL_SECONDS`,
  `LIVSPACE_PRICE_CACHE_DEBUG`, `LIVSPACE_STORE_ID`, `LIVSPACE_SELLER_ZONE_CODE`, `LIVSPACE_BUYER_TYPE`.
- **Commits.** `4db71f921` (part), `4d7f24663`, `c980b37db` (part), `17695fe9e` (part), `da0415d81`, `a69d10633` (part),
  `f6e3c45a8`, `a8467fdc2`, `f595cbbbf`, `1f218b9c3`, `ee80de67e`, `e130a01aa` (part), `06acfa09d` (part), `8670ac17f` (re-import part).

### L4 · Livspace lines inside the quote — L

- **What it does.** Livspace lines are read-only in the editor (the Livspace chip; a DB trigger lets only the import path change
  their name, SKU, list price, cost and image, 523 · 538 · 539); they can't be deleted, only changed by editing the design in 3D
  (D19b); templates, clones and packages leave them out (525). **Studio pricing** (D17): each line holds MRP (`livspace_list_price`),
  cost = MRP minus the studio's discount (default 50%, max 90%), and a free selling price; the editor warns below cost. A
  per-studio discount cap on the client discount, with a warning on the quote total. **Price moves:** auto-refresh of Livspace
  prices on opening a quote, a manual refresh, and if a price moves after approval the quote goes back to Draft for re-approval
  (D16); a freeze of the price version at signing was built (529), then dropped for "always the latest price" (D24). Signing is
  blocked while a Livspace line is unpriced; Send refuses on a price change. **Where:** the quote editor's Livspace band (one
  compact surface before the first item), then on 2 Nov the **Quote Digitizer** became the Livspace editor with one quote per
  lead (D2b). **Site pincode** on the quote and the lead, validated by region, with "Livspace delivers here" (serviceability) and a
  pilot pincode list (D20).
- **Changes to 1.0's modules.** Quote Editor v2: `items/{item-row,items-table,items-section,cell-input,item-cards,items-summary,round-prices-dialog,set-value-dialog,table-menus}.tsx`,
  `livspace-pricing-note.tsx`, `general-info.tsx`, `use-autosave-general.ts`, `src/lib/quotes/{save-line-items,livspace-lock,invalidate-shared-quote,resolve-lead-tax-rate}.ts`,
  `src/lib/quotes/v2/*`; Quote Digitizer: `quote-digitizer-dialog.tsx`, `digitizer-livspace-section.tsx`, `src/lib/quotes/digitizer-livspace.ts`;
  routes `quotes/[id]/transition`, `quotes/records`, `quotes/line-items`, `quotes/versions/restore`, `quotes/request-signature`;
  `contract-flow-dialog.tsx` (price-change refusals at send); lead drawers and the lead form (pincode).
- **API.** `POST /api/livspace/quotes/[quoteId]/reprice`, `GET /api/livspace/serviceability`, `GET /api/livspace/status`.
- **Code.** `src/lib/livspace/{reprice,reprice-on-send,reapprove,recompute-cost,price-check,price-change,price-change-token,discount-limits,studio-settings,pilot-pincodes,pilot-pincodes-shared,zone-client}.ts`, `src/lib/postcode.ts`;
  `src/components/quotes/editor/livspace/{auto-reprice,reprice-dialog,inline-alert}.tsx`, `src/components/livspace/pincode-serviceability-note.tsx`.
- **Tables / columns.** `quotes.site_postcode`, `leads.postcode`, `quote_line_items.source` allows `livspace` (522);
  `quote_line_items.livspace_list_price` (539); triggers 523 · 529 · 538 · 539.
- **Env.** `LIVSPACE_MAX_DISCOUNT_PCT`. Per-studio `settings.livspace.{studio_discount_pct,max_discount_pct,business_unit}`.
- **Commits.** `4db71f921` (part), `f7bba9e29`, `03583b9a9`, `421f21822`, `5f986e123` (part), `a4f23ab5d`, `bdbab1ebb`, `9241188ea`,
  `d034cb1eb`, `c40ff7f75`, `87e74ef68` (part), `33f488b59`, `09018b0b1`, `973670d8b`, `2ce29ff67`, `f705bd77d` (part), `031f5f32c`,
  `8b15fe85d`, `299b5852d` (docs), `d3c537ab6` (pincode part), `f72508325` (reprice part).

### L5 · Order the Livspace items, payment first — L

- **What it does.** One Livspace order per quote. Placing it re-reads every line's catalogue price (±INR 5); a moved price shows
  old vs new per line and the studio confirms the new total it pays (D18b), the client's signed quote unchanged. A 3D design's
  group lines are expanded into their modules (D22). Payment first (D23): the order waits in `awaiting_payment`; the studio
  records its bank reference, amount and note, or withdraws it; Casantro finance approves (the order then goes to `ls-oms` v3 with
  every item FULLPAID) or sends it back with a reason. Order type `1` for catalogue-only, `12` with a 3D group. The studio's own
  ls-oms customer id and billing address. Order progress read back from ls-oms every 15 minutes. **Screens:** the order panel and
  shared order card in the quote editor and Digitizer (stage tracker, up-next actions, activity, item images), the project's
  **Orders** tab, `/orders` and `/orders/[orderId]` (Needs action · On the way · Delivered · All), a dashboard card "Livspace orders"
  (five that need action), notifications (order confirmed, at the local hub (+ unpaid warning), dispatched, delivered, request not
  accepted, silent changes), rail / sidebar / More entries "Livspace orders" and "3D designs" for studios with the switch on.
- **API.** `POST /api/livspace/orders`, `GET /api/livspace/orders/list`, `GET /api/livspace/orders/needs-action`,
  `GET|PATCH /api/livspace/orders/[orderId]`, `.../sync`, `.../payment`, `.../payment-reference`, `.../withdraw`, `.../site-contact`,
  cron `/api/cron/livspace-order-sync`.
- **Code.** `src/lib/livspace/{orders,order-send,order-expansion,oms-client,oms-parts,oms-sync,oms-sync-mapping,daakiya-client,billing-location,order-payment,order-views,order-activity,order-events-summary,order-notify,needs-action,next-actions,studio-orders,pending-tab}.ts`;
  `src/components/livspace/{order-card,order-detail-view,orders-table,studio-orders-view,project-orders-view,stage-tracker,status-pill,action-strip,awaiting-payment-panel,payment-meter,order-action-dialog,order-summary,activity-timeline,orders-empty}.tsx`,
  `src/components/quotes/editor/livspace/{order-panel,order-view,place-order-form}.tsx`, `src/components/dashboard/livspace-orders-widget.tsx`;
  `src/lib/notifications/{events,dispatch,templates/*}.ts`.
- **Tables.** `livspace_orders`, `livspace_order_items`, `livspace_order_events` (527), `total_discount` (532), the studio discount and
  `delivered_at` (539), `payment_notice` events (540), payment-first columns incl. `pending_delivery_address` (542).
- **Env.** `LIVSPACE_ORDERS_ENABLED` (master switch for every outbound ls-oms write), `LIVSPACE_OMS_ORDER_API`,
  `LIVSPACE_OMS_CUSTOMER_ID` (fallback only), `LIVSPACE_OMS_OWNER_REFERENCE`, `LIVSPACE_OMS_CURRENCY_ID`, `LIVSPACE_OMS_BRAND_ID`.
- **Outside services.** `ls-oms` (`/oms/api/v2/order`, `/v3/order`, item bulk), Daakiya (addresses, on the v2 path).
- **Commits.** `4db71f921` (part), `32ca5d474`, `6e5852fd3`, `15151c684`, `316962986`, `a69d10633` (part), `94c7b88ac`, `06005cddd`,
  `0a790e226`, `baf37a1a6`, `755af7520`, `60dfd9905` (part), `e130a01aa` (part), `b6840558d` (part), `04d2bb593`, `314040878`
  (docs), `f705bd77d` (part), `56ab6cd73`, `60d42defa` (part), `b87bc4c37` (the `/orders` pages and nav).

### L6 · Fulfilment: delivery, receipt, replacement, installation — L

- **What it does.** A delivery date (SRD) is booked only once an item reaches the local hub, the order has a **site contact**
  (name + phone, 543) and Livspace reports it fully paid; the dates come from ls-oms's offered dates, and the screen says why none
  are offered. Goods receipt per dispatch-note package, with damaged / missing items; a replacement (RRR) is raised only by Casantro
  ops (studio route answers 403 `RRR_OPS_ONLY`). An installation request in Livspace's Tasker shape, once per order. Inbound
  tracking events `eta`, `location` (vendor → regional hub → local hub → out for delivery → delivered, forward only), `asn`,
  `payment`, `delivery`, `jit_confirmation`. Outbound requests are stored `queued` until each Livspace endpoint path is set, and a
  cron sends them every 15 minutes; retry; stuck-item alerts.
- **API.** `POST /api/livspace/orders/[orderId]/requests`, `.../requests/[requestId]/retry`, `GET .../available-dates`,
  cron `/api/cron/livspace-fulfilment-flush`; inbound events through the Partner API (P1).
- **Code.** `src/lib/livspace/{fulfilment,fulfilment-client,fulfilment-contract,fulfilment-flush,srd-date-token,srd-paid-gate,order-packages,site-contact,installation-site,tasker-installation}.ts`,
  `src/components/livspace/site-contact-card.tsx`.
- **Tables.** `livspace_fulfilment_requests` + item tracking columns (530), a `sending` claim (531), `superseded_by` (535),
  ops-raised replacements `raised_by_admin` · `handled_at` · `handled_by_admin` and `quotes.site_contact_name/_phone` (543).
- **Env.** `LIVSPACE_FULFILMENT_{SRD,RECEIPT,RRR,INSTALLATION}_PATH`, `LIVSPACE_FULFILMENT_<KIND>_METHOD`, `LIVSPACE_FULFILMENT_SERVICE`,
  `LIVSPACE_FULFILMENT_SRD_FORMAT`, `LIVSPACE_SRD_REQUIRE_FULLPAID`, `LIVSPACE_TASKER_INSTALLATION_TASK_TYPE_ID`, `LIVSPACE_TASKER_TOKEN_EXCHANGE_PATH`.
- **Commits.** `6b75a8741`, `5f986e123` (part), `241f471a2`, `60dfd9905` (part), `e6e84f80d`, `3dbba6c96`, `f9d5888ee`, `b6840558d` (part),
  `1c3dc2d96`, `626d041a0`, `60d42defa` (part).

### L7 · The homeowner sees where the Livspace items are — L

- **What it does.** The homeowner portal's project page shows delivery status and ETA per Livspace item, unbranded (D10, D21).
- **Code / API.** `GET /api/homeowner/projects/[id]/deliveries`, `src/lib/livspace/homeowner-deliveries.ts`,
  `src/components/homeowner/deliveries-section.tsx`, `src/app/my/projects/[projectId]/page.tsx`.
- **Commits.** `4eed37527`.

### L8 · Casantro Passport rewards — L

- **What it does.** First a computed scoreboard of what the studio paid Livspace for delivered items (D17), then replaced by
  **Casantro Passport Club** (D19): Casantro's own per-studio pre-GST figure, entered by an OpenMaison admin, Indian financial
  year Apr–Mar, highest stamp only, with a history. Tiers are Livspace's, entered by an admin, none built in. A dashboard card and
  a `/rewards` page.
- **Code / API.** `GET /api/livspace/rewards`, `src/lib/livspace/{rewards,rewards-config}.ts`, `src/components/rewards/rewards-view.tsx`,
  `src/components/dashboard/livspace-rewards-card.tsx`, page `src/app/(main)/rewards/page.tsx`.
- **Settings.** `settings.livspace.passport_total`, `settings.livspace.passport_history`; `platform_config.livspace_reward_tiers`.
- **Commits.** `87e74ef68` (part), `ed418e9c7`, `ed3e8347f`, `445ffd4c1`, `b5de7a574`, `b87bc4c37` (the `/rewards` page).

### L9 · Help and the account manager — L

- **What it does.** `/help/livspace`, a plain guide to prices, ordering, tracking, payment notices, requests and rewards, linked from
  the order dialogs, the 3D panel and the price-update dialog. The Casantro account manager per studio, shown on the order card and
  the help page ("Who to ask").
- **Code.** `src/app/(main)/help/livspace/page.tsx`, `src/lib/livspace/help-links.ts`, `src/components/livspace/account-manager-card.tsx`;
  `settings.livspace.cam`.
- **Commits.** `b87bc4c37` (part), `60d42defa` (part), `06acfa09d` (part).

### L10 · A studio incentive on Livspace orders — L (spec only, nothing built)

- A draft for Livspace's Varun Chopra: a percentage per product category, accrued when an order is placed, released in stages on
  Livspace's fulfilment milestones, an immutable ledger with clawbacks, a monthly statement and a Livspace credit note. "No build
  starts before approval."
- **Commits.** `37e6bc913` (`docs/features/studio-incentive/spec.md`).

### L11 · Design passes on the Livspace screens — L

- Every Livspace screen moved onto 1.0's `om` design system, an "unslop" pass on the quote screens and every Livspace page, the
  quote editor's band made one compact surface, and the 3 Nov UI review list (15 findings). The unslop pass also touched three
  shared Quotes pieces in 1.0 (`create-quote-modal`, `studio-quotes-empty`, `archived-quotes-sheet`: icons and filler removed).
- **Commits.** `0fdbf9dcb`, `7a584a87f`, `300037bb6`, `d860c9e96`.

### P1 · Partner API v1 — generic in shape, run by the platform

- **What it does.** One credential per partner (`integration_partners`, slug, allowed scopes), a studio's own opt-in with the
  scopes it picks (`studio_partner_grants`), an audit row per call (`partner_api_audit`). Scopes `leads:read/write`,
  `projects:read/write`, `quotes:read`, `designs:read`, `orders:read/write`. Signed with the same HMAC v2 as L1. 13 routes:
  list granting studios; leads list · read · create · update (a partner can't move a lead to Won; created leads take the partner's
  name as their source and `external_lead_id` for idempotency); projects list · read · update; quotes list · read with lines;
  designs list · read; orders list · read; order events in (status, payment, dispatch, delivery, eta, location, asn,
  jit_confirmation), accepted even after the studio revokes, for orders it already placed; and a Livspace-keyed events endpoint
  `/api/partner/v1/orders/[livspaceOrderId]/events` with an optional `parent_item_ids` map. `projects.updated_at` trigger (528) so a
  partner's sync sees studio edits. **Studio side:** Settings › Integrations, a card per partner ("See your data" · "Change your
  data" scope groups, Connect / Reconnect / Save changes / Disconnect; "No integrations available yet").
- **Code.** `src/lib/partner-api/{auth,leads,projects,quotes,quotes-list,designs,orders,orders-events,order-event-items}.ts`,
  `src/lib/integrations/{partners,partners-server}.ts`, `src/components/settings/partner-integrations-card.tsx`,
  `GET|PATCH /api/integrations/partners[/slug]`; `src/lib/leads/create-lead-record.ts` (a null actor), `src/lib/webhook-lead-parser.ts`.
- **Env.** `PARTNER_API_ENABLED`, `PARTNER_SECRET_<SLUG>` (`PARTNER_SECRET_LIVSPACE` + `_PREVIOUS`, `_PREVIOUS_UNTIL`).
- **Commits.** `4db71f921` (part), `986666fc2` (part), `c1a74086f`, `dc6a447ca`.

### P2 · Casantro's ops pages in `/admin` — platform / admin

- `/admin/livspace` (support: call outcomes; per-studio calls, orders, requests and exports; retry a failed request; send a studio's
  queued requests; re-import an export), `/admin/livspace/payments` (the finance approval queue: Approve sends the order, Reject
  with a reason), `/admin/livspace/replacements`, `/admin/livspace/account-managers`, `/admin/livspace/passport` (bulk entry);
  the pilot pincode list and reward tiers editors; Admin › Studios › studio › Features › "Livspace (Parametric 3D)" (customer id,
  business unit, discount cap, studio discount, the switch).
- **API.** 16 routes under `/api/admin/livspace/*` and `PATCH /api/admin/studios/[id]/livspace`.
- **Code.** `src/app/admin/livspace/*`, `src/components/admin/livspace-{settings-card,payments-queue,pilot-pincodes-editor,reward-tiers-editor}.tsx`,
  `src/lib/livspace/{admin-support,admin-replacements}.ts`, `src/lib/admin-pages.ts`.
- **Tables.** Trigger `studios_guard_admin_owned_settings` (537): `settings.livspace`, `features.livspace_3d` and `seat_limit` are
  writable only by the service role.
- **Commits.** `238b0815d`, `b8f8e141d`, `026d82cad`, `f705bd77d` (pincode list), `60d42defa` (payments, replacements, account managers),
  `b87bc4c37` (bulk Passport), `8670ac17f` (admin re-import), `f72508325` (537).

### P3 · Running the pilot — platform / admin

- Hourly alerts to Slack (seven rules: failed orders, failed requests, failed imports, error rates, token failures, requests queued
  24 h, payment notices unanswered 24 h); a 90-day audit retention cron; a read-only go-live readiness checker
  (`scripts/livspace/rollout-check.mjs`, its library and tests); the rollout checklist and readiness docs; an end-to-end beta
  regression script (`scripts/livspace/e2e-beta.mjs`); funnel tracking through 1.0's `track()` (design created / opened, export
  imported, order placed / refused, request sent; `src/lib/livspace/funnel.ts`, `src/lib/usage/types.ts`).
- **Env.** `LIVSPACE_ALERTS_SLACK_WEBHOOK_URL`; scripts only: `SUPABASE_PAT`, `SUPABASE_PROJECT_REF`, `OM_*`, `E2E_SESSION_FILE`,
  `LS3D_STREAM_PROOF_MB`, `LOCAL_PG_URL`. Crons in `vercel.json`: `livspace-fulfilment-flush` `*/15`, `livspace-order-sync` `*/15`,
  `livspace-alerts` hourly, `livspace-audit-retention` daily 03:30.
- **Commits.** `dab1b738e`, `0417f35e4`, `e1ea47aa1`, `88f9805b5`, `a93e1c66c`, `f2e93c0ab`, `c4fbe706e`, `8dd780dcf`, `06005cddd` (funnel part).

### G1 · Price book: "Suggest subcategories" — generic, not in 2.0

- **What it does in 1.0.** Casantro's ask, 2 Nov. In Company › Price book, tick items and press **Suggest subcategories** in the
  bulk bar (between Set category and Set vendor). Items that already have a sub-category or have no category are skipped and
  counted. The server sends only the item names, descriptions (160 characters) and category names to a model — no ids, prices,
  vendors or studio details — in batches of 50, with the category's existing sub-categories listed first ("Prefer one of the
  EXISTING subcategories … Only invent a new one when none fits … 1-3 words, Title Case … never a brand, size or price"). The
  answer is parsed strictly; anything below confidence 0.4 or malformed becomes "no suggestion"; a label matching an existing one
  ignoring case, punctuation and a trailing "s" takes the existing spelling. A review dialog lists each item with a tick and an
  editable box (the category's sub-categories as options; "New subcategory — will be added to this category"); nothing is written
  until **Apply to n items**, which first appends new labels to the category's list, then updates each item; a snackbar says
  "n items filed under a subcategory". Rate limit 10 a minute per studio; not metered (no AI credits). With no
  `OPENROUTER_API_KEY` it answers by a stand-in rule: the category's first existing sub-category, else "General". The route also
  takes raw rows (`items`, "e.g. an import preview"), but no screen sends them.
- **Data in 1.0.** No migration: `studio_price_book.subcategory` (mig 215) and a list per category,
  `studio_quote_categories.subcategories text[]` (mig 172).
- **Model.** OpenRouter `google/gemini-2.5-flash`, temperature 0, JSON mode (`src/lib/ai.ts` `callOpenRouterJson`).
- **Code.** `src/lib/price-book/subcategory-suggest.ts` (server only), `src/lib/price-book/subcategory-normalize.ts` (client-safe,
  split out by `05d77f372` because the dialog broke the Vercel build), `POST /api/price-book/subcategory-suggestions`,
  `src/components/price-book/subcategory-suggest-dialog.tsx`, `src/components/price-book/price-book-gallery.tsx`.
- **Commits.** `8670ac17f` (with L3's re-import), `05d77f372`, `3b729ccab` (one-line route fix).
- **2.0 today.** `price_book_items.sub_category` exists since 3 Nov (card `p1-c8`, migration `0123_pending_calls`): free text,
  60 characters, in the item dialog's More details (`components/company/price-book/item-dialog.tsx`, "A line from this item lands
  under it in its trade’s section"), and a line added from such an item lands in a sub-section of that name
  (`app/quotes/items-actions.ts` `subSectionFor`). There is **no list of sub-categories per trade** (1.0's
  `studio_quote_categories.subcategories`) and **no suggestion**. The bulk bar is Set category · Set vendor · Set markup · Delete,
  Owners and Admins only (REG-653, `components/company/price-book/price-book-items.tsx`).
- **What bringing it takes.** See §5.

### G2 · Never send a studio's internal line fields to the client — generic, in 2.0 already

- 1.0's signing page (`GET /api/sign/[token]`, `verify-otp`) returned raw line rows (cost, margin, vendor ids, notes, Livspace SKU);
  now redacted to an allowlist at serve time (`src/lib/quotes/redact-snapshot.ts`, "pre-existing on every fork"). The public
  quote preview got explicit columns and a DTO (`src/lib/quotes/preview-line-dto.ts`).
- **2.0.** Built: one client projection for every client quote page, `lib/quotes/client-quote.ts` `clientQuoteOf` · `clientSafe`
  (S04, REG-1701…), and NB-03's "a client page never receives per-line prices its view doesn't print" (`DocData.sums`). Nothing to bring.
- **Commits.** `09212b817`, `f72508325` (part).

### G3 · Signed file links stay inside the studio — generic, a port rule

- Every place 1.0 signs a storage URL now refuses a path not under `<studio_id>/` (floor plans, finance documents, files, chats,
  tasks, expenses, brand-kit assets; `src/lib/storage-sign.ts`). Studio settings writes take an allowlist of keys
  (`src/lib/studio-settings-keys.ts`). Notifications go only to active members, honouring preferences.
- **2.0.** Files are bytes in the database behind the `storage` slot (`lib/leads/file-store.ts` `setFileStore`); a deactivated
  member is already told nothing (REG-646, `lib/notifications/approvers.ts`, `queries.ts`). Nothing visible to bring. When a
  developer plugs a real store into `setFileStore`, the same rule applies: never hand out a reference outside the studio's own
  prefix. One sentence for `FROM-1.0-TO-2.0.md` §7 (the storage row), no code.
- **Commits.** `f72508325` (part).

### G4 · One "Edit project" panel — generic, in 2.0 already

- One panel from the header and every card's pencil (basics, customer, site, scope, notes; one Save; an unsaved guard).
- **2.0.** Built: one Edit details (`LeadFormModal` `project` section, `?edit=1`; REG-1381…). The same commit puts the site pincode
  on the lead (L4).
- **Commits.** `d3c537ab6`.

### G5 · Industry News titles showed "&#039;" — generic, in 2.0 already

- **2.0.** Built: `lib/market-insights/rss.ts` `decode`. **Commit.** `b14c5c5f8`.

### G6 · Urban Home's fixes ported to PLG — generic, judged in the 3 Nov sweep

- A per-path port of `port/urbanhome-ready-2026-10-15` onto PLG (103 files): icons outside the font, undefined CSS tokens,
  sign-out throwing, popovers in stacked modals, the Move stage window closing only after the write lands, kanban drop gaps,
  windowed lists, Convert to Project prefilled from the signed quote, homeowner milestone approval ids, an offline banner,
  Escalations' proactive alerts and Raised by, search labels.
- **2.0.** Reader A of the 3 Nov sweep judged this lineage row by row (`33-v1-sweep-2026-11-03/reader-a.md` §4): 1.0-only bugs
  excluded; the rest built (windowing as card `c29`, the offline words, Won creates the project) or left out on purpose
  (Escalations' proactive alerts, `FROM-1.0-TO-2.0.md` §8). Nothing new here.
- **Commit.** `3ba4590d0`.

### G7 · 1.0's own fixes — generic, nothing to bring

- `14710aff1` (part): the Move stage window's completed Contacted stage — an empty placeholder log, left by a Flexible-mode drag,
  blocked Save and was saved. **Worth one check in 2.0** (§6): 2.0 seeds `logs: [emptyLog()]` (`lib/leads/stage-data.ts`
  `emptyWizardData`) and validates every log on Save (`components/leads/move-stage/wizard.tsx` `check`); this audit did not run
  the app to see whether a Flexible-moved lead hits the same wall.
- `7bdcee38c` (part): a role with an empty pages map falls back to the tag matrix, and search never grants more than the sidebar;
  `/escalations/new` keeps the desktop rail. 1.0's access model and shell only.
- `3b729ccab`: six long-failing tests; the credits table said "tokens"; three icons missing from 1.0's font.
- `a2a8e764b`: restores the X-Ray's `FixInDigitizerLink` and two Digitizer tests lost in a rename.

### I1 · The India pilot — India / other countries (on hold)

- The lead form's phone prefix, placeholder and digit rule follow the studio's region (+91, ten digits); sign-in picks the country
  from `?country=`, the last choice, `NEXT_PUBLIC_DEFAULT_COUNTRY` or the browser before Singapore; property types by region
  (1–4 BHK, villa…) in the lead form, filters, quote and project; postcodes validated by region (`src/lib/postcode.ts`); INR
  throughout; the Price book switched on for India studios (`LIVE_FOR_REGIONS`, `src/lib/om/company/sections.ts`) and seeded with
  Casantro's default price list at sign-up (`src/lib/livspace/default-price-list.ts`, `scripts/livspace/seed-default-price-list.mjs`,
  `src/lib/auth/provision-studio.ts`); the pilot pincode list.
- **Commits.** `14710aff1` (part), `7bdcee38c` (part), `60d42defa` (part), `6d0e5b62a`; India parts of `4db71f921`.

### Changes to 1.0's existing modules, at a glance

| 1.0 module | What the branch changes | Job |
| --- | --- | --- |
| Quote Editor v2 (`/quotes/[id]`) | The Livspace band (3D panel, order panel), read-only Livspace lines and their chip, pricing note, discount warning, Round prices and Set value skip locked lines, the row menu and cells refuse them, General info's site pincode and site contact, autosave paused during a price refresh; server saves through `save-line-items.ts` with the lock | L4 · L5 |
| Quote Digitizer (`/tools/quote-digitizer`) | Becomes the Livspace editor: the band, read-only lines, a sanitiser that restores locked fields, one quote per lead | L4 |
| Quote routes | `transition` (re-approval, signing blocked on unpriced lines), `records` (clone leaves Livspace lines out, totals recomputed by `resolve-lead-tax-rate.ts`), `line-items`, `versions/restore`, `request-signature`; templates-from-quote leave them out (525) | L4 |
| Quote preview `/quote-preview/[token]` and signing `/sign/[token]` | An explicit-column DTO; the signing snapshot redacted | G2 |
| Price book | "Suggest subcategories"; switched on for India studios with Casantro's default list | G1 · I1 |
| Leads | `leads.postcode`; pincode fields in the lead drawers; phone by region; BHK property types; partner-created leads (null actor, `external_lead_id`); the Move stage empty-log fix | L4 · I1 · P1 · G7 |
| Projects | Designs and Orders tabs; one Edit project panel; site pincode on the lead; `projects.updated_at` trigger (528) | L2 · L5 · G4 · P1 |
| Homeowner portal `/my` | A deliveries section | L7 |
| Dashboard | "Livspace orders" and rewards cards; Industry News titles decoded | L5 · L8 · G5 |
| Notifications | Livspace order events (in-app and email, WhatsApp off); active members only | L5 · G3 |
| Storage signing | Every signing site refuses a path outside the studio's folder | G3 |
| Settings | Settings › Integrations' partner card; studio-settings and studio-setup writes take an allowlist of keys | P1 · G3 |
| Admin | `/admin/livspace/*`; Admin › Studios › Features › "Livspace (Parametric 3D)"; trigger 537 | P2 |
| Shell and navigation | "Livspace orders" and "3D designs" in the rail, sidebar and More sheet for studios with the switch on; breadcrumb labels; sign-in's country default; search with empty role pages; `/escalations/new` keeps the rail | L5 · I1 · G7 |
| `src/proxy.ts`, `vercel.json` | The proxy host routes first; four crons; the stream route in `bom1` | L2 · P3 |

---

## 4. Every commit, in order (113)

`J` = the job above. A commit doing two jobs is filed under the first.

| # | Commit | Date | J | Subject |
| --- | --- | --- | --- | --- |
| 1 | `3ba4590d0` | 28 Oct | G6 | fix: port Urban Home bug fixes to PLG |
| 2 | `4db71f921` | 28 Oct | L1 · L2 · L3 · L4 · L5 · P1 · I1 | feat(livspace): Parametric 3D integration and Partner API v1 (174 files) |
| 3 | `4d7f24663` | 28 Oct | L3 | docs: export idempotency resolved — no export_ref |
| 4 | `ddb2deaea` | 28 Oct | L2 | docs: Look Studio is out of Phase 1 |
| 5 | `f7bba9e29` | 28 Oct | L4 | freeze the design's price version when the client signs |
| 6 | `133227323` | 28 Oct | L2 | beta design-create route (livhome-backend/v1/designs) |
| 7 | `14710aff1` | 28 Oct | I1 · G7 | lead form uses the studio's region; empty stage log no longer blocks save |
| 8 | `03583b9a9` | 28 Oct | L4 | Livspace lines are read-only in the quote editor |
| 9 | `6b75a8741` | 29 Oct | L6 | fulfilment — SRD, goods receipt/RRR, installation, payment, tracking events |
| 10 | `32ca5d474` | 29 Oct | L5 | Livspace order panel in the quote editor |
| 11 | `c980b37db` | 29 Oct | L2 · L3 | room choice + both launch param spellings; BOM and cut-list view |
| 12 | `421f21822` | 29 Oct | L4 | configurable discount limit on Livspace lines |
| 13 | `5f986e123` | 29 Oct | L6 · L4 | send queued fulfilment requests; warn when the discount passes the limit |
| 14 | `12fa983a6` | 29 Oct | L2 | create designs with source OPEN_MAISON and no project_id |
| 15 | `6e5852fd3` | 29 Oct | L5 | project order list, activity events, retry, order-level discount |
| 16 | `17695fe9e` | 29 Oct | L2 · L3 | 3D panel room chips + clear states, BOM/cut-list toggle |
| 17 | `7bdcee38c` | 29 Oct | I1 · G7 | india-pilot: login country default, regional property types, empty role pages, escalation shell |
| 18 | `15151c684` | 29 Oct | L5 | order & fulfilment UI — order card, stage tracker, up-next, activity, project Orders tab |
| 19 | `316962986` | 29 Oct | L5 | raise ls-oms orders at list price; designer discount stays OpenMaison-side |
| 20 | `241f471a2` | 29 Oct | L6 | receipt prompt says out for delivery vs delivered |
| 21 | `da0415d81` | 29 Oct | L3 | price imported Livspace lines from CMS, never from the 3D export |
| 22 | `dab1b738e` | 29 Oct | P3 | docs: production rollout checklist |
| 23 | `a69d10633` | 29 Oct | L3 · L5 | Seeker prices for loose SKUs, import pricing outcome, pre-order price check |
| 24 | `4b71b4268` | 29 Oct | L2 | project Designs tab — list designs, open in 3D, new design creates a quote |
| 25 | `fe3b0f72d` | 29 Oct | L1 | security review — kill switches, single-use launch pass, 3D re-auth, retry idempotency |
| 26 | `f6e3c45a8` | 29 Oct | L3 | BOM + cut list on each project design; phone pass |
| 27 | `94c7b88ac` | 29 Oct | L5 · L1 | order notifications + persisted audit of every Livspace call |
| 28 | `37e6bc913` | 29 Oct | L10 | docs(incentive): draft spec for Varun's review |
| 29 | `a4f23ab5d` | 29 Oct | L4 | block signing with unpriced Livspace lines |
| 30 | `238b0815d` | 29 Oct | P2 | per-studio Livspace settings in the admin panel |
| 31 | `09212b817` | 29 Oct | G2 | fix(sign): never send the studio's internal line fields to the homeowner |
| 32 | `986666fc2` | 29 Oct | L1 · P1 | v2 request signing |
| 33 | `b8f8e141d` | 29 Oct | P2 | admin Livspace support page |
| 34 | `bdbab1ebb` | 29 Oct | L4 | auto-refresh Livspace prices on quotes + manual refresh |
| 35 | `06005cddd` | 29 Oct | L5 · P3 | item images in orders, dashboard 'Livspace orders' card, funnel tracking |
| 36 | `4eed37527` | 29 Oct | L7 | homeowners see where their Livspace items are |
| 37 | `026d82cad` | 29 Oct | P2 | admin: retry a failed request; send a studio's queued requests |
| 38 | `b14c5c5f8` | 29 Oct | G5 | decode HTML entities in Industry News titles |
| 39 | `9241188ea` | 29 Oct | L4 | clear error for a pincode Livspace doesn't deliver to |
| 40 | `f72508325` | 29 Oct | G2 · G3 · L4 · P2 | security second review (537, storage guard, preview leak, reprice concurrency) |
| 41 | `a8467fdc2` | 29 Oct | L3 | export response reports the quote import |
| 42 | `0417f35e4` | 29 Oct | P3 | end-to-end beta regression script |
| 43 | `f595cbbbf` | 29 Oct | L3 | three bugs found by the beta e2e run |
| 44 | `0a790e226` | 29 Oct | L5 | separate order switch; e2e against Livspace prod |
| 45 | `baf37a1a6` | 29 Oct | L5 | order_type is the buyer-type prefix "B2B" |
| 46 | `d034cb1eb` | 30 Oct | L4 | price move after approval → re-price and re-approve |
| 47 | `c40ff7f75` | 30 Oct | L4 | migration 539 + types for studio markup and discount |
| 48 | `87e74ef68` | 30 Oct | L4 · L8 | studio pricing (50% off MRP + markup) and the rewards scoreboard |
| 49 | `33f488b59` | 30 Oct | L4 | keep the studio's Livspace cost in step with its discount |
| 50 | `ed418e9c7` | 30 Oct | L8 | no built-in reward tiers |
| 51 | `88f9805b5` | 30 Oct | P3 | read-only go-live readiness check |
| 52 | `a93e1c66c` | 30 Oct | P3 | hourly pilot alerts to Slack |
| 53 | `e1ea47aa1` | 30 Oct | P3 | e2e keeps recent runs |
| 54 | `ed3e8347f` | 30 Oct | L8 | count deliveries from a delivery/status event in the scoreboard |
| 55 | `755af7520` | 30 Oct | L5 | pre-pilot hardening: Livspace-confirmed payments, ordering switch, speed and UI |
| 56 | `1f218b9c3` | 30 Oct | L3 | post-export landing page /livspace/designs/{designId} |
| 57 | `ee80de67e` | 30 Oct | L3 | landing scrolls to Items; BOM cache read |
| 58 | `445ffd4c1` | 30 Oct | L8 | rewards card shows Casantro's Passport Club total |
| 59 | `b5de7a574` | 2 Nov | L8 | keep a history of Passport figures |
| 60 | `b87bc4c37` | 2 Nov | L5 · L2 · L8 · L9 · P2 | studio pages for orders, 3D designs, Passport, help; admin bulk Passport |
| 61 | `d3c537ab6` | 2 Nov | G4 · L4 | one "Edit project" panel; site pincode on the lead |
| 62 | `60dfd9905` | 2 Nov | L5 · L6 | screens say what reaches Livspace; failed imports; silent order changes notify |
| 63 | `e6e84f80d` | 2 Nov | L6 | delivery date (SRD) ready for ship-items; group-SKU price failure alerts |
| 64 | `3dbba6c96` | 2 Nov | L6 | SRD order ref includes delivery_address_id |
| 65 | `e130a01aa` | 2 Nov | L3 · L5 | catalogue price cache; fixes from the first live beta order |
| 66 | `f9d5888ee` | 2 Nov | L6 | order progress and delivery dates from ls-oms |
| 67 | `f2e93c0ab` | 2 Nov | P3 | docs: readiness |
| 68 | `0fdbf9dcb` | 2 Nov | L11 | redesign every Livspace screen on the om design system |
| 69 | `b6840558d` | 2 Nov | L5 · L6 | order via ls-oms v3, delivery on child-order parts, FULLPAID gate |
| 70 | `09018b0b1` | 2 Nov | L4 | honest copy when prices change after signing |
| 71 | `c268cba24` | 2 Nov | L2 | Open in 3D straight from the 3D designs list |
| 72 | `a2a8e764b` | 2 Nov | G7 | restore X-Ray FixInDigitizerLink + two Digitizer tests |
| 73 | `973670d8b` | 2 Nov | L4 | Quote Digitizer is the Livspace editor; one quote per lead |
| 74 | `133008d45` | 2 Nov | L2 | launch pass in the URL fragment (behind a flag) |
| 75 | `299b5852d` | 2 Nov | L4 | docs: decisions D18b, D19b, D20, D21 |
| 76 | `04d2bb593` | 2 Nov | L5 | order a 3D design group as its modules |
| 77 | `2ce29ff67` | 2 Nov | L4 | Digitizer strip in one line; confirm before replacing 3D lines; refusals at send |
| 78 | `314040878` | 2 Nov | L5 | docs: D22 orders as modules |
| 79 | `f705bd77d` | 2 Nov | L4 · L5 · P2 | studio confirms moved prices; 3D lines can't be deleted; pilot pincodes; billing address |
| 80 | `c4fbe706e` | 2 Nov | P3 | go-live checker covers pilot pincodes + 2 Nov switches |
| 81 | `56ab6cd73` | 2 Nov | L5 | order_type 1 for catalogue-only orders, 12 with a 3D group |
| 82 | `c1a74086f` | 2 Nov | P1 | Livspace-keyed order events endpoint |
| 83 | `1c3dc2d96` | 2 Nov | L6 | installer request in Tasker shape; receipt per package |
| 84 | `dc6a447ca` | 2 Nov | P1 | optional parent_item_ids on Livspace order events |
| 85 | `60d42defa` | 2 Nov | L5 · L6 · L9 · P2 · I1 | Casantro decisions: payment first, site contact, ops replacements, account manager, India price list |
| 86 | `6d0e5b62a` | 2 Nov | I1 | move the default price-list helper into src |
| 87 | `06acfa09d` | 2 Nov | L3 · L9 | hide BOM/cut list; payment-first help copy |
| 88 | `06c1f292c` | 3 Nov | L2 | host the 3D tool through OpenMaison |
| 89 | `8670ac17f` | 3 Nov | G1 · L3 | re-import a 3D export (studio + admin) and AI subcategory suggestions for the price book |
| 90 | `edd4f2a55` | 3 Nov | L2 | stream 100–200 MB designs over a WebSocket |
| 91 | `05d77f372` | 3 Nov | G1 | price book dialog no longer imports the server-only AI module |
| 92 | `393d165f7` | 3 Nov | L2 | run the stream route in Mumbai (bom1) |
| 93 | `63e8c627a` | 3 Nov | L2 | the 3D tab says what it's doing |
| 94 | `8dd780dcf` | 3 Nov | P3 | go-live checker covers 542/543 |
| 95 | `3b729ccab` | 3 Nov | G7 | six long-failing tests ("tokens" label, three icons) |
| 96 | `031f5f32c` | 3 Nov | L4 | always the latest price (D24); a server failure stays retryable |
| 97 | `8b15fe85d` | 3 Nov | L4 | a lookup we couldn't make reads 'check unavailable' |
| 98 | `ce3f32640` | 3 Nov | L2 | docs: candidate allowlist for the tool's calls |
| 99 | `f7a70ebe2` | 3 Nov | L2 | hosted page + assets send the service token as a bearer |
| 100 | `eb7402578` | 3 Nov | L2 | 3D proxy host (off until LIVSPACE_3D_PROXY_HOST is set) |
| 101 | `7a584a87f` | 3 Nov | L11 | the quote editor's Livspace band before the first item, one surface |
| 102 | `300037bb6` | 3 Nov | L11 | unslop pass on the quote screens and every Livspace page |
| 103 | `8648d67ec` | 3 Nov | L2 | /lsapi on the proxy host 404'd every allowlisted call |
| 104 | `626d041a0` | 3 Nov | L6 | say why ls-oms offers no delivery date |
| 105 | `d860c9e96` | 3 Nov | L11 | the 3 Nov UI review list (15 findings + D24 copy) |
| 106 | `cc15b7af6` | 3 Nov | L2 | allow the tool's real CDN hosts |
| 107 | `3f9fe74d3` | 3 Nov | L2 | bridge the tool's build folder through the proxy host |
| 108 | `86d7846fc` | 3 Nov | L2 | allow the live tool's catalogue reads through /lsapi |
| 109 | `2bee54c77` | 3 Nov | L2 | product read takes cache_version; discovery records GraphQL shape |
| 110 | `72a10577a` | 3 Nov | L2 | material catalogue search + named GraphQL operations only |
| 111 | `d4603f67c` | 3 Nov | L2 | material filter search with its trailing slash |
| 112 | `cfd76a92a` | 3 Nov | L2 | allow the beta material-texture host in the CSP |
| 113 | `f12b568fd` | 3 Nov | L2 | never pass a Livspace error page through /lsapi |

**Check.** 113 rows; every hash from `git rev-list --no-merges origin/feat/parametric-integration --not <every other origin branch>`
appears once, none is missing. By main job: L1 3 · L2 24 · L3 10 · L4 17 · L5 16 · L6 8 · L7 1 · L8 4 · L10 1 · L11 4 (Livspace,
88) · P1 2 · P2 3 · P3 8 (platform, 13) · G1 2 · G2 2 · G4 1 · G5 1 · G6 1 · G7 2 (generic, 9) · I1 3 (India, 3) = 113. L9's and
G3's work sits inside commits filed elsewhere (`b87bc4c37`, `60d42defa`, `06acfa09d`; `f72508325`).

---

## 5. What bringing each job into 2.0 would take

2.0 never calls a model in the prototype: AI work is a rule behind one swappable function, listed in `lib/services/registry.ts`.
2.0's migrations are additive (drizzle, next would be `0124`).

### G1 · Suggest sub-categories — the one generic job worth bringing

| | |
| --- | --- |
| Where | Company › Price book › Items, the bulk bar (`components/company/price-book/price-book-items.tsx` `bulk`), after Set category. The review is the house `Dialog` with rows in the pattern of the quote editor's Match N lines review (`components/quotes/editor/items/match-book-dialog.tsx`). The write is one server action, e.g. `setPriceBookSubCategories(picks)` in `app/company/price-book-actions.ts`, through the same rule as the other bulk changes (`runsBook`, REG-653), one History row each (`logBookChange`), one Undo snackbar for the batch. |
| Schema | None. `price_book_items.sub_category` exists (0123). 2.0 has no per-trade list; the "existing" sub-categories of a trade are the distinct values already on the studio's items in that trade. |
| Slot | A new `rule` entry in `lib/services/registry.ts`, e.g. key `sub-category-suggest`, swap `suggestSubCategories(items, book)` in a new `lib/company/price-book-sub-category.ts`, env `OPENROUTER_API_KEY` (1.0: `google/gemini-2.5-flash` via OpenRouter), v1 `src/lib/price-book/subcategory-suggest.ts`. A real model takes the same input and answers the same output. Not metered, as in 1.0. |
| The rule | For each ticked item with a trade and no sub-category: compare its name and description with the studio's items **in the same trade that already have a sub-category**, by the words the X-Ray and the book match already use (`tokens` and `sameTrade` in `lib/quotes/line-words.ts`). Propose the sub-category of the closest item above a threshold (the book match's `CLOSE_MATCH` is 0.5); with no close item, no suggestion — the box is empty to type in or skip. The rule only ever proposes a name the studio already uses in that trade; it never invents one (1.0's model may; its no-key stand-in invents "General"). Proposed first, nothing written until Apply. |
| Size | **S** (one rule file, one dialog, one action, one bulk row, a probe). **M** if Vicky also wants a list of sub-categories per trade in Settings › Trades. |
| Visible, so Vicky's | The bulk row's words, the dialog (title, the skipped count, each row, the empty box's words, Apply), the snackbar. 1.0's words are a starting point; 2.0 spells it "Sub-category". |

### P1 · Partner API — if a second partner ever comes

| | |
| --- | --- |
| Where | Company › Integrations, a card per partner (grant, scopes, disconnect), on the house card of `components/company/integrations-view.tsx`; the routes under `app/api/partner/v1/*` listed in the registry as `route` entries, each behind its own secret like `/api/webhooks/*`. |
| Schema | `integration_partners`, `studio_partner_grants`, `partner_api_audit`; `leads.external_lead_id`. Who sees leads and the stage rules already decide what a partner may read and move. |
| Slot | `route` entries; the partner registry is platform data (who OpenMaison lets in), not a studio setting. |
| Size | **L** (13 routes, signing, scopes, cursor paging, audit, the card). |

### L1–L9 · Livspace itself — only if Livspace comes to Singapore studios

| Job | Where in 2.0 | Schema | Slot | Size |
| --- | --- | --- | --- | --- |
| L1 connection | `lib/livspace/*` server only | an audit table | `provider` `livspace` (token + gateway), env as §3 L1 | M |
| L2 the 3D tool | a project's Design › Designs (`components/projects/designs/*`, `lib/projects/designs.ts`) and the quote's Items; 2.0's own 3D Space Planner (`/planner`) stays the studio's tool | `livspace_designs` | `provider` `livspace-3d` — the prototype can't host Livspace's tool; a stand-in opens nothing and says so, or replays one recorded export | L (hosted mode, proxy host and streaming are infrastructure) |
| L3 export → lines | `app/quotes/items-actions.ts`, rooms → sections | `livspace_design_exports`; `quote_items.source`, list price | `route` (the inbound export), `provider` for catalogue prices | M |
| L4 lines in the quote | the Items table; a read-only source lock beside `keepsItsLines` in `lib/quotes/policy.ts` | `quote_items.source` · `list_price_minor` | — | M |
| L5 · L6 orders and fulfilment | Company › Finance › Money out: a Livspace order is a purchase order to the vendor "Livspace" (`/po/<token>`, Mark delivered, `cost-po-late`) | `livspace_orders` + items + events + requests | `provider` `supplier-orders`, a `route` for Livspace's events | L |
| L7 portal deliveries | a new portal section (`components/portal/*`) | — | — | M, a new screen |
| L8 Passport, L9 help, L10 incentive | — | — | — | leave out |

---

## 6. Things found on the way

- **Two migrations numbered 521** in 1.0 (§1). Whoever merges PLG, Qanvast and this branch renumbers one.
- **The Digitizer, not Quote Editor v2, is the Livspace editor** (`973670d8b`, D2b). 1.0's Quote Editor v2 is the one that descends
  from 2.0's editor; this branch calls it "unfinished PLG work". Anything ported from L4 would be re-drawn on 2.0's editor anyway.
- **Livspace's finance team works inside OpenMaison's `/admin`** (`/admin/livspace/payments`, D23): OpenMaison staff pages approve a
  studio's payment to a supplier. 2.0 has no `/admin` (Vicky excluded Platform admin).
- **A possible 2.0 echo of `14710aff1`**: a lead moved to Contacted by a Flexible drag, then opened in the Move stage window, may show
  an empty, locked Log 1 that fails validation when the studio adds a new log. Not run in this audit; one probe in 2.0 would tell.
- **Size.** 88,412 added lines and 240 test files in six days, against 2.0's whole Price book module.
- **The 3 Nov ledger's count** was one high: 87 commits to `06acfa09d`, not 88.
