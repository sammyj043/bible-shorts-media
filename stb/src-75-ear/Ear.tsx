// Episode 75: Peter cuts off Malchus' ear in Gethsemane, Jesus heals it (Luke 22:47-53, John 18:1-12, Matt 26:47-56). Engine = Nicodemus.tsx (ep 56): locations17 gate plaza at night = an olive garden outside Jerusalem's wall;
// NEW olive trees, praying rock, torch items with additive glows that follow the torch hand, an angel host billboard army (Matt 26:53), mirrored cards (flip), swoosh overlay.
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
import timing from '../../public/episodes/75-ear/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/75-ear/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const EAR_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = EAR_FRAMES / 30;
const gH = (x: number, z: number) => (x < -100 ? 0 : groundH(x, z));
// ---------------- cast ----------------
const SOLD = (b: string, roman: boolean): Costume => (roman ? {body: b, body2: '#e8d8b0', long: 1.4, belt: '#3b2a20', helm: '#c8a040', plume: '#c23a3a', goatee: '#2a1a12'} : {body: b, body2: '#efe0bc', stripes: true, long: 1.45, belt: '#c9a24a', wrap: '#e6d2a6', beard: '#3b2a20', mustache: '#3b2a20'}) as Costume;
const COST: Record<string, Costume> = {
  jesus: {body: '#f2ede0', body2: '#e8dcc0', long: 1.5, belt: '#8a5a32', sash: '#b8322a', hair: '#4a2e1a', beard: '#4a2e1a', mustache: '#4a2e1a'} as Costume,
  peter: {body: '#2f7a8a', body2: '#efe0bc', long: 1.45, belt: '#8a5a32', hair: '#9a9288', beard: '#9a9288', mustache: '#9a9288'} as Costume,
  judas: {body: '#c89a2a', body2: '#f2e6c8', stripes: true, long: 1.5, belt: '#5a3a1a', hair: '#2a1a12', beard: '#2a1a12', mustache: '#2a1a12'} as Costume,
  malchus: {body: '#b8622a', body2: '#efe0bc', long: 1.4, belt: '#3b2a20', hair: '#3b2a20', goatee: '#3b2a20'} as Costume,
  d1: {body: '#5a7a3a', body2: '#efe0bc', long: 1.45, belt: '#3b2a20', hair: '#2a1a12', beard: '#2a1a12', mustache: '#2a1a12'} as Costume,
  d2: {body: '#7a3a5a', body2: '#efe0bc', long: 1.45, belt: '#e2a83a', hair: '#5a3a20', beard: '#5a3a20', mustache: '#5a3a20'} as Costume,
  s1: SOLD('#a8322a', true), s2: SOLD('#3a4a6a', false), s3: SOLD('#a8322a', true), s4: SOLD('#5a3a2a', false), s5: SOLD('#a8322a', true), s6: SOLD('#3a5a4a', false),
  woman: {body: '#3f5aa8', body2: '#f1e6cc', long: 1.55, belt: '#e2a83a', hood: '#e6d2a6', lashes: true} as Costume,
};
const ANGEL: Costume = {body: '#f8f4ea', body2: '#ecd9a0', long: 1.5, belt: '#e2b030', hair: '#e8b84a', wings: true} as Costume;
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean; flip?: boolean};
type CamelSt = {f: 'camp' | 'road' | 'well' | 'home' | 'none'; k?: number; drink?: number; kneel?: number; rider?: boolean; look?: number};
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
  lamp?: V3; verse?: number; moon?: boolean; swoosh?: number; angels?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'wall', mood: 'day', shake: 0, coc: 0, cast: {}, camels: {f: 'none'}, water: 0.35, wall: 1, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);

// positions
const PAL = {x: -150, z: 0};
const JAR = {x: 200, z: 200};
const BH = 0.95;
const BLD: [number, number][] = [];
const FOXP = {x: 62.0, z: -9.35};
const FIRE = {x: 1.6, z: 3.2};
const HORSES: [number, number, number][] = [[8.6, 2.3, 0], [10.0, 2.6, 0], [11.4, 2.3, 0], [12.9, 2.6, 1], [14.1, 2.3, 1]];
const y0 = (p: {x: number; z: number}) => gH(p.x, p.z);
const SIT = -0.42;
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
// a framing centred on (x, z) from distance d, slow push-in
const view = (x: number, z: number, d: number, t0: number, t1: number, t: number, o: {hy?: number; dx?: number; push?: number; up?: number; fov?: number; roll?: number} = {}) => {
  const g = gH(x, z), hy = o.hy ?? 1.2, dx = o.dx ?? 0, push = o.push ?? 0.45, up = o.up ?? 0.3;
  return {pos: kf(t, [[t0, [x + dx, g + hy + up, z + d] as V3], [t1, [x + dx * 0.85, g + hy + up - 0.03, z + d - push] as V3]]), look: [x, g + hy, z] as V3, fov: o.fov ?? 46, roll: o.roll ?? 0};
};
const NIGHT = (o: Partial<State>): State => base({loc: 'wall', mood: 'night', night: 0.8, moon: true, ...o});
const on = (x: number, z: number, o: Partial<CastSt>): CastSt => ({x, z, y: gH(x, z), ...o} as CastSt);

