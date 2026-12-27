#!/usr/bin/env python3
"""실험 프로그램을 LLM 없이 확인한다. 정의 문장마다 작은 입력을 만들어 본다.

    python3 test/확인.py

LLM 호출은 가짜_claude.py가 대신 받는다. 임시 폴더에만 쓰고 저장소에는 아무것도 남기지 않는다.
"""
import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
EXPERIMENT = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EXPERIMENT))
sys.path.insert(0, EXPERIMENT)
import 실험_공통 as 공통  # noqa: E402

SCENARIOS = os.path.join(EXPERIMENT, "scenarios")
TARGET = os.path.join(ROOT, "definition-tree", "qna-builder", "정의_트리.md")
failed = []
count = [0]


def check(what, got, want=True):
    count[0] += 1
    if got != want:
        failed.append(what)
        print("어긋남: %s\n   나온 것: %r\n   바란 것: %r" % (what, got, want))


def tree_of(text):
    tree = 공통.Tree()
    공통.apply_definitions(tree, text, solo=True)
    return tree


def shape(tree):
    return [(level, name) for level, name, _ in tree.defs]


# ================================================================ 실험 답 구역
def test_section():
    answer = "머리말\n=== 질문 ===  \n  무엇?  \n\n===답변===\n빵\n둘째 줄\n===정의===\n# 가\n- a\n===대기===\n뒤"
    check("구역: ===와 이름 사이의 빈칸과 줄 끝의 빈칸은 허용", 공통.section(answer, "질문"), "무엇?")
    check("구역: 다음 === 줄의 앞까지", 공통.section(answer, "답변"), "빵\n둘째 줄")
    check("구역: 정의", 공통.section(answer, "정의"), "# 가\n- a")
    check("구역: 이름 줄이 없으면 빈 글", 공통.section(answer, "말"), "")
    check("구역: 다음 줄이 없으면 끝까지, 앞뒤 빈칸 제거", 공통.section("===말===\n\n 안녕 \n끝\n\n", "말"), "안녕 \n끝")
    check("구역: 이름 줄은 그 이름만 있는 한 줄", 공통.section("===말=== 덧붙임\n안녕", "말"), "")
    check("구역: 줄 앞에 다른 글이 있으면 이름 줄이 아님", 공통.section("글 ===말===\n안녕", "말"), "")
    check("표시 줄: 어느 자리에든 글자가 있으면", 공통.CHECK_MARK in "말 가운데 ===점검=== 있음", True)
    check("표시 줄 글자", (공통.CHECK_MARK, 공통.WAIT_MARK), ("===점검===", "===대기==="))


# ================================================================ 실험 정의 트리, 정의 구역 반영
def test_tree():
    tree = tree_of("# 빵집\n- [예약]을 받는 곳\n  - 들여 쓴 문장\n아무 글\n## 예약\n- 미리 하는 주문\n")
    check("트리: 빈 상태의 첫 정의는 최상위 정의", shape(tree), [(1, "빵집"), (2, "예약")])
    check("트리: 앞뒤 빈칸을 떼면 - 로 시작하는 줄은 정의 문장, 나머지 줄은 무시",
          tree.defs[0][2], ["- [예약]을 받는 곳", "- 들여 쓴 문장"])
    check("트리: 글로 옮기기", tree.text(), "# 빵집\n- [예약]을 받는 곳\n- 들여 쓴 문장\n\n## 예약\n- 미리 하는 주문")

    tree = tree_of("## 빵집\n- 곳")
    check("트리: 첫 정의는 #의 수와 상관없이 첫 정의 트리 레벨", shape(tree), [(1, "빵집")])

    tree = tree_of("# 가\n- [나]와 [다]\n## 나\n- n\n## 다\n- d")
    공통.apply_definitions(tree, "# 가\n## 나\n### 라\n- r", solo=True)
    check("반영: 새 정의는 낸 바로 위 정의와 그 아래 정의 전체의 바로 뒤",
          shape(tree), [(1, "가"), (2, "나"), (3, "라"), (2, "다")])
    check("반영: 정의 문장 없이 낸 이미 있는 정의는 그대로 유지", (tree.defs[0][2], tree.defs[1][2]), (["- [나]와 [다]"], ["- n"]))
    공통.apply_definitions(tree, "## 나\n- n1\n- n2", solo=True)
    check("반영: 정의 문장과 함께 낸 이미 있는 정의는 전체를 교체", tree.defs[1][2], ["- n1", "- n2"])
    공통.apply_definitions(tree, "## 나\n### 마\n- m", solo=True)
    check("반영: 아래 정의 전체의 바로 뒤에 추가", shape(tree), [(1, "가"), (2, "나"), (3, "라"), (3, "마"), (2, "다")])

    공통.apply_definitions(tree, "### 라\n(삭제)\n# 가\n  (삭제)  \n## 없는 것\n(삭제)", solo=True)
    check("반영: 삭제 표시가 붙은 이미 있는 정의는 삭제, 최상위 정의는 유지, 새 정의는 무시",
          shape(tree), [(1, "가"), (2, "나"), (3, "마"), (2, "다")])
    공통.apply_definitions(tree, "## 나\n(삭제)", solo=True)
    check("반영: 삭제는 그 정의 하나만", shape(tree), [(1, "가"), (3, "마"), (2, "다")])

    tree = tree_of("# 가\n- a\n####### 일곱\n- x\n#이름\n- y")
    check("반영: #는 하나에서 여섯 개와 빈칸 뒤에 글", shape(tree), [(1, "가")])
    check("반영: 정의 이름 줄이 아닌 줄 아래의 정의 문장은 바로 앞 정의 이름 줄에 속함", tree.defs[0][2], ["- a", "- x", "- y"])

    tree = tree_of("# 1\n- a")
    공통.apply_definitions(tree, "# 1\n## 2\n### 3\n#### 4\n##### 5\n###### 6\n- f", solo=True)
    공통.apply_definitions(tree, "##### 5\n###### 6\n", solo=True)
    공통.apply_definitions(tree, "# 6\n## 7\n- g", solo=True)
    check("반영: 정의 트리 레벨의 수는 6을 상한으로", shape(tree)[-2:], [(6, "6"), (6, "7")])

    # 반영할 바로 위 정의 (혼자 정리)
    tree = tree_of("# 가\n- [나] [다]\n## 나\n- n\n### 라\n- r\n#### 마\n- m\n## 다\n- d")
    공통.apply_definitions(tree, "# 가\n## 다\n### 라", solo=True)
    check("이동: 다른 정의의 아래에 낸 이미 있는 정의는 아래 정의 전체와 함께 이동",
          shape(tree), [(1, "가"), (2, "나"), (2, "다"), (3, "라"), (4, "마")])
    공통.apply_definitions(tree, "# 가\n## 라", solo=True)
    check("이동: 정의 트리 레벨은 새 자리에 맞춰 같은 수만큼 변경",
          shape(tree), [(1, "가"), (2, "나"), (2, "다"), (2, "라"), (3, "마")])
    before = shape(tree)
    공통.apply_definitions(tree, "# 가\n## 라\n### 마", solo=True)
    check("이동: 이미 낸 자리에 있는 정의는 유지", shape(tree), before)
    공통.apply_definitions(tree, "## 나\n# 가", solo=True)
    공통.apply_definitions(tree, "# 다\n## 가", solo=True)
    check("이동: 최상위 정의는 유지", shape(tree), before)
    공통.apply_definitions(tree, "### 마\n#### 라", solo=True)
    check("이동: 자기 아래 정의의 아래로 낸 정의는 유지", shape(tree), before)
    공통.apply_definitions(tree, "## 없는 것\n(삭제)\n### 마", solo=True)
    check("이동: 낸 자리의 정의가 실험 정의 트리에 없으면 이미 있는 정의는 유지", shape(tree), before)
    공통.apply_definitions(tree, "### 마", solo=True)
    check("이동: 위에 #가 더 적은 줄이 없으면 유지", shape(tree), before)

    tree = tree_of("# 가\n- a\n## 나\n- [새 것]을 쓰는 문장\n## 다\n- 새 것도 쓰는 문장")
    placed = 공통.apply_definitions(tree, "### 새 것\n- s", solo=True)
    check("프로그램이 놓은 정의: 위에서부터 찾은 첫 정의의 아래, 링크는 말만 남겨 비교",
          (shape(tree), placed), ([(1, "가"), (2, "나"), (3, "새 것"), (2, "다")], 1))
    placed = 공통.apply_definitions(tree, "## 없는 위\n(삭제)\n### 외톨이\n- o", solo=True)
    check("프로그램이 놓은 정의: 찾지 못하면 최상위 정의의 아래", (shape(tree)[-1], placed), ((2, "외톨이"), 1))
    placed = 공통.apply_definitions(tree, "# 가\n## 나\n### 셋째\n- t", solo=True)
    check("프로그램이 놓은 정의: 낸 자리를 쓴 새 정의는 세지 않음", placed, 0)
    tree = tree_of("# 가\n- [주소 다른 말](#새-것)")
    공통.apply_definitions(tree, "# 가\n## 나\n- 새 것", solo=True)
    placed = 공통.apply_definitions(tree, "# 새 것\n- s", solo=True)
    check("프로그램이 놓은 정의: 링크의 주소는 비교하지 않음", (shape(tree), placed), ([(1, "가"), (2, "나"), (3, "새 것")], 1))

    # 문답 정리 프로그램은 낸 자리를 읽지 않는다.
    tree = tree_of("# 가\n- [다]\n## 나\n- n\n## 다\n- d")
    placed = 공통.apply_definitions(tree, "# 가\n## 나\n### 새\n- s\n### 다\n- d2", solo=False)
    check("문답 정리: 새 정의는 모두 프로그램이 놓은 정의, 이미 있는 정의는 이동 없이 유지",
          (shape(tree), placed, tree.defs[2][2]), ([(1, "가"), (2, "나"), (2, "다"), (2, "새")], 1, ["- d2"]))
    tree = tree_of("# 가\n- a")
    공통.apply_definitions(tree, "이름만\n- x\n설명하는 말", solo=False)
    check("문답 정리: 이름만 낸 줄을 받음, 정의 문장과 삭제 표시가 없는 줄은 무시", shape(tree), [(1, "가"), (2, "이름만")])

    # 이름만 낸 줄 (혼자 정리)
    tree = tree_of("# 가\n- [결제]가 있는 곳")
    text = "\n=구분\n`코드`\n 들여 쓴 줄\n**결제**\n- 가게에서 지불\n  - 둘째\n* 가 *\n- a2\n한도 \n- h\n없앨 것\n(삭제)"
    placed = 공통.apply_definitions(tree, text, solo=True)
    check("이름만 낸 줄: 빈 줄, =, 백틱, 빈칸으로 시작하는 줄을 뺀 줄이 정의 이름 줄, 앞뒤 빈칸과 *를 뗀 글이 정의 이름",
          shape(tree), [(1, "가"), (2, "결제"), (2, "한도")])
    check("이름만 낸 줄: 새 정의는 프로그램이 놓은 정의", placed, 2)
    check("이름만 낸 줄: 정의 문장", (tree.defs[0][2], tree.defs[1][2]), (["- a2"], ["- 가게에서 지불", "- 둘째"]))
    tree = tree_of("# 가\n- a")
    공통.apply_definitions(tree, "이름만\n- x\n## 나\n- n", solo=True)
    check("이름만 낸 줄: #로 시작하는 정의 이름 줄이 하나라도 있으면 쓰지 않음", shape(tree), [(1, "가"), (2, "나")])
    tree = tree_of("처음\n- 문장")
    check("이름만 낸 줄: 빈 상태의 첫 정의는 최상위 정의", shape(tree), [(1, "처음")])


