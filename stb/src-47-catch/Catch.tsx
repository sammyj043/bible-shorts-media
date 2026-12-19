// Episode 47: the miraculous catch of fish (Luke 5:1-11), built from Water.tsx (ep 10: Jesus walks on water, Peter steps out and sinks (Matthew 14:22-33, Mark 6:48), ~51 s, Formula v3.
// Built from Storm.tsx (same fishing ship + Galilee ocean), adds: night + dawn looks, moon, a shore hill for the prayer,
// characters standing ON the water (y follows the wave field), foam rings, sinking.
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
import {twoTone, TONE, CHAR} from './shade';
import {cardShade, CARD_K} from './cardshade';
import {planks, sailcloth, crate, barrel, rope} from './paint2';
import {drawChar, CAST, POSES2, CW, CH, Costume, Face2} from './toon2';
import timing from '../../public/episodes/47-catch/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/47-catch/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const CATCH_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const after = (t: number, at: number) => t >= at;
const k01 = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
function flashCurve(dt: number) {
  if (dt < 0) return 0;
  if (dt < 0.05) return 1;
  if (dt < 0.1) return 0.25;
  if (dt < 0.16) return 0.85;
  return Math.max(0, 0.85 * Math.exp(-(dt - 0.16) * 5));
}
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const W = (a: string) => A(a);
const MOUTH: number[] = (TM as any).mouth ?? [];
const talk = (t: number) => MOUTH[Math.round(t * 30)] ?? 0;
const shakeAt = (t: number, at: number, k = 2.5, a = 1) => (t >= at ? Math.max(0, 1 - (t - at) * k) * a : 0);
const popAt = (t: number, at: number, text: string, color?: string, until = 99) => (t >= at && t < until ? {text, k: k01(t, at, at + 0.6), color} : undefined);
const END = CATCH_FRAMES / 30;

// wave field (same formula as the ocean vertex update) -> world y of the water surface
const OCEAN_Y = -1.0;
const S2P = {x: 1e4, z: 1e4};
function waveH(x: number, z: number, t: number, s: number) {
  const amp = lerp(0.18, 1, s);
  const dShip = Math.max(Math.abs(x) - 5, 0) + Math.max(Math.abs(z + 6) - 15, 0);
  const dShip2 = Math.max(Math.abs(x - S2P.x) - 5, 0) + Math.max(Math.abs(z - S2P.z + 6) - 15, 0);
  const near = Math.min(1, Math.min(dShip, dShip2) / 10);
  return amp * (0.9 * Math.sin(x * 0.11 + t * 1.3) + 0.7 * Math.sin(z * 0.13 - t * 1.1 + x * 0.05) + 0.35 * Math.sin((x + z) * 0.31 + t * 2.1) + 0.18 * Math.sin(x * 0.7 - t * 2.7)) * (0.25 + 0.75 * near) - (1 - near) * 0.4;
}
const waterY = (x: number, z: number, t: number, s: number) => OCEAN_Y + waveH(x, z, t, s);
// beach (world coords): water's edge ~x -11, flat sand from x -15.7, hills rise inland from x -40
const shoreY = (x: number) => Math.min(0.4, -1.6 + 0.3 * (-9 - x)) + (x < -40 ? Math.pow((-40 - x) * 0.25, 1.5) : 0);

// ---------------- cast ----------------
const JESUS: Costume = {body: '#f4efe2', body2: '#e6d9bc', long: 1.6, sash: '#b8262f', hair: '#5a3b26', beard: '#5a3b26'};
const PETER: Costume = {...CAST.sailor2, body: '#b23a33', beard: '#6b4429', mustache: undefined, bandana: '#2f5ba0', long: 0.4};
const ANDREW: Costume = {...CAST.sailor1, long: 0.4, beard: '#3b2a20'};
const JAMES: Costume = {...CAST.sailor3, long: 0.4};
const JOHN: Costume = {body: '#d98a2e', body2: '#f3e3c3', long: 0.6, belt: '#5a3b26', hair: '#3b2a20', wrap: '#2f7f6a'};
const CROWD_C: Costume[] = [
  {body: '#6a8f3a', body2: '#e9dcb8', long: 1.2, wrap: '#c8423b', beard: '#4a3020', belt: '#5a3b26'},
  {body: '#c86a8a', long: 1.5, hood: '#7a3e6a', lashes: true},
  {body: '#3f6fa8', body2: '#f1e6c8', long: 1.2, wrap: '#e0b040', mustache: '#2c1a17'},
  {body: '#b0743a', long: 1.4, hood: '#e8dcc0', lashes: true},
  {body: '#7d5aa6', body2: '#efe2c4', long: 1.1, hair: '#2c1a17', beard: '#2c1a17', belt: '#c99a3a'},
  {body: '#d8b04a', long: 1.5, hood: '#3d7a6e', lashes: true},
  {body: '#9a4a3a', stripes: true, body2: '#f0e4c8', long: 1.1, cap: '#3d5a8a', beard: '#6b4429'},
];

// ---------------- shot state ----------------
// sea: card lives in the (non-rocking) sea group, y is added on top of the water surface (w = stands on the water)
type CastSt = {s2?: boolean; gr?: boolean; x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; sea?: boolean; w?: boolean; scale?: number; ring?: number};
type State = {
  loc: string; // deck | sea
  mood: string; // dusk | night | dawn
  storm: number;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  flash: number; shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  counter?: {n: number; label: string; k: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number;
  ref?: string;
  sparkle?: {at: V3; k: number; s?: number; sea?: boolean};
  splash?: {x: number; z: number; k: number};
  lt?: number;
  deep?: boolean; s2?: [number, number] | false; sink?: number; sink2?: number; pile?: number; pile2?: number; jump?: number;
  net?: {x: number; z: number; fill: number; lift?: number; tear?: number};
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'deck', mood: 'night', storm: 0.5, flash: 0, shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// ---- recurring blocks ----
// ship 1 (Peter's) deck coords: port rail x -4.55 (faces the beach / the net), starboard rail x +4.55 (faces ship 2).
// shore (world coords): water's edge x ~ -11, sand rises to a flat beach at x < -15.7, hills inland from x -40.
const S2_DEEP: [number, number] = [10.5, -8];
const S2_SHORE: [number, number] = [11.5, -4];
const NX = -7.4, NZ = 0.8; // net in the water off the port side
const JSEAT = {x: -1.6, z: 2.95, y: 0.37};
const C = (x: number, z: number, o: Partial<CastSt> = {}): CastSt => ({x, z, pose: 'stand', face: 'neutral', seed: 1, ...o});
const BEACH = (x: number, z: number, o: Partial<CastSt> = {}): CastSt => ({x, z, gr: true, pose: 'stand', face: 'neutral', seed: 1, ...o});
const JSIT = (o: Partial<CastSt> = {}): CastSt => ({...JSEAT, pose: 'sit', face: 'calm', seed: 7, look: 0.4, ...o});
const CROWD_OFF: [number, number][] = [[-1.3, -1.3], [-1.5, 1.1], [-2.6, -0.1], [-2.9, 1.9], [-3.1, -2.1], [-4.1, 0.7], [-4.3, -1.1]];
const crowd = (jx: number, jz: number, o: Partial<CastSt> = {}, t = 0): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  CROWD_OFF.forEach(([dx, dz], i) => { r['c' + (i + 1)] = BEACH(jx + dx, jz + dz, {seed: 11 + i, face: (['grin', 'neutral', 'smug', 'worried', 'grin', 'calm', 'neutral'] as Face2[])[i], look: 0.5, ...o}); });
  return r;
};
// listening crowd on the beach facing the boat
const LISTEN = (): Record<string, CastSt> => {
  const P: [number, number][] = [[-13.4, 5.4], [-14.0, 3.2], [-14.2, 7.6], [-15.2, 4.4], [-15.4, 1.8], [-15.8, 6.6], [-16.4, 3.4]];
  const r: Record<string, CastSt> = {};
  P.forEach(([x, z], i) => { r['c' + (i + 1)] = BEACH(x, z, {seed: 11 + i, face: (['calm', 'grin', 'neutral', 'calm', 'smug', 'grin', 'neutral'] as Face2[])[i], look: 0.7, pose: i % 3 === 0 ? 'cross' : 'stand'}); });
  return r;
};
const PARTNERS = (pose = 'stand', face: Face2 = 'neutral', motion = 'none'): Record<string, CastSt> => ({
  james: {x: -3.3, z: 0.4, s2: true, pose, face, motion, seed: 4, look: -0.6},
  john: {x: -3.1, z: -1.8, s2: true, pose, face, motion, seed: 5, look: -0.6},
});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Two boats caught so many fish, they started to sink. (both boats low in the water, heaped with fish)
const HOOK = (t: number, gray = 0): State => base({loc: 'sea', mood: 'day', storm: 0.15, coc: 0, deep: true, s2: S2_DEEP, sink: 0.7 + 0.1 * k01(t, 0, 2.5), sink2: 0.72 + 0.1 * k01(t, 0, 2.5), pile: 1, pile2: 1,
  pop: {text: 'TOO MANY FISH', k: 0.3 + t},
  cam: {pos: kf(t, [[0, [-10.5, 6.2, 13.5]], [1.1, [-10.0, 5.6, 12.4]]]), look: [1.2, -0.8, -3.5], fov: 46, roll: -3},
  cast: {peter: C(-3.4, 1.8, {pose: 'armsUp', face: 'shock', seed: 2, look: -0.6}), andrew: C(-3.0, -0.4, {pose: 'scared', face: 'scared', motion: 'shiver', seed: 3, look: -0.6}), ...PARTNERS('armsUp', 'shock')},
  gray});
sh(0, (t) => HOOK(t));
// ===== 0b. fish (on deck: Peter waist-deep in fish)
sh(W('0:fish'), (t) => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 9, deep: true, s2: S2_DEEP, sink: 0.8, sink2: 0.8, pile: 1, pile2: 1,
  cam: {pos: kf(t, [[W('0:fish'), [0.9, 1.75, 7.4]], [W('0:they'), [0.6, 1.7, 6.6]]]), look: [-2.0, 0.95, -0.6], fov: 44, roll: 3},
  cast: {peter: C(-3.2, 1.6, {pose: 'armsUp', face: 'shock', seed: 2, look: -0.4}), andrew: C(-1.2, 0.6, {pose: 'scared', face: 'scared', motion: 'shiver', seed: 3, look: -0.5})}}));
