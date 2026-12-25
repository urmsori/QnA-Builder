#!/usr/bin/env python3
"""화면 정리 프로그램.

웹 페이지 파일을 실제 브라우저로 열고 실제 LLM을 붙여 시나리오 자료를 혼자 정리하게 하는 실험을 한 번 진행한다.
Python에 딸린 기능과 화면 실험 설치물(Python의 playwright 패키지, Playwright가 다루는 Chromium)로 동작한다.

    python3 화면_정리.py <실험 시나리오> <실험 결과 폴더> [모델] [차례 상한]

환경 변수 PAGE는 웹 페이지 파일의 경로이다. 없으면 저장소의 dist/qna-builder-web-page.html을 쓴다.
"""
import glob
import json
import os
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import 실험_공통 as 공통

USAGE = "python3 화면_정리.py <실험 시나리오> <실험 결과 폴더> [모델] [차례 상한]"
PAGE = os.path.join(공통.ROOT, "dist", "qna-builder-web-page.html")
INSTALL = ("python3 -m pip install playwright", "python3 -m playwright install chromium")
BUILDER_SECONDS = 600
GRADER_SECONDS = 900
GRADER = "opus"

WIDTH, HEIGHT = 1300, 820
FIND_SECONDS = 30          # 화면을 연 뒤 입력 칸과 단추를 찾는 시간
WAIT_START = 1.5           # 보내기로부터 확인을 시작하기까지
WAIT_AFTER = 0.5           # 멈추기 단추가 사라진 뒤 더 기다리는 시간
WAIT_LIMIT = 900           # 화면 정리 차례마다 기다리는 한도
WAIT_STEP = 0.2            # 멈추기 단추를 다시 확인하는 사이

STORED = "qna-builder-v1"
ADDRESS_BOX = 'input[placeholder="http://llm.example/v1"]'
ATTACH_BUTTON = 'button:text-is("자료 붙이기")'
STOP_BUTTON = 'button:text-is("멈추기")'
TALK_BOX = 'textarea[placeholder^="질문에 답하거나"]'
MATERIAL_NAME = "사용자의_자료.md"
MATERIAL_KIND = "text/markdown"
CONTINUE = "이어서 작성해 주세요."


class ScreenError(Exception):
    """화면 실험 오류."""


# ---------------------------------------------------------------- 화면 LLM 서버

MCP_NAME = "screen"                     # 화면 MCP 서버의 이름
TOOL_PREFIX = "mcp__%s__" % MCP_NAME    # LLM이 받는 도구 이름의 앞에 붙는 말
NO_RESULT = "화면이 이 호출의 결과를 돌려주지 않았습니다."
NO_RELAY = "이어 갈 claude 명령이 없습니다."
JSON_KIND = "application/json; charset=utf-8"
TEXT_KIND = "text/plain; charset=utf-8"


def joined(messages):
    """messages에서 content가 글인 항목의 content를 빈 줄 하나를 사이에 두고 이은 글."""
    return "\n\n".join(m["content"] for m in messages if isinstance(m, dict) and isinstance(m.get("content"), str))


