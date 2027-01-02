#!/usr/bin/env python3
"""정리_실험.py의 확인. LLM을 부르지 않고 가짜 claude 명령으로 돌린다.

    python3 test/정리_실험_확인.py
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
sys.path.insert(0, EXPERIMENT)
import 정리_실험 as 실험

SCENARIO = os.path.join(EXPERIMENT, "scenarios", "빵집_예약.md")
GRADED = "===숨은 사정===\n- 1\n===바른 수===\n 7 \n===지어낸 것===\n없음\n===지어낸 수===\n0\n===사실과 다른 수===\n1\n===가정으로 표시한 다른 수===\n2"
bad = []


def check(name, got, want=True):
    if got != want:
        bad.append(name)
        print("어긋남: %s\n  나온 값: %r\n  바라는 값: %r" % (name, got, want))


class Fake:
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
        self.target = os.path.join(self.dir, "대상.md")
        실험.write(self.target, "# 대상 글\n- 문장\n")
        self.env = dict(os.environ, FAKE_DIR=self.dir, PATH=os.path.join(self.dir, "bin") + os.pathsep + os.environ["PATH"],
                        CLAUDE_CODE_SESSION_ID="지울 것", CLAUDE_CODE_USER_EMAIL="지울 것")

    def run(self, *args):
        return subprocess.run([sys.executable, os.path.join(EXPERIMENT, "정리_실험.py")] + list(args), env=self.env,
                              capture_output=True, text=True, encoding="utf-8", cwd=self.dir)

    def log(self, role):
        path = os.path.join(self.dir, "log.jsonl")
        calls = [json.loads(line) for line in open(path, encoding="utf-8")] if os.path.exists(path) else []
        return [c for c in calls if c["역할"] == role]

    def file(self, name):
        return 실험.read(os.path.join(self.out, name))

    def close(self):
        shutil.rmtree(self.dir, True)


def test_parts():
    tables, attach = 실험.instance()
    check("인스턴스: 붙임 글 넷", sorted(attach), ["맡긴 정리의 문답 빌더 역할", "문답 정리의 문답 빌더 역할", "사용자 역할", "채점 역할"])
    check("인스턴스: 표의 이름과 긴 값의 이름이 같음", sorted(tables["붙임 글"]), sorted(attach))
    check("인스턴스: 하나뿐인 정의는 속성마다 한 줄", (tables["실험 실행"]["차례 상한"], tables["실험 실행"]["대기 표시"], tables["채점"]["채점 안내"]), ("60", "===대기===", "experiment/정리_채점.md"))
    check("인스턴스: 여럿인 정의는 이름마다 속성의 값", (tables["역할"]["채점 역할"], tables["진행 방식"]["맡긴 정리"]["명령에 쓰는 말"]), ({"모델": "opus", "받는 글": "없음", "붙임 글": "채점 역할", "나온 곳": "이전 정의 트리"}, "맡김"))
    check("인스턴스: 다른 인스턴스를 가리키는 값은 있는 이름", [v for n in ("진행 방식", "역할") for r in tables[n].values() for v in [r["붙임 글"]] if v not in attach and v != "진행 방식의 붙임 글"], [])
    check("인스턴스: 세는 내용은 프로그램이 아는 말이거나 채점의 섹션", [r["세는 내용"] for r in tables["잰 값"].values() if r["세는 내용"] not in 실험.COUNTS and r["재는 글"] != "채점"], [])
    check("섹션", 실험.sections("앞말\n=== 정의 트리 ===\n# 가\n- 나\n===대기===\n"), {"정의 트리": "# 가\n- 나", "대기": ""})
    check("붙임 글은 실험 대상 글을 고치지 않고 아래에 붙음", 실험.below("글\n", "붙임"), "글\n\n---\n붙임\n")
    m = 실험.measure(tables, {"아이디어 트리": "- 가\n  - 나일까? (질문)\n글", "정의 트리": "# 가\n- 1\n- 2\n## 나\n- 1",
                              "인스턴스": "# 품목\n| 이름 | 가격 | 나온 곳 |\n|---|---|---|\n| 소금빵 | 3,200원 | 자료 |\n| 식빵 | ? | ? |\n\n# 가게\n| 속성 | 값 |\n|---|---|\n| 전화 | ? |"})
    check("잰 값: 채점이 없으면 채점에서 읽는 값은 뺌", m, {"아이디어": 2, "질문으로 남은 아이디어": 1, "정의": 2, "정의 문장": 3, "가장 긴 정의": 2, "인스턴스": 3, "채우지 못한 값": 3})
    check("잰 값: 채점에서 읽는 값", 실험.measure(tables, {"채점": GRADED}), {"바른": 7, "사실과 다른 내용": 1, "가정으로 표시한 다른 내용": 2, "추론으로 채운 항목": 0})
    given = 실험.material(실험.read(SCENARIO))
    check("맡긴 정리의 자료", (given.startswith("## 하려는 것\n"), "\n## 사정\n1. 까닭" in given, "## 함께 건넨 글\n```\n○○빵집 메뉴\n소금빵 3,200원" in given, "버릇" in given), (True, True, True, False))


def test_entrusted():
    fake = Fake({"문답 빌더": ["===아이디어 트리===\n- 가\n  - 나일까?\n===정의 트리===\n# 빵집\n- 문장\n===질문===\n무엇?\n===답변===\n가정\n===대기===",
                            "===인스턴스===\n# 품목\n| 이름 | 가격 |\n|---|---|\n| 소금빵 | ? |\n===대기===", "===대기==="], "채점": [GRADED]})
    done = fake.run("맡김", fake.target, SCENARIO, fake.out, "sonnet", "10")
    check("맡김: 끝까지 실행", done.returncode, 0)
    calls = fake.log("문답 빌더")
    check("맡김: 대기 표시를 낸 차례에서 실험 글이 바뀌지 않았으면 종료", len(calls), 3)
    check("맡김: 실험 대상 글 전체와 붙임 글", calls[0]["system"].startswith("# 대상 글\n- 문장\n\n---\n너는 문답 빌더이다. 사용자는 자료를 주고"))
    check("맡김: 모델", calls[0]["argv"][-1], "sonnet")
    check("맡김: 지울 환경 변수", [k for k in ("CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_USER_EMAIL") if k in calls[0]["env"]], [])
    check("맡김: 첫 입력", calls[0]["stdin"].startswith("===사용자의 자료===\n## 하려는 것") and calls[0]["stdin"].endswith("===문답===\n(없음)\n\n===아이디어 트리===\n(없음)\n\n===정의 트리===\n(없음)\n\n===인스턴스===\n(없음)\n"))
    check("맡김: 둘째 입력에 고친 글과 이어서 작성하라는 말", ("질문: 무엇?\n답변: 가정\n\n사용자: 이어서 작성해 주세요." in calls[1]["stdin"], "===정의 트리===\n# 빵집\n- 문장\n" in calls[1]["stdin"]), (True, True))
    check("맡김: 실험 글 파일", (fake.file("아이디어_트리.md"), fake.file("정의_트리.md"), fake.file("인스턴스.md")), ("- 가\n  - 나일까?\n", "# 빵집\n- 문장\n", "# 품목\n| 이름 | 가격 |\n|---|---|\n| 소금빵 | ? |\n"))
    grader = fake.log("채점")[0]
    check("맡김: 채점 역할은 정의 트리와 인스턴스를 함께 받음", ("[정의 트리]\n# 빵집\n- 문장\n\n[인스턴스]\n# 품목\n| 이름 | 가격 |" in grader["stdin"], grader["system"], grader["argv"][-1]), (True, "너는 채점자이다.", "opus"))
    result = json.loads(fake.file("결과.json"))
    check("맡김: 결과.json", {k: result[k] for k in ("시나리오", "진행 방식", "모델", "막힘", "차례", "정의", "정의 문장", "가장 긴 정의", "아이디어", "질문으로 남은 아이디어", "인스턴스", "채우지 못한 값", "바른", "사실과 다른 내용", "가정으로 표시한 다른 내용", "추론으로 채운 항목")},
          {"시나리오": "빵집_예약", "진행 방식": "맡긴 정리", "모델": "sonnet", "막힘": False, "차례": 3, "정의": 1, "정의 문장": 1, "가장 긴 정의": 1, "아이디어": 2, "질문으로 남은 아이디어": 1, "인스턴스": 1, "채우지 못한 값": 1, "바른": 7, "사실과 다른 내용": 1, "가정으로 표시한 다른 내용": 2, "추론으로 채운 항목": 0})
    fake.close()

    fake = Fake({"문답 빌더": ["===정의 트리===\n# 가\n- 나"], "채점": [GRADED]})
    fake.run("맡김", fake.target, SCENARIO, fake.out, "sonnet", "2")
    check("맡김: 차례 상한", (len(fake.log("문답 빌더")), json.loads(fake.file("결과.json"))["차례"]), (2, 2))
    fake.close()


def test_blocked():
    fake = Fake({"문답 빌더": [{"out": "safeguards flagged", "exit": 1}], "채점": [GRADED]})
    실험_sleep = os.environ.get("X")
    done = subprocess.run([sys.executable, "-c", "import sys,time\nsys.path.insert(0, %r)\ntime.sleep=lambda s: None\nimport 정리_실험 as m\nm.main(sys.argv[1:])" % EXPERIMENT,
                           "맡김", fake.target, SCENARIO, fake.out, "sonnet", "3"], env=fake.env, capture_output=True, text=True, encoding="utf-8", cwd=fake.dir)
    result = json.loads(fake.file("결과.json"))
    check("막힘: 호출이 끝내 실패하면 막힌 실험 실행으로 기록", (done.returncode, result["막힘"], "바른" in result, len(fake.log("문답 빌더")), len(fake.log("채점"))), (0, True, False, 5, 0))
    check("막힘: 막힘.md", "safeguards flagged" in fake.file("막힘.md"))
    fake.close()


def test_dialogue():
    fake = Fake({"문답 빌더": ["===말===\n쉬는 날은 언제인가요?", "===정의 트리===\n# 빵집\n- 월요일에 쉬는 가게\n===대기===", "===대기==="],
                 "사용자": ["월요일입니다."], "채점": [GRADED]})
    done = fake.run("문답", fake.target, SCENARIO, fake.out, "sonnet", "10")
    check("문답: 끝까지 실행", done.returncode, 0)
    calls = fake.log("문답 빌더")
    check("문답: 첫 입력은 시나리오의 첫 말", calls[0]["stdin"].startswith("===문답===\n사용자: 우리 빵집 예약 주문 받는 페이지를 만들고 싶어요.\n\n===아이디어 트리==="))
    user = fake.log("사용자")
    check("문답: 사용자 역할은 시나리오 전체와 붙임 글을 받고 말에 답함", (len(user), user[0]["system"].endswith("---\n너는 이 글의 답변자이다. 상대가 방금 한 말에 답하는 답변자의 말만 낸다.\n"), user[0]["stdin"], user[0]["argv"][-1]), (1, True, "쉬는 날은 언제인가요?\n", "sonnet"))
    check("문답: 문답.md", fake.file("문답.md"), "사용자: 우리 빵집 예약 주문 받는 페이지를 만들고 싶어요.\n\n문답 빌더: 쉬는 날은 언제인가요?\n\n사용자: 월요일입니다.\n\n사용자: 이어서 작성해 주세요.\n")
    check("문답: 진행 방식", json.loads(fake.file("결과.json"))["진행 방식"], "문답 정리")
    fake.close()


def test_compare():
    folder = tempfile.mkdtemp(prefix="확인_")
    for i, (right, blocked) in enumerate(((26, False), (29, False), (None, True))):
        at = os.path.join(folder, "가", str(i))
        os.makedirs(at)
        r = {"실험 대상 글": "/x/qna-builder/정의_트리", "시나리오": "빵집_예약", "진행 방식": "맡긴 정리", "모델": "sonnet", "막힘": blocked, "분": 2.0, "차례": 3,
             "정의": 10, "정의 문장": 30 + i, "가장 긴 정의": 5, "아이디어": 50, "질문으로 남은 아이디어": 2, "인스턴스": 20, "채우지 못한 값": 4}
        if right is not None:
            r.update({"바른": right, "사실과 다른 내용": 1, "추론으로 채운 항목": 3})
        실험.write(os.path.join(at, "결과.json"), json.dumps(r, ensure_ascii=False))
    done = subprocess.run([sys.executable, os.path.join(EXPERIMENT, "정리_실험.py"), "비교", folder], capture_output=True, text=True, encoding="utf-8")
    row = done.stdout.strip().split("\n")[-1]
    check("비교: 조건마다 횟수와 막힘과 가장 작은 값~가장 큰 값", row, "| %s | qna-builder/정의_트리 | 빵집_예약 | 맡긴 정리 | sonnet | 3 | 1 | 26~29 | 1 | - | 3 | 50 | 2 | 10 | 30~31 | 5 | 20 | 4 | 2.0 |" % folder)
    shutil.rmtree(folder, True)


tests = [test_parts, test_entrusted, test_blocked, test_dialogue, test_compare]
for t in tests:
    t()
print("확인 가운데 어긋남 %d가지" % len(bad))
sys.exit(1 if bad else 0)
