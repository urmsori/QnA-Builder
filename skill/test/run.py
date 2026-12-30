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
PROMPT = os.path.join(ROOT, "definition-tree", "qna-builder", "정의_트리")
SKILL_TREE = os.path.join(ROOT, "definition-tree", "qna-builder-skill", "정의_트리")
sys.path.insert(0, os.path.join(ROOT, "definition-tree"))
import tree as _tree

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
    check("링크 붙임 옵션이 그대로 돌려줌: " + os.path.relpath(path, ROOT), run(path, "--link")[1].strip() == _tree.read_dir(path))

# ---- Skill 폴더, Skill 압축 파일
done = subprocess.run([sys.executable, os.path.join(SKILL, "build.py")], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
check("build.py 실행", done.returncode == 0, done.stderr.decode("utf-8"))
folder = os.path.join(ROOT, "dist", "skill", "qna-builder")
found = sorted(os.path.relpath(os.path.join(d, f), folder) for d, _, fs in os.walk(folder) for f in fs)
check("Skill 폴더에 든 것은 여섯 가지",
      found == ["SKILL.md", "scripts/시험_제작.py", "scripts/여러_파일_정의_트리.py", "scripts/정의_이름_쓰임_점검.py", "scripts/한국어_학습용_어휘_목록.txt"]
      and sorted(os.listdir(folder)) == ["SKILL.md", "scripts"], found)
md = text(os.path.join(folder, "SKILL.md"))
head = md.split("\n")[:5]
description = ("문답 빌더. 사용자의 생각을 문답으로 명확하게 하여 정의 트리로 정리한다. "
               "사용자가 무언가를 정리하고 싶다고 하거나, 글이나 자료를 건네며 정리해 달라고 하거나, 문답 빌더를 부를 때 사용한다.")
check("Skill 머리글 네 줄과 빈 줄 하나", head == ["---", "name: qna-builder", "description: " + description, "---", ""], head)
prompt = _tree.read("qna-builder").strip("\n")
rest = md[len("\n".join(head)) + 1:]
check("문답 빌더 프롬프트는 한 글자도 고치지 않은 정의 트리", rest.startswith(prompt + "\n\n---\n\n"))
extra = rest[len(prompt + "\n\n---\n\n"):]
source = _tree.read("qna-builder-skill")
start = source.index("#### Skill 덧붙임 글")
end = source.index("#### 시험 제작 명령")
want = source[start:end].strip().replace("](../qna-builder/정의_트리.md#", "](#").replace("](../qna-builder-detail/정의_트리.md#", "](#")
# 가리키는 정의가 SKILL.md 안에 없는 링크는 말만 남는다.
import re as _re
_names = {l.lstrip("#").strip().replace(" ", "-") for l in (prompt + "\n" + want).split("\n") if l.startswith("#")}
want = _re.sub(r"\[([^\]]+)\]\(#([^)]+)\)", lambda m: m.group(0) if m.group(2) in _names else m.group(1), want)
check("SKILL.md 안에 가리키는 정의가 없는 링크가 없음", all(m in _names for m in _re.findall(r"\]\(#([^)]+)\)", md)))
check("Skill 덧붙임 글은 그 정의와 그 아래 정의", extra == want + "\n", extra[:200])
check("Skill 덧붙임 글의 아래 정의 세 개", [l for l in extra.split("\n") if l.startswith("#")]
      == ["#### Skill 덧붙임 글", "##### 여러 파일 작성 디렉토리", "##### 점검 도구 실행 명령", "##### 필요 트리 작성 디렉토리"])
for name in ("정의_이름_쓰임_점검.py", "한국어_학습용_어휘_목록.txt", "여러_파일_정의_트리.py", "시험_제작.py"):
    with open(os.path.join(folder, "scripts", name), "rb") as f, open(os.path.join(SKILL, "src", "scripts", name), "rb") as g:
        check("고치지 않고 복사: " + name, f.read() == g.read())
with zipfile.ZipFile(os.path.join(ROOT, "dist", "qna-builder-skill.zip")) as z:
    check("Skill 압축 파일: 풀면 qna-builder 폴더 하나", sorted(z.namelist()) == sorted("qna-builder/" + f for f in found), z.namelist())
    same = all(z.read("qna-builder/" + f) == open(os.path.join(folder, f), "rb").read() for f in found)
    check("Skill 압축 파일: 담긴 파일은 Skill 폴더의 파일과 동일", same)
code = subprocess.run([sys.executable, os.path.join(folder, "scripts", "정의_이름_쓰임_점검.py"), tree("이어짐")],
                      stdout=subprocess.PIPE, cwd=folder)
check("Skill 폴더 안의 점검 프로그램 실행", code.stdout.decode("utf-8") == text(os.path.join(EXPECTED, "이어짐.txt")))

# ---- 여러 파일 프로그램 파일
MANY = os.path.join(SKILL, "src", "scripts", "여러_파일_정의_트리.py")


def many(*args):
    done = subprocess.run([sys.executable, MANY] + list(args), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return done.returncode, done.stdout.decode("utf-8"), done.stderr.decode("utf-8")


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


for name in ("qna-builder", "qna-builder-detail", "qna-builder-skill", "qna-builder-html", "qna-builder-experiment"):
    base = os.path.join(tmp, "definition-tree", name)
    os.makedirs(base)
    one = os.path.join(base, "정의_트리.md")
    write(one, _tree.read(name) + "\n")
    folder_many = os.path.join(base, "정의_트리")
    code, out, err = many("나누기", one, folder_many)
    check("나누기: " + name, code == 0 and out.endswith("정의 트리에 없는 md 파일 0\n"), out + err)
    code, out, err = many("합치기", folder_many, os.path.join(base, "합친.md"))
    check("나눈 뒤 합친 글은 글자까지 동일: " + name, code == 0 and err == "" and text(os.path.join(base, "합친.md")) == text(one), err)
    check("나눈 디렉토리에 가리키는 파일이 없는 링크와 README.md가 없는 디렉토리가 없음: " + name,
          many("점검", folder_many)[1] == "1. 가리키는 파일이 없는 링크 0\n2. 가리키는 제목이 없는 링크 0\n3. README.md가 없는 디렉토리 0\n", many("점검", folder_many)[1])
    if name in ("qna-builder", "qna-builder-skill"):   # 큰 정의 트리 둘은 시간이 걸려 뺀다
        whole, parts = run(one)[1], run(folder_many)[1]
        check("디렉토리를 점검한 제안 여덟 가지는 md 파일 하나일 때와 동일: " + name,
              parts.startswith(whole + "\n정의가 든 파일 "), parts[:300])
        check("링크 붙임 옵션의 출력도 동일: " + name, run(folder_many, "--link")[1] == run(one, "--link")[1])

base = os.path.join(tmp, "작은")
write(os.path.join(base, "정의_트리.md"),
      "# 가게\n- [손님](#가게-손님)이 [물건](#가게-물건)을 사는 곳\n- `[말](#가게-손님)` 모양은 그대로\n- [없는](#없는-정의) 링크와 [밖](../밖.md#자리) 링크\n\n"
      "## 가게 손님\n- [가게](#가게)에 온 사람\n\n## 가게 물건\n- [손님](#가게-손님)이 사는 것\n\n### 가게 물건 값\n- [물건](#가게-물건)의 값\n")
folder_many = os.path.join(base, "나눔")
many("나누기", os.path.join(base, "정의_트리.md"), folder_many)
found_many = sorted(os.path.relpath(os.path.join(d, f), folder_many).replace(os.sep, "/") for d, _, fs in os.walk(folder_many) for f in fs)
check("아래 정의가 있는 정의는 디렉토리와 README.md, 없는 정의는 md 파일 하나",
      found_many == ["README.md", "가게_물건/README.md", "가게_물건/가게_물건_값.md", "가게_손님.md"], found_many)
check("README.md: 정의 이름 줄, 정의 문장, 빈 줄, 아래 정의 목록", text(os.path.join(folder_many, "README.md")) ==
      "# 가게\n- [손님](가게_손님.md)이 [물건](가게_물건/README.md)을 사는 곳\n- `[말](#가게-손님)` 모양은 그대로\n"
      "- [없는](#없는-정의) 링크와 [밖](../../밖.md#자리) 링크\n\n1. [가게 손님](가게_손님.md)\n2. [가게 물건](가게_물건/README.md)\n",
      text(os.path.join(folder_many, "README.md")))
check("아래 파일에서 위로 가는 상대 경로", text(os.path.join(folder_many, "가게_물건", "가게_물건_값.md")) == "# 가게 물건 값\n- [물건](README.md)의 값\n")
write(os.path.join(folder_many, "가게_점원.md"), "# 가게 점원\n- [가게](README.md)에서 일하는 사람\n- [없는 파일](없음.md)을 가리킴\n")
write(os.path.join(folder_many, "빈_곳", "글.md"), "# 글\n- 글\n")
code, out, err = many("합치기", folder_many, os.path.join(base, "합친.md"))
check("아래 정의 목록에 없는 md 파일은 뒤에 붙이고 표준 오류로 알림",
      text(os.path.join(base, "합친.md")).endswith("\n\n## 가게 점원\n- [가게](#가게)에서 일하는 사람\n- [없는 파일](나눔/없음.md)을 가리킴\n")
      and "가게_점원.md: 아래 정의 목록에 없어 뒤에 붙임" in err and "빈_곳: README.md가 없어 건너뜀" in err, err)
check("파일 점검 명령: 가리키는 파일이 없는 링크와 README.md가 없는 디렉토리", many("점검", folder_many)[1] ==
      "1. 가리키는 파일이 없는 링크 2\n  README.md: [밖](../../밖.md#자리)\n  가게_점원.md: [없는 파일](없음.md)\n"
      "2. 가리키는 제목이 없는 링크 1\n  README.md: [없는](#없는-정의)\n"
      "3. README.md가 없는 디렉토리 1\n  빈_곳\n", many("점검", folder_many)[1])
project = os.path.join(base, "프로젝트")
write(os.path.join(project, "README.md"), "# Project\n\n## directory rule\n\n1. base directory has a README.md.\n\n## Same Title\n\n## Same Title\n")
write(os.path.join(project, "fsw", "fsw.md"), "# fsw\n\n- [rule](../README.md#directory-rule), [둘째](../README.md#same-title-1), [없음](../README.md#no-title)\n"
      "- [안](#part-a), [안 없음](#part-b), `[백틱](#part-c)`\n\n## Part `A`\n")
check("파일 점검 명령: 프로젝트 모양 디렉토리에서는 README.md가 없는 디렉토리를 내지 않고 가리키는 제목이 없는 링크를 제안", many("점검", project)[1] ==
      "1. 가리키는 파일이 없는 링크 0\n2. 가리키는 제목이 없는 링크 2\n  fsw/fsw.md: [없음](../README.md#no-title)\n  fsw/fsw.md: [안 없음](#part-b)\n",
      many("점검", project)[1])
code, out, err = many("나누기", os.path.join(base, "정의_트리.md"), folder_many)
check("나누기: 정의 트리에 없는 md 파일은 그대로 두고 경로를 출력",
      out == "쓴 파일 4\n정의 트리에 없는 md 파일 2\n  가게_점원.md\n  빈_곳/글.md\n" and os.path.exists(os.path.join(folder_many, "가게_점원.md")), out)
for title, bad in (("정의 트리 레벨이 한 번에 둘 이상 깊어짐", "# 가\n- 가\n\n### 나\n- 나\n"), ("최상위 정의가 둘", "# 가\n- 가\n\n# 나\n- 나\n"),
                   ("같은 디렉토리에 파일 이름이 같은 정의", "# 가\n- 가\n\n## 나 다\n- 나\n\n## 나/다\n- 나\n")):
    write(os.path.join(base, "틀림.md"), bad)
    code, out, err = many("나누기", os.path.join(base, "틀림.md"), os.path.join(base, "틀림"))
    check("나누기를 멈추고 까닭을 출력: " + title, code != 0 and err.strip() != "" and not os.path.exists(os.path.join(base, "틀림")), err)
write(os.path.join(base, "글자.md"), "# 가\n- [나/다?](#나/다?)\n\n## 나/다?\n- 나\n")
code, out, err = many("나누기", os.path.join(base, "글자.md"), os.path.join(base, "글자"))
check("나누기: 파일 이름에 쓰지 못하는 글자를 _로 변경", code == 0 and sorted(os.listdir(os.path.join(base, "글자"))) == ["README.md", "나_다_.md"], out + err)
code, out, err = many("합치기", os.path.join(base, "글자"), os.path.join(base, "글자_합친.md"))
check("합치기: 바꾼 파일 이름에서도 정의 이름과 링크를 그대로 복원", text(os.path.join(base, "글자_합친.md")) == text(os.path.join(base, "글자.md")), text(os.path.join(base, "글자_합친.md")))
with open(MANY, encoding="utf-8") as f:
    check("여러 파일 프로그램 파일의 실행에 필요한 프로그램은 Python 3 하나",
          re.findall(r"(?m)^(?:import|from) (\w+)", f.read()) == ["os", "re", "sys"])
# ---- 시험 제작 프로그램 파일: 다른 LLM에게 건넬 글 (다른 LLM은 부르지 않는다)
import importlib.util as _ilu
_spec = _ilu.spec_from_file_location("trial", os.path.join(SKILL, "src", "scripts", "시험_제작.py"))
trial = _ilu.module_from_spec(_spec)
_spec.loader.exec_module(trial)
one_tree = os.path.join(base, "정의_트리.md")
got = trial.given(one_tree + "#가게-물건-값")
check("시험 제작: 정의 트리 파일 하나에서는 그 정의 이름 줄부터 다음 정의 이름 줄 앞까지와 링크로 가리키는 정의만",
      [l for l in got.split("\n") if l.startswith("=====")] ==
      ["===== 제작할 정의 " + one_tree + "#가게-물건-값 =====", "===== 링크로 가리키는 정의 " + one_tree + "#가게-물건 ====="]
      and "가게 손님" not in got, got)
got = trial.given(os.path.join(folder_many, "가게_물건", "가게_물건_값.md"))
check("시험 제작: md 파일의 경로이면 그 파일 전체와 링크로 가리키는 파일",
      [l.split(os.sep)[-1] for l in got.split("\n") if l.startswith("=====")] == ["가게_물건_값.md =====", "README.md ====="], got)
done = subprocess.run([sys.executable, os.path.join(SKILL, "src", "scripts", "시험_제작.py"), os.path.join(base, "시험"), "말", os.path.join(base, "없음.md")],
                      stdout=subprocess.PIPE, stderr=subprocess.PIPE)
check("시험 제작: 없는 파일이면 알린 뒤 종료", done.returncode == 2 and "파일 없음" in done.stderr.decode("utf-8"), done.stderr.decode("utf-8"))
code = subprocess.run([sys.executable, os.path.join(folder, "scripts", "정의_이름_쓰임_점검.py"), folder_many],
                      stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=folder)
check("Skill 폴더 안의 점검 프로그램이 디렉토리를 읽고 정의 파일 목록을 출력",
      "\n정의가 든 파일 5\n  가게 → README.md\n  가게 손님 → 가게_손님.md\n  가게 물건 → 가게_물건/README.md\n"
      "  가게 물건 값 → 가게_물건/가게_물건_값.md\n  가게 점원 → 가게_점원.md\n" in code.stdout.decode("utf-8"), code.stdout.decode("utf-8")[-400:])

shutil.rmtree(tmp)
print()
_detail = os.path.join(os.path.dirname(os.path.dirname(PROMPT)), "qna-builder-detail")
_own = many("담당", os.path.join(_detail, "정의_트리"), os.path.join(_detail, "필요_트리"))[1]
check("담당 점검 명령: 줄이기 전의 문답 빌더 정의 트리에 담당하는 필요 항목이 없는 정의와 담당하는 정의가 없는 말단 필요가 없음",
      _own.startswith("1. 담당하는 필요 항목이 없는 정의 0\n2. 담당하는 정의가 없는 말단 필요 0\n3. 답이 없는 질문 항목 "), _own[:200])

print("실패 %d" % len(failed) if failed else "모두 통과")
sys.exit(1 if failed else 0)
