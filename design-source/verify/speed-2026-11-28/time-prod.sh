#!/bin/zsh
# time-prod.sh <port> <out.tsv> — 2 warm-ups then the best of 5 loads per route
P=/Users/vicky/Documents/GitHub/openmaison-prototype/.claude/calm-build/perf-1128; port=$1; out=$2
while read r; do curl -s -o /dev/null -m 120 "http://localhost:$port$r"; curl -s -o /dev/null -m 120 "http://localhost:$port$r"; done < $P/routes.txt
: > $out
while read r; do best=99; for k in 1 2 3 4 5; do t=$(curl -s -o /dev/null -w '%{time_total}' -m 120 "http://localhost:$port$r"); best=$(echo "$t $best" | awk '{print ($1<$2)?$1:$2}'); done; echo -e "$r\t$best" >> $out; done < $P/routes.txt
