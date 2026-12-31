// Episode 80: Paul at Athens and the altar TO THE UNKNOWN GOD (Acts 17:16-34), engine = Ephesus.tsx (ep 60) with a new storyboard: agora = locations17 gate plaza + NEW altar / statues / bench, Areopagus council = the Ephesus theatre.
// Older header: Episode 54: Simon the sorcerer tries to buy the power of the Holy Ghost (Acts 8:9-24), engine = Escape.tsx (ep 52). Older header: Episode 51: The four lepers at the gate of Samaria find the Syrian camp empty (2 Kings 6:24-25, 7:3-16), ~54 s, Formula v3.
// Engine from Nehemiah.tsx (Nain/Well engine): Samaria = the locations17 walled city with the wall whole (st.wall 1), night torches + CSS night overlay;
// the Syrian camp = the locations15 Mamre tents + NEW extra cone tents, campfires and 2D inked horse / donkey cards tied to a tether line (loc 'camp');
// the king's hall = the Shushan throne room at PAL (-150, 0). Lepers = costumes with `spots`.
//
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
import {TONE, CHAR, twoTone} from './shade';
import {cardShade, CARD_K} from './cardshade';
import {drawChar, POSES2, CW, CH, Costume, Face2} from './toon2';
import {Sheep, groundH, box, lumpyRock, rockTex, palm, leafTex} from './locations12';
import {buildMamre, DOOR} from './locations15';
import {buildNahor, makeCamel, setCamel, Camel, WELL, WH, TR, GATE} from './locations17';
import timing from '../../public/episodes/80-athens/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/80-athens/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const ATH_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const gH = (x: number, z: number) => (x < -100 ? 0 : groundH(x, z));

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  paul: {body: '#8a3a2a', body2: '#efe0bc', long: 1.45, belt: '#3b2a20', hair: '#4a3a2a', beard: '#4a3a2a', mustache: '#4a3a2a'} as Costume,
  seller: {body: '#56687e', body2: '#e8dcc0', long: 1.45, belt: '#d4d8e2', wrap: '#e6e8ee', hair: '#2a1a12', beard: '#2a1a12', mustache: '#2a1a12'} as Costume,
  // the philosophers (Epicureans + Stoics, v18): white and cream robes, long beards
  t1: {body: '#f2ede2', body2: '#d8c8a8', long: 1.5, belt: '#3f5aa8', sash: '#3f5aa8', old: true, beard: '#d8d4cc', mustache: '#d8d4cc'} as Costume,
  t2: {body: '#d8c49a', body2: '#f2e8d2', long: 1.5, belt: '#8a2a2a', sash: '#8a2a2a', hair: '#3b2a20', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  t3: {body: '#e8e2f0', body2: '#c8bcd8', long: 1.5, belt: '#2f7f6a', sash: '#2f7f6a', old: true, beard: '#8a8278', mustache: '#8a8278'} as Costume,
  dion: {body: '#2f4a8a', body2: '#f1e6cc', long: 1.5, belt: '#e2a83a', sash: '#e2a83a', old: true, beard: '#e2ddd4', mustache: '#e2ddd4'} as Costume,
  damaris: {body: '#c2453f', body2: '#f6e2b8', long: 1.55, belt: '#e2a83a', hood: '#f2d2a6', lashes: true} as Costume,
  woman: {body: '#3f5aa8', body2: '#f1e6cc', long: 1.55, belt: '#e2a83a', hood: '#e6d2a6', lashes: true} as Costume,
  b1: {body: '#7a5a3a', body2: '#efe0bc', long: 1.45, belt: '#3b2a20', wrap: '#e6d2a6', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  b2: {body: '#5a6a4a', body2: '#efe0bc', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#2a1a12', goatee: '#2a1a12'} as Costume,
  b3: {body: '#a83a3a', body2: '#f1e6cc', stripes: true, long: 1.45, belt: '#2f6fa8', hair: '#2a1a12', goatee: '#2a1a12', mustache: '#2a1a12'} as Costume,
  b5: {body: '#d0782e', body2: '#f6e2b8', long: 1.45, belt: '#5a3418', wrap: '#f2e8d2', beard: '#e2ddd4', mustache: '#e2ddd4', old: true} as Costume,
  w2: {body: '#2f7f6a', body2: '#f1e6cc', long: 1.55, belt: '#c2453f', hood: '#f2d2a6', lashes: true} as Costume,
};
const CAST_KEYS = Object.keys(COST);
// council extras on the tiers: robed Athenians
const XCOST: Costume[] = [
  {body: '#f2ede2', body2: '#d8c8a8', long: 1.5, belt: '#3f5aa8', old: true, beard: '#d8d4cc'}, {body: '#a83a3a', body2: '#f1e6cc', long: 1.45, belt: '#2f6fa8', hair: '#2a1a12', beard: '#2a1a12'},
  {body: '#d8c49a', body2: '#f2e8d2', long: 1.5, belt: '#8a2a2a', hair: '#3b2a20', beard: '#3b2a20'}, {body: '#5a6a4a', body2: '#efe0bc', long: 1.45, belt: '#2a1a12', hair: '#2a1a12', goatee: '#2a1a12'},
  {body: '#e8e2f0', body2: '#c8bcd8', long: 1.5, belt: '#2f7f6a', old: true, beard: '#8a8278'}, {body: '#2f7f6a', body2: '#f1e6cc', long: 1.55, belt: '#c2453f', hood: '#f2d2a6', lashes: true},
  {body: '#6a2a7a', body2: '#efe0bc', long: 1.45, belt: '#e2a83a', hair: '#1e1610', beard: '#1e1610'}, {body: '#f4f0e6', body2: '#e0d4b8', long: 1.5, belt: '#c9a23a', wrap: '#f2e8d2', beard: '#5a4a3a'},
  {body: '#2f6fa8', body2: '#efe0bc', long: 1.45, belt: '#3b2a20', wrap: '#f2e8d2', beard: '#5a4a3a'}, {body: '#b8623a', body2: '#f1e6cc', long: 1.55, belt: '#2f5ba0', hood: '#d8c8a8', lashes: true},
] as Costume[];

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type CamelSt = {f: 'camp' | 'road' | 'well' | 'home' | 'none'; k?: number; drink?: number; kneel?: number; rider?: boolean; look?: number};
type MobSt = {mode: 'shout' | 'confused' | 'calm' | 'laugh' | 'chat' | 'listen'; n?: number};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number; sepia?: number;
  rays?: number; ref?: string;
  sparkle?: {at: V3; k: number; s?: number};
  holy?: number; holyAt?: [number, number];
  camels?: CamelSt; water?: number; jar?: boolean;
  bier?: {x: number; z: number; walk?: boolean};
  wall?: number; fox?: {x: number; z: number; hop?: number}; night?: number; smoke?: number;
  lt?: number; popY?: number; rear?: number;
  basket?: {y: number; sway?: number}; hbasket?: boolean; flash?: number; list?: number; listEnd?: number; dict?: number;
  mob?: MobSt; clock?: number; poet?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'wall', mood: 'day', shake: 0, coc: 0, cast: {}, camels: {f: 'none'}, water: 0.35, wall: 1, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);

// positions (legacy constants kept so the world code still compiles)
const PAL = {x: -150, z: 0};
const JAR = {x: 200, z: 200};
const BH = 0.95;
const BLD: [number, number][] = [];
const FIRE = {x: 1.6, z: 3.2};
const HORSES: [number, number, number][] = [[8.6, 2.3, 0], [10.0, 2.6, 0], [11.4, 2.3, 0], [12.9, 2.6, 1], [14.1, 2.3, 1]];
const y0 = (p: {x: number; z: number}) => gH(p.x, p.z);
const NSIT = {x: PAL.x - 5.2, z: -1.7};
const WX = 49.7;
const WB = gH(WX, GATE.z) - 0.12;
const WY = WB + 3.45;
const WFZ = GATE.z + 0.56;
const BZ = GATE.z + 1.12;
const BG = gH(WX, BZ);
const HB = {x: PAL.x - 4.2, z: 0.4};
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, hy = 1.25, push = 0.35, y00?: number): {pos: V3; look: V3} => {
  const g = y00 ?? y0(p);
  return {pos: kf(t, [[t0, [p.x + dx, g + hy + 0.07, p.z + d]], [t1, [p.x + dx * 0.85, g + hy + 0.07, p.z + d - push]]]), look: [p.x + dx * 0.1, g + hy, p.z]};
};
const CITY = (o: Partial<State>): State => base({loc: 'wall', mood: 'day', ...o});
const on = (x: number, z: number, o: Partial<CastSt>): CastSt => ({x, z, y: gH(x, z), ...o} as CastSt);

// ---- the agora of Athens = the plaza in front of the locations17 city gate (GATE 56,-10) ----
const ST = {x: 51.6, z: -7.5};                 // a market stall of little idols
const SL = {x: 53.0, z: -6.7};                 // the stall keeper
const PP = {x: 57.6, z: -6.2};                 // Paul talking in the market
export const ALT = {x: 61.6, z: -7.3};         // the altar TO THE UNKNOWN GOD (front face toward +z)
export const BENCH = {x: 63.4, z: -4.6};       // marble bench where Paul waits
// statues on pedestals around the agora: [x, z, variant]
export const STATS: [number, number, number][] = [[45.2, -8.3, 0], [48.4, -8.9, 1], [65.0, -8.7, 2], [68.2, -8.2, 3], [71.0, -6.4, 4], [42.8, -5.8, 5]];
const LIS: [string, number, number][] = [['b1', 56.5, -4.9], ['woman', 56.8, -4.4], ['b2', 58.7, -5.0], ['w2', 59.4, -6.0]];
const listeners = (o: (i: number) => Partial<CastSt> = () => ({})): Record<string, CastSt> =>
  Object.fromEntries(LIS.map(([k, x, z], i) => [k, on(x, z, {pose: 'stand', face: 'calm', seed: 70 + i, look: (PP.x - x) * 0.3, ...o(i)})]));
// the three philosophers in the agora
const PH: [string, number, number][] = [['t1', 54.6, -4.6], ['t2', 55.6, -4.0], ['t3', 53.6, -5.3]];
const philos = (o: (i: number) => Partial<CastSt> = () => ({})): Record<string, CastSt> =>
  Object.fromEntries(PH.map(([k, x, z], i) => [k, on(x, z, {pose: 'cross', face: 'smug', seed: 90 + i, look: 0.4, ...o(i)})]));
const ALTC = (o: Partial<State>, t: number, t0: number, t1: number, d = 3.3): State => CITY({coc: 4, ...o,
  cam: {pos: kf(t, [[t0, [ALT.x + 0.2, y0(ALT) + 1.0, ALT.z + d]], [t1, [ALT.x + 0.15, y0(ALT) + 0.98, ALT.z + d - 0.45]]]), look: [ALT.x, y0(ALT) + 0.72, ALT.z], fov: 42, roll: kf(t, [[t0, -2], [t1, 1]])}});

// ---- the Areopagus (Mars' hill) council = the theatre at TH, seats on the -z side ----
const TH = {x: -300, z: 0};
const THC = (o: Partial<State>): State => base({loc: 'theatre', mood: 'day', mob: {mode: 'listen', n: 0.7}, ...o});
const FC: [string, number, number][] = [['t3', TH.x - 3.3, TH.z - 5.1], ['t1', TH.x - 2.1, TH.z - 4.3], ['dion', TH.x - 0.8, TH.z - 5.0], ['t2', TH.x + 0.6, TH.z - 4.5], ['b3', TH.x + 1.9, TH.z - 4.1], ['damaris', TH.x + 3.1, TH.z - 4.9]];
const council = (o: (i: number) => Partial<CastSt> = () => ({}), skip: string[] = []): Record<string, CastSt> =>
  Object.fromEntries(FC.filter(([k]) => !skip.includes(k)).map(([k, x, z], i) => [k, {x, z, y: 0, pose: i % 2 ? 'cross' : 'stand', face: 'calm', seed: 70 + i, look: (PA.x - x) * 0.15, ...o(i)} as CastSt]));
const PA = {x: TH.x - 0.3, z: TH.z - 1.2};      // Paul in the middle of Mars' hill (v22)
const STAGE_Y = 1.3;
const paulTalk = (t: number) => talk(t);

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A city built an altar to a god they didn't know. (frame 0: the altar, its inscription readable)
const HOOK = (t: number, t0: number, t1: number, end = false): State => ALTC({ref: end ? undefined : 'ACTS 17:23',
  pop: end ? undefined : {text: 'TO THE UNKNOWN GOD', sub: 'AN ALTAR', k: 0.3 + (t - t0), color: '#ffd84a'}}, t, t0, t1, 3.4);
sh(0, (t) => HOOK(t, 0, W('0:god')));
// ===== 0b. a god they didn't know. (wide: Athenians walk past the altar, a big ?)
sh(W('0:god') - 0.05, (t) => CITY({coc: 1, question: k01(t, W('0:know') - 0.1, W('0:know') + 0.5),
  cam: {pos: kf(t, [[W('0:god'), [ALT.x - 1.6, y0(ALT) + 2.2, ALT.z + 6.6]], [W('1:You'), [ALT.x - 1.3, y0(ALT) + 2.0, ALT.z + 5.9]]]), look: [ALT.x - 0.6, y0(ALT) + 1.0, ALT.z], fov: 46, roll: 2},
  cast: {b1: on(ALT.x - 2.6 + (t - W('0:god')) * 1.1, ALT.z + 2.1, {pose: 'stand', face: 'calm', motion: 'walk', seed: 70, look: 0.5}),
    w2: on(ALT.x + 1.9 - (t - W('0:god')) * 0.9, ALT.z + 2.9, {pose: 'stand', face: 'neutral', motion: 'walk', seed: 73, look: -0.5}),
    b5: on(ALT.x - 0.9, ALT.z + 1.3, {pose: 'shrug', face: 'worried', seed: 74, look: 0.6})}}));

