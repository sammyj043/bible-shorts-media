// Episode 79-uzziah (STB 10 AM): King Uzziah burns incense and leprosy rises on his forehead (2 Chronicles 26, Isaiah 6:1), ~51 s, Formula v3.
// Engine = Joash.tsx (Josiah/Esther engine). Sets: locations14 court + throne = Uzziah's hall; court without the throne = the temple court
// (prayer, the priests, Isaiah's vision as gold rays, no figure for God); locations18 holy place at x -300 = the golden altar of incense;
// NEW walls of Jerusalem at x 60 (wall, two towers, arrow engine + stone thrower that fire); locations9 street at dusk = the several house.
// toon2: NEW `brow` costume flag (leprosy patches on the forehead, crown sits higher), NEW `censer` item (fire pan with smoke).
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
import {buildHoly, animateHoly, ALTAR} from './locations18';
import {buildTempleCourt, buildCityFar} from './locations14';
import timing from '../../public/episodes/79-uzziah/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/79-uzziah/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const UZ_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = UZ_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  kingY: {body: '#b8262f', body2: '#f3e3c3', long: 1.3, cape: '#5a2a8a', sash: '#e8b03a', hair: '#3b2a20', crown: '#f2c23a', brow: 0, scale: 0.86},
  king: {body: '#b8262f', body2: '#f3e3c3', long: 1.45, cape: '#5a2a8a', sash: '#e8b03a', hair: '#3b2a20', beard: '#3b2a20', crown: '#f2c23a', brow: 0},
  kingP: {body: '#8a6a5a', body2: '#e8dcc8', long: 1.45, hair: '#3b2a20', beard: '#3b2a20', brow: 1, old: true},
  priest: {body: '#2f5fb0', body2: '#ffffff', long: 1.45, sash: '#e8b03a', wrap: '#fbf6ea', beard: '#d8d4cc', mustache: '#d8d4cc', old: true},
  p1: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.4, sash: '#2f5fb0', wrap: '#fbf6ea', beard: '#2a1a12'},
  p2: {body: '#f4f0e6', body2: '#b8262f', long: 1.4, sash: '#b8262f', wrap: '#fbf6ea', beard: '#5a3b26'},
  p3: {body: '#f4f0e6', body2: '#6a2f8a', long: 1.4, sash: '#6a2f8a', wrap: '#fbf6ea', mustache: '#2c1a17'},
  p4: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.4, sash: '#e8b03a', wrap: '#fbf6ea', beard: '#8a8680', old: true},
  isaiah: {body: '#6a4a2a', body2: '#e8d4a8', long: 1.4, hood: '#8a6a4a', beard: '#5a3b26', belt: '#3b2a20'},
  g0: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', beard: '#2c1a17'},
  g2: {body: '#2f5f8a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a040', plume: '#2f6fd0', beard: '#3b2a20'},
  g3: {body: '#2f5f8a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a040', plume: '#2f6fd0', mustache: '#2c1a17'},
  g4: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', goatee: '#2c1a17'},
  g5: {body: '#2f5f8a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a040', plume: '#2f6fd0', beard: '#5a3b26'},
  c0: {body: '#e0a43a', body2: '#f1e2c0', long: 1.0, hair: '#2a1a12', scale: 0.66},
  c1: {body: '#4a6fa5', body2: '#f1e2c0', long: 1.3, cap: '#4a6fa5', beard: '#e6e2da', old: true},
  c2: {body: '#c0566a', body2: '#f1e2c0', long: 1.4, hood: '#f0e2c0', lashes: true},
  c3: {body: '#3f8f5a', body2: '#f1e2c0', long: 1.2, stripes: true, hair: '#2a1a12', beard: '#2a1a12'},
  c4: {body: '#7a4aa0', body2: '#f1e2c0', long: 1.3, hood: '#d8c8a8', lashes: true, old: true},
  c5: {body: '#d86a3a', body2: '#f1e2c0', long: 1.2, bandana: '#3f8f8a', mustache: '#2c1a17'},
  c6: {body: '#5a8ac8', body2: '#f1e2c0', long: 1.0, hair: '#3b2a20', scale: 0.7},
  c7: {body: '#a8443a', body2: '#f1e2c0', long: 1.3, cap: '#e0b13a', beard: '#3b2a20'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean; brow?: number};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  throne?: boolean;
  arrow?: number; stones?: number; cata?: number; floorCenser?: boolean;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, throne: true, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
// anchors by (line, word index): no prefix-match surprises
const WL: Record<number, {start: number}[]> = {};
for (const w of (TM as any).words) (WL[w.line] ??= []).push(w);
const T = (l: number, i = 0) => WL[l][i].start;

