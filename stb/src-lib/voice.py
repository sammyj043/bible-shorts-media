"""Script -> voice.wav + words.json (free, local).
Usage: python3 tools/voice.py episodes/01-jonah [--voice am_michael] [--speed 1.12]
script.txt: one beat per line. pron.json (optional): {"Word": "tts spelling"} for pronunciation fixes.
"""
import sys, json, re, os, subprocess, difflib, argparse
import numpy as np, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument('ep'); ap.add_argument('--voice', default='am_michael')
ap.add_argument('--speed', type=float, default=1.12); ap.add_argument('--gap', type=float, default=0.14)
ap.add_argument('--out', default=None)
a = ap.parse_args()
ep = a.ep.rstrip('/'); name = os.path.basename(ep)
out = a.out or os.path.join(os.path.dirname(__file__), '..', 'public', 'episodes', name)
os.makedirs(out, exist_ok=True)
raw = [l.strip() for l in open(os.path.join(ep, 'script.txt')) if l.strip()]
# "[speaker] text" lines are spoken by that character (own voice, mouth animates); others by the narrator
cast = json.load(open(os.path.join(ep, 'cast.json'))) if os.path.exists(os.path.join(ep, 'cast.json')) else {}
lines, speakers = [], []
for l in raw:
    m = re.match(r'^\[(\w+)\]\s*(.*)$', l)
    speakers.append(m.group(1) if m else 'narrator'); lines.append(m.group(2) if m else l)
pron = json.load(open(os.path.join(ep, 'pron.json'))) if os.path.exists(os.path.join(ep, 'pron.json')) else {}
from kokoro_onnx import Kokoro
# model files: kokoro-q8.onnx + voices.npz (npm route) or kokoro-v1.0.onnx + voices-v1.0.bin (GitHub release)
MD = '/root/models'
mp = f'{MD}/kokoro-q8.onnx' if os.path.exists(f'{MD}/kokoro-q8.onnx') else f'{MD}/kokoro-v1.0.onnx'
vp = f'{MD}/voices.npz' if os.path.exists(f'{MD}/voices.npz') else f'{MD}/voices-v1.0.bin'
k = Kokoro(mp, vp)
SR = 24000
def trim(x, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    return x[max(0, idx[0]-240): idx[-1]+480]
chunks, line_spans, t = [], [], 0.0
for i, l in enumerate(lines):
    tts = l
    for w, p in pron.items(): tts = re.sub(r'\b%s\b' % re.escape(w), p, tts)
    vc = cast.get(speakers[i], {}) if speakers[i] != 'narrator' else {}
    if vc.get('layered'):
        # choir: same line in several voices, stretched to the first take's length and mixed
        takes = [trim(k.create(tts, voice=v, speed=vc.get('speed', a.speed), lang='en-us')[0]) for v in vc['voice'].split('+')]
        L = len(takes[0])
        takes = [np.interp(np.linspace(0, len(x)-1, L), np.arange(len(x)), x) for x in takes]
        s = (takes[0] * 1.0 + sum(takes[1:]) * 0.7).astype(np.float32)
        for d in (int(0.045*SR), int(0.09*SR)):  # light hall echo
            s[d:] += 0.25 * s[:-d]
        s = s / max(1e-6, np.abs(s).max()) * 0.9
    else:
        s, sr = k.create(tts, voice=vc.get('voice', a.voice), speed=vc.get('speed', a.speed), lang='en-us'); assert sr == SR
        s = trim(s)
    gap = a.gap + (0.1 if l.endswith('?') else 0)
    line_spans.append({'i': i, 'text': l, 'start': t, 'end': t + len(s)/SR, 'speaker': speakers[i]})
    chunks += [s, np.zeros(int(gap*SR), np.float32)]
    t += len(s)/SR + gap
    print(f'{i:2d} {len(s)/SR:5.2f}s  {l}', flush=True)
voice = np.concatenate(chunks[:-1] + [np.zeros(int(0.35*SR), np.float32)])
voice = voice / max(1e-6, np.abs(voice).max()) * 0.89
sf.write(os.path.join(out, 'voice.wav'), voice, SR)
# word timings: whisper on each line span, mapped onto the script words
from faster_whisper import WhisperModel
m = WhisperModel('/root/models/whisper-small', device='cpu', compute_type='int8')
norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'"))
words = []
for sp in line_spans:
    a0, a1 = int(sp['start']*SR), int(sp['end']*SR)
    seg = voice[a0:a1]
    a16 = np.interp(np.arange(0, len(seg), SR/16000), np.arange(len(seg)), seg).astype(np.float32)
    segs, _ = m.transcribe(a16, language='en', word_timestamps=True, initial_prompt=sp['text'])
    hyp = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    ref = sp['text'].split()
    sm = difflib.SequenceMatcher(None, [norm(w) for w in ref], [norm(h[0]) for h in hyp], autojunk=False)
    times = [None]*len(ref)
    for blk in sm.get_matching_blocks():
        for j in range(blk.size): times[blk.a+j] = hyp[blk.b+j][1:]
    # fill gaps by interpolating on character length
    dur = sp['end'] - sp['start']
    known = [(i, tt) for i, tt in enumerate(times) if tt]
    for i in range(len(ref)):
        if times[i]: continue
        prev = max([kk for kk in known if kk[0] < i], default=(-1, (0, 0)), key=lambda x: x[0])
        nxt = min([kk for kk in known if kk[0] > i], default=(len(ref), (dur, dur)), key=lambda x: x[0])
        span = ref[prev[0]+1: nxt[0]]; tot = sum(len(w) for w in span) or 1
        s0, s1 = prev[1][1], nxt[1][0]
        off = sum(len(w) for w in ref[prev[0]+1:i])
        times[i] = (s0 + (s1-s0)*off/tot, s0 + (s1-s0)*(off+len(ref[i]))/tot)
    for i, w in enumerate(ref):
        words.append({'w': w, 'start': round(sp['start'] + times[i][0], 3), 'end': round(sp['start'] + min(times[i][1], dur), 3), 'line': sp['i']})
# mouth-open envelope at 30 fps for character dialogue (0 while the narrator talks)
FPS = 30
nfr = int(len(voice) / SR * FPS) + 1
mouth = [0.0] * nfr
for sp in line_spans:
    if sp['speaker'] == 'narrator': continue
    for f in range(int(sp['start'] * FPS), min(nfr, int(sp['end'] * FPS) + 1)):
        seg = voice[int(f / FPS * SR): int((f + 1) / FPS * SR)]
        mouth[f] = float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0
mx = max(mouth) or 1
mouth = [round(min(1, (m / mx) * 1.6) ** 0.7, 3) if m > 0.01 * mx else 0 for m in mouth]
json.dump({'duration': round(len(voice)/SR, 3), 'lines': line_spans, 'words': words, 'mouth': mouth}, open(os.path.join(out, 'words.json'), 'w'), indent=1)
print('duration', round(len(voice)/SR, 2), 'words', len(words))