// ---- Gethsemane: an olive garden in front of the locations17 city wall (GATE 56,-10 = Jerusalem across the brook) ----
const J = {x: 53.6, z: 0.2};       // Jesus at the arrest
const P = {x: 52.3, z: 0.7};       // Peter
const JU = {x: 54.75, z: 0.15};    // Judas (after walking up)
const M = {x: 55.5, z: 0.95};      // Malchus, the high priest's servant
const PR = {x: 49.3, z: -3.3};     // praying rock (Jesus kneels in front of it)
const JP = {x: 49.6, z: -1.5};
const SL: [number, number][] = [[49.0, 0.7], [52.3, 1.7]];   // two sleeping disciples
// the band of soldiers and officers with torches, swords and clubs (John 18:3, Mark 14:43)
const SOLK = ['s1', 's2', 's3', 's4', 's5', 's6'];
const SOLP: [number, number][] = [[56.4, -0.7], [57.3, 0.35], [56.75, 1.75], [55.6, -1.7], [58.2, -0.9], [58.05, 1.9]];
const SOLI = ['torch', 'sword', 'torch', 'club', 'torch', 'club'];
const GOUT: [number, number] = [56.0, -8.6];   // where the crowd comes out of the gate
const marchK = (k: number, i: number): {x: number; z: number} => { const kk = sstep(Math.max(0, Math.min(1, k * 1.25 - i * 0.05))); const [x, z] = SOLP[i]; return {x: lerp(GOUT[0] + (i % 3 - 1) * 0.9, x, kk), z: lerp(GOUT[1] - Math.floor(i / 3) * 1.1, z, kk)}; };
const soldiers = (o: (i: number) => Partial<CastSt> = () => ({}), march?: number, walking = false): Record<string, CastSt> =>
  Object.fromEntries(SOLK.map((k, i) => { const p = march !== undefined ? marchK(march, i) : {x: SOLP[i][0], z: SOLP[i][1]}; const w = walking && (march ?? 1) < 0.98;
    return [k, on(p.x, p.z, {pose: SOLI[i] === 'club' || SOLI[i] === 'sword' ? 'hold' : 'stand', item: SOLI[i], face: i % 2 ? 'angry' : 'determined', seed: 40 + i * 3, look: -0.4, motion: w ? 'walk' : 'none', ...o(i)})]; }));
const jes = (o: Partial<CastSt> = {}, p = J): CastSt => on(p.x, p.z, {pose: 'stand', face: 'calm', seed: 3, look: 0, ...o});
const pet = (o: Partial<CastSt> = {}, p = P): CastSt => on(p.x, p.z, {pose: 'hold', item: 'sword', face: 'determined', seed: 11, look: 0.4, ...o});
const jud = (o: Partial<CastSt> = {}, p = JU): CastSt => on(p.x, p.z, {pose: 'stand', face: 'smug', seed: 21, look: -0.4, ...o});
const mal = (o: Partial<CastSt> = {}, p = M): CastSt => on(p.x, p.z, {pose: 'stand', item: 'torchL', face: 'determined', seed: 31, look: -0.4, ...o});
const earAt = (p: {x: number; z: number}): V3 => [p.x + 0.14, y0(p) + 1.6, p.z + 0.15];
// the hook: Peter mid-swing, Malchus grabbing his ear, torches behind
const HP = {x: 54.55, z: 0.75}, HM = {x: 55.6, z: 0.95};
const HOOKST = (t: number, t0: number, gray = 0, strike = false): State => NIGHT({coc: 3, shake: shakeAt(t, t0 + 0.05, 3, 0.8), swoosh: k01(t, t0 - 0.05, t0 + 0.35),
  cam: view(55.05, 0.8, 4.6, t0, t0 + 1.7, t, {hy: 1.15, roll: -3}),
  cast: {peter: pet({pose: strike ? 'strike' : 'raise', item: 'blade', face: 'yell'}, HP), malchus: mal({pose: 'ear', face: 'yell', look: -0.6}, HM),
    s2: on(57.0, -0.6, {pose: 'hold', item: 'sword', face: 'shock', seed: 43}), s1: on(56.3, -1.7, {pose: 'stand', item: 'torch', face: 'shock', seed: 40}), s3: on(53.5, -1.6, {pose: 'stand', item: 'torch', face: 'shock', seed: 46})}, gray} as Partial<State>);
// Jesus touching the ear (hook second half)
const HEALST = (t: number, t0: number, t1: number): State => NIGHT({coc: 4, holy: 0.45, holyAt: [HM.x, HM.z], sparkle: {at: earAt(HM), k: k01(t, t0 + 0.1, t0 + 1.1), s: 0.8},
  cam: view(55.0, 0.85, 4.0, t0, t1, t, {hy: 1.25, roll: 2}),
  cast: {jesus: jes({pose: 'touch', face: 'calm', look: 0.3}, {x: 54.85, z: 0.75}), malchus: mal({pose: 'ear', face: 'shock', look: -0.6}, HM)}});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Peter cut off a man's ear. (frame 0: Peter mid-swing, the man grabbing his ear)
sh(0, (t) => ({...HOOKST(t, 0), ref: 'JOHN 18:10', pop: {text: 'CUT OFF AN EAR', sub: 'PETER', k: 0.3 + t, color: '#ffd84a'}}));
// ===== 0b. Jesus put it back on. (Jesus touches the ear, gold sparkle)
sh(W('0:Jesus') - 0.05, (t) => ({...HEALST(t, W('0:Jesus'), W('1')), ref: 'LUKE 22:51', pop: popAt(t, W('0:Jesus'), 'PUT IT BACK ON', '#7fe07f', 99, 'JESUS')}));

// ===== 1. You see, it's the night before the cross. (wide: the olive garden under the moon, the city wall behind)
sh(W('1'), (t) => NIGHT({coc: 0, pop: popAt(t, W('1:night'), 'THE NIGHT BEFORE THE CROSS', '#9ad8ff'),
  cam: {pos: kf(t, [[W('1'), [50.4, 3.6, 9.4]], [W('1:Jesus'), [50.6, 3.0, 7.6]]]), look: [50.2, 1.0, -2.0], fov: 46, roll: 0},
  cast: {jesus: jes({pose: 'kneelPray', face: 'sad', look: 0.2, y: y0(JP) - 0.1}, {...JP}), d1: on(SL[0][0], SL[0][1], {pose: 'stand', face: 'sleep', seed: 60, lie: true}), d2: on(SL[1][0], SL[1][1], {pose: 'stand', face: 'sleep', seed: 63, lie: true})}}));
