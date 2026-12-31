// Episode 74 (STB 10 AM): Pharaoh's magicians and the frogs (Exodus 7:8-8:15), ~51 s, Formula v3.
// Engine = Meph.tsx (Esther engine): locations14 court at x -150 + throne = Pharaoh's hall; locations9 street = an Egyptian street;
// locations9 room at x +150 + NEW bed + clay oven = Pharaoh's bedchamber; NEW Nile bank at z +150 (shader water that turns red).
// NEW: inked 2D snake cards (rods -> serpents, Aaron's swallows theirs), frog sprite pool (live / dead, zones, heaps, frogs on Pharaoh), stink lines.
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
import {buildStreet, buildRoom, box, LAMPS} from './locations9';
import {buildTempleCourt, buildCityFar} from './locations14';
import timing from '../../public/episodes/74-frogs/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/74-frogs/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const FROGS_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = FROGS_FRAMES / 30;


// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  moses: {body: '#8a5a32', body2: '#efe0c0', long: 1.5, wrap: '#e8d8b0', beard: '#f2f0ea', mustache: '#f2f0ea', old: true},
  aaron: {body: '#2f5ba0', body2: '#efe0c0', long: 1.5, sash: '#e8b03a', hair: '#dcd6cc', beard: '#dcd6cc', mustache: '#dcd6cc', old: true},
  pharaoh: {body: '#f6efdc', body2: '#e8b03a', long: 1.5, sash: '#2f6fd0', cape: '#e8b03a', nemes: '#2f5ba0', goatee: '#3a2414'},
  m1: {body: '#2a2246', body2: '#e8b03a', long: 1.55, sash: '#b8262f', circlet: '#e8b03a', goatee: '#2a1a14'},
  m2: {body: '#4a1f5a', body2: '#e8b03a', long: 1.55, belt: '#e8b03a', circlet: '#e8b03a', mustache: '#2a1a14'},
  g0: {body: '#f1e6cc', body2: '#2f6fd0', long: 1.15, belt: '#e8b03a', nemes: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#f1e6cc', body2: '#2f6fd0', long: 1.15, belt: '#e8b03a', nemes: '#b8262f', beard: '#2c1a17'},
  e0: {body: '#e07a3f', body2: '#f6ead0', long: 1.55, wrap: '#efe0c0', hair: '#2a1a14', lashes: true},
  e1: {body: '#3f8f8a', body2: '#f1e2c0', long: 1.3, belt: '#8a5a2a', hair: '#2a1a14', mustache: '#2a1a14'},
  e2: {body: '#c0503a', body2: '#f1e2c0', long: 1.3, bandana: '#e0b13a', mustache: '#2a1a14'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  frogs?: {zone: string; n: number; dead?: boolean; hop?: number}[];
  frogOn?: V3[];
  snakes?: {x: number; z: number; s: number; kind: 'a' | 'm'; seed?: number}[];
  rods?: [number, number, number][];
  blood?: number; stink?: number; night?: number;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space)
const TC = {x: -150, z: 0};
const RM = {x: 150, z: 0};
const NL = {x: 0, z: 150};                          // the Nile bank (camera looks +z across the river)
const TH = {x: TC.x, z: -4.2, y: 0.45};            // Pharaoh on the throne
const MO = {x: TC.x - 1.0, z: -0.9}, AA = {x: TC.x - 0.3, z: -0.7};   // Moses, Aaron before the throne
const MG = [{x: TC.x + 0.8, z: -1.4}, {x: TC.x + 1.5, z: -1.7}];      // the magicians
const GD = [{x: TC.x - 2.1, z: -2.4}, {x: TC.x + 2.3, z: -2.4}];
const SN = {x: TC.x + 0.15, z: 0.4};                 // where the rods hit the floor
const BED = {x: RM.x - 1.8, z: -2.2, top: 0.62};    // bed (room), along x
const OVEN = {x: RM.x + 2.3, z: -2.3};
const SZ = 3.0;                                       // street spot
const RV = {mo: {x: NL.x - 0.6, z: NL.z + 1.2}, aa: {x: NL.x + 0.15, z: NL.z + 1.4}, ph: {x: NL.x + 2.3, z: NL.z + 0.5}, m1: {x: NL.x - 2.4, z: NL.z + 0.8}, m2: {x: NL.x - 3.0, z: NL.z + 0.4}};
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const KING = (o: Partial<CastSt> = {}) => who('pharaoh', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'smug', look: 0, ...o});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {pose: 'hold', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {pose: 'cross', face: 'determined', look: -0.3, ...o})});
const BROS = (o: Partial<CastSt> = {}, o2: Partial<CastSt> = {}) => ({...who('moses', MO.x, MO.z, {item: 'staff', pose: 'hold', face: 'calm', look: 0.3, ...o}), ...who('aaron', AA.x, AA.z, {item: 'staff', pose: 'hold', face: 'determined', look: 0.3, ...o2})});
const MAGS = (o: Partial<CastSt> = {}, o2: Partial<CastSt> = {}) => ({...who('m1', MG[0].x, MG[0].z, {pose: 'cross', face: 'smug', look: -0.3, ...o}), ...who('m2', MG[1].x, MG[1].z, {pose: 'cross', face: 'smug', look: -0.3, ...o2})});
const T = (l: number, i: number) => TM.words.filter((w) => w.line === l)[i].start;   // word i of line l
const L = (l: number) => TM.lines[l].start;
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.95, TH.z + (o.d0 ?? 3.0) + 0.5]], [b, [TH.x + (o.dx ?? 0), 1.92, TH.z + (o.d1 ?? 2.5) + 0.5]]]) as V3,
  look: [TH.x, 1.78, TH.z] as V3, fov: 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based; T(l, i) = start of word i of line l)
