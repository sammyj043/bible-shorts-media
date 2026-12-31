// Episode 79-tables (STB 5 PM): Jesus cleanses the temple (John 2:13-22), ~52 s, Formula v3.
// Engine = Statue.tsx (Joash/Josiah/Esther engine) with the throne, bedroom and dream plain removed.
// Sets: locations14 temple court at x -150 = the court with a NEW market (two money-changers' tables that tip over (flip1/flip2),
// 3D coins that spill in arcs (spill1/spill2), stacked dove cages, two oxen (makeCow from Dagon.tsx) and a small flock (makeSheep)
// that run out through the front gate (st.out)); locations9 street = Jerusalem packed for Passover; NEW Golgotha hill at GO
// (dusk, three empty crosses, no figures) and NEW garden tomb at TB (rock face, dark doorway, round stone rolled away, dawn).
// toon2 = toon2-joash + NEW `whip` (scourge of small cords) and `cage` (dove cage) items, `lash` pose.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, continueRender, delayRender, staticFile, Audio, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import {InkPass, NOINK, noInkFallback} from './ink';
import {LensBlur} from './lensblur';
import {GradeEffect, GradeParams} from './grade';
import {TONE, CHAR} from './shade';
import {cardShade, CARD_K} from './cardshade';
import {drawChar, POSES2, CW, CH, Costume, Face2, INK2} from './toon2';
import {buildStreet, box, LAMPS} from './locations9';
import {buildTempleCourt, buildCityFar, SANCT_Z} from './locations14';
import {makeSheep} from './locations12';
import timing from '../../public/episodes/79-tables/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/79-tables/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const TB_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
const ST_FRAMES = TB_FRAMES;

// ---------------- helpers ----------------
const sstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));
type V3 = [number, number, number];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
function kf<T extends number | V3>(t: number, keys: [number, T][]): T {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const k = sstep((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
      const a = keys[i - 1][1], b = keys[i][1];
      return (typeof a === 'number' ? lerp(a, b as number, k) : lerp3(a as V3, b as V3, k)) as T;
    }
  }
  return keys[keys.length - 1][1];
}
const k01 = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const W = (a: string) => A(a);
const MOUTH: number[] = (TM as any).mouth ?? [];
const talk = (t: number) => MOUTH[Math.round(t * 30)] ?? 0;
const shakeAt = (t: number, at: number, k = 2.5, a = 1) => (t >= at ? Math.max(0, 1 - (t - at) * k) * a : 0);
const popAt = (t: number, at: number, text: string, color?: string, until = 99, sub?: string) => (t >= at && t < until ? {text, k: k01(t, at, at + 0.6), color, sub} : undefined);
const END = ST_FRAMES / 30;

