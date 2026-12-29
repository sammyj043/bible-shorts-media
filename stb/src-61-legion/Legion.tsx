// Episode 61: the Gadarene demoniac, "My name is Legion" and the 2,000 swine (Mark 5:1-20). Built from Feed.tsx (ep 58, Catch engine):
// same Galilee lake + shore with the fishing boat; NEW tomb cliff with dark doorways + rolling stones, far town houses on the hill,
// ~300 inked billboard pigs that graze and then charge into the sea (pigRun), townspeople billboards that run down from the hill (townK),
// a Roman legion of billboard soldiers for the "Legion" gag, and a `chains` item in toon2-legion.ts.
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
import {drawChar, POSES2, CW, CH, SOLE, Costume, Face2} from './toon2';
import timing from '../../public/episodes/61-legion/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/61-legion/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const LEGION_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const END = LEGION_FRAMES / 30;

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
const bumpY = (x: number, z: number) => (x < -22 ? (Math.sin(x * 0.31 + z * 0.17) * 0.35 + Math.sin(z * 0.23) * 0.4) * Math.min(1, (-22 - x) / 8) * 0.6 : 0);
const gY = (x: number, z: number) => shoreY(x) + bumpY(x, z);

// ---------------- cast ----------------
const JESUS: Costume = {body: '#f4efe2', body2: '#e6d9bc', long: 1.6, sash: '#b8262f', hair: '#5a3b26', beard: '#5a3b26'};
const PETER: Costume = {body: '#2f5ba0', body2: '#f3f0ea', stripes: true, bandana: '#d23a35', long: 0.6, beard: '#3b2a20'};
const DISC1: Costume = {body: '#3d7a4e', body2: '#f1e2c0', cap: '#2f5ba0', beard: '#6b4429', long: 0.8};
const DISC2: Costume = {body: '#b23a33', body2: '#f3f0ea', stripes: true, bandana: '#2f5ba0', mustache: '#2c1a17', long: 0.7};
// the man from the tombs: wild (hide rags, tangled hair) and then healed (clean robe)
const WILD: Costume = {body: '#7a6248', fur: '#6e5a40', long: 1.0, hair: '#2a1a12', beard: '#2a1a12', belt: '#3a2a1a'};
const CALM: Costume = {body: '#f2ead6', body2: '#dfd0ae', long: 1.3, belt: '#3d7a6e', hair: '#2a1a12', beard: '#2a1a12', wrap: '#3d7a6e'};
const HERD1: Costume = {body: '#8a6a3a', body2: '#e9dcb8', long: 0.9, hood: '#5a4a2a', beard: '#4a3020'};
const HERD2: Costume = {body: '#6a7a3a', body2: '#efe2c4', long: 0.8, cap: '#8a3a2a', mustache: '#2c1a17'};
const SOLDIER: Costume = {body: '#b23a33', body2: '#d8b04a', long: 0.7, belt: '#5a3b26', helm: '#c9a24a', plume: '#c8423b'};
const CROWD_C: Costume[] = [
  {body: '#6a8f3a', body2: '#e9dcb8', long: 1.2, wrap: '#c8423b', beard: '#4a3020', belt: '#5a3b26'},
  {body: '#c86a8a', long: 1.5, hood: '#7a3e6a', lashes: true},
  {body: '#3f6fa8', body2: '#f1e6c8', long: 1.2, wrap: '#e0b040', mustache: '#2c1a17'},
  {body: '#b0743a', long: 1.4, hood: '#e8dcc0', lashes: true},
  {body: '#7d5aa6', body2: '#efe2c4', long: 1.1, hair: '#2c1a17', beard: '#2c1a17', belt: '#c99a3a'},
  {body: '#d8b04a', long: 1.5, hood: '#3d7a6e', lashes: true},
  {body: '#9a4a3a', stripes: true, body2: '#f0e4c8', long: 1.1, cap: '#3d5a8a', beard: '#6b4429'},
  {body: '#c8423b', body2: '#f3e3c3', long: 0.6, hair: '#2c1a17'},
  {body: '#4f8a8a', body2: '#efe2c4', long: 1.2, hair: '#5a3b26', beard: '#5a3b26', wrap: '#d98a2e'},
  {body: '#e0e0d0', long: 1.5, hood: '#b23a33', lashes: true},
];

// ---------------- shot state ----------------
// sea: card lives in the (non-rocking) sea group, y is added on top of the water surface (w = stands on the water)
type CastSt = {flip?: boolean; s2?: boolean; gr?: boolean; x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; sea?: boolean; w?: boolean; scale?: number; ring?: number};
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
  mob?: 'town' | 'scared' | 'plead' | 'happy'; townK?: number; pigs?: number; pigRun?: number; legion?: number; shipX?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'deck', mood: 'night', storm: 0.5, flash: 0, shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// ---- layout (shore group = world coords): the boat (ship group) lies off the beach at x 0; water's edge ~x -11;
