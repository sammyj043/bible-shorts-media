// Episode 78-statue (STB 10 AM): Nebuchadnezzar's dream of the great image (Daniel 2), ~54 s, Formula v3.
// Engine = Joash.tsx (Josiah/Esther engine). Sets: locations14 court + throne = Nebuchadnezzar's hall; locations9 room at night + bed =
// the king's bedchamber; locations9 street at night = Daniel's house (DOORS[1]); NEW dream plain at x 600 with a 10 m image of
// gold / silver / brass / iron / iron+clay (buildStatue, st.crumble breaks it from the feet up), the stone cut out without hands
// (st.stone flight), the stone growing into a mountain (st.mount), chaff dust sprites, `dream` look + lavender overlay.
// Engine from Grass.tsx (Esther/Daniel/Solomon engine). Sets: locations14 temple court at x -150: with the throne = Josiah's hall,
// without it (+ NEW repair props: scaffold, timber, cut stone, rubble; NEW gold idols on pedestals that topple; NEW stone platform by
// a pillar) = the house of the LORD; locations9 street = Huldah's door; locations9 room at night + feast table = the Passover.
// NEW toon2: `torn` costume flag (robe ripped down the front), items hammer / plank / stone / idol. NEW Book overlay card.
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
import timing from '../../public/episodes/78-statue/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/78-statue/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const ST_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = ST_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  king: {body: '#b8262f', body2: '#f3e3c3', long: 1.5, cape: '#5a2a8a', sash: '#e8b03a', hair: '#2a1a12', beard: '#2a1a12', mustache: '#2a1a12', crown: '#f2c23a'},
  dan: {body: '#2f8f8a', body2: '#f1e2c0', long: 1.3, sash: '#e8b03a', hair: '#2a1a12', scale: 0.92},
  f1: {body: '#e0a43a', body2: '#f1e2c0', long: 1.3, belt: '#5a4028', hair: '#3b2a20', scale: 0.92},
  f2: {body: '#4a6fa5', body2: '#f1e2c0', long: 1.3, belt: '#5a4028', hair: '#2a1a12', scale: 0.92},
  f3: {body: '#c0566a', body2: '#f1e2c0', long: 1.3, belt: '#5a4028', hair: '#5a3b26', scale: 0.92},
  w1: {body: '#3a2a6a', body2: '#e8d4a8', long: 1.55, stripes: true, cap: '#e8b03a', beard: '#d8d4cc', old: true, sash: '#e8b03a'},
  w2: {body: '#1f6a5a', body2: '#e8d4a8', long: 1.55, cap: '#3a2a6a', beard: '#2c1a17', sash: '#d8c8a8'},
  w3: {body: '#8a3a6a', body2: '#e8d4a8', long: 1.55, wrap: '#f0e2c0', goatee: '#3b2a20', sash: '#e8b03a'},
  w4: {body: '#2f4f8a', body2: '#e8d4a8', long: 1.55, stripes: true, cap: '#b8262f', beard: '#5a3b26', old: true},
  ar: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a040', plume: '#b8262f', beard: '#2c1a17'},
  g0: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#2f5f8a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#2f6fd0', goatee: '#2c1a17'},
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
  throne?: boolean;
  dream?: number;            // lavender dream overlay
  stone?: number;            // 0..1 flight of the stone to the feet
  crumble?: number;          // 0..1 the statue breaks and blows away
  mount?: number;            // 0..1 the stone grows into a mountain
  glow?: number;             // statue shine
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
const TC = {x: -150, z: 0};
const RM = {x: 150, z: 0};
const TH = {x: TC.x, z: -4.2, y: 0.45};              // the throne
const GD = [{x: TC.x - 1.9, z: -2.6}, {x: TC.x + 1.9, z: -2.6}];
const WISE: [string, number, number][] = [['w1', -1.35, 0.6], ['w2', -0.45, 0.85], ['w3', 0.45, 0.85], ['w4', 1.35, 0.6]];
const BED = {x: 1.3, z: -2.2};                        // room-local
const DH = {x: 8.2, z: 1.6};                          // Daniel's house door (street, facing +z)
const DR = {x: 600, z: 0};                            // the dream plain (street-local)
const SZ = DR.z - 6;                                  // statue spot
const SH_H = 10.2;                                    // statue height
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const KING = (o: Partial<CastSt> = {}) => who('king', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'smug', look: 0, ...o});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {item: 'spear', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {item: 'spear', face: 'determined', look: -0.3, ...o})});
const WISEMEN = (o: Partial<CastSt> = {}, per: Record<string, Partial<CastSt>> = {}) => Object.assign({}, ...WISE.map(([k, x, z], i) => who(k, TC.x + x, z, {face: 'worried', look: -0.15 + i * 0.1, ...o, ...(per[k] ?? {})})));
const FRIENDS = (o: Partial<CastSt> = {}) => ({
  ...who('dan', DH.x - 0.15, DH.z, {pose: 'pray', face: 'calm', look: 0, ...o}),
  ...who('f1', DH.x - 1.05, DH.z + 0.25, {pose: 'pray', face: 'calm', look: 0.2, ...o}),
  ...who('f2', DH.x + 0.75, DH.z + 0.25, {pose: 'pray', face: 'calm', look: -0.2, ...o}),
  ...who('f3', DH.x + 1.6, DH.z + 0.5, {pose: 'pray', face: 'calm', look: -0.3, ...o}),
});
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number; ly?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.75, TH.z + (o.d0 ?? 3.0)]], [b, [TH.x + (o.dx ?? 0), 1.72, TH.z + (o.d1 ?? 2.5)]]]) as V3,
  look: [TH.x, o.ly ?? 1.45, TH.z] as V3, fov: 40, roll: o.roll});
