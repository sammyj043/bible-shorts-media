// Episode 64 (STB 10 AM): Mephibosheth at David's table (2 Samuel 4:4, 9:1-13), ~54 s, Formula v3.
// Engine = Esther.tsx (Daniel/Solomon engine): locations14 court at x -150 + throne = the king's hall; locations9 street = Saul's house
// (the flight) and Lo-debar; locations9 room at x +150 + feast table = the king's table.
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
import timing from '../../public/episodes/64-mephibosheth/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/64-mephibosheth/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const MEPH_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = MEPH_FRAMES / 30;


// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  david: {body: '#b8262f', body2: '#f3e3c3', long: 1.5, cape: '#2f5ba0', sash: '#e8b03a', hair: '#6a3a20', beard: '#6a3a20', mustache: '#6a3a20', crown: '#f2c23a'},
  dy: {body: '#c0503a', body2: '#f3e3c3', long: 1.3, belt: '#8a5a2a', hair: '#8a4a22', mustache: '#8a4a22'},
  saul: {body: '#5a2a8a', body2: '#e6d6b8', long: 1.5, cape: '#2a1a40', sash: '#c9a23a', hair: '#2a1a14', beard: '#3a2a20', mustache: '#3a2a20', crown: '#d9a92a', old: true},
  jon: {body: '#2f6fd0', body2: '#efe0c0', long: 1.25, belt: '#8a5a2a', helm: '#e8b03a', plume: '#b8262f', mustache: '#4a3426'},
  nurse: {body: '#c27a3f', body2: '#f6ead0', long: 1.65, wrap: '#efe0c0', hair: '#3b2a20', lashes: true, scale: 0.92},
  kid: {body: '#7fb04a', body2: '#f6ead0', long: 1.2, hair: '#3b2a20', scale: 0.55},
  meph: {body: '#8a6a4a', body2: '#efe0c0', long: 1.4, belt: '#5a4028', hair: '#3b2a20', beard: '#3b2a20', mustache: '#3b2a20'},
  ziba: {body: '#5f7a3a', body2: '#efe0c0', long: 1.4, belt: '#8a5a2a', wrap: '#e8d8b0', beard: '#d8d0c0', mustache: '#d8d0c0', old: true},
  msg: {body: '#9a4a3a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', bandana: '#e0b13a', mustache: '#2c1a17'},
  g0: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', beard: '#2c1a17'},
  s0: {body: '#3f8f8a', body2: '#f1e2c0', long: 1.3, belt: '#e0b13a', hair: '#6a3a20', mustache: '#6a3a20'},
  s1: {body: '#e07a3f', body2: '#f1e2c0', long: 1.3, sash: '#5a2a8a', hair: '#6a3a20'},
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
  sword?: {at: V3; flat?: boolean};
  table?: 'feast' | 'none';
  book?: number; bookN?: boolean;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, table: 'feast', cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space)