// --- placements (street-local space)
const TC = {x: -150, z: 0};                           // temple court (locations14)
const TH = {x: TC.x, z: -4.2, y: 0.45};              // the throne (hall = court + throne)
const GD = [{x: TC.x - 1.0, z: -2.6}, {x: TC.x + 1.0, z: -2.6}];
const HP = {x: -300, z: 0};                           // the holy place (locations18)
const ALT = {x: HP.x + ALTAR.x, z: ALTAR.z};          // the golden altar of incense
const KA = {x: ALT.x + 0.85, z: ALT.z + 0.55};        // the king's spot beside the altar
const AZ = {x: ALT.x - 1.05, z: ALT.z + 1.25};        // Azariah facing him
const TW = {x: 60, z: 0};                             // the walls of Jerusalem with towers + engines (NEW)
const TX1 = TW.x - 5.5, TX2 = TW.x + 6.0, WZ = -8;
const HO = {x: 8.2, z: 1.0};                          // the several house (locations9 DOORS[1])
const CROWD: [string, number, number][] = [['c2', -2.2, -1.9], ['c3', -1.5, -1.4], ['c4', 1.5, -1.4], ['c7', 2.2, -1.9], ['c0', -2.4, -0.5], ['c1', 2.5, -0.6], ['c5', -3.1, -1.0], ['c6', 3.0, -1.1]];
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {item: 'spear', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {item: 'spear', face: 'determined', look: -0.3, ...o})});
const CROWDS = (o: Partial<CastSt> = {}) => Object.assign({}, ...CROWD.map(([k, x, z], i) => who(k, TC.x + x, z, {face: i % 3 ? 'calm' : 'grin', look: x > 0 ? -0.4 : 0.4, ...o})));
const KING = (o: Partial<CastSt> = {}) => who('king', KA.x, KA.z, {pose: 'hold', item: 'censer', face: 'smug', look: -0.5, ...o});
const PRIESTS = (o: Partial<CastSt> = {}, dz = 0) => ({
  ...who('priest', AZ.x, AZ.z + dz, {pose: 'point', face: 'determined', look: 0.5, ...o}),
  ...who('p1', AZ.x - 0.85, AZ.z + 0.55 + dz, {face: 'determined', look: 0.5, ...o, pose: o.pose === 'point' ? 'stand' : o.pose ?? 'stand'}),
  ...who('p2', AZ.x - 0.2, AZ.z + 1.25 + dz, {face: 'determined', look: 0.4, ...o, pose: o.pose === 'point' ? 'cross' : o.pose ?? 'cross'}),
  ...who('p3', AZ.x - 1.55, AZ.z + 1.35 + dz, {face: 'determined', look: 0.5, ...o, pose: o.pose === 'point' ? 'stand' : o.pose ?? 'stand'}),
});
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.0)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.6)]]]) as V3,
  look: [p.x, o.ly ?? 1.3, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number; ly?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.75, TH.z + (o.d0 ?? 3.0)]], [b, [TH.x + (o.dx ?? 0), 1.72, TH.z + (o.d1 ?? 2.5)]]]) as V3,
  look: [TH.x, o.ly ?? 1.45, TH.z] as V3, fov: 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A king walked into the temple to burn incense. (the holy place: the king walks up to the golden altar, censer out)
const HOOK = (t: number, end = false): State => {
  const a = end ? T(12, 0) : 0, b = end ? T(12, 10) : T(0, 9);
  const k = k01(t, a, b);
  return base({loc: 'holy', mood: 'holy', throne: false, coc: 6, ref: end ? undefined : '2 CHRON 26:16',
    pop: end ? undefined : {sub: 'A KING BURNS', text: 'INCENSE', k: 0.3 + t, color: '#ffd84a'},
    cam: {pos: kf(t, [[a, [HP.x + 1.1, 1.65, 4.9]], [b, [HP.x + 0.9, 1.55, 4.1]]]), look: [HP.x + 0.35, 1.2, -0.7], fov: 44, roll: end ? 0 : -2},
    cast: {...who('king', lerp(KA.x + 0.35, KA.x, k), lerp(KA.z + 1.6, KA.z, k), {pose: 'hold', item: 'censer', motion: k < 1 ? 'walk' : 'none', face: 'smug', look: -0.5})}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. He walked out a leper. (close: the white patches on his forehead)
sh(T(0, 9), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 12, pop: popAt(t, T(0, 12), 'A LEPER', '#ff6a5a'), shake: shakeAt(t, T(0, 13), 3, 0.3),
  cam: CLOSE(t, T(0, 9), T(1, 0), KA, {dx: -0.25, d0: 2.9, d1: 2.5, roll: 3}),
  cast: {...KING({pose: 'scared', item: '', face: 'shock', brow: 1, look: 0})}}));

// ===== 1. You see, Uzziah became king at sixteen. (the hall: a teenage king on the throne, the people cheer)
sh(T(1, 0), (t) => base({coc: 4, ref: '2 CHRON 26:3', pop: popAt(t, T(1, 2), 'UZZIAH', '#ffd84a', T(1, 5)) ?? popAt(t, T(1, 5), 'KING AT 16', '#ffffff'),
  cam: {pos: kf(t, [[T(1, 0), [TC.x + 0.3, 2.3, TH.z + 7.4]], [T(1, 7), [TC.x + 0.2, 2.0, TH.z + 6.0]]]), look: [TH.x, 1.3, TH.z + 0.6], fov: 46},
  cast: {...who('kingY', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'grin', look: 0}), ...GUARDS(), ...CROWDS({pose: 'cheer', face: 'laugh'})}}));
