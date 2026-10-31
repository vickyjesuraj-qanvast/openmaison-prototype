# The restore (2026-10-31): everything the calm UI build removed comes back

**His word** (Vicky, he/him, the product designer and the repo's owner), after reading the list of what the calm UI build removed:
"actually bring back everything it had and solve this issue because i feel there are a lot of things missed while we did this which i
don't want to lose anything."

So **every row R-01…R-379** in `design-source/context/ui-audit-2026-10-27/build/removed-list.md` comes back, whatever its class (A, B or C)
and whatever its "Recommend" column says. **"This issue"** is the list's touch note: the house tooltip never opens under a finger, so
everything the build moved into a tooltip shows nowhere on a phone or a touch tablet. Package RS1 fixes that once, in the house piece.

Paths: `RL` = `/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build` (git-ignored). `MAIN` =
`/Users/vicky/Documents/GitHub/openmaison-prototype`: read-only for you. It is the owner's live tree and his `next dev` on :3000 runs from it.
Never edit it, and never run anything in it that writes.

## 0 · Where you work

- **Your own worktree:** `/Users/vicky/Documents/GitHub/op-restore-<P>` on branch `restore-2026-10-31/<P>`. It starts from main's
  commit (the close-out round, landed), with node_modules and `.env.local` already in place. Edit only there. **Leave your changes
  uncommitted**: the orchestrator lands every package, builds once, runs the full regression, commits and pushes.
- **Your record folder:** `$RL/restore/<P>/`. Your scratch DB is `lane.db` there (the curated base, migrated to 0116). Copy it before any
  run that writes.
- **The machine has 18 GB**, and it rebooted once with six lanes building at once.
  - Run every `next build` through the limiter: `bash $RL/heavy.sh build <cmd…>` (two at a time machine-wide).
  - Run every probe run through it too: `bash $RL/heavy.sh probes <cmd…>`.
  - Keep **one** server of your own at a time, and only while you are looking at screens. Stop it when you are done
    (`lsof -ti tcp:<port> -sTCP:LISTEN | xargs kill`).
  - Your port is below. Never touch 3000, 3001 or 3011.

## 1 · What "back" means

**The reference.**
- The state before the calm build is commit **`83d7c1f8`**; the build itself is `git diff 83d7c1f8 e290c824`. Read the old code with
  `git show 83d7c1f8:<path>`.
- **The Dashboard rows (R-01…R-08) are the exception**: the Dashboard redesign landed in the same commit, so its pre-calm-pass state was never
  committed. For those, the reference is:
  - the row's "Where it was";
  - `design-source/context/ui-audit-2026-10-27/build/outcome-b1.md` (its ledger, §2);
  - `changes-for-developers.md`;
  - the before shots in `$RL/B1/shots/*-before.png` and `design-source/verify/ui-audit-build/shots/b1/`.
- Each lane's ledger (`outcome-b<n>.md` §2: *what · was · now*) is the map from today back to then. Grep the row's finding id (e.g. 1-19,
  W-214, 6-23) in `outcome-b*.md`, `changes-for-developers.md` and the `b5-parts/`.

**The rules:**
1. **The thing is back where it was.** It returns in the same place, at the same widths and in the same states (desk, tablet, phone, touch)
   as at the reference. It does the same thing and carries the same `data-testid` / `data-kb` / `aria-label` it had then. If it read
   records, it reads them the same way.
2. **In today's words.** The calm build's vocabulary (`build/brief.md` §2: Needs your attention, Approvals, Members, Client, Trade, Issues,
   Payments, the quote and contract state maps, sentence case, "New {thing}") stays. A restored sentence comes back as it was, with only
   those words swapped in. Renames were never on the list.
3. **What the build put in its place.**
   - **Keep it** when it is a second, different door: a ⋮ row that also opens it, a tooltip or "How this works" that says more, the new
     column. Nothing that exists today is lost either.
   - **Take it out** when keeping it would put the same control or the same words twice in the same spot, i.e. the build's stand-in is now
     redundant beside the restored original. Say so in your ledger.
   - If a stand-in carried the testid and the original gets it back, move the testid back.
4. **Everything after the build stays.** Commits after `e290c824` stay as they are, including:
   - Dane's merges;
   - REG-3412…3421 (the restorations): **the navigation counts stay red dots**, his explicit pick of 2026-10-29;
   - the close-out round (REG-3422…3442);
   - every bug fix.

   If a row would undo one of those, say so under ▲ and leave that part.
5. **Two things he kept off on 2026-10-29 stay off** (they are not in the 379): the ✕ on Deleted leads' band and the import wizard's second
   Import history link.
6. **Ghosts follow** (REG-708). A restored element that changes a page's shape is drawn in that page's `loading.tsx` / `PageReveal` ghost too,
   on the page's own classes.
7. **The house pieces.** Reuse `components/om/*`. Use `--om-*` tokens only. No hand-rolled dialogs, menus or table heads. If a restored
   element is a copy of a house piece's stylesheet, use the house piece instead. Make an override order-proof with a doubled class `.x.x`,
   never `!important`.
8. **No behaviour, data or rule changes.** Don't change the schema, migrations, repairs, the baseline, permissions or money maths. The rows
   are about what the screen shows. If a row needs a server read that no longer exists, bring the read back as it was (that is part of the
   row). Say so.
9. **The guard must say "none gone"** against `$RL/guard-before.json`:
   ```
   node design-source/verify/ui-audit-build/guard.mjs snap . $RL/restore/<P>/g.json && node design-source/verify/ui-audit-build/guard.mjs diff $RL/guard-before.json $RL/restore/<P>/g.json
   ```
   The only exceptions are handles the close-out round removed on purpose (`testid:library-meta`, REG-3438).

## 2 · The packages and who owns which files (first match wins)

| P | Rows | Your files | Dev port · probe port |
|---|---|---|---|
| **RS1** shell, house pieces, Dashboard, profile, sign-in, ⌘K, + **the touch tooltip fix** | R-01…R-27 | `components/shell/` `components/om/` `components/ds/` `components/dashboard/` `app/dashboard/` `lib/dashboard/` `components/maison-ai/` `lib/maison-ai/` `components/profile/` `app/profile/` `components/auth/` `app/sign-in/` `lib/format.ts` `lib/forms.ts` `lib/keys/` `lib/global-search/` `lib/notifications/` `app/notifications/` `components/writing/`, and any file no one else owns | 3511 · 3512 |
| **RS2** leads, meetings, Qanvast Ops, hangouts, tasks | R-28…R-101 | `components/leads/` (not `quotes/`, `contracts/`, `insights/`) `app/leads/` `lib/leads/` `components/meetings/` `app/meetings/` `app/meeting/` `lib/meetings/` `components/qanvast/` `app/qanvast-ops/` `components/hangouts/` `app/hangout/` `components/tasks/` `app/tasks/` | 3521 · 3522 |
| **RS3** projects, portal, issues, messages | R-102…R-163 | `components/projects/` `app/projects/` `app/(editor)/projects/` `lib/projects/` `components/portal/` `app/my/` `lib/portal/` `app/portal/` `app/invoice/` `app/receipt/` `app/tickets/` `app/chat/` | 3531 · 3532 |
| **RS4a** quotes | R-164…R-203 | `components/quotes/` `app/quotes/` `app/(editor)/quotes/` `lib/quotes/` `components/leads/quotes/` `app/confirm/` `app/quote/` | 3541 · 3542 |
| **RS4b** contracts, templates, Price book | R-204…R-239 | `components/contracts/` `app/contracts/` `app/(editor)/contracts/` `lib/contracts/` `components/leads/contracts/` `app/sign/` `components/templates/` `app/(editor)/templates/` `lib/templates/` `components/company/templates/` `app/company/templates/` `components/company/price-book/` `app/company/price-book/` `lib/company/{price-book*,task-templates*,text-templates*,payment-templates*,contract*,template*,schedule-templates*}` | 3543 · 3544 |
| **RS5a** Company, Settings, Plan | R-240…R-269 · R-285…R-297 · R-314…R-317 | `components/company/` `app/company/` `lib/company/` (all but RS4b's and RS5b's), `app/settings/` `lib/settings/` `components/credits/` `lib/credits/` `components/portfolio/` | 3551 · 3552 |
| **RS5b** Finance, Reports | R-270…R-284 · R-298…R-313 | `components/finance/` `app/finance/` `app/company/finance/` `lib/finance/` `components/company/reports/` `app/company/reports/` `components/leads/insights/` `app/po/` | 3553 · 3554 |
| **RS6** tools and website | R-318…R-379 | `components/{marketplace,market-insights,visualizer,xray,floorplan-3d,planner,compliance,site,trial,dev}/` and their `app/` and `lib/` folders, `app/renders/` `app/space/` | 3561 · 3562 |

- **RS4a also builds one call he decided today: a signed quote keeps what the client signed.**
  - **Why.** "What your client sees" (the client view: columns, photos, prices per line / per section / total only, the schedule, terms…)
    can still change on a signed quote, in the editor's Client view pane and in the Preview. The template can't since REG-3425…3427.
  - **The basis.** 1.0 locks a quote's sections from Submitted (`isQuoteLocked`) and fixes the signed snapshot "for legal integrity".
    2.0 keeps a signed contract's copy.
  - **What to build.**
    - On a signed quote, at every width, the control shows read-only and says why: "A signed quote keeps what the client signed". Use the
      same signed test as the Template card (`keepsItsTemplate` in `lib/quotes/policy.ts`, or a named twin beside it).
    - `saveQuoteClientView` refuses a signed quote with `{ error: <that rule> }`, and the caller says it through the house refusal path.
    - The way to show the client something else after signing is Revise (Version History). Say so where the control is refused.
  - **Files.** For this call only, RS4a may edit `saveQuoteClientView` in `app/company/templates-actions.ts`.
  - **Checks.** Add them to the probe that covers the client view, plus a register row (user-directed).
- **Edit only your own files.** If a row of yours needs another package's file, or a row cites a house piece (`components/om/*`, owned by
  RS1), write the exact change under *Requests* in your outcome; the orchestrator lands it.