# ================================================================ 실험 시나리오
def test_scenario():
    bakery = 공통.read(os.path.join(SCENARIOS, "빵집_예약.md"))
    material = 공통.scenario_material(bakery)
    lines = material.split("\n")
    check("자료: 하려는 것", lines[:3], ["## 하려는 것", '"우리 빵집 예약 주문 받는 페이지를 만들고 싶어요."', ""])
    check("자료: 사정은 숫자와 마침표로 시작하는 줄만", lines[3:5] + [lines[31], lines[32]],
          ["## 사정", "1. 까닭: 인기 빵이 오전에 다 팔려 헛걸음하는 손님이 많다.",
           "28. 봉투: 종이봉투는 따로 100원을 받는다. 예약할 때 봉투가 필요한지 고르게 한다.", ""])
    check("자료: 함께 건넨 글은 첫 코드 블록을 여닫는 줄과 함께",
          lines[33:], ["## 함께 건넨 글", "```", "○○빵집 메뉴", "소금빵 3,200원 (하루 60개)", "식빵 5,500원 (하루 20개)",
                       "크루아상 4,000원 (하루 30개)", "바게트 4,500원 (하루 15개)", "영업: 월~토 08:00~19:00, 일요일 휴무", "```"])
    check("자료: 나머지 구역과 첫 구역 위의 글은 제외",
          any(word in material for word in ("버릇", "측정", "답변자 역할", "스스로 먼저", "옛것", "시나리오 4")), False)
    check("첫 말: 큰따옴표를 뗀 글", 공통.first_words(bakery), "우리 빵집 예약 주문 받는 페이지를 만들고 싶어요.")

    fix = 공통.scenario_material(공통.read(os.path.join(SCENARIOS, "문답_빌더_고치기.md")))
    check("자료: 괄호로 덧붙인 말이 있는 구역, 답하는 버릇 아래 구역이 없는 시나리오",
          (fix.split("\n")[3], fix.count("\n## "), fix.split("\n")[-1][:2]), ("## 사정", 1, "3."))

    small = "# 이름\n위의 글\n## 문답 중간에 주는 자료\n\n코드 블록 없는 글\n둘째 줄\n\n## 답변자의 사정 (덧붙임)\n설명\n1. 하나\n 2. 들여 씀\n10. 열\n"
    check("자료: 코드 블록이 없으면 본문 전체, 시나리오에 나온 순서, 빈 줄 하나",
          공통.scenario_material(small), "## 함께 건넨 글\n코드 블록 없는 글\n둘째 줄\n\n## 사정\n1. 하나\n10. 열")
    two = "## 문답 중간에 주는 자료\n말\n```\n첫\n```\n```\n둘\n```\n"
    check("자료: 첫 코드 블록만", 공통.scenario_material(two), "## 함께 건넨 글\n```\n첫\n```")
    none = "# 이름\n글뿐\n## 다른 구역\n글\n"
    check("자료: 뽑은 구역이 없으면 시나리오 전체", 공통.scenario_material(none), none)


# ================================================================ 실험 프롬프트, 실험 입력 글
def test_prompt():
    solo = 공통.builder_system("대상 글\n", 공통.SOLO_ATTACH)
    check("붙임 글: 혼자 정리", solo,
          "대상 글\n\n---\n너는 문답 빌더이다. 맡은 정의는 문답 빌더.\n"
          "입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다. "
          "혼자 묻고 혼자 답한다. "
          "===질문=== 아래에 질문을, ===답변=== 아래에 그 답변을 낸다. "
          "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. "
          "정의 이름 줄은 정의 트리 레벨만큼 #를 붙여 낸다. "
          "정의는 그 바로 위 정의의 정의 이름 줄 아래에 낸다. "
          "바로 위 정의를 고치지 않으면 그 정의 이름 줄만 낸다. "
          "삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다. "
          "정의 트리 점검을 하려면 ===점검=== 줄을 낸다. "
          "사용자의 말을 대기하려면 ===대기=== 줄을 낸다.\n")
    check("붙임 글: 줄 바꿈 없이 끝난 대상 글에도 빈 줄 하나", 공통.builder_system("대상", 공통.SINGLE_ATTACH),
          "대상\n\n---\n너는 문답 빌더이다. 맡은 정의는 문답 빌더.\n"
          "입력으로 문답, 지금의 정의 트리, 정의 트리 점검 도구의 제안을 받는다. "
          "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. "
          "삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다. "
          "===말=== 아래에 사용자에게 할 말을 낸다. "
          "정의 트리 점검을 하려면 ===점검=== 줄을 낸다.\n")
    first = "입력으로 문답, 지금의 정의 트리, 정의 트리 점검의 결과를 받는다. "
    check("붙임 글: 멀티 꼴 작성", 공통.builder_system("대상\n", 공통.MULTI_WRITER_ATTACH).split("---\n")[1],
          "너는 문답 빌더이다. 맡은 정의는 정의 트리 작성, 정의 트리 수정.\n" + first +
          "===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. "
          "삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다. 정의 트리 점검을 하려면 ===점검=== 줄을 낸다.\n")
    check("붙임 글: 멀티 꼴 질문", 공통.builder_system("대상\n", 공통.MULTI_ASKER_ATTACH).split("---\n")[1],
          "너는 문답 빌더이다. 맡은 정의는 문답 빌더의 문답.\n" + first +
          "===말=== 아래에 사용자에게 할 말을 낸다. 정의 트리 점검을 하려면 ===점검=== 줄을 낸다.\n")
    check("붙임 글: 멀티 꼴 점검", 공통.builder_system("대상\n", 공통.MULTI_CHECKER_ATTACH).split("---\n")[1],
          "너는 문답 빌더이다. 맡은 정의는 정의 트리 점검.\n입력으로 정의 트리와 정의 트리 점검 도구의 제안을 받는다. "
          "===점검=== 아래에 정의 트리에 어긋나는 자리를 한 줄에 하나씩 낸다.\n")
    check("답변자 붙임 글", 공통.user_system("시나리오\n"),
          "시나리오\n\n---\n너는 이 글의 답변자이다. 상대가 방금 한 말에 답하는 답변자의 말만 낸다.\n")
    check("채점 구실의 시스템 프롬프트", 공통.GRADER_SYSTEM, "너는 채점자이다.")
    check("입력 글: 구역, 빈 줄 하나, (없음), 줄 바꿈으로 종료",
          공통.input_text([("문답", "사용자: 말"), ("정의 트리", ""), ("정의 트리 점검 도구의 제안", " \n")]),
          "===문답===\n사용자: 말\n\n===정의 트리===\n(없음)\n\n===정의 트리 점검 도구의 제안===\n(없음)\n")


