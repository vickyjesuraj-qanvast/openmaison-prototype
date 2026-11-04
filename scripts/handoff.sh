#!/usr/bin/env bash
# handoff.sh — keeps a clean `handoff` branch for developers while the designer
# keeps working on the default branch. See HANDOFF_WORKFLOW.md.
#
# Exit codes: 0 ok · 1 error · 2 conflict to resolve by hand · 3 needs user confirmation (re-run with --yes)
set -euo pipefail

REMOTE="${HANDOFF_REMOTE:-origin}"
HANDOFF="${HANDOFF_BRANCH:-handoff}"
YES=0 SKIP_CHECKS=0 AUTOSTASH=0 TARGET="" SLUG="" NOTE=""

usage() {
  cat <<EOF
Usage: scripts/handoff.sh <command> [options]

Commands
  setup [COMMIT]     Create the '$HANDOFF' branch (default: current $REMOTE/<main>), tag it, install hooks
  ship               Hand off: move '$HANDOFF' to a commit of main (after lint/build + safety checks), tag it
  fix-start          Open/refresh a separate worktree on '$HANDOFF' to make a bug fix in
  fix-finish         Check + push the committed fix(es) on '$HANDOFF', then port them to main
  fix-port           Port any handoff fixes that main doesn't have yet (cherry-pick -x)
  mark-ported SHA    Record that a handoff fix isn't needed on main (empty commit with trailer)
  status             Show what's handed off, what's pending, and any unported fixes
  install-hooks      Install git hooks that block non-fix commits / direct pushes to '$HANDOFF'

Options
  --target=REF       ship: commit of main to hand off (default: $REMOTE/<main>)
  --slug=NAME        ship: short name for the tag, e.g. checkout-flow (default: update)
  --note=TEXT        ship: one-line summary stored in the tag
  --autostash        fix-port/fix-finish: stash uncommitted work on main while porting, then restore it
  --skip-checks      skip install/lint/build
  -y, --yes          don't ask for confirmation (only after the user has approved)

Env: MAIN_BRANCH (auto-detected), HANDOFF_BRANCH (handoff), HANDOFF_REMOTE (origin)
EOF
}

ARGS=()
for a in "$@"; do
  case "$a" in
    -y|--yes) YES=1 ;;
    --skip-checks) SKIP_CHECKS=1 ;;
    --autostash) AUTOSTASH=1 ;;
    --target=*) TARGET="${a#*=}" ;;
    --slug=*) SLUG="${a#*=}" ;;
    --note=*) NOTE="${a#*=}" ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "Unknown option: $a" >&2; usage >&2; exit 1 ;;
    *) ARGS+=("$a") ;;
  esac
done
set -- ${ARGS[@]+"${ARGS[@]}"}

# ---------- output helpers ----------
if [ -t 1 ]; then B=$'\033[1;34m' Y=$'\033[33m' R=$'\033[31m' G=$'\033[32m' D=$'\033[2m' O=$'\033[0m'; else B='' Y='' R='' G='' D='' O=''; fi
say()  { printf '%s==>%s %s\n' "$B" "$O" "$*"; }
ok()   { printf '%s✓%s %s\n' "$G" "$O" "$*"; }
warn() { printf '%swarning:%s %s\n' "$Y" "$O" "$*" >&2; }
die()  { local code=1; [[ "${1:-}" =~ ^[0-9]+$ ]] && { code=$1; shift; }; printf '%serror:%s %s\n' "$R" "$O" "$*" >&2; exit "$code"; }
confirm() {
  [ "$YES" = 1 ] && return 0
  if [ -t 0 ]; then
    printf '%s [y/N] ' "$1"; read -r reply
    case "$reply" in y|Y|yes|YES) return 0 ;; esac
    die "Aborted."
  fi
  die 3 "Needs confirmation: $1 — re-run with --yes once the user has approved."
}

# openmaison-prototype: GitHub's SSH sometimes refuses a good key for one connection, and `origin` pushes to two
# GitHub repos. Fetches are repeated a few times before giving up; pushes go to each push URL on its own and are repeated
# until they land, so a repo that already took the push is never asked again. Repeating a push is safe: git reports a
# ref that is already in place as "up to date" before it checks --force-with-lease.
retry() { local n=1; until "$@"; do [ "$n" -ge 5 ] && return 1; n=$((n+1)); sleep 3; done; }
push_all() { # git push arguments after the remote
  local url
  for url in $(git remote get-url --push --all "$REMOTE"); do
    retry env HANDOFF_SCRIPT=1 git push "$url" "$@" || return 1
  done
}

