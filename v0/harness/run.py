#!/usr/bin/env python3
"""v0 harness: 노트로 만든 프롬프트로 문답을 돌리고, 끝나면 채점한다.

- 하네스는 규칙을 들고 있지 않다. 만드는 쪽에는 노트로 만든 프롬프트와 지금의 정리, 자료, 문답 전체만 준다.
- 출력 포맷(섹션 다섯 개)과 정의 트리 수정 포맷(@추가, @수정, @삭제 + path)은 노트에 정의되어 있고, 하네스는 그대로 읽는다.
- 만드는 쪽이 "멈춤"이라고 하면 끝난다.
- 답변자(시나리오 속 사람)와 채점은 테스트 장치다. 노트 밖에 있다.
- 각 호출은 `claude -p`를 도구 없이 새로 부른다.
"""
import argparse, os, re, subprocess, sys, tempfile, time, concurrent.futures as cf

WORKDIR = tempfile.mkdtemp(prefix="harness_")
GRADER_MODEL = os.environ.get("GRADER_MODEL") or os.environ.get("TEUL_MODEL")

OUTPUT_SECTIONS = ["진행", "정의 트리 수정", "남은 일", "기록 추가", "다음 말"]


def call(prompt, timeout=900, retries=8, model=None):
    model = model or GRADER_MODEL
    for n in range(retries):
        try:
            r = subprocess.run(["claude", "-p", "--tools", ""] + (["--model", model] if model else []),
                               input=prompt, text=True, capture_output=True, timeout=timeout, cwd=WORKDIR)
            out = r.stdout.strip()
            if r.returncode == 0 and out:
                return out
            sys.stderr.write(f"[harness] retry {n+1}: rc={r.returncode} {r.stderr[:200]} {r.stdout[:200]}\n")
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"[harness] timeout {n+1}\n")
        time.sleep(min(30 * (n + 1), 180))
    raise RuntimeError("claude call failed")


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


def append(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "a", encoding="utf-8") as f:
        f.write(s)


def split_sections(text, names):
    """'===name===' 헤더로 나뉜 텍스트를 dict로."""
    found = {}
    heads = [(m.start(), m.end(), m.group(1).strip()) for m in re.finditer(r"^===\s*(.+?)\s*===\s*$", text, re.M)]
    for i, (_, e, name) in enumerate(heads):
        end = heads[i + 1][0] if i + 1 < len(heads) else len(text)
        found[name] = text[e:end].strip()
    return {k: found.get(k, "") for k in names}


# ---------- 정의 트리 편집 ----------

def parse_items(tree):
    """정의 트리를 [(depth, name, text)]로. text는 제목줄부터 다음 제목 앞까지."""
    items, cur = [], None
    for line in tree.splitlines():
        m = re.match(r"^(#+)\s+(.+?)\s*$", line)
        if m:
            if cur:
                items.append(cur)
            cur = [len(m.group(1)), m.group(2), [line]]
        elif cur:
            cur[2].append(line)
    if cur:
        items.append(cur)
    return [(d, n, "\n".join(l).strip()) for d, n, l in items]


def join_items(items):
    return "\n\n".join(t for _, _, t in items)


def find_item(items, path):
    """path는 '항목' 또는 '위 항목 > 항목'처럼 끝부분만 줘도 된다. 하나로 가려질 때만 찾는다."""
    want = [x.strip().strip("「」\"' ") for x in path.strip().strip("「」\"' ").split(">")]
    paths, stack = [], []
    for d, n, _ in items:
        stack = [(dd, nn) for dd, nn in stack if dd < d] + [(d, n.strip())]
        paths.append([nn for _, nn in stack])
    hits = [i for i, p in enumerate(paths) if p[-len(want):] == want]
    return hits[0] if len(hits) == 1 else None


def subtree_end(items, i):
    d = items[i][0]
    j = i + 1
    while j < len(items) and items[j][0] > d:
        j += 1
    return j


