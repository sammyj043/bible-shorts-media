// Episode 47: Peter's sheet vision + Cornelius (Acts 10:1-48, with 11:3), ~54 s, Formula v3. Tabitha engine:
// locations8 street (day) = Joppa (the tall house = Simon the tanner's house, its flat roof at y 9.6 = the housetop,
// NEW sea behind it), locations8 upper room (day) = Cornelius's house at Caesarea; NEW 3D linen sheet on four ropes
// with inked 2D animal sprites (pig, mouse, owl, lizard, snake, crow), gold rays for the voice (no figure for God).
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
import {buildStreet, buildUpper, LAMPS} from './locations8';
import {box} from './locations8';
import timing from '../../public/episodes/47-sheet/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/47-sheet/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const SHEET_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const W = (a: string) => A(a);
const MOUTH: number[] = (TM as any).mouth ?? [];
const talk = (t: number) => MOUTH[Math.round(t * 30)] ?? 0;
const shakeAt = (t: number, at: number, k = 2.5, a = 1) => (t >= at ? Math.max(0, 1 - (t - at) * k) * a : 0);
const popAt = (t: number, at: number, text: string, color?: string, until = 99, sub?: string) => (t >= at && t < until ? {text, k: k01(t, at, at + 0.6), color, sub} : undefined);
const END = SHEET_FRAMES / 30;


const GPOS: Record<string, V3> = {street: [0, 0, -1200], room: [1200, 0, 0]};

