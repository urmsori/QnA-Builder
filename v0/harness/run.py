"""문답 빌더 v0 하네스.

노트(정리의 꼴로 적은 문답 빌더)에서 역할별 프롬프트를 옮겨 만들고, 노트의 "프로그램" 부분대로 차례를 정해 시나리오 문답을 돌린다.
  assemble: 노트 → 프롬프트/역할.md
  run:      프롬프트로 문답을 돌리고 채점한다
  verify:   노트로 만든 검증자 프롬프트로 노트 자신을 본다
"""
import argparse, os, re, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
WORKDIR = tempfile.mkdtemp(prefix="harness_")
GRADER_MODEL = os.environ.get("GRADER_MODEL")
LEAK_ENV = {"CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID", "CLAUDE_CODE_REMOTE",
            "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER"}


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



KINDS = ["정의", "주체", "시점", "장소", "대상", "방법", "조건", "이유"]
DEF, REDO = KINDS[0], "(다시)"
PLAIN_DEF = [False]  # 노트가 정의를 제목 줄 바로 아래에 "-" 없이 적게 하면 True
OPEN, LEFT, FIX, NONE = "?", "(맡김)", "(고침)", "(없음)"
# 하네스가 쓰는 말. 모두 노트에 적혀 있어야 한다.
WORDS = ["===정리===", "===들어온 말===", "===시나리오===", "===문답===", "===답변===", 
         "===적을 것===", "===다음 말===", "===산출물===", "===어긋난 곳===", "물을 곳: ", "물을 곳: 없음", "되읽을 쪽: ", "제안할 곳: ", "확인할 자료:", "맡긴 곳:", "다룬 곳:", "한 일:", "지금까지 한 답변 수:",
         REDO, OPEN, LEFT, NONE, "빈 곳 묻기", "되읽기", "자료 확인하기", "제안하기", "있었던 일 묻기"] + KINDS
RESULT_KEYS = [("호출", "호출 수"), ("나온", "문답에서 나온 숨은 사정"), ("바른", "정리에 바르게 들어간 숨은 사정"), ("지어낸", "지어낸 것"),
               ("여러 개", "한 번에 여러 개 물음"), ("다시", "이미 답한 것을 다시 물음"), ("편집 오류", "편집 오류"), ("일", "일 수"),
               ("정한 줄", "정한 줄 수"), ("빈 곳", "빈 곳 수"), ("맡긴 곳", "맡긴 곳 수"), ("답변", "답변 수")]


def state(text):
    """줄의 문장이 빈 곳이면 OPEN, 맡긴 곳이면 LEFT, 정한 것이면 None."""
    return OPEN if text.startswith(OPEN) else LEFT if text.startswith(LEFT) else FIX if text.startswith(FIX) else None


def body(raw):
    """역할이 낸 글. 섹션 줄을 붙였으면 뺀다."""
    return "\n".join(x for x in raw.splitlines() if not re.match(r"^===.*===\s*$", x.strip())).strip()


def block(name, text):
    return f"==={name}===\n{text.strip() or NONE}\n"


# ---------- 정리 ----------

