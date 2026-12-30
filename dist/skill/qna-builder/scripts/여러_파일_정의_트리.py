#!/usr/bin/env python3
"""여러 파일 정의 트리와 md 파일 하나의 정의 트리 사이를 오간다.

    python3 여러_파일_정의_트리.py 나누기 <정의 트리 파일> <디렉토리>
    python3 여러_파일_정의_트리.py 합치기 <디렉토리> <정의 트리 파일>
    python3 여러_파일_정의_트리.py 점검 <디렉토리>
    python3 여러_파일_정의_트리.py 담당 <정의 트리 디렉토리> <필요 트리 디렉토리>

같은 입력에 늘 같은 출력을 낸다. 점검은 고칠 자리로 보이는 자리를 제안만 한다.
"""
import os
import re
import sys

USAGE = __doc__.split("\n\n")[1]
README = "README.md"
HEAD = re.compile(r"^(#{1,6}) +(.+)$")
LINK = re.compile(r"\[([^\[\]]+)\]\(([^()\s]*)\)")
ITEM = re.compile(r"^\d+\. \[([^\[\]]+)\]\(([^()\s]+)\)$")
SCHEME = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*:")


class Stop(Exception):
    """나누거나 합치지 못하는 까닭."""


class Definition:
    def __init__(self, level, name):
        self.level, self.name = level, name
        self.body, self.children, self.parent = [], [], None
        self.path = None   # 디렉토리에서 본 파일의 경로. 조각은 `/`로 나눈다.
        self.inside = False   # 다른 정의의 파일 안에 함께 적힌 정의


def address(name):
    return name.replace(" ", "-")


def file_name(name):
    """빈칸과 파일 이름에 쓰지 못하는 글자를 _로 바꾼다."""
    return re.sub(r'[ /\\:*?"<>|]', "_", name)


def drop_one_blank(lines):
    """정의와 정의 사이의 빈 줄 하나를 뗀다. 그보다 많은 빈 줄은 그대로 둔다."""
    lines = list(lines)
    if lines and not lines[-1].strip():
        lines.pop()
    return lines


def posix(path):
    return path.replace(os.sep, "/")


def outside_backticks(line, change):
    """백틱 안의 글은 그대로 두고 밖의 글만 바꾼다."""
    parts = line.split("`")
    return "`".join(change(p) if i % 2 == 0 else p for i, p in enumerate(parts))


def relative(target, start):
    return posix(os.path.relpath(target, start))


def is_other(target):
    return not target or target.startswith("#") or target.startswith("/") or SCHEME.match(target)


def walk(top):
    yield top
    for child in top.children:
        for d in walk(child):
            yield d


# ---------------------------------------------------------------- 나누기

def parse_tree(text):
    """md 파일 하나의 정의 트리를 읽어 최상위 정의를 돌려준다."""
    top, stack, current, fence = None, [], None, False
    for line in text.split("\n"):
        bar = line.lstrip().startswith("```")
        m = None if fence or bar else HEAD.match(line)   # 코드 블록 안의 # 줄은 정의 이름 줄이 아니다
        fence = fence != bar
        if not m:
            if current is None:
                if line.strip():
                    raise Stop("첫 정의 이름 줄 앞에 글이 있습니다: %s" % line)
                continue
            current.body.append(line)
            continue
        level, name = len(m.group(1)), m.group(2).strip()
        d = Definition(level, name)
        if top is None:
            if level != 1:
                raise Stop("첫 정의 이름 줄은 # 한 개로 시작해야 합니다: %s" % line)
            top = d
        else:
            if level == 1:
                raise Stop("최상위 정의가 둘 이상입니다: %s" % name)
            if level > current.level + 1:
                raise Stop("정의 트리 레벨이 한 번에 둘 이상 깊어집니다: %s" % name)
            while stack[-1].level >= level:
                stack.pop()
            d.parent = stack[-1]
            d.parent.children.append(d)
        stack.append(d)
        current = d
    if top is None:
        raise Stop("정의 이름 줄이 없습니다.")
    every = list(walk(top))
    for d in every:
        d.body = drop_one_blank(d.body)   # 마지막 정의에서는 파일 끝의 줄바꿈
    return top


