"""빠른 돌리기. 문답 빌더는 고친 정의만 내고 프로그램이 정의 트리에 갈아 끼운다. 추론 끔. 점검은 답변 10번마다.
python3 fast.py <단일|멀티> <시나리오.md> <결과 폴더> [답변 상한]"""
BM = "opus"
import os, re, subprocess, sys, tempfile, time, json
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = tempfile.mkdtemp(prefix="exp_")
LEAK = {"CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID", "CLAUDE_CODE_REMOTE",
        "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER"}
NOTE = open(os.environ.get("NOTE", os.path.join(HERE, "..", "노트.md")), encoding="utf-8").read()
ROLES = {"단일": {"all": "문답 빌더"},
         "멀티": {"ask": "문답 빌더의 문답", "write": "정의 트리 작성, 정의 트리 수정", "check": "정의 트리 점검"}}
ASK = " 정의 트리 점검을 하려면 ===점검=== 줄을 낸다."
EDIT = "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. 삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다."
IO = {"all": "입력으로 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다. " + EDIT + " ===말=== 아래에 사용자에게 할 말을 낸다." + ASK,
      "write": "입력으로 문답, 지금의 정의 트리, 정의 트리 점검의 결과를 받는다. " + EDIT + ASK,
      "ask": "입력으로 문답, 지금의 정의 트리, 정의 트리 점검의 결과를 받는다. ===말=== 아래에 사용자에게 할 말을 낸다." + ASK,
      "check": "입력으로 정의 트리와 정의 트리 점검 도구의 제안을 받는다. ===점검=== 아래에 정의 트리에 어긋나는 자리를 한 줄에 하나씩 낸다."}

def call(prompt, system, model, timeout=300):
    env = {k: v for k, v in os.environ.items() if k not in LEAK}
    env["CLAUDE_CODE_EXTRA_BODY"] = '{"thinking":{"type":"disabled"}}' if model == "haiku" else '{"output_config":{"effort":"low"}}'
    if model == "haiku": env["CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS"] = "1"
    fd, path = tempfile.mkstemp(suffix=".md", dir=WORK)
    with os.fdopen(fd, "w", encoding="utf-8") as f: f.write(system)
    for n in range(5):
        try:
            r = subprocess.run(["claude", "-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", path, "--model", model],
                               input=prompt, text=True, capture_output=True, timeout=timeout, cwd=WORK, env=env)
            if r.returncode == 0 and r.stdout.strip(): return r.stdout.strip()
            sys.stderr.write(f"retry {n+1}: rc={r.returncode} {r.stderr[:200]} {r.stdout[:200]}\n")
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"timeout {n+1}\n")
        time.sleep(10 * (n + 1))
    raise RuntimeError("call failed")

def sec(text, name):
    m = re.search(r"^===\s*" + re.escape(name) + r"\s*===\s*$(.*?)(?=^===.*===\s*$|\Z)", text, re.M | re.S)
    return m.group(1).strip() if m else ""

def system(mine, io):
    return NOTE + f"\n\n---\n너는 문답 빌더이다. 맡은 정의는 {mine}.\n{IO[io]}\n"

def plain(s): return re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)

class Tree:
    def __init__(self): self.defs = []  # [level, name, [sentences]]
    def text(self): return "\n\n".join("#" * l + " " + n + "\n" + "\n".join(s) for l, n, s in self.defs)
    def apply(self, text):
        cur = None; got = []
        for raw in text.splitlines():
            m = re.match(r"^(#{1,6})\s+(.+?)\s*$", raw)
            if m: cur = [len(m.group(1)), m.group(2), []]; got.append(cur)
            elif cur and raw.strip().startswith("- "): cur[2].append(raw.strip())
            elif cur and raw.strip() == "(삭제)": cur.append(1)
        for g in got:
            l, n, s = g[:3]; rm = len(g) > 3
            i = next((k for k, d in enumerate(self.defs) if d[1] == n), None)
            if i is not None:
                if rm and i > 0: del self.defs[i]
                elif s: self.defs[i][2] = s
                continue
            if rm: continue
            if not self.defs: self.defs.append([1, n, s]); continue
            # 바로 위 정의: 정의 문장에 이 이름을 쓴 정의. 없으면 맨 위 정의.
            p = next((k for k, d in enumerate(self.defs) if any(n in plain(x) for x in d[2])), 0)
            lv = self.defs[p][0] + 1; j = p + 1
            while j < len(self.defs) and self.defs[j][0] > self.defs[p][0]: j += 1
            self.defs.insert(j, [min(lv, 6), n, s])

