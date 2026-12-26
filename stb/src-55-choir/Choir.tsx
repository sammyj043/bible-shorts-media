// Episode 47: Jehoshaphat's choir in front of the army (2 Chronicles 20:1-30). Built from Plot.tsx (Dothan engine).
// Sets: locations7 town at x -300 = Jerusalem (the nation kneeling to pray, little ones included); locations7 buildRoom at x +300 = the king's hall;
// locations12 desert + Philip's road = the wilderness of Tekoa: Judah's column with the Levite singers out in front, the three enemy armies
// (Moab red, Ammon purple, mount Seir green) as billboard extras, NEW inked stone watchtower, NEW spoil field (dropped shields + spears, gold heaps,
// chests, jewels), NEW music-note sprites rising over the singers, dust puffs when the enemy turns on itself (no violence shown).
// toon2-philip (unchanged).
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
import {drawChar, POSES2, CW, CH, Costume, Face2} from './toon2';
import {buildDesert, groundH} from './locations12';
import {buildTown, buildRoom, makeHorse} from './locations7';
import {twoTone} from './shade';
import timing from '../../public/episodes/47-choir/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/47-choir/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const CHOIR_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const sing = (t: number, s = 0) => 0.45 + 0.35 * Math.sin(t * 9 + s);
const shakeAt = (t: number, at: number, k = 2.5, a = 1) => (t >= at ? Math.max(0, 1 - (t - at) * k) * a : 0);
const popAt = (t: number, at: number, text: string, color?: string, until = 99, sub?: string) => (t >= at && t < until ? {text, k: k01(t, at, at + 0.6), color, sub} : undefined);
const END = CHOIR_FRAMES / 30;

// ---------------- set constants ----------------
const RZ = 4.6;                                  // desert road runs along x at z = RZ
const HSP = 2.5;
const horseZ = (i: number) => RZ + (i % 2 ? 0.55 : -0.55);
const TX = -300;                                 // Jerusalem street at x -300
const RMX = 300;                                 // the king's hall at x +300
const EX = 34;                                   // the enemy camp (x start) on the desert
const WT = {x: 24, z: RZ - 3.6};                 // the watchtower in the wilderness
const TWH = 4.2;                                 // tower top height
const gH = (x: number, z: number) => (Math.abs(x) > 150 ? 0 : groundH(x, z));

// ---------------- cast ----------------
const SOLD = (body: string, o: Partial<Costume> = {}) => ({body, body2: '#e8d6b0', long: 1.25, belt: '#3a2210', helm: '#d9a84a', plume: '#c8281e', ...o} as Costume);
const LEV = (o: Partial<Costume> = {}) => ({body: '#f4eee0', body2: '#4a7ac8', long: 1.4, belt: '#4a7ac8', wrap: '#f6f0e0', ...o} as Costume);
const COST: Record<string, Costume> = {
  king: {body: '#6a3aa0', body2: '#f2e2c0', long: 1.4, belt: '#f2c94a', cape: '#b8262f', crown: '#f2c94a', hair: '#3a2418', beard: '#3a2418', mustache: '#3a2418'} as Costume,
  mess: {body: '#c27a3a', body2: '#f0e2c0', long: 1.15, belt: '#3a2210', wrap: '#f6f0e0', goatee: '#2a1c14'} as Costume,
  jah: LEV({wrap: '#4a7ac8', stripes: true, beard: '#5a3a24', mustache: '#5a3a24'}),
  sg1: LEV({beard: '#3a2418', mustache: '#3a2418'}),
  sg2: LEV({wrap: '#4a7ac8', goatee: '#2a1c14'}),
  sg3: LEV({old: true, beard: '#d8d0c0', mustache: '#d8d0c0'}),
  sg4: LEV({hair: '#2a1c14', mustache: '#2a1c14'}),
  j1: SOLD('#2f5ba0', {plume: '#f2c94a', beard: '#2a1c14'}),
  j2: SOLD('#3a6ab0', {plume: '#f2c94a', mustache: '#3a2418'}),
  moab: SOLD('#b8262f', {helm: '#8a8a92', plume: '#1a1210', beard: '#1a1210'}),
  ammon: SOLD('#6a3a8a', {helm: '#c9a24a', plume: '#f2c94a', goatee: '#1a1210'}),
  seir: SOLD('#4a7a3a', {helm: '#7a5a3a', plume: '#c8281e', mustache: '#3a2418'}),
  mother: {body: '#c25a7a', body2: '#f0e2c0', long: 1.4, belt: '#f2c94a', wrap: '#f0d8a8', lashes: true} as Costume,
  child: {body: '#e8a23a', body2: '#f6ecd0', long: 1.0, belt: '#3a6ab0', hair: '#3a2418', scale: 0.62} as Costume,
};
const CAST_KEYS = Object.keys(COST);
export const JUDAH_COST = [COST.j1, COST.j2, SOLD('#2a4f90', {plume: '#f2c94a', goatee: '#1a1210'}), SOLD('#355fa8', {plume: '#f6f0e0', beard: '#4a3020'})];
export const ENEMY_COST = [COST.moab, COST.ammon, COST.seir];
export const CROWD_COST = [
  {body: '#7a5a3a', body2: '#efe2c4', long: 1.35, belt: '#3a2210', wrap: '#f6f0e0', beard: '#2a1c14'} as Costume,
  {body: '#3a7a7a', body2: '#f0e2c0', long: 1.4, belt: '#f2c94a', wrap: '#e8c8a0', lashes: true} as Costume,
  {body: '#8a3a3a', body2: '#efe2c4', long: 1.35, belt: '#3a2210', hood: '#5a3a2a', mustache: '#3a2418'} as Costume,
  {body: '#c28a3a', body2: '#f6ecd0', long: 1.0, belt: '#7a2a2a', hair: '#2a1c14', scale: 0.7} as Costume,
];

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number};
type Army = {mode: 'pray' | 'march' | 'enemy' | 'enemyMarch' | 'fight'; hx?: number; spears?: number};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string;
  sparkle?: {at: V3; k: number; s?: number};
  holy?: number; holyAt?: [number, number];
  lt?: number; popY?: number;
  army?: Army; army2?: Army;
  notes?: number; dust?: number; spoil?: number; cspears?: V3[];
  horses?: {hx: number; n: number; paul?: number}; mtorch?: boolean; night?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'town', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
// camera helpers
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.32 + dy, p.z + d]], [t1, [p.x + dx * 0.85, 1.32 + dy, p.z + d - push]]]), look: [p.x + dx * 0.1, ly, p.z]});
// desert close-up: heights relative to the ground under the subject
const dclose = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => {
  const g = gH(p.x, p.z); const c = close(p, dx, d, t0, t1, t, dy, push, ly);
  return {pos: [c.pos[0], c.pos[1] + g, c.pos[2]], look: [c.look[0], c.look[1] + g, c.look[2]]};
};
const T = (p: {x: number; z: number}) => ({x: TX + p.x, z: p.z});
const R = (p: {x: number; z: number}) => ({x: RMX + p.x, z: p.z});
// street spots (town-local): the crowd kneels behind, these stand/kneel in front
const KT = {x: 0.0, z: 5.3};                      // the king, praying in front of the people
const MO = {x: -1.7, z: 5.0};                     // a mother kneeling
const CHD = {x: -1.05, z: 5.25};                  // her little child
const JAH = {x: 1.7, z: 3.3};                     // Jahaziel stands up among the kneeling crowd
// hall spots (room-local)
const KS = {x: 2.4, z: -1.75};                    // king seated on the bench
const MS = {x: 0.7, z: -0.9};                     // messenger
const king = (o: Partial<CastSt> = {}): CastSt => ({x: RMX + KS.x, z: KS.z, pose: 'sit', face: 'calm', seed: 4, look: -0.3, ...o});
// the column: head x moves +x along the road
const COLX = (t: number, t0: number, x0: number) => x0 + 1.4 * (t - t0);
const SGP: [number, number][] = [[1.9, -0.5], [1.7, 0.55], [0.6, -0.6], [0.4, 0.5]];
const singers = (hx: number, o: Partial<CastSt> = {}, t = 0): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  ['sg1', 'sg2', 'sg3', 'sg4'].forEach((k, i) => { r[k] = {x: hx + SGP[i][0], z: RZ + SGP[i][1], pose: i % 2 ? 'armsUp' : 'cheer', face: 'grin', motion: 'walk', talk: sing(t, i), seed: 31 + i * 3, look: 0.6, ...o}; });
  return r;
};
// enemy groups: Moab x EX..EX+3.6, Ammon +4..+7.6, Seir +8..+11.6
const EN = {moab: {x: EX + 1.2, z: RZ + 1.4}, ammon: {x: EX + 5.4, z: RZ + 1.4}, seir: {x: EX + 9.6, z: RZ + 1.4}};

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A king sent a choir to fight an army. (frame 0: singers marching out in front of the soldiers; A CHOIR vs AN ARMY)
const HOOK = (t: number, end = false): State => {
  const hx = COLX(t, 0, -4);
  return base({loc: 'desert', mood: 'dawn', coc: 3, notes: 1, army: {mode: 'march', hx: hx - 1.0, spears: 1}, ref: end ? undefined : '2 CHRONICLES 20',
    pop: end ? popAt(t, 0.2, 'A CHOIR', '#ffd84a', 99, 'VS. AN ARMY') : {text: 'A CHOIR', sub: 'VS. AN ARMY', k: 0.35 + t, color: '#ffd84a'},
    cam: {pos: kf(t, [[0, [hx + 4.4, 1.35 + gH(hx + 4, RZ + 3), RZ + 4.0]], [2.0, [hx + 4.2, 1.4 + gH(hx + 4, RZ + 3), RZ + 3.5]]]), look: [hx + 1.0, 1.25 + gH(hx, RZ), RZ], fov: 46, roll: -3},
    cast: singers(hx, {}, t)});
};
sh(0, (t) => HOOK(t));
// ===== 0b. to fight an army. (reverse: the enemy masses across the plain, fists up)
sh(W('0:fight') - 0.05, (t) => base({loc: 'desert', mood: 'dawn', coc: 0, army: {mode: 'enemy'}, pop: popAt(t, W('0:army') - 0.1, 'AN ARMY', '#ff6a4a'), shake: shakeAt(t, W('0:army'), 3, 0.3),
  cam: {pos: kf(t, [[W('0:fight'), [EX - 7, 2.4, RZ + 9.5]], [W('1:You'), [EX - 6.2, 2.2, RZ + 8.6]]]), look: [EX + 5.5, 1.3, RZ + 1], fov: 50, roll: 3}}));

