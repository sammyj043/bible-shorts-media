// Episode 78-feet (STB 5 PM): Jesus washes the disciples' feet (John 13:1-17), ~54 s, Formula v3.
// Martha.tsx engine (Visit/Joseph lineage). locations9 street at night = Jerusalem; locations9 room at x +150 = the upper room at supper,
// NEW long low supper table with 13 seats, front bench for the washing, 3D bronze basin (st.basin), table lamps, `supper` warm-night look, `flip` cast flag.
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
import {drawChar, POSES2, CW, CH, Costume, Face2, INK2} from './toon2';
import {buildStreet, buildRoom, box, LAMPS, makeLamp, makeVessel} from './locations9';
import timing from '../../public/episodes/78-feet/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/78-feet/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const FE_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const END = FE_FRAMES / 30;

// ---------------- cast ----------------
const JC = {body: '#f2ede0', body2: '#e8dcc0', long: 1.5, hair: '#4a2e1a', beard: '#4a2e1a', mustache: '#4a2e1a'};
const COST: Record<string, Costume> = {
  jesusR: {...JC, belt: '#8a5a32', sash: '#b8322a', cape: '#6a3a8a'} as Costume,     // with his outer robe
  jesus: {...JC, belt: '#fbf7ec'} as Costume,                                       // robe laid aside, girded with the towel
  peter: {body: '#2f6fb0', body2: '#e8dcc0', long: 1.08, belt: '#8a5a32', hair: '#8a8278', beard: '#8a8278', mustache: '#8a8278'},
  judas: {body: '#c9a22a', body2: '#5a4028', long: 1.1, belt: '#2a1a12', hood: '#6a5a2a', beard: '#2a1a12', mustache: '#2a1a12'},
  john: {body: '#c0503a', body2: '#f4e6c8', long: 1.4, belt: '#5a4028', hair: '#3b2418'},
  andrew: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.08, belt: '#5a4028', hair: '#6a4a2a', beard: '#6a4a2a'},
  james: {body: '#b8622a', body2: '#f6e2b8', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#3b2a20', beard: '#3b2a20'},
  philip: {body: '#3f8f8a', body2: '#f4ecd8', long: 1.4, belt: '#c9a24a', hair: '#2a1a12', goatee: '#2a1a12'},
  bart: {body: '#8a3a5a', body2: '#f1e2c0', long: 1.35, cap: '#e0b13a', beard: '#3b2a20'},
  matt: {body: '#2f5a9a', body2: '#e8dcc0', long: 1.45, belt: '#c9a24a', hair: '#4a3020', mustache: '#4a3020'},
  thomas: {body: '#6a8a3a', body2: '#efe0b8', long: 1.4, wrap: '#d8c08a', beard: '#5a3a1a'},
  jamesA: {body: '#a8562e', body2: '#f4e6c8', stripes: true, long: 1.35, bandana: '#2f6fb0', beard: '#2a1a12'},
  thad: {body: '#4a6aa8', body2: '#f1e2c0', long: 1.1, hair: '#2a1a12', beard: '#2a1a12'},
  simon: {body: '#b8443a', body2: '#f1e2c0', long: 1.4, wrap: '#f2c25a', beard: '#3b2a20', mustache: '#3b2a20'},
  servant: {body: '#9a8a6a', body2: '#d8c8a0', long: 1.3, rags: true, hair: '#2a1a12'},
  guest: {body: '#7a4a8a', body2: '#f1e2c0', long: 1.1, belt: '#c9a24a', cap: '#b8322a', beard: '#2a1a12'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean; flip?: boolean};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  halo?: {at: V3; s: number; o?: number};
  steam?: number;
  basin?: {x: number; z: number; w: number; splash?: number};
  dust?: V3[];
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'street', mood: 'night', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space); the room is at x +150
const RM = {x: 150, z: 0};
type P2 = {x: number; z: number};
const R = (x: number, z: number): P2 => ({x: RM.x + x, z});
const Q = (x: number, z: number): P2 => ({x, z});   // already absolute
const TBL = {x: 0.6, z: -2.05, w: 4.6, d: 0.8, h: 0.42};   // the supper table (room-local)
const BZ = -2.8;                                            // back-row seat line
const BACKX = (i: number) => -1.6 + i * 0.55;
// supper seats (room-local)
const SEATS: [string, number, number][] = [
  ['thad', BACKX(0), BZ], ['matt', BACKX(1), BZ], ['philip', BACKX(2), BZ], ['john', BACKX(3), BZ], ['JESUS', BACKX(4), BZ], ['peter', BACKX(5), BZ],
  ['james', BACKX(6), BZ], ['andrew', BACKX(7), BZ], ['thomas', BACKX(8), BZ],
  ['simon', -2.35, -2.35], ['judas', -2.35, -1.55], ['bart', 3.55, -2.35], ['jamesA', 3.55, -1.55],
];
const FZ = -0.8;                          // front washing bench line (sitters), bench box behind them
const F = (x: number): P2 => R(x, FZ);
const AND = F(-1.5), JUD = F(-0.15), PET = F(1.45);
const JKX = 0.88;                         // Jesus kneels this far to the right of the sitter (flipped, reaching left to the feet)
const BAS = (p: P2, w = 1, splash?: number) => ({x: p.x + 0.46, z: p.z + 0.18, w, splash});
const HS = {x: 0.1, z: 2.3};              // street: in front of the house door
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const at = (k: string, p: P2, o: Partial<CastSt> = {}) => who(k, p.x, p.z, o);
const SIT = (k: string, p: P2, o: Partial<CastSt> = {}) => at(k, p, {pose: 'sit', face: 'neutral', look: 0.2, ...o});
// everyone at the table; `jk` = which Jesus card ('jesusR' robed / 'jesus' girded / '' none); excl = seats left empty; faces override
const TABLE = (jk: string, excl: string[] = [], faces: Record<string, Partial<CastSt>> = {}) => {
  const out: Record<string, CastSt> = {};
  SEATS.forEach(([k, x, z], i) => {
    const key = k === 'JESUS' ? jk : k; if (!key || excl.includes(key)) return;
    Object.assign(out, SIT(key, R(x, z), {face: k === 'JESUS' ? 'calm' : (['grin', 'neutral', 'laugh', 'neutral', 'grin'] as Face2[])[i % 5], look: x < 0.6 ? 0.35 : -0.35, ...(faces[key] ?? {})}));
  });
  return out;
};
const ALLF = (f: Face2, keys = ['thad', 'matt', 'philip', 'john', 'james', 'andrew', 'thomas', 'simon', 'judas', 'bart', 'jamesA', 'peter']) => Object.fromEntries(keys.map((k) => [k, {face: f}]));
// Jesus kneeling at a sitter's feet (flipped so the reach points left, to the feet)
const KNEEL = (p: P2, o: Partial<CastSt> = {}) => at('jesus', Q(p.x + JKX, p.z + 0.12), {pose: 'kneelReach', flip: true, face: 'tender', look: -0.5, item: 'towel', ...o});
// cameras
const CLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.0)]], [b, [p.x + (o.dx ?? 0) * 0.7, o.y ?? 1.45, p.z + (o.d1 ?? 2.6)]]]) as V3,
  look: [p.x, o.ly ?? 1.22, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const SCLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; d0?: number; d1?: number; roll?: number; low?: boolean} = {}) =>
  CLOSE(t, a, b, p, {y: o.low ? 0.95 : 1.15, ly: o.low ? 0.72 : 0.9, d0: o.d0 ?? 2.7, d1: o.d1 ?? 2.35, dx: o.dx, roll: o.roll});