def place(top):
    """정의마다 파일의 경로를 정한다."""
    top.path = README
    for d in walk(top):
        folder = os.path.dirname(d.path)
        seen = set()
        for child in d.children:
            name = file_name(child.name)
            if name in seen:
                raise Stop("같은 디렉토리에 파일 이름이 같은 정의가 둘 있습니다: %s" % child.name)
            if name == "README" and not child.children:
                raise Stop("정의 이름 README는 파일 이름 README.md와 겹칩니다.")
            seen.add(name)
            child.path = posix(os.path.join(folder, name, README) if child.children else os.path.join(folder, name + ".md"))


def split(text, source_dir):
    """나눈 파일의 경로와 내용을 돌려준다. source_dir는 정의 트리 파일이 있던 디렉토리."""
    top = parse_tree(text)
    place(top)
    by_address = {}
    for d in walk(top):
        by_address.setdefault(address(d.name), d)
    # 다른 파일로 가는 상대 경로는 디렉토리가 source_dir 아래에 있다고 보고 옮긴 뒤 실제 자리에서 다시 맞춘다.
    files = {}
    for d in walk(top):
        folder = os.path.dirname(d.path)

        def change(part, folder=folder):
            def one(m):
                target = m.group(2)
                if target.startswith("#"):
                    to = by_address.get(target[1:])
                    if to is None:
                        return m.group(0)
                    return "[%s](%s)" % (m.group(1), relative(to.path, folder or "."))
                if is_other(target):
                    return m.group(0)
                path, mark, rest = target.partition("#")
                if not path:
                    return m.group(0)
                return "[%s](\0%s\0%s)" % (m.group(1), path, mark + rest)
            return LINK.sub(one, part)

        lines = ["# " + d.name] + [outside_backticks(line, change) for line in d.body]
        if d.children:
            lines.append("")
            for i, child in enumerate(d.children):
                lines.append("%d. [%s](%s)" % (i + 1, child.name, relative(child.path, folder or ".")))
        files[d.path] = "\n".join(lines) + "\n"
    return files, source_dir


def settle(content, source_dir, file_dir):
    """나누기에서 표시해 둔 다른 파일로 가는 상대 경로를 새 파일의 자리에 맞춘다."""
    def one(m):
        return relative(os.path.join(source_dir, m.group(1)), file_dir) + m.group(2)
    return re.sub("\0([^\0]*)\0([^\0)]*)", one, content)


def write_split(tree_file, directory):
    with open(tree_file, encoding="utf-8") as f:
        text = f.read()
    source_dir = os.path.dirname(os.path.abspath(tree_file))
    files, _ = split(text, source_dir)
    directory = os.path.abspath(directory)
    for path, content in files.items():
        full = os.path.join(directory, *path.split("/"))
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8", newline="\n") as f:
            f.write(settle(content, source_dir, os.path.dirname(full)))
    left = sorted(p for p in md_files(directory) if p not in files)
    return sorted(files), left


# ---------------------------------------------------------------- 합치기

def md_files(directory):
    found = []
    for folder, dirs, names in os.walk(directory):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for name in sorted(names):
            if name.lower().endswith(".md"):
                found.append(posix(os.path.relpath(os.path.join(folder, name), directory)))
    return found