class Relay:
    """화면 도구 중계. 이어 도는 claude 호출 하나와 화면 MCP 서버의 도구를 맡는다."""

    def __init__(self, name, port, tools, text, model):
        self.name, self.port, self.text, self.model = name, port, text, model
        self.tools = []                     # 화면 MCP 서버가 tools/list에 내는 도구
        for tool in tools:
            f = tool.get("function") if isinstance(tool, dict) else None
            if isinstance(f, dict) and isinstance(f.get("name"), str):
                self.tools.append({"name": f["name"], "description": f.get("description", ""),
                                   "inputSchema": f.get("parameters") or {"type": "object", "properties": {}}})
        self.cond = threading.Condition()
        self.events = []        # 화면에 응답할 답. ("calls", 글, 호출 목록), ("final", 글), ("fail", 까닭)
        self.calls = []         # 화면에 알릴 도구 호출. {"id", "name", "input"}
        self.claimed = set()    # tools/call을 받은 호출 id
        self.results = {}       # 호출 id → 도구 결과
        self.waiting = []       # 화면에 돌려주고 결과를 기다리는 호출 id
        self.handed = False     # 화면에 도구를 부른 답을 돌려준 적이 있는지
        self.dead = False
        self.process = None
        self.run = 0            # 실행한 횟수. 앞선 실행이 남긴 줄을 버리는 데 쓴다.

    # ---- 이어 도는 claude 호출
    def start(self):
        system = 공통._system_file("")
        config = json.dumps({"mcpServers": {MCP_NAME: {"type": "http", "url": "http://127.0.0.1:%d/mcp/%s" % (self.port, self.name)}}})
        command = ["claude", "-p", "--tools", "", "--strict-mcp-config", "--mcp-config", config, "--allowedTools", "mcp__" + MCP_NAME,
                   "--output-format", "stream-json", "--verbose", "--include-partial-messages",
                   "--system-prompt-file", system, "--model", self.model]
        with self.cond:
            self.run += 1
            run = self.run
            self.events, self.calls, self.claimed, self.results, self.waiting = [], [], set(), {}, []
        try:
            process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                       cwd=os.path.dirname(system), env=공통.call_env(공통.think_off("")))
        except OSError as error:
            self.put(run, ("fail", "실행 못 함, 출력 %s" % error))
            return
        with self.cond:
            self.process = process
            if self.dead:
                process.kill()
        threading.Thread(target=self.feed, args=(process,), daemon=True).start()
        threading.Thread(target=self.watch, args=(process, run), daemon=True).start()

    def feed(self, process):
        try:
            process.stdin.write(self.text.encode("utf-8"))
            process.stdin.close()
        except OSError:
            pass

    def put(self, run, event):
        with self.cond:
            if run == self.run:
                self.events.append(event)
                self.cond.notify_all()

    def watch(self, process, run):
        """claude 명령의 출력을 한 줄씩 읽어 화면에 응답할 답을 만든다."""
        texts, calls, other, done = [], [], [], False
        for raw in process.stdout:
            line = raw.decode("utf-8", "replace")
            try:
                data = json.loads(line)
            except ValueError:
                data = None
            if not isinstance(data, dict):
                other.append(line)      # JSON 객체가 아닌 줄은 실패한 까닭에 적을 출력
                continue
            kind = data.get("type")
            event = data.get("event") if isinstance(data.get("event"), dict) else {}
            if kind == "stream_event" and event.get("type") == "message_start":
                texts, calls = [], []
            elif kind == "assistant":
                content = (data.get("message") or {}).get("content")
                for part in content if isinstance(content, list) else []:
                    if not isinstance(part, dict):
                        continue
                    if part.get("type") == "text" and isinstance(part.get("text"), str):
                        texts.append(part["text"])
                    elif part.get("type") == "tool_use":
                        call = {"id": str(part.get("id")), "name": str(part.get("name")), "input": part.get("input")}
                        calls.append(call)
                        with self.cond:
                            if run == self.run:
                                self.calls.append(call)
                                self.cond.notify_all()
            elif kind == "stream_event" and event.get("type") == "message_delta":
                if (event.get("delta") or {}).get("stop_reason") == "tool_use" and calls:
                    self.put(run, ("calls", "\n\n".join(texts), calls))
                    texts, calls = [], []
            elif kind == "result":
                done = True
                said = data.get("result")
                if data.get("is_error"):
                    self.put(run, ("fail", "종료 값 %s, 출력 %s" % (process.wait(), (said if isinstance(said, str) else line)[:200])))
                else:
                    self.put(run, ("final", said.strip() if isinstance(said, str) else ""))
        code = process.wait()
        if not done:
            self.put(run, ("fail", "종료 값 %s, 출력 %s" % (code, "".join(other)[:200])))

    def kill(self):
        with self.cond:
            self.dead = True
            process = self.process
            self.cond.notify_all()
        if process is not None and process.poll() is None:
            try:
                process.kill()
            except OSError:
                pass

    # ---- 화면의 요청
    def next_answer(self, deadline):
        """화면에 응답할 답 하나. 제한 시간 안에 얻지 못하면 claude 명령을 끝내고 실패한 까닭을 낸다."""
        with self.cond:
            while not self.events:
                left = deadline - time.time()
                if left <= 0 or self.dead:
                    break
                self.cond.wait(left)
            if self.events:
                return self.events.pop(0)
            self.run += 1       # 이 실행이 뒤늦게 내는 줄을 버린다.
            process = self.process
        if process is not None and process.poll() is None:
            process.kill()
        return ("fail", "제한 시간 %d초 넘김" % BUILDER_SECONDS if not self.dead else "claude 명령을 종료함")

    def answer(self, deadline):
        """화면의 요청 하나에 응답할 답. 도구를 부른 답을 돌려준 적이 없으면 실패한 호출을 다섯 번째 시도까지 되풀이한다."""
        attempt = 1
        while True:
            event = self.next_answer(deadline)
            if event[0] != "fail":
                break
            sys.stderr.write("실험 LLM 호출 실패 (%s, 시도 %d): %s\n" % (self.model, attempt, event[1]))
            sys.stderr.flush()
            if self.handed or self.dead:
                return ("fail", "도구를 주고받던 claude 명령이 실패했습니다 (%s): %s" % (self.model, event[1]))
            if attempt >= 공통.TRIES:
                return ("fail", "실험 LLM 호출이 다섯 번 모두 실패했습니다 (%s)." % self.model)
            공통.sleep(attempt * 10)
            attempt += 1
            deadline = time.time() + BUILDER_SECONDS
            self.start()
        if event[0] == "calls":
            with self.cond:
                self.handed = True
                self.waiting = [call["id"] for call in event[2]]
        return event

    def give(self, results):
        """화면이 보낸 도구 결과를 붙잡아 둔 호출에 돌려준다. 돌려준 (호출 id, 결과)의 목록을 낸다."""
        with self.cond:
            given = [(call_id, results.get(call_id, NO_RESULT)) for call_id in self.waiting]
            self.results.update(given)
            self.waiting = []
            self.cond.notify_all()
        return given

    # ---- 화면 MCP 서버
    def tool_result(self, params):
        """tools/call 하나의 결과. 화면이 도구 결과를 보낼 때까지 기다린다."""
        meta = params.get("_meta") if isinstance(params.get("_meta"), dict) else {}
        call_id = meta.get("claudecode/toolUseId")
        name = TOOL_PREFIX + str(params.get("name"))
        with self.cond:
            run = self.run
            while not self.dead and run == self.run:
                if call_id is None:
                    for call in self.calls:
                        if call["id"] not in self.claimed and call["name"] == name:
                            call_id = call["id"]
                            break
                if call_id is not None:
                    self.claimed.add(call_id)
                if call_id is not None and call_id in self.results:
                    return {"content": [{"type": "text", "text": self.results[call_id]}], "isError": False}
                self.cond.wait(1)
        return {"content": [{"type": "text", "text": "claude 명령이 종료되었습니다."}], "isError": True}

    def rpc(self, body):
        """JSON-RPC 요청 하나. (상태 번호, 응답할 객체 또는 None)을 돌려준다."""
        try:
            request = json.loads(body.decode("utf-8"))
        except ValueError:
            request = None
        if not isinstance(request, dict):
            return 200, {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "JSON-RPC 요청이 아닙니다."}}
        if "id" not in request:
            return 202, None        # 알림
        method = request.get("method")
        params = request.get("params") if isinstance(request.get("params"), dict) else {}
        if method == "initialize":
            result = {"protocolVersion": params.get("protocolVersion") or "2025-03-26", "capabilities": {"tools": {}},
                      "serverInfo": {"name": MCP_NAME, "version": "1"}}
        elif method == "tools/list":
            result = {"tools": self.tools}
        elif method == "tools/call":
            result = self.tool_result(params)
        elif method == "ping":
            result = {}
        else:
            return 200, {"jsonrpc": "2.0", "id": request["id"], "error": {"code": -32601, "message": "없는 요청입니다."}}
        return 200, {"jsonrpc": "2.0", "id": request["id"], "result": result}


