"""실험 프로그램이 함께 쓰는 부분.

실험 LLM 호출, 실험 프롬프트, 실험 입력 글, 실험 답 구역, 실험 정의 트리, 정의 구역 반영,
실험 점검 제안, 시나리오 자료, 시나리오 첫 말, 채점, 정의와 정의 문장 세기를 담는다.
Python에 딸린 기능만 쓴다.
"""
import atexit
import glob
import json
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
TARGET = os.path.join(ROOT, "definition-tree", "qna-builder", "정의_트리")
CHECK_TOOL = os.path.join(ROOT, "skill", "src", "scripts", "정의_이름_쓰임_점검.py")
GRADE_GUIDE = os.path.join(HERE, "채점.md")

CHECK_MARK = "===점검==="
WAIT_MARK = "===대기==="
CONTINUE = "사용자: 이어서 작성해 주세요."
EMPTY = "(없음)"

REMOVED_ENV = (
    "CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID",
    "CLAUDE_CODE_REMOTE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION",
    "CLAUDE_CODE_SESSION_OWNER",
)
BODY = '{"output_config":{"effort":"low"}}'
OFF_BODY = '{"thinking":{"type":"disabled"}}'
TRIES = 5

GRADER_SYSTEM = "너는 채점자이다."

# 붙임 안내 문장 가운데 여러 실험 붙임 글이 함께 쓰는 넷
SAY_DEFINITION = "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다."
SAY_DELETE = "삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다."
SAY_TALK = "===말=== 아래에 사용자에게 할 말을 낸다."
SAY_CHECK = "정의 트리 점검을 하려면 ===점검=== 줄을 낸다."

SOLO_ATTACH = ("문답 빌더", [
    "입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다.",
    "혼자 묻고 혼자 답한다.",
    "===질문=== 아래에 질문을, ===답변=== 아래에 그 답변을 낸다.",
    SAY_DEFINITION,
    "정의 이름 줄은 정의 트리 레벨만큼 #를 붙여 낸다.",
    "정의는 그 바로 위 정의의 정의 이름 줄 아래에 낸다.",
    "바로 위 정의를 고치지 않으면 그 정의 이름 줄만 낸다.",
    SAY_DELETE,
    SAY_CHECK,
    "사용자의 말을 대기하려면 ===대기=== 줄을 낸다.",
])
SINGLE_ATTACH = ("문답 빌더", [
    "입력으로 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다.",
    SAY_DEFINITION, SAY_DELETE, SAY_TALK, SAY_CHECK,
])
_MULTI_FIRST = "입력으로 문답, 지금의 정의 트리, 정의 트리 점검의 결과를 받는다."
MULTI_WRITER_ATTACH = ("정의 트리 작성, 정의 트리 수정", [_MULTI_FIRST, SAY_DEFINITION, SAY_DELETE, SAY_CHECK])
MULTI_ASKER_ATTACH = ("문답 빌더의 문답", [_MULTI_FIRST, SAY_TALK, SAY_CHECK])
MULTI_CHECKER_ATTACH = ("정의 트리 점검", [
    "입력으로 정의 트리와 정의 트리 점검 도구의 제안을 받는다.",
    "===점검=== 아래에 정의 트리에 어긋나는 자리를 한 줄에 하나씩 낸다.",
])
USER_ATTACH = "너는 이 글의 답변자이다. 상대가 방금 한 말에 답하는 답변자의 말만 낸다."

GRADE_SECTIONS = ("숨은 사정", "바른 수", "나온 수", "지어낸 것", "지어낸 수", "여러 개 물음", "다시 물음", "어려운 말", "관찰")


class ExperimentError(Exception):
    """실험 프로그램이 오류로 끝나야 하는 일."""


def read(path):
    """파일의 글. 경로가 정의 모양 디렉토리이면 md 파일 하나로 합친 글."""
    if os.path.isdir(path):
        sys.path.insert(0, os.path.join(ROOT, "definition-tree"))
        import tree
        return tree.read_dir(path) + "\n"
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def write_json(path, value):
    write(path, to_json(value) + "\n")


def to_json(value):
    return json.dumps(value, ensure_ascii=False, indent=2)


# ---------------------------------------------------------------- 실험 프롬프트

