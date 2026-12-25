# fix lines whose words got one shared timestamp: split the line span at the biggest pauses (one per phrase break),
# then spread words inside each phrase by letter count. Usage: fixline.py ep_public_dir line [line...]
import sys, json, re, numpy as np, soundfile as sf
d = sys.argv[1]; W = json.load(open(d + '/words.json')); x, sr = sf.read(d + '/voice.wav')
if x.ndim > 1: x = x.mean(1)
hop = int(sr * 0.01); rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
on = rms > max(0.012, rms.max() * 0.04)
for ln in map(int, sys.argv[2:]):
    s, e = W['lines'][ln]['start'], W['lines'][ln]['end']
    ws = [w for w in W['words'] if w.get('line') == ln]
    a, b = int(s * 100), int(e * 100)
    seg = on[a:b]
    # first/last voiced frame
    idx = np.where(seg)[0]; v0, v1 = a + idx[0], a + idx[-1]
    # silent runs inside
    runs = []; i = v0
    while i < v1:
        if not on[i]:
            j = i
            while j < v1 and not on[j]: j += 1
            runs.append((j - i, i, j)); i = j
        else: i += 1
    phrases = [[]]
    for w in ws:
        phrases[-1].append(w)
        if re.search(r'[.,?!]$', w['w']) and w is not ws[-1]: phrases.append([])
    n = len(phrases)
    cuts = sorted(sorted(runs, reverse=True)[:n - 1], key=lambda r: r[1])
    bounds = [v0] + [c for r in cuts for c in (r[1], r[2])] + [v1]
    for p, ph in enumerate(phrases):
        ps, pe = bounds[2 * p] / 100, bounds[2 * p + 1] / 100
        L = [len(re.sub(r'\W', '', w['w'])) + 2 for w in ph]; tot = sum(L); t = ps
        for w, l in zip(ph, L):
            dur = (pe - ps) * l / tot; w['start'] = round(t, 3); w['end'] = round(t + dur * 0.92, 3); t += dur
    print(ln, n, 'phrases', ' '.join('%s@%.2f' % (w['w'], w['start']) for w in ws))
json.dump(W, open(d + '/words.json', 'w'))
