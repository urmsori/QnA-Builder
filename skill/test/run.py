#!/usr/bin/env python3
"""문답 빌더 Skill의 빌드 산출물이 정의 트리대로인지 확인한다.

    python3 skill/test/run.py

- trees/     확인에 쓰는 작은 정의 트리
- expected/  작은 정의 트리마다 눈으로 확인해 둔 점검 제안 글(.txt)과 링크 붙임 옵션의 출력(.link.md)
"""
import importlib.util
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HERE)
ROOT = os.path.dirname(SKILL)
PROGRAM = os.path.join(SKILL, "src", "scripts", "정의_이름_쓰임_점검.py")
WORDS = os.path.join(SKILL, "src", "scripts", "한국어_학습용_어휘_목록.txt")
TREES = os.path.join(HERE, "trees")
EXPECTED = os.path.join(HERE, "expected")
PROMPT = os.path.join(ROOT, "definition-tree", "qna-builder", "정의_트리.md")
SKILL_TREE = os.path.join(ROOT, "definition-tree", "qna-builder-skill", "정의_트리.md")

sys.dont_write_bytecode = True
failed = []


def check(name, ok, detail=""):
    print(("통과  " if ok else "실패  ") + name)
    if not ok:
        failed.append(name)
        if detail:
            print("      " + str(detail).replace("\n", "\n      "))