def tool(tree, d):
    p = os.path.join(d, "정의_트리.md")
    r = subprocess.run([sys.executable, os.path.join(HERE, "..", "점검", "정의_이름_쓰임_점검.py"), p], text=True, capture_output=True)
    return (r.stdout or r.stderr).strip()[:5000]

def main():
    kind, scen_path, d = sys.argv[1:4]; cap = int(sys.argv[4]) if len(sys.argv) > 4 else 60
    os.makedirs(d, exist_ok=True); scen = open(scen_path, encoding="utf-8").read()
    first = re.search(r"## 답변자가 처음 하는 말\s*\n\"?(.+?)\"?\s*\n", scen).group(1)
    ans_sys = scen + "\n\n---\n너는 이 글의 답변자이다. 상대가 방금 한 말에 답하는 답변자의 말만 낸다.\n"
    roles = ROLES[kind]; turns = [f"사용자: {first}"]; tree = Tree(); found = ""; checks = 0; log = []; t0 = time.time(); fc = None
    pool = ThreadPoolExecutor(4)
    def save():
        open(os.path.join(d, "정의_트리.md"), "w", encoding="utf-8").write(tree.text() + "\n")
        open(os.path.join(d, "문답.md"), "w", encoding="utf-8").write("\n\n".join(turns) + "\n")
        json.dump(log, open(os.path.join(d, "자람.json"), "w"))
    for i in range(cap):
        base = "===문답===\n" + "\n\n".join(turns) + "\n\n===정의 트리===\n" + (tree.text() or "(없음)") + "\n"
        if kind == "단일":
            out = call(base + "\n===정의 트리 점검 도구의 제안===\n" + (found or "(없음)") + "\n", system(roles["all"], "all"), BM)
            tree.apply(sec(out, "정의")); say = sec(out, "말") or out; found = ""; want = "===점검===" in out
        else:
            if fc and fc.done(): found = fc.result(); fc = None
            fw = pool.submit(call, base + "\n===정의 트리 점검의 결과===\n" + (found or "(없음)") + "\n", system(roles["write"], "write"), BM)
            fa = pool.submit(call, base + "\n===정의 트리 점검의 결과===\n" + (found or "(없음)") + "\n", system(roles["ask"], "ask"), BM); found = ""
            a = fa.result(); w = fw.result(); say = sec(a, "말") or a; tree.apply(sec(w, "정의")); want = "===점검===" in a + w
        save(); turns.append(f"문답 빌더: {say}")
        checks += want
        if want and tree.defs and not fc:
            t = tool(tree, d)
            if kind == "단일": found = t
            else: fc = pool.submit(lambda x=tree.text(), t=t: sec(call("===정의 트리===\n" + x + "\n\n===정의 트리 점검 도구의 제안===\n" + t + "\n", system(roles["check"], "check"), BM), "점검"))
        past = "\n\n".join(turns[:-1]).replace("사용자:", "답변자:").replace("문답 빌더:", "상대:")
        ans = call("===지금까지의 문답===\n" + past + "\n\n===상대가 공유한 정의 트리===\n" + (tree.text() or "(없음)") + "\n\n===상대가 방금 한 말===\n" + say + "\n", ans_sys, "haiku")
        turns.append(f"사용자: {ans}")
        log.append({"답변": i + 1, "초": round(time.time() - t0), "정의": len(tree.defs), "문장": sum(len(x[2]) for x in tree.defs), "점검": checks})
        save()
    run = round((time.time() - t0) / 60, 1)
    g = call(open(os.path.join(HERE, "채점.md"), encoding="utf-8").read().replace("{{시나리오}}", scen).replace("{{문답}}", "\n\n".join(turns)).replace("{{정리}}", tree.text()), "너는 채점자이다.", "sonnet", 900)
    open(os.path.join(d, "채점.md"), "w", encoding="utf-8").write(g)
    res = {"꼴": kind, "바른": sec(g, "바른 수"), "나온": sec(g, "나온 수"), "지어낸": sec(g, "지어낸 수"), "분": run, "점검": checks,
           "정의": log[-1]["정의"], "문장": log[-1]["문장"], "도구": tool(tree, d).split("\n")[0]}
    json.dump(res, open(os.path.join(d, "결과.json"), "w"), ensure_ascii=False); print(res)
main()