// 1b. Jesus is praying (close: kneeling at the rock)
sh(W('1:Jesus') - 0.05, (t) => NIGHT({coc: 10, ref: 'LUKE 22:41', pop: popAt(t, W('1:praying'), 'PRAYING', '#ffd84a'),
  cam: {...close(JP, 0.4, 2.7, W('1:Jesus'), W('1:garden'), t, 0.95, 0.3), fov: 44, roll: -2},
  cast: {jesus: jes({pose: 'kneelPray', face: 'sad', look: 0.2, y: y0(JP) - 0.1}, JP)}}));
// 1c. in a garden of olive trees. (low slide past the olive trunks; sleeping disciples)
sh(W('1:garden') - 0.05, (t) => NIGHT({coc: 2, ref: 'MATT 26:36', pop: popAt(t, W('1:olive'), 'GETHSEMANE', '#ffd84a', 99, 'A GARDEN OF OLIVE TREES'),
  cam: {pos: kf(t, [[W('1:garden'), [45.2, 1.1, 5.4]], [W('2'), [46.4, 1.15, 5.0]]]), look: [49.0, 0.8, -1.0], fov: 46, roll: 3},
  cast: {jesus: jes({pose: 'kneelPray', face: 'sad', look: 0.2, y: y0(JP) - 0.1}, JP), d1: on(SL[0][0], SL[0][1], {pose: 'stand', face: 'sleep', seed: 60, lie: true}), d2: on(SL[1][0], SL[1][1], {pose: 'stand', face: 'sleep', seed: 63, lie: true})}}));

// ===== 2. Then torches come through the trees. (the band comes out of the city gate, torches between the trunks)
sh(W('2'), (t) => { const k = k01(t, W('2'), W('3:kisses')) * 0.55;
  return NIGHT({coc: 2, pop: popAt(t, W('2:torches'), 'TORCHES', '#ffb84a'), ref: 'JOHN 18:3',
    cam: {pos: kf(t, [[W('2'), [51.4, 1.0, 4.2]], [W('2:crowd'), [51.9, 1.05, 3.6]]]), look: [55.6, 1.6, -6.0], fov: 46, roll: -2},
    cast: {...soldiers(() => ({}), k, true)}}); });
// 2b. A crowd with swords and clubs, (closer: soldiers marching, weapons up)
sh(W('2:crowd') - 0.05, (t) => { const k = 0.55 * k01(t, W('2'), W('3:kisses')) + 0.0;
  return NIGHT({coc: 4, pop: popAt(t, W('2:swords'), 'SWORDS AND CLUBS', '#ff7a5a'),
    cam: {pos: kf(t, [[W('2:crowd'), [56.6, 1.2, 1.6]], [W('2:led'), [56.5, 1.22, 1.1]]]), look: [56.3, 1.45, -5.4], fov: 46, roll: 3},
    cast: {...soldiers((i) => ({face: i % 2 ? 'angry' : 'yell'}), k, true)}}); });
// 2c. led by Judas. (Judas walks in front of them)
sh(W('2:led') - 0.05, (t) => { const k = k01(t, W('2:led'), W('3:kisses')); const p = {x: lerp(55.6, 55.2, k), z: lerp(-4.6, -3.0, k)};
  return NIGHT({coc: 10, pop: popAt(t, W('2:Judas'), 'JUDAS', '#ffd84a', 99, 'LED BY'),
    cam: {...close(p, 0.35, 3.5, W('2:led'), W('3'), t, 1.15, 0.3), fov: 44, roll: -2},
    cast: {judas: jud({motion: 'walk', look: -0.2, face: 'smug'}, p), ...soldiers(() => ({}), 0.6, true)}}); });

// ===== 3. Judas walks up and kisses Jesus. (two-shot: Judas walking up to Jesus)
sh(W('3'), (t) => { const k = sstep(k01(t, W('3'), W('3:kisses'))); const p = {x: lerp(55.5, JU.x, k), z: lerp(-0.5, JU.z, k)};
  return NIGHT({coc: 3, ref: 'MATT 26:49',
    cam: view(54.3, 0.2, 4.8, W('3'), W('3:kisses'), t, {hy: 1.2, roll: 2}),
    cast: {jesus: jes({look: 0.4}), judas: jud({motion: k < 0.98 ? 'walk' : 'none', look: -0.5}, p), peter: pet({face: 'worried'}), ...soldiers((i) => ({face: 'smug'}), 0.75 + 0.25 * k, true)}}); });
// 3b. kisses Jesus. (close two-shot: the kiss)
sh(W('3:kisses') - 0.05, (t) => NIGHT({coc: 9, pop: popAt(t, W('3:kisses'), 'A KISS', '#ff9ab0'),
  cam: view(54.15, 0.15, 3.0, W('3:kisses'), W("3:That's"), t, {hy: 1.3, roll: -2, push: 0.3}),
  cast: {jesus: jes({face: 'sad', look: 0.4}, {x: 53.75, z: 0.2}), judas: jud({pose: 'kiss', face: 'smug', look: -0.6, flip: true}, {x: 54.5, z: 0.15})}}));
