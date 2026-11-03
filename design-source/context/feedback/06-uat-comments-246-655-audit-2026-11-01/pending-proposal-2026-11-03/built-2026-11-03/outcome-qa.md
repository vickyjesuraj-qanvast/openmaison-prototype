# QA — Quotes: approval, the client's links, downloads, exports and the Price book (the pending calls build, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-QA` from `d3cb40e5`, uncommitted. Seven cards, all **built**: `c25` · `c26` · `p1-c2` · `p1-c5` ·
`c27` · `c02-r203` · `p1-c8`. Register rows REG-4800…4814 (`$U/QA/reg.md`). Probe `design-source/verify/pending-calls/verify-pc-qa.cjs`
(98 / 98 on a production build, its DB left as found). Shots banked under `design-source/verify/pending-calls/qa/` (23 shots: each card at 1440 and 390 where it has a screen — c27 is a file, its two
downloaded sheets are banked beside them, `c27-leads.xlsx` · `c27-items.xlsx`).

## 1 · Cards

### c25 — Their manager approves each designer's quotes — **built**
- 1.0 (dyel/quote-approval-gate 5f1517cf9): a map of who approves whom; no manager / an inactive one → the owners; only that approver may approve.
- **Built as drawn.** Settings › Quotes & pricing › Quote approval › Who approves gets the third card **"Their manager"** with the card's help line
  (`QUOTE_APPROVER_OPTIONS`, `quote_rules.approver = 'manager'`; Owners/Admins choose it, the plan lock as the others). A new route kind
  `manager` (`managerOf` · `approvalRoute` in `lib/quotes/approval-route.ts`): a Designer whose Company › Members "Reports to" is an active
  Manager → that Manager; a Designer with no Manager (or an inactive one, or one no longer a Manager) and a Manager's own quote → the Owners and
  Admins. Send for approval names him: "James — Your manager — you report to James on Company › Members", "An Owner or Admin can approve it too.
  Send to an Owner or Admin instead" (and "Send to James instead" back), "Note for James". The server reads the route again
  (`serverRouteOf` in `lib/quotes/approval-route-server.ts`, called from `sendQuote` and the status menu in `app/quotes/actions.ts`): the quote is
  named to James (`approver_id`), James alone hears the bell, his Approvals chip / Dashboard / bar count it (they already read `approver_id`), the
  bar says "Waiting for James", James has Request changes · Approve, anyone else is refused in the rule's words.
- **Reaches:** the Preview's Send (same dialog), the Quote screen's Next line on a phone ("James, your manager, checks it"), variation orders
  (the same route), ⌘K (the Quote approval card's words), the ghost (reads the options). Who may do what's Managers' line is RO's file —
  **Request R1**.

### p1-c2 — More than one backup approver — **built**
- PLG: several named approvers beside the Owner.
- **Built as drawn.** "Backup approvers" with the card's help; the same select takes several members (TextField trigger + the house PortalMenu
  with tick rows; each tick saves with Undo); stored `quote_rules.backupApproverIds` (a list; the old `backupApproverId` read as a list of one,
  and still written as the first for older readers). Every reader takes the list: `approves` / `isApprover` (approve a quote, publish a template,
  answer a template submission), the bell (`approverIds`, active members only), the studio's names in Send for approval, Your profile's notices,
  Company › Members' data (`backupApproverIds` added beside the old field). **The first to answer decides, the others' rows clear:** approving or
  sending back (bar, Quote screen, status menu) marks every other approver's "needs your approval" row for that quote as read
  (`settleApprovalRows`). ⌘K card renamed "Backup approvers".
- Roles & access's line "{name} is the backup approver" now gets every name ("James and Germaine") — its plural and the "If a backup approver"
  reach label are RO's file — **Request R1, R2**. A deactivated backup approver stays on the list, inert (no bell, no name, no sign-in) until
  reactivated; Members' deactivate/Undo to move the list properly is SX's file — **Request R3, R4**.