// ===== 1. You see, three armies were marching (enemy column on the road, three colours)
sh(W('1:You'), (t) => {
  const hx = 12 - 1.4 * (t - W('1:You'));
  return base({loc: 'desert', mood: 'day', coc: 0, army: {mode: 'enemyMarch', hx}, ref: '2 CHRONICLES 20:1', pop: popAt(t, W('1:three'), '3 ARMIES', '#ff6a4a'),
    cam: {pos: [hx - 4.5, 2.2 + gH(hx - 4, RZ + 6), RZ + 7.5], look: [hx + 3.5, 1.2 + gH(hx, RZ), RZ], fov: 50, roll: -2}});
});
// ===== 1b. on Jerusalem. (high crane over the street)
sh(W('1:Jerusalem'), (t) => {
  const k = sstep(k01(t, W('1:Jerusalem'), W('1:Moab')));
  return base({coc: 0, pop: popAt(t, W('1:Jerusalem') + 0.05, 'JERUSALEM', '#ffd84a'),
    cam: {pos: lerp3([TX - 7, 7.5, 17], [TX - 4, 9.5, 19], k), look: [TX + 1, 1.0, 2], fov: 50, roll: lerp(2, -1, k)}});
});
// ===== 1c-e. Moab, Ammon, and mount Seir. (three punch close-ups)
const ENC = (k: 'moab' | 'ammon' | 'seir', w0: string, w1: string, label: string, col: string, roll: number) =>
  sh(W(w0), (t) => base({loc: 'desert', mood: 'day', coc: 10, popY: 300, army: {mode: 'enemy'}, pop: popAt(t, W(w0), label, col), shake: shakeAt(t, W(w0), 4, 0.25),
    cam: {...dclose({x: EN[k].x, z: EN[k].z + 4.6}, 0.35, 3.1, W(w0), W(w1), t, 0.05, 0.35, 1.28), fov: 42, roll},
    cast: {[k]: {x: EN[k].x, z: EN[k].z + 4.6, pose: 'fists', face: 'angry', motion: 'shake', seed: 50 + roll, look: -0.4}}}));
ENC('moab', '1:Moab', '1:Ammon', 'MOAB', '#ff5a4a', 3);
ENC('ammon', '1:Ammon', '1:mount', 'AMMON', '#c89aff', -3);
ENC('seir', '1:mount', '2:There', 'MOUNT SEIR', '#8ae06a', 2);

// ===== 2. [messenger] There cometh a great multitude against thee! (the hall: messenger bursts in to the seated king)
sh(W('2:There'), (t) => base({loc: 'room', coc: 10, ref: '2 CHRONICLES 20:2',
  cam: {...close(R(MS), -0.35, 2.5, W('2:There'), W('2:multitude'), t, -0.04, 0.35, 1.22), fov: 42, roll: 3},
  cast: {mess: {x: RMX + MS.x, z: MS.z, pose: 'point', face: 'scared', talk: talk(t), motion: 'shake', seed: 8, look: 0.5}}}));
sh(W('2:multitude'), (t) => base({loc: 'room', coc: 6, pop: popAt(t, W('2:multitude'), 'A GREAT MULTITUDE', '#ff6a4a'),
  cam: {pos: kf(t, [[W('2:multitude'), [RMX + 1.55, 1.3, 4.6]], [W('3:King'), [RMX + 1.55, 1.3, 4.1]]]), look: [RMX + 1.55, 1.05, -1.3], fov: 44, roll: -2},
  cast: {king: king({face: after(t, W('2:multitude') + 0.25) ? 'shock' : 'calm', look: -0.6}), mess: {x: RMX + MS.x, z: MS.z, pose: 'plead', face: 'scared', talk: talk(t), seed: 8, look: 0.6}}}));

// ===== 3. King Jehoshaphat was scared. (king close, scared)
sh(W('3:King'), (t) => base({loc: 'room', coc: 11, popY: 300, pop: popAt(t, W('3:Jehoshaphat'), 'KING JEHOSHAPHAT', '#ffd84a'),
  cam: {...close(R(KS), 0.35, 2.4, W('3:King'), W('3:So'), t, -0.18, 0.35, 1.0), fov: 42, roll: -3},
  cast: {king: king({pose: 'sit', face: after(t, W('3:scared') - 0.1) ? 'scared' : 'worried', motion: after(t, W('3:scared')) ? 'shiver' : 'none'})}}));
// ===== 3b. So he called the whole nation to pray. (street: the people kneel, the king in front)
sh(W('3:So'), (t) => base({coc: 0, army: {mode: 'pray'}, ref: '2 CHRONICLES 20:3', pop: popAt(t, W('3:whole'), 'THE WHOLE NATION', '#ffffff'),
  cam: {pos: kf(t, [[W('3:So'), [TX + 0.2, 3.0, 13.4]], [W('3:Even'), [TX + 0.1, 2.6, 11.8]]]), look: [TX + 0.1, 0.9, 3.6], fov: 50, roll: -2},
  cast: {king: {x: TX + KT.x, z: KT.z, pose: 'pray', face: 'worried', seed: 4, look: 0.1}}}));
// ===== 3c. Even the little children. (mother + child kneeling, close)
sh(W('3:Even'), (t) => base({coc: 9, army: {mode: 'pray'}, ref: '2 CHRONICLES 20:13', pop: popAt(t, W('3:little'), 'EVEN THE CHILDREN', '#ffd84a'), popY: 300,
  cam: {pos: kf(t, [[W('3:Even'), [TX + MO.x + 0.35, 0.95, MO.z + 3.2]], [W('4:We'), [TX + MO.x + 0.35, 0.95, MO.z + 2.8]]]), look: [TX + MO.x + 0.35, 0.8, MO.z], fov: 44, roll: 3},
  cast: {mother: {x: TX + MO.x, z: MO.z, pose: 'kneel', face: 'worried', seed: 12, look: 0.3}, child: {x: TX + CHD.x, z: CHD.z, pose: 'pray', face: 'calm', seed: 14, look: -0.3}}}));

// ===== 4. [king] We know not what to do. (king close, pleading upward)
sh(W('4:We'), (t) => base({coc: 11, army: {mode: 'pray'}, ref: '2 CHRONICLES 20:12', popY: 300, pop: popAt(t, W('4:not'), "WE DON'T KNOW", '#ffffff', W('4:But')),
  cam: {...close(T(KT), 0.35, 2.6, W('4:We'), W('4:But'), t), fov: 42, roll: -2},
  cast: {king: {x: TX + KT.x, z: KT.z, pose: 'plead', face: 'worried', talk: talk(t), seed: 4, look: 0.2}}}));
