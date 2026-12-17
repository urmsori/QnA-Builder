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
LEAK_ENV = {"CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID", "CLAUDE_CODE_REMOTE",
            "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER"}

# 노트의 출력 포맷에 정의된 섹션 이름. 하네스는 이 이름으로만 읽는다.
SEC_PROGRESS, SEC_TREE, SEC_REMAINING, SEC_LOG, SEC_NEXT = "진행", "정의 트리 수정", "남은 일 수정", "기록 추가", "다음 말"
OUTPUT_SECTIONS = [SEC_PROGRESS, SEC_TREE, SEC_REMAINING, SEC_LOG, SEC_NEXT]


def call(prompt, model=None, timeout=900, retries=8, thinking=True, system=None):
    """system을 주면 claude 기본 시스템 프롬프트 대신 그 글을 시스템 프롬프트로 쓴다."""
    # 이 세션의 환경 변수를 물려받으면 claude가 입력에 세션 안내 글을 덧붙인다. 역할 AI가 그 글을 보지 않게 뺀다.
    env = {k: v for k, v in os.environ.items() if k not in LEAK_ENV}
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


def next_bare_item(tree, asked, only=None):
    """이름만 있는 항목 가운데 asked에 없는 것을, 얕은 것 먼저 같은 깊이면 위에 있는 것 먼저 골라 path를 준다."""
    stack, found = [], []
    for k, (d, n, text) in enumerate(parse_items(tree)):
        stack = [(dd, nn) for dd, nn in stack if dd < d] + [(d, n.strip())]
        path = " > ".join(nn for _, nn in stack)
        if "\n" not in text.strip() and path not in asked and (only is None or path in only):
            found.append((d, k, path))
    return min(found)[2] if found else None


def filled_tops(tree, done):
    """맨 위 바로 아래 항목 가운데 정의나 줄이 있고 done에 없는 첫 path를 준다."""
    items = parse_items(tree)
    if not items:
        return None
    root = items[0][1].strip()
    for d, n, text in items[1:]:
        path = root + " > " + n.strip()
        if d == items[0][0] + 1 and "\n" in text.strip() and path not in done:
            return path
    return None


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
        names = [x.strip() for x in path.split(">")]
        # 편집_포맷.md: 제목 줄은 적지 않는다. path 끝의 이름이 제목이 된다.
        body = re.sub(r"\A#+[^\n]*\n?", "", body).strip()
        if re.search(r"^#+ ", body, re.M):
            errors.append(f"[{turn}] {head}: 아래에 항목이 하나가 아님"); continue
        if op in ("적음", "더함") and body == "(없음)":
            # 편집_포맷.md: "@적음" 아래의 "(없음)"은 적을 것이 없다는 말이라 그 항목을 바꾸지 않는다
            if find_item(items, path) is not None:
                continue
            body = ""
        if op == "삭제":
            i = find_item(items, path)
            if i is None or body:
                errors.append(f"[{turn}] {head}: 항목을 하나로 찾지 못함 또는 아래에 글이 있음"); continue
            del items[i:subtree_end(items, i)]
        elif op == "더함" and find_item(items, path) is not None:
            # 편집_포맷.md: "@더함"은 이미 적힌 정의와 줄을 그대로 두고 그 아래에 줄을 더한다
            if not body:
                errors.append(f"[{turn}] {head}: 더할 글이 없음"); continue
            i = find_item(items, path)
            d, n, old = items[i]
            have = set(old.splitlines())
            items[i] = (d, n, old + "".join("\n" + x for x in body.splitlines() if x.strip() and x not in have))
        elif op in ("적음", "더함"):
            # 편집_포맷.md: 그 항목이 있으면 정의와 줄이 바뀌고, 없으면 그 path에 새 항목이 선다
            i = find_item(items, path)
            if i is not None:
                if not body:
                    errors.append(f"[{turn}] {head}: 있는 항목인데 아래에 글이 없음"); continue
                d, n, _ = items[i]
                items[i] = (d, n, f"{'#' * d} {n}\n{body}")
                continue
            if not items:
                # 편집_포맷.md: 새 항목의 위 항목이 없으면 위 항목도 이름만 있는 항목으로 선다. 빈 정의 트리에서는 path의 맨 앞 이름이 맨 위 항목이다
                items = [(k + 1, nm, f"{'#' * (k + 1)} {nm}" + (f"\n{body}" if k == len(names) - 1 and body else "")) for k, nm in enumerate(names)]
                continue
            # 편집_포맷.md: 새 항목의 위 항목이 없으면 위 항목도 이름만 있는 항목으로 선다
            k0 = next((k for k in range(len(names) - 1, 0, -1) if find_item(items, " > ".join(names[:k])) is not None), None)
            if k0 is None:
                errors.append(f"[{turn}] {head}: 정의 트리에 닿는 위 항목이 없는 path"); continue
            i = find_item(items, " > ".join(names[:k0]))
            for k in range(k0, len(names)):
                d = items[i][0] + 1
                text = f"{'#' * d} {names[k]}" + (f"\n{body}" if k == len(names) - 1 and body else "")
                j = subtree_end(items, i)
                items[j:j] = [(d, names[k], text)]
                i = j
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