// ---------------- cast ----------------
const KIN = (body: string, wrap: string): Costume => ({body, body2: '#f1e2c0', long: 1.5, wrap, lashes: true, belt: '#5a3a20'});
const SOLD = (body: string): Costume => ({body, body2: '#f1e2c0', long: 0.5, belt: '#7a4a28', cap: '#c9ccd4', crest: '#c2453f', beard: '#2c1a17'});
const COST: Record<string, Costume> = {
  peter: {body: '#3a6aa8', body2: '#f1e2c0', long: 1.0, belt: '#e8b84a', hair: '#8a8478', beard: '#8a8478', mustache: '#8a8478'},
  corn: {body: '#b8322e', body2: '#f3e3c3', long: 0.6, belt: '#e8b84a', cape: '#7a1f2a', cap: '#e8b84a', crest: '#c2453f', hair: '#2c1a17', goatee: '#2c1a17'},
  s1: SOLD('#a8402e'), s2: SOLD('#8a3a2a'),
  m1: {body: '#c9772f', body2: '#f1e2c0', long: 0.5, belt: '#5a3a20', hair: '#2c1a17', beard: '#2c1a17'},
  m2: {body: '#2f7a6a', body2: '#f1e2c0', long: 0.5, belt: '#7a4a28', cap: '#c2453f', goatee: '#2c1a17'},
  m3: SOLD('#9a3a30'),
  k1: KIN('#6a4f9a', '#3a3050'), k2: KIN('#2f6a8a', '#e8d7b0'),
  k3: {body: '#6a8a3a', body2: '#f1e2c0', long: 0.8, belt: '#5a3a20', hair: '#4a3020', beard: '#4a3020'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; lie?: number; scale?: number};
type State = {
  loc: string; // street | room
  mood: string; // day | roomDay
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number; sepia?: number;
  rays?: number;
  ref?: string;
  sparkle?: {at: V3; k: number; s?: number};
  holy?: {at: V3; k: number};
  sheet?: {at: V3; glow?: number};
  counter?: {n: number; label: string; k: number};
  zz?: {at: V3; k: number}; notes?: {at: V3; k: number};
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'room', mood: 'roomDay', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
const street = (o: Partial<State>): State => base({loc: 'street', mood: 'day', ...o});

// --- placements ---
// rooftop = the flat roof of the tall house (top at y 9.6, x -3..3, z -6..0); the sea lies behind it (-z)
const RY = 9.6;
const PR = {x: -0.7, z: -2.3};                                  // Peter on the roof
const SC: V3 = [0.75, RY + 1.75, -3.4];                         // where the sheet hovers
const PETER = (o: Partial<CastSt> = {}): CastSt => ({x: PR.x, z: PR.z, y: RY, pose: 'stand', face: 'calm', seed: 1, look: 0.5, ...o});
const PCLOSE = (t: number, a: number, b: number, dx = 0.35): {pos: V3; look: V3; fov: number; roll?: number} =>
  ({pos: kf(t, [[a, [PR.x + dx, RY + 1.48, PR.z + 2.9]], [b, [PR.x + dx * 0.8, RY + 1.45, PR.z + 2.5]]]), look: [PR.x, RY + 1.28, PR.z], fov: 40});
const WIDE = (t: number, a: number, b: number): {pos: V3; look: V3; fov: number; roll?: number} =>
  ({pos: kf(t, [[a, [0.1, RY + 3.0, 2.9]], [b, [0.1, RY + 2.9, 2.4]]]), look: [0.05, RY + 1.2, -2.8], fov: 46});
// Cornelius's house (the upper room set): table with bread at (0.2, -2.2)
const CX = {x: 1.0, z: -0.4};

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Peter was starving. (frame 0: Peter on the roof, the sheet full of animals hanging in front of him)
sh(0, (t) => street({coc: 0, rays: 0.55,
  pop: {text: 'SHEET OF ANIMALS', sub: 'PETER WAS STARVING', k: 0.3 + t},
  sheet: {at: SC, glow: 1},
  cam: {...WIDE(t, 0, W('0:Then')), roll: -2},
  cast: {peter: PETER({pose: 'scared', face: 'shock', look: 0.6})}}));
// ===== 0b. Then God showed him (low, looking up at the sheet on its four ropes)
sh(W('0:Then'), (t) => street({coc: 4, rays: 0.7,
  pop: popAt(t, W('0:God'), 'GOD SHOWED HIM', '#ffd84a'),
  sheet: {at: [SC[0], SC[1] + 0.25 * (1 - k01(t, W('0:Then'), W('1:You'))), SC[2]], glow: 1},
  cam: {pos: kf(t, [[W('0:Then'), [SC[0] + 1.4, SC[1] + 1.3, SC[2] + 3.0]], [W('1:You'), [SC[0] + 1.1, SC[1] + 1.2, SC[2] + 2.6]]]), look: [SC[0], SC[1] + 0.1, SC[2]], fov: 44, roll: 3},
  cast: {}}));

// ===== 1. You see, Peter was praying on a rooftop by the sea (street wide: the tall house, the sea behind)
sh(W('1:You'), (t) => street({coc: 0, ref: 'ACTS 10:9',
  pop: popAt(t, W('1:rooftop'), 'ON THE ROOF', '#ffd84a', W('1:sea')) ?? popAt(t, W('1:sea'), 'BY THE SEA', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:You'), [4.5, 6.5, 16.0]], [W('1:waiting'), [3.4, 4.8, 13.0]]]), look: [0, 7.6, -2], fov: 48},
  cast: {peter: PETER({x: 0.3, z: -1.0, pose: 'pray', face: 'calm'})}}));
// ===== 1b. waiting for lunch. (roof close: hungry Peter)
sh(W('1:waiting'), (t) => street({coc: 10,
  pop: popAt(t, W('1:lunch'), 'WAITING FOR LUNCH', '#ffd84a'),
  cam: PCLOSE(t, W('1:waiting'), W('2:Then')),
  cast: {peter: PETER({pose: 'cross', face: 'worried', look: -0.3})}}));

// ===== 2. Then the sky opens. (Peter looks up, gold rays pour down)
sh(W('2:Then'), (t) => street({coc: 6, rays: k01(t, W('2:Then'), W('2:sky') + 0.4),
  pop: popAt(t, W('2:sky'), 'THE SKY OPENS', '#ffd84a'),
  holy: {at: [PR.x, RY, PR.z], k: 0.6 * k01(t, W('2:Then'), W('2:sky') + 0.4)},
  cam: {pos: kf(t, [[W('2:Then'), [PR.x + 1.0, RY + 0.95, PR.z + 3.1]], [W('2:huge'), [PR.x + 0.9, RY + 0.9, PR.z + 2.7]]]), look: [PR.x + 0.2, RY + 1.75, PR.z], fov: 44, roll: -3},
  cast: {peter: PETER({pose: 'pointUp', face: 'shock', look: 0.3})}}));
// ===== 2b. A huge sheet comes down, (wide: it descends from the sky)
sh(W('2:huge'), (t) => {
  const k = sstep(k01(t, W('2:huge') - 0.2, W('2:tied')));
  return street({coc: 0, rays: 0.8,
    pop: popAt(t, W('2:sheet'), 'A HUGE SHEET', '#ffffff'),
    sheet: {at: [SC[0], lerp(SC[1] + 9, SC[1], k), SC[2]], glow: 1},
    cam: {pos: kf(t, [[W('2:huge'), [0.1, RY + 2.2, 3.4]], [W('2:tied'), [0.1, RY + 2.6, 3.0]]]), look: [0.1, lerp(RY + 3.4, RY + 1.3, k), -2.9], fov: 48},
    cast: {peter: PETER({pose: 'scared', face: 'shock', look: 0.6})}});
});
// ===== 2c. tied at the four corners. (close on a corner knot + rope)
sh(W('2:tied'), (t) => street({coc: 9, rays: 0.5,
  pop: popAt(t, W('2:four'), 'FOUR CORNERS', '#ffd84a'),
  sheet: {at: SC, glow: 1},
  cam: {pos: kf(t, [[W('2:tied'), [SC[0] + 2.4, SC[1] + 0.6, SC[2] + 2.9]], [W('3:Wild'), [SC[0] + 2.0, SC[1] + 0.55, SC[2] + 2.5]]]), look: [SC[0] + 1.0, SC[1] + 0.35, SC[2] + 1.0], fov: 40, roll: 3},
  cast: {}}));

// ===== 3. Wild beasts. Creeping things. Birds. (pan across the animals inside the sheet)
const INSIDE = (t: number, a: number, b: number, x0: number, x1: number): {pos: V3; look: V3; fov: number; roll?: number} => {
  const k = sstep(k01(t, a, b));
  return {pos: [SC[0] + lerp(x0, x1, k), SC[1] + 1.05, SC[2] + 2.3], look: [SC[0] + lerp(x0, x1, k) * 0.8, SC[1] - 0.05, SC[2] - 0.05], fov: 40};
};
sh(W('3:Wild'), (t) => street({coc: 8,
  pop: popAt(t, W('3:Wild'), 'WILD BEASTS', '#ff8a3a'),
  sheet: {at: SC, glow: 0.6},
  cam: {...INSIDE(t, W('3:Wild'), W('3:Creeping'), -0.75, -0.45), roll: -2}, cast: {}}));
sh(W('3:Creeping'), (t) => street({coc: 8,
  pop: popAt(t, W('3:Creeping'), 'CREEPING THINGS', '#7fe05a'),
  sheet: {at: SC, glow: 0.6},
  cam: {...INSIDE(t, W('3:Creeping'), W('3:Birds'), -0.05, 0.2), roll: 2}, cast: {}}));
sh(W('3:Birds'), (t) => street({coc: 8,
  pop: popAt(t, W('3:Birds'), 'BIRDS', '#ffffff'),
  sheet: {at: SC, glow: 0.6},
  cam: {...INSIDE(t, W('3:Birds'), W('3:Animals'), 0.55, 0.75), roll: -2}, cast: {}}));
// ===== 3b. Animals his law said never to eat. (Peter recoils)
sh(W('3:Animals'), (t) => street({coc: 10, ref: 'LEVITICUS 11',
  pop: popAt(t, W('3:never'), 'NEVER TO EAT', '#ff8a3a'),
  shake: shakeAt(t, W('3:never'), 4, 0.3),
  cam: PCLOSE(t, W('3:Animals'), W('4:Rise'), 0.5),
  cast: {peter: PETER({pose: 'scared', face: 'scared', look: 0.6})}}));

// ===== 4. [god] Rise, Peter. (wide: rays, the voice)
sh(W('4:Rise'), (t) => street({coc: 0, rays: 0.9, ref: 'ACTS 10:13',
  pop: popAt(t, W('4:Rise'), 'RISE, PETER', '#ffd84a'),
  sheet: {at: SC, glow: 1},
  holy: {at: [PR.x, RY, PR.z], k: 0.5},
  cam: {...WIDE(t, W('4:Rise'), W('4:Kill')), roll: 2},
  cast: {peter: PETER({pose: 'stand', face: 'shock', look: 0.6})}}));
// ===== 4b. Kill, and eat. (close: Peter horrified)
sh(W('4:Kill'), (t) => street({coc: 11, rays: 0.6,
  pop: popAt(t, W('4:Kill'), 'KILL, AND EAT', '#ff8a3a'),
  shake: shakeAt(t, W('4:eat'), 4, 0.3),
  cam: {...PCLOSE(t, W('4:Kill'), W('5:Not'), -0.3), roll: -3},
  cast: {peter: PETER({pose: 'scared', face: 'shock', look: 0.6})}}));

// ===== 5. [peter] Not so, Lord. (Peter answers back)
sh(W('5:Not'), (t) => street({coc: 10, ref: 'ACTS 10:14',
  pop: popAt(t, W('5:Not'), 'NOT SO, LORD', '#ffffff'),
  cam: {...PCLOSE(t, W('5:Not'), W('5:never'), 0.4), roll: 2},
  cast: {peter: PETER({pose: 'hands', face: 'determined', talk: talk(t), look: 0.6})}}));
// ===== 5b. I have never eaten anything unclean. (arms crossed, the sheet behind him)
sh(W('5:never'), (t) => street({coc: 5,
  pop: popAt(t, W('5:unclean'), 'NOTHING UNCLEAN', '#ff8a3a'),
  sheet: {at: SC, glow: 0.7},
  cam: {pos: kf(t, [[W('5:never'), [PR.x - 0.9, RY + 1.45, PR.z + 3.6]], [W('6:But'), [PR.x - 0.8, RY + 1.42, PR.z + 3.2]]]), look: [PR.x + 0.5, RY + 1.35, PR.z - 0.6], fov: 44, roll: -2},
  cast: {peter: PETER({pose: 'cross', face: 'determined', talk: talk(t), look: -0.4})}}));

// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(W('6:But'), (t) => ({...street({coc: 5,
  sheet: {at: SC, glow: 0.7},
  cam: {pos: [PR.x - 0.8, RY + 1.42, PR.z + 3.2], look: [PR.x + 0.5, RY + 1.35, PR.z - 0.6], fov: 44, roll: -2},
  cast: {peter: PETER({pose: 'cross', face: 'determined', look: -0.4})}}),
  freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. Peter tells God no. (Peter shakes his head at the sky)
sh(W('6:Peter'), (t) => street({coc: 9,
  pop: popAt(t, W('6:no'), 'PETER SAYS NO', '#ff8a3a'),
  cam: {...PCLOSE(t, W('6:Peter'), W('6:And'), 0.2), roll: 3},
  cast: {peter: PETER({pose: 'cross', face: 'angry', motion: 'shake', look: 0.5})}}));
// ===== 6c. And it happens three times. (the sheet drops and lifts, counter 1-2-3)
sh(W('6:And'), (t) => {
  const a = W('6:And'), b = W('7:What');
  const n = Math.min(3, 1 + Math.floor(((t - a) / (b - a)) * 3));
  const bob = Math.abs(Math.sin(((t - a) / (b - a)) * Math.PI * 3)) * 1.4;
  return street({coc: 0, rays: 0.6, ref: 'ACTS 10:16',
    counter: {n, label: n === 1 ? 'TIME' : 'TIMES', k: k01(t, a + (n - 1) * (b - a) / 3, a + (n - 1) * (b - a) / 3 + 0.5)},
    sheet: {at: [SC[0], SC[1] + bob, SC[2]], glow: 1},
    cam: {pos: [0.1, RY + 3.0, 3.0], look: [0.05, RY + 1.4, -2.8], fov: 48},
    cast: {peter: PETER({pose: 'cross', face: 'worried', look: 0.6})}});
});

// ===== 7. [god] What God hath cleansed, (rays, the sheet glows)
sh(W('7:What'), (t) => street({coc: 4, rays: 1, ref: 'ACTS 10:15',
  pop: popAt(t, W('7:cleansed'), 'GOD HATH CLEANSED', '#ffd84a'),
  sheet: {at: SC, glow: 1.4},
  holy: {at: [SC[0], RY, SC[2]], k: 0.7},
  sparkle: {at: [SC[0], SC[1] + 0.2, SC[2]], k: k01(t, W('7:cleansed') - 0.2, W('7:cleansed') + 0.8), s: 1.1},
  cam: {pos: kf(t, [[W('7:What'), [0.1, RY + 1.3, 3.0]], [W('7:that'), [0.1, RY + 1.3, 2.6]]]), look: [0.0, RY + 1.65, -2.9], fov: 48, roll: 2},
  cast: {peter: PETER({pose: 'stand', face: 'shock', look: 0.6})}}));
// ===== 7b. that call not thou common. (close: Peter thinking)
sh(W('7:that'), (t) => street({coc: 11, rays: 0.5,
  pop: popAt(t, W('7:call'), 'CALL IT NOT COMMON', '#ffd84a'),
  cam: {...PCLOSE(t, W('7:that'), W('8:Then'), -0.4), roll: -2},
  cast: {peter: PETER({pose: 'stand', face: 'worried', look: 0.5})}}));

// ===== 8. Then the sheet goes back up. (low: it rises away into the sky)
sh(W('8:Then'), (t) => {
  const k = sstep(k01(t, W('8:Then'), W('8:And') + 0.2));
  return street({coc: 0, rays: lerp(0.8, 0.1, k), ref: 'ACTS 10:16',
    pop: popAt(t, W('8:back'), 'BACK UP', '#ffffff'),
    sheet: {at: [SC[0], lerp(SC[1], SC[1] + 14, k), SC[2]], glow: 1},
    cam: {pos: [PR.x + 0.5, RY + 0.95, PR.z + 4.4], look: [PR.x + 0.6, lerp(RY + 2.0, RY + 3.4, k), -2.6], fov: 48},
    cast: {peter: PETER({pose: 'pointUp', face: 'shock', look: 0.6})}});
});
// ===== 8b. And right then, three men are at the gate, (street: three men at the door below)
const MEN = (o: Partial<CastSt> = {}): Record<string, CastSt> => ({
  m1: {x: 0.45, z: 0.9, pose: 'knock', motion: 'knock', face: 'calm', seed: 21, look: -0.5, ...o},
  m2: {x: 1.3, z: 1.9, pose: 'stand', face: 'calm', seed: 22, look: -0.4},
  m3: {x: 2.2, z: 2.3, pose: 'stand', face: 'determined', item: 'spear', seed: 23, look: -0.4}});
sh(W('8:And'), (t) => street({coc: 0, ref: 'ACTS 10:17',
  pop: popAt(t, W('8:three'), 'THREE MEN', '#ffd84a', W('8:gate')) ?? popAt(t, W('8:gate'), 'AT THE GATE', '#ffffff'),
  cam: {pos: kf(t, [[W('8:And'), [2.2, 1.7, 7.6]], [W('8:asking'), [2.0, 1.65, 6.8]]]), look: [1.3, 1.2, 1.4], fov: 46},
  cast: {...MEN()}}));
// ===== 8c. asking for Peter. (close: the servant calls up to the roof)
sh(W('8:asking'), (t) => street({coc: 10,
  pop: popAt(t, W('8:Peter'), '"IS PETER HERE?"', '#ffd84a'),
  cam: {pos: kf(t, [[W('8:asking'), [1.5, 1.45, 3.9]], [W('9:They'), [1.45, 1.42, 3.5]]]), look: [0.9, 1.3, 1.2], fov: 40, roll: 3},
  cast: {m1: {x: 0.8, z: 1.2, pose: 'whisper', face: 'yell', talk: Math.max(0, Math.sin(t * 13)) * 0.7, seed: 21, look: 0.3}, m3: {x: 1.9, z: 0.5, pose: 'stand', face: 'calm', item: 'spear', seed: 23, look: -0.4}}}));

// ===== 9. They were sent by Cornelius. (Cornelius's house: a centurion at prayer)
sh(W('9:They'), (t) => base({coc: 6, ref: 'ACTS 10:1',
  pop: popAt(t, W('9:Cornelius'), 'CORNELIUS', '#ffd84a'),
  cam: {pos: kf(t, [[W('9:They'), [CX.x + 0.2, 1.6, CX.z + 4.4]], [W('9:Roman') - 0.1, [CX.x + 0.2, 1.52, CX.z + 3.6]]]), look: [CX.x, 1.25, CX.z], fov: 42, roll: -2},
  cast: {corn: {x: CX.x, z: CX.z, pose: 'pray', face: 'calm', seed: 31, look: 0.2}}}));
// ===== 9b. A Roman soldier. (Cornelius with his soldiers, spears up)
sh(W('9:Roman') - 0.1, (t) => base({coc: 0,
  pop: popAt(t, W('9:Roman'), 'A ROMAN SOLDIER', '#ff8a3a', 99, 'A CENTURION'),
  cam: {pos: kf(t, [[W('9:Roman') - 0.1, [CX.x + 0.4, 1.7, CX.z + 6.6]], [W('9:kind'), [CX.x + 0.4, 1.65, CX.z + 6.0]]]), look: [CX.x + 0.4, 1.2, CX.z - 0.3], fov: 46},
  cast: {corn: {x: CX.x, z: CX.z, pose: 'stand', face: 'determined', seed: 31, look: 0.2},
    s1: {x: CX.x - 1.3, z: CX.z - 0.6, pose: 'stand', face: 'determined', item: 'spear', seed: 32, look: 0.4}, s2: {x: CX.x + 1.4, z: CX.z - 0.5, pose: 'stand', face: 'determined', item: 'spear', seed: 33, look: -0.4}}}));
// ===== 9c. The kind of man Peter would never eat with. (roof: Peter, uneasy, half-gray)
sh(W('9:kind'), (t) => street({coc: 10, gray: 0.5, ref: 'ACTS 10:28',
  pop: popAt(t, W('9:never'), 'NEVER EAT WITH', '#ff8a3a'),
  cam: {...PCLOSE(t, W('9:kind'), W('10:So'), 0.45), roll: 2},
  cast: {peter: PETER({pose: 'cross', face: 'worried', look: -0.4})}}));

// ===== 10. So Peter walks into a Roman's house. (Peter walks in; Cornelius kneels at his feet)
sh(W('10:So'), (t) => {
  const k = sstep(k01(t, W('10:So') - 0.1, W('10:house')));
  return base({coc: 0, ref: 'ACTS 10:25',
    pop: popAt(t, W('10:Roman'), "A ROMAN'S HOUSE", '#ffd84a'),
    cam: {pos: kf(t, [[W('10:So'), [0.0, 1.75, 6.4]], [W('11:God'), [0.1, 1.7, 5.8]]]), look: [0.2, 1.05, -0.6], fov: 48},
    cast: {peter: {x: lerp(-2.6, -1.0, k), z: lerp(2.2, 0.0, k), pose: 'stand', face: 'calm', motion: k < 1 ? 'walk' : 'none', seed: 1, look: 0.5},
      corn: {x: 0.3, z: -0.2, pose: after(t, W('10:Roman')) ? 'bow' : 'stand', face: 'calm', seed: 31, look: -0.4},
      s1: {x: 2.6, z: -1.6, pose: 'stand', face: 'shock', item: 'spear', seed: 32, look: -0.4}, k1: {x: 1.3, z: -1.5, pose: 'stand', face: 'shock', seed: 34, look: -0.4},
      k2: {x: -0.6, z: -1.9, pose: 'stand', face: 'grin', seed: 35, look: -0.2}, k3: {x: 2.0, z: -0.9, pose: 'stand', face: 'calm', seed: 36, look: -0.5}}});
});
// ===== 11. [peter] God hath shewed me ... not call any man (close: Peter speaking)
sh(W('11:God'), (t) => base({coc: 11, ref: 'ACTS 10:28',
  pop: popAt(t, W('11:any'), 'NOT ANY MAN', '#ffd84a'),
  cam: {pos: kf(t, [[W('11:God'), [-0.7, 1.48, 2.9]], [W('11:common'), [-0.75, 1.45, 2.5]]]), look: [-1.0, 1.28, 0.0], fov: 40, roll: 2},
  cast: {peter: {x: -1.0, z: 0.0, pose: 'welcome', face: 'grin', talk: talk(t), seed: 1, look: 0.5}}}));
// ===== 11b. common or unclean. (two-shot: Peter lifts Cornelius up)
sh(W('11:common'), (t) => base({coc: 5,
  pop: popAt(t, W('11:unclean'), 'NOBODY UNCLEAN', '#ffd84a'),
  cam: {pos: kf(t, [[W('11:common'), [-0.3, 1.6, 4.2]], [W('12:And'), [-0.3, 1.55, 3.8]]]), look: [-0.35, 1.2, -0.1], fov: 44, roll: -2},
  cast: {peter: {x: -1.0, z: 0.0, pose: 'reach', face: 'grin', talk: talk(t), seed: 1, look: 0.5}, corn: {x: 0.3, z: -0.2, pose: 'stand', face: 'grin', seed: 31, look: -0.4}}}));

// ===== 12. And while he's still talking, (wide: the whole household listening)
const HOUSE = (face: Face2, pose: string): Record<string, CastSt> => ({
  corn: {x: 0.3, z: -0.6, pose, face, seed: 31, look: -0.4},
  s1: {x: 2.8, z: -1.6, pose, face, seed: 32, look: -0.4}, s2: {x: -2.2, z: -1.7, pose, face, seed: 33, look: 0.4},
  k1: {x: 1.2, z: -1.9, pose, face, seed: 34, look: -0.4}, k2: {x: -0.8, z: -2.1, pose, face, seed: 35, look: -0.2}, k3: {x: 2.0, z: -0.8, pose, face, seed: 36, look: -0.5}});
sh(W('12:And'), (t) => base({coc: 0, ref: 'ACTS 10:44',
  pop: popAt(t, W('12:still'), 'STILL TALKING', '#ffffff'),
  cam: {pos: kf(t, [[W('12:And'), [0.0, 1.8, 6.6]], [W('12:Holy') - 0.25, [0.0, 1.75, 6.1]]]), look: [0.1, 1.1, -0.8], fov: 48},
  cast: {peter: {x: -1.3, z: 0.3, pose: 'welcome', face: 'grin', talk: Math.max(0, Math.sin(t * 12)) * 0.6, seed: 1, look: 0.5}, ...HOUSE('calm', 'stand')}}));
// ===== 12b. the Holy Spirit falls (gold light pours in, everyone looks up)
sh(W('12:Holy') - 0.25, (t) => base({coc: 3, rays: k01(t, W('12:Holy') - 0.25, W('12:Holy') + 0.4),
  pop: popAt(t, W('12:Holy'), 'THE HOLY SPIRIT', '#ffd84a'),
  holy: {at: [0.3, 0, -0.9], k: k01(t, W('12:Holy') - 0.25, W('12:Holy') + 0.5)},
  sparkle: {at: [0.3, 2.1, -0.8], k: k01(t, W('12:Holy'), W('12:Holy') + 1.0), s: 1.6},
  cam: {pos: kf(t, [[W('12:Holy') - 0.25, [0.3, 1.5, 5.4]], [W('12:everyone'), [0.3, 1.45, 4.8]]]), look: [0.3, 1.35, -0.8], fov: 46, roll: 2},
  cast: {peter: {x: -1.3, z: 0.3, pose: 'stand', face: 'shock', seed: 1, look: 0.5}, ...HOUSE('shock', 'pointUp')}}));
// ===== 12c. on everyone there. (everyone praising, arms up)
sh(W('12:everyone'), (t) => base({coc: 0, rays: 0.8,
  pop: popAt(t, W('12:everyone'), 'ON EVERYONE', '#ffd84a'),
  holy: {at: [0.3, 0, -0.9], k: 0.8},
  sparkle: {at: [0.3, 2.1, -0.8], k: k01(t, W('12:everyone') - 0.2, W('13:Peter')), s: 2.0},
  shake: shakeAt(t, W('12:everyone'), 4, 0.3),
  cam: {pos: kf(t, [[W('12:everyone'), [0.1, 1.9, 6.8]], [W('13:Peter'), [0.1, 2.0, 7.4]]]), look: [0.1, 1.15, -0.8], fov: 48},
  cast: {peter: {x: -1.3, z: 0.3, pose: 'cheer', face: 'laugh', seed: 1, look: 0.5}, ...HOUSE('laugh', 'armsUp')}}));

// ===== 13. Peter was starving. God showed him a sheet full of animals. (callback: the roof, the sheet in the sky)
sh(W('13:Peter'), (t) => street({coc: 0, rays: 0.5,
  pop: popAt(t, W('13:sheet'), 'SHEET OF ANIMALS', '#ffd84a'),
  sheet: {at: [SC[0], SC[1] + 0.5 * k01(t, W('13:Peter'), W('13:But')), SC[2]], glow: 1},
  cam: {...WIDE(t, W('13:Peter'), W('13:But')), roll: 2},
  cast: {peter: PETER({pose: 'stand', face: 'calm', look: 0.6})}}));
// ===== 13b. But it was never about the food. (final: Peter at the table with Cornelius's household, pull back)
sh(W('13:But'), (t) => {
  const k = sstep(k01(t, W('13:But'), END));
  return base({coc: lerp(5, 0, k),
    pop: popAt(t, W('13:never'), 'NOT ABOUT THE FOOD', '#ffd84a'),
    cam: {pos: lerp3([0.2, 1.5, 3.6], [0.2, 2.0, 6.4], k), look: lerp3([0.2, 1.05, -1.4], [0.2, 0.95, -1.4], k), fov: 46},
    cast: {peter: {x: -0.55, z: -1.25, pose: 'give', face: 'laugh', seed: 1, look: 0.4}, corn: {x: 0.95, z: -1.25, pose: 'welcome', face: 'laugh', seed: 31, look: -0.4},
      k1: {x: -1.6, z: -1.6, pose: 'stand', face: 'grin', seed: 34, look: 0.4}, k2: {x: 2.0, z: -1.6, pose: 'cheer', face: 'laugh', seed: 35, look: -0.4},
      s1: {x: 2.9, z: -1.1, pose: 'stand', face: 'grin', seed: 32, look: -0.4}, k3: {x: -2.5, z: -1.1, pose: 'welcome', face: 'grin', seed: 36, look: 0.4}}});
});


// ---------------- the vision: sheet + inked animals ----------------
const INKC = '#141014';
function animalTex(kind: string) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const fillStroke = (fill: string, lw = 9) => { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INKC; g.stroke(); };
  const eye = (x: number, y: number, r = 9) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = INKC; g.stroke(); g.beginPath(); g.arc(x + 2, y, r * 0.5, 0, 7); g.fillStyle = INKC; g.fill(); };
  if (kind === 'pig') {
    for (const lx of [80, 110, 160, 185]) { g.beginPath(); g.roundRect(lx - 11, 170, 22, 62, 8); fillStroke('#e88aa0', 7); }
    g.beginPath(); g.moveTo(52, 150); g.bezierCurveTo(30, 120, 40, 112, 30, 100); g.lineWidth = 7; g.strokeStyle = INKC; g.stroke();
    g.beginPath(); g.ellipse(128, 150, 88, 56, 0, 0, 7); fillStroke('#f5a3b5');
    g.beginPath(); g.moveTo(188, 92); g.lineTo(206, 60); g.lineTo(220, 98); g.closePath(); fillStroke('#e88aa0', 7);
    g.beginPath(); g.arc(200, 122, 42, 0, 7); fillStroke('#f5a3b5');
    g.beginPath(); g.ellipse(236, 132, 16, 20, 0, 0, 7); fillStroke('#e88aa0', 7);
    g.fillStyle = INKC; g.beginPath(); g.arc(232, 126, 4, 0, 7); g.arc(240, 138, 4, 0, 7); g.fill();
    eye(204, 108, 8);
  } else if (kind === 'lizard') {
    g.beginPath(); g.moveTo(40, 190); g.bezierCurveTo(10, 160, 30, 120, 70, 150); g.lineWidth = 26; g.strokeStyle = INKC; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#5fbf4a'; g.stroke();
    for (const [x, d] of [[90, -1], [90, 1], [160, -1], [160, 1]] as [number, number][]) { g.beginPath(); g.moveTo(x, 170); g.lineTo(x + d * 22, 170 + 40); g.lineTo(x + d * 34, 214); g.lineWidth = 16; g.strokeStyle = INKC; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#4aa83a'; g.stroke(); }
    g.beginPath(); g.ellipse(128, 170, 70, 26, 0, 0, 7); fillStroke('#6fd05a');
    g.fillStyle = '#3f8f2a'; for (const x of [95, 120, 145, 168]) { g.beginPath(); g.arc(x, 164, 6, 0, 7); g.fill(); }
    g.beginPath(); g.ellipse(208, 162, 34, 22, 0.15, 0, 7); fillStroke('#6fd05a');
    eye(214, 152, 8);
  } else if (kind === 'snake') {
    const path = () => { g.beginPath(); g.moveTo(30, 210); g.bezierCurveTo(70, 150, 110, 240, 150, 190); g.bezierCurveTo(185, 145, 150, 110, 180, 90); };
    path(); g.lineWidth = 40; g.strokeStyle = INKC; g.stroke(); path(); g.lineWidth = 26; g.strokeStyle = '#c9b83a'; g.stroke();
    g.setLineDash([10, 18]); path(); g.lineWidth = 12; g.strokeStyle = '#7a5a20'; g.stroke(); g.setLineDash([]);
    g.beginPath(); g.ellipse(190, 80, 30, 20, -0.4, 0, 7); fillStroke('#d4c44a');
    g.beginPath(); g.moveTo(216, 66); g.lineTo(236, 56); g.moveTo(226, 61); g.lineTo(238, 68); g.lineWidth = 4; g.strokeStyle = '#d0302a'; g.stroke();
    eye(194, 72, 7);
  } else if (kind === 'crow') {
    g.beginPath(); g.moveTo(70, 200); g.lineTo(30, 230); g.lineTo(70, 215); g.closePath(); fillStroke('#2a2a3a', 7);
    for (const lx of [118, 140]) { g.beginPath(); g.moveTo(lx, 200); g.lineTo(lx, 240); g.lineWidth = 7; g.strokeStyle = '#d8a030'; g.stroke(); }
    g.beginPath(); g.ellipse(124, 168, 64, 42, -0.2, 0, 7); fillStroke('#33334a');
    g.beginPath(); g.ellipse(112, 160, 44, 22, -0.4, 0, 7); fillStroke('#252538', 6);
    g.beginPath(); g.arc(182, 120, 32, 0, 7); fillStroke('#33334a');
    g.beginPath(); g.moveTo(206, 112); g.lineTo(246, 126); g.lineTo(206, 134); g.closePath(); fillStroke('#c9a040', 6);
    eye(188, 112, 8);
  } else if (kind === 'owl') {
    g.beginPath(); g.ellipse(128, 160, 62, 76, 0, 0, 7); fillStroke('#a8743a');
    g.beginPath(); g.ellipse(128, 178, 40, 50, 0, 0, 7); fillStroke('#e8cfa0', 6);
    g.beginPath(); g.moveTo(74, 100); g.lineTo(84, 70); g.lineTo(104, 96); g.moveTo(182, 100); g.lineTo(172, 70); g.lineTo(152, 96); g.fillStyle = '#a8743a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INKC; g.stroke();
    for (const x of [104, 152]) { g.beginPath(); g.arc(x, 122, 22, 0, 7); fillStroke('#f5e6c0', 6); eye(x, 122, 12); }
    g.beginPath(); g.moveTo(120, 140); g.lineTo(136, 140); g.lineTo(128, 156); g.closePath(); fillStroke('#e8a030', 5);
  } else if (kind === 'mouse') {
    g.beginPath(); g.moveTo(60, 200); g.bezierCurveTo(20, 200, 30, 150, 10, 140); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
    g.beginPath(); g.ellipse(128, 190, 64, 40, 0, 0, 7); fillStroke('#9a9aa6');
    g.beginPath(); g.arc(176, 150, 26, 0, 7); fillStroke('#c08a9a', 6);
    g.beginPath(); g.ellipse(200, 186, 38, 28, 0.3, 0, 7); fillStroke('#a6a6b2');
    g.fillStyle = '#e88aa0'; g.beginPath(); g.arc(236, 196, 7, 0, 7); g.fill();
    eye(206, 176, 7);
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function linenTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.12; g.strokeStyle = '#8a7a5a'; g.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.globalAlpha = 1; g.strokeStyle = '#2f6aa8'; g.lineWidth = 10; g.strokeRect(14, 14, 228, 228);
  g.strokeStyle = '#e8b84a'; g.lineWidth = 4; g.strokeRect(26, 26, 204, 204);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function seaTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#2f86c0'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
  const r = (s: number) => (Math.sin(s * 91.7) * 43758.5) % 1;
  for (let i = 0; i < 26; i++) { const x = Math.abs(r(i)) * 256, y = Math.abs(r(i + 50)) * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y); g.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(60, 30); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
const ANIMALS: [string, number, number, number][] = [ // kind, x, z (in the sheet, metres from centre), size
  ['pig', -0.55, 0.15, 0.62], ['mouse', -0.75, -0.4, 0.34], ['owl', -0.2, -0.5, 0.46],
  ['lizard', 0.0, 0.42, 0.52], ['snake', 0.3, -0.05, 0.56], ['crow', 0.62, 0.3, 0.46]];
function buildSheet() {
  const G = new THREE.Group();
  const S = 2.0, geo = new THREE.PlaneGeometry(S, S, 20, 20);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (S / 2), z = p.getZ(i) / (S / 2); const edge = Math.max(Math.abs(x), Math.abs(z)); const sag = (1 - x * x) * (1 - z * z); p.setY(i, -0.55 * sag + 0.04 * Math.sin(edge * 9)); }
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({map: linenTex(), side: THREE.DoubleSide, emissive: new THREE.Color(0.5, 0.45, 0.32)});
  const cloth = new THREE.Mesh(geo, mat); cloth.castShadow = true; G.add(cloth); G.userData.mat = mat;
  const ropeM = new THREE.MeshLambertMaterial({color: '#c9a46a', emissive: new THREE.Color(0.3, 0.22, 0.1)});
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const a = new THREE.Vector3(dx * S / 2, 0, dz * S / 2), b = new THREE.Vector3(dx * 0.25, 30, dz * 0.25);
    const len = a.distanceTo(b); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 6), ropeM);
    r.position.copy(a.clone().add(b).multiplyScalar(0.5)); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); G.add(r);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), ropeM); knot.position.copy(a); G.add(knot);
  }
  for (const [kind, x, z, s] of ANIMALS) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: animalTex(kind), transparent: true, alphaTest: 0.4}));
    sp.center.set(0.5, 0.06); sp.scale.set(s, s, 1);
    const sag = (1 - (x / (S / 2)) ** 2) * (1 - (z / (S / 2)) ** 2);
    sp.position.set(x, -0.55 * sag + 0.02, z); sp.layers.set(NOINK); G.add(sp);
  }
  return G;
}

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
  face(cam: THREE.Camera, lie = 0) {
    const p = new THREE.Vector3(); cam.getWorldPosition(p);
    const wp = new THREE.Vector3(); this.mesh.getWorldPosition(wp);
    const parentQ = new THREE.Quaternion(); this.mesh.parent!.getWorldQuaternion(parentQ);
    const yaw = Math.atan2(p.x - wp.x, p.z - wp.z);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.mesh.quaternion.copy(parentQ.invert().multiply(q));
    if (lie) this.mesh.rotateZ((Math.PI / 2) * lie);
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
function noteTex() {
  // an inked eighth note
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  const path = () => { g.beginPath(); g.ellipse(100, 188, 40, 28, -0.45, 0, Math.PI * 2); g.moveTo(134, 180); g.lineTo(134, 40); g.quadraticCurveTo(150, 80, 196, 96); g.quadraticCurveTo(170, 110, 150, 96); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = 34; g.strokeStyle = '#141014'; path(); g.stroke();
  g.beginPath(); g.ellipse(100, 188, 40, 28, -0.45, 0, Math.PI * 2); g.fillStyle = '#141014'; g.fill();
  g.lineWidth = 14; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(134, 176); g.lineTo(134, 44); g.quadraticCurveTo(150, 84, 192, 98); g.stroke();
  g.beginPath(); g.ellipse(100, 188, 30, 19, -0.45, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  return new THREE.CanvasTexture(c);
}
function zzTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.font = 'bold 150px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = '#141014'; g.strokeText('Z', 128, 128); g.fillStyle = '#ffffff'; g.fillText('Z', 128, 128);
  return new THREE.CanvasTexture(c);
}

// ---------------- world ----------------
class SheetWorld {
  root = new THREE.Group();
  groups: Record<string, THREE.Group> = {};
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  zz: THREE.Sprite[] = [];
  notes: THREE.Sprite[] = [];
  shaft: THREE.Mesh; pool: THREE.Mesh; sheet: THREE.Group;
  constructor() {
    const R = this.root;
    { // holy light: soft gold shaft + floor pool
      const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d')!;
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
      const st = new THREE.CanvasTexture(c);
      this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.25, 6, 24, 1, true), new THREE.MeshBasicMaterial({map: st, color: new THREE.Color(1.5, 1.15, 0.5), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
      this.shaft.layers.set(NOINK); R.add(this.shaft);
      this.pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.6, 1.2, 0.45), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
      this.pool.rotation.x = -Math.PI / 2; this.pool.layers.set(NOINK); R.add(this.pool);
    }
    const street = buildStreet(glowTex()); const room = buildUpper(glowTex());
    this.groups = {street, room};
    { const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 420), new THREE.MeshLambertMaterial({map: seaTex()})); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -16 - 210); sea.receiveShadow = true; street.add(sea); }
    this.sheet = buildSheet(); this.sheet.visible = false; R.add(this.sheet);
    for (const [k, g] of Object.entries(this.groups)) { g.position.set(...GPOS[k]); R.add(g); }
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
    const zt = zzTex();
    const nt = noteTex();
    for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: nt, color: new THREE.Color(i % 2 ? 1.25 : 1.1, i % 2 ? 1.05 : 1.15, 0.55), transparent: true, depthWrite: false, depthTest: false, fog: false})); s.layers.set(NOINK); s.renderOrder = 11; R.add(s); this.notes.push(s); }
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: zt, transparent: true, depthWrite: false, depthTest: false, fog: false})); s.layers.set(NOINK); s.renderOrder = 11; R.add(s); this.zz.push(s); }

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uT: {value: 0}, uZen: {value: new THREE.Vector3()}, uHor: {value: new THREE.Vector3()},
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()},
        uStars: {value: 0}, uMoon: {value: 0}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir; uniform float uStars; uniform float uMoon;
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
          vec2 sp = vec2(atan(vP.z, vP.x) * 180.0, vP.y * 380.0);
          vec2 cell = floor(sp); vec2 fr = fract(sp) - 0.5;
          float st = step(0.985, h(cell)) * smoothstep(0.32, 0.0, length(fr)) * (0.6 + 0.4 * sin(uT * 3.0 + h(cell + 3.1) * 40.0));
          c += vec3(1.0, 0.97, 0.88) * st * uStars * smoothstep(0.04, 0.25, y) * (1.0 - dayCl * 0.8);
          float sg = max(dot(vP, normalize(uSunDir)), 0.0);
          c += uSunCol * (pow(sg, 60.0) * 1.6 + pow(sg, 6.0) * 0.18) * uSunAmt;
          c = mix(c, vec3(1.6, 1.55, 1.35), smoothstep(0.99935, 0.9996, sg) * uMoon);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); R.add(this.sky);
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const G = this.groups[st.loc] ?? this.groups.room;
    const P = LOOKS[st.mood] ?? LOOKS.room;
    if (!scene.fog) scene.fog = new THREE.Fog('#1a2450', 60, 400);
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
    sm.uniforms.uStars.value = P.stars ?? 0; sm.uniforms.uMoon.value = P.moon ?? 0;
    const gp = G.position;
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(gp.x + spos[0], gp.y + spos[1], gp.z + spos[2] + 3);
    this.sun.target.position.set(gp.x, gp.y, gp.z + 3);
    this.sun.intensity = 1;
    // window sky: day
    const ru = this.groups.room.userData; (ru.sky.material as THREE.MeshBasicMaterial).map = ru.dawn;
    // holy shaft + pool
    const ho = st.holy;
    this.shaft.visible = this.pool.visible = !!ho && ho.k > 0;
    if (ho && ho.k > 0) {
      if (this.shaft.parent !== G) { G.add(this.shaft); G.add(this.pool); }
      this.shaft.position.set(ho.at[0], ho.at[1] + 3.0, ho.at[2] - 0.9); this.pool.position.set(ho.at[0], ho.at[1] + 0.03, ho.at[2]);
      const fl = 1 + 0.05 * Math.sin(t * 9);
      (this.shaft.material as THREE.MeshBasicMaterial).opacity = 0.16 * ho.k * fl; (this.pool.material as THREE.MeshBasicMaterial).opacity = 0.85 * ho.k;
    }
    // lamp flicker
    LAMPS.forEach((l, i) => { const f = 1 + 0.12 * Math.sin(t * 17 + i * 2.3) + 0.06 * Math.sin(t * 29 + i); (l.userData.flame as THREE.Mesh).scale.set(1, f, 1); (l.userData.halo as THREE.Sprite).material.opacity = 0.5 * f; });
    const shs = st.sheet; this.sheet.visible = !!shs;
    if (shs) { if (this.sheet.parent !== G) G.add(this.sheet); this.sheet.position.set(shs.at[0], shs.at[1] + 0.05 * Math.sin(t * 1.7), shs.at[2]); this.sheet.rotation.y = 0.25 + 0.04 * Math.sin(t * 0.9); const gl = shs.glow ?? 1; (this.sheet.userData.mat as THREE.MeshLambertMaterial).emissive.setRGB(0.35 * gl, 0.31 * gl, 0.22 * gl); }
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
    // warm practical light: room centre (lamps everywhere) / the door + window outside
    const lw = G.worldToLocal(look.clone());
    const wl = st.loc === 'room' ? new THREE.Vector3(0, 2.4, -0.5) : new THREE.Vector3(0.4, 2.4, 1.6);
    TONE.uWarmPos.value.copy(G.localToWorld(wl).applyMatrix4(cam.matrixWorldInverse));
    const wk = st.loc === 'room' ? 1.0 : 0.3;
    if (ho && ho.k > 0) TONE.uWarmCol.value.set(1.5 * wk, 1.2 * wk, 0.6 * wk); else TONE.uWarmCol.value.set(1.5 * wk, 0.8 * wk, 0.3 * wk);
    TONE.uWarmR.value = st.loc === 'room' ? 9 : 4.5;
    // ---- sparkles + Zz ----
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
    const z = st.zz;
    this.zz.forEach((s, i) => {
      s.visible = !!z && z.k > 0;
      if (!z || !s.visible) return;
      const ph = ((t * 0.6 + i / 3) % 1);
      s.position.copy(G.localToWorld(new THREE.Vector3(z.at[0] + ph * 0.5 + Math.sin(ph * 6 + i) * 0.08, z.at[1] + ph * 0.9, z.at[2])));
      const sz = (0.18 + ph * 0.28) * Math.min(1, z.k * 3);
      s.scale.set(sz, sz, 1);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI);
    });
    const nn = st.notes;
    this.notes.forEach((s, i) => {
      s.visible = !!nn && nn.k > 0;
      if (!nn || !s.visible) return;
      const ph = ((t * 0.45 + i / 5) % 1);
      s.position.copy(G.localToWorld(new THREE.Vector3(nn.at[0] + (i - 2) * 0.28 + Math.sin(ph * 5 + i) * 0.15, nn.at[1] + ph * 1.1, nn.at[2])));
      const sz = (0.2 + ph * 0.16) * Math.min(1, nn.k * 3);
      s.scale.set(sz, sz, 1);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI);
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
      card.face(cam, a.lie ?? 0);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3; stars?: number; moon?: number};
