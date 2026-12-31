// Episode 77-dagon (STB 10 AM): Dagon falls on his face before the ark; the ark sent home by two cows (1 Samuel 4:10-11, 5:1-12, 6:1-13), ~55 s, Formula v3.
// Engine = Josiah.tsx (Grass/Esther engine). Sets: locations14 temple court at x -150 (sanctuary veil/gold hidden, Philistine banners)
// = the house of Dagon in Ashdod, with NEW 3D Dagon statue (falls face down via st.fall, `broken` = head + both palms on the threshold),
// NEW ark of God (gold chest, mercy-seat cherubs, carrying poles), NEW shrine doorway (pillars + lintel + threshold sill);
// locations9 street = Ashdod / Ekron; NEW field at x +150 = the road to Beth-shemesh: grass, dirt road, wheat, hills, calf pen,
// NEW new cart + two milch cows (makeCow, walk cycle, lowing head bob) + 2 calves. NEW MapCard overlay ASHDOD -> GATH -> EKRON.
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
import timing from '../../public/episodes/77-dagon/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/77-dagon/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const DG_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
void A;
const WL: {start: number; end: number; w: string}[][] = [];
for (const w of TM.words) { (WL[w.line] = WL[w.line] ?? []).push(w); }
const T = (l: number, i = 0) => WL[l][i].start;
const MOUTH: number[] = (TM as any).mouth ?? [];
const talk = (t: number) => MOUTH[Math.round(t * 30)] ?? 0;
const shakeAt = (t: number, at: number, k = 2.5, a = 1) => (t >= at ? Math.max(0, 1 - (t - at) * k) * a : 0);
const popAt = (t: number, at: number, text: string, color?: string, until = 99, sub?: string) => (t >= at && t < until ? {text, k: k01(t, at, at + 0.6), color, sub} : undefined);
const END = DG_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  p0: {body: '#2f7f8a', body2: '#f1e2c0', long: 1.45, sash: '#e8b03a', cap: '#e8b03a', beard: '#2a1a12', mustache: '#2a1a12'},        // priests of Dagon
  p1: {body: '#2f7f8a', body2: '#f1e2c0', long: 1.45, sash: '#d8321e', cap: '#e8b03a', beard: '#d8d4cc', mustache: '#d8d4cc', old: true},
  p2: {body: '#3f6fb0', body2: '#f1e2c0', long: 1.4, sash: '#e8b03a', cap: '#3f6fb0', mustache: '#2c1a17'},
  s0: {body: '#b8262f', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a050', plume: '#f2e8d0', mustache: '#3b2a20'},          // Philistine soldiers, feathered helms
  s1: {body: '#b8262f', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a050', plume: '#f2e8d0', beard: '#2c1a17'},
  s2: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a050', plume: '#f2e8d0'},
  i0: {body: '#c27a3f', body2: '#f1e2c0', long: 1.1, belt: '#5a4028', bandana: '#2f6fd0', beard: '#3b2a20'},                          // Israelites
  i1: {body: '#6a8a3a', body2: '#f1e2c0', long: 1.1, stripes: true, belt: '#5a4028', bandana: '#e0b13a', mustache: '#2c1a17'},
  l0: {body: '#6a2a9a', body2: '#f3e3c3', long: 1.5, cape: '#2f7f8a', sash: '#e8b03a', hair: '#2a1a12', beard: '#2a1a12', crown: '#f2c23a'}, // lords of the Philistines
  l1: {body: '#b8262f', body2: '#f3e3c3', long: 1.5, cape: '#e8b03a', hair: '#2a1a12', beard: '#5a3b26', crown: '#f2c23a'},
  l2: {body: '#2f5fb0', body2: '#f3e3c3', long: 1.5, cape: '#b8262f', sash: '#e8b03a', beard: '#d8d4cc', crown: '#f2c23a', old: true},
  c0: {body: '#e0a43a', body2: '#f1e2c0', long: 1.3, hood: '#f0e2c0', lashes: true},                                                     // townspeople
  c1: {body: '#4a6fa5', body2: '#f1e2c0', long: 1.3, cap: '#4a6fa5', beard: '#e6e2da', old: true},
  c2: {body: '#c0566a', body2: '#f1e2c0', long: 1.4, hood: '#f0e2c0', lashes: true},
  c3: {body: '#3f8f5a', body2: '#f1e2c0', long: 1.2, stripes: true, hair: '#2a1a12', beard: '#2a1a12'},
  c4: {body: '#d86a3a', body2: '#f1e2c0', long: 1.2, bandana: '#3f8f8a', mustache: '#2c1a17'},
  c5: {body: '#a8443a', body2: '#f1e2c0', long: 1.3, cap: '#e0b13a', beard: '#3b2a20'},
  r0: {body: '#e8c06a', body2: '#f1e2c0', long: 1.1, belt: '#5a4028', bandana: '#d8321e', beard: '#5a3b26'},                          // Beth-shemesh reapers
  r1: {body: '#7a9a4a', body2: '#f1e2c0', long: 1.2, hood: '#e8d4b0', lashes: true},
  r2: {body: '#c27a3f', body2: '#f1e2c0', long: 1.1, stripes: true, hair: '#2a1a12', scale: 0.72},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type ArkSt = {x: number; z: number; y?: number; ry?: number};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string;
  sparkle?: {at: V3; k: number; s?: number};
  dagon?: boolean; fall?: number; broken?: boolean; ark?: ArkSt; stand?: boolean;
  cart?: {x: number; walk?: boolean; moo?: number}; calves?: number;
  map?: number; lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, dagon: true, fall: 0, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space)
const TC = {x: -150, z: 0};
const DG = {x: TC.x - 0.9, z: -4.3};                  // Dagon's pedestal
const AK = {x: TC.x + 1.0, z: -4.2};                  // the ark on its stand beside him (stand top y 0.4)
const SILL = {x: TC.x - 0.15, z: -1.75};              // the threshold of the shrine doorway
const HEADP = {x: TC.x - 0.05, z: -1.8};              // where the head lands
const FD = {x: 150, z: 0};                            // the field / road to Beth-shemesh (road along +x at z 0)
const PEN = {x: FD.x - 6.5, z: -3.6};                 // the calves' pen
const CART0 = FD.x - 3.2;                             // cart start (cows' noses toward +x)
const REAP = {x: FD.x + 34, z: -3.2};                 // the reapers in the wheat at Beth-shemesh
const AS = {x: 0, z: 2.2};                            // Ashdod / Ekron street, middle
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
// two soldiers carrying the ark on its poles (ark centre at x, z; poles along x)
const CARRY = (x: number, z: number, o: Partial<CastSt> = {}, walk = false) => ({
  ...who('s0', x - 1.12, z + 0.05, {pose: 'hold', face: 'grin', look: 0.4, motion: walk ? 'walk' : 'none', ...o}),
  ...who('s1', x + 1.12, z + 0.05, {pose: 'hold', face: 'grin', look: -0.4, motion: walk ? 'walk' : 'none', ...o})});
const ARKC = (x: number, z: number, t: number, walk = false): ArkSt => ({x, z, y: 0.78 + (walk ? Math.abs(Math.sin(t * 5.6)) * 0.04 : 0)});
const ARKS: ArkSt = {x: AK.x, z: AK.z, y: 0.4};       // resting on the stand beside Dagon
const PRIESTS = (o: Partial<CastSt> = {}) => ({
  ...who('p0', TC.x - 1.0, -0.75, {face: 'shock', look: 0.3, ...o}), ...who('p1', TC.x + 0.95, -0.6, {face: 'scared', look: -0.4, ...o})});
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const CARTX = (t: number) => (t < T(11, 0) ? CART0 : CART0 + (t - T(11, 0)) * 1.25);
const ON_CART = (cx: number): ArkSt => ({x: cx, z: FD.z, y: 0.86});
const COWX = 2.55;                                    // cows' centre ahead of the cart bed centre

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based; T(line, wordIndex))
// =========================================================================================
// ===== 0. The Philistines stole God's box. (soldiers carry the gold ark into Dagon's house, the statue looming behind)
const HOOK = (t: number, end = false): State => {
  const a = end ? T(12, 0) : 0, b = end ? T(12, 5) : T(0, 5);
  const x = lerp(TC.x + 0.6, TC.x + 0.25, k01(t, a, b));
  return base({coc: 6, ref: end ? undefined : '1 SAMUEL 5:2',
    pop: end ? popAt(t, T(12, 2), "STOLE GOD'S BOX", '#ffd84a') : {sub: 'THEY STOLE', text: "GOD'S BOX", k: 0.3 + t, color: '#ffd84a'},
    sparkle: {at: [x, 1.25, -1.2], k: k01(t, a + 0.2, b), s: 0.6},
    cam: {pos: kf(t, [[a, [TC.x + 0.55, 1.45, 3.3]], [b, [TC.x + 0.4, 1.4, 2.6]]]), look: [TC.x + 0.15, 1.2, -1.6], fov: 46, roll: end ? 0 : -3},
    ark: ARKC(x, -1.2, t, true), cast: {...CARRY(x, -1.2, {}, true)}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. Then their god fell on his face. (low angle on the statue: it topples forward, punch + shake)
const FALLSHOT = (t: number, a: number, f0: number, end = false): State => base({coc: 3, fall: sstep(k01(t, f0, f0 + 0.6)), shake: shakeAt(t, f0 + 0.55, 2.5, 0.9),
  pop: popAt(t, f0 + 0.5, 'FACE DOWN!', '#ff6a5a'), ark: ARKS,
  cam: {pos: kf(t, [[a, [DG.x + 1.6, 0.7, DG.z + 5.6]], [a + 1.6, [DG.x + 1.3, 0.75, DG.z + 5.0]]]), look: [DG.x + 0.7, 1.25, DG.z + 0.8], fov: 50, roll: end ? -3 : 4}});
sh(T(0, 5), (t) => FALLSHOT(t, T(0, 5), T(0, 8)));

// ===== 1. You see, Israel lost a battle, (field: Israelites run off, Philistines cheer)
sh(T(1, 0), (t) => base({loc: 'field', coc: 3, ref: '1 SAMUEL 4:10', pop: popAt(t, T(1, 3), 'ISRAEL LOST', '#ff6a5a'),
  cam: {pos: kf(t, [[T(1, 0), [FD.x + 12, 2.2, 7.5]], [T(1, 8), [FD.x + 10.5, 2.0, 6.2]]]), look: [FD.x + 10.5, 1.1, 0], fov: 48},
  cast: {...who('i0', FD.x + 10.0 - (t - T(1, 0)) * 0.7, 0.7, {motion: 'walk', pose: 'scared', face: 'scared', look: -0.6}), ...who('i1', FD.x + 10.9 - (t - T(1, 0)) * 0.75, -0.3, {motion: 'walk', pose: 'scared', face: 'shock', look: -0.6}),
    ...who('s2', FD.x + 11.7, -1.1, {pose: 'cheer', face: 'laugh', look: -0.3})}}));
// ===== 1b. and the enemy took the ark of God. (two soldiers march the ark down the road)
sh(T(1, 8), (t) => {
  const x = FD.x + 6 + (t - T(1, 8)) * 1.1;
  return base({loc: 'field', coc: 7, pop: popAt(t, T(1, 11), 'THE ARK OF GOD', '#ffd84a'),
    cam: {pos: kf(t, [[T(1, 8), [x - 1.4, 1.5, 4.8]], [T(1, 14), [x - 0.6, 1.45, 4.0]]]), look: [x, 1.1, 0], fov: 46, roll: 2},
    ark: ARKC(x, 0, t, true), cast: {...CARRY(x, 0, {}, true), ...who('s2', x - 2.4, 0.5, {motion: 'walk', item: 'spear', face: 'grin', look: 0.4})}});
});
// ===== 1c. Israel's holiest thing. (close on the gold chest, cherubs, sparkle)
sh(T(1, 14), (t) => {
  const x = FD.x + 6 + (t - T(1, 8)) * 1.1;
  return base({loc: 'field', coc: 12, pop: popAt(t, T(1, 15), 'HOLIEST THING', '#ffd84a'), rays: 0.35,
    sparkle: {at: [x, 1.55, 0.3], k: k01(t, T(1, 14), T(2, 0)), s: 0.7},
    cam: {pos: kf(t, [[T(1, 14), [x + 0.3, 1.75, 3.4]], [T(2, 0), [x + 0.2, 1.7, 3.0]]]), look: [x, 1.25, 0], fov: 40, roll: -3},
    ark: ARKC(x, 0, t, true), cast: {...CARRY(x, 0, {}, true)}});
});

// ===== 2. They put it in the temple of their god, Dagon. (high wide on the shrine: statue, banners, priests)
sh(T(2, 0), (t) => base({coc: 0, ref: '1 SAMUEL 5:2', pop: popAt(t, T(2, 5), 'ASHDOD', '#ffffff', T(2, 9)) ?? popAt(t, T(2, 9), 'DAGON', '#5ad8d0'),
  cam: {pos: kf(t, [[T(2, 0), [TC.x + 0.6, 6.0, 9.5]], [T(2, 10), [TC.x + 0.3, 4.2, 7.0]]]), look: [TC.x - 0.3, 1.8, -3.6], fov: 48},
  ark: ARKC(TC.x + 0.5 + (1 - k01(t, T(2, 0), T(2, 9))) * 1.8, -1.3, t, true),
  cast: {...CARRY(TC.x + 0.5 + (1 - k01(t, T(2, 0), T(2, 9))) * 1.8, -1.3, {}, t < T(2, 9)), ...who('p0', TC.x - 2.0, -1.0, {pose: 'welcome', face: 'grin', look: 0.4})}}));
// ===== 2b. Next to his statue. (two-shot: the ark on its stand beside the statue; priest points, smug)
sh(T(2, 10), (t) => base({coc: 5, pop: popAt(t, T(2, 13), 'NEXT TO DAGON', '#ffd84a'), ark: ARKS,
  cam: {pos: kf(t, [[T(2, 10), [TC.x + 0.2, 1.9, 2.4]], [T(3, 0), [TC.x + 0.1, 1.85, 1.6]]]), look: [TC.x + 0.05, 1.45, -4.2], fov: 46, roll: 2},
  cast: {...who('p0', TC.x - 1.6, -1.6, {pose: 'point', face: 'smug', look: 0.5})}}));

// ===== 3. Next morning, (dawn: a priest walks in through the doorway)
sh(T(3, 0), (t) => base({mood: 'dawn', coc: 6, fall: 1, ark: ARKS, pop: popAt(t, T(3, 0), 'NEXT MORNING', '#ffffff'), ref: '1 SAMUEL 5:3',
  cam: {pos: kf(t, [[T(3, 0), [TC.x - 1.2, 1.55, 2.4]], [T(3, 4), [TC.x - 1.3, 1.5, 1.9]]]), look: [TC.x - 1.5, 1.25, -0.5], fov: 44},
  cast: {...who('p0', TC.x - 1.5, lerp(1.0, -0.6, k01(t, T(3, 0), T(3, 2))), {motion: t < T(3, 2) ? 'walk' : 'none', face: t < T(3, 2) ? 'calm' : 'shock', pose: t < T(3, 2) ? 'stand' : 'scared', look: 0.5})}}));
// ===== 3b. Dagon is face down. (low over the floor: the statue lying face down)
sh(T(3, 4), (t) => base({mood: 'dawn', coc: 8, fall: 1, ark: ARKS, pop: popAt(t, T(3, 4), 'FACE DOWN', '#ff6a5a'),
  cam: {pos: kf(t, [[T(3, 4), [TC.x + 2.0, 1.3, 1.4]], [T(3, 6), [TC.x + 1.8, 1.2, 0.9]]]), look: [TC.x - 0.4, 0.45, -2.9], fov: 46, roll: -4}}));
// ===== 3c. In front of the box. (wide: statue on the floor before the ark, two priests gaping)
sh(T(3, 6), (t) => base({mood: 'dawn', coc: 2, fall: 1, ark: ARKS, pop: popAt(t, T(3, 7), 'BEFORE THE BOX', '#ffd84a'),
  sparkle: {at: [AK.x, 1.35, AK.z + 0.3], k: k01(t, T(3, 9), T(4, 0)), s: 0.5},
  cam: {pos: kf(t, [[T(3, 6), [TC.x + 0.2, 2.6, 4.6]], [T(4, 0), [TC.x + 0.1, 2.4, 3.9]]]), look: [TC.x + 0.05, 0.9, -2.8], fov: 50},
  cast: {...PRIESTS()}}));
// ===== 4. So they stand him back up. (the priests heave the statue upright)
sh(T(4, 0), (t) => base({mood: 'dawn', coc: 4, fall: 1 - sstep(k01(t, T(4, 2), T(4, 5) + 0.3)), ark: ARKS, pop: popAt(t, T(4, 4), 'BACK UP', '#ffffff'),
  cam: {pos: kf(t, [[T(4, 0), [TC.x - 0.4, 1.8, 3.6]], [T(5, 0), [TC.x - 0.5, 2.0, 3.0]]]), look: [TC.x - 0.6, 1.25, -2.6], fov: 50, roll: 3},
  cast: {...who('p0', TC.x - 1.75, -1.6, {pose: 'reachUp', face: 'determined', look: 0.5, motion: 'shake'}), ...who('p2', TC.x + 0.55, -1.35, {pose: 'reach', face: 'determined', look: -0.6, motion: 'shake'})}}));

// ===== 5. The next morning, he's down again. (dawn, same doorway angle: down again; priest shocked)
sh(T(5, 0), (t) => base({mood: 'dawn', coc: 3, fall: 1, broken: true, ark: ARKS, pop: popAt(t, T(5, 4), 'DOWN AGAIN!', '#ff6a5a'), shake: shakeAt(t, T(5, 4), 3, 0.5),
  cam: {pos: kf(t, [[T(5, 0), [TC.x + 0.4, 2.3, 3.9]], [T(5, 6), [TC.x + 0.3, 2.1, 3.2]]]), look: [TC.x - 0.2, 0.95, -2.6], fov: 50, roll: -2},
  cast: {...PRIESTS({face: 'shock'})}}));
// ===== 5b. His head and both hands, (close on the threshold: the head + the two palms lying on the sill)
sh(T(5, 6), (t) => base({mood: 'dawn', coc: 10, fall: 1, broken: true, ark: ARKS, ref: '1 SAMUEL 5:4', pop: popAt(t, T(5, 7), 'HIS HEAD', '#ffffff', T(5, 9)) ?? popAt(t, T(5, 9), 'BOTH HANDS', '#ffffff'),
  cam: {pos: kf(t, [[T(5, 6), [HEADP.x + 0.6, 1.15, HEADP.z + 1.9]], [T(5, 11), [HEADP.x + 0.45, 1.05, HEADP.z + 1.55]]]), look: [HEADP.x + 0.1, 0.25, HEADP.z], fov: 42, roll: 3}}));
// ===== 5c. broken off. (the stump: headless, handless statue on the floor)
sh(T(5, 11), (t) => base({mood: 'dawn', coc: 9, fall: 1, broken: true, ark: ARKS, pop: popAt(t, T(5, 11), 'BROKEN OFF', '#ff6a5a'), shake: shakeAt(t, T(5, 11), 3, 0.4),
  cam: {pos: kf(t, [[T(5, 11), [DG.x - 0.2, 3.4, DG.z + 4.6]], [T(5, 13), [DG.x - 0.1, 3.1, DG.z + 4.1]]]), look: [DG.x + 0.5, 0.3, DG.z + 1.2], fov: 46, roll: -3}}));
// ===== 5d. On the doorway. (low wide down the threshold between the pillars)
sh(T(5, 13), (t) => base({mood: 'dawn', coc: 3, fall: 1, broken: true, ark: ARKS, pop: popAt(t, T(5, 15), 'ON THE DOORWAY', '#ffd84a'),
  cam: {pos: kf(t, [[T(5, 13), [SILL.x + 0.3, 0.8, SILL.z + 4.4]], [T(6, 0), [SILL.x + 0.2, 0.9, SILL.z + 3.7]]]), look: [SILL.x, 0.9, SILL.z - 1.0], fov: 50}}));
// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(T(6, 0), (t) => ({...base({mood: 'dawn', coc: 3, fall: 1, broken: true, ark: ARKS, cam: {pos: [SILL.x + 0.2, 0.9, SILL.z + 3.7], look: [SILL.x, 0.9, SILL.z - 1.0], fov: 50}}), freeze: T(6, 0) - 0.05, gray: 1, question: k01(t, T(6, 3), T(6, 3) + 0.6)}));
// ===== 6b. After that, Dagon's own priests (a priest walks toward the doorway... and HOPS over the threshold)
const HOP = (t: number, a: number, b: number, k: string, dx: number, z1 = 0.6) => {
  const z = lerp(-3.4, z1, k01(t, a, b));
  const h = Math.sin(Math.PI * k01(z, SILL.z - 0.55, SILL.z + 0.55));
  return who(k, SILL.x + dx, z, {y: h * 0.5, motion: h > 0.01 ? 'none' : 'walk', pose: h > 0.01 ? 'armsUp' : 'stand', face: h > 0.01 ? 'scared' : 'worried', look: 0.1});
};
sh(T(6, 5), (t) => base({coc: 4, dagon: false, ark: ARKS, ref: '1 SAMUEL 5:5', pop: popAt(t, T(6, 7), "DAGON'S PRIESTS", '#5ad8d0'),
  cam: {pos: kf(t, [[T(6, 5), [SILL.x + 2.4, 1.5, SILL.z + 3.6]], [T(6, 10), [SILL.x + 2.0, 1.45, SILL.z + 3.0]]]), look: [SILL.x + 0.2, 0.95, SILL.z], fov: 46},
  cast: {...HOP(t, T(6, 5), T(6, 10) + 0.6, 'p0', -0.4)}}));
// ===== 6c. wouldn't even step on that doorway. (low close on the sill: the next priest leaps it; red X pop)
sh(T(6, 10), (t) => base({coc: 6, dagon: false, ark: ARKS, pop: (() => { const q = popAt(t, T(6, 12), "DON'T STEP!", '#ff6a5a'); return q ? {...q, y: 150} : undefined; })(),
  cam: {pos: kf(t, [[T(6, 10), [SILL.x - 2.3, 1.05, SILL.z + 3.6]], [T(7, 0), [SILL.x - 2.1, 1.05, SILL.z + 3.2]]]), look: [SILL.x + 0.1, 0.85, SILL.z], fov: 48, roll: 3},
  cast: {...HOP(t, T(6, 10) - 0.5, T(7, 0) - 0.4, 'p1', -0.1, -1.25)}}));

// ===== 7. Then a plague hits the city. (Ashdod street: people sick, holding their bellies)
const SICK = (o: Partial<CastSt> = {}) => ({
  ...who('c0', AS.x - 1.35, AS.z - 0.3, {pose: 'hurt', face: 'sad', look: 0.3, ...o}), ...who('c1', AS.x - 0.45, AS.z + 0.5, {pose: 'cower', face: 'worried', look: 0.2, ...o}),
  ...who('c3', AS.x + 0.45, AS.z - 0.4, {pose: 'hurt', face: 'sad', look: -0.2, ...o}), ...who('c4', AS.x + 1.35, AS.z + 0.3, {pose: 'limp', face: 'worried', look: -0.4, motion: 'walk', ...o})});
sh(T(7, 0), (t) => base({loc: 'street', coc: 3, ref: '1 SAMUEL 5:6', pop: popAt(t, T(7, 2), 'A PLAGUE', '#9ad84a'),
  cam: {pos: kf(t, [[T(7, 0), [AS.x + 0.4, 2.4, AS.z + 7.6]], [T(7, 6), [AS.x + 0.2, 2.0, AS.z + 6.2]]]), look: [AS.x, 1.2, AS.z], fov: 48},
  cast: {...SICK()}}));
// ===== 7b. So they send the box to Gath. Then Ekron. (map card: the ark icon travels the dotted line)
sh(T(7, 6), (t) => base({loc: 'street', coc: 16, map: k01(t, T(7, 6), T(7, 14) + 0.5), ref: '1 SAMUEL 5:8',
  cam: {pos: [AS.x + 0.3, 1.8, AS.z + 6.0 - (t - T(7, 6)) * 0.15], look: [AS.x, 1.3, AS.z], fov: 46},
  cast: {...SICK()}}));

// ===== 8. [crowd] They have brought the ark of the God of Israel to us, (Ekron, dusk: the ark carried in, the crowd yells)
const MOB = (t: number, o: Partial<CastSt> = {}) => ({
  ...who('c2', AS.x - 1.6, AS.z + 0.6, {pose: 'point', face: 'yell', talk: talk(t), look: 0.5, ...o}), ...who('c5', AS.x - 0.6, AS.z + 1.2, {pose: 'fists', face: 'angry', talk: talk(t), look: 0.4, ...o}),
  ...who('c0', AS.x - 2.5, AS.z + 1.5, {pose: 'scared', face: 'scared', talk: talk(t), look: 0.3, ...o}), ...who('c3', AS.x - 0.2, AS.z + 0.2, {pose: 'point', face: 'yell', talk: talk(t), look: 0.5, ...o})});
sh(T(8, 0), (t) => base({loc: 'street', mood: 'dusk', coc: 3, ref: '1 SAMUEL 5:10', pop: popAt(t, T(8, 0), 'EKRON', '#ffffff', T(8, 9)),
  cam: {pos: kf(t, [[T(8, 0), [AS.x + 0.6, 1.9, AS.z + 6.8]], [T(8, 10), [AS.x + 0.5, 1.8, AS.z + 5.6]]]), look: [AS.x + 0.6, 1.2, AS.z], fov: 48},
  ark: ARKC(AS.x + 2.2, AS.z - 0.6, t), cast: {...MOB(t), ...CARRY(AS.x + 2.2, AS.z - 0.6, {face: 'worried'})}}));
// ===== 8b. to slay us! (punch close: a screaming woman, shake)
sh(T(8, 10), (t) => base({loc: 'street', mood: 'dusk', coc: 11, pop: popAt(t, T(8, 13), 'TO SLAY US!', '#ff6a5a'), shake: shakeAt(t, T(8, 13), 2.5, 0.7),
  cam: CLOSE(t, T(8, 10), T(9, 0), {x: AS.x - 1.6, z: AS.z + 0.6}, {dx: 0.4, d0: 2.7, d1: 2.3, roll: -4}),
  cast: {...MOB(t)}}));

// ===== 9. Seven months later, they set up a test. (the lords of the Philistines around the ark, worried)
const LORDS = (o: Partial<CastSt> = {}) => ({
  ...who('l0', TC.x - 0.6, -0.9, {pose: 'shrug', face: 'worried', look: 0.4, ...o}), ...who('l1', TC.x + 0.35, -0.6, {pose: 'cross', face: 'worried', look: 0.1, ...o}), ...who('l2', TC.x + 1.25, -1.0, {pose: 'point', face: 'determined', look: -0.4, ...o})});
sh(T(9, 0), (t) => base({dagon: false, coc: 5, ref: '1 SAMUEL 6:1', pop: popAt(t, T(9, 0), '7 MONTHS', '#ffd84a', T(9, 4)) ?? popAt(t, T(9, 7), 'A TEST', '#ffffff'), ark: ARKS,
  cam: {pos: kf(t, [[T(9, 0), [TC.x + 0.35, 1.85, 4.6]], [T(9, 8), [TC.x + 0.3, 1.8, 3.9]]]), look: [TC.x + 0.35, 1.2, -1.6], fov: 48},
  cast: {...LORDS()}}));
// ===== 9b. A new cart. (field: the fresh-planked cart; sparkle)
sh(T(9, 8), (t) => base({loc: 'field', coc: 9, cart: {x: CART0}, pop: popAt(t, T(9, 9), 'A NEW CART', '#ffd84a'),
  sparkle: {at: [CART0, 1.1, 0.5], k: k01(t, T(9, 9), T(9, 11)), s: 0.7},
  cam: {pos: kf(t, [[T(9, 8), [CART0 - 1.3, 2.3, 4.4]], [T(9, 11), [CART0 - 1.1, 2.2, 3.9]]]), look: [CART0 + 0.3, 0.8, 0], fov: 44, roll: 3}}));
// ===== 9c. Two mother cows. (the two milch cows yoked to it)
sh(T(9, 11), (t) => base({loc: 'field', coc: 8, cart: {x: CART0}, ref: '1 SAMUEL 6:7', pop: popAt(t, T(9, 11), '2 MOTHER COWS', '#ffffff'),
  cam: {pos: kf(t, [[T(9, 11), [CART0 + COWX + 1.3, 1.7, 5.4]], [T(9, 14), [CART0 + COWX + 1.1, 1.65, 4.8]]]), look: [CART0 + COWX + 0.7, 0.8, 0], fov: 44, roll: -2}}));
// ===== 9d. Their calves locked up at home. (the pen: two calves behind the rails)
sh(T(9, 14), (t) => base({loc: 'field', coc: 8, cart: {x: CART0}, calves: 1, pop: popAt(t, T(9, 15), 'CALVES', '#ffffff', T(9, 16)) ?? popAt(t, T(9, 16), 'LOCKED UP', '#ff6a5a'),
  cam: {pos: kf(t, [[T(9, 14), [PEN.x + 0.75, 1.8, PEN.z + 3.4]], [T(10, 0), [PEN.x + 0.72, 1.7, PEN.z + 2.9]]]), look: [PEN.x + 0.05, 0.45, PEN.z], fov: 44}}));

// ===== 10. If the cows leave their babies (wide: priest + lords watch the cows by the pen)
sh(T(10, 0), (t) => base({loc: 'field', coc: 2, cart: {x: CART0}, calves: 1, pop: popAt(t, T(10, 3), 'LEAVE THEIR BABIES?', '#ffffff'),
  cam: {pos: kf(t, [[T(10, 0), [CART0 - 2.9, 2.6, 8.6]], [T(10, 7), [CART0 - 2.8, 2.4, 7.6]]]), look: [CART0 - 3.0, 0.9, -0.4], fov: 48},
  cast: {...who('p0', CART0 - 3.4, 1.6, {pose: 'point', face: 'determined', look: 0.5}), ...who('l0', CART0 - 4.4, 2.0, {pose: 'cross', face: 'worried', look: 0.4})}}));
// ===== 10b. and walk to Israel, it was God. (the priest points down the road to the hills of Israel)
sh(T(10, 7), (t) => base({loc: 'field', coc: 6, cart: {x: CART0}, pop: popAt(t, T(10, 9), 'TO ISRAEL', '#ffd84a', T(10, 12)) ?? popAt(t, T(10, 12), '= GOD', '#ffd84a'),
  cam: {pos: kf(t, [[T(10, 7), [CART0 - 4.9, 1.55, 3.7]], [T(11, 0), [CART0 - 4.6, 1.5, 3.1]]]), look: [CART0 - 3.0, 1.25, 1.4], fov: 44, roll: 2},
  cast: {...who('p0', CART0 - 3.4, 1.6, {pose: 'point', face: 'determined', talk: 0, look: 0.6}), ...who('l0', CART0 - 4.4, 2.0, {pose: 'cross', face: 'worried', look: 0.4})}}));

// ===== 11. The cows go straight down the road, (tracking: the cart rolls, the ark on it)
sh(T(11, 0), (t) => {
  const cx = CARTX(t);
  return base({loc: 'field', coc: 4, cart: {x: cx, walk: true}, ark: ON_CART(cx), calves: 1, pop: popAt(t, T(11, 3), 'STRAIGHT', '#ffd84a'),
    cam: {pos: [cx + 1.6, 1.9, 7.8], look: [cx + 1.3, 1.0, 0], fov: 48}});
});
// ===== 11b. mooing the whole way. (close on the cows' heads, lowing)
sh(T(11, 7), (t) => {
  const cx = CARTX(t);
  return base({loc: 'field', coc: 9, cart: {x: cx, walk: true, moo: 1}, ark: ON_CART(cx), pop: popAt(t, T(11, 7), 'MOOO!', '#ffffff'),
    cam: {pos: [cx + COWX + 1.8, 1.5, 4.2], look: [cx + COWX + 0.8, 1.0, 0], fov: 44, roll: -3}});
});
// ===== 11c. Never turning left or right. (high, straight down the road)
sh(T(11, 11), (t) => {
  const cx = CARTX(t);
  return base({loc: 'field', coc: 0, cart: {x: cx, walk: true}, ark: ON_CART(cx), ref: '1 SAMUEL 6:12', pop: popAt(t, T(11, 13), 'NO LEFT. NO RIGHT.', '#ffffff'),
    cam: {pos: [cx - 6.5, 7.5, 0.0], look: [cx + 4, 0.2, 0], fov: 50}});
});

// ===== 12. The Philistines stole God's box. Their god fell on his face. (callbacks)
sh(T(12, 0), (t) => HOOK(t, true));
sh(T(12, 5), (t) => FALLSHOT(t, T(12, 5), T(12, 6), true));
// ===== 12c. And two cows carried it home. (the cart rolls into the wheat at Beth-shemesh, the reapers cheer; pull back)
sh(T(12, 11), (t) => {
  const k = sstep(k01(t, T(12, 11), END));
  const cx = REAP.x - 3.0 + (t - T(12, 11)) * 1.2;
  return base({loc: 'field', coc: lerp(4, 0, k), cart: {x: cx, walk: true}, ark: ON_CART(cx), rays: 0.3 + 0.3 * k, pop: popAt(t, T(12, 16), 'HOME', '#ffd84a'),
    cam: {pos: lerp3([cx + 1.4, 1.6, 4.6], [cx + 0.5, 3.4, 9.5], k), look: lerp3([cx + 0.6, 1.1, 0], [cx + 0.9, 1.0, -1.5], k), fov: lerp(46, 50, k)},
    cast: {...who('r0', REAP.x, REAP.z, {pose: 'cheer', face: 'laugh', look: -0.5}), ...who('r1', REAP.x + 1.2, REAP.z - 0.6, {pose: 'wave', face: 'grin', look: -0.5}), ...who('r2', REAP.x - 0.9, REAP.z + 0.4, {pose: 'cheer', face: 'giggle', look: -0.4})}});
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

const lamb = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
const GOLD = () => lamb({color: '#f2c23a', emissive: new THREE.Color('#5a3a00')});
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
let _rs = 7; const rnd = () => { _rs = (_rs * 16807) % 2147483647; return (_rs - 1) / 2147483646; };
// gold panel with inked border + inner panel lines (the ark's sides)
function arkTex() {
  return canvasTex(256, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#ffe07a'); gr.addColorStop(0.5, '#f2b82a'); gr.addColorStop(1, '#c8861a');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#6a3a08'; g.lineWidth = 5; g.strokeRect(10, 10, 236, 108);
    g.lineWidth = 3; for (const x of [20, 136]) g.strokeRect(x, 22, 100, 84);
    g.fillStyle = 'rgba(255,250,210,0.6)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(24 + i * 16, 16, 2.4, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,248,200,0.7)'; g.lineWidth = 2; for (const x of [70, 186]) { g.beginPath(); g.arc(x, 64, 22, 0, 7); g.stroke(); }
  });
}
// the ark of God: gold chest 1.15 x 0.62 x 0.66, mercy seat with two cherubs, poles along x. Origin = bottom centre.
function makeArk() {
  const G = new THREE.Group();
  const gold = GOLD(), gold2 = lamb({color: '#ffd860', emissive: new THREE.Color('#6a4a00')}), side = lamb({map: arkTex(), emissive: new THREE.Color('#3a2400')});
  box(G, 1.15, 0.58, 0.66, [side, side, gold, gold, side, side], 0, 0.33, 0);
  box(G, 1.19, 0.05, 0.7, gold2, 0, 0.62, 0); box(G, 1.19, 0.05, 0.7, gold2, 0, 0.05, 0);
  box(G, 1.22, 0.06, 0.72, gold2, 0, 0.67, 0);
  for (const sx of [-1, 1]) {
    const C = new THREE.Group(); C.position.set(sx * 0.4, 0.7, 0); G.add(C);
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 12), gold); body.position.y = 0.15; C.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), gold2); head.position.set(-sx * 0.05, 0.31, 0); C.add(head);
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.2), gold2);
      w.position.set(-sx * 0.2, 0.36, sz * 0.13); w.rotation.set(sz * 0.35, 0, sx * 0.55); C.add(w);
    }
  }
  const pm = lamb({color: '#e8a830', emissive: new THREE.Color('#4a2a00')});
  for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 10), pm); p.rotation.z = Math.PI / 2; p.position.set(0, 0.14, sz * 0.38); G.add(p);
    for (const sx of [-0.4, 0.4]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 14), gold2); r.rotation.y = Math.PI / 2; r.position.set(sx, 0.14, sz * 0.36); G.add(r); }
  }
  G.traverse((o) => { o.castShadow = true; });
  return G;
}
// teal fish-scale robe of the statue (Dagon was often drawn with a fish tail)
function scaleTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#2f8a8a'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) {
      const x = c * 32 + (r % 2) * 16, y = r * 22;
      g.fillStyle = r % 3 === 0 ? '#3aa0a0' : '#2a7a80'; g.beginPath(); g.arc(x, y, 16, 0, Math.PI); g.fill();
      g.strokeStyle = '#123a40'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 16, 0, Math.PI); g.stroke();
      g.strokeStyle = 'rgba(200,255,240,0.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y + 2, 10, 0.3, Math.PI - 0.3); g.stroke();
    }
  }, [2, 1]);
}
function stoneTex(c0 = '#d8c8a4') {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = c0; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,235' : '90,70,50'},${0.08 + rnd() * 0.12})`; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 1 + rnd() * 4, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,50,30,0.55)'; g.lineWidth = 2; g.strokeRect(2, 2, 124, 124);
    g.beginPath(); g.moveTo(20, 30); g.lineTo(44, 52); g.lineTo(40, 80); g.stroke();
  });
}
function makeHead() {
  const H = new THREE.Group();
  const face = lamb({color: '#f4c890', emissive: new THREE.Color('#4a2a10')}), dark = lamb({color: '#2a1a12'}), gold = GOLD(), teal = lamb({color: '#2f8a8a'});
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), face); h.scale.set(1, 1.05, 0.95); H.add(h);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 14), dark); beard.rotation.x = Math.PI; beard.position.set(0, -0.33, 0.12); H.add(beard);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.13 - i * 0.025, 0.012, 6, 16), gold); b.rotation.x = Math.PI / 2; b.position.set(0, -0.22 - i * 0.08, 0.12); b.scale.setScalar(0.85); H.add(b); }
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), dark); e.position.set(sx * 0.09, 0.04, 0.22); H.add(e);
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), lamb({color: '#fff6e0'})); w.scale.z = 0.4; w.position.set(sx * 0.09, 0.04, 0.205); H.add(w);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), dark); br.position.set(sx * 0.09, 0.12, 0.22); br.rotation.z = sx * -0.25; H.add(br);
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.4, 16), teal); crown.position.y = 0.38; H.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.08, 16), gold); band.position.y = 0.22; H.add(band);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold); top.position.y = 0.58; H.add(top);
  for (const sx of [-1, 1]) { const hn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 8), gold); hn.position.set(sx * 0.24, 0.5, 0); hn.rotation.z = -sx * 0.7; H.add(hn); }
  H.traverse((o) => { o.castShadow = true; });
  return H;
}
function makeHand() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), lamb({color: '#f4c890', emissive: new THREE.Color('#4a2a10')})); m.scale.set(1, 0.7, 1.25); g.add(m);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.06, 12), GOLD()); cuff.rotation.x = Math.PI / 2; cuff.position.z = -0.12; g.add(cuff);
  g.traverse((o) => { o.castShadow = true; });
  return g;
}
type DagonG = {root: THREE.Group; ped: THREE.Group; yaw: THREE.Group; tilt: THREE.Group; head: THREE.Group; hands: THREE.Group[]; pieces: THREE.Group};
// Dagon: pedestal + statue; yaw/tilt pivot at the pedestal's front edge (statue faces +z)
function makeDagon(): DagonG {
  const root = new THREE.Group(), ped = new THREE.Group(); root.add(ped);
  const stone = lamb({map: stoneTex('#cdbb98')}), gold = GOLD(), robe = lamb({map: scaleTex()}), teal = lamb({color: '#2a7a80'}), skin = lamb({color: '#f4c890'}), red = lamb({color: '#b8262f'});
  box(ped, 0.9, 0.5, 0.9, stone, 0, 0.25, 0); box(ped, 0.96, 0.06, 0.96, gold, 0, 0.5, 0);
  const yaw = new THREE.Group(); yaw.position.set(0, 0.53, 0.3); root.add(yaw);
  const tilt = new THREE.Group(); yaw.add(tilt);
  const S = new THREE.Group(); S.position.z = -0.3; tilt.add(S);
  const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.46, 1.3, 22), robe); rb.position.y = 0.65; S.add(rb);
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 22), gold); hem.position.y = 0.04; S.add(hem);
  const tor = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), red); tor.scale.set(1, 0.78, 0.78); tor.position.y = 1.42; S.add(tor);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.1, 20), gold); belt.position.y = 1.27; S.add(belt);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.12, 18), gold); col.position.y = 1.68; S.add(col);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12), skin); neck.position.y = 1.76; S.add(neck);
  // fish-tail drape down the back
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 3, 1, true), teal); tail.scale.z = 0.25; tail.rotation.x = Math.PI; tail.position.set(0, 0.95, -0.36); S.add(tail);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.32, 3), lamb({color: '#3aa0a0'})); fin.scale.z = 0.2; fin.position.set(0, 0.18, -0.5); S.add(fin);
  const hands: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.58, 12), red); arm.position.set(sx * 0.4, 1.38, 0.18); arm.rotation.x = 1.05; S.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12), gold); cuff.position.set(sx * 0.4, 1.25, 0.42); cuff.rotation.x = 1.05; S.add(cuff);
    const hd = makeHand(); hd.position.set(sx * 0.4, 1.21, 0.5); S.add(hd); hands.push(hd);
  }
  const head = makeHead(); head.position.set(0, 2.06, 0); S.add(head);
  S.traverse((o) => { o.castShadow = true; });
  // the broken pieces on the threshold (shown when st.broken)
  const pieces = new THREE.Group();
  const h2 = makeHead(); h2.rotation.set(-1.25, 0.5, 0.3); h2.position.set(HEADP.x - DG.x, 0.27, HEADP.z - DG.z); pieces.add(h2);
  for (const [dx, dz, ry] of [[-0.7, 0.05, 0.6], [0.75, -0.08, -0.9]]) { const p = makeHand(); p.rotation.set(0.1, ry, Math.PI); p.position.set(HEADP.x - DG.x + dx, 0.2, HEADP.z - DG.z + dz); pieces.add(p); }
  root.add(pieces);
  return {root, ped, yaw, tilt, head, hands, pieces};
}
// Philistine banner: teal with a gold fish emblem and border
function fishBannerTex() {
  return canvasTex(128, 384, (g) => {
    g.fillStyle = '#2a7a80'; g.fillRect(0, 0, 128, 384); g.strokeStyle = '#f2c23a'; g.lineWidth = 12; g.strokeRect(10, 6, 108, 360);
    g.fillStyle = '#f2c23a'; g.beginPath(); g.ellipse(64, 170, 34, 18, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(92, 170); g.lineTo(118, 150); g.lineTo(118, 190); g.closePath(); g.fill();
    g.fillStyle = '#2a7a80'; g.beginPath(); g.arc(46, 165, 4, 0, 7); g.fill();
    g.fillStyle = '#b8262f'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(14 + i * 25, 366); g.lineTo(26 + i * 25, 384); g.lineTo(38 + i * 25, 366); g.fill(); }
  });
}
// the shrine doorway: two pillars + lintel + the threshold sill (court-local x relative to TC)
function buildShrine() {
  const G = new THREE.Group();
  const teal = lamb({color: '#2f8a8a'}), gold = GOLD(), stone = lamb({map: stoneTex('#d8c8a4')}), sill = lamb({map: stoneTex('#c9b48c')});
  for (const x of [SILL.x - 2.25, SILL.x + 2.25]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.7, 18), teal); p.position.set(x, 1.85, SILL.z - 0.05); G.add(p);
    box(G, 0.7, 0.25, 0.7, gold, x, 3.8, SILL.z - 0.05); box(G, 0.7, 0.2, 0.7, stone, x, 0.1, SILL.z - 0.05);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 6, 20), gold); r.rotation.x = Math.PI / 2; r.position.set(x, 0.6 + i * 0.85, SILL.z - 0.05); G.add(r); }
  }
  box(G, 5.4, 0.5, 0.75, stone, SILL.x, 4.15, SILL.z - 0.05); box(G, 5.5, 0.08, 0.8, gold, SILL.x, 3.88, SILL.z - 0.05);
  const bt = fishBannerTex();
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), lamb({map: canvasTex(256, 128, (g) => { g.fillStyle = '#2a7a80'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#f2c23a'; g.lineWidth = 10; g.strokeRect(6, 6, 244, 116); g.fillStyle = '#f2c23a'; g.beginPath(); g.ellipse(118, 64, 50, 26, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(160, 64); g.lineTo(200, 36); g.lineTo(200, 92); g.closePath(); g.fill(); })}));
  ban.position.set(SILL.x, 4.15, SILL.z + 0.34); G.add(ban);
  box(G, 4.5, 0.13, 0.55, sill, SILL.x, 0.065, SILL.z); box(G, 4.5, 0.03, 0.06, gold, SILL.x, 0.135, SILL.z + 0.25);
  // the ark's stand
  box(G, 1.05, 0.4, 0.6, stone, AK.x, 0.2, AK.z); box(G, 1.1, 0.04, 0.64, gold, AK.x, 0.41, AK.z);
  // banners on the back colonnade + braziers
  for (const x of [-4.8, -2.4, 2.4, 4.8]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.8), lamb({map: bt, side: THREE.DoubleSide})); b.position.set(TC.x + x, 3.9, -6.1); G.add(b); }
  for (const x of [-3.4, 3.0]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 1.1, 10), gold); st.position.set(TC.x + x, 0.55, -3.6); G.add(st);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.2, 14), gold); bowl.position.set(TC.x + x, 1.15, -3.6); G.add(bowl);
  }
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return G;
}

