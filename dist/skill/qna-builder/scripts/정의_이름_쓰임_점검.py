#!/usr/bin/env python3
"""정의 이름 쓰임 점검 도구.

정의 트리를 읽어 정의 이름이 정의 문장에 쓰인 자리를 찾고, 고칠 자리로 보이는 자리를 제안한다.
제안을 받아들일지는 읽는 쪽이 판단한다.

    python3 정의_이름_쓰임_점검.py <정의 트리 파일> [--graph <그림 파일>] [--html] [--link]

<정의 트리 파일> 자리에 정의 모양 디렉토리를 주면 합친 글을 읽는다.
"""
import html
import os
import re
import subprocess
import sys

USAGE = "python3 정의_이름_쓰임_점검.py <정의 트리 파일> [--graph <그림 파일>] [--html] [--link]"
WORDS = "한국어_학습용_어휘_목록.txt"
HEAD = re.compile(r"^(#{1,6}) +(.+)$")
LINK = re.compile(r"\[([^\[\]]+)\]\(#([^()]*)\)")
NOUN = ("NNG", "NNP", "XR")
TITLES = {
    1: "어느 정의 문장에도 이름 그대로 쓰이지 않은 정의 이름",
    2: "정의 이름의 끝 낱말만 쓰인 자리",
    3: "바로 위 정의의 정의 문장에 이름 그대로 쓰이지 않은 정의 이름",
    4: "다른 정의 이름을 하나 이하로 쓰는 정의",
    5: "한글이 아닌 글자로 쓴 말",
    6: "학습용 어휘 목록에 없는 명사",
    7: "가리키는 정의가 없는 링크",
    8: "링크가 빠진 정의 이름",
}


def address(name):
    return name.replace(" ", "-")


class Definition:
    def __init__(self, index, level, name, parent):
        self.index, self.level, self.name, self.parent = index, level, name, parent
        self.sentences = []
        self.kept = []     # (앞에 놓인 정의 문장의 수, 줄). 정의가 담당하는 필요 항목을 적은 줄


class Sentence:
    """정의 문장 하나. plain은 링크를 말만 남긴 글, spans는 plain 안의 자리."""

    def __init__(self, owner, number, raw):
        self.owner, self.number, self.raw = owner, number, raw
        self.plain = ""
        self.spans = []    # (시작, 끝, 종류, 가리키는 정의, 링크 전체). 종류: link, broken, literal
        self.tokens = []   # 정의 이름이 쓰인 자리와 겹치지 않는 Kiwi 낱말 (시작, 끝, 낱말, 품사)

    def place(self):
        return "%s %d: %s" % (self.owner.name, self.number, self.plain)

    def used(self):
        """정의 이름이 쓰인 자리."""
        return [s for s in self.spans if s[2] != "broken"]


# ---------------------------------------------------------------- 점검 입력

def parse(text):
    definitions, current = [], None
    for line in text.split("\n"):
        line = line.strip()
        m = HEAD.match(line)
        if m:
            level, name = len(m.group(1)), m.group(2).strip()
            parent = None
            for d in reversed(definitions):
                if d.level < level:
                    parent = d
                    break
            current = Definition(len(definitions), level, name, parent)
            definitions.append(current)
        elif line.startswith("- 담당은 "):
            if current is not None:
                current.kept.append((len(current.sentences), line))
        elif line.startswith("- ") or line.startswith("* "):
            if current is not None:
                current.sentences.append(Sentence(current, len(current.sentences) + 1, line[2:].strip()))
    return definitions


def read_words(path):
    words = set()
    with open(path, encoding="utf-8") as f:
        for i, line in enumerate(f):
            if i == 0 or "\t" not in line:
                continue
            word = line.rstrip("\r\n").split("\t")[1].strip().rstrip("0123456789")
            if word:
                words.add(word)
    return words


# ---------------------------------------------------------------- 정의 이어짐