// ===== 0c. they started to sink. (waterline: the sea climbs up the hull)
sh(W('0:they'), (t) => base({loc: 'sea', mood: 'day', storm: 0.15, coc: 6, deep: true, s2: S2_DEEP, sink: lerp(0.8, 1.0, k01(t, W('0:they'), W('1:You'))), sink2: 0.9, pile: 1, pile2: 1, shake: shakeAt(t, W('0:sink'), 2, 0.4),
  pop: popAt(t, W('0:sink'), 'SINKING', '#ffffff'),
  cam: {pos: kf(t, [[W('0:they'), [-9.6, 0.9, 7.2]], [W('1:You'), [-9.8, 0.7, 6.4]]]), look: [-3.6, -0.2, 0.8], fov: 44, roll: -4},
  cast: {peter: C(-3.4, 1.8, {pose: 'scared', face: 'scared', motion: 'shiver', seed: 2, look: -0.7}), andrew: C(-3.0, -0.4, {pose: 'armsUp', face: 'yell', motion: 'panic', seed: 3, look: -0.7})}}));

// ===== 1. You see, Peter is a fisherman. (night, out on the lake, Peter at the rail by the lantern)
sh(W('1:You'), (t) => base({loc: 'deck', mood: 'night', storm: 0.2, coc: 10, deep: true, s2: false, ref: 'LUKE 5:2',
  pop: popAt(t, W('1:fisherman'), 'FISHERMAN', '#ffffff'),
  cam: {pos: kf(t, [[W('1:You'), [-1.0, 1.6, -0.6]], [W('1:He'), [-1.4, 1.58, 0.0]]]), look: [-3.4, 1.2, 4.0], fov: 42},
  cast: {peter: C(-3.4, 4.0, {pose: 'hold', item: 'net', face: 'smug', seed: 2, look: -0.4})}}));
// ===== 1b. He fished all night, (wide: the little ship alone under the moon)
sh(W('1:He'), (t) => base({loc: 'sea', mood: 'night', storm: 0.2, coc: 0, deep: true, s2: false, ref: 'LUKE 5:5',
  pop: popAt(t, W('1:night'), 'ALL NIGHT', '#ffffff'),
  cam: {pos: kf(t, [[W('1:He'), [-24, 4.5, 22]], [W('1:caught'), [-28, 6.5, 26]]]), look: [-2, 1.5, -4], fov: 46},
  cast: {peter: C(-3.6, 1.8, {pose: 'haul', face: 'worried', seed: 2, look: -0.6}), andrew: C(-3.4, -0.4, {pose: 'haul', face: 'worried', seed: 3, look: -0.6})},
  net: {x: -6.0, z: 0.8, fill: 0, lift: 0.4}}));
// ===== 1c. and caught nothing. (the empty net comes up dripping: 0 FISH)
const EMPTY = (t: number, gray = 0): State => base({loc: 'sea', mood: 'night', storm: 0.2, coc: 8, deep: true, s2: false, gray,
  counter: {n: 0, label: 'FISH', k: 0.3 + Math.max(0, t - W('1:caught'))},
  cam: {pos: kf(t, [[W('1:caught'), [-11.2, 2.7, 6.2]], [W('2:In'), [-10.8, 2.6, 5.6]]]), look: [-4.8, 0.9, 0.9], fov: 44},
  cast: {peter: C(-3.6, 1.8, {pose: 'haul', face: 'sad', seed: 2, look: -0.6}), andrew: C(-3.4, -0.3, {pose: 'haul', face: 'worried', seed: 3, look: -0.6})},
  net: {x: -5.9, z: 0.8, fill: 0, lift: 1}});
sh(W('1:caught'), (t) => EMPTY(t));

// ===== 2. In the morning, (dawn on the shore: two boats standing by the lake)
sh(W('2:In'), (t) => base({loc: 'shore', mood: 'dawn', storm: 0.12, coc: 0, s2: S2_SHORE,
  pop: popAt(t, W('2:morning'), 'MORNING', '#ffffff'),
  cam: {pos: kf(t, [[W('2:In'), [-21.5, 2.6, 8.5]], [W('2:washing'), [-20.5, 2.3, 7.4]]]), look: [-10, 0.2, 0.8], fov: 46},
  cast: {peter: BEACH(-12.7, 2.6, {pose: 'wash', item: 'net', face: 'sad', seed: 2, look: 0.6}), andrew: BEACH(-12.9, -0.4, {pose: 'wash', item: 'net', face: 'worried', seed: 3, look: 0.6})}}));
// ===== 2b. he's washing his empty nets, (close at the water's edge)
sh(W('2:washing'), (t) => base({loc: 'shore', mood: 'dawn', storm: 0.12, coc: 10, s2: S2_SHORE, ref: 'LUKE 5:2',
  pop: popAt(t, W('2:empty'), 'EMPTY NETS', '#ffffff'),
  cam: {pos: kf(t, [[W('2:washing'), [-16.4, 0.95, 6.2]], [W('2:when'), [-16.0, 0.9, 5.5]]]), look: [-12.8, 0.45, 2.3], fov: 42},
  cast: {peter: BEACH(-12.7, 2.6, {pose: 'wash', item: 'net', face: 'sad', seed: 2, look: 0.6}), andrew: BEACH(-12.9, -0.4, {pose: 'wash', item: 'net', face: 'worried', seed: 3, look: 0.6})}}));
// ===== 2c. when a crowd comes pushing down the beach (from the water, looking inland: the crowd pours down)
sh(W('2:when'), (t) => {
  const k = k01(t, W('2:when'), W('2:Jesus'));
  const jx = lerp(-25, -18.5, k);
  return base({loc: 'shore', mood: 'day', storm: 0.12, coc: 0, s2: S2_SHORE,
    pop: popAt(t, W('2:crowd'), 'A CROWD', '#ffffff'),
    cam: {pos: kf(t, [[W('2:when'), [-13.2, 1.9, 7.2]], [W('2:Jesus'), [-13.6, 1.9, 6.4]]]), look: [-23.0, 1.1, 1.6], fov: 46},
    cast: {jesus: BEACH(jx, 0.6, {motion: 'walk', face: 'calm', seed: 7, look: 0.6}), ...crowd(jx, 0.6, {motion: 'walk'}),
      peter: BEACH(-12.7, 3.6, {pose: 'stand', item: 'net', face: 'worried', seed: 2, look: -0.6})}});
});
// ===== 2d. after Jesus. (Jesus close, the crowd pressing behind)
sh(W('2:Jesus'), (t) => base({loc: 'shore', mood: 'day', storm: 0.12, coc: 10, s2: S2_SHORE, ref: 'LUKE 5:1',
  cam: {pos: kf(t, [[W('2:Jesus'), [-12.6, 1.85, 4.2]], [W('3:So'), [-13.0, 1.85, 3.6]]]), look: [-18.2, 1.55, 0.6], fov: 44},
  cast: {jesus: BEACH(-18.2, 0.6, {face: 'calm', seed: 7, look: 0.6, pose: 'welcome'}), ...crowd(-17.6, 0.6, {motion: 'panic'})}}));

// ===== 3. So Jesus climbs into Peter's boat, (he climbs over the port rail; Peter helps)
sh(W('3:So'), (t) => {
  const k = sstep(k01(t, W('3:climbs'), W('3:boat') + 0.3));
  return base({loc: 'sea', mood: 'day', storm: 0.12, coc: 8, s2: S2_SHORE,
    cam: {pos: kf(t, [[W('3:So'), [-9.4, 2.7, 6.6]], [W('3:and'), [-9.0, 2.6, 6.0]]]), look: [-3.8, 1.2, 1.8], fov: 44},
    cast: {jesus: {x: lerp(-5.4, -3.6, k), z: 2.4, y: k < 0.5 ? lerp(-0.6, 1.0, sstep(k * 2)) : lerp(1.0, 0, sstep(k * 2 - 1)), pose: k > 0.02 && k < 0.95 ? 'climb' : 'stand', face: 'calm', seed: 7, look: -0.4},
      peter: C(-2.6, 0.9, {pose: 'reach', face: 'neutral', seed: 2, look: -0.6})}});
});
// ===== 3b. and teaches them from the water. (over the crowd's shoulders: Jesus seated in the boat)
sh(W('3:and'), (t) => base({loc: 'shore', mood: 'day', storm: 0.12, coc: 0, s2: S2_SHORE, ref: 'LUKE 5:3',
  pop: popAt(t, W('3:water'), 'FROM THE BOAT', '#ffffff'),
  cam: {pos: kf(t, [[W('3:and'), [3.0, 2.4, 1.4]], [W('4:Then'), [2.6, 2.35, 1.6]]]), look: [-11.0, 0.7, 4.2], fov: 46},
  cast: {jesus: JSIT({pose: 'sitTeach', look: -0.6}), peter: C(-3.0, 0.6, {seed: 2, look: -0.4}), ...LISTEN()}}));

// ===== 4. Then he turns to Peter. (deck two-shot)
const TWO = (t: number, a: number, b: number, jp = 'sit', pp = 'stand', pf: Face2 = 'neutral', jtalk = 0, ptalk = 0, deep = false): State => base({loc: 'deck', mood: 'day', storm: 0.12, coc: 9, deep, s2: deep ? S2_DEEP : S2_SHORE,
  cam: {pos: kf(t, [[a, [1.4, 1.5, 8.4]], [b, [1.0, 1.45, 7.6]]]), look: [-2.3, 1.0, 2.4], fov: 44},
  cast: {jesus: JSIT({pose: jp, talk: jtalk, look: -0.3}), peter: C(-3.4, 1.4, {pose: pp, face: pf, talk: ptalk, seed: 2, look: 0.5}), andrew: C(-3.2, -0.8, {seed: 3, look: 0.4})}});
sh(W('4:Then'), (t) => TWO(t, W('4:Then'), W('5:Launch')));
// ===== 5. [jesus] Launch out into the deep, and let down your nets.
sh(W('5:Launch'), (t) => base({loc: 'deck', mood: 'day', storm: 0.12, coc: 11, s2: S2_SHORE, ref: 'LUKE 5:4',
  pop: popAt(t, W('5:deep'), 'THE DEEP', '#ffffff'),
  cam: {pos: kf(t, [[W('5:Launch'), [0.2, 1.45, 5.9]], [W('6:Master'), [-0.1, 1.42, 5.4]]]), look: [-1.6, 1.15, 2.95], fov: 42},
  cast: {jesus: JSIT({pose: after(t, W('5:deep') - 0.1) ? 'sitPoint' : 'sitTeach', talk: talk(t), look: -0.4})}}));
