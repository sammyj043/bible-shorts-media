# prints a still time (shot start + 0.45 s, capped before the next shot) for every sh(W('..')) in an episode file
import re, json, sys
src = open(sys.argv[1]).read(); d = json.load(open(sys.argv[2]))
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
def W(a):
    m = re.match(r"^(\d+)(?::([^#>+\-]+)(?:#(\d+))?)?(>)?([+-]\d*\.?\d+)?$", a); li = int(m.group(1))
    if not m.group(2): t = d['lines'][li]['end' if m.group(4) else 'start']
    else:
        c = [w for w in d['words'] if w['line'] == li and norm(w['w']).startswith(norm(m.group(2)))][int(m.group(3) or 1) - 1]
        t = c['end' if m.group(4) else 'start']
    return t + float(m.group(5) or 0)
ats = [0.0] + [W(a) for a in re.findall(r"^sh\(W\('([^']+)'\)", src, re.M)]
ats.sort(); out = []
for i, a in enumerate(ats):
    nxt = ats[i + 1] if i + 1 < len(ats) else d['duration']
    out.append(round(min(a + 0.45, (a + nxt) / 2), 2))
print(','.join(map(str, out))); print(len(out), 'shots', file=sys.stderr)