def find_uses(definitions):
    by_name, by_address = {}, {}
    for d in definitions:
        by_name.setdefault(d.name, d)
        by_address.setdefault(address(d.name), d)
    names = sorted(by_name, key=lambda n: (-len(n), by_name[n].index))

    for d in definitions:
        for s in d.sentences:
            # 링크를 먼저 찾고, 말만 남긴 글로 바꾼다.
            out, pos, last = [], 0, 0
            for m in LINK.finditer(s.raw):
                before = s.raw[last:m.start()]
                out.append(before)
                pos += len(before)
                word = m.group(1)
                target = by_address.get(m.group(2))
                s.spans.append((pos, pos + len(word), "link" if target else "broken", target, m.group(0)))
                out.append(word)
                pos += len(word)
                last = m.end()
            out.append(s.raw[last:])
            s.plain = "".join(out)

            # 링크 밖의 글에서 정의 이름이 글자 그대로 쓰인 자리를 찾는다.
            taken = [False] * len(s.plain)
            for a, b, _, _, _ in s.spans:
                taken[a:b] = [True] * (b - a)
            for name in names:
                start = s.plain.find(name)
                while start != -1:
                    end = start + len(name)
                    if any(taken[start:end]):
                        start = s.plain.find(name, start + 1)
                        continue
                    taken[start:end] = [True] * (end - start)
                    s.spans.append((start, end, "literal", by_name[name], None))
                    start = s.plain.find(name, end)
            s.spans.sort(key=lambda x: x[0])


class Result:
    pass


def analyse(definitions, need_kiwi=True):
    find_uses(definitions)
    r = Result()
    r.definitions = definitions
    r.sentences = [s for d in definitions for s in d.sentences]

    # 정의 이어짐: 쓴 정의에서 쓰인 정의로. 같은 방향은 하나로, 자기 정의 이름은 뺀다.
    r.out = {d.index: [] for d in definitions}
    r.into = {d.index: [] for d in definitions}
    r.missing = {d.index: [] for d in definitions}
    r.broken = []
    for d in definitions:
        for s in d.sentences:
            for a, b, kind, target, full in s.spans:
                if kind == "broken":
                    r.broken.append((s, full))
                    continue
                if target.name == d.name:
                    continue
                if target not in r.out[d.index]:
                    r.out[d.index].append(target)
                    r.into[target.index].append(d)
                if kind == "literal" and target not in r.missing[d.index]:
                    r.missing[d.index].append(target)
    r.edges = sum(len(v) for v in r.out.values())

    rest = [d for d in definitions if d.parent is not None]   # 최상위 정의는 제외
    r.unused = [d for d in rest if not r.into[d.index]]
    r.not_by_parent = [d for d in rest if r.into[d.index] and d.parent not in r.into[d.index]]
    r.few = [d for d in rest if len(r.out[d.index]) <= 1]

    r.end_words, r.end_places, r.latin, r.unlisted = {}, {}, [], []
    r.marks = {}   # 정의 문장 → [(시작, 끝, 종류)]
    if not need_kiwi:
        return r

    try:
        from kiwipiepy import Kiwi
    except ImportError:
        sys.exit("kiwipiepy가 없습니다. `pip install kiwipiepy` 명령으로 설치합니다.")
    kiwi = Kiwi()
    words = read_words(os.path.join(os.path.dirname(os.path.abspath(__file__)), WORDS))

    # 끝 낱말: 낱말이 둘 이상이고 다른 정의 이름으로 끝나지 않는 정의 이름의 마지막 명사
    names = []
    for d in definitions:
        if d.name not in names:
            names.append(d.name)
    for name in names:
        if len(name.split()) < 2:
            continue
        if any(o != name and name.endswith(o) for o in names):
            continue
        nouns = [t.form for t in kiwi.tokenize(name) if t.tag in NOUN]
        if nouns:
            r.end_words.setdefault(nouns[-1], []).append(name)

    seen_latin, unlisted = set(), set()
    for s in r.sentences:
        used = [(a, b) for a, b, _, _, _ in s.used()]
        for t in kiwi.tokenize(s.plain):
            a, b = t.start, t.start + t.len
            if any(a < y and x < b for x, y in used):
                continue
            s.tokens.append((a, b, t.form, t.tag))
            if t.tag in NOUN and t.form in r.end_words:
                r.end_places.setdefault(t.form, []).append(s)
                r.marks.setdefault(s, []).append((a, b, "end"))
            elif t.tag == "SL":
                if t.form not in seen_latin:
                    seen_latin.add(t.form)
                    r.latin.append((t.form, s))
                r.marks.setdefault(s, []).append((a, b, "latin"))
            elif t.tag in NOUN and len(t.form) >= 2 and t.form not in words:
                unlisted.add(t.form)
    r.unlisted = sorted(unlisted - set(r.end_places))
    return r


# ---------------------------------------------------------------- 점검 제안 글

def names_of(definitions):
    return ", ".join(d.name for d in definitions)


