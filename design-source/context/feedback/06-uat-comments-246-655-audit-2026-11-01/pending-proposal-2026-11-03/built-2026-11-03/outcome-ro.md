# RO — a studio's own roles and one member's exceptions · outcome (the pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-RO` (from `d3cb40e5`, uncommitted). Register rows REG-4920…4930 in `reg.md` beside this file.
Probe `design-source/verify/pending-calls/verify-pc-ro.cjs` (58 / 58). Shots banked in `design-source/verify/pending-calls/ro/` (and `$U/RO/shots/`).

## 1 · Rows (the cards)

### p1-b1 — A studio's own roles, and one member's exceptions · **built**

What the card asked (its `proposal`): "The same table becomes the editor, for Owners: each role's column takes a tick box per action (the Designer
column shown), and the help reads 'Tick a box to change it for every member with that role — the Owner keeps everything.' New role, under the help,
makes a role from a copy of another, with its own name. On Company › Members a member's Role box reads 'Designer · 1 exception', set from the same
Role menu. Every tick saves with Undo; a box the app can't allow (an Owner-only rule) rests and says why on a tap." 1.0 (PLG): a role permission
matrix + member overrides, every action checked against it (`resolveCanPerformAction` / `resolveEffectivePermissions` in
`src/lib/access-control.ts` on `origin/deployment/plg` — read: role grants, then the member's override, most specific wins, a missing key falls
through to the tag rule). REVERSES REG-1824 (the editor his Q-40 held).

Built:
- **The one resolver** `lib/settings/role-resolve.ts` (pure, client-safe, no imports): `override(who, key)` = the member's own exception → their
  role's tick (a studio role's, else the built-in role's) → undefined (the app's rule); `allows(who, key, builtin)` · `blocks(who, key, builtinBlock,
  rule)`. Only deltas are stored, so **with nothing customised every rule answers exactly as before** (the regression below and the probe's first
  checks). Nothing is ever read for an Owner. The studio's table is read once a request and installed for the rules (`lib/settings/role-table.ts`
  `loadRoleTable`, called from `sessionMemberId` — every gate asks who the member is first; `refreshRoleTable` after a change) and installed in the
  browser by the shell and the editors' frame (`lib/settings/role-install.tsx`), so a page's buttons and the server agree.
- **Custom roles** stand on a built-in role: `members.role` keeps the built-in role the studio role was copied from (so the ~150 places that read a
  role as the app ships it — `role === 'Manager'` teams, `onLeads`, `opensPath`, cost sight — read the same), `members.custom_role_id` names the
  studio role, whose own ticks the resolver reads.
- **The table as the editor** (`app/settings/studio-settings.tsx`, `lib/settings/role-editor.ts`): ticked = the role does it (Yes, or within its
  reach — "Their own" in grey beside the box, as drawn); unticked = it doesn't, or only by a route set elsewhere, said beside the box ("Submits for
  approval", "If the backup approver", "When sent to them"); ticking such a box = does it itself, as an Admin does. Each column's reach is worked out
  by the same rule functions the app enforces with that column's ticks in place (`columnReach`, `withRoleTable`), so the table can't drift from the
  server. Tick → saves at once, "Saved for every Designer" with Undo. The card's help word for word. **New role** under the help (copy of another,
  never the Owner's; its column joins the table). **The pencil by each column's name** (drawn on the Designer column): Rename (studio role) · Copy as
  a new role · Put back the app's rules (Undo) · Delete role (refused while held, Undo).
- **Resting boxes** say why on a hover or a tap (house Tooltip), and the server refuses each in the same words — see REG-4924.
- **Company › Members** (`components/company/member-role-field.tsx`): the Role box reads "Designer · 1 exception" with the card's tooltip "Also
  approves quotes — beyond a Designer"; the menu lists the studio's roles after the six and ends on **Exceptions…** (Owner only) → "{Name}'s
  exceptions": the role's tickable actions by area, each a box that saves with Undo, differing boxes saying "Beyond a Designer" / "Unlike a
  Designer". Exceptions go both ways (give / take away); never for an Owner.
- Reaches everywhere a role's ability shows: every page that computes a routed rule on the server (canApprove, the quote editor's payment lock,
  folders' New folder, a template's Publish, project ending's verbs, Finance's flags…) or in the browser (Delete in the lists, folder / template
  menus) reads the same resolver; Admins and everyone else read the table as enforced (incl. studio-role columns); ⌘K finds the editor by its new
  words; the ghost draws the folds and an Owner's New role; a phone gets the studio roles' menus under the card's head.

