# RS3 · fork M — Messages, Issues, the client portal, the Client portal panel (R-151…R-163)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS3`, uncommitted. Looked at on the lane's `next dev` :3531 (dev.db copy); shots
`$RL/restore/RS3/shots/M-*.png` (1440 · 390 touch · 768 touch for the portal's row).

## 1 · Rows — 13 back · 0 in part · 0 not done

| Row | State | What, where |
|---|---|---|
| R-151 | **back** | /chat: every row wears its kind again — Direct · Group · Studio on members' conversations, Team on a project's / lead's team, a lead's blue **Client** (`KindChip` in `components/projects/messages/chat-inbox.tsx`, as at 83d7c1f8). The open conversation's head wears the same tag (Direct · Group · Studio before "Just the two of you" / "You, …" / "Everyone at the studio · n people"; Team; a lead's Client). Stand-in removed: the one "Team" tag on every internal row (`isInternal`). |
| R-152 | **back** | /chat: a client's row is titled by its project's name again ("HDB 5-Room — Benjamin Han"; a lead's by the client). Stand-in removed: the "{Client} · client" title (`rowTitle`). |
| R-153 | **back** | /chat: the conversation head's readers line — "Benjamin Han and Mei Ling Han read this on their page" (a client's), "The team on {project} — {client} never sees it" (a team's), "The team on {name}'s lead — they never see it" (a lead's team) — and under the composer as before. `readersLine` (conversation.tsx) is the reference sentence again (full names, "read this on their page") — the head and the composer say one sentence, as at the reference (▲ 1). |
| R-154 | **back** | /chat: the empty pane's help "Its messages open here. A client reads theirs on their page; Team, Direct, Group and Studio ones stay in the studio." (`PICK_HELP`, page + its ghost `chat-ghost.tsx`). |
| R-155 | **back** | A project › Client › Messages: each client line says "· Client" again (the `clientChip={false}` and the `Conversation` prop the build added for it are gone; the line's look stays today's secondary words, not a caps tag — that restyle was not on the list). |
| R-156 | **back** | Issues: the status chip on every card, "Open" on the Open list too (`saysStatus` and the card's `scope` prop gone; both callers updated). The demo has no `open` issue (all three are Being fixed), so it shows on the first new or reopened one. |
| R-157 | **back** | Issues (/tickets): the project's number before its name on the card's line ("P-2026-002 · HDB 5-Room — Benjamin Han · …"). The issue's number stays at the line's end (the build's move, not a removal) and no longer breaks at a hyphen when the line wraps on a phone (`.subNumber`, nowrap). |
| R-158 | **back** | Issues: who reported it, with "(studio)" for a member — the card's line is `raisedLine` again: "Damage or breakage · Reported 22 Oct by Mei Ling Han" (today's day format `ticketDay`). Dane's merged changes (Assigned to / Unassigned, the avatar tooltip, the drawer, the chips' order) are untouched. |
| R-159 | **back** | Client portal (desk): Choices · Designs · Floor plan · Messages · Issues · About · Files are links in the top bar again beside Home · Schedule · Updates · Payments (`tabs.map` in `portal-frame.tsx`, the ghost's bar `portal-ghosts.tsx` too). Stand-in removed: the desk "More ▾" button and its menu (`portal-nav-more`, `-menu`, `-row`, `.navMore`, `.menuRow`; none in guard-before) — ▲ 2. The phone's dock + More sheet are unchanged. |
| R-160 | **back** | Portal › Schedule: the invoices sent sit among the milestones under All again (and under Payments) — the reference filter in `portal-schedule.tsx`. |
| R-161 | **back** | Portal › Choices: each choice's state tag (Waiting for you · With your designer · Chosen) under its title on the client's page again (`choice-board.tsx`, every mode). |
| R-162 | **back** | Portal › Schedule: while two milestones run, "You are here" is on the first running one (`portalStages`, `lib/portal/schedule-model.ts`). The build's other half — never on a paused one while another runs — stays (not on the list). |
| R-163 | **back** | Client portal panel: "Not invited yet" in the person's line beside the "Not invited" chip — the client's row (`client-access-panel.tsx`) and each household row (`household-rows.tsx`). |

## 2 · Ledger (what · was · now)

- /chat row kind tags · one "Team" tag on internal rows (calm) · Direct / Group / Studio / Team / a lead's Client (reference). Stand-in removed.
- /chat client row title · "{Client} · client" · the project's name. Stand-in removed.
- /chat head · the tag (Team only) or nothing on a client's; readers said under the composer only · the kind's tag + who reads it, in the head and under the composer.
- Readers sentence · "Benjamin and Mei Ling see this" (composer) · "Benjamin Han and Mei Ling Han read this on their page" (head and composer).
- /chat empty pane · "Pick a conversation" alone · + its help line (page and ghost).
- A project's client thread · no "Client" on lines · "· Client" on each client line.
- Issue card · no status on the Open list; "{project name} · {category} · {day} · {number}" · status chip on every card; "{P-number} · {project name} · {category} · Reported {day} by {name}[ (studio)] · {number}".
- Portal desk bar · Home · Schedule · Updates · Payments · More ▾ (menu with per-section counts) · every section as a link. The More ▾ and its menu are removed.
- Portal Schedule › All · milestones and Project started only · + the invoices sent.
- Portal choice card (client's page) · no state tag · its state tag.
- Portal "You are here" with two running · on no row · on the first running one.
- Client portal panel person line · "9100 8254" · "9100 8254 · Not invited yet" (client and household).

## 3 · Probes (node --check ✓ on each; not run — the lane runs them after its build)

Restated back to the reference, each marked `(the restore 2026-10-31, a deliberate change)`:
- `parity-map-build/verify-pm-g.cjs:189` — /chat's pinned first row is "HDB 5-Room" again (R-152).
- `pending-modules/verify-pm2-s42c.cjs:325` — the empty pane's help line (R-154). **Not in the lane's list — add pm2-s42c to the run.**
- `pending-modules/verify-pm2-s46b.cjs:163-167` — the card names its project by its number (`P-2026-002`, the reference check).
- `parity-map-build/verify-pm-f.cjs:180 · 198` — each invoice sent is on the rail under All too (the Payments-chip check the build added is kept).
- `projects/verify-pj-gap-h.cjs:99` — /chat row title "HDB 5-Room" (R-152); `:271 · 320 · 325` — the desk bar read from `portal-nav` (R-159).
- `projects/verify-pj-r4a.cjs:111`, `verify-pj-r8.cjs:327`, `verify-pj-r9.cjs:287`, `verify-pj-gap-g.cjs:232 · 259` — a section in the desk bar is its own link (R-159); the calm build's `deskSections` / `deskHas` helpers (which opened More ▾) are removed from all five files.
- `responsive-all/verify-rwd-w3.cjs:245 · 262` — every section link ≥44 at 768 touch; on a phone held sideways the current section's own link is inside the row (R-159).
- `responsive-all/verify-rwd-c2.cjs:193` — at 768 upright the row scrolls and fades again (the reference's three checks; R-159).

Added (restored elements):
- `pm2-s26.cjs:148` — rows wear Direct · Group · Studio · Team · a lead's Client (R-151); `:212` — a direct conversation's head wears Direct.
- `pm-g.cjs:98` — a project's client lines say "· Client" (R-155); `:190` — /chat's client conversation head says who reads it (R-153).
- `pm2-s46b.cjs:167` — the card says "Reported … by … (studio)" and wears its Open chip (R-158 · R-156).
- `pj-gap-d.cjs:127` — the portal choice's own head wears "With your designer" (R-161).
- `pj-r4a.cjs:125` — the panel's person line says "Not invited yet" (R-163).

**Probes outside the lane's list that these rows touch — run them too:** pj-r4a · pj-r8 · pj-r9 · pj-gap-g · pj-gap-h · pm2-s42c (fork S also edited pj-r8 and pj-gap-g).

Checks run here: `npx eslint` on every folder of mine — clean; `npx tsc --noEmit -p .` — 0 errors (whole tree, at the time); `npm run design:lint` — nothing new; the guard on the worktree — none gone except `testid:library-meta` (the allowed close-out exception).

## 4 · Requests

None. (`components/om/empty-state.tsx` already draws no paragraph when `help` is empty, and draws it when given — nothing needed from RS1.)

## 5 · ▲ For Vicky

1. **One readers sentence, as at the reference.** R-153 brings the head's line back with its own words ("Benjamin Han and Mei Ling Han read this on their page"). The head and the composer have always printed one function's sentence, so the composer reads the reference's words again too. The calm build's shorter "Benjamin and Mei Ling see this" (W-121) was written for "said once". If you want the shorter words, both places change together. On a phone the head's line is cut with an ellipsis, as it was at the reference. The full line is under the composer.
2. **The portal's desk More ▾ is gone with its per-section counts.** Every section is a link in the bar again, so the menu would only repeat them. Its rows also counted what waits on the client in each section (e.g. "Choices 1"), which the reference bar never showed. That count now shows only on the phone's More sheet. At a desk, Home's "n things need you" and the bell say what waits. On a touch 768 the row scrolls inside itself again with its edge fades, and the studio's name is cut ("De…"), both as at the reference (W3-12's centring keeps the current section in view).
3. **The issue card's line is long again on a phone** (two or three lines: number, project, category, reporter, issue number). That is the reference's content. The only addition: the issue number no longer breaks at a hyphen (a defect the longer line exposed).

## 6 · Register rows (staged)

| REG-RS3.M1 | Messages (/chat) | **Each conversation wears its kind again: Direct · Group · Studio, Team, a lead's blue Client, on its row and in the open conversation's head; a client's row is titled by its project; the head says who reads it ("…read this on their page" / "…never sees it"), as the composer does; the empty pane keeps its help line** — the restore of what the calm build removed (R-151 · R-152 · R-153 · R-154) | user-directed |
| REG-RS3.M2 | A project › Client › Messages | **The client's lines say "· Client" again** — the restore (R-155) | user-directed |
| REG-RS3.M3 | Issues (/tickets, a project's Issues) | **The card wears its status on every list (Open too), names the project by its number and says who reported it ("Reported 22 Oct by Mei Ling Han", a member's "(studio)"); the issue number never breaks at a hyphen** — the restore (R-156 · R-157 · R-158); Dane's merged changes kept | user-directed |
| REG-RS3.M4 | Client portal (desk) | **Every section is a link in the desk bar again (the More ▾ menu went), its ghost too** — the restore (R-159) | user-directed |
| REG-RS3.M5 | Client portal › Schedule · Choices | **Invoices sent sit among the milestones under All; "You are here" on the first running milestone when two run; a choice wears its state tag on the client's page** — the restore (R-160 · R-161 · R-162) | user-directed |
| REG-RS3.M6 | Client portal panel | **"Not invited yet" beside the Not invited chip, for the client and each household member** — the restore (R-163) | user-directed |