// ===== 4b. But our eyes are upon thee. (low angle: king lifts his eyes and hands, gold light)
sh(W('4:But'), (t) => base({coc: 5, army: {mode: 'pray'}, holy: 0.6, holyAt: [TX + KT.x, KT.z], rays: 0.7, pop: popAt(t, W('4:eyes'), 'OUR EYES', '#ffd84a', 99, 'ARE UPON THEE'),
  cam: {pos: kf(t, [[W('4:But'), [TX + 0.6, 0.6, KT.z + 3.6]], [W('5:Then'), [TX + 0.5, 0.65, KT.z + 3.1]]]), look: [TX + KT.x + 0.1, 1.7, KT.z], fov: 48, roll: 4},
  cast: {king: {x: TX + KT.x, z: KT.z, pose: 'armsUp', face: 'calm', talk: talk(t), seed: 4, look: 0.1}}}));

// ===== 5. Then a man named Jahaziel stood up in the crowd. (crowd wide, one man stands, sparkle)
sh(W('5:Then'), (t) => base({coc: 3, army: {mode: 'pray'}, ref: '2 CHRONICLES 20:14', pop: popAt(t, W('5:Jahaziel'), 'JAHAZIEL', '#ffd84a'),
  sparkle: {at: [TX + JAH.x, 2.1, JAH.z + 0.2], k: k01(t, W('5:stood'), W('5:stood') + 0.9), s: 0.5},
  cam: {pos: kf(t, [[W('5:Then'), [TX + 2.3, 2.3, 10.8]], [W('6:The'), [TX + 2.1, 2.1, 9.6]]]), look: [TX + 1.3, 1.1, 3.8], fov: 46, roll: 2},
  cast: {jah: {x: TX + JAH.x, z: JAH.z, pose: after(t, W('5:stood')) ? 'stand' : 'kneel', face: 'determined', seed: 21, look: 0.3}, king: {x: TX + KT.x, z: KT.z, pose: 'pray', face: 'worried', seed: 4, look: 0.4}}}));

// ===== 6. [jahaziel] The battle is not yours, but God's. (Jahaziel close, pointing up, gold light)
sh(W('6:The'), (t) => base({coc: 11, army: {mode: 'pray'}, holy: 0.45, holyAt: [TX + JAH.x, JAH.z], ref: '2 CHRONICLES 20:15', popY: 300,
  pop: popAt(t, W('6:not'), 'NOT YOURS', '#ffffff', W('6:but')) ?? popAt(t, W('6:but'), "BUT GOD'S", '#ffd84a'),
  cam: {...close(T(JAH), -0.35, 2.6, W('6:The'), W('6:Ye'), t), fov: 42, roll: 3},
  cast: {jah: {x: TX + JAH.x, z: JAH.z, pose: after(t, W('6:but')) ? 'pointUp' : 'hands', face: 'determined', talk: talk(t), seed: 21, look: 0.2}}}));
// ===== 6b. Ye shall not need to fight. (two-shot: Jahaziel + the king turning, relief)
sh(W('6:Ye'), (t) => base({coc: 7, army: {mode: 'pray'}, ref: '2 CHRONICLES 20:17', pop: popAt(t, W('6:fight') - 0.1, 'NO NEED TO FIGHT', '#ffd84a'),
  cam: {pos: kf(t, [[W('6:Ye'), [TX + 0.9, 1.45, 9.2]], [W('7:But'), [TX + 0.9, 1.4, 8.6]]]), look: [TX + 0.9, 1.15, 4.3], fov: 46, roll: -2},
  cast: {jah: {x: TX + JAH.x, z: JAH.z, pose: 'welcome', face: 'grin', talk: talk(t), seed: 21, look: -0.3}, king: {x: TX + KT.x, z: KT.z, pose: 'stand', face: after(t, W('6:fight')) ? 'grin' : 'shock', seed: 4, look: 0.5}}}));

// ===== 7. But here's the weird part. (freeze + gray + "?")
sh(W('7:But'), (t) => ({...base({coc: 7, army: {mode: 'pray'}, cam: {pos: [TX + 0.9, 1.4, 8.6], look: [TX + 0.9, 1.15, 4.3], fov: 46, roll: -2},
  cast: {jah: {x: TX + JAH.x, z: JAH.z, pose: 'welcome', face: 'grin', seed: 21, look: -0.3}, king: {x: TX + KT.x, z: KT.z, pose: 'stand', face: 'grin', seed: 4, look: 0.5}}}),
  freeze: W('7:But') - 0.02, gray: 1, question: k01(t, W('7:weird'), W('7:weird') + 0.6)}));
// ===== 7b. Next morning, (dawn: the whole column lined up on the road, crane down)
const C7 = W('7:Next');
sh(C7, (t) => {
  const hx = COLX(t, C7, -10); const k = sstep(k01(t, C7, W('7:strongest')));
  return base({loc: 'desert', mood: 'dawn', coc: 0, ref: '2 CHRONICLES 20:20', army: {mode: 'march', hx, spears: 1}, pop: popAt(t, W('7:morning') - 0.1, 'NEXT MORNING', '#ffffff'),
    cam: {pos: lerp3([hx + 7, 8, RZ + 15], [hx + 5, 4, RZ + 11], k), look: [hx - 5, 0.9, RZ], fov: 50, roll: lerp(-2, 1, k)},
    cast: {king: {x: hx + 0.3, z: RZ + 1.3, pose: 'point', face: 'determined', motion: 'walk', seed: 4, look: 0.6}}});
});
// ===== 7c. the king didn't put his strongest soldiers up front. (two soldiers with spears, close; a big X)
sh(W('7:strongest') - 0.1, (t) => {
  const hx = COLX(t, C7, -10); const sx = hx - 1.0;
  return base({loc: 'desert', mood: 'dawn', coc: 8, army: {mode: 'march', hx: sx - 2.6, spears: 1}, pop: popAt(t, W('7:strongest'), 'STRONGEST SOLDIERS?', '#ffffff', W('7:up')) ?? popAt(t, W('7:up'), 'NOT UP FRONT', '#ff6a4a'),
    cam: {pos: [sx + 2.2, 1.5 + gH(sx, RZ), RZ + 3.6], look: [sx + 0.1, 1.2 + gH(sx, RZ), RZ], fov: 44, roll: 3},
    cast: {j1: {x: sx, z: RZ - 0.45, pose: 'hold', face: 'determined', motion: 'walk', seed: 61, look: 0.5}, j2: {x: sx - 0.3, z: RZ + 0.55, pose: 'cross', face: 'determined', motion: 'walk', seed: 63, look: 0.5}},
    cspears: [[sx - 0.32, 0.15, RZ - 0.39], [sx - 0.62, 0.15, RZ + 0.61]]});
});
// ===== 7d. He put singers. (the Levite singers step out in front, robes white, punch)
sh(W('7:singers') - 0.35, (t) => {
  const hx = COLX(t, C7, -10);
  return base({loc: 'desert', mood: 'dawn', coc: 6, notes: 0.6, army: {mode: 'march', hx: hx - 1.0, spears: 1}, ref: '2 CHRONICLES 20:21', shake: shakeAt(t, W('7:singers'), 4, 0.25),
    pop: popAt(t, W('7:singers'), 'SINGERS', '#ffd84a'),
    cam: {pos: [hx + 4.6, 1.5 + gH(hx + 4, RZ), RZ + 4.6], look: [hx + 1.1, 1.25 + gH(hx, RZ), RZ], fov: 46, roll: -3},
    cast: singers(hx, {face: 'calm'}, t)});
});

