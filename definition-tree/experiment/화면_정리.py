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

class LlmServer:
    """claude 명령을 OpenAI 호환 형식의 주소로 내놓는 HTTP 서버. 웹 페이지 파일도 같은 주소 아래에 내놓는다."""

    def __init__(self, page_path, model, log_path):
        self.page_path, self.model, self.log_path = page_path, model, log_path
        self.posts = 0          # 처리한 POST 요청의 수
        self.failures = []      # 실험 LLM 호출이 다섯 번 모두 실패한 까닭
        self.lock = threading.Lock()
        owner = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path.split("?")[0] != "/":
                    return self.reply(404, "text/plain; charset=utf-8", "없는 주소입니다.")
                with open(owner.page_path, "rb") as f:
                    self.reply(200, "text/html; charset=utf-8", f.read())

            def do_POST(self):
                if self.path.split("?")[0] != "/v1/chat/completions":
                    return self.reply(404, "text/plain; charset=utf-8", "없는 주소입니다.")
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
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
        try:
            messages = json.loads(body.decode("utf-8")).get("messages") or []
            text = "\n\n".join(m["content"] for m in messages if isinstance(m, dict) and isinstance(m.get("content"), str))
        except (ValueError, AttributeError) as error:
            text, failed = "", "화면이 보낸 요청을 읽지 못했습니다: %s" % error
        else:
            try:
                # 문답 빌더 구실의 시스템 프롬프트는 빈 글, 실험 입력 글은 화면이 보낸 글 전체
                said, failed = 공통.call("", text, self.model, BUILDER_SECONDS), None
            except 공통.ExperimentError as error:
                failed = str(error)
        with self.lock:
            self.posts += 1
            if failed is not None:
                self.failures.append(failed)
            with open(self.log_path, "a", encoding="utf-8") as f:
                f.write(json.dumps({"입력": text, "답": failed if failed is not None else said}, ensure_ascii=False) + "\n")
        if failed is not None:
            return 500, "text/plain; charset=utf-8", failed
        reply = {"choices": [{"message": {"role": "assistant", "content": said}}]}
        return 200, "application/json; charset=utf-8", json.dumps(reply, ensure_ascii=False)

    def close(self):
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
