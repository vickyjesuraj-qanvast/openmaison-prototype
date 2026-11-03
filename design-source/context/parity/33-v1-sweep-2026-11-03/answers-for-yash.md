# Answers for the round-6 port (Vicky, 3 Nov 2026)

For Yash. Your round-6 plan (`docs/superpowers/specs/2026-10-19-vicky-round-6/` on 1.0's `quotes/port`) and the 28 Oct handoff asked
Vicky for three things: a home for each "left out on purpose" item PLG users have today (rule P-1), four product questions, and a sign-off
on `docs/features/quote-editor-v2/copy-for-vicky.md`. He answered all of them on 3 Nov ("As recommended" on every card of the drawn
report). Each answer below names its card; the cards, with today's screen and the proposal drawn on it, are in
`design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01/pending-proposal-2026-11-03/items/<card>.json` and `img/`.
The whole P-1 list, row by row, is `ledger/p1-ledger.json` beside them (77 rows: 25 already in 2.0, 11 given a home, 21 staying out,
14 for the developers, 6 Platform).

## 1 · P-1: the 11 items given a home in 2.0

Being built in the prototype now (the pending calls build, 3 Nov); port them from the next prototype cut:

| Scope row | What PLG users keep | 2.0's home | Card |
|---|---|---|---|
| A·5 | Add member refused once every seat is used | Company › Members › Add member (with Change seats) | `p1-a5` |
| B·1 | Custom roles and one member's exceptions | Settings › Roles & access, editable per role, New role; exceptions | `p1-b1` |
| B·9 | No Download PDF / print until approved | Settings › Quotes & pricing › Quote approval, off by default | `c26` |
| C·1 | A line discount in S$ as well as % | The Items Discount column | `p1-c1` |
| C·2 | Several approvers | Backup approver takes several members | `p1-c2` |
| C·5 | A code before the client's quote link opens | A Settings switch + a code step on `/quote` and `/confirm` | `p1-c5` |
| C·7 | A fixed amount first in a payment template | The Payment schedules editor's first payment takes % · S$ | `p1-c7` |
| C·8 | SKU, sub-category and an internal note on Price book items | The item dialog's More details | `p1-c8` |
| C·13 | Round the grand total | Its own Totals line | `p1-c13` |
| D·7 | The critical path | Schedule › Timeline | `p1-d7` |
| E·2 | 1.0's furniture library | The 3D Space Planner's library (393 pieces as drawn shapes; the 113 MB of models later, from storage) | `c24-8` |

## 2 · Calls beyond the homes

- **The Sent lock (your R6-1).** One rule on both products: a quote locks at **Confirmed and Signed** (what the client agreed to), and
  stays editable With client; changes go through Revise. Please move PLG from R6-1 to this rule, so the port's "The quote is locked while
  they have it" banner isn't needed. (`p1-x-sentlock`, `c06`, which is being built.)
- **The Free plan's upgrade modal.** Keep 2.0's bell row on both products, no modal. Every moment, offer and answer is kept; only the way
  it shows differs. (`p1-x-upgrade-modal`; REG-2135.)
- **Studio health.** Keep it counted from the studio's own records. PLG keeps its product analytics out of sight; telemetry tiles would
  reverse his Q-16 "No" and need his yes first. (`p1-x-telemetry`; REG-2088.)
- **Client to-dos (Homeowner Tasks).** Keep 2.0's way. At the port, a studio that switched them on gets its open to-dos as tasks on the
  project, named for the client ("Ask Ryan: bring the keys on Friday"), with a list of what moved. (`p1-x-client-todos`.)
- **Custom lead stages.** Keep the seven. Map each studio's stages onto them, every lead kept in place, and show the Owner one note the
  first time they open Lead stages. (`p1-x-stages`; the rule is in `FROM-1.0-TO-2.0.md` §9.)
- **Countries and languages.** Still on hold. PLG studios outside Singapore stay on the classic UI until the hold lifts, so nobody's
  currency or tax changes under them; keep PLG's region config under 2.0's formatting. (`p1-x-countries`.)
- **The Cookie Policy.** 2.0's sentence "We do not use advertising or tracking cookies" is untrue on PLG. Don't publish it as it stands
  when PLG takes 2.0's website; the words, and whether a consent choice is needed, are for Vicky and OpenMaison's legal adviser.
  (`p1-x-cookies`.)

## 3 · The four handoff questions

1. **Unseen ("Not opened yet").** Port `leads.seen_at`. At the switch every existing lead counts as opened; only new arrivals start
   unopened. Until it lands, hide the scope row, the band and the count. (`p1-q1`.)
2. **The untouched-lead delay.** Keep 2.0's card (30 minutes by default); PLG works out the rule only for leads that arrive after the
   switch. (`p1-q2`.)
3. **How ownership passes.** Port 2.0's rule (an Owner makes an Owner). If PLG must keep a single Owner, the Owner's row gets "Make
   {name} the Owner" with a confirm naming what passes (the plan, the bills, Settings); that screen comes back to Vicky for review.
   (`p1-q3`.)
4. **Contracts numbered "…2".** Never rename one the client has seen or signed. Rename only drafts never sent, at the port, where the new
   name is free; log every rename. New contracts follow REG-788 from the switch. (`p1-q4`.)

## 4 · `copy-for-vicky.md`

Take 2.0's words wherever the port's contradict them, and sign off the rest (singular forms, failure lines, empty states) as written
(`p1-copy`):
- "Sent to client" → **With client**; "homeowner portal" → **client portal**;
- "Add Category", "Rename category…", "Category name" → **Trade**; "Add line" → **Add item**;
- "From price book", "your price book", "Accounts › Price book" and "My Items" outside the book → **the Price book** ·
  **Add from Price book…** · **Company › Price book**;
- "Use a Package", "Package tier" → **Section**;
- " - " as a dash → " — "; Title Case kind chips ("Quote Template") → sentence case;
- drop the words for things 2.0 decided against: the lock lines at Sent / Approved (see §2), price tiers, sorting the Items by a head
  (REG-483), "Re-sync PDF", the Digitizer's hero lines. "Item ID / SKU" stays, now that `p1-c8` is built. The international phone field
  follows the countries hold.

Two claims in the handoff are out of date: `/pricing` lands on the website's Pricing page (S46D), and revision marks were built in S44F.
Vicky is he/him.