// the dream plain: statue framing helpers (look height h on the statue)
const DCAM = (t: number, a: number, b: number, h: number, d0: number, d1: number, o: {dx?: number; y?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [DR.x + (o.dx ?? 0), o.y ?? h, SZ + d0]], [b, [DR.x + (o.dx ?? 0) * 0.8, o.y ?? h, SZ + d1]]]) as V3,
  look: [DR.x, h, SZ] as V3, fov: o.fov ?? 42, roll: o.roll});
const DREAM = (o: Partial<State>): State => base({loc: 'dream', mood: 'dream', dream: 1, throne: false, glow: 1, ...o});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A king told his wise men: tell me my dream. (king points down at the 4 wise men)
const HOOK = (t: number, end = false): State => {
  const a = end ? T(12, 0) : 0, b = end ? T(12, 11) : T(0, 10);
  return base({coc: 3, ref: end ? undefined : 'DANIEL 2:5',
    pop: end ? undefined : {sub: 'A KING TO HIS WISE MEN:', text: 'TELL ME MY DREAM', k: 0.3 + t, color: '#ffd84a'},
    cam: {pos: kf(t, [[a, [TC.x + 0.5, 2.4, 6.6]], [b, [TC.x + 0.4, 2.2, 5.6]]]), look: [TC.x + 0.1, 1.2, -1.6], fov: 50, roll: end ? 0 : -2},
    cast: {...KING({pose: 'point', face: 'angry', look: 0.1}), ...WISEMEN({}, {w2: {face: 'scared'}, w3: {face: 'shock'}}), ...GUARDS()}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. Or die. (the guards lower their spears; close on the scared wise men)
sh(T(0, 10), (t) => base({coc: 10, shake: shakeAt(t, T(0, 11), 3, 0.7), pop: popAt(t, T(0, 10), 'OR DIE', '#ff6a5a'),
  cam: CLOSE(t, T(0, 10), T(1, 0), {x: TC.x, z: 0.8}, {d0: 3.6, d1: 3.1, y: 1.4, ly: 1.15, roll: 3}),
  cast: {...WISEMEN({pose: 'scared', face: 'scared', look: 0.3})}}));

// ===== 1. You see, King Nebuchadnezzar (the king's bedroom at night, tossing in bed)
sh(T(1, 0), (t) => base({loc: 'room', mood: 'night', coc: 5, ref: 'DANIEL 2:1', pop: popAt(t, T(1, 2), 'NEBUCHADNEZZAR', '#ffd84a', 99, 'KING OF BABYLON'),
  cam: {pos: kf(t, [[T(1, 0), [RM.x + 1.6, 2.4, RM.z + 1.6]], [T(1, 6), [RM.x + 1.5, 2.2, RM.z + 1.0]]]), look: [RM.x + 0.9, 0.8, RM.z + BED.z], fov: 46},
  cast: {...who('king', RM.x + BED.x + 0.85, BED.z, {y: 0.92, lie: true, face: 'sleep', look: 0})}}));
// ===== 1b. had a dream so troubling, (close: tossing, worried in his sleep, dream sparkle)
sh(T(1, 6), (t) => base({loc: 'room', mood: 'night', coc: 11, pop: popAt(t, T(1, 6), 'A DREAM', '#c8a8ff'),
  sparkle: {at: [RM.x + BED.x - 0.7, 1.4, BED.z], k: k01(t, T(1, 6), T(1, 9)), s: 0.6}, shake: 0.15,
  cam: {pos: kf(t, [[T(1, 6), [RM.x + 1.3, 1.75, RM.z + 0.5]], [T(1, 9), [RM.x + 1.25, 1.6, RM.z + 0.1]]]), look: [RM.x + 1.2, 1.0, BED.z], fov: 42, roll: -4},
  cast: {...who('king', RM.x + BED.x + 0.85, BED.z, {y: 0.92, lie: true, face: 'worried', motion: 'shiver', look: 0})}}));
// ===== 1c. he couldn't sleep. (he sits up on the bed, wide awake)
sh(T(1, 9), (t) => base({loc: 'room', mood: 'night', coc: 9, pop: popAt(t, T(1, 10), 'NO SLEEP', '#ffffff'), shake: shakeAt(t, T(1, 10), 3, 0.4),
  cam: CLOSE(t, T(1, 9), T(2, 0), {x: RM.x + BED.x - 0.3, z: BED.z}, {d0: 3.4, d1: 3.0, y: 1.3, ly: 1.05, roll: 3}),
  cast: {...who('king', RM.x + BED.x - 0.3, BED.z + 0.25, {y: 0.08, pose: 'sit', face: 'shock', look: 0})}}));

// ===== 2. He called in his magicians. (the wise men walk into the hall in a line)
sh(T(2, 0), (t) => {
  const k = k01(t, T(2, 0), T(2, 5));
  return base({coc: 3, ref: 'DANIEL 2:2', pop: popAt(t, T(2, 4), 'MAGICIANS', '#c8a8ff', 99, 'ASTROLOGERS + SORCERERS'),
    cam: {pos: kf(t, [[T(2, 0), [TC.x + 1.6, 2.3, 7.4]], [T(2, 5), [TC.x + 0.8, 2.1, 6.2]]]), look: [TC.x + 0.2, 1.3, -1.0], fov: 50},
    cast: {...KING({face: 'worried', pose: 'sitHold'}), ...GUARDS(), ...WISEMEN({motion: k < 1 ? 'walk' : 'none', face: 'calm'}, {}),
      ...Object.assign({}, ...WISE.map(([kk, x, z]) => who(kk, TC.x + x + (1 - k) * 4.0, z + (1 - k) * 1.2, {motion: k < 1 ? 'walk' : 'none', face: 'calm', look: -0.4})))}});
});
// ===== 2b. But kept the dream a secret. (close: the king's finger on his lips)
sh(T(2, 5), (t) => base({coc: 11, pop: popAt(t, T(2, 9), 'SECRET', '#ffffff'),
  cam: KCLOSE(t, T(2, 5), T(3, 0), {dx: 0.3, d0: 3.1, d1: 2.7, roll: -2}),
  cast: {...KING({pose: 'hush', face: 'smug', look: 0.2})}}));

// ===== 3. [wise] O king, tell thy servants the dream! (the old wise man pleads)
sh(T(3, 0), (t) => base({coc: 10, ref: 'DANIEL 2:4',
  cam: CLOSE(t, T(3, 0), T(4, 0), {x: TC.x - 1.35, z: 0.6}, {dx: 0.5, d0: 2.9, d1: 2.5, y: 1.5, ly: 1.3, roll: 2}),
  cast: {...who('w1', TC.x - 1.35, 0.6, {pose: 'plead', face: 'worried', talk: talk(t), look: -0.5}), ...who('w2', TC.x - 0.45, 0.85, {face: 'worried', look: -0.5})}}));

// ===== 4. The king said no. (close: fist, angry)
sh(T(4, 0), (t) => base({coc: 11, shake: shakeAt(t, T(4, 3), 3, 0.6), pop: popAt(t, T(4, 3), 'NO.', '#ff6a5a'),
  cam: KCLOSE(t, T(4, 0), T(4, 4), {dx: -0.25, d0: 3.0, d1: 2.6, roll: 3}),
  cast: {...KING({pose: 'fists', face: 'angry', look: 0.1})}}));
// ===== 4b. Anyone can fake a meaning. (the wise men exchange glances; shrug)
sh(T(4, 4), (t) => base({coc: 8, pop: popAt(t, T(4, 6), 'FAKE A MEANING', '#ffffff'),
  cam: CLOSE(t, T(4, 4), T(4, 9), {x: TC.x, z: 0.8}, {dx: -0.3, d0: 3.8, d1: 3.4, y: 1.5, ly: 1.2}),
  cast: {...WISEMEN({face: 'smug'}, {w1: {pose: 'shrug', look: 0.5}, w2: {look: -0.6, face: 'giggle'}, w3: {look: 0.6, face: 'smug'}, w4: {pose: 'shrug', look: -0.5}})}}));
// ===== 4c. Tell me what I saw. (the king leans forward, pointing)
sh(T(4, 9), (t) => base({coc: 6, ref: 'DANIEL 2:9', pop: popAt(t, T(4, 11), 'WHAT I SAW', '#ffd84a'),
  cam: {pos: kf(t, [[T(4, 9), [TC.x - 1.3, 1.6, 2.8]], [T(5, 0), [TC.x - 1.1, 1.6, 2.2]]]), look: [TC.x - 0.1, 1.45, TH.z + 0.3], fov: 44, roll: -2},
  cast: {...who('king', TH.x, TH.z + 0.6, {y: TH.y, pose: 'point', face: 'angry', look: 0.2})}}));

// ===== 5. [wise2] There is not a man upon the earth that can do this! (the second wise man throws up his hands)
sh(T(5, 0), (t) => base({coc: 10, ref: 'DANIEL 2:10', pop: popAt(t, T(5, 4), 'NOT ONE MAN', '#ffffff', T(5, 12)),
  cam: CLOSE(t, T(5, 0), T(5, 12), {x: TC.x + 0.45, z: 0.85}, {dx: -0.4, d0: 2.9, d1: 2.5, y: 1.5, ly: 1.3, roll: -2}),
  cast: {...who('w3', TC.x + 0.45, 0.85, {pose: 'shrug', face: 'yell', talk: talk(t), look: -0.4}), ...who('w4', TC.x + 1.35, 0.6, {face: 'worried', look: -0.5})}}));
// ===== 5b. Only the gods! (points up; a soft gold shaft)
sh(T(5, 12), (t) => base({coc: 9, rays: 0.5, ref: 'DANIEL 2:11', pop: popAt(t, T(5, 12), 'ONLY THE GODS', '#ffd84a'),
  cam: CLOSE(t, T(5, 12), T(6, 0), {x: TC.x + 0.45, z: 0.85}, {dx: 0.3, d0: 2.8, d1: 2.4, y: 1.3, ly: 1.4, roll: 3}),
  cast: {...who('w3', TC.x + 0.45, 0.85, {pose: 'pointUp', face: 'shock', talk: talk(t), look: 0})}}));

// ===== 6. So the king ordered all his wise men put to death. (he stands and points; the guards step forward)
sh(T(6, 0), (t) => {
  const k = k01(t, T(6, 4), T(6, 11));
  return base({coc: 4, ref: 'DANIEL 2:12', shake: shakeAt(t, T(6, 3), 3, 0.5), pop: popAt(t, T(6, 3), 'THE DECREE', '#ff6a5a'),
    cam: {pos: kf(t, [[T(6, 0), [TC.x + 0.3, 1.2, 5.6]], [T(6, 11), [TC.x + 0.2, 1.3, 4.6]]]), look: [TC.x, 1.9, -2.2], fov: 52, roll: 2},
    cast: {...who('king', TH.x, TH.z + 0.7, {y: TH.y, pose: 'point', face: 'yell', look: 0}),
      ...who('g0', GD[0].x + k * 0.6, GD[0].z + k * 2.2, {item: 'spear', motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'determined', look: 0.3}),
      ...who('g1', GD[1].x - k * 0.6, GD[1].z + k * 2.2, {item: 'spear', motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'determined', look: -0.3}),
      ...WISEMEN({pose: 'cower', face: 'scared'})}});
});
// ===== 6b. Even a young captive, Daniel. (night street: the captain of the guard arrives at Daniel's door)
sh(T(6, 11), (t) => {
  const k = k01(t, T(6, 11), T(7, 0));
  return base({loc: 'street', mood: 'night', throne: false, coc: 7, ref: 'DANIEL 2:13', pop: popAt(t, T(6, 15), 'DANIEL', '#ffd84a', 99, 'A YOUNG CAPTIVE'),
    cam: {pos: kf(t, [[T(6, 11), [DH.x + 0.6, 1.6, DH.z + 6.6]], [T(7, 0), [DH.x + 0.55, 1.55, DH.z + 5.8]]]), look: [DH.x + 0.5, 1.15, DH.z], fov: 44},
    cast: {...who('dan', DH.x - 0.2, DH.z, {face: 'worried', look: 0.4}), ...who('ar', DH.x + 1.9 - k * 0.75, DH.z + 0.3, {item: 'spear', motion: k < 1 ? 'walk' : 'none', face: 'determined', look: -0.5})}});
});

// ===== 7. But here's the weird part. (freeze + gray + "?")
const DANCL = (t: number, a: number, b: number) => base({loc: 'street', mood: 'night', throne: false, coc: 11,
  cam: CLOSE(t, a, b, {x: DH.x - 0.2, z: DH.z}, {dx: 0.3, d0: 2.6, d1: 2.3, y: 1.4, ly: 1.15, roll: -2}),
  cast: {...who('dan', DH.x - 0.2, DH.z, {face: 'determined', look: 0.3})}});
sh(T(7, 0), (t) => ({...DANCL(T(7, 0), T(7, 0), T(7, 5)), freeze: T(7, 0) - 0.05, gray: 1, question: k01(t, T(7, 3), T(7, 3) + 0.6)}));
// ===== 7b. Daniel didn't run. (close: Daniel steady)
sh(T(7, 5), (t) => ({...DANCL(t, T(7, 5), T(7, 8)), pop: popAt(t, T(7, 6), "HE DIDN'T RUN", '#ffffff')}));
// ===== 7c. He went to the king, and asked for time. (the hall: Daniel before the throne, pleading)
sh(T(7, 8), (t) => {
  const k = k01(t, T(7, 8), T(7, 12));
  return base({coc: 4, ref: 'DANIEL 2:16', pop: popAt(t, T(7, 14), 'MORE TIME', '#ffd84a'),
    cam: {pos: kf(t, [[T(7, 8), [TC.x + 1.4, 1.9, 2.4]], [T(8, 0), [TC.x + 1.0, 1.8, 1.6]]]), look: [TC.x - 0.1, 1.2, -2.6], fov: 46},
    cast: {...KING({face: 'smug', pose: 'sitHold'}), ...GUARDS(), ...who('dan', TC.x + 0.25, lerp(0.6, -1.9, k), {pose: k < 1 ? 'stand' : 'plead', motion: k < 1 ? 'walk' : 'none', face: 'determined', look: -0.2})}});
});

// ===== 8. He prayed with his three friends. (night street: four young men kneeling by the door)
sh(T(8, 0), (t) => base({loc: 'street', mood: 'night', throne: false, coc: 4, ref: 'DANIEL 2:17', pop: popAt(t, T(8, 4), '3 FRIENDS', '#ffffff'),
  cam: {pos: kf(t, [[T(8, 0), [DH.x + 0.3, 1.6, DH.z + 6.4]], [T(8, 6), [DH.x + 0.3, 1.5, DH.z + 5.6]]]), look: [DH.x + 0.3, 0.75, DH.z + 0.2], fov: 46},
  cast: {...FRIENDS({pose: 'kneel'}), ...who('dan', DH.x - 0.15, DH.z, {pose: 'kneel', face: 'calm', look: 0})}}));
// ===== 8b. And that night, God showed him the dream. (gold light on Daniel, he looks up)
sh(T(8, 6), (t) => base({loc: 'street', mood: 'night', throne: false, coc: 9, rays: 0.25 + 0.5 * k01(t, T(8, 9), T(8, 11)), ref: 'DANIEL 2:19', pop: popAt(t, T(8, 13), 'THE DREAM', '#ffd84a'),
  sparkle: {at: [DH.x - 0.15, 1.5, DH.z], k: k01(t, T(8, 9), T(9, 0)), s: 0.7},
  cam: CLOSE(t, T(8, 6), T(9, 0), {x: DH.x - 0.15, z: DH.z}, {dx: -0.2, d0: 3.0, d1: 2.6, y: 1.05, ly: 0.95, roll: 2}),
  cast: {...who('dan', DH.x - 0.15, DH.z, {pose: 'kneel', face: t > T(8, 9) ? 'shock' : 'calm', look: 0})}}));

// ===== 9. [daniel] You saw a giant statue. (the hall: Daniel speaks to the king)
sh(T(9, 0), (t) => base({coc: 8, ref: 'DANIEL 2:31',
  cam: {pos: kf(t, [[T(9, 0), [TC.x - 0.5, 1.65, 1.3]], [T(9, 3), [TC.x - 0.45, 1.6, 0.8]]]), look: [TC.x + 0.15, 1.35, -2.5], fov: 46},
  cast: {...KING({face: 'shock', pose: 'sitHold'}), ...who('dan', TC.x + 0.35, -1.7, {pose: 'point', face: 'determined', talk: talk(t), look: -0.3})}}));
// ===== 9b. giant statue. (the dream plain: crane up the whole image)
sh(T(9, 3), (t) => DREAM({coc: 0, pop: popAt(t, T(9, 3), 'A GIANT STATUE', '#ffffff'),
  cam: {pos: kf(t, [[T(9, 3), [DR.x + 2.0, 1.2, SZ + 15]], [T(9, 5), [DR.x + 1.5, 2.8, SZ + 13.5]]]), look: [DR.x, kf(t, [[T(9, 3), 3.0], [T(9, 5), 5.4]]), SZ], fov: 50, roll: -2}}));
// ===== 9c-g. Gold head. Silver chest. Brass belly. Iron legs. Feet of iron and clay. (tilt down the statue, one metal per word)
const PART = (t: number, a: number, b: number, h: number, txt: string, col: string, dx: number, d = 6.0) => DREAM({coc: 6, pop: popAt(t, a, txt, col),
  sparkle: {at: [DR.x, h, SZ + 1.2], k: k01(t, a, a + 0.9), s: 1.0},
  cam: DCAM(t, a, b, h, d + 0.6, d, {dx, y: h + 0.3, roll: dx > 0 ? 3 : -3, fov: 44})});
sh(T(9, 5), (t) => PART(t, T(9, 5), T(9, 7), 9.2, 'GOLD', '#ffd84a', 1.2, 5.0));
sh(T(9, 7), (t) => PART(t, T(9, 7), T(9, 9), 7.3, 'SILVER', '#e8eef8', -1.3));
sh(T(9, 9), (t) => PART(t, T(9, 9), T(9, 11), 5.4, 'BRASS', '#ffb84a', 1.3));
sh(T(9, 11), (t) => PART(t, T(9, 11), T(9, 13), 2.8, 'IRON', '#b8c4d8', -1.2));
sh(T(9, 13), (t) => ({...PART(t, T(9, 13), T(10, 0), 0.9, 'IRON + CLAY', '#e0a070', 0.9, 4.6), pop: popAt(t, T(9, 17), 'IRON + CLAY', '#e0a070', 99, 'FEET OF')}));

// ===== 10. Then a stone, cut out without hands, (the stone flies down out of the sky toward the feet)
sh(T(10, 0), (t) => DREAM({coc: 0, ref: 'DANIEL 2:34', stone: 0.75 * k01(t, T(10, 0), T(10, 7)), pop: popAt(t, T(10, 3), 'NO HANDS', '#ffffff', 99, 'A STONE, CUT OUT WITH'),
  cam: {pos: kf(t, [[T(10, 0), [DR.x - 6, 2.0, SZ + 14]], [T(10, 7), [DR.x - 5, 1.6, SZ + 11]]]), look: kf(t, [[T(10, 0), [DR.x + 4, 6.5, SZ - 6] as V3], [T(10, 7), [DR.x + 1, 3.0, SZ - 1] as V3]]), fov: 50}}));
// ===== 10b. smashed its feet. (impact: the feet shatter, the whole image collapses)
sh(T(10, 7), (t) => DREAM({coc: 0, stone: 0.75 + 0.25 * k01(t, T(10, 7), T(10, 8)), crumble: k01(t, T(10, 8), T(10, 10) + 0.4), shake: shakeAt(t, T(10, 8), 1.8, 1.0),
  pop: popAt(t, T(10, 8), 'SMASH!', '#ff6a5a'),
  cam: {pos: kf(t, [[T(10, 7), [DR.x + 3.2, 1.6, SZ + 9.5]], [T(10, 10), [DR.x + 4.2, 2.8, SZ + 13]]]), look: kf(t, [[T(10, 7), [DR.x, 1.5, SZ] as V3], [T(10, 10), [DR.x, 3.4, SZ] as V3]]), fov: 50, roll: 3}}));
// ===== 10c. And the stone became a mountain (dust blows away, the stone swells into a mountain)
sh(T(10, 10), (t) => DREAM({coc: 0, ref: 'DANIEL 2:35', crumble: 0.55 + 0.45 * k01(t, T(10, 10), T(10, 14)), stone: 1, mount: 0.6 * k01(t, T(10, 12), T(10, 16)),
  pop: popAt(t, T(10, 15), 'A MOUNTAIN', '#ffffff'),
  cam: {pos: kf(t, [[T(10, 10), [DR.x + 5, 3.5, SZ + 18]], [T(10, 16), [DR.x + 7, 7, SZ + 32]]]), look: [DR.x, 3.5, SZ], fov: 50}}));
// ===== 10d. that filled the earth. (high and wide: the mountain fills everything)
sh(T(10, 16), (t) => DREAM({coc: 0, crumble: 1, stone: 1, mount: 0.6 + 0.4 * k01(t, T(10, 16), T(11, 0)), pop: popAt(t, T(10, 17), 'THE WHOLE EARTH', '#ffd84a'),
  cam: {pos: kf(t, [[T(10, 16), [DR.x + 12, 26, SZ + 80]], [T(11, 0), [DR.x + 18, 40, SZ + 120]]]), look: [DR.x, 10, SZ], fov: 52, roll: -2}}));

// ===== 11. [king] Your God is a God of gods, (the king rises from the throne, astonished)
sh(T(11, 0), (t) => base({coc: 9, ref: 'DANIEL 2:47',
  cam: KCLOSE(t, T(11, 0), T(11, 7), {dx: 0.35, d0: 3.4, d1: 2.9, roll: -2}),
  cast: {...who('king', TH.x, TH.z + 0.65, {y: TH.y, pose: 'welcome', face: 'shock', talk: talk(t), look: 0.2})}}));
// ===== 11b. and a revealer of secrets. (two-shot with Daniel)
sh(T(11, 7), (t) => base({coc: 5, pop: popAt(t, T(11, 9), 'REVEALER OF SECRETS', '#ffd84a'),
  cam: {pos: kf(t, [[T(11, 7), [TC.x + 1.6, 1.9, 2.8]], [T(12, 0), [TC.x + 1.3, 1.8, 2.1]]]), look: [TC.x + 0.15, 1.35, -2.6], fov: 46},
  cast: {...who('king', TH.x, TH.z + 0.65, {y: TH.y, pose: 'welcome', face: 'grin', talk: talk(t), look: 0.3}), ...who('dan', TC.x + 0.55, -1.7, {face: 'calm', look: -0.3})}}));

// ===== 12. A king told his wise men to tell him his dream. (callback: the hook framing, gray memory)
sh(T(12, 0), (t) => ({...HOOK(t, true), gray: 0.8}));
// ===== 12b. Only Daniel's God could. (Daniel, calm, gold light)
sh(T(12, 11), (t) => base({coc: 11, rays: 0.45, pop: popAt(t, T(12, 12), "ONLY DANIEL'S GOD", '#ffd84a'),
  cam: CLOSE(t, T(12, 11), T(12, 15), {x: TC.x + 0.35, z: -1.4}, {dx: 0.3, d0: 2.8, d1: 2.4, y: 1.4, ly: 1.15, roll: 2}),
  cast: {...who('dan', TC.x + 0.35, -1.4, {face: 'calm', look: 0})}}));
// ===== 12c. And the king fell on his face. (the king down before Daniel; pull back wide)
sh(T(12, 15), (t) => {
  const k = sstep(k01(t, T(12, 15), END));
  return base({coc: lerp(5, 1, k), rays: 0.3 + 0.2 * k, ref: 'DANIEL 2:46', pop: popAt(t, T(12, 19), 'ON HIS FACE', '#ffffff'),
    cam: {pos: lerp3([TC.x + 0.3, 1.6, 2.6], [TC.x + 0.4, 2.6, 6.0], k), look: lerp3([TC.x, 0.95, -1.5], [TC.x, 1.1, -2.0], k), fov: lerp(46, 50, k)},
    cast: {...who('king', TC.x - 0.55, -1.2, {pose: 'kneel', face: 'sad', look: 0.3}), ...who('dan', TC.x + 0.55, -1.7, {face: 'calm', look: -0.3}), ...GUARDS({face: 'shock'})}});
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
// the hiding bedroom's bed (room-local)
function buildBed() {
  const G = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({color: '#7a4a26'}), gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')}), linen = new THREE.MeshLambertMaterial({color: '#f6f0e0'});
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#2f5ba0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e8b03a'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 128);
  const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
  box(G, 2.3, 0.36, 1.15, wood, BED.x, 0.18, BED.z); box(G, 2.35, 0.06, 1.2, gold, BED.x, 0.38, BED.z);
  box(G, 2.2, 0.18, 1.05, linen, BED.x, 0.5, BED.z);
  box(G, 1.4, 0.06, 1.1, new THREE.MeshLambertMaterial({color: '#ffffff', map: bt}), BED.x + 0.35, 0.61, BED.z);
  const pil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), linen); pil.scale.set(1, 0.4, 1.4); pil.position.set(BED.x - 0.82, 0.64, BED.z); G.add(pil);
  box(G, 0.12, 0.75, 1.2, gold, BED.x - 1.16, 0.38, BED.z);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}

// ---------------- NEW: the dream plain, the great image, the stone, the mountain ----------------
function noiseTex(base: string, spots: string[], n = 900, size = 512, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.25 + r() * 0.45; g.beginPath(); g.ellipse(r() * size, r() * size, 2 + r() * 10, 1 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
// metal: base colour + darker streaks + a bright rim (reads as polished)
function metal(col: string, dark: string, lite: string, emis: string) {
  return new THREE.MeshLambertMaterial({color: '#ffffff', map: noiseTex(col, [dark, lite, dark], 500, 256, 2), emissive: new THREE.Color(emis)});
}
type Piece = {m: THREE.Object3D; p: THREE.Vector3; r: THREE.Euler; order: number; dir: THREE.Vector3};
function buildStatue() {
  const G = new THREE.Group();
  const gold = metal('#f2c23a', '#b8801a', '#fff0a0', '#6a4a00'), silver = metal('#f0f3f8', '#b0b8c8', '#ffffff', '#5a5e68');
  const brass = metal('#d0902e', '#8a5414', '#ffd080', '#4a2a00'), iron = metal('#6a7484', '#3a404c', '#a8b4c4', '#14181e');
  const clay = new THREE.MeshLambertMaterial({color: '#ffffff', map: noiseTex('#b0683a', ['#6a7484', '#7a3a1a', '#d08a5a', '#3a404c'], 900, 256, 1)});
  const dark = new THREE.MeshLambertMaterial({color: '#2c1a17'});
  const pieces: Piece[] = [];
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, order: number, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = rz; m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; G.add(m);
    pieces.push({m, p: m.position.clone(), r: m.rotation.clone(), order, dir: new THREE.Vector3(x * 0.8 + (Math.sin(order * 7.3) * 0.6), 0, 0.5 + Math.cos(order * 3.1) * 0.6)});
    return m;
  };
  // feet (iron + clay) and toes
  for (const sx of [-0.75, 0.75]) {
    add(new THREE.BoxGeometry(0.95, 0.7, 1.6), clay, sx, 0.35, 0.25, 0);
    for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.11, 8, 6), i % 2 ? iron : clay, sx - 0.36 + i * 0.18, 0.12, 1.1, 0);
  }
  // legs of iron (shin + knee)
  for (const sx of [-0.72, 0.72]) {
    add(new THREE.CylinderGeometry(0.42, 0.34, 2.6, 16), iron, sx, 2.0, 0, 1);
    add(new THREE.SphereGeometry(0.46, 14, 10), iron, sx, 3.35, 0.02, 1);
  }
  // thighs + belly of brass
  for (const sx of [-0.62, 0.62]) add(new THREE.CylinderGeometry(0.55, 0.45, 1.5, 16), brass, sx, 4.25, 0, 2);
  add(new THREE.CylinderGeometry(1.25, 1.2, 1.3, 20), brass, 0, 5.4, 0, 2, 0, 1, 1, 0.75);
  add(new THREE.TorusGeometry(1.2, 0.09, 8, 24), brass, 0, 5.0, 0, 2, 0, 1, 1, 0.75).rotation.x = Math.PI / 2;
  // breast + arms of silver
  add(new THREE.CylinderGeometry(1.5, 1.25, 1.9, 20), silver, 0, 7.0, 0, 3, 0, 1, 1, 0.72);
  for (const sx of [-1, 1]) {
    add(new THREE.SphereGeometry(0.58, 14, 10), silver, sx * 1.55, 7.6, 0, 3);
    add(new THREE.CylinderGeometry(0.34, 0.28, 2.3, 14), silver, sx * 1.82, 6.4, 0.05, 3, sx * 0.12);
    add(new THREE.SphereGeometry(0.33, 12, 8), silver, sx * 1.98, 5.15, 0.1, 3);
  }
  // head of fine gold: neck, head, crown, beard, eyes
  add(new THREE.CylinderGeometry(0.42, 0.5, 0.5, 14), gold, 0, 8.15, 0, 4);
  add(new THREE.SphereGeometry(0.82, 20, 16), gold, 0, 9.0, 0, 4, 0, 1, 1.08, 1);
  add(new THREE.CylinderGeometry(0.72, 0.62, 0.42, 12), gold, 0, 9.8, 0, 4);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(new THREE.ConeGeometry(0.12, 0.34, 6), gold, Math.cos(a) * 0.62, 10.15, Math.sin(a) * 0.62, 4); }
  add(new THREE.ConeGeometry(0.55, 1.0, 12), gold, 0, 8.35, 0.48, 4, Math.PI, 1, 1, 0.6);
  for (const sx of [-0.28, 0.28]) add(new THREE.BoxGeometry(0.2, 0.09, 0.05), dark, sx, 9.1, 0.8, 4);
  add(new THREE.BoxGeometry(0.34, 0.06, 0.05), dark, 0, 8.72, 0.78, 4);
  // plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.3, 28), new THREE.MeshLambertMaterial({color: '#e8dcc0', map: noiseTex('#e8dcc0', ['#c8b890', '#fff6e0'], 400, 256, 2)}));
  plinth.position.y = -0.05; plinth.receiveShadow = true; G.add(plinth);
  G.userData.pieces = pieces;
  return G;
}
function buildRock(r: number) {
  const geo = new THREE.IcosahedronGeometry(r, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.16 * Math.sin(v.x * 3.1 / r + 1) * Math.sin(v.y * 2.7 / r) + 0.1 * Math.sin(v.z * 5.3 / r + v.x * 2.1 / r); v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({color: '#ffffff', map: noiseTex('#8a90a0', ['#5a6070', '#b8c0d0', '#6a7a5a', '#4a5060'], 1400, 512, 2), emissive: new THREE.Color('#141820')}));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// the plain: wide lavender-gold ground, far hills, a ring of rocks
function buildDreamPlain() {
  const G = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 64), new THREE.MeshLambertMaterial({color: '#ffffff', map: noiseTex('#c8a878', ['#a88858', '#e8c898', '#b89068', '#d8b8e0'], 1600, 512, 40)}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; G.add(ground);
  const hillM = new THREE.MeshLambertMaterial({color: '#ffffff', map: noiseTex('#9a7aa8', ['#7a5a8a', '#b898c0'], 600, 256, 3)});
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2, d = 120 + (i % 3) * 40;
    const h = new THREE.Mesh(new THREE.SphereGeometry(30 + (i % 4) * 9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillM);
    h.scale.y = 0.35 + (i % 3) * 0.1; h.position.set(Math.cos(a) * d, -2, SZ + Math.sin(a) * d); G.add(h);
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39, d = 11 + (i % 5) * 4.5;
    const r = buildRock(0.3 + (i % 4) * 0.18); r.position.set(Math.cos(a) * d, 0.1, SZ + Math.sin(a) * d * 0.8 - 2); r.rotation.set(i, i * 2, 0); G.add(r);
  }
  return G;
}
// chaff: drifting specks of metal dust, carried away by the wind
function chaffTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}


// ---------------- world ----------------
class StatueWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  thr!: THREE.Group;
  statue!: THREE.Group; stone!: THREE.Mesh; mount!: THREE.Mesh; dust: THREE.Sprite[] = []; plain!: THREE.Group;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches, cushions and rugs in the middle of the court
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const thr = buildThrone(); thr.position.set(TC.x, 0, TC.z); this.street.add(thr); this.thr = thr;
    // the king's bedchamber: locations9 room with the widow's vessels hidden, plus the bed
    const room = buildRoom(glowTex()); room.position.set(RM.x, 0, RM.z); this.street.add(room);
    const ud = room.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (ud[k]) ud[k].visible = false;
    room.traverse((o) => { o.castShadow = false; });
    room.add(buildBed());
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
    // the dream plain
    this.plain = buildDreamPlain(); this.plain.position.set(DR.x, 0, 0); this.street.add(this.plain);
    this.statue = buildStatue(); this.statue.position.set(DR.x, 0.1, SZ); this.street.add(this.statue);
    this.stone = buildRock(1.1); this.street.add(this.stone);
    this.mount = buildRock(1); this.street.add(this.mount);
    const ct = chaffTex();
    const cols = ['#ffd84a', '#e8eef8', '#e0a040', '#8a94a8', '#c07a4a'];
    for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: ct, color: cols[i % 5], transparent: true, depthWrite: false})); s.layers.set(NOINK); this.street.add(s); this.dust.push(s); }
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
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()}, uStars: {value: 0}},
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
          vec2 sp = vP.xz / max(vP.y, 0.05) * 60.0; float st = step(0.996, h(floor(sp))) * smoothstep(0.05, 0.3, y);
          c += vec3(1.0, 0.95, 0.85) * st * uStars;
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
    sm.uniforms.uStars.value = st.mood === 'night' || st.mood === 'dream' ? 1 : 0;
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    const lk = st.cam.look;
    const big = st.loc === 'dream';
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    const ext = big ? 40 : 18; if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.far = big ? 160 : 90; sc.updateProjectionMatrix(); }
    const ax = big ? DR.x : lk[0], az = big ? SZ : lk[2];
    this.sun.position.set(ax + spos[0] * (big ? 2.5 : 1), spos[1] * (big ? 2.5 : 1), az + spos[2] * (big ? 2.5 : 1) + 3);
    this.sun.target.position.set(ax, 0, az);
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
    if (st.mood === 'night' && st.loc === 'room') {
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(RM.x + 1.2, 2.3, RM.z - 1.5)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.55, 0.34, 0.12); TONE.uWarmR.value = 7;
    } else if (st.mood === 'night') {
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(DH.x, 2.4, DH.z - 0.6)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.5, 0.32, 0.1); TONE.uWarmR.value = 6;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = st.mood === 'night' ? 0.35 : 1;
    // ---- the dream: statue, stone, mountain, chaff ----
    const dreamOn = st.loc === 'dream';
    this.plain.visible = dreamOn; this.statue.visible = dreamOn;
    const cr = st.crumble ?? 0;
    const pcs = this.statue.userData.pieces as Piece[];
    for (const pc of pcs) {
      // the feet break first, then each part above falls a beat later and sprays outward
      const k = Math.max(0, Math.min(1, (cr * 1.6 - pc.order * 0.12)));
      const fall = k * k;
      pc.m.position.set(pc.p.x + pc.dir.x * k * 2.2, Math.max(0.15, pc.p.y - fall * pc.p.y), pc.p.z + pc.dir.z * k * 2.2);
      pc.m.rotation.set(pc.r.x + k * pc.dir.z * 2, pc.r.y, pc.r.z + k * pc.dir.x * 1.5);
      const vanish = Math.max(0, Math.min(1, (cr - 0.45) / 0.45));
      pc.m.scale.setScalar(Math.max(0.001, 1 - vanish));
      const mat = (pc.m as THREE.Mesh).material as THREE.MeshLambertMaterial;
      if (mat.emissive && pc.order >= 1) mat.emissiveIntensity = 1 + 0.4 * (st.glow ?? 0) * (0.6 + 0.4 * Math.sin(t * 3 + pc.order));
    }
    const sk = st.stone ?? 0;
    this.stone.visible = dreamOn && sk > 0 && (st.mount ?? 0) < 0.02;
    if (this.stone.visible) {
      const a = new THREE.Vector3(DR.x + 30, 26, SZ - 34), b = new THREE.Vector3(DR.x, 0.75, SZ + 1.2);
      const p = a.clone().lerp(b, sk); p.y += Math.sin(sk * Math.PI) * 3;
      this.stone.position.copy(p); this.stone.rotation.set(t * 3, t * 2, t);
    }
    const mk = st.mount ?? 0;
    this.mount.visible = dreamOn && mk > 0;
    if (this.mount.visible) { const r = 0.75 + Math.pow(mk, 1.6) * 70; this.mount.scale.set(r, r * 0.62, r); this.mount.position.set(DR.x, -r * 0.18, SZ + 1.2 - r * 0.2); }
    // chaff: once the statue breaks, the dust blows off to the right
    this.dust.forEach((s, i) => {
      const on = dreamOn && cr > 0.15;
      s.visible = on; if (!on) return;
      const k = Math.max(0, cr - 0.15 - (i % 10) * 0.02) * 1.4;
      const h0 = (i * 0.113) % 1 * SH_H;
      s.position.set(DR.x - 1.5 + (i * 0.37) % 3 + k * (12 + (i % 7) * 3), h0 * (1 - 0.6 * k) + Math.sin(t * 2 + i) * 0.3 + k * 2, SZ + ((i * 0.71) % 3) - 1.5 + k * ((i % 5) - 2));
      const sz = (0.18 + (i % 4) * 0.08) * Math.max(0, 1 - k * 0.5); s.scale.set(sz, sz, 1);
      s.material.opacity = Math.max(0, 1 - k * 0.7);
    });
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
  // the dream: violet-gold sky, warm gold light, lavender shadows
  dream: {lit: [1.7, 1.45, 1.2], shd: [0.6, 0.48, 0.9], tint: [1.04, 0.96, 0.98], side: [1.0, 0.85, 1.0], zen: [0.16, 0.1, 0.42], hor: [0.95, 0.62, 0.78], fog: '#b89ac8', fogNear: 90, fogFar: 560,
    cloud: [1.0, 0.82, 0.95], cloudAmt: 0.7, sunCol: [1, 0.8, 0.5], sunAmt: 1.2, sunDir: [0.3, 0.35, -0.8], sunPos: [-8, 16, 12], sat: 1.2},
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
  const world = useMemo(() => new StatueWorld(), []);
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
export const StatueEp: React.FC = () => {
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
        {s.dream ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', opacity: s.dream * 0.55, background: 'radial-gradient(ellipse at 50% 40%, rgba(255,230,255,0.2) 0%, rgba(150,90,200,1) 100%)'}} /> : null}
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
