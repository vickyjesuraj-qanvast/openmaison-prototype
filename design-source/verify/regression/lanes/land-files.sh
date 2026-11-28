#!/bin/bash
# Round 13's landing: merge the lanes' files.txt into op-r13-LAND (851c8167). A file one lane touched is copied (or removed when the lane removed it);
# a file several lanes touched is merged 3-way, lane after lane, from the base. Usage: bash land.sh A B C D  (re-runnable: starts each file from the base)
set -u
RL=/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/uh-r13
LAND=/Users/vicky/Documents/GitHub/op-r13-LAND
BASE=851c8167
TMP=$RL/LAND/tmp; mkdir -p "$TMP" "$RL/LAND"
LOG=$RL/LAND/land.log; : > "$LOG"
cat $(for k in "$@"; do echo "$RL/$k/files.txt"; done) | grep -v '^$' | sort -u > "$RL/LAND/union.txt"
while read -r f; do
  lanes=(); for k in "$@"; do grep -qxF "$f" "$RL/$k/files.txt" && lanes+=("$k"); done
  dst="${LAND:?}/$f"; mkdir -p "$(dirname "$dst")"
  if [ ${#lanes[@]} -eq 1 ]; then
    src=/Users/vicky/Documents/GitHub/op-r13-${lanes[0]}/$f
    if [ -e "$src" ]; then cp -p "$src" "$dst"; echo "copy ${lanes[0]} $f" >> "$LOG"
    else rm -f -- "$dst"; echo "remove ${lanes[0]} $f" >> "$LOG"; fi
    continue
  fi
  # several lanes: start from the base, merge each lane in turn
  if git -C "$LAND" cat-file -e "$BASE:$f" 2>/dev/null; then git -C "$LAND" show "$BASE:$f" > "$TMP/base"; else : > "$TMP/base"; fi
  cp "$TMP/base" "$dst"
  for k in "${lanes[@]}"; do
    src=/Users/vicky/Documents/GitHub/op-r13-$k/$f
    [ -e "$src" ] || { echo "CONFLICT-removed-by-$k $f" >> "$LOG"; continue; }
    U=""; case "$f" in design-source/verify/regression/probes.cjs) U="--union";; esac   # the registry: every lane adds lines at its end — keep them all
    git merge-file $U -L land -L base -L "$k" "$dst" "$TMP/base" "$src"; rc=$?
    [ $rc -eq 0 ] && echo "merge $k $f" >> "$LOG" || echo "CONFLICT($rc) $k $f" >> "$LOG"
  done
done < "$RL/LAND/union.txt"
echo "files $(wc -l < "$RL/LAND/union.txt") · conflicts $(grep -c CONFLICT "$LOG")"
grep CONFLICT "$LOG" || true
