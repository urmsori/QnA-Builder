"""혼자 정리 실험 프로그램. 정의_트리.md(혼자 정리 실험 프로그램의 정의 트리)에서 제작한 빌드 산출물이다.

python3 혼자_정리.py <실험 노트> <실험 시나리오> <결과 폴더> [실험 모델] [실험 차례 상한]

아래 주석의 「」는 정의_트리.md의 정의 이름이다.
"""
import json, os, re, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
# 「점검 제안」 정의 이름 쓰임 점검 도구의 파일
CHECK_TOOL = os.path.join(HERE, "..", "점검", "정의_이름_쓰임_점검.py")
# 「채점 글」
GRADE_TEXT = os.path.join(HERE, "채점.md")
# 「채점 모델」
GRADE_MODEL = "opus"
WORK = tempfile.mkdtemp(prefix="exp_")

# 「실험 붙임 글」
APPENDIX = ("너는 문답 빌더이다. 맡은 정의는 문답 빌더.\n"
            "입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다. "
            "혼자 묻고 혼자 답한다. ===질문=== 아래에 질문을, ===답변=== 아래에 그 답변을 낸다. "
            "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. "
            "정의 이름 줄은 정의 트리 레벨만큼 #를 붙여 낸다. 정의는 그 바로 위 정의의 정의 이름 줄 아래에 낸다. "
            "바로 위 정의를 고치지 않으면 그 정의 이름 줄만 낸다. "
            "삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다. "
            "정의 트리 점검을 하려면 ===점검=== 줄을 낸다. 사용자의 말을 대기하려면 ===대기=== 줄을 낸다.\n")

# 「실험 모델 호출」 사용자의 정보를 담은 환경 변수
USER_ENV = {"CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID", "CLAUDE_CODE_REMOTE",
            "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER"}


def call_model(prompt, system, model):
    """「실험 모델 호출」 claude 명령으로 LLM을 한 번 부른다."""
    env = {k: v for k, v in os.environ.items() if k not in USER_ENV}
    env["CLAUDE_CODE_EXTRA_BODY"] = '{"output_config":{"effort":"low"}}'   # 추론은 가장 낮게
    fd, path = tempfile.mkstemp(suffix=".md", dir=WORK)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(system)
    for n in range(5):                                                      # 다섯 번까지 재시도
        try:
            r = subprocess.run(["claude", "-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", path, "--model", model],
                               input=prompt, text=True, capture_output=True, timeout=900, cwd=WORK, env=env)
            if r.returncode == 0 and r.stdout.strip():
                return r.stdout.strip()
            sys.stderr.write(f"다시 부름 {n + 1}: {r.returncode} {r.stderr[:200]}\n")
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"900초를 넘김 {n + 1}\n")
        time.sleep(10 * (n + 1))
    raise RuntimeError("실험 모델 호출에 실패했다")


def section(text, name):
    """「실험 출력」 구역 이름을 등호 세 개로 감싼 줄부터 다음 구역 앞까지."""
    m = re.search(r"^===\s*" + re.escape(name) + r"\s*===\s*$(.*?)(?=^===.*===\s*$|\Z)", text, re.M | re.S)
    return m.group(1).strip() if m else ""


def has_mark(text, name):
    """「점검 표시」 「대기 표시」"""
    return re.search(r"^===\s*" + re.escape(name) + r"\s*===\s*$", text, re.M) is not None


def unlink(s):
    return re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)


def material(scenario):
    """「실험 자료」 실험 시나리오에서 문답 빌더가 사용자의 자료로 받는 부분만 뽑는다."""
    out = []
    for part in re.split(r"^## ", scenario, flags=re.M)[1:]:
        head, _, body = part.partition("\n")
        if head.startswith("답변자가 처음 하는 말"):
            out.append("## 하려는 것\n" + body.strip())
        elif head.startswith("답변자의 사정"):
            out.append("## 사정\n" + "\n".join(l for l in body.splitlines() if re.match(r"\d+\.", l)))
        elif head.startswith("문답 중간에 주는 자료"):
            m = re.search(r"^```.*?^```", body, re.S | re.M)
            if m:
                out.append("## 함께 건넨 글\n" + m.group(0))
    return "\n\n".join(out)