// ===== 6. [peter] Master, we have toiled all the night, and have taken nothing.
sh(W('6:Master'), (t) => base({loc: 'deck', mood: 'day', storm: 0.12, coc: 11, s2: S2_SHORE, ref: 'LUKE 5:5',
  cam: {pos: kf(t, [[W('6:Master'), [-0.7, 1.6, 5.4]], [W('6:nothing'), [-1.0, 1.58, 4.9]]]), look: [-3.4, 1.25, 1.4], fov: 42},
  cast: {peter: C(-3.4, 1.4, {pose: 'shrug', face: 'worried', talk: talk(t), seed: 2, look: 0.4})}}));
// ===== 6b. nothing. (flash back to the empty net, gray)
sh(W('6:nothing'), (t) => ({...EMPTY(W('1:caught') + 0.6 + (t - W('6:nothing'))), gray: 0.85, counter: {n: 0, label: 'FISH', k: 1}}));

// ===== 7. But here's the weird part. (freeze the two-shot + ?)
sh(W('7:But'), (t) => ({...TWO(W('7:But'), W('7:But'), W('7:But') + 2, 'sitPoint', 'shrug', 'worried'), freeze: W('7:But') - 0.02, gray: 1, question: k01(t, W('7:weird'), W('7:weird') + 0.6)}));

// ===== 8. A preacher is telling a fisherman how to fish. (Jesus pointing out to sea)
sh(W('8:A'), (t) => base({loc: 'deck', mood: 'day', storm: 0.12, coc: 11, s2: S2_SHORE,
  pop: popAt(t, W('8:preacher'), 'PREACHER', '#ffffff', W('8:fisherman')),
  cam: {pos: kf(t, [[W('8:A'), [-3.6, 1.45, 6.4]], [W('8:fisherman'), [-3.3, 1.45, 5.8]]]), look: [-1.6, 1.15, 2.95], fov: 42, roll: -3},
  cast: {jesus: JSIT({pose: 'sitPoint', look: 0.3})}}));
// ===== 8b. a fisherman how to fish. (Peter's face: really?)
sh(W('8:fisherman'), (t) => base({loc: 'deck', mood: 'day', storm: 0.12, coc: 11, s2: S2_SHORE,
  pop: popAt(t, W('8:how'), 'HOW TO FISH?!', '#ffd84a'),
  cam: {pos: kf(t, [[W('8:fisherman'), [-1.2, 1.55, 5.0]], [W('8:And'), [-1.4, 1.55, 4.5]]]), look: [-3.4, 1.25, 1.4], fov: 42, roll: 4},
  cast: {peter: C(-3.4, 1.4, {pose: 'cross', face: 'smug', seed: 2, look: 0.4})}}));
// ===== 8c. And Peter does it anyway. (out in the deep: Peter grabs the net at the rail)
sh(W('8:And'), (t) => base({loc: 'sea', mood: 'day', storm: 0.15, coc: 6, deep: true, s2: S2_DEEP,
  cam: {pos: kf(t, [[W('8:And'), [-9.6, 3.2, 6.8]], [W('9:Nevertheless'), [-9.2, 3.0, 6.2]]]), look: [-3.4, 1.2, 1.4], fov: 44},
  cast: {peter: C(-3.6, 1.8, {pose: 'hold', item: 'net', face: 'determined', seed: 2, look: -0.6}), andrew: C(-3.2, -0.4, {pose: 'hold', item: 'net', face: 'worried', seed: 3, look: -0.6}), jesus: JSIT({look: -0.4})}}));
// ===== 9. [peter] Nevertheless at thy word I will let down the net.
sh(W('9:Nevertheless'), (t) => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 11, deep: true, s2: S2_DEEP, ref: 'LUKE 5:5',
  cam: {pos: kf(t, [[W('9:Nevertheless'), [-1.0, 1.6, 6.0]], [W('9:let'), [-1.3, 1.58, 5.4]]]), look: [-3.4, 1.25, 1.6], fov: 42},
  cast: {peter: C(-3.6, 1.8, {pose: 'hold', item: 'net', face: 'determined', talk: talk(t), seed: 2, look: 0.4})}}));
// ===== 9b. let down the net. (the net hits the water)
sh(W('9:let'), (t) => base({loc: 'sea', mood: 'day', storm: 0.15, coc: 6, deep: true, s2: S2_DEEP,
  splash: {x: NX, z: NZ, k: k01(t, W('9:down') - 0.1, W('10:The') + 0.3)},
  cam: {pos: kf(t, [[W('9:let'), [-11.4, 2.9, 6.2]], [W('10:The'), [-11.8, 2.7, 5.6]]]), look: [-5.6, 0.4, 0.8], fov: 44},
  cast: {peter: C(-3.6, 1.8, {pose: 'give', face: 'determined', seed: 2, look: -0.6}), andrew: C(-3.2, -0.4, {pose: 'give', face: 'worried', seed: 3, look: -0.6})},
  net: {x: NX, z: NZ, fill: 0, lift: lerp(0.5, 0, sstep(k01(t, W('9:let'), W('9:net'))))}}));

// ===== 10. The net fills so fast, (low on the water: the net bulges with fish, fish leaping)
sh(W('10:The'), (t) => {
  const f = sstep(k01(t, W('10:net'), W('10:it')));
  return base({loc: 'sea', mood: 'day', storm: 0.15, coc: 9, deep: true, s2: S2_DEEP, jump: f,
    pop: popAt(t, W('10:fast'), 'SO FAST', '#ffffff'),
    cam: {pos: kf(t, [[W('10:The'), [-12.4, 0.5, 4.8]], [W('10:it'), [-11.8, 0.45, 4.2]]]), look: [NX, -0.7, NZ], fov: 42, roll: 3},
    cast: {},
    net: {x: NX, z: NZ, fill: lerp(0.05, 0.85, f)}});
});
// ===== 10b. it starts to break. (Peter + Andrew straining, the net tears)
sh(W('10:it'), (t) => base({loc: 'sea', mood: 'day', storm: 0.2, coc: 6, deep: true, s2: S2_DEEP, jump: 1, ref: 'LUKE 5:6',
  shake: shakeAt(t, W('10:break'), 2, 0.6),
  pop: popAt(t, W('10:break'), 'THE NET BREAKS', '#ffffff'),
  cam: {pos: kf(t, [[W('10:it'), [-12.2, 2.8, 7.2]], [W('11:They'), [-11.8, 2.6, 6.4]]]), look: [-5.2, 0.6, 1.0], fov: 44, roll: -4},
  cast: {peter: C(-3.6, 1.8, {pose: 'haul', face: 'determined', motion: 'shiver', seed: 2, look: -0.6}), andrew: C(-3.2, -0.4, {pose: 'haul', face: 'yell', motion: 'shiver', seed: 3, look: -0.6})},
  net: {x: NX, z: NZ, fill: 0.9, tear: k01(t, W('10:break') - 0.1, W('10:break') + 0.3)}}));

// ===== 11. They wave over their partners. (Peter at the starboard rail waves; James + John wave back from ship 2)
sh(W('11:They'), (t) => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 3, deep: true, s2: S2_DEEP, ref: 'LUKE 5:7', pile: 0.15, pile2: 0,
  pop: popAt(t, W('11:partners'), 'PARTNERS', '#ffffff'),
  cam: {pos: kf(t, [[W('11:They'), [-0.6, 2.2, 7.8]], [W('11:Both'), [-0.2, 2.1, 7.0]]]), look: [7.6, 1.2, -5.0], fov: 44},
  cast: {peter: C(3.3, 2.6, {pose: 'wave', face: 'yell', seed: 2, look: 0.6}), ...PARTNERS('wave', 'grin')}}));
// ===== 11b. Both boats fill up. (high wide: the fish heaps grow in both boats)
sh(W('11:Both'), (t) => {
  const k = sstep(k01(t, W('11:Both'), W('11:And')));
  return base({loc: 'sea', mood: 'day', storm: 0.15, coc: 0, deep: true, s2: S2_DEEP, pile: lerp(0.25, 1, k), pile2: lerp(0.15, 1, k), sink: 0.3 * k, sink2: 0.3 * k,
    pop: popAt(t, W('11:boats'), 'BOTH BOATS', '#ffffff'),
    cam: {pos: kf(t, [[W('11:Both'), [-9, 12, 17]], [W('11:And'), [-10, 13.5, 19]]]), look: [4.0, -0.5, -5], fov: 46},
    cast: {peter: C(-3.4, 1.8, {pose: 'cheer', face: 'grin', seed: 2}), andrew: C(-3.0, -0.4, {pose: 'cheer', face: 'laugh', seed: 3}), ...PARTNERS('cheer', 'laugh')}});
});
// ===== 11c. And both start to sink. (waterline: the sea reaches the rails)
sh(W('11:And'), (t) => {
  const k = sstep(k01(t, W('11:And'), W('12:Biggest')));
  return base({loc: 'sea', mood: 'day', storm: 0.15, coc: 5, deep: true, s2: S2_DEEP, pile: 1, pile2: 1, sink: lerp(0.3, 0.95, k), sink2: lerp(0.3, 0.95, k), shake: shakeAt(t, W('11:sink'), 2, 0.5),
    pop: popAt(t, W('11:sink'), 'SINKING', '#ffffff'),
    cam: {pos: kf(t, [[W('11:And'), [-10.2, 1.6, 8.6]], [W('12:Biggest'), [-10.8, 1.2, 8.0]]]), look: [-1.5, -0.7, -2.0], fov: 46, roll: -3},
    cast: {peter: C(-3.4, 1.8, {pose: 'scared', face: 'scared', motion: 'shiver', seed: 2, look: -0.7}), andrew: C(-3.0, -0.4, {pose: 'armsUp', face: 'shock', seed: 3, look: -0.7}), ...PARTNERS('scared', 'scared', 'shiver')}});
});