def arrow_line(item, left, part="own"):
    m = re.search(rf"^- {re.escape(left)} → (.+)$", item[part], re.M)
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
        if arrow_line(it, "출력") is None:
            continue  # 출력 줄이 없는 역할은 프로그램이 맡으므로 프롬프트가 없다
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


def role_input(names, values):
    """노트의 입력 포맷: 받는 쪽마다 "받는 섹션 →" 줄에 적힌 섹션을 그 차례로 준다."""
    return "\n\n".join(block(n, values.get(n, "")) for n in names) + "\n"


def input_sections(nitems, who):
    return re.findall(r'"([^"]+)"', arrow_line(note_item(nitems, "입력 포맷"), f"{who} 받는 섹션", "sub") or "")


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
    nitems = note_items(read(a.note))
    allowed = {x: role_sections(nitems, x) for x in roles}
    for x in (a.answerer, a.builder):  # 진행자는 노트에 차례 가리기가 있으면 프로그램이 맡아 프롬프트가 없다
        if x not in prompts:
            sys.exit(f"[harness] {a.prompts}에 {x} 프롬프트가 없다")
    # 노트의 "정해진 건넴" 항목: 낸 역할과 낸 것만으로 받을 역할이 정해지는 건넴은 하네스가 따른다
    missed = None
    fixed = dict(re.findall(r"^- (.+?) → (.+?)\s*$", note_item(nitems, "정해진 건넴")["sub"], re.M))
    stuck = "건넬 수 없음"
    asked, proposed, expanded, last_asked, cur_item = set(), set(), False, None, None
    followed, readback = set(), set()
    order = next((x for x in nitems if x["name"] == "차례 가리기"), None)  # 있으면 진행자 AI 없이 프로그램이 가린다
    order_to = dict(re.findall(r"^- (.+?) → (\S+?)\s*$", order["own"], re.M)) if order else {}
    sec_in = {a.builder: input_sections(nitems, f"{a.builder}가"), a.answerer: input_sections(nitems, f"AI가 맡은 {a.answerer}가")}
    sec_other = input_sections(nitems, "다른 역할이")
    for x in roles:
        got = input_sections(nitems, f"{x}가")
        if got and x not in sec_in:
            sec_in[x] = got
    scenario = read(a.scenario)
    if a.reference_note:
        scenario += "\n\n[참고 노트]\n" + read(a.reference_note)
    first = re.search(r"## 답변자가 처음 하는 말\s*\n\"(.+?)\"", scenario).group(1)

    doc = {"정의 트리": read(a.init_tree) if a.init_tree else "", "남은 일": "", "기록": "", "산출물": ""}
    materials = [read(f) for f in a.init_material]
    turns, errors, log = [f"[1] {a.answerer}: {first}"], [], [f"## 1 {a.answerer}\n{first}\n\n"]
    incoming, route = f"{a.answerer}: {first}", fixed[f"{a.answerer}의 답변"]
    turn, answers, calls, reason = 1, 0, 0, ""
    max_calls = a.max_calls or 10 * a.max_answers
    think = not a.no_thinking

    def given(role):
        values = dict(doc, 자료="\n\n".join(materials), 문답="\n".join(turns[-a.window:] if a.window else turns), 시나리오=scenario)
        values["들어온 말"] = incoming
        return role_input(sec_in.get(role, sec_other), values)

    while True:
        # 도는 동안 밖에서 볼 수 있게 한 줄씩 남긴다
        append(os.path.join(out, "진행.md"), f"- 호출 {calls}, 답변 {answers}, 오류 {len(errors)}, 트리 {len(parse_items(doc['정의 트리']))}항목 {len(re.findall(r'^- ', doc['정의 트리'], re.M))}줄, 시간 {time.time()-start:.0f}초, 다음 {route}\n")
        # 도는 동안 문답 기록도 남겨, 중간에 끝내도 볼 수 있게 한다
        write(os.path.join(out, "문답.md"), "".join(log))
        if errors:
            write(os.path.join(out, "편집_오류.md"), "\n".join("- " + x for x in errors) + "\n")
        if calls >= max_calls:
            reason = f"최대 호출 수({max_calls})에 도달"; break
        if route == a.lead and order:
            # 노트의 차례 가리기: 정리의 모양만 보고 위에서부터 처음 맞는 줄을 따른다
            bare = next_bare_item(doc["정의 트리"], asked)
            left = next_bare_item(doc["정의 트리"], proposed)  # 물었는데도 이름만 있고 아직 제안하지 않은 항목 (bare가 없을 때만 본다)
            who = incoming.split(":", 1)[0]
            if who == "평가자":
                expanded = True
            if "방금 물은 항목이 답변 뒤에도 이름만 있음" in order_to:  # v0.21.0의 차례: 물은 바로 뒤에 제안
                still = last_asked and last_asked not in proposed and next_bare_item(doc["정의 트리"], asked - {last_asked}) == last_asked
                if still:
                    proposed.add(last_asked)
                    incoming, route = f"제안할 항목: {last_asked}", order_to["방금 물은 항목이 답변 뒤에도 이름만 있음"]
                elif bare:
                    asked.add(bare); last_asked = bare
                    incoming, route = f"물을 항목: {bare}", order_to["아직 묻지 않은 이름만 있는 항목이 있음"]
                elif expanded:
                    incoming, route = "물을 항목: 없음", order_to["평가자가 추린 뒤로 답변이 없었음"]
                else:
                    route = order_to["그 밖"]
            elif "방금 물은 항목이 찼고 아직 더 묻지 않음" in order_to and who == "정리자" and cur_item in asked and cur_item not in followed and cur_item not in proposed and next_bare_item(doc["정의 트리"], set(), {cur_item}) is None:
                followed.add(cur_item)  # v0.29.0의 차례: 답이 나온 항목은 한 번 더 묻는다
                incoming, route = f"더 물을 항목: {cur_item}", order_to["방금 물은 항목이 찼고 아직 더 묻지 않음"]
            elif "아직 제안하지 않은 이름만 있는 항목이 있음" in order_to:  # v0.26.0의 차례: 먼저 제안하고, 그래도 이름만 있으면 물음
                redo = next_bare_item(doc["정의 트리"], asked, proposed)
                if left:
                    proposed.add(left); cur_item = left
                    incoming, route = f"제안할 항목: {left}", order_to["아직 제안하지 않은 이름만 있는 항목이 있음"]
                elif redo:
                    asked.add(redo); cur_item = redo
                    incoming, route = f"물을 항목: {redo}", order_to["제안했는데도 이름만 있고 아직 묻지 않은 항목이 있음"]
                elif expanded:
                    cur_item = None
                    incoming, route = "물을 항목: 없음", order_to["평가자가 방금 세운 것이 없음"]
                else:
                    route = order_to["그 밖"]
            elif bare:
                asked.add(bare); cur_item = bare
                incoming, route = f"물을 항목: {bare}", order_to["아직 묻지 않은 이름만 있는 항목이 있음"]
            elif left and "물었는데도 이름만 있고 아직 제안하지 않은 항목이 있음" in order_to:  # v0.24.0의 차례: 다 물은 뒤 펼치기 전에 제안
                proposed.add(left); cur_item = left
                incoming, route = f"제안할 항목: {left}", order_to["물었는데도 이름만 있고 아직 제안하지 않은 항목이 있음"]
            elif "아직 되읽지 않은 찬 항목이 있음" in order_to and filled_tops(doc["정의 트리"], readback):
                cur_item = filled_tops(doc["정의 트리"], readback); readback.add(cur_item)  # v0.30.0의 차례: 펼치기 전에 되읽는다
                incoming, route = f"되읽을 항목: {cur_item}", order_to["아직 되읽지 않은 찬 항목이 있음"]
            elif expanded and "평가자가 방금 세운 것이 없음" in order_to:
                cur_item = None
                incoming, route = "물을 항목: 없음", order_to["평가자가 방금 세운 것이 없음"]
            elif expanded and left:
                proposed.add(left); cur_item = left
                incoming, route = f"제안할 항목: {left}", order_to["평가자가 방금 세운 것이 없고, 물었는데도 이름만 있는 항목이 있음"]
            elif expanded:
                cur_item = None
                incoming, route = "물을 항목: 없음", order_to["평가자가 방금 세운 것이 없고, 그런 항목도 없음"]
            else:
                route = order_to["그 밖"]
                if "평가자에게 건넬 것" in order_to:
                    incoming = "맡긴 항목:\n" + ("\n".join("- " + x for x in sorted(proposed)) or "(없음)")
            log.append(f"### 프로그램: {route}에게 ({incoming.splitlines()[0][:80]})\n\n")
        elif route == a.lead:
            raw = call(given(a.lead), model=a.model, thinking=think or a.lead_thinking, system=prompts[a.lead])
            r = split_sections(raw, OUTPUT_SECTIONS)
            calls += 1
            drop_unlisted(r, allowed.get(a.lead), errors, turn, a.lead)
            apply_output(doc, r, errors, turn, a.lead, raw)
            said = (r[SEC_PROGRESS] or "").strip()
            nxt = routed_role(said, roles, a.lead)
            log.append(f"### {a.lead}: {said}\n\n")
            if nxt is None or nxt in (a.lead, a.answerer):
                # 노트의 진행 항목: 적힌 역할이 없거나 그 역할에게 건넬 것이 없으면 "건넬 수 없음: 까닭"이 들어온 말이 된다
                why = "진행에 건넬 역할이 없음" if nxt != a.answerer else f"{a.answerer}에게 건넬 다음 말이 없음"
                errors.append(f"[{turn} {a.lead}] {why}: {said[:80]!r}")
                incoming, route = f"{stuck}: {why}", fixed[stuck]
            else:
                incoming, route = f"{a.lead}: {said}", nxt
        elif route == a.answerer:
            if answers >= a.max_answers:
                reason = f"최대 답변 수({a.max_answers})에 도달"; break
            ans = call(given(a.answerer), model=a.answerer_model, thinking=think or a.answerer_thinking, system=prompts[a.answerer])
            calls += 1; answers += 1; turn += 1
            expanded = False
            turns.append(f"[{turn}] {a.answerer}: {ans}")
            log.append(f"## {turn} {a.answerer}\n{ans}\n\n")
            found = re.findall(r"```\w*\n(.+?)\n```", ans, re.S)
            materials.extend(found)
            attach = fixed.get(f"{a.answerer}의 답변에 붙여 건네는 것", "")
            before = incoming if attach else ""
            if "다룬 항목" in attach and cur_item:
                before = f"다룬 항목: {cur_item}\n{before}"  # 노트의 정해진 건넴: 바로 앞의 질문이나 제안을 붙인다
            incoming, route = (before + "\n" if before else "") + f"{a.answerer}: {ans}", fixed[f"{a.answerer}의 자료" if found else f"{a.answerer}의 답변"]
        elif route == a.builder:
            made = call(given(a.builder), model=a.builder_model, system=prompts[a.builder])
            calls += 1; turn += 1
            doc["산출물"] = made
            log.append(f"## {turn} {a.builder}\n{made}\n\n")
            incoming, route = f"{a.builder}: {made}", fixed[f"{a.builder}의 산출물"]
        else:
            role = route
            rm = dict(x.split("=") for x in a.role_models.split(",") if x)
            raw = call(given(role), model=rm.get(role, a.model), thinking=think or role in rm or role in a.think_roles.split(","), system=prompts[role])
            r2 = split_sections(raw, OUTPUT_SECTIONS)
            calls += 1; turn += 1
            drop_unlisted(r2, allowed.get(role), errors, turn, role)
            apply_output(doc, r2, errors, turn, role, raw)
            said = (r2[SEC_NEXT] or "").strip()
            if said == "(없음)":
                said = ""  # 노트의 빈 표시
            log.append(f"## {turn} {role}\n{raw.strip()}\n\n")
            if said:
                missed = None
                turns.append(f"[{turn}] {role}: {said}")
                incoming, route = f"{role}: {said}", fixed[f"{role}의 다음 말"]
            elif f"{role}의 다음 말" in fixed:
                errors.append(f"[{turn} {role}] 다음 말을 내지 않음")
                again = fixed.get("다시 받아도 다음 말을 내지 않음")
                if fixed.get("다음 말을 내지 않음") == "같은 역할" and not (again and missed == role):
                    missed = role  # 노트의 정해진 건넴: 같은 들어온 말로 같은 역할에게 다시 건넨다
                elif again:
                    missed, route = None, again  # 노트의 정해진 건넴: 다시 받아도 내지 않으면 적힌 역할에게 건넨다
                else:
                    incoming, route = f"{stuck}: {role}가 다음 말을 내지 않음", fixed[stuck]
            else:
                incoming, route = f"{role}:\n{raw.strip()}", a.lead  # 가려야 하는 건넴은 진행자 AI가 받는다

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
- 모델: 역할 {a.model}{" (추론 끔)" if a.no_thinking else ""}, 답변자 {a.answerer_model}{" (추론 켬)" if a.answerer_thinking else ""}, 빌더 {a.builder_model}, 채점 {GRADER_MODEL or "기본"}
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
- 정의나 줄이 있는 항목: {sum(1 for _, _, x in parse_items(doc['정의 트리']) if chr(10) in x.strip())}
- 이름만 남은 항목: {sum(1 for _, _, x in parse_items(doc['정의 트리']) if chr(10) not in x.strip())}
- 제안한 항목: {len(proposed)}