class Doc:
    """정리. 맨 위(만들 것)와 하는 쪽 > 일마다 (갈래, 문장) 줄을 가진다."""

    def __init__(self):
        self.asked = set()  # 물은 빈 곳: (그 일의 줄들 id, 갈래, 문장). 다시 세우지 않는다
        self.redo_all = False  # True면 "(다시)"가 빈 곳과 맡긴 곳까지 바꾼다
        self.name, self.lines, self.parties = "", [], []  # parties: [이름, 줄, [[일, 줄], ...]]

    def tasks(self):
        """(가리키는 말, key, 줄) 차례로. 맨 위가 먼저다."""
        yield self.name, (None, None), self.lines
        for p, _, ts in self.parties:
            for t, lines in ts:
                yield f"{p} > {t}", (p, t), lines

    def target(self, segs):
        segs = [x.strip() for x in segs if x.strip()]
        if len(segs) > 1 and segs[-1].split(":")[0].strip() in KINDS:
            segs = segs[:-1]
        if not self.name and len(segs) == 1:
            self.name = segs[0]
        if segs and segs[0] == self.name:
            segs = segs[1:]
        if not segs:
            return self.lines
        party = next((x for x in self.parties if x[0] == segs[0]), None)
        if party is None and len(segs) == 1:  # 하는 쪽 없이 일의 이름만 적은 것
            for _, _, ts in self.parties:
                for t, lines in ts:
                    if t == segs[0]:
                        return lines
        if party is None:
            party = [segs[0], [], []]; self.parties.append(party)
        if len(segs) == 1:
            return party[1]
        name = " > ".join(segs[1:])
        task = next((x for x in party[2] if x[0] == name), None)
        if task is None:
            task = [name, []]; party[2].append(task)
        return task[1]

    @staticmethod
    def add(lines, kind, text):
        if kind == DEF and not state(text):  # 노트: 정의가 이미 있는 곳에 정의가 오면 새 정의로 바꾼다
            lines[:] = [(kind, text)] + [x for x in lines if x[0] != DEF or state(x[1])]
        elif (kind, text) not in lines:
            lines.append((kind, text))

    def apply(self, text, errors, where, may_open=False, party=None):
        """적을 것을 정리에 넣는다 (노트의 "적을 것 반영하기")."""
        lines, redo, headed = None, False, False
        for raw in (text or "").splitlines():
            s = raw.strip()
            if not s or s == NONE:
                continue
            if headed and lines is not None and not re.match(r"^(#{1,3}\s|@|-|===)", s):  # 제목 줄 바로 아래의 정의
                headed = False
                self.add(lines, DEF, s); continue
            headed = False
            m = re.match(r"^(#{1,3}|@)\s*(.+)$", s)
            if m:
                name = m.group(2).strip()
                redo = name.endswith(REDO)
                name = name[:-len(REDO)].strip() if redo else name
                if ">" in name:  # 제목 줄에 가리키는 말을 통째로 적은 것
                    lines, party = self.target(name.split(">")), None
                elif m.group(1) == "#" or name == self.name:
                    self.name = self.name or name
                    lines, party = self.lines, None
                elif m.group(1) == "##":
                    lines, party = self.target([name]), name
                elif m.group(1) == "###" and party:
                    lines = self.target([party, name])
                else:
                    lines = self.target(name.split(">"))
                headed = True
                continue
            m = re.match(r"^- *(\S+?) *: *(.+)$", s)
            if not m or m.group(1) not in KINDS:
                errors.append(f"[{where}] 줄의 꼴이 아님: {s[:60]}"); continue
            if lines is None:
                errors.append(f"[{where}] 제목 줄 없이 적음: {s[:60]}"); continue
            text = m.group(2).strip()
            if state(text) and (not may_open or (id(lines), m.group(1), text) in self.asked):
                continue  # 노트: 정리자는 빈 곳과 맡긴 곳을 적지 않는다
            if redo:
                lines[:] = [x for x in lines if x[0] == DEF and not state(x[1])] if self.redo_all else [x for x in lines if state(x[1]) or x[0] == DEF]; redo = False
            self.add(lines, m.group(1), text)

    def render(self, only=None, lines_of=None):
        """only: 그 하는 쪽의 부분만. lines_of: 그 줄들(일 하나)만 줄을 보이고 나머지는 제목만."""
        def ls(lines):
            if lines_of is not None and not any(lines is x for x in lines_of):
                return ""
            return "".join(f"{t}\n" if PLAIN_DEF[0] and k == DEF and not state(t) else f"- {k}: {t}\n" for k, t in lines)
        if not self.name and not self.parties:
            return NONE
        out = f"# {self.name}\n{ls(self.lines)}"
        for p, lines, ts in self.parties:
            if only and p != only:
                continue
            out += f"\n## {p}\n{ls(lines)}"
            for t, tl in ts:
                out += f"\n### {t}\n{ls(tl)}"
        return out

    def count(self):
        n = {"일": 0, "정한": 0, "빈": 0, "맡긴": 0, "고칠": 0}
        for _, key, lines in self.tasks():
            n["일"] += key != (None, None)
            for _, t in lines:
                n[{OPEN: "빈", LEFT: "맡긴", FIX: "고칠", None: "정한"}[state(t)]] += 1
        return n