// tombs cut in a rock face at x -34, z 13..22; the herd grazes up the slope at x -23..-33, z -12..-27; town houses far up the hill at x -58, z -32
const J0 = {x: -15.5, z: 2.4};
const MAN = {x: -15.3, z: 3.65};
const SITP = {x: -15.4, z: 3.35};
const TD = {x: -33.0, z: 17.5}; // the tomb door he runs out of
const C = (p: {x: number; z: number}, o: Partial<CastSt> = {}): CastSt => ({x: p.x, z: p.z, gr: true, pose: 'stand', face: 'neutral', seed: 1, ...o});
const G = (x: number, z: number, o: Partial<CastSt> = {}): CastSt => ({x, z, gr: true, pose: 'stand', face: 'neutral', seed: 1, ...o});
const JC = (o: Partial<CastSt> = {}): CastSt => C(J0, {face: 'calm', seed: 7, look: -0.3, ...o});
const WILDC = (o: Partial<CastSt> = {}): CastSt => C(MAN, {pose: 'kneel', face: 'scared', seed: 12, item: 'chains', look: 0.4, ...o});
const CALMC = (o: Partial<CastSt> = {}): CastSt => C(SITP, {pose: 'sit', face: 'calm', seed: 12, look: 0.3, ...o});
const DISC = (f: Face2 = 'neutral', o: Partial<CastSt> = {}): Record<string, CastSt> => ({d1: G(-17.0, 1.2, {seed: 4, face: f, ...o}), d2: G(-17.5, 0.1, {seed: 5, face: f, ...o}), d3: G(-16.6, -0.7, {seed: 6, face: f, ...o})});
const TOWN = (f: Face2, pose = 'stand', o: Partial<CastSt> = {}): Record<string, CastSt> => ({c1: G(-18.9, 5.0, {seed: 21, face: f, pose, look: 0.5, ...o}), c2: G(-19.3, 6.1, {seed: 22, face: f, pose, look: 0.5, ...o}), c4: G(-19.8, 4.0, {seed: 24, face: f, pose, look: 0.5, ...o})});
// camera with heights relative to the ground under each point
const R3 = (p: V3): V3 => [p[0], gY(p[0], p[2]) + p[1], p[2]];
const CAM = (t: number, keys: [number, V3][], look: V3, fov = 44, roll = 0) => ({pos: R3(kf(t, keys)), look: R3(look), fov, roll});
const ABS = (t: number, keys: [number, V3][], look: V3, fov = 46, roll = 0) => ({pos: kf(t, keys), look, fov, roll});
const D = (o: Partial<State>): State => base({loc: 'shore', mood: 'day', storm: 0.08, pigs: 1, pigRun: 0, ...o});
const POPY = (t: number, at: number, text: string, sub?: string, color?: string) => (t >= at ? {text, sub, k: k01(t, at, at + 0.6), color} : undefined);
const RUN = (t: number) => k01(t, W('7:And') - 0.2, W('7:sea') + 0.9); // the herd's charge: 0 grazing .. 1 all in the sea

// ===== 0. HOOK: the herd mid-charge into the sea, then the town tells Jesus to go
sh(0, (t) => D({coc: 0, pigRun: lerp(0.5, 0.66, k01(t, 0, W('0:And'))), pop: {text: '2,000 PIGS', sub: 'INTO THE SEA', k: Math.max(0.3, k01(t, 0, 0.6))},
  cam: CAM(t, [[0, [-12.6, 1.5, -10.5]], [W('0:And'), [-12.9, 1.7, -11.6]]], [-16.5, 0.5, -17.5], 46, -3)}));
sh(W('0:And'), (t) => D({coc: 8, mob: 'plead', ref: 'MARK 5:17', pop: POPY(t, W('0:leave'), 'PLEASE LEAVE', undefined, '#ffffff'), pigs: 0,
  cam: CAM(t, [[W('0:And'), [-11.6, 1.4, 1.6]], [W('1:You'), [-11.9, 1.4, 2.0]]], [-16.4, 1.0, 3.2], 44),
  cast: {jesus: JC({look: -0.5}), ...TOWN('worried', 'plead')}}));
// ===== 1. Jesus steps off a boat; a man comes running out of a graveyard
sh(W('1:You'), (t) => { const k = k01(t, W('1:You') - 0.3, W('1:man'));
  return D({coc: 5, pigs: 0, ref: 'MARK 5:1',
    cam: CAM(t, [[W('1:You'), [-16.6, 1.2, 5.4]], [W('1:man'), [-16.9, 1.25, 5.0]]], [lerp(-11.8, -13.6, k), 1.0, 1.9], 44),
    cast: {jesus: G(lerp(-11.6, -13.6, k), 1.9, {motion: 'walk', face: 'calm', seed: 7, look: 0.5}), d1: G(lerp(-10.9, -12.6, k), 0.5, {motion: 'walk', seed: 4, look: 0.5}), d2: G(lerp(-10.6, -12.2, k), 3.0, {motion: 'walk', seed: 5, look: 0.5})}}); });
sh(W('1:man'), (t) => { const k = k01(t, W('1:man') - 0.2, W('2:Nobody'));
  return D({coc: 0, pigs: 0, pop: POPY(t, W('1:graveyard'), 'THE TOMBS', undefined, '#ffffff'),
    cam: CAM(t, [[W('1:man'), [-26.2, 1.5, 19.6]], [W('2:Nobody'), [-25.4, 1.45, 18.6]]], [lerp(-31.6, -28.4, k), 1.1, lerp(17.2, 16.1, k)], 46, 2),
    cast: {man: G(lerp(TD.x + 0.5, -27.8, k), lerp(TD.z, 16.0, k), {motion: 'run', pose: 'scared', face: 'yell', seed: 12, item: 'chains', look: 0.5})}}); });
// ===== 2. nobody could hold him, not even chains
sh(W('2:Nobody'), (t) => D({coc: 8, pigs: 0, ref: 'MARK 5:4',
  cam: CAM(t, [[W('2:Nobody'), [-25.6, 1.45, 13.2]], [W('2:chains'), [-25.9, 1.45, 13.5]]], [-29.4, 1.05, 15.6], 44),
  cast: {man: G(-29.6, 15.9, {pose: 'fists', face: 'yell', seed: 12, item: 'chains', look: 0.5, motion: 'shake'}), c5: G(-29.0, 13.9, {pose: 'cower', face: 'scared', seed: 25, look: -0.5}), c7: G(-30.4, 17.6, {pose: 'scared', face: 'scared', seed: 27, look: -0.5})}}));
sh(W('2:chains'), (t) => D({coc: 11, pigs: 0, pop: POPY(t, W('2:chains'), 'CHAINS', 'NOT ENOUGH', '#ffffff'),
  cam: CAM(t, [[W('2:chains'), [-27.3, 1.35, 16.2]], [W('2:snapped'), [-27.5, 1.35, 16.1]]], [-29.6, 1.25, 15.9], 42, 3),
  cast: {man: G(-29.6, 15.9, {pose: 'armsUp', face: 'yell', seed: 12, item: 'chains', look: 0.5})}}));
sh(W('2:snapped'), (t) => D({coc: 10, pigs: 0, shake: shakeAt(t, W('2:snapped')), pop: POPY(t, W('2:snapped'), 'SNAP!'),
  cam: CAM(t, [[W('2:snapped'), [-26.6, 0.9, 15.4]], [W('3:Jesus'), [-26.9, 0.95, 15.5]]], [-29.6, 1.3, 15.9], 46, -4),
  cast: {man: G(-29.6, 15.9, {pose: 'cheer', face: 'yell', seed: 12, item: 'chains', look: 0.5, motion: 'shake'})}}));