class LlmServer:
    """claude 명령을 OpenAI 호환 형식의 주소로 내놓는 HTTP 서버. 웹 페이지 파일도 같은 주소 아래에 내놓는다."""

    def __init__(self, page_path, model, log_path):
        self.page_path, self.model, self.log_path = page_path, model, log_path
        self.posts = 0          # 처리한 POST /v1/chat/completions 요청의 수
        self.failures = []      # 실패한 까닭
        self.relays = {}        # 중계 이름 → 화면 도구 중계
        self.lock = threading.Lock()
        owner = self

        class Handler(BaseHTTPRequestHandler):
            def relay(self):
                path = self.path.split("?")[0]
                return owner.relays.get(path[len("/mcp/"):]) if path.startswith("/mcp/") else None

            def do_GET(self):
                path = self.path.split("?")[0]
                if path.startswith("/mcp/"):
                    return self.reply(405 if self.relay() else 404, TEXT_KIND, "")
                if path != "/":
                    return self.reply(404, TEXT_KIND, "없는 주소입니다.")
                with open(owner.page_path, "rb") as f:
                    self.reply(200, "text/html; charset=utf-8", f.read())

            def do_DELETE(self):
                self.reply(405 if self.relay() else 404, TEXT_KIND, "")

            def do_POST(self):
                path = self.path.split("?")[0]
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
                if path.startswith("/mcp/"):
                    relay = self.relay()
                    if relay is None:
                        return self.reply(404, TEXT_KIND, "없는 주소입니다.")
                    status, said = relay.rpc(body)
                    return self.reply(status, "application/json", "" if said is None else json.dumps(said, ensure_ascii=False))
                if path != "/v1/chat/completions":
                    return self.reply(404, TEXT_KIND, "없는 주소입니다.")
                self.reply(*owner.answer(body))

            def reply(self, status, kind, body):
                data = body if isinstance(body, bytes) else body.encode("utf-8")
                try:
                    self.send_response(status)
                    self.send_header("Content-Type", kind)
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                except OSError:
                    pass    # 화면이 기다리지 않고 요청을 끊은 경우

            def log_message(self, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)    # 포트 0은 비어 있는 포트 하나
        self.server.daemon_threads = True
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def answer(self, body):
        """POST 요청 하나를 화면의 LLM 요청으로 처리한다. (상태 번호, Content-Type, 응답의 글)을 돌려준다."""
        arrived = time.time()
        text, record, message, failed = "", {}, None, None
        try:
            request = json.loads(body.decode("utf-8"))
            messages = request.get("messages") or []
            tools = request.get("tools")
            text = joined(messages)
        except (ValueError, AttributeError, TypeError) as error:
            failed = "화면이 보낸 요청을 읽지 못했습니다: %s" % error
        else:
            if isinstance(tools, list) and tools:
                message, failed = self.relayed(messages, tools, text, arrived + BUILDER_SECONDS, record)
            else:
                try:
                    # 문답 빌더 구실의 시스템 프롬프트는 빈 글, 실험 입력 글은 화면이 보낸 글 전체
                    message = {"choices": [{"message": {"role": "assistant", "content": 공통.call("", text, self.model, BUILDER_SECONDS)}}]}
                except 공통.ExperimentError as error:
                    failed = str(error)
        line = {"입력": text}
        if "도구 결과" in record:
            line["도구 결과"] = record["도구 결과"]
        line["답"] = failed if failed is not None else message["choices"][0]["message"]["content"]
        if "도구 호출" in record:
            line["도구 호출"] = record["도구 호출"]
        with self.lock:
            self.posts += 1
            if failed is not None:
                self.failures.append(failed)
            with open(self.log_path, "a", encoding="utf-8") as f:
                f.write(json.dumps(line, ensure_ascii=False) + "\n")
        if failed is not None:
            return 500, TEXT_KIND, failed
        return 200, JSON_KIND, json.dumps(message, ensure_ascii=False)

    def relayed(self, messages, tools, text, deadline, record):
        """화면 도구 중계로 요청 하나를 처리한다. (응답할 객체, 실패한 까닭)을 돌려준다."""
        results = {}
        for m in messages:
            if isinstance(m, dict) and m.get("role") == "tool":
                content = m.get("content")
                results[str(m.get("tool_call_id"))] = content if isinstance(content, str) else json.dumps(content, ensure_ascii=False)
        with self.lock:
            if not results:         # 첫 요청
                old = list(self.relays.values())
                relay = Relay("r%d" % (len(self.relays) + 1), self.port, tools, text, self.model)
                self.relays[relay.name] = relay
            else:                   # 이어진 요청
                old = []
                relay = next((r for r in self.relays.values() if not r.dead and any(i in results for i in r.waiting)), None)
        if relay is None:
            return None, NO_RELAY
        if not results:
            for other in old:       # 화면이 결과를 돌려주지 않은 claude 명령을 남기지 않는다.
                other.kill()
            relay.start()
        else:
            record["도구 결과"] = [{"id": call_id, "결과": result} for call_id, result in relay.give(results)]
        event = relay.answer(deadline)
        if event[0] == "fail":
            relay.kill()
            return None, event[1]
        if event[0] == "final":
            return {"choices": [{"message": {"role": "assistant", "content": event[1]}, "finish_reason": "stop"}]}, None
        record["도구 호출"] = [{"id": c["id"], "이름": self.tool_name(c["name"]), "인자": c["input"]} for c in event[2]]
        tool_calls = [{"id": c["id"], "type": "function",
                       "function": {"name": self.tool_name(c["name"]), "arguments": json.dumps(c["input"], ensure_ascii=False)}}
                      for c in event[2]]
        return {"choices": [{"message": {"role": "assistant", "content": event[1], "tool_calls": tool_calls},
                             "finish_reason": "tool_calls"}]}, None

    @staticmethod
    def tool_name(name):
        return name[len(TOOL_PREFIX):] if name.startswith(TOOL_PREFIX) else name

    def close(self):
        for relay in list(self.relays.values()):
            relay.kill()
        self.server.shutdown()
        self.server.server_close()


