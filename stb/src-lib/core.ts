// Core timing + tweening for the Bible Shorts engine.
// Everything in an episode is timed to the voice: anchors point at script lines / words.

export const FPS = 30;
export const W = 1080;
export const H = 1920;

export type Word = {w: string; start: number; end: number; line: number};
export type Timing = {duration: number; lines: {i: number; text: string; start: number; end: number}[]; words: Word[]};

// Anchor forms:
//   3              -> start of script line 3 (0-based)
//   "3:storm"      -> start of first word in line 3 matching "storm" (case/punct-insensitive, prefix match)
//   "3:storm#2"    -> 2nd match in that line
//   "3:storm>"     -> END of that word
//   "3:storm+0.4"  -> offset in seconds (also "-0.2")
//   "3>"           -> end of line 3
//   {s: 12.5}      -> absolute seconds
export type Anchor = number | string | {s: number};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');

export const makeResolver = (tm: Timing) => {
  const cache = new Map<string, number>();
  const resolve = (a: Anchor): number => {
    if (typeof a === 'number') return tm.lines[a].start;
    if (typeof a === 'object') return a.s;
    if (cache.has(a)) return cache.get(a)!;
    const m = a.match(/^(\d+)(?::([^#>+\-]+)(?:#(\d+))?)?(>)?([+-]\d*\.?\d+)?$/);
    if (!m) throw new Error(`Bad anchor: ${a}`);
    const li = parseInt(m[1], 10);
    const atEnd = !!m[4];
    const off = m[5] ? parseFloat(m[5]) : 0;
    let t: number;
    if (!m[2]) {
      t = atEnd ? tm.lines[li].end : tm.lines[li].start;
    } else {
      const n = m[3] ? parseInt(m[3], 10) : 1;
      const target = norm(m[2]);
      const cands = tm.words.filter((w) => w.line === li && norm(w.w).startsWith(target));
      const w = cands[n - 1];
      if (!w) throw new Error(`Anchor not found: ${a}`);
      t = atEnd ? w.end : w.start;
    }
    const r = t + off;
    cache.set(a, r);
    return r;
  };
  return resolve;
};

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const easeOutBack = (t: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const EASES = {inOut: easeInOut, out: easeOut, in: easeIn, back: easeOutBack, linear: (t: number) => t};
export type EaseName = keyof typeof EASES;

// deterministic pseudo random
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// A keyframe track. Each key: at (anchor), tw (seconds to tween INTO this key, default 0.3),
// ease, plus arbitrary numeric/string props. Numbers tween, strings switch at key start.
export type Key = {at?: Anchor; tw?: number; ease?: EaseName; [k: string]: any};

export type ResolvedKey = Key & {t: number};

export const resolveTrack = (keys: Key[], resolve: (a: Anchor) => number, startT: number): ResolvedKey[] =>
  keys.map((k, i) => ({...k, t: k.at === undefined ? (i === 0 ? startT : startT) : resolve(k.at)}));

// sample a track at time t: returns merged props + "prev" string props for blending (pose/face)
export const sampleTrack = (keys: ResolvedKey[], t: number) => {
  const out: Record<string, any> = {};
  const from: Record<string, any> = {};
  let blend = 1;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.t && i > 0) break;
    const tw = k.tw ?? 0.3;
    const p = i === 0 ? 1 : clamp((t - k.t) / Math.max(1e-3, tw));
    const e = EASES[k.ease ?? 'inOut'](p);
    for (const [name, v] of Object.entries(k)) {
      if (['at', 'tw', 'ease', 't'].includes(name)) continue;
      if (typeof v === 'number' && typeof out[name] === 'number') {
        out[name] = lerp(out[name], v, e);
      } else {
        if (typeof v === 'string' && out[name] !== undefined && out[name] !== v && name === 'pose') {
          from.pose = out.pose;
          blend = clamp(p);
        }
        out[name] = v;
      }
    }
  }
  return {v: out, from, blend};
};