CLEANUP=()
cleanup() { local d; for d in ${CLEANUP[@]+"${CLEANUP[@]}"}; do git worktree remove --force "$d" >/dev/null 2>&1 || rm -rf "$d"; done; }
trap cleanup EXIT

# ---------- git helpers ----------
git rev-parse --git-dir >/dev/null 2>&1 || die "Not inside a git repository."
PRIMARY="$(git worktree list --porcelain | awk 'NR==1{sub(/^worktree /,""); print; exit}')"

detect_main() {
  if [ -n "${MAIN_BRANCH:-}" ]; then echo "$MAIN_BRANCH"; return; fi
  local r; r="$(git symbolic-ref --quiet --short "refs/remotes/$REMOTE/HEAD" 2>/dev/null || true)"
  r="${r#"$REMOTE"/}"
  if [ -n "$r" ] && [ "$r" != "$HANDOFF" ]; then echo "$r"; return; fi
  local b; for b in main master; do
    git show-ref --verify --quiet "refs/remotes/$REMOTE/$b" && { echo "$b"; return; }
  done
  echo main
}
MAIN="$(detect_main)"
[ "$MAIN" = "$HANDOFF" ] && die "Main branch and handoff branch are both '$MAIN'. Set MAIN_BRANCH."

fetch()        { retry git fetch --quiet --tags "$REMOTE" || die "git fetch $REMOTE failed."; }
refetch()      { retry git fetch --quiet "$REMOTE" || warn "git fetch $REMOTE failed after the push; run: git fetch $REMOTE"; }
has_remote()   { git show-ref --verify --quiet "refs/remotes/$REMOTE/$1"; }
has_local()    { git show-ref --verify --quiet "refs/heads/$1"; }
short()        { git rev-parse --short "$1"; }
oneline()      { git log -1 --format='%h %s' "$1"; }
is_clean()     { [ -z "$(git -C "$1" status --porcelain)" ]; }
is_ancestor()  { git merge-base --is-ancestor "$1" "$2"; }
count()        { git rev-list --count "$1"; }
is_merge()     { [ "$(git rev-list --parents -n1 "$1" | wc -w)" -gt 2 ]; }
wt_of()        { git worktree list --porcelain | awk -v b="refs/heads/$1" '/^worktree /{p=substr($0,10)} $0=="branch "b{print p; exit}'; }
require_handoff() { has_remote "$HANDOFF" || die "'$REMOTE/$HANDOFF' doesn't exist yet. Run: scripts/handoff.sh setup"; }
require_main()    { has_remote "$MAIN" || die "'$REMOTE/$MAIN' not found. Push your main branch first (or set MAIN_BRANCH)."; }

# Commits on SRC (default the remote handoff) whose change is NOT on BASE, oldest first.
# A commit counts as present if an identical patch exists on BASE, or BASE has a commit with
# the trailer "(cherry picked from commit <sha>)".
unported() {
  local base="$1" src="${2:-$REMOTE/$HANDOFF}" sha
  for sha in $(git cherry "$base" "$src" | awk '$1=="+"{print $2}'); do
    if [ -z "$(git log "$base" -F --grep="cherry picked from commit $sha" --format=%H -n1)" ]; then
      echo "$sha"
    fi
  done
}

