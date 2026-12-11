#!/usr/bin/env python3
"""정리노트가 자기 틀(항목, 정의, 줄)에 맞는지 기계로 센다.  쓰는 법: 노트보기.py 노트.md [--온톨로지]
--온톨로지: 위 정의에 아래 이름이 나오는지 대신, 정의 끝의 유가 위 항목인지, 자기 이름을 쓰는지, 종류를 늘어놓는지 본다."""
import re, sys, collections
온톨로지 = "--온톨로지" in sys.argv
t = open([a for a in sys.argv[1:] if not a.startswith("--")][0]).read().split("\n")
# 위 항목의 유가 이름과 다른 말로 쓰이는 곳 (예: 문답 → 말, 노먼의 일곱 원칙 → 원칙)
묶음 = {"문답": ["말"], "노먼의 일곱 원칙": ["원칙"], "역할": ["역할"], "기준": ["기준"], "문답 빌더": ["문답 빌더"]}
items, stack = [], []
for i, l in enumerate(t):
    m = re.match(r"(#+) (.+)$", l)
    if not m: continue
    lv, name = len(m.group(1)), m.group(2)
    d = t[i+1] if i+1 < len(t) else ""
    lines, j = [], i+2
    while j < len(t) and not t[j].startswith("#"):
        if t[j].strip(): lines.append(t[j])
        j += 1
    while stack and stack[-1][0] >= lv: stack.pop()
    items.append(dict(lv=lv, name=name, d=d, lines=lines, par=stack[-1][1] if stack else None))
    stack.append((lv, name))
P = {x["name"]: x for x in items}
문제 = []
for x in items:
    n = x["name"]
    if len(n.split()) > 3: 문제.append(f"이름이 세 낱말을 넘음: {n}")
    if len(x["lines"]) > 7: 문제.append(f"줄이 일곱을 넘음: {n} ({len(x['lines'])})")
    if not x["d"].strip() or x["d"].startswith(("-", "#")): 문제.append(f"정의 없음: {n}")
    elif len(re.findall(r"다\.(\s|$)", x["d"])) != 1: 문제.append(f"정의가 한 문장이 아님: {n}")
    if (x["lv"] == 1 if 온톨로지 else x["lv"] <= 2) and not re.search(r"(려고|도록|위해|기 때문|게 되어|이르려는|곳이다|므로)", x["d"]): 문제.append(f"왜가 안 보임(맨 위와 그 아래): {n}")
    for l in x["lines"]:
        if not l.startswith("- "): 문제.append(f"항목에 그 밖의 글: {n}: {l[:40]}")
        elif not l.startswith("- [") and x["par"] != "기준": 문제.append(f"원칙 없음: {n}: {l[:40]}")
        elif len(re.findall(r"다\.(\s|$)", l)) > 2: 문제.append(f"줄이 세 문장 이상: {n}: {l[:40]}")
    if x["par"] and not 온톨로지:
        pd = P[x["par"]]["d"]; stem = n[:-1] if len(n) > 2 else n
        if n not in pd and stem not in pd: 문제.append(f"위 정의에 이름 없음: {x['par']} → {n}")
    if 온톨로지:
        d = x["d"]; 끝 = d[-40:]
        if x["par"]:
            par = x["par"]; 낱 = [w for w in par.split() if len(w) >= 2] + [par]
            if x["par"] in 묶음: 낱 += 묶음[x["par"]]
            if not any(w in 끝 for w in 낱): 문제.append(f"정의 끝에 유(위 항목)가 안 보임: {par} → {n}: …{끝[-25:]}")
        if re.search(r"(?<![가-힣])" + re.escape(n) + r"(?!자|\s빌더)", d): 문제.append(f"정의에 자기 이름: {n}")
        아래 = [y["name"] for y in items if y["par"] == n]
        if sum(1 for c in 아래 if c in d) >= 2 and re.search(r"(가|이) 있다|이다\.$", d) and re.search(r"(가|이) 있", d): 문제.append(f"정의에 종류를 늘어놓음: {n}")
c = collections.Counter(re.findall(r"^- \[([^\]]+)\]", "\n".join(t), re.M))
print(f"항목 {len(items)}, 줄 {sum(len(x['lines']) for x in items)}, 글자 {len(chr(10).join(t))}, 가장 긴 정의 {max(len(x['d']) for x in items)}자")
print("원칙:", ", ".join(f"{k} {v}" for k, v in c.most_common()))
print("\n".join(문제) if 문제 else "걸린 것 없음")
