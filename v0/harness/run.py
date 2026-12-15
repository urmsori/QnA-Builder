#!/usr/bin/env python3
"""v0 harness.

두 가지를 한다.
  prompt  정리노트의 빌더 역할로 산출물 "프롬프트"를 만든다.
  run     만든 프롬프트로 시나리오 문답을 돌리고, 끝나면 채점한다.

하네스가 정하는 것은 되도록 없게 한다.
- 노트의 역할마다 AI 하나가 맡는다. 들어온 말은 진행자가 받아 진행 섹션에 적은 역할에게 건넨다.
- 역할 AI가 받는 것: 생성된 프롬프트, 그리고 노트의 용어로 이름 붙인 정의 트리, 남은 일, 기록, 자료, 산출물, 문답, 들어온 말.
- 역할 출력은 노트의 출력 포맷대로 읽는다. 포맷을 어긴 출력은 고쳐 주지 않고 편집_오류.md에 남긴다.
- 프롬프트는 노트의 산출물 정의대로, 역할을 맡는 AI마다 하나씩 만든다 (vX.Y.Z/프롬프트/AI이름.md).
- 답변자 AI도 생성된 답변자 프롬프트를 쓰고, 그 사람의 사정은 시나리오에서 받는다. 빌더는 정의 트리만 받는다.
- 하네스 쪽에 고정된 글은 harness/요청/ 의 두 파일뿐이다.
  빌더.md   프롬프트를 만들 때 빌더에게 주는 요청
  채점.md   채점 요청 (테스트 장치)
"""
import argparse, os, re, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
WORKDIR = tempfile.mkdtemp(prefix="harness_")
GRADER_MODEL = os.environ.get("GRADER_MODEL")

# 노트의 출력 포맷에 정의된 섹션 이름. 하네스는 이 이름으로만 읽는다.
SEC_PROGRESS, SEC_TREE, SEC_REMAINING, SEC_LOG, SEC_NEXT = "진행", "정의 트리 수정", "남은 일 수정", "기록 추가", "다음 말"
OUTPUT_SECTIONS = [SEC_PROGRESS, SEC_TREE, SEC_REMAINING, SEC_LOG, SEC_NEXT]


def call(prompt, model=None, timeout=900, retries=8, thinking=True, system=None):
    """system을 주면 claude 기본 시스템 프롬프트 대신 그 글을 시스템 프롬프트로 쓴다."""
    env = os.environ.copy()
    extra = []
    if system is not None:
        fd, path = tempfile.mkstemp(suffix=".md", dir=WORKDIR)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(system)
        extra = ["--system-prompt-file", path]
    if not thinking:
        env["CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS"] = "1"
        env["CLAUDE_CODE_EXTRA_BODY"] = '{"thinking":{"type":"disabled"}}'
    for n in range(retries):
        try:
            r = subprocess.run(["claude", "-p", "--tools", "", "--strict-mcp-config"] + extra + (["--model", model] if model else []),
                               input=prompt, text=True, capture_output=True, timeout=timeout, cwd=WORKDIR, env=env)
            out = r.stdout.strip()
            if r.returncode == 0 and out:
                return out
            sys.stderr.write(f"[harness] retry {n+1}: rc={r.returncode} {r.stderr[:200]} {r.stdout[:200]}\n")
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"[harness] timeout {n+1}\n")
        time.sleep(min(30 * (n + 1), 180))
    raise RuntimeError("claude call failed")


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


def append(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "a", encoding="utf-8") as f:
        f.write(s)


def fill(template_name, **values):
    s = read(os.path.join(HERE, "요청", template_name))
    for k, v in values.items():
        s = s.replace("{{" + k + "}}", v)
    return s


def split_sections(text, names):
    found = {}
    heads = [(m.start(), m.end(), m.group(1).strip()) for m in re.finditer(r"^===\s*(.+?)\s*===\s*$", text, re.M)]
    for i, (_, e, name) in enumerate(heads):
        end = heads[i + 1][0] if i + 1 < len(heads) else len(text)
        found[name] = text[e:end].strip()
    return {k: found.get(k) for k in names}