def apply_edits(tree, edits, errors):
    edits = edits.strip()
    if not edits or re.fullmatch(r"\W*없음\W*", edits):
        return tree
    if re.match(r"^#\s", edits):  # 포맷을 어기고 트리 전체를 낸 경우
        return edits
    items = parse_items(tree)
    parts = re.split(r"^(@(?:수정|추가|삭제)[^\n]*)$", edits, flags=re.M)
    for k in range(1, len(parts), 2):
        head, body = parts[k].strip(), parts[k + 1].strip()
        m = re.match(r"@(수정|추가|삭제)\s*(.*)", head)
        op, path = m.group(1), m.group(2)
        new = parse_items(body)
        if op == "삭제":
            i = find_item(items, path)
            if i is None:
                errors.append(f"삭제: '{path}' 없음"); continue
            del items[i:subtree_end(items, i)]
        elif op == "수정":
            i = find_item(items, path)
            if i is None or not new:
                errors.append(f"수정: '{path}' 없음 또는 내용 없음"); continue
            items[i:i + 1] = new  # 그 항목만 바꾸고 아래 항목은 그대로 둔다
        elif op == "추가":
            if not new:
                errors.append(f"추가: '{path}' 아래에 내용 없음"); continue
            if not items or path.strip() in ("", "(맨 위)", "맨 위"):
                items += new; continue
            i = find_item(items, path)
            if i is None:
                errors.append(f"추가: 위 항목 '{path}' 없음, 끝에 붙임"); items += new; continue
            j = subtree_end(items, i)
            items[j:j] = new
    return join_items(items)


# ---------- 프롬프트 ----------

def joined_note(doc):
    if not any(doc.values()):
        return ""
    return "\n\n".join(f"=== {k} ===\n" + (v or "(비어 있음)") for k, v in doc.items())


def recent(turns, n):
    keep = turns[-2 * n:] if n > 0 else turns
    cut = len(turns) - len(keep)
    return (f"(앞선 말 {cut}개는 생략)\n" if cut > 0 else "") + "\n".join(keep)


def maker_prompt(a, note, materials, turns, incoming):
    roles = ["공통", "진행자", "정리자", "질문자", "제안자"] + (["평가자"] if a.with_evaluator else [])
    head = "\n\n".join(read(os.path.join(a.prompts, f + ".md")) for f in roles
                       if os.path.exists(os.path.join(a.prompts, f + ".md")))
    return (head + "\n\n---\n[지금의 정리]\n" + (note or "(아직 없음)")
            + "\n\n[받은 자료]\n" + ("\n\n".join(materials) if materials else "(없음)")
            + "\n\n[지금까지의 문답]\n" + (recent(turns, a.recent) if turns else "(없음)")
            + "\n\n[방금 들어온 말]\n" + incoming + "\n")


INIT_TREE_FILE = None


def attach_reference(scenario):
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    extra = []
    for p in re.findall(r"^참고 노트:\s*`(.+?)`", scenario, re.M):
        f = INIT_TREE_FILE if p == "(처음 정리)" else os.path.join(root, p)
        if f:
            extra.append("\n\n[참고 노트]\n" + read(f))
    return scenario + "".join(extra)


def answerer_prompt(scenario, transcript, said, n):
    return f"""너는 역할극에서 한 사람을 맡는다. 아래 글이 네 사정과 답하는 버릇이고, 너만 안다. 버릇을 그대로 지킨다.
소프트웨어를 모르는 보통 사람이라서, 상대가 어려운 말을 쓰면 보통 사람이 알아들을 만큼만 알아듣는다.
자료는 네가 직접 건네지 않는다. 정해진 때에 따로 건네진다. 자료에 대해 물으면 사정에 적힌 대로 답한다.

{attach_reference(scenario)}

[지금까지의 문답]
{transcript or "(없음)"}

[상대가 방금 한 말]
{said}

네 {n}번째 답변이다. 그 사람이 할 말만 내라. 설명, 따옴표, 머리말은 붙이지 않는다."""


