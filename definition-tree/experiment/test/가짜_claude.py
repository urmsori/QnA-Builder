#!/usr/bin/env python3
"""확인에 쓰는 가짜 claude 명령. LLM을 부르지 않는다.

받은 인자, 실행한 폴더, 환경 변수, 시스템 프롬프트, 표준 입력을 $FAKE_DIR/log.jsonl에 적고,
$FAKE_DIR/<구실>.json에 적힌 답을 차례대로 낸다. 답이 모자라면 마지막 답을 되풀이한다.
답은 글이거나 {"out": 글, "exit": 종료 값, "sleep": 초}이다.

--mcp-config가 있으면 이어 도는 claude 호출을 흉내 낸다. 그 MCP에 붙어 도구의 목록을 받고 답을 stream-json 모양으로 낸다.
이때 답은 글이거나 {"turns": [{"text": 글, "calls": [{"name": 도구 이름, "arguments": 인자}], "exit": 종료 값}, …]}이다.
calls가 있는 차례는 도구를 부른 답 하나이다. 호출을 하나씩 MCP의 tools/call로 보내고 받은 결과를 $FAKE_DIR/mcp.jsonl에 적는다.
exit가 있는 차례에서는 그 종료 값으로 곧바로 끝난다. calls가 없는 차례는 마지막 답이다.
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



def mcp_mode(answer):
    import urllib.request
    url = json.loads(argv[argv.index("--mcp-config") + 1])["mcpServers"]["screen"]["url"]
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    sent = [0]

    def rpc(method, params=None, notify=False):
        body = {"jsonrpc": "2.0", "method": method}
        if params is not None:
            body["params"] = params
        if not notify:
            sent[0] += 1
            body["id"] = sent[0]
        request = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"),
                                         headers={"Content-Type": "application/json", "Accept": "application/json, text/event-stream"})
        with opener.open(request, timeout=120) as got:
            text = got.read().decode("utf-8")
            return (got.status, json.loads(text) if text else None)

    def note(value):
        with open(os.path.join(folder, "mcp.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps(value, ensure_ascii=False) + "\n")

    def say(value):
        sys.stdout.write(json.dumps(value, ensure_ascii=False) + "\n")
        sys.stdout.flush()

    note({"initialize": rpc("initialize", {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "가짜"}}),
          "알림": rpc("notifications/initialized", notify=True), "tools": rpc("tools/list")[1]["result"]["tools"]})
    turns = answer["turns"] if "turns" in answer else [{"text": answer.get("out", "")}]
    used = 0
    for turn in turns:
        if "exit" in turn:
            sys.stdout.write(turn.get("out", ""))
            sys.exit(turn["exit"])
        say({"type": "stream_event", "event": {"type": "message_start"}})
        if turn.get("text"):
            say({"type": "assistant", "message": {"content": [{"type": "text", "text": turn["text"]}]}})
        calls = []
        for call in turn.get("calls", []):
            used += 1
            calls.append(dict(call, id="toolu_%d_%d" % (n + 1, used)))
            say({"type": "assistant", "message": {"content": [
                {"type": "tool_use", "id": calls[-1]["id"], "name": "mcp__screen__" + call["name"], "input": call["arguments"]}]}})
        if not calls:
            say({"type": "stream_event", "event": {"type": "message_delta", "delta": {"stop_reason": "end_turn"}}})
            say({"type": "result", "subtype": "success", "is_error": bool(turn.get("error")), "result": turn.get("text", "")})
            sys.exit(1 if turn.get("error") else 0)
        say({"type": "stream_event", "event": {"type": "message_delta", "delta": {"stop_reason": "tool_use"}}})
        for call in calls:
            params = {"name": call["name"], "arguments": call["arguments"]}
            if not turn.get("no_meta"):
                params["_meta"] = {"claudecode/toolUseId": call["id"]}
            note({"id": call["id"], "결과": rpc("tools/call", params)[1]["result"]})


answers = json.load(open(os.path.join(folder, role + ".json"), encoding="utf-8"))
answer = answers[min(n, len(answers) - 1)]
if isinstance(answer, str):
    answer = {"out": answer}
time.sleep(answer.get("sleep", 0))
if "--mcp-config" in argv and ("turns" in answer or "exit" not in answer):
    mcp_mode(answer)
sys.stdout.buffer.write(answer.get("out", "").encode("utf-8"))
sys.exit(answer.get("exit", 0))