## 숨은 사정
{c['숨은 사정']}

## 지어낸 것
{c['지어낸 것']}

## 관찰
{c['관찰']}
""")


RESULT_KEYS = [("호출", "호출 수"), ("나온", "문답에서 나온 숨은 사정"), ("바른", "정리에 바르게 들어간 숨은 사정"), ("지어낸", "지어낸 것"),
               ("여러 개", "한 번에 여러 개 물음"), ("다시", "이미 답한 것을 다시 물음"), ("편집 오류", "편집 오류"), ("찬 항목", "정의나 줄이 있는 항목"), ("빈 항목", "이름만 남은 항목"), ("답변", "답변 수")]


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


def cmd_verify(a):
    """노트의 '노트 검증' 항목대로 노트를 노트 자신의 기준에 비추어 본다. 프롬프트는 노트 항목을 그대로 옮긴 것이다."""
    note = read(a.note)
    items = note_items(note)
    system = "\n\n".join(note_item(items, n)["sub"] for n in ["정의 트리", "기준"])
    out = call("===정의 트리===\n" + note, model=a.model, system=system)
    write(a.out, out.strip() + "\n")
    print(f"[harness] 검증: {a.out}, {len(re.findall(r'^- ', out, re.M))}줄")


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
    r.add_argument("--note", required=True, help="프롬프트를 만든 노트. 역할마다 내는 섹션을 여기서 읽는다")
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
    r.add_argument("--max-calls", type=int, default=0, help="0이면 최대 답변 수의 10배")
    r.add_argument("--init-tree", help="처음 정의 트리")
    r.add_argument("--init-material", action="append", default=[], help="처음부터 있는 자료")
    r.add_argument("--reference-note", help="답변자에게 붙여 줄 참고 노트")
    r.add_argument("--no-grade", action="store_true")
    r.add_argument("--no-thinking", action="store_true", help="빌더를 뺀 역할의 추론을 끈다. 끌 수 있는 모델(haiku)에서만 된다")
    r.add_argument("--lead-thinking", action="store_true", help="--no-thinking이어도 진행자만 추론을 켠다")
    r.add_argument("--answerer-thinking", action="store_true", help="--no-thinking이어도 답변자만 추론을 켠다")
    r.add_argument("--think-roles", default="", help="--no-thinking이어도 추론을 켤 역할들 (쉼표로 나눔)")
    r.add_argument("--role-models", default="", help="역할마다 다른 모델. 예: 평가자=sonnet")
    r.add_argument("--window", type=int, default=0, help="만드는 쪽에 주는 문답을 최근 N개 말로 줄임. 0이면 전부")
    r.add_argument("--repeat", type=int, default=1, help="같은 조건으로 몇 번 돌릴지. out/1, out/2 ... 에 쓰고 out/요약.md에 평균")
    r.add_argument("--parallel", type=int, default=0, help="동시에 돌릴 수. 0이면 repeat 만큼")
    v = sub.add_parser("verify", help="노트를 노트 자신의 기준에 비추어 본다")
    v.add_argument("--note", required=True)
    v.add_argument("--out", required=True)
    v.add_argument("--model", default="sonnet")
    a = ap.parse_args()
    {"prompt": cmd_prompt, "assemble": cmd_assemble, "run": cmd_run, "verify": cmd_verify}[a.cmd](a)


if __name__ == "__main__":
    main()