- RS1: if a request in a house piece is needed by several packages, the orchestrator sends it to you.
- **The touch tooltip fix (RS1).** The plain house `Tooltip` (`components/om/tooltip.tsx`) answers a tap on touch the way `InfoTip` does
  whenever its trigger is not itself a control:
  - text, a chip, a glyph, a caption, `DemoNote`, the "How this works" tooltips, the Reports captions, the Settings doors' sentences, the
    Company panel's help.

  A tooltip on a button or a link stays silent under a finger: the tap presses it, and a refused control keeps its snackbar (`REFUSED_KEY`).

  Close it on the next tap elsewhere and on scroll. Check it at 390 and on a touch 768. List every place it now opens on a tap.

## 3 · Checking your work

- `npx tsc --noEmit -p .` clean. `npx eslint <your folders>` clean, except the three `react-hooks/purity` errors `quote-editor.tsx` already
  has. `npm run design:lint` must show nothing new (never raise the baseline).
- **Look at every restored row.**
  - Use `DATABASE_URL=file:<a copy of your lane.db> npx next dev -p <dev port>` with the DB on the same command, or a production build
    through the limiter and `next start`.
  - Take Playwright shots at 1440×1024 and 390×844 (`isMobile: true, hasTouch: true`), plus a touch 768×1024 where the row is about a
    tablet, into `$RL/restore/<P>/shots/`.
  - Compare each with the reference (the old code, the lanes' before shots).
- **Probes.**
  - The probes the calm build restated carry `(the calm UI build 2026-10-27, a deliberate change)` (and `(the calm pass …)` on the Dashboard).
    Where your restore makes such a line stale, restate it back to the reference rule (`git show 83d7c1f8:<probe>` holds the old line) and
    mark it `(the restore 2026-10-31, a deliberate change)`.
  - Never weaken a functional check, and never delete one.
  - A restored element gets its checks in the probe that covers its area.
  - Run `node --check` on each probe you edit.
  - Run your area's probes from `design-source/verify/regression/probes.cjs` against your worktree:
    `RUN_DIR=$RL/restore/<P>/run bash $RL/heavy.sh probes node design-source/verify/regression/run.cjs <probe port> <ids…>`.
    Put `CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa` on the same command.
  - `run.cjs` builds nothing. It runs `next start` on your worktree's `.next`, so build first (through the limiter) with
    `DATABASE_URL=file:$RL/restore/<P>/build.db`.
  - **Probes read the clock.** A failure that depends on the hour or the day (a meeting "later today", the 31st of a month) is not yours;
    say so with the reason.

## 4 · What you hand back

**`$RL/restore/<P>/outcome.md`:**
1. **Rows.** For every R-number in your range: **back** (what, where, any stand-in removed), **back in part** (what is missing and why), or
   **not done** (why: a later commit of his it would undo, a request pending). Count them.
2. **Ledger.** Every control or piece of information that moved: *what · was · now*.
3. **The touch fix** (RS1): where a tooltip now opens on a tap.
4. **The guard.** The diff's output.
5. **Probes.** id · result · what you restated.
6. **Requests.** Exact changes needed in files you don't own.
7. **▲ For Vicky.** Any row that conflicts with something he decided later, or that brings back a problem the build had fixed. Say which,
   and what you did.

**`$RL/restore/<P>/reg.md`:** register rows, staged as `| REG-<P>.n | area | **what** — why (R-nn, …) | user-directed |`. Group rows by
screen; one row may cover several R-numbers. Don't edit `design-source/REGISTER.md`, `CLAUDE.md`, `design-lint.baseline.json` or memory.

**Your final message, short:**
- counts (back / in part / not done);
- the guard;
- the probes' tally;
- your requests;
- the ▲ calls.
