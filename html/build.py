#!/usr/bin/env python3
"""정의 트리에서 문답 빌더 HTML의 빌드 산출물을 만든다.

    python3 html/build.py

읽는 것
- definition-tree/qna-builder/정의_트리.md       문답 빌더 프롬프트
- definition-tree/qna-builder-html/정의_트리.md  LLM과 주고받는 글, 파일 이름, 로더가 적는 글, 내는 자리
- html/src/                                      문답 빌더 화면의 모양과 동작을 적은 파일
- html/relay/                                    중계 프로그램의 파일 (있을 때만)

내는 것 (자리는 정의 트리의 `HTML 제작 프로그램`에서 읽는다)
- dist/qna-builder-web-page.html     웹 페이지 파일
- dist/qna-builder-confluence/       Confluence HTML Macro 파일 (로더와 본체)
- dist/qna-builder-confluence.zip
- dist/qna-builder-relay/, dist/qna-builder-relay.zip   중계 프로그램 (html/relay에 파일이 있을 때만)

화면에 담기는 프롬프트(문답 빌더 정의 트리 전체와 그 뒤에 붙는 `LLM과 주고받는 글`)는
돌릴 때마다 정의 트리에서 읽는다. 화면마다 그 화면이 쓰는 방식의 LLM 답만 남긴 글을 쓴다.
- Claude 밖 화면: `구역으로 내는 답`과 그 아래 정의를 뺀 글 (QB_PROMPT)
- Claude 안 화면: `도구로 내는 답`을 뺀 글 (QB_PROMPT_IN. Claude 안에서 열 수 있는 웹 페이지 파일에만 담는다) 화면의 용어 풀이는 화면이 이 프롬프트에서 정의 문장을 읽어 보여 준다.
"""
import html as htmllib
import json
import os
import re
import shutil
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

sys.path.insert(0, os.path.join(ROOT, "definition-tree"))
import tree  # noqa: E402

SOURCES = ["10_core.js", "20_tree.js", "30_llm.js", "40_save.js", "50_view.js", "60_main.js"]


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def ticks(sentence):
    """정의 문장에 백틱으로 적힌 값들."""
    return re.findall(r"`([^`]+)`", sentence)


def starting(lines, start):
    """링크를 말만 남기고 보았을 때 start로 시작하는 정의 문장."""
    for line in lines:
        if re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", line).startswith(start):
            return line
    raise KeyError("정의 문장이 없습니다: " + start)


