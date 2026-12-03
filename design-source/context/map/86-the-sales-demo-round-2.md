# The sales demo, round 2 — the audit's remaining rows built as recommended, in five lanes (REG-7480…7701, 2026-12-01, uncommitted)

Vicky, 30 Nov: "build all the pending items as recommended except 1 and 5" (1 = the night's run and commit, 5 = Yash's items). The demo-readiness
audit's rows beyond the ten stoppers (map 85), built in five worktree lanes off the WIP base `a82ea865` and landed 3-way on 1 Dec.
**Bug, word and data fixes → every studio. One new platform knob (`qanvastPartner`, standard = on). The sales build stays a flag.**
Each lane's full record: `.claude/calm-build/uh-r16/<LANE>/outcome.md` (archived with the round's records at cleanup).

- **Lane Q — quotes, contracts, X-Ray (REG-7480…7494, probe `sd-q`).** A Confirmed or Signed quote never goes back to Draft from a status menu
  (`revertBlock`, `lib/quotes/policy.ts`); the contract's link icon only copies; Create contract offers the waiting draft first; the client's
  cards say "with GST" and follow the template's qty × rate; the editor's totals add up by hand; Draft with Maison AI sizes quantities from the
  lead's area; X-Ray's "Try with a sample quote"; a credit price before the press on X-Ray and Draft (5 credits, refund on failure); the words.
- **Lane P — projects, portal, Finance, Meetings, the Dashboard (REG-7530…7543, probe `sd-p`).** One "to collect" and one "overdue"
  (`collectOf`, `lib/projects/money.ts`) for the Dashboard, Finance and the report; Collected on the Overview = the Payments tab; a client is
  greeted by the full name (`greetName`, `lib/format.ts`); **Esc never leaves a record page — Back is Alt+←**; an on-hold row says the hold;
  Copilot's "Play a sample conversation"; the portal's floor plan folds its technical marks on a phone; the milestone drawer's More; the
  Pipeline's "n open" = Reports › Sales' (the parked ones too); "n going quiet" opens the Leads list on exactly those leads.
- **Lane L — leads, to-dos, Maison AI (REG-7580…7593, probe `sd-l`).** The quote card names its grades; the brief counts from the send;
  Auto fill's picture joins Files only when the step saves; Won's refusal names the draft contract with its door; an uploaded signed file shows
  its own name; Maison AI answers "how many did we win" and "going quiet" from the records; Members' "· Lead"; one message per miss; the Review
  imported leads bar rests as a quiet line (reverses 2026-10-29's docked bar — on his list); **the Going quiet scope** (`?scope=quiet`,
  `isQuietLead`, `lib/leads/filters.ts`) — the one quiet filter: lane P had built a second as a quick filter, dropped at the landing.
- **Lane S — Settings, the shell, sign-in, the site (REG-7630…7644, probe `sd-s`).** The platform knob **`qanvastPartner`**: off, a studio
  never meets the word Qanvast (no Qanvast Ops place, no Return Lead — refused on the server too —, no Listed on Qanvast, no Qanvast card or
  lines); the sales build's Reset in the studio menu's Demo fold and no second studio at sign-in; the quiet "In this demo, …" voice everywhere;
  Integrations' "For your developer" fold; Settings' long pages fold by card with counts (`components/om/disclosure`); the record that isn't
  there; no picture twice; the favicon routes.
- **Lane D — the demo data, R209 (REG-7690…7701, probe `sd-d`).** `scripts/repair-r209-sales-demo-2.ts` and its parts b…g, after R208; R198
  re-dated (win rate 26% — 5 of 19 —, first contact about 3 hours); Benjamin Han as the hero end to end; no real brands in the records; the
  Price book 11 → 107; Meetings 23; Chat 12; four Visualizer designs with their ledger; Issues; a flattering X-Ray recent; Demo Studio's brand
  and its published default "Demo Studio Quotation"; the presenter's four files in `public/uat-files/`; the base retaken (previous base →
  restore → repair twice → `db:baseline`).
- **Folded in at the landing:** branch `reg-1130-fixes` (REG-7800…7821 — the Items Cancel defect, the photo well, the phone time row, the
  phone-pass follow-ups and its probe restatements), 3-way into main's tree.

**Left** (his list): Needs your attention still 48; the win rate 26% not 30%; Qanvast Ops for a studio's Owner; D-12 · D-20 · project_ref dates;
real brand words in `lib/marketplace/demo.ts`, `lib/market-insights/demo.ts`, `lib/xray/brands.ts`; the code lanes' "Data for wave 2" top-up
(Serena Koh's 61-day follow-up, the Review imported queue, stored briefs' "They"); A1-17 at 768.

## The pending items after the landing (REG-7830…7920, 2026-12-01 night — his "build all the pending items as recommended")