# ---------- 프롬프트 ----------

def note_parts(note):
    """노트를 맨 위(제목과 줄)와 둘째 제목별 부분으로 나눈다."""
    parts = re.split(r"^(?=## )", note, flags=re.M)
    return parts[0].strip(), {re.match(r"## (.+)", x).group(1).strip(): x.strip() for x in parts[1:]}


ONE_ROLE_SKIP = ["===들어온 말===", "물을 곳: ", "물을 곳: 없음", "되읽을 쪽: ", "제안할 곳: ", "확인할 자료:", "맡긴 곳:", "다룬 곳:", "한 일:",
                 "빈 곳 묻기", "되읽기", "자료 확인하기", "제안하기", "있었던 일 묻기"]  # 질문자가 따로 없는 노트는 이 말을 쓰지 않는다


def cmd_assemble(a):
    note = read(a.note)
    words = WORDS if "\n## 질문자" in note else [w for w in WORDS if w not in ONE_ROLE_SKIP] + ["===들어온 말==="]
    missing = [w for w in words if w not in note]
    if missing and not a.loose:
        sys.exit(f"[harness] 하네스가 쓰는 말이 노트에 없다: {missing}")
    if missing:
        print(f"[harness] 노트에 없는 말(그대로 진행): {missing}")
    top, parts = note_parts(note)
    m = re.search(r'"(너는[^"]*○○[^"]*)"', parts.get("프로그램", ""))  # 노트의 "프롬프트 만들기"에 적힌 첫 줄
    if not m and not a.loose:
        sys.exit("[harness] 노트에 프롬프트의 첫 줄이 없다")
    first = m.group(1) if m else "○○"  # 노트에 첫 줄이 없으면 역할 이름만 적는다
    for role, body in parts.items():
        if role == "프로그램":
            continue
        write(os.path.join(a.out, "프롬프트", role + ".md"), f"{first.replace('○○', role)}\n\n{top}\n\n{body}\n")
    print(f"[harness] 프롬프트 {len(parts) - 1}개: {os.path.join(a.out, '프롬프트')}")


# ---------- 문답 ----------