// ===== 3. Jesus asks him one question (the man has run to him and fallen at his feet, v6)
sh(W('3:Jesus'), (t) => D({coc: 6, pigs: 0, ref: 'MARK 5:6',
  cam: CAM(t, [[W('3:Jesus'), [-11.6, 1.4, 3.2]], [W('4:What'), [-12.0, 1.35, 3.3]]], [-15.4, 0.95, 3.25], 44),
  cast: {jesus: JC(), man: WILDC(), ...DISC('worried')}}));
// ===== 4. What is thy name?
sh(W('4:What'), (t) => D({coc: 11, pigs: 0, ref: 'MARK 5:9',
  cam: CAM(t, [[W('4:What'), [-13.0, 1.45, 1.7]], [W('5:My'), [-13.2, 1.45, 1.8]]], [-15.5, 1.27, 2.45], 42),
  cast: {jesus: JC({talk: talk(t), look: -0.5}), man: WILDC()}}));
// ===== 5. My name is Legion: for we are many
sh(W('5:My'), (t) => D({coc: 11, pigs: 0,
  cam: CAM(t, [[W('5:My'), [-13.1, 0.95, 4.4]], [W('5:Legion'), [-13.3, 0.95, 4.3]]], [-15.3, 0.78, 3.65], 42),
  cast: {man: WILDC({talk: talk(t), face: 'yell'})}}));
sh(W('5:Legion'), (t) => D({coc: 11, pigs: 0, shake: shakeAt(t, W('5:Legion'), 3, 0.6), pop: POPY(t, W('5:Legion'), 'LEGION', 'FOR WE ARE MANY', '#ff6a4a'),
  cam: CAM(t, [[W('5:Legion'), [-13.5, 0.85, 3.2]], [W('6:Legion'), [-13.9, 0.85, 3.3]]], [-15.3, 0.8, 3.65], 42, 4),
  cast: {man: WILDC({talk: talk(t), face: 'angry'})}}));
// ===== 6. Legion. Like a Roman army. (a Roman legion fills the beach behind him)
sh(W('6:Legion'), (t) => D({coc: 3, pigs: 0, legion: 1, pop: POPY(t, W('6:Roman'), 'ROMAN LEGION', 'THOUSANDS OF SOLDIERS'),
  cam: CAM(t, [[W('6:Legion'), [-11.8, 1.3, 5.2]], [W('7:The'), [-11.7, 1.6, 5.9]]], [-16.1, 1.0, 3.6], 46),
  cast: {man: WILDC({face: 'angry'})}}));
// ===== 7. the spirits beg to go into the pigs; Jesus lets them; 2,000 pigs charge into the sea
sh(W('7:The'), (t) => D({coc: 0, pop: POPY(t, W('7:herd'), 'A HERD OF PIGS'), ref: 'MARK 5:11',
  cam: CAM(t, [[W('7:The'), [-15.5, 3.4, -6.5]], [W('7:Jesus'), [-16.5, 3.8, -7.5]]], [-28, 0.2, -19.5], 46),
  cast: {h1: G(-24.2, -9.6, {pose: 'stand', item: 'staff', seed: 31, face: 'calm', look: -0.4}), h2: G(-25.6, -11.2, {pose: 'stand', item: 'staff', seed: 32, face: 'neutral', look: -0.4})}}));
sh(W('7:Jesus'), (t) => D({coc: 10, pop: POPY(t, W('7:lets'), 'GO.', undefined, '#ffffff'),
  cam: CAM(t, [[W('7:Jesus'), [-13.0, 1.45, 3.1]], [W('7:And'), [-13.2, 1.45, 3.3]]], [-15.5, 1.27, 2.4], 42, -2),
  cast: {jesus: JC({pose: 'point', look: -0.6}), man: WILDC({pose: 'cower', face: 'scared'})}}));
sh(W('7:And'), (t) => D({coc: 0, pigRun: RUN(t), pop: POPY(t, W('7:two'), '2,000'),
  cam: CAM(t, [[W('7:And'), [-17.5, 3.0, -4.0]], [W('7:charge'), [-17.0, 2.6, -5.5]]], [-25, 0.3, -18], 46, 3),
  cast: {h1: G(-24.2, -9.6, {pose: 'scared', item: 'staff', seed: 31, face: 'shock', look: -0.4}), h2: G(-25.6, -11.2, {pose: 'scared', seed: 32, face: 'shock', look: -0.4})}}));
sh(W('7:charge'), (t) => D({coc: 4, pigRun: RUN(t),
  cam: CAM(t, [[W('7:charge'), [-14.2, 0.55, -13.0]], [W('7:into#2'), [-14.0, 0.6, -12.4]]], [-20.0, 0.5, -17.8], 44, -5)}));
sh(W('7:into#2'), (t) => D({coc: 0, pigRun: RUN(t), counter: {n: Math.round(lerp(400, 2000, k01(t, W('7:into#2'), W('8:But')))), label: 'PIGS', k: k01(t, W('7:into#2'), W('7:into#2') + 0.6)}, ref: 'MARK 5:13',
  cam: CAM(t, [[W('7:into#2'), [-13.6, 2.4, -3.5]], [W('8:But'), [-13.4, 2.8, -2.6]]], [-8.5, -0.6, -15.5], 46, 2)}));
// ===== 8. But here's the weird part (gray freeze on the two of them)
sh(W('8:But'), (t) => D({coc: 9, pigs: 0, gray: 1, question: k01(t, W('8:weird'), W('8:weird') + 0.6),
  cam: CAM(t, [[W('8:But'), [-11.8, 1.35, 3.1]], [W('9:The'), [-12.2, 1.32, 3.3]]], [-15.4, 0.95, 3.25], 44, -3),
  cast: {jesus: JC(), man: WILDC({face: 'calm', pose: 'kneel'})}}));
// ===== 9. the town comes running; the wild man is sitting, dressed, calm
sh(W('9:The'), (t) => D({coc: 0, pigs: 0, mob: 'town', townK: k01(t, W('9:The') - 0.4, W('9:there') + 0.3), ref: 'MARK 5:14',
  cam: CAM(t, [[W('9:The'), [-14.6, 1.7, 9.6]], [W('9:there'), [-14.2, 1.6, 9.0]]], [-24.0, 1.1, 2.0], 46)}));
