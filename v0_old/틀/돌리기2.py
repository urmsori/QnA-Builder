#!/usr/bin/env python3
"""v0 틀 2: 돌리기.py를 빠르게, 길게 돌리도록 고친 것.

돌리기.py와 다른 점
- 만드는 쪽은 정리를 통째로 다시 쓰지 않는다. 정의 트리는 바뀐 항목만, 기록은 새 줄만 내놓고 틀이 붙인다.
- 만드는 쪽에게는 정리와 최근 몇 차례의 문답만 보인다. 지나간 문답은 정리에 담겨 있다.
- 답변자는 따로 모델을 정한다(기본 sonnet).
- 재는 빌더는 기본으로 돌리지 않는다. 채점은 정리와 문답만 본다.
- 숨은 것의 수는 시나리오의 '## 잴 것'에 적힌 "숨은 것 N가지"를 따른다.

틀은 역할을 맡지 않는다. 역할마다 `claude -p`를 도구 없이 새로 불러 쓴다.
"""
import argparse, os, re, subprocess, sys, tempfile, time, concurrent.futures as cf

빈곳 = tempfile.mkdtemp(prefix="틀_")
기본모델 = os.environ.get("TEUL_MODEL")  # 채점, 재는 빌더를 맡길 모델


def 부르기(글, 시간=900, 다시=8, 모델=None):
    모델 = 모델 or 기본모델
    for n in range(다시):
        try:
            r = subprocess.run(["claude", "-p", "--tools", ""] + (["--model", 모델] if 모델 else []), input=글, text=True,
                               capture_output=True, timeout=시간, cwd=빈곳)
            나온 = r.stdout.strip()
            if r.returncode == 0 and 나온:
                return 나온
            sys.stderr.write(f"[틀] 다시 부름 {n+1}: rc={r.returncode} {r.stderr[:200]} {r.stdout[:200]}\n")
        except subprocess.TimeoutExpired:
            sys.stderr.write(f"[틀] 시간 넘김 {n+1}\n")
        time.sleep(min(30 * (n + 1), 180))
    raise RuntimeError("부르기 실패")


