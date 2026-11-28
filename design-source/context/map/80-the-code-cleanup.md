# The code cleanup — unused declarations removed, nothing visible changed (REG-7183, 2026-11-28, uncommitted)

Vicky, 28 Nov: "cleanup all the unnecessary code that we built so far … make sure we don't [lose] anything", then "as recommended" on doing the
in-file part as its own round, then "yes" to folding it into the same full regression as the day's commit. Prepared in the worktree
`op-clean-1128` (commit f87735a9 on 8f791e88), landed into main uncommitted. The tool and its lists: `.claude/calm-build/clean-1128/`
(`prune.cjs`, `report4.json`, `cleanup.patch`).

**What it removed — 188 declarations and 51 import specifiers across 131 files (−806 lines).** An exported function, constant, type or
component of `app/`, `components/` or `lib/` that no other file in the repo names — the search reads every source file, probe, script and config,
words inside strings included — and that its own file doesn't use either. Found and removed with the TypeScript AST (never text patterns): the
declaration with its leading comment, then the imports and top-level helpers its removal left unused. Examples: three chat server actions no
screen calls (`sendMessage` · `markChatRead` · `readChat` in `app/projects/messages-actions.ts`), `uploadQuoteFile` · `setQuoteFiles`, a dozen
Dashboard helpers from earlier designs (`dashboardBrief`, `orderNeeds`, `comingList` …), the dock's unused hooks.

**What it kept on purpose.**
- A declaration its own file still uses keeps its `export` — un-exporting 1,491 of them would have touched 676 files for no gain.
- 21 names a document cites — CLAUDE.md's shared helpers (`overdueWords`), the developers' map (`adoptHexAsKitColor`), the register's rows.
- `lib/port/*`, `lib/services/*`, `lib/qanvast-account/api.ts`, `lib/site/blog/types.ts`, `lib/templates/origin.ts`,
  `components/leads/tasks/board-contract.ts` (the port's and the developers' seams, type files) and `project-gone.tsx` · `schedule-card.tsx`
  (the only holders of five handles the nothing-lost guard counts).
- `lib/db/schema.ts` (drizzle reads it whole) and any module imported as a namespace; the files the One Settings session's Settings-tables fix
  changes (REG-7182).
- Unused CSS module classes (~110 in 56 sheets) — each needs checking for class names built at run time; a later pass if Vicky wants it.

**Proofs.** tsc 0 · ESLint 0 · `npm run design:lint` clean · the nothing-lost guard green (no page, server action a screen calls, handle or key
gone) · the full regression of 28 Nov afternoon, run on the day's whole tree with this in it.

**Not a speed change.** Production builds already drop unused exports and dev compiles them for next to nothing; it is tidiness, and less to
read for the developers.