// ===== 1b. As long as he sought God, he prospered. (the temple court: the young king prays, gold light)
sh(T(1, 7), (t) => base({throne: false, coc: 5, ref: '2 CHRON 26:5', rays: 0.3 + 0.5 * k01(t, T(1, 13), T(1, 14) + 0.4),
  pop: popAt(t, T(1, 11), 'HE SOUGHT GOD', '#ffffff', T(1, 13)) ?? popAt(t, T(1, 13), 'HE PROSPERED', '#ffd84a'),
  sparkle: {at: [TC.x + 0.2, 1.6, -2.0], k: k01(t, T(1, 13), T(1, 14) + 1.0), s: 0.7},
  cam: {pos: kf(t, [[T(1, 7), [TC.x + 0.7, 1.2, 1.6]], [T(2, 0), [TC.x + 0.6, 1.35, 0.9]]]), look: [TC.x + 0.15, 1.45, -4.5], fov: 46, roll: 2},
  cast: {...who('kingY', TC.x + 0.2, -2.0, {pose: 'pray', face: 'calm', look: 0})}}));

// ===== 2. Towers. (the walls: two tall towers)
sh(T(2, 0), (t) => base({loc: 'walls', throne: false, coc: 2, ref: '2 CHRON 26:9', pop: popAt(t, T(2, 0), 'TOWERS', '#ffd84a'),
  cam: {pos: kf(t, [[T(2, 0), [TW.x + 1.5, 1.4, 11.5]], [T(2, 1), [TW.x + 1.2, 1.7, 10.4]]]), look: [TW.x + 0.3, 5.2, WZ], fov: 54, roll: -3},
  cast: {}}));
// ===== 2b. Armies. (soldiers march in ranks below the wall)
const ARMY = (t: number, a: number) => Object.assign({}, ...['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].map((k, i) => who(k, TW.x - 3.2 + (i % 3) * 1.3 + (t - a) * 0.9, -2.6 - Math.floor(i / 3) * 1.1, {item: 'spearS', motion: 'walk', face: 'determined', look: 0.6})));
sh(T(2, 1), (t) => base({loc: 'walls', throne: false, coc: 5, ref: '2 CHRON 26:13', pop: popAt(t, T(2, 1), '307,500', '#ffd84a', 99, 'ARMIES'),
  cam: {pos: kf(t, [[T(2, 1), [TW.x - 1.4, 1.5, 4.4]], [T(2, 2), [TW.x - 0.9, 1.5, 4.0]]]), look: [TW.x - 1.0, 1.4, -3.0], fov: 46},
  cast: ARMY(t, T(2, 1))}));
// ===== 2c. Machines that shot arrows (the engine on the tower fires)
sh(T(2, 2), (t) => base({loc: 'walls', throne: false, coc: 8, ref: '2 CHRON 26:15', arrow: k01(t, T(2, 5) - 0.1, T(2, 5) + 0.9),
  pop: popAt(t, T(2, 2), 'MACHINES', '#ffffff', T(2, 5)) ?? popAt(t, T(2, 5), 'ARROWS', '#ffd84a'),
  cam: {pos: kf(t, [[T(2, 2), [TX2 + 3.6, 10.6, WZ + 7.2]], [T(2, 6), [TX2 + 4.2, 10.8, WZ + 6.4]]]), look: kf(t, [[T(2, 5), [TX2 + 0.9, 8.6, WZ + 0.3] as V3], [T(2, 6), [TX2 + 3.0, 9.4, WZ + 0.8] as V3]]), fov: 46, roll: 3},
  cast: {...who('g2', TX2 - 0.7, WZ + 1.0, {y: 8.0, pose: 'point', face: 'determined', look: 0.5})}}));
// ===== 2d. and great stones. (wide from below: the stone thrower swings, stones arc over the wall)
sh(T(2, 6), (t) => base({loc: 'walls', throne: false, coc: 2, cata: k01(t, T(2, 7) - 0.15, T(2, 7) + 0.25), stones: k01(t, T(2, 7) + 0.05, T(2, 7) + 1.8),
  pop: popAt(t, T(2, 7), 'GREAT STONES', '#ffd84a'),
  cam: {pos: kf(t, [[T(2, 6), [TW.x - 3.0, 1.2, 9.0]], [T(3, 0), [TW.x - 3.4, 1.3, 8.2]]]), look: [TW.x + 2.0, 6.5, WZ], fov: 52, roll: -2},
  cast: {}}));

// ===== 3. But when he was strong, (the hall: the grown king, sceptre, guards)
sh(T(3, 0), (t) => base({coc: 4, pop: popAt(t, T(3, 4), 'STRONG', '#ffd84a'),
  cam: {pos: kf(t, [[T(3, 0), [TC.x - 0.3, 2.2, TH.z + 6.4]], [T(3, 5), [TC.x - 0.2, 1.9, TH.z + 5.2]]]), look: [TH.x, 1.45, TH.z], fov: 46},
  cast: {...who('king', TH.x, TH.z, {y: TH.y, pose: 'sitHold', item: 'sceptre', face: 'smug', look: 0}), ...GUARDS()}}));
// ===== 3b. his heart was lifted up. (low angle: chin up, arms crossed)
sh(T(3, 5), (t) => base({coc: 10, ref: '2 CHRON 26:16', pop: popAt(t, T(3, 6), 'HIS HEART', '#ffffff', T(3, 8)) ?? popAt(t, T(3, 8), 'LIFTED UP', '#ff6a5a'),
  cam: {pos: kf(t, [[T(3, 5), [TH.x + 0.3, 0.95, TH.z + 3.4]], [T(4, 0), [TH.x + 0.25, 0.85, TH.z + 2.8]]]), look: [TH.x, 1.75, TH.z], fov: 42, roll: -4},
  cast: {...who('king', TH.x, TH.z + 0.6, {y: TH.y, pose: 'cross', face: 'smug', look: 0.2})}}));

// ===== 4. He walked right into the temple, (the court: he strides toward the sanctuary)
sh(T(4, 0), (t) => {
  const k = k01(t, T(4, 0), T(4, 6));
  return base({throne: false, coc: 3, pop: popAt(t, T(4, 3), 'INTO THE TEMPLE', '#ffd84a'),
    cam: {pos: kf(t, [[T(4, 0), [TC.x + 2.0, 1.6, 5.2]], [T(4, 6), [TC.x + 1.8, 1.65, 4.0]]]), look: [TC.x + 0.8, 1.7, -6], fov: 46},
    cast: {...who('king', TC.x + 1.0, lerp(0.8, -1.2, k), {pose: 'hold', item: 'censer', motion: 'walk', face: 'smug', look: -0.2})}});
});
// ===== 4b. with a censer in his hand. (close at the altar: the censer smoking)
sh(T(4, 6), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 11, ref: '2 CHRON 26:16', pop: popAt(t, T(4, 8), 'A CENSER', '#ffd84a'),
  sparkle: {at: [KA.x - 0.55, 1.45, KA.z + 0.1], k: k01(t, T(4, 8), T(4, 8) + 0.9), s: 0.45},
  cam: CLOSE(t, T(4, 6), T(5, 0), {x: KA.x - 0.3, z: KA.z}, {dx: 0.3, d0: 3.0, d1: 2.6, ly: 1.3, roll: -2}),
  cast: {...KING()}}));