def report(r):
    lines = ["정의 %d, 정의 문장 %d, 이어짐 %d" % (len(r.definitions), len(r.sentences), r.edges), ""]

    lines.append("1. %s %d" % (TITLES[1], len(r.unused)))
    lines += ["  " + d.name for d in r.unused]

    lines.append("2. %s %d" % (TITLES[2], sum(len(v) for v in r.end_places.values())))
    order = list(r.end_words)
    for word in sorted(r.end_places, key=lambda w: (-len(r.end_places[w]), order.index(w))):
        lines.append("  %s %d ← %s" % (word, len(r.end_places[word]), ", ".join(r.end_words[word])))
        lines += ["    " + s.place() for s in r.end_places[word]]

    lines.append("3. %s %d" % (TITLES[3], len(r.not_by_parent)))
    for d in r.not_by_parent:
        lines.append("  %s (바로 위: %s, 쓰는 정의: %s)" % (d.name, d.parent.name, names_of(r.into[d.index])))

    lines.append("4. %s %d" % (TITLES[4], len(r.few)))
    for d in r.few:
        lines.append("  %s → %s" % (d.name, names_of(r.out[d.index]) or "없음"))

    lines.append("5. %s %d" % (TITLES[5], len(r.latin)))
    lines += ["  %s\t%s" % (word, s.place()) for word, s in r.latin]

    lines.append(("6. %s %d: %s" % (TITLES[6], len(r.unlisted), ", ".join(r.unlisted))).rstrip())

    lines.append("7. %s %d" % (TITLES[7], len(r.broken)))
    lines += ["  %s %d: %s" % (s.owner.name, s.number, full) for s, full in r.broken]

    found = [d for d in r.definitions if r.missing[d.index]]
    lines.append("8. %s %d" % (TITLES[8], sum(len(r.missing[d.index]) for d in found)))
    lines += ["  %s: %s" % (d.name, names_of(r.missing[d.index])) for d in found]
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------- 링크 붙임 옵션

def linked(r):
    blocks = []
    for d in r.definitions:
        lines = ["#" * d.level + " " + d.name]
        for i, s in enumerate(d.sentences):
            lines += [line for at, line in d.kept if at == i]
            out, last = [], 0
            for a, b, kind, target, _ in s.spans:
                out.append(s.plain[last:a])
                word = s.plain[a:b]
                if kind == "broken" or target.name == d.name:
                    out.append(word)
                else:
                    out.append("[%s](#%s)" % (word, address(target.name)))
                last = b
            out.append(s.plain[last:])
            lines.append("- " + "".join(out))
        lines += [line for at, line in d.kept if at >= len(d.sentences)]
        blocks.append("\n".join(lines))
    return "\n\n".join(blocks) + "\n"


# ---------------------------------------------------------------- 그림 옵션

def dot_source(r):
    def q(text):
        return '"' + text.replace("\\", "\\\\").replace('"', '\\"') + '"'

    lines = ["digraph 정의 {", "  rankdir=LR;", '  bgcolor="transparent";',
             '  node [shape=box, fontname="sans-serif"];']
    for d in r.definitions:
        extra = ', color="red", penwidth=3' if d in r.unused else ""
        lines.append("  n%d [label=%s%s];" % (d.index, q(d.name), extra))
    for d in r.definitions:
        for target in r.out[d.index]:
            lines.append("  n%d -> n%d;" % (d.index, target.index))
    lines.append("}")
    return "\n".join(lines) + "\n"