### c26 — Hold Download PDF and print until a quote is approved — **built**
- 1.0 (Dyel's gate): an unapproved quote can't be downloaded, printed or opened in the PDF pop-out; VOs left out.
- **Built as drawn.** The switch under Quote approval while Required: label "Downloads", "Hold Download PDF and print until a quote is approved ·
  its maker sees why; whoever approves it is never held" — off by default, Owners/Admins (`quote_rules.holdDownloads`). The rule
  (`heldFromDownloads`): switch on, approval required, not a variation order, Draft or Waiting for approval, and the viewer can't approve it
  (`mayApprove`: Owners, Admins, backup approvers, the member it was sent to are never held). Words `holdWords`: "Waits for James’s approval — it
  opens once it’s approved" (the member it was sent to, or the one a Draft's route names; else "Waits for approval — it opens once it’s approved").
  Where: the Preview's Download PDF disabled + the house tooltip (hover or tap); the touch bar's download; the phone viewer's Download and the ⋮'s
  Share PDF; the editor's ⋮ › Download as PDF · Export · Print grey with the words under them (like Share a view-only link); the phone's ⋮ rows
  answer with the words (snackbar) — **Request R6** greys them as the desk's; `?print=1` reads on and never prints (the page route);
  the lists' Download as PDF asks first (`quoteDownloadHold`) and Download as Excel is refused (`quoteItemsSheet`), both in the hold's words; the
  PDF route answers 403 with them. Approval releases it; Revise (back to Draft) holds it again.
- Not reached: the Items card's own "Export" link in its Add Item row — QE's file — **Request R5** (the ⋮'s Export is held).

### p1-c5 — A code before the client's quote link opens — **built**
- PLG: an SMS code before `/quote/<token>` opens.
- **Built as drawn.** Settings › Quotes & pricing gets the card after Signing links (the Contracts card): "A code before a quote opens", its help,
  one switch "Ask the client for a code" (`quote_rules.askCode`, off by default). On, `/confirm/<token>` and `/quote/<token>` first show the
  portal sign-in's own code step (its classes and pieces): "Your quote from Demo Studio", "Enter the 6-digit code we sent to 9823 0785 to open
  quote OM-10007.", six boxes, the stand-in's line, Open my quote, the resend clock, Not your number? → Use another number (the lead's mobile or its
  second client's — "only the numbers your studio has added"). The code goes through the one sign-in provider (stand-in: any six digits; 1.0's
  limits with a real one). Six digits open the quote's links for this browser for 30 days (`quote_link_sessions` + httpOnly cookie `om_qcode`,
  `lib/quotes/link-code.ts`, `app/quote/code-actions.ts`). Nothing of the quote reaches the page before its code; the chat's link card says only
  "Quote {number}" while the code is asked (`lib/link-cards/queries.ts`); the confirmation link's actions refuse a browser without the code
  (`byConfirmKey` in `app/quotes/actions.ts`); the studio's own browser is never asked (the "Viewed" rule, `isStudioVisit`). Loaders draw the
  code step's ghost for a browser that met it last time (`om.shape.quote-code.first`).
- "a PLG studio that has it today starts with it on" is a port rule — **Request R9**. Cookie Policy row — **Request R8**.

### c02-r203 — The view-only link: one badge, "View only" in the card — **built**
- **Built as drawn.** The top bar shows `PrivateLinkBadge` (the lock and "Private link"); the card's first line "OM-10007 · Version 1 · 3 pages ·
  View only", the phone's total card "OM-10007 · Version 1 · View only"; the sentence, Download a copy, Message {designer}, the paper unchanged;
  the ghost's badge width follows.

### c27 — Excel exports that open as real numbers, with a proper header — **built**
- 1.0 (port/urbanhome-ready 36e513dbc): a styled sheet, numbers as numbers, a bold dark frozen header with filters, sized columns, quote totals.
- **Built as drawn, in the one writer** (`buildTable` → `xlsx` in `lib/leads/export.ts`): number / money / qty / % / date cells (`sheetTypeOf`
  reads a column from its heading and values; phones, ids, codes stay text by heading; a code with a leading zero stays text), formats
  `#,##0` · `#,##0.00` (`#,##0.00##` when a value carries more than cents — ready for QE's part cents) · `0"%"` · `dd mmm yyyy`; row 1 bold on light
  grey, frozen, with filter buttons (autoFilter + its defined name); columns sized to content up to 50; values only; no title band; the style
  part written by hand (no library). The quote sheet (`lib/quotes/items-export.ts`): sections bold on grey, `# · Item` frozen, and after a blank
  row (outside the filter) Subtotal · discounts · GST n% · Total from the quote's own totals — per grade on a two-grade quote (the chosen one's
  once picked). The reader (`lib/xlsx.ts`) learns date cells (style part → d/m/yyyy). Every Export dialog takes it (leads, tasks, a quote's
  items from the lists and the editor, the Price book, reports, Money in, Plan, Qanvast Ops); CSV/XLS/PDF unchanged.
