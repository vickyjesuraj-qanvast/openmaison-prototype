#!/bin/bash
# The calm UI build — (re)set up a lane in its worktree after the 27 Oct reboot. Idempotent: the WIP base commit is already in every
# lane's worktree; this checks it, clones node_modules if missing, and gives the lane its scratch DBs, probe DBs and the guard's before.
# Usage (from the worktree root): bash /Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/setup-lane.sh B1
set -e
K="$1"; [ -n "$K" ] || { echo "usage: setup-lane.sh <B1…B6>"; exit 1; }
RL=/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build
MAIN=/Users/vicky/Documents/GitHub/openmaison-prototype
WT="$(pwd)"
case "$WT" in "$MAIN") echo "refusing: cwd is the main tree, not a worktree"; exit 1;; esac
[ -f "$WT/package.json" ] || { echo "refusing: $WT is not the repo"; exit 1; }
git -C "$WT" log --format=%s -n 30 | grep -q '^WIP base' || { echo "no WIP base commit in this worktree — stop and tell the coordinator"; exit 1; }
mkdir -p "$RL/$K/shots" "$RL/$K/run/lanes"
[ -d "$WT/node_modules" ] || { echo "cloning node_modules…"; cp -cR "$MAIN/node_modules" "$WT/node_modules"; }
[ -f "$WT/.env.local" ] || cp "$MAIN/.env.local" "$WT/.env.local" 2>/dev/null || true
for f in base empty noleads; do [ -f "$RL/$K/run/$f.db" ] || cp "$RL/$f.db" "$RL/$K/run/$f.db"; done
[ -f "$RL/$K/lane.db" ] || cp "$RL/base.db" "$RL/$K/lane.db"
[ -f "$RL/$K/build.db" ] || cp "$RL/base.db" "$RL/$K/build.db"
[ -f "$RL/$K/guard-before.json" ] || cp "$RL/guard-before.json" "$RL/$K/guard-before.json"
echo "lane $K ready: worktree $WT · base $(git -C "$WT" log --format=%h --grep='^WIP base' -n1) · changed $(git -C "$WT" status --short | wc -l | tr -d ' ') paths · RL $RL/$K"
