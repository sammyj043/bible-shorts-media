// Episode 82-sheba (STB 10 AM): the queen of Sheba visits Solomon, "the half was not told me" (1 Kings 10:1-13), ~54 s, Formula v3.
// Engine = Uzziah.tsx (Joash engine) with the holy place / walls removed. Sets: locations14 court + throne = Solomon's hall;
// court without the throne = the way up to the house of the LORD (rays, no figure for God); locations9 street = the caravan entering Jerusalem;
// NEW desert at DS (x 60) on the street's sand: dunes, far ridges, an oasis with palms, rocks, a caravan track.
// NEW: locations17 3D camels (makeCamel/setCamel) as a caravan with the queen riding the lead camel; NEW gifts pile (gold chest, spice jars + sacks,
// bowl of gems) in front of the throne; NEW feast table; servants + cupbearer.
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
import {buildTempleCourt, buildCityFar} from './locations14';
import {sandTex, lumpyRock, rockTex, leafTex, palm} from './locations12';
import {makeCamel, setCamel, Camel} from './locations17';
import timing from '../../public/episodes/82-sheba/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/82-sheba/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const SB_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const MOUTH: number[] = (TM as any).mouth ?? [];
const talk = (t: number) => MOUTH[Math.round(t * 30)] ?? 0;
const fake = (t: number) => Math.max(0, Math.sin(t * 17) * 0.5 + Math.sin(t * 7.3) * 0.4);   // narrated speech: mouth moves without audio lips
const shakeAt = (t: number, at: number, k = 2.5, a = 1) => (t >= at ? Math.max(0, 1 - (t - at) * k) * a : 0);
const popAt = (t: number, at: number, text: string, color?: string, until = 99, sub?: string) => (t >= at && t < until ? {text, k: k01(t, at, at + 0.6), color, sub} : undefined);
const END = SB_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  queen: {body: '#15807a', body2: '#f6e7c4', long: 1.5, cape: '#c2453f', sash: '#f2c23a', hair: '#1e120c', crown: '#f2c23a', lashes: true, skin: '#a8683e'},
  king: {body: '#b8262f', body2: '#f3e3c3', long: 1.45, cape: '#5a2a8a', sash: '#e8b03a', hair: '#3b2a20', beard: '#3b2a20', crown: '#f2c23a'},
  a1: {body: '#e0a43a', body2: '#f6e7c4', long: 1.4, hood: '#f6e7c4', lashes: true, skin: '#a8683e'},
  a2: {body: '#7a3aa0', body2: '#f6e7c4', long: 1.4, hood: '#e8b03a', lashes: true, skin: '#9a5c36'},
  dr: {body: '#d86a3a', body2: '#f1e2c0', long: 1.2, bandana: '#2f6fb0', mustache: '#2c1a17', skin: '#9a5c36'},
  s1: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.35, sash: '#2f5fb0', cap: '#2f5fb0', mustache: '#2c1a17'},
  s2: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.35, sash: '#2f5fb0', cap: '#2f5fb0', beard: '#5a3b26'},
  s3: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.35, sash: '#2f5fb0', cap: '#2f5fb0', hair: '#2a1a12'},
  s4: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.35, sash: '#2f5fb0', cap: '#2f5fb0', goatee: '#2c1a17'},
  cb: {body: '#f2c23a', body2: '#b8262f', long: 1.35, sash: '#b8262f', cap: '#b8262f', hair: '#2a1a12'},
  g0: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a040', plume: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#c8a040', plume: '#b8262f', beard: '#2c1a17'},
  c2: {body: '#c0566a', body2: '#f1e2c0', long: 1.4, hood: '#f0e2c0', lashes: true},
  c3: {body: '#3f8f5a', body2: '#f1e2c0', long: 1.2, stripes: true, hair: '#2a1a12', beard: '#2a1a12'},
  c5: {body: '#a8443a', body2: '#f1e2c0', long: 1.3, cap: '#e0b13a', beard: '#3b2a20'},
  c6: {body: '#5a8ac8', body2: '#f1e2c0', long: 1.0, hair: '#3b2a20', scale: 0.7},
  c7: {body: '#7a4aa0', body2: '#f1e2c0', long: 1.3, hood: '#d8c8a8', lashes: true, old: true},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean; brow?: number};
type Cara = {x: number; z: number; dir: number; walk: boolean; kneel?: number; n?: number};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  throne?: boolean; gifts?: boolean; table?: boolean;
  cara?: Cara;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, throne: true, gifts: true, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
// anchors by (line, word index): no prefix-match surprises
const WL: Record<number, {start: number}[]> = {};
for (const w of (TM as any).words) (WL[w.line] ??= []).push(w);
const T = (l: number, i = 0) => WL[l][i].start;