// ---------------- the field + road to Beth-shemesh (field-local, origin = FD) ----------------
function grassTex() {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = '#7fae4a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) { g.fillStyle = ['#8cbc52', '#6f9e40', '#9cc45a', '#a8b858'][i % 4]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 50, 10 + rnd() * 25, rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 900; i++) { const x = rnd() * 512, y = rnd() * 512; g.strokeStyle = rnd() > 0.5 ? '#4f7a2a' : '#a8d070'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 6); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#ffffff', '#ffd84a', '#e86a8a'][i % 3]; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 2.5, 0, 7); g.fill(); }
  }, [14, 9]);
}
function dirtTex() {
  return canvasTex(512, 64, (g) => {
    g.fillStyle = '#c9a26a'; g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 160; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(120,85,45,0.35)' : 'rgba(240,220,180,0.4)'; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 64, 2 + rnd() * 6, 1 + rnd() * 3, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 3; for (const y of [20, 44]) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.05) * 1.5); g.stroke(); }
    g.strokeStyle = 'rgba(70,50,25,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 3); g.lineTo(512, 3); g.moveTo(0, 61); g.lineTo(512, 61); g.stroke();
  }, [24, 1]);
}
function plankTex() {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#e0b070'; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#d8a462' : '#e8bc7c'; g.fillRect(0, i * 25.6, 256, 25.6); g.strokeStyle = '#6a4020'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, i * 25.6); g.lineTo(256, i * 25.6); g.stroke(); }
    g.strokeStyle = 'rgba(120,70,30,0.5)'; g.lineWidth = 1.2; for (let i = 0; i < 30; i++) { const y = rnd() * 128, x = rnd() * 200; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y - 2, x + 40, y + 2, x + 60, y); g.stroke(); }
    g.fillStyle = '#4a2a10'; for (let i = 0; i < 5; i++) for (const x of [8, 248]) { g.beginPath(); g.arc(x, i * 25.6 + 13, 2.5, 0, 7); g.fill(); }
  });
}
function cowTex(seed: number) {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#f6efe2'; g.fillRect(0, 0, 256, 128);
    _rs = seed;
    for (let i = 0; i < 7; i++) { g.fillStyle = '#7a4a28'; g.beginPath(); const x = rnd() * 256, y = rnd() * 128; g.moveTo(x, y);
      for (let a = 0; a < 7; a++) { const ang = (a / 7) * Math.PI * 2, r = 14 + rnd() * 18; g.lineTo(x + Math.cos(ang) * r * 1.4, y + Math.sin(ang) * r); } g.closePath(); g.fill(); }
  });
}
type CowG = THREE.Group & {userData: {legs: THREE.Object3D[]; head: THREE.Object3D}};
// a cow, facing +x (from Calf.tsx makeCalf, re-skinned: white hide with brown patches, udder, short horns)
function makeCow(seed: number, s = 1): CowG {
  const C = new THREE.Group() as CowG;
  const hide = lamb({map: cowTex(seed)}), brown = lamb({color: '#7a4a28'}), dark = lamb({color: '#2a1a12'}), pink = lamb({color: '#f0a8a8'}), horn = lamb({color: '#f2ead0'});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), hide); body.scale.set(1.12, 0.62, 0.56); body.position.set(0, 0.68, 0); C.add(body);
  const ud = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), pink); ud.scale.set(1, 0.7, 1); ud.position.set(-0.22, 0.38, 0); C.add(ud);
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz] of [[0.36, 0.15], [-0.34, -0.15], [0.36, -0.15], [-0.34, 0.15]]) {
    const pv = new THREE.Group(); pv.position.set(lx, 0.62, lz); C.add(pv);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.58, 10), hide); l.position.y = -0.3; pv.add(l);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 10), dark); h.position.y = -0.6; pv.add(h);
    legs.push(pv);
  }
  const H = new THREE.Group(); H.position.set(0.5, 0.78, 0); C.add(H);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.36, 12), hide); neck.rotation.z = -1.25; neck.position.set(0.08, 0.02, 0); H.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 12), brown); head.scale.set(1.3, 0.95, 0.9); head.position.set(0.32, 0.06, 0); H.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), pink); snout.scale.set(0.8, 0.75, 1.05); snout.position.set(0.55, -0.02, 0); H.add(snout);
  const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lamb({color: '#f6efe2'})); blaze.scale.set(1.6, 0.6, 0.6); blaze.position.set(0.42, 0.16, 0); H.add(blaze);
  for (const sz of [-1, 1]) {
    const hn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), horn); hn.position.set(0.24, 0.26, sz * 0.16); hn.rotation.set(sz * -1.0, 0, 0.2); H.add(hn);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), brown); ear.scale.set(0.5, 0.35, 1.4); ear.position.set(0.2, 0.14, sz * 0.25); ear.rotation.x = sz * 0.5; H.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), dark); eye.position.set(0.44, 0.12, sz * 0.12); H.add(eye);
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), dark); nos.position.set(0.68, -0.02, sz * 0.05); H.add(nos);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 6), hide); tail.position.set(-0.6, 0.5, 0); tail.rotation.z = -0.2; C.add(tail);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), brown); tuft.scale.y = 1.6; tuft.position.set(-0.65, 0.24, 0); C.add(tuft);
  C.scale.setScalar(s);
  C.userData = {legs, head: H};
  C.traverse((o) => { o.castShadow = true; });
  return C;
}
type CartG = {G: THREE.Group; wheels: THREE.Mesh[]; cows: CowG[]};
// the new cart: bed centred at the origin, wheels at z +-0.72, tongue + yoke ahead (+x) with the two cows
function makeCart(): CartG {
  const G = new THREE.Group();
  const pl = lamb({map: plankTex()}), wood = lamb({color: '#c08a4a'}), dark = lamb({color: '#6a4020'}), rope = lamb({color: '#d8b878'});
  box(G, 1.9, 0.1, 1.2, pl, 0, 0.82, 0);
  box(G, 1.9, 0.24, 0.07, pl, 0, 0.98, 0.58); box(G, 1.9, 0.24, 0.07, pl, 0, 0.98, -0.58); box(G, 0.07, 0.24, 1.2, pl, -0.95, 0.98, 0);
  box(G, 0.12, 0.12, 1.5, dark, 0, 0.5, 0);
  const wheels: THREE.Mesh[] = [];
  const wt = canvasTex(128, 128, (g) => { g.fillStyle = '#c08a4a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#4a2a10'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke(); g.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); } g.fillStyle = '#4a2a10'; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); });
  const wm = lamb({map: wt, transparent: false});
  for (const sz of [-0.72, 0.72]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 24), [lamb({color: '#6a4020'}), wm, wm]); w.rotation.x = Math.PI / 2; w.position.set(0, 0.48, sz); G.add(w); wheels.push(w);
  }
  box(G, 2.3, 0.08, 0.08, wood, 2.0, 0.78, 0);
  box(G, 0.1, 0.1, 1.5, wood, COWX + 0.7, 1.06, 0);
  for (const sz of [-0.48, 0.48]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14), rope); r.rotation.y = Math.PI / 2; r.position.set(COWX + 0.72, 0.95, sz); G.add(r); }
  const cows = [makeCow(11, 1.25), makeCow(23, 1.22)];
  cows[0].position.set(COWX, 0, -0.5); cows[1].position.set(COWX + 0.05, 0, 0.5); G.add(cows[0], cows[1]);
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return {G, wheels, cows};
}
function makeOlive(G: THREE.Group, x: number, z: number, s = 1) {
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.22 * s, 1.6 * s, 8), lamb({color: '#6a4a2a'})); tr.position.set(x, 0.8 * s, z); G.add(tr);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry((0.8 + rnd() * 0.4) * s, 12, 10), lamb({color: i % 2 ? '#5f8a3a' : '#7aa04a'})); c.scale.y = 0.7; c.position.set(x + (rnd() - 0.5) * 1.2 * s, (1.8 + rnd() * 0.5) * s, z + (rnd() - 0.5) * 1.0 * s); G.add(c); }
}
function buildField(): {G: THREE.Group; calves: CowG[]} {
  const G = new THREE.Group();
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(150, 100), lamb({map: grassTex()})); gr.rotation.x = -Math.PI / 2; gr.position.y = 0.005; gr.receiveShadow = true; G.add(gr);
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(150, 3.0), lamb({map: dirtTex()})); rd.rotation.x = -Math.PI / 2; rd.position.y = 0.012; rd.receiveShadow = true; G.add(rd);
  const rock = lamb({color: '#bfae8e'}), rock2 = lamb({color: '#a8987a'});
  for (let i = 0; i < 60; i++) { const x = -70 + i * 2.4 + rnd(), z = (i % 2 ? 1 : -1) * (1.7 + rnd() * 0.5); if (Math.abs(x - (PEN.x - FD.x)) < 2.5) continue; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + rnd() * 0.14, 1), i % 3 ? rock : rock2); r.position.set(x, 0.06, z); r.scale.y = 0.6; G.add(r); }
  // wheat north of the road at Beth-shemesh
  const N = 5200, wg = new THREE.BoxGeometry(0.035, 0.78, 0.035); wg.translate(0, 0.39, 0);
  const wheat = new THREE.InstancedMesh(wg, lamb({color: '#e8b84a'}), N); const hd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), lamb({color: '#f2cc5a'}), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const x = 20 + rnd() * 40, z = -18 + rnd() * 16.1, s = 0.8 + rnd() * 0.45;
    e.set((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, s, 1)); wheat.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(x + Math.sin(e.z) * -0.78 * s, 0.8 * s, z + Math.sin(e.x) * 0.78 * s), q, new THREE.Vector3(1, 1.8, 1)); hd.setMatrixAt(i, m4);
  }
  wheat.layers.set(NOINK); hd.layers.set(NOINK); G.add(wheat, hd);
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), lamb({color: '#d8b060'})); cut.rotation.x = -Math.PI / 2; cut.position.set(40, 0.008, -10); G.add(cut);
  for (const [x, z] of [[30, -5], [36, -7], [44, -4.5]]) { for (let k = 0; k < 9; k++) { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.2, 0.9, 6), lamb({color: '#e0b04a'})); s2.position.set(x + (k % 3) * 0.3, 0.45, z + Math.floor(k / 3) * 0.3); s2.rotation.z = (k % 3 - 1) * 0.2; G.add(s2); } }
  // hills + trees
  const hm = lamb({color: '#6f9a44'}), hm2 = lamb({color: '#8aae54'}), hm3 = lamb({color: '#a8a064'});
  for (const [x, z, sx, sy, m] of [[-40, -60, 40, 14, hm], [10, -70, 46, 18, hm2], [60, -65, 40, 22, hm], [100, -55, 36, 16, hm3], [-30, 60, 40, 12, hm2], [40, 65, 50, 16, hm], [95, 50, 30, 12, hm3]] as [number, number, number, number, THREE.Material][]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), m); h.scale.set(sx, sy, sx * 0.6); h.position.set(x, -sy * 0.35, z); G.add(h);
  }
  _rs = 17;
  for (const [x, z, s] of [[-22, -9, 1.1], [-12, -12, 0.9], [4, -11, 1.0], [14, -10, 1.2], [-16, 12, 1.0], [8, 12, 1.1], [22, 13, 0.9], [62, -8, 1.0], [70, 11, 1.2]] as [number, number, number][]) makeOlive(G, x, z, s);
  // Beth-shemesh on its hill ahead, the Philistine town behind
  const bs = buildCityFar(0.8); bs.position.set(85, 0, -40); G.add(bs);
  const ph = buildCityFar(0.8); ph.position.set(-55, 0, -38); G.add(ph);
  // the calves' pen
  const post = lamb({color: '#7a5030'}), rail = lamb({color: '#a8743e'});
  const px = PEN.x - FD.x, pz = PEN.z - FD.z;
  for (const [dx, dz] of [[-1.5, -1.1], [0, -1.1], [1.5, -1.1], [-1.5, 1.1], [0, 1.1], [1.5, 1.1], [-1.5, 0], [1.5, 0]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 8), post); p.position.set(px + dx, 0.55, pz + dz); G.add(p); }
  for (const y of [0.45, 0.85]) {
    box(G, 3.1, 0.08, 0.06, rail, px, y, pz - 1.1); box(G, 3.1, 0.08, 0.06, rail, px, y, pz + 1.1);
    box(G, 0.06, 0.08, 2.2, rail, px - 1.5, y, pz); box(G, 0.06, 0.08, 2.2, rail, px + 1.5, y, pz);
  }
  const hay = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), lamb({color: '#e8c060'})); hay.scale.y = 0.45; hay.position.set(px - 0.9, 0.15, pz - 0.6); G.add(hay);
  const calves = [makeCow(5, 0.62), makeCow(9, 0.58)];
  calves[0].position.set(px - 0.45, 0, pz + 0.2); calves[0].rotation.y = -Math.PI / 2 + 0.3;
  calves[1].position.set(px + 0.55, 0, pz - 0.1); calves[1].rotation.y = -Math.PI / 2 - 0.4;
  G.add(calves[0], calves[1]);
  G.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = o.castShadow || false; o.receiveShadow = true; } });
  return {G, calves};
}

