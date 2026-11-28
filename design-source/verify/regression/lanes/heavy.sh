#!/bin/bash
# Run a heavy step under a machine-wide cap (2026-10-27: the 18 GB machine rebooted with six lanes building at once).
#   build  — at most 2 at a time (next build)        probes — at most 4 at a time (run.cjs: next start + Chromium)
# First come, first served (2026-10-27, lane B6: a run that polled slowly starved behind lanes grabbing freed slots): every waiter takes a
# ticket; only the oldest live ticket may take a free slot.
# Usage: bash heavy.sh build|probes <command…>
KIND="$1"; shift
case "$KIND" in build) SLOTS=2;; probes) SLOTS=4;; *) echo "usage: heavy.sh build|probes <command…>"; exit 2;; esac
RL=/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build
Q="$RL/queue/$KIND"; mkdir -p "$Q" "$RL/locks"
TICKET="$Q/$(date +%s)-$(printf %05d $RANDOM)-$$"; echo $$ > "$TICKET"
trap 'rm -f "$TICKET"' EXIT
while true; do
  for t in "$Q"/*; do [ -f "$t" ] || continue; p=$(cat "$t" 2>/dev/null); [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null && rm -f "$t"; done   # drop dead waiters
  OLDEST=$(ls "$Q" | sort | head -1)
  if [ "$Q/$OLDEST" = "$TICKET" ]; then
    for i in $(seq 1 $SLOTS); do
      L="$RL/locks/$KIND-$i"
      p=$(cat "$L/pid" 2>/dev/null); if [ -d "$L" ] && [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -rf "$L"; fi   # a stale slot
      if mkdir "$L" 2>/dev/null; then
        echo $$ > "$L/pid"; rm -f "$TICKET"; echo "[heavy] $KIND slot $i — $*"
        NODE_OPTIONS="--max-old-space-size=3072 ${NODE_OPTIONS:-}" "$@"; rc=$?
        rm -rf "$L"; exit $rc
      fi
    done
  fi
  sleep 1
done