What was verified on the server (the probe, each by a crafted call with that member's own code-signed session): with nothing customised a Designer's
New folder is refused and a Designer is no approver; Designer · folders ticked → Sarah's call makes a folder; unticked → refused again; a studio role
"Site lead" (from a copy of Designer) with folders ticked, given to Germaine on Company › Members → Germaine's call is allowed while Sarah's is still
refused; Michelle's exception "approves quotes" → the server reads her as an approver, Sarah still not; Hui Min's exception taking folders away →
the server refuses her while the Owner still may; the Owner's column and an exception for an Owner, an Owner-only row and the studio's rules are
refused on the server; an Admin's tick is refused ("Only an Owner changes what each role can do").

### c02-pages — Studio notifications and Roles & access fold by area · **built (Roles & access only — Studio notifications is SX's)**

"Roles & access: the table's area captions, already there, become folds with their counts ('Projects · 31 actions'), Studio open: about 2,400 px."
Built as drawn: chevron · caption · "· n actions"; Studio open, and any area holding a change from the app's rules (the card's own rule for the
notifications half, applied here generically); the rest folded; **Open all** at the card head's end (gone once every area is open — the card names no
"close all"). The rows of a folded area stay on the page (`hidden`), so every cell stays one press away and a reader's text is unchanged. 1440: the
page is **2,538 px** (was 8,292). Ghost: Studio open, the other areas as folded captions. Phone: the folds over the stacked rows.

## 2 · Questions for Vicky (held to the end)