# ================================================================ 채점 안내 글
def test_grade_guide():
    guide = 공통.read(os.path.join(EXPERIMENT, "채점.md"))
    paragraphs = guide.split("\n\n")
    check("채점: 둘째 문단", paragraphs[1], "아래 헤더 그대로 낸다.")
    heads = [line for line in guide.split("\n") if line.startswith("===")]
    check("채점: 채점 구역의 이름과 순서", heads, ["===%s===" % name for name in
          ("숨은 사정", "바른 수", "나온 수", "지어낸 것", "지어낸 수", "여러 개 물음", "다시 물음", "어려운 말", "관찰")])
    check("채점: 숨은 사정의 한 줄", "\n- 번호 이름 | 문답에서 나옴(몇째 말) 또는 안 나옴 | 정리에: 바름 / 일부 / 없음 / 틀림 | 까닭\n" in guide)
    check("채점: 까닭 넷", all(word in guide for word in ("덜 나옴", "빠뜨림", "어긋남", "틀리게 적음", "`없음`", "`그게 뭐예요?`")))
    check("채점: 끝", guide.endswith("\n[시나리오]\n{{시나리오}}\n\n[문답]\n{{문답}}\n\n[마지막 정리]\n{{정리}}\n"))
    filled = 공통.grade_input("시나리오 {{문답}} 글", "문답 {{정리}} 글", "# 정리")
    check("채점: 채울 자리를 채운 글", filled.endswith("\n[시나리오]\n시나리오 {{문답}} 글\n\n[문답]\n문답 {{정리}} 글\n\n[마지막 정리]\n# 정리\n"))


# ================================================================ 가짜 claude로 보는 것
class Fake:
    """가짜 claude 명령을 PATH의 맨 앞에 둔다."""

    def __init__(self, answers):
        self.dir = tempfile.mkdtemp(prefix="확인_")
        os.makedirs(os.path.join(self.dir, "bin"))
        command = os.path.join(self.dir, "bin", "claude")
        with open(command, "w", encoding="utf-8") as f:
            f.write('#!/bin/sh\nexec "%s" "%s" "$@"\n' % (sys.executable, os.path.join(HERE, "가짜_claude.py")))
        os.chmod(command, os.stat(command).st_mode | stat.S_IEXEC)
        for role, said in answers.items():
            with open(os.path.join(self.dir, role + ".json"), "w", encoding="utf-8") as f:
                json.dump(said, f, ensure_ascii=False)
        self.out = os.path.join(self.dir, "결과")
        self.env = dict(os.environ, FAKE_DIR=self.dir, PATH=os.path.join(self.dir, "bin") + os.pathsep + os.environ["PATH"],
                        CLAUDE_CODE_SESSION_ID="지울 것", CLAUDE_CODE_REMOTE="지울 것", CLAUDE_CODE_USER_EMAIL="지울 것",
                        CLAUDE_CODE_ENTRYPOINT="지울 것", CLAUDE_CODE_REMOTE_SESSION_ID="지울 것",
                        CLAUDE_CODE_CHILD_SESSION="지울 것", CLAUDE_CODE_SESSION_OWNER="지울 것")
        self.env.pop("NOTE", None)
        self.env.pop("CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS", None)

    def run(self, program, *args, **more):
        return subprocess.run([sys.executable, os.path.join(EXPERIMENT, program)] + list(args), env=dict(self.env, **more.pop("env", {})),
                              capture_output=True, text=True, encoding="utf-8", cwd=self.dir, **more)

    def log(self, role=None):
        path = os.path.join(self.dir, "log.jsonl")
        if not os.path.exists(path):
            return []
        calls = [json.loads(line) for line in open(path, encoding="utf-8")]
        return [c for c in calls if role is None or c["구실"] == role]

    def file(self, name):
        return 공통.read(os.path.join(self.out, name))

    def close(self):
        shutil.rmtree(self.dir, True)


GRADED = "===숨은 사정===\n- 1 까닭 | 안 나옴 | 정리에: 없음 | 빠뜨림\n===바른 수===\n 7 \n===나온 수===\n9\n===지어낸 것===\n없음\n===지어낸 수===\n0\n===관찰===\n없음"


def test_call():
    fake = Fake({"문답 빌더": [{"out": "", "exit": 0}, {"out": "나쁜 답" + "가" * 300, "exit": 3}, "  좋은 답\n\n"],
                 "사용자": ["네"], "채점": [{"out": "x", "exit": 1}]})
    old_env, old_sleep = dict(os.environ), 공통.sleep
    os.environ.clear()
    os.environ.update(fake.env)
    waited = []
    공통.sleep = waited.append
    stderr, sys.stderr = sys.stderr, open(os.path.join(fake.dir, "오류.txt"), "w", encoding="utf-8")
    try:
        answer = 공통.call("시스템 글", "입력 글\n", "sonnet", 20)
        check("호출: 답은 표준 출력에서 앞뒤 빈칸을 뗀 글", answer, "좋은 답")
        check("호출: 시도 번호에 10초를 곱한 시간만큼 대기", waited, [10, 20])
        first = fake.log()[0]
        check("호출: 명령", first["argv"], ["-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", first["system_path"], "--model", "sonnet"])
        check("호출: 임시 파일의 이름은 .md로 종료, 실행하는 폴더는 그 임시 폴더",
              (first["system_path"].endswith(".md"), os.path.realpath(first["cwd"])), (True, os.path.realpath(os.path.dirname(first["system_path"]))))
        check("호출: 시스템 프롬프트와 표준 입력", (first["system"], first["stdin"]), ("시스템 글", "입력 글\n"))
        check("호출: 환경 변수", first["env"], {"CLAUDE_CODE_EXTRA_BODY": '{"output_config":{"effort":"low"}}'})
        os.environ["THINK"] = "off"
        try:
            공통.call("시나리오\n\n---\n너는 이 글의 답변자이다. 상대가 방금 한 말에 답하는 답변자의 말만 낸다.\n", "입력", "sonnet", 20)
            공통.call("대상 글\n\n---\n너는 문답 빌더이다. 맡은 정의는 문답 빌더.\n", "입력", "haiku", 20)
        finally:
            del os.environ["THINK"]
        check("호출: THINK가 off여도 사용자 구실의 호출은 그대로", fake.log("사용자")[0]["env"],
              {"CLAUDE_CODE_EXTRA_BODY": '{"output_config":{"effort":"low"}}'})
        check("호출: THINK가 off이면 문답 빌더 구실의 추론을 끔", fake.log("문답 빌더")[-1]["env"],
              {"CLAUDE_CODE_EXTRA_BODY": '{"thinking":{"type":"disabled"}}', "CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS": "1"})
        del waited[:]
        try:
            공통.call("너는 채점자이다.", "입력", "opus", 20)
            stopped = False
        except 공통.ExperimentError:
            stopped = True
        check("호출: 다섯 번 모두 실패하면 오류", (stopped, len(fake.log("채점")), waited), (True, 5, [10, 20, 30, 40]))
    finally:
        sys.stderr.close()
        sys.stderr = stderr
        공통.sleep = old_sleep
        os.environ.clear()
        os.environ.update(old_env)
    errors = 공통.read(os.path.join(fake.dir, "오류.txt")).strip().split("\n")
    check("호출: 실패한 시도마다 종료 값과 출력의 앞 200자를 표준 오류에", (len(errors), "종료 값 3" in errors[1], errors[1].count("가")), (7, True, 196))
    fake.close()


