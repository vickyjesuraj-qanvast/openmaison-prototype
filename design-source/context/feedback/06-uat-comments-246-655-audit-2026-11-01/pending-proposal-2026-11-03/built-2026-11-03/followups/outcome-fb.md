# FB — Company, Settings and the website (the Cut 3 follow-ups, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-FB` (from `1174afde`, uncommitted). Register rows REG-4965…4968 in `reg.md` beside this file.
Probe `design-source/verify/pending-calls/verify-pc-fb.cjs` (id `pc-fb`) — **49 / 49** on a fresh copy of the lane DB, put back as found. Shots
banked in `design-source/verify/pending-calls/fb/` (11: each item at 1440 and 390). No migration, no repair, no baseline change.

## 1 · Items (rows = his four answers)

### sx6 — seats on Reactivate and a role change · built (REG-4965)
His answer: "Yes, refuse both in the same words." (SX's outcome §2 item 6; card p1-a5.) 1.0's seat rule (PLG `1de6d2259` / `23bbbf76d`) names
additions and invitation sends only — this extends it to the two other ways a member comes to take a seat, as recommended.
- **Server** (`app/company/members-actions.ts`): `reactivateMember` asks `seatRefusal(role, name)` (the one Add member and Invite again ask)
  after its Owner rules; `setMemberRole` asks it when the move is from a role that takes no seat (Accounting, Marketing) into one that does
  (`takesNewSeat` in `lib/company/member-rules.ts`). `setMemberStudioRole` (Settings › Roles & access' studio roles) goes through
  `setMemberRole` with the role's base, so it is refused the same way. The member asked about is never among the takers counted.
- **UI** (`components/company/members-view.tsx`): on the Deactivated card the row's verb rests when no seat is free — Reactivate, and Invite
  again (already refused on the server since REG-4875, so the row now says it before the press) — through the house refused control: a
  hover or a tap says the whole line ("All 6 seats on your plan are used — add a seat for Alex first. A seat more is S$35 a month."; a tap
  says it in the snackbar, REG-273's channel), with **Change seats** beside it where Add member offers it (the Owner on an active Pro —
  Studio); an Admin reads "Dane changes the plan’s seats." and gets no button. A role change into a seat with none free is said in the
  snackbar in the same words with Change seats as its action, never sent; the Role box keeps the role (a studio role asks first through
  MemberRoleField's new optional `refuse`). Designer → Admin, a move into Accounting / Marketing, or any move with a seat free, as before.
- **An Undo is not a Reactivate** (found by `pm2-s30`, see held 1): the snackbar's Undo after Deactivate / Cancel invitation also calls
  `reactivateMember` (with what the deactivation let go). It is never refused for seats while it is an Undo — ten minutes from the
  deactivation (`undoesDeactivation` · `UNDO_SEAT_WINDOW_MS` in member-rules.ts) — so a studio already past its seats (REG-4875 removes nobody)
  gets back the member it just let go; a Reactivate pressed later on the Deactivated list asks the seats.
- **Reaches:** Company › Members at every width; Settings › Roles & access' studio roles (same server path); the two Undos above. Nothing else
  in 2.0 reactivates a member or changes a role (searched: the provider's provisioning seam adds, `lib/studios/create.ts` makes a studio).
- Probe: refused + line + Change seats at 1440, the server's refusal when the page thought a seat free, Reactivate once a seat is there, the
  Admin's line, the 390 tap, Deactivate's Undo past the seats bringing the member back and a later Reactivate resting; Marketing → Designer
  refused (snackbar, Change seats, role kept), the server's refusal, Designer → Admin goes through at a full plan, Marketing → Designer with a
  seat free goes through, 390.

### sx7 — the news consent on Your notifications · built (REG-4966)
His answer: "Yes, a line on Your profile › Your notifications." (SX's §2 item 7; card c35; PDPA asks for a way to withdraw.)
- A switch row after Muted, in the card's own switch-row look (`consentRow`, as Your signature's consent and New leads): "News and offers
  from OpenMaison" over "On since 3 Nov ’26 · by WhatsApp and email" / "Off since {date}" / "Off". The switch gives or withdraws at once,
  stored with its moment (`marketing_opt_in` + `marketing_opt_in_at` = when the current answer was given), put back on a refusal, one keyed
  snackbar. Server `setMyNews` (app/notifications/personal-actions.ts): the signed-in member's own row only; the same answer again writes
  nothing.
- **Who sees it:** the member alone, on their own card (Company › Members never shows it — probed). It shows for the studio's Owners (sign-up
  asks the Owner; members added later are not asked, as in 1.0) and for anyone whose record already holds a choice, so a consent once given
  can always be withdrawn (`newsShown`, lib/notifications/personal.ts) — see held 3.
- **Reaches:** Your profile at every width; its ghost (the reveal draws the exact line, the loader an Owner's "Off" through the shell's
  `role.owner` seed); ⌘K's Your notifications row also answers "news", "consent", "unsubscribe". The sign-up box (REG-4876) unchanged.
- Probe: the Owner's line from the record, on → stored with its moment and read back as "On since {the record's date}", off → "Off since …",
  Company › Members silent, a Designer never asked has no line, a Designer whose record holds a consent sees and withdraws it, 390.

### sx8 — the founding year's helper · built (REG-4967)
His answer: "Yes: “Shown as ‘Est. 2014’”." `components/company/about-card.tsx`: the helper reads `Shown as “Est. {year}”` with the year as
typed once it is four digits; an empty or half-typed box keeps the example (2012). The page's double quotes kept (held 5). Probe: the saved
2014 shows, 2009 typed shows, "20" and empty keep the example — 1440 and 390. Nothing else prints that helper (the ghost draws the field
without it; the portal's "Est. 2014 · 12 years of homes" is unchanged).

### sx9 — Hangouts' Invite someone new at the seat limit · built (REG-4968)
His answer: "Yes, the same line and the same resting button." **One shared piece** `components/company/seat-note.tsx` (+ its own
`seat-note.module.css`, Add member's note look moved there unchanged): `useSeats()` (the plan's seats, who changes them, whether Change
seats is here), `SeatFullNote` (the line with Change seats), `SeatRest` (the resting press, "Add a seat first"), `SeatRestRow` (the
Deactivated row's pair). Add member's dialog now draws its line and its resting button through it — same words, handles
(`add-member-seats` · `add-member-seats-change` · `add-member-seat-rest`) and look. `components/hangouts/plan-view.tsx`'s dialog adds the
line under its three fields (`hangout-invite-seats`, `hangout-invite-seats-change`) and rests Invite (`hangout-invite-seat-rest`) — the
new Designer always takes a seat; `HangoutView.seatTakers` (lib/hangouts/queries.ts) counts as Members does. The server path is unchanged
(addMember's refusal; `couldnt` says a reason holding its own " — " as the whole line, so the snackbar reads just the line). Probe: line +
Change seats + rest + "Add a seat first" at 1440, a seat free → no line, the server's refusal with nobody added, the Admin's line, 390 sheet.

## 2 · Questions for Vicky (held to the end)

1. **sx6 — Undo in a studio already past its seats.** The snackbar's Undo of Deactivate (or of Cancel invitation) runs `reactivateMember`.
   Under the bare rule it would be refused in a studio already past its seats (grandfathered — REG-4875 removes nobody), which `pm2-s30`
   showed (it inserts four members by SQL, then Deactivate → Undo). Built: an Undo within ten minutes of the deactivation is never refused for
   seats — it puts back what was just let go, as 1.0 (which never limited reactivation) and "Undo on every remove" have it; a Reactivate pressed
   on the Deactivated list asks the seats. The cost: a studio could deactivate A, add B into the freed seat and Undo A within ten minutes, ending
   one past its seats. Alternative: the bare rule (Undo refused when no seat is free). Recommend keeping the window.
2. **sx6 — Invite again rests too.** The server has refused it since REG-4875; the row now rests it before the press, as Reactivate. Built for
   one look on the card. Recommend keeping.
3. **sx7 — whose line.** Built: the Owners (whom sign-up asks) and anyone whose record holds a choice. Alternative: every member, any of whom
   could give it. Recommend keeping — 1.0 asks only the person who signs up, and members added later are not asked.
4. **sx7 — one date.** `marketing_opt_in_at` holds the moment of the current answer, so a withdrawal's date replaces the consent's. Enough
   to prove the answer standing now; a consent history (a row per answer) is the developers' if PDPA asks for it. Recommend leaving it.
5. **sx8 — the quote marks.** The answer reads ‘Est. 2014’ (single); the page's helper has always used “ ” (double). Built: the year changed,
   the page's quotes kept. Recommend keeping.

## 3 · Ledger

| What | Where | Was | Now |
|---|---|---|---|
| Reactivate past the seats | Company › Members › Deactivated | live; nothing refused | rests, says Add member's line on a hover / tap; Change seats beside it (Owner, Pro — Studio); refused on the server |
| Invite again past the seats | same | live; the server refused it in a snackbar | rests the same way (server unchanged) |
| Deactivate's / Cancel invitation's Undo | Company › Members snackbar | always put the member back | still always does within ten minutes of the deactivation, even past the seats (`undoesDeactivation`) |
| A role change into a seat (from Accounting / Marketing) | Company › Members › Role | went through past the seats | refused: Add member's line in the snackbar with Change seats; never sent; refused on the server (built-in and studio roles) |
| News consent | Your profile › Your notifications | — (only stored at sign-up) | a switch row "News and offers from OpenMaison" · its date; withdraw / give, stored with its moment |
| News consent in the ghost | Your profile's loader / reveal | — | the row drawn |
| ⌘K "news", "consent", "unsubscribe" | global search | found nothing of it | find Your notifications |
| Founding year helper | Company › Profile › About | "Shown as “Est. 2012”" always | the typed year once whole; the example otherwise |
| Seat line + resting Invite | Qanvast Ops › Hangouts › Invite someone new | none; refused only in a snackbar after the press | Add member's line, Change seats, Invite rests "Add a seat first" |
| Add member's seat line and rest | Company › Members › Add member | drawn in members-view | the same words, handles and look, drawn by `components/company/seat-note.tsx` |
| `seatTail` · `takesNewSeat` · `firstNameOf` | lib/company/member-rules.ts | the tail inline in members-view | one rule for every seat refusal |
| `HangoutView.seatTakers` | lib/hangouts/queries.ts | — | the active members who take a seat |
| `YourNotices.news` · `newsShown` · `NEWS` · `setMyNews` | your-profile.ts · personal.ts · personal-actions.ts | — | the consent's read, words and write |
| `MemberRoleField refuse?` | components/company/member-role-field.tsx | — | optional preflight before a studio role is given |

## 4 · The guard and the probes

Guard (`guard.mjs diff $U/w11/guard-before.json $U/FB/g.json`): pages none gone · server actions none gone · handles none gone · keys none
gone · 5 new handles it reads as literals (`hangout-invite-seats` · `hangout-invite-seats-change` · `hangout-invite-seat-rest` · `notices-news`
· `notices-news-line`), plus three it can't read as literals (`member-reactivate-seat-rest` · `member-invite-again-seat-rest` and their
`…-change`, chosen per row). Static: `tsc` clean; `eslint` on every touched folder 0 errors (two warnings already in contract-templates-gallery.tsx);
`design:lint` nothing new.

**My probe** `pc-fb`: **49 / 49** on the final build, a fresh copy of the lane DB, put back as found.

**Area probes** (`run.cjs` on 3953 · 3954 through the limiter, fresh base copies): 24 probes, **all green but one that is not mine**.
pm2-s17 131 · sw-r4 35 · dane-p2b 57 · pc-sx 122 · pm2-s09 77 · dane-p6 41 · pm2-s27 160 · st-r1 71 · pm2-s43e 48 · st-r2 41 · pc-ro 58 · pm-d 33 ·
pm2-s01 84 · tpl-parity 24 · view-as 24 · ghosts-measure (every row Δ 0) · search 27 · pm2-s18 64 · pm2-s46a 118 · pm2-s30 109 · pm2-s31 105 ·
pm2-s37 84 · overlays 72 — 0 ✗ each. pm2-s27, pm2-s30, st-r2 and pm2-s09 are from a second run on the final build (after the Undo change);
the rest from the first, whose build differed only in `reactivateMember`'s Undo and the probe.
- **st-r3 32 / 33 — not mine.** "the Lost log carries the new name" expects exactly one Lost log with "Budget mismatch"; the base now holds
  five (later rounds' Lost leads), the rename carried all five and left none — the rule holds, the count is an older base's. Nothing of mine
  touches lead reasons. For the orchestrator: restate it to the base's own count (`= the old name's count before, 0 after`).
- **Restated (one line, a deliberate change):** `pm2-s27` — it raised the plan's seats in SQL behind an open page; Invite someone new now
  reads the seats before its press (sx9), so the page is opened again once the seats are raised, as Change seats refreshes them in the app.
  Marked `(the Cut 3 follow-ups 2026-11-03, a deliberate change)`. Nothing weakened.
- **Found by a probe and fixed in the build:** `pm2-s30` first went red on "Undo brings Germaine back" (a studio past its seats by its own
  SQL inserts) — the Undo rule in §1 sx6 / held 1.

## 5 · Requests (files I don't own)

- **R1 · `design-source/verify/regression/probes.cjs`** — `add('pc-fb', 'pending-calls/verify-pc-fb.cjs', { args: ['$DB', '$L/shots', '$BASE'] })   // the Cut 3 follow-ups — FB: seats on Reactivate / a role change / Hangouts' invite, the news consent, the year helper`
- **R2 · `FROM-1.0-TO-2.0.md` / the developers' services map** — (a) seats: besides `addMember` / `inviteMemberAgain`, `reactivateMember`
  and `setMemberRole` (from Accounting / Marketing into a seat-taking role) refuse past the plan's seats (`seatRefusal`); (b) the news
  consent is withdrawn / given on Your profile (`setMyNews`): a production marketing list reads `members.marketing_opt_in` at send time and
  honours a withdrawal; `marketing_opt_in_at` is the moment of the current answer.
- **R3 · `design-source/verify/settings-parity/verify-st-r3.cjs`** (not mine, for the orchestrator): the Lost-reason rename's check counts
  `=== '1'`; the base holds 5 — assert the old name's count moved whole and 0 are left.
- **Merge note:** `components/company/member-role-field.tsx` (RO's card p1-b1 file) gained one optional prop `refuse` and one line in `pick` —
  FC's ro2 / ro3 work on the server call sites and shouldn't meet it. `lib/global-search/model.ts`: three words appended to one row.

## 6 · Migration / repair

None. The consent's columns are Cut 3's (0123, `members.marketing_opt_in` · `marketing_opt_in_at`).