def read_file(directory, path, level, notes):
    """파일 하나를 읽어 정의를 돌려준다. 파일 안의 둘째 정의 이름 줄부터는 첫 정의의 아래 정의."""
    with open(os.path.join(directory, *path.split("/")), encoding="utf-8") as f:
        lines = f.read().replace("\r\n", "\n").split("\n")
    if lines and lines[-1] == "":
        lines.pop()   # 파일 끝의 줄바꿈
    first, base, stack, current, fence = None, 0, [], None, False
    for line in lines:
        bar = line.lstrip().startswith("```")
        m = None if fence or bar else HEAD.match(line)
        fence = fence != bar
        if not m:
            if current is None:
                if line.strip():
                    notes.append("%s: 정의 이름 줄 앞의 글을 건너뜀" % path)
                continue
            current.body.append(line)
            continue
        count, name = len(m.group(1)), m.group(2).strip()
        if first is None:
            first, base = Definition(level, name), count
            first.path = path
            stack, current = [first], first
            continue
        d = Definition(min(max(level + count - base, level + 1), stack[-1].level + 1), name)
        d.path, d.inside = path, True
        while stack[-1].level >= d.level:
            stack.pop()
        d.parent = stack[-1]
        d.parent.children.append(d)
        stack.append(d)
        current = d
    if first is None:
        notes.append("%s: 정의 이름 줄이 없어 건너뜀" % path)
        return None
    inside = list(walk(first))
    for d in inside[:-1]:
        d.body = drop_one_blank(d.body)
    return first


def read_folder(directory, folder, level, notes):
    """디렉토리 하나를 읽어 그 디렉토리가 된 정의를 돌려준다."""
    readme = posix(os.path.join(folder, README))
    if not os.path.isfile(os.path.join(directory, *readme.split("/"))):
        notes.append("%s: README.md가 없어 건너뜀" % (folder or "."))
        return None
    d = read_file(directory, readme, level, notes)
    if d is None:
        return None
    # 아래 정의 목록: 파일 끝에 이어진 번호 목록
    listed, body = [], d.body
    if not d.children:
        cut = len(body)
        while cut > 0 and ITEM.match(body[cut - 1]):
            cut -= 1
        listed = [ITEM.match(line).group(2) for line in body[cut:]]
        d.body = drop_one_blank(body[:cut]) if listed else body
    full = os.path.join(directory, *folder.split("/")) if folder else directory
    waiting = {}
    for name in sorted(os.listdir(full)):
        if name.startswith("."):
            continue
        here = os.path.join(full, name)
        rel = posix(os.path.join(folder, name))
        if os.path.isdir(here):
            if any(True for _ in md_files(here)):
                waiting[rel] = "folder"
        elif name.lower().endswith(".md") and name != README:
            waiting[rel] = "file"
    order = []
    for target in listed:
        path = target.partition("#")[0]
        rel = posix(os.path.normpath(os.path.join(folder, path)))
        if rel.endswith("/" + README):
            rel = rel[: -len(README) - 1]
        if rel in waiting:
            order.append(rel)
        else:
            notes.append("%s: 아래 정의 목록의 %s 가 없어 건너뜀" % (readme, target))
    seen = set(order)
    for rel in waiting:
        if rel not in seen:
            notes.append("%s: 아래 정의 목록에 없어 뒤에 붙임" % rel)
            order.append(rel)
    for rel in order:
        if rel in [c.path for c in d.children]:
            continue
        child = read_folder(directory, rel, level + 1, notes) if waiting[rel] == "folder" else read_file(directory, rel, level + 1, notes)
        if child is not None:
            child.parent = d
            d.children.append(child)
    return d


def join(directory, out_dir=None):
    """합친 글, 정의 목록, 알림을 돌려준다. out_dir는 합친 파일이 놓일 디렉토리."""
    directory = os.path.abspath(directory)
    out_dir = os.path.abspath(out_dir) if out_dir else directory
    notes = []
    top = read_folder(directory, "", 1, notes)
    if top is None:
        raise Stop("디렉토리 바로 아래의 README.md에서 최상위 정의를 읽지 못했습니다: %s" % directory)
    definitions = list(walk(top))
    by_path = {}
    for d in definitions:
        if d.inside:
            continue
        full = os.path.normpath(os.path.join(directory, *d.path.split("/")))
        by_path[full] = d
        if os.path.basename(full) == README:
            by_path[os.path.dirname(full)] = d
    blocks = []
    for d in definitions:
        if d.level > 6:
            raise Stop("디렉토리가 여섯 단계보다 깊어 md 파일 하나로 합치지 못합니다: %s" % d.path)
        file_dir = os.path.dirname(os.path.join(directory, *d.path.split("/")))

        def change(part, file_dir=file_dir):
            def one(m):
                target = m.group(2)
                if is_other(target):
                    return m.group(0)
                path, mark, rest = target.partition("#")
                if not path:
                    return m.group(0)
                full = os.path.normpath(os.path.join(file_dir, path))
                to = by_path.get(full)
                if to is not None and not rest:
                    return "[%s](#%s)" % (m.group(1), address(to.name))
                return "[%s](%s%s)" % (m.group(1), relative(full, out_dir), mark + rest)
            return LINK.sub(one, part)

        lines = ["#" * d.level + " " + d.name] + [outside_backticks(line, change) for line in d.body]
        blocks.append("\n".join(lines))
    return "\n\n".join(blocks) + "\n", definitions, notes