// ===== 1. You see, Paul was waiting (Paul on a marble bench, chin up, looking toward the gate)
sh(W('1:You'), (t) => CITY({coc: 9, ref: 'ACTS 17:16', pop: popAt(t, W('1:Paul'), 'PAUL', '#7fe07f', W('1:waiting')) ?? popAt(t, W('1:waiting'), 'WAITING', '#ffffff'),
  cam: {...close({x: BENCH.x, z: BENCH.z + 0.4}, 0.35, 3.0, W('1:You'), W('1:friends'), t, 0.95, 0.35), fov: 42, roll: -2},
  cast: {paul: on(BENCH.x, BENCH.z + 0.4, {pose: 'sit', face: 'calm', seed: 31, look: -0.4})}}));
// ===== 1b. for his friends (Paul glances to the gate: nobody coming)
sh(W('1:for') - 0.05, (t) => CITY({coc: 3, pop: popAt(t, W('1:friends'), 'FOR HIS FRIENDS', '#9ad8ff'),
  cam: {pos: kf(t, [[W('1:for'), [BENCH.x + 1.6, y0(BENCH) + 1.5, BENCH.z + 4.6]], [W('1:Athens'), [BENCH.x + 1.3, y0(BENCH) + 1.45, BENCH.z + 4.1]]]), look: [BENCH.x - 0.9, y0(BENCH) + 0.95, BENCH.z - 0.6], fov: 46, roll: 2},
  cast: {paul: on(BENCH.x, BENCH.z + 0.4, {pose: 'sit', face: 'worried', seed: 31, look: -0.7})}}));
// ===== 1c. in Athens. (high crane over the agora: statues everywhere)
sh(W('1:Athens') - 0.05, (t) => CITY({coc: 0, pop: popAt(t, W('1:Athens'), 'ATHENS', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:Athens'), [57.5, 9.5, 9.0]], [W('1:everywhere'), [57.5, 8.2, 7.6]]]), look: [57.0, 1.6, -6.5], fov: 50, roll: 0},
  cast: {paul: on(BENCH.x, BENCH.z + 0.4, {pose: 'sit', face: 'calm', seed: 31, look: -0.4}), ...listeners((i) => ({motion: i % 2 ? 'walk' : 'none'}))}}));
// ===== 1d. And everywhere he looked, (statue insert 1: marble god pointing up)
const statIns = (i: number, t: number, t0: number, t1: number, roll: number, dx = 0.5): {pos: V3; look: V3; fov: number; roll: number} => {
  const [x, z] = STATS[i]; const g = gH(x, z);
  return {pos: kf(t, [[t0, [x + dx, g + 2.3, z + 4.3]], [t1, [x + dx * 0.7, g + 2.45, z + 3.7]]]), look: [x, g + 2.15, z], fov: 44, roll};
};
sh(W('1:And') - 0.05, (t) => CITY({coc: 9, cam: statIns(0, t, W('1:And'), W('1:looked'), -4)}));
// ===== 1e. he looked, (insert 2: gold god)
sh(W('1:looked') - 0.05, (t) => CITY({coc: 9, cam: statIns(1, t, W('1:looked'), W('1:saw'), 4, -0.5)}));
// ===== 1f. he saw idols. (insert 3 + pop)
sh(W('1:saw') - 0.05, (t) => CITY({coc: 9, ref: 'ACTS 17:16', pop: popAt(t, W('1:idols'), 'IDOLS EVERYWHERE', '#ff8a3a'), cam: statIns(3, t, W('1:saw'), W('2:So'), -3)}));

// ===== 2. So every day, he talked about Jesus (Paul in the market with listeners)
sh(W('2:So') - 0.05, (t) => CITY({coc: 3, ref: 'ACTS 17:17', pop: popAt(t, W('2:day'), 'EVERY DAY', '#ffd84a'),
  cam: {pos: kf(t, [[W('2:So'), [58.0, y0(PP) + 1.7, -0.9]], [W('2:Jesus'), [58.0, y0(PP) + 1.65, -1.6]]]), look: [57.9, y0(PP) + 1.1, -5.6], fov: 46, roll: -2},
  cast: {paul: on(PP.x, PP.z, {pose: 'hands', face: 'grin', seed: 31, look: 0, talk: 0.4 * Math.abs(Math.sin(t * 8))}), ...listeners((i) => ({pose: i === 1 ? 'pray' : 'stand', face: 'calm'}))}}));
// ===== 2b. about Jesus in the market. (close Paul, the stall behind)
sh(W('2:Jesus') - 0.05, (t) => CITY({coc: 10, pop: popAt(t, W('2:Jesus'), 'JESUS', '#7fe07f', W('2:market')) ?? popAt(t, W('2:market'), 'IN THE MARKET', '#ffffff'),
  cam: {...close(PP, -0.35, 2.7, W('2:Jesus'), W('3:The'), t, 1.25, 0.3), fov: 42, roll: 3},
  cast: {paul: on(PP.x, PP.z, {pose: t > W('2:market') - 0.1 ? 'point' : 'bless', face: 'determined', seed: 31, look: 0.1, talk: 0.4 * Math.abs(Math.sin(t * 8))})}}));

// ===== 3. The smartest men in Athens (three philosophers, arms crossed)
sh(W('3:The') - 0.05, (t) => CITY({coc: 3, ref: 'ACTS 17:18', pop: popAt(t, W('3:smartest'), 'THE PHILOSOPHERS', '#e8eef8', W('3:made')) ?? popAt(t, W('3:fun'), 'LAUGHED AT HIM', '#ff8a3a'),
  cam: {pos: kf(t, [[W('3:The'), [54.8, y0(PP) + 1.6, 0.6]], [W('4'), [54.8, y0(PP) + 1.55, -0.1]]]), look: [54.7, y0(PP) + 1.15, -4.7], fov: 44, roll: 2},
  cast: philos((i) => (t > W('3:made') - 0.1 ? {pose: i === 1 ? 'point' : 'cross', face: 'laugh', look: 0.6, talk: i === 1 ? 0.3 : 0} : {}))}));
// ===== 4. [thinker] What will this babbler say? (close t1, pointing, smug)
sh(W('4') - 0.05, (t) => CITY({coc: 10, ref: 'ACTS 17:18', pop: popAt(t, W('4:babbler'), 'BABBLER?', '#ff8a3a'),
  cam: {...close({x: PH[0][1], z: PH[0][2]}, -0.35, 2.7, W('4'), W('5:They'), t, 1.25, 0.3), fov: 42, roll: -3},
  cast: {t1: on(PH[0][1], PH[0][2], {pose: 'point', face: t > W('4:babbler') ? 'laugh' : 'smug', seed: 90, look: 0.5, talk: talk(t)})}}));

// ===== 5. They took him up to a council (philosophers lead Paul out of the agora)
sh(W('5:They') - 0.05, (t) => { const k = sstep(k01(t, W('5:They') - 0.3, W('5:council') + 0.3)); const x = lerp(57.0, 52.6, k);
  return CITY({coc: 2, ref: 'ACTS 17:19',
    cam: {pos: [x + 1.4, y0(PP) + 1.7, -1.0], look: [x - 0.4, y0(PP) + 1.15, -5.0], fov: 46, roll: -2},
    cast: {paul: on(x, -5.2, {pose: 'stand', face: 'calm', motion: 'walk', seed: 31, look: -0.5}), t1: on(x - 1.0, -4.6, {pose: 'stand', face: 'smug', motion: 'walk', seed: 90, look: -0.5}),
      t2: on(x + 1.1, -4.4, {pose: 'stand', face: 'smug', motion: 'walk', seed: 91, look: -0.5}), t3: on(x - 2.0, -5.6, {pose: 'stand', face: 'calm', motion: 'walk', seed: 92, look: -0.5})}}); });
// ===== 5b. a council on Mars' hill. (high wide: the council seats, Paul led into the middle)
sh(W('5:council') - 0.05, (t) => THC({coc: 1, ref: 'ACTS 17:22', mob: {mode: 'listen', n: 0.7},
  pop: popAt(t, W('5:council'), 'THE COUNCIL', '#ffffff', W('5:Mars')) ?? popAt(t, W('5:Mars'), "MARS' HILL", '#ffd84a'),
  cam: {pos: kf(t, [[W('5:council'), [TH.x - 6, 11.5, TH.z + 12]], [W('5:Because'), [TH.x - 4, 10.0, TH.z + 9.5]]]), look: [TH.x, 2.0, TH.z - 7], fov: 50, roll: 0},
  cast: {paul: {x: PA.x, z: PA.z + 1.4 * (1 - sstep(k01(t, W('5:council'), W('5:hill')))), y: 0, pose: 'stand', face: 'calm', motion: t < W('5:hill') ? 'walk' : 'none', seed: 31, look: 0}, ...council()}}));
// ===== 5c. Because in Athens, nobody did anything but talk (the whole council chattering, from behind Paul)
sh(W('5:Because') - 0.05, (t) => THC({coc: 2, ref: 'ACTS 17:21', mob: {mode: 'chat', n: 1},
  pop: popAt(t, W('5:nobody'), 'NOTHING ELSE', '#ffffff', W('5:talk')) ?? popAt(t, W('5:talk'), 'TALK. ALL DAY.', '#ffd84a'),
  cam: {pos: kf(t, [[W('5:Because'), [PA.x + 0.5, 1.7, PA.z + 3.6]], [W('5:talk'), [PA.x + 0.5, 1.75, PA.z + 3.0]]]), look: [PA.x - 0.1, 2.4, PA.z - 12], fov: 50, roll: 2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'stand', face: 'calm', seed: 31, look: 0}, ...council((i) => ({pose: ['point', 'shrug', 'hands', 'point', 'welcome', 'point'][i], face: i % 2 ? 'grin' : 'smug', look: Math.sin(i * 1.7) * 0.6, talk: 0.4 + 0.35 * Math.abs(Math.sin(t * 9 + i))}))}}));
// ===== 5d. about new ideas. (close: two council members arguing happily)
sh(W('5:about') - 0.05, (t) => THC({coc: 10, mob: {mode: 'chat', n: 1}, pop: popAt(t, W('5:new'), 'NEW IDEAS', '#7fe07f'),
  cam: {...close({x: (FC[1][1] + FC[2][1]) / 2, z: (FC[1][2] + FC[2][2]) / 2}, 0.3, 4.7, W('5:about'), W('6'), t, 1.25, 0.3, 0), fov: 42, roll: -2},
  cast: {t1: {x: FC[1][1], z: FC[1][2], y: 0, pose: 'point', face: 'grin', seed: 71, look: 0.6, talk: 0.6 * Math.abs(Math.sin(t * 9))}, dion: {x: FC[2][1], z: FC[2][2], y: 0, pose: 'shrug', face: 'smug', seed: 72, look: -0.6, talk: 0.5 * Math.abs(Math.sin(t * 8 + 1))}}}));

// ===== 6. [paul] I found an altar with this inscription. (Paul in the middle of the council, speaking)
sh(W('6') - 0.05, (t) => THC({coc: 9, pop: popAt(t, W('6:altar'), 'AN ALTAR', '#ffd84a'),
  cam: {...close(PA, 0.35, -2.9, W('6'), W('6:inscription'), t, 1.25, -0.3, 0), fov: 42, roll: 2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: t > W('6:altar') - 0.1 ? 'point' : 'hands', face: 'determined', seed: 31, look: 0, talk: paulTalk(t)}}}));
// ===== 6b. with this inscription. (flashback insert: the inscription, sepia)
sh(W('6:inscription') - 0.05, (t) => ({...HOOK(t, W('6:inscription'), W('6:To'), true), sepia: 1}));
// ===== 6c. To the unknown god. (closer on the letters)
sh(W('6:To') - 0.05, (t) => ({...ALTC({pop: popAt(t, W('6:unknown'), 'TO THE UNKNOWN GOD', '#ffd84a')}, t, W('6:To'), W('7:But'), 2.95), sepia: 1}));

// ===== 7. But here's the weird part. (freeze + gray on the council)
sh(W('7:But'), (t) => ({...THC({coc: 2, mob: {mode: 'listen', n: 0.7}, cam: {pos: [PA.x + 2.0, 2.2, PA.z + 3.2], look: [PA.x + 0.2, 2.2, PA.z - 12], fov: 50, roll: 2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'hands', face: 'determined', seed: 31, look: 0}, ...council()}}),
  freeze: W('7:But') - 0.02, gray: 1, question: k01(t, W('7:weird'), W('7:weird') + 0.6)}));

// ===== 8. Paul didn't tear their altar down. (Paul by the altar, hands open, no hammer)
sh(W('8:Paul') - 0.05, (t) => CITY({coc: 3, pop: popAt(t, W('8:tear'), "DIDN'T TEAR IT DOWN", '#7fe07f'),
  cam: {pos: kf(t, [[W('8:Paul'), [ALT.x - 0.4, y0(ALT) + 1.45, ALT.z + 5.0]], [W('8:He'), [ALT.x - 0.4, y0(ALT) + 1.4, ALT.z + 4.4]]]), look: [ALT.x - 1.05, y0(ALT) + 1.0, ALT.z + 0.3], fov: 44, roll: -2},
  cast: {paul: on(ALT.x - 1.4, ALT.z + 0.9, {pose: t > W('8:tear') ? 'welcome' : 'stand', face: 'calm', seed: 31, look: 0.5})}}));
// ===== 8b. He quoted their own poets. (Paul with a scroll of Greek poetry, a POETS card)
sh(W('8:He') - 0.05, (t) => THC({coc: 9, poet: k01(t, W('8:quoted') - 0.1, W('8:poets') + 0.3), 
  cam: {...close(PA, -0.35, -3.3, W('8:He'), W('9'), t, 1.2, -0.3, 0), fov: 42, roll: -2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'hold2', item: 'scroll', face: 'grin', seed: 31, look: 0}}}));

// ===== 9. [paul] For we are also his offspring. (close Paul quoting)
sh(W('9') - 0.05, (t) => THC({coc: 9, poet: 1 - k01(t, W('9'), W('9') + 0.3), pop: popAt(t, W('9:his'), 'WE ARE HIS OFFSPRING', '#ffd84a'),
  cam: {...close(PA, 0.35, -2.8, W('9'), W('9:also'), t, 1.25, -0.3, 0), fov: 42, roll: 3},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'pointUp', face: 'determined', seed: 31, look: 0, talk: paulTalk(t)}}}));
