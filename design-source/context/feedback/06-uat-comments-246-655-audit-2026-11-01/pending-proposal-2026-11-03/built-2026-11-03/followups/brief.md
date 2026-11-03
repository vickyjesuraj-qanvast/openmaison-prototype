# The Cut 3 follow-ups (2026-11-03): the 11 answers that build something

**This brief adds to `$U/brief.md` and `$U/brief10.md`. Read both first.** brief.md §0 (paths: never `MAIN`, never `local.db`; the limiter;
one server at a time), §1 (the repo's rules), §6 (checking) and §7 (the hand-back) bind you, and so do brief10 §0's house rules (nothing
removed, every handle kept, ≥ 1025 changes only where the item is about the desk, generic across 2.0). No questions mid-build: build the
recommended answer, keep it reversible, list anything open under *Questions for Vicky (held to the end)*.

## 0 · What this is

The Cut 3 build (58 cards, `1174afde`) left 49 small questions. Vicky put them on a decision page and **answered all 49 "As recommended"**.
11 of them build something; they are this round. The questions, their options and the recommended answer:
`design-source/context/feedback/06-uat-comments-246-655-audit-2026-11-01/pending-proposal-2026-11-03/built-2026-11-03/questions-page/questions.json`
in Vicky's tree (read it from there, read-only; it isn't in your worktree). Option **A** (index `rec`) is his answer. Each question names its
card (`items/<card>.json` in the record, in your worktree) and came from a lane's outcome (`built-2026-11-03/outcome-<lane>.md` §2): read the
lane's own words before you build.

## 1 · Where you work

- **Worktree:** `/Users/vicky/Documents/GitHub/op-uq-<P>`, branch `cut3-followups-2026-11-03/<P>`, from **`1174afde`** (Cut 3, exactly
  Vicky's committed main). Leave your changes uncommitted; your diff is taken against `1174afde`.
- **Scratch DBs:** `$U/<P>/` (`lane.db` · `build.db` · `run/*.db`) — the new baseline (R198 inside it), migrated to **0123**.
- **Guard's before:** `$U/w11/guard-before.json` (173 pages · 1,138 actions · 4,310 handles · 120 keys).
- **Ports:** FA 3951 · 3952 — FB 3953 · 3954 — FC 3955 · 3956. **REG:** FA 4950…4964 · FB 4965…4979 · FC 4980…4999. **Repair:** FA R199 (qe5)
  only. **Probe:** `design-source/verify/pending-calls/verify-pc-<p>.cjs` (id `pc-<p>`, args `['$DB', '$L/shots', '$BASE']`); shots under
  `design-source/verify/pending-calls/<p>/`. Register source: `his answer 2026-11-03 ("As recommended" on question <id>) — built-2026-11-03/questions-page`.
- **No migration** in this round unless an item truly needs a column (say so first in your outcome; none is expected).

## 2 · The packages

### FA — Quotes, money, contracts and a project's tasks
- **qe1** — drop Create ▾ on a Confirmed or Signed quote (every row adds lines; the lock already refuses them). Desk header and the phone /
  tablet Quote screen alike; Create ▾ stays on every other status. Card `c06`; QE's outcome §2 item 1.
- **qe5** — remove the demo's duplicate vendor "Wood Craft Carpentry" (keep "Woodcraft Carpentry Pte Ltd"): **repair R199** re-points every
  record that names the duplicate (bills, POs, payments out, project contractors, quote lines' vendor, trade vendors, Activity) to the kept one,
  then deletes it — idempotent, its verification queries at the end, REG-343 (every trail consistent). Don't run `db:baseline` (the
  orchestrator does). Card `v1-contractor-per-category`.
- **qp4** — the client's phone reading cards (the confirmation and view-only links, `components/quotes/confirm/reading-cards.tsx`) follow the
  template's *A line that costs nothing prints*, as the print does since card c34 (Nothing → no amount, FOC / Inclusive → the word, 0.00 →
  S$0.00; the "qty × S$0.00" sub-line off unless 0.00). The choice rides on the reading line from `readingSections` (`components/templates/render/slices.tsx`). QP's outcome R5.
- **px1** — Send together's dialog (`components/contracts/send-bundle-dialog.tsx`) says when the lead's number changed since the contract was
  made, with "Use {new}", the same line and press as Send for signature (card c33; PX's `lib/contracts/recipient.ts`, `takeLeadNumber`), read
  from the first document's recipient.
- **ld6** — a milestone panel's New task field: an explicit Add with an empty name saves "Follow up", the placeholder reads "Follow up" in
  grey, as every other task add (`lib/leads/task-title.ts`, card v1-blank-task).

### FB — Company, Settings and the website
- **sx6** — seats: Reactivate a member, and a role change that makes a member take a seat (from Accounting or Marketing into a seat-taking
  role), are refused past the plan's seats in the same words as Add member (`seatLimitOf`, card p1-a5; SX's outcome §2 item 6). On the server
  and in the UI (the press says why, Change seats where Add member offers it).
- **sx7** — the news consent from sign-up (`members.marketing_opt_in · marketing_opt_in_at`, card c35): Your profile › Your notifications
  shows it for the Owner who gave it ("News and offers from OpenMaison · on since {date}" or off) with a switch to withdraw (or give) it,
  stored with its date. Only the member's own consent; nobody else sees it. Invented copy flagged.
- **sx8** — Company › Profile › About: the founding year's helper shows the typed year ("Shown as ‘Est. 2014’"), not a fixed example (card
  c04, found on the way).
- **sx9** — Qanvast Ops › Hangouts › Invite someone new shows the seat line and rests its Invite at the limit, as Add member does — one shared
  piece with Add member (card p1-a5).

### FC — A studio's own roles, the next round
- **ro2** — the 31 project-team rows (Settings › Roles & access, "Follows who works on the project") become tickable: each call site of the
  shared check (`mayChangeProject` / `worksOn` — about 80 in Projects' and Finance's actions) reads the resolver with its row's key
  (`allows(viewer, key, worksOn(...))`), so a role's tick or a member's exception changes what the server allows; with nothing customised
  every rule answers exactly as before. Read RO's outcome (`built-2026-11-03/outcome-ro.md`) in full first — §2 items 2–3 and its ledger.
- **ro3** — Client payments' three rows (record · confirm · reverse) become tickable the same way, now that card c01b's verbs have landed
  (PX's `fetchMoneyIn` rule); the page's verbs follow the same answer as the server.
- List every gate you route and any you leave (with why). Your probe shows a tick and an exception changing the server's answer on at least
  three project rows and on confirm a payment, and that an uncustomised studio answers as before. Run the area probes (Projects, Finance,
  Roles: pj-r*, pj-gap-*, pm-*, ks, uq-r7, pc-ro, pc-px, st-r1…r3) and say what they show.

## 3 · What you hand back

`$U/<P>/outcome.md` by brief.md §7 (rows = your questions), the guard's diff, every probe with its result and what you restated, *Requests*
(exact changes in files another package owns — FA owns quote / contract / milestone files, FB Company / Settings / Hangouts / profile, FC the
roles files and the call sites of the project and payment checks), *Questions for Vicky (held to the end)*, and `$U/<P>/reg.md`.