// --- placements (street-local space)
const TC = {x: -150, z: 0};                           // temple court (locations14)
const TH = {x: TC.x, z: -4.2, y: 0.45};              // the throne (hall = court + throne)
const GD = [{x: TC.x - 1.0, z: -2.6}, {x: TC.x + 1.0, z: -2.6}];
const QH = {x: TC.x + 1.2, z: -0.9};                  // the queen before the throne
const GF = {x: TC.x - 1.9, z: -1.7};                  // the gifts pile (chest, spices, gems)
const G_CH: V3 = [GF.x, 0.55, GF.z], G_SP: V3 = [GF.x - 1.0, 0.45, GF.z + 0.35], G_GM: V3 = [GF.x + 0.95, 0.55, GF.z + 0.45];
const TB = {x: TC.x + 0.2, z: 1.6};                   // the feast table (only in its shot)
const SV: [string, number, number][] = [['s1', 1.9, -2.2], ['s2', 2.65, -2.0], ['s3', 3.4, -1.8], ['s4', 4.15, -1.6]];
const DS = {x: 60, z: 0};                             // the desert (NEW)
const RIDE_Y = 1.75;                                  // the queen's card y on the lead camel
const ST = {z: 5.6};                                  // caravan lane in the Jerusalem street
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {item: 'spear', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {item: 'spear', face: 'determined', look: -0.3, ...o})});
const KING = (o: Partial<CastSt> = {}) => who('king', TH.x, TH.z, {y: TH.y, pose: 'sitHold', item: 'sceptre', face: 'calm', look: 0.3, ...o});
const QUEEN = (o: Partial<CastSt> = {}) => who('queen', QH.x, QH.z, {face: 'smug', look: -0.5, ...o});
const MAIDS = (o: Partial<CastSt> = {}) => ({...who('a1', QH.x + 1.2, QH.z - 0.9, {face: 'calm', look: -0.4, ...o}), ...who('a2', QH.x + 1.9, QH.z - 0.4, {face: 'calm', look: -0.4, ...o})});
const SERVANTS = (o: Partial<CastSt> = {}) => Object.assign({}, ...SV.map(([k, x, z]) => who(k, TC.x + x, z, {face: 'calm', look: -0.4, pose: 'cross', ...o})));
// the caravan: lead camel at (x, z) heading dir (+1 = +x); queen rides the lead camel, the driver walks ahead
const CARA = (c: Cara, qo: Partial<CastSt> = {}, lead = true): {cara: Cara; cast: Record<string, CastSt>} => ({cara: c, cast: {
  ...who('queen', c.x - c.dir * 0.12, c.z + 0.1, {y: RIDE_Y - 0.82 * (c.kneel ?? 0), pose: 'sit', face: 'smug', look: c.dir > 0 ? 0.4 : -0.4, ...qo}),
  ...(lead ? who('dr', c.x + c.dir * 1.9, c.z + 0.55, {motion: c.walk ? 'walk' : 'none', face: 'calm', look: c.dir > 0 ? 0.6 : -0.6}) : {}),
}});
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.2)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.8)]]]) as V3,
  look: [p.x, o.ly ?? 1.3, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number; ly?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.75, TH.z + (o.d0 ?? 3.2)]], [b, [TH.x + (o.dx ?? 0), 1.72, TH.z + (o.d1 ?? 2.7)]]]) as V3,
  look: [TH.x, o.ly ?? 1.45, TH.z] as V3, fov: 40, roll: o.roll});