// ---------------- cast ----------------
const JC = {body: '#f2ede0', body2: '#e8dcc0', long: 1.5, hair: '#4a2e1a', beard: '#4a2e1a', mustache: '#4a2e1a'};
const COST: Record<string, Costume> = {
  jesus: {...JC, belt: '#8a5a32', sash: '#b8322a', cape: '#6a3a8a'} as Costume,
  d1: {body: '#2f6fb0', body2: '#e8dcc0', long: 1.08, belt: '#8a5a32', hair: '#8a8278', beard: '#8a8278', mustache: '#8a8278'},
  d2: {body: '#c0503a', body2: '#f4e6c8', long: 1.4, belt: '#5a4028', hair: '#3b2418'},
  d3: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.08, belt: '#5a4028', hair: '#6a4a2a', beard: '#6a4a2a'},
  ch1: {body: '#7a4a8a', body2: '#f1e2c0', long: 1.3, belt: '#c9a24a', cap: '#e0b13a', beard: '#2a1a12', mustache: '#2a1a12'},
  ch2: {body: '#2f7f6a', body2: '#e8d4a8', long: 1.3, stripes: true, wrap: '#f0e2c0', goatee: '#3b2a20'},
  dv: {body: '#d8903a', body2: '#f6e2b8', long: 1.2, belt: '#5a4028', bandana: '#b8322a', hair: '#2a1a12', mustache: '#2a1a12'},
  ox: {body: '#8a6a3a', body2: '#e8d4a8', long: 1.1, belt: '#2a1a12', hair: '#3b2a20', beard: '#3b2a20'},
  l1: {body: '#3a2a6a', body2: '#e8d4a8', long: 1.55, stripes: true, cap: '#e8b03a', beard: '#d8d4cc', old: true, sash: '#e8b03a'},
  l2: {body: '#1f4a7a', body2: '#e8d4a8', long: 1.55, cap: '#f0e2c0', beard: '#2c1a17', sash: '#d8c8a8'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string;
  sparkle?: {at: V3; k: number; s?: number};
  flip1?: number; flip2?: number;   // 0..1 the tables tip over
  spill1?: number; spill2?: number; // 0..1 the coins fly off
  out?: number;                     // 0..1 the animals run out of the gate
  holy?: number;                    // gold pool at the tomb / on Jesus
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'court', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
const WL: Record<number, {start: number}[]> = {};
for (const w of (TM as any).words) (WL[w.line] ??= []).push(w);
const T = (l: number, i = 0) => WL[l][i].start;

// --- placements (street-local space); court-local + TC.x
const TC = {x: -150, z: 0};
const C = (x: number) => TC.x + x;
const T1 = {x: -1.3, z: -0.2}, T2 = {x: 1.5, z: -1.1};      // the money changers' tables (court-local)
const DOVE = {x: 4.3, z: 0.6};                                // dove seller
const OXS = {x: -4.4, z: -1.2};                               // ox seller
const OXEN: [number, number, number][] = [[-5.6, -2.5, 0.2], [-6.4, -0.9, -0.3]];
const FLOCK: [number, number, number][] = [[-3.4, 1.7, 0.4], [-2.6, 2.3, -0.3], [-3.9, 2.8, 0.9], [-2.2, 3.2, 0.1], [-3.1, 3.6, 2.8], [-4.4, 2.0, 2.5]];
const GATE = {x: 0, z: 16};
// the animals' run to the gate: k 0..1 along a path from their spot to beyond the gate (court-local)
const herdK = (out: number, i: number, ox: boolean) => ox ? Math.max(0, Math.min(1, (out - 0.5 - i * 0.06) / 0.4)) : Math.max(0, Math.min(1, (out - i * 0.03) / 0.5));
const herdP = (x0: number, z0: number, i: number, k: number) => { const tx = GATE.x + ((i % 3) - 1) * 1.3, tz = GATE.z + 6 + (i % 2) * 2; const e = sstep(k); return {x: lerp(x0, tx, e), z: lerp(z0, tz, e), tx, tz}; };
const herdMid = (out: number, ox: boolean) => { const L = ox ? OXEN : FLOCK; let x = 0, z = 0; L.forEach(([x0, z0], i) => { const p = herdP(x0, z0, i, herdK(out, i, ox)); x += p.x; z += p.z; }); return {x: x / L.length, z: z / L.length}; };
const GO = {x: 300, z: 0};      // Golgotha (street-local)
const TB = {x: 360, z: 30};     // the garden tomb (street-local)
const STR = {x: 0, z: 4};       // the street crowd spot
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const JES = (x: number, z: number, o: Partial<CastSt> = {}) => who('jesus', C(x), z, {face: 'determined', ...o});
const CH1 = (o: Partial<CastSt> = {}) => who('ch1', C(T1.x - 0.1), T1.z - 0.85, {pose: 'hold', face: 'smug', look: 0.2, ...o});
const CH2 = (o: Partial<CastSt> = {}) => who('ch2', C(T2.x + 0.1), T2.z - 0.85, {pose: 'hold', face: 'smug', look: -0.2, ...o});
const DV = (o: Partial<CastSt> = {}) => who('dv', C(DOVE.x), DOVE.z, {pose: 'hold', item: 'cage', face: 'grin', look: -0.3, ...o});
const OX = (o: Partial<CastSt> = {}) => who('ox', C(OXS.x), OXS.z, {pose: 'point', face: 'grin', look: 0.3, ...o});
const SELLERS = (o: Partial<CastSt> = {}) => ({...CH1(o), ...CH2(o), ...DV(o), ...OX(o)});
const DISC = (o: Partial<CastSt> = {}, at = {x: 2.6, z: 3.2}) => ({
  ...who('d1', C(at.x), at.z, {face: 'shock', look: -0.3, ...o}),
  ...who('d2', C(at.x + 0.8), at.z + 0.3, {face: 'shock', look: -0.4, ...o}),
  ...who('d3', C(at.x + 1.5), at.z - 0.2, {face: 'shock', look: -0.5, ...o}),
});
const LEAD = (o: Partial<CastSt> = {}, at = {x: 0.9, z: -2.6}) => ({
  ...who('l1', C(at.x), at.z, {face: 'angry', look: -0.3, ...o}),
  ...who('l2', C(at.x + 0.9), at.z - 0.4, {face: 'smug', look: -0.4, ...o}),
});
// flee: the sellers run toward the gate as k goes 0..1
const FLEE = (k: number) => {
  const r: Record<string, CastSt> = {};
  const go = (key: string, x0: number, z0: number, dx: number) => {
    const kk = Math.max(0, Math.min(1, k * 1.3 - 0.1));
    Object.assign(r, who(key, C(lerp(x0, GATE.x + dx, kk)), lerp(z0, GATE.z, kk), {pose: 'scared', face: 'scared', motion: kk > 0 && kk < 1 ? 'walk' : 'none', look: 0.2}));
  };
  go('ch1', T1.x - 0.1, T1.z - 0.85, -1.2); go('ch2', T2.x + 0.1, T2.z - 0.85, 1.4);
  return r;
};
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Jesus made a whip. And flipped over the tables. (whip raised next to table 1; it tips over on "flipped")
const HOOK = (t: number, end = false): State => {
  const a = end ? T(12, 0) : 0, b = end ? T(12, 9) : T(1, 0);
  const fk = k01(t, end ? T(12, 5) : T(0, 5) - 0.1, (end ? T(12, 5) : T(0, 5)) + 0.45);
  return base({coc: 3, ref: end ? undefined : 'JOHN 2:15', shake: shakeAt(t, end ? T(12, 6) : T(0, 6), 3, 0.6),
    pop: end ? undefined : {sub: 'JESUS MADE A WHIP', text: 'FLIPPED TABLES', k: 0.3 + t, color: '#ffd84a'},
    flip1: fk, spill1: fk,
    cam: {pos: kf(t, [[a, [C(T1.x + 1.6), 1.7, T1.z + 5.6]], [b, [C(T1.x + 1.3), 1.6, T1.z + 4.7]]]), look: [C(T1.x + 0.45), 1.05, T1.z], fov: 48, roll: end ? 0 : -3},
    cast: {...JES(T1.x + 1.05, T1.z + 1.0, {pose: 'lash', item: 'whip', face: 'angry', look: -0.4}), ...CH1({pose: fk > 0.2 ? 'scared' : 'hold', face: fk > 0.2 ? 'scared' : 'shock', z: T1.z - 0.85 - fk * 0.6} as any)}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. flipped over the tables. (low insert: the table goes over, coins fly)
sh(T(0, 5), (t) => base({coc: 6, shake: shakeAt(t, T(0, 6), 3, 0.9), pop: popAt(t, T(0, 6), 'FLIPPED!', '#ff6a5a'),
  flip1: k01(t, T(0, 5) - 0.1, T(0, 5) + 0.45), spill1: k01(t, T(0, 5) - 0.1, T(0, 5) + 0.45),
  cam: {pos: kf(t, [[T(0, 5), [C(T1.x + 1.5), 0.8, T1.z + 2.9]], [T(1, 0), [C(T1.x + 1.3), 0.85, T1.z + 2.5]]]), look: [C(T1.x - 0.2), 0.65, T1.z - 0.5], fov: 46, roll: 5},
  cast: {...CH1({pose: 'scared', face: 'scared', z: T1.z - 1.45} as any)}}));

// ===== 1. You see, it was almost Passover. (Jerusalem street, crowds heading up)
const CROWD = (t: number) => {
  const r: Record<string, CastSt> = {};
  const ks = ['d1', 'd2', 'd3', 'ch1', 'ch2', 'dv', 'ox', 'l1', 'l2'];
  ks.forEach((k, i) => { const x = -4.2 + (i % 5) * 2.1 + ((i * 0.7) % 1) - 0.4, z = STR.z - 1.4 + Math.floor(i / 5) * 2.2; Object.assign(r, who(k, x + Math.sin(i * 2.1) * 0.3 - (t - 2.6) * 0.5 * (i % 2 ? 1 : 0.7), z, {motion: 'walk', face: i % 3 ? 'grin' : 'neutral', look: 0.4})); });
  return r;
};
sh(T(1, 0), (t) => base({loc: 'street', coc: 2, ref: 'JOHN 2:13', pop: popAt(t, T(1, 5), 'PASSOVER', '#ffd84a', 99, 'ALMOST'),
  cam: {pos: kf(t, [[T(1, 0), [1.2, 1.7, STR.z + 7.2]], [T(1, 6), [0.7, 1.75, STR.z + 6.4]]]), look: [-0.2, 1.25, STR.z], fov: 48, roll: -2},
  cast: CROWD(t)}));
// ===== 1b. And Jerusalem was packed. (crane up high over the crowd)
sh(T(1, 6), (t) => base({loc: 'street', coc: 0, pop: popAt(t, T(1, 9), 'PACKED', '#ffffff', 99, 'JERUSALEM'),
  cam: {pos: kf(t, [[T(1, 6), [2.0, 2.2, STR.z + 7.0]], [T(2, 0), [2.6, 4.6, STR.z + 8.6]]]), look: [-0.3, 1.1, STR.z - 0.6], fov: 52},
  cast: {...CROWD(t), ...who('jesus', 1.6, STR.z + 1.4, {motion: 'walk', face: 'calm', look: -0.2})}}));

// ===== 2. In the temple, (wide establishing: the court full of the market, the sanctuary behind)
sh(T(2, 0), (t) => base({coc: 0, ref: 'JOHN 2:14', pop: popAt(t, T(2, 2), 'THE TEMPLE', '#ffd84a'),
  cam: {pos: kf(t, [[T(2, 0), [C(0.6), 2.6, 11.5]], [T(2, 6), [C(0.3), 2.3, 9.4]]]), look: [C(0), 2.2, -3], fov: 52},
  cast: {...SELLERS(), ...LEAD({face: 'smug'}, {x: 0.3, z: -4.4})}}));
// ===== 2b. oxen, (insert: the oxen and their seller)
sh(T(2, 6), (t) => base({coc: 6, pop: popAt(t, T(2, 6), 'OXEN', '#ffffff'),
  cam: {pos: kf(t, [[T(2, 6), [C(-2.4), 1.6, 3.6]], [T(2, 7), [C(-2.6), 1.55, 3.0]]]), look: [C(-5.0), 0.95, -1.4], fov: 46, roll: 3},
  cast: {...OX()}}));
// ===== 2c. sheep (insert: the flock)
sh(T(2, 7), (t) => base({coc: 6, pop: popAt(t, T(2, 7), 'SHEEP', '#ffffff'),
  cam: {pos: kf(t, [[T(2, 7), [C(-0.4), 1.3, 7.0]], [T(2, 9), [C(-0.6), 1.25, 6.3]]]), look: [C(-3.1), 0.5, 2.6], fov: 46, roll: -3},
  cast: {}}));
// ===== 2d. and doves. (the dove seller holds up a cage)
sh(T(2, 9), (t) => base({coc: 9, pop: popAt(t, T(2, 9), 'DOVES', '#ffffff'),
  cam: CLOSE(t, T(2, 9), T(2, 10), {x: C(DOVE.x), z: DOVE.z}, {dx: -0.4, d0: 3.0, d1: 2.6, y: 1.45, ly: 1.2, roll: 2}),
  cast: {...DV({pose: 'give'})}}));
// ===== 2e. And changing money at tables. (the changers at their tables, coins stacked)
sh(T(2, 10), (t) => base({coc: 5, pop: popAt(t, T(2, 11), 'MONEY CHANGERS', '#ffd84a'),
  sparkle: {at: [C(T2.x), 1.0, T2.z + 0.2], k: k01(t, T(2, 12), T(3, 0)), s: 0.6},
  cam: {pos: kf(t, [[T(2, 10), [C(0.2), 1.8, 7.4]], [T(3, 0), [C(0.2), 1.75, 6.6]]]), look: [C(0.1), 1.0, -0.9], fov: 50},
  cast: {...CH1({face: 'grin'}), ...CH2({face: 'smug', pose: 'give'})}}));

// ===== 3. So Jesus made a whip of small cords. (close: Jesus holding the whip, looking at the market)
sh(T(3, 0), (t) => base({coc: 10, ref: 'JOHN 2:15', pop: popAt(t, T(3, 6), 'SMALL CORDS', '#ffffff', 99, 'A WHIP OF'),
  cam: CLOSE(t, T(3, 0), T(3, 8), {x: C(0.2), z: 3.0}, {dx: 0.5, d0: 2.9, d1: 2.5, y: 1.45, ly: 1.2, roll: -2}),
  cast: {...JES(0.2, 3.0, {pose: 'hold', item: 'whip', face: 'determined', look: -0.2})}}));
// ===== 3b. And drove them all out. (wide: Jesus advancing, whip up; sellers and animals scatter toward the gate)
sh(T(3, 8), (t) => {
  const k = k01(t, T(3, 9), T(3, 13) + 0.4);
  return base({coc: 2, out: k * 0.3, shake: shakeAt(t, T(3, 9), 3, 0.4), pop: popAt(t, T(3, 11), 'ALL OUT', '#ff6a5a'),
    cam: {pos: kf(t, [[T(3, 8), [C(-4.6), 1.8, 6.2]], [T(3, 13), [C(-4.9), 2.0, 7.0]]]), look: [C(-1.6), 1.1, 0.8], fov: 52, roll: 3},
    cast: {...JES(lerp(-0.8, -2.6, k), lerp(0.2, 0.9, k), {pose: 'lash', item: 'whip', face: 'angry', motion: 'walk', look: -0.2}), ...FLEE(k)}});
});
// ===== 3c. The sheep. (the flock runs past the camera)
sh(T(3, 13), (t) => {
  const out = 0.22 + 0.2 * k01(t, T(3, 13), T(3, 15)), m = herdMid(out, false), m0 = herdMid(0.22, false);
  return base({coc: 3, out, pop: popAt(t, T(3, 14), 'THE SHEEP', '#ffffff'),
    cam: {pos: [C(m0.x + 2.6), 1.0, m0.z + 6.5], look: [C(m.x), 0.5, m.z], fov: 50, roll: -4},
    cast: {}});
});
// ===== 3d. The oxen. (the oxen lumber out, the ox seller chasing)
sh(T(3, 15), (t) => {
  const out = 0.6 + 0.09 * k01(t, T(3, 15), T(4, 0)), m = herdMid(out, true);
  return base({coc: 3, out, shake: shakeAt(t, T(3, 16), 3, 0.5), pop: popAt(t, T(3, 16), 'THE OXEN', '#ffffff'),
  cam: {pos: [C(3.0), 1.8, 14.5], look: [C(m.x), 0.9, m.z], fov: 50, roll: 3},
  cast: {...who('ox', C(m.x - 1.4), m.z - 1.6, {pose: 'scared', face: 'scared', motion: 'walk', look: 0.3})}});
});

// ===== 4. He poured out the coins. (insert: Jesus sweeps table 2, coins pour off)
sh(T(4, 0), (t) => base({coc: 7, out: 1, spill2: k01(t, T(4, 2), T(4, 5)), pop: popAt(t, T(4, 4), 'THE COINS', '#ffd84a', 99, 'POURED OUT'),
  cam: {pos: kf(t, [[T(4, 0), [C(T2.x + 1.9), 1.35, T2.z + 2.6]], [T(4, 5), [C(T2.x + 1.6), 1.25, T2.z + 2.2]]]), look: [C(T2.x), 0.85, T2.z], fov: 46, roll: -3},
  cast: {...JES(T2.x - 0.6, T2.z + 0.85, {pose: 'reach', face: 'angry', look: 0.2}), ...CH2({pose: 'scared', face: 'shock'})}}));
// ===== 4b. And turned over the tables. (low wide: table 2 goes over, the changer jumps back)
sh(T(4, 5), (t) => {
  const fk = k01(t, T(4, 6), T(4, 9));
  return base({coc: 3, out: 1, spill2: 1, flip2: fk, flip1: 1, spill1: 1, shake: shakeAt(t, T(4, 9), 3, 0.9), pop: popAt(t, T(4, 9), 'OVERTURNED', '#ff6a5a'),
    cam: {pos: kf(t, [[T(4, 5), [C(T2.x - 1.0), 0.85, T2.z + 4.4]], [T(5, 0), [C(T2.x - 0.8), 0.95, T2.z + 3.8]]]), look: [C(T2.x - 0.1), 0.95, T2.z - 0.3], fov: 50, roll: 4},
    cast: {...JES(T2.x - 0.9, T2.z + 0.9, {pose: fk > 0.1 ? 'armsUp' : 'reach', face: 'angry', look: 0.3}), ...CH2({pose: 'scared', face: 'scared', z: T2.z - 0.85 - fk * 0.8} as any)}});
});

// ===== 5. [jesus] Take these things hence! (Jesus to the dove seller)
sh(T(5, 0), (t) => base({coc: 6, out: 1, spill1: 1, spill2: 1, flip1: 1, flip2: 1, ref: 'JOHN 2:16',
  cam: {pos: kf(t, [[T(5, 0), [C(3.5), 1.6, 6.9]], [T(5, 4), [C(3.5), 1.6, 6.2]]]), look: [C(3.5), 1.2, 0.9], fov: 46, roll: -2},
  cast: {...JES(2.7, 1.2, {pose: 'point', item: 'whip', face: 'yell', talk: talk(t), look: 0.3}), ...DV({pose: 'cower', face: 'scared', look: -0.4})}}));
// ===== 5b. Make not my Father's house (close on Jesus)
sh(T(5, 4), (t) => base({coc: 11, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, pop: popAt(t, T(5, 7), "MY FATHER'S HOUSE", '#ffd84a', T(5, 10)),
  cam: CLOSE(t, T(5, 4), T(5, 9), {x: C(2.7), z: 1.2}, {dx: -0.45, d0: 2.8, d1: 2.4, y: 1.45, ly: 1.25, roll: 2}),
  cast: {...JES(2.7, 1.2, {pose: 'welcome', item: 'whip', face: 'yell', talk: talk(t), look: -0.1})}}));
// ===== 5c. an house of merchandise! (over Jesus' shoulder to the wrecked market)
sh(T(5, 9), (t) => base({coc: 4, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, pop: popAt(t, T(5, 12), 'NOT A MARKET', '#ff6a5a'),
  cam: {pos: kf(t, [[T(5, 9), [C(3.6), 2.0, 5.2]], [T(6, 0), [C(3.9), 2.3, 6.0]]]), look: [C(1.4), 0.9, -0.6], fov: 50},
  cast: {...JES(2.7, 1.2, {pose: 'point', item: 'whip', face: 'angry', talk: talk(t), look: -0.4}), ...DV({pose: 'cower', face: 'scared', x: C(DOVE.x + 0.6)} as any)}}));

// ===== 6. The leaders demanded a sign. (two leaders march up from the colonnade)
sh(T(6, 0), (t) => {
  const k = k01(t, T(6, 0), T(6, 4));
  return base({coc: 5, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, ref: 'JOHN 2:18', pop: popAt(t, T(6, 4), 'A SIGN?', '#ffffff'),
    cam: {pos: kf(t, [[T(6, 0), [C(0.0), 1.7, 6.2]], [T(6, 5), [C(0.3), 1.65, 5.4]]]), look: [C(0.9), 1.2, -0.2], fov: 46},
    cast: {...JES(0.0, 1.6, {face: 'calm', item: 'whip', pose: 'hold', look: 0.3}), ...LEAD({motion: k < 1 ? 'walk' : 'none', pose: k < 1 ? 'stand' : 'point'}, {x: 1.1, z: lerp(-3.4, -0.4, k)})}});
});
// ===== 6b. Who gave him the right? (close: the old leader, furious)
sh(T(6, 5), (t) => base({coc: 11, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, pop: popAt(t, T(6, 7), 'BY WHAT RIGHT?', '#ff6a5a'),
  cam: CLOSE(t, T(6, 5), T(7, 0), {x: C(1.1), z: -0.4}, {dx: -0.4, d0: 2.8, d1: 2.4, y: 1.45, ly: 1.25, roll: -3}),
  cast: {...who('l1', C(1.1), -0.4, {pose: 'fists', face: 'angry', look: -0.4}), ...who('l2', C(2.0), -0.8, {face: 'smug', look: -0.5})}}));

// ===== 7. But here's the weird part. (freeze + gray + "?")
const JCL = (t: number, a: number, b: number, o: Partial<CastSt> = {}) => base({coc: 11, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1,
  cam: CLOSE(t, a, b, {x: C(0.0), z: 1.6}, {dx: 0.4, d0: 2.7, d1: 2.35, y: 1.45, ly: 1.25, roll: 2}),
  cast: {...JES(0.0, 1.6, {face: 'calm', item: 'whip', pose: 'hold', look: 0.2, ...o})}});
sh(T(7, 0), (t) => ({...JCL(T(7, 0), T(7, 0), T(7, 5)), freeze: T(7, 0) - 0.05, gray: 1, question: k01(t, T(7, 3), T(7, 3) + 0.6)}));
// ===== 7b. He doesn't argue. (calm close)
sh(T(7, 5), (t) => ({...JCL(t, T(7, 5), T(7, 8)), pop: popAt(t, T(7, 6), 'ARGUE', '#ffffff', 99, "HE DOESN'T")}));
// ===== 7c. He gives them a dare. (two-shot: Jesus points at the sanctuary, the leaders lean in)
sh(T(7, 8), (t) => base({coc: 4, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, pop: popAt(t, T(7, 11), 'A DARE', '#ffd84a'),
  cam: {pos: kf(t, [[T(7, 8), [C(-1.0), 1.65, 6.0]], [T(8, 0), [C(-0.8), 1.6, 5.2]]]), look: [C(0.55), 1.2, 0.6], fov: 46, roll: -2},
  cast: {...JES(0.0, 1.6, {face: 'smug', pose: 'stand', look: 0.4}), ...LEAD({face: 'worried'}, {x: 1.1, z: -0.4})}}));

// ===== 8. [jesus] Destroy this temple, (close: Jesus, hand on his chest)
sh(T(8, 0), (t) => base({coc: 11, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, ref: 'JOHN 2:19', pop: popAt(t, T(8, 0), 'DESTROY THIS TEMPLE', '#ff6a5a', T(8, 4)),
  cam: CLOSE(t, T(8, 0), T(8, 4), {x: C(0.0), z: 1.6}, {dx: -0.45, d0: 2.8, d1: 2.4, y: 1.45, ly: 1.25, roll: -2}),
  cast: {...JES(0.0, 1.6, {face: 'determined', pose: 'cross', talk: talk(t), look: 0.1})}}));
// ===== 8b. and in three days I will raise it up. (crane up past Jesus to the sanctuary, gold sparkle)
sh(T(8, 4), (t) => base({coc: 3, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, rays: 0.35 * k01(t, T(8, 8), T(8, 11)), pop: popAt(t, T(8, 5), '3 DAYS', '#ffd84a'),
  sparkle: {at: [C(0.0), 1.6, 1.6], k: k01(t, T(8, 8), T(9, 0)), s: 0.7},
  cam: {pos: kf(t, [[T(8, 4), [C(0.6), 1.3, 5.2]], [T(9, 0), [C(0.8), 2.6, 6.6]]]), look: kf(t, [[T(8, 4), [C(0.0), 1.3, 1.6] as V3], [T(9, 0), [C(0.0), 3.2, -6] as V3]]), fov: 50},
  cast: {...JES(0.0, 1.6, {face: 'calm', pose: 'pointUp', talk: talk(t), look: 0}), ...LEAD({face: 'shock'}, {x: 1.1, z: -0.4})}}));

// ===== 9. [leader] Forty and six years (close: the old leader scoffs)
sh(T(9, 0), (t) => base({coc: 10, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, ref: 'JOHN 2:20', pop: popAt(t, T(9, 2), '46 YEARS', '#ffd84a', T(9, 5)),
  cam: CLOSE(t, T(9, 0), T(9, 5), {x: C(1.1), z: -0.4}, {dx: 0.4, d0: 2.8, d1: 2.4, y: 1.45, ly: 1.25, roll: 2}),
  cast: {...who('l1', C(1.1), -0.4, {pose: 'shrug', face: 'smug', talk: talk(t), look: -0.4}), ...who('l2', C(2.0), -0.8, {face: 'smug', look: -0.5})}}));
// ===== 9b. was this temple in building, (low crane up the sanctuary)
sh(T(9, 5), (t) => base({coc: 0, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, pop: popAt(t, T(9, 6), 'IN BUILDING', '#ffffff', 99, '46 YEARS'),
  cam: {pos: kf(t, [[T(9, 5), [C(1.2), 0.8, 6.0]], [T(9, 9), [C(1.0), 1.2, 4.5]]]), look: kf(t, [[T(9, 5), [C(0), 8, SANCT_Z] as V3], [T(9, 9), [C(0), 12.5, SANCT_Z] as V3]]), fov: 54},
  cast: {}}));
// ===== 9c. and wilt thou rear it up in three days? (both leaders laugh)
sh(T(9, 9), (t) => base({coc: 6, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, pop: popAt(t, T(9, 16), 'IN 3 DAYS?!', '#ffffff'),
  cam: {pos: kf(t, [[T(9, 9), [C(1.5), 1.6, 3.4]], [T(10, 0), [C(1.6), 1.55, 2.8]]]), look: [C(1.5), 1.2, -0.6], fov: 46, roll: 3},
  cast: {...who('l1', C(1.1), -0.4, {pose: 'point', face: 'laugh', talk: talk(t), look: 0.3}), ...who('l2', C(2.0), -0.8, {pose: 'shrug', face: 'laugh', look: 0.2})}}));

// ===== 10. They thought he meant the building. (the huge sanctuary, the leaders tiny in front)
sh(T(10, 0), (t) => base({coc: 0, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, ref: 'JOHN 2:21', pop: popAt(t, T(10, 5), 'THE BUILDING', '#ffffff'),
  cam: {pos: kf(t, [[T(10, 0), [C(-0.6), 2.0, 8.0]], [T(10, 6), [C(-0.4), 2.6, 9.5]]]), look: [C(0.4), 4.2, -10], fov: 54},
  cast: {...LEAD({face: 'smug', look: 0.4}, {x: 1.1, z: -0.4}), ...JES(0.0, 1.6, {face: 'calm', look: 0})}}));
// ===== 10b. He didn't. (quick close)
sh(T(10, 6), (t) => ({...JCL(t, T(10, 6), T(10, 8), {face: 'smug'}), pop: popAt(t, T(10, 7), 'NOPE', '#ffffff')}));
// ===== 10c. He meant his own body. (Jesus with gold light)
sh(T(10, 8), (t) => ({...JCL(t, T(10, 8), T(11, 0), {face: 'calm', pose: 'cross'}), rays: 0.55, pop: popAt(t, T(10, 11), 'HIS BODY', '#ffd84a'),
  sparkle: {at: [C(0.0), 1.4, 1.6], k: k01(t, T(10, 10), T(11, 0)), s: 0.8}}));

// ===== 11. Later, they did destroy it. On a cross. (dusk: the hill with three empty crosses)
sh(T(11, 0), (t) => base({loc: 'hill', mood: 'dusk', coc: 0, ref: 'JOHN 19:17', pop: popAt(t, T(11, 6), 'ON A CROSS', '#ffffff'),
  cam: {pos: kf(t, [[T(11, 0), [GO.x + 3, 1.4, GO.z + 16]], [T(11, 8), [GO.x + 2, 1.6, GO.z + 11]]]), look: [GO.x, 4.5, GO.z - 26], fov: 46}}));
// ===== 11b. And three days later, he rose. (dawn: the garden tomb, the stone rolled away, gold light from the doorway)
sh(T(11, 8), (t) => base({loc: 'tomb', mood: 'dawn', coc: 0, ref: 'JOHN 20:1', holy: k01(t, T(11, 8), T(11, 13)), rays: 0.6 * k01(t, T(11, 10), T(11, 13)),
  pop: popAt(t, T(11, 12), 'HE ROSE', '#ffd84a', 99, '3 DAYS LATER'),
  cam: {pos: kf(t, [[T(11, 8), [TB.x + 3.0, 1.3, TB.z + 12]], [T(11, 14), [TB.x + 2.0, 1.4, TB.z + 9]]]), look: [TB.x, 2.6, TB.z - 2], fov: 48}}));
// ===== 11c. And his disciples remembered. (the three disciples, faces lighting up)
sh(T(11, 14), (t) => base({coc: 8, ref: 'JOHN 2:22', pop: popAt(t, T(11, 17), 'REMEMBERED', '#ffd84a'), rays: 0.3,
  cam: {pos: kf(t, [[T(11, 14), [C(3.35), 1.55, 8.4]], [T(12, 0), [C(3.35), 1.5, 7.8]]]), look: [C(3.35), 1.2, 3.1], fov: 44},
  cast: {...DISC({face: 'grin', look: 0}, {x: 2.6, z: 3.2})}}));

// ===== 12. callback: Jesus made a whip and flipped over the tables. (the hook framing, gray memory)
sh(T(12, 0), (t) => ({...HOOK(t, true), gray: 0.8}));
// ===== 12b. Because the real temple (Jesus, calm, gold light)
sh(T(12, 9), (t) => base({coc: 11, out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, rays: 0.5, pop: popAt(t, T(12, 11), 'THE REAL TEMPLE', '#ffd84a'),
  cam: CLOSE(t, T(12, 9), T(12, 13), {x: C(0.0), z: 1.6}, {dx: 0.35, d0: 2.8, d1: 2.4, y: 1.45, ly: 1.25, roll: 2}),
  cast: {...JES(0.0, 1.6, {face: 'calm', pose: 'stand', look: 0})}}));
// ===== 12c. was standing right in front of them. (pull back: Jesus between the leaders and the sellers)
sh(T(12, 13), (t) => {
  const k = sstep(k01(t, T(12, 13), END));
  return base({coc: lerp(4, 0, k), out: 1, flip1: 1, flip2: 1, spill1: 1, spill2: 1, rays: 0.25,
    cam: {pos: lerp3([C(0.2), 1.6, 4.4], [C(0.4), 2.6, 8.4], k), look: lerp3([C(0.3), 1.2, 0.8], [C(0.4), 1.4, -0.6], k), fov: lerp(46, 50, k)},
    cast: {...JES(0.0, 1.6, {face: 'calm', look: 0.2}), ...LEAD({face: 'shock', look: -0.4}, {x: 1.2, z: -0.4}), ...DISC({face: 'calm'}, {x: -2.6, z: 1.8}), ...who('dv', C(3.3), 0.2, {face: 'shock', item: 'cage', pose: 'hold', look: -0.4})}});
});

function stateAt(t: number) {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].at - 1e-4) i = k;
  const st = SHOTS[i].st(t);
  return {i, s: {...st, lt: st.freeze != null ? 9 : t - SHOTS[i].at}};
}
export const SHOT_TIMES = () => SHOTS.map((s) => s.at);

// ---------------- character card ----------------
class Card {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mesh: THREE.Mesh;
  constructor(public costume: Costume, public h = 2.05) {
    this.canvas = document.createElement('canvas'); this.canvas.width = CW; this.canvas.height = CH;
    this.ctx = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const w = (h * CW) / CH;
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - (h * (CH - 975)) / CH, 0);
    this.mesh = new THREE.Mesh(geo, cardShade(new THREE.MeshLambertMaterial({map: this.tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})));
    this.mesh.layers.set(NOINK); this.mesh.castShadow = true;
  }
  draw(s: CastSt, t: number) {
    drawChar(this.ctx, this.costume, POSES2[s.pose ?? 'stand'] ?? POSES2.stand, s.face ?? 'neutral', t, s.seed ?? 1, s.motion ?? 'none', s.look ?? 0, s.item ?? '', s.talk ?? 0, '');
    this.tex.needsUpdate = true;
  }
  face(cam: THREE.Camera) {
    const p = new THREE.Vector3(); cam.getWorldPosition(p);
    const wp = new THREE.Vector3(); this.mesh.getWorldPosition(wp);
    const parentQ = new THREE.Quaternion(); this.mesh.parent!.getWorldQuaternion(parentQ);
    const yaw = Math.atan2(p.x - wp.x, p.z - wp.z);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.mesh.quaternion.copy(parentQ.invert().multiply(q));
  }
}

let _glow: THREE.Texture | null = null;
function glowTex() {
  if (_glow) return _glow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(c);
  return _glow;
}
function starTex() {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const m = S / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.08, 'rgba(255,250,220,0.9)'); gr.addColorStop(0.3, 'rgba(255,230,160,0.18)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  const spike = (a: number, len: number, w: number) => { g.save(); g.translate(m, m); g.rotate(a); const sg = g.createLinearGradient(0, 0, len, 0); sg.addColorStop(0, 'rgba(255,255,240,1)'); sg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = sg; g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore(); };
  for (let k = 0; k < 4; k++) spike((k * Math.PI) / 2 - Math.PI / 2, m * 0.98, 7);
  for (let k = 0; k < 4; k++) spike((k * Math.PI) / 2 + Math.PI / 4, m * 0.5, 4);
  return new THREE.CanvasTexture(c);
}
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(30,15,40,0.55)'); gr.addColorStop(0.6, 'rgba(30,15,40,0.3)'); gr.addColorStop(1, 'rgba(30,15,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function noiseTex(base: string, spots: string[], n = 900, size = 512, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.25 + r() * 0.45; g.beginPath(); g.ellipse(r() * size, r() * size, 2 + r() * 10, 1 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}

function buildRock(r: number) {
  const geo = new THREE.IcosahedronGeometry(r, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.16 * Math.sin(v.x * 3.1 / r + 1) * Math.sin(v.y * 2.7 / r) + 0.1 * Math.sin(v.z * 5.3 / r + v.x * 2.1 / r); v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({color: '#ffffff', map: noiseTex('#8a90a0', ['#5a6070', '#b8c0d0', '#6a7a5a', '#4a5060'], 1400, 512, 2), emissive: new THREE.Color('#141820')}));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}


// ---------------- NEW: the market, Golgotha, the tomb ----------------
const lamb = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
let _rs = 7; const rnd = () => { _rs = (_rs * 16807) % 2147483647; return (_rs - 1) / 2147483646; };
function plankTex() {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#b07a42'; g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 32) { g.fillStyle = y % 64 ? '#a06a36' : '#bf8a4e'; g.fillRect(0, y + 2, 256, 28); g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    g.strokeStyle = 'rgba(80,50,20,0.45)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { const y = rnd() * 128; g.beginPath(); g.moveTo(rnd() * 256, y); g.quadraticCurveTo(rnd() * 256, y + 6, rnd() * 256, y + 2); g.stroke(); }
  });
}
function clothTex(a: string, b: string) {
  return canvasTex(256, 128, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 128); g.fillStyle = b; for (let x = 0; x < 256; x += 40) g.fillRect(x, 0, 14, 128); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, 110, 256, 8); });
}
type TableG = {pivot: THREE.Group; cg: THREE.Group; coins: {m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; spin: number}[]; pos: {x: number; z: number}};
// a money changer's table: pivot on the back-bottom edge so it tips away from the camera (-z); coin stacks + scales on top
function makeTable(at: {x: number; z: number}, seed: number, cloth: [string, string]): TableG {
  const pivot = new THREE.Group(); pivot.position.set(at.x, 0, at.z - 0.4);
  const cg = new THREE.Group(); cg.position.copy(pivot.position);
  const top = new THREE.Group(); top.position.set(0, 0, 0.4); pivot.add(top);
  const wood = lamb({map: plankTex()}), dark = lamb({color: '#6a4020'}), clothM = lamb({map: clothTex(cloth[0], cloth[1])});
  box(top, 1.7, 0.08, 0.8, wood, 0, 0.76, 0);
  box(top, 1.72, 0.3, 0.02, clothM, 0, 0.62, 0.41);
  for (const [lx, lz] of [[-0.75, 0.32], [0.75, 0.32], [-0.75, -0.32], [0.75, -0.32]]) box(top, 0.08, 0.74, 0.08, dark, lx, 0.37, lz);
  const brass = lamb({color: '#d8a03a', emissive: new THREE.Color('#3a2400')});
  box(top, 0.04, 0.34, 0.04, brass, 0.52, 0.97, -0.15); box(top, 0.42, 0.03, 0.03, brass, 0.52, 1.13, -0.15);
  for (const sx of [0.34, 0.7]) { const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.03, 14), brass); pan.position.set(sx, 0.98, -0.15); top.add(pan); }
  const gold = lamb({color: '#f2c23a', emissive: new THREE.Color('#6a4a00')}), silver = lamb({color: '#e8ecf2', emissive: new THREE.Color('#3a3e48')}), copper = lamb({color: '#d0783a', emissive: new THREE.Color('#3a1a00')});
  const coins: TableG['coins'] = [];
  _rs = seed;
  const stacks: [number, number, number][] = [[-0.55, 0.1, 6], [-0.35, -0.12, 4], [-0.12, 0.12, 7], [0.1, -0.1, 3], [0.22, 0.16, 5]];
  let n = 0;
  for (const [sx, sz, h] of stacks) for (let k = 0; k < h; k++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.016, 12), [gold, silver, copper][(n++) % 3]);
    m.position.set(sx + (rnd() - 0.5) * 0.01, 0.81 + k * 0.017, sz); m.castShadow = true; cg.add(m);
    coins.push({m, p: m.position.clone(), v: new THREE.Vector3((rnd() - 0.5) * 2.4, 1.4 + rnd() * 1.6, -0.6 - rnd() * 1.8), spin: 4 + rnd() * 10});
  }
  // a few loose coins
  for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.016, 12), [gold, silver, copper][k % 3]); m.position.set(-0.7 + rnd() * 1.1, 0.81, -0.3 + rnd() * 0.6); cg.add(m);
    coins.push({m, p: m.position.clone(), v: new THREE.Vector3((rnd() - 0.5) * 2.6, 1.2 + rnd() * 1.4, -0.4 - rnd() * 2.0), spin: 4 + rnd() * 10}); }
  pivot.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return {pivot, cg, coins, pos: at};
}
// coins: live in cg (same origin as the pivot, never tilted). At rest they ride the tilting table top; once spilled they fly
// ballistically from where they sat and settle on the floor.
function setTable(T: TableG, flip: number, spill: number, t: number) {
  const rx = -sstep(flip) * 1.72;
  T.pivot.rotation.x = rx;
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rx);
  const u = spill * 0.9;
  for (const c of T.coins) {
    const rest = c.p.clone().add(new THREE.Vector3(0, 0, 0.4));
    if (spill <= 0) { c.m.position.copy(rest.applyQuaternion(q)); c.m.rotation.set(rx, 0, 0); continue; }
    const tl = (c.v.y + Math.sqrt(c.v.y * c.v.y + 2 * 9.8 * (rest.y - 0.012))) / 9.8;
    const uu = Math.min(u, tl);
    c.m.position.set(rest.x + c.v.x * uu, Math.max(0.012, rest.y + c.v.y * uu - 4.9 * uu * uu), rest.z + c.v.z * uu);
    if (uu < tl) c.m.rotation.set(uu * c.spin, uu * c.spin * 0.5, uu * c.spin * 0.7); else c.m.rotation.set(0, c.spin, 0);
  }
  void t;
}
// stacked wicker dove cages with white doves (static), beside the dove seller
function makeCages() {
  const G = new THREE.Group();
  const wick = lamb({color: '#c9a05a', transparent: true, opacity: 0.55}), rim = lamb({color: '#8a5a32'}), dove = lamb({color: '#ffffff'}), beak = lamb({color: '#f2a03a'});
  const one = (x: number, y: number, z: number) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.4), wick); c.position.set(x, y + 0.19, z); G.add(c);
    box(G, 0.6, 0.04, 0.44, rim, x, y + 0.02, z); box(G, 0.6, 0.04, 0.44, rim, x, y + 0.38, z);
    for (const dx of [-0.12, 0.12]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), dove); d.scale.set(1.3, 0.9, 0.9); d.position.set(x + dx, y + 0.14, z); G.add(d);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dove); h.position.set(x + dx + 0.09, y + 0.24, z + 0.02); G.add(h);
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 6), beak); b.rotation.z = -Math.PI / 2; b.position.set(x + dx + 0.15, y + 0.24, z + 0.02); G.add(b); }
  };
  one(0, 0, 0); one(0.62, 0, 0.05); one(0.3, 0.42, 0.02); one(-0.6, 0, -0.1);
  return G;
}
type CowG = THREE.Group & {userData: {legs: THREE.Object3D[]; head: THREE.Object3D}};
function cowTex(seed: number) {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#c08a52'; g.fillRect(0, 0, 256, 128);
    _rs = seed;
    for (let i = 0; i < 7; i++) { g.fillStyle = '#8a5a32'; g.beginPath(); const x = rnd() * 256, y = rnd() * 128; g.moveTo(x, y);
      for (let a = 0; a < 7; a++) { const ang = (a / 7) * Math.PI * 2, r = 14 + rnd() * 18; g.lineTo(x + Math.cos(ang) * r * 1.4, y + Math.sin(ang) * r); } g.closePath(); g.fill(); }
  });
}
// an ox, facing +x (Dagon.tsx makeCow re-skinned tan with longer horns)
function makeOx(seed: number, s = 1): CowG {
  const Cw = new THREE.Group() as CowG;
  const hide = lamb({map: cowTex(seed)}), brown = lamb({color: '#7a4a28'}), dark = lamb({color: '#2a1a12'}), pink = lamb({color: '#d8987a'}), horn = lamb({color: '#f2ead0'});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), hide); body.scale.set(1.15, 0.66, 0.6); body.position.set(0, 0.7, 0); Cw.add(body);
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz] of [[0.36, 0.15], [-0.34, -0.15], [0.36, -0.15], [-0.34, 0.15]]) {
    const pv = new THREE.Group(); pv.position.set(lx, 0.62, lz); Cw.add(pv);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.58, 10), hide); l.position.y = -0.3; pv.add(l);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.08, 10), dark); h.position.y = -0.6; pv.add(h);
    legs.push(pv);
  }
  const H = new THREE.Group(); H.position.set(0.5, 0.8, 0); Cw.add(H);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.36, 12), hide); neck.rotation.z = -1.25; neck.position.set(0.08, 0.02, 0); H.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), brown); head.scale.set(1.3, 0.95, 0.9); head.position.set(0.32, 0.06, 0); H.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), pink); snout.scale.set(0.8, 0.75, 1.05); snout.position.set(0.55, -0.02, 0); H.add(snout);
  for (const sz of [-1, 1]) {
    const hn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 8), horn); hn.position.set(0.24, 0.3, sz * 0.22); hn.rotation.set(sz * -1.2, 0, 0.35); H.add(hn);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), brown); ear.scale.set(0.5, 0.35, 1.4); ear.position.set(0.2, 0.12, sz * 0.26); ear.rotation.x = sz * 0.5; H.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), dark); eye.position.set(0.44, 0.12, sz * 0.12); H.add(eye);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 6), hide); tail.position.set(-0.6, 0.5, 0); tail.rotation.z = -0.2; Cw.add(tail);
  Cw.scale.setScalar(s);
  Cw.userData = {legs, head: H};
  Cw.traverse((o) => { o.castShadow = true; });
  return Cw;
}
// Golgotha: a dark hill against the dusk sky with three empty crosses on top (no figures)
function buildHill() {
  const G = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 48), lamb({map: noiseTex('#a8845a', ['#8a6a44', '#c09a6a', '#7a6a3a'], 1400, 512, 30)}));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.03; ground.receiveShadow = true; G.add(ground);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lamb({map: noiseTex('#8a6a4a', ['#6a4a30', '#a07a52', '#5a5a3a'], 1200, 512, 4)}));
  hill.scale.set(1.3, 0.42, 1); hill.position.set(0, -0.2, -30); hill.receiveShadow = true; G.add(hill);
  const wood = lamb({color: '#4a2e1a'});
  const topY = 16 * 0.42 - 0.2;
  for (const [x, h] of [[-4.2, 3.2], [0, 3.8], [4.2, 3.2]] as [number, number][]) {
    const y0 = topY - Math.abs(x) * 0.09;
    box(G, 0.26, h, 0.26, wood, x, y0 + h / 2 - 0.2, -30); box(G, h * 0.55, 0.24, 0.24, wood, x, y0 + h * 0.72, -30);
  }
  for (let i = 0; i < 16; i++) { const r = buildRock(0.25 + (i % 4) * 0.14); const a = i * 2.39, d = 5 + (i % 6) * 3.2; r.position.set(Math.cos(a) * d, 0.1, Math.sin(a) * d * 0.6 - 4); G.add(r); }
  return G;
}
// the garden tomb: a rock face with a dark doorway, the round stone rolled aside, grass, a gold glow at the door
function buildTomb() {
  const G = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), lamb({map: noiseTex('#5f9a46', ['#4a8a3a', '#7ab056', '#3f7a32', '#e8d46a'], 1800, 512, 20)}));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.05; ground.receiveShadow = true; G.add(ground);
  const rockM = lamb({map: noiseTex('#b8a888', ['#8a7a5a', '#d8c8a8', '#7a8a5a', '#6a5a42'], 1400, 512, 3)});
  box(G, 10, 4.6, 3.4, rockM, 0, 2.3, -3.8);
  for (const [x, s] of [[-3.4, 1.3], [0.6, 1.5], [3.8, 1.2]] as [number, number][]) { const r = buildRock(s); r.scale.y = 0.6; r.position.set(x, 4.5, -3.9); G.add(r); }
  for (const [x, s] of [[-4.6, 1.6], [4.8, 1.4], [-2.6, 0.9]] as [number, number][]) { const r = buildRock(s); r.position.set(x, s * 0.4, -2.0 + (x > 0 ? 0.2 : 0)); G.add(r); }
  // the doorway: a dark recess (inner box) framed by a lintel and jambs
  const dark = lamb({color: '#120c0a'});
  box(G, 1.5, 2.2, 0.6, dark, 0, 1.1, -2.0);
  box(G, 1.9, 0.26, 0.7, rockM, 0, 2.3, -1.95); box(G, 0.22, 2.3, 0.7, rockM, -0.86, 1.15, -1.95); box(G, 0.22, 2.3, 0.7, rockM, 0.86, 1.15, -1.95);
  box(G, 2.1, 0.12, 0.3, rockM, 0, 0.06, -1.95);
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.34, 32), lamb({map: noiseTex('#c8b898', ['#9a8a6a', '#e0d0b0'], 600, 256, 1)}));
  stone.rotation.x = Math.PI / 2; stone.position.set(1.85, 1.05, -1.75); stone.castShadow = true; G.add(stone);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshBasicMaterial({color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.08, -0.6); glow.layers.set(NOINK); G.add(glow); G.userData.glow = glow;
  const dglow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), new THREE.MeshBasicMaterial({color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
  dglow.position.set(0, 1.08, -1.68); dglow.layers.set(NOINK); G.add(dglow); G.userData.dglow = dglow;
  // flowers
  const fl = [lamb({color: '#f2e04a'}), lamb({color: '#ffffff'}), lamb({color: '#e86a8a'})];
  _rs = 31; for (let i = 0; i < 70; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), fl[i % 3]); f.position.set((rnd() - 0.5) * 14, 0.1, -1.4 + rnd() * 8); G.add(f); }
  return G;
}