// ===== 12. Biggest catch of his life. (Peter grinning in front of the heap)
sh(W('12:Biggest'), (t) => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 9, deep: true, s2: S2_DEEP, pile: 1, pile2: 1, sink: 0.6, sink2: 0.6, ref: 'LUKE 5:9',
  pop: popAt(t, W('12:catch'), 'BIGGEST CATCH', '#ffd84a'),
  cam: {pos: kf(t, [[W('12:Biggest'), [1.2, 1.55, 6.8]], [W('12:But'), [0.9, 1.5, 6.1]]]), look: [-2.4, 1.05, 0.9], fov: 44, roll: 3},
  cast: {peter: C(-2.8, 1.4, {pose: 'cheer', face: 'laugh', seed: 2, look: 0.3})}}));
// ===== 12b. But Peter falls down at Jesus' knees. (two-shot: Peter drops to his knees by the seated Jesus)
const KNEEL = (t: number, a: number, b: number, ptalk = 0, jtalk = 0, jpose = 'sit'): State => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 9, deep: true, s2: S2_DEEP, pile: 1, pile2: 1, sink: 0.6, sink2: 0.6,
  cam: {pos: kf(t, [[a, [1.8, 1.35, 8.6]], [b, [1.4, 1.3, 7.8]]]), look: [-2.1, 0.85, 3.2], fov: 44},
  cast: {jesus: JSIT({pose: jpose, talk: jtalk, look: -0.4, face: 'calm'}), peter: C(-2.8, 3.75, {pose: 'kneel', face: 'sad', talk: ptalk, seed: 2, look: 0.4})}});
sh(W('12:But'), (t) => after(t, W('12:falls')) ? {...KNEEL(t, W('12:But'), W('13:Depart')), ref: 'LUKE 5:8'} :
  base({loc: 'deck', mood: 'day', storm: 0.15, coc: 9, deep: true, s2: S2_DEEP, pile: 1, pile2: 1, sink: 0.6, sink2: 0.6,
    cam: {pos: kf(t, [[W('12:But'), [1.8, 1.4, 8.6]], [W('13:Depart'), [1.4, 1.35, 7.8]]]), look: [-2.1, 1.0, 3.0], fov: 44},
    cast: {jesus: JSIT({look: -0.4}), peter: C(-2.9, 3.6, {pose: 'stand', face: 'worried', seed: 2, look: 0.4})}}));
// ===== 13. [peter] Depart from me; for I am a sinful man, O Lord. (Peter close, on his knees)
sh(W('13:Depart'), (t) => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 11, deep: true, s2: S2_DEEP, pile: 1, pile2: 1, sink: 0.6, sink2: 0.6, ref: 'LUKE 5:8',
  cam: {pos: kf(t, [[W('13:Depart'), [-2.4, 1.05, 6.6]], [W('14:Fear'), [-2.5, 1.0, 6.1]]]), look: [-2.8, 0.75, 3.75], fov: 42},
  cast: {peter: C(-2.8, 3.75, {pose: 'kneel', face: 'sad', talk: talk(t), seed: 2, look: 0.5})}}));
// ===== 14. [jesus] Fear not; from henceforth thou shalt catch men.
sh(W('14:Fear'), (t) => base({loc: 'deck', mood: 'day', storm: 0.15, coc: 11, deep: true, s2: S2_DEEP, pile: 1, pile2: 1, sink: 0.6, sink2: 0.6, ref: 'LUKE 5:10',
  pop: popAt(t, W('14:catch'), 'CATCH MEN', '#ffd84a'),
  cam: {pos: kf(t, [[W('14:Fear'), [-0.2, 1.45, 5.9]], [W('15:Two'), [-0.5, 1.42, 5.3]]]), look: [-1.6, 1.15, 2.95], fov: 42},
  cast: {jesus: JSIT({pose: 'give', face: 'calm', talk: talk(t), look: -0.4})}}));

// ===== 15. Two boats caught so many fish, they started to sink. (callback: the opening frame)
sh(W('15:Two'), (t) => ({...HOOK(t - W('15:Two') + 0.3), pop: undefined}));
// ===== 15b. And the fishermen left it all behind, to follow him. (the boats on the beach, full of fish; the four walk away after Jesus)
sh(W('15:And'), (t) => {
  const k = k01(t, W('15:And'), END);
  const jx = lerp(-15.5, -22, k);
  return base({loc: 'shore', mood: 'day', storm: 0.1, coc: 0, s2: S2_SHORE, pile: 1, pile2: 1, ref: 'LUKE 5:11',
    cam: {pos: lerp3([-8.8, 2.3, 9.0], [-9.6, 5.0, 13.5], sstep(k)), look: [jx + 0.4, lerp(1.0, 0.7, k), 0.6], fov: 46},
    cast: {jesus: BEACH(jx - 1.6, 0.4, {motion: 'walk', face: 'calm', seed: 7, look: 0.4}), peter: BEACH(jx, 1.2, {motion: 'walk', face: 'grin', seed: 2, look: 0.4}),
      andrew: BEACH(jx + 0.6, -0.6, {motion: 'walk', face: 'calm', seed: 3, look: 0.4}), james: BEACH(jx + 1.4, 1.9, {motion: 'walk', face: 'grin', seed: 4, look: 0.4}), john: BEACH(jx + 1.8, 0.0, {motion: 'walk', face: 'calm', seed: 5, look: 0.4})}});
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
    drawChar(this.ctx, this.costume, POSES2[s.pose ?? 'stand'], s.face ?? 'neutral', t, s.seed ?? 1, s.motion ?? 'none', s.look ?? 0, s.item ?? '', s.talk ?? 0, '');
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
// foam ring drawn on the water around feet (ink rim + white foam), also used for the sinking splash
function ringTex() {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const m = S / 2;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(245,250,255,0.95)'; g.lineWidth = 16; g.beginPath(); g.arc(m, m, m * 0.62, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(12,30,60,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(m, m, m * 0.62 + 10, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(245,250,255,0.6)'; g.lineWidth = 7;
  for (let k = 0; k < 9; k++) { const a = k * 0.7; g.beginPath(); g.arc(m, m, m * 0.84, a, a + 0.35); g.stroke(); }
  return new THREE.CanvasTexture(c);
}
function moonTex() {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const m = S / 2;
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(m, m, m * 0.9, 0, 7); g.fill();
  g.fillStyle = 'rgba(200,190,170,0.45)';
  for (const [x, y, r] of [[0.35, 0.4, 0.14], [0.6, 0.62, 0.1], [0.55, 0.3, 0.07], [0.3, 0.68, 0.08]]) { g.beginPath(); g.arc(S * x, S * y, S * r, 0, 7); g.fill(); }
  g.strokeStyle = '#2c1a17'; g.lineWidth = 6; g.beginPath(); g.arc(m, m, m * 0.9, 0, 7); g.stroke();
  return new THREE.CanvasTexture(c);
}
function makeLantern() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.28), new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 2.0, 0.8)}));
  const cap2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 4), lam({color: '#2b2422'}));
  cap2.position.y = 0.28; cap2.rotation.y = Math.PI / 4;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), lam({color: '#2b2422'}));
  b.position.y = -0.21;
  g.add(glass, cap2, b);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0xffb35a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.scale.set(2.6, 2.6, 1); halo.layers.set(NOINK); g.add(halo);
  return g;
}
const rndm = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// shore hill (Jesus prays on top). Hill group origin = hilltop, so shot coords are relative to the summit.
const HILL_POS: V3 = [-70, 0, -110];
const HILL_H = 13;
function makeHill() {
  const g = new THREE.Group();
  const N = 90, S = 140;
  const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const r = rndm(11);
  const grass = new THREE.Color('#4f7a34'), dry = new THREE.Color('#7f9446'), rock = new THREE.Color('#8a7d6c'), sand = new THREE.Color('#d8c08a');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z);
    const top = Math.max(0, 1 - d / 3.2);
    const n = (Math.sin(x * 0.35) * Math.cos(z * 0.29) + Math.sin(x * 0.9 + z * 0.7) * 0.4) * (1 - top);
    const h = HILL_H * Math.exp(-(d * d) / (26 * 26)) + n * 0.9 - 2.2 + top * 0.0;
    pos.setY(i, h);
    const c = new THREE.Color().copy(h < -0.6 ? sand : h > HILL_H * 0.75 ? dry : grass).lerp(rock, Math.max(0, n) * 0.35 + r() * 0.12);
    col.set([c.r, c.g, c.b], i * 3);
  }
  // flatten the summit so the kneeling figure sits on it
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (Math.hypot(x, z) < 2.5) pos.setY(i, HILL_H - 2.2); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, lam({vertexColors: true}));
  m.receiveShadow = true; m.position.y = -(HILL_H - 2.2); g.add(m);
  // rocks + bushes near the top
  const rockM = lam({color: '#9a8b78'}), bushM = lam({color: '#3f6b33'});
  for (let k = 0; k < 14; k++) {
    const a = r() * Math.PI * 2, d = 2.2 + r() * 7;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const y = HILL_H * Math.exp(-(d * d) / (26 * 26)) - HILL_H;
    const o = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + r() * 0.45, 1), k % 2 ? rockM : bushM);
    o.position.set(x, y + 0.1, z); o.scale.y = 0.7; o.castShadow = true; g.add(o);
  }
  const big = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 1), rockM); big.position.set(-1.6, -0.2, -0.6); big.scale.set(1.2, 0.7, 1); big.castShadow = true; g.add(big);
  g.position.set(HILL_POS[0], HILL_POS[1] + HILL_H - 2.2 - 1.0 + 1.0, HILL_POS[2]);
  return g;
}