# ---------------------------------------------------------------- 실험 브라우저

def not_installed():
    sys.stderr.write("화면 실험 설치물이 없습니다. 아래 두 명령으로 설치해 주세요.\n%s\n%s\n" % INSTALL)
    sys.exit(1)


def installed_chromium():
    """PLAYWRIGHT_BROWSERS_PATH 폴더에 설치된 Chromium의 실행 파일. 없으면 None."""
    folder = os.environ.get("PLAYWRIGHT_BROWSERS_PATH")
    if not folder:
        return None
    found = [os.path.join(folder, "chromium")]
    for pattern in ("chromium-*/chrome-linux*/chrome", "chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium",
                    "chromium-*/chrome-win*/chrome.exe"):
        found += sorted(glob.glob(os.path.join(glob.escape(folder), pattern)), reverse=True)
    for path in found:
        if os.path.isfile(path) and os.access(path, os.X_OK):
            return path
    return None


def launch(playwright):
    """창을 띄우지 않는 Chromium."""
    try:
        return playwright.chromium.launch(headless=True)
    except Exception:
        # playwright 패키지가 찾는 판의 Chromium은 없어도 그 폴더에 다른 판의 Chromium이 있으면 그것을 쓴다.
        path = installed_chromium()
        if path is None:
            not_installed()
        try:
            return playwright.chromium.launch(headless=True, executable_path=path)
        except Exception:
            not_installed()