// ---------------- world ----------------
class DagonWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  dagon: DagonG; ark: THREE.Group; shrine: THREE.Group; cart: CartG; calves: CowG[]; field: THREE.Group;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches/rugs in the middle, and the gold sanctuary front + veil (this is Dagon's house, not the LORD's)
    for (const o of [...court.children]) {
      const p = o.position;
      if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false;
      if (p.z > SANCT_Z - 0.2 && p.z < SANCT_Z + 0.5 && p.y > 2) o.visible = false;
    }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 9.5), lamb({map: fishBannerTex()})); door.position.set(0, 2.1 + 4.9, SANCT_Z + 0.3); court.add(door);
    this.shrine = buildShrine(); this.street.add(this.shrine);
    this.dagon = makeDagon(); this.dagon.root.position.set(DG.x, 0, DG.z); this.street.add(this.dagon.root);
    this.ark = makeArk(); this.street.add(this.ark);
    const f = buildField(); f.G.position.set(FD.x, 0, FD.z); this.street.add(f.G); this.field = f.G; this.calves = f.calves;
    this.cart = makeCart(); this.cart.G.position.set(CART0, 0, FD.z); this.street.add(this.cart.G);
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
    // ---- Dagon: fall 0..1 (yaw toward the ark, tilt face-down, drop off the pedestal) ----
    const D = this.dagon, fk = st.fall ?? 0;
    D.root.visible = st.dagon !== false;
    D.yaw.rotation.y = 0.45 * sstep(Math.min(1, fk * 1.4));
    D.tilt.rotation.x = (Math.PI / 2) * fk * fk;
    const fwd2 = 0.4 * sstep(fk);
    D.yaw.position.set(Math.sin(D.yaw.rotation.y) * fwd2, 0.53 - 0.36 * sstep(Math.max(0, fk * 1.25 - 0.25)), 0.3 + Math.cos(D.yaw.rotation.y) * fwd2);
    const br = !!st.broken && fk > 0.99;
    D.head.visible = !br; D.hands.forEach((h) => { h.visible = !br; }); D.pieces.visible = br;
    // ---- the ark ----
    this.ark.visible = !!st.ark;
    if (st.ark) { this.ark.position.set(st.ark.x, st.ark.y ?? 0, st.ark.z); this.ark.rotation.y = st.ark.ry ?? 0; }
    // ---- cart + cows ----
    const C = this.cart;
    C.G.visible = st.loc === 'field';
    const cx = st.cart?.x ?? CART0;
    C.G.position.x = cx;
    const walking = !!st.cart?.walk;
    C.wheels.forEach((w) => { w.rotation.y = walking ? -(cx - CART0) / 0.48 : 0; });
    C.cows.forEach((cw, i) => {
      const ph = t * 6.2 + i * 1.3;
      cw.userData.legs.forEach((l, j) => { l.rotation.z = walking ? Math.sin(ph + (j % 2 ? Math.PI : 0) + (j > 1 ? 0.6 : 0)) * 0.38 : 0; });
      const moo = st.cart?.moo ? Math.max(0, Math.sin(t * 2.4 + i * 1.7)) : 0;
      cw.userData.head.rotation.z = walking ? Math.sin(ph * 2) * 0.04 + moo * 0.35 : 0;
      cw.position.y = walking ? Math.abs(Math.sin(ph)) * 0.025 : 0;
    });
    this.calves.forEach((cv, i) => { cv.userData.head.rotation.z = st.calves ? Math.max(0, Math.sin(t * 3.1 + i * 2)) * 0.45 : 0.05; });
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
      if (!a.lie) { blob.visible = true; blob.position.set(a.x, 0.02, a.z); const bs = Math.max(0.4, 1 - (a.y ?? 0)); blob.scale.set(bs, bs, 1); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    return look;
  }
}
type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
  // early morning in the temple: peach-gold light, lilac shadows, pale sky
  dawn: {lit: [1.55, 1.3, 1.12], shd: [0.55, 0.5, 0.86], tint: [1.03, 0.96, 0.94], side: [1.0, 0.88, 0.92], zen: [0.28, 0.42, 0.82], hor: [1.0, 0.78, 0.62], fog: '#e8c4b0', fogNear: 70, fogFar: 380,
    cloud: [1.0, 0.85, 0.8], cloudAmt: 0.8, sunCol: [1, 0.75, 0.5], sunAmt: 1.2, sunDir: [-0.7, 0.25, 0.6], sunPos: [-12, 10, 10], sat: 1.15},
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
  const world = useMemo(() => new DagonWorld(), []);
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

