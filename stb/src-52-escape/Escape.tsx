// Episode 51: The four lepers at the gate of Samaria find the Syrian camp empty (2 Kings 6:24-25, 7:3-16), ~54 s, Formula v3.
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
import timing from '../../public/episodes/52-escape/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/52-escape/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const ESC_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = ESC_FRAMES / 30;
const gH = (x: number, z: number) => (x < -100 ? 0 : groundH(x, z));

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  l1: {body: '#9a8a6a', body2: '#d8ccb0', long: 1.45, belt: '#5a4a3a', wrap: '#cfc4a8', beard: '#4a3a2a', mustache: '#4a3a2a', spots: 0.9} as Costume,
  l2: {body: '#7a7a6a', body2: '#cfc6b0', long: 1.45, belt: '#3b2a20', hood: '#b8ac90', beard: '#d8d2c8', mustache: '#d8d2c8', old: true, spots: 0.9} as Costume,
  l3: {body: '#8a6a4a', body2: '#e0d0b0', stripes: true, long: 1.45, belt: '#3b2a20', hair: '#2a1a12', goatee: '#2a1a12', spots: 0.9} as Costume,
  l4: {body: '#6a6a7a', body2: '#d8ccb0', long: 1.45, belt: '#5a4a3a', wrap: '#c8bca0', beard: '#3b2a20', mustache: '#3b2a20', spots: 0.9} as Costume,
  s1: {body: '#a83a3a', body2: '#e6d2a6', long: 1.35, belt: '#3b2a20', helm: '#c9a24a', plume: '#c23a3a', beard: '#1e1610', mustache: '#1e1610'} as Costume,
  s2: {body: '#8a2a4a', body2: '#e6d2a6', long: 1.35, belt: '#3b2a20', helm: '#c9a24a', plume: '#2f5ba0', goatee: '#1e1610', mustache: '#1e1610'} as Costume,
  s3: {body: '#a8503a', body2: '#e6d2a6', long: 1.35, belt: '#3b2a20', helm: '#b89a4a', plume: '#c23a3a', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  s4: {body: '#7a3a2a', body2: '#e6d2a6', long: 1.35, belt: '#e2a83a', helm: '#c9a24a', plume: '#f2b92b', beard: '#1e1610', mustache: '#1e1610'} as Costume,
  s5: {body: '#9a3a5a', body2: '#e6d2a6', long: 1.35, belt: '#3b2a20', helm: '#b89a4a', plume: '#c23a3a', goatee: '#3b2a20'} as Costume,
  king: {body: '#5a4a3a', body2: '#3a3026', stripes: true, long: 1.55, belt: '#e2a83a', cape: '#6a2a8a', beard: '#1e1610', mustache: '#1e1610', crown: '#f2c13a'} as Costume,
  woman: {body: '#3f5aa8', body2: '#f1e6cc', long: 1.55, belt: '#e2a83a', hood: '#e6d2a6', lashes: true} as Costume,
  b1: {body: '#7a5a3a', body2: '#efe0bc', long: 1.45, belt: '#3b2a20', wrap: '#e6d2a6', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  b2: {body: '#5a6a4a', body2: '#efe0bc', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#2a1a12', goatee: '#2a1a12'} as Costume,
  b3: {body: '#a83a3a', body2: '#f1e6cc', stripes: true, long: 1.45, belt: '#2f6fa8', hair: '#2a1a12', goatee: '#2a1a12', mustache: '#2a1a12'} as Costume,
  b5: {body: '#d0782e', body2: '#f6e2b8', long: 1.45, belt: '#5a3418', wrap: '#f2e8d2', beard: '#e2ddd4', mustache: '#e2ddd4', old: true} as Costume,
  saul: {body: '#2f4f8a', body2: '#e8dcc0', long: 1.45, belt: '#c9a24a', wrap: '#f2e8d2', beard: '#2a1a12', mustache: '#2a1a12'} as Costume,
  paul: {body: '#2f4f8a', body2: '#e8dcc0', long: 1.45, belt: '#c9a24a', wrap: '#f2e8d2', beard: '#8a8278', mustache: '#8a8278', old: true} as Costume,
  d1: {body: '#6a8a3a', body2: '#f1e6cc', long: 1.45, belt: '#3b2a20', wrap: '#e6d2a6', beard: '#d8d2c8', mustache: '#d8d2c8', old: true} as Costume,
  d2: {body: '#b8622a', body2: '#f6e2b8', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#2a1a12', goatee: '#2a1a12'} as Costume,
  d3: {body: '#8a3a6a', body2: '#f1e6cc', long: 1.55, belt: '#e2a83a', hood: '#f2d2a6', lashes: true} as Costume,
  w2: {body: '#2f7f6a', body2: '#f1e6cc', long: 1.55, belt: '#c2453f', hood: '#f2d2a6', lashes: true} as Costume,
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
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
  basket?: {y: number; sway?: number}; hbasket?: boolean; flash?: number; list?: number; listEnd?: number;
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
const SKEYS = ['s1', 's2', 's3', 's4', 's5'];
const FIRE = {x: 1.6, z: 3.2};
const HORSES: [number, number, number][] = [[8.6, 2.3, 0], [10.0, 2.6, 0], [11.4, 2.3, 0], [12.9, 2.6, 1], [14.1, 2.3, 1]];
const y0 = (p: {x: number; z: number}) => gH(p.x, p.z);
const SIT = -0.42;
const NSIT = {x: PAL.x - 5.2, z: -1.7};
// Damascus wall: the window in the wall segment at x 49.7, the basket hangs just outside it
const WX = 49.7;
const WB = gH(WX, GATE.z) - 0.12;           // wall base
const WY = WB + 3.45;                       // window centre height
const WFZ = GATE.z + 0.56;                  // outer face of the wall
const BZ = GATE.z + 1.12;                   // basket centre z (outside the wall)
const BG = gH(WX, BZ);                      // ground under the basket
const BTOP = WY - 1.45;                     // basket bottom when it hangs right under the window
const bAt = (k: number) => lerp(BTOP, BG, k);   // basket bottom height, 0 = under the window, 1 = on the ground
// Saul sitting inside the basket (card at the basket centre, the front wall hides his legs)
const inBasket = (by: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({saul: {x: WX, z: BZ, y: by + 0.12, pose: 'sitHold', face: 'worried', seed: 3, look: 0, ...o}});
// the road to Damascus
const RD = {x: -28, z: 22};
// the synagogue = the hall at PAL: Saul on the dais (top y 0.45), crowd on the floor
const DAIS = {x: PAL.x + 0.15, z: -3.0};
const CROWD: [string, number, number][] = [['b1', PAL.x - 1.6, -0.6], ['woman', PAL.x - 0.5, -0.2], ['b2', PAL.x + 0.7, -0.5], ['b3', PAL.x + 1.8, -0.1], ['w2', PAL.x - 2.6, 0.2], ['b5', PAL.x + 2.9, 0.3]];
const crowd = (o: (i: number) => Partial<CastSt> = () => ({})): Record<string, CastSt> => Object.fromEntries(CROWD.map(([k, x, z], i) => [k, {x, z, y: 0, pose: 'stand', face: 'shock', seed: 70 + i, look: (DAIS.x - x) * 0.25, ...o(i)} as CastSt]));
// the disciples' house at night (same hall, other end): the big basket on the floor
const HB = {x: PAL.x - 4.2, z: 0.4};
const disc = (o: (i: number) => Partial<CastSt> = () => ({})): Record<string, CastSt> => {
  const P: [string, number, number][] = [['d1', HB.x - 1.35, HB.z - 0.5], ['d2', HB.x + 1.3, HB.z - 0.6], ['d3', HB.x + 0.1, HB.z - 1.5]];
  return Object.fromEntries(P.map(([k, x, z], i) => [k, {x, z, y: 0, pose: 'hold', face: 'worried', seed: 50 + i, look: (HB.x - x) * 0.4, ...o(i)} as CastSt]));
};
// gate guards (night or day)
const GG: [number, number][] = [[54.4, -8.4], [55.4, -8.0], [56.6, -8.0], [57.6, -8.4]];
const guards = (o: Partial<CastSt> | ((i: number) => Partial<CastSt>) = {}): Record<string, CastSt> => Object.assign({}, ...GG.map(([x, z], i) => {
  const oo = typeof o === 'function' ? o(i) : o; return {[SKEYS[i]]: {x, z, y: gH(x, z), pose: i % 2 ? 'hold' : 'stand', item: 'sword', face: 'angry', seed: 40 + i * 5, look: i < 2 ? 0.3 : -0.3, ...oo}};
}));
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, hy = 1.25, push = 0.35, y00?: number): {pos: V3; look: V3} => {
  const g = y00 ?? y0(p);
  return {pos: kf(t, [[t0, [p.x + dx, g + hy + 0.07, p.z + d]], [t1, [p.x + dx * 0.85, g + hy + 0.07, p.z + d - push]]]), look: [p.x + dx * 0.1, g + hy, p.z]};
};
const HALL = (o: Partial<State>): State => base({loc: 'palace', mood: 'palace', ...o});
const HOUSE = (o: Partial<State>): State => base({loc: 'palace', mood: 'palace', night: 0.85, ...o});
const CITY = (o: Partial<State>): State => base({loc: 'wall', mood: 'night', night: 1, ...o});
const ROAD = (o: Partial<State>): State => base({loc: 'road', mood: 'noon', ...o});
const sway = (t: number) => Math.sin(t * 2.1) * 0.05;

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: He came to Damascus to arrest Christians. He left in a basket. (frame 0: the basket halfway down the night wall)
const HOOK = (t: number, end = false): State => { const k = end ? 0.85 : lerp(0.35, 0.55, k01(t, 0, 2.4));
  return CITY({coc: 3, basket: {y: bAt(k), sway: sway(t)},
    pop: end ? undefined : {text: 'IN A BASKET', sub: 'DAMASCUS', k: 0.3 + t, color: '#ffd84a'},
    cam: {pos: kf(t, [[0, [WX + 1.5, bAt(k) + 1.5, BZ + 5.6]], [2.4, [WX + 1.3, bAt(k) + 1.45, BZ + 5.0]]]), look: [WX + 0.2, bAt(k) + 1.15, BZ], fov: 44, roll: -2},
    cast: inBasket(bAt(k), {face: end ? 'calm' : 'scared', look: 0.2})}); };
sh(0, (t) => HOOK(t));
// ===== 0a. to arrest Christians. (sepia flash-forward of the road: Saul with his arrest letters)
sh(W('0:arrest') - 0.05, (t) => ROAD({coc: 9, sepia: 1, pop: popAt(t, W('0:arrest'), 'TO ARREST CHRISTIANS', '#ff5a4a'),
  cam: {...close(RD, 0.4, 2.7, W('0:arrest'), W('0:He#2'), t, 1.28, 0.3), fov: 42, roll: -3},
  cast: {saul: {x: RD.x, z: RD.z, y: gH(RD.x, RD.z), pose: 'hold2', item: 'scroll', face: 'angry', seed: 3, look: 0.2}}}));
// ===== 0b. He left in a basket. (close: Saul peeking over the rim, rope creaking)
sh(W('0:He#2') - 0.05, (t) => { const by = bAt(lerp(0.55, 0.62, k01(t, W('0:He#2'), W('1:You'))));
  return CITY({coc: 9, basket: {y: by, sway: sway(t)}, pop: popAt(t, W('0:left'), 'HE LEFT', '#ffffff', W('0:basket')) ?? popAt(t, W('0:basket'), 'IN A BASKET', '#ffd84a'),
    cam: {pos: [WX + 0.5, by + 1.3, BZ + 2.8], look: [WX + 0.1, by + 1.1, BZ], fov: 42, roll: 3},
    cast: inBasket(by, {face: 'scared', look: 0.4})}); });

// ===== 1. You see, Saul hated the followers of Jesus. (the road, Saul striding ahead of his men)
const walkK = (t: number, a: number, b: number) => lerp(0, 2.2, k01(t, a, b));
const rodeo = (t: number, f: Partial<CastSt> = {}, men = true): Record<string, CastSt> => {
  const dx = walkK(t, W('1:You'), W('2:Jesus'));
  const sx = RD.x - dx, sz = RD.z;
  const out: Record<string, CastSt> = {saul: {x: sx, z: sz, y: gH(sx, sz), pose: 'hold', item: 'scroll', face: 'angry', motion: 'walk', seed: 3, look: -0.4, ...f}};
  if (men) { out.s1 = {x: sx + 1.5, z: sz - 0.9, y: gH(sx + 1.5, sz - 0.9), pose: 'stand', face: 'calm', motion: f.motion ?? 'walk', seed: 40, look: -0.4}; out.s2 = {x: sx + 2.3, z: sz + 0.4, y: gH(sx + 2.3, sz + 0.4), pose: 'hold', item: 'sword', face: 'calm', motion: f.motion ?? 'walk', seed: 45, look: -0.4}; }
  return out; };
sh(W('1:You'), (t) => ROAD({coc: 3, ref: 'ACTS 9:1', pop: popAt(t, W('1:Saul'), 'SAUL', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:You'), [RD.x + 2.6, gH(RD.x, RD.z) + 1.6, RD.z + 7.0]], [W('1:hated'), [RD.x + 2.0, gH(RD.x, RD.z) + 1.55, RD.z + 6.2]]]), look: [RD.x + 0.4, gH(RD.x, RD.z) + 1.2, RD.z], fov: 44, roll: -2},
  cast: rodeo(t)}));
// ===== 1b. hated the followers of Jesus. (close, angry)
sh(W('1:hated') - 0.05, (t) => { const c = rodeo(t).saul!;
  return ROAD({coc: 10, pop: popAt(t, W('1:followers'), 'FOLLOWERS OF JESUS', '#ff5a4a'),
    cam: {...close({x: c.x, z: c.z}, 0.4, 2.6, W('1:hated'), W('1:He'), t, 1.28, 0.3), fov: 42, roll: 2}, cast: rodeo(t, {}, false)}); });
// ===== 1c. He carried letters to drag them off to prison. (low: the scroll held up, the men behind)
sh(W('1:He') - 0.05, (t) => { const c = rodeo(t).saul!;
  return ROAD({coc: 5, ref: 'ACTS 9:2', pop: popAt(t, W('1:letters'), 'LETTERS', '#ffffff', W('1:prison')) ?? popAt(t, W('1:prison'), 'TO PRISON', '#ff5a4a'),
    cam: {pos: [c.x - 2.4, c.y! + 1.1, c.z + 4.4], look: [c.x + 0.6, c.y! + 1.35, c.z], fov: 44, roll: -3},
    cast: rodeo(t, {pose: 'hold2', face: 'smug'})}); });

// ===== 2. But on the road, a light from heaven (wide road, the light falls)
const LIGHT = (t: number) => k01(t, W('2:light') - 0.1, W('2:light') + 0.35);
const fallen = (t: number, at: number): Record<string, CastSt> => { const c = rodeo(t).saul!; return t > at ? {...rodeo(t, {pose: 'cower', face: 'shock', motion: 'none', item: ''}), s1: {...rodeo(t).s1!, motion: 'none', pose: 'scared', face: 'shock' as Face2}, s2: {...rodeo(t).s2!, motion: 'none', pose: 'scared', face: 'shock' as Face2}} : rodeo(t); };
sh(W('2:But'), (t) => { const c = rodeo(t).saul!;
  return ROAD({coc: 2, ref: 'ACTS 9:3', holy: LIGHT(t) * 1.4, holyAt: [c.x, c.z + 0.9], rays: LIGHT(t), flash: Math.max(0, 1 - Math.abs(t - W('2:light') - 0.15) * 3) * 0.85,
    pop: popAt(t, W('2:light'), 'A LIGHT FROM HEAVEN', '#ffe9a8'),
    cam: {pos: kf(t, [[W('2:But'), [c.x + 3.4, c.y! + 2.2, c.z + 9.0]], [W('2:knocked'), [c.x + 3.0, c.y! + 2.6, c.z + 8.4]]]), look: [c.x + 0.6, c.y! + 1.4, c.z], fov: 46, roll: 2},
    cast: rodeo(t)}); });
// ===== 2b. knocked him down. (shake: Saul on the ground in the light)
sh(W('2:knocked') - 0.05, (t) => { const c = rodeo(t).saul!;
  return ROAD({coc: 8, holy: 1.4, holyAt: [c.x, c.z + 0.9], rays: 1, shake: shakeAt(t, W('2:knocked'), 2.5, 1), pop: popAt(t, W('2:down'), 'KNOCKED DOWN', '#ffffff'),
    cam: {...close({x: c.x, z: c.z}, -0.4, 2.8, W('2:knocked'), W('2:Jesus'), t, 0.95, 0.3), fov: 42, roll: -3}, cast: fallen(t, W('2:knocked'))}); });
// ===== 2c. And Jesus spoke to him. (low under the column of light; no figure for Jesus)
sh(W('2:And') - 0.05, (t) => { const c = rodeo(t).saul!;
  return ROAD({coc: 3, holy: 1.6, holyAt: [c.x, c.z + 0.9], rays: 1.2, ref: 'ACTS 9:4',
    pop: popAt(t, W('2:Jesus'), '"SAUL, SAUL..."', '#ffe9a8', W('2:spoke') + 0.3) ?? popAt(t, W('2:spoke') + 0.3, '"WHY PERSECUTEST THOU ME?"', '#ffe9a8'),
    cam: {pos: kf(t, [[W('2:And'), [c.x + 1.6, c.y! + 0.6, c.z + 4.6]], [W('3:Days'), [c.x + 1.4, c.y! + 0.5, c.z + 4.0]]]), look: [c.x + 0.4, c.y! + 1.5, c.z], fov: 46, roll: 2},
    cast: fallen(t, 0)}); });

// ===== 3. Days later, Saul was in the synagogues, (the hall, Saul preaching from the dais)
const preach = (t: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({saul: {x: DAIS.x, z: DAIS.z, y: 0.45, pose: Math.sin(t * 2) > 0 ? 'point' : 'pointUp', face: 'determined', seed: 3, look: 0.1, talk: talk(t), ...o}});
sh(W('3:Days'), (t) => HALL({coc: 2, ref: 'ACTS 9:20', pop: popAt(t, W('3:Days'), 'DAYS LATER', '#ffffff', W('3:synagogues')) ?? popAt(t, W('3:synagogues'), 'IN THE SYNAGOGUES', '#ffd84a'),
  cam: {pos: kf(t, [[W('3:Days'), [PAL.x + 0.6, 1.9, 4.6]], [W('3:saying'), [PAL.x + 0.5, 1.85, 3.9]]]), look: [PAL.x + 0.1, 1.35, -1.8], fov: 46, roll: -2},
  cast: {...crowd((i) => ({face: 'calm'})), ...preach(t)}}));
// ===== 3b. saying Jesus is the Son of God. (close on Saul preaching)
sh(W('3:saying') - 0.05, (t) => HALL({coc: 10, pop: popAt(t, W('3:Son'), 'THE SON OF GOD', '#ffe9a8'),
  cam: {...close(DAIS, 0.35, 2.6, W('3:saying'), W('4'), t, 1.3, 0.3, 0.45), fov: 42, roll: 2},
  cast: {...preach(t, {pose: t > W('3:Son') ? 'pointUp' : 'point'})}}));

// ===== 4. [crowd] Is not this he that destroyed them which called on this name? (b2 asks, close)
const C2 = {x: CROWD[2][1], z: CROWD[2][2]};
sh(W('4') - 0.05, (t) => HALL({coc: 10, ref: 'ACTS 9:21', pop: popAt(t, W('4:Is'), '"IS NOT THIS HE...', '#ffffff', W('4:destroyed')) ?? popAt(t, W('4:destroyed'), '...THAT DESTROYED THEM?"', '#ff5a4a'),
  cam: {...close(C2, 0.4, 2.6, W('4'), W('4:called'), t, 1.25, 0.3, 0), fov: 42, roll: -2},
  cast: crowd((i) => (i === 2 ? {pose: 'point', face: 'shock', talk: talk(t), look: -0.3} : {face: 'shock'}))}));
// ===== 4b. which called on this name? (wide from behind Saul: the crowd stares, whispers)
sh(W('4:called') - 0.05, (t) => HALL({coc: 3, pop: popAt(t, W('4:name'), 'AMAZED', '#ffd84a'),
  cam: {pos: kf(t, [[W('4:called'), [PAL.x - 0.2, 1.5, 4.4]], [W('5:So'), [PAL.x - 0.2, 1.45, 3.8]]]), look: [PAL.x - 0.4, 1.2, -0.3], fov: 46, roll: 2},
  cast: {...crowd((i) => ({face: i % 2 ? 'shock' : 'worried', pose: i % 3 === 0 ? 'shrug' : 'stand', talk: i === 2 ? talk(t) : 0}))}}));

// ===== 5. So now they wanted him dead. (night at the gate: three plotters with fists, torchlight)
const PLOT: [string, number, number][] = [['b1', 52.6, -6.8], ['b2', 53.7, -6.5], ['b3', 54.8, -6.9]];
sh(W('5:So'), (t) => CITY({coc: 4, ref: 'ACTS 9:23', pop: popAt(t, W('5:dead'), 'WANTED HIM DEAD', '#ff5a4a'),
  cam: {pos: kf(t, [[W('5:So'), [53.8, 1.55, -2.0]], [W('5:They#2'), [53.8, 1.5, -2.6]]]), look: [53.7, 1.2, -7.2], fov: 44, roll: -2},
  cast: Object.fromEntries(PLOT.map(([k, x, z], i) => [k, {x, z, y: gH(x, z), pose: i === 1 ? 'fists' : 'cross', face: 'angry', seed: 70 + i, look: i === 1 ? 0 : (i ? -0.4 : 0.4), talk: i === 1 ? 0.5 + 0.5 * Math.sin(t * 9) : 0} as CastSt]))}));
// ===== 5a. wanted him dead. (close on the plotter)
sh(W('5:dead') - 0.1, (t) => CITY({coc: 10, pop: popAt(t, W('5:dead'), 'DEAD', '#ff5a4a'),
  cam: {...close({x: 53.7, z: -6.5}, 0.35, 2.6, W('5:dead'), W('5:They#2'), t, 1.25, 0.25), fov: 42, roll: 3},
  cast: {b2: {x: 53.7, z: -6.5, y: gH(53.7, -6.5), pose: 'fists', face: 'angry', seed: 71, look: 0, talk: 0.5 + 0.5 * Math.sin(t * 9)}}}));
// ===== 5b. They watched the city gates. (the gate at night with four guards)
sh(W('5:They#2') - 0.05, (t) => CITY({coc: 2, ref: 'ACTS 9:24', pop: popAt(t, W('5:gates'), 'THE CITY GATES', '#ffd84a'),
  cam: {pos: kf(t, [[W('5:They#2'), [56.0, 2.2, -0.6]], [W('5:Day'), [56.0, 2.0, -1.6]]]), look: [56.0, 1.6, -9.0], fov: 46, roll: 2},
  cast: guards()}));
// ===== 5c. Day (same gate in sunlight) and night. (cut back to night, torches)
sh(W('5:Day') - 0.05, (t) => base({loc: 'wall', mood: 'noon', coc: 4, pop: popAt(t, W('5:Day'), 'DAY', '#ffd84a'),
  cam: {pos: [54.6, 1.55, -4.4], look: [55.4, 1.25, -8.4], fov: 44, roll: -3}, cast: guards({face: 'determined'})}));
sh(W('5:night') - 0.05, (t) => CITY({coc: 4, pop: popAt(t, W('5:night'), 'AND NIGHT', '#9ab8ff'),
  cam: {pos: [57.4, 1.55, -4.4], look: [56.6, 1.25, -8.4], fov: 44, roll: 3}, cast: guards({face: 'angry'})}));

// ===== 6. But here's the weird part. (freeze + gray: Saul peeking round the wall at the guarded gate)
const PEEK = {x: 51.6, z: -8.6};
sh(W('6:But'), (t) => ({...CITY({coc: 3, cam: {pos: [50.4, 1.55, -4.4], look: [52.3, 1.25, -8.6], fov: 46, roll: 2},
  cast: {...guards(), saul: {x: PEEK.x, z: PEEK.z, y: gH(PEEK.x, PEEK.z), pose: 'peek', face: 'scared', seed: 3, look: 0.6}}}),
  freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. The man who came to catch Christians (close on Saul)
sh(W('6:The#2') - 0.05, (t) => CITY({coc: 10, pop: popAt(t, W('6:catch'), 'CAME TO CATCH CHRISTIANS', '#ff8a3a'),
  cam: {...close(PEEK, -0.4, 2.6, W('6:The#2'), W('6:trapped'), t, 1.25, 0.3), fov: 42, roll: -2},
  cast: {...guards(), saul: {x: PEEK.x, z: PEEK.z, y: gH(PEEK.x, PEEK.z), pose: 'peek', face: 'worried', seed: 3, look: 0.6}}}));
// ===== 6c. was trapped. (over his shoulder: the guards turn toward him)
sh(W('6:trapped') - 0.05, (t) => CITY({coc: 3, pop: popAt(t, W('6:trapped'), 'TRAPPED', '#ff5a4a'), shake: shakeAt(t, W('6:trapped'), 3, 0.5),
  cam: {pos: kf(t, [[W('6:trapped'), [52.8, 1.6, -3.6]], [W('6:And'), [53.4, 1.55, -4.6]]]), look: [56.0, 1.3, -8.4], fov: 42, roll: 3},
  cast: guards({look: -0.6, face: 'angry'})}));
// ===== 6d. And the only ones who could get him out (the dark house: three disciples whisper round a lamp)
sh(W('6:And') - 0.05, (t) => HOUSE({coc: 4, pop: popAt(t, W('6:only'), 'THE ONLY WAY OUT?', '#ffffff', W('6:Christians#2')) ?? popAt(t, W('6:Christians#2'), 'THE CHRISTIANS', '#7fe07f'),
  cam: {pos: kf(t, [[W('6:And'), [HB.x + 0.2, 1.6, HB.z + 5.6]], [W('7:One'), [HB.x + 0.1, 1.55, HB.z + 4.8]]]), look: [HB.x, 1.15, HB.z - 0.8], fov: 44, roll: -2},
  cast: {...disc((i) => ({pose: i === 1 ? 'point' : 'hush', face: t > W('6:Christians#2') ? 'determined' : 'worried', talk: i === 1 ? 0.4 * Math.abs(Math.sin(t * 8)) : 0})), saul: {x: HB.x + 0.1, z: HB.z + 0.9, y: 0, pose: 'stand', face: 'worried', seed: 3, look: 0}}}));

// ===== 6e. were the Christians. (close: the old disciple nods, determined)
sh(W('6:Christians#2') - 0.1, (t) => HOUSE({coc: 10, pop: popAt(t, W('6:Christians#2'), 'THE CHRISTIANS', '#7fe07f'),
  cam: {...close({x: HB.x - 1.35, z: HB.z - 0.5}, 0.4, 2.6, W('6:Christians#2'), W('7:One'), t, 1.25, 0.25, 0), fov: 42, roll: -2},
  cast: disc((i) => ({pose: i === 0 ? 'fists' : 'hold', face: 'determined'}))}));
// ===== 7. One night, they put him in a big basket. (the basket on the floor, Saul climbing in)
sh(W('7:One'), (t) => { const inK = k01(t, W('7:basket') - 0.4, W('7:basket') + 0.3);
  return HOUSE({coc: 3, ref: 'ACTS 9:25', hbasket: true, pop: popAt(t, W('7:One'), 'ONE NIGHT', '#9ab8ff', W('7:big')) ?? popAt(t, W('7:big'), 'A BIG BASKET', '#ffd84a'),
    cam: {pos: kf(t, [[W('7:One'), [HB.x + 0.3, 1.8, HB.z + 4.6]], [W('7:let'), [HB.x + 0.2, 1.65, HB.z + 3.8]]]), look: [HB.x, 0.95, HB.z], fov: 44, roll: 2},
    cast: {...disc((i) => ({pose: i === 2 ? 'reach' : 'hold', face: 'determined'})), saul: {x: HB.x, z: HB.z, y: lerp(0, -0.2, inK), pose: inK > 0.5 ? 'sitHold' : 'stand', face: 'worried', seed: 3, look: 0.2}}}); });
// ===== 7b. And let him down through a window in the city wall. (outside: the basket comes down from the lit window)
sh(W('7:let') - 0.05, (t) => { const k = lerp(0, 0.45, k01(t, W('7:let'), W('8:Years'))); const by = bAt(k);
  return CITY({coc: 2, ref: '2 COR 11:33', basket: {y: by, sway: sway(t)}, pop: popAt(t, W('7:down'), 'DOWN THE WALL', '#ffd84a', W('7:window')) ?? popAt(t, W('7:window'), 'THROUGH A WINDOW', '#ffe9a8'),
    cam: {pos: kf(t, [[W('7:let'), [WX - 1.6, WY - 0.2, BZ + 6.4]], [W('7:window'), [WX - 1.8, WY - 0.6, BZ + 5.8]]]), look: [WX, by + 1.2, BZ - 0.2], fov: 46, roll: -2},
    cast: {...inBasket(by, {face: 'scared', look: 0.3}), ...guards({face: 'calm', look: 0.4})}}); });

// ===== 7c. through a window in the city wall. (close on Saul in the basket, the lit window above)
sh(W('7:window') - 0.05, (t) => { const k = lerp(0.3, 0.45, k01(t, W('7:window'), W('8:Years'))); const by = bAt(k);
  return CITY({coc: 6, basket: {y: by, sway: sway(t)}, cam: {pos: [WX + 1.3, by + 1.6, BZ + 3.4], look: [WX + 0.1, by + 1.55, BZ - 0.3], fov: 44, roll: 3},
    cast: inBasket(by, {face: 'scared', look: 0.5})}); });
// ===== 8. Years later, Saul, now called Paul, (night: older Paul writing at a table in the hall)
const WRITE = {x: PAL.x - 4.0, z: -1.0};
sh(W('8:Years'), (t) => HOUSE({coc: 4, ref: '2 COR 11', pop: popAt(t, W('8:Years'), 'YEARS LATER', '#ffffff', W('8:Paul')) ?? popAt(t, W('8:Paul'), 'NOW CALLED PAUL', '#ffd84a'),
  cam: {pos: kf(t, [[W('8:Years'), [WRITE.x + 0.4, 1.4, WRITE.z + 4.2]], [W('8:listed'), [WRITE.x + 0.35, 1.35, WRITE.z + 3.4]]]), look: [WRITE.x, 0.85, WRITE.z], fov: 44, roll: -2},
  cast: {paul: {x: WRITE.x, z: WRITE.z, y: SIT, pose: 'sitHold', item: 'scroll', face: 'calm', seed: 4, look: 0.2}}}));
// ===== 8b. listed everything he suffered. Beatings. Shipwrecks. Prison. (the list on parchment)
sh(W('8:listed') - 0.05, (t) => HOUSE({coc: 14, list: k01(t, W('8:listed'), W('8:Prison') + 0.4) * 7, ref: '2 CORINTHIANS 11:23-33',
  cam: {pos: [WRITE.x + 0.4, 1.3, WRITE.z + 3.0], look: [WRITE.x, 0.85, WRITE.z], fov: 44, roll: 0},
  cast: {paul: {x: WRITE.x, z: WRITE.z, y: SIT, pose: 'sitHold', item: 'scroll', face: 'sad', seed: 4, look: 0.2}}}));
// ===== 9. And right at the end of the list? The basket. (the last line gets circled)
sh(W('9:And'), (t) => HOUSE({coc: 14, list: 7 + k01(t, W('9:basket') - 0.1, W('9:basket') + 0.5), listEnd: 1, ref: '2 CORINTHIANS 11:33',
  cam: {pos: [WRITE.x + 0.4, 1.3, WRITE.z + 2.8], look: [WRITE.x, 0.85, WRITE.z], fov: 44, roll: 0},
  cast: {paul: {x: WRITE.x, z: WRITE.z, y: SIT, pose: 'sitHold', item: 'scroll', face: 'giggle', seed: 4, look: 0.2}}}));

// ===== 10. callback: He came to Damascus to arrest Christians. (hook framing, basket lower)
sh(W('10:He'), (t) => ({...HOOK(t - W('10:He') + 0.3, true), pop: popAt(t, W('10:arrest'), 'CAME TO ARREST', '#ff5a4a')}));
// ===== 10b. And the Christians carried him out. (wide: the disciples lean out over the wall, the basket touches down)
sh(W('10:And') - 0.05, (t) => { const k = lerp(0.85, 1, k01(t, W('10:And'), W('10:out'))); const by = bAt(k);
  const top = WB + 4.2;
  return CITY({coc: 2, basket: {y: by, sway: sway(t) * (1 - k)}, pop: popAt(t, W('10:Christians#2'), 'THE CHRISTIANS', '#7fe07f'),
    cam: {pos: [WX + 1.2, BG + 1.8, BZ + 8.6], look: [WX + 0.3, BG + 2.6, BZ - 0.6], fov: 46, roll: 2},
    cast: {...inBasket(by, {face: 'calm', look: 0.3}), d1: {x: WX - 0.75, z: GATE.z + 0.1, y: top, pose: 'wave', face: 'grin', seed: 50, look: 0.3}, d2: {x: WX + 0.6, z: GATE.z + 0.1, y: top, pose: 'hold', face: 'determined', seed: 51, look: -0.2}}}); });
// ===== 10c. In a basket. (crane up: Saul out of the basket, walking off into the night; the basket left at the wall)
sh(W('10:In') - 0.1, (t) => { const k = sstep(k01(t, W('10:In') - 0.1, END)); const top = WB + 4.2;
  const sx = lerp(WX + 1.2, WX + 3.4, k);
  return CITY({coc: k > 0.5 ? 0 : 3, basket: {y: BG}, pop: popAt(t, W('10:In'), 'IN A BASKET', '#ffd84a'),
    cam: {pos: lerp3([WX + 1.4, BG + 1.6, BZ + 6.0], [WX + 2.2, BG + 5.0, BZ + 11.0], k), look: lerp3([WX + 0.8, BG + 1.4, BZ], [WX + 1.6, BG + 2.6, BZ - 0.5], k), fov: 46, roll: 0},
    cast: {saul: {x: sx, z: BZ + 0.6, y: gH(sx, BZ + 0.6), pose: 'wave', face: 'grin', motion: 'walk', seed: 3, look: 0.5}, d1: {x: WX - 0.75, z: GATE.z + 0.1, y: top, pose: 'wave', face: 'grin', seed: 50, look: 0.3}, d2: {x: WX + 0.6, z: GATE.z + 0.1, y: top, pose: 'wave', face: 'grin', seed: 51, look: -0.2}}}); });


const after = (t: number, at: number) => t >= at;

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
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const EscEp: React.FC = () => {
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
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.popY ?? 330} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