// ===== 5. Only priests could burn incense. (the court: the priests in white, arms folded)
sh(T(5, 0), (t) => base({throne: false, coc: 5, ref: '2 CHRON 26:18', pop: popAt(t, T(5, 1), 'PRIESTS ONLY', '#ffffff'),
  cam: {pos: kf(t, [[T(5, 0), [TC.x + 0.3, 1.7, 4.4]], [T(5, 5), [TC.x + 0.3, 1.65, 3.7]]]), look: [TC.x + 0.1, 1.3, -1.0], fov: 46},
  cast: {...who('priest', TC.x - 0.1, -1.0, {pose: 'cross', face: 'determined', look: 0}), ...who('p1', TC.x - 1.1, -1.5, {pose: 'cross', face: 'calm', look: 0.3}), ...who('p2', TC.x + 0.9, -1.4, {pose: 'cross', face: 'calm', look: -0.3})}}));
// ===== 5b. Eighty of them ran in after him. (the holy place: the priests hurry in behind the king)
sh(T(5, 5), (t) => {
  const k = k01(t, T(5, 5), T(6, 0));
  return base({loc: 'holy', mood: 'holy', throne: false, coc: 3, ref: '2 CHRON 26:17', pop: popAt(t, T(5, 5), '80 PRIESTS', '#ffd84a'),
    cam: {pos: kf(t, [[T(5, 5), [HP.x - 0.2, 2.8, 7.2]], [T(6, 0), [HP.x - 0.3, 2.6, 6.6]]]), look: [HP.x - 0.3, 1.0, 0.4], fov: 50},
    cast: {...KING({face: 'shock', look: -0.6}), ...PRIESTS({pose: 'stand', motion: k < 1 ? 'walk' : 'none', face: 'angry'}, lerp(1.6, 0, sstep(k))), ...who('p4', AZ.x + 0.6, AZ.z + lerp(3.0, 2.0, sstep(k)), {motion: k < 1 ? 'walk' : 'none', face: 'angry', look: 0.4})}});
});
// ===== 6. [priest] It appertaineth not unto thee, Uzziah, (close: Azariah points)
sh(T(6, 0), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 12, ref: '2 CHRON 26:18', pop: popAt(t, T(6, 2), 'NOT FOR YOU', '#ff6a5a'),
  cam: CLOSE(t, T(6, 0), T(6, 5), AZ, {dx: -0.3, d0: 2.9, d1: 2.5, roll: 3}),
  cast: {...who('priest', AZ.x, AZ.z, {pose: 'point', face: 'angry', talk: talk(t), look: 0.5})}}));
// ===== 6b. to burn incense! (two-shot: the priests against the king at the altar)
const TWO6 = (t: number) => base({loc: 'holy', mood: 'holy', throne: false, coc: 4,
  cam: {pos: kf(t, [[T(6, 5), [ALT.x + 0.0, 1.75, 5.2]], [T(7, 0), [ALT.x + 0.0, 1.7, 4.7]]]), look: [ALT.x - 0.05, 1.15, 0.0], fov: 46},
  cast: {...KING({face: 'angry', look: -0.6}), ...PRIESTS({talk: talk(t)})}});
sh(T(6, 5), TWO6);

// ===== 7. But here's the weird part. (freeze + gray + "?")
sh(T(7, 0), (t) => ({...TWO6(T(7, 0) - 0.05), freeze: T(7, 0) - 0.05, gray: 1, question: k01(t, T(7, 3), T(7, 3) + 0.6)}));
// ===== 7b. He didn't put the censer down. (close: he holds it out, chin up)
sh(T(7, 5), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 11, pop: popAt(t, T(7, 7), "DIDN'T PUT IT DOWN", '#ffffff'),
  cam: CLOSE(t, T(7, 5), T(7, 11), {x: KA.x - 0.3, z: KA.z}, {dx: -0.35, d0: 3.0, d1: 2.7, ly: 1.3, roll: 2}),
  cast: {...KING({face: 'determined', look: -0.3})}}));
