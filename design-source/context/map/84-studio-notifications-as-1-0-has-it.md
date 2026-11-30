# Studio notifications as 1.0 has it — one row per area, the quiet start, nothing more (REG-7443…7465, 2026-11-30; committed 72d7d77c, then the testing rule)

Vicky, 30 Nov: "folks are too confused about the studio notification page. They are not very clear what it has and seems to be duplicates and not
intuitive and too much cognitive load". He asked whether what we built is useful or just extensive. The evidence said it was extensive:
- **1.0** (live PLG branch, 26 Nov) has one owner-only card of 10 category rows (In-app · Email · WhatsApp · Digest · Recipients · Edit template),
  about 55 events, and 3 customer switches.
- **2.0** had 105 single events × 3 switches, three preset cards over them, 208 messages printed in 11 folds, a Follow-ups card, a Who column and
  two doors to each message.
- **The demo's own bell** raised 36 of the 105 events; its outbox, 9.

His rule: "let's not overdo anything and build what is required and what's there in 1.0 just to avoid confusions" (memory: build-what-1-0-has).
His picks: build now · quiet start · keep 2.0's recipients · keep the 18 client messages, made compact. **A better experience → every studio**
(Demo Studio and Urban Home Design checked).

**What the page is now** (`app/settings/notifications-settings.tsx`)
- **Your team**: one row per area (`lib/notifications/areas.ts`), Reminders first (to-dos due or overdue, On hold dates), then Leads … Studio.
  Each row has In app · Email · WhatsApp and Edit wording. A switch sets the channel for every event in the area, and reads on while any has it.
  Edit wording is a drawer of the area's events: who receives each, and its two messages with Edit. Under the table is the closed-lead rule.
- **Your clients**: the 18 client messages, Message · Email · WhatsApp · Edit wording, no Who column, no fold.
- **Sent messages**: as before, the last card, with the head's door.
- **The standard** (`DEFAULT_RULES`) is the quiet start: every event in the bell, email and WhatsApp for the reminders alone. Demo Studio and new
  studios read it; Urban Home keeps its stored Reminders only. The old per-event set is `SUGGESTED_RULES`, kept for the server actions.

**The second pass, the same day** (his "rest are all fine", and "let's not do anything against 1.0" on moving In app; REG-7453…7460)
- Each row has a line saying what is in it, and the rows follow the journey.
- The area's name opens its events. Edit wording is always in sight: grey at rest at a desk, purple under the pointer (REG-7461, after his "until i hover i don't know i can edit").
- The drawer is a list: an event is a line, its two messages one press away, no "off" marks.
- An area's switch offers Undo.
- WhatsApp on while members have no mobile number says so in the card's head.
- Your clients sits under four captions.
- The closed-lead rule reads "Stop reminders when a lead closes", with an InfoTip.
- Sent messages shows its latest five at rest.
- In app stays a column, as 1.0 has it.

**What it reverses or changes**
- REG-7011, the standard on What OpenMaison suggests. This touches the knobs spec Yash has.
- REG-5900…5906, the preset cards (off the page; their server actions and the stored `reach` stay).
- REG-4874, the folds.
- REG-3570, the Message wording card.
- REG-604's per-event table.
- The calm build's per-event Edit wording (5-05).

**Open for Vicky**
- Is the REG-7011 reversal OK with Yash's knobs spec?
- 22 probes read the old handles and wait for his yes on the regression (list in REG-7452).
- In the demo, emails and WhatsApps such as approvals and a new lead now stay in the bell until an Owner turns their row on.
- The ghost was changed in code and not looked at loading.

Probe: `design-source/verify/notifications-1to1-2026-11-30/verify-nt1.cjs` (`nt1`, 38/38), shots beside it.

**Testing in three sizes, the same afternoon** (REG-7462…7465). He asked "why do we need regression and probe everytime?", then said "ok go
ahead and do it" on the lighter rule:
- **Always:** a change's own probe.
- **Before every commit:** the commit set, `design-source/verify/regression/commit-set.sh` (`select.cjs commit`: the changed probes, the smoke
  set and the nearest, about 20 min), with no yes.
- **The full regression:** only before a handoff or when a shared piece changed, on his yes.

What came out of it:
- The picker's registry check had read every probe as changed (REG-7463).
- Playwright's own Chromium was missing, so the first run was void.
- This page's Your profile door lands on `#notifications` again (REG-7464).
- The ghost draws the WhatsApp line by the shell's seed, so its rows stand where the page's land (REG-7466, found by pm2-s17).
- The preset actions are unreachable from outside now that nothing calls them.
- Ten probes were restated for this page (REG-7465), then the other nine the regression runs (REG-7467, 9 / 9 green). Four old-page probe files aren't in the regression and were left as they are.