def _below(text, lines):
    """글의 끝에 빈 줄 하나를 두고 --- 줄과 그 아래 줄들을 붙인다. 글은 고치지 않는다."""
    gap = "\n" if text.endswith("\n") else "\n\n"
    return text + gap + "---\n" + "".join(line + "\n" for line in lines)


def builder_system(target_text, attach):
    """실험 대상 글 전체에 실험 붙임 글을 이은 글."""
    role, sentences = attach
    return _below(target_text, ["너는 문답 빌더이다. 맡은 정의는 %s." % role, " ".join(sentences)])


def user_system(scenario_text):
    """실험 시나리오 전체에 답변자 붙임 글을 이은 글."""
    return _below(scenario_text, [USER_ATTACH])


def input_text(sections):
    """실험 입력 글. sections는 (구역 이름, 내용)의 목록."""
    parts = []
    for name, content in sections:
        parts.append("===%s===\n%s" % (name, content if content.strip() else EMPTY))
    return "\n\n".join(parts) + "\n"


# ---------------------------------------------------------------- 실험 LLM 호출

_temp = {"dir": None, "count": 0}
_temp_lock = threading.Lock()
sleep = time.sleep     # 확인할 때 바꿔 끼울 수 있게 이름을 따로 둔다.


def _system_file(system):
    with _temp_lock:
        if _temp["dir"] is None:
            _temp["dir"] = tempfile.mkdtemp(prefix="실험_")
            atexit.register(shutil.rmtree, _temp["dir"], True)
        _temp["count"] += 1
        path = os.path.join(_temp["dir"], "시스템_프롬프트_%d.md" % _temp["count"])
    write(path, system)
    return path


def think_off(system):
    """환경 변수 THINK가 off이면 문답 빌더 구실의 호출의 추론을 끈다."""
    return (os.environ.get("THINK") == "off" and system != GRADER_SYSTEM
            and not system.endswith("---\n" + USER_ATTACH + "\n"))


def call_env(off=False):
    env = dict(os.environ)
    for name in REMOVED_ENV:
        env.pop(name, None)
    env["CLAUDE_CODE_EXTRA_BODY"] = OFF_BODY if off else BODY
    if off:
        env["CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS"] = "1"
    return env


def call(system, text, model, timeout):
    """실험 LLM 호출 한 번. 실험 LLM 답을 돌려준다."""
    path = _system_file(system)
    command = ["claude", "-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", path, "--model", model]
    for attempt in range(1, TRIES + 1):
        try:
            done = subprocess.run(command, input=text, capture_output=True, text=True, encoding="utf-8",
                                  cwd=os.path.dirname(path), env=call_env(think_off(system)), timeout=timeout)
            code, out = done.returncode, (done.stdout or "") + (done.stderr or "")
            if code == 0 and (done.stdout or "").strip():
                return done.stdout.strip()
        except subprocess.TimeoutExpired as error:
            code, out = "제한 시간 %d초 넘김" % timeout, _text(error.stdout) + _text(error.stderr)
        except OSError as error:
            code, out = "실행 못 함", str(error)
        sys.stderr.write("실험 LLM 호출 실패 (%s, 시도 %d): 종료 값 %s, 출력 %s\n" % (model, attempt, code, out[:200]))
        sys.stderr.flush()
        if attempt < TRIES:
            sleep(attempt * 10)
    raise ExperimentError("실험 LLM 호출이 다섯 번 모두 실패했습니다 (%s)." % model)


def _text(value):
    if value is None:
        return ""
    return value.decode("utf-8", "replace") if isinstance(value, bytes) else value


# ---------------------------------------------------------------- 실험 LLM 답

def section(answer, name):
    """실험 답 구역의 내용. 구역 이름 줄이 없으면 빈 글."""
    head = re.compile(r"^===\s*" + re.escape(name) + r"\s*===\s*$")
    lines = answer.split("\n")
    for i, line in enumerate(lines):
        if head.match(line):
            body = []
            for below in lines[i + 1:]:
                t = below.rstrip()
                if t.startswith("===") and t.endswith("==="):
                    break
                body.append(below)
            return "\n".join(body).strip()
    return ""


# ---------------------------------------------------------------- 실험 정의 트리

NAME_LINE = re.compile(r"^(#{1,6})\s+(\S.*)$")
LINK = re.compile(r"\[([^\[\]]*)\]\([^()]*\)")
LEVEL_LIMIT = 6


