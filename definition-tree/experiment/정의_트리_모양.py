#!/usr/bin/env python3
"""정의 트리 모양 프로그램.

혼자 정리 프로그램의 결과 하나하나에서 정의 트리의 모양을 세어 보여 준다.

    python3 정의_트리_모양.py <폴더> [<폴더> ...]
"""
import json
import os
import sys

import 실험_공통 as 공통

USAGE = "python3 정의_트리_모양.py <폴더> [<폴더> ...]"


def by_level(counted):
    """정의 트리 레벨마다 그 레벨의 정의를 모은다. 레벨의 순서대로."""
    levels = {}
    for c in counted:
        levels.setdefault(c[0], []).append(c)
    return sorted(levels.items())


def shape_line(path, counted):
    """모양 줄."""
    result_path = os.path.join(os.path.dirname(path), "결과.json")
    right = json.loads(공통.read(result_path)).get("바른", "") if os.path.isfile(result_path) else "?"
    front, back = 공통.halves(counted)
    levels = by_level(counted)
    pieces = [" ".join(공통.path_parts(path)).ljust(22)]
    pieces += ["바른", str(right).rjust(2), "정의", str(len(counted)).rjust(2)]
    pieces += ["| 레벨별 정의 수"] + ["%d:%d" % (level, len(found)) for level, found in levels]
    pieces += ["| 레벨별 정의당 문장"] + ["%d:%.1f" % (level, 공통.per_definition(found)) for level, found in levels]
    pieces += ["| 앞 절반 %.1f 뒤 절반 %.1f | 문장 하나뿐 %d" % (공통.per_definition(front), 공통.per_definition(back), 공통.only_one(counted))]
    return " ".join(pieces)


def main(argv):
    if not argv:
        sys.exit(USAGE)
    for folder in argv:
        print("== %s" % folder)
        everything = []
        for path in 공통.result_files(folder):
            counted = 공통.count_definitions(공통.read(path))
            everything += counted
            print(shape_line(path, counted))
        print(" ".join([" 전체 레벨별 정의당 문장"] + ["%d:%.1f(%d)" % (level, 공통.per_definition(found), len(found)) for level, found in by_level(everything)]))


if __name__ == "__main__":
    main(sys.argv[1:])