# ---------- node helpers ----------
pm_of() {
  if   [ -f "$1/pnpm-lock.yaml" ]; then echo pnpm
  elif [ -f "$1/yarn.lock" ]; then echo yarn
  elif [ -f "$1/bun.lockb" ] || [ -f "$1/bun.lock" ]; then echo bun
  else echo npm; fi
}
pm_install() {
  local dir="$1" pm; pm="$(pm_of "$dir")"
  say "Installing dependencies with $pm in $dir"
  case "$pm" in
    pnpm) (cd "$dir" && pnpm install --frozen-lockfile) ;;
    yarn) (cd "$dir" && yarn install --frozen-lockfile) ;;
    bun)  (cd "$dir" && bun install --frozen-lockfile) ;;
    npm)  if [ -f "$dir/package-lock.json" ]; then (cd "$dir" && npm ci); else (cd "$dir" && npm install); fi ;;
  esac
}
has_script() { (cd "$1" && node -e 'const s=(require("./package.json").scripts)||{};process.exit(s[process.argv[1]]?0:1)' "$2"); }
copy_env() { # untracked .env files (needed by next build) from the main checkout
  local f; for f in "$PRIMARY"/.env*; do
    [ -f "$f" ] && [ ! -e "$2/$(basename "$f")" ] && cp "$f" "$2/"
  done; return 0
}
run_checks() { # dir, [lint-only]
  local dir="$1" only_lint="${2:-}" pm
  if [ "$SKIP_CHECKS" = 1 ]; then warn "Skipping lint/build (--skip-checks)."; return; fi
  [ -f "$dir/package.json" ] || { warn "No package.json in $dir — skipping checks."; return; }
  pm="$(pm_of "$dir")"
  [ -d "$dir/node_modules" ] || pm_install "$dir" || die "Dependency install failed in $dir."
  if has_script "$dir" lint; then say "Lint"; (cd "$dir" && $pm run lint) || die "Lint failed — fix it before handing off."; fi
  [ -n "$only_lint" ] && return
  if has_script "$dir" build; then say "Build"; (cd "$dir" && $pm run build) || die "Build failed — fix it before handing off."; fi
  ok "Checks passed."
}

# Bring a local handoff branch/worktree in line with the remote. Never discards unpushed fixes.
sync_local_handoff() { # [soft] — soft: warn instead of failing
  local remote_sha wt local_only
  remote_sha="$(git rev-parse "$REMOTE/$HANDOFF")"
  has_local "$HANDOFF" || return 0
  [ "$(git rev-parse "$HANDOFF")" = "$remote_sha" ] && return 0
  is_ancestor "$REMOTE/$HANDOFF" "$HANDOFF" && return 0   # just unpushed fixes on top: fine
  local_only="$(unported "$REMOTE/$HANDOFF" "$HANDOFF" | wc -w | tr -d ' ')"
  wt="$(wt_of "$HANDOFF")"
  if [ "$local_only" != 0 ]; then
    local msg="Local '$HANDOFF' has $local_only commit(s) that aren't on $REMOTE/$HANDOFF and it has diverged. Inspect: git log $REMOTE/$HANDOFF..$HANDOFF"
    [ "${1:-}" = soft ] && { warn "$msg"; return 0; }
    die "$msg"
  fi
  if [ -n "$wt" ]; then
    is_clean "$wt" || { warn "Handoff worktree $wt has uncommitted changes; not updating it."; return 0; }
    git -C "$wt" reset --hard --quiet "$remote_sha"
  else
    git branch -f "$HANDOFF" "$remote_sha" >/dev/null
  fi
}

make_tag() { # sha slug note → sets TAG_NAME
  local sha="$1" slug base n=2
  slug="$(printf '%s' "${2:-update}" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
  base="handoff-$(date +%F)-${slug:-update}"; TAG_NAME="$base"
  while git rev-parse -q --verify "refs/tags/$TAG_NAME" >/dev/null; do TAG_NAME="$base-$n"; n=$((n+1)); done
  git tag -a "$TAG_NAME" "$sha" -m "${3:-Handoff $(date +%F)}"
  push_all --quiet "refs/tags/$TAG_NAME" \
    || die "Tag $TAG_NAME was made here but its push failed. Push it: git push $REMOTE refs/tags/$TAG_NAME"
}

dev_message() {
  cat <<EOF

${G}Send this to developers:${O}
  Handoff updated → $1 ($(short "$REMOTE/$HANDOFF"))
  Get it:  git fetch origin && git checkout $HANDOFF && git reset --hard origin/$HANDOFF
  (Use reset, not pull — the handoff branch is re-pointed on each handoff.)
EOF
}

