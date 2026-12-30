"""정의 트리 파일을 읽는 작은 모듈. skill/build.py와 html/build.py가 함께 쓴다.

- read(name): definition-tree/<name>/정의_트리 디렉토리를 md 파일 하나로 합친 글
- read_dir(디렉토리): 정의 모양 디렉토리 하나를 합친 글
- subtree(text, 정의 이름): 그 정의와 그 아래 정의의 글
- without(text, 정의 이름): 그 정의와 그 아래 정의를 뺀 글
- sentences(text, 정의 이름): 그 정의의 정의 문장들 ('- '를 뗀 글)
- attach(main, sub): 프롬프트가 되는 정의 트리 뒤에 다른 정의 트리의 한 부분을 붙인 글.
  붙이는 부분에서 문답 빌더 정의 트리로 가는 링크는 같은 글 안의 링크로 바꾼다.
- value(정의 문장들, 앞 글): 그 앞 글로 시작하는 정의 문장이 백틱 안에 적은 값
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
HEAD = re.compile(r"^(#{1,6}) (.+?)\s*$")


def _multi():
    """skill/src/scripts의 여러 파일 프로그램 파일을 불러온다."""
    import importlib.util
    path = os.path.join(HERE, "..", "skill", "src", "scripts", "여러_파일_정의_트리.py")
    spec = importlib.util.spec_from_file_location("여러_파일_정의_트리", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


OWN = re.compile(r"- 담당은 ")
CROSS = re.compile(r"\]\(\.\./(qna-builder[a-z-]*)/정의_트리/([^)#]+)\)")


def read_dir(directory):
    """정의 모양 디렉토리 하나를 md 파일 하나의 글로 합친다."""
    return _multi().join(directory, os.path.dirname(os.path.abspath(directory)))[0].strip()


def read(name):
    """definition-tree/<name>/정의_트리 디렉토리를 합친 글.
    정의가 담당하는 필요 항목을 적은 정의 문장은 뺀다.
    다른 정의 트리의 파일로 가는 링크는 `../<name>/정의_트리.md#주소` 모양으로 바꾼다."""
    text = read_dir(os.path.join(HERE, name, "정의_트리"))
    # 문답 빌더 프롬프트: 정의가 담당하는 필요 항목을 적은 정의 문장은 제외 (필요 모양 파일이 정한 줄의 시작 글)
    text = "\n".join(l for l in text.split("\n") if not OWN.match(l))

    def one(m):
        with open(os.path.join(HERE, m.group(1), "정의_트리", *m.group(2).split("/")), encoding="utf-8") as f:
            title = f.readline().strip().lstrip("#").strip()
        return "](../%s/정의_트리.md#%s)" % (m.group(1), title.replace(" ", "-"))
    return CROSS.sub(one, text)


def _span(text, name):
    lines = text.split("\n")
    for i, line in enumerate(lines):
        m = HEAD.match(line)
        if m and m.group(2) == name:
            level, end = len(m.group(1)), len(lines)
            for j in range(i + 1, len(lines)):
                n = HEAD.match(lines[j])
                if n and len(n.group(1)) <= level:
                    end = j
                    break
            return lines, i, end
    raise KeyError("정의 트리에 정의가 없습니다: " + name)


def subtree(text, name):
    lines, i, end = _span(text, name)
    return "\n".join(lines[i:end]).strip()


def without(text, name):
    lines, i, end = _span(text, name)
    return "\n".join(lines[:i] + lines[end:]).strip()


def sentences(text, name):
    lines, i, end = _span(text, name)
    out = []
    for line in lines[i + 1:end]:
        if HEAD.match(line):
            break
        if line.startswith("- "):
            out.append(line[2:].strip())
    return out


def plain(sentence):
    """링크와 백틱을 걷어 낸 글."""
    return re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", sentence).replace("`", "")


def attach(main, sub, between=""):
    """between을 주면 두 글 사이에 빈 줄, between, 빈 줄을 차례로 둔다."""
    sub = re.sub(r"\]\(\.\./qna-builder/정의_트리\.md#", "](#", sub)
    parts = [main.strip()] + ([between] if between else []) + [sub.strip()]
    whole = "\n\n".join(parts) + "\n"
    # 가리키는 정의가 붙인 글 안에 없는 링크는 말만 남긴다.
    names = {m.group(2).replace(" ", "-") for m in map(HEAD.match, whole.split("\n")) if m}
    return re.sub(r"\[([^\]]+)\]\(#([^)]+)\)", lambda m: m.group(0) if m.group(2) in names else m.group(1), whole)


def value(lines, start):
    """start로 시작하는 정의 문장(링크는 말만 남기고 봄)에서 마지막 백틱 안의 글. 정의 문장이 정한 값을 읽을 때 쓴다."""
    for line in lines:
        line = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", line)
        if line.startswith(start):
            found = re.findall(r"`([^`]+)`", line[len(start):])
            if found:
                return found[-1]
    raise KeyError("값을 적은 정의 문장이 없습니다: " + start)