# ---------- 정의 트리 편집 (노트의 "정의 트리 수정" 포맷) ----------

def parse_items(tree):
    items, cur = [], None
    for line in tree.splitlines():
        m = re.match(r"^(#+)\s+(.+?)\s*$", line)
        if m:
            if cur:
                items.append(cur)
            cur = [len(m.group(1)), m.group(2), [line]]
        elif cur:
            cur[2].append(line)
    if cur:
        items.append(cur)
    return [(d, n, "\n".join(l).strip()) for d, n, l in items]


def find_item(items, path):
    """노트의 path: 이름을 " > "로 이은 것. 끝부분만으로 하나로 가려지면 끝부분만 써도 된다."""
    want = [x.strip() for x in path.split(">")]
    paths, stack = [], []
    for d, n, _ in items:
        stack = [(dd, nn) for dd, nn in stack if dd < d] + [(d, n.strip())]
        paths.append([nn for _, nn in stack])
    hits = [i for i, p in enumerate(paths) if p[-len(want):] == want]
    return hits[0] if len(hits) == 1 else None


def subtree_end(items, i):
    j = i + 1
    while j < len(items) and items[j][0] > items[i][0]:
        j += 1
    return j


def apply_edits(tree, edits, errors, turn):
    edits = edits.strip()
    if edits == "(없음)":
        return tree
    items = parse_items(tree)
    parts = re.split(r"^(@\S+[^\n]*)$", edits, flags=re.M)
    if parts[0].strip():
        errors.append(f"[{turn}] 편집 밖의 글: {parts[0].strip()[:80]!r}")
    for k in range(1, len(parts), 2):
        head, body = parts[k].strip(), parts[k + 1].strip()
        m = re.match(r"@(\S+)\s*(.*)", head)
        op, path = m.group(1), m.group(2).strip()
        new = parse_items(body)
        if op == "삭제":
            i = find_item(items, path)
            if i is None or body:
                errors.append(f"[{turn}] {head}: 항목을 하나로 찾지 못함 또는 아래에 글이 있음"); continue
            del items[i:subtree_end(items, i)]
        elif op == "수정":
            i = find_item(items, path)
            if i is None or len(new) != 1:
                errors.append(f"[{turn}] {head}: 항목을 하나로 찾지 못함 또는 항목 하나가 아님"); continue
            items[i:i + 1] = new
        elif op == "추가":
            # 편집_포맷.md: <path>는 새 항목 자신의 path. 위 항목은 마지막 이름을 뺀 path.
            names = [x.strip() for x in path.split(">")]
            if not new:
                errors.append(f"[{turn}] {head}: 아래에 항목이 없음"); continue
            if new[0][1].strip() != names[-1]:
                errors.append(f"[{turn}] {head}: path 끝 이름과 항목 제목이 다름"); continue
            if not items:
                items = new; continue
            if len(names) < 2:
                errors.append(f"[{turn}] {head}: 위 항목이 없는 path"); continue
            i = find_item(items, " > ".join(names[:-1]))
            if i is None:
                errors.append(f"[{turn}] {head}: 위 항목을 하나로 찾지 못함"); continue
            if find_item(items, path) is not None:
                errors.append(f"[{turn}] {head}: 이미 있는 항목"); continue
            j = subtree_end(items, i)
            items[j:j] = new
        else:
            errors.append(f"[{turn}] {head}: 노트에 없는 편집"); continue
    return "\n\n".join(t for _, _, t in items)


# ---------- prompt ----------

def check_edit_format(note):
    want = [l for l in read(os.path.join(HERE, "편집_포맷.md")).splitlines() if l.startswith("- ")]
    missing = [l for l in want if l not in note]
    if missing:
        sys.exit("[harness] 노트의 정의 트리 수정 포맷이 하네스가 따르는 포맷(harness/편집_포맷.md)과 다르다. 하네스를 노트에 맞춘 뒤 돌릴 것:\n" + "\n".join(missing))