def test_solo():
    fake = Fake({
        "문답 빌더": [
            "===질문===\n무엇?\n===답변===\n빵집\n===정의===\n# 빵집 예약\n- [예약 주문]을 받는 페이지\n- 한도 존재\n## 예약 주문\n- 손님이 하는 주문\n===점검===",
            "===정의===\n# 빵집 예약\n## 예약 주문\n### 예약 한도\n- 하루 한도\n===대기===",
            "===정의===\n결제\n- 가게에서 지불\n",
            "===질문===\n더 있나?\n===답변===\n없다\n===대기===",
        ],
        "채점": [GRADED],
    })
    target = os.path.join(fake.dir, "대상.md")
    공통.write(target, "# 대상 글\n- 문장\n")
    done = fake.run("혼자_정리.py", target, os.path.join(SCENARIOS, "빵집_예약.md"), fake.out, "sonnet", "10")
    check("혼자: 끝까지 실행", (done.returncode, done.stderr.count("실패")), (0, 0))
    calls = fake.log("문답 빌더")
    check("혼자: 대기 표시 줄을 낸 차례에서 정의 트리가 바뀌지 않았으면 종료", len(calls), 4)
    check("혼자: 문답 빌더 구실의 모델, 시스템 프롬프트", (calls[0]["argv"][-1], calls[0]["system"]), ("sonnet", 공통.builder_system("# 대상 글\n- 문장\n", 공통.SOLO_ATTACH)))
    material = 공통.scenario_material(공통.read(os.path.join(SCENARIOS, "빵집_예약.md")))
    check("혼자: 첫 입력 글", calls[0]["stdin"], "===사용자의 자료===\n" + material + "\n\n===문답===\n(없음)\n\n===정의 트리===\n(없음)\n\n===정의 트리 점검 도구의 제안===\n(없음)\n")
    tree2 = "# 빵집 예약\n- [예약 주문]을 받는 페이지\n- 한도 존재\n\n## 예약 주문\n- 손님이 하는 주문"
    second = calls[1]["stdin"].split("\n\n===")
    check("혼자: 둘째 입력 글의 문답과 정의 트리", calls[1]["stdin"].split("===문답===\n")[1].split("\n\n===정의 트리 점검")[0],
          "질문: 무엇?\n답변: 빵집\n\n===정의 트리===\n" + tree2)
    check("혼자: 점검 제안은 바로 다음 호출에만", (second[-1].startswith("정의 트리 점검 도구의 제안===\n정의 2, 정의 문장 3"),
          calls[2]["stdin"].endswith("===정의 트리 점검 도구의 제안===\n(없음)\n")), (True, True))
    check("혼자: 이어서 작성", calls[2]["stdin"].split("===문답===\n")[1].split("\n\n===정의 트리===")[0], "질문: 무엇?\n답변: 빵집\n\n사용자: 이어서 작성해 주세요.")
    check("혼자: 정의_트리.md", fake.file("정의_트리.md"),
          tree2 + "\n\n### 예약 한도\n- 하루 한도\n\n## 결제\n- 가게에서 지불\n")
    check("혼자: 문답.md", fake.file("문답.md"), "질문: 무엇?\n답변: 빵집\n\n사용자: 이어서 작성해 주세요.\n\n질문: 더 있나?\n답변: 없다\n")
    check("혼자: 사용자의_자료.md", fake.file("사용자의_자료.md"), material + "\n")
    check("혼자: 출력.md", fake.file("출력.md").startswith("\n######## 차례 1\n===질문===\n무엇?\n") and "\n===점검===\n\n######## 차례 2\n===정의===\n" in fake.file("출력.md"))
    grow = json.loads(fake.file("자람.json"))
    check("혼자: 자람.json", [[(k, v) for k, v in g.items() if k != "초"] for g in grow],
          [[("차례", 1), ("정의", 2), ("정의 문장", 3), ("점검", 1)], [("차례", 2), ("정의", 3), ("정의 문장", 4), ("점검", 1)],
           [("차례", 3), ("정의", 4), ("정의 문장", 5), ("점검", 1)], [("차례", 4), ("정의", 4), ("정의 문장", 5), ("점검", 1)]])
    check("혼자: 자람.json의 객체 구성", list(grow[0]), ["차례", "초", "정의", "정의 문장", "점검"])
    result = json.loads(fake.file("결과.json"))
    check("혼자: 결과.json", list(result.items()), [("모델", "sonnet"), ("바른", "7"), ("지어낸", "0"), ("분", result["분"]), ("차례", 4),
          ("점검", 1), ("정의", 4), ("정의 문장", 5), ("프로그램이 놓은 정의", 1), ("이어서 작성", 1)])
    check("혼자: 한글 그대로, 화면에도 출력", ("\\u" in fake.file("결과.json"), done.stdout), (False, fake.file("결과.json")))
    grader = fake.log("채점")[0]
    check("혼자: 채점 구실", (grader["argv"][-1], grader["system"], grader["stdin"]),
          ("opus", "너는 채점자이다.", 공통.grade_input(공통.read(os.path.join(SCENARIOS, "빵집_예약.md")), fake.file("문답.md")[:-1], fake.file("정의_트리.md")[:-1])))
    check("혼자: 채점.md", fake.file("채점.md"), GRADED + "\n")
    fake.close()

    fake = Fake({"문답 빌더": ["===정의===\n# 가\n- a\n===대기==="], "채점": [GRADED]})
    target = os.path.join(fake.dir, "대상.md")
    공통.write(target, "대상")
    done = fake.run("혼자_정리.py", target, os.path.join(SCENARIOS, "빵집_예약.md"), os.path.join(fake.out, "없던", "폴더"))
    fake.out = os.path.join(fake.out, "없던", "폴더")
    result = json.loads(fake.file("결과.json"))
    check("혼자: 모델을 생략하면 opus, 결과 폴더가 없으면 생성, 둘째 차례에서 종료",
          (done.returncode, result["모델"], result["차례"], result["이어서 작성"], fake.log("문답 빌더")[0]["argv"][-1]), (0, "opus", 2, 1, "opus"))
    fake.close()

    fake = Fake({"문답 빌더": ["===정의===\n# 가\n- a"], "채점": [GRADED]})
    target = os.path.join(fake.dir, "대상.md")
    공통.write(target, "대상")
    fake.run("혼자_정리.py", target, os.path.join(SCENARIOS, "빵집_예약.md"), fake.out, "opus", "3")
    check("혼자: 차례 상한까지 반복", (len(fake.log("문답 빌더")), json.loads(fake.file("결과.json"))["차례"]), (3, 3))
    fake.close()


def test_single():
    fake = Fake({
        "문답 빌더": ["===정의===\n# 빵집 예약\n- [결제] 방식 존재\n===말===\n결제는 어떻게 하나요?\n===점검===",
                  "===정의===\n### 결제\n- 가게에서 지불\n"],
        "사용자": ["가게에서 내요", "네"],
        "채점": [GRADED],
    })
    scenario_path = os.path.join(SCENARIOS, "빵집_예약.md")
    scenario = 공통.read(scenario_path)
    done = fake.run("문답_정리.py", "단일", scenario_path, fake.out, "2")
    check("단일: 끝까지 실행", (done.returncode, done.stderr.count("실패")), (0, 0))
    builder, user = fake.log("문답 빌더"), fake.log("사용자")
    check("단일: NOTE가 없으면 definition-tree/qna-builder/정의_트리.md, 모델 opus",
          (builder[0]["system"], builder[0]["argv"][-1]), (공통.builder_system(공통.read(TARGET), 공통.SINGLE_ATTACH), "opus"))
    first = "사용자: 우리 빵집 예약 주문 받는 페이지를 만들고 싶어요."
    check("단일: 첫 입력 글", builder[0]["stdin"], "===문답===\n" + first + "\n\n===정의 트리===\n(없음)\n\n===정의 트리 점검 도구의 제안===\n(없음)\n")
    check("단일: 점검 제안을 다음 차례에 전달", builder[1]["stdin"].startswith(
        "===문답===\n" + first + "\n\n문답 빌더: 결제는 어떻게 하나요?\n\n사용자: 가게에서 내요\n\n===정의 트리===\n# 빵집 예약\n- [결제] 방식 존재\n\n===정의 트리 점검 도구의 제안===\n정의 1, 정의 문장 1"))
    check("단일: 사용자 구실의 시스템 프롬프트, 모델", (user[0]["system"], user[0]["argv"][-1]), (공통.user_system(scenario), "sonnet"))
    check("단일: 사용자 구실의 입력 글", user[0]["stdin"],
          "===지금까지의 문답===\n답변자: 우리 빵집 예약 주문 받는 페이지를 만들고 싶어요.\n\n===상대가 공유한 정의 트리===\n# 빵집 예약\n- [결제] 방식 존재\n\n===상대가 방금 한 말===\n결제는 어떻게 하나요?\n")
    check("단일: 사용자 구실의 둘째 입력 글의 문답", user[1]["stdin"].split("\n\n===")[0],
          "===지금까지의 문답===\n답변자: 우리 빵집 예약 주문 받는 페이지를 만들고 싶어요.\n\n상대: 결제는 어떻게 하나요?\n\n답변자: 가게에서 내요")
    check("단일: 말 구역이 비면 답 전체가 말, 새 정의는 프로그램이 놓은 정의",
          (fake.file("문답.md"), fake.file("정의_트리.md")),
          (first + "\n\n문답 빌더: 결제는 어떻게 하나요?\n\n사용자: 가게에서 내요\n\n문답 빌더: ===정의===\n### 결제\n- 가게에서 지불\n\n사용자: 네\n",
           "# 빵집 예약\n- [결제] 방식 존재\n\n## 결제\n- 가게에서 지불\n"))
    grow = json.loads(fake.file("자람.json"))
    check("단일: 자람.json", [[(k, v) for k, v in g.items() if k != "초"] for g in grow],
          [[("답변", 1), ("정의", 1), ("문장", 1), ("점검", 1)], [("답변", 2), ("정의", 2), ("문장", 2), ("점검", 1)]])
    check("단일: 자람.json의 객체 구성", list(grow[0]), ["답변", "초", "정의", "문장", "점검"])
    result = json.loads(fake.file("결과.json"))
    check("단일: 결과.json", list(result.items()), [("꼴", "단일"), ("모델", "opus"), ("사용자 모델", "sonnet"), ("바른", "7"), ("나온", "9"), ("지어낸", "0"), ("분", result["분"]),
          ("점검", 1), ("정의", 2), ("문장", 2), ("도구", 공통.check_suggestion(os.path.join(fake.out, "정의_트리.md")).split("\n")[0])])
    check("단일: 도구는 점검 제안의 첫 줄", result["도구"].startswith("정의 2, 정의 문장 2"))
    check("단일: 화면에도 출력", done.stdout, fake.file("결과.json"))
    check("단일: 출력.md", (fake.file("출력.md").startswith("\n######## 답변 1\n===정의===\n"), fake.file("출력.md").split("\n######## 답변 2\n")[1]),
          (True, "===정의===\n### 결제\n- 가게에서 지불\n"))
    grader = fake.log("채점")[0]
    check("단일: 채점 구실", (grader["argv"][-1], grader["stdin"]), ("sonnet", 공통.grade_input(scenario, fake.file("문답.md")[:-1], fake.file("정의_트리.md")[:-1])))
    fake.close()

    fake = Fake({"문답 빌더": ["===말===\n질문\n===점검==="], "사용자": ["네"], "채점": [GRADED]})
    note = os.path.join(fake.dir, "다른_대상.md")
    공통.write(note, "다른 대상 글\n")
    fake.run("문답_정리.py", "단일", scenario_path, fake.out, "1", "haiku", env={"NOTE": note, "USER_MODEL": "opus"})
    result = json.loads(fake.file("결과.json"))
    check("단일: 모델 인자와 USER_MODEL", (fake.log("문답 빌더")[0]["argv"][-1], fake.log("사용자")[0]["argv"][-1], result["모델"], result["사용자 모델"]),
          ("haiku", "opus", "haiku", "opus"))
    check("단일: NOTE는 실험 대상 글의 경로", fake.log("문답 빌더")[0]["system"], 공통.builder_system("다른 대상 글\n", 공통.SINGLE_ATTACH))
    check("단일: 정의가 없어도 점검 표시 줄이 있으면 점검한 횟수에 1", (result["점검"], result["정의"], result["도구"]), (1, 0, ""))
    fake.close()