const MOVE = (t: number, a: number, b: number, p0: V3, p1: V3, look: V3, fov = 46, roll?: number) => ({pos: kf(t, [[a, p0], [b, p1]]) as V3, look, fov, roll});
const ROOM = (o: Partial<State>) => base({loc: 'room', mood: 'supper', ...o});
// two-shot of a sitter + Jesus kneeling at his feet
const WASH = (t: number, a: number, b: number, p: P2, o: {d0?: number; d1?: number; dx?: number; roll?: number; y?: number} = {}) =>
  MOVE(t, a, b, [p.x + 0.45 + (o.dx ?? -0.3), o.y ?? 1.25, p.z + (o.d0 ?? 3.4)], [p.x + 0.45 + (o.dx ?? -0.3) * 0.6, (o.y ?? 1.25) - 0.05, p.z + (o.d1 ?? 2.9)], [p.x + 0.45, 0.72, p.z], 42, o.roll);
// the whole table from the front-left, 3/4 so the long row recedes
const WIDE = (t: number, a: number, b: number, k0 = 0, k1 = 1) => MOVE(t, a, b, lerp3([RM.x - 3.4, 2.3, 4.6], [RM.x - 2.6, 2.1, 3.6], k0), lerp3([RM.x - 3.4, 2.3, 4.6], [RM.x - 2.6, 2.1, 3.6], k1), [RM.x + 0.7, 0.85, -1.8], 50, -2);

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Jesus washed his friends' dirty feet. (Jesus kneeling with the towel at Andrew's feet, basin, title on frame 0)
const HOOK = (t: number, a: number, b: number): State => ROOM({coc: 5,
  cam: WASH(t, a, b + 0.8, AND, {d0: 3.5, d1: 3.0, dx: 0.4, roll: -2, y: 1.3}),
  basin: BAS(AND, 1, (t * 1.3) % 1),
  cast: {...SIT('andrew', AND, {face: 'shock', look: 0.5}), ...KNEEL(AND), ...TABLE('', ['andrew', 'judas', 'peter'], ALLF('shock'))}});
sh(0, (t) => ({...HOOK(t, 0, W('0:And')), ref: 'JOHN 13:5', pop: {sub: 'JESUS WASHED', text: 'THEIR FEET', k: 0.3 + t, color: '#ffd84a', y: 270}}));
// ===== 0b. And Peter said no. (Peter close, arm up: stop)
sh(W('0:And'), (t) => ROOM({coc: 11, pop: popAt(t, W('0:no'), 'NO!', '#ff6a5a'), shake: shakeAt(t, W('0:no'), 3, 0.5),
  cam: SCLOSE(t, W('0:And'), W('1:You'), PET, {dx: 0.3, roll: 3}), cast: {...SIT('peter', PET, {pose: 'sitStop', face: 'determined', look: 0.4})}}));
// ===== 1. You see, it's the night before Passover. (night street, the friends walking to the house)
const WALKERS = (x: number, mo = true) => ({...who('jesusR', x, 2.9, {motion: mo ? 'walk' : undefined, face: 'calm', look: -0.6}), ...who('peter', x + 0.9, 3.6, {motion: mo ? 'walk' : undefined, face: 'grin', look: -0.6}),
  ...who('john', x + 1.6, 2.7, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6}), ...who('james', x + 2.4, 3.4, {motion: mo ? 'walk' : undefined, face: 'grin', look: -0.6}), ...who('judas', x + 3.2, 2.9, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6})});
sh(W('1:You'), (t) => { const x = lerp(5.2, 2.4, k01(t, W('1:You'), W('1:Jesus')));
  return base({coc: 2, ref: 'JOHN 13:1', pop: popAt(t, W('1:Passover'), 'PASSOVER', '#ffd84a'),
    cam: MOVE(t, W('1:You'), W('1:Jesus'), [x + 1.8, 2.0, 10.5], [x + 1.6, 1.9, 9.6], [x + 1.6, 1.3, 2.9], 48, 2), cast: WALKERS(x)}); });
// ===== 1b. Jesus and his twelve friends are eating supper. (the whole table)
sh(W('1:Jesus'), (t) => ROOM({coc: 0, ref: 'MATT 26:20', pop: popAt(t, W('1:twelve'), '12 FRIENDS', '#ffd84a'),
  cam: WIDE(t, W('1:Jesus'), W('2:Their')), cast: TABLE('jesusR')}));