# ---------- commands ----------
cmd_setup() {
  fetch; require_main
  has_remote "$HANDOFF" && die "'$REMOTE/$HANDOFF' already exists. Nothing to set up (try: status)."
  local sha; sha="$(git rev-parse --verify "${1:-$REMOTE/$MAIN}^{commit}")" || die "Unknown commit: $1"
  is_ancestor "$sha" "$REMOTE/$MAIN" || die "$(short "$sha") isn't on $REMOTE/$MAIN. Pick a pushed commit of $MAIN."
  say "Handoff baseline will be: $(oneline "$sha")"
  confirm "Create '$HANDOFF' at $(short "$sha") and push it to $REMOTE?"
  push_all --quiet "$sha:refs/heads/$HANDOFF" || die "Couldn't push $HANDOFF to $REMOTE. Check with: scripts/handoff.sh status"
  refetch
  has_local "$HANDOFF" || git branch --quiet --track "$HANDOFF" "$REMOTE/$HANDOFF"
  make_tag "$sha" initial "Initial handoff baseline"
  ok "Created $REMOTE/$HANDOFF and tag $TAG_NAME."
  cmd_install_hooks
  echo
  echo "Next: keep '$MAIN' as the default branch, protect '$HANDOFF' on GitHub/Bitbucket,"
  echo "and tell developers to build only from '$HANDOFF'."
  dev_message "$TAG_NAME"
}

cmd_ship() {
  fetch; require_main; require_handoff
  if [ -z "$TARGET" ] && has_local "$MAIN"; then
    local ahead; ahead="$(count "$REMOTE/$MAIN..$MAIN")"
    [ "$ahead" != 0 ] && die "Local $MAIN has $ahead unpushed commit(s). Push them (git push $REMOTE $MAIN) or pass --target=$REMOTE/$MAIN to hand off only what's pushed."
  fi
  local sha old fork missing
  sha="$(git rev-parse --verify "${TARGET:-$REMOTE/$MAIN}^{commit}")" || die "Unknown target: $TARGET"
  is_ancestor "$sha" "$REMOTE/$MAIN" || die "Target $(short "$sha") isn't on $REMOTE/$MAIN. Only pushed commits of $MAIN can be handed off."
  old="$(git rev-parse "$REMOTE/$HANDOFF")"
  [ "$sha" = "$old" ] && { ok "$HANDOFF is already at $(short "$sha"). Nothing to do."; return; }
  fork="$(git merge-base "$old" "$REMOTE/$MAIN")"
  if [ "$sha" != "$fork" ] && is_ancestor "$sha" "$fork"; then
    die "Target $(short "$sha") is older than what's already handed off ($(short "$fork")). Pick a newer commit."
  fi

  say "Checking that every fix on $HANDOFF already exists in the target…"
  missing="$(unported "$sha")"
  if [ -n "$missing" ]; then
    echo "These commits on $HANDOFF are not in $(short "$sha"):" >&2
    local m; for m in $missing; do echo "  $(oneline "$m")" >&2; done
    die "Port them first: scripts/handoff.sh fix-port  (then push $MAIN and ship again). If they're already ported on $MAIN after the target, choose a newer --target."
  fi
  ok "No fixes would be lost."

  say "What developers will get ($(short "$fork") → $(short "$sha")):"
  git log --no-merges --format='  %h %s' "$fork..$sha" | head -50

  if [ "$SKIP_CHECKS" = 0 ]; then
    local tmp; tmp="$(mktemp -d "${TMPDIR:-/tmp}/handoff-check.XXXXXX")"; rmdir "$tmp"
    git worktree add --detach --quiet "$tmp" "$sha"; CLEANUP+=("$tmp")
    copy_env "$PRIMARY" "$tmp"
    say "Building $(short "$sha") in a clean temporary checkout"
    run_checks "$tmp"
  else
    warn "Skipping lint/build (--skip-checks)."
  fi

  confirm "Point $HANDOFF at $(short "$sha") (was $(short "$old")) and push to $REMOTE?"
  push_all --quiet --force-with-lease="refs/heads/$HANDOFF:$old" "$sha:refs/heads/$HANDOFF" \
    || die "Push rejected — someone updated $HANDOFF meanwhile (or GitHub kept refusing the connection). Run status, then ship again."
  refetch
  make_tag "$sha" "${SLUG:-update}" "${NOTE:-Handoff $(date +%F)}"
  sync_local_handoff soft
  ok "Handed off $(short "$sha") as $TAG_NAME."
  dev_message "$TAG_NAME"
}