// ---------------- world ----------------
// ---------------- catch-of-fish props ----------------
function netTex(torn: boolean) {
  const S = 512; const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 7; g.lineCap = 'round';
  const hole = (x: number, y: number) => torn && Math.hypot((x - 300) / 1.3, y - 330) < 95 + 18 * Math.sin(x * 0.2 + y * 0.13);
  const step = 32;
  for (let k = -S; k < 2 * S; k += step) {
    for (const d of [1, -1]) {
      let pen = false; g.beginPath();
      for (let x = 0; x <= S; x += 4) {
        const y = k + d * x;
        if (y < -8 || y > S + 8 || hole(x, y)) { pen = false; continue; }
        if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  g.fillStyle = '#3a2a1a';
  for (let x = 0; x <= S; x += step) for (let y = 0; y <= S; y += step) if (!hole(x, y)) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const fishGeo = () => {
  const body = new THREE.SphereGeometry(0.2, 10, 8); body.scale(1.6, 0.52, 0.5);
  const tail = new THREE.ConeGeometry(0.13, 0.2, 4); tail.rotateZ(Math.PI / 2); tail.scale(1, 1, 0.35); tail.translate(-0.4, 0, 0);
  return {body, tail};
};
const FISH_BODY = () => lam({color: '#a7c0cf'});
const FISH_TAIL = () => lam({color: '#4f7489'});
// a heap of fish: instances sorted bottom-up so a growing count builds the heap from the deck
class FishHeap {
  g = new THREE.Group(); body: THREE.InstancedMesh; tail: THREE.InstancedMesh; n: number;
  constructor(n: number, seed: number, w: number, d: number, h: number, bowl = false) {
    this.n = n;
    const {body, tail} = fishGeo();
    this.body = new THREE.InstancedMesh(body, FISH_BODY(), n); this.tail = new THREE.InstancedMesh(tail, FISH_TAIL(), n);
    const r = rndm(seed); const M = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
    const pts: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, v = r() * 2 - 1;
      const dome = Math.max(0, 1 - (bowl ? Math.hypot(u, v) * 0.7 : Math.max(Math.abs(u) * 0.8, Math.abs(v) * 0.6)) ** 2);
      const y = (i / n) * h * (0.35 + 0.65 * dome) + 0.05 * r();
      pts.push([u * w / 2, bowl ? -y : y, v * d / 2]);
    }
    if (bowl) pts.sort((a, b) => a[1] - b[1]); else pts.sort((a, b) => a[1] - b[1]);
    pts.forEach((p, i) => {
      e.set((r() - 0.5) * 0.9, r() * Math.PI * 2, (r() - 0.5) * 0.9); q.setFromEuler(e);
      const sc = 0.85 + r() * 0.4;
      M.compose(new THREE.Vector3(...p), q, new THREE.Vector3(sc, sc, sc));
      this.body.setMatrixAt(i, M); this.tail.setMatrixAt(i, M);
    });
    this.body.castShadow = this.tail.castShadow = true; this.body.receiveShadow = true;
    this.g.add(this.body, this.tail);
  }
  set(k: number) { const c = Math.round(Math.max(0, Math.min(1, k)) * this.n); this.body.count = this.tail.count = c; this.g.visible = c > 0; }
}
function makeFishMesh() {
  const g = new THREE.Group(); const {body, tail} = fishGeo();
  g.add(new THREE.Mesh(body, FISH_BODY()), new THREE.Mesh(tail, FISH_TAIL()));
  return g;
}
// the net in the water: a bag (lower half-ellipsoid) with cork floats; fish inside grow with `fill`
class NetBag {
  g = new THREE.Group(); bag: THREE.Mesh; texOk: THREE.Texture; texTorn: THREE.Texture; fish: FishHeap; floats = new THREE.Group();
  constructor() {
    this.texOk = netTex(false); this.texTorn = netTex(true);
    const geo = new THREE.SphereGeometry(2.0, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); geo.scale(1, 0.5, 0.8);
    this.bag = new THREE.Mesh(geo, lam({map: this.texOk, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide}));
    this.bag.castShadow = true; this.g.add(this.bag);
    const cork = lam({color: '#d49a4a'});
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), cork); m.position.set(Math.cos(a) * 2.0, 0, Math.sin(a) * 1.6); this.floats.add(m); }
    this.g.add(this.floats);
    this.fish = new FishHeap(170, 21, 3.0, 2.2, 0.85, true); this.g.add(this.fish.g);
  }
}
// beach, hills, a fishing village, nets drying on poles (world coords, all at x < -9)
function makeShore() {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(72, 150, 144, 150); geo.rotateX(-Math.PI / 2); geo.translate(-45, 0, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3); const r = rndm(5);
  const wet = new THREE.Color('#9c7d55'), sand = new THREE.Color('#e3c78e'), sand2 = new THREE.Color('#d2ad72'), grass = new THREE.Color('#6f9a45'), grass2 = new THREE.Color('#4f7f36');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const rip = x > -16 ? 0.025 * Math.sin(z * 3.1 + x * 1.7) : 0;
    const bump = x < -22 ? (Math.sin(x * 0.31 + z * 0.17) * 0.35 + Math.sin(z * 0.23) * 0.4) * Math.min(1, (-22 - x) / 8) : 0;
    const y = shoreY(x) + rip + bump;
    pos.setY(i, y);
    let c: THREE.Color;
    if (y < -0.55) c = wet.clone();
    else if (x > -22) c = sand.clone().lerp(sand2, 0.5 + 0.5 * Math.sin(z * 0.7 + x * 1.3) * 0.6);
    else c = sand.clone().lerp(grass, Math.min(1, (-22 - x) / 5)).lerp(grass2, 0.3 + 0.3 * Math.sin(x * 0.5 + z * 0.4));
    c.offsetHSL(0, 0, (r() - 0.5) * 0.04);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, lam({vertexColors: true})); m.receiveShadow = true; g.add(m);
  // pebbles + shells on the sand
  const peb = lam({color: '#8c8070'}), peb2 = lam({color: '#b9ab94'}), shell = lam({color: '#f4e6d4'});
  for (let k = 0; k < 160; k++) {
    const x = -11.5 - r() * 10, z = (r() - 0.5) * 70;
    const o = new THREE.Mesh(k % 7 === 0 ? new THREE.SphereGeometry(0.07, 6, 4) : new THREE.DodecahedronGeometry(0.05 + r() * 0.08, 0), k % 7 === 0 ? shell : k % 2 ? peb : peb2);
    o.position.set(x, shoreY(x) + 0.02, z); o.scale.y = 0.55; g.add(o);
  }
  // rocks at the water's edge (away from the cast spots)
  const rockM = lam({color: '#8d8272'}), moss = lam({color: '#5c7a3a'});
  for (const [x, z, s] of [[-11.6, 14, 0.9], [-12.4, 17, 0.6], [-11.2, -12, 0.8], [-12.6, -15, 1.1], [-14, -21, 0.7], [-13.2, 22, 1.0]] as V3[]) {
    const o = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), rockM); o.position.set(x, shoreY(x) + s * 0.25, z); o.scale.set(1.3, 0.7, 1); o.castShadow = true; g.add(o);
    const mo = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.5, 1), moss); mo.position.set(x - 0.2, shoreY(x) + s * 0.6, z + 0.1); mo.scale.set(1.2, 0.35, 1); g.add(mo);
  }
  // nets drying on poles
  const wood = lam({color: '#7a4a28'});
  for (const [x, z] of [[-19.5, 19.5], [-19.5, 23.5], [-21, -8], [-21, -4]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.2, 8), wood); p.position.set(x, shoreY(x) + 1.1, z); p.castShadow = true; g.add(p); }
  const drape = (x: number, z0: number, z1: number) => {
    const ng = new THREE.PlaneGeometry(z1 - z0, 1.6, 16, 6); const np = ng.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < np.count; i++) { const u = np.getX(i) / (z1 - z0) + 0.5; np.setY(i, np.getY(i) - Math.sin(u * Math.PI) * 0.35); np.setZ(i, Math.sin(u * 9) * 0.05); }
    const n = new THREE.Mesh(ng, lam({map: netTex(false), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide}));
    n.rotation.y = Math.PI / 2; n.position.set(x, shoreY(x) + 1.3, (z0 + z1) / 2); g.add(n);
  };
  drape(-19.5, 19.5, 23.5); drape(-21, -8, -4);
  // an upturned small boat on the sand
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 4.2, 16, 1, false, 0, Math.PI), lam({map: planks('#7a4526', '#1d0d06', 5, 17, [1, 2])}));
  hb.rotation.z = Math.PI / 2; hb.rotation.y = 0.3; hb.position.set(-20.5, shoreY(-20.5) + 0.05, -14); hb.castShadow = true; g.add(hb);
  // olive / palm-like trees inland
  const trunk = lam({color: '#6b4a2e'}), leaf = lam({color: '#4f8a3a'}), leaf2 = lam({color: '#3d7032'});
  for (let k = 0; k < 26; k++) {
    const x = -27 - r() * 20, z = (r() - 0.5) * 90; if (Math.abs(z) < 6 && x > -34) continue;
    const y0 = shoreY(x) + (x < -22 ? (Math.sin(x * 0.31 + z * 0.17) * 0.35 + Math.sin(z * 0.23) * 0.4) * Math.min(1, (-22 - x) / 8) : 0);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.4, 8), trunk); tr.position.set(x, y0 + 1.2, z); tr.castShadow = true; g.add(tr);
    for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + r() * 0.4, 1), j % 2 ? leaf : leaf2); b.position.set(x + (r() - 0.5) * 0.9, y0 + 2.7 + r() * 0.5, z + (r() - 0.5) * 0.9); b.scale.y = 0.7; b.castShadow = true; g.add(b); }
  }
  // the village (Capernaum-ish): flat-roofed plaster houses up the slope
  const walls = ['#e8d6b0', '#dcc49a', '#efe0c2', '#d9b98c'].map((c) => lam({color: c}));
  const roofM = lam({color: '#8a6a44'}), doorM = lam({color: '#4a2e1c'});
  for (let k = 0; k < 18; k++) {
    const x = -44 - r() * 18, z = -30 + k * 3.6 + (r() - 0.5) * 1.5;
    const w = 2.6 + r() * 1.6, h = 2.2 + r() * 1.2, d = 2.6 + r() * 1.4, y0 = shoreY(x);
    const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), walls[k % 4]); b.position.set(x, y0 + h / 2 - 0.2, z); b.castShadow = b.receiveShadow = true; g.add(b);
    const rf = new THREE.Mesh(new THREE.BoxGeometry(d + 0.25, 0.18, w + 0.25), roofM); rf.position.set(x, y0 + h - 0.2, z); g.add(rf);
    const dr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.7), doorM); dr.position.set(x + d / 2 + 0.02, y0 + 0.35, z); g.add(dr);
  }
  return g;
}