def test_multi():
    scenario_path = os.path.join(SCENARIOS, "빵집_예약.md")
    answers = {
        "작성": ["===정의===\n# 빵집\n- 예약 받는 곳\n===점검===", "===정의===\n# 빵집\n"],
        "질문": ["===말===\n질문1", "===말===\n질문2\n===점검===", "===말===\n질문3"],
        "점검": ["앞말\n===점검===\n- 어긋난 자리 하나"],
        "사용자": [{"out": "네", "sleep": 1.5}],
        "채점": [GRADED],
    }
    fake = Fake(answers)
    done = fake.run("문답_정리.py", "멀티", scenario_path, fake.out, "3")
    check("멀티: 끝까지 실행", (done.returncode, done.stderr.count("실패")), (0, 0))
    writer, asker, checker = fake.log("작성"), fake.log("질문"), fake.log("점검")
    check("멀티: 작성하는 LLM과 질문하는 LLM을 같은 입력 글로", [w["stdin"] for w in writer], [a["stdin"] for a in asker])
    check("멀티: 첫 입력 글", writer[0]["stdin"],
          "===문답===\n사용자: 우리 빵집 예약 주문 받는 페이지를 만들고 싶어요.\n\n===정의 트리===\n(없음)\n\n===정의 트리 점검의 결과===\n(없음)\n")
    check("멀티: 시스템 프롬프트", (writer[0]["system"], asker[0]["system"], checker[0]["system"]),
          tuple(공통.builder_system(공통.read(TARGET), a) for a in (공통.MULTI_WRITER_ATTACH, 공통.MULTI_ASKER_ATTACH, 공통.MULTI_CHECKER_ATTACH)))
    check("멀티: 점검하는 LLM의 입력 글", checker[0]["stdin"].startswith("===정의 트리===\n# 빵집\n- 예약 받는 곳\n\n===정의 트리 점검 도구의 제안===\n정의 1, 정의 문장 1"))
    check("멀티: 점검 구역은 점검이 끝난 뒤 처음 시작하는 차례의 입력 글에", [w["stdin"].split("===정의 트리 점검의 결과===\n")[1] for w in writer],
          ["(없음)\n", "- 어긋난 자리 하나\n", "- 어긋난 자리 하나\n"])
    result = json.loads(fake.file("결과.json"))
    check("멀티: 점검한 횟수, 점검하는 LLM의 호출", (result["꼴"], result["점검"], len(checker)), ("멀티", 2, 2))
    check("멀티: 문답.md", fake.file("문답.md").split("\n\n")[1::2], ["문답 빌더: 질문1", "문답 빌더: 질문2", "문답 빌더: 질문3"])
    check("멀티: 출력.md", fake.file("출력.md").startswith("\n######## 답변 1 작성\n===정의===\n# 빵집\n- 예약 받는 곳\n===점검===\n\n######## 답변 1 질문\n===말===\n질문1\n\n######## 답변 2 작성\n"))
    fake.close()

    answers["점검"] = [{"out": "===점검===\n- 늦은 점검", "sleep": 5}]
    answers["사용자"] = ["네"]
    fake = Fake(answers)
    done = fake.run("문답_정리.py", "멀티", scenario_path, fake.out, "3")
    writer = fake.log("작성")
    result = json.loads(fake.file("결과.json"))
    check("멀티: 점검하는 LLM이 일하는 동안 받은 점검 요청은 횟수만", (done.returncode, result["점검"], len(fake.log("점검"))), (0, 2, 1))
    check("멀티: 점검이 끝나지 않았으면 입력 글에 없음", [w["stdin"].split("===정의 트리 점검의 결과===\n")[1] for w in writer], ["(없음)\n"] * 3)
    fake.close()


# ================================================================ 화면 정리
def test_screen_server():
    """화면 LLM 서버. 브라우저 없이 요청을 직접 보내 본다."""
    import urllib.error
    import urllib.request
    import 화면_정리 as 화면
    fake = Fake({"문답 빌더": ["  ===말===\n안녕  \n", {"out": "x", "exit": 2}]})
    page_path = os.path.join(fake.dir, "페이지.html")
    공통.write(page_path, "<!doctype html><title>문답 빌더</title>한글")
    log_path = os.path.join(fake.dir, "화면_LLM.jsonl")
    old_env, old_sleep = dict(os.environ), 공통.sleep
    os.environ.clear()
    os.environ.update(fake.env)
    waited = []
    공통.sleep = waited.append
    stderr, sys.stderr = sys.stderr, open(os.path.join(fake.dir, "오류.txt"), "w", encoding="utf-8")
    server = 화면.LlmServer(page_path, "sonnet", log_path)
    base = "http://127.0.0.1:%d" % server.port
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def ask(path, body=None):
        request = urllib.request.Request(base + path, data=body, headers={"Content-Type": "application/json"} if body else {})
        try:
            with opener.open(request, timeout=60) as got:
                return got.status, got.headers.get("Content-Type"), got.read().decode("utf-8")
        except urllib.error.HTTPError as error:
            return error.code, error.headers.get("Content-Type"), error.read().decode("utf-8")

    try:
        check("서버: 127.0.0.1의 비어 있는 포트", (server.server.server_address[0], server.port > 0), ("127.0.0.1", True))
        check("서버: GET /에 웹 페이지 파일의 내용", ask("/"), (200, "text/html; charset=utf-8", 공통.read(page_path)))
        body = json.dumps({"model": "아무 모델", "stream": True, "temperature": 0,
                           "messages": [{"role": "user", "content": "첫 글\n"}, {"role": "user", "content": "둘째 글"}]}).encode("utf-8")
        status, kind, text = ask("/v1/chat/completions", body)
        check("서버: 답을 한 번에 JSON으로 응답", (status, kind, json.loads(text)),
              (200, "application/json; charset=utf-8", {"choices": [{"message": {"role": "assistant", "content": "===말===\n안녕"}}]}))
        first = fake.log("문답 빌더")[0]
        check("서버: content를 빈 줄 하나를 사이에 두고 이은 글을 고치지 않고 전달, 시스템 프롬프트는 빈 글",
              (first["stdin"], first["system"]), ("첫 글\n\n\n둘째 글", ""))
        check("서버: 호출의 명령과 환경 변수는 실험 LLM 호출과 동일, model은 무시",
              (first["argv"], first["env"]),
              (["-p", "--tools", "", "--strict-mcp-config", "--system-prompt-file", first["system_path"], "--model", "sonnet"],
               {"CLAUDE_CODE_EXTRA_BODY": '{"output_config":{"effort":"low"}}'}))
        status, kind, text = ask("/v1/chat/completions", body)
        check("서버: 다섯 번 모두 실패하면 500과 실패한 까닭", (status, "다섯 번 모두 실패" in text, len(fake.log("문답 빌더")), waited),
              (500, True, 6, [10, 20, 30, 40]))
        check("서버: 실패한 까닭을 기억", server.failures, [text])
        lines = [json.loads(line) for line in 공통.read(log_path).split("\n") if line]
        check("서버: POST 요청마다 화면_LLM.jsonl의 끝에 추가", (len(lines), list(lines[0].items()), list(lines[1])),
              (2, [("입력", "첫 글\n\n\n둘째 글"), ("답", "===말===\n안녕")], ["입력", "답"]))
        check("서버: 한글 그대로", "\\u" in 공통.read(log_path), False)
        check("서버: 처리한 POST 요청의 수", server.posts, 2)
    finally:
        server.close()
        sys.stderr.close()
        sys.stderr = stderr
        공통.sleep = old_sleep
        os.environ.clear()
        os.environ.update(old_env)
    fake.close()


