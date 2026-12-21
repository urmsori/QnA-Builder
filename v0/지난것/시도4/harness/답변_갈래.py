import re,sys,subprocess,json,os
run=sys.argv[1]; out=sys.argv[2]
scen=open('v0/시나리오/빵집_예약.md').read()
t=open(run+'/문답.md').read()
chunks=re.split(r"^(?=## \d+ |### 프로그램: )",t,flags=re.M)
pairs=[];prev=None;kind=None
for c in chunks:
    m=re.match(r"### 프로그램: (\S+?)에게 \((.*?)[:)]",c)
    if m: kind=m.group(2); continue
    m=re.match(r"## (\d+) (\S+)\n(.*)",c,re.S)
    if not m: continue
    n,role,body=m.groups()
    if role=="답변자" and prev: pairs.append((n,prev[0],kind if prev[0]!="?" else "",prev[1].strip()[:700],body.strip()[:700]))
    if role in("질문자","제안자"): prev=(role,re.sub(r"===.*?===\n","",body))
    elif role=="답변자": prev=None
txt="\n\n".join(f"[{n}] ({r}, {k})\n물음: {q}\n답변: {a}" for n,r,k,q,a in pairs)
prompt=f"""아래는 답변자의 숨은 사정 목록(시나리오)과, 문답에서 나온 물음과 답변의 쌍이다. 답변마다 한 줄로 갈래를 붙여라.

갈래:
- 새 사정: 이 답변에서 숨은 사정(1~30번)이 문답에서 처음 나옴. 번호를 적는다. 한 답변에 여럿이면 모두.
- 반복: 숨은 사정을 말하지만 앞선 답변에서 이미 나온 것뿐임. 번호를 적는다.
- 그 자리에서 정함: 숨은 사정에 없는 것을 답변자가 스스로 정해 말함(제안을 받아들인 것 포함).
- 맡김: "알아서 해 주세요"처럼 맡김.
- 되묻기: 무엇인지 되묻거나 보기를 달라고 함.
- 확인: 읽어 준 것이 맞다고만 함.
한 답변에 새 사정이 하나라도 있으면 "새 사정"으로 붙인다. 그다음은 반복, 그 자리에서 정함, 확인, 되묻기, 맡김 차례로 앞선 것을 붙인다.

출력은 JSON 배열 하나뿐. 원소는 {{"n": 답변 번호, "갈래": "...", "사정": [번호들]}}.

===시나리오===
{scen}

===문답===
{txt}
"""
r=subprocess.run(["claude","-p","--tools","","--strict-mcp-config","--model","sonnet"],input=prompt,capture_output=True,text=True,timeout=1200)
m=re.search(r"\[.*\]",r.stdout,re.S)
data=json.loads(m.group(0))
meta={n:(r_,k) for n,r_,k,_,_ in pairs}
for d in data:
    d["역할"],d["건넴"]=meta.get(str(d["n"]),("?","?"))
json.dump(data,open(out,"w"),ensure_ascii=False)
print(run,len(pairs),len(data))