const LOOKS: Record<string, Look> = {
  // Joppa by day: vivid blue sky, warm sun
  day: {lit: [1.8, 1.55, 1.25], shd: [0.42, 0.46, 0.78], tint: [1.03, 0.98, 0.94], side: [0.92, 0.95, 1.05], zen: [0.16, 0.38, 0.92], hor: [0.7, 0.84, 1.0], fog: '#b8d0ea', fogNear: 80, fogFar: 420,
    cloud: [1.05, 1.05, 1.08], cloudAmt: 0.8, sunCol: [1.0, 0.9, 0.7], sunAmt: 1.2, sunDir: [-0.5, 0.6, -0.7], sunPos: [-8, 16, 10], sat: 1.15},
  // the upper room by day: warm lamps + daylight window
  roomDay: {lit: [1.62, 1.28, 0.98], shd: [0.55, 0.44, 0.62], tint: [1.04, 0.95, 0.88], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.75, 0.5], fog: '#4a3020', fogNear: 30, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [-5, 12, 10], sat: 1.14},
  // Troas at midnight: deep navy, cool moonlight, warm pools from the windows and the door lamp
  night: {lit: [0.48, 0.55, 0.92], shd: [0.16, 0.2, 0.48], tint: [0.9, 0.93, 1.06], side: [0.85, 0.88, 1.05], zen: [0.02, 0.04, 0.16], hor: [0.1, 0.16, 0.38], fog: '#1a2450', fogNear: 60, fogFar: 380,
    cloud: [0.3, 0.36, 0.55], cloudAmt: 0.5, sunCol: [0.7, 0.75, 0.9], sunAmt: 0.25, sunDir: [-0.35, 0.55, -0.75], sunPos: [-8, 16, 12], sat: 1.12, stars: 1.2, moon: 1},
  // dawn outside
  dawn: {lit: [1.7, 1.25, 0.95], shd: [0.46, 0.38, 0.7], tint: [1.04, 0.92, 0.86], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.68, 0.45], fog: '#e0a880', fogNear: 60, fogFar: 380,
    cloud: [1.0, 0.75, 0.65], cloudAmt: 0.7, sunCol: [1.0, 0.6, 0.3], sunAmt: 1.8, sunDir: [0.4, 0.12, 0.9], sunPos: [10, 8, 14], sat: 1.15},
  // the upper room at night: warm lamplight everywhere
  room: {lit: [1.55, 1.2, 0.88], shd: [0.52, 0.38, 0.56], tint: [1.04, 0.92, 0.84], zen: [0.05, 0.08, 0.25], hor: [0.12, 0.18, 0.4], fog: '#3a2418', fogNear: 30, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [5, 14, 10], sat: 1.14},
  // Herod's prison: cold blue stone, warm torch pools
  cell: {lit: [1.05, 0.92, 0.85], shd: [0.22, 0.24, 0.46], tint: [0.98, 0.94, 0.98], side: [0.85, 0.88, 1.05], zen: [0.02, 0.03, 0.1], hor: [0.06, 0.09, 0.22], fog: '#141626', fogNear: 30, fogFar: 160,
    cloud: [0.3, 0.36, 0.55], cloudAmt: 0.4, sunCol: [0.7, 0.75, 0.9], sunAmt: 0.2, sunDir: [-0.35, 0.55, -0.75], sunPos: [-6, 14, 10], sat: 1.14, stars: 1.2, moon: 1},
  // the same cell lit by the angel
  cellHoly: {lit: [1.3, 1.18, 0.96], shd: [0.36, 0.34, 0.56], tint: [1.04, 0.98, 0.9], zen: [0.02, 0.03, 0.1], hor: [0.06, 0.09, 0.22], fog: '#2a2430', fogNear: 30, fogFar: 160,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [-2, 14, 8], sat: 1.14},
  // the upper room at sunrise
  roomDawn: {lit: [1.65, 1.3, 1.0], shd: [0.55, 0.44, 0.62], tint: [1.04, 0.94, 0.88], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.7, 0.45], fog: '#4a3020', fogNear: 30, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [-6, 10, 12], sat: 1.12},
};

