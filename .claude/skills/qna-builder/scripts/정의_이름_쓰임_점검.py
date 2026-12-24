#!/usr/bin/env python3
"""정의 트리를 읽고 고칠 자리로 보이는 곳을 제안한다. 제안일 뿐이며 받아들일지는 읽는 쪽이 정한다.

    python3 정의_이름_쓰임_점검.py ../노트.md [--graph 그림.svg] [--html] [--link]

정의 이름이 글자 그대로 쓰인 자리와 [말](#정의-이름) 링크를 이어진 것으로 본다. 낱말은 Kiwi로 가르고, 그림은 Graphviz로 그린다.
--link는 다른 정의의 정의 이름이 쓰인 자리마다 링크를 붙인 정의 트리를 낸다.
흔한 낱말인지는 국립국어원 한국어 학습용 어휘 목록(2003, 5,965개)에서 찾는다.
"""
import html as H, os, re, subprocess, sys

from kiwipiepy import Kiwi

graph_out = sys.argv[sys.argv.index("--graph") + 1] if "--graph" in sys.argv else None
note = [a for a in sys.argv[1:] if not a.startswith("--") and a != graph_out][0]
here = os.path.dirname(os.path.abspath(__file__))
basic = {re.sub(r"\d+$", "", l.split("\t")[1].strip())
         for l in open(os.path.join(here, "한국어_학습용_어휘_목록.txt"), encoding="utf-8").read().split("\n")[1:] if "\t" in l}
kiwi = Kiwi()
NOUN = {"NNG", "NNP", "XR"}

defs, stack = [], []
for line in open(note, encoding="utf-8"):
    line = line.strip()
    h = re.match(r"^(#{1,6})\s+(.+)$", line)
    if h:
        d = {"id": len(defs), "name": h.group(2).strip(), "depth": len(h.group(1)), "sents": [], "kids": [], "parent": None, "marks": []}
        while stack and stack[-1]["depth"] >= d["depth"]: stack.pop()
        if stack: stack[-1]["kids"].append(d); d["parent"] = stack[-1]
        stack.append(d); defs.append(d)
    elif defs and re.match(r"^[-*]\s+", line):
        defs[-1]["sents"].append(re.sub(r"^[-*]\s+", "", line))

by_name = {d["name"]: d for d in defs}
names = sorted(by_name, key=len, reverse=True)
by_slug = {n.replace(" ", "-"): d for n, d in by_name.items()}
LINK = re.compile(r"\[([^\]]+)\]\(#([^)]+)\)")
dead = []

# 정의 이름의 끝 낱말. 다른 정의 이름으로 끝나는 이름과 낱말 하나인 이름은 뺀다.
tails = {}
for n in names:
    toks = [t for t in kiwi.tokenize(n) if t.tag in NOUN]
    if len(n.split()) > 1 and toks and not any(n != m and n.endswith(m) for m in names):
        tails.setdefault(toks[-1].form, []).append(n)

edges, bare, foreign, rare, nolink = set(), {}, {}, {}, {}
for d in defs:
    for k, s in enumerate(d["sents"], 1):
        spans, m = [], LINK.search(s)
        while m:                       # [말](#정의-이름) 링크를 말만 남기고 이어짐으로 적는다
            to = by_slug.get(m.group(2))
            if to is None: dead.append(f'{d["name"]} {k}: {m.group(0)}')
            else:
                spans.append((m.start(), m.start() + len(m.group(1)), "term", to["id"]))
                if to is not d: edges.add((d["id"], to["id"]))
            s = s[:m.start()] + m.group(1) + s[m.end():]
            m = LINK.search(s)
        d["sents"][k - 1] = s
        rest = s
        for x, y, _, _ in spans: rest = rest[:x] + " " * (y - x) + rest[y:]
        for n in names:
            i = rest.find(n)
            while i >= 0:
                spans.append((i, i + len(n), "term", by_name[n]["id"]))
                if n != d["name"]:
                    edges.add((d["id"], by_name[n]["id"]))
                    if n not in nolink.setdefault(d["name"], []): nolink[d["name"]].append(n)   # 링크 없이 글자로만 쓰인 정의 이름
                rest = rest[:i] + " " * len(n) + rest[i + len(n):]
                i = rest.find(n)
        at = f'{d["name"]} {k}: {s}'
        for t in kiwi.tokenize(s):
            if any(x < t.start + t.len and t.start < y for x, y, _, _ in spans): continue
            kind = None
            if t.tag == "SL": foreign.setdefault(t.form, []).append(at); kind = "word"
            elif t.tag in NOUN and t.form in tails: bare.setdefault(t.form, []).append(at); kind = "bare"
            elif t.tag in NOUN and len(t.form) > 1 and t.form not in basic: rare.setdefault(t.form, []).append(at)
            if kind: spans.append((t.start, t.start + t.len, kind, None))
        d["marks"].append(sorted(spans))

ins = lambda d: [a for a, b in edges if b == d["id"]]
outs = lambda d: [b for a, b in edges if a == d["id"]]
unused = [d for d in defs[1:] if not ins(d)]
orphan = [d for d in defs[1:] if ins(d) and (d["parent"]["id"], d["id"]) not in edges]
thin = [d for d in defs[1:] if len(outs(d)) <= 1]