// =========================================================================================
const F = (zone: string, n: number, o: {dead?: boolean; hop?: number} = {}) => ({zone, n, ...o});
const ON_KING: V3[] = [[TH.x + 0.05, TH.y + 2.02, TH.z + 0.08], [TH.x - 0.42, TH.y + 1.33, TH.z + 0.12], [TH.x + 0.4, TH.y + 0.72, TH.z + 0.25]];
// ===== 0. HOOK: Pharaoh's magicians made frogs. (hall: the magicians with arms up, frogs pouring over the floor; Pharaoh on the throne)
const HOOK = (t: number, end = false): State => {
  const a = end ? L(14) : 0, b = end ? T(14, 5) : T(0, 4);
  const k = k01(t, a, a + 1.6);
  return base({coc: 3, ref: end ? undefined : 'EXODUS 8:7', sparkle: {at: [TC.x + 1.15, 0.6, -1.0], k: k01(t, a, a + 1.4), s: 1.1},
    pop: end ? popAt(t, T(14, 3), 'COULD MAKE FROGS', '#7fe05a') : {sub: "PHARAOH'S MAGICIANS", text: 'MADE FROGS', k: 0.3 + t, color: '#7fe05a'},
    frogs: [F('hall', Math.round(lerp(end ? 40 : 30, 70, k)), {hop: 1}), F('throne', 10, {hop: 1})],
    cam: {pos: kf(t, [[a, [TC.x + 0.55, 1.35, 3.4]], [b, [TC.x + 0.6, 1.4, 2.8]]]), look: [TC.x + 0.6, 1.15, -1.6], fov: 46, roll: end ? 0 : -3},
    cast: {...KING({face: 'shock', look: 0.2}), ...MAGS({pose: 'armsUp', face: 'grin', look: -0.2}, {pose: 'armsUp', face: 'laugh', look: -0.2}), ...GUARDS({face: 'scared'})}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. Which was a terrible idea. (Pharaoh close, frogs landing on him)
sh(T(0, 4), (t) => base({coc: 11, pop: popAt(t, T(0, 7), 'TERRIBLE IDEA', '#ff4a3a'), frogOn: ON_KING.slice(0, t > T(0, 7) ? 3 : 1), frogs: [F('throne', 10, {hop: 1})],
  cam: KCLOSE(t, T(0, 4), L(1), {dx: 0.3, d0: 3.4, d1: 3.0, roll: 3}),
  cast: {...KING({face: 'angry', pose: 'fists', look: 0.2})}}));

// ===== 1. You see, Moses and Aaron (they walk up the runner toward the throne)
sh(L(1), (t) => {
  const k = k01(t, L(1), T(1, 7));
  return base({coc: 4, ref: 'EXODUS 7:7', pop: popAt(t, T(1, 2), 'MOSES, 80', '#ffd84a', T(1, 4)) ?? popAt(t, T(1, 4), 'AARON, 83', '#ffd84a'),
    cam: {pos: kf(t, [[L(1), [TC.x - 0.4, 1.5, 6.8]], [T(1, 7), [TC.x - 0.5, 1.5, 5.6]]]), look: [TC.x - 0.5, 1.15, 1.0], fov: 44},
    cast: {...who('moses', MO.x, lerp(3.4, 1.4, k), {item: 'staff', pose: 'hold', motion: 'walk', face: 'calm', look: -0.2}), ...who('aaron', AA.x, lerp(3.6, 1.6, k), {item: 'staff', pose: 'hold', motion: 'walk', face: 'determined', look: -0.2})}});
});
// ===== 1b. came to Pharaoh (Pharaoh close, smug)
sh(T(1, 7), (t) => base({coc: 11, pop: popAt(t, T(1, 7), 'PHARAOH', '#ffd84a'),
  cam: KCLOSE(t, T(1, 7), T(1, 9), {dx: -0.3, d0: 3.5, d1: 3.1}),
  cast: {...KING({face: 'smug', pose: 'cross', look: 0.2})}}));
// ===== 1c. with a message from God. (two-shot from behind the throne side: the brothers before Pharaoh)
sh(T(1, 9), (t) => base({coc: 5, rays: 0.25, pop: popAt(t, T(1, 10), 'A MESSAGE FROM GOD', '#ffd84a'),
  cam: {pos: kf(t, [[T(1, 9), [TC.x - 0.4, 1.5, 4.4]], [L(2), [TC.x - 0.5, 1.5, 3.9]]]), look: [TC.x - 0.4, 1.15, -2.0], fov: 46},
  cast: {...KING({face: 'smug', look: 0.2}), ...BROS(), ...GUARDS()}}));
// ===== 2. [moses] Let my people go. (Moses close)
sh(L(2), (t) => base({coc: 11, ref: 'EXODUS 5:1', pop: popAt(t, T(2, 0), 'LET MY PEOPLE GO', '#ffd84a'),
  cam: CLOSE(t, L(2), L(3), MO, {dx: -0.4, d0: 2.9, d1: 2.5}),
  cast: {...who('moses', MO.x, MO.z, {item: 'staff', pose: 'hold', face: 'determined', talk: talk(t), look: -0.2})}}));

// ===== 3. Aaron threw down his staff, (Aaron throws: the rod lands on the floor)
sh(L(3), (t) => base({coc: 4, ref: 'EXODUS 7:10', rods: t > T(3, 2) ? [[SN.x - 0.5, SN.z, 0.4]] : [],
  cam: {pos: kf(t, [[L(3), [AA.x + 0.1, 1.35, AA.z + 5.0]], [T(3, 6), [AA.x + 0.1, 1.3, AA.z + 4.5]]]), look: [AA.x - 0.15, 0.85, AA.z + 0.4], fov: 46, roll: -2},
  cast: {...who('aaron', AA.x, AA.z, {pose: t > T(3, 2) ? 'point' : 'hold', item: t > T(3, 2) ? '' : 'staff', face: 'determined', look: 0.4}), ...who('moses', MO.x, MO.z, {item: 'staff', pose: 'hold', face: 'calm', look: 0.4})}}));
// ===== 3b. and it became a snake. (low insert on the floor: the rod becomes a serpent)
sh(T(3, 6), (t) => {
  const k = k01(t, T(3, 6), T(3, 9));
  return base({coc: 9, pop: popAt(t, T(3, 9), 'A SNAKE!', '#7fe05a'), shake: shakeAt(t, T(3, 9), 3, 0.3),
    sparkle: {at: [SN.x - 0.5, 0.4, SN.z], k: k01(t, T(3, 7), T(3, 7) + 1.0), s: 0.9},
    rods: k < 0.6 ? [[SN.x - 0.5, SN.z, 0.4]] : [], snakes: k >= 0.6 ? [{x: SN.x - 0.5, z: SN.z, s: lerp(0.4, 1, sstep((k - 0.6) / 0.4)), kind: 'a'}] : [],
    cam: {pos: kf(t, [[T(3, 6), [SN.x - 0.1, 0.55, SN.z + 2.3]], [T(3, 10), [SN.x - 0.2, 0.6, SN.z + 1.9]]]), look: [SN.x - 0.5, 0.42, SN.z], fov: 44, roll: 4},
    cast: {}});
});
// ===== 3c. Pharaoh's magicians (the magicians step up, smug, with their staffs)
sh(T(3, 10), (t) => base({coc: 9, pop: popAt(t, T(3, 11), 'THE MAGICIANS', '#c8a0ff'),
  cam: {pos: kf(t, [[T(3, 10), [MG[0].x + 0.35, 1.45, MG[0].z + 3.6]], [T(3, 12), [MG[0].x + 0.35, 1.45, MG[0].z + 3.2]]]), look: [MG[0].x + 0.35, 1.2, MG[0].z], fov: 42, roll: 3},
  cast: {...MAGS({pose: 'hold', item: 'staff', face: 'smug'}, {pose: 'hold', item: 'staff', face: 'grin'})}}));
// ===== 3d. did the same. (floor wide: three snakes now)
sh(T(3, 12), (t) => {
  const k = k01(t, T(3, 12), T(3, 14));
  return base({coc: 5, pop: popAt(t, T(3, 13), 'SNAKES TOO', '#7fe05a'), sparkle: {at: [SN.x + 0.6, 0.4, SN.z - 0.2], k: k01(t, T(3, 12), T(3, 12) + 1), s: 1.1},
    rods: k < 0.5 ? [[SN.x + 0.4, SN.z - 0.1, -0.3], [SN.x + 0.9, SN.z - 0.35, 0.2]] : [],
    snakes: [{x: SN.x - 0.5, z: SN.z, s: 1, kind: 'a'}, ...(k >= 0.5 ? [{x: SN.x + 0.4, z: SN.z - 0.1, s: 0.8, kind: 'm' as const, seed: 1}, {x: SN.x + 0.9, z: SN.z - 0.35, s: 0.8, kind: 'm' as const, seed: 2}] : [])],
    cam: {pos: kf(t, [[T(3, 12), [SN.x + 0.3, 1.25, SN.z + 4.3]], [T(3, 15), [SN.x + 0.3, 1.2, SN.z + 3.8]]]), look: [SN.x + 0.4, 0.75, SN.z - 1.0], fov: 46},
    cast: {...MAGS({pose: 'point', face: 'grin'}, {pose: 'armsUp', face: 'laugh'}), ...BROS({face: 'calm'}, {face: 'calm'})}});
});
// ===== 3e. Then Aaron's snake swallowed theirs. (Aaron's snake slides over and gulps them one by one; the magicians gape)
sh(T(3, 15), (t) => {
  const k = k01(t, T(3, 17), L(4) - 0.2);
  const ax = lerp(SN.x - 0.5, SN.x + 0.9, sstep(k)), az = lerp(SN.z, SN.z - 0.35, sstep(k));
  const sn: State['snakes'] = [{x: ax, z: az, s: 1 + 0.25 * sstep(k), kind: 'a'}];
  if (ax < SN.x + 0.3) sn.push({x: SN.x + 0.4, z: SN.z - 0.1, s: 0.8, kind: 'm', seed: 1});
  if (ax < SN.x + 0.8) sn.push({x: SN.x + 0.9, z: SN.z - 0.35, s: 0.8, kind: 'm', seed: 2});
  return base({coc: 6, ref: 'EXODUS 7:12', pop: popAt(t, T(3, 17), 'GULP!', '#7fe05a'), snakes: sn, shake: shakeAt(t, T(3, 18), 4, 0.25),
    cam: {pos: kf(t, [[T(3, 15), [SN.x + 0.6, 0.95, SN.z + 3.0]], [L(4), [SN.x + 0.7, 0.9, SN.z + 2.6]]]), look: [SN.x + 0.5, 0.55, SN.z - 0.6], fov: 46, roll: -3},
    cast: {...MAGS({pose: 'scared', face: 'shock'}, {pose: 'scared', face: 'shock'})}});
});

// ===== 4. Then the whole Nile (river wide: Aaron raises the staff over the water)
sh(L(4), (t) => base({loc: 'river', mood: 'nile', coc: 2, ref: 'EXODUS 7:20', blood: sstep(k01(t, T(4, 4), T(4, 4) + 0.8)), shake: shakeAt(t, T(4, 4), 2.5, 0.3),
  pop: popAt(t, T(4, 3), 'THE NILE', '#7fd0ff', T(4, 6)) ?? popAt(t, T(4, 6), 'BLOOD', '#ff3a2a'),
  cam: {pos: kf(t, [[L(4), [NL.x + 0.9, 2.3, NL.z - 6.6]], [T(4, 7), [NL.x + 0.85, 2.1, NL.z - 5.6]]]), look: [NL.x + 0.85, 1.0, NL.z + 3.0], fov: 50},
  cast: {...who('aaron', RV.aa.x, RV.aa.z, {pose: t > T(4, 3) ? 'pointUp' : 'hold', item: 'staff', face: 'determined', look: 0.3}), ...who('moses', RV.mo.x, RV.mo.z, {item: 'staff', pose: 'hold', face: 'calm', look: 0.3}),
    ...who('pharaoh', RV.ph.x, RV.ph.z, {pose: 'stand', face: t > T(4, 5) ? 'shock' : 'smug', look: -0.4}), ...who('g0', RV.ph.x + 0.6, RV.ph.z - 0.5, {pose: 'hold', face: t > T(4, 5) ? 'scared' : 'determined', look: -0.4})}}));
// ===== 4b. The magicians copied that too. (the magicians on the bank, arms up, smug)
sh(T(4, 7), (t) => base({loc: 'river', mood: 'nile', coc: 8, blood: 1, pop: popAt(t, T(4, 9), 'COPIED IT', '#c8a0ff', 99, 'THE MAGICIANS:'), sparkle: {at: [RV.m1.x - 0.3, 1.9, RV.m1.z], k: k01(t, T(4, 9), T(4, 9) + 1), s: 1.1},
  cam: {pos: kf(t, [[T(4, 7), [RV.m1.x - 0.3, 1.5, RV.m1.z - 3.8]], [L(5), [RV.m1.x - 0.3, 1.45, RV.m1.z - 3.3]]]), look: [RV.m1.x - 0.3, 1.15, RV.m1.z], fov: 44, roll: 3},
  cast: {...who('m1', RV.m1.x, RV.m1.z, {pose: 'armsUp', face: 'grin', look: 0.3}), ...who('m2', RV.m2.x, RV.m2.z, {pose: 'armsUp', face: 'smug', look: 0.3})}}));

// ===== 5. So God sent frogs. (river bank: frogs hop up out of the water)
sh(L(5), (t) => base({loc: 'river', mood: 'nile', coc: 3, ref: 'EXODUS 8:6', blood: 0, pop: popAt(t, T(5, 3), 'FROGS', '#7fe05a'),
  frogs: [F('bank', Math.round(lerp(4, 60, sstep(k01(t, T(5, 2), T(5, 4))))), {hop: 1})],
  cam: {pos: kf(t, [[L(5), [NL.x + 0.4, 1.3, NL.z - 4.0]], [T(5, 4), [NL.x + 0.4, 1.1, NL.z - 3.2]]]), look: [NL.x + 0.4, 0.6, NL.z + 2.2], fov: 48},
  cast: {...who('aaron', RV.aa.x, RV.aa.z, {pose: 'point', item: 'staff', face: 'determined', look: 0.3}), ...who('moses', RV.mo.x, RV.mo.z, {item: 'staff', pose: 'hold', face: 'calm', look: 0.3})}}));
// ===== 5b. Frogs in the ovens. (the bedchamber oven covered in frogs)
sh(T(5, 4), (t) => base({loc: 'room', coc: 8, pop: popAt(t, T(5, 7), 'IN THE OVENS', '#7fe05a'), frogs: [F('oven', 14, {hop: 1}), F('room', 20, {hop: 1})],
  cam: {pos: kf(t, [[T(5, 4), [OVEN.x - 0.5, 1.3, OVEN.z + 3.8]], [T(5, 8), [OVEN.x - 0.5, 1.2, OVEN.z + 3.3]]]), look: [OVEN.x - 0.2, 0.62, OVEN.z + 0.3], fov: 44, roll: -3},
  cast: {}}));
// ===== 5c. Frogs in the beds. (Pharaoh sitting up in bed, frogs all over it)
sh(T(5, 8), (t) => base({loc: 'room', coc: 7, pop: popAt(t, T(5, 11), 'IN THE BEDS', '#7fe05a'), frogs: [F('bed', 18, {hop: 1}), F('room', 20, {hop: 1})],
  cam: {pos: kf(t, [[T(5, 8), [BED.x + 0.8, 1.6, BED.z + 4.6]], [T(5, 12), [BED.x + 0.8, 1.55, BED.z + 4.0]]]), look: [BED.x + 1.0, 0.95, BED.z + 0.4], fov: 46, roll: 3},
  cast: {...who('pharaoh', BED.x + 1.35, BED.z + 0.95, {pose: 'scared', face: 'scared', motion: 'shiver', look: -0.4})}}));
// ===== 5d. Frogs on Pharaoh. (throne close: frogs on his head and shoulders)
const ONP = (t: number): State => base({coc: 11, pop: popAt(t, T(5, 13), 'ON PHARAOH', '#7fe05a'), frogOn: ON_KING, frogs: [F('throne', 12, {hop: 1})],
  cam: KCLOSE(t, T(5, 12), L(6), {dx: -0.2, d0: 3.5, d1: 3.1, roll: -3}),
  cast: {...KING({face: 'shock', pose: 'scared', look: 0.1})}});
sh(T(5, 12), (t) => ONP(t));

// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(L(6), (t) => ({...ONP(L(6) - 0.05), pop: undefined, freeze: L(6) - 0.02, gray: 1, question: k01(t, T(6, 3), T(6, 3) + 0.6)}));
// ===== 6b. The magicians didn't get rid of the frogs. (the magicians shrug among the frogs)
sh(T(6, 5), (t) => base({coc: 6, pop: popAt(t, T(6, 7), "DIDN'T STOP THEM", '#ffffff'), frogs: [F('hall', 40, {hop: 1})],
  cam: {pos: kf(t, [[T(6, 5), [MG[0].x + 0.35, 1.4, MG[0].z + 4.4]], [T(6, 13), [MG[0].x + 0.35, 1.4, MG[0].z + 3.8]]]), look: [MG[0].x + 0.35, 1.0, MG[0].z], fov: 44},
  cast: {...MAGS({pose: 'shrug', face: 'worried'}, {pose: 'shrug', face: 'worried'})}}));
// ===== 6c. They made more frogs. (arms up, sparkle, the frog count explodes)
sh(T(6, 13), (t) => base({coc: 5, ref: 'EXODUS 8:7', pop: popAt(t, T(6, 15), 'MORE FROGS', '#7fe05a', 99, 'THEY MADE'), shake: shakeAt(t, T(6, 15), 2.5, 0.35),
  sparkle: {at: [MG[0].x + 0.35, 2.0, MG[0].z], k: k01(t, T(6, 14), T(6, 14) + 1.1), s: 1.3},
  frogs: [F('hall', Math.round(lerp(40, 110, sstep(k01(t, T(6, 14), L(7))))), {hop: 1})],
  cam: {pos: kf(t, [[T(6, 13), [MG[0].x + 0.3, 1.2, MG[0].z + 4.6]], [L(7), [MG[0].x + 0.3, 1.5, MG[0].z + 5.6]]]), look: [MG[0].x + 0.3, 0.9, MG[0].z], fov: 46, roll: 3},
  cast: {...MAGS({pose: 'armsUp', face: 'grin'}, {pose: 'armsUp', face: 'laugh'})}}));

// ===== 7. Now there were frogs everywhere, (street: Egyptians hopping away from frogs)
sh(L(7), (t) => base({loc: 'street', coc: 3, pop: popAt(t, T(7, 4), 'EVERYWHERE', '#7fe05a'), frogs: [F('street', 110, {hop: 1})],
  cam: {pos: kf(t, [[L(7), [0.4, 2.2, SZ + 7.5]], [T(7, 5), [0.4, 1.9, SZ + 6.2]]]), look: [0.4, 0.8, SZ], fov: 48},
  cast: {...who('e0', -0.9, SZ, {pose: 'scared', face: 'scared', motion: 'panic', look: 0.2}), ...who('e1', 0.5, SZ + 0.4, {pose: 'armsUp', face: 'shock', look: -0.2}), ...who('e2', 1.8, SZ - 0.2, {pose: 'scared', face: 'scared', motion: 'shiver', look: -0.3})}}));
// ===== 7b. and Pharaoh's best magic men had made it worse. (the magicians, sheepish, frogs on their heads)
sh(T(7, 5), (t) => base({coc: 9, pop: popAt(t, T(7, 13), 'WORSE', '#ff4a3a', 99, 'THEY MADE IT'), frogs: [F('hall', 70, {hop: 1})],
  frogOn: [[MG[0].x + 0.05, 2.07, MG[0].z + 0.08], [MG[1].x + 0.05, 2.07, MG[1].z + 0.08]],
  cam: {pos: kf(t, [[T(7, 5), [MG[0].x + 0.35, 1.5, MG[0].z + 3.7]], [L(8), [MG[0].x + 0.35, 1.45, MG[0].z + 3.2]]]), look: [MG[0].x + 0.35, 1.2, MG[0].z], fov: 42, roll: -2},
  cast: {...MAGS({pose: 'shrug', face: 'sad'}, {pose: 'hush', face: 'worried'})}}));

// ===== 8. So Pharaoh had to call for Moses. (wide hall: Pharaoh slumped, the brothers come in)
sh(L(8), (t) => base({coc: 4, pop: popAt(t, T(8, 4), 'CALL FOR MOSES', '#ffd84a'), frogs: [F('hall', 70, {hop: 1}), F('throne', 12, {hop: 1})], frogOn: ON_KING.slice(0, 2),
  cam: {pos: kf(t, [[L(8), [TC.x + 0.9, 1.6, 4.4]], [L(9), [TC.x + 0.9, 1.55, 3.9]]]), look: [TC.x + 0.0, 1.15, -2.0], fov: 46},
  cast: {...KING({face: 'sad', pose: 'plead', look: 0.2}), ...BROS({face: 'calm'}, {face: 'calm'}), ...GUARDS({face: 'worried'})}}));
// ===== 9. [pharaoh] Pray to your God to take away the frogs. (Pharaoh close, pleading)
sh(L(9), (t) => base({coc: 11, ref: 'EXODUS 8:8', pop: popAt(t, T(9, 5), 'TAKE AWAY THE FROGS', '#7fe05a'), frogOn: ON_KING.slice(0, 2), frogs: [F('throne', 12, {hop: 1})],
  cam: KCLOSE(t, L(9), L(10), {dx: 0.3, d0: 3.5, d1: 3.1, roll: 2}),
  cast: {...KING({face: 'worried', pose: 'plead', talk: talk(t), look: -0.2})}}));
// ===== 10. [moses] You choose. When? (Moses close)
sh(L(10), (t) => base({coc: 11, ref: 'EXODUS 8:9', pop: popAt(t, T(10, 2), 'WHEN?', '#ffffff'), frogs: [F('hall', 40, {hop: 1})],
  cam: CLOSE(t, L(10), L(11), MO, {dx: 0.4, d0: 2.9, d1: 2.6, roll: -2}),
  cast: {...who('moses', MO.x, MO.z, {item: 'staff', pose: 'hold', face: 'calm', talk: talk(t), look: 0.3})}}));
// ===== 11. [pharaoh] Tomorrow. (Pharaoh close, decided)
sh(L(11), (t) => base({coc: 11, ref: 'EXODUS 8:10', pop: popAt(t, T(11, 0), 'TOMORROW', '#ffd84a'), frogOn: ON_KING.slice(0, 2), frogs: [F('throne', 12, {hop: 1})],
  cam: KCLOSE(t, L(11), L(12), {dx: -0.3, d0: 3.2, d1: 3.0}),
  cast: {...KING({face: 'determined', pose: 'point', talk: talk(t), look: 0.2})}}));
// ===== 12. Tomorrow. (the brothers look at each other)
sh(L(12), (t) => base({coc: 6, pop: popAt(t, T(12, 0), 'TOMORROW?!', '#ffffff'), frogs: [F('hall', 50, {hop: 1})],
  cam: {pos: kf(t, [[L(12), [(MO.x + AA.x) / 2, 1.45, MO.z + 3.6]], [T(12, 1), [(MO.x + AA.x) / 2, 1.45, MO.z + 3.2]]]), look: [(MO.x + AA.x) / 2, 1.2, MO.z], fov: 44, roll: 3},
  cast: {...BROS({face: 'shock', look: 0.6}, {face: 'shock', look: -0.6})}}));
// ===== 12b. He chose one more night with the frogs. (night: Pharaoh lying in bed buried in frogs)
sh(T(12, 1), (t) => base({loc: 'room', mood: 'night', coc: 6, pop: popAt(t, T(12, 3), 'ONE MORE NIGHT', '#ffd84a'), frogs: [F('bed', 10, {hop: 1}), F('room', 26, {hop: 1})],
  frogOn: [[BED.x + 0.12, 1.6, BED.z + 0.9]],
  cam: {pos: kf(t, [[T(12, 1), [BED.x + 0.2, 1.55, BED.z + 4.0]], [L(13), [BED.x + 0.2, 1.5, BED.z + 3.5]]]), look: [BED.x + 0.2, 1.0, BED.z + 0.3], fov: 46},
  cast: {...who('pharaoh', BED.x + 0.1, BED.z + 0.8, {y: 0.18, pose: 'sit', face: 'worried', motion: 'shiver', look: 0.1})}}));

// ===== 13. The next day, the frogs died. (street, morning: dead frogs everywhere)
sh(L(13), (t) => base({loc: 'street', coc: 3, ref: 'EXODUS 8:13', pop: popAt(t, T(13, 1), 'THE NEXT DAY', '#ffffff', T(13, 5)) ?? popAt(t, T(13, 5), 'DIED', '#ffffff'), frogs: [F('street', 80, {dead: true})],
  cam: {pos: kf(t, [[L(13), [0.4, 1.6, SZ + 5.2]], [T(13, 6), [0.4, 1.4, SZ + 4.4]]]), look: [0.4, 0.6, SZ], fov: 46, roll: -2},
  cast: {...who('e1', 0.5, SZ - 0.6, {pose: 'shrug', face: 'shock', look: 0})}}));
// ===== 13b. In heaps. (the Egyptians shovel dead frogs into heaps)
sh(T(13, 6), (t) => base({loc: 'street', coc: 4, pop: popAt(t, T(13, 7), 'IN HEAPS', '#7fe05a'), frogs: [F('heap', 110, {dead: true})], stink: 0.4,
  cam: {pos: kf(t, [[T(13, 6), [0.5, 1.9, SZ + 8.6]], [T(13, 8), [0.5, 1.8, SZ + 7.8]]]), look: [0.5, 0.8, SZ - 0.6], fov: 46},
  cast: {...who('e0', -0.9, SZ + 0.6, {pose: 'hold2', face: 'sad', look: 0.3}), ...who('e2', 1.9, SZ + 0.4, {pose: 'hold2', face: 'sad', look: -0.3})}}));
// ===== 13c. And the whole land stank. (wide: green stink lines, everyone holding their noses)
sh(T(13, 8), (t) => base({loc: 'street', coc: 2, ref: 'EXODUS 8:14', pop: popAt(t, T(13, 12), 'STINK!', '#9be05a'), frogs: [F('heap', 110, {dead: true})], stink: lerp(0.5, 1, k01(t, T(13, 8), T(13, 12))),
  cam: {pos: kf(t, [[T(13, 8), [0.5, 2.0, SZ + 7.8]], [L(14), [0.5, 2.6, SZ + 9.6]]]), look: [0.5, 0.9, SZ - 0.5], fov: 48},
  cast: {...who('e0', -0.9, SZ + 0.6, {pose: 'hush', face: 'worried', look: 0.3}), ...who('e1', 0.6, SZ + 1.0, {pose: 'hush', face: 'sad', look: 0}), ...who('e2', 1.9, SZ + 0.4, {pose: 'hush', face: 'worried', look: -0.3})}}));

// ===== 14. His magicians could make frogs. (callback: the hook framing)
sh(L(14), (t) => HOOK(t, true));
// ===== 14b. But only God could make them go away. (the hall clean again; Moses prays, gold rays, pull back wide)
sh(T(14, 5), (t) => {
  const k = sstep(k01(t, T(14, 5), END));
  return base({coc: lerp(5, 1, k), rays: 0.2 + 0.25 * k, pop: popAt(t, T(14, 6), 'ONLY GOD', '#ffd84a'), ref: 'EXODUS 8:13',
    cam: {pos: lerp3([TC.x - 0.6, 1.5, 2.8], [TC.x - 0.3, 2.3, 6.4], k), look: lerp3([MO.x + 0.3, 1.25, MO.z], [TC.x - 0.3, 1.2, -1.8], k), fov: lerp(44, 50, k)},
    cast: {...KING({face: 'shock', look: 0.2}), ...BROS({pose: 'pray', item: '', face: 'calm'}, {pose: 'pray', item: '', face: 'calm'}), ...MAGS({face: 'shock', pose: 'stand'}, {face: 'shock', pose: 'stand'}), ...GUARDS()}});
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
// a purple banner with a gold border, hung on a column
function bannerTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 384; const g = c.getContext('2d')!;
  g.fillStyle = '#5a2a8a'; g.fillRect(0, 0, 128, 384); g.strokeStyle = '#f2c23a'; g.lineWidth = 12; g.strokeRect(10, 6, 108, 360);
  g.fillStyle = '#f2c23a'; g.beginPath(); g.moveTo(64, 120); g.lineTo(88, 170); g.lineTo(64, 220); g.lineTo(40, 170); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Solomon's throne on a dais (court-local), facing +z, plus a red runner and banners
function buildThrone() {
  const G = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({color: '#efe2c2'}), gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')});
  const ivory = new THREE.MeshLambertMaterial({color: '#f8f0dc'}), purple = new THREE.MeshLambertMaterial({color: '#6a2a9a'}), red = new THREE.MeshLambertMaterial({color: '#b8262f'});
  const tz = TH.z;
  box(G, 3.4, 0.45, 2.6, stone, 0, 0.225, tz - 0.4); box(G, 3.5, 0.08, 2.7, gold, 0, 0.47, tz - 0.4);
  box(G, 2.4, 0.22, 0.45, stone, 0, 0.11, tz + 1.12);
  box(G, 1.2, 0.42, 0.62, ivory, 0, 0.45 + 0.21, tz - 0.65); box(G, 1.1, 0.08, 0.56, purple, 0, 0.45 + 0.46, tz - 0.65);
  box(G, 1.3, 1.95, 0.16, ivory, 0, 0.45 + 0.97, tz - 1.0); box(G, 1.42, 0.14, 0.22, gold, 0, 0.45 + 1.98, tz - 1.0);
  box(G, 0.1, 1.95, 0.2, gold, -0.66, 0.45 + 0.97, tz - 1.0); box(G, 0.1, 1.95, 0.2, gold, 0.66, 0.45 + 0.97, tz - 1.0);
  for (const sx of [-0.66, 0.66]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), gold); b.position.set(sx, 0.45 + 2.1, tz - 1.0); G.add(b); }
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 8), gold); top.position.set(0, 0.45 + 2.26, tz - 1.0); G.add(top);
  const run = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 9.5), red); run.rotation.x = -Math.PI / 2; run.position.set(0, 0.012, tz + 5.9); run.receiveShadow = true; G.add(run);
  const bt = egyptBanner();
  for (const sx of [-2.4, 2.4]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.0), new THREE.MeshLambertMaterial({map: bt, side: THREE.DoubleSide})); b.position.set(sx, 3.9, -6.1); G.add(b); }
  return G;
}
// the sword: hilt at the origin, blade hanging down
function buildSword() {
  const G = new THREE.Group();
  const steel = new THREE.MeshLambertMaterial({color: '#dfe6ee', emissive: new THREE.Color('#202830')}), gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')});
  box(G, 0.07, 0.82, 0.02, steel, 0, -0.47, 0); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), steel); tip.rotation.z = Math.PI; tip.position.y = -0.94; G.add(tip);
  box(G, 0.34, 0.05, 0.06, gold, 0, -0.04, 0); box(G, 0.05, 0.2, 0.05, new THREE.MeshLambertMaterial({color: '#5a3418'}), 0, 0.08, 0);
  const pm = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), gold); pm.position.y = 0.2; G.add(pm);
  return G;
}