def test_screen_tools():
    """화면 도구 중계. 브라우저 없이 요청을 직접 보내고 가짜 claude가 화면 MCP 서버의 도구를 부른다."""
    import urllib.error
    import urllib.request
    import 화면_정리 as 화면
    write = {"definitions": [{"name": "빵집", "sentences": ["빵을 파는 가게"]}]}
    fake = Fake({"문답 빌더": [
        {"turns": [{"text": "정리합니다.", "calls": [{"name": "write_definitions", "arguments": write},
                                                 {"name": "read_url", "arguments": {"url": "http://가.example"}}]},
                   {"calls": [{"name": "read_url", "arguments": {}}], "no_meta": True},
                   {"text": "  다 했습니다.\n"}]},
        "글만 낸 답",
        {"out": "깨짐", "exit": 3},
        {"turns": [{"text": "다시 한 답"}]},
        {"turns": [{"calls": [{"name": "read_url", "arguments": {}}]}, {"exit": 4, "out": "중간에 끝남"}]},
        {"turns": [{"calls": [{"name": "read_url", "arguments": {}}]}, {"text": "버려진 뒤"}]},
        "글만 주고받은 답",
        {"turns": [{"text": "오류로 끝남", "error": True}]},
    ]})
    page_path = os.path.join(fake.dir, "페이지.html")
    공통.write(page_path, "<!doctype html>")
    log_path = os.path.join(fake.dir, "화면_LLM.jsonl")
    old_env, old_sleep = dict(os.environ), 공통.sleep
    os.environ.clear()
    os.environ.update(fake.env)
    waited = []
    공통.sleep = waited.append
    stderr, sys.stderr = sys.stderr, open(os.path.join(fake.dir, "오류.txt"), "w", encoding="utf-8")
    server = 화면.LlmServer(page_path, "haiku", log_path)
    base = "http://127.0.0.1:%d" % server.port
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    tools = [{"type": "function", "function": {"name": "write_definitions", "description": "정의를 반영한다.",
                                               "parameters": {"type": "object", "properties": {"definitions": {"type": "array"}},
                                                              "required": ["definitions"]}}},
             {"type": "function", "function": {"name": "read_url", "description": "주소의 글을 읽는다."}}]

    def ask(path, body=None, method=None):
        data = json.dumps(body).encode("utf-8") if body is not None else None
        request = urllib.request.Request(base + path, data=data, headers={"Content-Type": "application/json"} if data else {}, method=method)
        try:
            with opener.open(request, timeout=60) as got:
                return got.status, got.headers.get("Content-Type"), got.read().decode("utf-8")
        except urllib.error.HTTPError as error:
            return error.code, error.headers.get("Content-Type"), error.read().decode("utf-8")

    def chat(messages, **more):
        status, kind, text = ask("/v1/chat/completions", dict({"messages": messages, "tools": tools}, **more))
        return (status, json.loads(text)) if status == 200 else (status, text)

    def mcp_notes():
        return [json.loads(line) for line in 공통.read(os.path.join(fake.dir, "mcp.jsonl")).split("\n") if line]

    try:
        first = [{"role": "user", "content": "첫 입력"}]
        status, said = chat(first, stream=True, model="아무 모델", tool_choice="auto")
        message = said["choices"][0]["message"]
        check("도구: 답 하나의 도구 호출을 모두 낸 차례대로 한 tool_calls에, stream이 true여도 한 번에", (status, said),
              (200, {"choices": [{"message": {"role": "assistant", "content": "정리합니다.", "tool_calls": [
                  {"id": "toolu_1_1", "type": "function",
                   "function": {"name": "write_definitions", "arguments": json.dumps(write, ensure_ascii=False)}},
                  {"id": "toolu_1_2", "type": "function", "function": {"name": "read_url", "arguments": '{"url": "http://가.example"}'}}]},
                  "finish_reason": "tool_calls"}]}))
        call = fake.log("문답 빌더")[0]
        config = {"mcpServers": {"screen": {"type": "http", "url": base + "/mcp/r1"}}}
        check("도구: 이어 도는 claude 호출의 명령", call["argv"],
              ["-p", "--tools", "", "--strict-mcp-config", "--mcp-config", json.dumps(config), "--allowedTools", "mcp__screen",
               "--output-format", "stream-json", "--verbose", "--include-partial-messages",
               "--system-prompt-file", call["system_path"], "--model", "haiku"])
        check("도구: 표준 입력, 시스템 프롬프트, 환경 변수는 문답 빌더 구실의 실험 LLM 호출과 동일",
              (call["stdin"], call["system"], call["env"]), ("첫 입력", "", {"CLAUDE_CODE_EXTRA_BODY": '{"output_config":{"effort":"low"}}'}))
        note = mcp_notes()[0]
        check("MCP: initialize", (note["initialize"][0], note["initialize"][1]["result"]),
              (200, {"protocolVersion": "2025-11-25", "capabilities": {"tools": {}}, "serverInfo": {"name": "screen", "version": "1"}}))
        check("MCP: id가 없는 알림에 202와 빈 글", note["알림"], [202, None])
        check("MCP: tools/list에 화면이 준 tools를 차례대로", note["tools"],
              [{"name": "write_definitions", "description": "정의를 반영한다.", "inputSchema": tools[0]["function"]["parameters"]},
               {"name": "read_url", "description": "주소의 글을 읽는다.", "inputSchema": {"type": "object", "properties": {}}}])
        check("MCP: tools/call은 도구 결과가 올 때까지 대기", len(mcp_notes()), 1)
        check("MCP: GET, DELETE, 그 밖의 요청, 없는 중계 이름",
              (ask("/mcp/r1")[0], ask("/mcp/r1", method="DELETE")[0], json.loads(ask("/mcp/r1", {"jsonrpc": "2.0", "id": 7, "method": "없음"})[2])["error"]["code"],
               json.loads(ask("/mcp/r1", {"jsonrpc": "2.0", "id": 8, "method": "ping"})[2]), ask("/mcp/zz", {"jsonrpc": "2.0", "id": 1, "method": "ping"})[0]),
              (405, 405, -32601, {"jsonrpc": "2.0", "id": 8, "result": {}}, 404))
        second = [{"role": "user", "content": "바뀐 입력"}, dict(message),
                  {"role": "tool", "tool_call_id": "toolu_1_1", "content": "정의 1개를 반영했습니다."}]
        status, said = chat(second)
        check("도구: 이어진 요청에 다음 도구를 부른 답, 글이 없으면 빈 글",
              (status, said["choices"][0]["message"]["content"], [c["id"] for c in said["choices"][0]["message"]["tool_calls"]]),
              (200, "", ["toolu_1_3"]))
        check("도구: tool_call_id로 결과를 돌려줌, 결과가 없는 호출은 정한 글",
              [(n["id"], n["결과"]) for n in mcp_notes()[1:]],
              [("toolu_1_1", {"content": [{"type": "text", "text": "정의 1개를 반영했습니다."}], "isError": False}),
               ("toolu_1_2", {"content": [{"type": "text", "text": "화면이 이 호출의 결과를 돌려주지 않았습니다."}], "isError": False})])
        third = second + [dict(said["choices"][0]["message"]), {"role": "tool", "tool_call_id": "toolu_1_3", "content": "읽은 글"}]
        check("도구: 도구 호출 없이 끝나면 마지막 답의 글", chat(third),
              (200, {"choices": [{"message": {"role": "assistant", "content": "다 했습니다."}, "finish_reason": "stop"}]}))
        check("MCP: claudecode/toolUseId가 없으면 이름이 같은 첫 호출", mcp_notes()[-1],
              {"id": "toolu_1_3", "결과": {"content": [{"type": "text", "text": "읽은 글"}], "isError": False}})
        check("도구: claude 명령은 한 번만 실행, 호출 수는 화면의 요청만", (len(fake.log("문답 빌더")), server.posts), (1, 3))
        lines = [json.loads(line) for line in 공통.read(log_path).split("\n") if line]
        check("도구: 화면_LLM.jsonl", [list(line.items()) for line in lines], [
            [("입력", "첫 입력"), ("답", "정리합니다."),
             ("도구 호출", [{"id": "toolu_1_1", "이름": "write_definitions", "인자": write},
                         {"id": "toolu_1_2", "이름": "read_url", "인자": {"url": "http://가.example"}}])],
            [("입력", "바뀐 입력\n\n정리합니다.\n\n정의 1개를 반영했습니다."),
             ("도구 결과", [{"id": "toolu_1_1", "결과": "정의 1개를 반영했습니다."},
                         {"id": "toolu_1_2", "결과": "화면이 이 호출의 결과를 돌려주지 않았습니다."}]),
             ("답", ""), ("도구 호출", [{"id": "toolu_1_3", "이름": "read_url", "인자": {}}])],
            [("입력", "바뀐 입력\n\n정리합니다.\n\n정의 1개를 반영했습니다.\n\n\n\n읽은 글"),
             ("도구 결과", [{"id": "toolu_1_3", "결과": "읽은 글"}]), ("답", "다 했습니다.")]])

        check("도구: 도구를 부르지 않는 답", chat(first),
              (200, {"choices": [{"message": {"role": "assistant", "content": "글만 낸 답"}, "finish_reason": "stop"}]}))
        check("도구: 도구를 부른 답을 돌려주기 전의 실패는 다시 실행", (chat(first)[1]["choices"][0]["message"]["content"], waited, len(fake.log("문답 빌더"))),
              ("다시 한 답", [10], 4))
        status, said = chat(first)
        gone = said["choices"][0]["message"]["tool_calls"][0]["id"]
        status, text = chat(first + [{"role": "tool", "tool_call_id": gone, "content": "결과"}])
        check("도구: 도구를 부른 답을 돌려준 뒤의 실패는 다시 실행하지 않고 500",
              (status, "도구를 주고받던 claude 명령이 실패" in text, len(fake.log("문답 빌더")), server.failures), (500, True, 5, [text]))
        status, said = chat(first)
        left = said["choices"][0]["message"]["tool_calls"][0]["id"]
        relay = server.relays["r5"]
        status, kind, text = ask("/v1/chat/completions", {"messages": first, "tools": []})
        check("도구: tools가 빈 목록이면 글만 주고받는 방식", (status, json.loads(text), "--mcp-config" in fake.log("문답 빌더")[-1]["argv"], relay.dead),
              (200, {"choices": [{"message": {"role": "assistant", "content": "글만 주고받은 답"}}]}, False, False))
        del waited[:]
        status, text = chat(first)
        check("도구: 새 첫 요청이 오면 앞선 claude 명령을 종료", (relay.dead, relay.process.wait(timeout=30) != 0), (True, True))
        check("도구: result 줄의 is_error가 참이면 실패, 다섯 번 모두 실패하면 500", (status, "다섯 번 모두 실패" in text, waited), (500, True, [10, 20, 30, 40]))
        check("도구: 맞는 화면 도구 중계가 없는 이어진 요청은 500",
              chat(first + [{"role": "tool", "tool_call_id": left, "content": "결과"}]), (500, "이어 갈 claude 명령이 없습니다."))
    finally:
        server.close()
        sys.stderr.close()
        sys.stderr = stderr
        공통.sleep = old_sleep
        os.environ.clear()
        os.environ.update(old_env)
    fake.close()


