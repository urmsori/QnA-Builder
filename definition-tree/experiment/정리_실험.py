#!/usr/bin/env python3
"""문답 빌더 실험 프로그램.

`definition-tree/qna-builder-experiment/정의_트리`를 보고 만들었고 같은 폴더의 `인스턴스.md`를 읽어 쓴다.

    python3 정리_실험.py 맡김 <실험 대상 글> <시나리오> <실험 결과 폴더> [모델] [차례 상한]
    python3 정리_실험.py 문답 <실험 대상 글> <시나리오> <실험 결과 폴더> [모델] [차례 상한]
    python3 정리_실험.py 비교 <폴더>...
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
TREES = os.path.dirname(HERE)
INSTANCE = os.path.join(TREES, "qna-builder-experiment", "인스턴스.md")
GRADE_GUIDE = os.path.join(HERE, "채점.md")
USAGE = __doc__.split("\n\n", 2)[2].rstrip()
WAYS = {"맡김": "맡긴 정리", "문답": "문답 정리"}
TEXTS = ("아이디어 트리", "정의 트리", "인스턴스")
EMPTY = "(없음)"
# 실험 대상 글에 든 사용자의 정보가 호출로 새지 않게 지우는 환경 변수와 추론 설정. 이전 프로그램에서 가져왔다.
REMOVED_ENV = ("CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID",
               "CLAUDE_CODE_REMOTE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER")
BODY = '{"output_config":{"effort":"low"}}'


class Blocked(Exception):
    """실험 LLM 호출이 끝내 실패한 일."""


def read(path):
    if os.path.isdir(path):
        sys.path.insert(0, TREES)
        import tree
        return tree.read_dir(path) + "\n"
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


# ---------------------------------------------------------------- 인스턴스

def instance():
    """인스턴스.md에서 읽은 (표의 값, 붙임 글)."""
    values, attach, name, block = {}, {}, None, None
    for line in read(INSTANCE).split("\n"):
        if block is not None:
            if line.startswith("```"):
                attach[name], block = "\n".join(block), None
            else:
                block.append(line)
        elif line.startswith("### "):
            name = line[4:].strip()
        elif line.startswith("```") and name:
            block = []
        elif line.startswith("| ") and not line.startswith("|---"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 2:
                values[cells[0]] = cells[1]
    return values, attach


# ---------------------------------------------------------------- 실험 LLM 호출

def call(system, text, model, values, log):
    folder = tempfile.mkdtemp(prefix="실험_")
    path = os.path.join(folder, "시스템_프롬프트.md")
    write(path, system)
    env = {k: v for k, v in os.environ.items() if k not in REMOVED_ENV}
    env["CLAUDE_CODE_EXTRA_BODY"] = BODY
    command = ["claude", "-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", path, "--model", model]
    tries, timeout = int(values["호출 재시도"]), int(values["호출 제한 시간"])
    for attempt in range(1, tries + 1):
        try:
            done = subprocess.run(command, input=text, capture_output=True, text=True, encoding="utf-8",
                                  cwd=folder, env=env, timeout=timeout)
            if done.returncode == 0 and (done.stdout or "").strip():
                return done.stdout.strip()
            out = (done.stdout or "") + (done.stderr or "")
        except subprocess.TimeoutExpired:
            out = "제한 시간 %d초 넘김" % timeout
        except OSError as error:
            out = str(error)
        log("실험 LLM 호출 실패 (%s, 시도 %d): %s" % (model, attempt, out[:200].replace("\n", " ")))
        if attempt < tries:
            time.sleep(attempt * 10)
    raise Blocked(out[:300])


def below(text, attach):
    return text + ("\n" if text.endswith("\n") else "\n\n") + "---\n" + attach + "\n"


def sections(answer):
    """답의 섹션 이름과 내용. ===이름=== 줄로 나눈다."""
    found, name = {}, None
    for line in answer.split("\n"):
        m = re.match(r"^===\s*(.+?)\s*===\s*$", line)
        if m:
            name = m.group(1)
            found[name] = []
        elif name is not None:
            found[name].append(line)
    return {k: "\n".join(v).strip() for k, v in found.items()}


def input_text(parts):
    return "\n\n".join("===%s===\n%s" % (n, c if c.strip() else EMPTY) for n, c in parts) + "\n"


# ---------------------------------------------------------------- 시나리오

def areas(scenario):
    found, current = [], None
    for line in scenario.split("\n"):
        if line.startswith("## "):
            current = [line[3:].strip(), []]
            found.append(current)
        elif current is not None:
            current[1].append(line)
    return found


def material(scenario):
    """맡긴 정리에서 자료로 한 번에 주는 글. 하려는 것과 번호가 붙은 사정과 함께 건넨 글."""
    picked = []
    for name, body in areas(scenario):
        if name.startswith("답변자가 처음 하는 말"):
            picked.append("## 하려는 것\n" + "\n".join(body).strip("\n"))
        elif name.startswith("답변자의 사정"):
            picked.append("\n".join(["## 사정"] + [l for l in body if re.match(r"\d+\.", l)]))
        elif name.startswith("문답 중간에 주는 자료"):
            text = "\n".join(body)
            m = re.search(r"```.*?```", text, flags=re.S)
            picked.append("## 함께 건넨 글\n" + (m.group(0) if m else text.strip("\n")))
    return "\n\n".join(picked) if picked else scenario


def first_words(scenario):
    for name, body in areas(scenario):
        if name.startswith("답변자가 처음 하는 말"):
            return "\n".join(body).strip().strip('"')
    return ""


# ---------------------------------------------------------------- 잰 값

def measure(texts):
    counts, current = [], None
    for line in texts["정의 트리"].split("\n"):
        if re.match(r"#{1,6} ", line):
            counts.append(0)
        elif line.startswith("- ") and counts:
            counts[-1] += 1
    ideas = [l for l in texts["아이디어 트리"].split("\n") if l.strip().startswith("- ")]
    return {
        "정의": len(counts),
        "정의 문장": sum(counts),
        "가장 긴 정의": max(counts) if counts else 0,
        "아이디어": len(ideas),
        "질문으로 남은 아이디어": sum(1 for l in ideas if l.rstrip().endswith("?")),
        "인스턴스 줄": sum(1 for l in texts["인스턴스"].split("\n") if l.strip()),
    }


def number(text):
    m = re.search(r"-?\d+", str(text))
    return int(m.group(0)) if m else None


# ---------------------------------------------------------------- 실험 실행

def run(way, target, scenario_path, folder, model, limit):
    values, attach = instance()
    scenario = read(scenario_path)
    os.makedirs(folder, exist_ok=True)
    at = lambda name: os.path.join(folder, name)
    log = lambda line: (sys.stderr.write(line + "\n"), sys.stderr.flush())
    texts = {name: "" for name in TEXTS}
    talk, turns, blocked, start = [], 0, "", time.time()
    given = material(scenario) if way == "맡김" else ""
    if way == "문답":
        talk.append("사용자: " + first_words(scenario))
    write(at("출력.md"), "")

    def save():
        for name in TEXTS:
            write(at(name.replace(" ", "_") + ".md"), texts[name] + "\n")
        write(at("문답.md"), "\n\n".join(talk) + "\n")

    try:
        for turn in range(1, limit + 1):
            turns, before = turn, dict(texts)
            system = below(read(target), attach[WAYS[way] + "의 문답 빌더 역할"])
            parts = ([("사용자의 자료", given)] if way == "맡김" else []) + [("문답", "\n\n".join(talk))] + [(n, texts[n]) for n in TEXTS]
            answer = call(system, input_text(parts), model, values, log)
            with open(at("출력.md"), "a", encoding="utf-8") as f:
                f.write("\n######## 차례 %d\n%s\n" % (turn, answer))
            got = sections(answer)
            for name in TEXTS:
                if got.get(name):
                    texts[name] = got[name]
            if got.get("질문") or got.get("답변"):
                talk.append("질문: %s\n답변: %s" % (got.get("질문", ""), got.get("답변", "")))
            if got.get("말"):
                talk.append("문답 빌더: " + got["말"])
            save()
            m = measure(texts)
            log("차례 %d: 아이디어 %d, 정의 %d, 정의 문장 %d, 인스턴스 줄 %d" % (turn, m["아이디어"], m["정의"], m["정의 문장"], m["인스턴스 줄"]))
            waiting = values["대기 표시"] in answer
            if waiting and texts == before:
                break
            if way == "맡김":
                if waiting:
                    talk.append(values["이어서 작성하라는 말"])
            elif got.get("말"):
                reply = call(below(scenario, attach["사용자 역할"]), got["말"] + "\n", values_model(values, "사용자 역할"), values, log)
                talk.append("사용자: " + reply)
            elif waiting:
                talk.append(values["이어서 작성하라는 말"])
            save()
    except Blocked as error:
        blocked = str(error)
    minutes = round((time.time() - start) / 60, 1)

    result = {"실험 대상 글": os.path.abspath(target), "시나리오": os.path.splitext(os.path.basename(scenario_path))[0],
              "진행 방식": WAYS[way], "모델": model, "막힘": bool(blocked), "분": minutes, "차례": turns}
    result.update(measure(texts))
    if blocked:
        write(at("막힘.md"), blocked + "\n")
    elif texts["정의 트리"].strip():
        fill = {"{{시나리오}}": scenario, "{{문답}}": "\n\n".join(talk),
                "{{정리}}": "[정의 트리]\n%s\n\n[인스턴스]\n%s" % (texts["정의 트리"], texts["인스턴스"] or EMPTY)}
        guide = re.sub(r"\{\{(?:시나리오|문답|정리)\}\}", lambda m: fill[m.group(0)], read(GRADE_GUIDE))
        try:
            graded = call(attach["채점 역할"], guide, values_model(values, "채점 역할"), values, log)
            write(at("채점.md"), graded + "\n")
            got = sections(graded)
            result["바른"], result["지어낸"] = number(got.get("바른 수")), number(got.get("지어낸 수"))
        except Blocked as error:
            result["막힘"] = True
            write(at("막힘.md"), str(error) + "\n")
    save()
    write(at("결과.json"), json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


def values_model(values, role):
    return values[role]


# ---------------------------------------------------------------- 비교

KEYS = ("바른", "지어낸", "아이디어", "질문으로 남은 아이디어", "정의", "정의 문장", "가장 긴 정의", "인스턴스 줄", "분")


def compare(folders):
    groups = {}
    for folder in folders:
        for path in sorted(glob.glob(os.path.join(glob.escape(folder), "**", "결과.json"), recursive=True)):
            r = json.loads(read(path))
            if "진행 방식" not in r:
                continue
            key = (os.path.basename(os.path.dirname(r["실험 대상 글"])) + "/" + os.path.basename(r["실험 대상 글"]),
                   r["시나리오"], r["진행 방식"], r["모델"], folder)
            groups.setdefault(key, []).append(r)
    print("| 폴더 | 실험 대상 글 | 시나리오 | 진행 방식 | 모델 | 횟수 | 막힘 | " + " | ".join(KEYS) + " |")
    print("|" + "---|" * (7 + len(KEYS)))
    for key, rows in sorted(groups.items()):
        done = [r for r in rows if not r["막힘"]]
        cells = []
        for k in KEYS:
            got = [r[k] for r in done if r.get(k) is not None]
            cells.append("-" if not got else (str(got[0]) if min(got) == max(got) else "%s~%s" % (min(got), max(got))))
        print("| %s | %s | %s | %s | %s | %d | %d | %s |" % (key[4], key[0], key[1], key[2], key[3], len(rows), len(rows) - len(done), " | ".join(cells)))


def main(argv):
    if len(argv) >= 2 and argv[0] == "비교":
        return compare(argv[1:])
    if not (4 <= len(argv) <= 6 and argv[0] in WAYS):
        sys.exit(USAGE)
    values, _ = instance()
    model = argv[4] if len(argv) > 4 else values["문답 빌더 역할"]
    try:
        limit = int(argv[5]) if len(argv) > 5 else int(values["차례 상한"])
    except ValueError:
        sys.exit(USAGE)
    run(argv[0], argv[1], argv[2], argv[3], model, limit)


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except OSError as error:
        sys.exit("오류: %s" % error)
