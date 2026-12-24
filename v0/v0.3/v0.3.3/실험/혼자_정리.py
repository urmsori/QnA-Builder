"""LLM 하나가 사용자의 자료를 받고 혼자 묻고 혼자 답하며 정의 트리를 작성한다.

python3 혼자_정리.py <노트.md> <사용자의 자료.md> <결과 폴더> [모델] [차례 상한]

프롬프트는 노트(정의 트리)를 고치지 않고 넣은 것이다. 그 아래에 프로그램이 붙이는 글은 IO 뿐이다.
문답 빌더는 고친 정의만 내고, 프로그램이 정의 트리에 갈아 끼운다.
"""
import json, os, re, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
TOOL = os.path.join(HERE, "..", "점검", "정의_이름_쓰임_점검.py")
WORK = tempfile.mkdtemp(prefix="exp_")
LEAK = {"CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID", "CLAUDE_CODE_REMOTE",
        "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER"}
IO = ("너는 문답 빌더이다. 맡은 정의는 문답 빌더.\n"
      "입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다. "
      "혼자 묻고 혼자 답한다. ===질문=== 아래에 질문을, ===답변=== 아래에 그 답변을 낸다. "
      "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. "
      "정의 이름 줄은 정의 트리 레벨만큼 #를 붙여 낸다. 정의는 그 바로 위 정의의 정의 이름 줄 아래에 낸다. "
      "바로 위 정의를 고치지 않으면 그 정의 이름 줄만 낸다. "
      "삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다. "
      "정의 트리 점검을 하려면 ===점검=== 줄을 낸다. 사용자의 말을 대기하려면 ===대기=== 줄을 낸다.\n")


def call(prompt, system, model, timeout=900):
    """claude를 도구 없이 한 번 부른다. 추론은 가장 낮게 둔다."""
    env = {k: v for k, v in os.environ.items() if k not in LEAK}
    env["CLAUDE_CODE_EXTRA_BODY"] = '{"output_config":{"effort":"low"}}'
    fd, path = tempfile.mkstemp(suffix=".md", dir=WORK)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(system)
    for n in range(5):
        try:
            r = subprocess.run(["claude", "-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", path, "--model", model],
                               input=prompt, text=True, capture_output=True, timeout=timeout, cwd=WORK, env=env)
            if r.returncode == 0 and r.stdout.strip():
                return r.stdout.strip()
            sys.stderr.write(f"retry {n+1}: rc={r.returncode} {r.stderr[:200]} {r.stdout[:200]}\n")
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"timeout {n+1}\n")
        time.sleep(10 * (n + 1))
    raise RuntimeError("call failed")


def sec(text, name):
    m = re.search(r"^===\s*" + re.escape(name) + r"\s*===\s*$(.*?)(?=^===.*===\s*$|\Z)", text, re.M | re.S)
    return m.group(1).strip() if m else ""


def plain(s):
    return re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)


class Tree:
    """정의 트리. defs는 [정의 트리 레벨, 정의 이름, 정의 문장들]."""

    def __init__(self):
        self.defs = []
        self.placed = 0   # 문답 빌더가 바로 위 정의를 내지 않아 프로그램이 자리를 정한 정의의 수

    def text(self):
        return "\n\n".join("#" * l + " " + n + "\n" + "\n".join(s) for l, n, s in self.defs)

    def span(self, i):
        """i번째 정의와 그 아래 정의 전체의 끝 자리."""
        j = i + 1
        while j < len(self.defs) and self.defs[j][0] > self.defs[i][0]: j += 1
        return j

    def apply(self, text):
        """문답 빌더가 낸 정의를 받는다. 정의의 자리는 문답 빌더가 낸 대로 둔다.
        바로 위 정의는 낸 글에서 그 줄보다 위에 있는, #가 더 적은 가장 가까운 정의 이름 줄이다."""
        marked = re.search(r"^#{1,6}\s+\S", text, re.M) is not None
        cur, got, stack = None, [], []
        for raw in text.splitlines():
            m = re.match(r"^(#{1,6})\s+(.+?)\s*$", raw)
            if m:
                l = len(m.group(1)); stack = [x for x in stack if x[0] < l]
                cur = [l, m.group(2), [], stack[-1][1] if stack else None, False]; got.append(cur); stack.append((l, m.group(2)))
            elif cur and raw.strip().startswith("- "):
                cur[2].append(raw.strip())
            elif cur and raw.strip() == "(삭제)":
                cur[4] = True
            elif not marked and raw.strip() and not raw.startswith(("=", "`", " ")):
                # #를 하나도 내지 않았을 때만, 정의 이름만 낸 줄을 정의 이름 줄로 받는다.
                cur = [0, raw.strip().strip("*"), [], None, False]; got.append(cur)
        at = lambda n: next((k for k, d in enumerate(self.defs) if d[1] == n), None)
        for l, n, s, up, rm in got:
            i = at(n)
            if rm:
                if i is not None and i > 0: del self.defs[i]
                continue
            if i is not None:
                if s: self.defs[i][2] = s
                p = at(up) if up else None
                # 이미 있는 정의를 다른 정의의 아래에 냈으면 아래 정의와 함께 그 자리로 옮긴다.
                if p is not None and i > 0 and not (p < i and self.defs[i][0] == self.defs[p][0] + 1 and self.span(p) >= self.span(i)) and not (i <= p < self.span(i)):
                    block = self.defs[i:self.span(i)]; del self.defs[i:self.span(i)]
                    p = at(up); shift = self.defs[p][0] + 1 - block[0][0]
                    for b in block: b[0] = min(b[0] + shift, 6)
                    j = self.span(p); self.defs[j:j] = block
                continue
            if not self.defs:
                self.defs.append([1, n, s]); continue
            p = at(up) if up else None
            if p is None:
                # 바로 위 정의를 내지 않았으면 정의 문장에 그 정의 이름을 쓴 정의의 바로 아래에 놓는다. 없으면 최상위 정의 아래.
                p = next((k for k, d in enumerate(self.defs) if any(n in plain(x) for x in d[2])), 0)
                self.placed += 1
            self.defs.insert(self.span(p), [min(self.defs[p][0] + 1, 6), n, s])