class Tree:
    """실험 정의 트리. 정의마다 [정의 트리 레벨의 수, 정의 이름, 정의 문장의 목록]."""

    def __init__(self):
        self.defs = []

    def find(self, name):
        for i, d in enumerate(self.defs):
            if d[1] == name:
                return i
        return -1

    def end(self, i):
        """i째 정의와 그 아래 정의 전체의 바로 뒤."""
        j = i + 1
        while j < len(self.defs) and self.defs[j][0] > self.defs[i][0]:
            j += 1
        return j

    def parent(self, i):
        for j in range(i - 1, -1, -1):
            if self.defs[j][0] < self.defs[i][0]:
                return j
        return -1

    def text(self):
        return "\n\n".join("\n".join(["#" * level + " " + name] + sentences) for level, name, sentences in self.defs)

    def sentence_count(self):
        return sum(len(d[2]) for d in self.defs)


def read_definition_section(text, solo):
    """정의 구역의 줄을 읽는다. 항목은 [#의 수(이름만 낸 줄은 0), 정의 이름, 정의 문장들, 삭제 표시]."""
    lines = text.split("\n")
    name_only = not any(NAME_LINE.match(line) for line in lines)
    entries = []
    for line in lines:
        stripped = line.strip()
        m = NAME_LINE.match(line)
        if m:
            entries.append([len(m.group(1)), m.group(2).strip(), [], False])
        elif stripped.startswith("- "):
            if entries:
                entries[-1][2].append(stripped)
        elif stripped == "(삭제)":
            if entries:
                entries[-1][3] = True
        elif name_only and line and line[0] not in "=`" and not line[0].isspace():
            name = stripped.strip("*").strip()
            if name:
                entries.append([0, name, [], False])
    # 정의 문장도 삭제 표시도 없는 이름만 낸 줄은 버린다.
    return [e for e in entries if e[0] or e[2] or e[3]]


def placed_parent(tree, name):
    """프로그램이 놓은 정의의 반영할 바로 위 정의."""
    for i, d in enumerate(tree.defs):
        if any(name in LINK.sub(r"\1", s) for s in d[2]):
            return i
    return 0


def apply_definitions(tree, text, solo):
    """정의 구역 반영. 프로그램이 놓은 정의의 수를 돌려준다. solo는 혼자 정리 프로그램인지."""
    entries = read_definition_section(text, solo)
    placed = 0
    for k, (hashes, name, sentences, delete) in enumerate(entries):
        i = tree.find(name)
        if delete:
            if i > 0:
                del tree.defs[i]
            continue
        given = None    # 낸 자리: 위에 있고 #가 더 적은 가장 가까운 정의 이름 줄의 정의 이름
        if solo and hashes:
            for above in reversed(entries[:k]):
                if above[0] and above[0] < hashes:
                    given = above[1]
                    break
        if i >= 0:
            if sentences:
                tree.defs[i][2] = list(sentences)
            if given is not None and i > 0:
                p = tree.find(given)
                if p >= 0 and p != tree.parent(i) and not i <= p < tree.end(i):
                    block = tree.defs[i:tree.end(i)]
                    del tree.defs[i:tree.end(i)]
                    p = tree.find(given)
                    change = tree.defs[p][0] + 1 - block[0][0]
                    for d in block:
                        d[0] = max(1, min(LEVEL_LIMIT, d[0] + change))
                    at = tree.end(p)
                    tree.defs[at:at] = block
            continue
        if not tree.defs:
            tree.defs.append([1, name, list(sentences)])
            continue
        p = tree.find(given) if given is not None else -1
        if p < 0:
            p = placed_parent(tree, name)
            placed += 1
        tree.defs.insert(tree.end(p), [min(LEVEL_LIMIT, tree.defs[p][0] + 1), name, list(sentences)])
    return placed


# ---------------------------------------------------------------- 실험 점검 제안

def check_suggestion(tree_path):
    """정의 이름 쓰임 점검 도구가 정의_트리.md를 읽고 낸 제안."""
    done = subprocess.run([sys.executable, CHECK_TOOL, tree_path], capture_output=True, text=True, encoding="utf-8")
    out = done.stdout if (done.stdout or "").strip() else (done.stderr or "")
    return out.strip()[:5000]


# ---------------------------------------------------------------- 실험 시나리오