def cmd_run(a):
    if a.repeat > 1:
        return run_many(a)
    out = a.out
    os.makedirs(out, exist_ok=True)
    start = time.time()
    prompts = {f[:-3]: read(os.path.join(a.prompts, f)) for f in sorted(os.listdir(a.prompts)) if f.endswith(".md")}
    scenario = read(a.scenario)
    if a.reference_note:
        scenario += "\n\n[참고 노트]\n" + read(a.reference_note)
    # 시나리오의 "문답 중간에 주는 자료": 적힌 때의 답변에 자료를 붙인다 (답변자 AI는 때를 지키지 못한다)
    give = re.search(r"## 문답 중간에 주는 자료\s*\n(\S+) 답변을 한 뒤.*?\"(.+?)\".*?^(```\n.+?\n```)$", scenario, re.S | re.M)
    give_at = {"첫째": 1, "둘째": 2, "셋째": 3, "넷째": 4, "다섯째": 5}.get(give.group(1)) if give else None
    first = re.search(r"## 답변자가 처음 하는 말\s*\n\"(.+?)\"", scenario).group(1)
    think_roles = a.think_roles.split(",")
    doc, errors, log, turns = Doc(), [], [], []
    asked, proposed, readback, materials, checked = set(), set(), set(), [], 0
    calls = answers = turn = 0
    dry = False  # 설계자가 방금 냈는데 새 빈 곳이 없음
    cur = [[]]  # 지금 다루는 곳의 줄들 (일 하나나 하는 쪽 하나의 일들)
    grown_parties = set()
    left_run = {}
    note_file = os.path.join(os.path.dirname(os.path.abspath(a.prompts)), "노트.md")  # 노트의 프로그램 부분이 정한 것만 따르려고 읽는다
    note_txt = open(note_file, encoding="utf-8").read() if os.path.exists(note_file) else ""
    PLAIN_DEF[0] = bool(note_txt) and "- 정의:" not in note_txt
    handled = [None]  # 지금 다루는 빈 곳이나 맡긴 곳: (그 일의 줄들, 그 줄)

    def ask(role, text):
        nonlocal calls
        calls += 1
        return call(text, model=a.answerer_model if role == "답변자" else a.model,
                    thinking=not a.no_thinking or role in think_roles, system=prompts[role])

    def finish(reason):
        return _finish(a, out, doc, errors, turns, scenario, reason, answers, calls, start, readback, proposed)

    def say(who, text):
        nonlocal turn
        turn += 1
        turns.append(f"[{turn}] {who}: {text}")
        log.append(f"## {turn} {who}\n{text}\n\n")

    def save(reason=""):
        write(os.path.join(out, "문답.md"), "".join(log))
        write(os.path.join(out, "정리.md"), doc.render() + "\n")
        if errors:
            write(os.path.join(out, "편집_오류.md"), "\n".join("- " + x for x in errors) + "\n")
        n = doc.count()
        append(os.path.join(out, "진행.md"), f"- 호출 {calls}, 답변 {answers}, 오류 {len(errors)}, 일 {n['일']}, 정한 줄 {n['정한']}, 빈 곳 {n['빈']}, 맡긴 곳 {n['맡긴']}, 시간 {time.time()-start:.0f}초 {reason}\n")

    def party_lines(cur_lists):
        """다룬 곳이 든 하는 쪽의 줄들 모두. 맨 위면 맨 위 줄들."""
        for _, pl, ts in doc.parties:
            every = [pl] + [tl for _, tl in ts]
            if any(x is y for x in every for y in cur_lists):
                return every + [doc.lines]
        return [doc.lines]

    def record(spot, did, said, ans):
        raw = ask("정리자", block("정리", doc.render(lines_of=party_lines(cur[0]))) + block("들어온 말", f"다룬 곳: {spot or NONE}\n한 일: {did or NONE}\n질문자: {said or NONE}\n답변자: {ans}"))
        got = body(raw)
        log.append(f"### 정리자\n{raw.strip()}\n\n")
        slot = handled[0]
        size = {p: sum(len(tl) for _, tl in ts) + len(pl) for p, pl, ts in doc.parties}
        doc.apply(got, errors, f"{turn} 정리자")
        if slot and slot[1] in slot[0]:  # 노트의 "적을 것 반영하기": 물은 빈 곳과 제안한 맡긴 곳
            lines, line = slot
            grown = bool(re.search(r"^- *(%s) *: *(?!\?|\(맡김\)|\(고침\))\S" % "|".join(KINDS), got, re.M))  # 정리자가 줄을 냈는가
            i = lines.index(line)
            if grown or state(line[1]) == FIX:
                lines.pop(i)
            elif state(line[1]) == OPEN:
                lines[i] = (line[0], LEFT + line[1][len(OPEN):])
            sat = re.search(r"(두|세) 번 잇달아 맡긴 곳", note_txt)  # 노트: 한 일에서 몇 번 잇달아 맡긴 곳이 되면 그 일의 남은 빈 곳도 맡긴 곳으로
            in_task = any(lines is tl for _, _, ts in doc.parties for _, tl in ts)  # 노트가 "한 일에서"라고 했다. v0.55까지는 맨 위와 하는 쪽에도 걸었다
            if state(line[1]) == OPEN and sat and (in_task or sat.group(1) == "두"):
                left_run[id(lines)] = 0 if grown else left_run.get(id(lines), 0) + 1
                if left_run[id(lines)] >= (2 if sat.group(1) == "두" else 3):
                    lines[:] = [(k, LEFT + t[len(OPEN):]) if state(t) == OPEN else (k, t) for k, t in lines]
        handled[0] = None
        for p, pl, ts in doc.parties:  # 노트: 이 문답에서 줄이 더해진 하는 쪽만 되읽는다
            if sum(len(tl) for _, tl in ts) + len(pl) > size.get(p, 0):
                grown_parties.add(p)

    def pick():
        """노트의 "건넬 곳 고르기". (들어온 말, 한 일, 다룬 곳, 하는 쪽)이나 None(설계자 차례)을 돌려준다."""
        nonlocal checked, dry
        if checked < len(materials):
            checked += 1
            cur[0] = [doc.lines]
            return f"확인할 자료:\n{materials[checked - 1]}", "자료 확인하기", None, None
        for path, key, lines in doc.tasks():  # 노트: 내놓지 않은 고칠 곳
            for kind, t in lines:
                if state(t) == FIX and (id(lines), kind, t) not in doc.asked:
                    doc.asked.add((id(lines), kind, t)); cur[0] = [lines]
                    handled[0] = (lines, (kind, t))
                    spot = f"{path} > {kind}: {t[len(FIX):].strip()}"
                    return f"고칠 곳: {spot}", "고칠 안 내놓기", spot, key[0]
        best = None
        for path, key, lines in doc.tasks():
            n = sum(1 for x in asked if x[0] == key)
            for kind, t in lines:
                if state(t) == OPEN and (id(lines), kind, t) not in doc.asked and (best is None or n < best[0]):
                    best = (n, path, key, kind, t, lines)
        if best:
            _, path, key, kind, t, lines = best
            cur[0] = [lines]
            doc.asked.add((id(lines), kind, t)); asked.add((key, kind, t))
            handled[0] = (lines, (kind, t))
            spot = f"{path} > {kind}: {t[len(OPEN):].strip()}"
            return f"물을 곳: {spot}", "빈 곳 묻기", spot, key[0]
        for p, pl, ts in doc.parties:
            every = [pl] + [tl for _, tl in ts]
            flat = [x for ls in every for x in ls]
            if p in grown_parties and p not in readback and any(k != DEF and not state(t) for k, t in flat) and not any(state(t) == OPEN for _, t in flat):
                readback.add(p); cur[0] = every
                return f"되읽을 쪽: {p}", "되읽기", p, p
        if dry:
            dry = False
            for path, key, lines in doc.tasks():
                for kind, t in lines:
                    if state(t) == LEFT and (key, kind, t) not in proposed:
                        proposed.add((key, kind, t)); cur[0] = [lines]
                        handled[0] = (lines, (kind, t))
                        spot = f"{path} > {kind}: {t[len(LEFT):].strip()}"
                        return f"제안할 곳: {spot}", "제안하기", spot, key[0]
            cur[0] = [doc.lines]
            return "물을 곳: 없음", "있었던 일 묻기", None, None
        return None

    if "질문자" not in prompts:  # 노트가 묻는 일과 적는 일을 정리자 하나에게 맡긴 때: 노트의 "차례 정하기"
        doc.redo_all = True
        if a.init_doc:  # 앞 문답의 정리에서 이어 간다
            doc.apply(read(a.init_doc), errors, "처음", may_open=True)
        say("답변자", first)
        missed = 0
        while True:
            raw = ask("정리자", block("정리", doc.render()) + block("문답", "\n".join(turns)))
            log.append(f"### 정리자\n{raw.strip()}\n\n")
            sec = split_sections(raw, ["적을 것", "다음 말"])
            doc.apply(sec["적을 것"] or "", errors, f"{turn} 정리자", may_open=True)
            save()
            if answers >= a.max_answers:
                reason = f"최대 답변 수({a.max_answers})에 도달"; break
            if calls >= a.max_calls:
                reason = f"최대 호출 수({a.max_calls})에 도달"; break
            said = (sec["다음 말"] or "").strip()
            if not said or said == NONE:
                errors.append(f"[{turn} 정리자] 다음 말을 내지 않음"); missed += 1
                if missed >= 2:
                    reason = "정리자가 다음 말을 두 번 잇달아 내지 않음"; break
                continue
            missed = 0
            say("정리자", said)
            ans = body(ask("답변자", block("시나리오", scenario) + block("문답", "\n".join(turns[:-1])) + block("들어온 말", f"지금까지 한 답변 수: {answers}\n정리자: {said}")))
            answers += 1
            if answers == give_at and "```" not in ans:
                ans += f"\n{give.group(2)}\n{give.group(3)}"
            say("답변자", ans)
        save(reason)
        return finish(reason)

    if a.init_doc:  # 처음부터 있는 정리 (노트로 노트를 고칠 때는 노트가 곧 정리다)
        doc.apply(read(a.init_doc), errors, "처음", may_open=True)
    if a.init_material:
        first += "\n```\n" + read(a.init_material).strip() + "\n```"
        materials.append(read(a.init_material).strip())
    say("답변자", first)
    record(None, None, None, first)
    reason = ""
    while True:
        save()
        if calls >= a.max_calls:
            reason = f"최대 호출 수({a.max_calls})에 도달"; break
        got = pick()
        if got is None:
            left = [f"- {p} > {k}: {t[len(LEFT):].strip()}" for p, _, lines in doc.tasks() for k, t in lines if state(t) == LEFT]
            before = doc.count()["빈"] + doc.count()["고칠"]
            seen = "\n자료:\n" + "\n\n".join(materials[:checked]) if checked and a.init_doc else ""  # 노트: 시작할 때 정리에 일이 이미 있었을 때만
            if '"문답:" 줄' in note_txt:  # 노트의 프로그램이 정한 때만
                seen += "\n문답:\n" + "\n".join(turns)
            raw = ask("설계자", block("정리", doc.render()) + block("들어온 말", "맡긴 곳:\n" + ("\n".join(left) or NONE) + seen))
            made = body(raw)
            if not a.init_doc and "설계자가 낸 고칠 곳은 정리에 넣지 않는다" in note_txt:  # 노트: 시작할 때 정리에 일이 없었으면 설계자가 낸 고칠 곳은 넣지 않는다
                made = "\n".join(l for l in made.splitlines() if not re.match(r"- *[^:]+: *\(고침\)", l))
            log.append(f"### 설계자\n{raw.strip()}\n\n")
            doc.apply(made, errors, f"{turn} 설계자", may_open=True)
            dry = doc.count()["빈"] + doc.count()["고칠"] <= before
            continue
        incoming, did, spot, party = got
        if answers >= a.max_answers:
            reason = f"최대 답변 수({a.max_answers})에 도달"; break
        said = None
        for _ in range(2):  # 노트: 다음 말을 내지 않으면 한 번 더 건네고, 그래도 내지 않으면 건너뛴다
            heard = "\n문답:\n" + "\n".join(turns) if "지금까지의 문답도 붙여 건넨다" in note_txt else ""  # 노트의 프로그램이 정한 때만
            raw = ask("질문자", block("정리", doc.render(only=party)) + block("들어온 말", incoming + heard))
            said = body(raw)
            if said and said != NONE:
                break
            errors.append(f"[{turn} 질문자] 다음 말을 내지 않음"); said = None
            log.append(f"### 질문자 (다음 말 없음, {incoming.splitlines()[0]})\n{raw.strip()}\n\n")
        if not said:
            continue
        log.append(f"### 프로그램: {incoming.splitlines()[0]}\n\n")
        say("질문자", said)
        ans = body(ask("답변자", block("시나리오", scenario) + block("문답", "\n".join(turns[:-1])) + block("들어온 말", f"지금까지 한 답변 수: {answers}\n질문자: {said}")))
        answers += 1
        if answers == give_at and "```" not in ans:
            ans += f"\n{give.group(2)}\n{give.group(3)}"
        say("답변자", ans)
        materials.extend(re.findall(r"```\w*\n(.+?)\n```", ans, re.S))
        record(spot, did, said, ans)

    # 노트: 빌더에게 정리를 건네기 앞에 하는 쪽마다 편집자에게 건넨다
    if "편집자" in prompts:
        write(os.path.join(out, "정리_다듬기_앞.md"), doc.render() + "\n")
        for p, _, _ in list(doc.parties):
            raw = ask("편집자", block("정리", doc.render(only=p)))
            log.append(f"### 편집자 ({p})\n{raw.strip()}\n\n")
            doc.apply(body(raw), errors, "편집자", party=p)
    save(reason)
    return finish(reason)


