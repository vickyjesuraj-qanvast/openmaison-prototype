#!/bin/bash
# Land a calm-build lane's worktree into main: the lane's diff from its WIP base (untracked files included), applied 3-way, plain as a fallback.
# Usage: bash /Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/land.sh <worktree-path> <B1…B6>
set -e
WT="$1"; K="$2"; [ -d "$WT" ] && [ -n "$K" ] || { echo "usage: land.sh <worktree> <B>"; exit 1; }
MAIN=/Users/vicky/Documents/GitHub/openmaison-prototype
RL=/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build
mkdir -p "$RL/$K"
BASE=$(git -C "$WT" log --format=%H --grep='^WIP base' -n1)
[ -n "$BASE" ] || { echo "no WIP base in $WT"; exit 1; }
git -C "$WT" add -A -N
git -C "$WT" diff --binary "$BASE" > "$RL/$K/lane.patch"
echo "lane patch: $(grep -c '^diff --git' "$RL/$K/lane.patch") files, $(wc -l < "$RL/$K/lane.patch") lines (base $(git -C "$WT" rev-parse --short $BASE))"
cd "$MAIN"
if git apply --3way --check "$RL/$K/lane.patch" 2>"$RL/$K/apply-check.log"; then git apply --3way "$RL/$K/lane.patch" && echo "applied (3-way)"
elif git apply --check "$RL/$K/lane.patch" 2>>"$RL/$K/apply-check.log"; then git apply "$RL/$K/lane.patch" && echo "applied (plain)"
else echo "PATCH DOES NOT APPLY CLEANLY — see $RL/$K/apply-check.log"; head -30 "$RL/$K/apply-check.log"; exit 2; fi
echo "main status: $(git -C "$MAIN" status --short | wc -l | tr -d ' ') changed paths"