def cmd_prompt(a):
    check_edit_format(read(a.note))
    participants = "\n".join(f"- {x.strip()}" for x in a.participants.split(";"))
    raw = call(fill("빌더.md", 참여=participants, 노트=read(a.note)), model=a.model, timeout=1800)
    heads = [(m.start(), m.end(), m.group(1).strip()) for m in re.finditer(r"^===\s*(.+?)\s*===\s*$", raw, re.M)]
    made = []
    for i, (_, e, name) in enumerate(heads):
        body = raw[e:heads[i + 1][0] if i + 1 < len(heads) else len(raw)].strip()
        m = re.match(r"프롬프트\s*:\s*(.+)", name)
        if m:
            fname = m.group(1).strip()
            write(os.path.join(a.out, "프롬프트", fname + ".md"), re.sub(r"^```\w*\n|\n```$", "", body) + "\n")
            made.append(fname)
        elif name in ("되물음", "짐작"):
            append(os.path.join(a.out, "프롬프트_되물음_짐작.md"), f"## {name}\n{body}\n\n")
    if not made:
        write(os.path.join(a.out, "프롬프트_원문.md"), raw)
        sys.exit("[harness] 빌더 출력에 프롬프트 섹션이 없다. 프롬프트_원문.md를 볼 것")
    print(f"[harness] 프롬프트: {made}")


# ---------- assemble ----------
# 노트의 "프롬프트" 항목이 정한 다섯 부분을 노트에서 그대로 옮겨 프롬프트를 만든다.
# 무엇을 옮길지는 노트의 역할 항목에 있는 "출력 →", "프롬프트에 담는 항목 →" 줄에서 읽는다.

def note_items(note):
    lines = note.splitlines()
    heads = [(i, len(m.group(1)), m.group(2).strip()) for i, l in enumerate(lines) for m in [re.match(r"^(#+) (.+)$", l)] if m]
    items = []
    for k, (i, lv, name) in enumerate(heads):
        own_end = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
        sub_end = next((heads[j][0] for j in range(k + 1, len(heads)) if heads[j][1] <= lv), len(lines))
        parent = next((heads[j][2] for j in range(k - 1, -1, -1) if heads[j][1] < lv), None)
        items.append({"name": name, "level": lv, "start": i, "parent": parent,
                      "own": "\n".join(lines[i:own_end]).strip(), "sub": "\n".join(lines[i:sub_end]).strip(), "sub_end": sub_end})
    return items


def note_item(items, name):
    found = [x for x in items if x["name"] == name]
    if len(found) != 1:
        sys.exit(f"[harness] 노트에서 항목 {name!r}을 하나로 찾지 못함 ({len(found)}개)")
    return found[0]


def arrow_line(item, left):
    m = re.search(rf"^- {re.escape(left)} → (.+)$", item["own"], re.M)
    return m.group(1).strip() if m else None


def role_sections(items, role):
    """그 역할의 "출력 →" 줄에 적힌 섹션 이름들."""
    return re.findall(r'"([^"]+)"', arrow_line(note_item(items, role), "출력") or "")


def cmd_assemble(a):
    note = read(a.note)
    check_edit_format(note)
    items = note_items(note)
    roles = [x["name"] for x in items if x["parent"] == "역할"]
    notice = re.search(r'"(.+)"라고 적는다', note_item(items, "알림 문장")["own"]).group(1)
    first = re.search(r'"(.+)"라고 적고', note_item(items, "첫 문장")["own"]).group(1)
    asked = []
    for role in roles:
        it = note_item(items, role)
        secs = role_sections(items, role)
        out_children = [x for x in items if x["parent"] == "출력 포맷"]
        unknown = [x for x in secs if x not in [c["name"] for c in out_children]]
        if unknown:
            asked.append(f"{role}: 출력 줄의 섹션 {unknown}이 출력 포맷 아래에 없다")
        fmt = [note_item(items, "입력 포맷")["own"], note_item(items, "출력 포맷")["own"]] + [c["sub"] for c in out_children if c["name"] in secs]
        listed = arrow_line(it, "프롬프트에 담는 항목")
        if listed is None:
            asked.append(f"{role}: \"프롬프트에 담는 항목 →\" 줄이 없다"); listed = ""
        picks = []
        for name in [x.strip() for x in listed.split(",") if x.strip()]:
            only = name.endswith("(항목만)")
            x = note_item(items, name[:-5].strip() if only else name)
            picks.append((x["start"], x["start"] + 1 if only else x["sub_end"], x["own"] if only else x["sub"]))
        picks.sort()
        ref, covered = [], -1
        for st, en, text in picks:
            if st < covered:
                continue  # 이미 옮긴 항목의 아래 항목
            ref.append(text); covered = en
        others = "## 다른 역할\n" + "\n".join(f"- {r}: {note_item(items, r)['own'].splitlines()[1]}" for r in roles if r != role)
        parts = [first.replace("○○", role), it["sub"], "\n\n".join(fmt), notice, "\n\n".join(ref + [others])]
        write(os.path.join(a.out, "프롬프트", role + ".md"), "\n\n".join(parts) + "\n")
    write(os.path.join(a.out, "프롬프트_되물음_짐작.md"), "## 되물음\n" + ("\n".join("- " + x for x in asked) if asked else "없음") + "\n\n## 짐작\n없음\n")
    print(f"[harness] 프롬프트: {roles}, 되물음 {len(asked)}")