// ===== 7c. He got angry. (closer: red in the face, shake)
sh(T(7, 11), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 12, shake: shakeAt(t, T(7, 13), 3, 0.6), pop: popAt(t, T(7, 13), 'ANGRY', '#ff6a5a'),
  cam: CLOSE(t, T(7, 11), T(8, 0), KA, {dx: 0.3, d0: 2.6, d1: 2.35, roll: -4}),
  cast: {...KING({pose: 'hold', item: 'censer', face: 'yell', look: -0.4})}}));

// ===== 8. And while he was angry, leprosy rose up on his forehead. (close: the patches spread)
sh(T(8, 0), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 12, ref: '2 CHRON 26:19', shake: shakeAt(t, T(8, 5), 2.5, 0.4),
  pop: popAt(t, T(8, 5), 'LEPROSY', '#ff6a5a', T(8, 9)) ?? popAt(t, T(8, 9), 'ON HIS FOREHEAD', '#ffffff'),
  cam: CLOSE(t, T(8, 0), T(8, 11), KA, {dx: 0.15, d0: 2.6, d1: 2.25, ly: 1.35}),
  cast: {...KING({face: t < T(8, 6) ? 'angry' : 'shock', pose: t < T(8, 6) ? 'hold' : 'scared', item: t < T(8, 6) ? 'censer' : '', brow: sstep(k01(t, T(8, 5) - 0.1, T(8, 10))), look: -0.2})}}));
// ===== 8b. Right beside the altar. (wide: the king beside the smoking altar, the priests recoil)
sh(T(8, 11), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 3, pop: popAt(t, T(8, 12), 'BESIDE THE ALTAR', '#ffd84a'),
  cam: {pos: kf(t, [[T(8, 11), [ALT.x - 0.3, 2.9, 5.0]], [T(9, 0), [ALT.x - 0.3, 2.7, 4.5]]]), look: [ALT.x + 0.1, 1.0, -0.4], fov: 48, roll: 2},
  cast: {...KING({pose: 'scared', item: '', face: 'shock', brow: 1, look: -0.3}), ...PRIESTS({pose: 'scared', face: 'shock'}, 0.3)}}));

// ===== 9. The priests stared. (close on the priests' faces)
sh(T(9, 0), (t) => base({loc: 'holy', mood: 'holy', throne: false, coc: 10, ref: '2 CHRON 26:20', pop: popAt(t, T(9, 2), 'THEY STARED', '#ffffff'),
  cam: CLOSE(t, T(9, 0), T(9, 3), {x: AZ.x - 0.45, z: AZ.z + 0.5}, {dx: 0.3, d0: 3.6, d1: 3.2, ly: 1.25, roll: -2}),
  cast: {...PRIESTS({pose: 'scared', face: 'shock'})}}));
// ===== 9b. Then they rushed him out. (they hurry him toward the doorway, toward camera)
sh(T(9, 3), (t) => {
  const k = k01(t, T(9, 3), T(9, 8));
  const z = lerp(KA.z, KA.z + 2.6, k);
  return base({loc: 'holy', mood: 'holy', throne: false, coc: 4, pop: popAt(t, T(9, 5), 'OUT!', '#ff6a5a'),
    cam: {pos: [ALT.x + 0.5, 1.7, z + 4.2], look: [ALT.x + 0.2, 1.2, z - 0.4], fov: 46},
    cast: {...who('king', KA.x - 0.2, z, {motion: 'walk', face: 'scared', brow: 1, look: 0}),
      ...who('priest', KA.x - 1.25, z - 0.7, {pose: 'point', motion: 'walk', face: 'angry', look: 0.5}), ...who('p1', KA.x + 0.9, z - 0.9, {pose: 'point', motion: 'walk', face: 'angry', look: -0.4})}});
});
// ===== 9c. But he was already hurrying out himself. (the court: the king hurries out alone)
sh(T(9, 8), (t) => {
  const k = k01(t, T(9, 8), T(10, 0));
  const z = lerp(-3.4, 0.6, k);
  return base({throne: false, coc: 6, pop: popAt(t, T(9, 14), 'HIMSELF', '#ffd84a'),
    cam: {pos: [TC.x + 0.5, 1.6, z + 3.9], look: [TC.x + 0.3, 1.3, z], fov: 44, roll: 2},
    cast: {...who('king', TC.x + 0.3, z, {motion: 'stomp', face: 'scared', brow: 1, look: 0})}});
});

// ===== 10. He lived alone in a separate house, (dusk street: a lone door)
sh(T(10, 0), (t) => base({loc: 'street', mood: 'dusk', throne: false, coc: 5, ref: '2 CHRON 26:21', pop: popAt(t, T(10, 2), 'ALONE', '#ffffff'),
  cam: {pos: kf(t, [[T(10, 0), [HO.x + 0.6, 1.6, HO.z + 6.6]], [T(10, 7), [HO.x + 0.4, 1.55, HO.z + 5.0]]]), look: [HO.x, 1.5, HO.z - 0.8], fov: 46},
  cast: {...who('kingP', HO.x, HO.z, {face: 'sad', look: 0})}}));