1. **The studio's rules and its team rest** (Change the studio's settings · members and roles · a member's details and PayNow · the lead set-up ·
   the studio's compliance · the Qanvast listing · the clients' automatic messages · the About page). Read: the drawing shows boxes on the Studio
   rows, but the card names Owner-only rules as resting, and these pages are gated as one page (`canManage`, Company › Profile's `canRun`) — a box
   here would need each page to split its flag, and a Designer given "settings" could switch approvals off for everyone. Built: resting, "The
   studio's rules and its team stay with Owners and Admins." **Recommendation: keep them resting.**
2. **The project-team rows rest** (31 rows that follow who works on the project — change, schedule, choices, VO, hold, client, floor plan, tickets,
   messages, compliance, 3D layout, contractors, posting an update, handover, POs, bills, expenses, invoices, commission asks, portal access, a
   project's money and costs). Their gate is one shared check (`mayChangeProject` / `worksOn`) at ~80 call sites in Projects' and Finance's actions,
   which PX is changing this round. Built: resting, "Follows who works on the project." **Recommendation: route them after this round lands** — the
   check takes its row's key (`allows(viewer, key, worksOn(...))`) at each call site; then they become boxes.
3. **Client payments' three rows rest** (record · confirm · reverse) — PX's c01b reworks those verbs this round. **Recommendation: route after it
   lands.**
4. **Rows whose screen flag is the books' role, not the row**, rest with "The app's own rule decides this one": Pay commission · credit notes ·
   Xero · See commission · Workload / Reports › Projects · project capacity · AI usage. **Recommendation: route when a studio asks.**
5. **A "Submits for approval" box** reads unticked; ticking it lets the role do it without approval. There is no box for "can't even ask".
   **Recommendation: keep** (the ask is the studio's approval rule, set where the approval is).
6. **Exceptions are an Owner's**, as the editor is (Admins see them, greyed with the reason). **Recommendation: keep.**
7. **A studio role's name** shows on Company › Members, in the table and its counts; elsewhere (View as, pickers, a public profile, the Who sees
   costs card's counts) the built-in role it stands on shows. Cost sight follows that built-in role's switch (the card keeps that card as it is).
   **Recommendation: keep for now**; name studio roles in View as later if studios use them.
8. **Role changes leave no Activity line or bell row** (none in 1.0's matrix either; the rows carry who changed them and when).
   **Recommendation: none.**

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| A role's tick box per action | Settings › Roles & access › What each role can do (Owners) | ✓ · — · words, read-only | a box on every routed row, Undo; today's mark + a reason on the rest |
| The help line (Owner) | the same card | "…Roles are fixed; a member's role is set under Company › Members." | the card's words |
| The help line (everyone else) | the same card | "Roles are fixed; …" | "— and an Owner's ticks. A member's role and exceptions are set under Company › Members." |
| New role | under the help (Owners) | — | a text button → New role dialog |
| A column's pencil | each role's column head (Owners; not the Owner's) | — | its menu: Rename · Copy as a new role · Put back the app's rules · Delete role |
| A studio role's column | the table | six columns | the six, then the studio's own |
| Area captions | the same table | captions | folds with "· n actions"; Studio open; Open all |
| A studio role's menu on a phone | under the card's head (≤767) | — | name + pencil |
| A role head's pencil on a tablet | the table's head (768–1024) | — | under the name; past six roles the tracks widen and the table scrolls in the card |
| The Role box | Company › Members, each row | "Designer" | "Designer · 1 exception" + its tooltip; studio roles in the menu; Exceptions… at its foot |
| A member's exceptions | Company › Members › Role › Exceptions… | — | dialog, by area, a box per action with Undo |
| ⌘K | What each role can do | its words | + new role · custom role · own roles · exceptions · tick box |

**The gates routed through the resolver** (row · the rule · its call sites given the member):
- *Leads* — Delete a lead: `deletesLeads` (`lib/settings/roles.ts`) ← `assertCanDelete` (app/leads/actions.ts, every delete / restore / delete forever),
  the listing's `canDelete` (app/leads/workspace.tsx), the lead page's Delete (app/leads/[id]/overview.tsx). Reports › Leads: `readsLeadReports` ←
  app/company/reports/[tab]/page.tsx, the listing's Insights button, the lead page's Response time door.
- *Quotes and contracts* — Approve a quote: `isApprover(id, role, 'approve')` (lib/settings/queries.ts — every caller already passes the member's
  id). Change a quote's payment schedule (+ answer the asks): `changesPayments` · `answersPaymentAsks` (lib/settings/types.ts) ← payments-actions,
  payment-change-actions (6), quotes/actions (revise), leads/quotes-actions (apply defaults), payment-changes-server, the dashboard's asks,
  payment-templates (3, the maker too), payment-templates-actions, the quote editor's lock. Delete a quote: `canDeleteQuote` (lib/quotes/policy.ts).
  Delete a contract · Move a studio-signed contract back: `canDeleteContract` · `unsignBlock` (lib/contracts/policy.ts). Countersign:
  `mayCountersign` (lib/contracts/countersign.ts). Delete an X-Ray comparison: `canDeleteComparison` (lib/xray/policy.ts).
- *Templates and the price book* — Publish a quote template: `isApprover(…, 'publish')` ← app/company/templates-actions.ts (3), lib/templates/
  queries.ts. The price book (approving proposals and the sections follow): `runsBook` (lib/company/price-book-rules.ts, every caller passes the
  viewer). Folders: `folderBlock` (lib/company/folder-libraries.ts). Move a template into a folder (its author's rule): `templateChangeBlock`
  (lib/company/template-rules.ts).
- *Design tools* — `designChangeBlock` · `roomDeleteBlock` · `materialChangeBlock` (lib/visualizer/policy.ts), `folderChangeBlockFor('visualizer')`.
- *Client portal* — set-up: `mayRunPortal(who)` (lib/portal/model.ts) ← app/portal/sections-actions, studio-actions, the test-client preview route,
  lib/portal/queries (the page's `mayRun`).
- *Studio* — Read every sent message: `readsStudioMessages` ← app/notifications/outbox-actions.ts.
- *Projects* — New project: `mayCreateProject`. Approve an update: `mayReviewUpdate` (+ `publishesAtOnce`). Approve a handover · reopen · delete /
  restore / delete forever (+ make it again): `reviewsHandover` · `reopensProject` · `deletesProject` ← app/projects/ending-actions (12), lib/projects/
  queries, handover, the lead page's remake. Answer the schedule's asks (Done at once, Share at once, Ask for more time follow it): `answersSchedule`
  · `doneAtOnce` · `sharesAtOnce` · `asksForTime` ← app/projects/schedule-actions (14), lib/projects/queries, schedule. Contractors' Leader checked
  and Workload › Contractors: `checksCrew` · `seesContractors` ← contractor-actions (7), lib/projects/contractors (3).
- *Client payments* — Void an invoice · record a client's VO approval: `voidsInvoices` · `marksVariationApproved` ← app/projects/money-actions (4),
  lib/projects/money-queries, lib/quotes/editor, app/quotes/actions (`variationStatusBlock` now takes the member).
- *Costs* — cost figures: `seesCostFigures`. Approve a PO (a bill's OK follows it; an approver's own PO / bill never waits): `approvesPo` ·
  `approvesBill` · `poWaits` · `billWaitWhy` ← po-actions (3), cost-actions, the Finance flags (lib/finance/queries `viewerFlags`), lib/projects/
  queries. Approve an expense (`expenseWaits` follows): `approvesExpense` ← cost-actions, use-costs, repeats-server. Pay out: `paysOut` ← cost-actions
  (4), po-actions (2), lib/finance/queries (2). Change a vendor (marking a contractor follows): `changesVendor` ← vendor-actions (5), the flags.
- *Profit and commission* — Set rates and answer asks: `runsCommission` ← app/finance/books-actions (6), commission-actions (3), lib/finance/books
  (`sets`, 2).

**Left (resting), and why:** see §2 1–4 (the studio's rules and team; the project-team rows; client payments; the books-flag rows), plus by nature:
the Owner's column, the Owner-only rows (make an Owner, buy credits, set amounts, the plan), the rows Who sees leads / Who sees costs and margins
decide (kept as they are — the card's `keeps`), rows every member has (pick a schedule, personal items, use AI, start a 3D layout, add a vendor), and
an area closed to Accounting / Marketing (their pages' gate, `opensPath`).

## 4 · The guard and the probes

The guard (`guard.mjs diff $U/w10/guard-before.json $U/RO/g.json`): ✓ pages none gone · ✓ server actions none gone · ✓ handles none gone · ✓ keys
none gone · 18 new handles.

`npx tsc --noEmit -p .` clean · `npx eslint` clean on every folder touched · `npm run design:lint` ✓ nothing new.

**Probes** (production build on `$U/RO/build.db`, each on a fresh copy of the round's base migrated to 0123, through the limiter):

| id | result | restated |
|---|---|---|
| **pc-ro** (new) | 58 / 58 | — |
| st-r1 · st-r2 · st-r3 (Settings) | 71/71 · 41/41 · 33/33 | st-r1 failed once at 768 (a role head ran 19 px past its column with the new pencil) — fixed in the code (the pencil steps under the name on a tablet; past six roles a tablet's tracks widen and the table scrolls inside the card), not in the probe |
| pm2-s44o (Marketing) | 56 · 0 | `openRoles` presses Open all (the lead set-up row sits in the folded Leads area). Its three email-logo lines need `OPENMAISON_DEV_PREVIEWS=1` (CLAUDE.md) — green with it |
| pm2-s41b1 (cost sight) | 110 · 0 | — |
| pm2-s06 (Accounting) · ks · pj-gap-f1 · pm-c | 83 · 29 · 85 · 36, all green | — |
| pm2-s01 · pm2-s09 · pm2-s37 · uq-r7 · uq-qs1 · ke · dane-p2b · pb-r2 | all green (84 · 79 · 84 · 50 · 69 · 31 · 57/57 · 41/41) | dane-p2b `openRoles` and pb-r2 press Open all before clicking / scrolling to a folded row |
| cr-r4 · pj-r5 · pj-r6 · uq-r8 | 43 · 93/93 · 83/83 · 59, green after restating | cr-r4 presses Open all before reading the table's words; pj-r5 · pj-r6 `openRoles` press Open all; uq-r8 reads "When the studio signs" in ⌘K's own panel (the folded Countersign row's link carries the same words, out of view, and `getByText().first()` found it) |
| ct-r4 · xr-r4 · folders-galleries · viz-studio | 30/30 · 33/33 · 44/44 · 37 | — |

Every restated line says `(the pending calls build 2026-11-03, a deliberate change) c02-pages: …`; no functional check was weakened. The other
no-op `openRoles` (pm-i · pj-fix-E · pj-r7 · pm2-s14, not in probes.cjs; pm2-s01 · pm2-s06 · ks · ke, green either way) now press Open all too, so
any of them reads the folded table as the open one it was written for (`node --check` on each).

## 5 · Requests (files I don't own — the hunks are already in the worktree, each the smallest that routes its gate; land with care beside the owners')

- **Probe line** (`design-source/verify/regression/probes.cjs`): `add('pc-ro', 'pending-calls/verify-pc-ro.cjs', { args: ['$DB', '$L/shots', '$BASE'] })`
- **Probes restated** (the pending calls build 2026-11-03, a deliberate change — c02-pages folds the roles table's areas): every probe's no-op
  `openRoles` now presses Open all (dane-p2b · pm2-s44o · pj-r5 · pj-r6 · pm-i · pj-fix-E · pj-r7 · pm2-s01 · pm2-s06 · pm2-s14 · ks · ke · pb-r2);
  `pb-r2` and `pj-r7` also press it before scrolling to a folded row; `cr-r4` before reading the table's words; `uq-r8` reads ⌘K's result in its own
  panel. All under `design-source/verify/` (Vicky's folder — the orchestrator lands them).
- **SX** — `components/shell/app-shell.tsx` (`loadRoleTable` in its Promise.all, `<RoleTableInstall>` first inside `SnackbarProvider`);
  `components/company/members-view.tsx` (its Role box → `<MemberRoleField …>`, the `roles` prop); `lib/global-search/model.ts` (the roles card's words).
  `app/company/members/(list)/page.tsx` passes `roles={await fetchMemberRoles(…)}`.
- **QE** — `lib/quotes/policy.ts` (`canDeleteQuote` through `allows`); `app/quotes/actions.ts` (`variationStatusBlock(…, who)`, the 4 callers pass the
  member, the revise's `mine` select takes `id`); `app/quotes/payments-actions.ts`, `payment-change-actions.ts` (pass the member);
  `components/quotes/editor/quote-editor.tsx` (`paymentsLocked = !changesPayments(me, rules.paymentLock)` + its import).
- **QA** — `lib/company/price-book-rules.ts` (`runsBook` through `allows`); `lib/company/payment-templates.ts` (pass the member / the maker);
  `app/company/payment-templates-actions.ts`.
- **QP** — `app/company/templates-actions.ts` (`isApprover(…, 'publish')` ×3); `lib/templates/queries.ts` (the same, 1); `lib/company/template-rules.ts`
  (`templateChangeBlock` through `blocks`).
- **PX** — `lib/contracts/policy.ts`, `lib/contracts/countersign.ts`; `lib/projects/{policy, updates-model, handover-model, schedule-rules,
  invoices-model, contractors-model, contractors, handover, queries, schedule, money-queries}.ts`; `lib/finance/{rules, queries, books,
  repeats-server}.ts`; `app/projects/{ending, schedule, money, contractor}-actions.ts`; `app/finance/{books, commission, cost, po, vendor}-actions.ts`;
  `components/finance/use-costs.tsx`. Each: the rule takes `who` and reads `allows(who, '<row>', <its rule>)`; a call site passes `x` for `x.role`.
- **LD** — `app/leads/[id]/overview.tsx` (Delete → `deletesLeads(detail.viewer)`, the remake's lock → `deletesProject(detail.viewer)`, the
  Response time door → `readsLeadReports(detail.viewer)`).
- **Nobody's this round** — `lib/db/session.ts` (`sessionMemberId` loads the table), `app/(editor)/layout.tsx` (the installer), `app/leads/{actions,
  workspace, quotes-actions}.ts`, `app/company/reports/[tab]/page.tsx`, `app/notifications/outbox-actions.ts`, `app/portal/{sections,studio}-actions.ts`,
  `app/my/[slug]/preview/route.ts`, `lib/portal/{model,queries}.ts`, `lib/visualizer/policy.ts`, `lib/xray/policy.ts`, `lib/company/folder-libraries.ts`,
  `lib/dashboard/inbox-queries.ts`, `lib/quotes/{editor,payment-changes-server}.ts`, `lib/db/{schema,baseline}.ts`, `scripts/snapshot-baseline.ts`.
- **`FROM-1.0-TO-2.0.md`** (the orchestrator's): under Settings / Accounts › Roles & Permissions — "1.0's role matrix and member overrides
  (`resolveCanPerformAction`) → Settings › Roles & access › What each role can do (an Owner's tick boxes, New role) + Company › Members › Role ›
  Exceptions…; one resolver `lib/settings/role-resolve.ts`; a PLG studio's custom roles port as `studio_roles` (base = the nearest built-in role) +
  `role_permissions` deltas, member overrides as `member_permission_exceptions`; 1.0's action slugs map to the rows' keys (`lib/settings/
  permissions.ts`) — the port's map is the developers'."
- **CLAUDE.md Map / DESIGN.md** (Vicky's): a line for the roles editor (the files above).

## 6 · Migration / repair

Schema (`lib/db/schema.ts`), generated here as `drizzle/0123_pending_roles.sql` (the orchestrator regenerates one `0123_pending_calls`):
- `studio_roles` — id · name · base_role · copied_from · created_by · created_at · updated_at
- `role_permissions` — id · role_key · perm_key · allowed · updated_by · updated_at (unique role_key + perm_key)
- `member_permission_exceptions` — id · member_id · perm_key · allowed · updated_by · updated_at (unique member_id + perm_key)
- `members.custom_role_id`

All empty in the base (the app's own rules); added to the baseline's lists (`lib/db/baseline.ts`, `scripts/snapshot-baseline.ts`) so a Reset
clears them. **No repair** (R199 not needed — the built-in roles work with no rows). Applied to `$U/RO/{lane,build}.db` and `run/{base,empty,noleads}.db`.
