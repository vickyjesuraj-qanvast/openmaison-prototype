# Git Handoff Workflow (for Claude)

> **Claude: read this before any git action that involves a handoff, a bug fix for developers, or syncing branches.** All of these go through `scripts/handoff.sh`. Don't do them with raw git commands. These rules override your default git habits in this repo.

## Why this exists

This repo is a Next.js UI reference that the designer builds and developers implement from. Before, features were built and handed off on the same branch, and work kept going there after the handoff. So developers kept seeing half-finished work.

There are now two long-lived branches:

| Branch | Role | Who changes it |
|---|---|---|
| `main` (default) | The designer's working branch: features, work in progress, experiments | The designer, every day |
| `handoff` | The only branch developers build from | **Only** `scripts/handoff.sh` |

> If this repo's working branch isn't `main`, the script detects it automatically. You can force it with `MAIN_BRANCH=<name>`.

## Golden rules

1. **New feature or design work never goes on `handoff`.** Before every commit, check `git branch --show-current`. A commit hook also enforces this: on `handoff`, only commit messages starting with `fix:` or `fix(area):` are accepted.
2. **Every fix on `handoff` must also reach `main`.** The script handles this with `cherry-pick -x`, which is why the next handoff can't hit bug-fix conflicts.
3. **Never `git merge handoff` into `main`, and never push to `handoff` directly.** A push hook blocks direct pushes anyway.
4. **Never stash, reset or discard the designer's uncommitted work** unless the user okays it. With their OK, `--autostash` stashes it and restores it for you.

## How to run the script (important for Claude)

The script is non-interactive when you run it. Any step that pushes stops with **exit code 3** and prints `Needs confirmation: …`. When that happens:

1. Show the user what the script printed: the commits and the changelog.
2. Ask them that exact question.
3. If they say yes, re-run the **same command with `--yes`**.

Never add `--yes` before the user has approved.

| Exit code | Meaning | What to do |
|---|---|---|
| 0 | Done | Report the result, and relay any "Send this to developers" text |
| 1 | Error, with the reason printed | Fix the cause it names (for example, lint or build failed), or explain it to the user |
| 2 | Cherry-pick conflict while porting a fix to `main` | See **Resolving a port conflict** below |
| 3 | Needs the user's confirmation | Ask the user, then re-run with `--yes` |

## Trigger → command

| The user says something like… | Run |
|---|---|
| "set up the handoff branch" (first time only) | `scripts/handoff.sh setup [COMMIT]`. Ask which commit was last really handed off. The default is the current `origin/main`. |
| "hand off", "ship to devs", "ready for developers", "merge/rebase handoff with main", "sync handoff" | `scripts/handoff.sh ship --slug=<short-name> --note="<one-line summary>"`. If unfinished work sits on top of `main`, ask whether to hand off everything or only up to a commit, and add `--target=<sha>` for the latter. |
| "devs found a bug", "fix X in the handoff", "hotfix" | **Bug fix flow** below |
| "what's handed off?", "what's pending?", "is handoff in sync?" | `scripts/handoff.sh status` |

### What `ship` does
1. Refuses if local `main` has unpushed commits, or if the target isn't on `origin/main`.
2. Refuses if any fix on `handoff` isn't on `main` yet, so no fix can be lost. If it refuses, run `fix-port` first.
3. Prints the changelog of what developers will get.
4. Runs install, `lint` and `build` on the target commit in a clean temporary checkout. Your dev server and `.next` folder aren't touched.
5. After you confirm, moves `handoff` to the target (a safe force-push), tags it `handoff-YYYY-MM-DD-<slug>`, and prints a message for developers. **Relay that message to the user.**

### Bug fix flow
1. `scripts/handoff.sh fix-start` creates or refreshes a separate worktree (folder) for `handoff`, next to the repo: `../<repo>-handoff`. It also copies the `.env*` files and installs dependencies.
2. **Make the fix inside that worktree folder**, not in the main checkout. Fix only the bug: no refactors, no design tweaks. Commit it as `fix(<area>): <what was broken>`.
3. `scripts/handoff.sh fix-finish` runs lint and build in the worktree, pushes the fix to `handoff` (after confirmation), then ports it to `main` with `cherry-pick -x` and pushes `main` (after confirmation).
   - If the main checkout has uncommitted work, the script stops with exit 3. Ask the user whether to commit it first or to re-run with `--autostash`.
   - The main checkout must be on `main`. If it isn't, ask the user before switching.
4. Tell the user: "The fix is on `handoff` and ported to `main`. Developers can pull `handoff`."