// ---------------- NEW props ----------------
const lamb = (c: string, o: any = {}) => new THREE.MeshLambertMaterial({color: c, ...o});
// Pharaoh's bed (room-local), along x, plus a clay bread oven against the back wall
function buildBedOven() {
  const G = new THREE.Group();
  const wood = lamb('#7a4a26'), gold = lamb('#e8b03a', {emissive: new THREE.Color('#5a3a00')}), linen = lamb('#f6f0e0');
  const bx = BED.x - RM.x, bz = BED.z;
  box(G, 2.3, 0.36, 1.15, wood, bx, 0.18, bz); box(G, 2.35, 0.06, 1.2, gold, bx, 0.38, bz);
  box(G, 2.2, 0.18, 1.05, linen, bx, 0.5, bz);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#2f5ba0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e8b03a'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 128);
  const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
  box(G, 1.4, 0.06, 1.1, lamb('#ffffff', {map: bt}), bx + 0.35, 0.61, bz);
  const pil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), linen); pil.scale.set(1, 0.4, 1.4); pil.position.set(bx - 0.82, 0.64, bz); G.add(pil);
  box(G, 0.12, 1.1, 1.2, gold, bx - 1.16, 0.55, bz);
  // oven: clay dome on a round base with a glowing mouth facing +z
  const ox = OVEN.x - RM.x, oz = OVEN.z;
  const clay = lamb('#c06a3c');
  const base0 = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.3, 24), lamb('#a85a32')); base0.position.set(ox, 0.15, oz); G.add(base0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.66, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), clay); dome.scale.set(1, 1.05, 1); dome.position.set(ox, 0.3, oz); G.add(dome);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), new THREE.MeshBasicMaterial({color: new THREE.Color(0.85, 0.32, 0.08)})); mouth.position.set(ox, 0.5, oz + 0.64); mouth.rotation.x = -0.25; mouth.layers.set(NOINK); G.add(mouth);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 8, 20), lamb('#8a4426')); rim.position.set(ox, 0.5, oz + 0.645); rim.rotation.x = -0.25; G.add(rim);
  const wood2 = lamb('#6a3a1a'); for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), wood2); l.rotation.z = Math.PI / 2; l.position.set(ox + 0.95, 0.06 + (i % 2) * 0.09, oz + 0.2 - i * 0.12); G.add(l); }
  const tr = new THREE.Group(); box(tr, 0.9, 0.25, 0.5, wood, 0, 0.55, 0); box(tr, 0.8, 0.05, 0.4, lamb('#efd9a8'), 0, 0.66, 0); for (const sx of [-0.38, 0.38]) box(tr, 0.06, 0.45, 0.06, wood, sx, 0.22, 0); tr.position.set(ox - 1.4, 0, oz + 0.1); G.add(tr);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}
