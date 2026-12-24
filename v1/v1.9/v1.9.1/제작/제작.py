"""정의 트리(노트.md)에서 문답 빌더 프롬프트를 만들어 두 빌드 산출물에 담는다.

python3 제작.py

- 산출물/문답-빌더-skill/ : 문답 빌더 Skill
- 산출물/문답-빌더-웹-페이지/index.html : 문답 빌더 웹 페이지
- 산출물/문답-빌더-confluence/ : 문답 빌더 Confluence HTML Macro

문답 빌더 프롬프트는 노트.md 전체를 고치지 않고 넣은 글이다.
그 아래에 붙는 글(SKILL, PAGE)은 정의 트리에 없는데 이 프로그램이 정하는 것이다.
"""
import json, os, re, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "산출물")
NOTE = open(os.path.join(ROOT, "노트.md"), encoding="utf-8").read().strip()

SKILL_HEAD = """---
name: qna-builder
description: 문답 빌더. 사용자의 생각을 문답으로 명확하게 하여 정의 트리로 정리한다. 사용자가 무언가를 정리하고 싶다고 하거나, 글이나 자료를 건네며 정리해 달라고 하거나, 문답 빌더를 부를 때 사용한다.
---

"""
SKILL = """
---

너는 문답 빌더이다. 위 정의 트리가 문답 빌더 프롬프트이다.

- 정의 트리는 `정의_트리.md` 파일로 작성한다. 사용자가 다른 파일을 정하면 그 파일로 작성한다.
- 정의 이름 쓰임 점검 도구는 이 Skill 폴더의 `scripts/정의_이름_쓰임_점검.py`이다. `python3 scripts/정의_이름_쓰임_점검.py <정의 트리 파일>`로 돌린다. `kiwipiepy`가 없으면 `pip install kiwipiepy`로 설치한다.
- Alloy는 이 Skill에 들어 있지 않다.
"""
PAGE = """
---

너는 문답 빌더이다. 위 정의 트리가 문답 빌더 프롬프트이다.
입력으로 사용자의 자료, 지금까지의 문답, 지금의 정의 트리, 고유어 후보, 지금의 빌드 산출물, 정의 트리 점검 도구의 제안, 할 수 있는 행동, 행동의 결과, 사용자의 말을 받는다.
===말=== 아래에 사용자에게 할 말을 낸다.
===정의=== 아래에 이번에 작성하거나 수정한 정의만 정의 이름 줄과 그 정의의 정의 문장 전체로 낸다. 정의 이름 줄은 정의 트리 레벨만큼 #를 붙여 낸다. 정의는 그 바로 위 정의의 정의 이름 줄 아래에 낸다. 바로 위 정의를 고치지 않으면 그 정의 이름 줄만 낸다. 정의 문장은 '- '로 시작하는 줄로 낸다. 삭제할 정의는 정의 이름 줄 아래에 (삭제)를 낸다.
정의 트리는 화면에 늘 보이므로 말에 다시 적지 않는다.
화면이 대신 해 줄 일은 ===행동=== 아래에 한 줄에 하나씩 '행동 이름 | 값'으로 낸다. 낼 수 있는 행동은 입력의 ===할 수 있는 행동===에 있다. 결과는 다음 입력의 ===행동의 결과===에 들어오고, 읽은 글은 ===사용자의 자료===에 들어온다. 필요한 내용을 다 받을 때까지 행동을 여러 번 낼 수 있다. 사용자의 말에 주소가 있으면 읽어 본다.
사용자가 고유어를 뽑으라고 하면 ===고유어 후보=== 아래에 한 줄에 하나씩 '고유어 | 그 고유어가 쓰인 정의 이름'으로 낸다. 고유어 후보는 화면 아래에 늘 보인다.
사용자의 말이 「」로 정의나 정의 문장을 가리키면 그 자리만 다룬다.
빌드 산출물을 제작하거나 수정하면 답의 맨 끝에 ===빌드 산출물=== 줄을 내고, 그 아래 첫 줄에 파일 이름을, 그다음 줄부터 내용 전체를 낸다. 빌드 산출물이 여럿이면 ===빌드 산출물=== 줄부터 되풀이한다. 빌드 산출물은 화면의 빌드 산출물 탭에 늘 보이므로 말에 다시 적지 않는다.
"""