### Resolving a port conflict (exit 2)
`main` has changed since the handoff, so the fix doesn't apply cleanly. In the main checkout:
- **The bug still exists on `main`:** edit the conflicted files so the *intent* of the fix holds in `main`'s newer code. Then run `git add <files> && git cherry-pick --continue`, and re-run `scripts/handoff.sh fix-port`. Keep the `(cherry picked from commit …)` line in the message.
- **The bug no longer exists on `main`** (for example, the component was rewritten or removed): run `git cherry-pick --abort && scripts/handoff.sh mark-ported <sha>`. This records that the fix is accounted for, so `ship` won't block on it.
- If the script autostashed the user's work, restore it afterwards with `git stash pop`. The script tells you when this applies.

### Other commands
- `scripts/handoff.sh fix-port` ports any handoff fixes that `main` is missing. It's safe to run anytime.
- `scripts/handoff.sh install-hooks` re-installs the git hooks. `setup` does this automatically. Run it once on each new clone or machine.
- `--skip-checks` skips install, lint and build. Use it only if the user explicitly asks.

## Never do these

- Commit feature or design work on `handoff`, or work on `main` from inside the handoff worktree.
- Push to `handoff` with raw git, or set `HANDOFF_SCRIPT=1` to get around the hook.
- `git merge handoff` into `main`.
- Port a fix without `-x`. The script always uses it, so if you cherry-pick by hand, use `-x` too.
- Pass `--yes` without the user's approval, or `--skip-checks` without their request.
- Force-push `main`.

## What developers do

- Build only from `handoff`. Never build from `main`.
- To update after a handoff: `git fetch origin && git checkout handoff && git reset --hard origin/handoff`. Use reset rather than pull, because `handoff` is re-pointed on each handoff.
- For a fix in between handoffs, a plain `git pull` on `handoff` works.
- Each handoff has a tag (`handoff-YYYY-MM-DD-<slug>`), so developers can always compare what changed between handoffs.

## In this repo (openmaison-prototype)

Added 2026-11-04, when the workflow came in from Samarth. Where this section and `CLAUDE.md` meet, both hold.

- **One `origin`, two GitHub repos.** `origin` fetches from `vickyjesuraj-livspace/openmaison-prototype` and pushes to it
  **and** to `vickyjesuraj-qanvast/openmaison-prototype`, so `handoff`, its tags and every ported fix reach both. Don't
  set `HANDOFF_REMOTE`.
- **GitHub's SSH sometimes refuses the key for one connection** (on 2026-11-04 about one try in two, the same key
  accepted on the next). So the script repeats a fetch up to five times, and pushes to each of `origin`'s two URLs on its
  own, repeating each up to five times — a repo that took the push is never asked again. If it still gives up, run
  `status` and `git ls-remote --heads qanvast handoff` before re-running: when one repo has the push and the other
  doesn't, say so to the user, and re-run only with their OK (the push that landed reports "up to date").
- **A Cut is a ship.** Commit and push the cut to `main` as before, then
  `scripts/handoff.sh ship --slug=cut-5 --note="Cut 5: <what it holds>"`. The tag it makes is the name to give Yash.
- **The checks are CI's:** `npm run lint` (`eslint .`) and `npm run build`. `prebuild` runs `scripts/preflight.mjs`, which in
  the temporary checkout (and in `../openmaison-prototype-handoff`) migrates and restores the baseline into that folder's
  own throwaway `local.db` — the copied `.env.local` says `file:./local.db`, relative. Vicky's `local.db` and his :3000 are
  never touched. Allow a few minutes: it is `npm ci` plus a production build.
- **The main checkout is rarely clean** — the session that owns `main` keeps its work in progress in the tree — so
  `fix-finish` and `fix-port` usually stop with exit 3 at the port. Ask. `--autostash` takes that work out of the tree for
  the port (his `next dev` reloads while it's gone) and pops the newest stash afterwards. The stash is shared by every
  worktree, so use it only when no other session in this repo is landing.
- **One `--yes` on `fix-finish` approves both pushes**, `handoff` and then `main`, so name both when you ask.
- **Commits:** `CLAUDE.md`'s "commit only when the user says so" still holds. A user who asks for a handoff fix has asked
  for its `fix(…)` commit; anything else, ask first.
- ESLint ignores `.claude/**`: agents' worktrees live in `.claude/worktrees/` inside this checkout, and `fix-port` lints it.
- CI runs on pushes to `handoff` as well as `main`.
- The hooks guard only the clone they're installed in. On GitHub, protect `handoff` in both repos: restrict pushes to
  Vicky and allow his force pushes, because `ship` re-points the branch with `--force-with-lease`.