def wrote(definitions, text=""):
    """가짜 claude가 화면의 도구 write_definitions를 부르고 text를 말로 내는 답. 화면은 도구 호출로만 정의를 받는다."""
    return {"turns": [{"text": text, "calls": [{"name": "write_definitions", "arguments": {"definitions": definitions}}]}, {"text": ""}]}


def test_screen():
    """화면 정리 프로그램. 실제 브라우저로 웹 페이지 파일을 열고 LLM만 가짜로 바꿔 끼운다."""
    try:
        import playwright  # noqa: F401
        missing = False
    except ImportError:
        missing = True
    scenario_path = os.path.join(SCENARIOS, "빵집_예약.md")
    scenario = 공통.read(scenario_path)
    material = 공통.scenario_material(scenario)

    fake = Fake({})
    blocked = os.path.join(fake.dir, "막음")
    os.makedirs(os.path.join(blocked, "playwright"))
    공통.write(os.path.join(blocked, "playwright", "__init__.py"), "raise ImportError('없음')\n")
    done = fake.run("화면_정리.py", scenario_path, fake.out, env={"PYTHONPATH": blocked})
    check("화면: 화면 실험 설치물이 없으면 두 설치 명령을 표준 오류에 적고 종료 값 1",
          (done.returncode, "python3 -m pip install playwright\n" in done.stderr, "python3 -m playwright install chromium\n" in done.stderr),
          (1, True, True))
    fake.close()
    if missing:
        print("화면 실험 설치물(playwright)이 없어 브라우저를 쓰는 확인은 건너뜁니다.")
        return

    PAY = [{"name": "결제", "parent": "빵집 예약", "sentences": ["가게에서 지불"]}]
    fake = Fake({
        "문답 빌더": [
            wrote([{"name": "빵집 예약", "sentences": ["[예약 주문]을 받는 페이지"]},
                   {"name": "예약 주문", "parent": "빵집 예약", "sentences": ["손님이 하는 주문"]}], "정리했습니다."),
            wrote(PAY),
            "더 없습니다.",
        ],
        "채점": [GRADED],
    })
    done = fake.run("화면_정리.py", scenario_path, os.path.join(fake.out, "없던", "폴더"), "sonnet", "10")
    fake.out = os.path.join(fake.out, "없던", "폴더")
    check("화면: 끝까지 실행, 결과 폴더가 없으면 생성", (done.returncode, done.stderr.count("실패"), done.stderr.count("오류")), (0, 0, 0))
    calls = fake.log("문답 빌더")
    check("화면: 정의 트리가 바뀌지 않은 차례에서 종료", len(calls), 3)
    check("화면: 문답 빌더 구실의 모델, 빈 시스템 프롬프트", (calls[0]["argv"][-1], calls[0]["system"]), ("sonnet", ""))
    check("화면: 화면이 웹 페이지 파일에 담긴 문답 빌더 프롬프트와 사용자의 자료를 보냄",
          (calls[0]["stdin"].startswith("# 문답 빌더\n"), material in calls[0]["stdin"], "사용자의_자료.md" in calls[0]["stdin"]), (True, True, True))
    check("화면: 사용자의_자료.md", fake.file("사용자의_자료.md"), material + "\n")
    check("화면: 문답.md", fake.file("문답.md"),
          "사용자: 사용자의 자료 「사용자의_자료.md」를 건넵니다.\n\n문답 빌더: 정리했습니다.\n\n사용자: 이어서 작성해 주세요.\n\n"
          "문답 빌더: 정의 트리를 고쳤습니다.\n\n사용자: 이어서 작성해 주세요.\n\n문답 빌더: 더 없습니다.\n")
    check("화면: 정의_트리.md", fake.file("정의_트리.md"),
          "# 빵집 예약\n- [예약 주문]을 받는 페이지\n\n## 예약 주문\n- 손님이 하는 주문\n\n## 결제\n- 가게에서 지불\n")
    work = json.loads(fake.file("작업.json"))
    check("화면: 작업.json은 마지막에 읽은 값", (work["kind"], len(work["turns"]), work["turns"][0]["who"], work["defs"][2], work["mats"]),
          ("qna-builder", 6, "user", [2, "결제", ["- 가게에서 지불"]], [["사용자의_자료.md", material]]))
    lines = [json.loads(line) for line in fake.file("화면_LLM.jsonl").split("\n") if line]
    # 도구를 부른 차례는 화면이 도구의 결과를 들고 한 번 더 묻는다
    check("화면: 화면_LLM.jsonl", ([list(line) for line in lines], [lines[n]["입력"] for n in (0, 2, 4)],
                               [(c["이름"], c["인자"]) for c in lines[2]["도구 호출"]], lines[3]["도구 결과"][0]["결과"], lines[4]["답"]),
          ([["입력", "답", "도구 호출"], ["입력", "도구 결과", "답"]] * 2 + [["입력", "답"]], [c["stdin"] for c in calls],
           [("write_definitions", {"definitions": PAY})], "정의 1개를 반영했습니다.\n- 결제 | 추가\n\n정의 트리 점검 도구의 제안\n- 결제: 어느 정의 문장에도 쓰이지 않은 정의 이름", "더 없습니다."))
    check("화면: 화면 그림", [os.path.isfile(os.path.join(fake.out, "화면_%d.png" % n)) for n in (1, 2, 3, 4)], [True, True, True, False])
    check("화면: 화면 그림은 PNG", open(os.path.join(fake.out, "화면_1.png"), "rb").read(8), b"\x89PNG\r\n\x1a\n")
    grow = json.loads(fake.file("자람.json"))
    check("화면: 자람.json", [[(k, v) for k, v in g.items() if k != "초"] for g in grow],
          [[("차례", 1), ("정의", 2), ("정의 문장", 2), ("호출", 2)], [("차례", 2), ("정의", 3), ("정의 문장", 3), ("호출", 4)],
           [("차례", 3), ("정의", 3), ("정의 문장", 3), ("호출", 5)]])
    check("화면: 자람.json의 객체 구성", list(grow[0]), ["차례", "초", "정의", "정의 문장", "호출"])
    result = json.loads(fake.file("결과.json"))
    check("화면: 결과.json", list(result.items()),
          [("웹 페이지", os.path.join(ROOT, "dist", "qna-builder-web-page.html")), ("모델", "sonnet"), ("바른", "7"), ("지어낸", "0"),
           ("분", result["분"]), ("차례", 3), ("호출", 5), ("정의", 3), ("정의 문장", 3), ("이어서 작성", 2), ("화면 오류", 0)])
    check("화면: 한글 그대로, 화면에도 출력", ("\\u" in fake.file("결과.json"), done.stdout), (False, fake.file("결과.json")))
    grader = fake.log("채점")[0]
    check("화면: 채점 구실", (grader["argv"][-1], grader["system"], grader["stdin"]),
          ("opus", "너는 채점자이다.", 공통.grade_input(scenario, fake.file("문답.md")[:-1], fake.file("정의_트리.md")[:-1])))
    check("화면: 채점.md", fake.file("채점.md"), GRADED + "\n")
    check("화면: 오류가 없으면 오류.md 없음", os.path.exists(os.path.join(fake.out, "오류.md")), False)
    fake.close()

    # 차례 상한, 모델 생략, PAGE
    fake = Fake({"문답 빌더": [wrote([{"name": "가", "sentences": ["a"]}]), wrote([{"name": "나", "parent": "가", "sentences": ["b"]}]), wrote([{"name": "다", "parent": "가", "sentences": ["c"]}])], "채점": [GRADED]})
    page_path = os.path.join(fake.dir, "옛_페이지.html")
    shutil.copy(os.path.join(ROOT, "dist", "qna-builder-web-page.html"), page_path)
    done = fake.run("화면_정리.py", scenario_path, fake.out, env={"PAGE": page_path})
    result = json.loads(fake.file("결과.json"))
    check("화면: 모델을 생략하면 opus, PAGE는 웹 페이지 파일의 경로",
          (done.returncode, result["모델"], fake.log("문답 빌더")[0]["argv"][-1], result["웹 페이지"]), (0, "opus", "opus", page_path))
    fake.close()
    fake = Fake({"문답 빌더": [wrote([{"name": "가", "sentences": ["a"]}]), wrote([{"name": "나", "parent": "가", "sentences": ["b"]}]), wrote([{"name": "다", "parent": "가", "sentences": ["c"]}])], "채점": [GRADED]})
    fake.run("화면_정리.py", scenario_path, fake.out, "sonnet", "2")
    result = json.loads(fake.file("결과.json"))
    check("화면: 차례 상한까지 반복", (len(fake.log("문답 빌더")), result["차례"], result["이어서 작성"], result["정의"]), (2, 2, 1, 2))
    fake.close()

    # 화면 실험 오류: 화면 LLM 서버가 500으로 응답하면 문답의 마지막 말이 사용자의 말
    import 화면_정리 as 화면
    fake = Fake({"문답 빌더": [wrote([{"name": "가", "sentences": ["a"]}], "첫 답"), {"out": "x", "exit": 2}], "채점": [GRADED]})
    old_env, old_sleep = dict(os.environ), 공통.sleep
    os.environ.clear()
    os.environ.update(fake.env)
    공통.sleep = lambda seconds: None
    stderr, sys.stderr = sys.stderr, open(os.path.join(fake.dir, "오류.txt"), "w", encoding="utf-8")
    try:
        code = 화면.main([scenario_path, fake.out, "sonnet", "5"])
    finally:
        sys.stderr.close()
        sys.stderr = stderr
        공통.sleep = old_sleep
        os.environ.clear()
        os.environ.update(old_env)
    error = fake.file("오류.md")
    check("화면 오류: 종료 값 1, 채점과 결과.json을 건너뜀",
          (code, len(fake.log("채점")), os.path.exists(os.path.join(fake.out, "결과.json")), os.path.exists(os.path.join(fake.out, "채점.md"))),
          (1, 0, False, False))
    check("화면 오류: 오류.md에 차례 번호, 까닭, 서버가 실패한 까닭, JavaScript 오류",
          ("- 차례: 2\n" in error, "- 까닭: 답을 다 받은 뒤에도 문답의 마지막 말이 사용자의 말입니다." in error,
           "다섯 번 모두 실패" in error.split("## 화면 LLM 서버가 실패한 까닭")[1], "## 화면에서 난 JavaScript 오류\n(없음)\n" in error),
          (True, True, True, True))
    check("화면 오류: 까닭을 표준 오류에", "화면 실험 오류 (차례 2): 답을 다 받은 뒤에도" in 공통.read(os.path.join(fake.dir, "오류.txt")), True)
    check("화면 오류: 화면_오류.png", open(os.path.join(fake.out, "화면_오류.png"), "rb").read(4), b"\x89PNG")
    check("화면 오류: 그때까지 저장한 파일은 그대로", (fake.file("정의_트리.md"), fake.file("문답.md"), len(json.loads(fake.file("자람.json")))),
          ("# 가\n- a\n", "사용자: 사용자의 자료 「사용자의_자료.md」를 건넵니다.\n\n문답 빌더: 첫 답\n", 1))
    check("화면 오류: 작업.json은 마지막에 읽은 값", json.loads(fake.file("작업.json"))["turns"][-1],
          {"who": "user", "text": "이어서 작성해 주세요."})
    fake.close()

    # 화면 작업 읽기: 값이 없으면 빈 목록
    class NoPage:
        def evaluate(self, script, name):
            return None
    check("화면 작업 읽기: 값이 없으면 turns와 defs는 빈 목록", (화면.read_work(NoPage()), 화면.STORED), ({"turns": [], "defs": []}, "qna-builder-v1"))