// ===== 2. Their feet are dusty from the roads. (low on walking feet in the street, dust puffs)
sh(W('2:Their'), (t) => { const x = lerp(3.6, 1.6, k01(t, W('2:Their'), W('2:And')));
  return base({coc: 6, pop: popAt(t, W('2:dusty'), 'DUSTY ROADS', '#e8c890'),
    dust: [[x, 0.05, 3.0], [x + 0.9, 0.05, 3.7], [x + 1.6, 0.05, 2.8], [x + 2.4, 0.05, 3.5]],
    cam: MOVE(t, W('2:Their'), W('2:And'), [x + 1.7, 0.45, 7.6], [x + 1.4, 0.45, 7.1], [x + 1.4, 0.75, 3.0], 46, -3), cast: WALKERS(x)}); });
// ===== 2b. And washing feet was a servant's job. (a servant kneels with a basin at a guest's feet)
const SV = R(-2.2, 1.6);
sh(W('2:And'), (t) => ROOM({coc: 8, pop: popAt(t, W('2:servant'), "A SERVANT'S JOB", '#ffffff'),
  basin: BAS(SV, 1, (t * 1.3) % 1),
  cam: WASH(t, W('2:And'), W('3:So'), SV, {d0: 3.4, d1: 3.0, dx: 0.4, roll: 2}),
  cast: {...SIT('guest', SV, {face: 'smug', look: 0.5}), ...at('servant', Q(SV.x + JKX, SV.z + 0.12), {pose: 'kneelReach', flip: true, face: 'sad', look: -0.5, item: 'towel'})}}));
// ===== 3. So Jesus gets up from the table. (medium: Jesus rises, the others look up)
const JB = R(BACKX(4), BZ), JUP = R(BACKX(4), BZ + 0.9);
sh(W('3:So'), (t) => { const k = sstep(k01(t, W('3:So'), W('3:table'))); const p = Q(JB.x, lerp(JB.z, JUP.z, k));
  return ROOM({coc: 4, pop: popAt(t, W('3:gets'), 'HE GETS UP', '#ffffff'),
    cam: MOVE(t, W('3:So'), W('3:Takes'), [JB.x + 0.3, 1.5, -2.8 + 5.0], [JB.x + 0.2, 1.55, -2.8 + 4.4], [JB.x, 1.05, -2.3], 46, -2),
    cast: {...TABLE('', [], ALLF('neutral')), ...at('jesusR', p, k < 0.5 ? {pose: 'sit', y: 0, face: 'calm', look: 0.2} : {pose: 'stand', face: 'calm', look: 0.3})}}); });
// ===== 3b. Takes off his robe. (close: robe in hand)
sh(W('3:Takes'), (t) => ROOM({coc: 11, pop: popAt(t, W('3:robe'), 'ROBE OFF', '#ffd84a'), ref: 'JOHN 13:4',
  cam: CLOSE(t, W('3:Takes'), W('3:Ties'), JUP, {dx: 0.35, d0: 2.9, d1: 2.6, roll: 2}),
  cast: {...at(t < W('3:robe') ? 'jesusR' : 'jesus', JUP, {pose: 'hold', item: t < W('3:robe') ? '' : 'cloth', face: 'calm', look: 0.3})}}));
// ===== 3c. Ties a towel around his waist. (close: towel)
sh(W('3:Ties'), (t) => ROOM({coc: 11, pop: popAt(t, W('3:towel'), 'A TOWEL', '#ffffff'), sparkle: {at: [JUP.x, 0.95, JUP.z + 0.2], k: k01(t, W('3:waist') - 0.2, W('3:And')), s: 0.7},
  cam: CLOSE(t, W('3:Ties'), W('3:And'), Q(JUP.x + 0.15, JUP.z), {dx: -0.35, d0: 3.0, d1: 2.7, roll: -2, ly: 1.1}),
  cast: {...at('jesus', JUP, {pose: 'hold', item: 'towel', face: 'calm', look: -0.2})}}));
// ===== 3d. And pours water into a bowl. (low: pouring into the bronze basin, water rises)
const PB = R(0.15, -0.25);
sh(W('3:And'), (t) => ROOM({coc: 9, pop: popAt(t, W('3:water'), 'WATER', '#7ec8f2'),
  basin: {x: PB.x + 0.46, z: PB.z + 0.18, w: k01(t, W('3:pours'), W('4:Then')), splash: (t * 1.6) % 1},
  cam: MOVE(t, W('3:And'), W('4:Then'), [PB.x + 0.9, 1.15, PB.z + 3.6], [PB.x + 0.8, 1.1, PB.z + 3.2], [PB.x + 0.7, 0.62, PB.z], 44, 3),
  cast: {...at('jesus', Q(PB.x + 0.95, PB.z + 0.1), {pose: 'pourLow', flip: true, item: 'pour', face: 'calm', look: -0.5})}}));
// ===== 4. Then he kneels down, (wide: Jesus kneels at the front bench, everyone stunned)
sh(W('4:Then'), (t) => ROOM({coc: 2, pop: popAt(t, W('4:kneels'), 'HE KNEELS', '#ffffff'), basin: BAS(AND, 1),
  cam: WIDE(t, W('4:Then'), W('4:starts'), 0.4, 0.9),
  cast: {...TABLE('', ['andrew', 'judas', 'peter'], ALLF('shock')), ...SIT('andrew', AND, {face: 'shock', look: 0.5}), ...SIT('judas', JUD, {face: 'worried', look: 0.4}), ...SIT('peter', PET, {face: 'shock', look: -0.3}), ...KNEEL(AND)}}));
// ===== 4b. and starts washing their feet. (two-shot washing Andrew, splash sparkle)
sh(W('4:starts'), (t) => ROOM({coc: 7, ref: 'JOHN 13:5', pop: popAt(t, W('4:washing'), 'WASHING FEET', '#ffd84a'), basin: BAS(AND, 1, (t * 1.5) % 1),
  sparkle: {at: [AND.x + 0.46, 0.35, AND.z + 0.3], k: k01(t, W('4:washing'), W('4:One')), s: 0.6},
  cam: WASH(t, W('4:starts'), W('4:One'), AND, {d0: 3.1, d1: 2.7, dx: -0.5, roll: 2}),
  cast: {...SIT('andrew', AND, {face: 'shock', look: 0.5}), ...KNEEL(AND)}}));
