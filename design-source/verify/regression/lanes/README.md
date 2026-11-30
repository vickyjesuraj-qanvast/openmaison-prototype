# Lane tooling — kept in git (copied 2026-11-26)

Vicky's parallel-lane rounds ran on scripts that lived only in `.claude/calm-build/` (git-ignored: a new clone or machine lost them).
These are copies, unchanged; the originals stay where every round's record points. The scripts still use this machine's paths
(`/Users/vicky/Documents/GitHub/openmaison-prototype`) and keep their run-time state (queues, locks, scratch DBs) under the ignored
`.claude/calm-build/`. They are Vicky's own working tools — the developers don't need them.

| File | Copied from | What it does |
|---|---|---|
| `heavy.sh` | `.claude/calm-build/heavy.sh` | runs a heavy step under a machine-wide cap — 2 builds / 4 probe runs at once, first come first served (the 18 GB Mac rebooted with six) |
| `setup-lane.sh` | `.claude/calm-build/setup-lane.sh` | sets up a lane's worktree: checks the WIP base commit, clones `node_modules`, `.env.local`, the scratch DBs |
| `land-patch.sh` | `.claude/calm-build/land.sh` | lands one lane: its diff from the WIP base, applied 3-way into main (plain as a fallback) |
| `land-files.sh` | `.claude/calm-build/uh-r13/land.sh` | lands several lanes into a LAND worktree from their `files.txt`: copy when one lane touched a file, `git merge-file` lane after lane when several did, `probes.cjs` with `--union` |
| `reg-template.sh` | `.claude/calm-build/uh-r13/LAND/reg.sh` | a landing's regression runner: `base` (migrate + restore into a fresh scratch base) · `build` · `probes <ids…>` (four workers, one queue) |
| `common-template.md` | `.claude/calm-build/uh-r13/common.md` | the shared rules every lane of a round reads — copy, then update "Where" and the dates |

Copy a script into the new round's folder and set its paths (`L`, `R`, `BASE`, the lane names) before using it.
**The full regression runs only on Vicky's yes** (his rule, 2026-11-26; since 2026-11-30 only before a handoff or when a shared piece changed):
`reg-template.sh probes` is refused by the guard hook unless the command starts with `OM_REG_OK=1`. Which probes to propose:
`node design-source/verify/regression/select.cjs landing --from <union.txt> --why`. Before an ordinary commit, `../commit-set.sh` (no yes, ~20 min).