const TC = {x: -150, z: 0};
const RM = {x: 150, z: 0};
const TH = {x: TC.x, z: -4.2, y: 0.45};            // the king on the throne
const MK = {x: TC.x - 0.45, z: -1.3};               // Mephibosheth face-down on the runner before the throne
const ZB = {x: TC.x + 0.95, z: -1.9};               // Ziba standing before the throne
const GD = [{x: TC.x - 2.1, z: -2.4}, {x: TC.x + 2.3, z: -2.4}];
const SW: V3 = [GD[0].x + 0.32, 1.05, GD[0].z + 0.15];
// street: Saul's house (the flight) and Lo-debar (the same village street)
const GZ = 3.0;
const MH = {x: 0.9, z: GZ};                         // Mephibosheth sitting by his door in Lo-debar
// room = the king's table: table along x at z TZ, diners behind it at DZ facing +z
const TZ = -0.5, DZ = -1.15;
const LX = [-0.75, -1.45, -2.15, -2.85], RX = [0.75, 1.45, 2.15, 2.85];
const DT = {x: RM.x + 0.75, z: DZ};                 // David at his table
const MT = {x: RM.x - 0.75, z: DZ};                 // Mephibosheth at the table
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const KING = (o: Partial<CastSt> = {}) => who('david', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'calm', look: 0, ...o});
const SAULK = (o: Partial<CastSt> = {}) => who('saul', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'angry', look: 0, ...o});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {pose: 'hold', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {pose: 'cross', face: 'determined', look: -0.3, ...o})});
const MEPH = (p: {x: number; z: number}, o: Partial<CastSt> = {}) => { const r = who('meph', p.x, p.z, {pose: 'kneel', face: 'scared', look: 0.3, ...o}); const m = r.meph; if (m.pose === 'kneel' || m.pose === 'cower') m.y = -0.3; return r; };
const SONS = (o: Partial<CastSt> = {}) => ({...who('s0', RM.x + 1.45, DZ, {pose: 'hold', item: 'cup', face: 'laugh', look: -0.3, ...o}), ...who('s1', RM.x - 1.45, DZ, {pose: 'hold', item: 'bread', face: 'grin', look: 0.3, ...o})});
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.75, TH.z + (o.d0 ?? 3.0)]], [b, [TH.x + (o.dx ?? 0), 1.72, TH.z + (o.d1 ?? 2.5)]]]) as V3,
  look: [TH.x, 1.45, TH.z] as V3, fov: 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A king went looking for his enemy's grandson. (behind Mephibosheth face-down on the runner; the king on his throne)
