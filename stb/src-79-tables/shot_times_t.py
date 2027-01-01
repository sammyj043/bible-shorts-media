import json,re,sys
src=open(sys.argv[1]).read(); w=json.load(open(sys.argv[2]))
L={}
for x in w['words']: L.setdefault(x['line'],[]).append(x['start'])
ts=[0.0]
for m in re.finditer(r"^sh\(T\((\d+), (\d+)\)", src, re.M): ts.append(L[int(m.group(1))][int(m.group(2))])
for m in re.finditer(r"^sh\(T\((\d+)\)", src, re.M): ts.append(L[int(m.group(1))][0])
ts=sorted(set(ts)); end=w['duration']+0.3
mid=[round(min(a+0.55,(a+b)/2),2) for a,b in zip(ts,ts[1:]+[end])]
print(len(ts)); print(','.join(map(str,mid)))