# ---------------------------------------------------------------- 점검

def slug(title):
    """제목 줄의 글을 GitHub가 만드는 주소로 바꾼다."""
    title = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", title).replace("`", "")
    title = title.strip().lower()
    title = "".join(c for c in title if c.isalnum() or c in " -_")
    return title.replace(" ", "-")


def headings(lines):
    """파일의 제목 줄마다 주소를 낸다. 같은 주소가 다시 나오면 뒤에 -1, -2를 붙인다."""
    found, seen, fence = set(), {}, False
    for line in lines:
        if line.lstrip().startswith("```"):
            fence = not fence
            continue
        m = None if fence else re.match(r"#{1,6}\s+(.*?)\s*#*\s*$", line)
        if not m:
            continue
        base = slug(m.group(1))
        n = seen.get(base, 0)
        seen[base] = n + 1
        found.add(base if n == 0 else "%s-%d" % (base, n))
    return found


def definition_shaped(directory, paths):
    """디렉토리 바로 아래의 README.md가 아래 정의 목록으로 끝나거나 md 파일이 그것 하나뿐이면 정의 모양 디렉토리로 본다."""
    if README not in paths:
        return False
    if len(paths) == 1:
        return True
    with open(os.path.join(directory, README), encoding="utf-8") as f:
        lines = [l for l in f.read().split("\n") if l.strip()]
    return bool(lines) and bool(ITEM.match(lines[-1]))


def check(directory):
    """가리키는 파일이 없는 링크, 가리키는 제목이 없는 링크, README.md가 없는 디렉토리를 찾는다."""
    directory = os.path.abspath(directory)
    broken, lost = [], []
    paths = md_files(directory)
    texts, titles = {}, {}

    def read(full):
        if full not in texts:
            with open(full, encoding="utf-8") as f:
                texts[full] = f.read().split("\n")
            titles[full] = headings(texts[full])
        return texts[full]

    for path in paths:
        full = os.path.normpath(os.path.join(directory, *path.split("/")))
        fence = False
        for line in read(full):
            if line.lstrip().startswith("```"):
                fence = not fence
                continue
            if fence:
                continue
            for i, part in enumerate(line.split("`")):
                if i % 2:
                    continue
                for m in LINK.finditer(part):
                    target = m.group(2)
                    if target.startswith("#"):
                        to, mark = "", target[1:]
                    elif is_other(target):
                        continue
                    else:
                        to, _, mark = target.partition("#")
                    goal = os.path.normpath(os.path.join(os.path.dirname(full), to)) if to else full
                    if to and not os.path.exists(goal):
                        broken.append("%s: %s" % (path, m.group(0)))
                    elif mark and os.path.isfile(goal) and goal.lower().endswith(".md"):
                        read(goal)
                        if mark.lower() not in titles[goal]:
                            lost.append("%s: %s" % (path, m.group(0)))
    out = ["1. 가리키는 파일이 없는 링크 %d" % len(broken)] + ["  " + b for b in broken]
    out += ["2. 가리키는 제목이 없는 링크 %d" % len(lost)] + ["  " + b for b in lost]
    if definition_shaped(directory, paths):
        folders = sorted(set(os.path.dirname(p) for p in paths))
        have = set(os.path.dirname(p) for p in paths if os.path.basename(p) == README)
        missing = [f or "." for f in folders if f not in have]
        out += ["3. README.md가 없는 디렉토리 %d" % len(missing)] + ["  " + m for m in missing]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- 담당 점검

