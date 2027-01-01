# still time per shot for sh(T(line, idx)) episode files
import re, json, sys
src = open(sys.argv[1]).read(); d = json.load(open(sys.argv[2]))
L = {}
for w in d['words']: L.setdefault(w['line'], []).append(w)
ats = [0.0] + [L[int(a)][int(b or 0)]['start'] for a, b in re.findall(r"^sh\(T\((\d+)(?:,\s*(\d+))?\)", src, re.M)]
ats.sort(); out = []
for i, a in enumerate(ats):
    nxt = ats[i + 1] if i + 1 < len(ats) else d['duration']
    out.append(round(min(a + 0.5, (a + nxt) / 2), 2))
print(','.join(map(str, out))); print(len(out), 'shots', file=sys.stderr)
