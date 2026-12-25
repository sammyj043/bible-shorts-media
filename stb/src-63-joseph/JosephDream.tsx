// Episode 63-joseph (STB 5 PM): Joseph finds out Mary is with child (Matthew 1:18-25), ~52 s, Formula v3.
// Engine from Josiah.tsx minus the temple. Sets: locations9 street = Nazareth (DOORS HOUSE door at x 0 = Joseph's house);
// locations9 room at x +150 = Joseph's workshop (day), bedroom (night / dream) and the birth (manger).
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
import {buildStreet, buildRoom, box, LAMPS, makeLamp} from './locations9';
import timing from '../../public/episodes/63-joseph/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/63-joseph/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const JP_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = JP_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  joseph: {body: '#c98a3e', body2: '#f3e3c3', long: 1.1, stripes: true, belt: '#5a3418', bandana: '#4f7a3a', beard: '#3b2418', mustache: '#3b2418'},
  josephS: {body: '#c98a3e', body2: '#f3e3c3', long: 0.2, stripes: true, belt: '#5a3418', bandana: '#4f7a3a', beard: '#3b2418', mustache: '#3b2418'},
  mary: {body: '#3f7fd0', body2: '#f4ecd8', long: 1.5, hood: '#a9d4f5', hair: '#4a2a1a', lashes: true},
  maryB: {body: '#3f7fd0', long: 1.5, hood: '#a9d4f5', hair: '#4a2a1a', lashes: true, bump: true},
  angel: {body: '#fffaf0', body2: '#f6d271', long: 1.6, sash: '#f2c23a', hair: '#e8b84a', wings: true, scale: 1.05},
  v0: {body: '#c0566a', body2: '#f1e2c0', long: 1.4, hood: '#f0e2c0', lashes: true},
  v1: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.2, belt: '#5a4028', cap: '#d8703a', beard: '#e6e2da', old: true},
  v2: {body: '#7a4aa0', body2: '#f1e2c0', long: 1.3, hood: '#e0a43a', lashes: true, old: true},
  v3: {body: '#d86a3a', body2: '#f1e2c0', long: 1.2, bandana: '#3f8f8a', mustache: '#2c1a17'},
  v4: {body: '#3f8f8a', body2: '#f1e2c0', long: 1.2, stripes: true, hair: '#2a1a12', beard: '#2a1a12'},
  v5: {body: '#b8443a', body2: '#f1e2c0', long: 1.3, cap: '#e0b13a', beard: '#3b2a20'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  set?: 'shop' | 'bed' | 'manger'; blanket?: boolean;
  halo?: {at: V3; s: number; o?: number};
  card?: number; cardN?: number; think?: number;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'street', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space)
