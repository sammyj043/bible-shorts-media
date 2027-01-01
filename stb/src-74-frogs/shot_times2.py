# still times for sh(T(l, i)) / sh(L(l)) shot lists
import re, json, sys
src = open(sys.argv[1]).read(); d = json.load(open(sys.argv[2])); off = float(sys.argv[3]) if len(sys.argv) > 3 else 0.45
def T(l, i): return [w for w in d['words'] if w['line'] == l][i]['start']
ats = [0.0]
for m in re.finditer(r"^sh\((T\((\d+), (\d+)\)|L\((\d+)\))", src, re.M):
    ats.append(T(int(m.group(2)), int(m.group(3))) if m.group(2) else d['lines'][int(m.group(4))]['start'])
ats = sorted(set(ats)); out = []
for i, a in enumerate(ats):
    nxt = ats[i + 1] if i + 1 < len(ats) else d['duration']
    out.append(round(min(a + off, (a + nxt) / 2), 2))
print(','.join(map(str, out))); print(len(out), 'shots', file=sys.stderr)
