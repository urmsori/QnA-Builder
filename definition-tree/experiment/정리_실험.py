#!/usr/bin/env python3
"""문답 빌더 실험 프로그램.

`definition-tree/qna-builder-experiment`의 정의 트리를 보고 만들었다. 역할, 진행 방식, 실험 글, 잰 값, 결과 파일, 기본값은
같은 폴더의 `인스턴스.md`에서 읽는다.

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
USAGE = __doc__.split("\n\n", 2)[2].rstrip()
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

def cells(line):
    return [c.strip().strip("`") for c in line.strip().strip("|").split("|")]


def instance(path=None):
    """인스턴스 파일에서 읽은 (정의마다의 인스턴스, 표 아래의 긴 값).

    인스턴스가 여럿인 정의는 {이름: {속성: 값}}이고 하나뿐인 정의는 {속성: 값}이다."""
    tables, long, definition, header, name, block = {}, {}, None, None, None, None
    for line in read(path or INSTANCE).split("\n"):
        if block is not None:
            if line.startswith("```"):
                long[name], block = "\n".join(block), None
            else:
                block.append(line)
        elif line.startswith("## "):
            definition, header = line[3:].strip(), None
            tables[definition] = {}
        elif line.startswith("### "):
            name = line[4:].strip()
        elif line.startswith("```") and name:
            block = []
        elif line.startswith("|---"):
            continue
        elif line.startswith("|") and definition:
            row = cells(line)
            if header is None:
                header = row
            elif header[0] == "속성":
                tables[definition][row[0]] = row[1]
            else:
                tables[definition][row[0]] = dict(zip(header[1:], row[1:]))
        else:
            header = None
    return tables, long


def names(value):
    return [v.strip() for v in value.split(",") if v.strip()]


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
            m = re.search(r"^```.*?^```", text, flags=re.S | re.M)
            picked.append("## 함께 건넨 글\n" + (m.group(0) if m else text.strip("\n")))
    return "\n\n".join(picked) if picked else scenario


def first_words(scenario):
    for name, body in areas(scenario):
        if name.startswith("답변자가 처음 하는 말"):
            return "\n".join(body).strip().strip('"')
    return ""


# ---------------------------------------------------------------- 잰 값

def bullets(text):
    return [l for l in text.split("\n") if l.strip().startswith("- ")]


def rows(text):
    """표의 줄. 칸 이름 줄과 그 아래의 구분 줄은 뺀다."""
    found, lines = [], text.split("\n")
    for i, line in enumerate(lines):
        if not line.startswith("|") or line.startswith("|---"):
            continue
        if i + 1 < len(lines) and lines[i + 1].startswith("|---"):
            continue
        found.append(cells(line))
    return found


def longest(text):
    counts = []
    for line in text.split("\n"):
        if re.match(r"#{1,6} ", line):
            counts.append(0)
        elif line.startswith("- ") and counts:
            counts[-1] += 1
    return max(counts) if counts else 0


# 세는 내용의 말과 세는 방법. 인스턴스 표의 "세는 내용"에 이 말을 쓴다. 다른 말은 재는 글의 섹션 이름으로 읽는다.
COUNTS = {
    "제목 줄": lambda text: sum(1 for l in text.split("\n") if re.match(r"#{1,6} ", l)),
    "목록 줄": lambda text: len(bullets(text)),
    "물음표가 든 목록 줄": lambda text: sum(1 for l in bullets(text) if "?" in l),
    "제목 하나에 달린 가장 많은 목록 줄": longest,
    "표의 줄": lambda text: len(rows(text)),
    "값이 ?인 칸": lambda text: sum(1 for r in rows(text) for c in r[1:] if c == "?"),
}


def number(text):
    m = re.search(r"-?\d+", str(text))
    return int(m.group(0)) if m else None


def measure(tables, texts):
    """잰 값의 인스턴스마다 재는 글에서 센 수. 재는 글이 없으면 그 값은 뺀다."""
    found = {}
    for name, row in tables["잰 값"].items():
        text = texts.get(row["재는 글"])
        if text is None:
            continue
        count = COUNTS.get(row["세는 내용"])
        found[name] = count(text) if count else number(sections(text).get(row["세는 내용"]))
    return found


# ---------------------------------------------------------------- 실험 실행

def run(way_name, target, scenario_path, folder, model, limit):
    tables, long = instance()
    way, roles, values = tables["진행 방식"][way_name], tables["역할"], tables["실험 실행"]
    text_names = list(tables["실험 글"])
    section = {n: tables["실험 글"][n]["섹션 이름"] for n in text_names}
    scenario = read(scenario_path)
    os.makedirs(folder, exist_ok=True)
    at = lambda name: os.path.join(folder, name)
    result_file = lambda name: at(tables["결과 파일"][name]["파일 이름"])
    log = lambda line: (sys.stderr.write(line + "\n"), sys.stderr.flush())
    texts = {name: "" for name in text_names}
    talk, turns, blocked, start = [], 0, "", time.time()
    given = material(scenario) if way["처음 주는 내용"] == "시나리오의 자료" else ""
    if way["처음 주는 내용"] == "시나리오의 첫 말":
        talk.append("사용자: " + first_words(scenario))
    answerer = roles.get(way["사용자의 답"])
    write(result_file("차례의 답"), "")

    def received(role, attach):
        base = {"실험 대상 글": lambda: read(target), "시나리오": lambda: scenario}.get(role["받는 글"])
        return below(base(), attach) if base else attach

    def save():
        for name in text_names:
            write(at(tables["실험 글"][name]["파일 이름"]), texts[name] + "\n")
        write(result_file("실험 문답"), "\n\n".join(talk) + "\n")

    try:
        for turn in range(1, limit + 1):
            turns, before = turn, dict(texts)
            parts = ([("사용자의 자료", given)] if given else []) + [("문답", "\n\n".join(talk))] + [(section[n], texts[n]) for n in text_names]
            answer = call(received(roles["문답 빌더 역할"], long[way["붙임 글"]]), input_text(parts), model, values, log)
            with open(result_file("차례의 답"), "a", encoding="utf-8") as f:
                f.write("\n######## 차례 %d\n%s\n" % (turn, answer))
            got = sections(answer)
            for name in text_names:
                if got.get(section[name]):
                    texts[name] = got[section[name]]
            if got.get("질문") or got.get("답변"):
                talk.append("질문: %s\n답변: %s" % (got.get("질문", ""), got.get("답변", "")))
            if got.get("말"):
                talk.append("문답 빌더: " + got["말"])
            save()
            log("차례 %d: %s" % (turn, ", ".join("%s %s" % kv for kv in measure(tables, texts).items())))
            waiting = values["대기 표시"] in answer
            if waiting and texts == before:
                break
            if answerer and got.get("말"):
                reply = call(received(answerer, long[answerer["붙임 글"]]), got["말"] + "\n", answerer["모델"], values, log)
                talk.append("사용자: " + reply)
            elif waiting:
                talk.append(values["이어서 작성하라는 말"])
            save()
    except Blocked as error:
        blocked = str(error)
    minutes = round((time.time() - start) / 60, 1)

    result = {"실험 대상 글": os.path.abspath(target), "시나리오": os.path.splitext(os.path.basename(scenario_path))[0],
              "진행 방식": way_name, "모델": model, "막힘": bool(blocked), "분": minutes, "차례": turns}
    grading, graded = tables["채점"], None
    if blocked:
        write(result_file("막힘"), blocked + "\n")
    elif any(texts[n].strip() for n in names(grading["견주는 실험 글"])):
        fill = {"{{시나리오}}": scenario, "{{문답}}": "\n\n".join(talk),
                "{{정리}}": "\n\n".join("[%s]\n%s" % (n, texts[n] or EMPTY) for n in names(grading["견주는 실험 글"]))}
        guide = re.sub(r"\{\{(?:시나리오|문답|정리)\}\}", lambda m: fill[m.group(0)], read(os.path.join(TREES, grading["채점 안내"])))
        grader = roles["채점 역할"]
        try:
            graded = call(received(grader, long[grader["붙임 글"]]), guide, grader["모델"], values, log)
            write(result_file("채점"), graded + "\n")
        except Blocked as error:
            result["막힘"] = True
            write(result_file("막힘"), str(error) + "\n")
    result.update(measure(tables, dict(texts, **({"채점": graded} if graded is not None else {}))))
    save()
    write(result_file("결과"), json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


# ---------------------------------------------------------------- 비교

def compare(folders):
    tables, _ = instance()
    keys = list(tables["잰 값"]) + ["분"]
    result_name = tables["결과 파일"]["결과"]["파일 이름"]
    groups = {}
    for folder in folders:
        for path in sorted(glob.glob(os.path.join(glob.escape(folder), "**", result_name), recursive=True)):
            r = json.loads(read(path))
            if "진행 방식" not in r:
                continue
            key = (os.path.basename(os.path.dirname(r["실험 대상 글"])) + "/" + os.path.basename(r["실험 대상 글"]),
                   r["시나리오"], r["진행 방식"], r["모델"], folder)
            groups.setdefault(key, []).append(r)
    print("| 폴더 | 실험 대상 글 | 시나리오 | 진행 방식 | 모델 | 횟수 | 막힘 | " + " | ".join(keys) + " |")
    print("|" + "---|" * (7 + len(keys)))
    for key, rows in sorted(groups.items()):
        done = [r for r in rows if not r["막힘"]]
        cells = []
        for k in keys:
            got = [r[k] for r in done if r.get(k) is not None]
            cells.append("-" if not got else (str(got[0]) if min(got) == max(got) else "%s~%s" % (min(got), max(got))))
        print("| %s | %s | %s | %s | %s | %d | %d | %s |" % (key[4], key[0], key[1], key[2], key[3], len(rows), len(rows) - len(done), " | ".join(cells)))


def main(argv):
    if len(argv) >= 2 and argv[0] == "비교":
        return compare(argv[1:])
    tables, _ = instance()
    ways = {row["명령에 쓰는 말"]: name for name, row in tables["진행 방식"].items()}
    if not (4 <= len(argv) <= 6 and argv[0] in ways):
        sys.exit(USAGE)
    model = argv[4] if len(argv) > 4 else tables["역할"]["문답 빌더 역할"]["모델"]
    try:
        limit = int(argv[5]) if len(argv) > 5 else int(tables["실험 실행"]["차례 상한"])
    except ValueError:
        sys.exit(USAGE)
    run(ways[argv[0]], argv[1], argv[2], argv[3], model, limit)


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except OSError as error:
        sys.exit("오류: %s" % error)