def _finish(a, out, doc, errors, turns, scenario, reason, answers, calls, start, readback, proposed):
    n = doc.count()
    write(os.path.join(out, "종료.md"), f"종료 이유: {reason}\n답변 수: {answers}\n호출 수: {calls}\n문답 시간: {time.time()-start:.0f}초\n")
    if a.no_grade:
        return
    keys = ["숨은 사정", "바른 수", "나온 수", "지어낸 것", "지어낸 수", "여러 개 물음", "다시 물음", "어려운 말", "관찰"]
    c = split_sections(call(fill("채점.md", 시나리오=scenario, 문답="\n".join(turns), 정리=doc.render()), model=GRADER_MODEL), keys)
    c = {k: v or "" for k, v in c.items()}
    write(os.path.join(out, "결과.md"), f"""# 결과

- 프롬프트: {a.prompts}
- 모델: 역할 {a.model}{" (추론 끔)" if a.no_thinking else ""}, 추론 켠 역할 {a.think_roles or "없음"}, 답변자 {a.answerer_model}, 채점 {GRADER_MODEL or "기본"}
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
- 편집 오류: {len(errors)}
- 일 수: {n['일']}
- 정한 줄 수: {n['정한']}
- 빈 곳 수: {n['빈']}
- 맡긴 곳 수: {n['맡긴']}
- 되읽은 하는 쪽: {len(readback)}
- 제안한 곳: {len(proposed)}

## 숨은 사정
{c['숨은 사정']}

## 지어낸 것
{c['지어낸 것']}

## 관찰
{c['관찰']}
""")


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