def run(*args):
    done = subprocess.run([sys.executable, PROGRAM] + list(args), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return done.returncode, done.stdout.decode("utf-8"), done.stderr.decode("utf-8")


def text(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def tree(name):
    return os.path.join(TREES, name + ".md")


spec = importlib.util.spec_from_file_location("check_program", PROGRAM)
program = importlib.util.module_from_spec(spec)
spec.loader.exec_module(program)
tmp = tempfile.mkdtemp()

# ---- 점검 제안 글, 링크 붙임 옵션: 작은 정의 트리
for name in ("이어짐", "낱말", "빈"):
    code, out, err = run(tree(name))
    check("점검 제안 글: " + name, code == 0 and out == text(os.path.join(EXPECTED, name + ".txt")), out + err)
    code, out, err = run(tree(name), "--link")
    check("링크 붙임 옵션: " + name, code == 0 and out == text(os.path.join(EXPECTED, name + ".link.md")), out + err)
    again = os.path.join(tmp, name + ".md")
    with open(again, "w", encoding="utf-8") as f:
        f.write(out)
    check("링크 붙임 옵션을 두 번 돌려도 같은 글: " + name, run(again, "--link")[1] == out)

# ---- 점검 제안 글의 모양
code, out, err = run(tree("이어짐"))
lines = out.split("\n")
check("첫 줄은 개수, 둘째 줄은 빈 줄", lines[0] == "정의 5, 정의 문장 9, 이어짐 7" and lines[1] == "")
check("셋째 줄부터 제안 여덟 가지가 번호 순서", lines[2].startswith("1. ")
      and [l[0] for l in lines if re.match(r"^\d\. ", l)] == list("12345678"))
check("끊긴 링크는 링크 전체를 출력", "  가게 손님 2: [내는](#없는-정의)" in lines)
check("주소가 #로 시작하지 않는 링크는 글자로 읽음", "  가게 손님: 가게 물건, 가게 물건 값, 가게" in lines)
check("글자 수가 많은 정의 이름부터 찾음", "가게 물건 값 (바로 위: 가게, 쓰는 정의: 가게 손님)" in out)
out2 = run(tree("낱말"))[1]
check("한글이 아닌 말은 낱말, 탭 문자, 처음 나온 자리", "  API\t예약 손님 2: 손님과 손님이 API로 주문\n" in out2)
check("목록에 없는 명사는 제목 줄 하나, 글자가 둘 이상", "\n6. 학습용 어휘 목록에 없는 명사 2: 묶음, 크루아상\n7. " in out2)

# ---- 점검 입력
check("--graph의 값은 정의 트리 파일로 보지 않음",
      run("--link", "--graph", os.path.join(tmp, "x.svg"), tree("이어짐"))[1] == text(os.path.join(EXPECTED, "이어짐.link.md")))
check("링크 붙임 옵션이 있으면 다른 옵션을 따르지 않음", not os.path.exists(os.path.join(tmp, "x.svg")))
check("경로가 없으면 명령의 모양을 알리고 끝", run()[0] != 0 and "<정의 트리 파일>" in run()[2])
words = program.read_words(WORDS)
rows = [l for l in text(WORDS).split("\n")[1:] if "\t" in l]
check("낱말 목록 파일: 낱말 5,965개", len(rows) == 5965, len(rows))
check("낱말 목록 파일: 끝의 숫자를 떼고 둘째 칸만 이용", "가격" in words and "가격03" not in words and "898" not in words)
check("낱말 목록 파일: 첫 줄은 건너뜀", ("단어" in words) == any(r.split("\t")[1].rstrip("0123456789") == "단어" for r in rows))
check("낱말 목록 파일: 숫자가 붙은 낱말이 없음", not any(w[-1].isdigit() for w in words))

# ---- 그림 옵션, 화면 옵션
if shutil.which("dot"):
    picture = os.path.join(tmp, "g.svg")
    code, out, err = run(tree("이어짐"), "--graph", picture)
    check("그림 옵션: 그림 파일을 쓴 뒤 점검 제안 글도 출력", code == 0 and out == text(os.path.join(EXPECTED, "이어짐.txt")), err)
    svg = text(picture)
    source = program.dot_source(program.analyse(program.parse(text(tree("이어짐"))), need_kiwi=False))
    check("그림 옵션: 형식은 SVG", "<svg" in svg and svg.rstrip().endswith("</svg>"))
    check("그림 옵션: 정의마다 네모 하나, 정의 이어짐마다 화살표 하나",
          svg.count('class="node"') == 5 and svg.count('class="edge"') == 7)
    check("그림 옵션: 쓰이지 않은 정의의 네모는 붉고 굵은 테두리",
          len(re.findall(r'<polygon fill="none" stroke="red" stroke-width="3"', svg)) == 1)
    check("그림 옵션: 배경은 투명", 'fill="white"' not in svg and 'bgcolor="transparent"' in source)
    check("그림 옵션: 검은 선과 글자는 화면의 글자 색", '"black"' not in svg and 'stroke="currentColor"' in svg
          and svg.count("<text ") == svg.count('<text fill="currentColor" '))
    check("그림 옵션: 왼쪽에서 오른쪽으로", "rankdir=LR" in source)
    xs = {m.group(2): float(m.group(1)) for m in re.finditer(r'<text [^>]*x="([\d.-]+)"[^>]*>([^<]+)</text>', svg)}
    check("그림 옵션: 쓴 정의가 쓰인 정의보다 왼쪽", xs["가게"] < xs["가게 손님"] < xs["가게 물건"], xs)

    picture2 = os.path.join(tmp, "h.svg")
    code, page, err = run(tree("낱말"), "--html", "--graph", picture2)
    check("화면 옵션: 그림 옵션과 함께 사용", code == 0 and os.path.exists(picture2), err)
    check("화면 옵션: 문서의 제목", "<title>정의 트리 말 검증</title>" in page)
    check("화면 옵션: pico 모양 규칙", 'href="https://cdn.jsdelivr.net/npm/@picocss/pico@2.0.6/css/pico.min.css"' in page)
    check("화면 옵션: claude:search 문서 설명", re.search(r'<head>.*<meta name="claude:search" content="[^"]+">.*</head>', page, re.S) is not None)
    a, b, c, d = (page.find(x) for x in ("<pre>", "<h2>정의가 이어진 모습</h2>", "<svg", "<h2>정의 트리</h2>"))
    check("화면 옵션: 세 부분의 순서", -1 < a < b < c < d, (a, b, c, d))
    import html as _html
    check("화면 옵션: 첫 부분은 점검 제안 글 전체", "<pre>" + _html.escape(text(os.path.join(EXPECTED, "낱말.txt"))) + "</pre>" in page)
    check("화면 옵션: 둘째 부분은 그림 옵션과 같은 그림", text(picture2)[text(picture2).find("<svg"):].strip() in page)
    check("화면 옵션: 정의 이름을 누르면 그 정의로 이동",
          '<a href="#손님-예약-장부">손님 예약 장부</a>' in page and '<div class="definition" id="손님-예약-장부">' in page)
    check("화면 옵션: 아래 정의를 들여 씀", re.search(r'id="빵집-예약">.*<div class="definition" id="예약-손님">', page, re.S) is not None)
    check("화면 옵션: 끝 낱말과 한글이 아닌 말을 표시",
          '<mark class="end">주문</mark>' in page and '<mark class="latin">API</mark>' in page)
else:
    print("건너뜀  그림 옵션, 화면 옵션 (Graphviz의 dot 명령이 없음)")

# ---- 정의 트리 두 개
for path in (PROMPT, SKILL_TREE):
    code, out, err = run(path)
    check("점검 제안 글: " + os.path.relpath(path, ROOT), code == 0 and len(re.findall(r"(?m)^\d\. ", out)) == 8, err)
check("문답 빌더 정의 트리에 끊긴 링크와 빠진 링크가 없음",
      "\n7. 가리키는 정의가 없는 링크 0\n8. 링크가 빠진 정의 이름 0\n" in run(PROMPT)[1])
for path in (PROMPT, SKILL_TREE):
    check("링크 붙임 옵션이 그대로 돌려줌: " + os.path.relpath(path, ROOT), run(path, "--link")[1].strip() == text(path).strip())

# ---- Skill 폴더, Skill 압축 파일
done = subprocess.run([sys.executable, os.path.join(SKILL, "build.py")], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
check("build.py 실행", done.returncode == 0, done.stderr.decode("utf-8"))
folder = os.path.join(ROOT, "dist", "skill", "qna-builder")
found = sorted(os.path.relpath(os.path.join(d, f), folder) for d, _, fs in os.walk(folder) for f in fs)
check("Skill 폴더에 든 것은 네 가지",
      found == ["SKILL.md", "scripts/정의_이름_쓰임_점검.py", "scripts/한국어_학습용_어휘_목록.txt"]
      and sorted(os.listdir(folder)) == ["SKILL.md", "scripts"], found)
md = text(os.path.join(folder, "SKILL.md"))
head = md.split("\n")[:5]
description = ("문답 빌더. 사용자의 생각을 문답으로 명확하게 하여 정의 트리로 정리한다. "
               "사용자가 무언가를 정리하고 싶다고 하거나, 글이나 자료를 건네며 정리해 달라고 하거나, 문답 빌더를 부를 때 사용한다.")
check("Skill 머리글 네 줄과 빈 줄 하나", head == ["---", "name: qna-builder", "description: " + description, "---", ""], head)
prompt = text(PROMPT).strip("\n")
rest = md[len("\n".join(head)) + 1:]
check("문답 빌더 프롬프트는 한 글자도 고치지 않은 정의 트리", rest.startswith(prompt + "\n\n---\n\n"))
extra = rest[len(prompt + "\n\n---\n\n"):]
source = text(SKILL_TREE)
start = source.index("#### Skill 덧붙임 글")
end = source.index("### 점검 프로그램 파일")
want = source[start:end].strip().replace("](../qna-builder/정의_트리.md#", "](#")
# 가리키는 정의가 SKILL.md 안에 없는 링크는 말만 남는다.
import re as _re
_names = {l.lstrip("#").strip().replace(" ", "-") for l in (prompt + "\n" + want).split("\n") if l.startswith("#")}
want = _re.sub(r"\[([^\]]+)\]\(#([^)]+)\)", lambda m: m.group(0) if m.group(2) in _names else m.group(1), want)
check("SKILL.md 안에 가리키는 정의가 없는 링크가 없음", all(m in _names for m in _re.findall(r"\]\(#([^)]+)\)", md)))
check("Skill 덧붙임 글은 그 정의와 그 아래 정의", extra == want + "\n", extra[:200])
check("Skill 덧붙임 글의 아래 정의 세 개", [l for l in extra.split("\n") if l.startswith("#")]
      == ["#### Skill 덧붙임 글", "##### 정의 트리 작성 파일", "##### 점검 도구 실행 명령", "##### Skill에 없는 점검 도구"])
for name in ("정의_이름_쓰임_점검.py", "한국어_학습용_어휘_목록.txt"):
    with open(os.path.join(folder, "scripts", name), "rb") as f, open(os.path.join(SKILL, "src", "scripts", name), "rb") as g:
        check("고치지 않고 복사: " + name, f.read() == g.read())
with zipfile.ZipFile(os.path.join(ROOT, "dist", "qna-builder-skill.zip")) as z:
    check("Skill 압축 파일: 풀면 qna-builder 폴더 하나", sorted(z.namelist()) == sorted("qna-builder/" + f for f in found), z.namelist())
    same = all(z.read("qna-builder/" + f) == open(os.path.join(folder, f), "rb").read() for f in found)
    check("Skill 압축 파일: 담긴 파일은 Skill 폴더의 파일과 동일", same)
code = subprocess.run([sys.executable, os.path.join(folder, "scripts", "정의_이름_쓰임_점검.py"), tree("이어짐")],
                      stdout=subprocess.PIPE, cwd=folder)
check("Skill 폴더 안의 점검 프로그램 실행", code.stdout.decode("utf-8") == text(os.path.join(EXPECTED, "이어짐.txt")))

shutil.rmtree(tmp)
print()
print("실패 %d" % len(failed) if failed else "모두 통과")
sys.exit(1 if failed else 0)