// ===== 4c. One by one. (tracking along the front bench: 1, 2, 3 OF 12)
sh(W('4:One'), (t) => { const k = k01(t, W('4:One'), W('5:But')); const n = 1 + Math.min(2, Math.floor(k * 3)); const xs = [AND.x, F(-0.8).x, F(-0.15).x]; const px = xs[n - 1];
  return ROOM({coc: 3, pop: {text: `${n} OF 12`, k: 0.6, color: '#ffd84a'}, basin: BAS(Q(px, FZ), 1, (t * 1.5) % 1),
    cam: MOVE(t, W('4:One'), W('5:But'), [AND.x + 0.2, 1.4, FZ + 4.0], [F(-0.15).x + 0.6, 1.4, FZ + 4.0], [lerp(AND.x + 0.4, F(-0.15).x + 0.5, k), 0.8, FZ], 46),
    cast: {...SIT('andrew', AND, {face: 'grin', look: 0.4}), ...SIT('thad', F(-0.8), {face: 'shock', look: 0.4}), ...SIT('judas', JUD, {face: 'worried', look: 0.4}), ...KNEEL(Q(px, FZ)), ...TABLE('', ['andrew', 'judas', 'peter', 'thad'])}}); });
// ===== 5. But here's the weird part. (freeze, gray, ?)
const I5 = SHOTS.length - 1;
sh(W('5:But'), (t) => { const s0 = SHOTS[I5].st(W('5:But') - 0.05); return {...s0, freeze: W('5:But') - 0.05, gray: 1, pop: undefined, shake: 0, question: k01(t, W('5:weird'), W('5:weird') + 0.6)}; });
// ===== 5b. Judas is at that table. (Judas close, the money bag)
sh(W('5:Judas'), (t) => ROOM({coc: 11, ref: 'JOHN 13:2', pop: popAt(t, W('5:Judas'), 'JUDAS', '#ff6a5a'),
  cam: SCLOSE(t, W('5:Judas'), W('5:And'), JUD, {dx: -0.35, roll: -3}), cast: {...SIT('judas', JUD, {pose: 'sitHold', item: 'purse', face: 'smug', look: 0.5})}}));
// ===== 5c. And Jesus already knows (Jesus kneeling, looking up at him)
sh(W('5:And'), (t) => ROOM({coc: 6, ref: 'JOHN 13:11', pop: popAt(t, W('5:knows'), 'HE KNOWS', '#ffd84a'), basin: BAS(JUD, 1),
  cam: WASH(t, W('5:And'), W('5:betray'), JUD, {d0: 3.0, d1: 2.6, dx: 0.6, roll: 2}),
  cast: {...SIT('judas', JUD, {face: 'smug', look: 0.5}), ...KNEEL(JUD, {face: 'sad', look: -0.7, pose: 'kneel'})}}));
// ===== 5d. Judas is going to betray him. (Judas close, coins sparkle, red)
sh(W('5:betray'), (t) => ROOM({coc: 11, pop: popAt(t, W('5:betray'), 'BETRAY', '#ff6a5a'), shake: shakeAt(t, W('5:betray'), 3, 0.4),
  sparkle: {at: [JUD.x + 0.25, 0.85, JUD.z + 0.2], k: k01(t, W('5:betray'), W('6:He')), s: 0.5},
  cam: SCLOSE(t, W('5:betray'), W('6:He'), JUD, {dx: 0.3, d0: 2.5, d1: 2.2, roll: 3}), cast: {...SIT('judas', JUD, {pose: 'sitHold', item: 'purse', face: 'worried', look: 0.6})}}));
// ===== 6. He washes his feet anyway. (two-shot, Jesus washing Judas)
sh(W('6:He'), (t) => ROOM({coc: 7, pop: popAt(t, W('6:anyway'), 'ANYWAY', '#ffd84a'), basin: BAS(JUD, 1, (t * 1.5) % 1),
  sparkle: {at: [JUD.x + 0.46, 0.35, JUD.z + 0.3], k: k01(t, W('6:feet'), W('7:Then')), s: 0.6},
  cam: WASH(t, W('6:He'), W('7:Then'), JUD, {d0: 3.3, d1: 2.8, dx: -0.5, roll: -2}),
  cast: {...SIT('judas', JUD, {face: 'worried', look: 0.5}), ...KNEEL(JUD)}}));
// ===== 7. Then he comes to Peter. (Jesus walks along the bench with the basin to Peter)
sh(W('7:Then'), (t) => { const k = sstep(k01(t, W('7:Then'), W('8:Lord') - 0.1)); const x = lerp(JUD.x + JKX + 0.4, PET.x + JKX, k);
  return ROOM({coc: 3, pop: popAt(t, W('7:Peter'), 'PETER', '#ffd84a'), basin: k > 0.95 ? BAS(PET, 1) : undefined,
    cam: MOVE(t, W('7:Then'), W('8:Lord'), [JUD.x + 1.2, 1.5, FZ + 4.4], [PET.x + 0.5, 1.45, FZ + 3.8], [lerp(JUD.x + 1.0, PET.x + 0.5, k), 0.9, FZ], 46),
    cast: {...SIT('judas', JUD, {face: 'neutral', look: 0.5}), ...SIT('peter', PET, {face: 'worried', look: 0.5}), ...TABLE('', ['andrew', 'judas', 'peter', 'thad']),
      ...who('jesus', x, FZ + 0.15, k < 0.95 ? {motion: 'walk', face: 'calm', item: 'towel', look: 0.6} : {pose: 'kneel', flip: true, face: 'calm', item: 'towel', look: -0.5})}}); });
// ===== 8. [peter] Lord, dost thou wash my feet? (Peter close, shocked)
sh(W('8:Lord'), (t) => ROOM({coc: 10, ref: 'JOHN 13:6', pop: popAt(t, W('8:feet'), 'MY FEET?', '#ffffff'),
  cam: SCLOSE(t, W('8:Lord'), W('9:What'), PET, {dx: 0.35, roll: 2}), cast: {...SIT('peter', PET, {pose: 'sitShock', face: 'shock', look: 0.5, talk: talk(t)})}}));
