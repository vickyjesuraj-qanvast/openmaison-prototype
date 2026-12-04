# DOC — quotes, approvals, contracts and what the client sees: the smooth version

Lane DOC, 3 Dec 2026, on :3011 (main @ 717c2536, scratch `audit.db`). Records I made: lead **Audit-Doc Tan** and quote **OM-10010**
(sent for approval as Sarah, approved and marked Signed as Dane, then revised to v2). Shots: `$AUD/shots/DOC/`. Findings: `DOC.json`.
Nothing here is built. Each move keeps 1.0's features and the house's rules (nothing lost · one filled button · calm at rest).

---

## Move 1 — One house treatment for "waits for approval" (the team's ask c)

**Problem.** One state, six looks today. A yellow 10px tag on lists, 3.1:1 contrast (DOC-04). A grey tag and a grey pill in the editor
header (DOC-03). A light-purple bar under the tabs, the same purple as the Signed lock (DOC-07). Purple link text in the Price book
(DOC-26). Grey "1 approval" text in the Settings list. A grey circle in the bell (DOC-05). A grey info box in the contract's Send dialog
(DOC-10).

**Proposal: two variants of one piece, `ApprovalMark`** (a new `components/om/approval-mark.tsx` composing the DS outlined Tag).

| | Waits on **you** (you can approve) | Waits on **someone else** (you sent it, or can't approve) |
|---|---|---|
| Tag | DS outlined Tag, **yellow tone** — fill `--om-color-tertiary-yellow-variant2`, text darkened to ≥ 4.5:1 (`--om-primitive-tertiary-yellow-d80`-level), leading `approval` glyph 16 | The same yellow Tag and glyph |
| Words | "Waiting for you" | "Waiting for Dane" (the named approver), or "Waiting for approval" when it went to the studio |
| Verb | **Approve** as the row's text button (DS `appearance="text"`). Request changes in ⋮ on a row, beside Approve in a bar | None. A ⋮ row "Remind Dane" (1.0 had a nudge) |
| Bar in the record | A yellow-tone bar (`--om-color-tertiary-yellow-variant2` fill, 1px `--om-color-tertiary-yellow-default` bottom rule). Sender's note quoted. Request changes (outlined) + Approve (the screen's one filled button) | Same bar, no buttons; "Sent 4 min ago to Dane or Hui Min · your note: '…'" |
| Rail / dock | A **count badge** (DS Badge `count`) on the place that holds them: the bell, and the Dashboard tile on the rail and the phone dock. Count = `topNeedsCount` of approvals only | No badge (nothing for you to do) |
| Bell | A first bucket "**Waiting on you · n**" above Due, its rows in the yellow disc | — |

**What it removes.** The purple approval bar (`quote-bars.tsx:39` `data-tone="await"` → yellow). The grey header MetaChip (gets the
tone). The purple link text in the Price book Status column. The grey "1 approval" in the Settings list (→ the Tag, compact). The purple
tint on to-do chips at rest (they rest outlined, tinted only when pressed, DOC-18). Purple goes back to the action, the place and what's on.

