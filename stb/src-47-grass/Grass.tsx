// Episode 47-grass (STB 10 AM): Nebuchadnezzar eats grass like an ox (Daniel 4:1-37), ~54 s, Formula v3.
// Engine from Esther.tsx (Daniel/Solomon engine). Sets: locations14 temple court at x -150 + throne = Nebuchadnezzar's hall;
// locations9 room at x +150 = the king's bedchamber at night (NEW bed); locations9 street + city skyline = "great Babylon" at dusk;
// NEW field at x +300 (grass texture, instanced grass tufts, bushes, hills, Babylon skyline) with 2D inked OX cards.
// NEW overlays: Dream card (the great tree, the holy one's beam, the tree cut down, the stump with a band of iron and brass),
// Letter card (Daniel 4:1, "WRITTEN BY THE KING"). NEW toon2 `wild` costume flag (feather mane, long beard, claws).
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
import timing from '../../public/episodes/47-grass/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/47-grass/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const GR_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = GR_FRAMES / 30;


// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  king: {body: '#b8262f', body2: '#f3e3c3', long: 1.5, cape: '#5a2a8a', sash: '#e8b03a', hair: '#1f1410', beard: '#1f1410', mustache: '#1f1410', crown: '#f2c23a'},
  wild: {body: '#8a6a48', body2: '#cdb48a', long: 1.35, belt: '#5a4028', hair: '#6a4a2a', beard: '#5a3e24', mustache: '#5a3e24', wild: true},
  daniel: {body: '#2f6fd0', body2: '#f1e2c0', long: 1.4, sash: '#f2c23a', wrap: '#f0e2c0', hair: '#2a1a14'},
  g0: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', beard: '#2c1a17'},
  s0: {body: '#3f8f8a', body2: '#f1e2c0', long: 1.3, belt: '#e0b13a', cap: '#3f8f8a', hair: '#2c1a17', mustache: '#2c1a17'},
  s1: {body: '#c27a3f', body2: '#f1e2c0', long: 1.3, sash: '#5a2a8a', cap: '#c27a3f', beard: '#3b2a20'},
  p0: {body: '#4a6fa5', body2: '#f1e2c0', long: 1.3, belt: '#e0b13a', cap: '#4a6fa5', beard: '#5a3b26', old: true},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type Dream = {k: number; grow: number; beam?: number; cut?: number};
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
  dream?: Dream; letter?: number; letterN?: boolean;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, table: 'none', cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space)
const TC = {x: -150, z: 0};
const RM = {x: 150, z: 0};
const FX = 300;                                      // the field
const TH = {x: TC.x, z: -4.2, y: 0.45};              // the king on his throne
const GD = [{x: TC.x - 2.1, z: -2.4}, {x: TC.x + 2.3, z: -2.4}];
const DN = {x: TC.x + 0.25, z: TH.z + 2.7};          // Daniel before the throne
const WISE: [string, number, number][] = [['s0', TC.x - 1.9, TH.z + 2.5], ['s1', TC.x - 1.0, TH.z + 2.9], ['p0', TC.x + 1.4, TH.z + 2.6]];
const BED = {x: RM.x - 0.2, z: -1.2};                // the king's bed (room); head at -x
const KB = {x: BED.x + 0.95, z: BED.z + 0.3, y: 0.72};
const KS = {x: 0.9, z: 3.0};                          // the king strutting in front of his palace (street)
const KF = {x: FX, z: 0.6};                           // the wild king kneeling in the grass
const TZ = -0.5;
const LX = [-0.75, -1.45, -2.15, -2.85], RX = [0.75, 1.45, 2.15, 2.85];
export const OXEN: {x: number; z: number; graze: boolean; flip: boolean}[] = [
  {x: FX + 1.85, z: -0.2, graze: true, flip: false}, {x: FX - 2.3, z: -1.4, graze: true, flip: false},
  {x: FX + 3.9, z: -3.2, graze: false, flip: true}, {x: FX - 4.6, z: -4.6, graze: true, flip: false}, {x: FX + 0.6, z: -6.5, graze: true, flip: true},
];
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const KING = (o: Partial<CastSt> = {}) => who('king', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'calm', look: 0, ...o});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {pose: 'hold', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {pose: 'cross', face: 'determined', look: -0.3, ...o})});
const WISEMEN = (o: Partial<CastSt> = {}) => Object.assign({}, ...WISE.map(([k, x, z], i) => who(k, x, z, {face: 'worried', pose: 'shrug', look: 0.2 - i * 0.2, ...o, seed: 3 + i * 2.1})));
const WILD = (o: Partial<CastSt> = {}) => who('wild', KF.x, KF.z, {pose: 'kneelReach', face: 'neutral', look: 0.4, ...o});
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.75, TH.z + (o.d0 ?? 3.0)]], [b, [TH.x + (o.dx ?? 0), 1.72, TH.z + (o.d1 ?? 2.5)]]]) as V3,
  look: [TH.x, 1.45, TH.z] as V3, fov: 40, roll: o.roll});