def report():
    o = [f'정의 {len(defs)}, 정의 문장 {sum(len(d["sents"]) for d in defs)}, 이어짐 {len(edges)}', ""]
    o.append(f"1. 어느 정의 문장에도 이름 그대로 쓰이지 않은 정의 이름 {len(unused)}")
    o += [f'  {d["name"]}' for d in unused]
    o.append(f"2. 정의 이름의 끝 낱말만 쓰인 자리 {sum(len(v) for v in bare.values())}")
    for w, v in sorted(bare.items(), key=lambda x: -len(x[1])):
        o.append(f'  {w} {len(v)} ← {", ".join(tails[w])}')
        o += [f"    {a}" for a in v]
    o.append(f"3. 바로 위 정의의 정의 문장에 이름 그대로 쓰이지 않은 정의 이름 {len(orphan)}")
    o += [f'  {d["name"]} (바로 위: {d["parent"]["name"]}, 쓰는 정의: {", ".join(defs[i]["name"] for i in ins(d))})' for d in orphan]
    o.append(f"4. 다른 정의 이름을 하나 이하로 쓰는 정의 {len(thin)}")
    o += [f'  {d["name"]} → {", ".join(defs[i]["name"] for i in outs(d)) or "없음"}' for d in thin]
    o.append(f"5. 한글이 아닌 글자로 쓴 말 {len(foreign)}")
    o += [f"  {w}\t{v[0]}" for w, v in foreign.items()]
    o.append(f'6. 학습용 어휘 목록에 없는 명사 {len(rare)}: {", ".join(sorted(rare))}')
    o.append(f"7. 가리키는 정의가 없는 링크 {len(dead)}")
    o += [f"  {x}" for x in dead]
    o.append(f"8. 링크가 빠진 정의 이름 {sum(len(v) for v in nolink.values())}")
    o += [f'  {k}: {", ".join(v)}' for k, v in nolink.items()]
    return "\n".join(o) + "\n"

def draw():
    dot = 'digraph { rankdir=LR; bgcolor=transparent; node [shape=box, fontname="sans-serif", fontsize=12, margin="0.3,0.08"]; edge [arrowsize=0.7];\n'
    for d in defs:
        dot += f'n{d["id"]} [label="{d["name"]}"{", color=red, penwidth=2" if d in unused else ""}];\n'
    dot += "".join(f"n{a} -> n{b};\n" for a, b in sorted(edges)) + "}"
    svg = subprocess.run(["dot", "-Tsvg"], input=dot, capture_output=True, text=True, check=True).stdout
    return svg[svg.index("<svg"):].replace('"black"', '"currentColor"')

def sent(s, spans):
    out, i = "", 0
    for a, b, kind, to in spans:
        if a < i: continue
        out += H.escape(s[i:a])
        out += f'<a href="#d{to}">{H.escape(s[a:b])}</a>' if kind == "term" else f"<mark>{H.escape(s[a:b])}</mark>"
        i = b
    return out + H.escape(s[i:])
def one(d):
    return (f'<li><strong id="d{d["id"]}">{H.escape(d["name"])}</strong><ul>'
            + "".join(f"<li>{sent(s, m)}</li>" for s, m in zip(d["sents"], d["marks"]))
            + "".join(one(k) for k in d["kids"]) + "</ul></li>")

def linked(href):
    def line(d, t, spans):
        out, i = "", 0
        for x, y, kind, to in spans:
            if x < i or kind != "term" or to == d["id"]: continue
            out += t[i:x] + f"[{t[x:y]}]({href(defs[to])})"; i = y
        return out + t[i:]
    return [(d, [line(d, t, m) for t, m in zip(d["sents"], d["marks"])]) for d in defs]

if "--link" in sys.argv:
    for d, lines in linked(lambda t: "#" + t["name"].replace(" ", "-")):
        print("#" * d["depth"] + " " + d["name"]); print("\n".join("- " + l for l in lines)); print()
    sys.exit()
if graph_out: open(graph_out, "w", encoding="utf-8").write(draw())
if "--html" not in sys.argv:
    sys.stdout.write(report()); sys.exit()
print(f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>정의 트리 말 검증</title>
<meta name="claude:search" content="정의 트리에서 고칠 자리로 보이는 곳을 제안한 결과. 이름 그대로 쓰이지 않은 정의 이름, 정의 이름의 끝 낱말만 쓰인 자리, 바로 위 정의가 쓰지 않는 정의 이름, 이어짐이 적은 정의, 한글이 아닌 말을 목록으로 보여 주고, 정의가 이어진 그림과 표시를 붙인 정의 트리 글을 함께 보여 준다. 명령줄 도구의 출력을 옮긴 보기 전용 화면이다.">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2.0.6/css/pico.min.css">
</head>
<body>
<main class="container">
<h1>정의 트리 말 검증</h1>
<pre>{H.escape(report())}</pre>
<h2>정의가 이어진 모습</h2>
<div style="overflow-x:auto">{draw()}</div>
<h2>정의 트리</h2>
<ul>{"".join(one(d) for d in defs if d["parent"] is None)}</ul>
</main>
</body>
</html>""")