class WaterWorld {
  ship2 = new THREE.Group(); shore: THREE.Group; pile1: FishHeap; pile2: FishHeap; net: NetBag; jumpers: THREE.Group[] = []; lanterns: THREE.Object3D[] = [];
  root = new THREE.Group();
  ship = new THREE.Group();
  seaG = new THREE.Group();
  hill: THREE.Group;
  ocean: THREE.Mesh; oceanBase: Float32Array;
  sky: THREE.Mesh; moon: THREE.Mesh; moonHalo: THREE.Sprite;
  sun: THREE.DirectionalLight; lantern: THREE.Object3D;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {}; rings: Record<string, THREE.Mesh> = {};
  splash: THREE.Mesh;
  sparks: THREE.Sprite[] = [];
  groups: Record<string, THREE.Group> = {};
  constructor() {
    const R = this.root;
    R.add(this.ship); R.add(this.seaG);
    this.hill = makeHill(); R.add(this.hill);
    this.hill.visible = false;
    this.groups = {deck: this.ship, sea: this.seaG, hill: this.hill, shore: this.seaG, deck2: this.ship2};
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    R.add(this.sun, this.sun.target);

    // ---- ship (Jonah / Storm kit) ----
    const S = this.ship;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 28), lam({map: planks('#a86c3a', '#1d0d06', 6, 3, [1.4, 4])}));
    deck.position.set(0, -0.2, -6); deck.receiveShadow = true; S.add(deck);
    const hullMat = lam({map: planks('#6e3a1f', '#1a0b05', 6, 11, [5, 1])});
    for (const sx of [-1, 1]) { const hull = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.4, 28), hullMat); hull.position.set(sx * 4.6, -1.1, -6); S.add(hull); }
    const stern = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.4, 0.4), hullMat); stern.position.set(0, -1.1, 8); S.add(stern);
    const bowGeo = new THREE.ConeGeometry(4.8, 7, 4, 1);
    bowGeo.rotateX(-Math.PI / 2); bowGeo.rotateZ(Math.PI / 4); bowGeo.scale(1, 0.55, 1);
    const bow = new THREE.Mesh(bowGeo, hullMat); bow.position.set(0, -0.8, -23.4); S.add(bow);
    const wallMat = lam({map: planks('#8a4b26', '#24110a', 6, 7, [4, 1])});
    for (const sx of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.15, 28), wallMat);
      wall.position.set(sx * 4.55, 0.55, -6); wall.receiveShadow = wall.castShadow = true; S.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 28), lam({color: '#5b311a'}));
      cap.position.set(sx * 4.55, 1.18, -6); S.add(cap);
      for (let z = 6; z > -19; z -= 2.2) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.2, 0.22), lam({color: '#4b2814'})); post.position.set(sx * 4.45, 0.6, z); S.add(post); }
    }
    const sternRail = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.5, 0.25), wallMat); sternRail.position.set(0, 0.25, 7.85); sternRail.castShadow = sternRail.receiveShadow = true; S.add(sternRail);
    const wood = lam({color: '#7a4a28'});
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 17, 14), wood); mast.position.set(0, 8.5, -7); mast.castShadow = true; S.add(mast);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8.5, 10), wood); yard.rotation.z = Math.PI / 2; yard.position.set(0, 12.1, -6.8); S.add(yard);
    const sg = new THREE.PlaneGeometry(8, 7, 24, 16);
    const sp = sg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, 1.2 * Math.cos((x / 8) * Math.PI) * (0.6 + 0.4 * Math.cos((y / 7) * Math.PI))); }
    sg.computeVertexNormals();
    const sail = new THREE.Mesh(sg, lam({map: sailcloth(), side: THREE.DoubleSide})); sail.position.set(0, 8.6, -6.4); sail.castShadow = true; S.add(sail);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), lam({color: '#c8423b', side: THREE.DoubleSide})); flag.position.set(0.7, 16.6, -7); S.add(flag);
    const ropeMat = lam({map: rope()});
    const ropeLine = (a: THREE.Vector3, b: THREE.Vector3, r = 0.035) => {
      const d = b.clone().sub(a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), ropeMat);
      m.position.copy(a.clone().add(b).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      S.add(m);
    };
    for (const sx of [-1, 1]) for (const z of [-5, -8.5]) ropeLine(new THREE.Vector3(0, 15.5, -7), new THREE.Vector3(sx * 4.4, 1.2, z));
    const crateMat = lam({map: crate()}), barrelMat = lam({map: barrel()});
    const box = (x: number, y: number, z: number, s: number, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat); m.position.set(x, y + s / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; S.add(m); };
    const bar = (x: number, z: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 16), barrelMat); m.position.set(x, 0.5, z); m.castShadow = m.receiveShadow = true; S.add(m); };
    box(3.4, 0, -3.2, 1.1, 0.2); box(3.5, 1.1, -3.3, 0.8, -0.3); box(-3.5, 0, -10, 1.2, 0.1); box(3.6, 0, 4.6, 0.9, 0.5); box(2.8, 0, 6.6, 1.0, 0.3);
    bar(3.7, -1.9); bar(3.7, -12); bar(-3.6, -6.5); bar(3.7, 5.6);
    const netM = lam({color: '#8f8a6a'});
    const net = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), netM); net.scale.set(1.3, 0.35, 1); net.position.set(2.6, 0, -0.6); net.castShadow = true; S.add(net);
    for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lam({color: k % 2 ? '#e8c547' : '#c8423b'})); f.position.set(2.6 + Math.cos(k) * 0.9, 0.18, -0.6 + Math.sin(k) * 0.6); S.add(f); }
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 8, 20), ropeMat); coil.rotation.x = Math.PI / 2; coil.position.set(2.4, 0.12, 2.6); S.add(coil);
    // rowing benches
    for (const z of [3.2, 1.2, 0.2]) { const b2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 0.5), lam({color: '#8a5a32'})); b2.position.set(0, 0.62, z - 0.45); b2.castShadow = b2.receiveShadow = true; S.add(b2); }
    // deck lanterns
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), wood); post.position.set(-2.9, 1.3, -1.6); S.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), wood); arm.position.set(-2.6, 2.55, -1.6); S.add(arm);
    this.lantern = makeLantern(); this.lantern.position.set(-2.32, 2.2, -1.6); S.add(this.lantern);
    const l2 = makeLantern(); l2.position.set(3.6, 1.6, 6.4); S.add(l2);
    const l3 = makeLantern(); l3.position.set(0, 4.0, -6.6); S.add(l3);
    for (const l of [this.lantern, l2, l3]) l.userData.lan = true;
    // ---- second ship (the partners'), cloned before the cast and the fish go on ----
    this.ship2 = S.clone(true); R.add(this.ship2);
    this.ship2.traverse((o) => { if (o.userData.lan) this.lanterns.push(o); });
    this.lanterns.push(this.lantern, l2, l3);
    this.groups.deck2 = this.ship2;
    // fish heaps on both decks (forward of the benches)
    this.pile1 = new FishHeap(320, 31, 7.4, 9.6, 1.55); this.pile1.g.position.set(0, 0.02, -6.4); S.add(this.pile1.g);
    this.pile2 = new FishHeap(320, 37, 7.4, 9.6, 1.55); this.pile2.g.position.set(0, 0.02, -4.6); this.ship2.add(this.pile2.g);
    // shore, net, leaping fish
    this.shore = makeShore(); this.seaG.add(this.shore);
    this.net = new NetBag(); this.seaG.add(this.net.g);
    for (let k = 0; k < 8; k++) { const f = makeFishMesh(); f.visible = false; this.seaG.add(f); this.jumpers.push(f); }

    // ---- cast ----
    const add = (k: string, c: Costume) => {
      const card = new Card(c, 2.05); S.add(card.mesh); this.cards[k] = card;
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); S.add(blob); this.blobs[k] = blob;
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({map: ringTex(), transparent: true, depthWrite: false, fog: true}));
      ring.rotation.x = -Math.PI / 2; ring.layers.set(NOINK); this.seaG.add(ring); this.rings[k] = ring;
    };
    add('jesus', JESUS); add('peter', PETER); add('andrew', ANDREW); add('james', JAMES); add('john', JOHN);
    CROWD_C.forEach((c, i) => add('c' + (i + 1), c));
    this.splash = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({map: ringTex(), transparent: true, depthWrite: false}));
    this.splash.rotation.x = -Math.PI / 2; this.splash.layers.set(NOINK); this.seaG.add(this.splash);

    // ---- sparkles ----
    const stt = starTex();
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stt, color: new THREE.Color(3.0, 2.6, 1.5), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false})); s.layers.set(NOINK); s.renderOrder = 10; R.add(s); this.sparks.push(s); }

    // ---- ocean (Jonah shader) ----
    const og = new THREE.PlaneGeometry(700, 700, 260, 260); og.rotateX(-Math.PI / 2);
    this.oceanBase = (og.attributes.position.array as Float32Array).slice();
    this.ocean = new THREE.Mesh(og, new THREE.ShaderMaterial({
      uniforms: {uT: {value: 0}, uStorm: {value: 0}, uFlash: {value: 0}, uSun: {value: new THREE.Vector3(-0.5, 0.45, 0.75).normalize()},
        fogColor: {value: new THREE.Color()}, fogNear: {value: 40}, fogFar: {value: 300}, uNight: {value: 0},
        uZen: {value: new THREE.Vector3(0.3, 0.55, 0.9)}, uHor: {value: new THREE.Vector3(0.7, 0.85, 0.95)}},
      vertexShader: `varying vec3 vW; varying vec3 vN; varying float vH; varying vec3 vView;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vH = position.y; vN = normalize(mat3(modelMatrix) * normal);
          vec4 mv = viewMatrix * w; vView = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; varying float vH; varying vec3 vView;
        uniform float uT; uniform float uStorm; uniform float uFlash; uniform vec3 uSun; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; uniform float uNight;
        uniform vec3 uZen; uniform vec3 uHor;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
        float rip(vec2 p){
          float t = uT; float r = 0.0;
          r += sin(dot(p, vec2(0.82, 0.57)) * 1.7 + t * 2.3) * 0.5;
          r += sin(dot(p, vec2(-0.43, 0.9)) * 2.6 + t * 2.9) * 0.3;
          r += sin(dot(p, vec2(0.97, -0.24)) * 4.1 + t * 3.7) * 0.18;
          r += (fbm(p * 0.9 + vec2(t * 0.35, -t * 0.22)) - 0.5) * 1.2;
          return r;
        }
        void main(){
          float d = length(cameraPosition - vW);
          float amp = mix(0.35, 1.0, uStorm);
          float k = clamp(vH / (2.2 * amp) + 0.5, 0.0, 1.0);
          vec2 p = vW.xz;
          float e = 0.15, fade = 1.0 - smoothstep(25.0, 140.0, d);
          float strength = mix(0.22, 0.45, uStorm) * fade;
          float r0 = rip(p);
          vec3 N = normalize(normalize(vN) + vec3(-(rip(p + vec2(e, 0.0)) - r0) / e, 0.0, -(rip(p + vec2(0.0, e)) - r0) / e) * strength);
          vec3 V = normalize(cameraPosition - vW);
          vec3 L = normalize(uSun);
          vec3 deep = mix(vec3(0.0, 0.16, 0.38), vec3(0.02, 0.07, 0.15), uStorm);
          vec3 body = mix(vec3(0.0, 0.36, 0.62), vec3(0.06, 0.2, 0.3), uStorm);
          vec3 sss  = mix(vec3(0.05, 0.75, 0.72), vec3(0.12, 0.38, 0.42), uStorm);
          deep = mix(deep, vec3(0.005, 0.02, 0.08), uNight); body = mix(body, vec3(0.015, 0.07, 0.2), uNight); sss = mix(sss, vec3(0.03, 0.18, 0.3), uNight);
          float facing = clamp(dot(N, V), 0.0, 1.0);
          vec3 c = mix(deep, body, smoothstep(0.0, 0.7, facing));
          float back = pow(clamp(dot(V, -L) * 0.5 + 0.5, 0.0, 1.0), 2.0);
          c += sss * smoothstep(0.45, 1.0, k) * (0.45 + 0.55 * back) * 0.85;
          c *= 0.75 + 0.35 * clamp(dot(N, L), 0.0, 1.0);
          vec3 R = reflect(-V, N);
          vec3 sky = mix(uHor, uZen, smoothstep(0.0, 0.5, R.y));
          float fres = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
          c = mix(c, sky, clamp(fres, 0.0, 0.85));
          float sp = max(dot(R, L), 0.0);
          float calm = 1.0 - uStorm * 0.6;
          c += mix(vec3(1.0, 0.93, 0.78), vec3(0.8, 0.88, 1.0), uNight) * (pow(sp, 60.0) * 0.6 + pow(sp, 900.0) * 3.0) * calm;
          float glit = step(0.9965, h(floor(p * 9.0) + floor(uT * 6.0))) * pow(sp, 18.0) * calm * fade;
          c += glit * 1.6;
          float lace = fbm(p * 0.55 + vec2(uT * 0.18, uT * 0.07));
          float crest = smoothstep(0.8, 0.9, k + (lace - 0.5) * 0.35) * smoothstep(0.35, 0.6, fbm(p * 1.7 - uT * 0.3));
          float streak = smoothstep(0.66, 0.72, fbm(p * vec2(0.18, 0.5) + vec2(uT * 0.22, 0.0))) * (0.25 + 0.75 * k) * mix(0.25, 0.7, uStorm);
          float foam = clamp(crest * mix(0.75, 1.0, uStorm) + streak, 0.0, 1.0) * (0.35 + 0.65 * fade);
          vec3 inkC = mix(vec3(0.02, 0.14, 0.32), vec3(0.03, 0.08, 0.14), uStorm);
          float cv = k * 3.0 + (lace - 0.5) * 0.9;
          float cf = fract(cv); float cw = fwidth(cv) * 1.4;
          float contour = (1.0 - smoothstep(0.0, cw, min(cf, 1.0 - cf))) * smoothstep(0.15, 0.5, k) * fade;
          c = mix(c, inkC, contour * 0.5);
          float fw = fwidth(foam) * 1.2 + 0.02;
          float rim = smoothstep(0.42 - fw, 0.42, foam) * (1.0 - smoothstep(0.42, 0.42 + fw, foam));
          c = mix(c, mix(c, inkC, 0.9), rim * 0.75 * (0.4 + 0.6 * fade));
          c = mix(c, mix(vec3(0.97, 0.99, 1.0), vec3(0.75, 0.82, 0.9), max(uStorm, uNight * 0.8)), smoothstep(0.42, 0.42 + fw, foam) * 0.95);
          c *= 1.0 + uFlash * 0.8;
          c = mix(c, fogColor, smoothstep(fogNear, fogFar, d));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.ocean.position.y = OCEAN_Y; this.ocean.layers.set(NOINK); R.add(this.ocean);

    // ---- sky ----
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uT: {value: 0}, uFlash: {value: 0}, uStorm: {value: 0}, uZen: {value: new THREE.Vector3()}, uHor: {value: new THREE.Vector3()},
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()}, uStars: {value: 0}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform float uFlash; uniform float uStorm; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir; uniform float uStars;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          float y = clamp(vP.y, -0.1, 1.0);
          vec3 c = mix(uHor, uZen, smoothstep(0.0, 0.6, y));
          vec2 uv = vP.xz / max(vP.y + 0.18, 0.05) * 1.3 + vec2(uT * (0.02 + 0.05 * uStorm), uT * 0.02);
          float cl = fbm(uv);
          float dayCl = smoothstep(0.55 - 0.12 * uStorm, 0.72, cl);
          vec3 cloud = mix(uCloud * 0.8, uCloud * 1.2, smoothstep(0.6, 0.9, fbm(uv * 1.6 + 2.0)));
          float horizonK = smoothstep(-0.05, 0.12, y);
          c = mix(c, cloud, dayCl * horizonK * uCloudAmt);
          float sg = max(dot(vP, normalize(uSunDir)), 0.0);
          c += uSunCol * (pow(sg, 60.0) * 1.6 + pow(sg, 6.0) * 0.18) * uSunAmt;
          float st = step(0.9965, h(floor(vP.xz / max(vP.y, 0.05) * 70.0))) * smoothstep(0.08, 0.4, y) * (1.0 - dayCl);
          c += vec3(st) * uStars;
          c += vec3(0.55, 0.62, 0.9) * uFlash * 0.4;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); R.add(this.sky);
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({map: moonTex(), transparent: true, fog: false, color: new THREE.Color(1.6, 1.55, 1.4), depthWrite: false}));
    this.moon.layers.set(NOINK); R.add(this.moon);
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0x9fb8ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.moonHalo.scale.set(110, 110, 1); this.moonHalo.layers.set(NOINK); R.add(this.moonHalo);
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = st.storm;
    const G = this.groups[st.loc] ?? this.ship;
    const fl = st.flash;
    const P = LOOKS[st.mood] ?? LOOKS.night;
    const night = P.night ?? 0;
    if (!scene.fog) scene.fog = new THREE.Fog('#1b2a4a', 30, 260);
    const fog = scene.fog as THREE.Fog;
    fog.color.set(P.fog);
    fog.near = P.fogNear ?? 40; fog.far = lerp(P.fogFar ?? 320, (P.fogFar ?? 320) * 0.8, s);
    TONE.uLitCol.value.set(P.lit[0] * (1 + fl * 0.8), P.lit[1] * (1 + fl * 0.8), P.lit[2] * (1 + fl * 0.8));
    TONE.uShadeCol.value.set(P.shd[0], P.shd[1], P.shd[2]);
    TONE.uShadeLift.value.set(0.02, 0.03, 0.08);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.85; TONE.uTerm.value = 0.25; TONE.uSat.value = (P.sat ?? 1.1) * 1.12;
    const tint = P.tint, side = P.side ?? [0.9, 0.9, 1.0];
    CHAR.uCharTint.value.set(tint[0] * (1 + fl * 0.4), tint[1] * (1 + fl * 0.4), tint[2] * (1 + fl * 0.4)); CHAR.uCharShade.value = 0.86; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22;
    CHAR.uSideTint.value.set(side[0], side[1], side[2]);
    CARD_K.uPx.value = 1; CARD_K.uTintK.value = 0.95;
    const sm = this.sky.material as THREE.ShaderMaterial;
    sm.uniforms.uFlash.value = fl; sm.uniforms.uT.value = t; sm.uniforms.uStorm.value = s;
    sm.uniforms.uZen.value.set(...P.zen); sm.uniforms.uHor.value.set(...P.hor);
    sm.uniforms.uCloud.value.set(...(P.cloud ?? [1, 1, 1])); sm.uniforms.uCloudAmt.value = P.cloudAmt ?? 1;
    sm.uniforms.uSunCol.value.set(...(P.sunCol ?? [1, 0.85, 0.55])); sm.uniforms.uSunAmt.value = P.sunAmt ?? 1;
    sm.uniforms.uSunDir.value.set(...(P.sunDir ?? [-0.5, 0.45, -0.75])).normalize(); sm.uniforms.uStars.value = P.stars ?? 0;
    // moon (night only), placed along the sky's light direction
    const md = new THREE.Vector3(...(P.sunDir ?? [0, 0.4, -1])).normalize();
    this.moon.visible = this.moonHalo.visible = night > 0.5;
    this.moon.position.copy(cam.position).addScaledVector(md, 480); this.moon.lookAt(cam.position);
    this.moonHalo.position.copy(this.moon.position);
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.intensity = 1 + fl * 1.5;
    for (const l of this.lanterns) l.visible = night > 0.5;
    this.shore.visible = !st.deep;
    // ship motion
    const rockA = lerp(0.006, 0.03, s), bobA = lerp(0.04, 0.18, s);
    this.ship.rotation.z = Math.sin(t * 0.9) * rockA;
    this.ship.rotation.x = Math.sin(t * 0.63 + 1) * rockA * 0.45;
    const sk1 = st.sink ?? 0, sk2 = st.sink2 ?? 0;
    this.ship.position.y = Math.sin(t * 0.9 + 0.6) * bobA - sk1 * 1.2;
    this.ship.rotation.x += sk1 * 0.035;
    this.ship2.visible = !!st.s2;
    S2P.x = st.s2 ? st.s2[0] : 1e4; S2P.z = st.s2 ? st.s2[1] : 1e4;
    if (st.s2) {
      this.ship2.position.set(st.s2[0], Math.sin(t * 0.85 + 2.1) * bobA - sk2 * 1.2, st.s2[1]);
      this.ship2.rotation.z = Math.sin(t * 0.85 + 1.3) * rockA; this.ship2.rotation.x = sk2 * 0.035 + Math.sin(t * 0.6) * rockA * 0.4;
    }
    this.pile1.set(st.pile ?? 0); this.pile2.set(st.pile2 ?? 0);
    // net
    const nt = st.net; this.net.g.visible = !!nt;
    if (nt) {
      const lift = nt.lift ?? 0, fill = nt.fill;
      const wy = waterY(nt.x, nt.z, t, s);
      this.net.g.position.set(nt.x, lerp(wy - 0.1 + fill * 0.5, 0.9, lift), nt.z);
      const sq = lerp(1, 0.45, lift);
      this.net.g.scale.set(sq, lerp(1, 1.6, lift) * (0.7 + fill * 0.5), sq);
      this.net.floats.visible = lift < 0.5;
      (this.net.bag.material as THREE.MeshLambertMaterial).map = (nt.tear ?? 0) > 0.3 ? this.net.texTorn : this.net.texOk;
      this.net.bag.rotation.y = Math.sin(t * 0.7) * 0.05;
      this.net.fish.set(fill);
      this.net.g.rotation.z = (nt.tear ?? 0) * 0.12 * Math.sin(t * 9);
    }
    // leaping fish around the net
    const jp = st.jump ?? 0;
    this.jumpers.forEach((f, i) => {
      const ph = (t * 0.9 + i * 0.37) % 1;
      f.visible = !!nt && jp > 0.15 && i < jp * 8;
      if (!f.visible || !nt) return;
      const a = i * 2.4, d = 0.8 + ph * 1.5;
      const x = nt.x + Math.cos(a) * d, z = nt.z + Math.sin(a) * d * 0.8;
      f.position.set(x, waterY(x, z, t, s) + Math.sin(ph * Math.PI) * 1.2, z);
      f.rotation.set(0, -a, Math.cos(ph * Math.PI) * 1.1);
      f.scale.setScalar(1.1);
    });
    // ocean
    const pos = this.ocean.geometry.attributes.position as THREE.BufferAttribute;
    const B = this.oceanBase;
    for (let i = 0; i < pos.count; i++) pos.setY(i, waveH(B[i * 3], B[i * 3 + 2], t, s));
    pos.needsUpdate = true;
    this.ocean.geometry.computeVertexNormals();
    const om = this.ocean.material as THREE.ShaderMaterial;
    om.uniforms.uT.value = t; om.uniforms.uStorm.value = s; om.uniforms.uFlash.value = fl; om.uniforms.uNight.value = night;
    om.uniforms.fogColor.value.copy(fog.color); om.uniforms.fogNear.value = fog.near; om.uniforms.fogFar.value = fog.far;
    om.uniforms.uZen.value.copy(sm.uniforms.uZen.value); om.uniforms.uHor.value.copy(sm.uniforms.uHor.value);
    om.uniforms.uSun.value.copy(sm.uniforms.uSunDir.value);
    this.lantern.rotation.z = Math.sin(t * 2.2) * 0.2 * s;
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
    this.moon.lookAt(cam.position);
    // the sun (and its shadow box) follows the look point
    this.sun.target.position.copy(look);
    this.sun.position.copy(look).add(new THREE.Vector3(...spos).normalize().multiplyScalar(30));
    this.sun.target.updateMatrixWorld();
    // lantern = warm practical light at night
    const warmK = night > 0.5 ? 1 : 0.5;
    TONE.uWarmPos.value.copy(this.lantern.getWorldPosition(new THREE.Vector3()).applyMatrix4(cam.matrixWorldInverse));
    TONE.uWarmCol.value.set(2.1 * warmK, 1.05 * warmK, 0.32 * warmK); TONE.uWarmR.value = 4.5;
    // ---- sparkles ----
    const spk = st.sparkle;
    const spG = spk?.sea ? this.seaG : this.ship;
    this.sparks.forEach((sp2, i) => {
      sp2.visible = !!spk && spk.k > 0 && spk.k < 1;
      if (!spk || !sp2.visible) return;
      const a = (i / 7) * Math.PI * 2 + spk.k * 2, r = (0.25 + (i % 3) * 0.18) * (spk.s ?? 1) * (0.4 + spk.k);
      sp2.position.copy(spG.localToWorld(new THREE.Vector3(spk.at[0] + Math.cos(a) * r, spk.at[1] + Math.sin(a) * r * 0.8 + (i % 2) * 0.1 * (spk.s ?? 1), spk.at[2])));
      const life = Math.sin(Math.min(1, spk.k * 1.4 - (i % 4) * 0.08) * Math.PI);
      const sz = Math.max(0.001, life) * 0.45 * (spk.s ?? 1) * (0.7 + (i % 3) * 0.3);
      sp2.scale.set(sz, sz, 1);
    });
    // splash ring when sinking
    const spl = st.splash;
    this.splash.visible = !!spl && spl.k > 0;
    if (spl && this.splash.visible) {
      const sc2 = 0.7 + spl.k * 1.2;
      this.splash.scale.set(sc2, sc2, 1);
      this.splash.position.set(spl.x, waterY(spl.x, spl.z, t, s) + 0.06, spl.z);
      (this.splash.material as THREE.MeshBasicMaterial).opacity = 1 - spl.k * 0.5;
    }
    // ---- cast ----
    for (const [k, card] of Object.entries(this.cards)) {
      const a = st.cast[k];
      const blob = this.blobs[k], ring = this.rings[k];
      card.mesh.visible = !!a; blob.visible = false; ring.visible = false;
      if (!a) continue;
      const parent = a.s2 ? this.ship2 : (a.sea || a.gr) ? this.seaG : st.loc === 'hill' ? this.hill : this.ship;
      if (card.mesh.parent !== parent) parent.add(card.mesh);
      if (blob.parent !== parent) parent.add(blob);
      const wy = a.w ? waterY(a.x, a.z, t, s) - 0.04 : a.gr ? shoreY(a.x) : 0;
      card.mesh.position.set(a.x, wy + (a.y ?? 0), a.z);
      card.mesh.scale.setScalar(a.scale ?? 1);
      if (!a.sea && st.loc !== 'hill') { blob.visible = (a.y ?? 0) < 0.6 && !(a.y && a.y > 0.2); blob.position.set(a.x, wy + 0.02, a.z); }
      if (a.w && a.ring) { ring.visible = true; ring.position.set(a.x, waterY(a.x, a.z, t, s) + 0.04, a.z); const rs = 0.85 + 0.08 * Math.sin(t * 3 + a.x); ring.scale.set(rs, rs * 0.8, 1); }
      card.draw(a, t);
      card.face(cam);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3; stars?: number; night?: number};
const LOOKS: Record<string, Look> = {
  // deep navy moonlit night, warm lanterns on the ship (playbook rule 11)
  night: {lit: [0.95, 1.05, 1.4], shd: [0.26, 0.3, 0.6], tint: [0.86, 0.92, 1.1], side: [0.8, 0.85, 1.05], zen: [0.004, 0.009, 0.04], hor: [0.035, 0.06, 0.16], fog: '#16264a', fogNear: 45, fogFar: 300,
    cloud: [0.22, 0.28, 0.45], cloudAmt: 0.55, sunCol: [0.7, 0.8, 1.0], sunAmt: 0.9, sunDir: [-0.35, 0.32, -0.88], sunPos: [-9, 14, -10], stars: 1.0, night: 1, sat: 1.15},
  dusk: {lit: [1.6, 1.15, 0.9], shd: [0.42, 0.3, 0.62], tint: [1.04, 0.88, 0.84], zen: [0.22, 0.24, 0.58], hor: [1.0, 0.6, 0.38], fog: '#c98a7a', fogNear: 60, fogFar: 420, cloud: [1.0, 0.72, 0.6], cloudAmt: 0.75, sunCol: [1.0, 0.55, 0.3], sunAmt: 2.0, sunDir: [-0.25, 0.1, -0.96], sunPos: [-6, 7, -16], stars: 0.15},
  day: {lit: [1.55, 1.45, 1.28], shd: [0.5, 0.48, 0.8], tint: [1.0, 0.97, 0.95], zen: [0.12, 0.32, 0.82], hor: [0.62, 0.8, 0.96], fog: '#a8c4dd', fogNear: 70, fogFar: 460, cloud: [1.05, 1.05, 1.08], cloudAmt: 0.75, sunCol: [1.0, 0.92, 0.75], sunAmt: 1.2, sunDir: [-0.55, 0.62, 0.55], sunPos: [-12, 14, 11], stars: 0, sat: 1.15},
  // first light: violet-blue sky, peach horizon, glassy lake
  dawn: {lit: [1.45, 1.15, 1.05], shd: [0.36, 0.32, 0.66], tint: [1.0, 0.9, 0.92], zen: [0.12, 0.16, 0.42], hor: [1.0, 0.66, 0.5], fog: '#9a8aa8', fogNear: 60, fogFar: 400, cloud: [1.0, 0.75, 0.72], cloudAmt: 0.6, sunCol: [1.0, 0.6, 0.4], sunAmt: 1.6, sunDir: [0.3, 0.06, -0.95], sunPos: [6, 6, -16], stars: 0.25},
};

// ---------------- grades ----------------
const GRADE_NIGHT: GradeParams = {ky: [0, 0.09, 0.27, 0.57, 0.83, 0.94, 1], sat: [1.2, 1.25, 1.08], tintS: [0.05, -0.01], tintM: [0.02, -0.004], tintH: [-0.01, 0.01], vig: [0.24, 0.38]};
const GRADE_DAY: GradeParams = {ky: [0, 0.095, 0.27, 0.58, 0.84, 0.95, 1], sat: [1.18, 1.28, 1.12], tintS: [0.03, 0.0], tintM: [0, 0], tintH: [-0.01, 0.006], vig: [0.16, 0.42]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new WaterWorld(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, {widthNear: 4.2, widthFar: 2.6}),
    lens: new LensBlur({maxCoC: 34, nearScale: 1.0}),
    bloom: new BloomEffect({blendFunction: BlendFunction.ADD, intensity: 0.75, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 4, radius: 0.6}),
    tone: new ToneMappingEffect({mode: ToneMappingMode.NEUTRAL}),
    grade: new GradeEffect(GRADE_NIGHT, 1),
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
  fx.grade.set(s.mood === 'night' ? GRADE_NIGHT : GRADE_DAY);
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
      {text}
      {sub ? <div style={{fontSize: 60, color: '#fff', WebkitTextStroke: '9px #141014', marginTop: 8}}>{sub}</div> : null}
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const CatchEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: s.gray ? `grayscale(${s.gray}) contrast(1.15)` : undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
        {s.flash > 0 ? <AbsoluteFill style={{background: '#dfe8ff', opacity: s.flash * 0.35}} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.counter ? <POP text={String(s.counter.n)} sub={s.counter.label} k={s.counter.k} y={300} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