sh(W('9:there'), (t) => D({coc: 6, pigs: 0, mob: 'town', ref: 'MARK 5:15',
  cam: CAM(t, [[W('9:there'), [-11.5, 1.3, 3.4]], [W('9:Sitting'), [-11.8, 1.3, 3.2]]], [-15.4, 0.9, 3.0], 44),
  cast: {jesus: JC(), man2: CALMC(), ...DISC('calm')}}));
sh(W('9:Sitting'), (t) => D({coc: 11, pigs: 0, mob: 'town', pop: POPY(t, W('9:Sitting'), 'SITTING'),
  cam: CAM(t, [[W('9:Sitting'), [-12.6, 0.95, 4.4]], [W('9:Dressed'), [-12.8, 0.95, 4.3]]], [-15.4, 0.85, 3.35], 42),
  cast: {man2: CALMC()}}));
sh(W('9:Dressed'), (t) => D({coc: 11, pigs: 0, mob: 'town', pop: POPY(t, W('9:Dressed'), 'DRESSED'),
  cam: CAM(t, [[W('9:Dressed'), [-12.5, 0.85, 2.7]], [W('9:Totally'), [-12.7, 0.88, 2.8]]], [-15.4, 0.8, 3.35], 42, 3),
  cast: {man2: CALMC({face: 'smug'})}}));
sh(W('9:Totally'), (t) => D({coc: 11, pigs: 0, mob: 'town', pop: POPY(t, W('9:calm'), 'CALM'),
  cam: CAM(t, [[W('9:Totally'), [-12.6, 1.0, 3.7]], [W('10:And'), [-12.9, 1.0, 3.6]]], [-15.4, 0.88, 3.3], 42),
  cast: {man2: CALMC({face: 'calm'}), jesus: JC()}}));
// ===== 10. and that's what scares them
sh(W('10:And'), (t) => D({coc: 10, pigs: 0, mob: 'scared', pop: POPY(t, W('10:scares'), 'AFRAID', undefined, '#ffffff'),
  cam: CAM(t, [[W('10:And'), [-16.4, 1.45, 6.6]], [W('11:Not'), [-16.6, 1.45, 6.3]]], [-19.0, 1.2, 5.0], 42),
  cast: {...TOWN('scared', 'scared')}}));
// ===== 11. not the wild man; the calm one, sitting with Jesus
sh(W('11:Not'), (t) => D({coc: 4, pigs: 0, mob: 'scared',
  cam: CAM(t, [[W('11:Not'), [-12.4, 1.9, 0.2]], [W('11:calm'), [-12.1, 1.8, 0.8]]], [-17.2, 0.9, 4.2], 46, 2),
  cast: {jesus: JC(), man2: CALMC(), ...TOWN('scared', 'cower'), ...DISC('calm')}}));
sh(W('11:calm'), (t) => D({coc: 9, pigs: 0, mob: 'scared',
  cam: CAM(t, [[W('11:calm'), [-12.0, 1.25, 3.3]], [W('12:So'), [-12.3, 1.25, 3.2]]], [-15.45, 0.95, 2.95], 44),
  cast: {jesus: JC(), man2: CALMC({face: 'grin'})}}));
// ===== 12. so they beg Jesus to leave. And he does.
sh(W('12:So'), (t) => D({coc: 8, pigs: 0, mob: 'plead', pop: POPY(t, W('12:leave'), 'PLEASE LEAVE', undefined, '#ffffff'), ref: 'MARK 5:17',
  cam: CAM(t, [[W('12:So'), [-11.6, 1.4, 1.6]], [W('12:And'), [-11.9, 1.4, 2.0]]], [-16.4, 1.0, 3.2], 44),
  cast: {jesus: JC({look: -0.5}), ...TOWN('worried', 'plead')}}));
sh(W('12:And'), (t) => { const k = k01(t, W('12:And'), W('13:The'));
  return D({coc: 5, pigs: 0, mob: 'town',
    cam: CAM(t, [[W('12:And'), [-17.4, 1.35, -0.4]], [W('13:The'), [-17.1, 1.35, -0.6]]], [lerp(-14.6, -13.2, k), 1.0, 1.9], 44),
    cast: {jesus: G(lerp(-14.6, -13.0, k), 1.9, {motion: 'walk', face: 'calm', seed: 7, look: 0.5}), d1: G(lerp(-13.6, -12.0, k), 0.5, {motion: 'walk', seed: 4, look: 0.5})}}); });
// ===== 13. the man begs to come along. But Jesus says no.
sh(W('13:The'), (t) => D({coc: 9, pigs: 0, ref: 'MARK 5:18',
  cam: CAM(t, [[W('13:The'), [-15.0, 1.35, -2.6]], [W('13:But'), [-15.2, 1.35, -2.4]]], [-13.3, 1.0, 1.4], 44),
  cast: {jesus: G(-12.8, 1.7, {face: 'calm', seed: 7, look: -0.4}), man2: G(-13.8, 1.1, {pose: 'plead', face: 'worried', seed: 12, look: 0.5})}}));
sh(W('13:But'), (t) => D({coc: 11, pigs: 0,
  cam: CAM(t, [[W('13:But'), [-15.3, 1.45, 0.6]], [W('14:Go'), [-15.1, 1.45, 0.7]]], [-12.8, 1.27, 1.7], 42),
  cast: {jesus: G(-12.8, 1.7, {face: 'calm', seed: 7, look: -0.5})}}));
// ===== 14. Go home to thy friends, and tell them
sh(W('14:Go'), (t) => D({coc: 11, pigs: 0, pop: POPY(t, W('14:home'), 'GO HOME'), ref: 'MARK 5:19',
  cam: CAM(t, [[W('14:Go'), [-15.4, 1.4, 1.2]], [W('14:tell'), [-15.6, 1.4, 1.1]]], [-12.8, 1.27, 1.7], 42, 2),
  cast: {jesus: G(-12.8, 1.7, {pose: 'bless', face: 'calm', seed: 7, look: -0.5, talk: talk(t)})}}));