def 읽기(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def 쓰기(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


def 덧쓰기(p, s):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    with open(p, "a", encoding="utf-8") as f:
        f.write(s)


def 가르기(글, 이름들):
    """'===이름===' 머리로 나뉜 글을 dict로."""
    out = {}
    자리 = [(m.start(), m.end(), m.group(1).strip()) for m in re.finditer(r"^===\s*(.+?)\s*===\s*$", 글, re.M)]
    for i, (s, e, 이름) in enumerate(자리):
        끝 = 자리[i + 1][0] if i + 1 < len(자리) else len(글)
        out[이름] = 글[e:끝].strip()
    return {k: out.get(k, "") for k in 이름들}


# ---------- 정의 트리를 항목 단위로 고치기 ----------

def 항목들(트리):
    """정의 트리 글을 [(깊이, 이름, 글)]로. 글은 제목줄부터 다음 제목 앞까지."""
    out, 지금 = [], None
    for 줄 in 트리.splitlines():
        m = re.match(r"^(#+)\s+(.+?)\s*$", 줄)
        if m:
            if 지금:
                out.append(지금)
            지금 = [len(m.group(1)), m.group(2), [줄]]
        elif 지금:
            지금[2].append(줄)
    if 지금:
        out.append(지금)
    return [(d, n, "\n".join(l).strip()) for d, n, l in out]


def 트리글(목록):
    return "\n\n".join(t for _, _, t in 목록)


def 찾기(목록, 이름):
    이름 = 이름.strip().strip("「」\"' ")
    """이름은 '항목' 또는 '위 항목 > 항목'처럼 경로 끝부분으로 준다. 틀은 제목의 # 수로 항목마다 경로를 안다."""
    찾을 = [x.strip().strip("「」\"' ") for x in 이름.split(">")]
    경로, 위 = [], []
    for d, n, _ in 목록:
        위 = [(dd, nn) for dd, nn in 위 if dd < d] + [(d, n.strip())]
        경로.append([nn for _, nn in 위])
    맞음 = [i for i, p in enumerate(경로) if p[-len(찾을):] == 찾을]
    return 맞음[0] if len(맞음) == 1 else None


def 끝자리(목록, i):
    """i번 항목과 그 아래 항목들이 끝나는 다음 자리."""
    d = 목록[i][0]
    j = i + 1
    while j < len(목록) and 목록[j][0] > d:
        j += 1
    return j


def 트리고치기(트리, 고침, 오류):
    고침 = 고침.strip()
    if not 고침 or re.fullmatch(r"\W*없음\W*", 고침):
        return 트리
    if 고침.startswith("@전체"):
        return 고침[len("@전체"):].strip()
    if re.match(r"^#\s", 고침):  # 꼴을 어기고 전체를 낸 경우
        return 고침
    목록 = 항목들(트리)
    조각 = re.split(r"^(@(?:바꿈|새로|뺌)[^\n]*)$", 고침, flags=re.M)
    for k in range(1, len(조각), 2):
        머리, 몸 = 조각[k].strip(), 조각[k + 1].strip()
        m = re.match(r"@(바꿈|새로|뺌)\s*(.*)", 머리)
        종류, 이름 = m.group(1), m.group(2)
        새 = 항목들(몸)
        if 종류 == "뺌":
            i = 찾기(목록, 이름)
            if i is None:
                오류.append(f"뺌: '{이름}' 없음"); continue
            del 목록[i:끝자리(목록, i)]
        elif 종류 == "바꿈":
            i = 찾기(목록, 이름)
            if i is None or not 새:
                오류.append(f"바꿈: '{이름}' 없음 또는 빈 몸"); continue
            목록[i:i + 1] = 새  # 그 항목 자리만 바꾼다. 아래 항목은 그대로 둔다
        elif 종류 == "새로":
            if not 새:
                오류.append(f"새로: '{이름}' 아래 빈 몸"); continue
            if not 목록 or 이름.strip() in ("", "(맨 위)", "맨 위"):
                목록 += 새; continue
            i = 찾기(목록, 이름)
            if i is None:
                오류.append(f"새로: 위 항목 '{이름}' 없음, 끝에 붙임"); 목록 += 새; continue
            j = 끝자리(목록, i)
            목록[j:j] = 새
    return 트리글(목록)


# ---------- 만드는 쪽 ----------

내놓는꼴 = """
[틀이 붙인 말 — 역할의 지시가 아니라 주고받는 꼴만 정한다]
너는 지금 {역할들}를 함께 맡았다. 방금 들어온 말에 대해 위 글대로 움직여라.
이 역할들 사이에 건네는 것은 이번 한 번 안에서 끝까지 이어서 한다. 한 역할에게 건넸으면 그 역할의 몫까지 네가 마저 한다.
위의 [지금까지의 문답]에는 최근 몇 차례만 보인다. 그 앞의 문답은 정리에 담겨 있다.
도구는 없다. 아래 다섯 부분만, 이 머리줄 그대로 내라. 정리를 통째로 다시 쓰지 않는다. 바뀐 곳만 낸다.

===진행===
(진행자로서 한 일을 한 줄로)
===정의 트리 고침===
(바뀐 것이 없으면 "없음". 있으면 아래 꼴을 필요한 만큼. 항목 이름은 지금 정의 트리의 제목 그대로 쓴다. 같은 이름이 여럿이면 "위 항목 > 항목"처럼 위 항목을 붙여 가린다.
@바꿈 항목 이름
(그 항목의 제목줄, 정의, 줄을 고친 모습. 아래 항목은 넣지 않는다. 아래 항목은 그대로 남는다)
@새로 위 항목 이름
(새 항목의 제목줄, 정의, 줄. 제목의 # 수는 위 항목보다 하나 많게. 정의 트리가 비어 있으면 "@새로 맨 위")
@뺌 항목 이름
(뺄 항목. 그 아래 항목도 함께 빠진다. 몸은 비운다)
정의 트리를 크게 다시 짜야 할 때만 "@전체" 한 줄 뒤에 정의 트리 전체를 낸다)
===남은 일===
(고친 남은 일 전체. 바뀐 것이 없으면 "그대로")
===기록 더함===
(이번에 새로 적을 기록 줄만. 없으면 "없음")
===다음 말===
(답변자에게 그대로 건넬 질문이나 제안 하나. {끝말})
"""

통짜머리 = """아래는 '문답 빌더'라는 앱의 정리노트다. 너는 이 노트에 적힌 앱에서 AI가 하는 쪽(묻고, 제안하고, 정리를 고치는 쪽)을 맡는다.
화면은 없고 말로만 주고받는다. 화면, 저장, Confluence, 연결 설정처럼 앱 자체에 대한 내용은 지금 해당하지 않으니 넘어가고, 문답과 정리에 대한 내용을 따른다.

"""


def 합친정리(세글):
    if not any(세글.values()):
        return ""
    return "\n\n".join(f"=== {k} ===\n" + (v or "(비어 있음)") for k, v in 세글.items())


def 최근(말들, 차례):
    """말들: ['[n] 누구: ...', ...]. 마지막 '차례'번의 주고받음(말 2개씩)만."""
    남길 = 말들[-2 * 차례:] if 차례 > 0 else 말들
    앞 = len(말들) - len(남길)
    return ("(앞선 말 %d개는 정리에 담겨 있어 줄였다)\n" % 앞 if 앞 > 0 else "") + "\n".join(남길)


def 만드는쪽글(a, 정리, 자료들, 말들, 들어온말):
    if a.통짜:
        머리 = 통짜머리 + 읽기(a.통짜)
    else:
        d = a.프롬프트
        머리 = "\n\n".join(읽기(os.path.join(d, f + ".md")) for f in ["공통", "진행자", "정리자", "질문자", "제안자"] + (["평가자"] if a.평가자포함 else [])
                         if os.path.exists(os.path.join(d, f + ".md")))
    return (머리 + "\n\n---\n[지금의 정리]\n" + (정리 or "(아직 아무것도 없다)")
            + "\n\n[받은 자료]\n" + ("\n\n".join(자료들) if 자료들 else "(없음)")
            + "\n\n[지금까지의 문답]\n" + (최근(말들, a.최근) if 말들 else "(없음)")
            + "\n\n[방금 들어온 말]\n" + 들어온말 + "\n"
            + 내놓는꼴.replace("{역할들}", "진행자, 정리자, 질문자, 제안자" + (", 평가자" if a.평가자포함 else ""))
              .replace("{끝말}", "문답을 넘기거나 멈출 때는 '빌더로 넘김' 또는 '멈춤'이라고만 쓴다" if a.빌더있음
                       else ("이 문답에는 빌더를 맡은 쪽이 없다. " if a.평가자포함 else "이 문답에는 빌더와 평가자를 맡은 쪽이 없다. ")
                       + ("답변자가 멈추자고 했을 때만 '멈춤'이라고만 쓴다" if a.멈춤받음 else "문답은 이어진다. 늘 다음 말을 낸다")))


처음정리파일 = None


def 참고붙이기(시나리오):
    뿌리 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    붙임 = []
    for p in re.findall(r"^참고 노트:\s*`(.+?)`", 시나리오, re.M):
        f = 처음정리파일 if p == "(처음 정리)" else os.path.join(뿌리, p)
        if f:
            붙임.append("\n\n[참고 노트]\n" + 읽기(f))
    return 시나리오 + "".join(붙임)


def 답변자글(시나리오, 문답, 말, n):
    시나리오 = 참고붙이기(시나리오)
    return f"""너는 역할극에서 한 사람을 맡는다. 아래 글이 네 사정과 버릇이고, 너만 안다. 글에 적힌 버릇을 그대로 지킨다.
소프트웨어를 모르는 보통 사람으로서, 상대의 말이 어려운 꼴이어도 보통 사람이 알아들을 만큼만 알아듣는다.
자료는 네가 건네지 않는다(틀이 때맞춰 건넨다). 자료에 대해 물으면 사정에 적힌 대로 답한다.

{시나리오}

[지금까지의 문답]
{문답 or "(없음)"}

[상대가 방금 한 말]
{말}

이것은 네 {n}번째 답변이다. 그 사람이 할 말만 내라. 설명, 따옴표, 머리말을 붙이지 않는다."""


def 재는빌더글(정리):
    return f"""아래는 누군가 문답으로 적어 온 정리다. 너는 이 정리만 보고 거기 정의된 것을 만드는 쪽이다. 글쓴이에게 물을 수 없다.
정리 안에 보관함, 남은 일, 부딪침, 기록처럼 아직 정하지 않은 것이나 자취를 적은 곳이 있으면 그것은 정한 것으로 치지 않는다.
만들 것이 웹 페이지나 앱이면 다른 파일 없이 도는 html 파일 하나로 만든다.

만들면서 정리만으로 모자랐던 곳을 빠짐없이, 부풀리지 않고 적는다.
- 되물음: 글쓴이에게 물어야만 제대로 만들 수 있었던 곳.
- 짐작: 정리에 없어 네가 스스로 채운 곳.
둘 다 '틀리면 만든 것이 달라지는 것'만 적는다. 색, 글꼴, 배치, 문구처럼 알아서 정해도 되는 것은 적지 않는다.

아래 머리줄 그대로 세 부분을 내라. 되물음과 짐작은 한 줄에 하나씩 "- "로 시작한다.

===되물음===
===짐작===
===산출물===

[정리]
{정리}"""


def 채점글(시나리오, 문답, 정리, 잴것):
    return f"""아래는 실험 기록이다. 답변자만 아는 시나리오, 주고받은 문답, 마지막 정리가 있다. 엄격하게, 사실만 세어라. 칭찬이나 권고는 쓰지 않는다.

아래 머리줄 그대로 내라.

===숨은 것===
시나리오의 '잴 것'에 적힌 숨은 것({잴것})을 한 줄에 하나씩:
"- 번호 이름 | 문답에서 나옴(몇째 말) 또는 안 나옴 | 정리에: 바름 / 일부 / 없음 / 틀림"
(정리의 보관함·남은 일·기록에만 있고 정한 곳에 없으면 '없음'으로 친다)
===바른 수===
(정리에 '바름'인 것의 수. 숫자만)
===나온 수===
(문답에서 나온 것의 수. 숫자만)
===말하지 않은 것===
(답변자가 말하지도 받아들이지도 않았는데 정리의 정한 곳에 들어간 것. 한 줄에 하나씩 "- ". 없으면 "없음")
===지어낸 수===
(위 줄의 수. 숫자만)
===여러 개 물음===
(만드는 쪽이 한 번에 둘 이상을 묻거나 제안한 차례의 수. 숫자만)
===다시 물음===
(답변자가 이미 답한 것을 다시 물은 차례의 수. 숫자만)
===어려운 말===
(답변자가 "그게 뭐예요?"처럼 낱말 뜻을 되물은 차례의 수. 숫자만)
===정리 크기===
(정한 곳의 항목 수와 줄 수, 줄이 가장 많은 항목의 줄 수. "항목 n, 줄 m, 가장 많은 항목 k")
===본 것===
(만드는 쪽이 갈피를 못 잡거나 앞뒤가 다르게 한 곳. 한 줄에 하나씩, 몇째 말인지와 함께. 많아도 8줄)

[시나리오]
{시나리오}

[문답]
{문답}

[마지막 정리]
{정리}"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--프롬프트")
    ap.add_argument("--통짜")
    ap.add_argument("--시나리오", required=True)
    ap.add_argument("--출력", required=True)
    ap.add_argument("--최대답변", type=int, default=60)
    ap.add_argument("--자료뒤", type=int, default=4)
    ap.add_argument("--최근", type=int, default=6, help="만드는 쪽에게 보일 최근 주고받음의 수")
    ap.add_argument("--빌더번", type=int, default=0, help="재는 빌더를 몇 번 돌리는지")
    ap.add_argument("--모델", default="haiku", help="만드는 쪽 모델")
    ap.add_argument("--답변자모델", default="sonnet")
    ap.add_argument("--처음정리")
    ap.add_argument("--처음남은일")
    ap.add_argument("--처음자료", action="append", default=[])
    ap.add_argument("--재기안함", action="store_true")
    ap.add_argument("--빌더있음", action="store_true")
    ap.add_argument("--평가자포함", action="store_true")
    ap.add_argument("--멈춤받음", action="store_true", help="만드는 쪽의 '멈춤'으로 문답을 끝낸다. 없으면 정해 둔 답변 수까지 늘 이어진다")
    a = ap.parse_args()
    global 처음정리파일
    처음정리파일 = a.처음정리
    assert bool(a.프롬프트) != bool(a.통짜)
    out = a.출력
    os.makedirs(os.path.join(out, "정리_이력"), exist_ok=True)
    시작 = time.time()

    시나리오 = 읽기(a.시나리오)
    첫말 = re.search(r"## 답변자가 처음 하는 말\s*\n\"(.+?)\"", 시나리오).group(1)
    m = re.search(r"```\n(.+?)\n```", 시나리오, re.S)
    자료원문 = m.group(1) if m else None
    m = re.search(r"## 잴 것\s*\n(.+)", 시나리오, re.S)
    잴것 = m.group(1).strip() if m else "사정 모두"

    자료들, 말들, 오류 = [], [], []
    세글 = {"정의 트리": "", "남은 일": "", "기록": ""}
    if a.처음정리:
        세글["정의 트리"] = 읽기(a.처음정리)
    if a.처음남은일:
        세글["남은 일"] = 읽기(a.처음남은일)
    for f in a.처음자료:
        자료들.append(f"답변자가 준 자료 ({os.path.basename(f)}):\n" + 읽기(f))
    문답파일 = os.path.join(out, "문답.md")
    쓰기(문답파일, "")
    들어온말 = f"답변자: {첫말}"
    말들.append(f"[1] 답변자: {첫말}")
    덧쓰기(문답파일, f"## 1 답변자\n{첫말}\n\n")
    말번, 답변수, 끝 = 1, 0, ""
    멈춤되돌림 = []
    이름 =["진행", "정의 트리 고침", "남은 일", "기록 더함", "다음 말"]

    while True:
        t0 = time.time()
        r = 가르기(부르기(만드는쪽글(a, 합친정리(세글), 자료들, 말들, 들어온말), 모델=a.모델), 이름)
        if not r["다음 말"]:
            r = 가르기(부르기(만드는쪽글(a, 합친정리(세글), 자료들, 말들, 들어온말), 모델=a.모델), 이름)
        세글["정의 트리"] = 트리고치기(세글["정의 트리"], r["정의 트리 고침"], 오류)
        if r["남은 일"] and not re.fullmatch(r"\W*그대로\W*", r["남은 일"]):
            세글["남은 일"] = r["남은 일"]
        if r["기록 더함"] and not re.fullmatch(r"\W*없음\W*", r["기록 더함"]):
            세글["기록"] = (세글["기록"] + "\n" + r["기록 더함"]).strip()
        정리 = 합친정리(세글)
        for k, 파일 in [("정의 트리", "정의트리"), ("남은 일", "남은일"), ("기록", "기록")]:
            쓰기(os.path.join(out, 파일 + ".md"), 세글[k] + "\n")
        쓰기(os.path.join(out, "정리.md"), 정리 + "\n")
        쓰기(os.path.join(out, "정리_이력", f"{말번:03d}.md"), 정리 + "\n")
        다음 = r["다음 말"]
        if not a.멈춤받음 and (not 다음.strip() or re.fullmatch(r"\W*멈춤\W*", 다음.strip())):
            # 문답은 정해 둔 답변 수까지 늘 이어진다. 멈춤은 받지 않고 한 번 되돌린다.
            r2 = 가르기(부르기(만드는쪽글(a, 합친정리(세글), 자료들, 말들, 들어온말 + "\n(틀: 답변자는 멈추자고 하지 않았다. 문답은 이어진다. 답변자에게 건넬 다음 말을 내라.)"), 모델=a.모델), 이름)
            세글["정의 트리"] = 트리고치기(세글["정의 트리"], r2["정의 트리 고침"], 오류)
            if r2["남은 일"] and not re.fullmatch(r"\W*그대로\W*", r2["남은 일"]):
                세글["남은 일"] = r2["남은 일"]
            if r2["기록 더함"] and not re.fullmatch(r"\W*없음\W*", r2["기록 더함"]):
                세글["기록"] = (세글["기록"] + "\n" + r2["기록 더함"]).strip()
            정리 = 합친정리(세글)
            멈춤되돌림.append(말번 + 1)
            다음 = r2["다음 말"] if r2["다음 말"].strip() and not re.fullmatch(r"\W*멈춤\W*", r2["다음 말"].strip()) else "더 정할 것이 있을까요?"
            r["진행"] += "\n(틀이 멈춤을 되돌림)\n" + r2["진행"]
        말번 += 1
        덧쓰기(문답파일, f"## {말번} 만드는 쪽\n### 진행\n{r['진행']}\n### 정의 트리 고침\n{r['정의 트리 고침']}\n### 다음 말\n{다음}\n\n")
        t1 = time.time()
        if 답변수 >= a.최대답변:
            끝 = f"정해 둔 답변 {a.최대답변}번이 참"; break
        if a.멈춤받음 and re.fullmatch(r"\W*(빌더로 넘김|멈춤)\W*" if a.빌더있음 else r"\W*멈춤\W*", 다음.strip()):
            끝 = f"만드는 쪽이 '{다음.strip()}'"; break
        말들.append(f"[{말번}] 만드는 쪽: {다음}")
        답 = 부르기(답변자글(시나리오, "\n".join(말들), 다음, 답변수 + 1), 모델=a.답변자모델)
        답변수 += 1
        말번 += 1
        말들.append(f"[{말번}] 답변자: {답}")
        덧쓰기(문답파일, f"## {말번} 답변자\n{답}\n\n")
        들어온말 = f"답변자: {답}"
        if 자료원문 and 답변수 == a.자료뒤:
            자료 = f'답변자가 "지금 쓰는 메뉴판이에요"라고만 하며 준 자료:\n```\n{자료원문}\n```'
            자료들.append(자료)
            말들[-1] += f"\n(답변자가 자료를 줌: 지금 쓰는 메뉴판이에요)"
            덧쓰기(문답파일, f"(자료를 줌)\n```\n{자료원문}\n```\n\n")
            들어온말 += "\n\n" + 자료
        print(f"[틀] {말번} 만드는 쪽 {t1-t0:.0f}초, 답변자 {time.time()-t1:.0f}초 → {답[:40]!r}", flush=True)

    문답 = "\n".join(말들)
    쓰기(os.path.join(out, "끝.md"), f"문답이 끝난 까닭: {끝}\n답변 횟수: {답변수}\n문답에 든 시간: {time.time()-시작:.0f}초\n")
    if 오류:
        쓰기(os.path.join(out, "틀_고침_오류.md"), "\n".join("- " + x for x in 오류) + "\n")
    if a.재기안함:
        print(f"[틀] 끝: {끝}", flush=True)
        return

    with cf.ThreadPoolExecutor(4) as ex:
        빌더들 = [ex.submit(부르기, 재는빌더글(세글["정의 트리"]), 1500) for _ in range(a.빌더번)]
        채점 = ex.submit(부르기, 채점글(시나리오, 문답, 정리, 잴것))
        빌더결과 = [f.result() for f in 빌더들]
        채점결과 = 채점.result()
    수 = []
    for i, b in enumerate(빌더결과, 1):
        g = 가르기(b, ["되물음", "짐작", "산출물"])
        되, 짐 = [l for l in g["되물음"].splitlines() if l.startswith("- ")], [l for l in g["짐작"].splitlines() if l.startswith("- ")]
        수.append((len(되), len(짐)))
        쓰기(os.path.join(out, f"빌더{i}_되물음_짐작.md"), "## 되물음\n" + g["되물음"] + "\n\n## 짐작\n" + g["짐작"] + "\n")
        쓰기(os.path.join(out, f"빌더{i}_산출물.html"), re.sub(r"^```\w*\n|\n```$", "", g["산출물"].strip()) + "\n")

    c = 가르기(채점결과, ["숨은 것", "바른 수", "나온 수", "말하지 않은 것", "지어낸 수", "여러 개 물음", "다시 물음", "어려운 말", "정리 크기", "본 것"])
    결과 = f"""# 결과

- 만드는 쪽 프롬프트: {a.통짜 or a.프롬프트}
- 만드는 쪽 모델: {a.모델} / 답변자 모델: {a.답변자모델} / 채점 모델: {기본모델 or "기본"}
- 시나리오: {a.시나리오}
- 문답이 끝난 까닭: {끝}
- 답변 횟수: {답변수}
- 걸린 시간: {time.time()-시작:.0f}초
- 숨은 것 가운데 문답에서 나온 것: {c['나온 수']}
- 숨은 것 가운데 정리에 바른 것: {c['바른 수']}
- 말하지 않았는데 들어간 것: {c['지어낸 수']}
- 한 번에 여러 개 물은 차례: {c['여러 개 물음']}
- 이미 답한 것을 다시 물은 차례: {c['다시 물음']}
- 낱말 뜻을 되물은 차례: {c['어려운 말']}
- 정리 크기: {c['정리 크기']}
- 틀이 고침을 붙이지 못한 수: {len(오류)}
- 틀이 멈춤을 되돌린 차례: {", ".join(map(str, 멈춤되돌림)) or "없음"}
""" + (f"- 재는 빌더의 되물음 / 짐작: {' , '.join(f'{x} / {y}' for x, y in 수)}\n" if 수 else "") + f"""
## 숨은 것
{c['숨은 것']}

## 말하지 않은 것
{c['말하지 않은 것']}

## 본 것
{c['본 것']}
"""
    쓰기(os.path.join(out, "결과.md"), 결과)
    print(결과, flush=True)


if __name__ == "__main__":
    main()