def read_work(page):
    """화면 작업 읽기. 브라우저 보관에서 읽은 값을 돌려준다. 값이 없으면 turns와 defs는 빈 목록."""
    stored = page.evaluate("name => { try { return localStorage.getItem(name) } catch (e) { return null } }", STORED)
    try:
        work = json.loads(stored) if stored else None
    except ValueError:
        work = None
    return work if isinstance(work, dict) else {"turns": [], "defs": []}


def wait_answer(page, sent):
    """화면 답 대기. sent는 보내기를 한 때."""
    time.sleep(max(0.0, sent + WAIT_START - time.time()))
    while page.locator(STOP_BUTTON).count():
        if time.time() - sent > WAIT_LIMIT:
            raise ScreenError("화면이 %d초 안에 답을 다 받지 못했습니다." % WAIT_LIMIT)
        time.sleep(WAIT_STEP)
    time.sleep(WAIT_AFTER)


# ---------------------------------------------------------------- 실험 한 번

def main(argv):
    if not 2 <= len(argv) <= 4:
        sys.exit(USAGE)
    scenario_path, folder = argv[:2]
    model = argv[2] if len(argv) > 2 else "opus"
    try:
        limit = int(argv[3]) if len(argv) > 3 else 60
    except ValueError:
        sys.exit(USAGE)
    page_path = os.environ.get("PAGE") or PAGE
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        not_installed()

    scenario = 공통.read(scenario_path)
    material = 공통.scenario_material(scenario)
    공통.read(page_path)    # 웹 페이지 파일이 없으면 여기서 오류로 끝난다.
    os.makedirs(folder, exist_ok=True)

    def at(name):
        return os.path.join(folder, name)

    tree, talk, grow = 공통.Tree(), [], []
    count = {"이어서 작성": 0}
    script_errors = []      # 화면에서 난 JavaScript 오류의 글

    def save():
        공통.write(at("정의_트리.md"), tree.text() + "\n")
        공통.write(at("문답.md"), "\n\n".join(talk) + "\n")
        공통.write_json(at("자람.json"), grow)

    공통.write(at(MATERIAL_NAME), material + "\n")
    공통.write(at("화면_LLM.jsonl"), "")
    save()

    server = LlmServer(page_path, model, at("화면_LLM.jsonl"))
    playwright = sync_playwright().start()
    browser = None
    turns = 0
    try:
        browser = launch(playwright)
        page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT})
        page.on("pageerror", lambda error: script_errors.append(str(error)))
        try:
            opened = time.time()
            page.goto("http://127.0.0.1:%d/" % server.port)

            def find(selector, what):
                left = max(1.0, FIND_SECONDS - (time.time() - opened))
                try:
                    page.locator(selector).first.wait_for(state="attached", timeout=left * 1000)
                except Exception:
                    raise ScreenError("화면을 연 뒤 %d초 안에 %s을 찾지 못했습니다." % (FIND_SECONDS, what))
                return page.locator(selector).first

            # LLM의 주소가 빈 화면은 열리자마자 LLM과 MCP 설정을 보여 준다.
            find(ADDRESS_BOX, "주소 입력 칸").fill("http://127.0.0.1:%d/v1" % server.port)
            page.keyboard.press("Escape")
            attach = find(ATTACH_BUTTON, "자료 붙이기 단추")
            talk_box = find(TALK_BOX, "말 적는 칸")

            start = time.time()
            for turn in range(1, limit + 1):
                turns = turn
                before = tree.text()
                if turn == 1:
                    with page.expect_file_chooser() as chooser:
                        attach.click()
                    chooser.value.set_files([{"name": MATERIAL_NAME, "mimeType": MATERIAL_KIND, "buffer": material.encode("utf-8")}])
                else:
                    talk_box.fill(CONTINUE)
                    talk_box.press("Enter")
                    count["이어서 작성"] += 1
                wait_answer(page, time.time())
                work = read_work(page)
                공통.write_json(at("작업.json"), work)
                said = work.get("turns") or []
                if said and said[-1].get("who") == "user":
                    raise ScreenError("답을 다 받은 뒤에도 문답의 마지막 말이 사용자의 말입니다. 화면이 문답 빌더의 말을 문답에 넣지 못했습니다.")
                talk[:] = ["%s: %s" % ("사용자" if t.get("who") == "user" else "문답 빌더", t.get("text", "")) for t in said]
                tree.defs = [[int(d[0]), str(d[1]), [str(s) for s in d[2]]] for d in work.get("defs") or []]
                save()
                page.screenshot(path=at("화면_%d.png" % turn))
                grow.append({
                    "차례": turn,
                    "초": round(time.time() - start),
                    "정의": len(tree.defs),
                    "정의 문장": tree.sentence_count(),
                    "호출": server.posts,
                })
                save()
                sys.stderr.write("차례 %d: 정의 %d, 정의 문장 %d, 호출 %d\n" % (turn, len(tree.defs), tree.sentence_count(), server.posts))
                if tree.text() == before:
                    break
            minutes = round((time.time() - start) / 60, 1)
        except ScreenError as error:
            try:
                page.screenshot(path=at("화면_오류.png"))
            except Exception:
                pass
            공통.write(at("오류.md"), "\n".join(
                ["# 화면 실험 오류", "- 차례: %d" % turns, "- 까닭: %s" % error, "", "## 화면 LLM 서버가 실패한 까닭"]
                + (["- " + reason for reason in server.failures] or ["(없음)"])
                + ["", "## 화면에서 난 JavaScript 오류"] + (["- " + text for text in script_errors] or ["(없음)"])) + "\n")
            sys.stderr.write("화면 실험 오류 (차례 %d): %s\n" % (turns, error))
            sys.stderr.flush()
            return 1
    finally:
        # 끝날 때 실험 브라우저와 화면 LLM 서버를 종료한다.
        try:
            if browser is not None:
                browser.close()
            playwright.stop()
        finally:
            server.close()

    graded = 공통.grade(scenario, "\n\n".join(talk), tree.text(), GRADER, GRADER_SECONDS)
    공통.write(at("채점.md"), graded + "\n")
    last = grow[-1] if grow else {"호출": server.posts, "정의": len(tree.defs), "정의 문장": tree.sentence_count()}
    result = {
        "웹 페이지": page_path,
        "모델": model,
        "바른": 공통.section(graded, "바른 수"),
        "지어낸": 공통.section(graded, "지어낸 수"),
        "분": minutes,
        "차례": turns,
        "호출": last["호출"],
        "정의": last["정의"],
        "정의 문장": last["정의 문장"],
        "이어서 작성": count["이어서 작성"],
        "화면 오류": len(script_errors),
    }
    공통.write_json(at("결과.json"), result)
    print(공통.to_json(result))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except (공통.ExperimentError, OSError) as error:
        공통.fail(error)