sh(W('14:tell'), (t) => D({coc: 10, pigs: 0, pop: POPY(t, W('14:tell'), 'AND TELL THEM'),
  cam: CAM(t, [[W('14:tell'), [-11.0, 1.4, -0.6]], [W('15:Two'), [-11.2, 1.4, -0.4]]], [-13.8, 1.27, 1.1], 42, -2),
  cast: {jesus: G(-12.8, 1.7, {pose: 'bless', face: 'calm', seed: 7, look: -0.5, talk: talk(t)}), man2: G(-13.8, 1.1, {pose: 'hands', face: 'grin', seed: 12, look: 0.5})}}));
// ===== 15. ENDING: callback; the boat sails; the man tells everyone
sh(W('15:Two'), (t) => D({coc: 0, pigs: 0, pop: POPY(t, W('15:Two'), '2,000 PIGS'), shipX: 4,
  cam: CAM(t, [[W('15:Two'), [-12.4, 2.2, -8.0]], [W('15:The#2'), [-12.6, 2.6, -8.5]]], [-6.5, -0.8, -16.0], 46)}));
sh(W('15:The#2'), (t) => D({coc: 0, pigs: 0, mob: 'town', shipX: lerp(6, 14, k01(t, W('15:The#2'), W('15:So'))),
  cam: CAM(t, [[W('15:The#2'), [-23.5, 2.4, 6.8]], [W('15:So'), [-24.2, 2.8, 7.4]]], [-12, 0.2, 2.0], 46),
  cast: {man2: G(-16.0, 2.4, {pose: 'wave', face: 'grin', seed: 12, look: 0.5})}}));
sh(W('15:So'), (t) => D({coc: 8, pigs: 0, mob: 'happy', shipX: 18,
  cam: CAM(t, [[W('15:So'), [-16.6, 1.45, 2.4]], [W('15:who'), [-16.9, 1.45, 2.6]]], [-19.7, 1.15, 4.6], 44),
  cast: {man2: G(-19.3, 3.9, {pose: 'welcome', face: 'laugh', seed: 12, look: 0.5, talk: talk(t)}), ...TOWN('shock', 'stand', {look: -0.5})}}));
sh(W('15:who'), (t) => D({coc: 0, pigs: 0, mob: 'happy', shipX: 20, ref: 'MARK 5:20', pop: POPY(t, W('15:told'), 'TOLD EVERYONE'),
  cam: CAM(t, [[W('15:who'), [-14.8, 2.0, 0.2]], [END, [-13.4, 4.5, -2.0]]], [-20.5, 0.9, 5.2], 46),
  cast: {man2: G(-19.3, 3.9, {pose: 'welcome', face: 'laugh', seed: 12, look: 0.5}), ...TOWN('grin', 'stand', {look: -0.5})}}));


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

