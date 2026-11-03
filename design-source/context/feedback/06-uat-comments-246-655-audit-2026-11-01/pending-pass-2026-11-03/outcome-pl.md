# PL — Leads, Settings and Company (the pending pass, 2026-11-03)

Worktree `/Users/vicky/Documents/GitHub/op-uq-PL` (branch `uat-pending-2026-11-03/PL`, from `dc234b68`), uncommitted. Register rows REG-4640…4654
(`reg.md`). Migration **`0122_pending_registration_files`** (below). Probe `design-source/verify/uat-655/verify-up-pl.cjs` (id `up-pl`, registered in
`probes.cjs`) + its pure rules `up-pl-pure.mts`. Shots banked in `design-source/verify/uat-655/pending/pl/`.

## 1 · Items

### 1 · B-L1 — the lead's AI brief says only what the records hold — **built**

> The recommendation (`uq/LB/outcome.md:97-98`, held question 9): "the scripted figures ('3.1× more often', 'sits in your studio's sweet spot',
> 'Budget fit · strong match') are the mock's voice, not the record's. **Recommend: keep for now; a later pass makes them read the studio's own
> records (or drop the figures).**" Urban Home's row 436 is the root: "The AI brief said 'keys not collected yet' when Key collection was left
> blank … it said 'Signed and won'". 1.0's briefs had no such figures (they are the Figma mock's, 858:24867).