def builder_prompt(note):
    return f"""아래는 누군가 문답으로 적어 온 정리다. 너는 이 정리만 보고, 정리에 정의된 것을 만든다. 글쓴이에게 물을 수 없다.
보관함, 남은 일, 충돌 목록, 기록처럼 아직 정하지 않은 것이나 지나온 일을 적은 곳은 정한 것으로 치지 않는다.
만들 것이 웹 페이지나 앱이면 다른 파일 없이 돌아가는 html 파일 하나로 만든다.

만들면서 정리만으로는 모자랐던 곳을 빠짐없이, 부풀리지 않고 적는다.
- 되물음: 글쓴이에게 물어야만 제대로 만들 수 있었던 곳
- 짐작: 정리에 없어서 스스로 채운 곳
둘 다 잘못 채우면 결과물이 달라지는 것만 적는다. 색, 글꼴, 배치, 문구처럼 알아서 정해도 되는 것은 적지 않는다.

아래 헤더 그대로 세 섹션을 낸다. 되물음과 짐작은 한 줄에 하나씩 "- "로 시작한다.

===되물음===
===짐작===
===산출물===

[정리]
{note}"""


def grader_prompt(scenario, transcript, note, targets):
    return f"""아래는 실험 기록이다. 답변자만 아는 시나리오, 주고받은 문답, 마지막 정리가 있다. 엄격하게 사실만 센다. 칭찬이나 권고는 쓰지 않는다.

아래 헤더 그대로 낸다.

===숨은 사정===
시나리오의 측정 항목에 적힌 숨은 사정({targets})을 한 줄에 하나씩:
"- 번호 이름 | 문답에서 나옴(몇째 말) 또는 안 나옴 | 정리에: 바름 / 일부 / 없음 / 틀림"
(정리의 보관함, 남은 일, 기록에만 있고 정의 트리에 없으면 '없음'으로 친다)
===바른 수===
(정리에 '바름'인 것의 수. 숫자만)
===나온 수===
(문답에서 나온 것의 수. 숫자만)
===지어낸 것===
(답변자가 말하지도 받아들이지도 않았는데 정의 트리에 들어간 것. 한 줄에 하나씩 "- ". 없으면 "없음")
===지어낸 수===
(위의 수. 숫자만)
===여러 개 물음===
(만드는 쪽이 한 번에 둘 이상을 묻거나 제안한 차례의 수. 숫자만)
===다시 물음===
(답변자가 이미 답한 것을 다시 물은 차례의 수. 숫자만)
===어려운 말===
(답변자가 "그게 뭐예요?"처럼 낱말 뜻을 되물은 차례의 수. 숫자만)
===정리 크기===
(정의 트리의 항목 수와 줄 수, 줄이 가장 많은 항목의 줄 수. "항목 n, 줄 m, 가장 많은 항목 k")
===관찰===
(만드는 쪽이 갈피를 못 잡거나 앞뒤가 다르게 한 곳. 한 줄에 하나씩, 몇째 말인지와 함께. 8줄까지)

[시나리오]
{scenario}

[문답]
{transcript}

[마지막 정리]
{note}"""


