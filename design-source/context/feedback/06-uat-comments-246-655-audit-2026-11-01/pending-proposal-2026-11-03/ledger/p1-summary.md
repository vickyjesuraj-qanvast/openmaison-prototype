# P-1 ledger — what PLG users have today that 2.0 left out on purpose (2026-11-03)

Yash's round-6 plan (`docs/superpowers/specs/2026-10-19-vicky-round-6/` on 1.0's `origin/quotes/port`) says, as its rule P-1: where
2.0's "left out on purpose" list (`FROM-1.0-TO-2.0.md` §8) removes something PLG users have today, PLG keeps it and Vicky designs it a home.
The plan's six scope reports (A–F) list those items in their *Left-out conflicts* tables: **77 rows**. They were written against prototype
`a49dc18` (mid-October). Each row below was checked against 2.0's working tree today (the register, the code, the audits and
`pending-calls-2026-11-03.md`). Read-only; nothing in either repo was changed. The rows: `ledger/p1-ledger.json`.

## Counts

| Recommendation | Rows | What it means |
|---|--:|---|
| **Already in 2.0** | 25 | 2.0 does the job today, often in another form (screen and REG named in the row) |
| **Give it a home** | 11 | PLG users would lose it; a place in 2.0's UI is proposed |
| **Stays out** | 21 | His recorded call or hold, or nothing on PLG to lose |
| **Developers'** | 14 | Invisible: data port, PLG's real services, analytics, permissions |
| **Platform** | 6 | Qanvast's admin or the Qanvast line, not a studio's screen |

By report: A leads 14 · B settings/shell 13 · C quotes 13 · D projects 15 · E finance/tools 11 · F AI/platform 11. Three rows repeat
another (B·3 = A·11, B·4 = A·1, E·11 is B·1's permission half).

## Give it a home (11)

**Company and Settings**
- **A·5 Seats refused at the limit** — Company › Members › Add member: the existing "seats are used" line becomes a refusal with
  Change seats. **S.** Reverses REG-1780; Yash ruled it for PLG on 21 Oct.
- **B·1 Custom roles and per-member exceptions** — Settings › Roles & access: Who may do what becomes editable per role, New role
  from a copy; exceptions on Company › Members. **L.** Held by his Q-40 (REG-1824) because 1.0's matrix enforced little — PLG's does
  (`resolveCanPerformAction`), so PLG studios with custom roles lose real access rules.
- **B·9 Hold Download PDF and print until approved** — Settings › Quotes & pricing › Quote approval, a switch off by default. **S.**
  This is pending call #26; client links already wait for approval (REG-1685).

**Quotes**
- **C·1 A line discount in S$** — the Items Discount column takes % · S$, like the Additional discount. **S.**
- **C·2 Several approvers** — Quote approval's Backup approver takes several members (PLG's approver list). **S.**
- **C·5 A code before a quote opens** — a Settings › Quotes & pricing switch and a code step on `/quote` and `/confirm`, on the
  portal sign-in's pattern. **M.** PLG's OTP page today; REG-1712 had called it the developers'.
- **C·7 A fixed amount in a payment template** — the Payment schedules editor's first payment takes % · S$, as the quote's does
  (REG-1563). **S.**
- **C·8 Price book SKU, sub-category and internal note** — the item dialog's More details; a line added from the book lands in its
  sub-category's sub-section (PLG's switch, on by default). **M.** Partly reverses price book Q-08; tiers, drift, rates, embeddings stay out.
- **C·13 Round the total** — the totals card rounds the grand total to a step and prints it as its own line. **S.** Money wins: a
  ported quote must keep its printed total.

**Projects and tools**
- **D·7 The critical path** — a *Critical path* chip on Schedule › Timeline's toolbar: the chain that sets handover outlined, the rest saying their spare days. **M.** Several predecessors (REG-1213) and payment diamonds are already on the timeline.
- **E·2 1.0's 394 furniture models** — the 3D Space Planner's Furniture catalogue. **M.** This is pending call #24.

## Decisions to look at again (not homes, but his call)

- **Countries and languages (E·1, F·2, F·3).** On hold by his word (S33). PLG has live region support (SG, MY, AE, IN, EG). Until the hold
  lifts, a PLG studio outside Singapore can't switch to the new UI. Recommendation: keep those studios on the classic UI.
- **The Cookie Policy (F·1).** 2.0's says "We do not use advertising or tracking cookies" (`components/site/legal.tsx:184`). On PLG,
  with GA4, Mixpanel, Clarity and the Meta pixel, that isn't true. The words need him and legal before PLG adopts the site.
- **Studio health with telemetry (B·7).** Yash's wave 5 adds PLG telemetry to the tiles. That reverses his Q-16 "No" (REG-2088) on screen.
- **The Sent lock (C·1).** Yash keeps a hard lock at Sent and Confirmed (R6-1). Pending call #6 locks only Confirmed and Signed, with Revise.
- **The upgrade modal (F·10).** Yash keeps 1.0's modal on PLG's Free plan. 2.0 uses one bell row (REG-2135).
- **Custom lead stages (A·4).** His hold stands (REG-1714). PLG studios' own funnels must be mapped onto the seven stages, with a log.
- **Client to-dos (D·13).** Left out by M-03. Studios that switched Homeowner Tasks on would lose them; port the open ones as project tasks.