BUILD_KEYS = [("지킨", "지킨 수"), ("어긋난", "어긋난 수"), ("다루지 않은", "다루지 않은 수"), ("짐작", "짐작 수"), ("틀린 짐작", "틀린 짐작 수")]


def cmd_build(a):
    """돌린 문답의 정리로 빌더가 산출물을 만들고, 산출물을 시나리오에 비추어 센다. --runs 아래 번호 폴더마다 한다."""
    import statistics
    from concurrent.futures import ThreadPoolExecutor
    scenario, prompt = read(a.scenario), read(os.path.join(a.prompts, "빌더.md"))
    dirs = sorted(d for d in (os.path.join(a.runs, x) for x in os.listdir(a.runs)) if os.path.exists(os.path.join(d, "정리.md")))
    def one(d):
        try:
            made = body(call(block("정리", read(os.path.join(d, "정리.md"))), model=a.model, system=prompt))
            write(os.path.join(d, "산출물.md"), made + "\n")
            keys = ["숨은 사정", "틀린 짐작"] + [k for _, k in BUILD_KEYS]
            c = split_sections(call(fill("산출물_채점.md", 시나리오=scenario, 산출물=made), model=GRADER_MODEL), keys)
            write(os.path.join(d, "산출물_결과.md"), "# 산출물 결과\n\n" + "".join(f"- {k}: {(c[k] or '').strip()}\n" for _, k in BUILD_KEYS)
                  + f"\n## 숨은 사정\n{c['숨은 사정']}\n\n## 틀린 짐작\n{c['틀린 짐작']}\n")
        except Exception as e:
            sys.stderr.write(f"[harness] {d} 실패: {e}\n")
    with ThreadPoolExecutor(len(dirs) or 1) as ex:
        list(ex.map(one, dirs))
    rows = []
    for d in dirs:
        f = os.path.join(d, "산출물_결과.md")
        if os.path.exists(f):
            t = read(f)
            rows.append((os.path.basename(d), [int(m.group(1)) if (m := re.search(rf"^- {k}: *(\d+)", t, re.M)) else None for _, k in BUILD_KEYS]))
    lines = ["# 산출물 요약\n", "| 번 | " + " | ".join(k for k, _ in BUILD_KEYS) + " |", "|" + "---|" * (len(BUILD_KEYS) + 1)]
    lines += [f"| {n} | " + " | ".join(str(x) for x in v) + " |" for n, v in rows]
    cols = [[v[i] for _, v in rows if v[i] is not None] for i in range(len(BUILD_KEYS))]
    lines.append("| 평균 | " + " | ".join(f"{statistics.mean(c):.1f}" if c else "-" for c in cols) + " |")
    write(os.path.join(a.runs, "산출물_요약.md"), "\n".join(lines) + "\n")
    print("\n".join(lines))