# ---------- run ----------
# 노트의 역할 정의를 따른다.
# - 역할마다 AI 하나, 프롬프트 하나 (--prompts 폴더의 "역할이름.md").
# - 들어온 말은 모두 진행자가 받아, 진행 섹션에 적은 역할 하나에게 건넨다.
# - 빌더는 정의 트리만 본다. 나머지 역할은 정리, 자료, 산출물, 문답을 본다. 답변자는 시나리오도 받는다.

def block(name, text):
    # 입력도 노트의 섹션 꼴("===이름===")로 준다
    return f"==={name}===\n{text if text and text.strip() else '(없음)'}"


def role_input(doc, materials, turns, incoming, window, extra=()):
    if window:
        turns = turns[-window:]
    return "\n\n".join([*extra,
                        block("정의 트리", doc["정의 트리"]), block("남은 일", doc["남은 일"]), block("기록", doc["기록"]),
                        block("자료", "\n\n".join(materials)), block("산출물", doc["산출물"]),
                        block("문답", "\n".join(turns)), block("들어온 말", incoming)]) + "\n"


def drop_unlisted(r, allowed, errors, turn, role):
    """노트의 출력 포맷: 그 역할의 "출력 →" 줄에 적힌 섹션만 받는다."""
    if allowed is None:
        return
    for k in r:
        if r[k] is not None and k not in allowed:
            errors.append(f"[{turn} {role}] 그 역할이 내지 않는 섹션을 버림: {k}")
            r[k] = None


def apply_output(doc, r, errors, turn, role, raw=""):
    # 노트의 출력 포맷: 역할마다 내는 섹션이 다르다. 하네스는 낸 섹션만 반영하고, 섹션이 하나도 없거나 섹션 밖에 글이 있으면 오류로 남긴다.
    if all(v is None for v in r.values()):
        errors.append(f"[{turn} {role}] 출력 포맷 섹션이 없음. 출력 앞부분: {raw[:300]!r}")
    elif raw.strip() and not raw.lstrip().startswith("==="):
        errors.append(f"[{turn} {role}] 섹션 밖의 글: {raw.strip()[:80]!r}")
    if r[SEC_TREE] is not None:
        doc["정의 트리"] = apply_edits(doc["정의 트리"], r[SEC_TREE], errors, f"{turn} {role}")
    if r[SEC_REMAINING] is not None and r[SEC_REMAINING] != "그대로":
        doc["남은 일"] = r[SEC_REMAINING]
    if r[SEC_LOG] and r[SEC_LOG] != "(없음)":
        doc["기록"] = (doc["기록"] + "\n" + r[SEC_LOG]).strip()


def routed_role(text, roles, lead):
    text = text or ""
    m = re.search("(" + "|".join(map(re.escape, roles)) + ")에게", text)
    if m:
        return m.group(1)
    found = [(text.find(x), x) for x in roles if x != lead and x in text]
    return min(found)[1] if found else None


