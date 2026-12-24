#!/usr/bin/env python3
"""변형 견주기 프로그램.

실험 변형 여럿의 혼자 정리 프로그램 결과 또는 화면 정리 프로그램 결과를 평균으로 견준다.

    python3 변형_견주기.py <이름>=<폴더> [<이름>=<폴더> ...]
"""
import json
import os
import sys

import 실험_공통 as 공통

USAGE = "python3 변형_견주기.py <이름>=<폴더> [<이름>=<폴더> ...]"
HEAD = "돌린 수 | 바른 | 지어낸 | 정의 | 문장 | 레벨2 | 레벨3 | 레벨4+ | 레벨3/레벨2 | 레벨2 최대/가운데 | 문장 하나뿐 | 뒤/앞 | 일찍 멈춤"


def read_runs(folder):
    """결과.json이 있는 실험마다 (모델, 결과.json, 정의마다 센 값)."""
    runs = []
    # 경로의 혼자_정리 자리가 화면_정리인 파일도 같은 방식으로 찾는다.
    for path in 공통.result_files(folder) + 공통.result_files(folder, 공통.SCREEN_RESULTS):
        result_path = os.path.join(os.path.dirname(path), "결과.json")
        if not os.path.isfile(result_path):
            continue
        runs.append((공통.path_parts(path)[0], json.loads(공통.read(result_path)), 공통.count_definitions(공통.read(path))))
    return runs


def values(runs):
    """견주는 값 열셋. 견주기 머리 줄의 순서대로."""
    trees = [counted for _, _, counted in runs]

    def pooled(wanted):
        return 공통.per_definition([c for counted in trees for c in counted if wanted(c[0])])

    def widest(counted):
        second = [n for level, n in counted if level == 2]
        middle = 공통.median(second) if second else 0
        return max(second) / middle if middle else 0.0

    def back_over_front(counted):
        front, back = 공통.halves(counted)
        ahead = 공통.per_definition(front)
        return 공통.per_definition(back) / ahead if ahead else 0.0

    second, third = pooled(lambda level: level == 2), pooled(lambda level: level == 3)
    return [
        len(runs),
        공통.mean([공통.to_int(result.get("바른")) for _, result, _ in runs]),
        공통.mean([공통.to_int(result.get("지어낸")) for _, result, _ in runs]),
        공통.mean([len(counted) for counted in trees]),
        공통.mean([sum(n for _, n in counted) for counted in trees]),
        second,
        third,
        pooled(lambda level: level >= 4),
        third / second if second else 0.0,
        공통.mean([widest(counted) for counted in trees]),
        공통.mean([공통.only_one(counted) for counted in trees]),
        공통.mean([back_over_front(counted) for counted in trees]),
        sum(1 for counted in trees if len(counted) < 10),
    ]


def line(name, model, runs):
    """견주기 줄."""
    v = values(runs)
    shown = ["%2d" % v[0]] + ["%.1f" % x for x in v[1:8]] + ["%.2f" % v[8], "%.2f" % v[9], "%.1f" % v[10], "%.2f" % v[11], "%d" % v[12]]
    return ("%s %s" % (name, model)).ljust(10) + " " + " | ".join(shown)


def main(argv):
    if not argv or any("=" not in arg for arg in argv):
        sys.exit(USAGE)
    print("변형".ljust(10) + " " + HEAD)
    for arg in argv:
        name, folder = arg.split("=", 1)
        runs = read_runs(folder)
        for model in ("sonnet", "opus", "*"):
            chosen = [run for run in runs if model == "*" or run[0] == model]
            if chosen:
                print(line(name, model, chosen))


if __name__ == "__main__":
    main(sys.argv[1:])