cmd_fix_start() {
  fetch; require_handoff
  local wt; wt="$(wt_of "$HANDOFF")"
  if [ -z "$wt" ]; then
    wt="$(dirname "$PRIMARY")/$(basename "$PRIMARY")-$HANDOFF"
    [ -e "$wt" ] && die "$wt already exists but isn't a worktree of '$HANDOFF'. Move it aside and re-run."
    has_local "$HANDOFF" || git branch --quiet --track "$HANDOFF" "$REMOTE/$HANDOFF"
    sync_local_handoff
    git worktree add --quiet "$wt" "$HANDOFF"
    ok "Created handoff worktree at $wt"
  else
    sync_local_handoff
    ok "Handoff worktree at $wt is up to date ($(short "$HANDOFF"))."
  fi
  copy_env "$PRIMARY" "$wt"
  [ -f "$wt/package.json" ] && [ ! -d "$wt/node_modules" ] && [ "$SKIP_CHECKS" = 0 ] && pm_install "$wt"
  cat <<EOF

Make the fix inside:  $wt
  • only the bug — no new features or design changes
  • commit with a message like:  fix(<area>): <what was broken>
Then run:  scripts/handoff.sh fix-finish
EOF
}

cmd_fix_finish() {
  fetch; require_handoff
  local wt n; wt="$(wt_of "$HANDOFF")"
  [ -n "$wt" ] || die "No handoff worktree found. Run: scripts/handoff.sh fix-start"
  is_clean "$wt" || die "Uncommitted changes in $wt. Commit the fix first (fix: …)."
  n="$(count "$REMOTE/$HANDOFF..$HANDOFF")"
  if [ "$n" != 0 ]; then
    is_ancestor "$REMOTE/$HANDOFF" "$HANDOFF" || die "Local $HANDOFF diverged from $REMOTE/$HANDOFF. Run: scripts/handoff.sh fix-start"
    local c bad=""
    for c in $(git rev-list --reverse "$REMOTE/$HANDOFF..$HANDOFF"); do
      is_merge "$c" && bad="$bad\n  $(oneline "$c")  (merge commit)" && continue
      git log -1 --format=%s "$c" | grep -Eq '^(fix|revert)(\(.+\))?!?:|^Revert ' || bad="$bad\n  $(oneline "$c")"
    done
    [ -n "$bad" ] && die "'$HANDOFF' only accepts bug fixes (subject 'fix: …' or 'fix(area): …', no merges). Offending:$(printf '%b' "$bad")"
    say "Fix commits to publish:"; git log --format='  %h %s' "$REMOTE/$HANDOFF..$HANDOFF"
    run_checks "$wt"
    confirm "Push $n fix commit(s) to $REMOTE/$HANDOFF?"
    push_all --quiet "$HANDOFF:refs/heads/$HANDOFF" || die "Couldn't push $HANDOFF to $REMOTE. Re-run: scripts/handoff.sh fix-finish"
    refetch
    ok "Fix is live on $REMOTE/$HANDOFF. Developers can: git pull (on $HANDOFF)."
  else
    say "No new fix commits on $HANDOFF to push."
  fi
  cmd_fix_port
}