// 3c. That's the signal. (the soldiers point and move in)
sh(W("3:That's") - 0.05, (t) => NIGHT({coc: 3, shake: shakeAt(t, W('3:signal'), 3, 0.3), ref: 'MATT 26:48', pop: popAt(t, W('3:signal'), 'THE SIGNAL', '#ff5a4a'),
  cam: view(56.3, 0.2, 5.4, W("3:That's"), W('4'), t, {hy: 1.2, roll: 3}),
  cast: {judas: jud({pose: 'point', face: 'smug', look: -0.5, flip: true}), jesus: jes({look: 0.4}), ...soldiers((i) => ({pose: i % 2 ? 'point' : 'hold', face: 'yell', flip: true}))}}));

// ===== 4. [peter] Lord, shall we smite with the sword? (close: Peter, hand on the sword)
sh(W('4') - 0.05, (t) => NIGHT({coc: 10, ref: 'LUKE 22:49', pop: popAt(t, W('4:smite'), '"SHALL WE SMITE?"', '#ffffff'),
  cam: {...close(P, 0.35, 2.7, W('4'), W('5'), t, 1.25, 0.3), fov: 44, roll: 3},
  cast: {peter: pet({face: 'angry', talk: talk(t), look: 0.5})}}));

// ===== 5. Peter doesn't wait. (he raises the sword)
sh(W('5') - 0.05, (t) => NIGHT({coc: 4, pop: popAt(t, W('5:wait'), "HE DOESN'T WAIT", '#ffd84a'),
  cam: view(55.05, 0.8, 4.4, W('5'), W('5:swings'), t, {hy: 1.25, roll: -2}),
  cast: {peter: pet({pose: 'raise', item: 'blade', face: 'yell'}, HP), malchus: mal({face: 'scared', look: -0.6}, HM), s2: on(57.0, -0.6, {pose: 'hold', item: 'sword', face: 'angry', seed: 43}), s1: on(56.3, -1.7, {pose: 'stand', item: 'torch', face: 'determined', seed: 40})}}));
// 5b. He swings, (strike: swoosh + shake)
sh(W('5:swings') - 0.05, (t) => ({...HOOKST(t, W('5:swings'), 0, t > W('5:swings') + 0.12), pop: popAt(t, W('5:swings'), 'SWING!', '#ffffff', W('5:right') - 0.1)}));
// 5c. the right ear (close: the servant grabbing his right ear)
sh(W('5:right') - 0.05, (t) => NIGHT({coc: 10, ref: 'LUKE 22:50', pop: popAt(t, W('5:right'), 'HIS RIGHT EAR', '#ff7a5a'),
  cam: {...close(HM, 0.3, 2.7, W('5:right'), W('5:servant'), t, 1.3, 0.3), fov: 44, roll: -3},
  cast: {malchus: mal({pose: 'ear', face: 'yell', look: -0.6}, HM)}}));
// 5d. of the high priest's servant, Malchus. (wide: Malchus in front of the band)
sh(W('5:high') - 0.05, (t) => NIGHT({coc: 3, ref: 'JOHN 18:10', pop: popAt(t, W('5:Malchus'), 'MALCHUS', '#ffd84a', 99, "THE HIGH PRIEST'S SERVANT"),
  cam: view(56.3, 0.4, 6.2, W('5:high'), W('6'), t, {hy: 1.2, roll: 2}),
  cast: {malchus: mal({pose: 'ear', face: 'worried', look: -0.3}, M), ...soldiers((i) => ({face: 'shock'}))}}));

// ===== 6. But here's the weird part. (freeze + gray wide on the standoff)
const STANDOFF = (t: number, a: number, b: number): State => NIGHT({coc: 2,
  cam: view(55.1, 0.3, 8.4, a, b, t, {hy: 1.2, roll: 0}),
  cast: {jesus: jes({look: 0.2}), peter: pet({pose: 'raise', item: 'blade', face: 'yell'}), judas: jud({face: 'shock', flip: true}), malchus: mal({pose: 'ear', face: 'yell'}), ...soldiers((i) => ({face: 'shock', flip: i % 2 === 0}))}});
