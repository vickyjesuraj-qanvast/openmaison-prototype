# Round 13 (2026-11-26) — the shared rules for every lane

Vicky (he/him, the product designer who owns the repo) read round 12's "your call" list (seven items, each with a lane's "keep" recommendation)
and answered **"fix these"** — every item fixed, not kept. Your brief lists the items your lane fixes and the fix chosen for each. Build exactly that,
and nothing outside your files. When something is unclear, take the direction written in the brief; when a change would remove something, move it
instead (nothing lost); when it needs his taste beyond the brief, build the brief's direction and list the question under "Needs Vicky".

## Where
- Your worktree `/Users/vicky/Documents/GitHub/op-r13-<LANE>` (branch `calm-r13-2026-11-26/<LANE>`) = `851c8167`, a local WIP base = main as it
  stands now (575fb6d6 + round 12 landed but uncommitted in main). `node_modules` and `.env.local` are there. Work only there. **Never commit, never
  `git stash`** (shared between worktrees), never touch main (`/Users/vicky/Documents/GitHub/openmaison-prototype`), `op-r13-base` or another lane's
  worktree (`op-r13-E` · `op-r13-F`). Vicky's `next dev` on :3000 / :3001 — never touch it.
- Your scratch `/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-r13/<LANE>/`: `lane.db` (+ `lane.db.studios/urban-home.db`,
  serve from it), `build.db` (build against it), `reg/` (base.db · empty.db · noleads.db + base.db.studios, a fresh restore of 26 Nov, for the
  regression runner), `shots/`. **Never write `local.db`**: put `DATABASE_URL=file:<scratch db>` on the same command as `next build` / `next start`
  / any script.
- Read first: `CLAUDE.md` (Vicky's rules + the Map — the last entries "Round 9", "Round 10", "A project's page is a studio setting … Overdue again"
  and **"Round 12 — every pending call built to his answers"**), `design-source/context/page-checklist.md`, `design-source/context/responsive.md`,
  the memory notes `~/.claude/projects/-Users-vicky-Documents-GitHub-openmaison-prototype/memory/calm-screens-standard.md` ·
  `default-studio-standard-rule.md` · `spot-repeats-proactively.md`, round 10's rules
  `/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-r10/common.md` (R1–R11; R2 reversed — a thing still open past its due
  says **"overdue"**, "late" only for a thing done after its due), and round 12's lane outcomes that built what you now fix
  (`/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-r12/{A,B,C,D}/outcome.md` — your brief names which).

## The house rules (unchanged)
- The two studios: Demo Studio = OpenMaison's standard; Urban Home Design = its options (Schedule-first project page, lists open on All). Open
  Urban Home with the cookie `om_open_studio=urban-home`. A better experience goes to every studio. Check both where your change shows.
- House pieces only (`components/om/*`, the DS through `@/components/ds`, `--om-*` tokens, `PortalMenu` + `DropdownItem`, `Dialog` / `Drawer` /
  `Sheet`, the house `Tooltip`, `ScopePill`, `EmptyState`, `StatTile`, the listing's table model, the calm rest rules in
  `components/om/table-core.module.css` — never copy them). Order-proof CSS (a doubled class `.x.x`), never `!important`. An icon must be in
  `public/fonts/ICONS.txt`. Keep every route, slug, query key, stored value, server action, `data-testid`, `data-kb` and shortcut (add new handles,
  never remove). New words = invented copy: list them. No migration, no repair, no baseline change, no new dependency.
- Every width: 1440 and 1280 with a mouse, 1024 held sideways and 768 upright with touch (`isMobile: true, hasTouch: true`), 390, 844×390, and the
  320 overflow gate. Ghosts (`loading.tsx` + `PageReveal`) draw what the page draws.

## Checks
- `npx tsc --noEmit -p .` · `npx eslint <changed files>` (quote paths with brackets) · `npm run design:lint` (nothing new; never raise the baseline).
- Build: `DATABASE_URL=file:<scratch>/build.db bash /Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/heavy.sh build npx next build`
  (queued machine-wide — wait). Serve: `DATABASE_URL=file:<scratch>/lane.db npx next start -p <port>` from your worktree. Your ports only (in your
  brief); stop by port: `lsof -ti tcp:<port> -sTCP:LISTEN | xargs kill`.
- Your probe: `design-source/verify/fixes-2026-11-26/verify-<lane-id>.cjs` (args `port db shots`), registered in
  `design-source/verify/regression/probes.cjs` as `['$PORT', '$DB', '$L/shots']` (add your line just before `module.exports`; the other lane adds
  its own there too); it fails on the base for what it tests and passes after; it leaves the DB as found.
- Regression (probe runs go through the machine-wide cap):
  `RUN_DIR=<scratch>/reg CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa bash /Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/heavy.sh probes node design-source/verify/regression/run.cjs <port> <ids…>`
  then `RUN_DIR=<scratch>/reg node design-source/verify/regression/tally.cjs` (read exit codes). Run your probe and every probe that reads what you
  touched (grep `design-source/verify` for your handles, words, routes and files). A red you caused: fix a defect; restate a probe line only for a
  deliberate change, marked `(Vicky's fixes 2026-11-26, a deliberate change)`. Known reds outside you: `pm2-s27` (time of day), `pm2-s44o` /
  `pm2-s41` (need `OPENMAISON_DEV_PREVIEWS=1`). A red you didn't cause: re-run it alone before judging. The landing runs the full regression on the
  combined build — list probes that need the other lane's change instead of chasing them.

## Hand back (in your scratch folder)
- `outcome.md`: per item — built / left (why), files, the ledger for anything moved, before/after for every changed screen (shots in `shots/`),
  probes (id · ok · fail · exit), restated lines, invented copy, **Needs Vicky** (each with a recommendation).
- `reg.md`: one row per change `| REG-n | Area · **title** | what, why | source |`, numbers from your range, source
  `user-directed (Vicky 2026-11-26: "fix these" — <the item>)` or `bug fix`. Say which REG-65xx/66xx row each one changes or reverses.
- `files.txt`: every file you changed or added, one repo-relative path a line (the landing copies exactly these).
- Kill your servers. Reply with a short summary: counts, the probes' tally, anything you weren't sure of.
