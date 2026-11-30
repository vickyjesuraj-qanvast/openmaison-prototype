#!/bin/bash
# The commit set (Vicky 2026-11-30, "ok go ahead and do it" on the lighter rule). Before every commit: the change's own probe, the smoke set and
# the probes nearest the change — about 20 minutes on four workers, on a fresh base, no yes needed. The full regression stays his yes, before a
# handoff and when a shared piece changed: then this script stops before running anything and says so (select.cjs commit exits 3).
#
# Usage, from the checkout being committed (main, or a LAND worktree):
#   bash design-source/verify/regression/commit-set.sh [<git ref the change is measured from — default HEAD>]
#   R=<a scratch folder>   where the base, the build and the logs go (default .claude/calm-build/commit-<date-time>/reg in the main checkout)
#   EXTRA="OPENMAISON_DEV_PREVIEWS=1 BENCH=on"   for pm2-s44o / pm2-s41 (see the om-regression skill)
#   ONLY="id id …"   again for some of the set only (the reds, after restating them) — with the same R, the base is kept
#   NOBUILD=1        keep R's build (only probes changed since it was made)
# Never local.db: the base is migrated and restored fresh. Each probe runs on its own copy with its own `next start` (run.cjs).
set -u
L=$(cd "$(dirname "$0")/../../.." && pwd); H=$L/design-source/verify/regression
MAIN=/Users/vicky/Documents/GitHub/openmaison-prototype
REF=${1:-HEAD}
R=${R:-$MAIN/.claude/calm-build/commit-$(date +%Y%m%d-%H%M)/reg}
SECRETS="CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa"
cd "$L" || exit 1
mkdir -p "$R/lanes"

# 0 · the probes' browser — without Playwright's own Chromium every probe dies at launch (30 Nov: its cache had been cleared)
node -e "process.exit(require('fs').existsSync(require('playwright').chromium.executablePath()) ? 0 : 1)" 2>/dev/null \
  || { echo "Playwright's Chromium isn't installed — run: npx playwright install chromium"; exit 1; }

# 1 · which probes — or stop, when the full regression is due
IDS=$(node "$H/select.cjs" commit --git "$REF" --why 2> "$R/why.txt"); code=$?
head -2 "$R/why.txt" | tail -1
if [ $code -eq 3 ]; then tail -1 "$R/why.txt"; echo "Nothing run. The reasons: $R/why.txt"; exit 3; fi
[ $code -ne 0 ] && { cat "$R/why.txt"; exit $code; }
[ -z "$IDS" ] && { echo "Nothing reaches the change."; exit 0; }
if [ -n "${ONLY:-}" ]; then   # some of the set only — never a probe outside it
  keep=""; for id in $ONLY; do if [[ " $IDS " == *" $id "* ]]; then keep="$keep $id"; else echo "not in the commit set: $id" >&2; fi; done; IDS=$keep
  [ -z "$IDS" ] && exit 2
  for id in $IDS; do rm -rf "$R/lanes/$id"; done
fi

# 2 · a fresh base (the demo restored to today) and its variants
if [ ! -e "$R/base.db" ]; then
  DATABASE_URL=file:$R/base.db npx tsx scripts/migrate.ts > "$R/migrate.log" 2>&1 \
    && DATABASE_URL=file:$R/base.db npx tsx scripts/restore-baseline.ts > "$R/restore.log" 2>&1 || { echo "The base failed — $R/restore.log"; exit 1; }
  cp "$R/base.db" "$R/empty.db" && sqlite3 "$R/empty.db" < "$H/empty.sql"
  cp "$R/base.db" "$R/noleads.db" && sqlite3 "$R/noleads.db" "DELETE FROM leads"
  cp "$R/base.db" "$R/build.db"
fi

# 3 · one build (under the machine-wide cap: 2 builds, 4 probe runs)
if [ -z "${NOBUILD:-}" ]; then
  DATABASE_URL=file:$R/build.db bash "$H/lanes/heavy.sh" build npx next build > "$R/build.log" 2>&1 || { echo "The build failed — $R/build.log"; tail -5 "$R/build.log"; exit 1; }
fi

# 4 · the probes: four workers on one queue (the landings' runner)
Q=$R/queue.txt; printf '%s\n' $IDS > "$Q"
pop() { while ! mkdir "$R/q.lock" 2>/dev/null; do sleep 0.2; done; local id; id=$(head -1 "$Q"); sed -i '' 1d "$Q"; rmdir "$R/q.lock"; echo "$id"; }
worker() { local port=$1 id; while true; do id=$(pop); [ -z "$id" ] && break; env RUN_DIR="$R" $SECRETS ${EXTRA:-} node "$H/run.cjs" "$port" "$id" >> "$R/worker-$port.log" 2>&1; done; }
echo "commit set: $(echo $IDS | wc -w | tr -d ' ') probes · $(date +%H:%M)"
caffeinate -i -w $$ &   # the Mac stays awake while this runs (a closed lid on battery still sleeps)
pids=(); for p in ${PORTS:-4080 4081 4082 4083}; do worker "$p" & pids+=($!); done
wait "${pids[@]}"   # the workers only — caffeinate ends with this script
for p in ${PORTS:-4080 4081 4082 4083}; do lsof -ti tcp:"$p" -sTCP:LISTEN | xargs kill 2>/dev/null; done

# 5 · the tally — the set's own rows, reds first
RUN_DIR="$R" node "$H/tally.cjs" > "$R/tally.txt"
awk -F'\t' 'NR == FNR { want[$1] = 1; next } want[$1]' <(printf '%s\n' $IDS) "$R/tally.txt" > "$R/set-tally.txt"   # the set's rows, by id exactly
total=$(wc -l < "$R/set-tally.txt" | tr -d ' '); red=$(awk -F'\t' '$3 != "green"' "$R/set-tally.txt" | wc -l | tr -d ' ')
echo "done $(date +%H:%M) · $(( total - red )) / $total green — read exit codes in $R/lanes/<id>/probe.log"
awk -F'\t' '$3 != "green"' "$R/set-tally.txt"
[ "$red" -eq 0 ]