sh(W('6'), (t) => ({...STANDOFF(t, W('6'), W('6') + 1), freeze: W('6') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// 6b. Jesus doesn't run. (close on Jesus, calm, soldiers' torches around)
sh(W('6:Jesus') - 0.05, (t) => NIGHT({coc: 10, pop: popAt(t, W('6:run'), "HE DOESN'T RUN", '#ffffff'),
  cam: {...close(J, -0.3, 2.7, W('6:Jesus'), W('6:fight') - 0.4, t, 1.25, 0.3), fov: 44, roll: -2},
  cast: {jesus: jes({face: 'calm', look: 0.3})}}));
// 6c. He doesn't fight. (Jesus with empty hands among swords and clubs)
sh(W('6:fight') - 0.42, (t) => NIGHT({coc: 3, pop: popAt(t, W('6:fight'), "HE DOESN'T FIGHT", '#ffffff'),
  cam: view(54.35, 0.0, 6.0, W('6:fight') - 0.4, W('6:tells'), t, {hy: 1.15, roll: 3, dx: -0.3}),
  cast: {jesus: jes({pose: 'welcome', face: 'calm', look: 0.4}), ...soldiers((i) => ({pose: 'hold', face: 'angry', flip: true}))}}));
// 6d. He tells his own side to stop. (Jesus turns to Peter, hand up)
sh(W('6:tells') - 0.05, (t) => NIGHT({coc: 4, pop: popAt(t, W('6:stop'), 'STOP.', '#ff5a4a', 99, 'TO HIS OWN SIDE'),
  cam: view(52.95, 0.45, 4.0, W('6:tells'), W('7'), t, {hy: 1.25, roll: -2}),
  cast: {jesus: jes({pose: 'stop', face: 'determined', look: -0.5, flip: true}), peter: pet({pose: 'raise', item: 'blade', face: 'shock', look: 0.5})}}));

// ===== 7. [jesus] Suffer ye thus far. (close: Jesus speaking)
sh(W('7') - 0.05, (t) => NIGHT({coc: 10, ref: 'LUKE 22:51', pop: popAt(t, W('7'), '"SUFFER YE THUS FAR"', '#ffd84a'),
  cam: {...close(J, -0.3, 2.7, W('7'), W('8'), t, 1.25, 0.3), fov: 44, roll: 2},
  cast: {jesus: jes({pose: 'stop', face: 'calm', look: -0.5, flip: true, talk: talk(t) * 0.45})}}));

// ===== 8. Then he reaches out, (two-shot: Jesus reaching toward the servant)
sh(W('8'), (t) => NIGHT({coc: 4,
  cam: view(55.0, 0.85, 4.3, W('8'), W('8:touches'), t, {hy: 1.25, roll: -2}),
  cast: {jesus: jes({pose: 'reach', face: 'calm', look: 0.4}, {x: 54.4, z: 0.7}), malchus: mal({pose: 'ear', face: 'scared', look: -0.6}, HM), s2: on(57.0, -0.6, {pose: 'hold', item: 'sword', face: 'shock', seed: 43})}}));
// 8b. touches the man's ear, (close on the touch, gold sparkle)
sh(W('8:touches') - 0.05, (t) => ({...HEALST(t, W('8:touches'), W('8:heals')), cam: view(55.15, 0.9, 2.9, W('8:touches'), W('8:heals'), t, {hy: 1.4, roll: 2, push: 0.3}), pop: popAt(t, W('8:ear'), 'A TOUCH', '#ffe9a8')}));
// 8c. and heals him. (close: Malchus feels his ear, amazed)
sh(W('8:heals') - 0.05, (t) => NIGHT({coc: 10, holy: 0.35, holyAt: [HM.x, HM.z], pop: popAt(t, W('8:heals'), 'HEALED', '#7fe07f'),
  sparkle: {at: earAt(HM), k: k01(t, W('8:heals') - 0.2, W('8:heals') + 0.8), s: 0.7},
  cam: {...close(HM, 0.3, 2.7, W('8:heals'), W('8:Right'), t, 1.3, 0.3), fov: 44, roll: -2},
  cast: {malchus: mal({pose: 'ear', face: 'shock', look: -0.4}, HM)}}));
// 8d. Right in the middle of his own arrest. (high wide: torches and soldiers all around them)
sh(W('8:Right') - 0.05, (t) => NIGHT({coc: 0, pop: popAt(t, W('8:middle'), 'IN THE MIDDLE OF HIS ARREST', '#ffffff'),
  cam: {pos: kf(t, [[W('8:Right'), [55.0, 5.6, 8.4]], [W('9'), [55.0, 5.0, 7.6]]]), look: [55.4, 1.0, -0.2], fov: 46, roll: 0},
  cast: {jesus: jes({pose: 'touch', look: 0.3}, {x: 54.4, z: 0.7}), malchus: mal({pose: 'hands', face: 'shock'}, HM), peter: pet({face: 'shock'}, {x: 52.9, z: 1.0}), judas: jud({face: 'shock', flip: true}, {x: 55.2, z: -0.9}), ...soldiers((i) => ({face: 'shock', flip: true}))}}));

// ===== 9. [jesus] Put up thy sword into the sheath. (two-shot: Jesus to Peter, Peter lowers the sword)
sh(W('9') - 0.05, (t) => NIGHT({coc: 4, ref: 'JOHN 18:11', pop: popAt(t, W('9:sword'), '"PUT UP THY SWORD"', '#ffd84a'),
  cam: view(52.95, 0.45, 4.0, W('9'), W('10'), t, {hy: 1.25, roll: 2}),
  cast: {jesus: jes({pose: 'point', face: 'calm', look: -0.5, flip: true, talk: talk(t) * 0.45}), peter: pet({pose: 'hold', item: 'sword', face: 'sad', look: 0.5})}}));

// ===== 10. He could have asked for more than twelve legions of angels. (crane up from Jesus into the night sky; the host appears)
sh(W('10'), (t) => { const k = sstep(k01(t, W('10:asked'), W('10:legions')));
  return NIGHT({coc: k > 0.5 ? 0 : 3, ref: 'MATT 26:53', angels: k01(t, W('10:twelve') - 0.3, W('10:legions')), pop: popAt(t, W('10:twelve'), '12 LEGIONS OF ANGELS', '#ffe9a8'),
    cam: {pos: lerp3([53.6, 1.6, 4.6], [53.6, 2.4, 6.4], k), look: lerp3([53.6, 1.4, 0.0], [54.0, 9.0, -14.0], k), fov: 46, roll: 0},
    cast: {jesus: jes({face: 'calm', look: 0}), ...soldiers((i) => ({}))}}); });
// 10b. legions of angels. (looking up: the sky full of the angel host)
sh(W('10:legions') + 0.35, (t) => NIGHT({coc: 0, angels: 1, rays: 0.6, pop: popAt(t, W('10:legions') + 0.35, 'MORE THAN 12 LEGIONS', '#ffe9a8'),
  cam: {pos: kf(t, [[W('10:legions'), [54.0, 2.4, 6.6]], [W('10:Instead'), [54.0, 2.6, 6.0]]]), look: [55.0, 14.0, -18.0], fov: 50, roll: 2},
  cast: {}}));
// 10c. Instead, (back down: Jesus holds out his hands)
sh(W('10:Instead') - 0.05, (t) => NIGHT({coc: 4, pop: popAt(t, W('10:Instead'), 'INSTEAD', '#ffffff'),
  cam: view(54.2, 0.2, 4.4, W('10:Instead'), W('10:tie'), t, {hy: 1.2, roll: -2}),
  cast: {jesus: jes({pose: 'bound', face: 'calm', look: 0.2}), s1: on(55.0, -0.4, {pose: 'hold', item: 'torch', face: 'angry', seed: 40, flip: true}), s4: on(55.3, 0.6, {pose: 'reach', item: '', face: 'angry', seed: 49, flip: true})}}));
// 10d. he let them tie his hands. (close: bound hands, calm face)
sh(W('10:tie') - 0.05, (t) => NIGHT({coc: 10, ref: 'JOHN 18:12', pop: popAt(t, W('10:tie'), 'HE LET THEM', '#ffd84a'),
  cam: {...close(J, 0.1, 2.9, W('10:tie'), W('11'), t, 1.15, 0.3), fov: 44, roll: 2},
  cast: {jesus: jes({pose: 'bound', item: 'rope', face: 'calm', look: 0.2})}}));

// ===== 11. callback: Peter cut off a man's ear. (hook framing)
sh(W('11'), (t) => ({...HOOKST(t, W('11')), pop: popAt(t, W('11:ear'), 'CUT OFF AN EAR', '#ffd84a')}));
// 11b. Jesus put it back on. (heal framing)
sh(W('11:Jesus') - 0.05, (t) => ({...HEALST(t, W('11:Jesus'), W('11:For')), pop: popAt(t, W('11:back'), 'PUT IT BACK ON', '#7fe07f')}));
// 11c. For the man who came to arrest him. (Malchus, healed, watches them lead Jesus away with torches; slow crane up)
sh(W('11:For') - 0.05, (t) => { const k = sstep(k01(t, W('11:For'), END)); const lead = k01(t, W('11:For'), END);
  const jp = {x: lerp(54.2, 55.4, lead), z: lerp(0.0, -2.6, lead)};
  return NIGHT({coc: k > 0.5 ? 0 : 3, pop: popAt(t, W('11:arrest'), 'THE MAN WHO CAME TO ARREST HIM', '#ffffff'),
    cam: {pos: lerp3([52.6, 1.55, 5.6], [52.9, 3.0, 7.8], k), look: lerp3([54.4, 1.3, -0.5], [55.0, 1.5, -3.0], k), fov: 46, roll: 0},
    cast: {malchus: mal({pose: 'ear', item: '', face: 'worried', look: 0.4}, {x: 53.2, z: 2.0}), jesus: jes({pose: 'bound', item: 'rope', face: 'calm', motion: 'walk'}, jp),
      s1: on(jp.x + 0.9, jp.z - 0.3, {item: 'torch', pose: 'stand', face: 'determined', seed: 40, motion: 'walk'}), s4: on(jp.x - 0.9, jp.z - 0.5, {item: 'club', pose: 'hold', face: 'determined', seed: 49, motion: 'walk'}), s5: on(jp.x + 0.3, jp.z - 1.4, {item: 'torch', pose: 'stand', face: 'determined', seed: 52, motion: 'walk'})}}); });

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
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mesh: THREE.Mesh; out: any = null; w = 1;
  constructor(public costume: Costume, public h = 2.05) {
    this.canvas = document.createElement('canvas'); this.canvas.width = CW; this.canvas.height = CH;
    this.ctx = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const w = (h * CW) / CH; this.w = w;
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - (h * (CH - 975)) / CH, 0);
    this.mesh = new THREE.Mesh(geo, cardShade(new THREE.MeshLambertMaterial({map: this.tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})));
    this.mesh.layers.set(NOINK); this.mesh.castShadow = true;
  }
  draw(s: CastSt, t: number) {
    this.out = drawChar(this.ctx, this.costume, POSES2[s.pose ?? 'stand'] ?? POSES2.stand, s.face ?? 'neutral', t, s.seed ?? 1, s.motion ?? 'none', s.look ?? 0, s.item ?? '', s.talk ?? 0, '');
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
  tglow: THREE.Sprite[] = []; angels: THREE.Mesh[] = []; aglow: THREE.Sprite[] = [];
  lampGlow!: THREE.Sprite; moon!: THREE.Sprite;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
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
    // ---- Gethsemane: olive trees, the praying rock, low terrace stones ----
    { const oc = document.createElement('canvas'); oc.width = oc.height = 128; const og = oc.getContext('2d')!; let sd = 3; const rn = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
      og.fillStyle = '#6f8a58'; og.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 160; i++) { og.fillStyle = rn() > 0.5 ? '#8fa874' : '#56704a'; og.save(); og.translate(rn() * 128, rn() * 128); og.rotate(rn() * 3); og.beginPath(); og.ellipse(0, 0, 7, 2.4, 0, 0, 7); og.fill(); og.restore(); }
      const ot = new THREE.CanvasTexture(oc); ot.colorSpace = THREE.SRGBColorSpace; ot.wrapS = ot.wrapT = THREE.RepeatWrapping;
      const leafM = twoTone(new THREE.MeshLambertMaterial({map: ot})), barkM = twoTone(new THREE.MeshLambertMaterial({color: '#6a5444'}));
      const olive = (x: number, z: number, s: number, seed: number) => { const g = new THREE.Group(); g.position.set(x, gH(x, z), z); g.scale.setScalar(s); this.G.add(g); let q = seed; const r = () => ((q = (q * 9301 + 49297) % 233280) / 233280);
        // gnarled, split trunk: two leaning limbs from a fat base
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 0.9, 9), barkM); base.position.y = 0.45; base.castShadow = true; g.add(base);
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(); const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 1.9, 7), barkM); limb.position.set(Math.cos(a) * 0.32, 1.65, Math.sin(a) * 0.32); limb.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); limb.castShadow = true; g.add(limb); }
        for (let k = 0; k < 9; k++) { const a = r() * 6.28, rr2 = 0.3 + r() * 1.1; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 + r() * 0.45, 1), leafM); b.position.set(Math.cos(a) * rr2, 2.65 + r() * 0.9, Math.sin(a) * rr2 * 0.85); b.scale.set(1.15, 0.72, 1.0); b.castShadow = true; g.add(b); }
        return g; };
      const TREES: [number, number, number][] = [[43.8, -5.4, 1.1], [47.2, -6.4, 1.0], [52.4, -5.6, 1.05], [60.4, -5.9, 1.1], [64.2, -4.6, 1.0], [68.2, -6.6, 1.15], [41.6, -0.6, 1.0], [40.9, 4.2, 1.1], [66.6, 0.8, 1.05], [69.4, 4.6, 1.0], [44.6, -2.6, 0.85], [62.6, -2.2, 0.9]];
      TREES.forEach(([x, z, s], i) => olive(x, z, s, 17 + i * 31));
      const rockM2 = twoTone(new THREE.MeshLambertMaterial({map: rockTex(77, '#a89a8a')}));
      const pr = lumpyRock(rockM2, 0.55, 913); pr.position.set(PR.x, gH(PR.x, PR.z) + 0.15, PR.z); this.G.add(pr);
      for (let i = 0; i < 14; i++) { const x = 41 + i * 2.1, z = -7.6 + Math.sin(i * 1.7) * 0.3; if (Math.abs(x - 56) < 3) continue; const r2 = lumpyRock(rockM2, 0.32 + (i % 3) * 0.08, 600 + i * 11); r2.position.set(x, gH(x, z) + 0.05, z); this.G.add(r2); }
      for (const [x, z, sz] of [[43.6, 3.6, 0.3], [62.4, 3.2, 0.34], [60.2, -3.2, 0.28], [50.6, -4.4, 0.32]] as [number, number, number][]) { const r3 = lumpyRock(rockM2, sz, 700 + x); r3.position.set(x, gH(x, z) + 0.05, z); this.G.add(r3); }
      // dark grass patches so the plaza reads as a garden
      const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gg2 = gc.getContext('2d')!; const grd = gg2.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, 'rgba(70,100,50,0.85)'); grd.addColorStop(1, 'rgba(70,100,50,0)'); gg2.fillStyle = grd; gg2.fillRect(0, 0, 128, 128);
      const gT = new THREE.CanvasTexture(gc);
      for (let i = 0; i < 18; i++) { const x = 41 + (i * 7.3) % 28, z = -6 + ((i * 5.1) % 12); const gm = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3.5), new THREE.MeshLambertMaterial({map: gT, transparent: true, depthWrite: false})); gm.rotation.x = -Math.PI / 2; gm.position.set(x, gH(x, z) + 0.03, z); gm.receiveShadow = true; this.G.add(gm); }
    }
    // torch glows (follow the torch hand of whoever carries one)
    for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(1.0, 0.55, 0.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); sp.layers.set(NOINK); sp.visible = false; this.G.add(sp); this.tglow.push(sp); }
    // the angel host (Matt 26:53): one drawn angel card, shared by 48 billboards in the night sky
    { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d')!;
      drawChar(g, ANGEL, POSES2.bless, 'calm', 0, 7, 'none', 0, '', 0, '');
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const h = 2.05, w = (h * CW) / CH; const geo = new THREE.PlaneGeometry(w, h);
      const am = new THREE.MeshBasicMaterial({map: tx, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, fog: false, depthWrite: false});
      for (let i = 0; i < 48; i++) { const row = Math.floor(i / 8), col = i % 8;
        const m = new THREE.Mesh(geo, am); m.position.set(46.2 + col * 2.05 + (row % 2) * 1.0 + Math.sin(i * 3.1) * 0.3, 7.5 + row * 3.1 + Math.sin(i * 1.7) * 0.5, -13.5 - row * 2.2); m.scale.setScalar(1.25); m.layers.set(NOINK); m.renderOrder = 5; m.visible = false; this.G.add(m); this.angels.push(m);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(0.9, 0.75, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); gl.position.copy(m.position).add(new THREE.Vector3(0, 0.2, -0.4)); gl.scale.set(4.2, 4.2, 1); gl.layers.set(NOINK); gl.visible = false; this.G.add(gl); this.aglow.push(gl); } }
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
    // Nicodemus' oil lamp: an additive warm glow that follows the lamp; the moon for the night plaza
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(0.75, 0.42, 0.14), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.lampGlow.layers.set(NOINK); this.G.add(this.lampGlow);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(1.5, 1.5, 1.35), transparent: true, depthWrite: false, fog: false}));
    this.moon.layers.set(NOINK); this.moon.position.set(78, 70, -190); this.moon.scale.set(26, 26, 1); this.G.add(this.moon);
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
    const lpos = st.lamp; this.lampGlow.visible = !!lpos;
    if (lpos) { const fl = 1 + Math.sin(t * 13) * 0.06 + Math.sin(t * 21.7) * 0.04; this.lampGlow.position.set(lpos[0], lpos[1] + 0.1, lpos[2] - 0.5); this.lampGlow.scale.set(1.3 * fl, 1.3 * fl, 1); }
    this.moon.visible = !!st.moon && st.loc === 'wall';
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
    TONE.uWarmPos.value.copy(new THREE.Vector3(ha[0], 1.2, ha[1]).applyMatrix4(cam.matrixWorldInverse));
    const wk = Math.min(1, hk) * 0.5;
    TONE.uWarmCol.value.set(1.5 * wk, 0.8 * wk, 0.3 * wk); TONE.uWarmR.value = 6;
    if (lpos && hk < 0.01) { TONE.uWarmPos.value.copy(new THREE.Vector3(...lpos).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0.9, 0.5, 0.18); TONE.uWarmR.value = 3.2; }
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
      card.mesh.scale.set((a.flip ? -1 : 1) * (a.scale ?? 1), a.scale ?? 1, a.scale ?? 1);
      if (!a.lie) { blob.visible = true; blob.position.set(a.x, (a.y ?? 0) + 0.04, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    // torch glows at the flame of each carried torch
    let ti = 0; const tsum = new THREE.Vector3(); let tn = 0;
    for (const [k, card] of Object.entries(this.cards)) {
      const a = st.cast[k]; if (!a || !card.mesh.visible || !card.out || (a.item !== 'torch' && a.item !== 'torchL') || ti >= this.tglow.length) continue;
      const hp = a.item === 'torch' ? card.out.hand : card.out.hand2; if (!hp) continue;
      card.mesh.updateMatrixWorld(true);
      const wp = card.mesh.localToWorld(new THREE.Vector3((hp[0] / CW - 0.5) * card.w, ((975 - (hp[1] - 150)) / CH) * 2.05, 0.06));
      const sp = this.tglow[ti++]; sp.visible = true; const fl = 1 + Math.sin(t * 15 + ti * 1.7) * 0.08; sp.position.copy(wp); sp.scale.set(1.25 * fl, 1.5 * fl, 1); tsum.add(wp); tn++;
    }
    for (; ti < this.tglow.length; ti++) this.tglow[ti].visible = false;
    if (tn > 0 && !lpos && hk < 0.01) { tsum.multiplyScalar(1 / tn); TONE.uWarmPos.value.copy(tsum.applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0.85, 0.45, 0.15); TONE.uWarmR.value = 4.5; }
    // the angel host
    const ak = st.angels ?? 0; const cpos = new THREE.Vector3(); cam.getWorldPosition(cpos);
    this.angels.forEach((m, i) => { const kk = Math.max(0, Math.min(1, ak * 1.6 - (i % 8) * 0.06 - Math.floor(i / 8) * 0.04)); m.visible = kk > 0.01; (m.material as THREE.MeshBasicMaterial).opacity = 1; if (!m.visible) return;
      m.scale.setScalar(1.25 * sstep(kk)); m.lookAt(cpos); m.position.y = 7.5 + Math.floor(i / 8) * 3.1 + Math.sin(i * 1.7) * 0.5 + Math.sin(t * 1.3 + i) * 0.12; this.aglow[i].visible = true; this.aglow[i].position.set(m.position.x, m.position.y + 0.2, m.position.z - 0.4); this.aglow[i].scale.setScalar(4.2 * sstep(kk)); });
    this.aglow.forEach((g, i) => { if (!this.angels[i].visible) g.visible = false; });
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
  night: {lit: [0.7, 0.72, 1.02], shd: [0.28, 0.29, 0.58], tint: [0.86, 0.88, 1.04], zen: [0.03, 0.05, 0.2], hor: [0.14, 0.18, 0.38], fog: '#1a2040', fogNear: 40, fogFar: 260, cloud: [0.3, 0.32, 0.45], cloudAmt: 0.25, sunCol: [0.6, 0.7, 1], sunAmt: 0.3, sunDir: [-0.3, 0.5, -0.6], sunPos: [-6, 16, 10], sat: 1.0},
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
const VerseCard: React.FC<{k: number}> = ({k}) => {
  const v = 'For God so loved the world, that he gave his only begotten Son,';
  const n = Math.floor(Math.max(0, Math.min(1, (k - 0.08) / 0.8)) * v.length);
  const o1 = Math.min(1, k * 6), o3 = Math.max(0, Math.min(1, (k - 0.9) * 10));
  return (
    <div style={{position: 'absolute', left: 90, top: 300, width: 900, height: 700, background: '#f6ecd2', border: '8px solid #3a2414', borderRadius: 26, boxShadow: '0 20px 0 rgba(0,0,0,0.35)', transform: `rotate(-2deg) scale(${0.85 + 0.15 * o1})`, opacity: o1, overflow: 'hidden', fontFamily: 'Poppins', fontWeight: 700, color: '#2a1a10'}}>
      <div style={{textAlign: 'center', fontSize: 64, marginTop: 34, color: '#8a2a1a', letterSpacing: 4}}>JOHN 3:16</div>
      <div style={{position: 'absolute', left: 70, top: 150, width: 760, fontSize: 64, lineHeight: 1.25, textAlign: 'left'}}>{v.slice(0, n)}</div>
      <div style={{position: 'absolute', left: 70, bottom: 40, fontSize: 38, color: '#8a2a1a', opacity: o3}}>from the night talk with Nicodemus</div>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

const Swoosh: React.FC<{k: number}> = ({k}) => {
  const o = k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) * 2);
  return (<svg width={1080} height={1920} style={{position: 'absolute', opacity: o}}>
    <path d="M 160 700 Q 560 560 900 880" fill="none" stroke="#ffffff" strokeWidth={34} strokeLinecap="round" strokeDasharray={900} strokeDashoffset={900 * (1 - Math.min(1, k * 2.2))} />
    <path d="M 200 740 Q 560 620 860 900" fill="none" stroke="#bfe6ff" strokeWidth={12} strokeLinecap="round" strokeDasharray={800} strokeDashoffset={800 * (1 - Math.min(1, k * 2.2))} />
  </svg>);
};
export const EarEp: React.FC = () => {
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
      {s.swoosh !== undefined && s.swoosh > 0 && s.swoosh < 1 ? <Swoosh k={s.swoosh} /> : null}
      {s.list !== undefined ? <ListCard n={s.list} end={s.listEnd ?? 0} /> : null}
      {s.dict !== undefined ? <DictCard k={s.dict} /> : null}
      {s.verse !== undefined ? <VerseCard k={s.verse} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.popY ?? 330} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
