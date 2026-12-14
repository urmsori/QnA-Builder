#!/bin/bash
# 같은 실행을 여러 번 함께 돌린다.  쓰는 법: 여러번.sh 출력폴더 번수 [돌리기.py에 줄 나머지 인자...]
out=$1; n=$2; shift 2
cd "$(dirname "$0")/../.."; mkdir -p "$out"
for i in $(seq 1 "$n"); do
  python3 v0/틀/돌리기.py --출력 "$out/$i" "$@" > "$out/$i.log" 2>&1 &
done
wait