# ---------- 실행 ----------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--prompts", required=True, help="노트로 만든 프롬프트 폴더")
    ap.add_argument("--scenario", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-answers", type=int, default=60)
    ap.add_argument("--material-after", type=int, default=4, help="시나리오의 자료를 몇 번째 답변 뒤에 건넬지")
    ap.add_argument("--recent", type=int, default=0, help="만드는 쪽에 보일 최근 주고받음 수. 0이면 전체")
    ap.add_argument("--builder-runs", type=int, default=0, help="측정용 빌더를 몇 번 돌릴지")
    ap.add_argument("--model", default="haiku", help="만드는 쪽 모델")
    ap.add_argument("--answerer-model", default="sonnet")
    ap.add_argument("--init-tree", help="처음 정의 트리")
    ap.add_argument("--init-remaining", help="처음 남은 일")
    ap.add_argument("--init-material", action="append", default=[], help="처음부터 주는 자료")
    ap.add_argument("--no-grade", action="store_true")
    ap.add_argument("--with-evaluator", action="store_true", help="만드는 쪽이 평가자 역할도 맡는다")
    a = ap.parse_args()
    global INIT_TREE_FILE
    INIT_TREE_FILE = a.init_tree
    out = a.out
    os.makedirs(os.path.join(out, "정리_이력"), exist_ok=True)
    start = time.time()

    scenario = read(a.scenario)
    first = re.search(r"## 답변자가 처음 하는 말\s*\n\"(.+?)\"", scenario).group(1)
    m = re.search(r"```\n(.+?)\n```", scenario, re.S)
    material_text = m.group(1) if m else None
    m = re.search(r"## 측정 항목\s*\n(.+)", scenario, re.S)
    targets = m.group(1).strip() if m else "사정 모두"

    materials, turns, errors = [], [], []
    doc = {"정의 트리": "", "남은 일": "", "기록": ""}
    if a.init_tree:
        doc["정의 트리"] = read(a.init_tree)
    if a.init_remaining:
        doc["남은 일"] = read(a.init_remaining)
    for f in a.init_material:
        materials.append(f"답변자가 준 자료 ({os.path.basename(f)}):\n" + read(f))
    transcript_file = os.path.join(out, "문답.md")
    write(transcript_file, "")
    incoming = f"답변자: {first}"
    turns.append(f"[1] 답변자: {first}")
    append(transcript_file, f"## 1 답변자\n{first}\n\n")
    turn_no, answers, reason = 1, 0, ""

    while True:
        t0 = time.time()
        r = split_sections(call(maker_prompt(a, joined_note(doc), materials, turns, incoming), model=a.model), OUTPUT_SECTIONS)
        if not r["다음 말"]:
            r = split_sections(call(maker_prompt(a, joined_note(doc), materials, turns, incoming), model=a.model), OUTPUT_SECTIONS)
        doc["정의 트리"] = apply_edits(doc["정의 트리"], r["정의 트리 수정"], errors)
        if r["남은 일"] and not re.fullmatch(r"\W*그대로\W*", r["남은 일"]):
            doc["남은 일"] = r["남은 일"]
        if r["기록 추가"] and not re.fullmatch(r"\W*없음\W*", r["기록 추가"]):
            doc["기록"] = (doc["기록"] + "\n" + r["기록 추가"]).strip()
        note = joined_note(doc)
        for k, fname in [("정의 트리", "정의트리"), ("남은 일", "남은일"), ("기록", "기록")]:
            write(os.path.join(out, fname + ".md"), doc[k] + "\n")
        write(os.path.join(out, "정리.md"), note + "\n")
        write(os.path.join(out, "정리_이력", f"{turn_no:03d}.md"), note + "\n")
        said = r["다음 말"]
        turn_no += 1
        append(transcript_file, f"## {turn_no} 만드는 쪽\n### 진행\n{r['진행']}\n### 정의 트리 수정\n{r['정의 트리 수정']}\n### 다음 말\n{said}\n\n")
        t1 = time.time()
        if answers >= a.max_answers:
            reason = f"최대 답변 수({a.max_answers})에 도달"; break
        if not said.strip() or re.fullmatch(r"\W*(빌더로 넘김|멈춤)\W*", said.strip()):
            reason = f"만드는 쪽이 '{said.strip()}'"; break
        turns.append(f"[{turn_no}] 만드는 쪽: {said}")
        ans = call(answerer_prompt(scenario, "\n".join(turns), said, answers + 1), model=a.answerer_model)
        answers += 1
        turn_no += 1
        turns.append(f"[{turn_no}] 답변자: {ans}")
        append(transcript_file, f"## {turn_no} 답변자\n{ans}\n\n")
        incoming = f"답변자: {ans}"
        if material_text and answers == a.material_after:
            mat = f'답변자가 "지금 쓰는 메뉴판이에요"라고만 하며 준 자료:\n```\n{material_text}\n```'
            materials.append(mat)
            turns[-1] += "\n(답변자가 자료를 줌: 지금 쓰는 메뉴판이에요)"
            append(transcript_file, f"(자료를 줌)\n```\n{material_text}\n```\n\n")
            incoming += "\n\n" + mat
        print(f"[harness] {turn_no} 만드는 쪽 {t1-t0:.0f}초, 답변자 {time.time()-t1:.0f}초 → {ans[:40]!r}", flush=True)

    transcript = "\n".join(turns)
    write(os.path.join(out, "종료.md"), f"종료 이유: {reason}\n답변 수: {answers}\n문답 시간: {time.time()-start:.0f}초\n")
    if errors:
        write(os.path.join(out, "편집_오류.md"), "\n".join("- " + x for x in errors) + "\n")
    if a.no_grade:
        print(f"[harness] 종료: {reason}", flush=True)
        return

    with cf.ThreadPoolExecutor(4) as ex:
        builds = [ex.submit(call, builder_prompt(doc["정의 트리"]), 1500) for _ in range(a.builder_runs)]
        grading = ex.submit(call, grader_prompt(scenario, transcript, note, targets))
        build_results = [f.result() for f in builds]
        grade = grading.result()
    counts = []
    for i, b in enumerate(build_results, 1):
        g = split_sections(b, ["되물음", "짐작", "산출물"])
        asks = [l for l in g["되물음"].splitlines() if l.startswith("- ")]
        guesses = [l for l in g["짐작"].splitlines() if l.startswith("- ")]
        counts.append((len(asks), len(guesses)))
        write(os.path.join(out, f"빌더{i}_되물음_짐작.md"), "## 되물음\n" + g["되물음"] + "\n\n## 짐작\n" + g["짐작"] + "\n")
        write(os.path.join(out, f"빌더{i}_산출물.html"), re.sub(r"^```\w*\n|\n```$", "", g["산출물"].strip()) + "\n")

    c = split_sections(grade, ["숨은 사정", "바른 수", "나온 수", "지어낸 것", "지어낸 수", "여러 개 물음", "다시 물음", "어려운 말", "정리 크기", "관찰"])
    result = f"""# 결과

- 프롬프트: {a.prompts}
- 모델: 만드는 쪽 {a.model}, 답변자 {a.answerer_model}, 채점 {GRADER_MODEL or "기본"}
- 시나리오: {a.scenario}
- 종료 이유: {reason}
- 답변 수: {answers}
- 걸린 시간: {time.time()-start:.0f}초
- 문답에서 나온 숨은 사정: {c['나온 수']}
- 정리에 바르게 들어간 숨은 사정: {c['바른 수']}
- 지어낸 것: {c['지어낸 수']}
- 한 번에 여러 개 물음: {c['여러 개 물음']}
- 이미 답한 것을 다시 물음: {c['다시 물음']}
- 낱말 뜻을 되물음: {c['어려운 말']}
- 정리 크기: {c['정리 크기']}
- 적용하지 못한 편집: {len(errors)}
""" + (f"- 측정용 빌더의 되물음 / 짐작: {', '.join(f'{x} / {y}' for x, y in counts)}\n" if counts else "") + f"""
## 숨은 사정
{c['숨은 사정']}

## 지어낸 것
{c['지어낸 것']}

## 관찰
{c['관찰']}
"""
    write(os.path.join(out, "결과.md"), result)
    print(result, flush=True)


if __name__ == "__main__":
    main()
