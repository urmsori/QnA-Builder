"""캠페인 추이 그림을 v0/추이.html로 만든다. 값은 버전마다의 결과.md에서 옮겨 적은 8번(또는 4번) 평균이다."""
import json, os
VERS = ["0.36","0.37","0.38","0.39","0.40","0.41","0.42","0.43","0.44","0.45","0.46","0.47","0.48","0.49","0.50","0.51","0.52","0.53","0.55","0.56","0.57","0.58"]
DATA = {
 "빵집 예약": {"haiku": {"0.36":9.8,"0.37":14.0,"0.38":12.5,"0.39":13.4,"0.40":12.5,"0.41":13.0,"0.42":8.8,"0.43":10.8,"0.44":12.1,"0.45":13.2,"0.46":12.2,"0.47":15.0,"0.48":11.9,"0.49":13.0},
              "sonnet": {"0.45":20.0,"0.47":22.4,"0.50":20.8,"0.51":25.2,"0.52":24.4,"0.53":24.8,"0.55":23.8,"0.56":21.3,"0.57":24.8,"0.58":25.4}},
 "학원 보강": {"haiku": {"0.45":10.5,"0.46":11.6,"0.47":11.4,"0.48":11.9,"0.49":11.6},
              "sonnet": {"0.45":16.9,"0.47":20.6,"0.50":18.5,"0.51":22.6,"0.52":21.1,"0.53":24.2,"0.55":22.9,"0.56":22.1,"0.57":24.1,"0.58":25.8}},
}
NOTE = {"0.36":"새 설계 시작","0.37":"명사 갈래, 정의","0.39":"기준 노트","0.44":"고치는 길","0.46":"살필 자리 목록","0.47":"포화 기준, 넓은 것부터","0.48":"걸음마다 벗어남(버림)","0.49":"얽힌 사람, 일어나는 일","0.50":"어긋난 줄 묻기(버림)","0.51":"어긋난 줄 바로잡기","0.52":"새 포맷, 줄 수 줄임","0.53":"해 주지 않는 것, 줄 다듬기 (노트가 고친 v0.53.1은 16.7, 12.0으로 버림)","0.55":"고치는 길 뺌 (노트로 만든 v0.54.1은 14.1, 10.8, v0.55.1은 17.9, 19.6)","0.56":"포화를 일에만, 세 번 (버림. 만든 v0.56.1은 14.5, 16.1)","0.57":"정보마다 짜임 묻기 (만든 v0.57.1은 10.4, 9.2)","0.58":"묻는 쪽 역할 셋을 정리자 하나로 (만든 v0.58.1은 0, 0)"}
W, H, L, R, T, B = 560, 300, 40, 150, 24, 40
def x(i): return L + i * (W - L - R) / (len(VERS) - 1)
def y(v): return T + (30 - v) * (H - T - B) / 30
def panel(name, d):
    s = f'<figure><figcaption>{name}: 정리에 바르게 적힌 숨은 사정 (30가지 중)</figcaption><svg viewBox="0 0 {W} {H}" role="img" aria-label="{name} 추이">'
    for g in (0, 10, 20, 30):
        s += f'<line class="grid" x1="{L}" x2="{W-R}" y1="{y(g)}" y2="{y(g)}"/><text class="tick" x="{L-6}" y="{y(g)+4}" text-anchor="end">{g}</text>'
    for i, v in enumerate(VERS):
        if i % 2 == 0: s += f'<text class="tick" x="{x(i)}" y="{H-B+16}" text-anchor="middle">v{v}</text>'
    s += f'<line class="ref" x1="{L}" x2="{W-R}" y1="{y(30)}" y2="{y(30)}"/><text class="lab" x="{W-R+8}" y="{y(30)+4}">목표 30</text>'
    for key, label in (("haiku", "haiku 답변자"), ("sonnet", "sonnet 답변자")):
        pts = [(x(VERS.index(v)), y(val), v, val) for v, val in d[key].items()]
        s += f'<polyline class="ln {key}" points="{" ".join(f"{a:.1f},{b:.1f}" for a, b, _, _ in pts)}"/>'
        for a, b, v, val in pts:
            tip = f"v{v} · {label} · 바른 것 {val}" + (f" · {NOTE[v]}" if v in NOTE else "")
            s += f'<circle class="dot {key}" cx="{a:.1f}" cy="{b:.1f}" r="4"/><circle class="hit" cx="{a:.1f}" cy="{b:.1f}" r="12" data-tip="{tip}"/>'
        a, b, _, val = pts[-1]
        s += f'<text class="lab" x="{a+10:.1f}" y="{b+4:.1f}">{label} {val}</text>'
    return s + "</svg></figure>"
