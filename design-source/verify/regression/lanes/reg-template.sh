#!/bin/bash
# Round 13 landing (2026-11-26): lanes E · F · G combined in op-r13-LAND (851c8167 + land.sh), a fresh base (migrate + restore, today),
# four workers on 4080…4083. Usage: bash reg.sh base | build | probes <id…>   (EXTRA="OPENMAISON_DEV_PREVIEWS=1 BENCH=on" for pm2-s44o)
L=/Users/vicky/Documents/GitHub/op-r13-LAND; MAIN=/Users/vicky/Documents/GitHub/openmaison-prototype
R=$MAIN/.claude/calm-build/uh-r13/LAND/reg; H=$L/design-source/verify/regression
SECRETS="CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa"
cd "$L"
case "$1" in
  base) mkdir -p "$R/lanes"; [ -e "$R/base.db" ] && { echo "base exists — move $R aside first"; exit 1; }
    DATABASE_URL=file:$R/base.db npx tsx scripts/migrate.ts > $R/migrate.log 2>&1 && DATABASE_URL=file:$R/base.db npx tsx scripts/restore-baseline.ts > $R/restore.log 2>&1
    echo "base exit $? · $(tail -1 $R/restore.log)"
    cp "$R/base.db" "$R/empty.db" && sqlite3 "$R/empty.db" < "$H/empty.sql" && cp "$R/base.db" "$R/noleads.db" && sqlite3 "$R/noleads.db" "DELETE FROM leads" && echo "empty · noleads ready"
    cp "$R/base.db" "$R/build.db"; ls "$R" ;;
  build) DATABASE_URL=file:$R/build.db bash $MAIN/.claude/calm-build/heavy.sh build npx next build > $R/build.log 2>&1; echo "build exit $?"; tail -3 $R/build.log ;;
  probes) shift; Q=$R/queue.txt; printf '%s\n' "$@" > "$Q"
    pop() { while ! mkdir "$R/q.lock" 2>/dev/null; do sleep 0.2; done; local id; id=$(head -1 "$Q"); sed -i '' 1d "$Q"; rmdir "$R/q.lock"; echo "$id"; }
    worker() { local port=$1 id; while true; do id=$(pop); [ -z "$id" ] && break; env RUN_DIR=$R $SECRETS $EXTRA node "$H/run.cjs" "$port" "$id" >> "$R/worker-$port.log" 2>&1; done; }
    echo "reg: $# probes · $(date +%H:%M)"; for p in ${PORTS:-4080 4081 4082 4083}; do worker $p & done; wait; echo "done $(date +%H:%M)" ;;
esac