def cmd_run(a):
    if a.repeat > 1:
        return run_many(a)
    out = a.out
    os.makedirs(out, exist_ok=True)
    start = time.time()
    prompts = {f[:-3]: read(os.path.join(a.prompts, f)) for f in sorted(os.listdir(a.prompts)) if f.endswith(".md")}
    roles = list(prompts)
    allowed = {}
    if a.note:
        nitems = note_items(read(a.note))
        allowed = {x: role_sections(nitems, x) for x in roles}
    for x in (a.lead, a.answerer, a.builder):
        if x not in prompts:
            sys.exit(f"[harness] {a.prompts}에 {x} 프롬프트가 없다")
    scenario = read(a.scenario)
    if a.reference_note:
        scenario += "\n\n[참고 노트]\n" + read(a.reference_note)
    first = re.search(r"## 답변자가 처음 하는 말\s*\n\"(.+?)\"", scenario).group(1)

    doc = {"정의 트리": read(a.init_tree) if a.init_tree else "", "남은 일": "", "기록": "", "산출물": ""}
    materials = [read(f) for f in a.init_material]
    turns, errors, log = [f"[1] {a.answerer}: {first}"], [], [f"## 1 {a.answerer}\n{first}\n\n"]
    incoming = f"{a.answerer}: {first}"
    turn, answers, calls, reason, pending = 1, 0, 0, "", ""
    max_calls = a.max_calls or 20 * a.max_answers
    think = not a.no_thinking

    while True:
        if calls >= max_calls:
            reason = f"최대 호출 수({max_calls})에 도달"; break
        raw = call(role_input(doc, materials, turns, incoming, a.window), model=a.model, thinking=think or a.lead_thinking, system=prompts[a.lead])
        r = split_sections(raw, OUTPUT_SECTIONS)
        calls += 1
        drop_unlisted(r, allowed.get(a.lead), errors, turn, a.lead)
        apply_output(doc, r, errors, turn, a.lead, raw)
        route = routed_role(r[SEC_PROGRESS], roles, a.lead)
        log.append(f"### {a.lead}: {(r[SEC_PROGRESS] or '').strip()}\n\n")
        if route is None and "멈춤" in (r[SEC_PROGRESS] or ""):
            reason = f"{a.lead}가 멈춤"; break
        if route is None:
            # 노트의 진행 항목: 건넬 수 없으면 그 까닭이 들어온 말로 돌아온다
            errors.append(f"[{turn}] {a.lead}가 건넬 역할을 적지 않음: {r[SEC_PROGRESS]!r}")
            incoming = "건넬 수 없음: 진행에 건넬 역할이 없음"; continue

        if route == a.answerer:
            if answers >= a.max_answers:
                reason = f"최대 답변 수({a.max_answers})에 도달"; break
            # 노트의 출력 포맷: 답변자에게는 다음 말을 그대로 건넨다
            if not pending:
                errors.append(f"[{turn}] {a.lead}가 {a.answerer}에게 건넸지만 건넬 다음 말이 없음")
                incoming = f"건넬 수 없음: {a.answerer}에게 건넬 다음 말이 없음"; continue
            said_to, pending = pending, ""
            ans = call(role_input(doc, materials, turns, said_to, a.window, extra=[block("시나리오", scenario)]),
                       model=a.answerer_model, thinking=think, system=prompts[a.answerer])
            calls += 1; answers += 1; turn += 1
            turns.append(f"[{turn}] {a.answerer}: {ans}")
            log.append(f"## {turn} {a.answerer}\n{ans}\n\n")
            incoming = f"{a.answerer}: {ans}"
            for m in re.finditer(r"```\w*\n(.+?)\n```", ans, re.S):
                materials.append(m.group(1))
        elif route == a.builder:
            made = call(block("정의 트리", doc["정의 트리"]) + "\n", model=a.builder_model, system=prompts[a.builder])
            calls += 1; turn += 1
            doc["산출물"] = made
            log.append(f"## {turn} {a.builder}\n{made}\n\n")
            incoming = f"{a.builder}: {made}"
        else:
            raw = call(role_input(doc, materials, turns, incoming, a.window), model=a.model, thinking=think, system=prompts[route])
            r2 = split_sections(raw, OUTPUT_SECTIONS)
            calls += 1; turn += 1
            drop_unlisted(r2, allowed.get(route), errors, turn, route)
            apply_output(doc, r2, errors, turn, route, raw)
            said = (r2[SEC_NEXT] or "").strip()
            log.append(f"## {turn} {route}\n### 진행\n{r2[SEC_PROGRESS] or ''}\n### 정의 트리 수정\n{r2[SEC_TREE] or ''}\n### 다음 말\n{said}\n\n")
            if said:
                turns.append(f"[{turn}] {route}: {said}")
                pending = f"{route}: {said}"
            incoming = f"{route}:\n{raw.strip()}"  # 그 역할이 낸 출력 전체가 진행자에게 들어온 말이 된다

    write(os.path.join(out, "문답.md"), "".join(log))
    for k, fname in [("정의 트리", "정의트리"), ("남은 일", "남은일"), ("기록", "기록"), ("산출물", "산출물")]:
        if doc[k]:
            write(os.path.join(out, fname + ".md"), doc[k] + "\n")
    write(os.path.join(out, "종료.md"), f"종료 이유: {reason}\n답변 수: {answers}\n호출 수: {calls}\n문답 시간: {time.time()-start:.0f}초\n")
    if errors:
        write(os.path.join(out, "편집_오류.md"), "\n".join("- " + x for x in errors) + "\n")
    if a.no_grade:
        return

    note = f"## 정의 트리\n{doc['정의 트리']}\n\n## 남은 일\n{doc['남은 일']}\n\n## 기록\n{doc['기록']}"
    c = split_sections(call(fill("채점.md", 시나리오=scenario, 문답="\n".join(turns), 정리=note), model=GRADER_MODEL),
                       ["숨은 사정", "바른 수", "나온 수", "지어낸 것", "지어낸 수", "여러 개 물음", "다시 물음", "어려운 말", "정리 크기", "관찰"])
    c = {k: v or "" for k, v in c.items()}
    write(os.path.join(out, "결과.md"), f"""# 결과

- 프롬프트: {a.prompts}
- 모델: 역할 {a.model}{" (추론 끔)" if a.no_thinking else ""}, 답변자 {a.answerer_model}, 빌더 {a.builder_model}, 채점 {GRADER_MODEL or "기본"}
- 시나리오: {a.scenario}
- 종료 이유: {reason}
- 답변 수: {answers}
- 호출 수: {calls}
- 걸린 시간: {time.time()-start:.0f}초
- 문답에서 나온 숨은 사정: {c['나온 수']}
- 정리에 바르게 들어간 숨은 사정: {c['바른 수']}
- 지어낸 것: {c['지어낸 수']}
- 한 번에 여러 개 물음: {c['여러 개 물음']}
- 이미 답한 것을 다시 물음: {c['다시 물음']}
- 낱말 뜻을 되물음: {c['어려운 말']}
- 정리 크기: {c['정리 크기']}
- 편집 오류: {len(errors)}

## 숨은 사정
{c['숨은 사정']}

## 지어낸 것
{c['지어낸 것']}

## 관찰
{c['관찰']}
""")