def cmd_verify(a):
    """노트로 만든 검증자 프롬프트로 노트 자신을 본다."""
    out = call(block("정리", read(a.note)), model=a.model, system=read(os.path.join(a.prompts, "검증자.md")))
    write(a.out, out.strip() + "\n")
    print(f"[harness] 검증: {a.out}, {len(re.findall(r'^- ', out, re.M))}줄")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    q = sub.add_parser("assemble", help="노트에서 역할별 프롬프트를 옮겨 만든다")
    q.add_argument("--loose", action="store_true", help="하네스가 쓰는 말이 노트에 없어도 프롬프트를 만든다")
    q.add_argument("--note", required=True)
    q.add_argument("--out", required=True, help="버전 폴더. 그 아래 프롬프트/에 쓴다")
    r = sub.add_parser("run", help="프롬프트로 시나리오 문답을 돌린다")
    r.add_argument("--prompts", required=True, help="역할별 프롬프트 폴더 (역할이름.md)")
    r.add_argument("--scenario", required=True)
    r.add_argument("--out", required=True)
    r.add_argument("--max-answers", type=int, default=60)
    r.add_argument("--max-calls", type=int, default=600)
    r.add_argument("--model", default="haiku")
    r.add_argument("--answerer-model", default="haiku")
    r.add_argument("--no-grade", action="store_true")
    r.add_argument("--init-doc", help="처음부터 있는 정리")
    r.add_argument("--init-material", help="답변자의 첫 말에 붙는 자료")
    r.add_argument("--reference-note", help="답변자에게 시나리오와 함께 주는 참고 노트")
    r.add_argument("--no-thinking", action="store_true", help="역할의 추론을 끈다 (haiku에서만 된다)")
    r.add_argument("--think-roles", default="", help="--no-thinking이어도 추론을 켤 역할들 (쉼표로 나눔)")
    r.add_argument("--repeat", type=int, default=1)
    r.add_argument("--parallel", type=int, default=0)
    v = sub.add_parser("verify", help="노트를 노트 자신에 비추어 본다")
    v.add_argument("--note", required=True)
    v.add_argument("--prompts", required=True)
    v.add_argument("--out", required=True)
    v.add_argument("--model", default="sonnet")
    b = sub.add_parser("build", help="돌린 문답의 정리로 산출물을 만들고 센다")
    b.add_argument("--runs", required=True, help="번호 폴더들이 든 폴더")
    b.add_argument("--prompts", required=True)
    b.add_argument("--scenario", required=True)
    b.add_argument("--model", default="sonnet")
    a = ap.parse_args()
    {"assemble": cmd_assemble, "run": cmd_run, "verify": cmd_verify, "build": cmd_build}[a.cmd](a)


if __name__ == "__main__":
    main()