def material(scenario):
    """시나리오에서 사용자의 자료로 줄 부분만 뽑는다. 처음 하는 말, 사정, 문답 중간에 주는 자료.
    답변자 구실에게 하는 말(버릇, 측정 항목, 머리말)은 뺀다."""
    out = []
    for part in re.split(r"^## ", scenario, flags=re.M)[1:]:
        head, _, body = part.partition("\n")
        if head.startswith("답변자가 처음 하는 말"):
            out.append("## 하려는 것\n" + body.strip())
        elif head.startswith("답변자의 사정"):
            out.append("## 사정\n" + "\n".join(l for l in body.splitlines() if re.match(r"\d+\.", l)))
        elif head.startswith("문답 중간에 주는 자료"):
            m = re.search(r"^```.*?^```", body, re.S | re.M)
            out.append("## 함께 건넨 글\n" + (m.group(0) if m else body.strip()))
    return "\n\n".join(out) if out else scenario


def tool(path):
    r = subprocess.run([sys.executable, TOOL, path], text=True, capture_output=True)
    return (r.stdout or r.stderr).strip()[:5000]


def main():
    note_path, src_path, d = sys.argv[1:4]
    model = sys.argv[4] if len(sys.argv) > 4 else "opus"
    cap = int(sys.argv[5]) if len(sys.argv) > 5 else 60
    os.makedirs(d, exist_ok=True)
    note = open(note_path, encoding="utf-8").read(); scenario = open(src_path, encoding="utf-8").read(); src = material(scenario)
    open(os.path.join(d, "사용자의_자료.md"), "w", encoding="utf-8").write(src)
    system = note + "\n\n---\n" + IO
    tree_path = os.path.join(d, "정의_트리.md")
    turns, tree, found, checks, log, t0 = [], Tree(), "", 0, [], time.time(); go = 0

    def save():
        open(tree_path, "w", encoding="utf-8").write(tree.text() + "\n")
        open(os.path.join(d, "문답.md"), "w", encoding="utf-8").write("\n\n".join(turns) + "\n")
        json.dump(log, open(os.path.join(d, "자람.json"), "w"), ensure_ascii=False)

    for i in range(cap):
        out = call("===사용자의 자료===\n" + src + "\n\n===문답===\n" + ("\n\n".join(turns) or "(없음)") + "\n\n===정의 트리===\n" + (tree.text() or "(없음)")
                   + "\n\n===정의 트리 점검 도구의 제안===\n" + (found or "(없음)") + "\n", system, model)
        open(os.path.join(d, "출력.md"), "a", encoding="utf-8").write(f"\n\n######## 차례 {i+1}\n" + out)
        before = tree.text(); tree.apply(sec(out, "정의")); turns.append("질문: " + sec(out, "질문") + "\n답변: " + sec(out, "답변")); found = ""; save()
        if "===점검===" in out and tree.defs:
            checks += 1; found = tool(tree_path)
        log.append({"차례": i + 1, "초": round(time.time() - t0), "정의": len(tree.defs), "정의 문장": sum(len(x[2]) for x in tree.defs), "점검": checks}); save()
        if "===대기===" in out:
            # 사용자의 말을 대기하면 사용자가 이어서 작성하라고 답한 것으로 한다. 정의 트리가 바뀌지 않은 실험 차례에서 대기하면 끝낸다.
            if tree.text() == before: break
            turns.append("사용자: 이어서 작성해 주세요."); go += 1
    mins = round((time.time() - t0) / 60, 1)
    # 채점은 사용자의 자료가 시나리오일 때만 뜻이 있다. 모델은 늘 opus.
    g = call(open(os.path.join(HERE, "채점.md"), encoding="utf-8").read().replace("{{시나리오}}", scenario).replace("{{문답}}", "\n\n".join(turns)).replace("{{정리}}", tree.text()), "너는 채점자이다.", "opus")
    open(os.path.join(d, "채점.md"), "w", encoding="utf-8").write(g)
    res = {"모델": model, "바른": sec(g, "바른 수"), "지어낸": sec(g, "지어낸 수"), "분": mins, "차례": len(log), "점검": checks,
           "정의": log[-1]["정의"], "정의 문장": log[-1]["정의 문장"], "프로그램이 놓은 정의": tree.placed, "이어서 작성": go}
    json.dump(res, open(os.path.join(d, "결과.json"), "w"), ensure_ascii=False); print(res)


if __name__ == "__main__":
    main()
