# still time per shot for episodes anchored with sh(T(line, idx) [+-x], ...) or sh(0, ...)
import re, json, sys
src = open(sys.argv[1]).read(); d = json.load(open(sys.argv[2]))
WL = {}
for w in d['words']: WL.setdefault(w['line'], []).append(w)
ats = []
for m in re.finditer(r"^sh\((0|T\((\d+)(?:,\s*(\d+))?\)\s*([+-]\s*[\d.]+)?)\s*,", src, re.M):
    if m.group(1) == '0': ats.append(0.0); continue
    t = WL[int(m.group(2))][int(m.group(3) or 0)]['start'] + (float(m.group(4).replace(' ', '')) if m.group(4) else 0)
    ats.append(t)
ats.sort(); out = []
for i, a in enumerate(ats):
    nxt = ats[i + 1] if i + 1 < len(ats) else d['duration']
    out.append(round(min(a + 0.45, (a + nxt) / 2), 2))
print(','.join(map(str, out))); print(len(out), 'shots', file=sys.stderr)