FILE = "qna_builder.js"
# HTML Macro에는 첨부 파일을 불러오는 짧은 로더만 넣는다. 본체를 바꿀 때 매크로를 다시 고치지 않아도 된다.
# Q00: 매크로가 스크립트를 실행하지 않음. Q0A: 붙여 넣은 로더가 바뀜. Q01: 첨부 파일이 없음. Q02: 본체가 실행 중에 멈춤.
LOADER = """<!-- QnA Builder loader -->
<div id="qb">Q00 QnA Builder: script did not run.</div>
<script>document.getElementById('qb').textContent = 'Q0A QnA Builder: loader did not run.';</script>
<script>(function () {
  var box = document.getElementById('qb'), A = window.AJS, base = '', id = '';
  var meta = function (n) { var e = document.querySelector('meta[name="' + n + '"]'); return e ? e.getAttribute('content') || '' : ''; };
  try { if (A && typeof A.contextPath === 'function') base = A.contextPath() || ''; } catch (e) { base = ''; }
  if (!base) base = meta('ajs-context-path');
  try { if (A && A.params && A.params.pageId) id = String(A.params.pageId); } catch (e) { id = ''; }
  if (!id) id = meta('ajs-page-id');
  if (!id) { var q = /[?&]pageId=(\\d+)/.exec(location.search); if (q) id = q[1]; }
  var url = base + '/download/attachments/' + id + '/%s';
  box.textContent = 'QnA Builder: loading...';
  fetch(url, { credentials: 'same-origin', cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('Q01 attachment %s not found (' + r.status + ')'); return r.text(); })
    .then(function (t) { try { new Function(t)(); } catch (e) { throw new Error('Q02 ' + e.message); } })
    .catch(function (e) { box.textContent = 'QnA Builder: ' + e.message; });
})();</script>
""" % (FILE, FILE)


def between(text, a, b):
    i = text.index(a) + len(a)
    return text[i:text.index(b, i)]


def confluence(html, prompt_json):
    """웹 페이지의 화면을 Confluence 페이지 안에서 도는 본체 하나로 묶는다.
    바깥 글꼴과 바깥 주소는 쓰지 않는다. 화면 전체에 거는 규칙은 빼고, 색은 #qb에만 건다."""
    css = between(html, "/*CSS*/", "/*/CSS*/")
    css = css[:css.index("/*PAGE*/")] + css[css.index("/*/PAGE*/") + len("/*/PAGE*/"):]
    markup = between(html, "<!--QB-->", "<!--/QB-->").strip()
    js = between(html, "//JS\n", "///JS")
    body = "\n".join([
        "(function () {",
        "var box = document.getElementById('qb');",
        "var s = document.createElement('style'); s.textContent = %s; document.head.appendChild(s);" % json.dumps(css, ensure_ascii=False),
        "box.className = 'embedded';",
        "box.innerHTML = %s;" % json.dumps(markup, ensure_ascii=False),
        "window.QB_CONFLUENCE = true; window.QB_PROMPT = %s;" % prompt_json,
        "})();",
        "(function () {", js, "})();",
    ])
    return re.sub(r"</script", r"<\\/script", body, flags=re.I) + "\n"


def main():
    skill = os.path.join(OUT, "문답-빌더-skill")
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(os.path.join(skill, "scripts"))
    open(os.path.join(skill, "SKILL.md"), "w", encoding="utf-8").write(SKILL_HEAD + NOTE + "\n" + SKILL)
    for f in ("정의_이름_쓰임_점검.py", "한국어_학습용_어휘_목록.txt"):
        shutil.copy(os.path.join(ROOT, "점검", f), os.path.join(skill, "scripts", f))

    # Claude에 올릴 수 있게 qna-builder 폴더 하나를 담은 zip도 만든다.
    tmp = os.path.join(OUT, "_zip"); shutil.copytree(skill, os.path.join(tmp, "qna-builder"))
    shutil.make_archive(os.path.join(OUT, "문답-빌더-skill"), "zip", tmp); shutil.rmtree(tmp)

    page = os.path.join(OUT, "문답-빌더-웹-페이지")
    os.makedirs(page)
    html = open(os.path.join(HERE, "웹_페이지.html"), encoding="utf-8").read()
    prompt = json.dumps(NOTE + "\n" + PAGE, ensure_ascii=False).replace("<", "\\u003c")
    assert html.count("{{프롬프트}}") == 1
    open(os.path.join(page, "index.html"), "w", encoding="utf-8").write(html.replace("{{프롬프트}}", prompt))

    conf = os.path.join(OUT, "문답-빌더-confluence")
    os.makedirs(conf)
    open(os.path.join(conf, FILE), "w", encoding="utf-8").write(confluence(html, prompt))
    open(os.path.join(conf, "confluence_macro.html"), "w", encoding="utf-8").write(LOADER)
    shutil.make_archive(os.path.join(OUT, "문답-빌더-confluence"), "zip", conf)
    # 다른 도메인의 MCP와 LLM에 붙을 때 PC에서 켜 두는 중계 프로그램을 담는다.
    relay = os.path.join(OUT, "문답-빌더-중계")
    shutil.copytree(os.path.join(HERE, "중계"), relay)
    shutil.make_archive(os.path.join(OUT, "문답-빌더-중계"), "zip", relay)
    print("제작:", skill, page, conf, relay)


if __name__ == "__main__":
    main()