Three lanes off `6e2f5bdc` (records `.claude/calm-build/uh-r17/<A|B|D>/outcome.md`), landed 3-way the same night. This closes most of **Left** above.

- **Lane A (REG-7830…7834, probe `sd2-a`).** Members rests in the Leads table's touch-tablet set (fits at 1024; at 768 upright "Next follow-up" is
  still cut — his call); **a row's ⋮ is plain at the desk too on every listing table** (`variant="bare"`, reverses REG-5481; the quote editor's
  Items rows keep theirs); `returnLead` / `undoReturn` answer `{ error }`; a lead Won on an uploaded signed quote signs its system quote
  (`signSentQuote`, `app/leads/actions.ts` — only when Quote Sent sent a system quote still Approved or With client); Qanvast Ops › Studios is
  hidden on the sales build only (`QANVAST_OPERATOR` — the prototype has no operator role).
- **Lane B (REG-7860…7865, probe `sd2-b`).** Maison AI's owed / overdue answer reads `collectOf`; the receipt prints its invoice's credit note
  and the net; a waiting To pay row says why; `possessive()` in `lib/format.ts`; the remaining Title Case; "Mark as done" in projects.
- **Lane D (REG-7890…7899, probe `sd2-d`).** R210 (`scripts/repair-r210-sales-demo-3.ts`): the Quote Sent leads' quotes sent 5–8 days ago;
  Needs your attention 50 → 44 (the rest are real money rows — left); Serena Koh's signed quotation and agreement in `public/uat-files/`;
  Review imported leads down to 5; members' full names; `refDay` in `EMBEDDED`; the records' last real brand words; the base retaken.
- **At the landing (REG-7920).** `possessive()` across the rest of the app (83 files); the Dashboard greets a member by their given name.
  The base now holds **no lead going quiet**, so `sd-p` and `sd-l` assert the rule at any count.

**Still left:** 768 upright's cut head; an operator role for Qanvast Ops; pictures that need generating (floorplan renders, Marketplace and
article covers); brand words in `lib/templates/data.ts` and `outside-person.tsx`; a wall-colour note alone in the Visualizer paints flat.

## The regression and its fixes (REG-7930…7949, 2026-12-02)

The one full regression Vicky asked for ran on main as landed. 126 of 311 were green at once; most reds were older probes asserting the
previous demo's names and figures. 171 probe files were restated to read the records (REG-7948). The real faults were fixed:
- **Mine (REG-7944…7947, 7949):** the review queue's leak past Who sees leads; Alt+← never ran; Qanvast Ops' Request leads on a phone; the
  "Keep members" label; the Quotes ghost's media query is screen-only.
- **Lane G (REG-7930…7943):** R145's listing date and R80's open ask follow the restore day; a printed note is never under 8 pt; the base
  retaken; the ghosts of Leads insights, Reports, Members, Integrations (`GhostDisclosure` in the ghost kit), the brand kit (a layout seed,
  no typed template name), Hangouts, the Dashboard and Issues draw what their pages draw; Apps › Quotes rests Valid until below 1500 with a
  mouse (`deskHiddenBelow`), so no title is cut; the review banner clears the phone's dock — and, on a touch tablet and a sideways phone, the
  Maison AI button's resting place (REG-7950).
- **Not here:** a phone quote card's name press while cards are picked is REG-7822, on the `reg-1130-fixes` branch.

**Rules that came out of it:** a first run on a base restored the day before hides day-based reds (`dash-d5` was green only that way) — the
base is restored on the day of the run. A probe writes the state it needs into its own copy rather than counting on the demo to hold it.

## His answers on the decisions list (REG-7951, 2026-12-03)

Vicky: "all as recommended" on the thirteen calls. All stand as built. The one build: **a touch tablet held upright (a window up to 820 wide)
rests Next follow-up** in the Leads table, so Name · Stage · Last contact stand whole; the 1024 held sideways keeps all four; a saved tablet
set wins (`TABLET_UPRIGHT` · `TABLET_COLUMNS_UPRIGHT` in `components/leads/table.tsx`, the ghost's `.upRest`). Qanvast Ops keeps the
sales-build flag until the developers port a real operator role. An 834-wide tablet held upright keeps four columns; that width was not probed.


## The rail's studio block draws whole (REG-7952, 2026-12-03)

Vicky: "the content is getting clipped in the profile". The studio block's row (`.avatarRow`) clipped at its own box, so on the collapsed rail
Settings' red dot and the "Viewing as" face, which hang past the studio mark's corner, were cut, and the mark's focus ring was cut at every
width. The row no longer clips; `.studio` clips the name and member line. A bug fix, so every studio gets it. `rsb` checks it at 1440 · 1280 ·
1440 wide · 768 and 1024 touch, in both studios, as Dane and Viewing as Hui Min.