// ---------------- world ----------------
class TablesWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  tables: TableG[] = []; oxen: CowG[] = []; flock: THREE.Group[] = []; cages!: THREE.Group;
  hill!: THREE.Group; tomb!: THREE.Group;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches, cushions and rugs in the middle of the court
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
    // the market
    this.tables = [makeTable(T1, 11, ['#b8262f', '#f2c23a']), makeTable(T2, 23, ['#2f5ba0', '#f2e0b0'])];
    for (const tb of this.tables) { tb.pivot.position.x += TC.x; tb.cg.position.x += TC.x; this.street.add(tb.pivot, tb.cg); }
    this.cages = makeCages(); this.cages.position.set(C(DOVE.x + 0.9), 0, DOVE.z - 0.5); this.street.add(this.cages);
    OXEN.forEach(([x, z, r], i) => { const o = makeOx(13 + i * 7, 1.25); o.position.set(C(x), 0, z); o.rotation.y = r; this.street.add(o); this.oxen.push(o); });
    // tether post + straw for the animals
    const straw = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), lamb({map: noiseTex('#d8b860', ['#b8983a', '#f0d888', '#a8883a'], 900, 256, 2)}));
    straw.rotation.x = -Math.PI / 2; straw.position.set(C(-4.4), 0.02, -0.6); straw.scale.set(1.2, 1.6, 1); straw.receiveShadow = true; this.street.add(straw);
    box(this.street, 0.14, 1.1, 0.14, lamb({color: '#6a4020'}), C(-5.9), 0.55, -1.8);
    FLOCK.forEach(([x, z, r], i) => { const s = makeSheep(5 + i * 3, 1.0); s.position.set(C(x), 0, z); s.rotation.y = r; this.street.add(s); this.flock.push(s); });
    this.hill = buildHill(); this.hill.position.set(GO.x, 0, GO.z); this.street.add(this.hill);
    this.tomb = buildTomb(); this.tomb.position.set(TB.x, 0, TB.z); this.street.add(this.tomb);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    R.add(this.sun, this.sun.target);
    for (const k of CAST_KEYS) {
      const card = new Card(COST[k], 2.05); R.add(card.mesh); this.cards[k] = card;
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); R.add(blob); this.blobs[k] = blob;
    }
    const stt = starTex();
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stt, color: new THREE.Color(3.0, 2.6, 1.5), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false})); s.layers.set(NOINK); s.renderOrder = 10; R.add(s); this.sparks.push(s); }
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uT: {value: 0}, uZen: {value: new THREE.Vector3()}, uHor: {value: new THREE.Vector3()},
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()}, uStars: {value: 0}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir; uniform float uStars;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          float y = clamp(vP.y, -0.1, 1.0);
          vec3 c = mix(uHor, uZen, smoothstep(0.0, 0.6, y));
          vec2 uv = vP.xz / max(vP.y + 0.18, 0.05) * 1.3 + vec2(uT * 0.02, uT * 0.02);
          float cl = fbm(uv);
          float dayCl = smoothstep(0.55, 0.72, cl);
          vec3 cloud = mix(uCloud * 0.8, uCloud * 1.2, smoothstep(0.6, 0.9, fbm(uv * 1.6 + 2.0)));
          c = mix(c, cloud, dayCl * smoothstep(-0.05, 0.12, y) * uCloudAmt);
          float sg = max(dot(vP, normalize(uSunDir)), 0.0);
          c += uSunCol * (pow(sg, 60.0) * 1.6 + pow(sg, 6.0) * 0.18) * uSunAmt;
          vec2 sp = vP.xz / max(vP.y, 0.05) * 60.0; float st = step(0.996, h(floor(sp))) * smoothstep(0.05, 0.3, y);
          c += vec3(1.0, 0.95, 0.85) * st * uStars;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); R.add(this.sky);
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const G = this.street;
    const P = LOOKS[st.mood] ?? LOOKS.day;
    if (!scene.fog) scene.fog = new THREE.Fog('#bcd6f0', 60, 400);
    const fog = scene.fog as THREE.Fog;
    fog.color.set(P.fog); fog.near = P.fogNear ?? 60; fog.far = P.fogFar ?? 400;
    TONE.uLitCol.value.set(...P.lit);
    TONE.uShadeCol.value.set(...P.shd);
    TONE.uShadeLift.value.set(0.02, 0.03, 0.08);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.85; TONE.uTerm.value = 0.25; TONE.uSat.value = (P.sat ?? 1.1) * 1.12;
    const tint = P.tint, side = P.side ?? [0.9, 0.9, 1.0];
    CHAR.uCharTint.value.set(...tint); CHAR.uCharShade.value = 0.86; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22;
    CHAR.uSideTint.value.set(...side);
    CARD_K.uPx.value = 1; CARD_K.uTintK.value = 0.95;
    const sm = this.sky.material as THREE.ShaderMaterial;
    sm.uniforms.uT.value = t;
    sm.uniforms.uZen.value.set(...P.zen); sm.uniforms.uHor.value.set(...P.hor);
    sm.uniforms.uCloud.value.set(...(P.cloud ?? [1, 1, 1])); sm.uniforms.uCloudAmt.value = P.cloudAmt ?? 1;
    sm.uniforms.uSunCol.value.set(...(P.sunCol ?? [1, 0.85, 0.55])); sm.uniforms.uSunAmt.value = P.sunAmt ?? 1;
    sm.uniforms.uSunDir.value.set(...(P.sunDir ?? [-0.5, 0.45, -0.75])).normalize();
    sm.uniforms.uStars.value = 0;
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    const lk = st.cam.look;
    const big = st.loc === 'hill';
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    const ext = big ? 40 : 18; if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.far = big ? 160 : 90; sc.updateProjectionMatrix(); }
    const ax = st.loc === 'tomb' ? TB.x : lk[0], az = st.loc === 'tomb' ? TB.z : big ? GO.z - 10 : lk[2];
    this.sun.position.set(ax + spos[0] * (big ? 2.5 : 1), spos[1] * (big ? 2.5 : 1), az + spos[2] * (big ? 2.5 : 1) + 3);
    this.sun.target.position.set(ax, 0, az);
    LAMPS.forEach((l, i) => { const f = 1 + 0.12 * Math.sin(t * 17 + i * 2.3) + 0.06 * Math.sin(t * 29 + i); (l.userData.flame as THREE.Mesh).scale.set(1, f, 1); (l.userData.halo as THREE.Sprite).material.opacity = 0.45 * f; });
    // ---- camera ----
    this.root.updateMatrixWorld(true);
    const shk = st.shake;
    const jit: V3 = [Math.sin(t * 61) * 0.04 * shk, Math.sin(t * 53 + 1) * 0.03 * shk, 0];
    cam.position.copy(G.localToWorld(new THREE.Vector3(st.cam.pos[0] + jit[0], st.cam.pos[1] + jit[1], st.cam.pos[2])));
    const look = G.localToWorld(new THREE.Vector3(...st.cam.look));
    cam.up.set(0, 1, 0);
    cam.fov = st.cam.fov + 5 * (1 - sstep((st.lt ?? 9) / 0.5)); cam.updateProjectionMatrix();
    cam.lookAt(look);
    if (st.cam.roll || shk) cam.rotateZ(THREE.MathUtils.degToRad((st.cam.roll ?? 0) + Math.sin(t * 61) * shk * 1.5));
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6;
    this.sun.intensity = 1;
    // ---- market ----
    setTable(this.tables[0], st.flip1 ?? 0, st.spill1 ?? 0, t);
    setTable(this.tables[1], st.flip2 ?? 0, st.spill2 ?? 0, t);
    const out = st.out ?? 0;
    const run = (o: THREE.Group, x0: number, z0: number, r0: number, i: number, ox: boolean, legs?: THREE.Object3D[]) => {
      const k = herdK(out, i, ox);
      const p = herdP(x0, z0, i, k);
      o.position.set(C(p.x), 0, p.z);
      const moving = k > 0 && k < 1;
      o.rotation.y = k > 0 ? Math.atan2(-(p.tz - z0), p.tx - x0) : r0;
      o.visible = k < 0.999;
      if (legs) legs.forEach((l, j) => { l.rotation.z = moving ? Math.sin(t * 9 + i + (j % 2 ? Math.PI : 0)) * 0.5 : 0; });
      if (!legs) o.position.y = moving ? Math.abs(Math.sin(t * 11 + i)) * 0.12 : 0;
    };
    this.oxen.forEach((o, i) => run(o, OXEN[i][0], OXEN[i][1], OXEN[i][2], i, true, o.userData.legs));
    this.flock.forEach((sh2, i) => run(sh2, FLOCK[i][0], FLOCK[i][1], FLOCK[i][2], i, false));
    const courtOn = st.loc === 'court';
    this.hill.visible = st.loc === 'hill'; this.tomb.visible = st.loc === 'tomb';
    const h = st.holy ?? 0;
    ((this.tomb.userData.glow as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * h;
    ((this.tomb.userData.dglow as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.1 * h;
    void courtOn;
    // ---- sparkles ----
    const spk = st.sparkle;
    this.sparks.forEach((sp2, i) => {
      sp2.visible = !!spk && spk.k > 0 && spk.k < 1;
      if (!spk || !sp2.visible) return;
      const a = (i / 7) * Math.PI * 2 + spk.k * 2, r = (0.25 + (i % 3) * 0.18) * (spk.s ?? 1) * (0.4 + spk.k);
      sp2.position.copy(G.localToWorld(new THREE.Vector3(spk.at[0] + Math.cos(a) * r, spk.at[1] + Math.sin(a) * r * 0.8 + (i % 2) * 0.1 * (spk.s ?? 1), spk.at[2])));
      const life = Math.sin(Math.min(1, spk.k * 1.4 - (i % 4) * 0.08) * Math.PI);
      const sz = Math.max(0.001, life) * 0.45 * (spk.s ?? 1) * (0.7 + (i % 3) * 0.3);
      sp2.scale.set(sz, sz, 1);
    });
    // ---- cast ----
    for (const [k, card] of Object.entries(this.cards)) {
      const a = st.cast[k];
      const blob = this.blobs[k];
      card.mesh.visible = !!a; blob.visible = false;
      if (!a) continue;
      if (card.mesh.parent !== G) G.add(card.mesh);
      if (blob.parent !== G) G.add(blob);
      card.mesh.position.set(a.x, a.y ?? 0, a.z);
      card.mesh.scale.setScalar(a.scale ?? 1);
      if (!a.lie && (a.y === undefined || Math.abs(a.y) < 0.01)) { blob.visible = true; blob.position.set(a.x, 0.06, a.z); }
      card.draw(a, t);
      card.face(cam);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
  // resurrection morning: pale gold-pink sky, warm low sun, soft lilac shadows
  dawn: {lit: [1.7, 1.42, 1.15], shd: [0.6, 0.52, 0.85], tint: [1.04, 0.97, 0.92], side: [1.0, 0.88, 0.85], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.78, 0.55], fog: '#f0c8a0', fogNear: 70, fogFar: 360,
    cloud: [1.0, 0.85, 0.75], cloudAmt: 0.8, sunCol: [1, 0.8, 0.5], sunAmt: 1.4, sunDir: [0.5, 0.2, -0.7], sunPos: [9, 9, 8], sat: 1.2},
  // the dream: violet-gold sky, warm gold light, lavender shadows
  dream: {lit: [1.7, 1.45, 1.2], shd: [0.6, 0.48, 0.9], tint: [1.04, 0.96, 0.98], side: [1.0, 0.85, 1.0], zen: [0.16, 0.1, 0.42], hor: [0.95, 0.62, 0.78], fog: '#b89ac8', fogNear: 90, fogFar: 560,
    cloud: [1.0, 0.82, 0.95], cloudAmt: 0.7, sunCol: [1, 0.8, 0.5], sunAmt: 1.2, sunDir: [0.3, 0.35, -0.8], sunPos: [-8, 16, 12], sat: 1.2},
  // the house at night: navy window, warm lamp light, cool blue shadows
  night: {lit: [0.72, 0.68, 0.95], shd: [0.22, 0.22, 0.48], tint: [0.8, 0.8, 1.0], side: [0.8, 0.8, 1.0], zen: [0.02, 0.03, 0.12], hor: [0.06, 0.08, 0.25], fog: '#141a33', fogNear: 40, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sat: 1.05},
  // sunny road out of Jericho: vivid blue sky, warm stone, soft blue shadows
  day: {lit: [1.6, 1.48, 1.3], shd: [0.6, 0.6, 0.92], tint: [1.0, 0.97, 0.95], zen: [0.12, 0.36, 0.9], hor: [0.62, 0.8, 1.0], fog: '#bcd6f0', fogNear: 80, fogFar: 420,
    cloud: [1, 1, 1], cloudAmt: 0.9, sunCol: [1, 0.9, 0.7], sunAmt: 1, sunDir: [-0.4, 0.6, 0.7], sunPos: [-9, 16, 12], sat: 1.15},
  // evening camp on the road: orange-pink sky, long warm light, violet shadows
  dusk: {lit: [1.65, 1.2, 0.9], shd: [0.55, 0.45, 0.8], tint: [1.04, 0.92, 0.86], side: [1.0, 0.8, 0.85], zen: [0.22, 0.25, 0.62], hor: [1.0, 0.62, 0.42], fog: '#e6a68a', fogNear: 60, fogFar: 320,
    cloud: [1.0, 0.7, 0.62], cloudAmt: 0.8, sunCol: [1, 0.6, 0.3], sunAmt: 1.4, sunDir: [0.6, 0.12, -0.6], sunPos: [14, 6, -10], sat: 1.2},
};
const GRADE_DAY: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.84, 0.95, 1], sat: [1.1, 1.2, 1.1], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.008, 0.006], vig: [0.16, 0.42]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new TablesWorld(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, {widthNear: 4.2, widthFar: 2.6}),
    lens: new LensBlur({maxCoC: 34, nearScale: 1.0}),
    bloom: new BloomEffect({blendFunction: BlendFunction.ADD, intensity: 0.8, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 4, radius: 0.6}),
    tone: new ToneMappingEffect({mode: ToneMappingMode.NEUTRAL}),
    grade: new GradeEffect(GRADE_DAY, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const t = f / 30;
  const {s} = stateAt(t);
  const cam = camera as THREE.PerspectiveCamera;
  const look = world.update(s.freeze ?? t, s, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, look.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = s.coc * 1.7;
  fx.grade.set(GRADE_DAY);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={2}>
        {OFF.ink ? null : <primitive object={fx.ink} dispose={null} />}
        {OFF.lens ? null : <primitive object={fx.lens.pre} dispose={null} />}
        {OFF.lens ? null : <primitive object={fx.lens.main} dispose={null} />}
        {OFF.bloom ? null : <primitive object={fx.bloom} dispose={null} />}
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};
const useCaptionFont = () => {
  const [h] = React.useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-700-normal.woff2')})`, {weight: '700'});
    ff.load().then((x) => { (document as any).fonts.add(x); continueRender(h); });
  }, [h]);
};