class Tree:
    """「실험 정의 트리」 defs의 항목은 [정의 트리 레벨, 정의 이름, 정의 문장들]."""

    def __init__(self):
        self.defs = []
        self.placed = 0      # 「프로그램이 놓은 정의」의 수

    def text(self):
        return "\n\n".join("#" * l + " " + n + "\n" + "\n".join(s) for l, n, s in self.defs)

    def index(self, name):
        return next((k for k, d in enumerate(self.defs) if d[1] == name), None)

    def end(self, i):
        """i번째 정의와 그 아래 정의가 끝나는 자리."""
        j = i + 1
        while j < len(self.defs) and self.defs[j][0] > self.defs[i][0]:
            j += 1
        return j

    def read(self, text):
        """「정의 구역」을 읽어 (정의 이름, 정의 문장들, 정의의 바로 위 정의, 삭제 표기)를 낸 순서대로 돌려준다."""
        marked = re.search(r"^#{1,6}\s+\S", text, re.M) is not None
        got, above, cur = [], [], None
        for raw in text.splitlines():
            line = raw.strip()
            m = re.match(r"^(#{1,6})\s+(.+?)\s*$", raw)
            if m:
                level = len(m.group(1))
                above = [a for a in above if a[0] < level]          # 「정의의 바로 위 정의」
                cur = {"name": m.group(2), "lines": [], "up": above[-1][1] if above else None, "remove": False}
                got.append(cur); above.append((level, m.group(2)))
            elif cur and line.startswith("- "):
                cur["lines"].append(line)
            elif cur and line == "(삭제)":
                cur["remove"] = True
            elif not marked and line and not raw.startswith(("=", "`", " ")):
                # #가 하나도 없으면 붙임표로 시작하지 않는 줄을 정의 이름 줄로 사용
                cur = {"name": line.strip("*"), "lines": [], "up": None, "remove": False}
                got.append(cur)
        return got

    def apply(self, text):
        for g in self.read(text):
            i = self.index(g["name"])
            if g["remove"]:
                if i is not None and i > 0:                          # 최상위 정의는 삭제하지 않고 유지
                    del self.defs[i:i + 1]
                continue
            if i is not None:
                if g["lines"]:
                    self.defs[i][2] = g["lines"]                     # 정의 문장 전체로 교체
                self.move(i, g["up"])
                continue
            if not self.defs:
                self.defs.append([1, g["name"], g["lines"]]); continue
            p = self.index(g["up"]) if g["up"] else None
            if p is None:                                            # 「프로그램이 놓은 정의」
                p = next((k for k, d in enumerate(self.defs) if any(g["name"] in unlink(x) for x in d[2])), 0)
                self.placed += 1
            self.defs.insert(self.end(p), [min(self.defs[p][0] + 1, 6), g["name"], g["lines"]])

    def move(self, i, up):
        """이미 있는 정의를 다른 정의의 아래에 내면 그 정의의 아래 정의와 함께 이동."""
        p = self.index(up) if up else None
        if p is None or i == 0 or i <= p < self.end(i):
            return
        if p < i < self.end(p) and self.defs[i][0] == self.defs[p][0] + 1:
            return                                                   # 이미 그 정의의 바로 아래
        block = self.defs[i:self.end(i)]
        del self.defs[i:self.end(i)]
        p = self.index(up)
        shift = self.defs[p][0] + 1 - block[0][0]
        for b in block:
            b[0] = min(b[0] + shift, 6)
        j = self.end(p)
        self.defs[j:j] = block


def check(tree_path):
    """「점검 제안」"""
    r = subprocess.run([sys.executable, CHECK_TOOL, tree_path], text=True, capture_output=True)
    return (r.stdout or r.stderr).strip()[:5000]


def main():
    note_path, scenario_path, folder = sys.argv[1:4]
    model = sys.argv[4] if len(sys.argv) > 4 else "opus"            # 「실험 모델」
    limit = int(sys.argv[5]) if len(sys.argv) > 5 else 60           # 「실험 차례 상한」
    os.makedirs(folder, exist_ok=True)                              # 「결과 폴더」
    scenario = open(scenario_path, encoding="utf-8").read()
    source = material(scenario)
    system = open(note_path, encoding="utf-8").read() + "\n\n---\n" + APPENDIX     # 「실험 노트」
    path = lambda name: os.path.join(folder, name)
    open(path("사용자의_자료.md"), "w", encoding="utf-8").write(source)
    tree, talk, suggestion, checks, growth, began = Tree(), [], "", 0, [], time.time()

    def save():                                                      # 「실험 결과」
        open(path("정의_트리.md"), "w", encoding="utf-8").write(tree.text() + "\n")
        open(path("문답.md"), "w", encoding="utf-8").write("\n\n".join(talk) + "\n")
        json.dump(growth, open(path("자람.json"), "w"), ensure_ascii=False)

    for turn in range(1, limit + 1):                                 # 「실험 차례」
        given = ("===사용자의 자료===\n" + source + "\n\n===문답===\n" + ("\n\n".join(talk) or "(없음)")
                 + "\n\n===정의 트리===\n" + (tree.text() or "(없음)")
                 + "\n\n===정의 트리 점검 도구의 제안===\n" + (suggestion or "(없음)") + "\n")           # 「실험 입력」
        out = call_model(given, system, model)                       # 「실험 출력」
        open(path("출력.md"), "a", encoding="utf-8").write(f"\n\n######## 차례 {turn}\n" + out)
        tree.apply(section(out, "정의"))
        talk.append("질문: " + section(out, "질문") + "\n답변: " + section(out, "답변"))               # 「혼자 문답」
        suggestion = ""; save()
        if has_mark(out, "점검") and tree.defs:
            checks += 1; suggestion = check(path("정의_트리.md"))
        growth.append({"차례": turn, "초": round(time.time() - began), "정의": len(tree.defs),
                       "정의 문장": sum(len(d[2]) for d in tree.defs), "점검": checks})                 # 「실험 자람 기록」
        save()
        if has_mark(out, "대기"):
            break
    minutes = round((time.time() - began) / 60, 1)
    grade = call_model(open(GRADE_TEXT, encoding="utf-8").read().replace("{{시나리오}}", scenario)
                       .replace("{{문답}}", "\n\n".join(talk)).replace("{{정리}}", tree.text()), "너는 채점자이다.", GRADE_MODEL)   # 「실험 채점」
    open(path("채점.md"), "w", encoding="utf-8").write(grade)
    summary = {"모델": model, "바른": section(grade, "바른 수"), "지어낸": section(grade, "지어낸 수"), "분": minutes,
               "차례": len(growth), "점검": checks, "정의": growth[-1]["정의"], "정의 문장": growth[-1]["정의 문장"],
               "프로그램이 놓은 정의": tree.placed}                  # 「실험 요약」
    json.dump(summary, open(path("결과.json"), "w"), ensure_ascii=False)
    print(summary)


if __name__ == "__main__":
    main()
