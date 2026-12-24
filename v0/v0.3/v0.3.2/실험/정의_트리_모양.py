import re,sys,glob,json,os
def load(p):
    defs=[]
    for l in open(p,encoding='utf-8'):
        m=re.match(r'^(#{1,6}) (.+)',l)
        if m: defs.append([len(m.group(1)),m.group(2).strip(),0,0])
        elif l.startswith('- ') and defs: defs[-1][2]+=1; defs[-1][3]+=len(re.sub(r'\[([^\]]+)\]\([^)]*\)',r'\1',l))-3
    return defs
for ver in sys.argv[1:]:
    print('==',ver)
    tot={}
    for p in sorted(glob.glob(ver+'/결과/혼자_정리/*/*/*/정의_트리.md')):
        d=load(p); n=len(d); k=p.split('/')[-4:-1]
        r=json.load(open(os.path.dirname(p)+'/결과.json'))
        lv={}
        for l,_,s,c in d: lv.setdefault(l,[]).append(s)
        h=n//2; f=sum(x[2] for x in d[:h])/max(h,1); b=sum(x[2] for x in d[h:])/max(n-h,1)
        one=sum(1 for x in d if x[2]<=1)
        # 형제 정의의 문장 수가 고르지 않은 정도: 같은 부모 아래 형제의 최대/최소
        print(' '.join(k).ljust(22), '바른',str(r['바른']).rjust(2), '정의',str(n).rjust(2), '| 레벨별 정의 수', ' '.join(f"{l}:{len(v)}" for l,v in sorted(lv.items())), '| 레벨별 정의당 문장', ' '.join(f"{l}:{sum(v)/len(v):.1f}" for l,v in sorted(lv.items())), f'| 앞 절반 {f:.1f} 뒤 절반 {b:.1f} | 문장 하나뿐 {one}')
        for l,v in lv.items(): tot.setdefault(l,[]).extend(v)
    print(' 전체 레벨별 정의당 문장', ' '.join(f"{l}:{sum(v)/len(v):.1f}({len(v)})" for l,v in sorted(tot.items())))