const RM = {x: 150, z: 0};
const JD = {x: -0.45, z: 2.2}, MD = {x: 0.6, z: 2.2};      // Joseph / Mary in front of his house
const MH = {x: 8.2, z: 1.1};                              // Mary at her family's door
const JW = {x: RM.x, z: -1.95};                           // Joseph behind the bench
const LY = {x: RM.x + 0.25, z: -1.85, y: 0.6};            // Joseph asleep on the bed (feet here, head ~1.6 m to -x)
const AN = {x: RM.x + 0.55, z: -2.7, y: 0.3};             // the angel beside the bed
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const JO = (p: {x: number; z: number}, o: Partial<CastSt> = {}) => who('joseph', p.x, p.z, o);
const SLEEP = (o: Partial<CastSt> = {}) => who('joseph', LY.x, LY.z, {y: LY.y, lie: true, face: 'sleep', ...o});
const ANGEL = (t: number, o: Partial<CastSt> = {}) => who('angel', AN.x, AN.z, {y: AN.y + Math.sin(t * 2) * 0.04, pose: 'welcome', face: 'tender', look: -0.4, ...o});
const AHALO = (o = 1) => ({at: [AN.x, AN.y + 1.35, AN.z - 0.35] as V3, s: 4.2, o});
// cameras
type P2 = {x: number; z: number};
const CLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.0)]], [b, [p.x + (o.dx ?? 0) * 0.7, o.y ?? 1.45, p.z + (o.d1 ?? 2.6)]]]) as V3,
  look: [p.x, o.ly ?? 1.22, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const MOVE = (t: number, a: number, b: number, p0: V3, p1: V3, look: V3, fov = 46, roll?: number) => ({pos: kf(t, [[a, p0], [b, p1]]) as V3, look, fov, roll});
const CROWD = (o: Partial<CastSt> = {}) => ({
  ...who('v0', -1.35, 1.35, {pose: 'point', face: 'angry', look: 0.5, ...o}), ...who('v1', -0.55, 0.75, {pose: 'point', face: 'angry', look: 0.3, ...o}),
  ...who('v2', 1.25, 0.75, {pose: 'shrug', face: 'shock', look: -0.3, ...o}), ...who('v3', 2.05, 1.35, {pose: 'fists', face: 'angry', look: -0.5, ...o}), ...who('v4', 0.35, 0.35, {pose: 'cross', face: 'angry', look: 0, ...o}),
});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Joseph found out Mary was pregnant.
const HOOK = (t: number, a: number, b: number): State => base({coc: 7,
  cam: MOVE(t, a, b, [0.2, 1.55, 6.7], [0.14, 1.5, 6.2], [0.08, 1.2, 2.2], 42, -2),
  cast: {...JO(JD, {pose: 'scared', face: 'shock', look: 0.7}), ...who('maryB', MD.x, MD.z, {pose: 'belly', face: 'hurt', look: -0.6})}});
sh(0, (t) => ({...HOOK(t, 0, W('0:And')), ref: 'MATTHEW 1:18', shake: shakeAt(t, 0, 2.5, 0.4), pop: {sub: 'MARY IS', text: 'PREGNANT', k: 0.3 + t, color: '#ffd84a', y: 275}}));
// ===== 0b. And the baby wasn't his. (punch in on Joseph)
sh(W('0:And'), (t) => base({coc: 11, pop: popAt(t, W("0:wasn't"), 'NOT HIS', '#ff6a5a'), shake: shakeAt(t, W("0:wasn't"), 3, 0.4),
  cam: CLOSE(t, W('0:And'), W('1:You'), JD, {dx: 0.3, d0: 3.1, d1: 2.6, roll: 4}),
  cast: {...JO(JD, {pose: 'stand', face: t > W("0:wasn't") ? 'hurt' : 'shock', look: 0.4})}}));
// ===== 1. You see, they were promised (betrothal: families around them)
sh(W('1:You'), (t) => base({coc: 5, pop: popAt(t, W('1:promised'), 'PROMISED', '#ffd84a'), sparkle: {at: [0.1, 1.2, 2.5], k: k01(t, W('1:promised'), W('1:other') + 0.4), s: 0.8},
  cam: MOVE(t, W('1:You'), W('1:But'), [-0.6, 1.8, 7.8], [-0.3, 1.65, 6.8], [0.1, 1.12, 2.0], 44, 2),
  cast: {...JO({x: -0.4, z: 2.3}, {pose: 'give', item: 'purse', face: 'grin', look: 0.5}), ...who('mary', 0.7, 2.3, {pose: 'pray', face: 'giggle', look: -0.5}), ...who('v1', -0.95, 0.9, {pose: 'cheer', face: 'laugh', look: 0.3}), ...who('v0', 1.25, 0.9, {pose: 'cheer', face: 'grin', look: -0.3}), ...who('v5', 0.15, 0.6, {pose: 'armsUp', face: 'laugh'})}}));
// ===== 1b. But she hadn't moved (Mary waves from her family's door)
sh(W('1:But'), (t) => base({coc: 8, cam: CLOSE(t, W('1:But'), W('1:into'), MH, {dx: -0.5, d0: 3.6, d1: 3.1, roll: -2}),
  cast: {...who('mary', MH.x, MH.z, {pose: 'wave', face: 'tender', look: -0.4})}}));
// ===== 1c. into his house yet. (Joseph's house, he sweeps out an empty doorway)
sh(W('1:into'), (t) => base({coc: 1, pop: popAt(t, W('1:house'), 'HIS HOUSE', '#ffffff'),
  cam: MOVE(t, W('1:into'), W('2:Nazareth'), [1.2, 1.4, 9.2], [0.8, 1.9, 8.2], [0, 1.9, 0], 50, 2),
  cast: {...JO({x: 0, z: 1.3}, {pose: 'wave', face: 'grin', look: 0.4})}}));
// ===== 2. Nazareth was a tiny town. (crane over the street)
sh(W('2:Nazareth'), (t) => base({coc: 0, ref: 'LUKE 1:26', pop: popAt(t, W('2:Nazareth'), 'NAZARETH', '#ffd84a'),
  cam: MOVE(t, W('2:Nazareth'), W('2:Soon'), [3.5, 8.8, 15.5], [2.6, 7.4, 13.5], [0, 1.8, -1], 50),
  cast: {...who('v0', -3.2, 3.2, {motion: 'walk', look: 0.3}), ...who('v1', 1.6, 3.0, {pose: 'cross'}), ...who('v4', 2.6, 3.2, {pose: 'shrug', face: 'grin', look: -0.4}), ...who('v5', -1.4, 4.5, {motion: 'walk'})}}));
// ===== 2b. Soon everyone would know. (gossip)
sh(W('2:Soon'), (t) => base({coc: 9, cam: MOVE(t, W('2:Soon'), W('3:And'), [-2.0, 1.55, 7.6], [-2.1, 1.5, 6.8], [-2.35, 1.12, 3.0], 42, -4),
  cast: {...who('v0', -2.85, 3.0, {pose: 'peek', face: t > W('2:everyone') ? 'shock' : 'smug', look: 0.6}), ...who('v2', -1.85, 3.0, {pose: 'scared', face: 'shock', look: -0.5})}}));
// ===== 3. And Joseph could have shamed her (imagined, faded: the crowd points at Mary)
sh(W('3:And'), (t) => base({coc: 4, gray: 0.55, cam: MOVE(t, W('3:And'), W('3:in'), [0.3, 1.9, 8.8], [0.3, 1.7, 7.8], [0.35, 1.1, 1.8], 46, 3),
  cast: {...CROWD(), ...who('maryB', 0.35, 2.7, {pose: 'belly', face: 'scared', look: 0})}}));
// ===== 3b. in front of all of them. (close on Mary, fingers all around)
sh(W('3:in'), (t) => base({coc: 9, gray: 0.55, cam: CLOSE(t, W('3:in'), W('4:But'), {x: 0.35, z: 2.7}, {dx: 0.2, d0: 3.3, d1: 2.8, roll: -4}),
  cast: {...CROWD(), ...who('maryB', 0.35, 2.7, {pose: 'belly', face: 'hurt', look: 0})}}));
// ===== 4. But he was a good man. (the workshop)
const SHOP = (o: Partial<State>) => base({loc: 'room', set: 'shop', ...o});
sh(W('4:But'), (t) => SHOP({coc: 5, ref: 'MATTHEW 1:19', pop: popAt(t, W('4:good'), 'A GOOD MAN', '#ffd84a'),
  cam: MOVE(t, W('4:But'), W('4:So'), [RM.x + 0.9, 1.75, 3.0], [RM.x + 0.5, 1.65, 2.3], [RM.x, 1.05, -1.7], 46),
  cast: {...JO(JW, {pose: 'point', item: 'hammer', face: 'calm', look: 0.2})}}));
// ===== 4b. So he made a plan. (close, thinking)
sh(W('4:So'), (t) => SHOP({coc: 10, cam: CLOSE(t, W('4:So'), W('4:End'), JW, {dx: -0.4, d0: 3.1, d1: 2.6, roll: 2}),
  cast: {...JO(JW, {pose: t > W('4:plan') ? 'pointUp' : 'think', face: t > W('4:plan') ? 'determined' : 'worried', look: 0.3})}}));
// ===== 4c. End it quietly. (two of them alone at dusk)
sh(W('4:End'), (t) => base({mood: 'dusk', coc: 6, pop: popAt(t, W('4:quietly'), 'QUIETLY', '#ffffff'),
  cam: MOVE(t, W('4:End'), W('4:crowd') - 0.35, [0.5, 1.6, 7.3], [0.3, 1.5, 6.6], [0.08, 1.1, 2.2], 42, -2),
  cast: {...JO(JD, {pose: 'hush', face: 'hurt', look: 0.5}), ...who('maryB', MD.x, MD.z, {pose: 'belly', face: 'hurt', look: -0.4})}}));
// ===== 4d. No crowd. (the empty street)
sh(W('4:crowd') - 0.35, (t) => base({mood: 'dusk', coc: 0, pop: popAt(t, W('4:crowd'), 'NO CROWD', '#ffffff'),
  cam: MOVE(t, W('4:crowd') - 0.35, W('4:shouting') - 0.3, [2.4, 4.6, 14.5], [1.9, 3.8, 12.8], [0, 1.8, -1], 50), cast: {}}));
// ===== 4e. No shouting. (Joseph, finger to lips)
sh(W('4:shouting') - 0.3, (t) => base({mood: 'dusk', coc: 11, pop: popAt(t, W('4:shouting'), 'NO SHOUTING', '#ffffff'),
  cam: CLOSE(t, W('4:shouting') - 0.3, W('5:But'), JD, {dx: 0.3, d0: 3.0, d1: 2.6, roll: 3}),
  cast: {...JO(JD, {pose: 'think', face: 'sad', look: 0.3})}}));
// ===== 5. But here's the weird part. (freeze, gray, ?)
sh(W('5:But'), (t) => base({mood: 'dusk', coc: 11, freeze: W('5:But') - 0.05, gray: 1, question: k01(t, W('5:weird'), W('5:weird') + 0.6),
  cam: CLOSE(1, 0, 1, JD, {dx: 0.3, d0: 3.0, d1: 2.6, roll: 3}), cast: {...JO(JD, {pose: 'think', face: 'sad', look: 0.3})}}));
// ===== 5b. Joseph never says a word about it. (workshop: he looks up, mouth shut, looks down)
sh(W('5:Joseph'), (t) => SHOP({coc: 10, think: k01(t, W('5:never'), W('5:never') + 0.4),
  cam: CLOSE(t, W('5:Joseph'), W('5:In'), JW, {dx: 0.4, d0: 3.4, d1: 2.9, roll: -2}),
  cast: {...JO(JW, {pose: 'point', item: 'hammer', face: 'neutral', look: t > W('5:word') ? 0.6 : -0.4})}}));
// ===== 5c. In the whole Bible, he's never quoted. (the card)
sh(W('5:In'), (t) => SHOP({coc: 16, card: k01(t, W('5:In'), W('5:In') + 0.4), cardN: k01(t, W('5:quoted') - 0.15, W('5:quoted') + 0.2), shake: shakeAt(t, W('5:quoted'), 3, 0.4),
  cam: MOVE(t, W('5:In'), W('5:Not'), [RM.x + 0.4, 1.6, 2.2], [RM.x + 0.2, 1.55, 1.6], [RM.x, 1.2, -1.7], 44), cast: {...JO(JW, {pose: 'cross', face: 'neutral'})}}));
// ===== 5d. Not once. (deadpan stare)
sh(W('5:Not'), (t) => SHOP({coc: 12, pop: popAt(t, W('5:once'), 'NOT ONCE', '#ff6a5a'),
  cam: CLOSE(t, W('5:Not'), W('6:He'), JW, {dx: 0.1, d0: 2.8, d1: 2.4, roll: -3}), cast: {...JO(JW, {pose: 'cross', face: 'neutral', look: 0})}}));
// ===== 6. He just thinks it over. (night, sitting on the bed)
const BEDS = (o: Partial<State>) => base({loc: 'room', set: 'bed', mood: 'night', ...o});
const SITP = {x: RM.x - 0.35, z: -1.32};
const JS = (o: Partial<CastSt> = {}) => who('josephS', SITP.x, SITP.z, {y: 0.05, ...o});
sh(W('6:He'), (t) => BEDS({coc: 6, ref: 'MATTHEW 1:20', think: k01(t, W('6:thinks'), W('6:thinks') + 0.4),
  cam: MOVE(t, W('6:He'), W('6:And'), [RM.x + 0.5, 1.4, 3.0], [RM.x + 0.2, 1.3, 2.3], [RM.x - 0.2, 0.75, -1.4], 44, 2),
  cast: {...JS({pose: 'sitThink', face: 'worried', look: 0.4})}}));
// ===== 6b. And falls asleep.
sh(W('6:And'), (t) => BEDS({coc: 6, blanket: true,
  cam: MOVE(t, W('6:And'), W('7:And'), [RM.x - 0.3, 1.9, 2.2], [RM.x - 0.6, 1.6, 1.4], [RM.x - 0.75, 0.42, -1.85], 44, -3), cast: {...SLEEP()}}));
// ===== 7. And in his dream, (gold light blooms over the bed)
const DREAM = (o: Partial<State>) => BEDS({mood: 'dream', blanket: true, ...o});
sh(W('7:And'), (t) => DREAM({coc: 3, rays: k01(t, W('7:And'), W('7:angel')) * 1.2, halo: AHALO(k01(t, W('7:in'), W('7:angel'))), pop: popAt(t, W('7:dream'), 'A DREAM', '#ffd84a'),
  cam: MOVE(t, W('7:And'), W('7:an#2'), [RM.x - 0.4, 2.0, 4.6], [RM.x - 0.3, 1.9, 4.0], [RM.x - 0.3, 0.95, -2.2], 48), cast: {...SLEEP()}}));
// ===== 7b. an angel shows up.
sh(W('7:an#2'), (t) => DREAM({coc: 3, rays: 1.2, halo: AHALO(), shake: shakeAt(t, W('7:angel'), 3, 0.3), sparkle: {at: [AN.x, 1.6, AN.z + 0.3], k: k01(t, W('7:angel'), W('8:Joseph') + 0.2), s: 1.6},
  cam: MOVE(t, W('7:an#2'), W('8:Joseph'), [RM.x, 1.6, 4.4], [RM.x - 0.1, 1.55, 3.7], [RM.x - 0.2, 1.05, -2.3], 48, -3),
  cast: {...SLEEP(), ...ANGEL(t, {pose: 'bless', y: AN.y + 0.7 * (1 - sstep(k01(t, W('7:an#2'), W('7:shows') + 0.2)))})}}));
// ===== 8. [angel] Joseph, thou son of David, (close)
const APOS = {x: AN.x, z: AN.z};
sh(W('8:Joseph'), (t) => DREAM({coc: 10, rays: 1, halo: AHALO(0.8), ref: 'MATTHEW 1:20',
  cam: CLOSE(t, W('8:Joseph'), W('8:fear'), APOS, {dx: -0.4, d0: 4.0, d1: 3.5, y: 1.75, ly: 1.5, roll: 2}), cast: {...ANGEL(t, {talk: talk(t), pose: 'welcome'})}}));
// ===== 8b. fear not (sleeping Joseph, his face softens, gold light on him)
sh(W('8:fear'), (t) => DREAM({coc: 6, rays: 1, pop: popAt(t, W('8:fear'), 'FEAR NOT', '#ffd84a'),
  cam: MOVE(t, W('8:fear'), W('8:Mary') - 0.1, [RM.x - 0.8, 1.6, 1.4], [RM.x - 0.9, 1.4, 0.9], [RM.x - 0.95, 0.42, -1.85], 42, 3), cast: {...SLEEP()}}));
// ===== 8c. Mary thy wife. (Mary in gold light at her door)
sh(W('8:Mary') - 0.1, (t) => base({mood: 'dusk', coc: 10, rays: 1,
  cam: CLOSE(t, W('8:Mary') - 0.1, W('9:The'), MH, {dx: 0.3, d0: 3.2, d1: 2.9, roll: -2}), cast: {...who('maryB', MH.x, MH.z, {pose: 'belly', face: 'tender', look: -0.2})}}));
// ===== 9. The baby was from God. (her belly glows)
sh(W('9:The'), (t) => base({mood: 'dusk', coc: 8, rays: 1.5, ref: 'MATTHEW 1:20', pop: popAt(t, W('9:God'), 'FROM GOD', '#ffd84a'), sparkle: {at: [MH.x, 0.95, MH.z + 0.3], k: k01(t, W('9:baby'), W('9:And')), s: 0.9},
  cam: CLOSE(t, W('9:The'), W('9:And'), MH, {dx: -0.3, d0: 4.2, d1: 3.6, y: 1.3, ly: 1.05, roll: 2}), cast: {...who('maryB', MH.x, MH.z, {pose: 'belly', face: 'giggle', look: 0.1})}}));
// ===== 9b. And he already had a name. (angel, finger up)
sh(W('9:And'), (t) => DREAM({coc: 10, rays: 1, halo: AHALO(0.8),
  cam: CLOSE(t, W('9:And'), W('10:Thou'), APOS, {dx: 0.4, d0: 4.2, d1: 3.8, y: 1.6, ly: 1.5, roll: -3}), cast: {...ANGEL(t, {pose: 'pointUp', face: 'tender'})}}));
// ===== 10. [angel] Thou shalt call his name JESUS: (two-shot over the bed)
sh(W('10:Thou'), (t) => DREAM({coc: 4, rays: 1.2, halo: AHALO(), ref: 'MATTHEW 1:21', pop: popAt(t, W('10:JESUS'), 'JESUS', '#ffd84a'),
  cam: MOVE(t, W('10:Thou'), W('10:for'), [RM.x - 0.4, 1.7, 4.3], [RM.x - 0.25, 1.6, 3.7], [RM.x - 0.2, 1.05, -2.3], 48, 2), cast: {...SLEEP(), ...ANGEL(t, {pose: 'give', talk: talk(t)})}}));
// ===== 10b. for he shall save his people from their sins. (low hero angle)
sh(W('10:for'), (t) => DREAM({coc: 9, rays: 1.5, halo: AHALO(),
  cam: CLOSE(t, W('10:for'), W('11:Joseph'), APOS, {dx: -0.3, d0: 4.0, d1: 3.3, y: 1.1, ly: 1.5, roll: 3}), cast: {...ANGEL(t, {pose: 'bless', talk: talk(t)})}}));
// ===== 11. Joseph woke up. (morning, bolt upright)
sh(W('11:Joseph'), (t) => base({loc: 'room', set: 'bed', coc: 6, ref: 'MATTHEW 1:24', shake: shakeAt(t, W('11:woke'), 3, 0.4), pop: popAt(t, W('11:woke'), 'AWAKE', '#ffffff'),
  cam: MOVE(t, W('11:Joseph'), W('11:And'), [RM.x + 0.2, 1.4, 2.6], [RM.x, 1.3, 1.9], [RM.x - 0.2, 0.75, -1.4], 44, -3), cast: {...JS({pose: 'sitHold', face: 'shock', look: 0.1})}}));
// ===== 11b. And he still didn't say anything. (close, lips shut)
sh(W('11:And'), (t) => base({loc: 'room', set: 'bed', coc: 11, think: k01(t, W("11:didn't"), W("11:didn't") + 0.4),
  cam: CLOSE(t, W('11:And'), W('11:He'), SITP, {dx: 0.3, d0: 3.9, d1: 3.5, y: 1.25, ly: 1.08, roll: 2}), cast: {...JS({pose: 'sit', face: t > W('11:say') ? 'determined' : 'neutral', look: 0.2})}}));
// ===== 11c. He just went (striding down the street)
sh(W('11:He#2'), (t) => { const x = lerp(2.2, 5.0, k01(t, W('11:He#2'), W('11:brought') + 0.1));
  return base({coc: 6, cam: {pos: [x + 0.8, 1.6, 8.2], look: [x + 0.2, 1.1, 3.2], fov: 44, roll: -3}, cast: {...JO({x, z: 3.2}, {motion: 'walk', face: 'determined', look: 0.6}), ...who('v4', 5.7, 1.7, {pose: 'shrug', face: 'shock', look: -0.4})}}); });
// ===== 11d. and brought Mary home. (side by side to his door)
sh(W('11:brought') + 0.1, (t) => { const k = k01(t, W('11:brought') + 0.1, W('12:Months')); const z = lerp(3.6, 2.4, k);
  return base({coc: 4, pop: popAt(t, W('11:home'), 'HOME', '#ffd84a'), cam: MOVE(t, W('11:brought'), W('12:Months'), [0.5, 1.8, 8.8], [0.3, 1.7, 7.8], [0.05, 1.25, 1.8], 46, 2),
    cast: {...JO({x: -0.45, z}, {pose: 'welcome', motion: 'walk', face: 'grin', look: 0.5}), ...who('maryB', 0.6, z, {pose: 'belly', motion: 'walk', face: 'giggle', look: -0.4})}}); });
// ===== 12. Months later, the baby was born. (manger, lamplight)
const BORN = (o: Partial<State>) => base({loc: 'room', set: 'manger', mood: 'dream', ...o});
const JB = {x: RM.x - 0.62, z: -1.75}, MB = {x: RM.x + 0.55, z: -1.75};
sh(W('12:Months'), (t) => BORN({coc: 5, rays: 0.8, ref: 'MATTHEW 1:25', halo: {at: [RM.x, 0.9, -2.2], s: 3.2, o: 0.6}, pop: popAt(t, W('12:born'), 'BORN', '#ffd84a'),
  cam: MOVE(t, W('12:Months'), W('13:Joseph'), [RM.x + 0.5, 1.9, 4.0], [RM.x + 0.2, 1.7, 3.2], [RM.x, 1.05, -1.7], 46),
  cast: {...JO(JB, {pose: 'hands', face: 'laugh', look: 0.6}), ...who('mary', MB.x, MB.z, {pose: 'cradle', item: 'baby', face: 'giggle', look: -0.2})}}));
// ===== 13. Joseph found out the baby wasn't his. (the hook framing again)
sh(W('13:Joseph'), (t) => ({...HOOK(t, W('13:Joseph'), W('13:And')), pop: popAt(t, W("13:wasn't"), 'NOT HIS', '#ff6a5a')}));
// ===== 13b. And the one word we know he said (Joseph holds the baby, looks down)
sh(W('13:And'), (t) => BORN({coc: 10, rays: 0.8, halo: {at: [JB.x, 1.2, -2.4], s: 3.0, o: 0.5}, pop: popAt(t, W('13:one'), 'ONE WORD', '#ffffff', W('13:was#2')),
  cam: CLOSE(t, W('13:And'), W('13:was#2'), JB, {dx: 0.35, d0: 3.5, d1: 2.9, roll: -2}), cast: {...JO(JB, {pose: 'cradle', item: 'baby', face: 'tender', look: 0.2})}}));
// ===== 13c. was that baby's name. Jesus. (pull back: the family, gold light)
sh(W('13:was#2'), (t) => { const k = sstep(k01(t, W('13:was#2'), END));
  return BORN({coc: lerp(6, 3, k), rays: 0.8 + 0.8 * k, halo: {at: [RM.x - 0.2, 1.2, -2.5], s: 4.2, o: 0.7}, pop: popAt(t, W('13:Jesus'), 'JESUS', '#ffd84a'), sparkle: {at: [JB.x + 0.5, 1.02, JB.z + 0.3], k: k01(t, W('13:Jesus'), END + 0.2), s: 0.7},
    cam: {pos: lerp3([RM.x - 0.1, 1.55, 2.4], [RM.x + 0.1, 1.75, 3.7], k), look: [RM.x - 0.02, 1.05, -1.7], fov: 46},
    cast: {...JO(JB, {pose: 'cradle', item: 'baby', face: 'tender', look: 0.2, talk: t > W('13:Jesus') ? talk(t) : 0}), ...who('mary', MB.x, MB.z, {pose: 'pray', face: 'giggle', look: -0.6})}}); });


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
// ---------------- NEW props (room-local) ----------------
const wd = (c: string) => twoTone(new THREE.MeshLambertMaterial({color: c}));
function grainTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#c08a4e'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#8a5a2e'; g.lineWidth = 4;
  for (let y = 12; y < 128; y += 22) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y - 10, 340, y + 12, 512, y); g.stroke(); }
  g.beginPath(); g.ellipse(180, 60, 26, 10, 0, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the carpenter's bench: Joseph works behind it (z -1.95), front edge z -1.0
function buildShop() {
  const G = new THREE.Group(); const w = twoTone(new THREE.MeshLambertMaterial({map: grainTex()})), d = wd('#7a4a26'), st = wd('#aab2be'), sh2 = wd('#f0cf96');
  box(G, 2.3, 0.1, 0.62, w, 0, 0.62, -1.3); for (const x of [-1.0, 1.0]) for (const z of [-1.5, -1.1]) box(G, 0.1, 0.6, 0.1, d, x, 0.3, z);
  box(G, 2.0, 0.08, 0.1, d, 0, 0.25, -1.1);
  box(G, 1.2, 0.06, 0.2, w, -0.15, 0.7, -1.25, 0.08);
  // saw
  box(G, 0.5, 0.012, 0.12, st, 0.75, 0.68, -1.2, 0.3); box(G, 0.14, 0.05, 0.12, d, 1.02, 0.69, -1.28, 0.3);
  // shavings
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 10, 4.4), sh2); s.position.set(-1.1 + (i * 0.37) % 2.3, i % 3 ? 0.03 : 0.7, -1.05 + (i % 4) * 0.2); s.rotation.set(1.3, i, i * 2); G.add(s); }
  // timber leaning on the wall + a half-made door + stool
  for (let i = 0; i < 6; i++) { const b = box(G, 0.16, 2.6, 0.08, i % 2 ? w : d, -1.5 + i * 0.22, 1.28, -3.2 + (i % 2) * 0.06); b.rotation.x = -0.12; }
  const dr = box(G, 1.0, 2.0, 0.1, w, 2.3, 1.0, -3.1); dr.rotation.x = -0.1; for (const y of [0.5, 1.5]) box(G, 1.0, 0.14, 0.08, d, 2.3, y, -3.0 - (y - 1) * 0.1);
  for (let i = 0; i < 4; i++) box(G, 1.5, 0.12, 0.16, i % 2 ? w : d, -2.4, 0.07 + Math.floor(i / 2) * 0.13, -1.9 + (i % 2) * 0.2, 0.1);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}