// ===== 8. [choir] Praise the Lord, (singers close, arms up, gold rays)
sh(W('8:Praise'), (t) => {
  const hx = COLX(t, C7, -10);
  return base({loc: 'desert', mood: 'dawn', coc: 10, notes: 1, rays: 0.6, popY: 300, pop: popAt(t, W('8:Praise'), 'PRAISE THE LORD', '#ffd84a', W('8:mercy')),
    cam: {pos: [hx + SGP[0][0] + 2.4, 1.4 + gH(hx, RZ), RZ - 0.1 + 2.6], look: [hx + SGP[0][0] + 0.5, 1.35 + gH(hx, RZ), RZ], fov: 42, roll: 3},
    cast: singers(hx, {talk: talk(t)}, t)});
});
// ===== 8b. for his mercy endureth for ever! (low wide from the front: the column behind the singers, notes rising)
sh(W('8:mercy') - 0.1, (t) => {
  const hx = COLX(t, C7, -10);
  return base({loc: 'desert', mood: 'dawn', coc: 2, notes: 1, army: {mode: 'march', hx: hx - 1.0, spears: 1}, pop: popAt(t, W('8:ever') - 0.05, 'FOR EVER!', '#ffd84a'),
    cam: {pos: kf(t, [[W('8:mercy'), [hx + 6.5, 0.8 + gH(hx + 6, RZ + 2), RZ + 2.4]], [W('9:And'), [hx + 6.0, 0.9 + gH(hx + 6, RZ + 2), RZ + 2.2]]]), look: [hx - 1, 1.6 + gH(hx, RZ), RZ], fov: 50, roll: -4},
    cast: singers(hx, {talk: talk(t)}, t)});
});

// ===== 9. And the moment they started singing, (singer close + sparkle)
sh(W('9:And'), (t) => {
  const hx = COLX(t, C7, -10); const p = {x: hx + SGP[1][0], z: RZ + SGP[1][1]};
  return base({loc: 'desert', mood: 'dawn', coc: 10, notes: 1, ref: '2 CHRONICLES 20:22', pop: popAt(t, W('9:singing'), 'THEY SANG', '#ffd84a'), popY: 300,
    sparkle: {at: [p.x, 1.9 + gH(p.x, p.z), p.z + 0.2], k: k01(t, W('9:started'), W('9:started') + 0.9), s: 0.5},
    cam: {...dclose(p, -0.4, 2.5, W('9:And'), W('9:enemy') - 0.25, t), fov: 42, roll: -3},
    cast: singers(hx, {}, t)});
});
// ===== 9b. the enemy armies (wide: the three armies, confusion, dust)
sh(W('9:enemy') - 0.25, (t) => base({loc: 'desert', mood: 'day', coc: 0, army: {mode: 'fight'}, dust: 0.6 + k01(t, W('9:turned'), W('9:turned') + 1), ref: '2 CHRONICLES 20:23',
  pop: popAt(t, W('9:turned'), 'TURNED ON', '#ff6a4a', 99, 'EACH OTHER'), shake: shakeAt(t, W('9:turned'), 3, 0.4),
  cam: {pos: kf(t, [[W('9:enemy') - 0.25, [EX + 5.5, 6.5, RZ + 15]], [W('10:When'), [EX + 5.5, 5.5, RZ + 13]]]), look: [EX + 5.5, 0.8, RZ + 1.5], fov: 50, roll: 2}}));
// ===== 9c. each other. (close: a Moab soldier and an Ammon soldier, face to face, shoving)
sh(W('9:each') - 0.05, (t) => base({loc: 'desert', mood: 'day', coc: 9, army: {mode: 'fight'}, dust: 1, shake: shakeAt(t, W('9:each'), 3, 0.5),
  cam: {pos: [EX + 4.4, 1.45 + gH(EX + 4, RZ + 10), RZ + 10.7], look: [EX + 4.4, 1.2 + gH(EX + 4, RZ + 6), RZ + 6.4], fov: 44, roll: -4},
  cast: {moab: {x: EX + 3.75, z: RZ + 6.4, pose: 'fists', face: 'angry', motion: 'shake', seed: 52, look: 0.6}, ammon: {x: EX + 5.05, z: RZ + 6.4, pose: 'fists', face: 'yell', motion: 'shake', seed: 55, look: -0.6}}}));

// ===== 10. When Judah reached the watchtower, (the column arrives at the stone tower)
sh(W('10:When'), (t) => {
  const k = sstep(k01(t, W('10:When'), W('10:battle')));
  return base({loc: 'desert', mood: 'day', coc: 0, ref: '2 CHRONICLES 20:24', army: {mode: 'march', hx: WT.x - 3 + k * 1.5, spears: 0.5}, pop: popAt(t, W('10:watchtower'), 'THE WATCHTOWER', '#ffffff'),
    cam: {pos: lerp3([WT.x - 9, 2.4, RZ + 10], [WT.x - 7.5, 3.4, RZ + 9], k), look: [WT.x - 0.5, 2.2, WT.z + 1], fov: 50, roll: -2},
    cast: {king: {x: WT.x - 1.2 + k * 1.5, z: RZ + 1.2, pose: 'point', face: 'determined', motion: k < 1 ? 'walk' : 'none', seed: 4, look: 0.6}}});
});
// ===== 10b. the battle was already over. (on top of the tower: the king looks out, shock)
sh(W('10:battle') - 0.15, (t) => base({loc: 'desert', mood: 'day', coc: 8, spoil: 1, popY: 300, pop: popAt(t, W('10:already'), 'ALREADY OVER', '#ffd84a'),
  cam: {pos: kf(t, [[W('10:battle'), [WT.x - 1.6, TWH + 1.45 + gH(WT.x, WT.z), WT.z + 3.3]], [W('10:Not'), [WT.x - 1.4, TWH + 1.45 + gH(WT.x, WT.z), WT.z + 2.9]]]), look: [WT.x + 0.1, TWH + 1.2 + gH(WT.x, WT.z), WT.z + 0.4], fov: 44, roll: 3},
  cast: {king: {x: WT.x - 0.1, z: WT.z + 0.4, y: TWH, pose: after(t, W('10:already')) ? 'shock' : 'peek', face: 'shock', seed: 4, look: 0.7}, j1: {x: WT.x + 0.75, z: WT.z + 0.1, y: TWH, pose: 'scared', face: 'shock', seed: 61, look: 0.7}}}));
// ===== 10c. Not one enemy escaped. (high wide over the empty valley: dropped shields and spears, dust settling)
sh(W('10:Not'), (t) => {
  const k = sstep(k01(t, W('10:Not'), W('11:All')));
  return base({loc: 'desert', mood: 'day', coc: 0, spoil: 1, dust: 0.4 * (1 - k), pop: popAt(t, W('10:enemy') - 0.05, 'NOT ONE ESCAPED', '#ffffff'),
    cam: {pos: lerp3([EX - 1, 5.2, RZ + 10], [EX + 0.5, 6.4, RZ + 11.5], k), look: [EX + 5, 0.4, RZ + 1.5], fov: 50, roll: lerp(-2, 1, k)}});
});

// ===== 11. All that was left was treasure. (close on the spoil: gold heaps, chests, jewels sparkle)
sh(W('11:All'), (t) => base({loc: 'desert', mood: 'day', coc: 6, spoil: 1, ref: '2 CHRONICLES 20:25', pop: popAt(t, W('11:treasure'), 'TREASURE', '#ffd84a'),
  sparkle: {at: [EX + 4.6, 1.0 + gH(EX + 4.6, RZ + 2.6), RZ + 2.6], k: k01(t, W('11:treasure'), W('11:treasure') + 1), s: 0.9},
  cam: {pos: kf(t, [[W('11:All'), [EX + 3.2, 1.3 + gH(EX + 3, RZ + 6), RZ + 6.2]], [W('11:So'), [EX + 3.6, 1.2 + gH(EX + 3, RZ + 5), RZ + 5.4]]]), look: [EX + 4.6, 0.55 + gH(EX + 4.6, RZ + 2.6), RZ + 2.4], fov: 44, roll: 2}}));
// ===== 11b. So much, it took three days to gather. (Judah carrying the spoil; DAY 1 / 2 / 3)
sh(W('11:So'), (t) => {
  const d = t < W('11:three') ? 1 : t < W('11:days') + 0.1 ? 2 : 3;
  return base({loc: 'desert', mood: d === 2 ? 'dusk' : 'day', coc: 5, spoil: 1, pop: popAt(t, W('11:So'), `DAY ${d}`, '#ffd84a'),
    cam: {pos: kf(t, [[W('11:So'), [EX + 2.4, 1.6 + gH(EX + 2, RZ + 7), RZ + 7.6]], [W('12:A'), [EX + 2.8, 1.6 + gH(EX + 2, RZ + 7), RZ + 7.0]]]), look: [EX + 2.4, 1.1 + gH(EX + 2, RZ + 3), RZ + 3.0], fov: 46, roll: -2},
    cast: {j1: {x: EX + 1.3, z: RZ + 3.4, pose: 'give', item: 'purse', face: 'grin', seed: 61, look: 0.5}, j2: {x: EX + 3.3, z: RZ + 3.1, pose: 'cheer', face: 'laugh', seed: 63, look: -0.4},
      king: {x: EX + 2.3, z: RZ + 2.4, pose: 'armsUp', face: 'grin', seed: 4, look: 0.2}}});
});

