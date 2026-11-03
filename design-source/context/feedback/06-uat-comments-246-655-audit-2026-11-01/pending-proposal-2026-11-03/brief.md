# The pending-items report — the brief every lane follows (2026-11-03)

Vicky (he/him), the owner and product designer of OpenMaison 2.0, asked: "give me a detailed report with your recommendations and visual
proposals for each item before building it, so it is easier to decide. And make sure this time we build every line item that 1.0 newly
built, so the prototype is up to date." Nothing is built now. Your lane produces **proposal items** (JSON + pictures) that the lead session
assembles into one review page where he picks Build / Build differently / Hold / Skip for each.

## What you may and may not do
- **Read-only on code.** Never edit, create or delete a file in `/Users/vicky/Documents/GitHub/openmaison-prototype` or in
  `/Users/vicky/Documents/GitHub/op-uq-FIX1`. Never commit. Write only inside `$P` =
  `/private/tmp/claude-501/-Users-vicky-Documents-GitHub-openmaison-prototype/5925ce42-6d4b-4f83-b6c8-f3e919c3f6fb/scratchpad/proposal`.
- **Never touch ports 3000, 3001, 3011** (Vicky's own servers) and never write `local.db`. Never `next build` (the build is ready).
- 1.0 (`/Users/vicky/Documents/GitHub/qanvast-id-tool`) is read through git only (`git log`, `git show`, `git grep` on `origin/*`). Never
  checkout, fetch, reset, and never open :3001.
- Never `git stash`. Never `rm -rf` a path held in a shell variable. Use `$P/tmp-<lane>/` for your own scratch files.

## The running app (a production build of today's main, Cut 2 + the follow-ups)
```bash
cp $P/db/base.db $P/db/<lane>.db                       # your own copy of the demo base (Dane is signed in)
cd /Users/vicky/Documents/GitHub/op-uq-FIX1 && DATABASE_URL=file:$P/db/<lane>.db CRON_SECRET=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa \
  npx next start -p <your port>                        # run in the background; the DB on the same command line, always
# stop it by its port only:  lsof -ti tcp:<your port> -sTCP:LISTEN | xargs kill
```
Playwright: `NODE_PATH=/Users/vicky/Documents/GitHub/op-uq-FIX1/node_modules node $P/tmp-<lane>/shots.cjs`, run through the machine's limiter:
`bash /Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/heavy.sh probes env NODE_PATH=… node …` (at most 4 browser runs at once
on this 18 GB machine). Viewports: desk 1440×1024 · phone 390×844 `{ isMobile: true, hasTouch: true }` · touch tablet 768×1024
`{ isMobile: true, hasTouch: true }` (sideways 1024×768). Wait for `networkidle`, then let motion settle (~400 ms). Find the code through the
*Map* in `/Users/vicky/Documents/GitHub/openmaison-prototype/CLAUDE.md`; read the register (`design-source/REGISTER.md`) for any REG you meet.
Stop your server when your lane is done.

## Each item = one JSON file + its pictures
Write `$P/items/<id>.json` (valid JSON, UTF-8) and its pictures in `$P/img/`. Ids are given in your lane's list; keep them.

```json
{
  "id": "c25",
  "call": "25",                       // Vicky's numbered call, or "" for a 1.0 line that had no call
  "group": "Quotes",                  // Quotes · Contracts · Money · Projects · Leads · Shell · Settings · Website · Data
  "title": "Their manager approves each designer's quotes",            // the thing, in a studio's words, ≤ 70 chars
  "source": "1.0 dyel/quote-approval-gate 5f1517cf9 · Dyel row 27",     // where the ask comes from (1.0 commit, UAT row, restore R-nn, REG)
  "v1": "What 1.0 does, in two or three plain sentences (only for items that come from 1.0; else empty string).",
  "today": "What a member meets in 2.0 today, plain words, 2–4 sentences. Name the screen.",
  "proposal": "What would change, plain words, 2–6 sentences. Name the screen, the exact words a user would read, who sees it, what happens on a press.",
  "recommendation": "Build",          // exactly one of: Build · Keep as is · Hold · Developers' · Studio setup
  "why": "One to three sentences: why this recommendation (the house rule, the studio's need, what it reverses).",
  "alternatives": ["Another way, one line each (0–2 entries)."],
  "keeps": "What does not change / what is never lost (one line).",
  "size": "S",                        // S (≤ half a day) · M (a day or two) · L (more)
  "schema": "none",                   // or the additive change, e.g. "members.marketing_opt_in + _at (additive)"
  "reverses": "none",                 // or the REG it reverses, e.g. "REG-556 (kit colours only)"
  "copy": "invented copy: \"Their manager\" · \"Waiting for {manager}\"",   // the new words a build would add, or "none"
  "changed": "",                      // if your recommendation differs from the one you were given, say what and why; else ""
  "images": [
    { "src": "img/c25-today-1440.jpg",    "kind": "today",    "caption": "Today · Settings › Quotes & pricing › Quote approval (1440)" },
    { "src": "img/c25-proposed-1440.jpg", "kind": "proposed", "caption": "Proposed · drawn on today's screen (1440)" }
  ]
}
```

## The pictures — what makes this report worth reading
- **Today** = a real screenshot of 2.0 as it stands, clipped to the part that matters (`page.screenshot({ clip, type: 'jpeg', quality: 80 })`,
  or `locator.screenshot`). Keep it readable: clip to the region, don't shrink a whole 1440 page into a thumbnail. Width ≤ 1440 px.
- **Proposed** = the same real screen with the proposed change **composed in the browser** (Playwright `page.evaluate` — clone the house
  element that already exists nearby (a radio row, a menu row, a chip, a tooltip, a snackbar, a line of text) and change its words, hide what
  goes, move what moves), so it looks exactly like 2.0. Then outline what changed with an overlay that doesn't move the layout:
  `position:absolute; outline: 2px dashed #5500ff; outline-offset: 3px; border-radius: 6px; pointer-events:none` placed over the changed
  element's box (one overlay per changed spot). This edits only the browser's copy of the page, never the code.
- When the proposal is a surface 2.0 doesn't have (an Excel sheet, an invoice paper, a new dialog), **draw it** as a small HTML file in
  `$P/tmp-<lane>/` in 2.0's own look (Inter, `#5500ff` primary, the neutral ramp `#1a1a1a · #555 · #8a8a8a · #e0e0e0 · #f2f2f2`, radii 4
  fields/buttons · 8 cards · 12 dialogs, dialog head 64 px with a 20 px bold title and a bare close ✕, 1 px dividers) or of the thing itself
  (Excel's grid, an A4 paper), open it in Playwright and screenshot it. Caption it "Proposed · drawn".
- Where a phone or a tablet is part of the item, add its shot too (390 or 768). Two to four pictures per item; JPEG, quality 80.
- Name pictures `<id>-today-<width>.jpg`, `<id>-proposed-<width>.jpg` (add `-b`, `-c` for more than one).
- If showing the state needs data the base lacks (a lead whose phone changed after its contract was made, a signed quote, a long list), make
  it on **your own DB copy** through the app's screens or a small sqlite3 update on `$P/db/<lane>.db` only, and say so in the caption.

## Writing
- For Vicky: plain words, short sentences, active voice, what a member sees and does. No code names in `today` / `proposal` (file paths only
  in `source` or `why` when they help). 2.0's vocabulary: Needs your attention · Approvals · Payments · Issues · Members · Client · Trade ·
  "New {thing}" · quote states Draft · Waiting for approval · Approved · With client · Confirmed · Signed · contract states Draft · Waiting for
  signature · Signed · "the Price book". British spelling (colour). Sentence case. Money "S$ 77,900" on cards, cents on papers.
- **Be honest.** If, after looking, the recommendation you were given is wrong (a better way exists, or it would lose something, or it's
  already built), recommend what you believe and say why in `changed`. If an item is already built, say so with the screen and keep the
  recommendation "Keep as is". Never claim something renders a certain way without having seen it.
- His house rules to respect in every proposal: the mock wins and nothing is invented without saying so (`copy`); one filled button per
  surface at most; reuse the house pieces (Dialog, ConfirmDialog, Drawer, PortalMenu, Chips, StatTile, the house Tooltip that answers a
  tap, the snackbar with Undo); nothing is removed or hidden (his restore of 31 Oct: "I don't want to lose anything" — a fix must keep
  every function it touches); a record page (a lead, a project) keeps its tab strip on a phone; ≥ 1440 desk layouts change only when the
  item is about the desk; under a finger targets are 44 and type ≥ 14.

## When you finish
Reply with: the ids you wrote, any item where you changed the recommendation (one line each), anything you couldn't show and why. Keep the
reply short; the JSON and pictures are the work.