def js_string(text):
    return json.dumps(text, ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def prompt_text(main, sub, drop):
    """문답 빌더 프롬프트 뒤에 `LLM과 주고받는 글`과 그 아래 정의를 붙인 글. drop의 정의와 그 아래 정의는 뺀다."""
    return tree.attach(main, tree.without(tree.subtree(sub, "LLM과 주고받는 글"), drop))


def script(mode, prompt, prompt_in, src):
    """화면 하나를 만드는 스크립트. mode는 'page' 또는 'confluence'. prompt_in은 Claude 안 화면의 프롬프트."""
    parts = [
        "(function () {",
        '"use strict";',
        "var QB_MODE = " + js_string(mode) + ";",
        "var QB_PROMPT = " + js_string(prompt) + ";",
        "var QB_PROMPT_IN = " + js_string(prompt_in) + ";",
        "var QB_CSS = " + js_string(read(os.path.join(src, "style.css"))) + ";",
    ]
    parts += [read(os.path.join(src, name)).rstrip() for name in SOURCES]
    parts.append("})();")
    # 스크립트 안의 글 </script 는 <\/script 로 풀어 적는다.
    return re.sub(r"</(script)", r"<\\/\1", "\n".join(parts), flags=re.I) + "\n"


def zip_folder(folder, names, target):
    """같은 입력이면 같은 zip이 나오게 시각을 고정한다."""
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
        for name in names:
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(os.path.join(folder, name), "rb") as f:
                z.writestr(info, f.read())


def build():
    main = tree.read("qna-builder")
    sub = tree.read("qna-builder-html")
    prog = tree.sentences(sub, "HTML 제작 프로그램")
    page_s = tree.sentences(sub, "웹 페이지 파일")
    loader_s = tree.sentences(sub, "로더")
    numbers_s = tree.sentences(sub, "로더 오류 번호")
    body_s = tree.sentences(sub, "본체")

    src = os.path.join(ROOT, tree.value(prog, "문답 빌더 화면의 모양과 동작을 적은 파일은 "))
    relay_src = os.path.join(ROOT, tree.value(prog, "중계 프로그램의 파일은 "))
    page_path = os.path.join(ROOT, tree.value(prog, "프로그램이 웹 페이지 파일을 "))
    conf_rel = tree.value(prog, "프로그램이 Confluence HTML Macro 파일을 ")
    conf_zip = tree.value(prog, "프로그램이 `" + conf_rel + "` 폴더의 파일을 묶어 ")
    relay_rel = tree.value(prog, "프로그램이 중계 프로그램의 파일을 ")
    relay_zip = tree.value(prog, "프로그램이 `" + relay_rel + "` 폴더의 파일을 묶어 ")
    loader_name = tree.value(loader_s, "파일 이름은 ")
    body_name = tree.value(body_s, "파일 이름은 ")

    prompt = prompt_text(main, sub, "구역으로 내는 답")
    prompt_in = prompt_text(main, sub, "도구로 내는 답")
    made = []

    # 웹 페이지 파일
    fonts = [tree.value(page_s, "웹 페이지 파일이 글꼴 ")] + ticks(starting(page_s, "글꼴을 받지 못하면 "))
    page = read(os.path.join(src, "page.html"))
    page_script = script("page", prompt, prompt_in, src).replace("<!--", "<\\!--")
    for key, value in [
        ("{{TITLE}}", htmllib.escape(tree.value(page_s, "브라우저의 제목은 "))),
        ("{{SEARCH}}", htmllib.escape(tree.plain(tree.sentences(sub, "문답 빌더 화면")[0]), quote=True)),
        ("{{FONTS}}", ",".join('"' + f + '"' for f in fonts)),
        ("{{SCRIPT}}", page_script.rstrip()),
    ]:
        page = page.replace(key, value)
    write(page_path, page)
    made.append(page_path)

    # Confluence HTML Macro 파일: 로더와 본체
    conf = os.path.join(ROOT, conf_rel)
    if os.path.isdir(conf):
        shutil.rmtree(conf)
    os.makedirs(conf)
    loader = read(os.path.join(src, "loader.html"))
    q00, q0a = ticks(numbers_s[1])[0], ticks(numbers_s[2])[0]
    for key, value in [
        ("{{FIRST_LINE}}", tree.value(loader_s, "로더의 첫 줄은 ")),
        ("{{Q00}}", q00),
        ("{{Q0A}}", q0a),
        ("{{LOADING}}", tree.value(loader_s, "로더가 받는 동안 상자에 ")),
        ("{{BODY}}", body_name),
    ]:
        loader = loader.replace(key, value)
    write(os.path.join(conf, loader_name), loader)
    write(os.path.join(conf, body_name), script("confluence", prompt, "", src))
    made.append(conf)
    zip_folder(conf, [loader_name, body_name], os.path.join(ROOT, conf_zip))
    made.append(os.path.join(ROOT, conf_zip))

    # 중계 프로그램: html/relay에 배포하는 파일이 있을 때만 복사하고 묶는다.
    names = ticks(starting(tree.sentences(sub, "중계 프로그램 파일"), "배포하는 파일은 "))
    have = [n for n in names if os.path.isfile(os.path.join(relay_src, n))]
    if have:
        relay = os.path.join(ROOT, relay_rel)
        if os.path.isdir(relay):
            shutil.rmtree(relay)
        os.makedirs(relay)
        for n in have:
            shutil.copyfile(os.path.join(relay_src, n), os.path.join(relay, n))
        zip_folder(relay, have, os.path.join(ROOT, relay_zip))
        made += [relay, os.path.join(ROOT, relay_zip)]
        for n in names:
            if n not in have:
                print("중계 프로그램의 파일이 없습니다: " + os.path.join(os.path.relpath(relay_src, ROOT), n), file=sys.stderr)
    else:
        print("중계 프로그램의 파일이 없어 건너뜁니다: " + os.path.relpath(relay_src, ROOT), file=sys.stderr)
    return made


if __name__ == "__main__":
    for path in build():
        print(os.path.relpath(path, ROOT))