// an inked side-view pig (faces +x), legs in two frames; v = colour variant
function pigCanvas(v: number, fr: number) {
  const c = document.createElement('canvas'); c.width = 368; c.height = 230; const g = c.getContext('2d')!;
  const body = ['#f2a8b6', '#e4919f', '#f6bcc4'][v], dark = ['#c97786', '#b86a78', '#d6939e'][v];
  g.lineJoin = 'round'; g.lineCap = 'round'; const INK = '#2c1a17';
  // legs
  const legs = fr ? [[110, 12], [150, -10], [235, -12], [270, 10]] : [[110, -8], [150, 10], [235, 12], [270, -8]];
  for (const [x, sw] of legs) { g.strokeStyle = INK; g.lineWidth = 26; g.beginPath(); g.moveTo(x, 150); g.lineTo(x + sw, 214); g.stroke(); g.strokeStyle = dark; g.lineWidth = 14; g.stroke(); g.fillStyle = INK; g.fillRect(x + sw - 10, 208, 20, 12); }
  // tail curl
  g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(70, 105); g.bezierCurveTo(40, 95, 44, 70, 60, 74); g.bezierCurveTo(74, 78, 60, 96, 46, 88); g.stroke();
  // body
  g.fillStyle = body; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.ellipse(180, 118, 118, 62, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = dark; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(180, 150, 100, 26, 0, 0, Math.PI); g.fill(); g.globalAlpha = 1;
  if (v === 2) { g.fillStyle = '#7a4a3a'; for (const [x, y, r] of [[150, 100, 22], [205, 128, 16], [120, 130, 12]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0.3, 0, 7); g.fill(); } }
  g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.arc(180, 108, 70, 3.6, 5.0); g.stroke();
  // head
  g.fillStyle = body; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.ellipse(292, 96, 50, 46, 0, 0, 7); g.fill(); g.stroke();
  // ear
  g.fillStyle = dark; g.beginPath(); g.moveTo(268, 60); g.lineTo(290, 26); g.lineTo(306, 62); g.closePath(); g.fill(); g.stroke();
  // snout
  g.fillStyle = '#f7c2cb'; g.beginPath(); g.ellipse(338, 106, 18, 24, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.ellipse(334, 98, 3.5, 6, 0, 0, 7); g.ellipse(342, 114, 3.5, 6, 0, 0, 7); g.fill();
  // eye
  g.beginPath(); g.ellipse(304, 84, 6, 9, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(306, 81, 2.4, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(294, 70); g.lineTo(312, 74); g.stroke();
  return c;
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
    const bump = bumpY(x, z);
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
    o.position.set(x, gY(x, z) + 0.02, z); o.scale.y = 0.55; g.add(o);
  }
  // rocks at the water's edge (away from the cast spots)
  const rockM = lam({color: '#8d8272'}), moss = lam({color: '#5c7a3a'});
  for (const [x, z, s] of [[-11.6, 14, 0.9], [-12.4, 17, 0.6], [-11.2, -12, 0.8], [-12.6, -15, 1.1], [-14, -21, 0.7], [-13.2, 22, 1.0]] as V3[]) {
    const o = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), rockM); o.position.set(x, shoreY(x) + s * 0.25, z); o.scale.set(1.3, 0.7, 1); o.castShadow = true; g.add(o);
    const mo = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.5, 1), moss); mo.position.set(x - 0.2, shoreY(x) + s * 0.6, z + 0.1); mo.scale.set(1.2, 0.35, 1); g.add(mo);
  }
  // nets drying on poles
  const wood = lam({color: '#7a4a28'});
  for (const [x, z] of [[-19.5, 27.5], [-19.5, 31.5]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.2, 8), wood); p.position.set(x, shoreY(x) + 1.1, z); p.castShadow = true; g.add(p); }
  const drape = (x: number, z0: number, z1: number) => {
    const ng = new THREE.PlaneGeometry(z1 - z0, 1.6, 16, 6); const np = ng.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < np.count; i++) { const u = np.getX(i) / (z1 - z0) + 0.5; np.setY(i, np.getY(i) - Math.sin(u * Math.PI) * 0.35); np.setZ(i, Math.sin(u * 9) * 0.05); }
    const n = new THREE.Mesh(ng, lam({map: netTex(false), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide}));
    n.rotation.y = Math.PI / 2; n.position.set(x, shoreY(x) + 1.3, (z0 + z1) / 2); g.add(n);
  };
  drape(-19.5, 27.5, 31.5);
  // an upturned small boat on the sand
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 4.2, 16, 1, false, 0, Math.PI), lam({map: planks('#7a4526', '#1d0d06', 5, 17, [1, 2])}));
  hb.rotation.z = Math.PI / 2; hb.rotation.y = 0.3; hb.position.set(-18.5, shoreY(-18.5) + 0.05, 12); hb.castShadow = true; g.add(hb);
  // olive / palm-like trees inland
  const trunk = lam({color: '#6b4a2e'}), leaf = lam({color: '#4f8a3a'}), leaf2 = lam({color: '#3d7032'});
  for (let k = 0; k < 26; k++) {
    const x = -27 - r() * 26, z = (r() - 0.5) * 110; if (Math.abs(z) < 44) continue;
    const y0 = gY(x, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.4, 8), trunk); tr.position.set(x, y0 + 1.2, z); tr.castShadow = true; g.add(tr);
    for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + r() * 0.4, 1), j % 2 ? leaf : leaf2); b.position.set(x + (r() - 0.5) * 0.9, y0 + 2.7 + r() * 0.5, z + (r() - 0.5) * 0.9); b.scale.y = 0.7; b.castShadow = true; g.add(b); }
  }
  // rocks + bushes around Jesus' seat up the slope
  const rk = lam({color: '#9a8b78'}), bu = lam({color: '#3f6b33'}), bu2 = lam({color: '#5a8a3a'});
  for (const [x, z, sz, m] of [[-44.2, 0.6, 0.8, 0], [-44.6, -2.6, 0.6, 1], [-43.8, 3.4, 0.7, 1], [-45.5, 1.8, 0.5, 0], [-43.4, -4.6, 0.55, 2], [-46.5, -1.0, 0.9, 1], [-44.0, 6.0, 0.6, 2], [-43.6, -7.2, 0.7, 0]] as [number, number, number, number][]) {
    const o = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 1), m === 0 ? rk : m === 1 ? bu : bu2); o.position.set(x, gY(x, z) + sz * 0.3, z); o.scale.y = 0.7; o.castShadow = true; g.add(o);
  }
  // wild flowers on the grass
  const M4 = new THREE.Matrix4(); const fgeo = new THREE.SphereGeometry(0.06, 5, 4);
  for (const c of ['#f4d23a', '#ffffff', '#e05a7a', '#b07ad8', '#f4a03a']) {
    const fl = new THREE.InstancedMesh(fgeo, lam({color: c}), 180);
    for (let k = 0; k < 180; k++) { const x = -23 - r() * 30, z = (r() - 0.5) * 80; M4.makeTranslation(x, gY(x, z) + 0.04, z); fl.setMatrixAt(k, M4); }
    g.add(fl);
  }
  // ---- the tombs: a rock face with cut doorways, rolling stones, thorn scrub (Mark 5:2-5) ----
  {
    const rr2 = rndm(303);
    const rockC = new THREE.Color('#a8957a'), rockD = new THREE.Color('#7d6b56'), mossC = new THREE.Color('#6f8a45');
    const cg = new THREE.BoxGeometry(4, 4.2, 13, 8, 10, 26); const cp = cg.attributes.position as THREE.BufferAttribute; const cc = new Float32Array(cp.count * 3);
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      const front = x > 1.95; const n = Math.sin(y * 2.1 + z * 0.9) * 0.18 + Math.sin(z * 2.7 - y * 1.3) * 0.12 + (rr2() - 0.5) * 0.08;
      if (!front) { cp.setX(i, x + n * 2.2); cp.setZ(i, z + n); } else cp.setX(i, x + n * 0.35);
      if (y > 2.0) cp.setY(i, y + Math.sin(z * 0.8) * 0.5 + rr2() * 0.3);
      const col = rockC.clone().lerp(rockD, 0.5 + 0.5 * Math.sin(y * 3.1 + z * 0.4)).lerp(mossC, y > 1.9 ? 0.6 : 0);
      col.offsetHSL(0, 0, (rr2() - 0.5) * 0.05); cc.set([col.r, col.g, col.b], i * 3);
    }
    cg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); cg.computeVertexNormals();
    const cliff = new THREE.Mesh(cg, lam({vertexColors: true})); cliff.position.set(-36.0, gY(-34, 17.5) + 1.7, 17.5); cliff.castShadow = cliff.receiveShadow = true; g.add(cliff);
    // strata ink lines across the face
    const lineM = new THREE.MeshBasicMaterial({color: '#4a3a2c'});
    for (const [y, z0, z1] of [[0.55, 11.4, 15.6], [1.35, 12.2, 23.4], [2.4, 11.2, 19.0], [3.1, 15.5, 23.6]] as V3[]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, z1 - z0), lineM); l.position.set(-33.95, gY(-34, 17.5) + y - 0.4, (z0 + z1) / 2); g.add(l); }
    // doorways (arched dark openings) + rolling stones
    const arch = new THREE.Shape(); arch.moveTo(-0.55, 0); arch.lineTo(-0.55, 1.05); arch.absarc(0, 1.05, 0.55, Math.PI, 0, true); arch.lineTo(0.55, 0); arch.lineTo(-0.55, 0);
    const doorM = new THREE.MeshBasicMaterial({color: '#1c120c'}), frameM = lam({color: '#c8b494'}), stoneM = lam({color: '#9c8a72'});
    for (const [z, stone] of [[14.2, 1], [17.5, 0], [20.8, 1]] as [number, number][]) {
      const y0 = gY(-33.9, z) - 0.15;
      const fr = new THREE.Mesh(new THREE.ShapeGeometry(arch), frameM); fr.scale.set(1.28, 1.14, 1); fr.rotation.y = Math.PI / 2; fr.position.set(-33.86, y0 - 0.05, z); g.add(fr);
      const d = new THREE.Mesh(new THREE.ShapeGeometry(arch), doorM); d.rotation.y = Math.PI / 2; d.position.set(-33.8, y0, z); d.layers.set(NOINK); g.add(d);
      if (stone) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.28, 26), stoneM); st.rotation.z = Math.PI / 2; st.position.set(-33.55, y0 + 0.78, z + 1.2); st.castShadow = true; g.add(st);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 26), lam({color: '#6a5a46'})); rim.rotation.y = Math.PI / 2; rim.position.set(-33.4, y0 + 0.78, z + 1.2); g.add(rim); }
    }
    // boulders hiding the cliff ends, thorn scrub, a few loose stones
    const bM = lam({color: '#9a8a72'}), thM = lam({color: '#5a6a34'}), thM2 = lam({color: '#7a7a3a'});
    for (const [x, z, sz] of [[-34.6, 10.6, 1.4], [-35.2, 24.4, 1.6], [-33.4, 11.2, 0.7], [-33.2, 23.8, 0.8], [-36.5, 9.5, 1.8], [-36.8, 25.6, 1.9]] as V3[]) { const o = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 1), bM); o.position.set(x, gY(x, z) + sz * 0.35, z); o.scale.set(1.1, 0.75, 1); o.castShadow = true; g.add(o); }
    for (let k = 0; k < 16; k++) { const x = -27 - rr2() * 6, z = 11 + rr2() * 13; if (Math.abs(z - 16) < 1.6 && x > -31) continue; const o = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + rr2() * 0.3, 1), k % 2 ? thM : thM2); o.position.set(x, gY(x, z) + 0.12, z); o.scale.y = 0.6; o.castShadow = true; g.add(o); }
  }
  // ---- the town of the Gadarenes up the hill ----
  {
    const rr3 = rndm(404); const walls = ['#e8d8b8', '#dcc6a0', '#f0e2c4', '#d8b88e'];
    for (let k = 0; k < 18; k++) {
      const x = -54 - rr3() * 12, z = -26 - rr3() * 18, w = 2.4 + rr3() * 2, h = 2 + rr3() * 1.6, d = 2.4 + rr3() * 1.8;
      const hs = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam({color: walls[k % 4]})); hs.position.set(x, gY(x, z) + h / 2 - 0.3, z); hs.castShadow = hs.receiveShadow = true; g.add(hs);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.18, d + 0.3), lam({color: '#9a7a52'})); rf.position.set(x, gY(x, z) + h - 0.2, z); g.add(rf);
      const dr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), new THREE.MeshBasicMaterial({color: '#3a2418'})); dr.rotation.y = Math.PI / 2; dr.position.set(x + w / 2 + 0.02, gY(x, z) + 0.3, z); g.add(dr);
    }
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
  mob: THREE.Mesh[] = []; mobMat!: Record<string, THREE.Material[]>; legion: THREE.Mesh[] = []; pigs: THREE.Mesh[] = []; pigMat!: THREE.Material[][]; foam: THREE.Mesh[] = [];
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
    add('jesus', JESUS); add('d1', PETER); add('d2', DISC1); add('d3', DISC2); add('man', WILD); add('man2', CALM); add('h1', HERD1); add('h2', HERD2);
    CROWD_C.forEach((c, i) => add('c' + (i + 1), c));
    // ---- billboard extras: the townspeople (drawn once per costume per mood) and a Roman legion ----
    const mk = (c: Costume, pose: string, item: string, face: Face2, seed: number, look = 0) => {
      const cv = document.createElement('canvas'); cv.width = CW / 2; cv.height = CH / 2; const cx = cv.getContext('2d')!; cx.scale(0.5, 0.5);
      drawChar(cx, c, POSES2[pose], face, 0.7 + seed * 0.37, seed, 'none', look, item, 0, '');
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      return cardShade(new THREE.MeshLambertMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide}));
    };
    const FACES: Face2[] = ['worried', 'shock', 'neutral', 'worried', 'scared', 'shock', 'neutral', 'worried', 'shock', 'neutral'];
    this.mobMat = {town: CROWD_C.map((c, i) => mk(c, 'stand', '', FACES[i], 20 + i, 0.4)), scared: CROWD_C.map((c, i) => mk(c, i % 3 ? 'scared' : 'cower', '', i % 2 ? 'scared' : 'shock', 30 + i, 0.4)),
      plead: CROWD_C.map((c, i) => mk(c, i % 2 ? 'plead' : 'point', '', i % 2 ? 'worried' : 'angry', 40 + i, 0.4)), happy: CROWD_C.map((c, i) => mk(c, i % 3 ? 'stand' : 'cheer', '', i % 2 ? 'grin' : 'shock', 50 + i, -0.4))};
    const rr = rndm(77);
    const mobGeo = new THREE.PlaneGeometry(2.05 * CW / CH, 2.05); mobGeo.translate(0, 2.05 / 2 - (2.05 * (CH - SOLE)) / CH, 0);
    for (let a = 0; a < 6; a++) for (let b = 0; b < 9; b++) {
      if (rr() < 0.12) continue;
      const x = -20.2 - a * 0.95 + (rr() - 0.5) * 0.4, z = 1.6 + b * 0.95 + (rr() - 0.5) * 0.4, ci = Math.floor(rr() * CROWD_C.length);
      const sp = new THREE.Mesh(mobGeo, this.mobMat.town[ci]); const sc = ci === 7 ? 0.7 : 0.92 + rr() * 0.12;
      sp.scale.setScalar(sc); sp.castShadow = false; sp.layers.set(NOINK);
      sp.userData = {ci, hx: x, hz: z, d: rr() * 0.35}; this.seaG.add(sp); this.mob.push(sp);
    }
    const solM = [mk(SOLDIER, 'stand', 'staff', 'determined', 61, 0.4), mk(SOLDIER, 'stand', 'staff', 'angry', 62, 0.4)];
    for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) {
      const x = -18.4 - a * 1.05, z = 2.2 + b * 0.95 + (a % 2) * 0.45;
      const sp = new THREE.Mesh(mobGeo, solM[(a + b) % 2]); sp.scale.setScalar(0.98); sp.layers.set(NOINK); sp.position.set(x, gY(x, z), z); sp.visible = false;
      this.seaG.add(sp); this.legion.push(sp);
    }
    // ---- the herd of swine: inked billboard pigs (2 leg frames) ----
    this.pigMat = [0, 1, 2].map((v) => [0, 1].map((fr) => { const tx = new THREE.CanvasTexture(pigCanvas(v, fr)); tx.colorSpace = THREE.SRGBColorSpace;
      return cardShade(new THREE.MeshLambertMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); }));
    const pigGeo = new THREE.PlaneGeometry(1.15, 0.72); pigGeo.translate(0, 0.36 - 0.03, 0);
    const pr = rndm(91);
    for (let i = 0; i < 300; i++) {
      const hx = -23.5 - pr() * 10, hz = -12.5 - pr() * 15;
      const m = new THREE.Mesh(pigGeo, this.pigMat[0][0]); m.layers.set(NOINK); m.castShadow = false;
      m.userData = {v: Math.floor(pr() * 3), hx, hz, ex: -6.5 - pr() * 3.5, ez: hz + 3 + pr() * 4, d: pr() * 0.42 + Math.max(0, (-23.5 - hx) / 10) * 0.12, face: pr() < 0.5 ? 1 : -1, ph: pr() * 7, sc: 0.8 + pr() * 0.35};
      this.seaG.add(m); this.pigs.push(m);
    }
    for (let i = 0; i < 26; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({map: ringTex(), transparent: true, depthWrite: false})); f.rotation.x = -Math.PI / 2; f.layers.set(NOINK); f.visible = false; this.seaG.add(f); this.foam.push(f); }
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
    this.ship.position.y = Math.sin(t * 0.9 + 0.6) * bobA - sk1 * 1.2; this.ship.position.x = st.shipX ?? 0;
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
      const wy = a.w ? waterY(a.x, a.z, t, s) - 0.04 : a.gr ? gY(a.x, a.z) : 0;
      card.mesh.position.set(a.x, wy + (a.y ?? 0), a.z);
      card.mesh.scale.set((a.flip ? -1 : 1) * (a.scale ?? 1), a.scale ?? 1, a.scale ?? 1);
      if (!a.sea && st.loc !== 'hill') { blob.visible = (a.y ?? 0) < 0.6 && !(a.y && a.y > 0.2); blob.position.set(a.x, wy + 0.02, a.z); }
      if (a.w && a.ring) { ring.visible = true; ring.position.set(a.x, waterY(a.x, a.z, t, s) + 0.04, a.z); const rs = 0.85 + 0.08 * Math.sin(t * 3 + a.x); ring.scale.set(rs, rs * 0.8, 1); }
      card.draw(a, t);
      card.face(cam);
    }
    // ---- townspeople (run down from the hill with townK), legion, pigs ----
    const vis = Object.entries(st.cast).filter(([, a]) => a && a.gr).map(([, a]) => a!);
    const mm = st.mob, tk = st.townK ?? 1;
    for (const sp of this.mob) {
      const u = sp.userData; const p = sstep(Math.max(0, Math.min(1, (tk - u.d) / (1 - u.d))));
      const x = lerp(u.hx - 10, u.hx, p), z = lerp(u.hz - 6, u.hz, p);
      sp.position.set(x, gY(x, z) + (p < 1 && tk < 1 ? Math.abs(Math.sin(t * 9 + u.ci)) * 0.12 : 0), z);
      const cx = cam.position.x - x, cz = cam.position.z - z;
      sp.visible = !!mm && cx * cx + cz * cz > 9 && !vis.some((a) => Math.abs(a.x - x) < 0.75 && Math.abs(a.z - z) < 0.75);
      if (!sp.visible || !mm) continue;
      sp.rotation.y = Math.atan2(cx, cz);
      sp.material = this.mobMat[mm][u.ci];
    }
    for (const sp of this.legion) { sp.visible = !!st.legion; if (sp.visible) sp.rotation.y = Math.atan2(cam.position.x - sp.position.x, cam.position.z - sp.position.z); }
    const camR = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const pk = st.pigRun ?? 0; let fi = 0;
    this.foam.forEach((f) => { f.visible = false; });
    for (const m of this.pigs) {
      const u = m.userData; m.visible = !!st.pigs;
      if (!m.visible) continue;
      const p = Math.max(0, Math.min(1, (pk - u.d) / 0.55));
      const x = lerp(u.hx, u.ex, p), z = lerp(u.hz, u.ez, p);
      const running = p > 0 && p < 1;
      let y = gY(x, z);
      if (!running && p === 0) { m.position.set(x, y, z); } else { y += running ? Math.abs(Math.sin(t * 11 + u.ph)) * 0.12 : 0; m.position.set(x, y, z); }
      if (x > -9.2 && y < OCEAN_Y - 0.75) { m.visible = false; continue; }
      if (x > -11.8 && fi < this.foam.length) { const f = this.foam[fi++]; f.visible = true; const fs = 0.6 + 0.5 * Math.abs(Math.sin(t * 4 + u.ph)); f.scale.set(fs, fs, 1); f.position.set(x, waterY(x, z, t, s) + 0.05, z); }
      const cx = cam.position.x - x, cz = cam.position.z - z;
      if (cx * cx + cz * cz < 9) { m.visible = false; continue; }
      m.rotation.y = Math.atan2(cx, cz);
      const dir = p > 0 ? new THREE.Vector3(u.ex - u.hx, 0, u.ez - u.hz).dot(camR) : u.face;
      m.scale.set((dir >= 0 ? 1 : -1) * u.sc, u.sc, u.sc);
      m.material = this.pigMat[u.v][running ? Math.floor(t * 8 + u.ph) % 2 : (Math.floor(t * 0.7 + u.ph) % 5 === 0 ? 1 : 0)];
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

export const LegionEp: React.FC = () => {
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
