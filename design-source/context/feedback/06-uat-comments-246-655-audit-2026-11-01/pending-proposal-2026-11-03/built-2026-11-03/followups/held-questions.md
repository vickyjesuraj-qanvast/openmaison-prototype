# The Cut 3 follow-ups: questions held to the end (2026-11-03 night)

His 49 answers were all "As recommended"; the 11 that build something were built by three lanes (`brief.md`). Each lane built its recommended answer where a detail was still open, and listed it here. Each is "keep as built" unless he says otherwise.

## FA · Quotes, money, contracts and a milestone's task

1. **px1 — the line's words in Send together.** The card's sentence is "This contract still sends the code to {old}"; Send together carries several
   documents, so it says **"These documents still send the code to {old}."** (built; Send for signature keeps "This contract…"). *Readings:* (a) as
   built; (b) the card's words word for word. *Recommend:* (a) — the dialog is about the set.
2. **qp4 — the studio's Quote screen.** Its document is "the quote as the client reads it", so it follows the same rule (a S$0 line reads FOC with no
   "× S$0.00"). *Readings:* (a) as built — one rule wherever the client's reading is shown; (b) the studio's own screen keeps the figures.
   *Recommend:* (a).
3. **qe5 — the merge demo.** With the duplicate gone, Finance › Vendors has nothing to merge out of the box (the feature stays; its probe makes its own
   duplicate). *Recommend:* keep it so — a real studio's duplicates are its own.

## FB · Company, Settings and the website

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

## FC · A studio's own roles: the project-team and payment rows

1. **What a tick means on a project-team row.** Read: RO's sketch was `allows(viewer, key, worksOn(…))` — a tick = the row on every project;
   the editor's meaning is "a tick on such a box = does it itself, as an Admin does". Built: **unticked = never; ticked = does it itself, on the
   projects they work on** (Accounting, on no team, every project). So ticking a Designer's "Submits for approval — their own" makes it "Their
   own", never "Yes" on projects they don't see. **Recommendation: keep.** A studio that wants a member on every project gives them Who sees
   leads + the project's members, or the Admin role.
2. **The six books-role rows stay resting** (ro4 as answered) — they now say "The app’s own rule decides this one." as RO's outcome named them
   (they read "Follows who works on the project."). Their gates already read the resolver (`paysCommission` · `issuesCredit` · `runsXero`), so
   they become boxes by adding them to `ROUTED_KEYS` once their pages read the member, not the role. **Recommendation: when a studio asks.**
3. **The Admin's "Ask for more time on a milestone" box is tickable** (the app's rule is "No" — Owners and Admins move the dates). Ticked, an
   Admin may also ask; they still move dates themselves. **Recommendation: keep** (harmless, and the Owner's choice); rest it with "Owners and
   Admins move the dates themselves." if it confuses.
4. **"Ask for another commission rate" reads Yes for Admins and Their team's for Managers, but the server has always asked that the member is on
   the project's team** (`askCommissionRate`: `c.team.includes(viewer.id)`) — a drift from before this round, kept as it was (the uncustomised
   table must not move). **Recommendation: let the table say "Their own" for every role** — a one-word change in Vicky's lane.
5. **Who is told stays who confirms.** A Manager ticked to confirm payments confirms them but isn't rung for each one, and their
   project's "n to confirm" count stays the confirmer's (`confirmersOf`, Settings › Finance › Client payments). **Recommendation: keep** —
   ringing follows the setting that names the confirmer.
6. **The phone's site bar** (Photos · Done · Note · Message) shows while the member may change the project; each press lands where its own
   row's answer holds (the composer, the Mark done sheet, Messages). **Recommendation: keep** — hiding single items changes the bar's layout.
7. **The PO dialog's "Save and send"** reads its wait by role and lets a member whose "Send a purchase order over the limit" is unticked press it
   — the server refuses with the tick's words, and Finance › Costs' own row verb (Send / Submit) already rests. **Recommendation: rest the
   dialog's button too** with the same words (a house Tooltip on a disabled DS Button — his lane, so left).
## The landing (orchestrator, 2026-11-04 ~01:45)

- **Reports › Leads' loading ghost on a phone, on some days.** The closing regression was 211 / 211 bar one: `ghosts-same-390`'s Reports ›
  Leads route differs by 0.91 % (one "vs prior" chip on the Response time tiles). Cut 3's own build fails it the same way on today's base, so
  this round didn't cause it. The cause: Response time counts working hours, and each day's restore moves the demo's dates onto different
  weekdays, so with R198's past record in the prior 90 days the assignment tile's change appears on some days and rounds to nothing on others.
  The loader can't know which (it draws the demo's usual shape before the page arrives). Recommendation: give R198's past leads assignment
  times clearly slower than today's (an older studio was slower to assign), so the tile's change is there every day — figures in the briefs
  unchanged; or accept a one-chip ghost on those days.
- Eight other reds in the first pass were the clock (the base restored at 23:51, the probes run past midnight): all green on a base restored
  after midnight.
