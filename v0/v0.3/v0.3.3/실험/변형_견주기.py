import re,sys,glob,json,os,statistics as st
def load(p):
    d=[]
    for l in open(p,encoding='utf-8'):
        m=re.match(r'^(#{1,6}) (.+)',l)
        if m: d.append([len(m.group(1)),m.group(2).strip(),0])
        elif l.startswith('- ') and d: d[-1][2]+=1
    return d
print('변형'.ljust(10),'돌린 수 | 바른 | 지어낸 | 정의 | 문장 | 레벨2 | 레벨3 | 레벨4+ | 레벨3/레벨2 | 레벨2 최대/가운데 | 문장 하나뿐 | 뒤/앞 | 일찍 멈춤')
for name,ver in [a.split('=') for a in sys.argv[1:]]:
    for model in ['sonnet','opus','*']:
        R=[]; lv={}
        for p in sorted(glob.glob(f'{ver}/결과/혼자_정리/{model}/*/*/정의_트리.md')):
            rj=os.path.dirname(p)+'/결과.json'
            if not os.path.exists(rj): continue
            r=json.load(open(rj)); d=load(p); n=len(d)
            for l,_,s in d: lv.setdefault(min(l,4),[]).append(s)
            l2=[s for l,_,s in d if l==2]; h=n//2
            R.append(dict(c=int(r['바른']),f=int(r['지어낸']),n=n,s=sum(x[2] for x in d),spread=max(l2)/st.median(l2) if l2 else 0,one=sum(1 for x in d if x[2]<=1),
                bf=(sum(x[2] for x in d[h:])/max(n-h,1))/(sum(x[2] for x in d[:h])/max(h,1)),early=n<10))
        if not R: continue
        m=lambda k: st.mean(x[k] for x in R); a=lambda l: st.mean(lv[l]) if l in lv else 0
        print((name+' '+model).ljust(10), f"{len(R):>2} | {m('c'):.1f} | {m('f'):.1f} | {m('n'):.1f} | {m('s'):.1f} | {a(2):.1f} | {a(3):.1f} | {a(4):.1f} | {a(3)/a(2) if a(2) else 0:.2f} | {m('spread'):.2f} | {m('one'):.1f} | {m('bf'):.2f} | {sum(x['early'] for x in R)}")