def svg(r):
    try:
        done = subprocess.run(["dot", "-Tsvg"], input=dot_source(r).encode("utf-8"),
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    except FileNotFoundError:
        sys.exit("Graphviz의 dot 명령이 없습니다. 그림 옵션과 화면 옵션에는 dot 명령이 필요합니다.")
    if done.returncode != 0:
        sys.exit("dot 명령이 그림을 만들지 못했습니다.\n" + done.stderr.decode("utf-8", "replace"))
    out = done.stdout.decode("utf-8")
    # 검은 선과 글자는 그림을 넣은 화면의 글자 색을 따른다.
    out = out.replace('stroke="black"', 'stroke="currentColor"').replace('fill="black"', 'fill="currentColor"')
    return out.replace("<text ", '<text fill="currentColor" ')


# ---------------------------------------------------------------- 화면 옵션

def page(r, picture):
    e = html.escape

    def sentence(s):
        parts = [(a, b, "use", target) for a, b, _, target, _ in s.used()]
        parts += [(a, b, kind, None) for a, b, kind in r.marks.get(s, [])]
        out, last = [], 0
        for a, b, kind, target in sorted(parts, key=lambda x: x[0]):
            out.append(e(s.plain[last:a]))
            word = e(s.plain[a:b])
            if kind == "use":
                out.append('<a href="#%s">%s</a>' % (e(address(target.name), quote=True), word))
            else:
                out.append('<mark class="%s">%s</mark>' % (kind, word))
            last = b
        out.append(e(s.plain[last:]))
        return "".join(out)

    def tree(d):
        children = [c for c in r.definitions if c.parent is d]
        out = ['<div class="definition" id="%s">' % e(address(d.name), quote=True),
               "<h%d>%s</h%d>" % (min(d.level + 2, 6), e(d.name), min(d.level + 2, 6))]
        if d.sentences:
            out.append("<ul>")
            out += ["<li>%s</li>" % sentence(s) for s in d.sentences]
            out.append("</ul>")
        out += [tree(c) for c in children]
        out.append("</div>")
        return "\n".join(out)

    at = picture.find("<svg")
    picture = picture[at:] if at != -1 else picture
    return "\n".join([
        "<!DOCTYPE html>",
        '<html lang="ko">',
        "<head>",
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<meta name="claude:search" content="정의 트리 말 검증. 정의 이름 쓰임 점검 도구가 찾은 제안, 정의가 이어진 모습, 정의 트리.">',
        "<title>정의 트리 말 검증</title>",
        '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2.0.6/css/pico.min.css">',
        "<style>",
        ".definition .definition { margin-left: 1.5rem; }",
        ".picture { overflow-x: auto; }",
        "mark.end { background: #ffd43b; color: #000; }",
        "mark.latin { background: #a5d8ff; color: #000; }",
        "</style>",
        "</head>",
        "<body>",
        '<main class="container-fluid">',
        "<section>",
        "<h1>정의 트리 말 검증</h1>",
        "<pre>%s</pre>" % e(report(r)),
        "</section>",
        "<section>",
        "<h2>정의가 이어진 모습</h2>",
        '<div class="picture">%s</div>' % picture.strip(),
        "</section>",
        "<section>",
        "<h2>정의 트리</h2>",
        "\n".join(tree(d) for d in r.definitions if d.parent is None),
        "</section>",
        "</main>",
        "</body>",
        "</html>",
    ]) + "\n"


def file_list(files):
    """정의 파일 목록. 입력이 정의 모양 디렉토리일 때만 낸다."""
    if files is None:
        return ""
    return "\n".join(["", "정의가 든 파일 %d" % len(files)] + ["  %s → %s" % f for f in files]) + "\n"


# ---------------------------------------------------------------- 실행

def arguments(argv):
    path, graph, flags, i = None, None, set(), 0
    while i < len(argv):
        a = argv[i]
        if a == "--graph":
            if i + 1 >= len(argv):
                sys.exit("--graph 뒤에 그림 파일의 경로가 없습니다.\n" + USAGE)
            graph = argv[i + 1]
            i += 1
        elif a in ("--html", "--link"):
            flags.add(a)
        elif a.startswith("--"):
            sys.exit("모르는 옵션입니다: %s\n%s" % (a, USAGE))
        elif path is None:
            path = a
        i += 1
    if path is None:
        sys.exit(USAGE)
    return path, graph, flags


def main(argv):
    path, graph, flags = arguments(argv)
    files = None   # 입력이 정의 모양 디렉토리일 때 정의마다 든 파일
    try:
        if os.path.isdir(path):
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            import 여러_파일_정의_트리 as many
            try:
                # 합친 파일이 디렉토리 옆에 놓인다고 보고 다른 파일로 가는 링크를 맞춘다.
                text, joined, notes = many.join(path, os.path.dirname(os.path.abspath(path)))
            except many.Stop as stop:
                sys.exit(str(stop))
            for note in notes:
                print(note, file=sys.stderr)
            files = [(d.name, d.path) for d in joined]
        else:
            with open(path, encoding="utf-8") as f:
                text = f.read()
    except OSError as error:
        sys.exit("정의 트리 파일을 읽지 못했습니다: %s" % error)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    definitions = parse(text)

    if "--link" in flags:   # 다른 옵션은 따르지 않는다.
        sys.stdout.write(linked(analyse(definitions, need_kiwi=False)))
        return
    r = analyse(definitions)
    picture = svg(r) if graph is not None or "--html" in flags else None
    if graph is not None:
        with open(graph, "w", encoding="utf-8") as f:
            f.write(picture)
    sys.stdout.write(page(r, picture) if "--html" in flags else report(r) + file_list(files))


if __name__ == "__main__":
    main(sys.argv[1:])