// ===== 12. callback: A king sent a choir to fight an army. (the singers again, marching)
sh(W('12:A'), (t) => HOOK(t - W('12:A') + 0.4, true));
// ===== 12b. And his soldiers never had to fight at all. (soldiers close, spears down, grinning)
sh(W('12:And'), (t) => {
  const sx = 2;
  return base({loc: 'desert', mood: 'dawn', coc: 9, notes: 0.5, popY: 300, pop: popAt(t, W('12:never'), 'NEVER HAD TO FIGHT', '#ffd84a'),
    cam: {pos: kf(t, [[W('12:And'), [sx + 2.2, 1.5 + gH(sx, RZ), RZ + 3.6]], [W('12:had'), [sx + 1.9, 1.5 + gH(sx, RZ), RZ + 3.2]]]), look: [sx + 0.1, 1.2 + gH(sx, RZ), RZ], fov: 44, roll: -2},
    cast: {j1: {x: sx, z: RZ - 0.45, pose: 'cross', face: 'grin', seed: 61, look: 0.5}, j2: {x: sx - 0.3, z: RZ + 0.55, pose: 'shrug', face: 'laugh', seed: 63, look: 0.5}}});
});
// ===== 12c. at all. (final wide: the whole column singing home at sunrise)
sh(W('12:fight#2') - 0.1, (t) => {
  const hx = COLX(t, W('12:fight#2'), 4); const k = sstep(k01(t, W('12:fight#2'), END));
  return base({loc: 'desert', mood: 'dawn', coc: 0, notes: 1, army: {mode: 'march', hx: hx - 1.0, spears: 0.5},
    cam: {pos: lerp3([hx + 7, 3.0, RZ + 11], [hx + 9, 6.0, RZ + 15], k), look: [hx - 6, 1.0, RZ], fov: 50, roll: lerp(2, 0, k)},
    cast: singers(hx, {}, t)});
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

const faceCam = (mesh: THREE.Object3D, cam: THREE.Camera) => {
  const p = new THREE.Vector3(); cam.getWorldPosition(p);
  const wp = new THREE.Vector3(); mesh.getWorldPosition(wp);
  mesh.rotation.set(0, Math.atan2(p.x - wp.x, p.z - wp.z), 0);
};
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


// ---------------- inked 2D flame (fire chariots + torches) ----------------
function flameTex(seed: number) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const g = c.getContext('2d')!;
  const r = (() => { let s = seed * 997 + 3; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const tongue = (w: number, h: number, col: string, ink: boolean) => {
    const wob = (r() - 0.5) * 18, tip = (r() - 0.5) * 26;
    g.beginPath(); g.moveTo(64 - w, 180);
    g.bezierCurveTo(64 - w * 1.25, 180 - h * 0.45, 64 - w * 0.4 + wob, 180 - h * 0.7, 64 + tip, 180 - h);
    g.bezierCurveTo(64 + w * 0.5 + wob, 180 - h * 0.62, 64 + w * 1.25, 180 - h * 0.4, 64 + w, 180);
    g.quadraticCurveTo(64, 192, 64 - w, 180); g.closePath();
    g.fillStyle = col; g.fill();
    if (ink) { g.lineWidth = 7; g.strokeStyle = '#2c1a17'; g.lineJoin = 'round'; g.stroke(); }
  };
  tongue(48, 170, '#e8401e', true); tongue(36, 128, '#ff8a22', false); tongue(22, 84, '#ffd04a', false); tongue(11, 46, '#fff4c0', false);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------- world ----------------
class ChoirWorld {
  root = new THREE.Group();
  G: THREE.Group; town: THREE.Group; room: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  flameTex: THREE.Texture[] = [];
  extras: THREE.Mesh[] = []; exMat: Record<string, THREE.Material[]> = {march: [], pray: [], enemy: [], enemyWalk: [], fight: [], rider: []};
  tower: THREE.Group; spoil: THREE.Group; notes: THREE.Sprite[] = []; dust: THREE.Sprite[] = [];
  horses: THREE.Group[] = []; riders: THREE.Mesh[] = [];
  mTorch: THREE.Sprite[] = []; mGlow: THREE.Sprite[] = []; spears: THREE.Group[] = [];
  constructor() {
    const R = this.root;
    const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    // ---- desert + the road (from Philip) ----
    this.G = buildDesert(); R.add(this.G);
    const U = this.G.userData as any;
    this.G.children.forEach((c) => {
      const g = (c as THREE.Mesh).geometry;
      if (!(g instanceof THREE.IcosahedronGeometry)) return;
      if ((Math.abs(c.position.z - RZ) < 2.6 && Math.abs(c.position.x) < 70) || c.position.z > RZ || (c.position.x > 16 && c.position.x < 52 && c.position.z > -8)) c.visible = false;
    });
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false; (U.sheep as THREE.Object3D[]).forEach((s) => (s.visible = false));
    {
      const X0 = -70, X1 = 70, N = 140;
      const mk = (z0: number, z1: number, col: string, dy: number) => {
        const p: number[] = [], ix: number[] = [];
        for (let i = 0; i <= N; i++) { const x = X0 + ((X1 - X0) * i) / N; for (const z of [z0, z1]) p.push(x, groundH(x, z) + dy, z); if (i < N) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
        const m = new THREE.Mesh(g, lam({color: col, side: THREE.DoubleSide})); m.receiveShadow = true; this.G.add(m);
      };
      mk(RZ - 1.5, RZ + 1.5, '#e8c08a', 0.025);
      mk(RZ - 0.9, RZ - 0.66, '#b88a5a', 0.035); mk(RZ + 0.66, RZ + 0.9, '#b88a5a', 0.035);
      const rr = (() => { let s = 31; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
      const sm = lam({color: '#a8907a'}), sm2 = lam({color: '#8a7462'});
      for (let k = 0; k < 160; k++) {
        const x = X0 + rr() * (X1 - X0), s = rr() < 0.5 ? -1 : 1, z = RZ + s * (1.55 + rr() * 0.5);
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + rr() * 0.1, 0), rr() < 0.5 ? sm : sm2); st.scale.y = 0.6; st.position.set(x, groundH(x, z) + 0.03, z); st.rotation.y = rr() * 3; st.castShadow = true; this.G.add(st);
      }
    }
    // ---- the town (Dothan / Samaria) at TX ----
    this.town = buildTown(); this.town.position.set(TX, 0, 0); R.add(this.town);
    this.flameTex = [flameTex(1), flameTex(2), flameTex(3)];
    // ---- the night column: horses (riders are billboards), hand torches, spears ----
    for (let i = 0; i < 6; i++) { const h = makeHorse(i === 2 ? '#f1ece2' : i % 2 ? '#3a2a20' : '#8a4b26'); this.G.add(h); this.horses.push(h); }
    for (let i = 0; i < 24; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: this.flameTex[1], color: new THREE.Color(1.5, 1.3, 1.1), transparent: true, alphaTest: 0.4, depthWrite: false, fog: false}));
      sp.center.set(0.5, 0.06); sp.scale.set(0.34, 0.5, 1); sp.layers.set(NOINK); sp.visible = false; R.add(sp); this.mTorch.push(sp);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(1.6, 0.8, 0.3), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
      gl.scale.set(2.6, 2.6, 1); gl.layers.set(NOINK); gl.visible = false; R.add(gl); this.mGlow.push(gl);
    }
    const shaftM = lam({color: '#6a4224'}), tipM = lam({color: '#c9c2b0'});
    for (let i = 0; i < 60; i++) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 5), shaftM); pole.position.y = 1.25; g.add(pole);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), tipM); tip.position.y = 2.6; g.add(tip);
      g.visible = false; R.add(g); this.spears.push(g);
    }
    // ---- the Syrian king's bedchamber ----
    const rm = buildRoom(glowTex()); this.room = rm.group; this.room.position.set(RMX, 0, 0); R.add(this.room);
    {
      const bc = document.createElement('canvas'); bc.width = 64; bc.height = 256; const g = bc.getContext('2d')!;
      g.fillStyle = '#5a2a8a'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#f2b92b'; g.fillRect(0, 18, 64, 12); g.fillRect(0, 196, 64, 12);
      g.beginPath(); g.arc(32, 110, 18, 0, 7); g.fill(); g.fillRect(8, 104, 48, 10);
      g.beginPath(); g.moveTo(0, 256); g.lineTo(32, 228); g.lineTo(64, 256); g.globalCompositeOperation = 'destination-out'; g.fill();
      const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
      for (const x of [-0.9, 4.2]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.4), lam({map: bt, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); b.position.set(x, 2.6, -3.4); this.room.add(b); }
      // spear rack on the left wall
      const sm = lam({color: '#6a4224'}), tm = lam({color: '#c9c2b0'});
      for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5), sm); p.position.set(-4.3, 1.2, -2.2 + k * 0.35); p.rotation.x = 0.06; this.room.add(p);
        const tp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 6), tm); tp.position.set(-4.3, 2.5, -2.2 + k * 0.35); this.room.add(tp); }
      const shM = lam({color: '#c8281e'}), shG = lam({color: '#f2b92b'});
      for (const z of [0.4, 1.4]) { const sd = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.7), shM); sd.position.set(-4.35, 0.8, z); this.room.add(sd); const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), shG); b2.position.set(-4.28, 0.8, z); this.room.add(b2); }
    }
    // ---- army extras: static billboards drawn once (4 soldier costumes x see / blind / walking) ----
    const geoOf = (h = 2.05) => { const w = (h * CW) / CH; const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2 - (h * (CH - 975)) / CH, 0); return g; };
    const mkMat = (c: Costume, pose: string, face: Face2, item: string, seed: number, look: number) => {
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const ctx = cv.getContext('2d')!;
      drawChar(ctx, c, POSES2[pose] ?? POSES2.stand, face, 0.37 * seed, seed, 'none', look, item, 0, '');
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      return cardShade(new THREE.MeshLambertMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide}));
    };
    JUDAH_COST.forEach((c, i) => {
      this.exMat.march.push(mkMat(c, 'hold', i % 2 ? 'determined' : 'calm', '', 30 + i, 0.5));
      this.exMat.rider.push(mkMat(c, 'sit', 'determined', '', 60 + i, 0.5));
    });
    CROWD_COST.forEach((c, i) => { this.exMat.pray.push(mkMat(c, i % 2 ? 'kneel' : 'pray', i % 2 ? 'worried' : 'calm', '', 40 + i, 0.1)); });
    ENEMY_COST.forEach((c, i) => {
      this.exMat.enemy.push(mkMat(c, i % 2 ? 'fists' : 'cross', 'angry', '', 70 + i, -0.4));
      this.exMat.enemyWalk.push(mkMat(c, 'hold', 'angry', '', 80 + i, -0.5));
      this.exMat.fight.push(mkMat(c, 'fists', 'yell', '', 90 + i, -0.5));
      this.exMat.fight.push(mkMat(c, 'scared', 'shock', '', 95 + i, 0.5));
    });
    const g0 = geoOf();
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(g0, this.exMat.rider[i % 4]); m.layers.set(NOINK); m.visible = false; R.add(m); this.riders.push(m); }
    for (let i = 0; i < 130; i++) { const m = new THREE.Mesh(g0, this.exMat.march[i % 4]); m.layers.set(NOINK); m.visible = false; R.add(m); this.extras.push(m); }
    // ---- the watchtower in the wilderness ----
    {
      const tw = new THREE.Group(); const gy = groundH(WT.x, WT.z); tw.position.set(WT.x, gy, WT.z);
      const sc = document.createElement('canvas'); sc.width = 256; sc.height = 256; const g = sc.getContext('2d')!;
      g.fillStyle = '#c8a880'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#5a4030'; g.lineWidth = 4;
      for (let r = 0; r < 8; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(256, r * 32); g.stroke(); for (let c = 0; c < 5; c++) { const x = c * 56 + (r % 2) * 28; g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); } }
      for (let k = 0; k < 40; k++) { g.fillStyle = k % 2 ? 'rgba(120,90,60,0.25)' : 'rgba(240,220,180,0.3)'; g.fillRect(Math.random() * 250, Math.random() * 250, 10, 6); }
      const st = new THREE.CanvasTexture(sc); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(3, 2); st.colorSpace = THREE.SRGBColorSpace;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, TWH, 20, 1, true), lam({map: st})); body.position.y = TWH / 2; body.castShadow = true; body.receiveShadow = true; tw.add(body);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.18, 20), lam({color: '#a88a68'})); top.position.y = TWH; tw.add(top);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.75 && Math.cos(a) > -0.2 && Math.sin(a) > 0) continue;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.3), lam({color: '#c8a880'})); b.position.set(Math.cos(a) * 1.32, TWH + 0.3, Math.sin(a) * 1.32); b.rotation.y = -a; b.castShadow = true; tw.add(b); }
      const door = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.5), lam({color: '#2a1a12'})); door.position.set(0, 0.75, 1.585); tw.add(door);
      for (const [y, a] of [[2.2, 0.5], [3.2, -0.6]]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.5), lam({color: '#2a1a12', side: THREE.DoubleSide})); sl.position.set(Math.sin(a) * 1.47, y, Math.cos(a) * 1.47); sl.rotation.y = a; tw.add(sl); }
      this.G.add(tw); this.tower = tw;
    }
    // ---- the spoil left on the field: dropped shields + spears, gold heaps, chests, jewels ----
    {
      const sp = new THREE.Group(); this.spoil = sp; this.G.add(sp);
      const rr = (() => { let s = 77; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
      const shC = ['#b8262f', '#6a3a8a', '#4a7a3a'], gold = lam({color: '#f2c13a', emissive: new THREE.Color('#5a3a00')}), wood = lam({color: '#7a4a22'}), tipM = lam({color: '#c9c2b0'});
      for (let k = 0; k < 34; k++) {
        const x = EX - 0.5 + rr() * 13, z = RZ - 2.5 + rr() * 8; if (Math.abs(x - (EX + 4.6)) < 1.4 && Math.abs(z - (RZ + 2.4)) < 1.2) continue;
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16), lam({color: shC[k % 3]})); s.position.set(x, groundH(x, z) + 0.06, z); s.rotation.set(0.15 * (rr() - 0.5), rr() * 3, 0.2 * (rr() - 0.5)); s.castShadow = true; sp.add(s);
        const bs = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), gold); bs.position.set(x, groundH(x, z) + 0.1, z); sp.add(bs);
        if (k % 2 === 0) { const x2 = x + 0.6, z2 = z + 0.4; const pl = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 5), wood); pole.rotation.z = Math.PI / 2; pl.add(pole);
          const tp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 6), tipM); tp.rotation.z = -Math.PI / 2; tp.position.x = 1.3; pl.add(tp); pl.position.set(x2, groundH(x2, z2) + 0.05, z2); pl.rotation.y = rr() * 3; sp.add(pl); }
      }
      const heap = (x: number, z: number, s: number) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s, 0.5 * s, 14), gold); h.position.set(x, groundH(x, z) + 0.25 * s, z); h.castShadow = true; sp.add(h);
        for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10), gold); const a = rr() * 6.3, r = 0.5 * s + rr() * 0.4; c.position.set(x + Math.cos(a) * r, groundH(x, z) + 0.02, z + Math.sin(a) * r); c.rotation.x = rr() * 0.5; sp.add(c); }
        const jc = ['#e8283a', '#2a8ae8', '#2ac86a', '#c84ae8'];
        for (let k = 0; k < 6; k++) { const j = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), lam({color: jc[k % 4], emissive: new THREE.Color(jc[k % 4]).multiplyScalar(0.25)})); const a = rr() * 6.3; j.position.set(x + Math.cos(a) * 0.35 * s, groundH(x, z) + 0.2 * s + rr() * 0.15, z + Math.sin(a) * 0.35 * s); sp.add(j); }
      };
      const chest = (x: number, z: number, ry: number) => {
        const c = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.5), wood); b.position.y = 0.225; c.add(b);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.52), wood); lid.position.set(0, 0.5, -0.22); lid.rotation.x = -1.1; c.add(lid);
        for (const bx of [-0.3, 0.3]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.47, 0.52), gold); band.position.set(bx, 0.225, 0); c.add(band); }
        const fill = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), gold); fill.scale.set(1.05, 0.35, 0.65); fill.position.y = 0.44; c.add(fill);
        c.position.set(x, groundH(x, z), z); c.rotation.y = ry; c.traverse((o) => (o.castShadow = true)); sp.add(c);
      };
      heap(EX + 4.6, RZ + 2.4, 1.3); heap(EX + 2.6, RZ + 1.0, 0.9); heap(EX + 7.8, RZ + 3.4, 1.1); heap(EX + 10.5, RZ + 1.2, 0.9);
      chest(EX + 5.7, RZ + 3.1, -0.4); chest(EX + 3.4, RZ + 2.8, 0.5); chest(EX + 9.0, RZ + 1.6, 0.2);
    }
    // ---- music notes + dust ----
    {
      const nt = (dbl: boolean) => { const c = document.createElement('canvas'); c.width = 96; c.height = 128; const g = c.getContext('2d')!;
        g.lineWidth = 9; g.strokeStyle = '#2c1a17'; g.fillStyle = '#ffd84a'; g.lineJoin = 'round';
        const head = (x: number, y: number) => { g.beginPath(); g.ellipse(x, y, 18, 13, -0.4, 0, 7); g.fill(); g.stroke(); };
        if (dbl) { g.beginPath(); g.moveTo(34, 100); g.lineTo(34, 24); g.lineTo(80, 14); g.lineTo(80, 88); g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(34, 26); g.lineTo(80, 16); g.stroke(); g.lineWidth = 9; head(20, 102); head(66, 92); }
        else { g.beginPath(); g.moveTo(52, 104); g.lineTo(52, 16); g.quadraticCurveTo(70, 34, 84, 46); g.stroke(); head(38, 106); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
      const nts = [nt(false), nt(true)];
      for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: nts[i % 2], transparent: true, alphaTest: 0.3, depthWrite: false, fog: false})); s.scale.set(0.36, 0.48, 1); s.layers.set(NOINK); s.visible = false; R.add(s); this.notes.push(s); }
      const dc = document.createElement('canvas'); dc.width = dc.height = 128; const dg = dc.getContext('2d')!;
      const gr = dg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(226,196,150,0.85)'); gr.addColorStop(0.6, 'rgba(210,180,135,0.4)'); gr.addColorStop(1, 'rgba(200,170,130,0)');
      dg.fillStyle = gr; dg.fillRect(0, 0, 128, 128); const dt = new THREE.CanvasTexture(dc);
      for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: dt, transparent: true, depthWrite: false, opacity: 0})); s.layers.set(NOINK); s.visible = false; R.add(s); this.dust.push(s); }
    }

    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 100;
    this.sun.shadow.bias = -0.0005;
    R.add(this.sun, this.sun.target);
    for (const k of CAST_KEYS) {
      const card = new Card(COST[k], 2.05); R.add(card.mesh); this.cards[k] = card;
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); R.add(blob); this.blobs[k] = blob;
    }
    const stt = starTex();
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stt, color: new THREE.Color(3.0, 2.6, 1.5), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false})); s.layers.set(NOINK); s.renderOrder = 10; R.add(s); this.sparks.push(s); }
    const stx = shaftTex();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9), new THREE.MeshBasicMaterial({map: stx, color: new THREE.Color(1.5, 1.2, 0.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
      m.position.set(0, 4.5, 0); m.rotation.y = (i * Math.PI) / 3; m.layers.set(NOINK); R.add(m); this.shaft.push(m);
    }
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.4, 1.0, 0.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.pool.rotation.x = -Math.PI / 2; this.pool.layers.set(NOINK); R.add(this.pool);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uT: {value: 0}, uZen: {value: new THREE.Vector3()}, uHor: {value: new THREE.Vector3()}, uStars: {value: 0},
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir; uniform float uStars;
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
          vec2 sp = vec2(atan(vP.z, vP.x) * 60.0, vP.y * 120.0);
          float st = step(0.985, h(floor(sp))) * smoothstep(0.05, 0.3, y);
          c += vec3(st) * uStars * 0.9;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); R.add(this.sky);
  }

  // army formations -> list of [x, z, variant]
  formation(a: Army, t: number): [number, number, number][] {
    const out: [number, number, number][] = [];
    const rr = (i: number) => Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
    if (a.mode === 'pray') {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const n = i * 4 + j;
        const x = -5.0 + i * 1.25 + rr(n) * 0.4 + (j % 2) * 0.5, z = 0.9 + j * 0.85 + rr(n + 7) * 0.3;
        if (Math.abs(x - JAH.x) < 0.75 && Math.abs(z - JAH.z) < 0.6) continue;
        out.push([TX + x, z, n % 4]); }
    } else if (a.mode === 'march') {
      for (let i = 0; i < 48; i++) out.push([(a.hx ?? 0) - Math.floor(i / 3) * 1.2 - (i % 2) * 0.3, RZ + [-0.7, 0.05, 0.75][i % 3], i % 4]);
    } else if (a.mode === 'enemyMarch') {
      for (let i = 0; i < 60; i++) out.push([(a.hx ?? 0) + Math.floor(i / 3) * 1.15 + (i % 2) * 0.3, RZ + [-0.7, 0.05, 0.75][i % 3], Math.min(2, Math.floor(i / 20))]);
    } else if (a.mode === 'enemy' || a.mode === 'fight') {
      for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const n = i * 7 + j;
        let x = EX + i * 1.0 + rr(n) * 0.35 + (j % 2) * 0.45, z = RZ - 2.2 + j * 1.15 + rr(n + 3) * 0.3; const g = Math.min(2, Math.floor(i / 4));
        if (a.mode === 'fight') { x += Math.sin(t * 7 + n) * 0.12; z += Math.cos(t * 5 + n * 1.7) * 0.1; }
        out.push([x, z, a.mode === 'fight' ? g * 2 + (n % 3 === 0 ? 1 : 0) : g]); }
    }
    return out;
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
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
    sm.uniforms.uT.value = t; sm.uniforms.uStars.value = st.mood === 'night' ? 1 : 0;
    sm.uniforms.uZen.value.set(...P.zen); sm.uniforms.uHor.value.set(...P.hor);
    sm.uniforms.uCloud.value.set(...(P.cloud ?? [1, 1, 1])); sm.uniforms.uCloudAmt.value = P.cloudAmt ?? 1;
    sm.uniforms.uSunCol.value.set(...(P.sunCol ?? [1, 0.85, 0.55])); sm.uniforms.uSunAmt.value = P.sunAmt ?? 1;
    sm.uniforms.uSunDir.value.set(...(P.sunDir ?? [-0.5, 0.45, -0.75])).normalize();
    const lx = st.cam.look[0], lz = st.cam.look[2];
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(lx + spos[0], spos[1], lz + spos[2]);
    this.sun.target.position.set(lx, 0, lz);
    this.sun.intensity = 1;
    const hk = st.holy ?? 0; const [hx, hz] = st.holyAt ?? [0, 0];
    this.shaft.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk) * (0.16 + 0.03 * Math.sin(t * 2.2 + i)); m.visible = hk > 0.01; m.position.set(hx, 4.5, hz - 0.9); });
    (this.pool.material as THREE.MeshBasicMaterial).opacity = Math.min(0.7, hk * 0.6); this.pool.visible = hk > 0.01; this.pool.position.set(hx, gH(hx, hz) + 0.06, hz);
    // ---- locations ----
    this.town.visible = st.loc === 'town'; this.room.visible = st.loc === 'room'; this.G.visible = st.loc === 'desert';
    this.spoil.visible = !!st.spoil; this.tower.visible = true;
    const hs = st.horses;
    this.horses.forEach((h, i) => {
      h.visible = !!hs && i < hs.n && st.loc === 'desert';
      if (!h.visible) return;
      const x = hs!.hx - i * HSP, z = horseZ(i);
      h.position.set(x - 0.05, gH(x, z), z);
      const legs = h.userData.legs as THREE.Object3D[];
      legs.forEach((L, j) => (L.rotation.z = Math.sin(t * 6 + i * 1.3 + (j === 0 || j === 3 ? 0 : Math.PI)) * 0.3));
      h.children[0].position.y = 1.3 + Math.abs(Math.sin(t * 6 + i)) * 0.03;
    });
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
    TONE.uWarmPos.value.copy(new THREE.Vector3(hx, 1.2, hz).applyMatrix4(cam.matrixWorldInverse));
    const wk = Math.min(1, hk) * 0.3;
    TONE.uWarmCol.value.set(1.5 * wk, 0.8 * wk, 0.3 * wk); TONE.uWarmR.value = 6;
    // ---- army extras ----
    const pts = st.army ? this.formation(st.army, t) : [];
    const p = new THREE.Vector3(); cam.getWorldPosition(p);
    const walking = st.army && (st.army.mode === 'march' || st.army.mode === 'enemyMarch');
    // riders on every horse except Paul's
    this.riders.forEach((m, i) => {
      m.visible = !!hs && i < hs.n && i !== hs.paul && st.loc === 'desert';
      if (!m.visible) return;
      const x = hs!.hx - i * HSP - 0.1, z = horseZ(i) + 0.05;
      m.position.set(x, gH(x, z) + 1.22 + Math.abs(Math.sin(t * 6 + i)) * 0.03, z);
      m.rotation.set(0, Math.atan2(p.x - x, p.z - z), 0);
    });
    const sf = st.army?.spears ?? 0;
    let ti = 0, si = 0;
    this.extras.forEach((m, i) => {
      const q = pts[i]; m.visible = !!q;
      if (!q) return;
      const md = st.army!.mode;
      m.material = (md === 'pray' ? this.exMat.pray : md === 'enemy' ? this.exMat.enemy : md === 'enemyMarch' ? this.exMat.enemyWalk : md === 'fight' ? this.exMat.fight : this.exMat.march)[q[2]];
      const bob = walking ? Math.abs(Math.sin(t * 6 + i * 1.3)) * 0.06 : 0;
      const gy = md === 'pray' ? 0 : gH(q[0], q[1]);
      if (walking && i % 3 === 1 && st.mtorch && ti < this.mTorch.length) { const f = this.mTorch[ti], g = this.mGlow[ti]; f.visible = g.visible = true; f.position.set(q[0] + 0.3, gy + bob + 1.75, q[1] + 0.05); g.position.set(q[0] + 0.3, gy + bob + 1.9, q[1] + 0.05);
        (f.material as THREE.SpriteMaterial).map = this.flameTex[(Math.floor(t * 10 + i) % 3 + 3) % 3]; ti++; }
      else if (md === 'march' && walking && (sf >= 1 || (sf > 0 && i % 2 === 0)) && si < this.spears.length) { const sp = this.spears[si++]; sp.visible = true; sp.position.set(q[0] - 0.32, gy + bob + 0.15, q[1] + 0.06); }
      m.position.set(q[0], gy + bob, q[1]);
      m.rotation.set(0, Math.atan2(p.x - q[0], p.z - q[1]), 0);
    });
    for (let k = ti; k < this.mTorch.length; k++) { this.mTorch[k].visible = false; this.mGlow[k].visible = false; }
    for (const c of st.cspears ?? []) { if (si >= this.spears.length) break; const sp = this.spears[si++]; sp.visible = true; sp.position.set(c[0], gH(c[0], c[2]) + c[1], c[2]); }
    for (let k = si; k < this.spears.length; k++) this.spears[k].visible = false;
    // ---- music notes over the singers ----
    const nk = st.notes ?? 0; const sgs = ['sg1', 'sg2', 'sg3', 'sg4'].map((k) => st.cast[k]).filter(Boolean) as CastSt[];
    this.notes.forEach((n, i) => {
      n.visible = nk > 0 && sgs.length > 0; if (!n.visible) return;
      const s = sgs[i % sgs.length]; const ph = ((t * 0.55 + i * 0.37) % 1);
      const gy = st.loc === 'desert' ? gH(s.x, s.z) : 0;
      n.position.set(s.x + Math.sin(t * 2 + i) * 0.35 + ((i % 3) - 1) * 0.25, gy + 2.05 + ph * 1.5, s.z + 0.15);
      const a = Math.sin(ph * Math.PI) * nk; n.scale.set(0.36 * a + 0.001, 0.48 * a + 0.001, 1);
    });
    // ---- dust over the enemy camp ----
    const dk = st.dust ?? 0;
    this.dust.forEach((d, i) => {
      d.visible = dk > 0.01 && st.loc === 'desert'; if (!d.visible) return;
      const x = EX + ((i * 4.7) % 12), z = RZ - 2 + ((i * 2.3) % 7.5); const ph = (t * 0.3 + i * 0.13) % 1;
      d.position.set(x + Math.sin(t + i) * 0.4, gH(x, z) + 0.5 + ph * 1.6, z);
      const s = 1.6 + ph * 2.2; d.scale.set(s, s, 1); (d.material as THREE.SpriteMaterial).opacity = Math.min(1, dk) * 0.55 * Math.sin(ph * Math.PI);
    });
    // ---- sparkles ----
    const spk = st.sparkle;
    this.sparks.forEach((sp2, i) => {
      sp2.visible = !!spk && spk.k > 0 && spk.k < 1;
      if (!spk || !sp2.visible) return;
      const a = (i / 9) * Math.PI * 2 + spk.k * 2, r = (0.25 + (i % 3) * 0.18) * (spk.s ?? 1) * (0.4 + spk.k);
      sp2.position.set(spk.at[0] + Math.cos(a) * r, spk.at[1] + Math.sin(a) * r * 0.8 + (i % 2) * 0.1 * (spk.s ?? 1), spk.at[2]);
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
      const gy = st.loc === 'desert' ? gH(a.x, a.z) : 0;
      card.mesh.position.set(a.x, (a.y ?? 0) + gy, a.z);
      card.mesh.scale.setScalar(a.scale ?? 1);
      if (a.y === undefined || Math.abs(a.y) < 0.01) { blob.visible = true; blob.position.set(a.x, gy + 0.04, a.z); }
      card.draw(a, t);
      card.face(cam);
    }
    return look;
  }
}
type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
  day: {lit: [1.62, 1.42, 1.18], shd: [0.62, 0.56, 0.9], tint: [1.0, 0.96, 0.92], zen: [0.1, 0.32, 0.86], hor: [0.7, 0.8, 0.95], fog: '#e8c8a8', fogNear: 90, fogFar: 460,
    cloud: [1, 0.97, 0.94], cloudAmt: 0.45, sunCol: [1, 0.85, 0.6], sunAmt: 1, sunDir: [-0.4, 0.5, 0.75], sunPos: [-9, 15, 12], sat: 1.18},
  // dawn: pink-gold sky, low warm sun from the left
  dawn: {lit: [1.6, 1.25, 1.1], shd: [0.55, 0.45, 0.8], tint: [1.04, 0.92, 0.9], zen: [0.22, 0.3, 0.7], hor: [1.0, 0.66, 0.58], fog: '#f0a898', fogNear: 70, fogFar: 380,
    cloud: [1, 0.72, 0.68], cloudAmt: 0.8, sunCol: [1, 0.7, 0.45], sunAmt: 1.3, sunDir: [-0.8, 0.18, -0.5], sunPos: [-14, 7, 6], sat: 1.2},
  // dusk: violet sky, orange horizon, sun low on the right
  dusk: {lit: [1.5, 1.12, 1.0], shd: [0.45, 0.38, 0.8], tint: [1.0, 0.88, 0.94], zen: [0.18, 0.14, 0.45], hor: [1.0, 0.52, 0.32], fog: '#c88078', fogNear: 60, fogFar: 340,
    cloud: [0.9, 0.55, 0.6], cloudAmt: 0.75, sunCol: [1, 0.5, 0.25], sunAmt: 1.4, sunDir: [0.85, 0.12, -0.5], sunPos: [14, 6, 6], sat: 1.2},
  // night: deep navy, moonlight from the left, warm torches do the rest
  night: {lit: [0.62, 0.7, 1.12], shd: [0.22, 0.24, 0.5], tint: [0.8, 0.85, 1.08], side: [0.7, 0.75, 1.0], zen: [0.015, 0.03, 0.12], hor: [0.08, 0.11, 0.28], fog: '#141a3a', fogNear: 50, fogFar: 300,
    cloud: [0.25, 0.3, 0.5], cloudAmt: 0.3, sunCol: [0.8, 0.85, 1.0], sunAmt: 0.6, sunDir: [-0.5, 0.35, -0.8], sunPos: [-10, 14, 8], sat: 1.05},
};

const GRADE_DAY: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.84, 0.95, 1], sat: [1.1, 1.2, 1.1], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.008, 0.006], vig: [0.16, 0.42]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new ChoirWorld(), []);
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
      WebkitTextStroke: '10px #141014', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35), 0 0 16px rgba(0,0,0,0.3)', letterSpacing: -0.5}}>{w.w.replace(/^one$/i, (m) => m)}</div>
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
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const ChoirEp: React.FC = () => {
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
        {s.night ? <AbsoluteFill style={{mixBlendMode: 'multiply', opacity: s.night, background: 'radial-gradient(ellipse at 50% 55%, rgba(150,160,230,1) 0%, rgba(70,80,160,1) 55%, rgba(30,34,90,1) 100%)'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.popY ?? (s.coc >= 10 ? 1110 : 330)} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