// the map card: ASHDOD -> GATH -> EKRON, the gold box travelling the dotted road
const MapCard: React.FC<{k: number}> = ({k}) => {
  const pts: [number, number][] = [[190, 470], [600, 520], [520, 190]];
  const seg = k < 0.5 ? 0 : 1, kk = seg === 0 ? sstep(k / 0.5) : sstep((k - 0.5) / 0.5);
  const p = [lerp(pts[seg][0], pts[seg + 1][0], kk), lerp(pts[seg][1], pts[seg + 1][1], kk)];
  const sc = 0.75 + 0.25 * sstep(Math.min(1, k * 5));
  const names = ['ASHDOD', 'GATH', 'EKRON'];
  return (
    <div style={{position: 'absolute', left: 110, top: 430, width: 860, height: 720, opacity: Math.min(1, k * 8), transform: `scale(${sc}) rotate(-2deg)`, transformOrigin: '50% 50%'}}>
      <svg width={860} height={720} style={{position: 'absolute', left: 0, top: 0}}>
        <rect x={10} y={10} width={840} height={700} rx={18} fill="#f3e2bc" stroke="#141014" strokeWidth={9} />
        <path d="M10 140 C 90 260, 60 420, 130 560 S 150 690, 120 710 L 10 710 Z" fill="#5aa8d8" stroke="#141014" strokeWidth={6} />
        <text x={36} y={330} fontFamily="Poppins" fontWeight={700} fontSize={30} fill="#eaf6ff" transform="rotate(-80 36 330)">GREAT SEA</text>
        {[[300, 640], [700, 380], [380, 120], [760, 620]].map(([x, y], i) => <path key={i} d={`M${x - 60} ${y} l30 -40 l30 40 l30 -30 l30 30`} fill="none" stroke="#8a7050" strokeWidth={5} />)}
        <path d={`M${pts[0][0]} ${pts[0][1]} Q 400 560 ${pts[1][0]} ${pts[1][1]} Q 640 330 ${pts[2][0]} ${pts[2][1]}`} fill="none" stroke="#b8262f" strokeWidth={8} strokeDasharray="18 16" />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={20} fill={i === 0 ? '#2f8a8a' : '#141014'} stroke="#fff" strokeWidth={5} />
            <text x={x} y={y + (i === 2 ? -40 : 66)} textAnchor="middle" fontFamily="Poppins" fontWeight={700} fontSize={50} fill="#141014">{names[i]}</text>
          </g>
        ))}
        <g transform={`translate(${p[0]} ${p[1] - 52})`}>
          <rect x={-46} y={-26} width={92} height={52} rx={6} fill="#f2c23a" stroke="#141014" strokeWidth={6} />
          <rect x={-58} y={18} width={116} height={9} rx={4} fill="#c8861a" stroke="#141014" strokeWidth={4} />
          <path d="M-30 -26 l12 -18 l12 18 M6 -26 l12 -18 l12 18" fill="#ffe27a" stroke="#141014" strokeWidth={4} />
        </g>
      </svg>
    </div>
  );
};

export const DagonEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  const filt = s.gray ? `grayscale(${s.gray}) contrast(1.15)` : '';
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: filt || undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.map !== undefined ? <MapCard k={s.map} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