// close on the riding queen (camera at her height beside the camel)
const RCLOSE = (t: number, a: number, b: number, qx: number, qz: number, y: number, o: {dx?: number; d0?: number; d1?: number; roll?: number} = {}) => ({
  pos: kf(t, [[a, [qx + (o.dx ?? 0), y + 1.95, qz + (o.d0 ?? 4.2)]], [b, [qx + (o.dx ?? 0), y + 1.9, qz + (o.d1 ?? 3.6)]]]) as V3,
  look: [qx, y + 1.05, qz] as V3, fov: 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
const CV = 1.15;   // caravan speed m/s
// ===== 0. HOOK: A queen crossed the desert to test a king. (wide: the caravan walks across the dunes)
const HOOK = (t: number, end = false): State => {
  const a = end ? T(10, 0) : 0, b = end ? T(11, 0) : T(0, 9);
  const lx = DS.x - 3 + (t - a) * CV;
  const c = CARA({x: lx, z: 1.5, dir: 1, walk: true});
  return base({loc: 'desert', mood: 'desert', throne: false, gifts: false, coc: 0, ref: end ? undefined : '1 KINGS 10:1', cara: c.cara,
    pop: end ? popAt(t, T(10, 6), 'TO TEST A KING', '#ffd84a') : {sub: 'ACROSS THE DESERT', text: 'TO TEST A KING', k: 0.3 + t, color: '#ffd84a'},
    cam: {pos: [lx + kf(t, [[a, 6.5], [b, 5.2]]), 2.5, kf(t, [[a, 9.6], [b, 8.6]])], look: [lx - 2.2, 1.9, 1.2], fov: 48, roll: end ? 0 : -2},
    cast: c.cast});
};
sh(0, (t) => HOOK(t));
// ===== 0b. With hard questions. (close: the queen on the camel, a knowing look)
sh(T(0, 9), (t) => {
  const c = CARA({x: DS.x - 3 + t * CV, z: 1.5, dir: 1, walk: true}, {face: 'smug', look: 0.2}, false);
  const q = c.cast.queen;
  return base({loc: 'desert', mood: 'desert', throne: false, gifts: false, coc: 12, cara: c.cara, pop: popAt(t, T(0, 10), 'HARD QUESTIONS', '#ffffff'),
    cam: RCLOSE(t, T(0, 9), T(1, 0), q.x, q.z, q.y!, {dx: 0.3, roll: 3}), cast: c.cast});
});
// ===== 1. You see, she was the queen of Sheba. (closer on her, the caravan behind)
sh(T(1, 0), (t) => {
  const c = CARA({x: DS.x - 3 + t * CV, z: 1.5, dir: 1, walk: true}, {face: 'calm', look: 0.3}, false);
  const q = c.cast.queen;
  return base({loc: 'desert', mood: 'desert', throne: false, gifts: false, coc: 12, cara: c.cara, ref: '1 KINGS 10:1', pop: popAt(t, T(1, 5), 'QUEEN OF SHEBA', '#ffd84a'),
    cam: RCLOSE(t, T(1, 0), T(1, 8), q.x, q.z, q.y!, {dx: -0.6, d0: 4.0, d1: 3.5, roll: -2}), cast: c.cast});
});
// ===== 1b. She had heard about King Solomon's wisdom, (the hall: Solomon on his throne)
sh(T(1, 8), (t) => base({coc: 4, pop: popAt(t, T(1, 12), 'KING SOLOMON', '#ffd84a', T(1, 14)) ?? popAt(t, T(1, 14), 'WISDOM', '#ffffff'),
  cam: {pos: kf(t, [[T(1, 8), [TC.x + 0.3, 2.3, TH.z + 7.6]], [T(1, 15), [TC.x + 0.2, 2.0, TH.z + 6.0]]]), look: [TH.x, 1.35, TH.z + 0.6], fov: 46},
  cast: {...KING(), ...GUARDS()}}));
// ===== 1c. back in her own land. (desert dusk camp: she listens, far from Jerusalem)
sh(T(1, 15), (t) => base({loc: 'desert', mood: 'dusk', throne: false, gifts: false, coc: 6, cara: {x: DS.x + 8, z: -3.5, dir: -1, walk: false, kneel: 1, n: 3},
  pop: popAt(t, T(1, 17), 'HER OWN LAND', '#ffffff'),
  cam: {pos: kf(t, [[T(1, 15), [DS.x + 2.4, 1.6, 6.0]], [T(1, 20), [DS.x + 2.2, 1.55, 5.0]]]), look: [DS.x + 1.6, 1.3, 0.5], fov: 44, roll: 2},
  cast: {...who('queen', DS.x + 1.2, 0.6, {face: 'calm', look: 0.4}), ...who('c5', DS.x + 2.5, 0.9, {pose: 'point', face: 'grin', look: -0.5})}}));
// ===== 1d. And she didn't believe it. (close: arms folded, one brow up)
sh(T(1, 20), (t) => base({loc: 'desert', mood: 'dusk', throne: false, gifts: false, coc: 12, cara: {x: DS.x + 8, z: -3.5, dir: -1, walk: false, kneel: 1, n: 3}, ref: '1 KINGS 10:7',
  pop: popAt(t, T(1, 22), "SHE DIDN'T BELIEVE IT", '#ff6a5a'),
  cam: CLOSE(t, T(1, 20), T(2, 0), {x: DS.x + 1.2, z: 0.6}, {dx: -0.3, roll: -3}),
  cast: {...who('queen', DS.x + 1.2, 0.6, {pose: 'cross', face: 'smug', look: 0.2})}}));

// ===== 2. So she came to Jerusalem (the street: the caravan comes in)
sh(T(2, 0), (t) => {
  const c = CARA({x: -6 + (t - T(2, 0)) * CV, z: ST.z, dir: 1, walk: true, n: 5}, {face: 'smug'});
  return base({loc: 'street', throne: false, gifts: false, coc: 2, cara: c.cara, ref: '1 KINGS 10:2',
    pop: popAt(t, T(2, 4), 'JERUSALEM', '#ffd84a', T(2, 7)) ?? popAt(t, T(2, 7), 'A VERY GREAT TRAIN', '#ffffff'),
    cam: {pos: kf(t, [[T(2, 0), [0.5, 2.2, 12.6]], [T(2, 10), [1.2, 2.0, 11.8]]]), look: [-6.5 + (t - T(2, 0)) * CV, 1.7, ST.z], fov: 50, roll: -2},
    cast: {...c.cast, ...who('c3', 3.2, 3.2, {pose: 'point', face: 'shock', look: -0.6}), ...who('c2', 4.2, 2.6, {face: 'shock', look: -0.6}), ...who('c6', 2.4, 2.4, {face: 'grin', look: -0.5})}});
});
// ===== 2b. Camels. (low close: the camels stride past)
sh(T(2, 10), (t) => {
  const c = CARA({x: -6 + (t - T(2, 0)) * CV, z: ST.z, dir: 1, walk: true, n: 5}, {face: 'smug'}, false);
  return base({loc: 'street', throne: false, gifts: false, coc: 6, cara: c.cara, pop: popAt(t, T(2, 10), 'CAMELS', '#ffd84a'),
    cam: {pos: [-3.2 + (t - T(2, 10)) * 0.5, 0.9, ST.z + 4.6], look: [-3.8, 1.8, ST.z], fov: 50, roll: 4}, cast: c.cast});
});
// ===== 2c-e. Spices. Gold. Precious stones. (inserts on the gifts pile before the throne)
const GIFT = (t: number, p: V3, a: number, b: number, text: string, dx = 0.0) => base({coc: 12, pop: popAt(t, a, text, '#ffd84a'),
  sparkle: {at: [p[0], p[1] + 0.25, p[2] + 0.1], k: k01(t, a, a + 1.0), s: 0.5},
  cam: {pos: kf(t, [[a, [p[0] + dx + 0.2, p[1] + 0.95, p[2] + 2.2]], [b, [p[0] + dx, p[1] + 0.8, p[2] + 1.75]]]), look: [p[0], p[1] + 0.05, p[2]], fov: 42, roll: dx > 0 ? 3 : -3},
  cast: {}});
sh(T(2, 11), (t) => GIFT(t, G_SP, T(2, 11), T(2, 12), 'SPICES', -0.3));
sh(T(2, 12), (t) => GIFT(t, G_CH, T(2, 12), T(2, 13), 'GOLD', 0.3));
sh(T(2, 13), (t) => GIFT(t, G_GM, T(2, 13), T(3, 0), 'PRECIOUS STONES', 0.2));

// ===== 3. And she asked him about everything (two-shot: the queen before the throne)
const TWO = (t: number, a: number, b: number, qo: Partial<CastSt> = {}, ko: Partial<CastSt> = {}) => base({coc: 3,
  cam: {pos: kf(t, [[a, [TC.x - 1.6, 1.9, 3.6]], [b, [TC.x - 1.3, 1.85, 2.9]]]), look: [TC.x + 0.55, 1.2, -2.5], fov: 48},
  cast: {...KING(ko), ...QUEEN(qo), ...GUARDS(), ...MAIDS()}});
sh(T(3, 0), (t) => ({...TWO(t, T(3, 0), T(3, 6), {pose: 'shrug', talk: fake(t), look: -0.6}), ref: '1 KINGS 10:2', pop: popAt(t, T(3, 5), 'EVERYTHING', '#ffd84a')}));
// ===== 3b. that was in her heart. (close on the queen asking)
sh(T(3, 6), (t) => base({coc: 12, pop: popAt(t, T(3, 8), 'IN HER HEART', '#ffffff'),
  cam: CLOSE(t, T(3, 6), T(4, 0), QH, {dx: 0.4, roll: 2}),
  cast: {...QUEEN({pose: 'hands', face: 'determined', talk: fake(t), look: -0.6})}}));
// ===== 4. Solomon answered every question. (close: Solomon answers)
sh(T(4, 0), (t) => base({coc: 12, ref: '1 KINGS 10:3', pop: popAt(t, T(4, 2), 'EVERY QUESTION', '#ffd84a'),
  cam: KCLOSE(t, T(4, 0), T(4, 4), {dx: 0.35, roll: -2}),
  cast: {...KING({pose: 'point', item: '', face: 'calm', talk: fake(t)})}}));
// ===== 4b. Nothing was hidden from him. (over the queen's shoulder to the throne)
sh(T(4, 4), (t) => base({coc: 4, pop: popAt(t, T(4, 6), 'NOTHING HIDDEN', '#ffffff'),
  cam: {pos: kf(t, [[T(4, 4), [TC.x - 1.4, 1.8, 2.4]], [T(4, 9), [TC.x - 1.1, 1.75, 1.8]]]), look: [TC.x + 0.4, 1.3, -2.6], fov: 46, roll: 2},
  cast: {...KING({pose: 'sitReach', item: '', face: 'grin', talk: fake(t)}), ...QUEEN({face: 'worried', look: -0.6}), ...GUARDS()}}));
// ===== 4c. Not one thing. (close: the queen, surprised)
sh(T(4, 9), (t) => base({coc: 12, pop: popAt(t, T(4, 10), 'NOT ONE THING', '#ffd84a'),
  cam: CLOSE(t, T(4, 9), T(5, 0), QH, {dx: -0.35, roll: -3}),
  cast: {...QUEEN({face: 'shock', look: -0.5})}}));

// ===== 5. But here's the weird part. (freeze + gray + "?")
sh(T(5, 0), (t) => ({...TWO(T(5, 0) - 0.05, T(5, 0), T(5, 0) + 1), freeze: T(5, 0) - 0.05, gray: 1, question: k01(t, T(5, 3), T(5, 3) + 0.6)}));
// ===== 5b. She came to test what he said. (close: the queen, sly)
sh(T(5, 5), (t) => base({coc: 12, pop: popAt(t, T(5, 8), 'TEST HIS WORDS', '#ffffff'),
  cam: CLOSE(t, T(5, 5), T(5, 12), QH, {dx: 0.35, roll: 2}),
  cast: {...QUEEN({pose: 'point', face: 'smug', look: -0.6})}}));
// ===== 5c. But it was what she saw that took her breath away. (she turns; the camera pulls back to show the hall)
sh(T(5, 12), (t) => {
  const k = sstep(k01(t, T(5, 12), T(6, 0)));
  return base({coc: lerp(12, 2, k), pop: popAt(t, T(5, 15), 'WHAT SHE SAW', '#ffd84a'),
    cam: {pos: lerp3([QH.x + 0.3, 1.5, QH.z + 2.9], [QH.x + 1.2, 2.6, QH.z + 7.4], k), look: lerp3([QH.x, 1.3, QH.z], [TC.x + 0.2, 1.8, -3.0], k), fov: lerp(40, 50, k)},
    cast: {...QUEEN({face: 'shock', pose: 'scared', look: -0.3}), ...KING(), ...GUARDS(), ...MAIDS({face: 'shock'}), ...SERVANTS()}});
});

// ===== 6. His house. (high wide crane over the hall)
sh(T(6, 0), (t) => base({coc: 0, ref: '1 KINGS 10:4', pop: popAt(t, T(6, 1), 'HIS HOUSE', '#ffd84a'),
  cam: {pos: kf(t, [[T(6, 0), [TC.x - 3.5, 6.5, 10.5]], [T(6, 2), [TC.x - 2.8, 5.6, 9.0]]]), look: [TC.x, 2.0, -3.0], fov: 52, roll: -3},
  cast: {...KING(), ...GUARDS(), ...QUEEN({face: 'shock'}), ...MAIDS(), ...SERVANTS()}}));
// ===== 6b. The food on his table. (the feast table)
sh(T(6, 2), (t) => base({coc: 10, table: true, pop: popAt(t, T(6, 3), 'HIS TABLE', '#ffd84a'),
  sparkle: {at: [TB.x, 1.1, TB.z], k: k01(t, T(6, 3), T(6, 3) + 1.0), s: 0.8},
  cam: {pos: kf(t, [[T(6, 2), [TB.x - 1.6, 1.9, TB.z + 2.6]], [T(6, 7), [TB.x - 0.6, 1.7, TB.z + 2.2]]]), look: [TB.x, 0.85, TB.z], fov: 44, roll: 2},
  cast: {}}));
// ===== 6c. His servants. (the row of servants)
sh(T(6, 7), (t) => base({coc: 6, pop: popAt(t, T(6, 8), 'HIS SERVANTS', '#ffffff'),
  cam: {pos: kf(t, [[T(6, 7), [TC.x + 1.4, 1.6, 2.6]], [T(6, 9), [TC.x + 1.9, 1.6, 2.2]]]), look: [TC.x + 3.0, 1.25, -1.9], fov: 46, roll: -2},
  cast: {...SERVANTS({pose: 'stand'})}}));
// ===== 6d. His cupbearers. (close: a cupbearer with a gold cup)
sh(T(6, 9), (t) => base({coc: 12, pop: popAt(t, T(6, 10), 'CUPBEARERS', '#ffd84a'),
  sparkle: {at: [TC.x + 2.35, 1.35, -0.6], k: k01(t, T(6, 10), T(6, 10) + 0.9), s: 0.4},
  cam: CLOSE(t, T(6, 9), T(6, 11), {x: TC.x + 2.5, z: -0.7}, {dx: -0.3, roll: 3}),
  cast: {...who('cb', TC.x + 2.5, -0.7, {pose: 'hold', item: 'cup', face: 'grin', look: -0.3})}}));
// ===== 6e. And the way he went up to the house of the Lord. (the court: Solomon walks up toward the sanctuary, gold light)
sh(T(6, 11), (t) => {
  const k = k01(t, T(6, 11), T(7, 0));
  return base({throne: false, gifts: false, coc: 3, rays: 0.3 + 0.5 * k, pop: popAt(t, T(6, 19), 'THE HOUSE OF THE LORD', '#ffd84a'),
    cam: {pos: kf(t, [[T(6, 11), [TC.x + 1.9, 1.15, -0.3]], [T(7, 0), [TC.x + 1.8, 1.3, -3.6]]]), look: kf(t, [[T(6, 11), [TC.x + 0.6, 1.8, -6] as V3], [T(7, 0), [TC.x + 0.4, 4.5, -16] as V3]]), fov: 50, roll: 2},
    cast: {...who('king', TC.x + 0.6, lerp(-3.5, -7.5, k), {motion: 'walk', face: 'calm', look: -0.2})}});
});

// ===== 7. The Bible says, there was no more spirit in her. (close: the queen, breathless)
sh(T(7, 0), (t) => base({coc: 12, ref: '1 KINGS 10:5', shake: shakeAt(t, T(7, 5), 3, 0.3),
  pop: popAt(t, T(7, 3), 'NO MORE SPIRIT', '#ffd84a', 99, 'THERE WAS'),
  cam: CLOSE(t, T(7, 0), T(8, 0), QH, {dx: 0.2, d0: 3.1, d1: 2.6}),
  cast: {...QUEEN({pose: 'scared', face: 'shock', look: -0.4})}}));

// ===== 8. [queen] It was a true report that I heard. (close: she speaks)
sh(T(8, 0), (t) => base({coc: 12, ref: '1 KINGS 10:6', pop: popAt(t, T(8, 3), 'A TRUE REPORT', '#ffffff'),
  cam: CLOSE(t, T(8, 0), T(8, 8), QH, {dx: -0.4, roll: -2}),
  cast: {...QUEEN({pose: 'hands', face: 'calm', talk: talk(t), look: -0.6})}}));
// ===== 8b. Howbeit I believed not the words, until I came, (two-shot from the king's side)
sh(T(8, 8), (t) => base({coc: 3, pop: popAt(t, T(8, 10), 'I BELIEVED NOT', '#ff6a5a'),
  cam: {pos: kf(t, [[T(8, 8), [TC.x - 1.8, 1.85, 3.8]], [T(8, 17), [TC.x - 1.5, 1.8, 3.2]]]), look: [TC.x + 0.6, 1.2, -2.3], fov: 48, roll: -2},
  cast: {...KING({face: 'grin'}), ...QUEEN({pose: 'shrug', face: 'grin', talk: talk(t), look: -0.6}), ...GUARDS()}}));
// ===== 8c. and mine eyes had seen it. (close: she points at her eyes)
sh(T(8, 17), (t) => base({coc: 12, ref: '1 KINGS 10:7', pop: popAt(t, T(8, 18), 'MINE EYES', '#ffd84a'),
  cam: CLOSE(t, T(8, 17), T(9, 0), QH, {dx: 0.3, d0: 3.0, d1: 2.6, roll: 2}),
  cast: {...QUEEN({pose: 'pointUp', face: 'laugh', talk: talk(t), look: -0.3})}}));

// ===== 9. Then she gave the king a hundred and twenty talents of gold. (the queen gives; the gold chest shines)
sh(T(9, 0), (t) => base({coc: 3, ref: '1 KINGS 10:10', pop: popAt(t, T(9, 6), '120 TALENTS', '#ffd84a', 99, 'OF GOLD'),
  sparkle: {at: [G_CH[0], G_CH[1] + 0.3, G_CH[2]], k: k01(t, T(9, 9), T(9, 9) + 1.2), s: 0.8},
  cam: {pos: kf(t, [[T(9, 0), [TC.x - 0.4, 2.1, 4.6]], [T(9, 12), [TC.x - 0.6, 1.9, 3.7]]]), look: [TC.x - 0.6, 1.0, -2.2], fov: 48},
  cast: {...KING({face: 'grin'}), ...QUEEN({pose: 'give', face: 'grin', look: -0.6, x: QH.x - 0.6}), ...GUARDS()}}));
// ===== 9b. And more spices (insert: the spice sacks)
sh(T(9, 12), (t) => GIFT(t, G_SP, T(9, 13), T(9, 15), 'MORE SPICES', 0.35));
// ===== 9c. than Israel would ever see again. (wide hall, the pile gleams)
sh(T(9, 15), (t) => base({coc: 2, pop: popAt(t, T(9, 17), 'NEVER AGAIN', '#ff6a5a'),
  sparkle: {at: [GF.x, 0.9, GF.z + 0.3], k: k01(t, T(9, 17), T(9, 17) + 1.2), s: 1.2},
  cam: {pos: kf(t, [[T(9, 15), [TC.x - 2.8, 2.6, 5.4]], [T(10, 0), [TC.x - 2.4, 2.3, 4.6]]]), look: [TC.x - 0.6, 1.0, -2.2], fov: 48, roll: -2},
  cast: {...KING({face: 'grin'}), ...QUEEN({face: 'grin', look: -0.6, x: QH.x - 0.6}), ...GUARDS(), ...MAIDS()}}));

// ===== 10. A queen crossed the desert to test a king. (callback: the hook framing)
sh(T(10, 0), (t) => HOOK(t, true));
// ===== 11. [queen] And, behold, the half was not told me. (close, then pull back to the whole hall)
sh(T(11, 0), (t) => {
  const k = sstep(k01(t, T(11, 4), END));
  return base({coc: lerp(12, 2, k), pop: popAt(t, T(11, 2), 'NOT TOLD ME', '#ffd84a', 99, 'THE HALF WAS'),
    cam: {pos: lerp3([QH.x + 0.3, 1.45, QH.z + 3.0], [QH.x + 0.9, 2.3, QH.z + 6.6], k), look: lerp3([QH.x, 1.3, QH.z], [TC.x + 0.3, 1.5, -2.4], k), fov: lerp(40, 48, k)},
    cast: {...QUEEN({pose: 'armsUp', face: 'laugh', talk: talk(t), look: -0.4}), ...KING({face: 'grin'}), ...GUARDS(), ...MAIDS({face: 'grin'})}});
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

// ---------------- NEW: the desert (street-local at DS, on the street's outer sand) ----------------
const lamT = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
function buildDesert() {
  const G = new THREE.Group();
  const sA = lamT({map: sandTex('#e6b474', 3, [3, 3])}), sB = lamT({map: sandTex('#dca062', 5, [3, 3])}), sC = lamT({map: sandTex('#cf8a52', 9, [4, 4])});
  // dunes: half-buried flattened spheres (the caravan lane z -1..4 stays flat)
  const D: [number, number, number, number, THREE.Material][] = [[-16, -12, 9, 0.28, sA], [4, -15, 11, 0.3, sB], [22, -11, 8, 0.27, sA], [38, -22, 14, 0.3, sC],
    [-8, -34, 16, 0.32, sC], [18, -40, 19, 0.3, sA], [-22, 16, 8, 0.2, sA], [52, -4, 9, 0.26, sA]];
  for (const [x, z, r, sy, m] of D) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20), m); d.scale.set(1.35, sy, 1); d.position.set(DS.x + x, -0.05, z); d.receiveShadow = true; d.castShadow = true; G.add(d); }
  // far red ridges + mesas
  const ridge = lamT({map: rockTex(11, '#c2704a')}), ridge2 = lamT({map: rockTex(13, '#b05a3e')});
  for (const [x, z, r, sy, m] of [[-60, -150, 55, 0.35, ridge], [20, -170, 70, 0.3, ridge2], [110, -150, 50, 0.38, ridge], [-140, -120, 45, 0.3, ridge2]] as [number, number, number, number, THREE.Material][]) { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), m); h.scale.y = sy; h.position.set(DS.x + x, -2, z); G.add(h); }
  for (const [x, z, w, h] of [[-25, -95, 18, 12], [40, -110, 24, 15], [75, -85, 14, 10]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.5, h, 10), ridge); m.position.set(DS.x + x, h / 2 - 1, z); G.add(m); }
  // an oasis: palms + a little pool
  const leaf = leafTex('#3f9a3a', '#2a6a26');
  for (const [x, z, h, l] of [[13, -6, 6.2, 0.12], [15.5, -7.5, 7.0, -0.1], [11.2, -8.6, 5.4, 0.2], [17.5, -5.5, 5.8, -0.18]]) palm(G, DS.x + x, z, h, l, leaf);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 28), new THREE.MeshLambertMaterial({color: '#2f9ab0', emissive: new THREE.Color('#0a3a4a')})); pool.rotation.x = -Math.PI / 2; pool.scale.set(1.5, 1, 1); pool.position.set(DS.x + 14.5, 0.03, -4.4); G.add(pool);
  const rim = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 28), lamT({color: '#8aa060'})); rim.rotation.x = -Math.PI / 2; rim.scale.set(1.5, 1, 1); rim.position.set(DS.x + 14.5, 0.025, -4.4); G.add(rim);
  // rocks
  const rk = lamT({map: rockTex(7, '#b07a5a')});
  for (const [x, z, s, sd] of [[-6, -4.5, 0.9, 3], [-4.6, -5.2, 0.5, 5], [7, -5, 0.7, 8], [24, 6, 1.1, 9], [-14, 6.5, 0.8, 12], [30, -3, 1.4, 14], [-24, -2, 1.2, 15]]) { const r = lumpyRock(rk, s, sd); r.position.set(DS.x + x, s * 0.3, z); G.add(r); }
  // the caravan track: a darker, trodden strip
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(90, 2.6), lamT({map: sandTex('#c89058', 21, [24, 1])})); tr.rotation.x = -Math.PI / 2; tr.position.set(DS.x, 0.005, 1.6); tr.receiveShadow = true; G.add(tr);
  // dusk camp props: a small tent + a fire ring near the kneeling camels
  const tent = lamT({color: '#8a3a2a'}), tent2 = lamT({color: '#e8c07a'});
  const tc = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.4, 4, 1, true), tent); tc.position.set(DS.x - 2.6, 1.2, -3.2); tc.rotation.y = Math.PI / 4; tc.castShadow = true; G.add(tc);
  box(G, 0.9, 1.4, 0.05, tent2, DS.x - 2.6, 0.7, -1.95);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), rk); s.position.set(DS.x + 3.6 + Math.cos(a) * 0.5, 0.08, -0.6 + Math.sin(a) * 0.5); G.add(s); }
  G.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.receiveShadow = true; } });
  return G;
}
// ---------------- NEW: the queen's gifts: gold chest, spice jars + sacks, a bowl of gems (court-local around GF) ----------------
function buildGifts() {
  const G = new THREE.Group();
  const wood = lamT({color: '#8a5a2e'}), woodD = lamT({color: '#5a3818'});
  const gold = lamT({color: '#f2c23a', emissive: new THREE.Color('#6a4200')}), goldB = lamT({color: '#e8a82a', emissive: new THREE.Color('#5a3400')});
  // chest (open, lid tilted back) full of gold bars + coins
  const cx = G_CH[0], cz = G_CH[2];
  box(G, 1.0, 0.5, 0.62, wood, cx, 0.25, cz); box(G, 1.04, 0.07, 0.66, goldB, cx, 0.1, cz); box(G, 1.04, 0.07, 0.66, goldB, cx, 0.46, cz);
  const lid = new THREE.Group(); lid.position.set(cx, 0.5, cz - 0.31); G.add(lid);
  box(lid, 1.0, 0.08, 0.62, woodD, 0, 0.04, 0.31); lid.rotation.x = -1.9;
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), gold); b.position.set(cx - 0.32 + (i % 3) * 0.32, 0.52 + Math.floor(i / 3) * 0.06, cz - 0.18 + (i % 2) * 0.18); b.rotation.y = (i % 2) * 0.3; G.add(b); }
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 12), gold); c.position.set(cx - 0.5 + (i * 0.37) % 1.1, 0.01, cz + 0.42 + ((i * 0.23) % 0.3)); G.add(c); }
  // spices: three jars + two open sacks with coloured heaps
  const sx = G_SP[0], sz = G_SP[2];
  const jarM = [lamT({color: '#b8623a'}), lamT({color: '#2f7f6a'}), lamT({color: '#c98a3a'})];
  const prof = [[0.0, 0], [0.16, 0.02], [0.22, 0.16], [0.2, 0.36], [0.12, 0.46], [0.13, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
  for (const [i, dx, dz, s] of [[0, -0.45, -0.25, 1.2], [1, 0.0, -0.45, 1.5], [2, 0.42, -0.2, 1.05]] as [number, number, number, number][]) { const j = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), jarM[i]); j.scale.setScalar(s); j.position.set(sx + dx, 0, sz + dz); j.castShadow = true; G.add(j); }
  const sack = lamT({color: '#d8c09a'});
  const heap = [lamT({color: '#d8401c', emissive: new THREE.Color('#3a0a00')}), lamT({color: '#f0b020', emissive: new THREE.Color('#3a2400')}), lamT({color: '#8a4a22'})];
  for (const [i, dx, dz] of [[0, -0.3, 0.3], [1, 0.35, 0.35], [2, 0.0, 0.62]] as [number, number, number][]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.34, 14, 1, true), sack); s.position.set(sx + dx, 0.17, sz + dz); G.add(s);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 14), heap[i]); h.position.set(sx + dx, 0.42, sz + dz); G.add(h);
  }
  // cinnamon bundle
  for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), lamT({color: '#7a3a1a'})); c.rotation.z = Math.PI / 2; c.position.set(sx - 0.62, 0.04 + (k % 2) * 0.04, sz + 0.55 + k * 0.04); G.add(c); }
  // gems: a gold bowl on a low stand, heaped with coloured stones
  const gx = G_GM[0], gz = G_GM[2];
  box(G, 0.5, 0.35, 0.5, lamT({color: '#efe2c2'}), gx, 0.175, gz);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gold); bowl.position.set(gx, 0.62, gz); G.add(bowl);
  const gemC = ['#e0204a', '#20b060', '#2a6af0', '#a040e0', '#f0f0ff', '#ff8a20'];
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.05 + (i % 5) * 0.045; const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 + (i % 3) * 0.015, 0), new THREE.MeshLambertMaterial({color: gemC[i % 6], emissive: new THREE.Color(gemC[i % 6]).multiplyScalar(0.35)})); g.position.set(gx + Math.cos(a) * r, 0.6 + 0.03 * (i % 4) - r * 0.2, gz + Math.sin(a) * r); g.rotation.set(i, i * 0.7, 0); G.add(g); }
  for (let i = 0; i < 5; i++) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshLambertMaterial({color: gemC[i], emissive: new THREE.Color(gemC[i]).multiplyScalar(0.35)})); g.position.set(gx - 0.35 + i * 0.16, 0.04, gz + 0.42); G.add(g); }
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return G;
}
// ---------------- NEW: the king's table (street-local at TB) ----------------
function buildTable() {
  const G = new THREE.Group();
  const wood = lamT({color: '#7a4a24'}), cloth = lamT({color: '#f6ecd6'}), runner = lamT({color: '#5a2a8a'});
  const gold = lamT({color: '#f2c23a', emissive: new THREE.Color('#5a3a00')});
  box(G, 3.2, 0.08, 1.1, wood, 0, 0.72, 0); for (const [x, z] of [[-1.5, -0.45], [1.5, -0.45], [-1.5, 0.45], [1.5, 0.45]]) box(G, 0.1, 0.72, 0.1, wood, x, 0.36, z);
  box(G, 3.3, 0.02, 1.2, cloth, 0, 0.77, 0); box(G, 3.32, 0.025, 0.36, runner, 0, 0.785, 0);
  const bread = lamT({color: '#d8a050'}), meat = lamT({color: '#9a4a2a'}), grape = lamT({color: '#6a2a8a', emissive: new THREE.Color('#1a0022')}), fig = lamT({color: '#8a5a7a'}), app = lamT({color: '#d8302a', emissive: new THREE.Color('#300000')});
  const plate = (x: number, z: number) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.03, 18), gold); p.position.set(x, 0.81, z); G.add(p); };
  // bread loaves
  for (const [x, z] of [[-1.2, -0.2], [-0.95, 0.25]]) { plate(x, z); const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), bread); b.scale.set(1.2, 0.55, 0.9); b.position.set(x, 0.88, z); G.add(b); }
  // roast
  plate(0, 0); const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 6, 10), meat); r.rotation.z = Math.PI / 2; r.position.set(0, 0.92, 0); G.add(r);
  // grapes + figs + apples
  plate(0.7, 0.22); for (let i = 0; i < 12; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), grape); g.position.set(0.7 + ((i % 4) - 1.5) * 0.06, 0.85 + Math.floor(i / 4) * 0.05, 0.22 + ((i % 3) - 1) * 0.05); G.add(g); }
  plate(1.15, -0.2); for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), i % 2 ? fig : app); f.position.set(1.1 + (i % 3) * 0.08, 0.86 + Math.floor(i / 3) * 0.06, -0.2 + (i % 2) * 0.08); G.add(f); }
  // gold cups + a pitcher
  for (const [x, z] of [[-0.5, 0.35], [0.4, -0.35], [1.35, 0.35], [-1.45, 0.4]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.16, 12), gold); c.position.set(x, 0.88, z); G.add(c); }
  const pt = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.1, 0.02], [0.13, 0.14], [0.07, 0.3], [0.09, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)), 14), gold); pt.position.set(-0.45, 0.79, -0.3); G.add(pt);
  // lamps at the ends
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return G;
}