// ===== 10b. cut off from the house of the Lord, (the temple court, far: the king at the edge, outside)
sh(T(10, 7), (t) => base({throne: false, coc: 2, gray: 0.25, pop: popAt(t, T(10, 7), 'CUT OFF', '#ff6a5a'),
  cam: {pos: kf(t, [[T(10, 7), [TC.x + 3.0, 1.6, 10.2]], [T(10, 15), [TC.x + 2.9, 1.6, 9.4]]]), look: [TC.x + 1.6, 1.8, 0], fov: 46},
  cast: {...who('kingP', TC.x + 2.3, 5.6, {face: 'sad', look: -0.4})}}));
// ===== 10c. until he died. (close: sitting by his door, gray)
sh(T(10, 15), (t) => base({loc: 'street', mood: 'dusk', throne: false, coc: 11, gray: 0.5,
  cam: CLOSE(t, T(10, 15), T(11, 0), {x: HO.x, z: HO.z}, {dx: 0.3, d0: 3.0, d1: 2.6, y: 1.15, ly: 0.95}),
  cast: {...who('kingP', HO.x, HO.z, {pose: 'sit', face: 'sad', look: 0.2})}}));

// ===== 11. The year he died, the prophet Isaiah (the court: Isaiah walks in)
sh(T(11, 0), (t) => {
  const k = k01(t, T(11, 0), T(11, 7));
  return base({throne: false, coc: 4, ref: 'ISAIAH 6:1', rays: 0.25, pop: popAt(t, T(11, 6), 'ISAIAH', '#ffd84a', 99, 'THE PROPHET'),
    cam: {pos: kf(t, [[T(11, 0), [TC.x + 0.6, 1.6, 4.6]], [T(11, 7), [TC.x + 0.5, 1.55, 3.6]]]), look: [TC.x + 0.2, 1.4, -1.5], fov: 44},
    cast: {...who('isaiah', TC.x + 0.2, lerp(0.6, -1.0, k), {motion: k < 1 ? 'walk' : 'none', face: 'calm', look: 0})}});
});
// ===== 11b. saw the Lord on a throne. (low: Isaiah kneels, gold light pours from the sanctuary; no figure)
sh(T(11, 7), (t) => base({throne: false, coc: 1, rays: 0.8 + 0.2 * k01(t, T(11, 9), T(11, 12)), pop: popAt(t, T(11, 9), 'THE LORD ON A THRONE', '#ffd84a'),
  sparkle: {at: [TC.x + 0.2, 4.0, -9], k: k01(t, T(11, 9), T(11, 13)), s: 1.4},
  cam: {pos: kf(t, [[T(11, 7), [TC.x + 2.0, 1.0, 3.6]], [T(11, 13), [TC.x + 1.9, 1.05, 3.0]]]), look: [TC.x + 0.6, 2.4, -10], fov: 50, roll: 2},
  cast: {...who('isaiah', TC.x + 1.3, -0.4, {pose: 'kneel', face: 'shock', look: -0.3})}}));
// ===== 11c. High and lifted up. (tilt up the sanctuary into the light)
sh(T(11, 13), (t) => base({throne: false, coc: 1, rays: 1, pop: popAt(t, T(11, 13), 'HIGH AND LIFTED UP', '#ffd84a'),
  sparkle: {at: [TC.x, 7.0, -18], k: k01(t, T(11, 13), T(12, 0) + 0.2), s: 2.2},
  cam: {pos: kf(t, [[T(11, 13), [TC.x + 2.2, 1.3, 1.0]], [T(12, 0), [TC.x + 2.1, 1.1, 0.0]]]), look: kf(t, [[T(11, 13), [TC.x + 0.4, 4.0, -16] as V3], [T(12, 0), [TC.x + 0.4, 9.0, -18] as V3]]), fov: 52},
  cast: {}}));

