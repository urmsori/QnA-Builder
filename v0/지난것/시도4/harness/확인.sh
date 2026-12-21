#!/bin/bash
# 2분마다 진행.md를 보고, 정의 트리가 자라지 않거나 오류가 급히 늘면 알리고 끝난다. 모두 끝나도 끝난다.
dir="$1"; log="$2"; : > "$log"; declare -A prev stall
while true; do
  sleep 120; flag=""; alive=0; echo "== $(date +%H:%M)" >> "$log"
  for f in "$dir"/*/진행.md "$dir"/진행.md; do
    [ -f "$f" ] || continue; d=$(dirname "$f"); n=$(basename "$d"); l=$(tail -1 "$f")
    a=$(echo "$l" | sed -n 's/.*답변 \([0-9]*\).*/\1/p'); e=$(echo "$l" | sed -n 's/.*오류 \([0-9]*\).*/\1/p'); t=$(echo "$l" | sed -n 's/.*항목 \([0-9]*\)줄.*/\1/p')
    echo "$n: 답변 $a 오류 $e 줄 $t" >> "$log"
    [ -f "$d/종료.md" ] && continue; alive=1
    if [ "${prev[$n]}" = "$t" ]; then stall[$n]=$(( ${stall[$n]:-0} + 1 )); else stall[$n]=0; fi; prev[$n]=$t
    [ "${stall[$n]}" -ge 3 ] && flag="$flag $n:정의트리가6분째그대로(줄$t,답변$a)"
    [ "${a:-0}" -ge 10 ] && [ "${e:-0}" -gt "$a" ] && flag="$flag $n:오류가답변보다많음(오류$e,답변$a)"
  done
  [ -n "$flag" ] && { echo "문제:$flag"; tail -12 "$log"; exit 0; }
  [ "$alive" = 0 ] && { echo "모두 끝남"; tail -10 "$log"; exit 0; }
done