**Out of date in the scope tables** (built in 2.0 since `a49dc18`): the 5-minute ask throttle (A·12, REG-1252) · G I / G E (B·10,
REG-2487) · per-line GST (C·1: it was already an Items column; GST is rounded once per rate, REG-2393) · Clone (D·4: Duplicate project,
REG-1601) · several dependencies (D·15, REG-1213) · the public pricing page (F·9, REG-2495).

## The four product questions (handoff §4)

1. **The "Unseen" scope.** 2.0 now calls it *Not opened yet* (REG-3114). It drives the listing's new-lead band and the rail's count
   (REG-2505), and PLG has no `seen_at`. **Recommendation:** port `leads.seen_at` (additive), set by the first open by any member. Mark
   every lead seen at the switch, so day one has no flood of "new"; only leads that arrive afterwards start unopened. Until the column
   lands, hide the scope and the count, and don't show an empty one.
2. **The untouched-lead delay.** 2.0 has it: Settings › Lead management › Untouched leads (REG-798), 15 minutes to 1 day, 30 minutes by
   default. It feeds the bell's "A new lead is untouched". **Recommendation:** keep the card. PLG computes the rule the same way (a New
   lead, no contact log, older than the delay), and only for leads that arrive after the switch.
3. **The "how ownership passes" hint** (REG-847: "make another member an Owner, then they can change your role"). PLG allows one Owner
   per studio. **Recommendation:** port 2.0's rule onto PLG: only an Owner makes an Owner, nobody changes their own role, and the studio
   keeps at least one. The hint then stays true word for word. If PLG must keep a single Owner for billing, the hint is wrong there. In
   that case, design a "Make {name} the Owner" handover (S) rather than keep a false hint.
4. **Contracts already numbered "…2".** **Recommendation:** never rename a contract the client has seen or signed. Its signed copy,
   fingerprint, file name and the client's own copy carry that name, and 2.0's rule is that a signed contract keeps its copy. Rename only
   Drafts that were never sent, as R66 did for the demo, and list them in the port log. New contracts follow REG-788 from the switch.

## `copy-for-vicky.md` (on `quotes/port`)

About 280 quoted strings in 21 sections. One section is "none new", and some lines quote the prototype's or the spec's own words for
context, so roughly 250 are the port's own. They are snackbars and failure lines, singular forms, loading / empty / error states, banner
and lock lines, dialog titles and bodies, tooltips and aria-labels, the mention emails / WhatsApp, and 1.0 Digitizer words carried over.

Several contradict 2.0's words or rules today:
- **Status:** "Sent to client" / "marked Sent to Client" → **With client**.
- **Locks:** "The quote is locked while they have it", "Sent - / Confirmed - General Info is locked.", "Once approved the quote becomes
  read-only", and Signed with no Revise. 2.0 has no hard lock at Sent or Approved (REG-624), and a signed quote revises (pending call #6).
- **Client:** "homeowner portal" ("Send to homeowner portal", "Couldn't share to the homeowner portal") → **client portal**.
- **Trade:** "Add Category", "Rename category…", "Category name", "the category's lump sum" → **Trade**.
- **The Price book:** "From price book", "your price book", "Accounts › Price book", and "My Items" outside the book ("Also add to My
  Items", "From My Items", "tier from My Items") → **the Price book** / *Add from Price book…* / Company › Price book (C-122). The line
  item's own words are **Add item**, not "Add line".
- **Sections:** "Use a Package", "Package tier" → **Section**.
- **Things 2.0 decided against, named on screen:** "Item ID / SKU", price tiers ("50 and up tier", Q-06 / Q-08), sorting the Items by a
  head (REG-483), a Source column, "Re-sync PDF", and the Digitizer's hero lines.
- **Style:** " - " used as a dash ("Revise - new version", "Applied "{name}" - your studio default") → 2.0 uses " — ". Title-case kind
  chips ("Quote Template", "Design Template") → sentence case (calm build T-06).
- **Phone:** "Enter a phone number WhatsApp can open, with its country code" and one international field → 2.0's 8-digit Singapore
  phone (REG-547), which falls under the countries hold.
- **Minor:** "lines" where 2.0's vocabulary says **items** ("Changed n lines", "Omit n lines"). 2.0 is itself mixed here.

Its note that the prototype says "Collapse All" is stale: 2.0 now says "Collapse all" / "Expand all", as the port does.

## Cards (2026-11-03)

Each home and each call above has a proposal card in `items/p1-*.json` (pictures in `img/p1-*`); the ledger's rows carry their card id in `item` (B·9 → `c26`, E·2 → `c24-8`).