// ===== 9. [jesus] What I do thou knowest not now; (Jesus kneeling, looking up, close)
const JKP = Q(PET.x + JKX, PET.z + 0.12);
sh(W('9:What'), (t) => ROOM({coc: 10, ref: 'JOHN 13:7', pop: popAt(t, W('9:not'), 'NOT NOW', '#ffffff', W('9:but')),
  cam: SCLOSE(t, W('9:What'), W('9:but'), JKP, {dx: 0.3, low: true, roll: -2}), cast: {...at('jesus', JKP, {pose: 'kneel', flip: true, face: 'tender', look: -0.5, talk: talk(t), item: 'towel'})}}));
// ===== 9b. but thou shalt know hereafter. (two-shot)
sh(W('9:but'), (t) => ROOM({coc: 6, pop: popAt(t, W('9:hereafter'), 'LATER', '#ffd84a'), basin: BAS(PET, 1),
  cam: WASH(t, W('9:but'), W('10:Thou'), PET, {d0: 3.2, d1: 2.8, dx: 0.5, roll: 2}),
  cast: {...SIT('peter', PET, {face: 'worried', look: 0.5}), ...KNEEL(PET, {pose: 'kneel', talk: talk(t)})}}));
// ===== 10. [peter] Thou shalt never wash my feet. (Peter close, arms crossed, NEVER)
sh(W('10:Thou'), (t) => ROOM({coc: 11, ref: 'JOHN 13:8', pop: popAt(t, W('10:never'), 'NEVER!', '#ff6a5a'), shake: shakeAt(t, W('10:never'), 3, 0.6),
  cam: SCLOSE(t, W('10:Thou'), W('11:If'), PET, {dx: -0.35, d0: 2.6, d1: 2.2, roll: -3}), cast: {...SIT('peter', PET, {pose: 'sitCross', face: 'angry', look: 0.5, talk: talk(t)})}}));
// ===== 11. [jesus] If I wash thee not, (Jesus close, gentle)
sh(W('11:If'), (t) => ROOM({coc: 10, cam: SCLOSE(t, W('11:If'), W('11:thou'), JKP, {dx: -0.3, low: true, roll: 2}),
  cast: {...at('jesus', JKP, {pose: 'kneel', flip: true, face: 'tender', look: -0.5, talk: talk(t), item: 'towel'})}}));
// ===== 11b. thou hast no part with me. (two-shot, Peter's face drops)
sh(W('11:thou'), (t) => ROOM({coc: 6, pop: popAt(t, W('11:no'), 'NO PART WITH ME', '#ffd84a'), basin: BAS(PET, 1),
  cam: WASH(t, W('11:thou'), W('12:Peter'), PET, {d0: 3.0, d1: 2.6, dx: -0.4, roll: -2}),
  cast: {...SIT('peter', PET, {face: t > W('11:no') ? 'shock' : 'worried', look: 0.5}), ...KNEEL(PET, {pose: 'kneel', talk: talk(t)})}}));
// ===== 12. Peter stops arguing. (Peter close, arms drop)
sh(W('12:Peter'), (t) => ROOM({coc: 11, pop: popAt(t, W('12:stops'), 'STOPS ARGUING', '#ffffff'),
  cam: SCLOSE(t, W('12:Peter'), W('12:He'), PET, {dx: 0.3, d0: 2.6, d1: 2.4, roll: 2}), cast: {...SIT('peter', PET, {face: t > W('12:arguing') ? 'sad' : 'shock', look: 0.5})}}));
// ===== 12b. He goes all in. (Peter throws both arms up)
sh(W('12:He'), (t) => ROOM({coc: 8, pop: popAt(t, W('12:all'), 'ALL IN', '#ffd84a'), shake: shakeAt(t, W('12:all'), 3, 0.4), basin: BAS(PET, 1),
  cam: WASH(t, W('12:He'), W('13:Lord'), PET, {d0: 3.3, d1: 2.9, dx: -0.2, roll: 3}),
  cast: {...SIT('peter', PET, {pose: 'sitArms', face: 'laugh', look: 0.5}), ...KNEEL(PET, {pose: 'kneel', face: 'grin'})}}));
// ===== 13. [peter] Lord, not my feet only, (Peter close, pleading)
sh(W('13:Lord'), (t) => ROOM({coc: 10, ref: 'JOHN 13:9', pop: popAt(t, W('13:only'), 'NOT JUST FEET', '#ffffff', W('13:but')),
  cam: SCLOSE(t, W('13:Lord'), W('13:but'), PET, {dx: -0.3, roll: -2}), cast: {...SIT('peter', PET, {pose: 'sitPlead', face: 'grin', look: 0.5, talk: talk(t)})}}));
// ===== 13b. but also my hands and my head. (Peter holds out hands, then points at his head; the table laughs)
sh(W('13:but'), (t) => ROOM({coc: 4, pop: t >= W('13:head') ? popAt(t, W('13:head'), 'AND MY HEAD!', '#ffd84a') : popAt(t, W('13:hands'), 'MY HANDS', '#ffffff'), basin: BAS(PET, 1),
  cam: MOVE(t, W('13:but'), W('14:Jesus'), [PET.x + 0.2, 1.6, FZ + 4.6], [PET.x + 0.3, 1.55, FZ + 4.0], [PET.x + 0.1, 0.95, FZ - 0.6], 46, 2),
  cast: {...SIT('peter', PET, {pose: t >= W('13:head') ? 'sitHead' : 'sitPlead', face: 'laugh', look: 0.5, talk: talk(t)}), ...KNEEL(PET, {pose: 'kneel', face: 'laugh'}),
    ...TABLE('', ['andrew', 'judas', 'peter', 'thad'], ALLF('laugh'))}}));