cmd_fix_port() {
  fetch; require_main; require_handoff
  local dir="$PRIMARY" cur list stashed=0 sha
  cur="$(git -C "$dir" branch --show-current)"
  [ "$cur" = "$MAIN" ] || die "The main checkout ($dir) is on '${cur:-detached HEAD}', not '$MAIN'. Switch it (git checkout $MAIN) and re-run."
  if ! is_ancestor "$REMOTE/$MAIN" "$MAIN"; then
    git -C "$dir" merge --ff-only --quiet "$REMOTE/$MAIN" \
      || die "Local $MAIN can't fast-forward to $REMOTE/$MAIN (diverged or would overwrite local changes). Sort out $MAIN first."
  fi
  list="$(unported "$MAIN")"
  [ -z "$list" ] && { ok "All handoff fixes are already on $MAIN."; push_main_if_ahead; return; }

  if ! is_clean "$dir"; then
    [ "$AUTOSTASH" = 1 ] || die 3 "The main checkout has uncommitted work. Ask the user: commit it, or re-run with --autostash (stashes it during the port and restores it)."
    git -C "$dir" stash push --include-untracked --quiet -m "handoff.sh autostash"; stashed=1
    say "Stashed uncommitted work on $MAIN."
  fi

  for sha in $list; do
    is_merge "$sha" && die "$(oneline "$sha") is a merge commit on $HANDOFF — port it by hand."
    say "Porting to $MAIN: $(oneline "$sha")"
    if ! git -C "$dir" cherry-pick -x "$sha" >/dev/null 2>&1; then
      if [ -z "$(git -C "$dir" diff --name-only --diff-filter=U)" ] && git -C "$dir" diff --cached --quiet; then
        git -C "$dir" cherry-pick --skip >/dev/null 2>&1 || true   # change already on main
        record_ported "$sha" "already present on $MAIN"
      else
        cat >&2 <<EOF

${R}Conflict${O} porting $(short "$sha") into $MAIN (in $dir). Conflicted files:
$(git -C "$dir" diff --name-only --diff-filter=U | sed 's/^/  /')

Resolve so the fix's intent holds in $MAIN's newer code, then:
  git add <files> && git cherry-pick --continue      # keeps the "(cherry picked from …)" trailer
  scripts/handoff.sh fix-port                       # continues with the rest and pushes
If the fix isn't needed on $MAIN at all:
  git cherry-pick --abort && scripts/handoff.sh mark-ported $sha
EOF
        [ "$stashed" = 1 ] && echo "Your uncommitted work is stashed ('handoff.sh autostash'); restore with: git stash pop" >&2
        exit 2
      fi
    fi
  done
  run_checks "$dir" lint-only
  if [ "$stashed" = 1 ]; then
    git -C "$dir" stash pop --quiet || warn "Couldn't restore stashed work cleanly — it's still in 'git stash list' (handoff.sh autostash)."
  fi
  ok "Ported $(echo "$list" | wc -w | tr -d ' ') fix(es) to $MAIN."
  push_main_if_ahead
}

push_main_if_ahead() {
  local n; n="$(count "$REMOTE/$MAIN..$MAIN")"
  [ "$n" = 0 ] && return 0
  git log --format='  %h %s' "$REMOTE/$MAIN..$MAIN"
  confirm "Push $n commit(s) on $MAIN to $REMOTE?"
  push_all --quiet "$MAIN:refs/heads/$MAIN" || die "Couldn't push $MAIN to $REMOTE. Re-run: scripts/handoff.sh fix-port"
  ok "Pushed $MAIN."
}

record_ported() { # sha reason — empty commit on local main carrying the trailer
  local sha="$1" parent new
  parent="$(git rev-parse "$MAIN")"
  new="$(printf '%s (port: %s)\n\nNo code change needed on %s; recorded so the next handoff knows this fix is accounted for.\n\n(cherry picked from commit %s)\n' \
        "$(git log -1 --format=%s "$sha")" "$2" "$MAIN" "$sha" | git commit-tree "$parent^{tree}" -p "$parent" -F -)"
  git update-ref "refs/heads/$MAIN" "$new" "$parent"
  ok "Recorded $(short "$sha") as ported ($2)."
}

cmd_mark_ported() {
  [ -n "${1:-}" ] || die "Usage: scripts/handoff.sh mark-ported <sha-on-handoff>"
  fetch; require_main; require_handoff
  local sha; sha="$(git rev-parse --verify "$1^{commit}")" || die "Unknown commit: $1"
  is_ancestor "$sha" "$REMOTE/$HANDOFF" || die "$(short "$sha") isn't on $REMOTE/$HANDOFF."
  [ -z "$(unported "$MAIN" | grep -x "$sha" || true)" ] && { ok "$(short "$sha") is already accounted for on $MAIN."; return; }
  [ -e "$(git -C "$PRIMARY" rev-parse --git-path CHERRY_PICK_HEAD)" ] && die "A cherry-pick is in progress in $PRIMARY. Run: git cherry-pick --abort"
  record_ported "$sha" "not needed on $MAIN"
  push_main_if_ahead
}