**Surfaces it covers (all walked as Dane and as Sarah):**
- the Quotes list's tag and to-do chip
- the lead's Quotes tab and Overview card
- the editor header and bar, and the phone/tablet Next card
- the download hold's grey ⋮ rows
- the bell, the Dashboard's Approvals tab and its drawer, the /tasks line
- Price book items (the editor's modal and the page), template approval (gallery + folder tiles)
- project money: VOs, POs, bills, expenses, time asks
- the contract Send dialog's "sending this approves it"

**Closes** DOC-03 · 04 · 05 · 07 · 10 · 18 · 26 · 28.

## Move 2 — Approvals in the order a client feels them

**Problem.** In the Dashboard's Approvals tab the quote is 7th of 9, under a S$39 expense. In the bell it sits below ten Due rows. The
drawer cuts the key word ("OM-10010 is waiting for …") (DOC-05, DOC-06).

**Proposal.**
- One order everywhere (Dashboard tab, drawer, bell bucket, `/tasks` line): **what holds up a client first** (quotes, VOs, payment-schedule
  asks, countersigns), then **money going out** (POs, bills, expenses), then **the studio's own house** (templates, Price book, time asks).
  Oldest first inside each.
- The drawer's titles wrap to two lines.
- `/tasks`' line opens the same Needs drawer in place, rather than leaving the page (DOC-33).

**Removes** a page hop and the ellipsis. **Closes** DOC-05 · 06 · 33.

## Move 3 — The approver's phone gets the same decision as the desk

**Problem.** At ≤ 1024 the approval bar isn't drawn. The Next card tells the approver to "request changes from ⁝.", and the sender's note
is lost at every touch width (DOC-08).

**Proposal.**
- The Next card quotes the note on its second line ("“Please check the margin” — Sarah").
- The foot is the house `SavePair`: **Request changes** (outlined) · **Approve** (filled). Edit moves to ⋮, where Duplicate and Revise
  already live.
- The checks fold ("2 checks to look at") opens the existing checks sheet.
- Touch targets in this header and summary go to 44 (DOC-24), and the Price book's 13×13 boxes get 44 hit areas (DOC-25).

**Closes** DOC-08 · 24 · 25.

## Move 4 — One honest sentence per state on a record

**Problem.**
- A signed quote says Signed four times and offers Revise twice (DOC-12).
- A declined VO says "With client" (DOC-01, blocker).
- The refusal tells a sender to do what they did (DOC-09).
- A manually signed quote claims the client "can see it" (DOC-32).
- Desk and phone disagree on the next step after signing (DOC-23).

**Proposal.** The state's words come from one place: `next-step.ts` already writes them for touch. Make the desk `SentBanner` /
`ApprovalBar` read the same function:
- Signed → "Signed by Benjamin on 27 Sep — locked. Revise to change it." One Revise. The Items head keeps only a lock glyph with a tooltip.
- Declined (VO) → "Ryan declined this on 24 Nov — “We’d rather keep…”. Revise it or archive it." With the yellow 'back with you' tone.
- Waiting (sender) → the hold's own words ("Waiting for Dane or Hui Min's OK — it opens once it's approved") for the view link and the
  status menu.
- Signed on a lead not yet Won → the desk banner gets the phone's **Move to Won**.

**Removes** two repeated lines and one duplicate door. **Closes** DOC-01 · 09 · 12 · 23 · 32.

## Move 5 — VO from a signed quote

The studio's ask (Dyel): *"I created a lead, made a quote, got it signed, then went to create a VO from it, but it won't let me until I
create a project first."*

**What a no-projects studio hits today** (walked on OM-10010, shots `dyel-*`):
1. The signed quote's ⋮ (editor, lead row, phone sheet) has no variation order. The only path is Revise — new version.
2. Revise ("Start version 2?") turns the **whole quote** back into a Draft. The lead's Quotes card then reads "Draft — not sent yet · Only
   your studio can see it", and the signed S$5,395.50 lives only in Version history. The client must re-read and re-sign everything.
3. A VO exists only as `quotes.kind='variation'` with a `project_id`. It starts from a project's Payments › New ▾, Choices, or the
   portal (`project-money.tsx:213`, `draft-variation.ts insertVariationOrder`). A studio that never makes projects can't reach it.

**Recommended design** — OpenMaison's **standard for every studio, no knob.** It is a better experience, not one studio's preference, and
nothing changes for a studio that uses Projects.

- **Where the press lives.**
  - A **Variation order** row on the signed (or confirmed) quote's ⋮, under Revise — in the editor, on the lead's Quotes row, and in the
    phone's ⋮ sheet. Help line: "A change to what Benjamin signed — he approves just the change on its link."
  - The lock banner's sentence gains it as a second text button: "Signed by Benjamin on 27 Sep — locked. **Add a variation order** ·
    Revise".
  - Revise stays, for "the whole quote changes".
  - The lead's Quotes tab lists the VO **under its quote** (indented, "VO-1 · +S$1,133.60 · With client"). It never appears as a
    second quote.
- **What it hangs off before a project exists.** The signed quote: `quotes.kind='variation'`, `lead_id` = the lead, `project_id` = null,
  and a new additive column `from_quote_id` = the signed quote (contracts already use the same name). The VO editor's context line reads
  "A change to OM-10010 (signed S$5,395.50): S$5,395.50 today, S$6,529.10 once Benjamin approves it." That is the project line's words,
  with the quote as the anchor.
- **Numbering.** From the quote it changes, so the client sees which agreement moved: **OM-10010-VO1, -VO2…** A project's VOs keep
  "VO-n" as now. If the studio's revision mark is set (R1), a VO never takes it — the VO is not a revision.
- **When a project is made later** (Won → its step): every VO on the lead with `project_id` null is attached to the new project, and the
  project's contract starts at the signed quote **plus the approved VOs**. Payments rebalance as the Money tab does today on an approval,
  and Activity logs "VO-1 joined the project". Unapproved ones join as With client / Draft. Nothing is renumbered: the client's link and
  the number on their copy stay.
- **The client's side.** The same `/confirm/<token>` VO page ("Change to the contract +S$1,133.60 … your contract goes from S$5,395.50
  to S$6,529.10"), with the quote named instead of a project.
- **Copy** (invented copy, to log):
  - ⋮ row "Variation order", help "A change to what {client} signed — {first} approves just the change on its link"
  - banner text button "Add a variation order"
  - VO context line "A change to {number} (signed {amount}): {amount} today, {new} once {first} approves it."
  - lead row "{VO number} · {±amount} · {state}"
  - Activity "{VO number} joined {project}"
- **Rules kept.**
  - Approval: a VO goes through the studio's quote approval like any quote. The Accounting role still can't start one (MI-007).
  - The signed quote stays locked and stays **Signed** on every list.
  - VOs stay out of every quote list's counts (`kind = 'quote'`).
- **1.0 parity.** 1.0's answer (f26869294) is "Create revision" (QT-014 → QT-014-R1 superseding the signed one) without a project, and
  "Create revision (VO)" with one. 2.0's Revise already is the first. This adds the change-only document 1.0 gave project studios to
  everyone, without the extra step.

**Closes** DOC-02 (and the decline wording in DOC-01 applies to these VOs too).

## Move 6 — Documents end where they end (ask d)

**Problem.**
- The Price book modal's list ends at 0px with no end mark (DOC-16).
- The confirm page's pinned foot keeps its shadow over nothing (DOC-29).
- The Create Quote modal is 340px of empty height (DOC-14).
- The signing page's foot wraps to three lines beside a half-width button (DOC-29).

**Measured.**

| Container | End gap | Foot shadow at the end |
|---|---|---|
| Price book modal list | **0px** (last row 758, box 759) | None; the foot has no shadow |
| Phone editor summary (OM-10010) | ≈ 89px above the foot (it holds the Maison AI button) | An inset 1px rule; stays, which is fine |
| `/confirm` VO page, 390 | No scroll (content ends above the 140px bar) | **Shadow stays** (0 -12px 24px -12px) |
| `/confirm` quote page | 72px bar | **Shadow stays** |
| Bell panel list | **0px** | — |

**Proposal.**
- Every scroller in a dialog, sheet or panel ends with the house 16 (24 under a pinned foot).
- Feet take `page-foot`'s at-end rule: the shadow only while something is under it.
- Dialogs size to content (`height="xl"` only for the full gallery).
- The signing foot stacks: the signed line, then a full-width "Download a copy" whose icon is download, not share.

**Closes** DOC-14 · 16 · 29.

## Move 7 — The Items table at rest

**Problem.**
- Every row's ⋮ is purple (`item-row.tsx:666`, `variant="primary"`).
- The locked "Export…" slides to the card's edge (DOC-22).
- The snackbar lands on the Items head (DOC-30).

**Proposal.**
- Bare ⋮ with the calm rest (`.restTool`) under a mouse; visible on touch.
- Export lives once, in the Items ⋮.
- The editor's snackbar rests above the sideways bar.

**Changes the mock** (1440: the kebabs lose their colour). **Closes** DOC-11 · 22 · 30.

## Move 8 — One fact, one word, one date style across the documents

- **Dates.** Drop this year's year on every screen surface: Saved stamps, General info's summary, X-Ray recents, the signing page's
  "Sun, 27 Sep ’26". Papers keep the year (DOC-13).
- **Counts.** The Price book counts the same set everywhere (106 / 107, DOC-15).
- **Empty values.** The Follow up column says "—" at rest (DOC-17).
- **Two-grade totals.** These name the studio's noun ("Board E1") (DOC-31).
- **Tones.**
  - A Draft quote is plain everywhere, including the contract screen (DOC-27).
  - Contracts' Signed copy column shows a file mark, not a cut name (DOC-20). Its search placeholder fits (DOC-19).
  - X-Ray's recents keep one ⋮, at rest (DOC-21).
  - The Create Quote modal's tiles use one date style (DOC-34).

**Closes** DOC-13 · 15 · 17 · 19 · 20 · 21 · 27 · 31 · 34.

---

### What I couldn't reach
- **The signing page's "place a signature by choosing where" and countersign on a phone.** I opened only signed and Draft contracts; I sent
  none, to keep the demo's contracts untouched.
- **A held download.** Download holds are off in both studios (`holdDownloads: false`), so "Waits for X's approval" never showed.
- **Urban Home's own quote editor.** The scripted open found no row link in UH's list; its list matches Demo's.
- **Keyboard grid, row drag, Find and paste** in the Items table. I saw them but didn't press them.
- **Reduced motion.**