const HOOK = (t: number, end = false): State => {
  const a = end ? W('11:A') : 0, b = end ? W('11:And') : W('0:To');
  return base({coc: 3, ref: end ? undefined : '2 SAMUEL 9:1', sword: end ? undefined : {at: SW},
    pop: end ? undefined : {sub: "THE KING'S ENEMY'S", text: 'GRANDSON', k: 0.3 + t, color: '#ffd84a'},
    cam: {pos: kf(t, [[a, [MK.x + 1.9, 1.45, MK.z + 4.8]], [b, [MK.x + 1.8, 1.45, MK.z + 4.2]]]), look: [TC.x - 0.25, 1.1, TH.z + 1.6], fov: 46, roll: end ? 0 : -3},
    cast: {...KING({face: end ? 'grin' : 'determined', pose: end ? 'welcome' : 'point', look: 0.1}), ...GUARDS(), ...MEPH(MK, {face: end ? 'shock' : 'scared', look: -0.2})}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. To feed him. (the king's table: Mephibosheth with bread)
sh(W('0:To'), (t) => base({loc: 'room', coc: 10, pop: popAt(t, W('0:feed'), 'TO FEED HIM', '#ffd84a'),
  cam: CLOSE(t, W('0:To'), W('1:You'), MT, {dx: 0.3, d0: 2.9, d1: 2.6, ly: 1.15, roll: 3}),
  cast: {...who('meph', MT.x, MT.z, {pose: 'sitHold', item: 'bread', face: 'shock', look: 0.2}), ...who('david', DT.x, DT.z, {pose: 'hold', item: 'cup', face: 'grin', look: -0.4})}}));

// ===== 1. You see, King Saul (Saul on the throne, angry)
sh(W('1:You'), (t) => base({coc: 9, ref: '1 SAMUEL 23:14', pop: popAt(t, W('1:Saul'), 'KING SAUL', '#ff6a4a'),
  cam: KCLOSE(t, W('1:You'), W('1:hunted'), {dx: 0.4, d0: 3.1, d1: 2.6, roll: -3}),
  cast: {...SAULK({pose: 'fists', face: 'angry', look: 0.3})}}));
// ===== 1b. hunted David for years. (street: young David hurrying away, looking back; soldiers behind)
sh(W('1:hunted'), (t) => {
  const dx = (t - W('1:hunted')) * 0.9;
  return base({loc: 'street', mood: 'dusk', coc: 5, pop: popAt(t, W('1:David'), 'HUNTED DAVID', '#ff6a4a', 99, 'FOR YEARS'),
    cam: {pos: [-0.4 + dx, 1.7, GZ + 8.2], look: [-0.4 + dx, 1.15, GZ], fov: 46, roll: 2},
    cast: {...who('dy', 1.4 + dx, GZ + 0.3, {motion: 'walk', face: 'worried', look: -0.6}), ...who('g0', -0.9 + dx, GZ, {motion: 'walk', face: 'angry', look: 0.5}), ...who('g1', -1.8 + dx, GZ + 0.5, {motion: 'walk', face: 'angry', look: 0.5})}});
});
// ===== 1c. Then Saul and his son Jonathan died in battle. (gray memory: Saul and Jonathan side by side)
sh(W('1:Then'), (t) => base({coc: 5, ref: '1 SAMUEL 31:6', gray: 0.75, pop: popAt(t, W('1:Jonathan'), 'JONATHAN', '#7fc8ff', W('1:died')) ?? popAt(t, W('1:died'), 'DIED IN BATTLE', '#ffffff'),
  cam: {pos: kf(t, [[W('1:Then'), [TC.x + 0.35, 1.6, 2.9]], [W('2:When'), [TC.x + 0.35, 1.6, 2.2]]]), look: [TC.x + 0.35, 1.25, -2.3], fov: 48},
  cast: {...who('saul', TC.x - 0.3, -2.4, {pose: 'grip', face: 'determined', look: 0.3}), ...who('jon', TC.x + 1.1, -2.2, {pose: 'cross', face: 'determined', look: -0.3})}}));

// ===== 2. When the news came, (street: a runner bursts in; the nurse at the door with the little boy)
sh(W('2:When'), (t) => base({loc: 'street', coc: 5, ref: '2 SAMUEL 4:4', pop: popAt(t, W('2:news'), 'THE NEWS', '#ffffff'),
  cam: {pos: kf(t, [[W('2:When'), [0.3, 1.7, GZ + 8.4]], [W('2:a'), [0.3, 1.7, GZ + 7.6]]]), look: [0.3, 1.05, GZ], fov: 46},
  cast: {...who('msg', -1.3 + (t - W('2:When')) * 0.5, GZ + 0.4, {motion: 'panic', pose: 'point', face: 'yell', look: 0.5}), ...who('nurse', 1.2, GZ - 0.2, {pose: 'scared', face: 'shock', look: -0.4}), ...who('kid', 1.75, GZ + 0.2, {face: 'neutral', look: -0.3})}}));
// ===== 2b. a nurse grabbed Jonathan's five-year-old son and ran. (they run along the street)
sh(W('2:a'), (t) => {
  const dx = (t - W('2:a')) * 1.3;
  return base({loc: 'street', coc: 8, pop: popAt(t, W('2:five'), 'AGE 5', '#ffd84a', 99, "JONATHAN'S SON"),
    cam: {pos: [-0.8 + dx, 1.3, GZ + 4.4], look: [-0.6 + dx, 0.95, GZ + 0.4], fov: 44, roll: -3},
    cast: {...who('nurse', -0.4 + dx, GZ + 0.4, {motion: 'panic', face: 'scared', look: 0.6}), ...who('kid', -1.1 + dx, GZ + 0.6, {motion: 'panic', face: 'scared', look: 0.6})}});
});
// ===== 2c. He fell, (the boy down on the road, the nurse reaching back)
sh(W('2:He'), (t) => base({loc: 'street', coc: 9, gray: 0.35, shake: shakeAt(t, W('2:fell'), 3, 0.6), pop: popAt(t, W('2:fell'), 'HE FELL', '#ff6a4a'),
  cam: {pos: kf(t, [[W('2:He'), [1.45, 1.1, GZ + 4.0]], [W('2:never'), [1.45, 1.05, GZ + 3.5]]]), look: [1.45, 0.75, GZ + 0.5], fov: 46, roll: 4},
  cast: {...who('kid', 1.1, GZ + 0.6, {pose: 'kneel', face: 'sad', look: 0.2}), ...who('nurse', 1.85, GZ + 0.3, {pose: 'kneelReach', face: 'scared', look: -0.6, y: -0.3})}}));
// ===== 2d. and never walked right again. (close: the boy, sad)
sh(W('2:never'), (t) => base({loc: 'street', coc: 12, gray: 0.35, ref: '2 SAMUEL 4:4', pop: popAt(t, W('2:walked'), 'LAME FOR LIFE', '#ffffff'),
  cam: CLOSE(t, W('2:never'), W('3:Years'), {x: 1.1, z: GZ + 0.6}, {dx: -0.3, d0: 2.4, d1: 2.1, y: 0.95, ly: 0.7}),
  cast: {...who('kid', 1.1, GZ + 0.6, {pose: 'kneel', face: 'sad', look: 0.1})}}));

// ===== 3. Years later, King David asked, (wide hall: David on the throne)
sh(W('3:Years'), (t) => base({coc: 3, pop: popAt(t, W('3:Years'), 'YEARS LATER', '#ffffff', W('3:King')) ?? popAt(t, W('3:King'), 'KING DAVID', '#ffd84a'),
  cam: {pos: kf(t, [[W('3:Years'), [TC.x + 0.3, 2.1, 4.6]], [W('4:Is'), [TC.x + 0.3, 2.0, 3.8]]]), look: [TC.x + 0.2, 1.4, TH.z], fov: 48},
  cast: {...KING({face: 'calm'}), ...GUARDS()}}));
// ===== 4. [david] Is there anyone left of the house of Saul, (David close, talking)
sh(W('4:Is'), (t) => base({coc: 11, ref: '2 SAMUEL 9:1', pop: popAt(t, W('4:left'), 'ANYONE LEFT?', '#ffffff'),
  cam: KCLOSE(t, W('4:Is'), W('4:that'), {dx: 0.4, d0: 3.0, d1: 2.6, roll: -2}),
  cast: {...KING({pose: 'hands', face: 'determined', talk: talk(t), look: 0.3})}}));
// ===== 4b. that I may show him kindness, for Jonathan's sake? (David close, warm; sparkle)
sh(W('4:that'), (t) => base({coc: 11, rays: 0.25, pop: popAt(t, W('4:kindness'), 'KINDNESS', '#ffd84a', W('4:for')) ?? popAt(t, W('4:for'), "FOR JONATHAN'S SAKE", '#7fc8ff'),
  cam: KCLOSE(t, W('4:that'), W('5:A'), {dx: -0.4, d0: 2.8, d1: 2.4, roll: 2}),
  cast: {...KING({pose: 'welcome', face: 'grin', talk: talk(t), look: 0.2})}}));

// ===== 5. A servant said Jonathan's son was still alive. (Ziba before the throne)
sh(W('5:A'), (t) => base({coc: 7, ref: '2 SAMUEL 9:3', pop: popAt(t, W('5:alive'), 'STILL ALIVE', '#ffd84a', 99, "JONATHAN'S SON"),
  cam: {pos: kf(t, [[W('5:A'), [ZB.x + 0.3, 1.6, ZB.z + 4.0]], [W('5:Lame,'), [ZB.x + 0.3, 1.6, ZB.z + 3.4]]]), look: [ZB.x - 0.5, 1.25, ZB.z - 0.8], fov: 44, roll: -2},
  cast: {...KING({pose: 'sit', face: 'shock', look: 0.4}), ...who('ziba', ZB.x, ZB.z, {pose: 'plead', face: 'worried', look: -0.5})}}));
// ===== 5b. Lame, and living far away. (Lo-debar: Mephibosheth sitting alone by a poor door)
sh(W('5:Lame,'), (t) => base({loc: 'street', coc: 6, ref: '2 SAMUEL 9:4', pop: popAt(t, W('5:Lame,'), 'LAME', '#ffffff', W('5:living')) ?? popAt(t, W('5:far'), 'FAR AWAY', '#ffd84a', 99, 'LO-DEBAR'),
  cam: {pos: kf(t, [[W('5:Lame,'), [MH.x + 0.2, 1.4, MH.z + 3.6]], [W('6:But'), [MH.x + 0.2, 1.7, MH.z + 6.0]]]), look: [MH.x, 0.95, MH.z], fov: 46},
  cast: {...who('meph', MH.x, MH.z, {pose: 'sit', face: 'sad', look: 0.1})}}));

// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(W('6:But'), (t) => ({...HOOK(1.6), pop: undefined, freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. New kings usually wiped out the old king's whole family. (guards with the sword before the throne)
sh(W('6:New'), (t) => base({coc: 9, sword: {at: SW}, ref: '2 SAMUEL 19:28', shake: shakeAt(t, W('6:wiped'), 3, 0.4),
  pop: popAt(t, W('6:New'), 'NEW KINGS', '#ffffff', W('6:wiped')) ?? popAt(t, W('6:wiped'), 'NO SURVIVORS', '#ff4a3a', 99, "THE OLD KING'S FAMILY:"),
  cam: {pos: kf(t, [[W('6:New'), [GD[0].x + 0.7, 1.35, GD[0].z + 2.8]], [W('6:So'), [GD[0].x + 0.6, 1.35, GD[0].z + 2.3]]]), look: [GD[0].x + 0.1, 1.2, GD[0].z], fov: 42, roll: 4},
  cast: {...who('g0', GD[0].x, GD[0].z, {pose: 'hold', face: 'angry', look: 0.4})}}));
// ===== 6c. So when David sent for him, (Lo-debar: soldiers arrive at his door)
sh(W('6:So'), (t) => {
  const k = k01(t, W('6:So'), W('6:Mephibosheth'));
  return base({loc: 'street', coc: 5, ref: '2 SAMUEL 9:5', pop: popAt(t, W('6:sent'), 'THE KING SENT', '#ffd84a'),
    cam: {pos: [MH.x - 0.9, 1.6, MH.z + 6.4], look: [MH.x - 0.9, 1.05, MH.z], fov: 46},
    cast: {...who('meph', MH.x, MH.z, {pose: 'sit', face: k > 0.5 ? 'scared' : 'sad', look: -0.4}), ...who('g0', lerp(-1.5, -0.3, k), MH.z + 0.3, {motion: k < 1 ? 'walk' : 'none', face: 'determined', look: 0.5}), ...who('g1', lerp(-2.3, -1.1, k), MH.z + 0.8, {motion: k < 1 ? 'walk' : 'none', face: 'determined', look: 0.5})}});
});
// ===== 6d. Mephibosheth expected to die. (close: Mephibosheth shaking)
sh(W('6:Mephibosheth'), (t) => base({loc: 'street', coc: 12, pop: popAt(t, W('6:Mephibosheth'), 'MEPHIBOSHETH', '#ffffff', W('6:expected')) ?? popAt(t, W('6:expected'), 'EXPECTED TO DIE', '#ff4a3a'),
  cam: CLOSE(t, W('6:Mephibosheth'), W('7:He'), MH, {dx: 0.4, d0: 2.6, d1: 2.3, y: 1.15, ly: 0.95, roll: -3}),
  cast: {...who('meph', MH.x, MH.z, {pose: 'sit', face: 'scared', motion: 'shiver', look: -0.3})}}));

// ===== 7. He fell on his face. (hall: Mephibosheth face-down before the throne, side view)
sh(W('7:He'), (t) => base({coc: 5, ref: '2 SAMUEL 9:6', shake: shakeAt(t, W('7:fell'), 3, 0.4), pop: popAt(t, W('7:fell'), 'ON HIS FACE', '#ffffff'),
  cam: {pos: kf(t, [[W('7:He'), [MK.x + 2.6, 1.5, MK.z + 4.6]], [W('8:Fear'), [MK.x + 2.4, 1.5, MK.z + 4.1]]]), look: [MK.x + 0.25, 0.95, TH.z + 1.6], fov: 46},
  cast: {...KING({face: 'calm', look: 0.2}), ...MEPH(MK, {face: 'scared'}), ...GUARDS()}}));
// ===== 8. [david] Fear not. (David close, kind)
sh(W('8:Fear'), (t) => base({coc: 11, ref: '2 SAMUEL 9:7', pop: popAt(t, W('8:Fear'), 'FEAR NOT', '#ffd84a'),
  cam: KCLOSE(t, W('8:Fear'), W('8:I'), {dx: 0.3, d0: 3.3, d1: 3.0}),
  cast: {...KING({pose: 'welcome', face: 'grin', talk: talk(t), look: 0.3})}}));
// ===== 8b. I will give you back all the land of Saul. (two-shot: David on the throne, Mephibosheth looks up)
sh(W('8:I'), (t) => base({coc: 6, rays: 0.25, pop: popAt(t, W('8:land'), "ALL SAUL'S LAND", '#ffd84a'),
  cam: {pos: kf(t, [[W('8:I'), [MK.x - 1.2, 1.5, MK.z + 4.4]], [W('8:And'), [MK.x - 1.1, 1.5, MK.z + 3.9]]]), look: [MK.x - 0.1, 1.1, TH.z + 1.5], fov: 44, roll: 2},
  cast: {...KING({pose: 'give', face: 'grin', talk: talk(t), look: 0.3}), ...MEPH(MK, {pose: 'kneel', face: 'shock', look: -0.3})}}));
// ===== 8c. And you will eat at my table. (the king's table, set)
sh(W('8:And'), (t) => base({loc: 'room', coc: 5, pop: popAt(t, W('8:table'), 'AT MY TABLE', '#ffd84a'),
  sparkle: {at: [MT.x, 1.1, TZ + 0.1], k: k01(t, W('8:table'), W('8:Always.')), s: 0.6},
  cam: {pos: kf(t, [[W('8:And'), [RM.x, 1.7, 5.0]], [W('8:Always.'), [RM.x, 1.6, 4.0]]]), look: [RM.x, 1.0, TZ], fov: 46},
  cast: {...SONS()}}));
// ===== 8d. Always. (David close, smiling)
sh(W('8:Always.'), (t) => base({coc: 11, pop: popAt(t, W('8:Always.'), 'ALWAYS', '#ffd84a', 99, 'NOT ONCE.'),
  cam: KCLOSE(t, W('8:Always.'), W('9:What'), {dx: -0.3, d0: 3.4, d1: 3.1, roll: 2}),
  cast: {...KING({pose: 'point', face: 'grin', talk: talk(t), look: 0.3})}}));

// ===== 9. [meph] What is your servant, (Mephibosheth kneeling, looking up, talking)
sh(W('9:What'), (t) => base({coc: 11, ref: '2 SAMUEL 9:8', pop: popAt(t, W('9:servant,'), 'WHY ME?', '#ffffff'),
  cam: CLOSE(t, W('9:What'), W('9:such'), MK, {dx: -0.4, d0: 2.7, d1: 2.4, y: 0.95, ly: 0.55, roll: 3}),
  cast: {...MEPH(MK, {pose: 'kneel', face: 'sad', talk: talk(t), look: -0.1})}}));
// ===== 9b. such a dead dog as I am? (he bows down again)
sh(W('9:such'), (t) => base({coc: 10, gray: 0.2, pop: popAt(t, W('9:dead'), 'A DEAD DOG', '#ff6a4a', 99, 'ME?'),
  cam: CLOSE(t, W('9:such'), W('10:But'), MK, {dx: 0.5, d0: 2.5, d1: 2.2, y: 1.0, ly: 0.75, roll: -3}),
  cast: {...MEPH(MK, {pose: 'cower', face: 'sad', talk: talk(t), look: -0.2})}}));

// ===== 10. But David was keeping a promise. (memory, dusk: young David and Jonathan on the street)
sh(W('10:But'), (t) => base({loc: 'street', mood: 'dusk', coc: 6, ref: '1 SAMUEL 20:15', pop: popAt(t, W('10:promise.'), 'A PROMISE', '#ffd84a'),
  cam: {pos: kf(t, [[W('10:But'), [0.9, 1.6, GZ + 5.2]], [W('10:To'), [0.9, 1.6, GZ + 4.4]]]), look: [0.9, 1.2, GZ], fov: 44},
  cast: {...who('dy', 0.4, GZ, {pose: 'give', face: 'grin', look: 0.6}), ...who('jon', 1.5, GZ, {pose: 'give', face: 'grin', look: -0.6})}}));
// ===== 10b. To his best friend, Jonathan. (Jonathan close)
sh(W('10:To'), (t) => base({loc: 'street', mood: 'dusk', coc: 11, pop: popAt(t, W('10:best'), 'JONATHAN', '#7fc8ff', 99, 'HIS BEST FRIEND'),
  cam: CLOSE(t, W('10:To'), W('11:A'), {x: 1.5, z: GZ}, {dx: -0.4, d0: 2.6, d1: 2.3}),
  cast: {...who('jon', 1.5, GZ, {pose: 'hands', face: 'grin', look: -0.3})}}));

// ===== 11. A king went looking for his enemy's grandson. (callback: hook framing, the king now welcoming)
sh(W('11:A'), (t) => HOOK(t, true));
// ===== 11b. And sat him at his table, (the king's table: Mephibosheth seated with David and his sons)
sh(W('11:And'), (t) => base({loc: 'room', coc: 4, ref: '2 SAMUEL 9:11', pop: popAt(t, W('11:table,'), 'AT HIS TABLE', '#ffd84a'),
  cam: {pos: kf(t, [[W('11:And'), [RM.x, 1.6, 4.6]], [W('11:like'), [RM.x, 1.55, 4.0]]]), look: [RM.x - 0.15, 1.05, DZ], fov: 48},
  cast: {...who('meph', MT.x, MT.z, {pose: 'sitHold', item: 'bread', face: 'laugh', look: 0.3}), ...who('david', DT.x, DT.z, {pose: 'hold', item: 'cup', face: 'laugh', look: -0.4}), ...SONS()}}));
// ===== 11c. like one of his own sons. (final: pull back, warm)
sh(W('11:like'), (t) => {
  const k = sstep(k01(t, W('11:like'), END));
  return base({loc: 'room', coc: lerp(4, 1, k), rays: 0.3 * k, pop: popAt(t, W('11:sons.'), 'LIKE A SON', '#ffd84a'),
    cam: {pos: lerp3([RM.x - 0.2, 1.5, 3.4], [RM.x, 2.2, 6.2], k), look: lerp3([MT.x, 1.05, DZ], [RM.x, 1.05, DZ], k), fov: lerp(44, 50, k)},
    cast: {...who('meph', MT.x, MT.z, {pose: 'sitHold', item: 'bread', face: 'laugh', look: 0.4}), ...who('david', DT.x, DT.z, {pose: 'welcome', face: 'laugh', look: -0.5}), ...SONS({face: 'laugh'})}});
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
  const bt = bannerTex();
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

// the feast table (room-local): long table along x at z TZ; left half in front of the four, right half the other young men
function buildTable() {
  const G = new THREE.Group(), feastL = new THREE.Group(), vegL = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({color: '#7a4a26'}), cloth = new THREE.MeshLambertMaterial({color: '#f4ecd8'}), runner = new THREE.MeshLambertMaterial({color: '#6a2a9a'});
  const gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')}), meat = new THREE.MeshLambertMaterial({color: '#a8442a'}), bone = new THREE.MeshLambertMaterial({color: '#f2ead8'});
  const wine = new THREE.MeshLambertMaterial({color: '#7a1428'}), grape = new THREE.MeshLambertMaterial({color: '#6a2a7a'}), bread = new THREE.MeshLambertMaterial({color: '#d99a4e'});
  const clay = new THREE.MeshLambertMaterial({color: '#b8623a'}), green = new THREE.MeshLambertMaterial({color: '#6fbf3a'}), green2 = new THREE.MeshLambertMaterial({color: '#9ad84a'}), water = new THREE.MeshLambertMaterial({color: '#7ab8e0'});
  box(G, 6.6, 0.08, 0.9, wood, 0, 0.72, TZ); box(G, 6.7, 0.02, 1.0, cloth, 0, 0.77, TZ); box(G, 6.7, 0.025, 0.36, runner, 0, 0.785, TZ);
  for (const x of [-3.1, 3.1]) for (const dz of [-0.35, 0.35]) box(G, 0.1, 0.72, 0.1, wood, x, 0.36, TZ + dz);
  box(G, 6.6, 0.4, 0.02, cloth, 0, 0.58, TZ + 0.5);
  const feast = (P: THREE.Group, x: number, i: number) => {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.04, 20), gold); pl.position.set(x, 0.81, TZ + 0.12); P.add(pl);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), meat); m.scale.set(1.2, 0.7, 0.9); m.position.set(x, 0.89, TZ + 0.12); P.add(m);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), bone); b.rotation.z = Math.PI / 2; b.position.set(x + 0.2, 0.9, TZ + 0.12); P.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.14, 14), gold); c.position.set(x + 0.28, 0.88, TZ - 0.15); P.add(c);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.05, 0.08, 10), gold); st.position.set(x + 0.28, 0.82, TZ - 0.15); P.add(st);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.065, 14), wine); w.rotation.x = -Math.PI / 2; w.position.set(x + 0.28, 0.951, TZ - 0.15); P.add(w);
    if (i % 2 === 0) for (let g = 0; g < 7; g++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), grape); s.position.set(x - 0.3 + (g % 3) * 0.06, 0.82 + Math.floor(g / 3) * 0.05, TZ - 0.18 + (g % 2) * 0.05); P.add(s); }
    else { const br = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), bread); br.scale.set(1, 0.4, 1); br.position.set(x - 0.3, 0.82, TZ - 0.18); P.add(br); }
  };
  const veg = (P: THREE.Group, x: number) => {
    const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.13, 18), clay); bw.position.set(x, 0.85, TZ + 0.12); P.add(bw);
    for (let g = 0; g < 9; g++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), g % 3 ? green : green2); s.position.set(x + Math.cos(g * 2.4) * 0.11 * ((g % 3) / 2 + 0.3), 0.93 + (g % 2) * 0.03, TZ + 0.12 + Math.sin(g * 2.4) * 0.1 * ((g % 3) / 2 + 0.3)); P.add(s); }
    const j = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 14), clay); j.position.set(x + 0.28, 0.9, TZ - 0.15); P.add(j);
    const wt = new THREE.Mesh(new THREE.CircleGeometry(0.055, 14), water); wt.rotation.x = -Math.PI / 2; wt.position.set(x + 0.28, 1.001, TZ - 0.15); P.add(wt);
  };
  LX.forEach((x, i) => { feast(feastL, x, i); veg(vegL, x); });
  RX.forEach((x, i) => feast(G, x, i));
  G.add(feastL, vegL);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return {G, feastL, vegL};
}

