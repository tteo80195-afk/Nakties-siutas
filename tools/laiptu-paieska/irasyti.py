#!/usr/bin/env python3
# įrašo paieškos sprendimus į šablonų fix.stairs / fix.ops; po to BŪTINA --tikrinti: mansardose programa duris po šlaitu pati paslenka (62 → 82, 112), tada „set“ vieta – dar nepaslinkta (62)
import json,re,sys
root=sys.argv[1];files=sys.argv[2:]
res={}
for f in files:
    for l in open(f):
        r=json.loads(l)
        if r.get('ok') and not r.get('same') and (r.get('st') or r.get('mv') or r.get('ops')):res[r['id']]=r
done=set()
for nm in('gen','inf'):
    fn=f'{root}/app/js/p-sablonai-{nm}.js';L=open(fn).read().split('\n')
    for i,l in enumerate(L):
        m=re.match(r'\s*\{"id":"([^"]+)"',l)
        if not m or m[1] not in res:continue
        r=res[m[1]];tail=',' if l.rstrip().endswith(',') else '';d=json.loads(l.rstrip().rstrip(','));fx=d.setdefault('fix',{})
        st=fx.get('stairs',[])
        for li,x,y,cat,c in r.get('st',[]):
            c=dict(c)
            if not c.get('w'):c.pop('w',None)
            if c.get('cat')==cat:c.pop('cat')
            prev=[q for q in st if q[0]==li and q[4].get('x',q[1])==x and q[4].get('y',q[2])==y and q[4].get('cat',q[3])==cat]
            if prev:
                o=dict(prev[0][4]);w=o.pop('w',None);o.update(c);prev[0][4]=o
            else:st.append([li,x,y,cat,c])
        if st:
            old=fx.pop('stairs',None);ops=fx.pop('ops',None);fx['stairs']=st
            if ops is not None:fx['ops']=ops
        for li,x,y,c in r.get('mv',[]):
            ops=fx.setdefault('ops',[])
            a=[q for q in ops if q[0]=='add' and q[1].get('level')==li and q[1].get('x')==x and q[1].get('y')==y and q[1].get('kind')=='door']
            if a:a[0][1].update(c)
            else:ops.append(['set',li,x,y,c])
        for q in r.get('ops',[]):fx.setdefault('ops',[]).append(q)
        L[i]='  '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+tail;done.add(m[1])
    open(fn,'w').write('\n'.join(L))
print('įrašyta',len(done),'nerasta',sorted(set(res)-done))