RESULT_KEYS = [("호출", "호출 수"), ("나온", "문답에서 나온 숨은 사정"), ("바른", "정리에 바르게 들어간 숨은 사정"), ("지어낸", "지어낸 것"),
               ("여러 개", "한 번에 여러 개 물음"), ("다시", "이미 답한 것을 다시 물음"), ("편집 오류", "편집 오류"), ("답변", "답변 수")]


def run_many(a):
    """같은 조건의 문답을 --repeat 번 동시에 돌리고 out/요약.md에 평균을 쓴다."""
    import copy, statistics
    from concurrent.futures import ThreadPoolExecutor
    def one(i):
        b = copy.copy(a); b.repeat = 1; b.out = os.path.join(a.out, str(i))
        try:
            cmd_run(b)
        except Exception as e:
            sys.stderr.write(f"[harness] {b.out} 실패: {e}\n")
    start = time.time()
    with ThreadPoolExecutor(a.parallel or a.repeat) as ex:
        list(ex.map(one, range(1, a.repeat + 1)))
    rows = []
    for i in range(1, a.repeat + 1):
        f = os.path.join(a.out, str(i), "결과.md")
        if not os.path.exists(f):
            continue
        t = read(f); row = {}
        for k, label in RESULT_KEYS:
            m = re.search(rf"^- {label}: *(\d+)", t, re.M)
            row[k] = int(m.group(1)) if m else None
        rows.append((i, row))
    lines = [f"# 요약\n", f"- 돌린 수: {len(rows)}/{a.repeat}, 걸린 시간: {time.time()-start:.0f}초\n",
             "| 번 | " + " | ".join(k for k, _ in RESULT_KEYS) + " |", "|" + "---|" * (len(RESULT_KEYS) + 1)]
    for i, row in rows:
        lines.append(f"| {i} | " + " | ".join(str(row[k]) for k, _ in RESULT_KEYS) + " |")
    means = []
    for k, _ in RESULT_KEYS:
        v = [row[k] for _, row in rows if row[k] is not None]
        if v:
            se = statistics.stdev(v) / len(v) ** 0.5 if len(v) > 1 else 0
            means.append(f"{statistics.mean(v):.1f}±{se:.1f}")
        else:
            means.append("-")
    lines.append("| 평균±SE | " + " | ".join(means) + " |")
    write(os.path.join(a.out, "요약.md"), "\n".join(lines) + "\n")
    print("\n".join(lines))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("prompt", help="정리노트로 프롬프트를 만든다")
    p.add_argument("--note", required=True)
    p.add_argument("--participants", required=True, help="참여 AI와 역할, ';'로 나눔. 예: '진행자: 진행자; 질문자: 질문자; ...'")
    p.add_argument("--out", required=True)
    p.add_argument("--model", default="haiku")
    q = sub.add_parser("assemble", help="노트의 프롬프트 항목대로 노트에서 옮겨 프롬프트를 만든다")
    q.add_argument("--note", required=True)
    q.add_argument("--out", required=True)
    r = sub.add_parser("run", help="프롬프트로 시나리오 문답을 돌린다")
    r.add_argument("--note", help="프롬프트를 만든 노트. 역할마다 내는 섹션을 여기서 읽는다")
    r.add_argument("--prompts", required=True, help="역할별 프롬프트 폴더 (역할이름.md)")
    r.add_argument("--lead", default="진행자", help="들어온 말을 받아 건네는 역할")
    r.add_argument("--answerer", default="답변자")
    r.add_argument("--builder", default="빌더")
    r.add_argument("--scenario", required=True)
    r.add_argument("--out", required=True)
    r.add_argument("--max-answers", type=int, default=60)
    r.add_argument("--model", default="haiku", help="빌더를 뺀 역할의 모델")
    r.add_argument("--answerer-model", default="haiku")
    r.add_argument("--builder-model", default="sonnet")
    r.add_argument("--max-calls", type=int, default=0, help="0이면 최대 답변 수의 20배")
    r.add_argument("--init-tree", help="처음 정의 트리")
    r.add_argument("--init-material", action="append", default=[], help="처음부터 있는 자료")
    r.add_argument("--reference-note", help="답변자에게 붙여 줄 참고 노트")
    r.add_argument("--no-grade", action="store_true")
    r.add_argument("--no-thinking", action="store_true", help="빌더를 뺀 역할의 추론을 끈다. 끌 수 있는 모델(haiku)에서만 된다")
    r.add_argument("--lead-thinking", action="store_true", help="--no-thinking이어도 진행자만 추론을 켠다")
    r.add_argument("--window", type=int, default=0, help="만드는 쪽에 주는 문답을 최근 N개 말로 줄임. 0이면 전부")
    r.add_argument("--repeat", type=int, default=1, help="같은 조건으로 몇 번 돌릴지. out/1, out/2 ... 에 쓰고 out/요약.md에 평균")
    r.add_argument("--parallel", type=int, default=0, help="동시에 돌릴 수. 0이면 repeat 만큼")
    a = ap.parse_args()
    {"prompt": cmd_prompt, "assemble": cmd_assemble, "run": cmd_run}[a.cmd](a)


if __name__ == "__main__":
    main()