**Built** — `lib/leads/brief-figures.ts` (pure) + `lib/leads/brief-figures-queries.ts` (server) → `LeadDetail.briefFigures` → `BriefLead.figures`
(`lib/leads/briefs.ts`, the Overview's `briefLead`):
- **"leads contacted same-day reach Met 3.1× more often"** — the studio's decided leads (Won or Lost; never a direct project or a deleted lead)
  that someone contacted, split by whether the first contact fell on the calendar day the lead came in (Response time's rule, `factsFrom`: a
  Contacted log's own "when", a Notes contact log, a meeting held), each side's rate of reaching Met (the Sales funnel's rule — extracted into
  one function, `reachedOf` in `lib/leads/sales.ts`, which `fetchSales` now calls too: no change in Sales' figures). Worded exactly as the mock.
- **"S$70.5K on a HDB 4-Room sits in your studio's sweet spot"** + its tag **"Budget fit · strong match"** — said only when the studio's
  decided leads of the same property type in the same budget band were won more often than its other decided leads. The bands are 1.0's four,
  moved unchanged from `lib/finance/reports.ts` into `lib/leads/budget-bands.ts` (one rule; Reports › Finance's By budget range reads it). With
  no sweet spot the whole brief (tag, sentence, its two buttons and their Maison AI suggestions) is left out.
- **"2.2× more often"** — the mock said "leads shown a like-for-like project on the first call book a meet 2.2× more often"; no record holds what
  a client was shown, so the figure is what the record holds: **"leads like this one book a meet {n}× more often"** (the same like-for-like
  leads reaching Met against the rest). Invented copy, flagged (REG-4641) and in the questions.
- **Too few to say it → left out, never made up:** a comparison needs ≥ 10 decided leads (the brief's number) and ≥ 3 on each side (mine — one
  lead on a side would make a "3×" of a single client); the other side must have reached Met at least once (no "N×" to quote otherwise), and a
  ratio that rounds to 1.0× or less is left out. When a figure goes, its bold nudge ends in a full stop: "Call or WhatsApp within 24h." ·
  "Open with a matching portfolio piece." (REG-4642).
- Read only for a lead in **New** (the one stage whose briefs quote the record); aggregates only — no lead's name or member leaves the server, so
  the studio's whole record counts whoever is looking (Who sees leads guards records, not a rate — in the questions).
- **The demo's base quotes no figure:** 10 decided leads, 9 contacted, none on its first day; no HDB 4-Room won in Olivia's band. So Olivia
  Martinez's first brief reads "…Call or WhatsApp within 24h." and the Budget fit card is gone (shot `1-brief-base-1440`). The probe adds five
  decided leads contacted on their first day and the figures appear — "reach Met 1.8× more often", "sits in your studio's sweet spot … leads
  like this one book a meet 1.1× more often" (shots `1-brief-figures-1440` · `-390`), worked out by the probe from the records the same way.
- **The project's brief (`lib/projects/briefs.ts`) checked:** no scripted figure — every sentence reads the schedule, the hold, the closing
  summary and the money (LB had already made the hold's "reads the reason on their schedule" conditional; the portal's home does show it).
- **Every stage (the coordinator's extension, second hand-back):** "the brief says nothing that isn't on record" now holds for every stage's brief
  (REG-4652…4654). Computed from the decided leads by the same minimums, each left out when too few say it:
  - **Contacted** — "leads met within 7 days of first contact are won {n}× more often" (the mock's "…convert to Met 2.4×" said Met of leads
    already met; first contact by Response time's rule, first meeting by a Met log's own "when", else its move, or a meeting held);
  - **Met** — "quotes sent inside the window win {n}× more often — start from …" (within the brief's own 5 days; the quote first sent = the
    Quote Sent move or the quote's first send to the client); with no figure the sentence keeps its advice ("…: start from the {type} package …");
  - **Quote Sent** — "half of your won or lost quotes had their answer within {n} days of sending" (the lower median, ten at least);
  - **On Hold** — "parked leads that hear from you resume {n}× more often than ones left alone" (a contact logged while parked; the hold ending
    in a move back to the pipeline).
  Dropped, the advice kept (the bold nudge stands alone with a full stop; its words, the tags and the actions unchanged): "1.6× faster" (a
  meeting's record says in person, never site or showroom), "25 minutes", "renegotiated twice as often", "1.4×", "1.5×", "20%", "4.8★", "answered
  3× more often", "the most common reason a parked lead comes back", "1 time in 6", "within a week of first contact"; and two situational
  numbers: "compare two to three studios" → "may be comparing studios", "often renovate again within 5 years" → "may renovate again one day".
  The windows that are advice stay (within 24h · within 5 days · within 10% · every 2 weeks · within 48h · day 3). On the demo's base no stage
  quotes a figure (shot `1-brief-onhold-base-1440`); the probe's seeded history makes all four appear ("resume 4.0×", "win 5.3×" — shots
  `1-brief-onhold-history-1440`, `1-brief-met-history-390`). Read on the server for New · Contacted · Met · Quote Sent · On Hold.
- **Reach (generic):** the lead's Overview at every width (the brief card is the same component); the Maison AI FAB's suggestions follow the briefs'
  buttons (Pick a portfolio match · Suggest a package leave with the Budget fit brief); the ghost draws the card's bars, not its words (no change).
  ⌘K, Activity, the bell: no brief words there.

### 2 · B-S1 — Settings › Notifications: "Use the quieter defaults" — **built**

> The recommendation (`uq/LC/outcome.md:117-119`, held question 5): "Urban Home may have saved 1.0's 'everything on' in a port.
> **Recommendation: a one-press 'Use the quieter defaults' on Settings › Notifications, later**; and per-role email defaults … not built."
> Urban Home's row 606: "Too many email notifications, owner overwhelmed, IDs overwhelmed …" 1.0 emailed every category to its roles.

**Built** (`app/settings/notifications-settings.tsx`, `app/notifications/actions.ts`, `lib/notifications/model.ts`, `lib/settings/copy.ts`):
- While the studio's saved rules differ from `DEFAULT_RULES` (LC's quieter defaults) — `changesFromDefaults` counts the switches; an in-app-only
  notice's email / WhatsApp never count — the **Events and channels** card's head becomes the house head row ("New quotes start with"'s) with a
  line "Your rules differ from the quieter defaults in {n} place(s). The defaults keep every notice in the app and email only what is yours to act
  on — a lead given to you, an approval, something sent back, the urgent few." and an outlined **Use the quieter defaults** (`restart_alt`)
  beside it (under the head on a phone).
- The press sets every event's three channels to the defaults — the follow-up rules (Untouched leads' delay, stop when closed) and the message
  wording are left as they are — and says "Quieter defaults in use — {n} switch(es) changed" with **Undo** → "Your notification rules are back as
  they were". The rules a press replaced are kept **on the server** (settings `notification_rules_undo`) for the Undo, so the browser never hands
  in a set of switches (an Undo can't switch on a WhatsApp channel the Free plan refuses that the studio didn't have); the Undo spends it.
- **Owners and Admins only** — the page's rule: a reader (Designer, Manager, Marketing) sees neither line nor button, and the server answers
  `{ error: 'Only Owners and Admins change the studio’s notifications' }`, said through the house `couldnt`.
- **Shown only while they differ**: a studio that never chose (the demo) reads the defaults — no button. The ghost keeps the default head (it can't
  know the saved rules).

### 3 · B-P2 — a registration's certificate — **built**

> The recommendation (`uq/PJ/outcome.md:100-101`, held question 2): "583 — the registration's document. The record has who, when and a note; no
> certificate. **Recommendation: an optional certificate on the Profile registration row (studio files, a PDF or photo), shown on the
> Navigator's record**; needs his OK for the Profile row." (His overnight word is that OK.) Urban Home's row 583: "the step should open a completed
> view, not the guide". 1.0's Compliance Navigator kept no certificate (its ticks lived in the browser; `src/app/(main)/tools/compliance-navigator/page.tsx`
> on both deployment branches only mentions the BizFile+ certificate in a helper line).

**Built:**
- **Company › Profile › Registrations & accreditations** gains a **Certificate** column (Registration · Recorded · Certificate · Done;
  `components/company/registration-certificate.tsx` `CertificateCell`): **Add certificate** (text button) picks a PDF or a photo — a HEIC is made a
  JPG (`normalizePicture`), a photo is shrunk to 2,000 px, 8 MB as the house (`FILE_UPLOAD_MAX` · `tooBigLine`); on record, the file's name with
  its kind's glyph opens it in a new tab (a PDF in the browser's viewer) with "Added by {who} on {date}" on a hover or a tap; for Owners and
  Admins a **⋮ View · Replace · Remove** (the house `PortalMenu` — a sheet on a phone). Each change answers with **Undo** ("Certificate added to
  “bizSAFE certificate”" · "Certificate replaced on …" · "Certificate removed from …" → "Put back as it was"); a refusal says why.
- **The Compliance Navigator's record** (`components/compliance/navigator.tsx`) shows the certificate's name at the end of the card's state line
  (Done / To do · who recorded it), opening the same file — read-only; it is added on Profile.
- **Who may change it = who may change the registration**: Owners and Admins, Marketing refused first (`setStudioAction`'s rules — the actions
  `app/company/registration-files-actions.ts` answer `{ error: 'Only Owners and Admins change the studio’s registrations' }`); everyone who opens
  either page reads it. Settings › Roles & access › Who may do what's row says so ("…, and add their certificates").
- **Storage** (migration 0122): `studio_registration_files` — id · registration · name · mime · size_bytes · data (a data URL, the Qanvast proof
  files' pattern) · added_by · added_at · removed_at · removed_by. One live file a registration; Replace and Remove take the old one off softly
  (Undo puts it back; the Undo of an add takes the new one off softly — nothing is hard-deleted). Checked on the server: a PDF or a PNG / JPEG /
  WebP data URL only, 8 MB, a registration of the Navigator's five.
- **Served** at `/company/registration-file/<id>` — behind sign-in (`signedOutResponse`), never in `PUBLIC_PATHS`, not found for a role that
  opens neither Company › Profile nor the Navigator (Marketing, Accounting), sent through the house `sendStored` (a PDF or a picture opens in place,
  anything else could never have been kept), `?download=1`.
- **Demo:** no certificate seeded, no repair rule; the repair script's checks gain one line (not a PDF or a picture / no registration / two live).
  The table is in both baseline table lists (empty in the base, so a Reset clears what a tester added) and in the storage registry's list of
  byte stores.
- **Reach:** the Profile ghost draws the column (REG-708); ⌘K finds the registrations card by "certificate"; 390 touch: the cell stacks under its
  label, the name a 44 target (shot `3-profile-certificate-390`). **Not reached (held):** a project's compliance item answered by the record and
  the Qanvast listing application — see the questions.

### 4 · The stand-in words — **built**

> `UI/restore-2026-10-31/README.md:145` (Found, not changed): "`lib/services/registry.ts`'s stand-in sentences still say 'Simulate an enquiry',
> while the buttons read 'Try it'."

`SIMULATED_WORDS.email` → "Simulated on this prototype — nothing really arrives at this address; **Try it** plays one." · `.meta` → "Simulated on
this prototype — leads from Facebook don’t really arrive; once connected, **Try it** plays one." The Integrations page and its ghost read the same
constants. `verify-pm2-s34.cjs`'s line restated (below).

## 2 · Questions for Vicky (held to the end)

1. **Item 1 — the demo now shows no figure.** The base's record is too thin (10 decided leads, none contacted on its first day, no like-for-like
   win), so Olivia Martinez's brief loses the mock's "3.1×" and the whole Budget fit card. *Recommend: keep it honest.* If you want the figures in
   live demos, a repair can write a believable decided history (≥ 10 contacted decided leads, some on their first day, with every trail REG-343
   asks for) — say so and it is one rule.
2. **Item 1 — "2.2×"'s sentence.** Built: "leads like this one book a meet {n}× more often" (the record can't know what a client was shown). Other
   reading: drop the clause always and keep only "Open with a matching portfolio piece." *Recommend: as built.*
3. **Item 1 — 3 on each side.** The brief set 10 decided leads per comparison; I also ask ≥ 3 on each side and a ratio above 1.0×. *Recommend: keep.*
4. **Item 1 — the other stages' figures — built** on the coordinator's word (see item 1, *Every stage*). Two calls inside it: Contacted's
   figure now says *won* (the mock's "convert to Met" of leads already met said nothing); Quote Sent's "most quotes" became "half of your won or
   lost quotes" (the median, which is what the record can say exactly). *Recommend: keep.* And a meeting's place: the Met log records In person /
   Video call, not site vs showroom — if studios want "on-site first meetings move faster" back, the Met step needs a place field (a visible
   change for him).
5. **Item 1 — whose record.** The figures read every decided lead of the studio, whatever Who sees leads lets the viewer open (a rate names no
   lead). *Recommend: keep.*
6. **Item 2 — shown whenever the rules differ**, as the brief says — also for a studio that made its rules *quieter* than the defaults (e.g.
   WhatsApp off for new leads): the press would turn those back on (the line counts the places; Undo is there). Other reading: show it only while
   some switch is on that the defaults keep off. *Recommend: keep as built (predictable: "differs from the defaults"); switch to the louder-only
   rule if a studio finds it odd.*
7. **Item 2 — the channels only.** The press leaves the follow-up rules and every message's wording as the studio set them. *Recommend: keep.*
8. **Item 3 — a project's compliance item** answered by the studio's record ("On record since {date} · {who}", UAT row 468) could link the same
   certificate read-only, and the Qanvast listing application (which lists the registrations by name) could carry it as proof. *Recommend: the
   project's item next (one link, the same route); the listing only if Qanvast asks for certificates.*
9. **Item 3 — no "valid until".** bizSAFE lapses after 3 years; the record keeps no expiry. *Recommend: add "Valid until" only if studios ask.*
10. **Item 3 — View opens a new tab** (the browser's PDF viewer), not the house file viewer / paper viewer. *Recommend: keep.*

## 3 · Ledger — what moved or is new

| What | Where | Was | Now |
|---|---|---|---|
| Every stage's brief figures | the lead's Overview › Maison AI brief, Contacted · Met · Quote Sent · On Hold | the mock's fixed figures | the studio's own (four) or left out |
| Figures no record holds | the same, every stage | "1.6× faster" · "25 minutes" · "twice as often" · "1.4×" · "1.5×" · "20%" · "4.8★" · "3×" · "1 time in 6" · "within a week" · "two to three" · "within 5 years" | dropped; the nudge ends in a full stop |
| "…reach Met 3.1× more often." | the lead's Overview › Maison AI brief (New), every width | the mock's fixed figure | the studio's own figure, or left out (the nudge ends "within 24h.") |
| Budget fit · strong match brief | the same, the stack under Show more | always for a New lead with a budget and a type | only on a sweet spot in the studio's record |
| "leads shown a like-for-like project … 2.2×" | the Budget fit brief | fixed sentence and figure | "leads like this one book a meet {n}×", or left out |
| Use the quieter defaults · its line | Settings › Studio notifications › Events and channels' head (Owners, Admins) | — | while the rules differ from the defaults |
| Certificate column | Company › Profile › Registrations & accreditations (and its ghost) | three columns | Registration · Recorded · Certificate · Done |
| Add certificate · the file's name · ⋮ View · Replace · Remove | each registration's Certificate cell | — | new |
| The certificate's name | Compliance Navigator › Your studio › each card's state line | — | when one is on record |
| /company/registration-file/<id> | a studio route | — | new (behind sign-in) |
| "…compliance steps done, and add their certificates" | Settings › Roles & access › Who may do what | "…compliance steps done" | + certificates |
| ⌘K words | Registrations & accreditations row | — | + certificate · certificates · cert |
| "Try it plays one" | Company › Integrations' email and Meta lines (and ghost) | "Simulate an enquiry / a form submission plays one" | "Try it plays one" |

## 4 · Checks

- `npx tsc --noEmit -p .` clean · `npx eslint` on every touched file clean · `npm run design:lint` "nothing new breaks a house rule" (no count rose).
- **The guard** (`guard.mjs diff $U/w9/guard-before.json $U/PL/g.json`):
  ```
  snapshot: 173 pages · 1120 server actions called · 4201 control handles · 120 keys
  ✓ pages: none gone
  ✓ server actions a screen calls: none gone
  ✓ control handles (data-testid · data-kb): none gone
  ✓ keyboard shortcuts: none gone
    new handles: 9
  ```
- **Probes** — one production build (`DATABASE_URL=file:PL/build.db`), `run.cjs 3924` on `PL/run/base.db` (the baseline migrated to 0122),
  `CRON_SECRET=probe-cron · WHATSAPP_WEBHOOK_SECRET=probe-wa`:

  | id | result | note |
  |---|---|---|
  | **up-pl** (new) | 75 / 75 | + its pure rules `up-pl-pure.mts` 59 / 59 (rerun after the every-stage extension) |
  | ul-lb | 46 / 46 | the lead's briefs (row 436) — rerun after the every-stage extension: 46 / 46 |
  | ul-lc | 57 / 57 | the quieter email defaults (row 606), Settings |
  | ur-pj | 68 / 68 | registrations on Profile and the Navigator |
  | pm2-s18 | 64 / 64 | notifications |
  | pm2-s17 | 131 / 131 | Settings / Company ghosts at 390 and 1440 (Profile's new column) |
  | st-r1 · st-r2 · st-r3 | 71 · 41 · 33 | Settings parity |
  | pm2-s45a | 160 / 160 | Sales (`reachedOf` extracted) |
  | pm2-s39 | 176 / 176 | Studio health |
  | pm-c | 36 / 36 | Reports › Finance (the budget bands moved) |
  | pm2-s37 | 84 / 84 | Listed on Qanvast (Profile) |
  | search | 27 / 27 | ⌘K |
  | ghosts-same · ghosts-same-390 | 76 · 76 | every page's ghost against its page — ghosts-same rerun after the extension: 76 / 76 |
  | pj-r5 | 93 / 93 | |

  Run by hand (not in `probes.cjs`): **pm2-s34** 161 / 162 — the line I restated passes ("…each in its own words", now `/Try it plays one/`,
  marked `(the pending pass 2026-11-03, a deliberate change)`); the one red is "without WHATSAPP_WEBHOOK_SECRET the webhook is off (503)",
  which needs a server started without that secret — environment, not this change. **pm2-s14** stops at its 30th check waiting for Company ›
  Profile's "Save changes" button — the calm UI build renamed it "Save" (5-18) before this pass (`dc234b68` reads "Save"); stale and unregistered,
  not touched here.
- **Restated:** `design-source/verify/pending-modules/verify-pm2-s34.cjs:300` only. Nothing weakened or deleted.
- **Screens:** shots in `design-source/verify/uat-655/pending/pl/` — `1-brief-base-1440/390` (no figure on the demo's base) · `1-brief-figures-1440/390`
  (five decided leads contacted on their first day added by the probe) · `1-brief-onhold-base-1440` · `1-brief-onhold-history-1440` ·
  `1-brief-met-history-390` (every stage: the base, then the seeded history) · `2-quieter-shown-1440` · `2-quieter-390` · `3-profile-row-1440` ·
  `3-profile-menu-1440` · `3-profile-certificate-1440/390` · `3-navigator-1440` · `4-integrations-1440`.

## 5 · Requests (files outside the items' own area)

None needed — the touched shared files are code-only hunks: `lib/finance/reports.ts` (imports the moved budget bands; the bands, labels and order
unchanged), `lib/leads/sales.ts` · `sales-queries.ts` (`reachedOf` extracted; `sentToClient` exported — Sales' numbers unchanged, `pm2-s45a` run),
`design-source/verify/regression/probes.cjs` (`up-pl` registered), `design-source/verify/pending-modules/verify-pm2-s34.cjs` (one restated line).

## 6 · Migration / repair — what the landing must do

`drizzle/0122_pending_registration_files.sql` (+ `meta/0122_snapshot.json`, `_journal.json` entry):

```sql
CREATE TABLE `studio_registration_files` (
	`id` text PRIMARY KEY NOT NULL,
	`registration` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`data` text NOT NULL,
	`added_by` text,
	`added_at` integer NOT NULL,
	`removed_at` integer,
	`removed_by` text
);
--> statement-breakpoint
CREATE INDEX `studio_registration_files_reg_idx` ON `studio_registration_files` (`registration`,`removed_at`);
```

- Additive only. The landing: back up `local.db`, then `npm run db:migrate` at the moment the code lands (memory: a migration in main breaks his
  :3000 until local.db has it); migrate the regression's base copies too (mine — `PL/lane.db` · `build.db` · `run/{base,empty,noleads}.db` — are at
  0122).
- **No repair rule, no seeding** (none was to be seeded); `scripts/repair-demo-data.ts` gains one verification line only. The table is added to
  `BASELINE_TABLES` (`lib/db/baseline.ts`) and `scripts/snapshot-baseline.ts` — retaking the baseline adds an empty `studio_registration_files`
  list; a restore before that simply finds none (the restore deletes the table's rows, which a Reset should).
- Settings keys new at run time (never in the base): `notification_rules_undo` (the quieter press's kept copy, spent by its Undo).