// Egyptian banners: blue + gold stripes and a lotus
function egyptBanner() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 384; const g = c.getContext('2d')!;
  g.fillStyle = '#1f4a9a'; g.fillRect(0, 0, 128, 384); g.fillStyle = '#e8b03a'; for (let y = 20; y < 384; y += 60) g.fillRect(0, y, 128, 14);
  g.fillStyle = '#f6efdc'; g.beginPath(); g.moveTo(64, 140); g.quadraticCurveTo(30, 190, 64, 240); g.quadraticCurveTo(98, 190, 64, 140); g.fill();
  g.fillStyle = '#3fb8a8'; g.beginPath(); g.moveTo(64, 240); g.quadraticCurveTo(20, 230, 24, 180); g.quadraticCurveTo(50, 210, 64, 240); g.moveTo(64, 240); g.quadraticCurveTo(108, 230, 104, 180); g.quadraticCurveTo(78, 210, 64, 240); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// palm tree
function palm(h: number) {
  const P = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, h, 8), lamb('#8a5a32')); tr.position.y = h / 2; tr.rotation.z = 0.08; P.add(tr);
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 64; const g = lc.getContext('2d')!;
  g.fillStyle = '#2f8a3a'; g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(128, -6, 256, 30); g.quadraticCurveTo(128, 70, 0, 32); g.fill();
  g.strokeStyle = '#1f5a26'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(256, 30); g.stroke(); for (let x = 20; x < 240; x += 18) { g.beginPath(); g.moveTo(x, 31); g.lineTo(x + 10, 8 + (x % 3)); g.moveTo(x, 31); g.lineTo(x + 10, 56); g.stroke(); }
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), new THREE.MeshLambertMaterial({map: lt, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); l.geometry.translate(1.3, 0, 0); l.position.y = h; l.rotation.set(0, (k / 8) * Math.PI * 2, -0.4); l.layers.set(NOINK); P.add(l); }
  return P;
}
// the Nile: sand banks, shader water (blue -> red with uBlood), reeds, palms, far pyramids
function buildNile() {
  const G = new THREE.Group();
  const sc = document.createElement('canvas'); sc.width = sc.height = 512; const g = sc.getContext('2d')!;
  g.fillStyle = '#e2bf82'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ['#d4ab6a', '#efd29a', '#c99e5e', '#f4dca8'][i % 4]; g.fillRect((i * 97.3) % 512, (i * 57.1 + (i % 7) * 13) % 512, 2 + (i % 3), 2); }
  g.strokeStyle = 'rgba(150,105,55,0.35)'; g.lineWidth = 2; for (let y = 10; y < 512; y += 22) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 4); g.stroke(); }
  const st = new THREE.CanvasTexture(sc); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(50, 30); st.colorSpace = THREE.SRGBColorSpace;
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(300, 180), lamb('#ffffff', {map: st})); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.004, 60); sand.receiveShadow = true; G.add(sand);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(300, 1.2), lamb('#a8834a')); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.008, 2.3); G.add(wet);
  const wet2 = wet.clone(); wet2.position.z = 14.6; G.add(wet2);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(300, 12, 1, 1), new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, uBlood: {value: 0}},
    vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vW; uniform float uT; uniform float uBlood;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float edge = min(vU.y, 1.0 - vU.y);
        float deep = smoothstep(0.0, 0.35, edge);
        vec3 sh = mix(vec3(0.25,0.72,0.78), vec3(0.85,0.16,0.12), uBlood);
        vec3 dp = mix(vec3(0.05,0.32,0.62), vec3(0.5,0.02,0.04), uBlood);
        vec3 c = mix(sh, dp, deep);
        vec2 p = vW.xz * vec2(0.35, 0.9) + vec2(uT * 0.25, 0.0);
        float nn = n(p) * 0.6 + n(p * 2.3 + 7.0) * 0.4;
        float line = smoothstep(0.06, 0.0, abs(fract(nn * 5.0) - 0.5) - 0.42);
        c = mix(c, c * 0.62, line * 0.55 * deep);
        float gl = step(0.985, h(floor(vW.xz * 9.0 + vec2(floor(uT * 3.0), 0.0)))) * deep * (1.0 - uBlood * 0.7);
        c += vec3(1.0, 0.95, 0.8) * gl * 0.8;
        float foam = smoothstep(0.05, 0.0, edge) + smoothstep(0.1, 0.0, abs(edge - 0.06 - sin(vW.x * 1.3 + uT * 2.0) * 0.012)) * 0.5;
        c = mix(c, mix(vec3(0.95,0.98,1.0), vec3(0.95,0.7,0.65), uBlood), clamp(foam, 0.0, 1.0) * 0.8);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, 8.6); water.layers.set(NOINK); G.add(water);
  G.userData.water = water;
  // reeds
  const reedM = lamb('#4f9a3a'), reedM2 = lamb('#7ab84a'), head = lamb('#8a5a32');
  const reedClump = (x: number, z: number, s = 1) => { const R = new THREE.Group(); for (let i = 0; i < 9; i++) { const hh = (0.9 + ((i * 37) % 10) / 10) * s; const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, hh, 5), i % 2 ? reedM : reedM2); r.position.set(Math.cos(i * 2.3) * 0.25 * s, hh / 2, Math.sin(i * 2.3) * 0.18 * s); r.rotation.z = Math.cos(i * 1.7) * 0.15; r.rotation.x = Math.sin(i * 1.3) * 0.12; R.add(r); if (i % 3 === 0) { const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 6), head); hd.position.set(r.position.x, hh, r.position.z); R.add(hd); } } R.position.set(x, 0, z); G.add(R); };
  for (const [x, z, s] of [[-7, 2.6, 1.2], [-5.2, 2.9, 1], [5.5, 2.7, 1.1], [7.6, 2.5, 1.3], [-11, 2.8, 1.2], [11, 2.8, 1], [-3.8, 14.2, 1.4], [-1, 14.3, 1.2], [2.4, 14.1, 1.5], [6, 14.4, 1.3], [-8.5, 14.2, 1.5], [9.5, 14.3, 1.2]] as [number, number, number][]) reedClump(x, z, s);
  for (const [x, z, h] of [[-9, 18, 6.5], [-4.5, 20, 7.5], [-1.2, 17.5, 5.8], [3.5, 19, 7.2], [7.5, 17.8, 6.2], [12, 21, 7.8], [-14, 21, 7], [17, 18, 6.4], [-6.5, -4.5, 6.8], [7, -5, 7.2]] as [number, number, number][]) { const p = palm(h); p.position.set(x, 0, z); G.add(p); }
  const pyr = lamb('#e9c88a');
  for (const [x, z, s] of [[-30, 110, 26], [8, 125, 34], [42, 105, 20]] as [number, number, number][]) { const m = new THREE.Mesh(new THREE.ConeGeometry(s * 0.72, s, 4), pyr); m.rotation.y = Math.PI / 4; m.position.set(x, s / 2 - 0.5, z); G.add(m); }
  G.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  return G;
}
// --- 2D inked cards / sprites ---
function snakeTex(kind: 'a' | 'm', seed = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d')!;
  const body = kind === 'a' ? '#b8862a' : seed % 2 ? '#4a9a3a' : '#6aa83a', belly = kind === 'a' ? '#f2d27a' : '#d8e07a', spot = kind === 'a' ? '#6a4a1a' : '#2a5a22';
  g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(40, 290); g.bezierCurveTo(20, 250, 200, 270, 200, 225); g.bezierCurveTo(200, 180, 60, 200, 70, 150); g.bezierCurveTo(78, 105, 150, 110, 150, 70); };
  g.strokeStyle = '#1a120e'; g.lineWidth = 46; path(); g.stroke();
  g.strokeStyle = body; g.lineWidth = 34; path(); g.stroke();
  g.strokeStyle = belly; g.lineWidth = 10; g.beginPath(); g.moveTo(46, 284); g.bezierCurveTo(30, 256, 190, 276, 192, 228); g.stroke();
  g.fillStyle = spot; for (let i = 0; i < 9; i++) { const tt = i / 9; const x = 60 + Math.sin(tt * 9) * 60 + 50, y = 280 - tt * 190; g.beginPath(); g.ellipse(x, y, 7, 5, 0.5, 0, 7); g.fill(); }
  // head
  g.fillStyle = body; g.strokeStyle = '#1a120e'; g.lineWidth = 7; g.beginPath(); g.ellipse(160, 56, 42, 28, -0.15, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(170, 44, 11, 12, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1a120e'; g.beginPath(); g.ellipse(173, 45, 4, 7, 0, 0, 7); g.fill();
  g.strokeStyle = '#d82a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(198, 66); g.lineTo(222, 70); g.lineTo(232, 62); g.moveTo(222, 70); g.lineTo(232, 78); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function frogTex(dead: boolean) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 112; const g = c.getContext('2d')!;
  g.lineJoin = 'round'; g.strokeStyle = '#141a0e'; g.lineWidth = 6;
  const body = dead ? '#8aa070' : '#4fb83a', belly = dead ? '#d8dcb0' : '#c8ec7a';
  if (!dead) {
    g.fillStyle = body; g.beginPath(); g.ellipse(30, 86, 22, 14, -0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(98, 86, 22, 14, 0.4, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(64, 70, 42, 32, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = belly; g.beginPath(); g.ellipse(64, 84, 24, 15, 0, 0, 7); g.fill();
    for (const ex of [44, 84]) { g.fillStyle = body; g.beginPath(); g.arc(ex, 38, 17, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, 37, 11, 0, 7); g.fill(); g.fillStyle = '#141a0e'; g.beginPath(); g.arc(ex + 2, 38, 6, 0, 7); g.fill(); }
    g.strokeStyle = '#141a0e'; g.lineWidth = 4; g.beginPath(); g.arc(64, 62, 18, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = '#2f7a26'; for (const [x, y] of [[50, 62], [80, 60], [64, 52]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  } else {
    g.fillStyle = belly; g.beginPath(); g.ellipse(64, 72, 44, 28, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = body; for (const [x, y, a] of [[22, 52, -0.8], [106, 52, 0.8], [30, 98, 0.6], [98, 98, -0.6]] as [number, number, number][]) { g.beginPath(); g.ellipse(x, y, 16, 8, a, 0, 7); g.fill(); g.stroke(); }
    g.strokeStyle = '#141a0e'; g.lineWidth = 4; for (const ex of [48, 80]) { g.beginPath(); g.moveTo(ex - 7, 62); g.lineTo(ex + 7, 76); g.moveTo(ex + 7, 62); g.lineTo(ex - 7, 76); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stinkTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d')!;
  g.lineCap = 'round'; for (const [x, w, col] of [[40, 14, '#141a0e'], [40, 7, '#9be05a'], [88, 14, '#141a0e'], [88, 7, '#7fc84a']] as [number, number, string][]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let y = 240; y > 20; y -= 6) g.lineTo(x + Math.sin(y * 0.06 + x) * 14, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// frog zones (street-group local): [x0, x1, z0, z1, y]
const ZONES: Record<string, [number, number, number, number, number][]> = {
  hall: [[TC.x - 3.2, TC.x + 3.4, -2.6, 3.6, 0.0]],
  throne: [[TC.x - 1.4, TC.x + 1.4, TH.z + 0.6, TH.z + 1.25, 0.47], [TC.x - 1.1, TC.x + 1.1, TH.z + 1.25, TH.z + 1.38, 0.22]],
  room: [[RM.x - 3.6, RM.x + 3.6, -1.4, 3.6, 0.0]],
  bed: [[BED.x - 0.9, BED.x + 1.0, BED.z - 0.45, BED.z + 0.5, BED.top]],
  oven: [[OVEN.x - 0.18, OVEN.x + 0.18, OVEN.z - 0.12, OVEN.z + 0.12, 0.97], [OVEN.x - 0.7, OVEN.x + 0.7, OVEN.z + 0.75, OVEN.z + 1.6, 0.0], [OVEN.x - 0.5, OVEN.x + 0.5, OVEN.z + 0.5, OVEN.z + 0.6, 0.3]],
  street: [[-5, 6, 0.6, 7.5, 0.0]],
  bank: [[NL.x - 6, NL.x + 6, NL.z + 1.6, NL.z + 2.6, 0.0], [NL.x - 5, NL.x + 5, NL.z - 1.5, NL.z + 1.6, 0.0]],
};
const HEAPS: [number, number, number][] = [[-1.6, SZ - 1.0, 0.9], [1.3, SZ - 1.4, 1.1], [3.6, SZ - 0.6, 0.8], [-3.6, SZ - 0.8, 0.8]];
const NFROG = 120;
const FPOS: Record<string, V3[]> = {};
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
for (const [zn, rects] of Object.entries(ZONES)) {
  const area = rects.map((r) => (r[1] - r[0]) * (r[3] - r[2]));
  const tot = area.reduce((a, b) => a + b, 0);
  FPOS[zn] = Array.from({length: NFROG}, (_, i) => {
    let u = rnd(i, 1) * tot, j = 0; while (j < rects.length - 1 && u > area[j]) { u -= area[j]; j++; }
    const r = rects[j]; return [lerp(r[0], r[1], rnd(i, 2)), r[4], lerp(r[2], r[3], rnd(i, 3))] as V3;
  });
}
FPOS.heap = Array.from({length: NFROG}, (_, i) => { const hp = HEAPS[i % HEAPS.length]; const rr = Math.sqrt(rnd(i, 4)) * hp[2]; const a = rnd(i, 5) * 6.283; return [hp[0] + Math.cos(a) * rr, Math.max(0, (hp[2] - rr) * 0.75) , hp[1] + Math.sin(a) * rr * 0.6] as V3; });


// ---------------- world ----------------
class TempleWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  nile!: THREE.Group; water!: THREE.Mesh; winSky: any = null; beam: THREE.Object3D | null = null;
  snakeM: THREE.Mesh[] = []; rodM: THREE.Mesh[] = [];
  frogS: THREE.Sprite[] = []; stinkS: THREE.Sprite[] = [];
  frogMat!: THREE.SpriteMaterial; deadMat!: THREE.SpriteMaterial;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches, cushions and rugs in the middle of the court
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const thr = buildThrone(); thr.position.set(TC.x, 0, TC.z); this.street.add(thr);
    // the dining room: locations9 room in day light with the widow's vessels hidden, plus the feast table
    const room = buildRoom(glowTex()); room.position.set(RM.x, 0, RM.z); this.street.add(room);
    const ud = room.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (ud[k]) ud[k].visible = false;
    room.traverse((o) => { o.castShadow = false; });
    room.add(buildBedOven());
    for (const o of room.children) { const m = (o as THREE.Mesh).material as any; if (!m) continue; if (Math.abs(o.position.z + 4.6) < 0.01 && m.map) this.winSky = m; if (m.blending === THREE.AdditiveBlending && (o as any).geometry?.parameters?.width === 1.3) this.beam = o; }
    this.nile = buildNile(); this.nile.position.set(NL.x, 0, NL.z); this.street.add(this.nile); this.water = this.nile.userData.water;
    // snakes (2D cards standing on the floor) and rods (lying sticks)
    const sTex = [snakeTex('a'), snakeTex('m', 1), snakeTex('m', 2)];
    for (let i = 0; i < 3; i++) { const geo = new THREE.PlaneGeometry(0.62, 0.78); geo.translate(0, 0.39, 0); const m = new THREE.Mesh(geo, cardShade(new THREE.MeshLambertMaterial({map: sTex[i], transparent: true, alphaTest: 0.5, side: THREE.DoubleSide}))); m.layers.set(NOINK); m.castShadow = true; this.street.add(m); this.snakeM.push(m); }
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), new THREE.MeshLambertMaterial({color: '#9a6a3a'})); m.castShadow = true; this.street.add(m); this.rodM.push(m); }
    this.frogMat = new THREE.SpriteMaterial({map: frogTex(false), alphaTest: 0.5, transparent: true});
    this.deadMat = new THREE.SpriteMaterial({map: frogTex(true), alphaTest: 0.5, transparent: true});
    for (let i = 0; i < NFROG * 2 + 6; i++) { const sp = new THREE.Sprite(this.frogMat); sp.center.set(0.5, 0.05); sp.layers.set(NOINK); this.street.add(sp); this.frogS.push(sp); }
    const stt2 = stinkTex();
    for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: stt2, transparent: true, depthWrite: false})); sp.center.set(0.5, 0); sp.layers.set(NOINK); this.street.add(sp); this.stinkS.push(sp); }
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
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
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir;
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
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    const lk = st.cam.look;
    this.sun.position.set(lk[0] + spos[0], spos[1], lk[2] + spos[2] + 3);
    this.sun.target.position.set(lk[0], 0, lk[2]);
    this.sun.intensity = 1;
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
    if (st.mood === 'night') {
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(RM.x + 1.2, 2.3, RM.z - 1.5)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.55, 0.34, 0.12); TONE.uWarmR.value = 7;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = st.mood === 'night' ? 0.35 : 1;
    // ---- water, snakes, rods, frogs, stink ----
    const wm = this.water.material as THREE.ShaderMaterial; wm.uniforms.uT.value = t; wm.uniforms.uBlood.value = st.blood ?? 0;
    const camYaw = (x: number, z: number) => Math.atan2(st.cam.pos[0] - x, st.cam.pos[2] - z);
    this.snakeM.forEach((m, i) => { m.visible = false; });
    let ai = 0, mi = 1;
    for (const sn of st.snakes ?? []) {
      const idx = sn.kind === 'a' ? (ai++, 0) : mi++; const m = this.snakeM[Math.min(idx, 2)]; if (!m) continue;
      m.visible = true; m.position.set(sn.x, 0.01, sn.z); const sw = Math.sin(t * 3 + idx) * 0.05;
      m.scale.set(sn.s * (sn.kind === 'a' ? 1.2 : 1) * (1 + sw), sn.s * (sn.kind === 'a' ? 1.2 : 1), 1);
      m.rotation.set(0, camYaw(sn.x, sn.z), 0);
      if (idx > 0) m.scale.x *= -1;
    }
    this.rodM.forEach((m, i) => { const r = (st.rods ?? [])[i]; m.visible = !!r; if (r) { m.position.set(r[0], 0.04, r[1]); m.rotation.set(0, r[2], Math.PI / 2); } });
    const night = st.mood === 'night';
    if (this.winSky) this.winSky.color.setRGB(...(night ? [0.12, 0.16, 0.42] : [1.3, 1.3, 1.3]) as V3);
    if (this.beam) this.beam.visible = !night;
    this.frogMat.color.setScalar(night ? 0.55 : 1); this.deadMat.color.setScalar(1);
    let fi = 0;
    const place = (p: V3, dead: boolean, hop: number, i: number, sz = 0.3) => {
      const sp = this.frogS[fi++]; if (!sp) return; sp.visible = true; sp.material = dead ? this.deadMat : this.frogMat;
      const hp = hop ? Math.pow(Math.max(0, Math.sin(t * 5.5 + i * 1.7)), 3) * 0.16 : 0;
      sp.position.set(p[0], p[1] + hp, p[2]); const s = sz * (dead ? 1.25 : 1) * (0.8 + rnd(i, 9) * 0.45); sp.scale.set(s, s * 0.875, 1);
    };
    for (const fz of st.frogs ?? []) { const P = FPOS[fz.zone]; if (!P) continue; for (let i = 0; i < Math.min(fz.n, NFROG); i++) place(P[i], !!fz.dead, fz.hop ?? 0, i + fz.zone.length * 13); }
    (st.frogOn ?? []).forEach((p, i) => place(p, false, 0, i, 0.34));
    for (; fi < this.frogS.length; fi++) this.frogS[fi].visible = false;
    this.stinkS.forEach((sp, i) => { const k = st.stink ?? 0; sp.visible = k > 0.01; if (!sp.visible) return; const hp = HEAPS[i % HEAPS.length]; const ph = (t * 0.6 + i * 0.37) % 1;
      sp.position.set(hp[0] + (i % 3 - 1) * 0.35, 0.4 + ph * 1.2, hp[1] + 0.2); sp.scale.set(0.85, 1.7, 1); (sp.material as THREE.SpriteMaterial).opacity = k * Math.sin(ph * Math.PI); });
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
      if (!a.lie && (a.y === undefined || Math.abs(a.y) < 0.01)) { blob.visible = true; blob.position.set(a.x, 0.02, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
  // the Nile, camera looking +z: sun behind the camera
  nile: {lit: [1.6, 1.48, 1.3], shd: [0.6, 0.6, 0.92], tint: [1.0, 0.97, 0.95], zen: [0.12, 0.36, 0.9], hor: [0.66, 0.84, 1.0], fog: '#cfe0f0', fogNear: 60, fogFar: 300,
    cloud: [1, 1, 1], cloudAmt: 0.8, sunCol: [1, 0.9, 0.7], sunAmt: 0.6, sunDir: [-0.3, 0.6, -0.7], sunPos: [-8, 16, -13], sat: 1.15},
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
  const world = useMemo(() => new TempleWorld(), []);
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
const Book: React.FC<{k: number; n: boolean; t: number}> = ({k, n, t}) => {
  const sc = 0.7 + 0.3 * sstep(k);
  const lines = Array.from({length: 11});
  return (
    <div style={{position: 'absolute', left: 140, top: 470, width: 800, height: 640, opacity: Math.min(1, k * 2), transform: 'scale(' + sc + ') rotate(-2deg)', transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', left: 30, top: 0, width: 740, height: 640, background: 'linear-gradient(180deg,#f8ecd0,#ecd9ae)', border: '8px solid #141014', borderRadius: 10, boxShadow: '0 14px 0 rgba(0,0,0,0.3)', overflow: 'hidden'}}>
        <div style={{textAlign: 'center', marginTop: 26, fontFamily: 'Poppins', fontWeight: 700, fontSize: 54, color: '#5a2a8a'}}>THE BOOK OF ESTHER</div>
        <div style={{textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, color: '#8a6a40', marginBottom: 14}}>10 CHAPTERS · 167 VERSES</div>
        {lines.map((_, i) => <div key={i} style={{height: 12, margin: '17px 56px', width: 600 - ((i * 53) % 140), background: '#8a7050', borderRadius: 6, opacity: 0.55}} />)}
      </div>
      {[0, 770].map((x) => <div key={x} style={{position: 'absolute', left: x, top: -20, width: 30, height: 680, background: '#b07a40', border: '7px solid #141014', borderRadius: 14}} />)}
      {n ? <div style={{position: 'absolute', left: 150, top: 250, padding: '18px 34px', background: '#fff', border: '9px solid #c0222a', borderRadius: 18, transform: 'rotate(-8deg)', fontFamily: 'Poppins', fontWeight: 700, fontSize: 70, color: '#c0222a', whiteSpace: 'nowrap'}}>"GOD" = 0 TIMES</div> : null}
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const FrogsEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  const pov = s.pov ?? 0;
  const filt = [s.gray ? `grayscale(${s.gray}) contrast(1.15)` : '', pov > 0.01 ? `blur(${(pov * 26).toFixed(1)}px) brightness(${(1 - pov * 0.3).toFixed(3)}) saturate(${(1 - pov * 0.5).toFixed(3)})` : ''].join(' ').trim();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: filt || undefined, transform: pov > 0.01 ? `scale(${1 + pov * 0.06})` : undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.mood === 'night' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 45%, rgba(190,190,235,1) 0%, rgba(80,85,150,1) 75%)'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