// ---------------- world ----------------
class TempleWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  sword = buildSword();
  feastL!: THREE.Group; vegL!: THREE.Group; tableG!: THREE.Group;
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
    const tb = buildTable(); room.add(tb.G); this.tableG = tb.G; this.feastL = tb.feastL; this.vegL = tb.vegL;
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
    this.street.add(this.sword);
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
    // ---- sword: hilt in the guard's hands, a little toward the camera ----
    this.tableG.visible = st.table !== 'none'; this.feastL.visible = true; this.vegL.visible = false;
    this.sword.visible = !!st.sword;
    if (st.sword) {
      const a = st.sword.at; const dx = st.cam.pos[0] - a[0], dz = st.cam.pos[2] - a[2]; const d = Math.max(0.01, Math.hypot(dx, dz));
      this.sword.position.set(a[0] + (dx / d) * 0.28, a[1], a[2] + (dz / d) * 0.28);
      this.sword.rotation.set(0, Math.atan2(dx, dz), st.sword.flat ? Math.PI / 2 : 0.12);
    }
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

export const MephEp: React.FC = () => {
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
        {s.mood === 'night' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 45%, rgba(150,150,215,1) 0%, rgba(55,60,125,1) 75%)'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.book !== undefined ? <Book k={s.book} n={!!s.bookN} t={t} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