rows = "".join(f"<tr><td>v{v}</td>" + "".join(f"<td>{DATA[n][k].get(v, '')}</td>" for n in DATA for k in ("haiku", "sonnet")) + f"<td>{NOTE.get(v, '')}</td></tr>" for v in VERS)
html = f'''<!doctype html><html lang="ko"><meta charset="utf-8"><title>문답 빌더 v0 추이</title>
<style>
.viz-root{{color-scheme:light;--surface-1:#fff;--text-primary:#191919;--text-secondary:#666;--grid:#e8e8e8;--series-1:#257de0;--series-2:#f47230;
 background:var(--surface-1);color:var(--text-primary);font:14px/1.5 system-ui,sans-serif;max-width:1180px;margin:0 auto;padding:24px}}
@media (prefers-color-scheme:dark){{.viz-root{{color-scheme:dark;--surface-1:#191919;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333;--series-1:#338ced;--series-2:#e76624}}}}
body{{margin:0;background:#fff}}@media (prefers-color-scheme:dark){{body{{background:#191919}}}}
h1{{font-size:20px;margin:0 0 4px}}p{{color:var(--text-secondary);margin:0 0 16px}}
.panels{{display:grid;grid-template-columns:repeat(auto-fit,minmax(480px,1fr));gap:16px}}figure{{margin:0}}figcaption{{font-weight:600;margin-bottom:4px}}
svg{{width:100%;height:auto;overflow:visible}}.grid{{stroke:var(--grid);stroke-width:1}}.tick,.lab{{fill:var(--text-secondary);font-size:11px}}.lab{{fill:var(--text-primary);font-size:12px}}
.ref{{stroke:var(--text-secondary);stroke-width:1.5;stroke-dasharray:6 4}}.ln{{fill:none;stroke-width:2}}.ln.haiku,.dot.haiku{{stroke:var(--series-1)}}.ln.sonnet,.dot.sonnet{{stroke:var(--series-2)}}
.dot{{stroke:var(--surface-1)!important;stroke-width:2}}.dot.haiku{{fill:var(--series-1)}}.dot.sonnet{{fill:var(--series-2)}}.hit{{fill:transparent;cursor:pointer}}
#tip{{position:fixed;pointer-events:none;background:var(--text-primary);color:var(--surface-1);padding:4px 8px;border-radius:4px;font-size:12px;display:none}}
table{{border-collapse:collapse;margin-top:24px;font-size:13px}}th,td{{border-bottom:1px solid var(--grid);padding:4px 10px;text-align:right}}td:last-child,th:last-child,td:first-child,th:first-child{{text-align:left}}
</style><body><div class="viz-root"><h1>문답 빌더 v0 추이</h1>
<p>버전마다 답변 60개 문답을 8번(v0.44 앞은 4번) 돌린 평균이다. 답변자 AI를 haiku(추론 끔)에서 sonnet(추론 켬)으로 바꾼 뒤로 노트의 차이가 드러났다. haiku 답변자는 질문이 완벽해도 19쯤에서 막힌다.</p>
<div class="panels">{"".join(panel(n, d) for n, d in DATA.items())}</div>
<table><tr><th>버전</th><th>빵집 haiku</th><th>빵집 sonnet</th><th>학원 haiku</th><th>학원 sonnet</th><th>바꾼 것</th></tr>{rows}</table>
<div id="tip"></div></div>
<script>const t=document.getElementById("tip");document.querySelectorAll(".hit").forEach(c=>{{c.onmousemove=e=>{{t.textContent=c.dataset.tip;t.style.display="block";t.style.left=e.clientX+12+"px";t.style.top=e.clientY-28+"px"}};c.onmouseleave=()=>t.style.display="none"}})</script></body></html>'''
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "추이.html")
open(out, "w", encoding="utf-8").write(html); print(os.path.normpath(out))