// ===== 9b. his offspring. (reaction: the philosopher's eyebrows go up)
sh(W('9:also') - 0.05, (t) => THC({coc: 10,
  cam: {...close({x: FC[3][1], z: FC[3][2]}, -0.3, 2.7, W('9:also'), W('10'), t, 1.25, 0.3, 0), fov: 42, roll: -2},
  cast: {t2: {x: FC[3][1], z: FC[3][2], y: 0, pose: t > W('9:offspring') ? 'shrug' : 'cross', face: t > W('9:his') ? 'shock' : 'smug', seed: 73, look: -0.3}}}));

// ===== 10. [paul] Whom therefore ye ignorantly worship, (over Paul's shoulder to the council)
sh(W('10') - 0.05, (t) => THC({coc: 3, ref: 'ACTS 17:23', mob: {mode: 'listen', n: 0.8}, pop: popAt(t, W('10:ignorantly'), 'YE WORSHIP IT', '#ffffff', W('10:him')),
  cam: {pos: kf(t, [[W('10'), [PA.x + 1.0, 1.65, PA.z + 3.2]], [W('10:him'), [PA.x + 0.9, 1.7, PA.z + 2.7]]]), look: [PA.x - 0.3, 1.5, PA.z - 4], fov: 46, roll: -2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'welcome', face: 'determined', seed: 31, look: 0, talk: paulTalk(t)}, ...council((i) => ({face: i === 2 ? 'worried' : 'calm'}))}}));
// ===== 10b. him declare I unto you. (close: Paul, hand on heart -> pointing to them)
sh(W('10:him') - 0.05, (t) => THC({coc: 9, pop: popAt(t, W('10:declare'), 'HIM I DECLARE', '#7fe07f'),
  cam: {...close(PA, -0.35, -2.8, W('10:him'), W('11'), t, 1.25, -0.3, 0), fov: 42, roll: 2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: t > W('10:declare') ? 'point' : 'hands', face: 'determined', seed: 31, look: 0, talk: paulTalk(t)}}}));

// ===== 11. He said that God made the whole world. (low wide, Paul pointing up at the sky)
sh(W('11') - 0.05, (t) => THC({coc: 1, ref: 'ACTS 17:24', mob: {mode: 'listen', n: 0.8}, pop: popAt(t, W('11:God'), 'GOD MADE', '#ffffff', W('11:whole')) ?? popAt(t, W('11:whole'), 'THE WHOLE WORLD', '#7fe07f'),
  cam: {pos: kf(t, [[W('11'), [PA.x + 0.1, 0.7, PA.z - 2.6]], [W('11:And'), [PA.x + 0.05, 0.75, PA.z - 3.0]]]), look: [PA.x, 2.6, PA.z + 6], fov: 52, roll: 3},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'pointUp', face: 'grin', seed: 31, look: 0}}}));
// ===== 11b. And raised Jesus from the dead. (gold light on Paul, the council leaning in)
sh(W('11:And') - 0.05, (t) => THC({coc: 2, ref: 'ACTS 17:31', holy: k01(t, W('11:raised') - 0.2, W('11:raised') + 0.5), holyAt: [PA.x, PA.z],
  pop: popAt(t, W('11:raised'), 'RAISED FROM THE DEAD', '#ffd84a'),
  cam: {pos: kf(t, [[W('11:And'), [PA.x - 0.3, 1.9, PA.z + 5.4]], [W('12'), [PA.x - 0.3, 1.85, PA.z + 4.8]]]), look: [PA.x - 0.2, 1.3, PA.z - 2.5], fov: 46, roll: 0},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'bless', face: 'grin', seed: 31, look: 0}, ...council((i) => ({face: i === 2 ? 'shock' : 'worried', pose: i === 2 ? 'stand' : undefined}))}}));

// ===== 12. Some of them laughed. (the tiers laughing)
sh(W('12') - 0.05, (t) => THC({coc: 2, ref: 'ACTS 17:32', mob: {mode: 'laugh', n: 0.8}, pop: popAt(t, W('12:laughed'), 'SOME LAUGHED', '#ff8a3a'),
  cam: {pos: kf(t, [[W('12'), [PA.x + 1.4, 2.0, PA.z + 2.0]], [W('12:Others'), [PA.x + 1.4, 2.05, PA.z + 1.5]]]), look: [PA.x + 0.4, 2.8, PA.z - 14], fov: 50, roll: -2},
  cast: council((i) => (i === 2 || i === 5 ? {face: 'calm'} : {pose: i % 2 ? 'point' : 'cross', face: 'laugh', talk: 0.4}))}));
// ===== 12b. Others said, (close t3, curious)
sh(W('12:Others') - 0.05, (t) => THC({coc: 10, mob: {mode: 'laugh', n: 0.8},
  cam: {...close({x: FC[4][1], z: FC[4][2]}, 0.3, 2.7, W('12:Others'), W('13'), t, 1.25, 0.25, 0), fov: 42, roll: 2},
  cast: {b3: {x: FC[4][1], z: FC[4][2], y: 0, pose: 'cross', face: 'calm', seed: 74, look: -0.3}}}));
// ===== 13. [thinker2] We will hear thee again of this matter.
sh(W('13') - 0.05, (t) => THC({coc: 10, pop: popAt(t, W('13:hear'), 'WE WILL HEAR THEE AGAIN', '#9ad8ff'),
  cam: {...close({x: FC[4][1], z: FC[4][2]}, 0.3, 2.5, W('13'), W('14'), t, 1.25, 0.25, 0), fov: 42, roll: -1},
  cast: {b3: {x: FC[4][1], z: FC[4][2], y: 0, pose: 'point', face: 'smug', seed: 74, look: -0.3, talk: talk(t)}}}));

// ===== 14. And a few believed. (Dionysius and Damaris step down to Paul)
const BEL = (t: number) => { const k = sstep(k01(t, W('14') - 0.2, W('14:council'))); return {
  dion: {x: lerp(FC[2][1], PA.x - 1.1, k), z: lerp(FC[2][2], PA.z - 1.4, k), y: 0, pose: 'stand', face: 'grin', motion: k < 0.98 ? 'walk' : 'none', seed: 72, look: 0.4} as CastSt,
  damaris: {x: lerp(FC[5][1], PA.x + 1.1, k), z: lerp(FC[5][2], PA.z - 1.3, k), y: 0, pose: 'stand', face: 'grin', motion: k < 0.98 ? 'walk' : 'none', seed: 75, look: -0.4} as CastSt}; };
sh(W('14') - 0.05, (t) => THC({coc: 2, ref: 'ACTS 17:34', mob: {mode: 'listen', n: 0.5}, pop: popAt(t, W('14:believed'), 'A FEW BELIEVED', '#7fe07f'),
  cam: {pos: kf(t, [[W('14'), [PA.x + 0.4, 1.7, PA.z + 4.8]], [W('14:council'), [PA.x + 0.4, 1.65, PA.z + 4.2]]]), look: [PA.x, 1.2, PA.z - 1.5], fov: 46, roll: 2},
  cast: {paul: {x: PA.x, z: PA.z, y: 0, pose: 'welcome', face: 'grin', seed: 31, look: 0}, ...BEL(t)}}));
// ===== 14b. A council member named Dionysius. (close Dionysius)
sh(W('14:council') - 0.3, (t) => THC({coc: 10, mob: {mode: 'listen', n: 0.5}, pop: popAt(t, W('14:Dionysius'), 'DIONYSIUS', '#9ad8ff', 99, 'A COUNCIL MEMBER'),
  cam: {...close({x: PA.x - 1.1, z: PA.z - 1.4}, -0.3, 2.8, W('14:council') - 0.3, W('14:And#2'), t, 1.25, 0.3, 0), fov: 42, roll: -2},
  cast: {dion: {x: PA.x - 1.1, z: PA.z - 1.4, y: 0, pose: 'pray', face: 'grin', seed: 72, look: 0.3}}}));
// ===== 14c. And a woman named Damaris. (close Damaris)
sh(W('14:And#2') - 0.05, (t) => THC({coc: 10, mob: {mode: 'listen', n: 0.5}, pop: popAt(t, W('14:Damaris'), 'DAMARIS', '#ffd84a'),
  cam: {...close({x: PA.x + 1.1, z: PA.z - 1.3}, 0.3, 2.8, W('14:And#2'), W('15'), t, 1.25, 0.3, 0), fov: 42, roll: 2},
  cast: {damaris: {x: PA.x + 1.1, z: PA.z - 1.3, y: 0, pose: 'pray', face: 'giggle', seed: 75, look: -0.3}}}));

// ===== 15. callback: A city built an altar to a god they didn't know. (hook framing)
sh(W('15'), (t) => ({...HOOK(t, W('15'), W('15:And'), true), pop: popAt(t, W('15:god'), 'TO THE UNKNOWN GOD', '#ffd84a')}));
// ===== 15b. And Paul told them who he was. (Paul by the altar with Dionysius and Damaris, pull back wide)
sh(W('15:And') - 0.05, (t) => { const k = sstep(k01(t, W('15:And') - 0.05, END));
  return CITY({coc: k > 0.5 ? 0 : 2,
    cam: {pos: lerp3([ALT.x - 0.8, y0(ALT) + 1.5, ALT.z + 5.9], [ALT.x - 1.2, y0(ALT) + 3.6, ALT.z + 10.0], k), look: lerp3([ALT.x - 0.9, y0(ALT) + 1.05, ALT.z + 0.6], [ALT.x - 1.0, y0(ALT) + 1.3, ALT.z], k), fov: 46, roll: 0},
    cast: {paul: on(ALT.x - 1.0, ALT.z + 1.0, {pose: 'pointUp', face: 'grin', seed: 31, look: 0.3, talk: paulTalk(t)}), dion: on(ALT.x - 2.2, ALT.z + 1.4, {pose: 'stand', face: 'grin', seed: 72, look: 0.5}),
      damaris: on(ALT.x + 0.3, ALT.z + 1.6, {pose: 'pray', face: 'grin', seed: 75, look: -0.5})}}); });

const NT = 16;
// mob variants: 0-2 shout, 3 shrug, 4 stand, 5-6 laugh, 7-8 chat, 9 listen
const XVAR: [string, string, number][] = [['fists', 'yell', 0.6], ['armsUp', 'yell', 0.7], ['cheer', 'angry', 0.5], ['shrug', 'shock', 0], ['stand', 'neutral', 0],
  ['point', 'laugh', 0.5], ['cross', 'laugh', 0.4], ['point', 'grin', 0.5], ['hands', 'smug', 0.4], ['cross', 'calm', 0]];
const END = ATH_FRAMES / 30;

const after = (t: number, at: number) => t >= at;

function stateAt(t: number) {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].at - 1e-4 && SHOTS[k].at >= SHOTS[i].at) i = k;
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
function shaftTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d')!;
  const gx = g.createLinearGradient(0, 0, 128, 0); gx.addColorStop(0, 'rgba(255,220,140,0)'); gx.addColorStop(0.5, 'rgba(255,236,180,1)'); gx.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 128, 256);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, 256); gy.addColorStop(0, 'rgba(0,0,0,0.15)'); gy.addColorStop(0.6, 'rgba(0,0,0,0.8)'); gy.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = gy; g.fillRect(0, 0, 128, 256);
  return new THREE.CanvasTexture(c);
}

