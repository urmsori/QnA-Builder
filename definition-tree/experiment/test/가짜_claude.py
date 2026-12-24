#!/usr/bin/env python3
"""확인에 쓰는 가짜 claude 명령. LLM을 부르지 않는다.

받은 인자, 실행한 폴더, 환경 변수, 시스템 프롬프트, 표준 입력을 $FAKE_DIR/log.jsonl에 적고,
$FAKE_DIR/<구실>.json에 적힌 답을 차례대로 낸다. 답이 모자라면 마지막 답을 되풀이한다.
답은 글이거나 {"out": 글, "exit": 종료 값, "sleep": 초}이다.
"""
import json
import os
import sys
import time

folder = os.environ["FAKE_DIR"]
argv = sys.argv[1:]
system_path = argv[argv.index("--system-prompt-file") + 1] if "--system-prompt-file" in argv else ""
system = open(system_path, encoding="utf-8").read() if system_path else ""
stdin = sys.stdin.buffer.read().decode("utf-8")

if system == "너는 채점자이다.":
    role = "채점"
elif "\n너는 이 글의 답변자이다." in system:
    role = "사용자"
elif "맡은 정의는 정의 트리 작성, 정의 트리 수정." in system:
    role = "작성"
elif "맡은 정의는 문답 빌더의 문답." in system:
    role = "질문"
elif "맡은 정의는 정의 트리 점검." in system:
    role = "점검"
else:
    role = "문답 빌더"

count_path = os.path.join(folder, role + ".count")
n = int(open(count_path).read()) if os.path.exists(count_path) else 0
open(count_path, "w").write(str(n + 1))

WATCHED = ("CLAUDE_CODE_USER_EMAIL", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_REMOTE_SESSION_ID", "CLAUDE_CODE_REMOTE",
           "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_OWNER", "CLAUDE_CODE_EXTRA_BODY",
           "CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS")
keys = [k for k in WATCHED if k in os.environ]
with open(os.path.join(folder, "log.jsonl"), "a", encoding="utf-8") as f:
    f.write(json.dumps({"구실": role, "번호": n + 1, "argv": argv, "cwd": os.getcwd(), "system_path": system_path,
                        "system": system, "stdin": stdin, "env": {k: os.environ[k] for k in keys}},
                       ensure_ascii=False) + "\n")

answers = json.load(open(os.path.join(folder, role + ".json"), encoding="utf-8"))
answer = answers[min(n, len(answers) - 1)]
if isinstance(answer, str):
    answer = {"out": answer}
time.sleep(answer.get("sleep", 0))
sys.stdout.buffer.write(answer.get("out", "").encode("utf-8"))
sys.exit(answer.get("exit", 0))