const BED = {x: -0.55, z: -1.9};     // mattress centre; a lying character's feet go at x +0.25, head at about x -1.35
function buildBed() {
  const G = new THREE.Group(); const d = wd('#6b4226'), m = wd('#e9d8b2'), p = wd('#f7efdc');
  box(G, 2.5, 0.16, 1.05, d, BED.x, 0.12, BED.z); box(G, 2.4, 0.14, 0.95, m, BED.x, 0.26, BED.z);
  const pl = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), p); pl.scale.set(1.0, 0.42, 1.2); pl.position.set(-1.3, 0.38, BED.z - 0.12); G.add(pl);
  box(G, 0.45, 0.42, 0.45, d, -1.98, 0.22, -2.35);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#b8443a'; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 64) { g.fillStyle = '#f0c25a'; g.fillRect(x, 0, 14, 256); g.fillStyle = '#2f6fa0'; g.fillRect(x + 24, 0, 20, 256); }
  const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
  const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({map: bt})));
  bl.scale.set(0.66, 0.52, 0.5); bl.position.set(-0.1, 0.32, BED.z + 0.08); G.add(bl);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return {G, blanket: bl};
}
const MG = {x: 0, z: -1.4};
function buildManger() {
  const G = new THREE.Group(); G.position.set(0, 0, -0.15); G.scale.set(0.85, 0.8, 0.9); const w = twoTone(new THREE.MeshLambertMaterial({map: grainTex()})), d = wd('#7a4a26'), hay = wd('#e8c45a'), hay2 = wd('#d0a23e');
  const L = box(G, 1.1, 0.36, 0.07, w, MG.x, 0.5, MG.z + 0.26); L.rotation.x = 0.35; const R2 = box(G, 1.1, 0.36, 0.07, w, MG.x, 0.5, MG.z - 0.26); R2.rotation.x = -0.35;
  for (const x of [-0.52, 0.52]) { for (const s of [-1, 1]) { const l = box(G, 0.08, 0.95, 0.08, d, MG.x + x, 0.4, MG.z); l.rotation.x = s * 0.6; } box(G, 0.06, 0.3, 0.5, w, MG.x + x, 0.5, MG.z); }
  for (let i = 0; i < 46; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 4), i % 2 ? hay : hay2); h.position.set(MG.x - 0.45 + ((i * 0.31) % 0.9), 0.62 + (i % 4) * 0.02, MG.z - 0.2 + ((i * 0.17) % 0.4)); h.rotation.set(1.3 + (i % 5) * 0.12, i, 1.2 + (i % 3) * 0.3); G.add(h); }
  for (let i = 0; i < 70; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 4), i % 2 ? hay : hay2); h.position.set(-2.4 + ((i * 0.73) % 4.8), 0.03, -2.4 + ((i * 0.41) % 2.6)); h.rotation.set(Math.PI / 2, 0, i * 1.7); G.add(h); }
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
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
  shopG!: THREE.Group; bedG!: THREE.Group; blanketG!: THREE.Object3D; mangerG!: THREE.Group; halo!: THREE.Sprite; shelf: THREE.Object3D[] = []; skyWin?: THREE.Mesh;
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
    this.shopG = buildShop(); room.add(this.shopG);
    const bd = buildBed(); room.add(bd.G); this.bedG = bd.G; this.blanketG = bd.blanket;
    const lampB = makeLamp(glowTex(), 0.8); lampB.position.set(-1.95, 0.55, -2.35); bd.G.add(lampB); LAMPS.push(lampB);
    this.mangerG = buildManger(); room.add(this.mangerG);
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
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(RM.x - 0.6, 1.6, RM.z - 1.2)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.55, 0.34, 0.12); TONE.uWarmR.value = 7;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = NIGHTS.includes(st.mood) ? 0.5 : 1;
    this.shopG.visible = st.set === 'shop'; this.bedG.visible = st.set === 'bed'; this.blanketG.visible = !!st.blanket; this.mangerG.visible = st.set === 'manger';
    const nt = NIGHTS.includes(st.mood); this.shelf.forEach((o) => { o.visible = st.set === 'shop'; });
    if (this.skyWin) (this.skyWin.material as THREE.MeshBasicMaterial).color.set(...(nt ? [0.1, 0.13, 0.42] : [1.3, 1.3, 1.3]) as V3);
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
const NIGHTS = ['night', 'dream'];
const LOOKS: Record<string, Look> = {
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
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const JosephEp: React.FC = () => {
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
        {s.mood === 'night' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 45%, rgba(150,150,215,1) 0%, rgba(55,60,125,1) 75%)'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.card !== undefined ? <QuoteCard k={s.card} n={s.cardN ?? 0} /> : null}
      {s.think !== undefined ? <Think k={s.think} t={t} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