OWN = "- 담당은 "
STATE = "- 상태는 "


def owned(tree_dir, need_dir):
    """정의와 필요 항목이 이어진 자리를 센다. 담당하는 필요 항목이 없는 정의, 담당하는 정의가 없는 채택한 말단 필요와
    답이 없는 질문 항목, 답이 없는 질문 항목, 필요 상태가 없는 필요 항목을 찾는다. 담당은 필요 모양 파일에서 읽는다."""
    tree_dir, need_dir = os.path.abspath(tree_dir), os.path.abspath(need_dir)
    taken = set()
    no_definition, no_answer, no_state = [], [], []
    for path in md_files(need_dir):
        full = os.path.normpath(os.path.join(need_dir, *path.split("/")))
        if full == os.path.join(need_dir, README):
            continue
        with open(full, encoding="utf-8") as f:
            lines = f.read().split("\n")
        sentences = [l for l in lines if l.startswith("- ")]
        found = False
        for line in sentences:
            if line.startswith(OWN):
                for m in LINK.finditer(line):
                    goal = os.path.normpath(os.path.join(os.path.dirname(full), m.group(2).partition("#")[0]))
                    if goal.startswith(tree_dir + os.sep) and os.path.isfile(goal):
                        taken.add(goal)
                        found = True
        state = [l[len(STATE):].strip() for l in sentences if l.startswith(STATE)]
        if not state:
            no_state.append(path)
        leaf = os.path.basename(full) != README
        question = bool(sentences) and sentences[0].rstrip().endswith("?")
        if question and leaf and state[:1] != ["제외"]:
            no_answer.append(path)
        if leaf and not found and ((question and state[:1] != ["제외"]) or (not question and state[:1] == ["채택"])):
            no_definition.append(path)
    no_need = []
    for path in md_files(tree_dir):
        full = os.path.normpath(os.path.join(tree_dir, *path.split("/")))
        with open(full, encoding="utf-8") as f:
            first = f.readline()
        if HEAD.match(first.rstrip("\n")) and full not in taken:
            no_need.append(path)
    out = []
    for title, found in (("1. 담당하는 필요 항목이 없는 정의", no_need), ("2. 담당하는 정의가 없는 말단 필요", no_definition),
                         ("3. 답이 없는 질문 항목", no_answer), ("4. 필요 상태가 없는 필요 항목", no_state)):
        out += ["%s %d" % (title, len(found))] + ["  " + f for f in found]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- 실행

def main(argv):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        if len(argv) == 3 and argv[0] == "나누기":
            written, left = write_split(argv[1], argv[2])
            print("쓴 파일 %d" % len(written))
            print("정의 트리에 없는 md 파일 %d" % len(left))
            for path in left:
                print("  " + path)
        elif len(argv) == 3 and argv[0] == "합치기":
            out = os.path.abspath(argv[2])
            text, definitions, notes = join(argv[1], os.path.dirname(out))
            with open(out, "w", encoding="utf-8", newline="\n") as f:
                f.write(text)
            print("합친 정의 %d" % len(definitions))
            for note in notes:
                print(note, file=sys.stderr)
        elif len(argv) == 2 and argv[0] == "점검":
            if not os.path.isdir(argv[1]):
                sys.exit("디렉토리가 아닙니다: %s" % argv[1])
            sys.stdout.write(check(argv[1]))
        elif len(argv) == 3 and argv[0] == "담당":
            for d in argv[1:]:
                if not os.path.isdir(d):
                    sys.exit("디렉토리가 아닙니다: %s" % d)
            sys.stdout.write(owned(argv[1], argv[2]))
        else:
            sys.exit(USAGE)
    except Stop as stop:
        sys.exit(str(stop))
    except OSError as error:
        sys.exit("파일을 읽거나 쓰지 못했습니다: %s" % error)


if __name__ == "__main__":
    main(sys.argv[1:])
