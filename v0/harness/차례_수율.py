"""차례 종류마다 답변 수와 거기서 처음 나온 숨은 사정 수를 센다. 쓰기: python3 차례_수율.py 묶음폴더..."""
import re, glob, sys, collections
KIND = [("확인할 자료", "자료 확인"), ("고칠 곳", "고칠 안"), ("물을 곳: 없음", "있었던 일"), ("물을 곳", "빈 곳 묻기"), ("되읽을 쪽", "되읽기"), ("제안할 곳", "제안")]
for batch in sys.argv[1:]:
    n, got, runs = collections.Counter(), collections.Counter(), 0
    seg_n, seg_got = collections.Counter(), collections.Counter()
    for d in glob.glob(batch + "/[0-9]*"):
        try: log, res = open(d + "/문답.md", encoding="utf-8").read(), open(d + "/결과.md", encoding="utf-8").read()
        except OSError: continue
        runs += 1
        kind, of, order = "첫 말", {}, []
        for line in log.splitlines():
            m = re.match(r"### 프로그램: (.*)", line)
            if m: kind = next((k for p, k in KIND if m.group(1).startswith(p)), "그 밖")
            m = re.match(r"## (\d+) 답변자", line)
            if m: of[int(m.group(1))] = kind; order.append(int(m.group(1))); n[kind] += 1; seg_n[(len(order) - 1) // 20] += 1
        for m in re.finditer(r"문답에서 나옴\((\d+)", res):
            t = int(m.group(1)); t = t if t in of else t + 1
            if t in of: got[of[t]] += 1; seg_got[order.index(t) // 20] += 1
    print(batch, f"({runs}번, 한 번 평균)")
    for k in sorted(n, key=lambda k: -n[k]):
        print(f"  {k}: 답변 {n[k]/runs:.1f}, 새 사정 {got[k]/runs:.1f}, 답변당 {got[k]/max(n[k],1):.2f}")
    print("  답변 20개씩:", ", ".join(f"{got_/runs:.1f}" for got_ in (seg_got[i] for i in sorted(seg_n))))