cmd_status() {
  fetch; require_main
  if ! has_remote "$HANDOFF"; then warn "No '$HANDOFF' branch yet. Run: scripts/handoff.sh setup"; return; fi
  local tag fork pending missing m
  tag="$(git describe --tags --match 'handoff-*' --abbrev=0 "$REMOTE/$HANDOFF" 2>/dev/null || echo none)"
  fork="$(git merge-base "$REMOTE/$HANDOFF" "$REMOTE/$MAIN")"
  echo "${B}Main branch:${O}     $MAIN   ${B}Handoff branch:${O} $HANDOFF"
  echo "${B}Last handoff:${O}    $tag  (handoff at $(short "$REMOTE/$HANDOFF"), based on $MAIN@$(short "$fork"))"
  echo
  echo "${B}Fixes on $HANDOFF since the handoff:${O}"
  git log --no-merges --format='  %h %s' "$fork..$REMOTE/$HANDOFF" | sed '/^$/d' | grep . || echo "  ${D}none${O}"
  echo
  pending="$(count "$fork..$REMOTE/$MAIN")"
  echo "${B}On $MAIN, not handed off yet:${O} $pending commit(s)"
  git log --no-merges --format='  %h %s' "$fork..$REMOTE/$MAIN" | head -20
  echo
  missing="$(unported "$REMOTE/$MAIN")"
  if [ -n "$missing" ]; then
    echo "${R}Fixes NOT yet on $REMOTE/$MAIN (must port before the next ship):${O}"
    for m in $missing; do echo "  $(oneline "$m")"; done
    echo "  → scripts/handoff.sh fix-port"
  else
    ok "Every handoff fix is on $REMOTE/$MAIN — ready to ship whenever."
  fi
  local wt; wt="$(wt_of "$HANDOFF")"; [ -n "$wt" ] && echo "${D}Handoff worktree: $wt${O}"
  return 0
}

cmd_install_hooks() {
  local hp dir name body
  hp="$(git config core.hooksPath || true)"
  local pre_push commit_msg
  pre_push="#!/bin/sh
# handoff.sh-managed
[ \"\$HANDOFF_SCRIPT\" = 1 ] && exit 0
while read -r lref lsha rref rsha; do
  if [ \"\$rref\" = \"refs/heads/$HANDOFF\" ]; then
    echo \"Pushes to '$HANDOFF' go through scripts/handoff.sh (ship / fix-finish).\" >&2; exit 1
  fi
done
exit 0"
  commit_msg="#!/bin/sh
# handoff.sh-managed
[ \"\$(git branch --show-current 2>/dev/null)\" = \"$HANDOFF\" ] || exit 0
head -n1 \"\$1\" | grep -Eq '^(fix|revert)(\\(.+\\))?!?:|^Revert ' && exit 0
echo \"'$HANDOFF' only accepts bug fixes: start the message with 'fix: …' or 'fix(area): …'. New work belongs on $MAIN.\" >&2
exit 1"
  if [ -n "$hp" ]; then
    warn "core.hooksPath is set ($hp — e.g. husky). Not touching it. Add these hooks there yourself:"
    printf '\n--- pre-push ---\n%s\n\n--- commit-msg ---\n%s\n' "$pre_push" "$commit_msg"
    return 0
  fi
  dir="$(git rev-parse --git-common-dir)/hooks"; mkdir -p "$dir"
  for name in pre-push commit-msg; do
    [ "$name" = pre-push ] && body="$pre_push" || body="$commit_msg"
    if [ -f "$dir/$name" ] && ! grep -q 'handoff.sh-managed' "$dir/$name"; then
      warn "$dir/$name already exists (not ours) — skipped. Merge this into it:"; printf '%s\n' "$body"; continue
    fi
    printf '%s\n' "$body" > "$dir/$name"; chmod +x "$dir/$name"
  done
  ok "Hooks installed: commits on '$HANDOFF' must be fixes; direct pushes to '$HANDOFF' are blocked."
}

case "${1:-}" in
  setup)         shift; cmd_setup "$@" ;;
  ship)          cmd_ship ;;
  fix-start)     cmd_fix_start ;;
  fix-finish)    cmd_fix_finish ;;
  fix-port)      cmd_fix_port ;;
  mark-ported)   shift; cmd_mark_ported "$@" ;;
  status)        cmd_status ;;
  install-hooks) cmd_install_hooks ;;
  ""|help)       usage ;;
  *)             echo "Unknown command: $1" >&2; usage >&2; exit 1 ;;
esac