# ================================================================ 변형 견주기, 정의 트리 모양
def test_compare():
    base = tempfile.mkdtemp(prefix="확인_")
    folder = os.path.join(base, "변형")

    def put(model, number, tree, result):
        at = os.path.join(folder, "결과", "혼자_정리", model, "빵집", number)
        os.makedirs(at)
        공통.write(os.path.join(at, "정의_트리.md"), tree)
        if result:
            공통.write_json(os.path.join(at, "결과.json"), result)

    put("opus", "1", "# 가\n- a\n- b\n\n## 나\n- a\n- b\n- c\n- d\n\n## 다\n- a\n- b\n\n### 라\n- a\n\n#### 마\n", {"바른": "20", "지어낸": "2"})
    put("sonnet", "1", "# 가\n- a\n\n## 나\n- a\n- b\n\n### 라\n- a\n- b\n- c\n", {"바른": "10", "지어낸": "1"})
    put("opus", "2", "# 가\n- a\n", None)
    os.makedirs(os.path.join(base, "빈"))

    def run(program, *args):
        return subprocess.run([sys.executable, os.path.join(EXPERIMENT, program)] + list(args), capture_output=True, text=True, encoding="utf-8").stdout

    out = run("변형_견주기.py", "V=" + folder, "없음=" + os.path.join(base, "빈")).split("\n")
    check("견주기: 머리 줄", out[0], "변형         돌린 수 | 바른 | 지어낸 | 정의 | 문장 | 레벨2 | 레벨3 | 레벨4+ | 레벨3/레벨2 | 레벨2 최대/가운데 | 문장 하나뿐 | 뒤/앞 | 일찍 멈춤")
    check("견주기: sonnet 줄", out[1], "V sonnet    1 | 10.0 | 1.0 | 3.0 | 6.0 | 2.0 | 3.0 | 0.0 | 1.50 | 1.00 | 1.0 | 2.50 | 1")
    check("견주기: opus 줄 (결과.json이 없는 폴더는 제외)", out[2], "V opus      1 | 20.0 | 2.0 | 5.0 | 9.0 | 3.0 | 1.0 | 0.0 | 0.33 | 1.33 | 2.0 | 0.33 | 1")
    check("견주기: 모든 모델 줄", out[3], "V *         2 | 15.0 | 1.5 | 4.0 | 7.5 | 2.7 | 2.0 | 0.0 | 0.75 | 1.17 | 1.5 | 1.42 | 2")
    check("견주기: 실험이 하나도 없는 줄은 생략", out[4:], [""])

    screen = os.path.join(base, "화면_변형")

    def put_screen(model, number, tree, result):
        at = os.path.join(screen, "결과", "화면_정리", model, "빵집", number)
        os.makedirs(at)
        공통.write(os.path.join(at, "정의_트리.md"), tree)
        if result:
            공통.write_json(os.path.join(at, "결과.json"), result)

    put_screen("sonnet", "1", "# 가\n- a\n\n## 나\n- a\n- b\n\n### 라\n- a\n- b\n- c\n", {"바른": "10", "지어낸": "1"})
    put_screen("sonnet", "2", "# 가\n- a\n", None)
    out = run("변형_견주기.py", "화면=" + screen).split("\n")
    check("견주기: 경로의 혼자_정리 자리가 화면_정리인 파일도 탐색 (결과.json이 없는 폴더는 제외)", out[1:],
          ["화면 sonnet   1 | 10.0 | 1.0 | 3.0 | 6.0 | 2.0 | 3.0 | 0.0 | 1.50 | 1.00 | 1.0 | 2.50 | 1",
           "화면 *        1 | 10.0 | 1.0 | 3.0 | 6.0 | 2.0 | 3.0 | 0.0 | 1.50 | 1.00 | 1.0 | 2.50 | 1", ""])
    check("모양: 화면_정리 경로는 읽지 않음", run("정의_트리_모양.py", screen).split("\n")[:2], ["== " + screen, " 전체 레벨별 정의당 문장"])

    out = run("정의_트리_모양.py", folder).split("\n")
    check("모양: 폴더 줄", out[0], "== " + folder)
    check("모양: 모양 줄 1", out[1], "opus 빵집 1              바른 20 정의  5 | 레벨별 정의 수 1:1 2:2 3:1 4:1 | 레벨별 정의당 문장 1:2.0 2:3.0 3:1.0 4:0.0 | 앞 절반 3.0 뒤 절반 1.0 | 문장 하나뿐 2")
    check("모양: 모양 줄 2", out[2], "opus 빵집 2              바른  ? 정의  1 | 레벨별 정의 수 1:1 | 레벨별 정의당 문장 1:1.0 | 앞 절반 0.0 뒤 절반 1.0 | 문장 하나뿐 1")
    check("모양: 모양 줄 3", out[3], "sonnet 빵집 1            바른 10 정의  3 | 레벨별 정의 수 1:1 2:1 3:1 | 레벨별 정의당 문장 1:1.0 2:2.0 3:3.0 | 앞 절반 1.0 뒤 절반 2.5 | 문장 하나뿐 1")
    check("모양: 마지막 줄", out[4], " 전체 레벨별 정의당 문장 1:1.3(3) 2:2.7(3) 3:2.0(2) 4:0.0(1)")
    shutil.rmtree(base, True)


if __name__ == "__main__":
    for test in (test_section, test_tree, test_scenario, test_prompt, test_grade_guide, test_call, test_solo, test_single, test_multi, test_screen_server, test_screen_tools, test_screen, test_compare):
        before = len(failed)
        test()
        print("%s: %s" % (test.__name__, "맞음" if len(failed) == before else "어긋남 %d" % (len(failed) - before)))
    print("확인 %d가지 가운데 어긋남 %d가지" % (count[0], len(failed)))
    sys.exit(1 if failed else 0)