- Verified: the downloaded leads file and OM-10001's Download as Excel read cell by cell (types, formats, freeze, filter, widths, Total =
  `amount_minor`), 2.0's reader reads it back (dates d/m/yyyy through `readDate`), and the import wizard takes the exported file ("Found 31 rows").
  The editor's own Export gets the totals once QE passes the pricing — **Request R5**.

### p1-c8 — SKU, sub-category and a private note on a Price book item — **built**
- PLG: SKU, sub-category, internal notes; "Carry price-book subcategories onto quotes" on by default.
- **Built as drawn.** Under Website link, the "More details" fold (the dialog's own fold piece): SKU · Sub-category · Internal note with the
  card's helpers; folded on an item with none, open on one that has any. Saved (`price_book_items.sku · sub_category · internal_note`), bounded
  (40 · 60 · 500), in History (BOOK_FIELDS), Bring back / Undo, carried by Duplicate; never copied onto a quote line, never on a client page.
  Search by SKU: Company › Price book, ⌘K. A line from the item added into its trade's section lands in the sub-section named for its
  sub-category (found by name, else made at the section's end) — `subSectionFor` in `createQuoteItem` (`app/quotes/items-actions.ts`, the
  allowed hunk); not at a place picked inside a section; only inside a top section.
- The quote's Add Item box and Price book dialog search by SKU are QE's files — **Request R7**.

## 2 · Questions for Vicky (held to the end)
1. **p1-c5 — the studio's own browser skips the code.** Built: a browser that has opened a studio page (the rule "Viewed" already reads) opens the
   quote link straight away, so a member checking a link isn't asked. Reading 2: ask everyone, so the studio sees exactly what the client sees
   (a demo in the same browser would then need any six digits). Recommendation: keep the skip; a private window shows the client's view.
2. **p1-c5 — the chat's link card while a code is asked** carries only "Quote OM-10007" (no title, no client name), as the page carries nothing
   before its code. Reading 2: keep the title and client in the preview (the chat is the client's). Recommendation: keep it quiet.
3. **p1-c5 — how long a code lasts:** 30 days per browser per quote (the portal's session length). Recommendation: keep.
4. **c26 — a Draft's words name the person its route would send it to** (a Designer's manager, the one other member on the lead); with the studio's
   approvers or a pick still to make: "Waits for approval — it opens once it’s approved". Recommendation: keep.
5. **c27 — quantities on a quote's sheet show two decimals** (the card's "money and quantities … two decimals": 1 shows 1.00). Reading 2: whole
   quantities without decimals. Recommendation: as the card says (two decimals).
6. **c27 — the two-grade totals** are three rows per grade ("Subtotal · E1 board", "GST 9% · E1 board", "Total · E1 board", then E0).
   Recommendation: keep (a grade's GST and subtotal differ too).
7. **p1-c8 — "More details" is the house fold's text button** (the dialog's own How the Price book works piece, secondary tone); the drawing shows
   it in ink. Recommendation: keep the house piece.
8. **p1-c8 — the sub-section rule** applies when the line goes into its trade's section (the Price book modal, a section's foot); a pick at a
   place (a row's +) lands where asked. Recommendation: keep.

## 3 · Ledger (what moved or is new)
| What | Where | Was | Now |
|---|---|---|---|
| "Their manager" card | Settings › Quotes & pricing › Quote approval › Who approves | two cards | three |
| Downloads switch | same card, under Who approves (while Required) | — | new, off by default |
| Backup approvers select | Settings › Quotes & pricing (#backup-approver) | "Backup approver", one member (select) | "Backup approvers", several (trigger + tick menu) |
| A code before a quote opens | Settings › Quotes & pricing, after Signing links (#quote-code) | — | new card, switch off |
| Send for approval · manager route | editor / Preview / Quote screen | studio · one · pick · alone | + manager (named, "Send to an Owner or Admin instead") |
| Approval bell rows | bell | stayed unread after another approver answered | read for the others once answered |
| Download PDF (Preview, desk + touch bar), Share PDF, viewer Download | Preview | always on | held (disabled + tooltip / words) while the hold applies |
| Download as PDF · Export · Print | editor ⋮ (desk) | always on | greyed with the hold's words under them while held |
| Download as PDF · Download as Excel | lists' row ⋮ (desk + phone cards) | always on | refuse with the hold's words while held |
| `?print=1`, `/papers/pdf` | Preview route, PDF route | always printed / rendered | read-only / 403 while held |
| Code step | `/confirm/<token>`, `/quote/<token>` | the quote at once | the portal's code step first while the switch is on |
| Link card (chat preview) | client quote links | title + client | "Quote {number}" only while the code is asked |
| "View only" | `/quote/<token>` | grey chip in the top bar | "Private link" badge in the bar; "View only" at the end of the card's first line |
| XLSX cells | every Excel export | all text, default widths, plain header | typed cells, formats, frozen bold grey header + filters, sized columns |
| Quote sheet totals | a quote's Excel | ended at the last line | + Subtotal · discounts · GST · Total (per grade) |
| Date cells on import | `lib/xlsx.ts` | serial numbers read as digits | read as d/m/yyyy |
| More details fold | Price book › item dialog, under Website link | — | SKU · Sub-category · Internal note |
| SKU search | Price book list, ⌘K | — | finds an item by SKU |
| Sub-category sub-section | quote editor (a book item into its trade's section) | line at the section's end | in the sub-section named for its sub-category |
| ⌘K cards | Settings › Quotes & pricing | "Backup approver" | "Backup approvers"; + "A code before a quote opens"; approval card words + manager / hold |

## 4 · The guard and probes
```
node design-source/verify/ui-audit-build/guard.mjs diff $U/w10/guard-before.json $U/QA/g.json
✓ pages: none gone · ✓ server actions a screen calls: none gone · ✓ control handles (data-testid · data-kb): none gone · ✓ keyboard shortcuts: none gone
  new handles: 22   (173 pages · 1,126 server actions called · 4,230 handles · 120 keys)
```
Static: `npx tsc --noEmit -p .` clean; `npx eslint app components lib` 0 errors (18 warnings, all in files I didn't touch); `npm run design:lint`
"nothing new breaks a house rule" (no count rose).

| Probe | Result | Restated |
|---|---|---|
| **pc-qa** (new, `pending-calls/verify-pc-qa.cjs`) | **98 / 98** | — |
| uq-r7 (who approves, peer route, checks) | 50 / 50 | — |
| uq-qs1 (Settings › Quotes & pricing, payments lock) | 69 / 69 | — |
| uq-qs2 (lists' downloads, client links, personal Price book items) | 55 / 55 | — |
| uq-r8 (countersign settings) | 59 / 59 | — |
| uq-f (client links closing, view-only link) | 66 / 66 | — |
| uq-c (two grades, the client's pick on /confirm) | 32 / 32 (on the final build) | — |
| up-pq (the pending pass's quote papers) | 82 / 82 | — |
| pm2-s12 (Price book) | 72 / 72 | — |
| pb-modal (the quote's Price book dialog) | 18 / 18 | — |
| search (⌘K) | 27 / 27 (on the final build) | — |
| ghosts-same (every loader is its reveal, desk) | 76 / 76 — settings-quotes, co-pricebook 0.00% | — |
| ghosts-same-390 | **not run** — queued behind the other packages' probe runs for 20 min with no free slot, withdrawn; the desk run covers settings-quotes (0.00%) and the Settings ghost draws the new Downloads row and the third card from the same words as the page. Please include it in the closing regression. | — |

None needed restating. The c25…p1-c8 probes run on a copy of `$U/QA/lane.db` with `next start -p 3936` (a fresh client context for the client
links); the area probes through `run.cjs` on `$U/QA/run` (base migrated to 0123).

## 5 · Requests (exact changes in files I don't own)
- **R1 · RO — `lib/settings/permissions.ts`** (cards c25 · p1-c2). The Approve a quote row: a Manager's own line under *Their manager*, and the
  backup label in the plural:
  ```ts
  // the 'approve' row
  if (rules.quoteApproval === 'required') rows.push(row('approve', 'Approve a quote', (r) => (approves(r, ME, null) ? 'yes' : rules.quoteApprover === 'lead' && onLeads(r) ? 'peer' : rules.quoteApprover === 'manager' && r === 'Manager' ? 'team' : approves(r, ME, ME) ? 'backup' : 'no')))   // (the pending calls build 2026-11-03, card c25) a Manager approves their Designers' quotes
  // REACH_LABEL
  backup: 'If a backup approver',   // (card p1-c2) one of several
  ```
  (`QuoteApprover` already includes `'manager'`; `approves(role, id, backup)` takes a list or one id — `approves(r, ME, ME)` still works.) If RO
  routes the gates through a resolver, the same: under `quoteApprover === 'manager'` a Manager's reach is "Their team’s".
- **R2 · RO — `app/settings/studio-settings.tsx`** (card p1-c2). The line under Who may do what names every backup approver (settings-view now
  passes `backupName` = "James and Germaine" / "James"):
  ```tsx
  {backupName ? <span className={styles.settingHelp} data-testid="backup-line">{backupName.includes(' and ') ? `${backupName} are the backup approvers: they approve quotes and publish templates as an Owner or an Admin does` : `${backupName} is the backup approver: approves quotes and publishes templates as an Owner or an Admin does`} (<HelpLink href="/settings?section=quotes#backup-approver">Settings › Quotes & pricing</HelpLink>).</span> : null}
  ```
  *(invented copy: "… are the backup approvers: they approve quotes and publish templates as an Owner or an Admin does")*
- **R3 · SX — `app/company/members-actions.ts`** (card p1-c2). Deactivate takes the member off the backup list; its Undo puts them back:
  ```ts
  // deactivateMember
  const rules = await fetchQuoteRules()
  const backup = rules.backupApproverIds.includes(memberId)
  if (backup) await writeBackup(rules, rules.backupApproverIds.filter((id) => id !== memberId))
  // writeBackup
  const writeBackup = async (rules: Awaited<ReturnType<typeof fetchQuoteRules>>, ids: string[]) => {
    const value = JSON.stringify({ ...rules, backupApproverIds: ids, backupApproverId: ids[0] ?? null })
    await db.insert(settings).values({ key: QUOTE_RULES_KEY, value, updatedAt: new Date() }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } })
  }
  // reactivateMember
  if (restore?.backup) { const rules = await fetchQuoteRules(); if (!rules.backupApproverIds.includes(memberId)) await writeBackup(rules, [...rules.backupApproverIds, memberId]) }
  ```
  Without it the behaviour is still right: a deactivated backup approver stays on the stored list, inert (no bell, no name in Settings, no
  sign-in), and Reactivate brings them back.
- **R4 · SX — `components/company/members-view.tsx`** (card p1-c2). The Deactivate confirm names the seat for any backup approver:
  `data.backupApproverId === m.id` → `data.backupApproverIds.includes(m.id)` (both places in `leaveMessage`; `MembersData.backupApproverIds` is
  in `lib/company/members.ts` already). Words unchanged.
- **R5 · QE — `components/quotes/editor/items/items-section.tsx`** (cards c26 · c27).
  (a) the Export's sheet ends with the quote's own totals:
  `const downloadItems = (format: ExportFormat) => downloadQuoteItems(itemsRef.current, { costs, number: seed.number ?? null, format, pricing, grades: offer, pick: picked })`
  (b) the Items card's own Export (its Add Item row) is held as the ⋮'s is: a prop `exportHold?: string | null` on `ItemsCard`, and
  `onExport={() => { if (exportHold) snackbar({ message: exportHold }); else setExportOpen(true) }}` (and, if the row's Export link can grey,
  `disabled` + the house Tooltip with the words). `components/quotes/editor/quote-editor.tsx` (mine) then passes `exportHold={downloadHold}` on
  `<ItemsCard … />` — one prop; I left it out so the build holds without your prop.
- **R6 · QE — `components/quotes/screen/quote-screen.tsx`** (card c26). The phone's ⋮ › Export rows grey with the words, as the desk's: add
  `held?: string | null` to the `menu` prop and
  ```tsx
  <DropdownItem disabled={!!menu.held} title={menu.held ?? undefined} onSelect={pick('pdf')}>Download as PDF</DropdownItem>
  <DropdownItem disabled={!!menu.held} title={menu.held ?? undefined} onSelect={pick('export')}>Export</DropdownItem>
  <DropdownItem disabled={!!menu.held} title={menu.held ?? undefined} onSelect={pick('print')}>Print</DropdownItem>
  ```
  and in `quote-editor.tsx`'s `menu={{ … }}` add `held: downloadHold`. (Today the rows press and the snackbar says the words — `onMenu` refuses.)
- **R7 · QE — `components/quotes/editor/items/items-table.tsx` (Add Item type-ahead, line ~992) and `price-book-dialog.tsx` (line ~75)**
  (card p1-c8): search finds an item by its SKU — add `p.sku ?? ''` to each haystack array.
- **R8 · SX — `components/site/legal.tsx`** (card p1-c5). The Cookie Policy's Strictly necessary table, after `om_portal`:
  `<tr><td><code>om_qcode</code></td><td>Opens a studio’s quote for a client who typed the 6-digit code sent to their mobile, so the quote’s link doesn’t ask again — a random token; it holds nothing else</td><td>30 days</td></tr>`
  *(invented copy)*
- **R9 · the port / `FROM-1.0-TO-2.0.md`** (cards p1-c5 · p1-c2 · c25 · c26): a PLG studio with the SMS code on starts with
  `quote_rules.askCode = true`; PLG's `settings.workflow.approvers.quoteApproval` list → `quote_rules.backupApproverIds`; Dyel's approval gate →
  `quote_rules.holdDownloads = true` and `approver = 'manager'` with its approver map → `members.manager_id`. FROM-1.0-TO-2.0 Q5 ("A code before a
  quote link opens is not built") → built: Settings › Quotes & pricing › A code before a quote opens.
- **R10 · `design-source/verify/regression/probes.cjs`**: `add('pc-qa', 'pending-calls/verify-pc-qa.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // (the pending calls build 2026-11-03) QA: c25 · p1-c2 · c26 · p1-c5 · c02-r203 · c27 · p1-c8`
  (it runs `npx tsx` from the checkout to read a downloaded sheet back through `lib/xlsx.ts`).
- **Shared-file hunks I made** (small, in their own regions — listed so the 3-way merge is expected): `app/quotes/actions.ts` (QE's: `routeOf`
  → `serverRouteOf`; `settleApprovalRows` after approve / send back / the status menu; `codeOpens` in `byConfirmKey`; one import line dropped),
  `app/quotes/items-actions.ts` (the allowed p1-c8 hunk: `subSectionFor`), `app/settings/actions.ts` (`setQuoteRules`' list check),
  `app/settings/settings-ghost.tsx` (the Downloads row in the Quote approval card), `components/quotes/editor/quote-editor.tsx` (no owner:
  the hold, the manager's Next line, the backup list), `lib/global-search/{model,queries}.ts`, `lib/link-cards/queries.ts`,
  `lib/notifications/approvers.ts`, `lib/company/{members,your-profile}.ts`, `lib/db/baseline.ts` + `scripts/snapshot-baseline.ts` (the new
  table in the lists — cleared by a Reset).

## 6 · Migration / repair
- **Migration** (generated here as `drizzle/0123_broken_grey_gargoyle.sql` — the orchestrator regenerates one combined `0123_pending_calls`):
  - `price_book_items.sku` text · `price_book_items.sub_category` text · `price_book_items.internal_note` text (card p1-c8);
  - table **`quote_link_sessions`** (`id` text pk · `browser` text not null · `quote_id` text not null · `phone` text · `created_at` integer ms ·
    `expires_at` integer ms; index `quote_link_sessions_browser_idx` on (`browser`, `quote_id`)) (card p1-c5). Added to `BASELINE_TABLES` and
    `scripts/snapshot-baseline.ts`' list (empty in the base; a Reset clears it).
  - Everything else rides the studio's `quote_rules` JSON: `approver: 'manager'` (c25), `backupApproverIds` (p1-c2 — `backupApproverId` still
    written as the first), `holdDownloads` (c26), `askCode` (p1-c5) — all off / as before when unset.
- **Repair:** none (the demo needs no rows: every new rule is off by default; the demo's Sarah and Michelle already report to James).
