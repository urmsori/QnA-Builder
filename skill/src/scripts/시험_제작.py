#!/usr/bin/env python3
"""시험 제작. 정의 하나와 그 정의가 링크로 가리키는 정의만 다른 LLM에게 건네 빌드 산출물을 제작하게 하고,
다른 LLM이 스스로 정한 내용의 목록을 모은다.

    python3 시험_제작.py <결과 디렉토리> <제작할 빌드 산출물을 설명하는 말> <정의> ...

<정의>는 정의 하나가 든 md 파일의 경로, 또는 `<정의 트리 파일>#<정의 이름>`이다.
"""
import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

LIST = "스스로_정한_내용.md"
HEAD = "# 시험 제작에서 다른 LLM이 스스로 정한 내용\n"
LINK = re.compile(r"\]\(([^)#\s]*)(?:#([^)\s]*))?\)")
AT_ONCE = 4


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def slug(name):
    return name.strip().replace(" ", "-")


def section(text, name):
    """md 글에서 정의 이름 줄부터 다음 정의 이름 줄 앞까지. 없으면 None."""
    out, inside = [], False
    for line in text.split("\n"):
        if re.match(r"#+ ", line):
            if inside:
                break
            inside = slug(line.lstrip("#")) == slug(name)
        if inside:
            out.append(line)
    return "\n".join(out).rstrip() + "\n" if out else None


def part(path, name):
    """(붙일 이름, 글). 정의 이름이 없으면 파일 전체."""
    text = read(path)
    if name:
        found = section(text, name)
        if found is not None:
            return path + "#" + slug(name), found
    return path, text


def given(target):
    """건넬 글: 정의 하나, 그리고 그 정의가 링크로 가리키는 정의들."""
    path, _, name = target.partition("#")
    key, text = part(path, name)
    seen = {(os.path.normpath(path), slug(name) if key != path else "")}
    out = "===== 제작할 정의 " + key + " =====\n" + text
    for m in LINK.finditer(text):
        to, to_name = m.group(1), m.group(2) or ""
        if to and not to.endswith(".md"):
            continue
        q = os.path.normpath(os.path.join(os.path.dirname(path), to)) if to else os.path.normpath(path)
        if not os.path.isfile(q):
            continue
        k, t = part(q, to_name)
        mark = (q, slug(to_name) if k != q else "")
        if mark in seen:
            continue
        seen.add(mark)
        out += "\n\n===== 링크로 가리키는 정의 " + k + " =====\n" + t
    return out


def folder_name(target):
    path, _, name = target.partition("#")
    return slug(name).replace("/", "_") if name else os.path.splitext(os.path.basename(path))[0]


def request(what, target):
    return ("아래는 정의 하나와 그 정의가 링크로 가리키는 정의들이다. 이 글만 보고 다음을 지금 디렉토리에 제작하라.\n"
            "제작할 내용: " + what + "\n"
            "- 글에 적힌 내용을 그대로 따른다.\n"
            "- 글에 적혀 있지 않아 스스로 정한 내용을 빠짐없이 `" + LIST + "`에 적는다. 한 줄에 하나씩 `- 정한 내용 — 정해야 했던 까닭` 모양으로 적는다."
            " 낱말의 뜻이 여러 가지로 읽혀 하나를 고른 경우도 적는다. 글에 적힌 내용은 적지 않는다.\n"
            "- 다른 설명은 하지 않는다.\n\n" + given(target))


def one(out, what, target):
    name = folder_name(target)
    d = os.path.join(out, name)
    os.makedirs(d, exist_ok=True)
    try:
        subprocess.run(["claude", "-p", "--tools", "Write,Read,Edit", "--permission-mode", "acceptEdits"],
                       input=request(what, target), capture_output=True, text=True, cwd=d, timeout=1500)
    except (subprocess.TimeoutExpired, OSError) as e:
        sys.stderr.write("%s 실패 %s\n" % (name, e))
    p = os.path.join(d, LIST)
    lines = [x for x in read(p).split("\n") if x.strip().startswith("-")] if os.path.isfile(p) else []
    return name, lines


def main(argv):
    if len(argv) < 4:
        sys.stderr.write(__doc__)
        return 2
    out, what, targets = argv[1], argv[2], argv[3:]
    for t in targets:
        if not os.path.isfile(t.partition("#")[0]):
            sys.stderr.write("파일 없음 " + t.partition("#")[0] + "\n")
            return 2
    if shutil.which("claude") is None:
        sys.stderr.write("claude 명령 없음. 시험 제작 불가\n")
        return 2
    os.makedirs(out, exist_ok=True)
    with ThreadPoolExecutor(max_workers=AT_ONCE) as pool:
        got = list(pool.map(lambda t: one(out, what, t), targets))
    all_path = os.path.join(out, LIST)
    text = read(all_path) if os.path.isfile(all_path) else HEAD
    for name, lines in got:
        text += "\n## " + name + "\n\n" + "\n".join(lines) + "\n"
        print("%s 항목 %d" % (name, len(lines)))
    with open(all_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    print("모은 목록 " + all_path)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