const GRADE_NIGHT: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.85, 0.95, 1], sat: [1.15, 1.25, 1.1], tintS: [0.04, -0.005], tintM: [0, 0], tintH: [-0.012, 0.01], vig: [0.24, 0.38]};
const GRADE_GOLD: GradeParams = {ky: [0, 0.09, 0.26, 0.56, 0.82, 0.94, 1], sat: [1.15, 1.25, 1.15], tintS: [0.04, 0.0], tintM: [0, 0], tintH: [-0.012, 0.008], vig: [0.22, 0.4]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new SheetWorld(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, {widthNear: 4.2, widthFar: 2.6}),
    lens: new LensBlur({maxCoC: 34, nearScale: 1.0}),
    bloom: new BloomEffect({blendFunction: BlendFunction.ADD, intensity: 0.8, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 4, radius: 0.6}),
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
  fx.grade.set(GRADE_GOLD);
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
  const fs = Math.min(150, Math.floor(860 / Math.max(1, text.length * 0.62)));
  return (
    <div style={{position: 'absolute', top: y, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color, fontSize: fs, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>
      {sub ? <div style={{fontSize: 64, color: '#fff', WebkitTextStroke: '9px #141014', marginBottom: 10}}>{sub}</div> : null}
      {text}
    </div>
  );
};
const Counter: React.FC<{n: number; label: string; k: number}> = ({n, label, k}) => {
  const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.55 : k < 0.25 ? 1.15 - ((k - 0.15) / 0.1) * 0.15 : 1;
  return (
    <div style={{position: 'absolute', top: 280, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color: '#ffd84a', fontSize: 150, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>
      {n}
      <div style={{fontSize: 62, color: '#fff', WebkitTextStroke: '9px #141014', marginTop: 8}}>{label}</div>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const SheetEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: s.gray ? `grayscale(${s.gray}) contrast(1.15)` : s.sepia ? 'sepia(0.75) saturate(0.85) contrast(1.05) brightness(0.98)' : undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.counter ? <Counter n={s.counter.n} label={s.counter.label} k={s.counter.k} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