// ---------------- world ----------------
const CAMP_HIDE = (x: number, z: number) => x > 0.6 && x < 16 && z > 1.6 && z < 9.5;   // scrub + rocks where the camp camels / Isaac stand
class RebWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  statues: THREE.Mesh[] = []; tstatues: THREE.Mesh[] = []; statMats: THREE.Material[] = []; statGeo!: THREE.PlaneGeometry; pedestal!: (P: THREE.Object3D, x: number, y: number, z: number) => void;
  theatre!: THREE.Group; xmats: THREE.Material[][] = []; extras: {m: THREE.Mesh; x: number; y: number; z: number; ci: number; ph: number; ord: number}[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  camels: Camel[] = []; basket!: THREE.Group; ropes: THREE.Mesh[] = []; win!: THREE.Group; nahor: THREE.Group; jar: THREE.Group; bier: THREE.Group;
  segs: {x: number; n0: number; s: number; courses: THREE.Mesh[]; mer: THREE.Mesh; base: number}[] = []; rubble: THREE.Object3D[] = []; burnt!: THREE.Group; smoke: THREE.Sprite[] = []; torches: THREE.Group[] = []; fox!: THREE.Mesh; palace!: THREE.Group; camp!: THREE.Group; horses: THREE.Mesh[] = []; flames: THREE.Sprite[] = []; gateTop: THREE.Mesh[] = []; towers: THREE.Mesh[] = [];
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    // clear desert scrub/rocks out of the camp camel line + Isaac's field
    this.G.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.geometry as any).type === 'IcosahedronGeometry' && m.position.y < 1.2 && CAMP_HIDE(m.position.x, m.position.z)) m.visible = false; });
    this.nahor = buildNahor(this.G);
    // clear palms, jars, rocks and the well head out of the meeting ground between the road and the gate
    this.G.updateMatrixWorld(true);
    const clearOut = (grp: THREE.Object3D) => grp.children.forEach((c) => { if (c === this.nahor) return; const wp = new THREE.Vector3(); c.getWorldPosition(wp); const bb = new THREE.Box3().setFromObject(c); const sz = bb.getSize(new THREE.Vector3()); if (sz.x > 12 || sz.z > 12) return; if (wp.x > 37.5 && wp.x < 75 && wp.z > -9.6 && wp.z < 9) c.visible = false; });
    clearOut(this.G); clearOut(this.nahor);
    // ---- Jerusalem: swap the locations17 front wall for course-by-course segments ----
    this.nahor.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && Math.abs(m.position.z - GATE.z) < 0.05 && Math.abs(m.position.x - GATE.x) > 2.95 && m.position.y < 5.5) m.visible = false; });
    const stoneTx = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; let x0 = 7; const r = () => ((x0 = (x0 * 9301 + 49297) % 233280) / 233280);
      g.fillStyle = '#b8a688'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 64) for (let x = ((y / 64) % 2) * 48 - 96; x < 256; x += 96) { g.fillStyle = `hsl(${34 + r() * 8}, ${22 + r() * 14}%, ${68 + r() * 12}%)`; g.beginPath(); g.roundRect(x + 4, y + 4, 88, 56, 9); g.fill(); g.strokeStyle = '#3a2a1e'; g.lineWidth = 4; g.stroke(); g.strokeStyle = 'rgba(90,60,40,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 20 + r() * 30, y + 14); g.lineTo(x + 30 + r() * 40, y + 30 + r() * 20); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.75, 0.25); return t; };
    const stM = twoTone(new THREE.MeshLambertMaterial({map: stoneTx()}));
    const SEGX: number[] = []; for (let x = 38.5; x <= 52.4; x += 1.4) SEGX.push(x); for (let x = 59.6; x <= 74.2; x += 1.4) SEGX.push(x);
    let rs = 11; const rr = () => ((rs = (rs * 9301 + 49297) % 233280) / 233280);
    SEGX.forEach((x) => {
      const n0 = Math.floor(rr() * 3.3), s = rr(), base = gH(x, GATE.z) - 0.12;
      const courses: THREE.Mesh[] = [];
      for (let c = 0; c < 7; c++) { const m = box(this.nahor, 1.42, 0.6, 1.1, stM, x + (rr() - 0.5) * 0.06, base + 0.3 + c * 0.6, GATE.z + (rr() - 0.5) * 0.06) as THREE.Mesh; m.castShadow = m.receiveShadow = true; courses.push(m); }
      const mer = box(this.nahor, 0.75, 0.5, 1.1, stM, x, base + 4.2 + 0.25, GATE.z) as THREE.Mesh; mer.castShadow = true;
      this.segs.push({x, n0, s, courses, mer, base});
    });
    this.nahor.children.forEach((c) => { const m = c as THREE.Mesh; if (!m.isMesh || Math.abs(m.position.x - GATE.x) > 3.6 || m.position.z < GATE.z - 0.3 || m.position.z > GATE.z + 0.5) return; if (m.position.y > 3.0) this.gateTop.push(m); else if (m.position.y > 2.6 && m.position.z > GATE.z + 0.1) this.towers.push(m); });
    // rubble in front of the broken wall (kept off the builders' spots)
    const rockM = twoTone(new THREE.MeshLambertMaterial({map: rockTex(41, '#c8b49a')}));
    for (let i = 0; i < 46; i++) {
      const x = 38.5 + rr() * 35.5, z = -9.45 + rr() * (i % 3 === 0 ? 1.6 : 0.6);
      if (Math.abs(x - GATE.x) < 2.6 && z > -9.2) continue;
      if (BLD.some(([bx]) => Math.abs(bx - x) < 0.9) && z > -9.0) continue;
      const sz = 0.22 + rr() * 0.36; const r = lumpyRock(rockM, sz, 100 + i * 7); r.position.set(x, gH(x, z) + sz * 0.15, z); this.nahor.add(r); this.rubble.push(r);
    }
    // the burned gate: two charred door leaves lying in front of the gateway + smoke
    const charM = new THREE.MeshLambertMaterial({color: '#2a1a14'}), embM = new THREE.MeshBasicMaterial({color: '#ff6a2a'});
    this.burnt = new THREE.Group(); this.nahor.add(this.burnt);
    for (const [x, z, ry] of [[55.3, -8.7, 0.25], [56.9, -8.1, -0.4]]) { const d = box(this.burnt, 1.2, 0.1, 2.6, charM, x, gH(x, z) + 0.06, z, ry) as THREE.Mesh; d.castShadow = true;
      for (let k = 0; k < 4; k++) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.06 + rr() * 0.05, 8), embM); e.rotation.x = -Math.PI / 2; e.position.set(x + (rr() - 0.5) * 0.8, gH(x, z) + 0.12, z + (rr() - 0.5) * 1.8); e.layers.set(NOINK); this.burnt.add(e); } }
    const smT = glowTex();
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: smT, color: '#5a5048', transparent: true, opacity: 0.5, depthWrite: false})); sp.layers.set(NOINK); this.G.add(sp); this.smoke.push(sp); }
    // night torches along the wall
    for (const [x, z] of [[46.4, -7.4], [58.6, -7.2], [64.8, -7.4]]) {
      const tg = new THREE.Group(); tg.position.set(x, gH(x, z), z); this.G.add(tg);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 6), new THREE.MeshLambertMaterial({color: '#5a3a20'})); pole.position.y = 0.95; tg.add(pole);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(2.2, 1.1, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); fl.position.y = 2.0; fl.scale.set(1.1, 1.4, 1); fl.layers.set(NOINK); tg.add(fl);
      this.torches.push(tg);
    }
    // the fox (2D card)
    { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#1e1410';
      g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(40, 92); g.quadraticCurveTo(8, 70, 14, 40); g.quadraticCurveTo(40, 70, 70, 86); g.closePath(); g.fill(); g.stroke();   // tail
      g.fillStyle = '#f4f0e8'; g.beginPath(); g.ellipse(16, 44, 10, 8, -0.6, 0, 7); g.fill();
      g.fillStyle = '#e8742a'; g.beginPath(); g.ellipse(112, 92, 56, 28, 0, 0, 7); g.fill(); g.stroke();                                                            // body
      for (const lx of [78, 98, 130, 150]) { g.beginPath(); g.moveTo(lx, 108); g.lineTo(lx - 2, 146); g.stroke(); g.fillStyle = '#2a1a12'; g.beginPath(); g.ellipse(lx - 2, 148, 7, 4, 0, 0, 7); g.fill(); }
      g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(150, 80); g.lineTo(176, 40); g.lineTo(222, 64); g.lineTo(240, 78); g.lineTo(200, 96); g.closePath(); g.fill(); g.stroke();   // head
      g.fillStyle = '#f4f0e8'; g.beginPath(); g.moveTo(196, 82); g.lineTo(240, 78); g.lineTo(200, 96); g.closePath(); g.fill();
      g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(176, 44); g.lineTo(172, 12); g.lineTo(194, 46); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(190, 50); g.lineTo(196, 18); g.lineTo(208, 56); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1e1410'; g.beginPath(); g.arc(204, 64, 5, 0, 7); g.fill(); g.beginPath(); g.arc(240, 78, 5, 0, 7); g.fill();
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.PlaneGeometry(0.95, 0.6); geo.translate(0, 0.3, 0);
      this.fox = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); this.fox.layers.set(NOINK); this.G.add(this.fox); }
    // ---- Shushan: the king's throne room at PAL ----
    this.palace = new THREE.Group(); this.palace.position.set(PAL.x, 0, PAL.z); this.G.add(this.palace);
    { const P = this.palace;
      const tileC = document.createElement('canvas'); tileC.width = tileC.height = 256; const tg = tileC.getContext('2d')!;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { tg.fillStyle = (x + y) % 2 ? '#e8dcc0' : '#3f8a8a'; tg.fillRect(x * 64, y * 64, 64, 64); tg.strokeStyle = '#2c1a17'; tg.lineWidth = 3; tg.strokeRect(x * 64, y * 64, 64, 64); }
      const tileT = new THREE.CanvasTexture(tileC); tileT.colorSpace = THREE.SRGBColorSpace; tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(8, 6);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), twoTone(new THREE.MeshLambertMaterial({map: tileT}))); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.005, 2); floor.receiveShadow = true; P.add(floor);
      const glC = document.createElement('canvas'); glC.width = 512; glC.height = 512; const gg = glC.getContext('2d')!;
      gg.fillStyle = '#2f5ba8'; gg.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) for (let x = ((y / 32) % 2) * 32 - 64; x < 512; x += 64) { gg.fillStyle = `hsl(${214 + ((x * 7 + y * 3) % 12)}, 55%, ${36 + ((x + y) % 9)}%)`; gg.fillRect(x + 2, y + 2, 60, 28); }
      gg.fillStyle = '#e8b830'; gg.fillRect(0, 200, 512, 56); gg.fillStyle = '#f4ead0';
      for (let x = 32; x < 512; x += 64) { gg.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; gg.ellipse(x + Math.cos(a) * 12, 228 + Math.sin(a) * 12, 7, 7, 0, 0, 7); } gg.fill(); gg.fillStyle = '#c23a3a'; gg.beginPath(); gg.arc(x, 228, 7, 0, 7); gg.fill(); gg.fillStyle = '#f4ead0'; }
      const glT = new THREE.CanvasTexture(glC); glT.colorSpace = THREE.SRGBColorSpace; glT.wrapS = glT.wrapT = THREE.RepeatWrapping; glT.repeat.set(4, 1);
      const wallM = twoTone(new THREE.MeshLambertMaterial({map: glT}));
      box(P, 26, 7, 0.6, wallM, 0, 3.5, -6.2);
      for (const sx of [-1, 1]) box(P, 0.6, 7, 16, wallM, sx * 11, 3.5, 1.5);
      const colM = twoTone(new THREE.MeshLambertMaterial({color: '#efe4cc'})), goldM = twoTone(new THREE.MeshLambertMaterial({color: '#e8b830'}));
      for (const x of [-8.2, -5.0, -2.4, 2.4, 5.0, 8.2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 6.0, 16), colM); c.position.set(x, 3.0, -4.9); c.castShadow = true; P.add(c); box(P, 1.1, 0.35, 1.1, goldM, x, 6.15, -4.9); box(P, 1.0, 0.25, 1.0, colM, x, 0.12, -4.9); }
      const banM = new THREE.MeshLambertMaterial({color: '#6a2a8a', side: THREE.DoubleSide}), banB = new THREE.MeshLambertMaterial({color: '#e8b830', side: THREE.DoubleSide});
      for (const x of [-6.6, -3.7, 3.7, 6.6]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.4), banM); b.position.set(x, 4.2, -5.85); P.add(b); const bb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.25), banB); bb.position.set(x, 2.6, -5.84); P.add(bb); }
      box(P, 4.2, 0.45, 3.2, twoTone(new THREE.MeshLambertMaterial({color: '#d8c8a8'})), 0.15, 0.225, -3.6);
      const run = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 8), new THREE.MeshLambertMaterial({color: '#b02a2a'})); run.rotation.x = -Math.PI / 2; run.position.set(0.15, 0.02, 2.0); P.add(run);
      box(P, 1.15, 0.5, 0.8, goldM, 0.15, 0.7, -3.5);
      box(P, 1.15, 1.7, 0.18, goldM, 0.15, 1.3, -3.95);
      box(P, 1.0, 0.12, 0.7, twoTone(new THREE.MeshLambertMaterial({color: '#6a2a8a'})), 0.15, 0.98, -3.45);
      for (const sx of [-1, 1]) box(P, 0.14, 0.4, 0.8, goldM, 0.15 + sx * 0.62, 1.15, -3.5);
      box(P, 2.4, 0.45, 0.55, twoTone(new THREE.MeshLambertMaterial({color: '#c9a878'})), NSIT.x - PAL.x, 0.225, NSIT.z - 0.68);
      const lf = leafTex('#3f8a3a', '#2a5a26');
      for (const x of [-9.0, 9.0]) { palm(P, x, -3.6, 4.6, 0.05, lf); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 14), twoTone(new THREE.MeshLambertMaterial({color: '#c9804a'}))); pot.position.set(x, 0.35, -3.6); P.add(pot); }
      P.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.geometry instanceof THREE.CylinderGeometry)) { m.castShadow = false; m.receiveShadow = true; } });
    }
    // the woman's water jar, left behind by the well (v28)
    this.jar = new THREE.Group();
    const jm = new THREE.MeshLambertMaterial({color: '#c8703a'}), bandM = new THREE.MeshLambertMaterial({color: '#2f6fa8'});
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), jm); body.scale.y = 1.35; body.position.y = 0.27; body.castShadow = true; this.jar.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 14), jm); neck.position.y = 0.58; this.jar.add(neck);
    const lipm = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 16), jm); lipm.rotation.x = Math.PI / 2; lipm.position.y = 0.66; this.jar.add(lipm);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.06, 16, 1, true), bandM); band.position.y = 0.36; this.jar.add(band);
    this.jar.position.set(JAR.x, gH(JAR.x, JAR.z), JAR.z); this.G.add(this.jar);
    // the bier: an open wooden stretcher with a linen sheet, carried at hand height by four men (Luke 7:12, 14)
    this.bier = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({color: '#8a5a32'}), linen = new THREE.MeshLambertMaterial({color: '#f2ede0'}), dark = new THREE.MeshLambertMaterial({color: '#5a3a20'});
    for (const z of [-0.3, 0.3]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.7, 8), wood); pole.rotation.z = Math.PI / 2; pole.position.set(0, -0.02, z); pole.castShadow = true; this.bier.add(pole); }
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.64), dark); bed.castShadow = true; this.bier.add(bed);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.03, 0.7), linen); sheet.position.y = 0.045; this.bier.add(sheet);
    for (const x of [-1.0, 1.0]) for (const z of [-0.3, 0.3]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), wood); leg.position.set(x, -0.1, z); this.bier.add(leg); }
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 0.02), new THREE.MeshLambertMaterial({color: '#2f5ba0'})); fringe.position.set(0, -0.02, 0.36); this.bier.add(fringe);
    this.G.add(this.bier);
    // ---- the Syrian camp (2 Kings 7:7): extra tents, two campfires, a tether line of horses and donkeys ----
    this.camp = new THREE.Group(); this.G.add(this.camp);
    { const Cp = this.camp;
      const stripeTex = (a: string, b: string) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 16, 0, 16, 128); } g.strokeStyle = 'rgba(30,20,15,0.5)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 128); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; };
      const tms = [['#7a2a2a', '#d8c8a8'], ['#3a3a4a', '#c8b898'], ['#8a5a2a', '#e8d8b8'], ['#2f5a7a', '#d8ccb0']].map(([a, b]) => twoTone(new THREE.MeshLambertMaterial({map: stripeTex(a, b), side: THREE.DoubleSide})));
      const TENTS: [number, number, number, number][] = [[-8.5, -2.5, 2.2, 0], [8.0, -4.5, 2.0, 1], [-13.0, -8.5, 2.6, 2], [14.0, -8.0, 2.4, 3], [-4.5, -12.0, 2.3, 1], [5.5, -13.0, 2.5, 0], [19.0, -2.0, 2.2, 2], [-17.5, -1.0, 2.4, 3], [-10.5, 6.5, 2.0, 0], [18.5, 8.5, 2.1, 1], [-20.0, -12.0, 2.6, 2], [24.0, -12.0, 2.5, 3]];
      TENTS.forEach(([x, z, s, m], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(s, s * 1.15, 6, 1, true), tms[m]); c.position.set(x, s * 0.575, z); c.rotation.y = i * 0.7; c.castShadow = true; c.receiveShadow = true; Cp.add(c);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), new THREE.MeshLambertMaterial({color: '#5a3a20'})); pole.position.set(x, s * 1.15 + 0.2, z); Cp.add(pole);
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshLambertMaterial({color: ['#c23a3a', '#f2b92b', '#2f5ba0'][i % 3], side: THREE.DoubleSide})); fl.position.set(x + 0.25, s * 1.15 + 0.38, z); Cp.add(fl); });
      // abandoned gear: shields, spears leaning, sacks, pots
      const shM = twoTone(new THREE.MeshLambertMaterial({color: '#b88a3a'})), spM = new THREE.MeshLambertMaterial({color: '#6a4a2a'});
      for (const [x, z, r] of [[-2.8, 3.8, 0.3], [6.2, 1.0, -0.5], [-6.0, 1.2, 0.8], [0.2, 6.8, -0.2]] as [number, number, number][]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 18), shM); s.position.set(x, 0.12, z); s.rotation.set(0.25, r, 0.1); s.castShadow = true; Cp.add(s); }
      for (const [x, z] of [[-7.2, -0.4], [7.0, -2.4], [-3.6, -6.5]]) for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 5), spM); sp.position.set(x + k * 0.18, 1.15, z); sp.rotation.z = 0.18 - k * 0.12; sp.castShadow = true; Cp.add(sp); }
      const sackM = twoTone(new THREE.MeshLambertMaterial({color: '#c9a678'})), potM = twoTone(new THREE.MeshLambertMaterial({color: '#b8623a'}));
      for (const [x, z] of [[6.4, -0.8], [6.9, -0.2], [-6.2, -0.2], [-5.8, 0.6], [-1.0, 5.8]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), sackM); s.scale.set(1, 1.3, 0.9); s.position.set(x, 0.36, z); s.castShadow = true; Cp.add(s); }
      for (const [x, z] of [[FIRE.x + 0.9, FIRE.z - 0.9], [-4.6, 3.0]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), potM); p.scale.y = 1.3; p.position.set(x, 0.3, z); p.castShadow = true; Cp.add(p); }
      // campfires: stone ring, logs, ember disc, glowing flame sprite
      const stoneM = twoTone(new THREE.MeshLambertMaterial({color: '#8a7a6a'})), logM = new THREE.MeshLambertMaterial({color: '#4a2e1a'});
      for (const [fx2, fz] of [[FIRE.x, FIRE.z], [-4.0, 4.2]]) {
        for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), stoneM); s.position.set(fx2 + Math.cos(a) * 0.48, 0.08, fz + Math.sin(a) * 0.42); Cp.add(s); }
        for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), logM); l.rotation.set(Math.PI / 2, 0, k * 1.05); l.position.set(fx2, 0.12, fz); Cp.add(l); }
        const em = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.45, 0.12)})); em.rotation.x = -Math.PI / 2; em.position.set(fx2, 0.07, fz); em.layers.set(NOINK); Cp.add(em);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(1.0, 0.55, 0.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); fl.position.set(fx2, 0.55, fz); fl.scale.set(1.0, 1.3, 1); fl.layers.set(NOINK); Cp.add(fl); this.flames.push(fl);
      }
      // tether line: posts + rope, horses (brown/black) and donkeys (grey), 2D inked cards that face the camera
      const horseTex = (col: string, mane: string, donkey: boolean) => { const c = document.createElement('canvas'); c.width = 320; c.height = 256; const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = '#1e1410';
        const legs = donkey ? [[100, 150], [124, 150], [206, 150], [228, 150]] : [[92, 140], [118, 140], [208, 140], [232, 140]];
        g.fillStyle = col; for (const [lx, ly] of legs) { g.beginPath(); g.roundRect(lx - 9, ly, 18, 234 - ly, 6); g.fill(); g.stroke(); g.fillStyle = '#2a1a12'; g.fillRect(lx - 10, 226, 20, 10); g.fillStyle = col; }
        g.beginPath(); g.ellipse(162, 130, donkey ? 84 : 92, donkey ? 44 : 46, 0, 0, 7); g.fill(); g.stroke();                 // body
        g.beginPath(); g.moveTo(76, 120); g.quadraticCurveTo(52, 150, 58, 196); g.lineWidth = 12; g.strokeStyle = mane; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#1e1410';   // tail
        g.beginPath(); g.moveTo(224, 112); g.lineTo(250, 50); g.lineTo(280, 52); g.lineTo(254, 136); g.closePath(); g.fill(); g.stroke();   // neck
        g.beginPath(); g.ellipse(280, donkey ? 62 : 60, donkey ? 34 : 30, 18, 0.5, 0, 7); g.fill(); g.stroke();   // head
        if (donkey) { for (const ex of [258, 270]) { g.beginPath(); g.ellipse(ex, 22, 8, 22, -0.2, 0, 7); g.fill(); g.stroke(); } g.fillStyle = '#e8e2d8'; g.beginPath(); g.ellipse(298, 72, 12, 9, 0.5, 0, 7); g.fill(); }
        else { g.fillStyle = col; g.beginPath(); g.moveTo(258, 42); g.lineTo(262, 24); g.lineTo(270, 42); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = mane; g.lineWidth = 14; g.beginPath(); g.moveTo(246, 46); g.lineTo(226, 104); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#1e1410'; }
        g.fillStyle = '#1e1410'; g.beginPath(); g.arc(276, 54, 5, 0, 7); g.fill();
        g.fillStyle = '#c23a3a'; g.fillRect(132, 90, 62, 26); g.strokeRect(132, 90, 62, 26);   // saddle cloth
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
      const postM = new THREE.MeshLambertMaterial({color: '#5a3a20'});
      const xs = HORSES.map((h) => h[0]);
      for (const x of [Math.min(...xs) - 0.9, Math.max(...xs) + 0.9]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.4, 6), postM); p.position.set(x, 0.7, 1.4); p.castShadow = true; Cp.add(p); }
      const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(Math.min(...xs) - 0.9, 1.3, 1.4), new THREE.Vector3(Math.max(...xs) + 0.9, 1.3, 1.4)]), new THREE.LineBasicMaterial({color: '#1e1410'})); Cp.add(rope);
      HORSES.forEach(([x, z, d], i) => {
        const tx = horseTex(d ? ['#8a8478', '#9a9488'][i % 2] : ['#8a4a26', '#3a2a22', '#b8763a'][i % 3], d ? '#4a4038' : '#1e1410', !!d);
        const w = d ? 1.6 : 2.15, h = (w * 256) / 320; const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
        const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); m.position.set(x, gH(x, z), z); m.layers.set(NOINK); m.castShadow = true; m.userData.flip = i % 2; Cp.add(m); this.horses.push(m);
      });
    }
    // ---- the basket (Acts 9:25): woven open cylinder + rim + 4 ropes to a ring, and the main rope up to the window ----
    { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!;
      g.fillStyle = '#c8954a'; g.fillRect(0, 0, 256, 128);
      for (let y = 0; y < 128; y += 16) for (let x = 0; x < 256; x += 32) { const o = ((y / 16) % 2) * 16; g.fillStyle = (x / 32 + y / 16) % 2 ? '#d8a85a' : '#a8743a'; g.beginPath(); g.ellipse(x + o + 16, y + 8, 15, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.stroke(); }
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(3, 1);
      this.basket = new THREE.Group();
      const wm = twoTone(new THREE.MeshLambertMaterial({map: tx, side: THREE.DoubleSide}));
      const wallB = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 0.78, 24, 1, true), wm); wallB.position.y = 0.39; wallB.castShadow = true; this.basket.add(wallB);
      const bot = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), wm); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.02; this.basket.add(bot);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 8, 28), twoTone(new THREE.MeshLambertMaterial({color: '#8a5a2a'}))); rim.rotation.x = Math.PI / 2; rim.position.y = 0.78; this.basket.add(rim);
      const rm = new THREE.MeshLambertMaterial({color: '#4a3420'});
      for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 5), rm); this.G.add(r); this.ropes.push(r); }
      this.G.add(this.basket); }
    // ---- the window in the Damascus wall (2 Cor 11:33): warm lamp-lit opening with a wooden frame + sill ----
    { this.win = new THREE.Group(); this.win.position.set(WX, WY, WFZ); this.G.add(this.win);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshBasicMaterial({color: new THREE.Color(0.95, 0.55, 0.22)})); glow.position.z = 0.012; glow.layers.set(NOINK); this.win.add(glow);
      const fm = twoTone(new THREE.MeshLambertMaterial({color: '#5a3a20'}));
      box(this.win, 1.0, 0.1, 0.16, fm, 0, 0.5, 0.06); box(this.win, 1.1, 0.12, 0.28, fm, 0, -0.5, 0.12); box(this.win, 0.1, 1.0, 0.16, fm, -0.45, 0, 0.06); box(this.win, 0.1, 1.0, 0.16, fm, 0.45, 0, 0.06);
      const lg = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(1.0, 0.6, 0.25), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending})); lg.scale.set(2.2, 2.2, 1); lg.position.z = 0.3; lg.layers.set(NOINK); this.win.add(lg); }
    // ---- the hall as a synagogue: hide the gold throne seat, keep the dais as the reading platform ----
    this.palace.children.forEach((c) => { const m = c as THREE.Mesh; const p = m.position; if (m.isMesh && Math.abs(p.x - 0.15) < 0.8 && p.z < -3.3 && p.z > -4.1 && p.y > 0.6 && p.y < 2.3) m.visible = false; });
    // ======== EPHESUS additions ========
    // ---- Demetrius' stall in the street (part of the nahor group: visible only on the street) ----
    { const S0 = new THREE.Group(); S0.position.set(ST.x, gH(ST.x, ST.z), ST.z); this.nahor.add(S0);
      const wood = twoTone(new THREE.MeshLambertMaterial({color: '#8a5a32'})), cloth = new THREE.MeshLambertMaterial({color: '#2f5ba0', side: THREE.DoubleSide});
      box(S0, 1.9, 0.08, 0.85, wood, 0, 0.86, 0);
      for (const sx of [-0.85, 0.85]) for (const sz of [-0.36, 0.36]) box(S0, 0.07, 0.86, 0.07, wood, sx, 0.43, sz);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshLambertMaterial({color: '#c2453f', side: THREE.DoubleSide})); fr.position.set(0, 0.56, 0.44); S0.add(fr);
      for (const sx of [-0.95, 0.95]) box(S0, 0.07, 2.4, 0.07, wood, sx, 1.2, -0.55);
      const aw = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), cloth); aw.position.set(0, 2.25, -0.05); aw.rotation.x = -1.05; S0.add(aw);
      const silver = new THREE.MeshLambertMaterial({color: '#e2e7ef', emissive: '#4a505c'}), dark = new THREE.MeshLambertMaterial({color: '#2a2a34'});
      const shrine = (s: number) => { const g = new THREE.Group();
        box(g, 0.34, 0.05, 0.26, silver, 0, 0.025, 0); box(g, 0.3, 0.03, 0.22, silver, 0, 0.065, 0);
        for (const cx of [-0.12, -0.04, 0.04, 0.12]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.2, 8), silver); c.position.set(cx, 0.18, 0.08); g.add(c); }
        box(g, 0.24, 0.18, 0.02, dark, 0, 0.17, -0.05); for (const cx of [-0.12, 0.12]) box(g, 0.03, 0.2, 0.14, silver, cx, 0.18, -0.02);
        box(g, 0.34, 0.03, 0.26, silver, 0, 0.295, 0);
        const sh2 = new THREE.Shape(); sh2.moveTo(-0.18, 0); sh2.lineTo(0.18, 0); sh2.lineTo(0, 0.1); sh2.closePath();
        const rg = new THREE.ExtrudeGeometry(sh2, {depth: 0.26, bevelEnabled: false}); rg.translate(0, 0, -0.13); const roof = new THREE.Mesh(rg, silver); roof.position.y = 0.31; g.add(roof);
        g.scale.setScalar(s); g.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); return g; };
      [[-0.65, 0.1, 1.0, 0.3], [-0.2, -0.15, 1.25, -0.2], [0.25, 0.12, 0.9, 0.1], [0.68, -0.1, 1.1, -0.35], [0.05, 0.25, 0.7, 0.4]].forEach(([x, z, s, r]) => { const g = shrine(s); g.position.set(x, 0.9, z); g.rotation.y = r; S0.add(g); });
      // a shelf of more shrines behind
      box(S0, 1.6, 0.06, 0.4, wood, 0, 1.35, -0.48); for (let i = 0; i < 4; i++) { const g = shrine(0.75); g.position.set(-0.6 + i * 0.4, 1.38, -0.48); S0.add(g); }
    }
    // ======== ATHENS additions ========
    // ---- the altar TO THE UNKNOWN GOD (Acts 17:23), front face toward +z ----
    { const AG = new THREE.Group(); AG.position.set(ALT.x, gH(ALT.x, ALT.z), ALT.z); this.nahor.add(AG);
      const mTex = (seed: number, base: string) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; let x0 = seed; const r = () => ((x0 = (x0 * 9301 + 49297) % 233280) / 233280);
        g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,110,100,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 9; i++) { g.beginPath(); let x = r() * 256, y = r() * 256; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.3) * 60; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
        for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,250' : '150,140,130'},0.25)`; g.fillRect(r() * 256, r() * 256, 2, 2); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
      const marM = twoTone(new THREE.MeshLambertMaterial({map: mTex(17, '#eee6d6')})), marD = twoTone(new THREE.MeshLambertMaterial({map: mTex(23, '#d8ccb4')}));
      box(AG, 1.8, 0.18, 1.2, marD, 0, 0.09, 0); box(AG, 1.6, 0.12, 1.05, marM, 0, 0.24, 0);
      const bodyA = box(AG, 1.36, 0.86, 0.84, marM, 0, 0.73, 0) as THREE.Mesh; bodyA.castShadow = true;
      box(AG, 1.56, 0.1, 1.0, marD, 0, 1.21, 0); box(AG, 1.46, 0.1, 0.92, marM, 0, 1.31, 0);
      for (const sx of [-0.62, 0.62]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 14), marM); v.rotation.x = Math.PI / 2; v.position.set(sx, 1.42, 0); AG.add(v); }
      // laurel garland + two offering bowls with fruit on top
      const bowlM = twoTone(new THREE.MeshLambertMaterial({color: '#b8763a'}));
      for (const sx of [-0.32, 0.3]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 14), bowlM); b.position.set(sx, 1.42, 0.05); AG.add(b);
        for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshLambertMaterial({color: ['#c2453f', '#e8a83a', '#6a2a7a', '#7fae3a'][k]})); f.position.set(sx + (k % 2 - 0.5) * 0.09, 1.5 + (k > 1 ? 0.05 : 0), 0.05 + (k < 2 ? 0.04 : -0.04)); AG.add(f); } }
      // the inscription panel (carved letters), slightly proud of the front face
      const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d')!;
      g.fillStyle = '#efe7d6'; g.fillRect(0, 0, 640, 400); g.strokeStyle = '#8a7a62'; g.lineWidth = 10; g.strokeRect(14, 14, 612, 372); g.lineWidth = 3; g.strokeRect(30, 30, 580, 340);
      const carve = (txt: string, y: number, size: number) => { g.font = `bold ${size}px "DejaVu Serif", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,250,0.9)'; g.fillText(txt, 322, y + 3); g.fillStyle = '#4a2e1e'; g.fillText(txt, 320, y); };
      carve('ΑΓΝΩΣΤΩ ΘΕΩ', 78, 42); carve('TO THE', 158, 64); carve('UNKNOWN', 238, 92); carve('GOD', 326, 92);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
      const pan = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.775), new THREE.MeshBasicMaterial({map: tx, color: new THREE.Color(0.93, 0.9, 0.86)})); pan.position.set(0, 0.73, 0.425); pan.layers.set(NOINK); AG.add(pan);
      AG.traverse((o) => { (o as THREE.Mesh).receiveShadow = true; });
      // ---- the marble bench where Paul waits (v16) ----
      const BG0 = new THREE.Group(); BG0.position.set(BENCH.x, gH(BENCH.x, BENCH.z), BENCH.z); this.nahor.add(BG0);
      box(BG0, 1.9, 0.1, 0.5, marM, 0, 0.42, 0); for (const sx of [-0.75, 0.75]) box(BG0, 0.26, 0.37, 0.42, marD, sx, 0.185, 0);
      // ---- statues on pedestals around the agora (v16 "the city wholly given to idolatry") ----
      const SC: [Costume, string, string, string][] = [
        [{body: '#e0d8c8', body2: '#f2ece0', long: 1.55, belt: '#c8bca8', hair: '#d8d0c0', beard: '#d8d0c0', mustache: '#d8d0c0', skin: '#efe8dc'} as Costume, 'pointUp', 'calm', 'm'],
        [{body: '#d8a838', body2: '#f0c860', long: 1.5, belt: '#a87820', hair: '#b88a28', beard: '#b88a28', skin: '#e8b840', crown: '#f0c860'} as Costume, 'armsUp', 'smug', 'g'],
        [{body: '#e0d8c8', body2: '#f2ece0', long: 1.6, belt: '#c8bca8', hood: '#e8e0d0', lashes: true, skin: '#efe8dc'} as Costume, 'hold2', 'calm', 'm'],
        [{body: '#c89a38', body2: '#e8c058', long: 1.5, belt: '#987018', helm: '#d8a838', plume: '#c88a28', skin: '#d8a838'} as Costume, 'point', 'determined', 'g'],
        [{body: '#e0d8c8', body2: '#f2ece0', long: 1.55, belt: '#c8bca8', wrap: '#ece4d4', beard: '#d8d0c0', skin: '#efe8dc'} as Costume, 'bless', 'smug', 'm'],
        [{body: '#d8a838', body2: '#f0c860', long: 1.55, belt: '#a87820', hood: '#e8c058', lashes: true, skin: '#e8b840'} as Costume, 'welcome', 'calm', 'g'],
      ];
      const tmp = document.createElement('canvas'); tmp.width = CW; tmp.height = CH; const tctx = tmp.getContext('2d')!;
      const smats = SC.map(([cos, pose, face, kind], i) => { tctx.clearRect(0, 0, CW, CH); drawChar(tctx, cos, POSES2[pose] ?? POSES2.stand, face as Face2, 0, 300 + i, 'none', 0, '', 0, '');
        const cv = document.createElement('canvas'); cv.width = 300; cv.height = 500; const cx = cv.getContext('2d')!;
        cx.filter = kind === 'm' ? 'grayscale(1) brightness(1.6) contrast(0.85)' : 'sepia(1) saturate(2.4) hue-rotate(-6deg) brightness(1.08)'; cx.drawImage(tmp, 0, 0, 300, 500);
        const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({map: t2, emissiveMap: t2, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: kind === 'm' ? 0.45 : 0.2, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide}); });
      const sh2 = 2.4, sw2 = (sh2 * CW) / CH; const sgeo = new THREE.PlaneGeometry(sw2, sh2); sgeo.translate(0, sh2 / 2 - (sh2 * (CH - 975)) / CH, 0);
      const pedestal = (P: THREE.Object3D, x: number, y: number, z: number) => { box(P, 1.1, 0.16, 1.1, marD, x, y + 0.08, z); const p = box(P, 0.86, 1.1, 0.86, marM, x, y + 0.71, z) as THREE.Mesh; p.castShadow = true; box(P, 1.04, 0.14, 1.04, marD, x, y + 1.33, z); };
      STATS.forEach(([x, z, v]) => { const gy = gH(x, z); pedestal(this.nahor, x, gy, z); const m = new THREE.Mesh(sgeo, smats[v]); m.position.set(x, gy + 1.4, z); m.layers.set(NOINK); m.castShadow = true; this.nahor.add(m); this.statues.push(m); });
      this.statMats = smats; this.statGeo = sgeo; this.pedestal = pedestal;
    }
    // ---- the theatre ----
    this.theatre = new THREE.Group(); this.theatre.position.set(TH.x, 0, TH.z); this.G.add(this.theatre);
    { const T = this.theatre;
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), twoTone(new THREE.MeshLambertMaterial({color: '#cdb892'}))); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; T.add(ground);
      const orc = new THREE.Mesh(new THREE.CircleGeometry(8.5, 64), twoTone(new THREE.MeshLambertMaterial({color: '#e8dcc0'}))); orc.rotation.x = -Math.PI / 2; orc.position.y = 0.005; orc.receiveShadow = true; T.add(orc);
      const ringM = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.25, 64), new THREE.MeshLambertMaterial({color: '#b89a72'})); ringM.rotation.x = -Math.PI / 2; ringM.position.y = 0.01; T.add(ringM);
      const sector = (r0: number, r1: number, a0: number, a1: number, h: number, m: THREE.Material) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath();
        const g = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 64}); g.rotateX(Math.PI / 2); g.translate(0, h, 0); const me = new THREE.Mesh(g, m); me.receiveShadow = true; T.add(me); return me; };
      const A0 = Math.PI - 0.22, A1 = 2 * Math.PI + 0.22;
      const sm = ['#e2d6bc', '#cbbd9f'].map((c) => twoTone(new THREE.MeshLambertMaterial({color: c})));
      for (let k = 0; k < NT; k++) sector(8.5 + 0.9 * k, 8.5 + 0.9 * (k + 1), A0, A1, 0.42 * (k + 1), sm[k % 2]);
      // aisle stairs: darker radial strips
      const stM = twoTone(new THREE.MeshLambertMaterial({color: '#a8987c'}));
      for (let i = 0; i < 7; i++) { const a = A0 + 0.22 + (i + 0.5) * ((A1 - A0 - 0.44) / 7); for (let k = 0; k < NT; k++) { const r = 8.5 + 0.9 * k + 0.45; const b = box(T, 0.6, 0.06, 0.9, stM, Math.cos(a) * r, 0.42 * (k + 1) + 0.03, Math.sin(a) * r) as THREE.Mesh; b.rotation.y = -a + Math.PI / 2; } }
      // top wall + colonnade
      const wallM = twoTone(new THREE.MeshLambertMaterial({color: '#d8c8a8'}));
      sector(8.5 + 0.9 * NT, 8.5 + 0.9 * NT + 0.6, A0, A1, 0.42 * NT + 1.6, wallM);
      const colM = twoTone(new THREE.MeshLambertMaterial({color: '#f2ead8'}));
      for (let i = 0; i <= 24; i++) { const a = A0 + (i / 24) * (A1 - A0); const r = 8.5 + 0.9 * NT - 0.3; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.6, 10), colM); c.position.set(Math.cos(a) * r, 0.42 * NT + 1.3, Math.sin(a) * r); T.add(c); }
      // the stage (logeion) + the stage building (skene) with doors and columns
      const stoneM = twoTone(new THREE.MeshLambertMaterial({color: '#e0d2b4'}));
      box(T, 22, STAGE_Y, 3.4, stoneM, 0, STAGE_Y / 2, 5.0);
      box(T, 24, 7.6, 1.0, twoTone(new THREE.MeshLambertMaterial({color: '#e6d8bc'})), 0, 3.8, 7.2);
      const doorM = new THREE.MeshLambertMaterial({color: '#3a2a22'});
      for (const x of [-5.5, 0, 5.5]) box(T, x === 0 ? 2.0 : 1.5, x === 0 ? 3.0 : 2.5, 0.1, doorM, x, STAGE_Y + (x === 0 ? 1.5 : 1.25), 6.68);
      for (let i = 0; i < 10; i++) { const x = -10.4 + i * 2.31; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 4.4, 12), colM); c.position.set(x, STAGE_Y + 2.2, 6.35); c.castShadow = true; T.add(c); }
      box(T, 22, 0.5, 1.2, stoneM, 0, STAGE_Y + 4.6, 6.4); box(T, 24.6, 0.4, 1.4, stoneM, 0, 7.8, 7.2);
      const banM = new THREE.MeshLambertMaterial({color: '#8a2a2a', side: THREE.DoubleSide});
      for (const x of [-8.1, -3.5, 3.5, 8.1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.6), banM); b.position.set(x, STAGE_Y + 3.0, 6.66); T.add(b); }
      // two statues on the stage behind the speaker
      for (const [x, v] of [[-7.4, 3], [7.4, 1], [-3.0, 0], [3.0, 4]] as [number, number][]) { this.pedestal(T, x, STAGE_Y, 4.6); const m = new THREE.Mesh(this.statGeo, this.statMats[v]); m.position.set(TH.x + x, STAGE_Y + 1.4, TH.z + 4.6); m.layers.set(NOINK); this.G.add(m); this.tstatues.push(m); }
      // Mount Pion behind the seats + scrub
      const hillM = twoTone(new THREE.MeshLambertMaterial({color: '#8a9a5a'}));
      for (const [x, z, r, sy] of [[-14, -44, 26, 0.55], [18, -48, 30, 0.5], [44, -30, 22, 0.45], [-42, -28, 20, 0.5]] as [number, number, number, number][]) { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), hillM); h.scale.y = sy; h.position.set(x, -2, z); T.add(h); }
      const lf = leafTex('#3f8a3a', '#2a5a26');
      for (const [x, z] of [[-26, -6], [27, -4], [-30, 8], [31, 10], [-20, 14], [22, 15]]) palm(T, x, z, 4.4, 0.05, lf);
      T.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.geometry instanceof THREE.CylinderGeometry)) { m.castShadow = false; m.receiveShadow = true; } });
    }
    // ---- crowd extras: billboards drawn once per costume x variant ----
    { const XW = 200, XH = 333;
      const tmp = document.createElement('canvas'); tmp.width = CW; tmp.height = CH; const tctx = tmp.getContext('2d')!;
      const h = 1.95, w = (h * CW) / CH; const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - (h * (CH - 975)) / CH, 0);
      this.xmats = XCOST.map((c, ci) => XVAR.map(([pose, face, tk]) => { tctx.clearRect(0, 0, CW, CH);
        drawChar(tctx, c, POSES2[pose] ?? POSES2.stand, face as Face2, 0, 200 + ci, 'none', (ci % 3 - 1) * 0.3, '', tk, '');
        const cv = document.createElement('canvas'); cv.width = XW; cv.height = XH; cv.getContext('2d')!.drawImage(tmp, 0, 0, XW, XH);
        const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
        return cardShade(new THREE.MeshLambertMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); }));
      let rs = 5; const rr = () => ((rs = (rs * 9301 + 49297) % 233280) / 233280);
      const A0 = Math.PI - 0.16, A1 = 2 * Math.PI + 0.16;
      for (let k = 0; k < NT - 1; k++) { const r = 8.5 + 0.9 * k + 0.5; const step = 0.82 / r;
        for (let a = A0; a < A1; a += step) { if (rr() > 0.66) continue; const aa = a + (rr() - 0.5) * step * 0.4;
          const m = new THREE.Mesh(geo, this.xmats[0][0]); m.layers.set(NOINK); m.castShadow = false;
          const ex = {m, x: TH.x + Math.cos(aa) * r, y: 0.42 * (k + 1), z: TH.z + Math.sin(aa) * r, ci: Math.floor(rr() * XCOST.length), ph: rr(), ord: rr() * 0.7 + (k / NT) * 0.3};
          m.position.set(ex.x, ex.y, ex.z); this.G.add(m); this.extras.push(ex); } }
    }
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    R.add(this.sun, this.sun.target);
    for (let i = 0; i < 10; i++) { const c = makeCamel(101 + i * 13, ['#c2453f', '#2f5ba0', '#f2b92b', '#2f7f6a', '#8a3a8a'][i % 5]); this.G.add(c); this.camels.push(c); }
    for (const k of CAST_KEYS) {
      const card = new Card(COST[k], 2.05); this.G.add(card.mesh); this.cards[k] = card;
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); this.G.add(blob); this.blobs[k] = blob;
    }
    // Rebekah riding: a separate card that sits on the lead camel in the 'home' caravan
    const rider = new Card(COST.woman, 2.05); this.G.add(rider.mesh); this.cards.rider = rider;
    const stt = starTex();
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stt, color: new THREE.Color(3.0, 2.6, 1.5), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false})); s.layers.set(NOINK); s.renderOrder = 10; this.G.add(s); this.sparks.push(s); }
    // holy light: crossed soft planes (a shaft from above) + a gold pool on the ground
    const stx = shaftTex();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9), new THREE.MeshBasicMaterial({map: stx, color: new THREE.Color(1.5, 1.2, 0.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
      m.rotation.y = (i * Math.PI) / 3; m.layers.set(NOINK); this.G.add(m); this.shaft.push(m);
    }
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.4, 1.0, 0.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.pool.rotation.x = -Math.PI / 2; this.pool.layers.set(NOINK); this.G.add(this.pool);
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

  placeCamels(t: number, cs: CamelSt | undefined) {
    const f = cs?.f ?? 'none';
    const ride = this.cards.rider; ride.mesh.visible = false;
    this.camels.forEach((c, i) => {
      c.visible = f !== 'none';
      if (!c.visible) return;
      let x = 0, z = 0, ry = 0, kneel = cs?.kneel ?? 0, drink = 0, walk: number | null = null, look = 0;
      if (f === 'camp') {
        // a line beside the tent, heads toward the tent (-x)
        x = 1.6 + i * 1.25; z = 5.6 + (i % 2) * 0.35; ry = Math.PI; look = Math.sin(i * 1.7) * 0.4;
      } else if (f === 'road' || f === 'home') {
        // caravan in single file; road = going +x (to Nahor), home = coming -x toward the camp
        const k = cs?.k ?? 0;
        if (f === 'road') { x = lerp(28.6, 32.6, k) - i * 2.0; z = 6.0; ry = 0; }
        else { x = lerp(19, 14.5, k) + i * 2.0; z = 6.0; ry = Math.PI; }
        walk = t * 5.2 + i * 0.7; kneel = 0;
      } else if (f === 'well') {
        // 4 drinking at the trough (standing, heads toward +z), 6 kneeling behind
        if (i < 4) { x = TR.x0 + 0.5 + i * 1.0; z = TR.z - 1.95; ry = -Math.PI / 2; drink = cs?.drink ?? 0; kneel = drink > 0 ? 0 : (cs?.kneel ?? 1); }
        else { const j = i - 4; x = WELL.x - 0.2 + j * 1.25 + (j % 2) * 0.3; z = WELL.z - 4.9 - (j % 2) * 0.9; ry = -Math.PI / 2 + Math.sin(j * 2.1) * 0.35; kneel = cs?.drink ? 1 : (cs?.kneel ?? 1); look = Math.sin(j * 1.3 + t * 0.5) * 0.3; }
      }
      c.position.set(x, gH(x, z), z); c.rotation.y = ry;
      setCamel(c, {kneel, drink, walk, t, look});
      if (f === 'home' && i === 0 && cs?.rider) {
        const a: CastSt = {x, z, y: gH(x, z) + 1.55, pose: 'sit', face: 'grin', seed: 7, look: -0.5, item: ''};
        ride.mesh.visible = true; ride.mesh.position.set(a.x - 0.1, a.y!, a.z + 0.05); ride.mesh.scale.setScalar(1); ride.draw(a, t);
      }
    });
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const G = this.G;
    const P = LOOKS[st.mood] ?? LOOKS.day;
    if (!scene.fog) scene.fog = new THREE.Fog('#f0d0a8', 60, 400);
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
    // sun + shadow camera follow the look point so the far-off well yard gets shadows too
    const lp = st.cam.look;
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(lp[0] + spos[0], spos[1], lp[2] + spos[2]);
    this.sun.target.position.set(lp[0], 0, lp[2]);
    this.sun.intensity = 1;
    (G.userData.E as THREE.Group).visible = false;
    (G.userData.sheep as Sheep[]).forEach((s) => { const ph = s.userData.ph; const d = Math.max(0, Math.sin(t * 0.9 + ph)); s.userData.head.position.y = 0.66 - d * 0.32; s.userData.head.rotation.z = -d * 0.6; });
    // trough water level
    const wat = this.nahor.userData.water as THREE.Mesh; const wl = st.water ?? 0;
    wat.visible = wl > 0.02; wat.position.y = (this.nahor.userData.ty as number) + 0.14 + wl * 0.3;
    (wat.material as THREE.MeshLambertMaterial).map!.offset.set(t * 0.05, Math.sin(t) * 0.02);
    this.nahor.visible = st.loc === 'wall';
    this.palace.visible = st.loc === 'palace';
    this.camp.visible = st.loc === 'camp';
    if (!this.G.userData.hrk) { this.G.userData.hrk = 1; this.G.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.geometry as any).type === 'IcosahedronGeometry' && m.position.x > 5.5 && m.position.x < 18 && m.position.z > 0.5 && m.position.z < 14) m.visible = false; }); }
    (G.userData.sheep as Sheep[]).forEach((s) => (s.visible = false));
    this.flames.forEach((fl, i) => { const f = 1 + Math.sin(t * 11 + i * 2.1) * 0.1 + Math.sin(t * 17.3 + i) * 0.05; fl.scale.set(1.0 * f, 1.3 * f, 1); });
    const wallK = st.wall ?? 0;
    const segTop = (sg: {x: number; n0: number; s: number; base: number}) => { const p = Math.max(0, Math.min(1, (wallK - sg.s * 0.3) / 0.7)); const n = wallK >= 0.999 ? 7 : sg.n0 + (7 - sg.n0) * p; return n; };
    this.segs.forEach((sg) => { const n = segTop(sg); sg.courses.forEach((m, c) => { m.visible = c < Math.floor(n + 1e-6); }); sg.mer.visible = wallK >= 0.995; });
    this.rubble.forEach((r, i) => { r.visible = wallK < 0.6 + (i % 5) * 0.08; });
    this.burnt.visible = wallK < 0.99;
    const ruin = wallK < 0.45;
    this.gateTop.forEach((m) => (m.visible = !ruin));
    this.towers.forEach((m) => { if (m.userData.y0 === undefined) m.userData.y0 = m.position.y; const sc = ruin ? 0.5 : 1; m.scale.y = sc; m.position.y = m.userData.y0 * sc; });
    this.smoke.forEach((sp, i) => { sp.visible = !!st.smoke && st.loc === 'wall'; if (!sp.visible) return; const ph = (t * 0.35 + i / 6) % 1; sp.position.set(56 + Math.sin(i * 2.3) * 0.7 + ph * 0.4, gH(56, -8.4) + 0.2 + ph * 3.2, -8.4 + Math.cos(i) * 0.5); const sz = 0.6 + ph * 1.8; sp.scale.set(sz, sz, 1); (sp.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - ph); });
    this.torches.forEach((tg, i) => { tg.visible = !!st.night && st.loc === 'wall'; const fl = tg.children[1] as THREE.Sprite; const f = 1 + Math.sin(t * 13 + i * 2) * 0.08; fl.scale.set(1.1 * f, 1.4 * f, 1); });
    this.fox.visible = !!st.fox && st.loc === 'wall';
    if (st.fox) { const fx = st.fox; const sg = this.segs.reduce((a, b) => (Math.abs(b.x - fx.x) < Math.abs(a.x - fx.x) ? b : a)); const top = sg.base + Math.floor(segTop(sg) + 1e-6) * 0.6; this.fox.position.set(fx.x, top + Math.max(0, (fx.hop ?? 1) - 1) * 1.2, fx.z); }
    this.jar.visible = !!st.jar && st.loc === 'well';
    const bb = st.bier; this.bier.visible = !!bb;
    if (bb) { const bob = bb.walk ? Math.abs(Math.sin(t * 6.4)) * 0.03 : 0; this.bier.position.set(bb.x, gH(bb.x, bb.z) + BH + bob, bb.z); }
    this.placeCamels(t, st.camels);
    // basket + ropes
    const seg = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a); const L = d.length(); m.visible = L > 0.01; m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    this.win.visible = st.loc === 'wall';
    this.ropes.forEach((r) => (r.visible = false));
    if (st.basket && st.loc === 'wall') {
      const by = st.basket.y, sw = st.basket.sway ?? 0;
      this.basket.visible = true; this.basket.position.set(WX + sw * 0.6, by, BZ); this.basket.rotation.set(0, t * 0.15, sw);
      const ring = new THREE.Vector3(WX + sw * 0.2, by + 2.0, BZ - 0.25);
      for (let i = 0; i < 2; i++) { const a = i * Math.PI; seg(this.ropes[i], new THREE.Vector3(WX + sw * 0.6 + Math.cos(a) * 0.55, by + 0.78, BZ + Math.sin(a) * 0.55), ring); }
      if (by > BG + 0.02) seg(this.ropes[4], ring, new THREE.Vector3(WX, WY - 0.42, WFZ + 0.18)); else this.ropes[4].visible = false;
    } else if (st.hbasket && st.loc === 'palace') {
      this.basket.visible = true; this.basket.position.set(HB.x, 0, HB.z); this.basket.rotation.set(0, 0, 0);
    } else this.basket.visible = false;
    // holy light
    const hk = st.holy ?? 0; const ha = st.holyAt ?? [0, 0];
    this.shaft.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk) * (0.16 + 0.04 * Math.sin(t * 2.2 + i)); m.visible = hk > 0.01; m.position.set(ha[0], gH(ha[0], ha[1]) + 4.5, ha[1] - 0.9); });
    (this.pool.material as THREE.MeshBasicMaterial).opacity = Math.min(0.6, hk * 0.6); this.pool.visible = hk > 0.01; this.pool.position.set(ha[0], gH(ha[0], ha[1]) + 0.06, ha[1]);
    // ---- camera ----
    this.root.updateMatrixWorld(true);
    const shk = st.shake;
    const jit: V3 = [Math.sin(t * 61) * 0.04 * shk, Math.sin(t * 53 + 1) * 0.03 * shk, 0];
    cam.position.set(st.cam.pos[0] + jit[0], st.cam.pos[1] + jit[1], st.cam.pos[2]);
    const look = new THREE.Vector3(...st.cam.look);
    cam.up.set(0, 1, 0);
    cam.fov = st.cam.fov + 5 * (1 - sstep((st.lt ?? 9) / 0.5)); cam.updateProjectionMatrix();
    cam.lookAt(look);
    if (st.cam.roll || shk) cam.rotateZ(THREE.MathUtils.degToRad((st.cam.roll ?? 0) + Math.sin(t * 61) * shk * 1.5));
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    // ---- theatre + crowd extras ----
    this.theatre.visible = st.loc === 'theatre';
    { const cp = cam.position; for (const m of this.statues) m.rotation.set(0, Math.atan2(cp.x - m.position.x, cp.z - m.position.z), 0);
      for (const m of this.tstatues) { m.visible = st.loc === 'theatre'; m.rotation.set(0, Math.atan2(cp.x - m.position.x, cp.z - m.position.z), 0); } }
    { const mob = st.mob; const cp = cam.position; const show = !!mob && st.loc === 'theatre'; const n = mob?.n ?? 1;
      const castPts = Object.values(st.cast).filter(Boolean) as CastSt[];
      for (const ex of this.extras) {
        let vis = show && ex.ord < n;
        if (vis) { const dx = ex.x - cp.x, dz = ex.z - cp.z, dy = ex.y - cp.y; if (dx * dx + dz * dz + dy * dy < 3.2 * 3.2) vis = false; }
        if (vis && castPts.some((c) => Math.abs(c.x - ex.x) < 0.7 && Math.abs(c.z - ex.z) < 0.7)) vis = false;
        ex.m.visible = vis; if (!vis) continue;
        let v = 4; const md = mob!.mode;
        if (md === 'shout' || (md === 'confused' && ex.ph >= 0.45)) v = Math.floor(t * 2.2 + ex.ph * 9) % 3;
        else if (md === 'confused') v = 3;
        else if (md === 'laugh') v = ex.ph < 0.65 ? 5 + (Math.floor(t * 1.5 + ex.ph * 7) % 2) : 9;
        else if (md === 'chat') v = [7, 8, 3, 7][Math.floor(t * 0.8 + ex.ph * 11) % 4];
        else if (md === 'listen') v = ex.ph < 0.5 ? 9 : 4;
        ex.m.material = this.xmats[ex.ci][v];
        const bob = v < 3 || v === 5 || v === 6 ? Math.abs(Math.sin(t * 6 + ex.ph * 6)) * 0.05 : 0;
        ex.m.position.set(ex.x, ex.y + bob, ex.z);
        ex.m.rotation.set(0, Math.atan2(cp.x - ex.x, cp.z - ex.z), 0);
      }
    }

    TONE.uWarmPos.value.copy(new THREE.Vector3(ha[0], 1.2, ha[1]).applyMatrix4(cam.matrixWorldInverse));
    const wk = Math.min(1, hk) * 0.5;
    TONE.uWarmCol.value.set(1.5 * wk, 0.8 * wk, 0.3 * wk); TONE.uWarmR.value = 6;
    if (this.cards.rider.mesh.visible) this.cards.rider.face(cam);
    if (this.camp.visible) { const cp = new THREE.Vector3(); cam.getWorldPosition(cp); this.horses.forEach((m) => { m.rotation.set(0, Math.atan2(cp.x - m.position.x, cp.z - m.position.z), 0); m.scale.x = m.userData.flip ? -1 : 1; }); }
    if (this.fox.visible) { const cp = new THREE.Vector3(); cam.getWorldPosition(cp); this.fox.rotation.set(0, Math.atan2(cp.x - this.fox.position.x, cp.z - this.fox.position.z), 0); }
    // ---- sparkles ----
    const spk = st.sparkle;
    this.sparks.forEach((sp2, i) => {
      sp2.visible = !!spk && spk.k > 0 && spk.k < 1;
      if (!spk || !sp2.visible) return;
      const a = (i / 7) * Math.PI * 2 + spk.k * 2, r = (0.25 + (i % 3) * 0.18) * (spk.s ?? 1) * (0.4 + spk.k);
      sp2.position.set(spk.at[0] + Math.cos(a) * r, spk.at[1] + Math.sin(a) * r * 0.8 + (i % 2) * 0.1 * (spk.s ?? 1), spk.at[2]);
      const life = Math.sin(Math.min(1, spk.k * 1.4 - (i % 4) * 0.08) * Math.PI);
      const sz = Math.max(0.001, life) * 0.45 * (spk.s ?? 1) * (0.7 + (i % 3) * 0.3);
      sp2.scale.set(sz, sz, 1);
    });
    // ---- cast ----
    for (const [k, card] of Object.entries(this.cards)) {
      if (k === 'rider') continue;
      const a = st.cast[k];
      const blob = this.blobs[k];
      card.mesh.visible = !!a; blob.visible = false;
      if (!a) continue;
      card.mesh.position.set(a.x, a.y ?? 0, a.z);
      card.mesh.scale.setScalar(a.scale ?? 1);
      if (!a.lie) { blob.visible = true; blob.position.set(a.x, (a.y ?? 0) + 0.04, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
  // the king's throne room at Shushan: bright, warm
  palace: {lit: [1.6, 1.44, 1.22], shd: [0.64, 0.58, 0.92], tint: [1.0, 0.97, 0.93], zen: [0.1, 0.32, 0.86], hor: [0.7, 0.8, 0.95], fog: '#e8d0b0', fogNear: 90, fogFar: 460, cloudAmt: 0.5, sunPos: [-4, 18, 9], sunDir: [0.15, 0.9, 0.35], sat: 1.15},
  // Jerusalem in ruins: dusty, overcast
  ruin: {lit: [1.45, 1.32, 1.18], shd: [0.56, 0.52, 0.8], tint: [0.98, 0.95, 0.92], zen: [0.32, 0.4, 0.6], hor: [0.8, 0.76, 0.72], fog: '#c8b8a8', fogNear: 70, fogFar: 380, cloud: [0.86, 0.84, 0.83], cloudAmt: 0.95, sunAmt: 0.5, sunPos: [-6, 16, 10], sat: 0.98},
  // night shift at the wall (Neh 4:21-23)
  night: {lit: [1.0, 1.0, 1.32], shd: [0.4, 0.4, 0.76], tint: [0.9, 0.92, 1.06], zen: [0.03, 0.05, 0.2], hor: [0.14, 0.18, 0.38], fog: '#1a2040', fogNear: 40, fogFar: 260, cloud: [0.3, 0.32, 0.45], cloudAmt: 0.25, sunCol: [0.6, 0.7, 1], sunAmt: 0.3, sunDir: [-0.3, 0.5, -0.6], sunPos: [-6, 16, 10], sat: 1.0},
  // noon at Sychar (v6 "about the sixth hour"): high white sun, deep blue sky, short shadows
  noon: {lit: [1.64, 1.46, 1.22], shd: [0.6, 0.56, 0.92], tint: [1.0, 0.97, 0.93], zen: [0.08, 0.3, 0.88], hor: [0.68, 0.8, 0.96], fog: '#e8d0b0', fogNear: 90, fogFar: 460,
    cloud: [1, 0.98, 0.95], cloudAmt: 0.5, sunCol: [1, 0.92, 0.7], sunAmt: 1.2, sunDir: [0.15, 0.92, 0.35], sunPos: [-4, 18, 7], sat: 1.18},
  // bright desert afternoon at Abraham's camp
  day: {lit: [1.62, 1.42, 1.18], shd: [0.62, 0.56, 0.9], tint: [1.0, 0.96, 0.92], zen: [0.1, 0.32, 0.86], hor: [0.7, 0.8, 0.95], fog: '#e8c8a8', fogNear: 90, fogFar: 460,
    cloud: [1, 0.97, 0.94], cloudAmt: 0.6, sunCol: [1, 0.85, 0.6], sunAmt: 1, sunDir: [-0.4, 0.5, 0.75], sunPos: [-9, 15, 12], sat: 1.18},
  // evening at the well (v11): golden low sun, still bright, warm sky
  eve: {lit: [1.6, 1.4, 1.12], shd: [0.58, 0.52, 0.9], tint: [1.02, 0.96, 0.9], zen: [0.12, 0.3, 0.8], hor: [0.95, 0.84, 0.68], fog: '#f0c090', fogNear: 80, fogFar: 420,
    cloud: [1, 0.86, 0.72], cloudAmt: 0.65, sunCol: [1, 0.72, 0.4], sunAmt: 1.2, sunDir: [-0.6, 0.25, 0.5], sunPos: [-11, 9, 9], sat: 1.2},
  // eventide back home (v63): orange-pink dusk
  dusk: {lit: [1.6, 1.18, 0.92], shd: [0.52, 0.42, 0.8], tint: [1.06, 0.9, 0.86], zen: [0.22, 0.22, 0.55], hor: [1.0, 0.62, 0.45], fog: '#e8a080', fogNear: 70, fogFar: 380,
    cloud: [1, 0.72, 0.6], cloudAmt: 0.75, sunCol: [1, 0.6, 0.3], sunAmt: 1.3, sunDir: [0.7, 0.14, 0.2], sunPos: [12, 6, 6], sat: 1.2},
};

const GRADE_DAY: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.84, 0.95, 1], sat: [1.1, 1.2, 1.1], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.008, 0.006], vig: [0.16, 0.42]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new RebWorld(), []);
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
      WebkitTextStroke: '10px #141014', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35), 0 0 16px rgba(0,0,0,0.3)', letterSpacing: -0.5}}>{w.w.replace(/^five\b/i, '5')}</div>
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
  const fs = Math.min(150, Math.floor(860 / Math.max(1, text.length * 0.6)));
  return (
    <div style={{position: 'absolute', top: y, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color, fontSize: fs, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>
      {sub ? <div style={{fontSize: 64, color: '#fff', WebkitTextStroke: '9px #141014', marginBottom: 10}}>{sub}</div> : null}
      {text}
    </div>
  );
};

const LIST = ['IN PRISONS', 'FORTY STRIPES SAVE ONE ×5', 'BEATEN WITH RODS ×3', 'STONED ONCE', 'SHIPWRECKED ×3', 'A NIGHT AND A DAY IN THE DEEP', 'HUNGER · THIRST · COLD', 'LET DOWN IN A BASKET'];
const ListCard: React.FC<{n: number; end: number}> = ({n, end}) => {
  const circ = Math.max(0, Math.min(1, n - 7));
  return (
    <div style={{position: 'absolute', left: 90, top: 330, width: 900, height: 900, background: '#f3e3bd', border: '8px solid #3a2414', borderRadius: 26, boxShadow: '0 20px 0 rgba(0,0,0,0.35)', transform: 'rotate(-2deg)', overflow: 'hidden', fontFamily: 'Poppins', fontWeight: 700, color: '#2a1a10'}}>
      <div style={{textAlign: 'center', fontSize: 46, marginTop: 34, color: '#8a2a1a', letterSpacing: 2}}>WHAT I SUFFERED</div>
      <div style={{position: 'absolute', left: 60, top: 120, width: 800}}>
        {LIST.map((l, i) => {
          const o = Math.max(0, Math.min(1, (n - i) * 2));
          const last = i === LIST.length - 1;
          return <div key={i} style={{fontSize: last ? 52 : 42, lineHeight: 1.0, margin: last ? '34px 0 0 0' : '0 0 26px 0', opacity: o, transform: `translateX(${(1 - o) * -30}px)`, color: last ? '#8a2a1a' : '#2a1a10', whiteSpace: 'nowrap', position: 'relative'}}>
            {last ? '... ' : '• '}{l}
            {last && circ > 0 ? <svg width={760} height={120} style={{position: 'absolute', left: -30, top: -32, overflow: 'visible'}}><ellipse cx={380} cy={56} rx={370} ry={56} fill="none" stroke="#d8261a" strokeWidth={10} strokeDasharray={1800} strokeDashoffset={1800 * (1 - circ)} transform="rotate(-2 380 56)" /></svg> : null}
          </div>;
        })}
      </div>
    </div>
  );
};
const DictCard: React.FC<{k: number}> = ({k}) => {
  const def = 'paying money for a church position, or for a holy thing.';
  const n = Math.floor(Math.max(0, Math.min(1, (k - 0.25) / 0.6)) * def.length);
  const o1 = Math.min(1, k * 5), o3 = Math.max(0, Math.min(1, (k - 0.85) * 8));
  return (
    <div style={{position: 'absolute', left: 90, top: 300, width: 900, height: 760, background: '#f6ecd2', border: '8px solid #3a2414', borderRadius: 26, boxShadow: '0 20px 0 rgba(0,0,0,0.35)', transform: `rotate(-2deg) scale(${0.85 + 0.15 * o1})`, opacity: o1, overflow: 'hidden', fontFamily: 'Poppins', fontWeight: 700, color: '#2a1a10'}}>
      <div style={{textAlign: 'center', fontSize: 40, marginTop: 30, color: '#8a2a1a', letterSpacing: 4}}>DICTIONARY</div>
      <div style={{position: 'absolute', left: 70, top: 120, width: 780}}>
        <div style={{fontSize: 120, lineHeight: 1, color: '#2a1a10'}}>simony</div>
        <div style={{fontSize: 40, color: '#7a5a3a', margin: '14px 0 30px 4px'}}>(noun)</div>
        <div style={{fontSize: 52, lineHeight: 1.25, minHeight: 200}}>{def.slice(0, n)}</div>
        <div style={{fontSize: 44, color: '#8a2a1a', marginTop: 40, opacity: o3}}>from Simon, Acts 8:18</div>
      </div>
    </div>
  );
};
const Clock: React.FC<{k: number}> = ({k}) => {
  const a = k * 2 * 360; const hrs = Math.min(2, Math.floor(k * 2 + 0.001));
  return (
    <div style={{position: 'absolute', right: 60, top: 520, width: 240, textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700}}>
      <svg width={220} height={220} viewBox="-110 -110 220 220">
        <circle r={100} fill="#f6ecd2" stroke="#141014" strokeWidth={12} />
        {Array.from({length: 12}).map((_, i) => <line key={i} x1={0} y1={-78} x2={0} y2={-90} stroke="#141014" strokeWidth={6} transform={`rotate(${i * 30})`} />)}
        <path d={`M0 0 L0 -86 A86 86 0 ${((a % 360) > 180) ? 1 : 0} 1 ${86 * Math.sin((a % 360) * Math.PI / 180)} ${-86 * Math.cos((a % 360) * Math.PI / 180)} Z`} fill="#ffd84a" opacity={0.6} />
        <line x1={0} y1={0} x2={0} y2={-80} stroke="#c2261a" strokeWidth={9} strokeLinecap="round" transform={`rotate(${a})`} />
        <line x1={0} y1={0} x2={0} y2={-50} stroke="#141014" strokeWidth={11} strokeLinecap="round" transform={`rotate(${a / 12})`} />
        <circle r={10} fill="#141014" />
      </svg>
      <div style={{fontSize: 56, color: '#fff', WebkitTextStroke: '9px #141014', paintOrder: 'stroke fill', marginTop: -6}}>{hrs} HR{hrs === 1 ? '' : 'S'}</div>
    </div>
  );
};
const PoetCard: React.FC<{k: number}> = ({k}) => {
  const o = Math.min(1, k * 4);
  return (
    <div style={{position: 'absolute', left: 110, top: 120, width: 860, height: 450, background: '#f6ecd2', border: '8px solid #3a2414', borderRadius: 26, boxShadow: '0 20px 0 rgba(0,0,0,0.35)', transform: `rotate(-2deg) scale(${0.85 + 0.15 * o})`, opacity: o, overflow: 'hidden', fontFamily: 'Poppins', fontWeight: 700, color: '#2a1a10', textAlign: 'center'}}>
      <div style={{fontSize: 44, marginTop: 30, color: '#8a2a1a', letterSpacing: 3}}>THEIR OWN POETS</div>
      <div style={{fontSize: 62, lineHeight: 1.15, margin: '36px 50px 0 50px'}}>"For we are also his offspring."</div>
      <div style={{fontSize: 36, color: '#7a5a3a', marginTop: 34}}>Aratus, a Greek poet, 3rd century BC</div>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const AthEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  if (s.popY === undefined && s.coc >= 10) s.popY = 285;
  const filt = s.gray ? `grayscale(${s.gray}) contrast(1.15)` : s.sepia ? `sepia(${0.75 * s.sepia}) contrast(1.08) brightness(0.95)` : '';
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: filt || undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
        {s.night ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: s.night, background: 'radial-gradient(ellipse at 55% 55%, rgba(255,214,170,1) 0%, rgba(150,150,210,1) 45%, rgba(40,50,110,1) 100%)'}} /> : null}
      {s.flash ? <div style={{position: 'absolute', inset: 0, background: '#fffbe8', opacity: s.flash}} /> : null}
      </AbsoluteFill>
      {s.list !== undefined ? <ListCard n={s.list} end={s.listEnd ?? 0} /> : null}
      {s.dict !== undefined ? <DictCard k={s.dict} /> : null}
      {s.clock !== undefined ? <Clock k={s.clock} /> : null}
      {s.poet ? <PoetCard k={s.poet} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.popY ?? 330} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