// ---------------- world ----------------
class ShebaWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  thr!: THREE.Group; gifts!: THREE.Group; table!: THREE.Group; desert!: THREE.Group;
  camels: Camel[] = [];
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const thr = buildThrone(); thr.position.set(TC.x, 0, TC.z); this.street.add(thr); this.thr = thr;
    this.gifts = buildGifts(); this.street.add(this.gifts);
    this.table = buildTable(); this.table.position.set(TB.x, 0, TB.z); this.street.add(this.table);
    this.desert = buildDesert(); this.street.add(this.desert);
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
    const blankets = ['#c2453f', '#2f6fb0', '#f2b92b', '#3f8f6a', '#7a3aa0'];
    for (let i = 0; i < 5; i++) { const c = makeCamel(11 + i * 7, blankets[i]); this.street.add(c); this.camels.push(c); }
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
    this.gifts.visible = st.gifts !== false;
    this.table.visible = !!st.table;
    // ---- camels ----
    const c = st.cara;
    this.camels.forEach((cm, i) => {
      const n = c?.n ?? 4;
      cm.visible = !!c && i < n;
      if (!c || !cm.visible) return;
      if (c.walk) {
        cm.position.set(c.x - c.dir * i * 3.1, 0, c.z + (i % 2) * 0.55 - (i > 0 ? 0.2 : 0));
      } else {
        cm.position.set(c.x - c.dir * i * 2.6, 0, c.z + (i % 2) * 1.2);
      }
      cm.rotation.y = c.dir > 0 ? 0 : Math.PI;
      setCamel(cm, {kneel: c.kneel ?? 0, walk: c.walk ? t * 5.2 + i * 1.3 : null, t, look: 0});
    });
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
  // hot desert: deep blue sky, warm sand light, long soft shadows
  desert: {lit: [1.7, 1.45, 1.15], shd: [0.62, 0.5, 0.82], tint: [1.03, 0.97, 0.92], side: [1.0, 0.9, 0.85], zen: [0.08, 0.32, 0.88], hor: [0.98, 0.86, 0.68], fog: '#f0d2a4', fogNear: 90, fogFar: 380,
    cloud: [1, 0.96, 0.9], cloudAmt: 0.45, sunCol: [1, 0.85, 0.55], sunAmt: 1.2, sunDir: [-0.5, 0.5, 0.6], sunPos: [-11, 13, 10], sat: 1.2},
  dusk: {lit: [1.65, 1.2, 0.9], shd: [0.55, 0.45, 0.8], tint: [1.04, 0.92, 0.86], side: [1.0, 0.8, 0.85], zen: [0.22, 0.25, 0.62], hor: [1.0, 0.62, 0.42], fog: '#e6a68a', fogNear: 60, fogFar: 320,
    cloud: [1.0, 0.7, 0.62], cloudAmt: 0.8, sunCol: [1, 0.6, 0.3], sunAmt: 1.4, sunDir: [0.6, 0.12, -0.6], sunPos: [14, 6, -10], sat: 1.2},
};
const GRADE_DAY: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.84, 0.95, 1], sat: [1.1, 1.2, 1.1], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.008, 0.006], vig: [0.16, 0.42]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new ShebaWorld(), []);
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
  const fs = Math.min(140, Math.floor(860 / Math.max(1, text.length * 0.66)));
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

export const ShebaEp: React.FC = () => {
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