// ===== 12. A king walked into the temple like he owned it. (callback: the hook framing)
sh(T(12, 0), (t) => HOOK(t, true));
// ===== 12b. And he never walked back in. (the empty holy place: his censer on the floor, smoke still rising; pull back)
sh(T(12, 10), (t) => {
  const k = sstep(k01(t, T(12, 10), END));
  return base({loc: 'holy', mood: 'holy', throne: false, floorCenser: true, coc: lerp(8, 2, k),
    cam: {pos: lerp3([KA.x - 0.1, 1.0, KA.z + 2.2], [HP.x + 0.4, 2.3, 5.6], k), look: lerp3([KA.x - 0.2, 0.4, KA.z + 0.4], [HP.x + 0.1, 1.3, -1.0], k), fov: lerp(42, 48, k)},
    cast: {}});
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
    drawChar(this.ctx, s.brow !== undefined ? {...this.costume, brow: s.brow} : this.costume, POSES2[s.pose ?? 'stand'] ?? POSES2.stand, s.face ?? 'neutral', t, s.seed ?? 1, s.motion ?? 'none', s.look ?? 0, s.item ?? '', s.talk ?? 0, '');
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
// ---------------- NEW: the walls of Jerusalem with towers and engines (2 Chronicles 26:9, 15), street-local at TW ----------------
function stoneTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!;
  let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  g.fillStyle = '#d9c39a'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 5; i++) {
    const x = i * 128 + (row % 2) * 64, y = row * 64; const v = 0.86 + r() * 0.22;
    g.fillStyle = `rgb(${Math.round(222 * v)},${Math.round(196 * v)},${Math.round(150 * v)})`; g.fillRect(x + 3, y + 3, 122, 58);
  }
  g.strokeStyle = '#5a4030'; g.lineWidth = 4;
  for (let row = 0; row <= 8; row++) { g.beginPath(); g.moveTo(0, row * 64); g.lineTo(512, row * 64); g.stroke(); }
  for (let row = 0; row < 8; row++) for (let i = 0; i < 5; i++) { const x = i * 128 + (row % 2) * 64; g.beginPath(); g.moveTo(x, row * 64); g.lineTo(x, row * 64 + 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function buildWalls() {
  const G = new THREE.Group();
  const st = stoneTex();
  const mat = (rx: number, ry: number) => { const t = st.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({map: t}); };
  const wood = new THREE.MeshLambertMaterial({color: '#8a5a2e'}), dark = new THREE.MeshLambertMaterial({color: '#5a3818'}), rope = new THREE.MeshLambertMaterial({color: '#e0cf9a'});
  const steel = new THREE.MeshLambertMaterial({color: '#dfe6ee', emissive: new THREE.Color('#1a2028')});
  // the wall + crenellations
  box(G, 34, 4.6, 1.6, mat(8, 1.2), TW.x, 2.3, WZ);
  for (let x = -16.6; x <= 16.6; x += 1.3) box(G, 0.7, 0.65, 1.6, mat(0.2, 0.15), TW.x + x, 4.92, WZ);
  // two towers with crenellated tops
  for (const tx of [TX1, TX2]) {
    box(G, 3.6, 8, 3.6, mat(1, 2), tx, 4, WZ);
    for (let i = 0; i < 4; i++) { const d = -1.45 + i * 0.97; box(G, 0.6, 0.7, 0.6, mat(0.2, 0.15), tx + d, 8.35, WZ + 1.5); box(G, 0.6, 0.7, 0.6, mat(0.2, 0.15), tx + d, 8.35, WZ - 1.5); box(G, 0.6, 0.7, 0.6, mat(0.2, 0.15), tx - 1.5, 8.35, WZ + d); }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.0), new THREE.MeshBasicMaterial({color: '#2a1a14'})); win.position.set(tx, 5.8, WZ + 1.81); G.add(win);
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6), new THREE.MeshLambertMaterial({map: bannerTex(), side: THREE.DoubleSide})); bn.position.set(tx, 3.6, WZ + 1.82); G.add(bn);
  }
  // a gate between the towers
  box(G, 2.4, 3.0, 0.2, dark, TW.x + 0.3, 1.5, WZ + 0.82);
  for (let i = 0; i < 4; i++) box(G, 0.08, 3.0, 0.24, new THREE.MeshLambertMaterial({color: '#3a2410'}), TW.x - 0.6 + i * 0.6, 1.5, WZ + 0.85);
  // the arrow engine on the right tower (stock along x, bow across z)
  const B = new THREE.Group(); B.position.set(TX2, 8.0, WZ + 0.3);
  box(B, 0.7, 0.5, 0.7, wood, 0, 0.25, 0); box(B, 2.0, 0.16, 0.22, wood, 0.4, 0.62, 0);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 20, Math.PI), wood); bow.rotation.set(Math.PI / 2, 0, Math.PI / 2); bow.position.set(1.15, 0.68, 0); B.add(bow);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 4), rope); str.rotation.x = Math.PI / 2; str.position.set(0.4, 0.7, 0); B.add(str);
  const ar = new THREE.Group(); const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), wood); sh2.rotation.z = Math.PI / 2; ar.add(sh2);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), steel); hd.rotation.z = -Math.PI / 2; hd.position.x = 0.8; ar.add(hd);
  ar.position.set(0.75, 0.74, 0); B.add(ar);
  G.add(B);
  // the stone thrower on the wall: frame, axle, a swinging arm with a cup
  const C = new THREE.Group(); C.position.set(TW.x - 1.2, 4.6, WZ);
  for (const dz of [-0.45, 0.45]) { box(C, 1.6, 0.18, 0.18, wood, 0, 0.09, dz); const up = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), wood); up.position.set(0, 0.8, dz); C.add(up); }
  box(C, 0.14, 0.14, 1.0, dark, 0, 1.45, 0);
  const arm = new THREE.Group(); arm.position.set(0, 1.45, 0); C.add(arm);
  box(arm, 2.6, 0.14, 0.14, wood, 0.5, 0, 0);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), dark); cup.position.set(1.8, 0.08, 0); cup.rotation.x = Math.PI; arm.add(cup);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat(0.2, 0.2)); cw.position.set(-0.75, -0.3, 0); arm.add(cw);
  G.add(C);
  const rock = new THREE.MeshLambertMaterial({color: '#9a8a76'});
  const stones: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 - i * 0.1, 0), rock); G.add(s); stones.push(s); }
  // flying arrows (2)
  const flying: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) { const f = ar.clone(); G.add(f); flying.push(f); }
  // a few houses peeking over the wall + a dirt road
  const hm = new THREE.MeshLambertMaterial({color: '#e8d6b0'}), roof = new THREE.MeshLambertMaterial({color: '#c08a5a'});
  for (const [x, z, w, h] of [[-12, -13, 4, 6.5], [-7, -15, 3.5, 7.5], [2.5, -14, 4.2, 8.2], [10, -13.5, 3.6, 6.8], [14.5, -15, 4, 7.4]]) { box(G, w, h, 3.5, hm, TW.x + x, h / 2, z); box(G, w + 0.3, 0.25, 3.8, roof, TW.x + x, h + 0.12, z); }
  const road = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 26), new THREE.MeshLambertMaterial({color: '#c8a070'})); road.rotation.x = -Math.PI / 2; road.position.set(TW.x + 0.3, 0.01, WZ + 13.8); road.receiveShadow = true; G.add(road);
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  G.userData = {arm, stones, flying, ar, cup};
  return G;
}
function animateWalls(G: THREE.Group, st: State) {
  const ud = G.userData as {arm: THREE.Group; stones: THREE.Mesh[]; flying: THREE.Group[]; ar: THREE.Group; cup: THREE.Mesh};
  // stone thrower: arm cocked (cup low on the right) -> swings over to the left
  const c = st.cata ?? 0;
  ud.arm.rotation.z = lerp(2.4, -0.4, sstep(c));
  ud.stones.forEach((s, i) => {
    const k = st.stones;
    s.visible = k !== undefined && k > 0.001 && k < 0.999 - i * 0.1;
    if (!s.visible || k === undefined) return;
    const kk = Math.max(0, k - i * 0.12) / (1 - i * 0.12);
    s.position.set(TW.x - 2.6 + kk * (13 + i * 3), 6.8 + kk * 11 - kk * kk * 7 + i * 0.7, WZ - 1 - kk * (5 + i * 2));
    s.rotation.set(kk * 6, kk * 4, 0);
  });
  // arrow engine: the loaded arrow leaves, two arrows fly out over the plain
  const a = st.arrow;
  ud.ar.visible = !(a !== undefined && a > 0.02);
  ud.flying.forEach((f, i) => {
    f.visible = a !== undefined && a > 0.02 + i * 0.25 && a < 0.999;
    if (!f.visible || a === undefined) return;
    const kk = (a - i * 0.25) / (1 - i * 0.25);
    f.position.set(TX2 + 1.1 + kk * 26, 8.74 + kk * 6 - kk * kk * 3, WZ + 0.3 + kk * 2 + i * 0.4);
    f.rotation.set(0, -0.08, 0.22 - kk * 0.4);
  });
}
// the censer left on the floor of the holy place (ending)
function buildFloorCenser() {
  const G = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#4a2e00')});
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.1, 18), gold); pan.position.set(0, 0.06, 0); G.add(pan);
  const coal = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({color: new THREE.Color(0.55, 0.22, 0.1)})); coal.rotation.x = -Math.PI / 2; coal.position.y = 0.112; coal.layers.set(NOINK); G.add(coal);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 8), gold); h.rotation.z = Math.PI / 2 - 0.08; h.rotation.y = 0.5; h.position.set(0.48, 0.05, 0.25); G.add(h);
  G.rotation.y = 0.3;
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
  thr!: THREE.Group; holy!: THREE.Group; walls!: THREE.Group; fc!: THREE.Group;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches, cushions and rugs in the middle of the court
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const thr = buildThrone(); thr.position.set(TC.x, 0, TC.z); this.street.add(thr); this.thr = thr;
    this.holy = buildHoly(glowTex()); this.holy.position.set(HP.x, 0, HP.z); this.street.add(this.holy);
    this.walls = buildWalls(); this.street.add(this.walls);
    this.fc = buildFloorCenser(); this.fc.position.set(KA.x - 0.15, 0, KA.z + 0.45); this.street.add(this.fc);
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
    animateHoly(this.holy, t);
    animateWalls(this.walls, st);
    this.fc.visible = !!st.floorCenser;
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
    if (st.mood === 'holy') {
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(ALT.x, 1.4, ALT.z)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.4, 0.22, 0.06); TONE.uWarmR.value = 5;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = 1;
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
    this.thr.visible = st.throne !== false;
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
  day: {lit: [1.6, 1.48, 1.3], shd: [0.6, 0.6, 0.92], tint: [1.0, 0.97, 0.95], zen: [0.12, 0.36, 0.9], hor: [0.62, 0.8, 1.0], fog: '#bcd6f0', fogNear: 80, fogFar: 420,
    cloud: [1, 1, 1], cloudAmt: 0.9, sunCol: [1, 0.9, 0.7], sunAmt: 1, sunDir: [-0.4, 0.6, 0.7], sunPos: [-9, 16, 12], sat: 1.15},
  dusk: {lit: [1.65, 1.2, 0.9], shd: [0.55, 0.45, 0.8], tint: [1.04, 0.92, 0.86], side: [1.0, 0.8, 0.85], zen: [0.22, 0.25, 0.62], hor: [1.0, 0.62, 0.42], fog: '#e6a68a', fogNear: 60, fogFar: 320,
    cloud: [1.0, 0.7, 0.62], cloudAmt: 0.8, sunCol: [1, 0.6, 0.3], sunAmt: 1.4, sunDir: [0.6, 0.12, -0.6], sunPos: [14, 6, -10], sat: 1.2},
  // the holy place: warm gold, lamp-lit, soft violet shadows
  holy: {lit: [1.55, 1.34, 1.08], shd: [0.55, 0.45, 0.68], tint: [1.02, 0.96, 0.9], side: [1.0, 0.88, 0.82], zen: [0.12, 0.3, 0.8], hor: [0.95, 0.8, 0.6], fog: '#d8b88a', fogNear: 30, fogFar: 220,
    cloudAmt: 0.4, sunCol: [1, 0.85, 0.6], sunAmt: 0.6, sunPos: [-4, 16, 7], sat: 1.15},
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
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const UzziahEp: React.FC = () => {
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
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