// ===== 14. Jesus washed his friends' dirty feet. (the hook framing again)
sh(W('14:Jesus'), (t) => ({...HOOK(t, W('14:Jesus'), W('14:Peter')), cast: {...SIT('andrew', AND, {face: 'grin', look: 0.5}), ...KNEEL(AND), ...TABLE('', ['andrew', 'judas', 'peter'])}, pop: popAt(t, W('14:dirty'), 'DIRTY FEET', '#ffd84a')}));
// ===== 14b. Peter said no. (Peter close, arms crossed)
sh(W('14:Peter'), (t) => ROOM({coc: 11, pop: popAt(t, W('14:no'), 'NO', '#ff6a5a'),
  cam: SCLOSE(t, W('14:Peter'), W('14:Then'), PET, {dx: 0.3, roll: 2}), cast: {...SIT('peter', PET, {pose: 'sitCross', face: 'determined', look: 0.5})}}));
// ===== 14c. Then he asked Jesus to wash the rest of him too. (slow pull back: Peter arms up, Jesus laughing, the whole table laughing)
sh(W('14:Then'), (t) => { const k = sstep(k01(t, W('14:Then'), END));
  return ROOM({coc: lerp(5, 1, k), rays: 0.3 + 0.4 * k, pop: popAt(t, W('14:rest'), 'THE REST OF HIM', '#ffd84a'), basin: BAS(PET, 1),
    cam: {pos: lerp3([PET.x + 0.4, 1.3, FZ + 3.0], [PET.x - 0.6, 1.9, FZ + 6.2], k), look: lerp3([PET.x + 0.45, 0.8, FZ], [PET.x - 0.6, 0.9, FZ - 0.7], k), fov: 46},
    cast: {...SIT('peter', PET, {pose: 'sitArms', face: 'laugh', look: 0.5}), ...KNEEL(PET, {pose: 'kneel', face: 'laugh'}), ...SIT('judas', JUD, {face: 'neutral', look: 0.5}),
      ...TABLE('', ['andrew', 'judas', 'peter', 'thad'], ALLF('laugh'))}}); });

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
// ---------------- NEW props (room-local): the supper table, benches, table lamps; the bronze basin (street-group space) ----------------
const wd = (c: string) => twoTone(new THREE.MeshLambertMaterial({color: c}));
function buildSupper(glow: THREE.Texture) {
  const G = new THREE.Group();
  const wood = wd('#7a4a26'), wood2 = wd('#5a3418'), bread = wd('#d89a4a'), cloth = wd('#f0e2c0'), cush = wd('#b8322a'), cush2 = wd('#2f6fa0'), cush3 = wd('#c9a24a'), bowlM = wd('#e0a050'), cupM = wd('#8a5a9a'), wine = wd('#6a1a2a'), lamb = wd('#a8623a');
  const tx = TBL.x, tz = TBL.z;
  // long low table with legs + a cloth runner
  box(G, TBL.w, 0.08, TBL.d, wood, tx, TBL.h, tz); for (const dx of [-TBL.w / 2 + 0.15, 0, TBL.w / 2 - 0.15]) for (const dz of [-TBL.d / 2 + 0.1, TBL.d / 2 - 0.1]) box(G, 0.08, TBL.h - 0.02, 0.08, wood2, tx + dx, (TBL.h - 0.02) / 2, tz + dz);
  box(G, TBL.w - 0.3, 0.012, TBL.d - 0.3, cloth, tx, TBL.h + 0.045, tz);
  const loaf = (x: number, z: number, s = 1) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 12, 8), bread); l.scale.set(1.4, 0.45, 1); l.position.set(x, TBL.h + 0.08, z); G.add(l); };
  for (let i = 0; i < 6; i++) loaf(tx - 1.9 + i * 0.75, tz + (i % 2 ? 0.14 : -0.12), 1.1);
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.06, 14), bowlM); b.position.set(tx - 2.0 + i * 0.57, TBL.h + 0.08, tz + (i % 2 ? -0.2 : 0.22)); G.add(b); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.1, 12), cupM); cup.position.y = 0.11; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.04, 0.08, 8), cupM); st.position.y = 0.04; const wn = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), wine); wn.rotation.x = -Math.PI / 2; wn.position.y = 0.155; c.add(cup, st, wn); c.position.set(tx - 1.6 + i * 0.68, TBL.h + 0.05, tz + 0.05); G.add(c); }
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.05, 20), bowlM); platter.position.set(tx, TBL.h + 0.07, tz); G.add(platter);
  const roast = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), lamb); roast.scale.set(1.5, 0.6, 1); roast.position.set(tx, TBL.h + 0.15, tz); G.add(roast);
  // benches: back row (behind the sitters), the two ends, the front washing bench
  box(G, 5.3, 0.42, 0.42, wood2, tx, 0.21, BZ - 0.5); box(G, 5.2, 0.1, 0.4, cush, tx, 0.47, BZ - 0.5);
  for (const [x, z] of [[-2.35, -1.95], [3.55, -1.95]]) { box(G, 0.42, 0.42, 1.5, wood2, x + (x < 0 ? -0.5 : 0.5), 0.21, z); box(G, 0.4, 0.1, 1.4, cush2, x + (x < 0 ? -0.5 : 0.5), 0.47, z); }
  box(G, 4.0, 0.42, 0.34, wood2, 0.0, 0.21, FZ - 0.5); box(G, 3.9, 0.08, 0.32, cush3, 0.0, 0.46, FZ - 0.5);
  // the robe laid aside on the front bench end, a water jar by the door wall
  const jar = makeVessel('jar', '#c0663a', 1.0); jar.position.set(3.95, 0, -0.4); G.add(jar);
  const jar2 = makeVessel('jar', '#a8562e', 0.8); jar2.position.set(4.0, 0, 0.3); G.add(jar2);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  // table lamps (small clay oil lamps along the cloth)
  for (let i = 0; i < 4; i++) { const l = makeLamp(glow, 0.55); l.position.set(tx - 1.7 + i * 1.15, TBL.h + 0.06, tz - 0.05); G.add(l); LAMPS.push(l); }
  for (const [x, z] of [[-3.9, -1.0], [4.0, -2.6]]) { const l = makeLamp(glow, 0.9); l.position.set(x, 1.3, z); G.add(l); LAMPS.push(l); box(G, 0.12, 1.28, 0.12, wood2, x, 0.64, z); }
  return {G};
}
function buildBasin() {
  const G = new THREE.Group();
  const pts = [new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.16, 0.0), new THREE.Vector2(0.24, 0.05), new THREE.Vector2(0.3, 0.15), new THREE.Vector2(0.33, 0.17), new THREE.Vector2(0.31, 0.18)];
  const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), twoTone(new THREE.MeshLambertMaterial({color: '#c08a3a', side: THREE.DoubleSide}))); G.add(b);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.29, 24), new THREE.MeshBasicMaterial({color: new THREE.Color(0.42, 0.78, 0.95), transparent: true, opacity: 0.92})); water.rotation.x = -Math.PI / 2; water.layers.set(NOINK); G.add(water);
  G.userData.water = water;
  return G;
}
// ---------------- world ----------------
class World {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  steam: THREE.Sprite[] = []; og = new THREE.Sprite(); basin!: THREE.Group; dust: THREE.Sprite[] = []; halo!: THREE.Sprite; shelf: THREE.Object3D[] = []; skyWin?: THREE.Mesh;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    // the dining room: locations9 room in day light with the widow's vessels hidden, plus the feast table
    const room = buildRoom(glowTex()); room.position.set(RM.x, 0, RM.z); this.street.add(room);
    const ud = room.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (ud[k]) ud[k].visible = false;
    room.traverse((o) => { o.castShadow = false; });
    room.traverse((o) => { const m = o as THREE.Mesh; const mt = m.material as any; if (!m.isMesh) return;
      if (Math.abs(o.position.z + 3.25) < 0.02 && o.position.x > 0.5 && o.position.y > 2.3) this.shelf.push(o);
      if (mt.blending === THREE.AdditiveBlending && (m.geometry as any).type === 'PlaneGeometry') this.shelf.push(o);
      if (Math.abs(o.position.z + 4.6) < 0.02) this.skyWin = m; });
    for (const o of room.children) if (o.userData.flame && Math.abs(o.position.z + 3.25) < 0.02) this.shelf.push(o);
    const sp = buildSupper(glowTex()); room.add(sp.G);
    this.basin = buildBasin(); this.street.add(this.basin);
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0xc8a070, transparent: true, opacity: 0.4, depthWrite: false})); s.layers.set(NOINK); this.street.add(s); this.dust.push(s); }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0xffd070, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.halo.layers.set(NOINK); this.street.add(this.halo);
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
    if (NIGHTS.includes(st.mood)) {
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(RM.x + 0.6, 1.4, RM.z - 1.4)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.6, 0.36, 0.12); TONE.uWarmR.value = 8;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = NIGHTS.includes(st.mood) ? 0.5 : 1;
    const nt = NIGHTS.includes(st.mood);
    this.steam.forEach((s, i) => { const ph = (t * 0.35 + i / 4) % 1; s.visible = !!st.steam; s.position.set(-3.2 + Math.sin(t + i) * 0.08, 0.6 + ph * 1.4, -1.85); const sz = 0.3 + ph * 0.5; s.scale.set(sz, sz, 1); (s.material as THREE.SpriteMaterial).opacity = 0.22 * Math.sin(ph * Math.PI); });
    (this.og.material as THREE.SpriteMaterial).opacity = 0.5 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 23);
    if (this.skyWin) (this.skyWin.material as THREE.MeshBasicMaterial).color.set(...(nt ? [0.1, 0.13, 0.42] : [1.3, 1.3, 1.3]) as V3);
    // ---- basin + dust ----
    this.basin.visible = !!st.basin;
    if (st.basin) { this.basin.position.set(st.basin.x, 0, st.basin.z); const wm = this.basin.userData.water as THREE.Mesh; wm.visible = st.basin.w > 0.02; wm.position.y = 0.03 + 0.12 * st.basin.w; wm.scale.setScalar(0.6 + 0.4 * st.basin.w);
      const sp2 = st.basin.splash; (wm.material as THREE.MeshBasicMaterial).color.setRGB(0.42 + (sp2 != null ? 0.12 * Math.sin(sp2 * 6.28) : 0), 0.76, 0.95); }
    this.dust.forEach((d, i) => { const pts = st.dust; d.visible = !!pts; if (!pts) return; const p = pts[i % pts.length]; const ph = (t * 1.2 + i * 0.37) % 1;
      d.position.set(p[0] + Math.sin(i * 2.1) * 0.25 + ph * 0.3, p[1] + ph * 0.35, p[2] + Math.cos(i * 1.7) * 0.15); const sz = 0.25 + ph * 0.45; d.scale.set(sz, sz, 1); (d.material as THREE.SpriteMaterial).opacity = 0.45 * Math.sin(ph * Math.PI); });
    this.halo.visible = !!st.halo;
    if (st.halo) { this.halo.position.set(...st.halo.at); const s = st.halo.s * (1 + 0.04 * Math.sin(t * 5)); this.halo.scale.set(s, s, 1); (this.halo.material as THREE.SpriteMaterial).opacity = 0.75 * (st.halo.o ?? 1); }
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
      card.mesh.scale.setScalar(a.scale ?? 1); if (a.flip) card.mesh.scale.x *= -1;
      if (!a.lie && (a.y === undefined || Math.abs(a.y) < 0.01)) { blob.visible = true; blob.position.set(a.x, 0.02, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const NIGHTS = ['night', 'dream', 'supper'];
const LOOKS: Record<string, Look> = {
  // the upper room at supper: warm lamplight, plum shadows, navy window
  supper: {lit: [1.25, 1.02, 0.78], shd: [0.38, 0.28, 0.5], tint: [1.03, 0.94, 0.84], side: [1.0, 0.86, 0.8], zen: [0.02, 0.03, 0.12], hor: [0.06, 0.08, 0.25], fog: '#2a1a24', fogNear: 40, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sat: 1.15, sunPos: [-6, 14, 9]},
  // inside the dream: violet dark room, gold light on everyone
  dream: {lit: [0.98, 0.78, 0.92], shd: [0.3, 0.22, 0.62], tint: [1.03, 0.97, 0.9], side: [0.95, 0.85, 1.0], zen: [0.05, 0.03, 0.2], hor: [0.2, 0.12, 0.4], fog: '#2a1c50', fogNear: 40, fogFar: 200, cloudAmt: 0, sunAmt: 0, sat: 1.15},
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
  const world = useMemo(() => new World(), []);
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
// "words spoken by Joseph in the whole Bible" card with a big 0
const QuoteCard: React.FC<{k: number; n: number}> = ({k, n}) => (
  <div style={{position: 'absolute', left: 130, top: 420, width: 820, height: 740, opacity: Math.min(1, k * 2.5), transform: 'scale(' + (0.7 + 0.3 * sstep(k)) + ') rotate(-2deg)'}}>
    <div style={{position: 'absolute', left: 25, top: 0, width: 770, height: 740, background: 'linear-gradient(180deg,#f6e7c4,#dfc693)', border: '9px solid #141014', borderRadius: 14, boxShadow: '0 16px 0 rgba(0,0,0,0.3)', textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700, color: '#2c1a17', overflow: 'hidden'}}>
      <div style={{marginTop: 44, fontSize: 62, lineHeight: 1.15}}>WORDS QUOTED<br />FROM JOSEPH</div>
      <div style={{margin: '18px auto 0', width: 560, height: 6, background: '#8a7050'}} />
      <div style={{fontSize: 360, lineHeight: 1.05, color: '#c0222a', transform: `scale(${n < 1 ? 0.5 + 0.5 * sstep(n) : 1})`, opacity: Math.min(1, n * 3)}}>0</div>
      <div style={{fontSize: 38, color: '#6a5038', marginTop: 6}}>IN THE WHOLE BIBLE</div>
    </div>
    {[0, 785].map((x) => <div key={x} style={{position: 'absolute', left: x, top: -20, width: 34, height: 780, background: '#b07a40', border: '7px solid #141014', borderRadius: 16}} />)}
  </div>
);
// a silent thought bubble: three dots
const Think: React.FC<{k: number; t: number}> = ({k, t}) => (
  <div style={{position: 'absolute', left: 560, top: 250, opacity: Math.min(1, k * 3), transform: `scale(${0.7 + 0.3 * sstep(k)})`, transformOrigin: '0% 100%'}}>
    <div style={{width: 380, height: 210, borderRadius: 110, background: '#fff', border: '10px solid #141014', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34}}>
      {[0, 1, 2].map((i) => <div key={i} style={{width: 46, height: 46, borderRadius: 30, background: '#2c1a17', transform: `translateY(${Math.sin(t * 6 - i * 0.9) * 12}px)`}} />)}
    </div>
    <div style={{position: 'absolute', left: 24, top: 224, width: 56, height: 56, borderRadius: 40, background: '#fff', border: '9px solid #141014'}} />
    <div style={{position: 'absolute', left: -26, top: 300, width: 32, height: 32, borderRadius: 30, background: '#fff', border: '8px solid #141014'}} />
  </div>
);
// travel map: Nazareth -> the hill country of Judah, dashed path drawn by k
const MapCard: React.FC<{k: number}> = ({k}) => {
  const p = sstep(Math.min(1, Math.max(0, (k - 0.15) / 0.75)));
  const P0 = [520, 250], P1 = [420, 470], P2 = [470, 690];
  const q = (u: number) => { const a = 1 - u; return [a * a * P0[0] + 2 * a * u * P1[0] + u * u * P2[0], a * a * P0[1] + 2 * a * u * P1[1] + u * u * P2[1]]; };
  const pts = Array.from({length: 41}, (_, i) => q((i / 40) * p)).map((v) => v.join(',')).join(' ');
  const [mx, my] = q(p);
  return (
    <div style={{position: 'absolute', left: 120, top: 400, width: 840, height: 820, opacity: Math.min(1, k * 4), transform: `scale(${0.75 + 0.25 * sstep(Math.min(1, k * 3))}) rotate(-2deg)`}}>
      <svg width={840} height={820} style={{position: 'absolute'}}>
        <rect x={10} y={10} width={820} height={800} rx={18} fill="#f3e2bc" stroke="#141014" strokeWidth={9} />
        <path d="M 640 40 C 600 200 690 380 610 560 C 560 680 640 760 620 800 L 820 800 L 820 40 Z" fill="#b9d8e8" opacity={0.0} />
        <path d="M 40 60 C 120 160 90 380 150 520 C 190 640 120 720 150 800 L 20 800 L 20 40 Z" fill="#a9cfe6" stroke="#6a8aa0" strokeWidth={4} />
        <text x={70} y={330} fontFamily="Poppins" fontWeight={700} fontSize={30} fill="#4a6a80" transform="rotate(-80 70 330)">THE SEA</text>
        {[[560, 560], [610, 610], [520, 640], [600, 690], [650, 560]].map(([x, y], i) => <path key={i} d={`M ${x - 40} ${y} L ${x} ${y - 46} L ${x + 40} ${y} Z`} fill="#c7a46a" stroke="#6a5030" strokeWidth={5} />)}
        <polyline points={pts} fill="none" stroke="#c0222a" strokeWidth={10} strokeDasharray="22 16" strokeLinecap="round" />
        <circle cx={P0[0]} cy={P0[1]} r={20} fill="#2f6fb0" stroke="#141014" strokeWidth={6} />
        <circle cx={P2[0]} cy={P2[1]} r={20} fill="#2f6fb0" stroke="#141014" strokeWidth={6} />
        <circle cx={mx} cy={my} r={16} fill="#ffd84a" stroke="#141014" strokeWidth={6} />
        <text x={560} y={240} fontFamily="Poppins" fontWeight={700} fontSize={50} fill="#2c1a17">NAZARETH</text>
        <text x={250} y={770} fontFamily="Poppins" fontWeight={700} fontSize={44} fill="#2c1a17">HILL COUNTRY</text>
        <text x={330} y={110} fontFamily="Poppins" fontWeight={700} fontSize={40} fill="#6a5038">WITH HASTE</text>
      </svg>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const FeetEp: React.FC = () => {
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
        {s.mood === 'dream' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 42%, rgba(255,248,235,1) 18%, rgba(88,66,170,1) 88%)'}} /> : null}
        {s.mood === 'supper' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 46%, rgba(255,244,226,1) 12%, rgba(150,96,110,1) 92%)'}} /> : null}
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