// the wild king kneeling: close camera (head ~0.95 m up)
const KN = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; ly?: number; roll?: number} = {}) => CLOSE(t, a, b, KF, {dx: o.dx ?? 0.3, d0: o.d0 ?? 2.6, d1: o.d1 ?? 2.2, y: 1.05, ly: o.ly ?? 0.75, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: The most powerful king on earth ate grass. (field: the wild king on his knees eating grass beside an ox)
const HOOK = (t: number, end = false): State => {
  const a = end ? W('12:The') : 0, b = end ? W('12:Then') : W('0:Like');
  return base({loc: 'field', coc: 4, ref: end ? undefined : 'DANIEL 4:33',
    pop: end ? popAt(t, W('12:ate'), 'ATE GRASS', '#9ade4a') : {sub: 'THE MOST POWERFUL KING', text: 'ATE GRASS', k: 0.3 + t, color: '#9ade4a'},
    cam: {pos: kf(t, [[a, [KF.x + 0.55, 1.25, KF.z + 4.6]], [b, [KF.x + 0.5, 1.2, KF.z + 3.7]]]), look: [KF.x + 0.6, 0.8, KF.z - 0.3], fov: 46, roll: end ? 0 : -3},
    cast: {...WILD({face: 'neutral', talk: (Math.sin(t * 14) + 1) * 0.3})}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. Like an ox. (close: the king munching, the ox right beside him doing the same)
sh(W('0:Like'), (t) => base({loc: 'field', coc: 9, pop: popAt(t, W('0:Like'), 'LIKE AN OX', '#ffffff'),
  cam: KN(t, W('0:Like'), W('1:You'), {dx: 0.9, d0: 2.9, d1: 2.5, ly: 0.7, roll: 3}),
  cast: {...WILD({face: 'neutral', talk: (Math.sin(t * 14) + 1) * 0.3, look: 0.5})}}));

// ===== 1. You see, King Nebuchadnezzar ruled Babylon. (the throne hall: the king, crowned, smug)
sh(W('1:You'), (t) => base({coc: 10, ref: 'DANIEL 4:4', pop: popAt(t, W('1:King'), 'NEBUCHADNEZZAR', '#ffd84a', 99, 'KING'),
  sparkle: {at: [TH.x, 2.25, TH.z + 0.1], k: k01(t, W('1:King'), W('1:Babylon')), s: 0.6},
  cam: KCLOSE(t, W('1:You'), W('1:Babylon'), {dx: 0.4, d0: 3.3, d1: 2.7, roll: -2}),
  cast: {...KING({face: 'smug', look: 0.2})}}));
// ===== 1b. ...ruled Babylon. (wide hall: throne, guards, banners)
sh(W('1:Babylon'), (t) => base({coc: 3, pop: popAt(t, W('1:Babylon'), 'BABYLON', '#ffffff'),
  cam: {pos: kf(t, [[W('1:Babylon'), [TC.x + 0.3, 2.3, 5.4]], [W('1:Then'), [TC.x + 0.3, 2.1, 4.4]]]), look: [TC.x + 0.1, 1.4, TH.z], fov: 50},
  cast: {...KING({face: 'smug'}), ...GUARDS()}}));
// ===== 1c. Then he dreamed (the bedchamber at night: the king asleep)
sh(W('1:Then'), (t) => base({loc: 'room', mood: 'night', coc: 8,
  cam: {pos: kf(t, [[W('1:Then'), [BED.x - 0.1, 1.65, BED.z + 3.8]], [W('1:giant'), [BED.x - 0.2, 1.55, BED.z + 3.3]]]), look: [BED.x - 0.3, 0.7, BED.z], fov: 44, roll: 2},
  cast: {...who('king', KB.x, KB.z, {y: KB.y, lie: true, face: 'sleep', pose: 'stand'})}}));
// ===== 1d. of a giant tree. It reached up to heaven. (dream card: the tree grows over the blurred bedroom)
sh(W('1:giant'), (t) => base({loc: 'room', mood: 'night', coc: 16, ref: 'DANIEL 4:10',
  dream: {k: k01(t, W('1:giant'), W('1:giant') + 0.4), grow: kf(t, [[W('1:giant'), 0.25], [W('1:tree'), 0.55], [W('1:reached'), 0.6], [W('1:heaven') + 0.3, 1]])},
  pop: popAt(t, W('1:tree'), 'A GIANT TREE', '#9ade4a', W('1:reached')) ?? popAt(t, W('1:reached'), 'UP TO HEAVEN', '#ffd84a'),
  cam: {pos: [BED.x + 0.1, 1.5 + (t - W('1:giant')) * 0.05, BED.z + 3.0], look: [BED.x + 0.1, 0.7, BED.z], fov: 44},
  cast: {...who('king', KB.x, KB.z, {y: KB.y, lie: true, face: 'sleep'})}}));
// ===== 2. Then a holy one came down and shouted, (dream: a gold beam comes down from the sky)
sh(W('2:Then'), (t) => base({loc: 'room', mood: 'night', coc: 16, ref: 'DANIEL 4:13',
  dream: {k: 1, grow: 1, beam: k01(t, W('2:holy'), W('2:down') + 0.3)},
  pop: popAt(t, W('2:holy'), 'A HOLY ONE', '#ffd84a'),
  cam: {pos: [BED.x + 0.1, 1.55, BED.z + 2.9 - (t - W('2:Then')) * 0.1], look: [BED.x + 0.1, 0.7, BED.z], fov: 44},
  cast: {...who('king', KB.x, KB.z, {y: KB.y, lie: true, face: 'sleep'})}}));
// ===== 3. [watcher] Cut down the tree. (dream: the tree falls; shake)
sh(W('3:Cut'), (t) => base({loc: 'room', mood: 'night', coc: 16, ref: 'DANIEL 4:14', shake: shakeAt(t, W('3:tree'), 3, 0.6),
  dream: {k: 1, grow: 1, beam: 1, cut: k01(t, W('3:Cut') + 0.1, W('3:But'))},
  pop: popAt(t, W('3:Cut'), 'CUT IT DOWN!', '#ff6a4a'),
  cam: {pos: [BED.x + 0.15, 1.55, BED.z + 2.7], look: [BED.x + 0.1, 0.7, BED.z], fov: 44, roll: -3},
  cast: {...who('king', KB.x, KB.z, {y: KB.y, lie: true, face: 'worried'})}}));
// ===== 3b. But leave the stump, with a band of iron and brass. (dream: the stump with the metal band, glinting)
sh(W('3:But'), (t) => base({loc: 'room', mood: 'night', coc: 16, ref: 'DANIEL 4:15',
  dream: {k: 1, grow: 1, beam: 1, cut: 1.0 + k01(t, W('3:But'), W('3:stump') + 0.3)},
  pop: popAt(t, W('3:stump'), 'LEAVE THE STUMP', '#ffffff', W('3:iron')) ?? popAt(t, W('3:iron'), 'IRON + BRASS', '#ffd84a'),
  cam: {pos: [BED.x + 0.15, 1.5, BED.z + 2.6 - (t - W('3:But')) * 0.08], look: [BED.x + 0.1, 0.7, BED.z], fov: 44, roll: 2},
  cast: {...who('king', KB.x, KB.z, {y: KB.y, lie: true, face: 'worried'})}}));

// ===== 4. His wise men had no clue. (hall: three wise men shrugging; the king glares)
sh(W('4:His'), (t) => base({coc: 5, ref: 'DANIEL 4:7', pop: popAt(t, W('4:no'), 'NO CLUE', '#ff6a4a', 99, 'THE WISE MEN:'),
  cam: {pos: kf(t, [[W('4:His'), [TC.x + 0.1, 1.75, TH.z + 8.4]], [W('4:So'), [TC.x + 0.1, 1.7, TH.z + 7.6]]]), look: [TC.x + 0.1, 1.25, TH.z + 1.6], fov: 46},
  cast: {...KING({face: 'angry', look: 0.1}), ...WISEMEN({motion: 'shake'})}}));
// ===== 4b. So he called Daniel. (Daniel walks up the red runner)
sh(W('4:So'), (t) => {
  const z = lerp(DN.z + 2.6, DN.z + 0.4, sstep(k01(t, W('4:So'), W('5:The'))));
  return base({coc: 9, ref: 'DANIEL 4:8', pop: popAt(t, W('4:Daniel'), 'DANIEL', '#7fc8ff'),
    cam: CLOSE(t, W('4:So'), W('5:The'), {x: DN.x, z}, {dx: 0.5, d0: 2.9, d1: 2.7, roll: 3}),
    cast: {...who('daniel', DN.x, z, {motion: 'walk', face: 'calm', look: -0.2})}});
});
// ===== 5. [daniel] The tree is you, O king. (Daniel points at the king)
sh(W('5:The'), (t) => base({coc: 9, ref: 'DANIEL 4:22', pop: popAt(t, W('5:you'), 'THE TREE = YOU', '#9ade4a'),
  cam: CLOSE(t, W('5:The'), W('5:king'), DN, {dx: -0.5, d0: 2.7, d1: 2.3, roll: -2}),
  cast: {...who('daniel', DN.x, DN.z, {pose: 'point', face: 'worried', talk: talk(t), look: -0.5})}}));
// ===== 5b. O king. (king close: shock)
sh(W('5:king'), (t) => base({coc: 11, shake: shakeAt(t, W('5:king') + 0.1, 4, 0.3),
  cam: KCLOSE(t, W('5:king'), W('5:will'), {dx: -0.3, d0: 2.9, d1: 2.5, roll: 3}),
  cast: {...KING({face: 'shock', look: 0.4})}}));
// ===== 5c. You will eat grass like the oxen, (Daniel, two hands out)
sh(W('5:will') - 0.2, (t) => base({coc: 10, pop: popAt(t, W('5:grass'), 'EAT GRASS', '#9ade4a'),
  cam: CLOSE(t, W('5:will') - 0.2, W('5:until'), DN, {dx: 0.5, d0: 3.0, d1: 2.7, roll: 2}),
  cast: {...who('daniel', DN.x, DN.z, {pose: 'plead', face: 'sad', talk: talk(t), look: -0.3})}}));
// ===== 5d. until you know that the Most High rules. (two-shot: Daniel points up; the king on the throne behind)
sh(W('5:until'), (t) => base({coc: 5, ref: 'DANIEL 4:25', rays: 0.25, pop: popAt(t, W('5:Most'), 'THE MOST HIGH RULES', '#ffd84a'),
  cam: {pos: kf(t, [[W('5:until'), [DN.x + 0.9, 1.6, DN.z + 4.4]], [W('6:But'), [DN.x + 0.9, 1.6, DN.z + 3.9]]]), look: [TC.x + 0.2, 1.4, TH.z + 1.2], fov: 46},
  cast: {...who('daniel', DN.x, DN.z, {pose: 'pointUp', face: 'determined', talk: talk(t), look: -0.4}), ...KING({face: 'worried', look: 0.3})}}));

// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(W('6:But'), (t) => ({...HOOK(1.6), pop: undefined, ref: undefined, freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. This whole chapter is a letter from the king himself. To the whole world. (letter card over the blurred hall)
sh(W('6:This'), (t) => base({coc: 16, ref: 'DANIEL 4:1', letter: k01(t, W('6:This'), W('6:This') + 0.5), letterN: t > W('6:king'),
  pop: popAt(t, W('6:To'), 'TO THE WHOLE WORLD', '#ffd84a'),
  cam: {pos: [TH.x + 0.2, 1.8, TH.z + 3.3 - (t - W('6:This')) * 0.12], look: [TH.x, 1.45, TH.z], fov: 42},
  cast: {...KING({pose: 'hold', item: 'scroll', face: 'calm'})}}));

// ===== 7. Twelve months later, (Babylon at dusk: the king strolls out in front of his palace)
sh(W('7:Twelve'), (t) => base({loc: 'street', mood: 'dusk', coc: 3, ref: 'DANIEL 4:29', pop: popAt(t, W('7:Twelve'), '12 MONTHS LATER', '#ffffff'),
  cam: {pos: kf(t, [[W('7:Twelve'), [KS.x + 0.4, 2.6, KS.z + 8.5]], [W('7:said'), [KS.x + 0.4, 2.2, KS.z + 7.0]]]), look: [KS.x, 1.4, KS.z - 1.0], fov: 50},
  cast: {...who('king', KS.x - 1.2 + (t - W('7:Twelve')) * 0.5, KS.z, {motion: 'walk', face: 'smug', look: 0.5})}}));
// ===== 7b. ...and said, (close: chin up, smug)
sh(W('7:said') - 0.15, (t) => base({loc: 'street', mood: 'dusk', coc: 10,
  cam: CLOSE(t, W('7:said') - 0.15, W('8:Is'), KS, {dx: 0.5, d0: 2.6, d1: 2.3, y: 1.2, ly: 1.3, roll: -3}),
  cast: {...who('king', KS.x, KS.z, {pose: 'fists', face: 'smug', look: 0.3})}}));
// ===== 8. [king] Is not this great Babylon, (low hero angle, arms wide over his city)
sh(W('8:Is'), (t) => base({loc: 'street', mood: 'dusk', coc: 4, ref: 'DANIEL 4:30', pop: popAt(t, W('8:great'), 'GREAT BABYLON', '#ffd84a'),
  cam: {pos: kf(t, [[W('8:Is'), [KS.x + 1.0, 0.9, KS.z + 4.6]], [W('8:that'), [KS.x + 0.8, 0.95, KS.z + 3.9]]]), look: [KS.x + 0.2, 1.75, KS.z - 1.0], fov: 52, roll: 4},
  cast: {...who('king', KS.x, KS.z, {pose: 'welcome', face: 'grin', talk: talk(t), look: 0.2})}}));
// ===== 8b. that I have built? (close: he taps his own chest)
sh(W('8:that'), (t) => base({loc: 'street', mood: 'dusk', coc: 11, pop: popAt(t, W('8:I'), 'I HAVE BUILT', '#ffffff'),
  cam: CLOSE(t, W('8:that'), W('9:Before'), KS, {dx: -0.4, d0: 2.4, d1: 2.1, ly: 1.3, roll: 2}),
  cast: {...who('king', KS.x, KS.z, {pose: 'cross', face: 'laugh', talk: talk(t), look: 0.1})}}));
// ===== 9. Before he finished, a voice came from heaven. (gold light falls; the king freezes)
sh(W('9:Before'), (t) => base({loc: 'street', mood: 'dusk', coc: 10, ref: 'DANIEL 4:31', rays: k01(t, W('9:voice') - 0.2, W('9:voice') + 0.3) * 1.2,
  shake: shakeAt(t, W('9:voice'), 2, 0.6), pop: popAt(t, W('9:voice'), 'A VOICE FROM HEAVEN', '#ffd84a'),
  cam: CLOSE(t, W('9:Before'), W('9:heaven'), KS, {dx: 0.4, d0: 2.2, d1: 2.5, ly: 1.3, roll: -2}),
  cast: {...who('king', KS.x, KS.z, {pose: t > W('9:voice') ? 'scared' : 'cross', face: t > W('9:voice') - 0.1 ? 'shock' : 'laugh', look: 0.3})}}));
// ===== 9b. ...from heaven. (high wide: the king small under the light)
sh(W('9:heaven'), (t) => base({loc: 'street', mood: 'dusk', coc: 2, rays: 1.1,
  cam: {pos: kf(t, [[W('9:heaven'), [KS.x + 0.3, 6.5, KS.z + 7.0]], [W('10:He'), [KS.x + 0.3, 7.2, KS.z + 7.8]]]), look: [KS.x, 0.9, KS.z], fov: 46},
  cast: {...who('king', KS.x, KS.z, {pose: 'cower', face: 'scared', look: 0.1})}}));

// ===== 10. He was driven out to the fields. (field: the king staggers in, robe torn, crown gone)
sh(W('10:He'), (t) => base({loc: 'field', coc: 4, ref: 'DANIEL 4:33', pop: popAt(t, W('10:driven'), 'DRIVEN OUT', '#ff6a4a'),
  cam: {pos: kf(t, [[W('10:He'), [KF.x - 0.6, 1.8, KF.z + 8.0]], [W('10:ate'), [KF.x - 0.3, 1.6, KF.z + 6.6]]]), look: [KF.x - 0.6, 1.0, KF.z - 0.6], fov: 48},
  cast: {...who('wild', KF.x - 2.4 + (t - W('10:He')) * 1.1, KF.z + 0.2, {motion: 'walk', pose: 'scared', face: 'scared', look: 0.5})}}));
// ===== 10b. He ate grass. (close: the king on his knees, chewing)
sh(W('10:ate') - 0.15, (t) => base({loc: 'field', coc: 9, pop: popAt(t, W('10:grass'), 'GRASS', '#9ade4a'),
  cam: KN(t, W('10:ate') - 0.15, W('10:hair'), {dx: -0.5, d0: 2.5, d1: 2.1, roll: -3}),
  cast: {...WILD({face: 'neutral', talk: (Math.sin(t * 14) + 1) * 0.3, look: 0.3})}}));
// ===== 10c. His hair grew like eagles' feathers. (close: the shaggy feather mane)
sh(W('10:hair') - 0.12, (t) => base({loc: 'field', coc: 11, pop: popAt(t, W('10:eagles'), "EAGLES' FEATHERS", '#ffffff'),
  sparkle: {at: [KF.x, 1.15, KF.z + 0.1], k: k01(t, W('10:hair'), W('10:feathers') + 0.4), s: 0.5},
  cam: KN(t, W('10:hair') - 0.12, W('10:nails'), {dx: 0.4, d0: 2.3, d1: 1.95, ly: 0.85, roll: 3}),
  cast: {...WILD({pose: 'kneel', face: 'sad', look: 0.2})}}));
// ===== 10d. His nails, like birds' claws. (the king holds up his clawed hands)
sh(W('10:nails') - 0.12, (t) => base({loc: 'field', coc: 11, pop: popAt(t, W('10:claws') - 0.1, "BIRDS' CLAWS", '#ffffff'),
  cam: CLOSE(t, W('10:nails') - 0.12, W('11:Seven'), KF, {dx: -0.3, d0: 2.8, d1: 2.5, roll: -2}),
  cast: {...WILD({pose: 'hands', face: 'shock', look: 0.1})}}));

// ===== 11. Seven times passed. (field wide at dusk; counter 1..7)
sh(W('11:Seven'), (t) => {
  const n = 1 + Math.min(6, Math.floor(k01(t, W('11:Seven'), W('11:passed') + 0.25) * 6.99));
  return base({loc: 'field', mood: n % 2 ? 'dusk' : 'day', coc: 2, ref: 'DANIEL 4:32',
    pop: {text: `${n} TIMES`, sub: 'SEVEN TIMES PASSED', k: n === 7 ? k01(t, W('11:passed'), W('11:passed') + 0.6) : 0.3, color: n === 7 ? '#ffd84a' : '#ffffff'},
    cam: {pos: kf(t, [[W('11:Seven'), [KF.x + 1.5, 3.2, KF.z + 10.5]], [W('11:Then'), [KF.x + 1.0, 2.8, KF.z + 9.0]]]), look: [KF.x + 0.3, 0.7, KF.z - 1.5], fov: 48},
    cast: {...WILD({face: 'sad', pose: 'kneelReach'})}});
});
// ===== 11b. Then he looked up to heaven. (he rises and lifts his eyes; gold rays)
sh(W('11:Then'), (t) => base({loc: 'field', coc: 9, ref: 'DANIEL 4:34', rays: k01(t, W('11:looked'), W('11:heaven')) * 0.9,
  pop: popAt(t, W('11:up'), 'HE LOOKED UP', '#ffd84a'),
  cam: CLOSE(t, W('11:Then'), W('11:And'), KF, {dx: 0.6, d0: 2.6, d1: 2.4, y: 1.0, ly: 1.35, roll: 3}),
  cast: {...who('wild', KF.x, KF.z, {pose: t > W('11:looked') ? 'reachUp' : 'stand', face: t > W('11:heaven') ? 'calm' : 'worried', look: 0.1})}}));
// ===== 11c. And his mind came back. (close: sparkles, a slow smile)
sh(W('11:And'), (t) => base({loc: 'field', coc: 11, rays: 0.6, pop: popAt(t, W('11:mind'), 'HIS MIND CAME BACK', '#ffffff'),
  sparkle: {at: [KF.x, 1.75, KF.z + 0.1], k: k01(t, W('11:mind'), W('12:The') + 0.1), s: 0.7},
  cam: CLOSE(t, W('11:And'), W('12:The'), KF, {dx: -0.4, d0: 2.5, d1: 2.2, roll: -2}),
  cast: {...who('wild', KF.x, KF.z, {pose: 'hands', face: t > W('11:came') ? 'grin' : 'calm', look: 0.2})}}));

// ===== 12. The most powerful king on earth ate grass like an ox. (callback: the hook framing)
sh(W('12:The'), (t) => HOOK(t, true));
// ===== 12b. Then he told the whole world (the hall: the king restored, the letter in his hand)
sh(W('12:Then'), (t) => base({coc: 10, ref: 'DANIEL 4:37', rays: 0.4,
  cam: KCLOSE(t, W('12:Then'), W('12:who'), {dx: 0.4, d0: 3.2, d1: 2.7, roll: 2}),
  cast: {...KING({pose: 'hold', item: 'scroll', face: 'grin', talk: talk(t), look: 0.1})}}));
// ===== 12c. who the real King is. (wide: the king points up; the whole court; pull back)
sh(W('12:who'), (t) => {
  const k = sstep(k01(t, W('12:who'), END));
  return base({coc: lerp(4, 1, k), rays: 0.5 + 0.4 * k, pop: popAt(t, W('12:real'), 'THE REAL KING', '#ffd84a'),
    cam: {pos: lerp3([TC.x + 0.3, 1.9, TH.z + 6.6], [TC.x + 0.3, 2.6, TH.z + 9.8], k), look: lerp3([TC.x + 0.1, 1.45, TH.z + 0.8], [TC.x + 0.1, 1.7, TH.z], k), fov: lerp(46, 50, k)},
    cast: {...KING({pose: 'pointUp', face: 'grin', look: 0.1}), ...GUARDS(), ...WISEMEN({pose: 'kneel', face: 'calm', motion: 'none'}), ...who('daniel', DN.x + 0.9, DN.z + 0.2, {pose: 'kneel', face: 'calm', look: -0.3})}});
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

// ---------------- NEW: the field outside Babylon ----------------
function rnd(i: number) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function grassTex() {
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  g.fillStyle = '#62ad3c'; g.fillRect(0, 0, S, S);
  const cols = ['#6fbd45', '#559c33', '#7ac84f', '#4f9230', '#86c957'];
  for (let i = 0; i < 260; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(rnd(i) * S, rnd(i + 900) * S, 20 + rnd(i + 50) * 70, 14 + rnd(i + 70) * 40, rnd(i + 3) * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 4200; i++) {
    const x = rnd(i + 2000) * S, y = rnd(i + 7000) * S, h = 6 + rnd(i + 31) * 12;
    g.strokeStyle = i % 3 ? 'rgba(40,90,25,0.75)' : 'rgba(150,215,90,0.8)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - h * 0.6, x + (rnd(i) - 0.5) * 6, y - h); g.stroke();
  }
  for (let i = 0; i < 160; i++) { g.fillStyle = i % 3 ? '#fff6c8' : '#ffd23a'; g.beginPath(); g.arc(rnd(i + 400) * S, rnd(i + 600) * S, 2.6, 0, 7); g.fill(); }
  for (let i = 0; i < 70; i++) { g.fillStyle = '#b9ab90'; g.strokeStyle = 'rgba(60,40,20,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(rnd(i + 3300) * S, rnd(i + 3500) * S, 4, 3, 0, 0, 7); g.fill(); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.anisotropy = 8; return t;
}
function buildField() {
  const G = new THREE.Group(); G.position.set(FX, 0, 0);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshLambertMaterial({map: grassTex()}));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.005; ground.receiveShadow = true; G.add(ground);
  // grass tufts (instanced)
  const N = 2600;
  const tuft = new THREE.ConeGeometry(0.045, 0.3, 4); tuft.translate(0, 0.15, 0);
  const im = new THREE.InstancedMesh(tuft, new THREE.MeshLambertMaterial({color: '#ffffff'}), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const keep = [{x: KF.x - FX, z: KF.z}, ...OXEN.map((o) => ({x: o.x - FX, z: o.z}))];
  let n = 0;
  for (let i = 0; n < N && i < N * 3; i++) {
    const r = Math.sqrt(rnd(i + 11)) * 32, a = rnd(i + 17) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r - 4;
    if (keep.some((p) => Math.hypot(p.x - x, p.z - z) < 0.55)) continue;
    const s = 0.7 + rnd(i + 5) * 0.9;
    q.setFromEuler(new THREE.Euler((rnd(i + 2) - 0.5) * 0.4, 0, (rnd(i + 3) - 0.5) * 0.4));
    m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s * (0.8 + rnd(i + 9) * 0.8), s)); im.setMatrixAt(n, m);
    im.setColorAt(n, col.set(['#4f9a30', '#6dba40', '#3f8526', '#86c957'][i % 4])); n++;
  }
  im.count = n; im.castShadow = false; im.receiveShadow = true; G.add(im);
  // bushes
  const bushM = [new THREE.MeshLambertMaterial({color: '#3f8a34'}), new THREE.MeshLambertMaterial({color: '#4f9c3a'})];
  for (let i = 0; i < 22; i++) {
    const a = rnd(i + 70) * Math.PI * 2, r = 9 + rnd(i + 80) * 22, x = Math.cos(a) * r, z = Math.sin(a) * r - 6;
    if (z > 3) continue;
    for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rnd(i * 3 + j) * 0.5, 14, 10), bushM[j % 2]); b.scale.y = 0.75; b.position.set(x + (j - 1) * 0.55, 0.35, z + (j % 2) * 0.3); b.castShadow = true; G.add(b); }
  }
  // a few round shade trees
  const trunkM = new THREE.MeshLambertMaterial({color: '#6a4426'}), leafM = new THREE.MeshLambertMaterial({color: '#3c8a32'}), leafM2 = new THREE.MeshLambertMaterial({color: '#57a63e'});
  for (const [x, z, s] of [[-9, -12, 1.2], [8, -15, 1.4], [15, -8, 1.0], [-16, -6, 1.1], [-3, -24, 1.6], [22, -22, 1.5]] as [number, number, number][]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.4 * s, 10), trunkM); tr.position.set(x, 1.2 * s, z); tr.castShadow = true; G.add(tr);
    for (let j = 0; j < 4; j++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.0 * s, 16, 12), j % 2 ? leafM : leafM2); l.scale.y = 0.7; l.position.set(x + Math.cos(j * 1.7) * 0.8 * s, 2.7 * s + (j % 2) * 0.4 * s, z + Math.sin(j * 1.7) * 0.6 * s); l.castShadow = true; G.add(l); }
  }
  // far hills
  const hillM = new THREE.MeshLambertMaterial({color: '#86b060'}), hillM2 = new THREE.MeshLambertMaterial({color: '#9cbf74'});
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), i % 2 ? hillM : hillM2); h.scale.set(26 + rnd(i) * 22, 5 + rnd(i + 4) * 6, 16); h.position.set(-110 + i * 28, -1, -85 - rnd(i + 9) * 25); G.add(h); }
  const city = buildCityFar(0.9); city.position.set(-30, 0, -190); G.add(city);
  return G;
}
// a 2D inked ox (side view, facing left), grazing (head down) or head up
function oxTex(graze: boolean) {
  const S = 512; const c = document.createElement('canvas'); c.width = S; c.height = 384; const g = c.getContext('2d')!;
  const ink = '#2c1a17'; g.lineJoin = 'round'; g.lineCap = 'round';
  const body = '#9a5f34', belly = '#c88d5a', dark = '#6e4022';
  const legs: [number, number][] = [[150, 250], [190, 255], [345, 250], [385, 255]];
  for (const [i, [x, y]] of legs.entries()) { g.fillStyle = i % 2 ? dark : body; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.roundRect(x - 15, y - 30, 30, 112, 10); g.fill(); g.stroke(); g.fillStyle = '#3a2418'; g.beginPath(); g.roundRect(x - 16, y + 70, 32, 18, 5); g.fill(); g.stroke(); }
  // tail
  g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(420, 150); g.quadraticCurveTo(455, 200, 440, 268); g.stroke(); g.fillStyle = '#3a2418'; g.beginPath(); g.ellipse(440, 276, 11, 18, 0.2, 0, 7); g.fill();
  // body
  g.fillStyle = body; g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.ellipse(270, 190, 165, 92, 0, 0, 7); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.ellipse(270, 190, 161, 88, 0, 0, 7); g.clip();
  g.fillStyle = belly; g.beginPath(); g.ellipse(270, 270, 150, 46, 0, 0, 7); g.fill();
  g.fillStyle = '#f3e6cc'; g.beginPath(); g.ellipse(330, 150, 46, 30, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(220, 175, 28, 20, -0.4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(60,30,15,0.45)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(160 + i * 26, 130 + (i % 3) * 8); g.quadraticCurveTo(170 + i * 26, 160, 162 + i * 26, 190); g.stroke(); }
  g.restore();
  // head + neck
  const hx = 95, hy = graze ? 285 : 140;
  g.fillStyle = body; g.strokeStyle = ink; g.lineWidth = 8;
  g.beginPath(); g.moveTo(150, 140); g.quadraticCurveTo(110, graze ? 200 : 130, hx + 20, hy - 20); g.lineTo(hx + 40, hy + 22); g.quadraticCurveTo(140, graze ? 260 : 200, 175, 235); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(hx, hy, 50, 40, graze ? 0.9 : 0.2, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#e8b9a0'; g.beginPath(); g.ellipse(hx - 28, hy + (graze ? 28 : 14), 26, 20, graze ? 0.9 : 0.2, 0, 7); g.fill(); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.arc(hx - 34, hy + (graze ? 30 : 12), 4, 0, 7); g.fill();
  g.beginPath(); g.ellipse(hx + 8, hy - (graze ? 4 : 10), 6, 8, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + 10, hy - (graze ? 6 : 12), 2, 0, 7); g.fill();
  // horns + ear
  g.fillStyle = '#f2e6c8'; g.strokeStyle = ink; g.lineWidth = 6;
  const hb = graze ? [hx + 30, hy - 30] : [hx + 22, hy - 34];
  g.beginPath(); g.moveTo(hb[0] - 10, hb[1]); g.quadraticCurveTo(hb[0] - 10, hb[1] - 60, hb[0] - 40, hb[1] - 66); g.quadraticCurveTo(hb[0] - 20, hb[1] - 40, hb[0] + 10, hb[1] + 4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = dark; g.beginPath(); g.ellipse(hb[0] + 22, hb[1] + 6, 24, 11, -0.4, 0, 7); g.fill(); g.stroke();
  if (graze) { g.strokeStyle = '#3f8a26'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(hx - 40 + i * 6, hy + 50); g.lineTo(hx - 46 + i * 7, hy + 26); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
class Ox {
  mesh: THREE.Mesh;
  constructor(tex: THREE.Texture, public flip: boolean) {
    const w = 2.3, h = (w * 384) / 512;
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - h * (384 - 340) / 384, 0);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(0.92, 0.9, 0.86)}));
    this.mesh.layers.set(NOINK); this.mesh.castShadow = true;
  }
  face(cam: THREE.Camera) {
    const p = new THREE.Vector3(); cam.getWorldPosition(p); const wp = new THREE.Vector3(); this.mesh.getWorldPosition(wp);
    this.mesh.rotation.set(0, Math.atan2(p.x - wp.x, p.z - wp.z), 0); this.mesh.scale.x = this.flip ? -1 : 1;
  }
}
// the king's bed (room-local): head (pillow) at -x
function buildBed() {
  const G = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({color: '#8a5a2e'}), gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')});
  const sheet = new THREE.MeshLambertMaterial({color: '#f4ecd8'}), purple = new THREE.MeshLambertMaterial({color: '#6a2a9a'}), pillow = new THREE.MeshLambertMaterial({color: '#fff6e6'});
  const bx = BED.x - RM.x, bz = BED.z - RM.z;
  box(G, 2.5, 0.34, 1.1, wood, bx, 0.22, bz); box(G, 2.42, 0.14, 1.0, sheet, bx, 0.46, bz);
  box(G, 1.45, 0.07, 1.06, purple, bx + 0.45, 0.55, bz); box(G, 1.47, 0.02, 1.08, gold, bx + 0.45, 0.59, bz);
  box(G, 0.12, 1.05, 1.1, wood, bx - 1.25, 0.52, bz); box(G, 0.16, 0.08, 1.16, gold, bx - 1.25, 1.06, bz);
  const pl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), pillow); pl.scale.set(1, 0.38, 1.4); pl.position.set(bx - 0.92, 0.6, bz); G.add(pl);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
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
  oxen: Ox[] = [];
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
    room.add(buildBed());
    const tb = buildTable(); room.add(tb.G); this.tableG = tb.G; this.feastL = tb.feastL; this.vegL = tb.vegL;
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
    this.street.add(this.sword);
    this.street.add(buildField());
    const oxT = [oxTex(false), oxTex(true)];
    for (const o of OXEN) { const ox = new Ox(oxT[o.graze ? 1 : 0], o.flip); ox.mesh.position.set(o.x, 0, o.z); this.street.add(ox.mesh); this.oxen.push(ox); }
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
    this.oxen.forEach((o) => o.face(cam));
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
// the dream card: the great tree (grow 0..1), the holy one's gold beam, the tree cut down (cut 0..1), then the stump with a band of iron and brass (cut 1..2)
const DreamCard: React.FC<{d: Dream; t: number}> = ({d, t}) => {
  const sc = 0.72 + 0.28 * sstep(d.k), g = d.grow, cut = d.cut ?? 0, beam = d.beam ?? 0;
  const fall = sstep(Math.min(1, cut)), stump = Math.max(0, Math.min(1, cut - 1)) + (cut >= 1 ? 0.0001 : 0);
  const topY = 690 - 640 * g;            // canopy centre rises with growth
  const cr = 120 + 230 * g;               // canopy radius
  const clumps = Array.from({length: 13}).map((_, i) => ({a: (i / 13) * Math.PI * 2, r: 0.55 + 0.25 * ((i * 7) % 3) / 2, s: 0.42 + 0.12 * (i % 3)}));
  const leaves = Array.from({length: 26}).map((_, i) => ({x: 430 + Math.cos(i * 2.4) * (80 + (i % 5) * 50), y: 200 + (i % 7) * 50}));
  return (
    <div style={{position: 'absolute', left: 110, top: 470, width: 860, height: 800, opacity: Math.min(1, d.k * 2), transform: `scale(${sc}) rotate(-1.5deg)`, transformOrigin: '50% 50%'}}>
      <svg width={860} height={800} viewBox="0 0 860 800">
        <defs>
          <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1f5c" /><stop offset="0.65" stopColor="#7a5ab8" /><stop offset="1" stopColor="#c89ad8" /></linearGradient>
          <linearGradient id="dbeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6c0" stopOpacity="0.95" /><stop offset="1" stopColor="#ffc84a" stopOpacity="0.15" /></linearGradient>
          <radialGradient id="dglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffffff" /><stop offset="0.35" stopColor="#ffe7a0" stopOpacity="0.9" /><stop offset="1" stopColor="#ffd060" stopOpacity="0" /></radialGradient>
          <clipPath id="dclip"><rect x="8" y="8" width="844" height="784" rx="30" /></clipPath>
        </defs>
        <g clipPath="url(#dclip)">
          <rect x="0" y="0" width="860" height="800" fill="url(#dsky)" />
          {Array.from({length: 30}).map((_, i) => <circle key={i} cx={(i * 137) % 860} cy={(i * 59) % 420} r={i % 4 ? 2.2 : 3.4} fill="#fff" opacity={0.5 + 0.5 * Math.sin(t * 3 + i)} />)}
          {/* the beam of the holy one */}
          {beam > 0 ? <g opacity={beam}><path d={`M380 -20 L480 -20 L${560} ${80 + 640 * beam} L${300} ${80 + 640 * beam} Z`} fill="url(#dbeam)" /><circle cx={430} cy={70} r={70 + 8 * Math.sin(t * 6)} fill="url(#dglow)" /></g> : null}
          {/* ground */}
          <path d="M0 690 Q 220 650 430 668 T 860 680 L 860 800 L 0 800 Z" fill="#4f9a3a" stroke="#141014" strokeWidth={7} />
          {Array.from({length: 40}).map((_, i) => <path key={i} d={`M${12 + i * 21} 760 l3 -16 l3 16`} stroke="#2f6a22" strokeWidth={3} fill="none" />)}
          {/* the tree */}
          {stump < 0.001 ? (
            <g transform={`rotate(${fall * 78} 460 690)`} opacity={1 - Math.max(0, fall - 0.75) * 4}>
              <path d={`M405 700 Q 418 ${topY + 200} 410 ${topY + 60} L 450 ${topY + 60} Q 448 ${topY + 200} 465 700 Z`} fill="#7a4a26" stroke="#141014" strokeWidth={8} />
              {clumps.map((c, i) => <circle key={i} cx={435 + Math.cos(c.a) * cr * c.r} cy={topY + Math.sin(c.a) * cr * c.r * 0.8} r={cr * c.s} fill={i % 2 ? '#3f9a3a' : '#56b244'} stroke="#141014" strokeWidth={7} />)}
              <circle cx={435} cy={topY} r={cr * 0.55} fill="#4aa63e" />
              {g > 0.5 ? clumps.map((c, i) => <circle key={'f' + i} cx={435 + Math.cos(c.a + 0.4) * cr * 0.6} cy={topY + Math.sin(c.a + 0.4) * cr * 0.45} r={9} fill="#ff6a3a" stroke="#141014" strokeWidth={3} />) : null}
              {g > 0.6 ? [0, 1, 2, 3].map((i) => <path key={'b' + i} d={`M${330 + i * 70} ${topY - 40 + (i % 2) * 60} q 12 -12 24 0 q 12 -12 24 0`} stroke="#141014" strokeWidth={5} fill="none" />) : null}
            </g>
          ) : null}
          {/* beasts in its shade */}
          {stump < 0.001 && g > 0.5 && fall < 0.5 ? (
            <g>
              <ellipse cx={230} cy={690} rx={52} ry={30} fill="#f4ecd8" stroke="#141014" strokeWidth={6} /><circle cx={182} cy={676} r={17} fill="#3a2a22" stroke="#141014" strokeWidth={5} />
              <ellipse cx={640} cy={688} rx={60} ry={32} fill="#9a5f34" stroke="#141014" strokeWidth={6} /><circle cx={698} cy={672} r={20} fill="#9a5f34" stroke="#141014" strokeWidth={5} />
            </g>
          ) : null}
          {/* falling leaves */}
          {fall > 0 && fall < 1 ? leaves.map((l, i) => <ellipse key={'l' + i} cx={l.x + fall * (i % 2 ? 120 : -80)} cy={l.y + fall * 420} rx={10} ry={6} fill={i % 2 ? '#56b244' : '#ff6a3a'} stroke="#141014" strokeWidth={2.5} />) : null}
          {/* the stump with a band of iron and brass */}
          {cut >= 1 ? (
            <g opacity={Math.min(1, stump * 3 + 0.3)}>
              <path d="M385 700 L392 595 Q 435 575 478 595 L485 700 Z" fill="#7a4a26" stroke="#141014" strokeWidth={8} />
              <ellipse cx={435} cy={597} rx={43} ry={13} fill="#e8c890" stroke="#141014" strokeWidth={6} />
              <ellipse cx={435} cy={597} rx={24} ry={7} fill="none" stroke="#a87a48" strokeWidth={3} />
              <rect x={384} y={625} width={102} height={18} fill="#8a909c" stroke="#141014" strokeWidth={5} />
              <rect x={383} y={646} width={104} height={18} fill="#e0a43a" stroke="#141014" strokeWidth={5} />
              <circle cx={470} cy={634} r={12 + 6 * Math.sin(t * 9)} fill="url(#dglow)" opacity={stump} />
            </g>
          ) : null}
        </g>
        <rect x="8" y="8" width="844" height="784" rx="30" fill="none" stroke="#141014" strokeWidth={14} />
      </svg>
      <div style={{position: 'absolute', left: 30, top: 24, padding: '6px 20px', borderRadius: 30, background: '#fff', border: '6px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 34, color: '#5a2a8a'}}>THE DREAM</div>
    </div>
  );
};
// the letter (Daniel 4:1): the king's own proclamation
const Letter: React.FC<{k: number; n: boolean}> = ({k, n}) => {
  const sc = 0.7 + 0.3 * sstep(k);
  const lines = Array.from({length: 6});
  return (
    <div style={{position: 'absolute', left: 140, top: 500, width: 800, height: 640, opacity: Math.min(1, k * 2), transform: 'scale(' + sc + ') rotate(-2deg)', transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', left: 30, top: 0, width: 740, height: 640, background: 'linear-gradient(180deg,#f8ecd0,#ecd9ae)', border: '8px solid #141014', borderRadius: 10, boxShadow: '0 14px 0 rgba(0,0,0,0.3)', overflow: 'hidden'}}>
        <div style={{textAlign: 'center', marginTop: 24, fontFamily: 'Poppins', fontWeight: 700, fontSize: 46, color: '#5a2a8a'}}>DANIEL CHAPTER 4</div>
        <div style={{margin: '14px 50px 6px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: '#3a2a1a'}}>"Nebuchadnezzar the king, unto all people, nations, and languages..."</div>
        <div style={{margin: '0 50px 12px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: '#3a2a1a'}}>"I Nebuchadnezzar..."</div>
        {lines.map((_, i) => <div key={i} style={{height: 11, margin: '15px 56px', width: 600 - ((i * 53) % 140), background: '#8a7050', borderRadius: 6, opacity: 0.5}} />)}
      </div>
      {[0, 770].map((x) => <div key={x} style={{position: 'absolute', left: x, top: -20, width: 30, height: 680, background: '#b07a40', border: '7px solid #141014', borderRadius: 14}} />)}
      {n ? <div style={{position: 'absolute', left: 120, top: 380, padding: '16px 30px', background: '#fff', border: '9px solid #c0222a', borderRadius: 18, transform: 'rotate(-7deg)', fontFamily: 'Poppins', fontWeight: 700, fontSize: 58, color: '#c0222a', whiteSpace: 'nowrap'}}>WRITTEN BY THE KING</div> : null}
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const GrassEp: React.FC = () => {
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
        {s.dream ? <div style={{position: 'absolute', inset: 0, background: 'rgba(120,80,200,' + (0.35 * s.dream.k).toFixed(3) + ')', mixBlendMode: 'multiply'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.dream ? <DreamCard d={s.dream} t={t} /> : null}
      {s.letter !== undefined ? <Letter k={s.letter} n={!!s.letterN} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