const Caption: React.FC<{t: number}> = ({t}) => {
  const ws = TM.words;
  let idx = -1;
  for (let i = 0; i < ws.length; i++) if (t >= ws[i].start - 0.033) idx = i;
  if (idx < 0) return null;
  const w = ws[idx];
  const next = ws[idx + 1];
  if (!next && t > w.end + 0.4) return null;
  if (next && next.start - w.end > 0.45 && t > w.end + 0.15) return null;
  return (
    <div style={{position: 'absolute', top: 1920 * 0.685, width: '100%', textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700, fontSize: 84, color: '#fff',
      WebkitTextStroke: '10px #141014', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35), 0 0 16px rgba(0,0,0,0.3)', letterSpacing: -0.5}}>{w.w}</div>
  );
};
const Rays: React.FC<{o: number; t: number}> = ({o, t}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', mixBlendMode: 'screen', opacity: o}}>
    <defs>
      <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd27a" stopOpacity="0.7" /><stop offset="1" stopColor="#ffb84a" stopOpacity="0" /></linearGradient>
      <radialGradient id="rc" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fffbe6" stopOpacity="1" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
    </defs>
    <g transform="translate(540 -80)">
      {Array.from({length: 9}).map((_, i) => (
        <path key={i} transform={`rotate(${-40 + i * 10 + Math.sin(t * 0.9 + i) * 1.5})`} d="M-30 0 L30 0 L150 1600 L-150 1600 Z" fill="url(#rg)" opacity={0.18} />
      ))}
      <circle r={200} fill="url(#rc)" opacity={0.5} />
    </g>
  </svg>
);
const POP: React.FC<{text: string; sub?: string; k: number; y?: number; color?: string}> = ({text, sub, k, y = 330, color = '#ffd84a'}) => {
  const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.55 : k < 0.25 ? 1.15 - ((k - 0.15) / 0.1) * 0.15 : 1;
  const fs = Math.min(150, Math.floor(950 / Math.max(1, text.length * 0.6)));
  return (
    <div style={{position: 'absolute', top: y, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color, fontSize: fs, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>
      {sub ? <div style={{fontSize: 64, color: '#fff', WebkitTextStroke: '9px #141014', marginBottom: 10}}>{sub}</div> : null}
      {text}
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);
export const TablesEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  const pov = 0;
  const filt = [s.gray ? `grayscale(${s.gray}) contrast(1.15)` : '', pov > 0.01 ? `blur(${(pov * 26).toFixed(1)}px) brightness(${(1 - pov * 0.3).toFixed(3)}) saturate(${(1 - pov * 0.5).toFixed(3)})` : ''].join(' ').trim();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: filt || undefined, transform: pov > 0.01 ? `scale(${1 + pov * 0.06})` : undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.mood === 'dusk' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 40%, rgba(255,235,215,1) 0%, rgba(190,130,150,1) 85%)'}} /> : null}
        {s.mood === 'night' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 45%, rgba(150,150,215,1) 0%, rgba(55,60,125,1) 75%)'}} /> : null}
                {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