def scenario_material(scenario_text):
    """시나리오 자료."""
    areas, current = [], None
    for line in scenario_text.split("\n"):
        if line.startswith("## "):
            current = [line[3:].strip(), []]
            areas.append(current)
        elif current is not None:
            current[1].append(line)
    picked = []
    for name, body in areas:
        if name.startswith("답변자가 처음 하는 말"):
            picked.append("## 하려는 것\n" + "\n".join(body).strip("\n"))
        elif name.startswith("답변자의 사정"):
            picked.append("\n".join(["## 사정"] + [line for line in body if re.match(r"\d+\.", line)]))
        elif name.startswith("문답 중간에 주는 자료"):
            picked.append("## 함께 건넨 글\n" + _first_code_block(body))
    if not picked:
        return scenario_text
    return "\n\n".join(picked)


def _first_code_block(body):
    for i, line in enumerate(body):
        if line.startswith("```"):
            for j in range(i + 1, len(body)):
                if body[j].startswith("```"):
                    return "\n".join(body[i:j + 1])
            return "\n".join(body[i:]).rstrip("\n")
    return "\n".join(body).strip("\n")


def first_words(scenario_text):
    """시나리오 첫 말. 앞뒤의 큰따옴표를 뗀 글."""
    lines = scenario_text.split("\n")
    for i, line in enumerate(lines):
        if line.startswith("## 답변자가 처음 하는 말") and i + 1 < len(lines):
            words = lines[i + 1].strip()
            if words.startswith('"'):
                words = words[1:]
            if words.endswith('"'):
                words = words[:-1]
            return words
    raise ExperimentError("실험 시나리오에 '## 답변자가 처음 하는 말' 줄이 없습니다.")


# ---------------------------------------------------------------- 채점

def grade_input(scenario_text, talk_text, tree_text):
    """채점 안내 글의 채울 자리를 채운 글."""
    fill = {"{{시나리오}}": scenario_text, "{{문답}}": talk_text, "{{정리}}": tree_text}
    return re.sub(r"\{\{(?:시나리오|문답|정리)\}\}", lambda m: fill[m.group(0)], read(GRADE_GUIDE))


def grade(scenario_text, talk_text, tree_text, model, timeout):
    return call(GRADER_SYSTEM, grade_input(scenario_text, talk_text, tree_text), model, timeout)


# ---------------------------------------------------------------- 끝난 실험의 값 세기

SOLO_RESULTS, SCREEN_RESULTS = "혼자_정리", "화면_정리"


def result_files(folder, program=SOLO_RESULTS):
    """<폴더>/결과/<혼자_정리 또는 화면_정리>/<모델>/<시나리오 이름>/<번호>/정의_트리.md에 맞는 파일. 경로의 순서대로."""
    return sorted(glob.glob(os.path.join(glob.escape(folder), "결과", program, "*", "*", "*", "정의_트리.md")))


def path_parts(path):
    """정의_트리.md의 경로에서 (모델, 시나리오 이름, 번호)."""
    parts = os.path.normpath(path).split(os.sep)
    return parts[-4], parts[-3], parts[-2]


def count_definitions(text):
    """정의마다 (정의 트리 레벨, 정의 문장의 수). 파일에 적힌 순서대로."""
    counted = []
    for line in text.split("\n"):
        m = re.match(r"(#{1,6}) ", line)
        if m:
            counted.append([len(m.group(1)), 0])
        elif line.startswith("- ") and counted:
            counted[-1][1] += 1
    return [tuple(c) for c in counted]


def per_definition(counted):
    """정의 하나당 정의 문장의 수. 정의가 없으면 0."""
    return sum(n for _, n in counted) / len(counted) if counted else 0.0


def halves(counted):
    """(앞 절반, 뒤 절반). 앞 절반은 정의의 수를 2로 나눈 몫만큼의 앞쪽 정의."""
    half = len(counted) // 2
    return counted[:half], counted[half:]


def only_one(counted):
    """정의 문장이 하나 이하인 정의의 수."""
    return sum(1 for _, n in counted if n <= 1)


def to_int(value):
    """결과.json의 바른, 지어낸을 정수로 읽은 값."""
    m = re.search(r"-?\d+", str(value))
    return int(m.group(0)) if m else 0


def mean(values):
    return sum(values) / len(values) if values else 0.0


median = statistics.median


def fail(error):
    sys.exit("오류: %s" % error)
