// Episode 48-josiah (STB 10 AM): Josiah and the lost book of the law (2 Kings 22:1-23:25), ~54 s, Formula v3.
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
import timing from '../../public/episodes/76-joash/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/76-joash/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const JA_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = JA_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  ath: {body: '#3a2a6a', body2: '#f1e2c0', long: 1.55, cape: '#8a1a2a', sash: '#e8b03a', hair: '#b8b4ac', lashes: true, old: true, crown: '#f2c23a'},
  athT: {body: '#3a2a6a', body2: '#f1e2c0', long: 1.55, cape: '#8a1a2a', hair: '#b8b4ac', lashes: true, old: true, crown: '#f2c23a', torn: true},
  aunt: {body: '#2f8f8a', body2: '#f1e2c0', long: 1.45, hood: '#f0e2c0', lashes: true, belt: '#e0b13a'},
  nurse: {body: '#c27a3f', body2: '#f1e2c0', long: 1.4, hood: '#e8d4b0', lashes: true, belt: '#5a4028'},
  priest: {body: '#2f5fb0', body2: '#ffffff', long: 1.45, sash: '#e8b03a', wrap: '#fbf6ea', beard: '#d8d4cc', mustache: '#d8d4cc', old: true},
  boy: {body: '#f4f0e6', body2: '#2f5fb0', long: 1.2, sash: '#2f5fb0', hair: '#2a1a12', scale: 0.66},
  boyK: {body: '#b8262f', body2: '#f3e3c3', long: 1.25, cape: '#5a2a8a', sash: '#e8b03a', hair: '#2a1a12', crown: '#f2c23a', scale: 0.66},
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
  sword?: {at: V3; flat?: boolean};
  table?: 'feast' | 'none';
  throne?: boolean; repair?: boolean; idols?: number; stage?: boolean; rack?: boolean;
  book?: number; bookN?: boolean;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, table: 'none', throne: true, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
// anchors by (line, word index): no prefix-match surprises
const WL: Record<number, {start: number}[]> = {};
for (const w of (TM as any).words) (WL[w.line] ??= []).push(w);
const T = (l: number, i = 0) => WL[l][i].start;

// --- placements (street-local space)
const TC = {x: -150, z: 0};
const RM = {x: 150, z: 0};
const TH = {x: TC.x, z: -4.2, y: 0.45};              // the throne
const GD = [{x: TC.x - 2.1, z: -2.4}, {x: TC.x + 2.3, z: -2.4}];
const ST = {x: TC.x - 1.7, z: -3.6, y: 0.5};          // the platform by the pillar (2 Kings 11:14)
const HS = {x: TC.x + 1.2, z: -5.0};                  // the hiding spot in the temple court
const SR = {x: TC.x + 1.9, z: -5.4};                  // King David's spears and shields (rack)
const RG = {x: TC.x + 0.3, z: -2.2};                  // the ring of spears
const BED = {x: 1.3, z: -2.2};                        // room-local
const AW = {x: TC.x + 3.0, z: 0.6};                   // Athaliah bursting into the court
const TZ = -0.5;
const LX = [-0.75, -1.45, -2.15, -2.85], RX = [0.75, 1.45, 2.15, 2.85];
const CROWD: [string, number, number][] = [['c2', -0.55, -2.3], ['c3', 0.35, -2.55], ['c4', 1.25, -2.2], ['c7', 2.15, -2.6], ['c0', -0.3, -1.0], ['c1', 0.45, -0.85], ['c5', 1.3, -1.05], ['c6', 2.2, -0.75]];
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const QUEEN = (o: Partial<CastSt> = {}) => who('ath', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'smug', look: 0, ...o});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {item: 'spear', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {item: 'spear', face: 'determined', look: -0.3, ...o})});
const CROWDS = (o: Partial<CastSt> = {}) => Object.assign({}, ...CROWD.map(([k, x, z], i) => who(k, TC.x + x, z, {face: i % 3 ? 'calm' : 'worried', look: -0.4 + (i % 4) * 0.1, ...o})));
// the ring: six guards behind and beside the boy, spears up, shields out
const RING = (o: Partial<CastSt> = {}, cx = RG.x, cz = RG.z) => Object.assign({}, ...['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].map((k, i) => {
  const a = Math.PI * (1.12 + i * 0.152); // 202..354 deg: the far half of the circle + the sides
  return who(k, cx + Math.cos(a) * 1.55, cz + Math.sin(a) * 1.1 - 0.15, {item: 'spearS', face: 'determined', look: Math.cos(a) < 0 ? 0.4 : -0.4, ...o});
}));
const HIDE = (o: {aunt?: Partial<CastSt>; nurse?: Partial<CastSt>; kid?: Partial<CastSt> | null} = {}) => ({
  ...who('aunt', HS.x - 0.55, HS.z + 0.1, {pose: 'peek', face: 'worried', look: -0.5, ...(o.aunt ?? {})}),
  ...who('nurse', HS.x + 0.3, HS.z, {pose: 'cradle', item: 'baby', face: 'calm', look: -0.2, ...(o.nurse ?? {})}),
  ...(o.kid ? who('boy', HS.x + 0.75, HS.z + 0.5, {face: 'grin', look: -0.3, ...o.kid}) : {}),
});
// cameras
const CLOSE = (t: number, a: number, b: number, p: {x: number; z: number}, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 2.8)]], [b, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d1 ?? 2.4)]]]) as V3,
  look: [p.x, o.ly ?? 1.25, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; d0?: number; d1?: number; roll?: number; ly?: number} = {}) => ({
  pos: kf(t, [[a, [TH.x + (o.dx ?? 0), 1.75, TH.z + (o.d0 ?? 3.0)]], [b, [TH.x + (o.dx ?? 0), 1.72, TH.z + (o.d1 ?? 2.5)]]]) as V3,
  look: [TH.x, o.ly ?? 1.45, TH.z] as V3, fov: 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A baby prince was hidden in the temple. (the aunt peeks out, the nurse hides the baby by a column)
const HOOK = (t: number, end = false): State => {
  const a = end ? T(12, 0) : 0, b = end ? T(12, 8) : T(0, 8);
  return base({throne: false, coc: 7, ref: end ? undefined : '2 KINGS 11:3',
    pop: end ? undefined : {sub: 'A BABY PRINCE', text: 'HIDDEN IN THE TEMPLE', k: 0.3 + t, color: '#ffd84a'},
    cam: {pos: kf(t, [[a, [HS.x + 0.2, 1.5, HS.z + 4.2]], [b, [HS.x + 0.15, 1.45, HS.z + 3.5]]]), look: [HS.x - 0.05, 1.15, HS.z], fov: 42, roll: end ? 0 : -3},
    cast: HIDE()});
};
sh(0, (t) => HOOK(t));
// ===== 0b. For six years. (close: the nurse hushing the baby)
sh(T(0, 8), (t) => base({throne: false, coc: 12, pop: popAt(t, T(0, 9), '6 YEARS', '#ffffff'),
  cam: CLOSE(t, T(0, 8), T(1, 0), {x: HS.x + 0.3, z: HS.z}, {dx: 0.35, d0: 2.6, d1: 2.3, roll: 3}),
  cast: HIDE({nurse: {pose: 'hush', face: 'worried'}})}));

// ===== 1. You see, his grandmother Athaliah (the queen on the throne)
sh(T(1, 0), (t) => base({coc: 5, ref: '2 KINGS 11:1', pop: popAt(t, T(1, 4), 'ATHALIAH', '#ff6a5a', 99, 'GRANDMA'),
  cam: {pos: kf(t, [[T(1, 0), [TC.x + 0.3, 2.0, TH.z + 6.6]], [T(1, 5), [TC.x + 0.2, 1.8, TH.z + 5.0]]]), look: [TH.x, 1.35, TH.z], fov: 46},
  cast: {...QUEEN({face: 'smug'}), ...GUARDS()}}));
// ===== 1b. wanted the throne so badly, (close: gripping the throne)
sh(T(1, 5), (t) => base({coc: 11, pop: popAt(t, T(1, 7), 'THE THRONE', '#ffd84a'),
  sparkle: {at: [TH.x, 2.0, TH.z + 0.1], k: k01(t, T(1, 6), T(1, 10)), s: 0.5},
  cam: KCLOSE(t, T(1, 5), T(1, 10), {dx: 0.3, d0: 3.2, d1: 2.8, roll: -2}),
  cast: {...QUEEN({pose: 'sitHold', face: 'smug', look: 0.2})}}));
// ===== 1c. she tried to wipe out the whole royal family. (she points; the guards march out)
sh(T(1, 10), (t) => {
  const k = k01(t, T(1, 12), T(2, 0));
  return base({coc: 6, shake: shakeAt(t, T(1, 16), 3, 0.5), pop: popAt(t, T(1, 16), 'THE WHOLE ROYAL FAMILY', '#ff6a5a'),
    cam: {pos: kf(t, [[T(1, 10), [TC.x + 0.4, 1.9, 4.6]], [T(2, 0), [TC.x + 0.3, 1.8, 3.8]]]), look: [TC.x, 1.3, -2.6], fov: 46, roll: 2},
    cast: {...who('ath', TH.x, TH.z + 0.7, {y: TH.y, pose: 'point', face: 'angry', look: 0.2}),
      ...who('g0', TC.x - 1.0 + k * 0.2, -2.2 + k * 2.4, {item: 'spear', motion: k > 0 ? 'walk' : 'none', face: 'determined', look: 0.3}),
      ...who('g1', TC.x + 1.0 - k * 0.2, -2.2 + k * 2.4, {item: 'spear', motion: k > 0 ? 'walk' : 'none', face: 'determined', look: -0.3})}});
});

// ===== 2. But his aunt grabbed baby Joash (night street: the aunt hurries with the baby)
sh(T(2, 0), (t) => {
  const k = k01(t, T(2, 0), T(2, 10));
  const x = lerp(3.2, 0.6, k);
  return base({loc: 'street', mood: 'night', coc: 7, ref: '2 KINGS 11:2', pop: popAt(t, T(2, 2), 'HIS AUNT', '#ffffff', T(2, 5)) ?? popAt(t, T(2, 5), 'BABY JOASH', '#ffd84a'),
    cam: {pos: [x + 0.2, 1.5, 6.4], look: [x - 0.3, 1.2, 2.0], fov: 44},
    cast: {...who('aunt', x - 0.55, 2.1, {pose: 'cradle', item: 'baby', motion: 'walk', face: 'worried', look: -0.5}),
      ...(t > T(2, 6) - 0.05 ? who('nurse', x + 0.55, 2.0, {motion: 'walk', face: 'scared', look: -0.5}) : {})}});
});
// ===== 2b. and his nurse, (close: the nurse takes the baby)
sh(T(2, 6), (t) => base({loc: 'street', mood: 'night', coc: 12, pop: popAt(t, T(2, 8), 'HIS NURSE', '#ffffff'),
  cam: CLOSE(t, T(2, 6), T(2, 10), {x: 0.15, z: 2.0}, {dx: 0.3, d0: 2.6, d1: 2.3, roll: -3}),
  cast: {...who('nurse', 0.15, 2.0, {pose: 'hush', item: 'baby', face: 'worried', look: -0.3}), ...who('aunt', -0.85, 2.15, {pose: 'peek', face: 'worried', look: -0.6})}}));
// ===== 2c. and hid them in a bedroom. (the room by lamplight, the bed)
sh(T(2, 10), (t) => base({loc: 'room', mood: 'dusk', coc: 6, pop: popAt(t, T(2, 13), 'A BEDROOM', '#ffd84a'),
  cam: {pos: kf(t, [[T(2, 10), [RM.x + 0.4, 1.55, RM.z + 2.7]], [T(3, 0), [RM.x + 0.35, 1.5, RM.z + 2.3]]]), look: [RM.x + 0.4, 1.1, RM.z - 1.3], fov: 46},
  cast: {...who('nurse', RM.x + 0.75, RM.z - 1.2, {pose: 'hush', item: 'baby', face: 'calm', look: 0.3}), ...who('aunt', RM.x - 0.25, RM.z - 0.9, {pose: 'hush', face: 'worried', look: 0.4})}}));

// ===== 3. Then inside the house of the Lord. (low angle up at the sanctuary, the women carry him in)
sh(T(3, 0), (t) => {
  const k = k01(t, T(3, 0), T(3, 7));
  return base({throne: false, coc: 1, rays: 0.4, ref: '2 KINGS 11:3', pop: popAt(t, T(3, 3), 'THE HOUSE OF THE LORD', '#ffd84a'),
    cam: {pos: kf(t, [[T(3, 0), [TC.x + 0.4, 1.0, 3.2]], [T(3, 7), [TC.x + 0.4, 1.3, 2.2]]]), look: [TC.x + 0.4, 3.6, -14], fov: 50, roll: 2},
    cast: {...who('aunt', TC.x + 0.1, lerp(-1.4, -2.6, k), {motion: 'walk', face: 'calm', look: 0.3}), ...who('nurse', TC.x + 0.95, lerp(-1.6, -2.8, k), {pose: 'cradle', item: 'baby', motion: 'walk', face: 'calm', look: -0.3})}});
});
// ===== 3b-d. Year one. Year two. Year six. (same corner of the court, the child grows)
const YEAR = (t: number, a: number, b: number, n: string, kid: Partial<CastSt> | null, dx: number, nurse: Partial<CastSt>) => base({throne: false, coc: 9, pop: popAt(t, a, n, '#ffd84a'),
  cam: CLOSE(t, a, b, {x: HS.x + 0.45, z: HS.z}, {dx, d0: 3.9, d1: 3.6, y: 1.35, ly: 1.05, fov: 42}),
  cast: HIDE({aunt: {pose: 'stand', face: 'grin', look: 0.4}, nurse, kid})});
sh(T(3, 7), (t) => YEAR(t, T(3, 7), T(3, 9), 'YEAR 1', null, 0.4, {pose: 'cradle', item: 'baby', face: 'grin'}));
sh(T(3, 9), (t) => YEAR(t, T(3, 9), T(3, 11), 'YEAR 2', {scale: 0.72, face: 'giggle', pose: 'wave'}, -0.3, {pose: 'welcome', item: '', face: 'laugh'}));
sh(T(3, 11), (t) => YEAR(t, T(3, 11), T(4, 0), 'YEAR 6', {scale: 1, face: 'grin', pose: 'stand'}, 0.3, {pose: 'stand', item: '', face: 'grin'}));

// ===== 4. And the whole time, Athaliah ruled the land. (the hall, sceptre)
sh(T(4, 0), (t) => base({coc: 4, ref: '2 KINGS 11:3', pop: popAt(t, T(4, 5), 'QUEEN ATHALIAH', '#ff6a5a'),
  cam: {pos: kf(t, [[T(4, 0), [TC.x - 0.3, 2.2, TH.z + 7.2]], [T(4, 8), [TC.x - 0.2, 1.9, TH.z + 5.8]]]), look: [TH.x, 1.45, TH.z], fov: 46},
  cast: {...QUEEN({pose: 'sitHold', item: 'sceptre', face: 'smug'}), ...GUARDS()}}));
// ===== 4b. She had no idea. (close: she laughs)
const NOIDEA = (t: number) => base({coc: 11, pop: popAt(t, T(4, 10), 'NO IDEA', '#ffffff'),
  cam: KCLOSE(t, T(4, 8), T(5, 0), {dx: -0.3, d0: 3.1, d1: 2.7, roll: 3}),
  cast: {...QUEEN({pose: 'sitHold', item: 'sceptre', face: 'laugh', look: 0.2})}});
sh(T(4, 8), NOIDEA);
// ===== 5. But here's the weird part. (freeze + gray + "?")
sh(T(5, 0), (t) => ({...NOIDEA(T(5, 0) - 0.05), pop: undefined, freeze: T(5, 0) - 0.05, gray: 1, question: k01(t, T(5, 3), T(5, 3) + 0.6)}));
// ===== 5b. In year seven, the priest (the old priest walks to the rack in the temple)
sh(T(5, 5), (t) => {
  const k = k01(t, T(5, 5), T(5, 10));
  return base({throne: false, rack: true, coc: 5, ref: '2 KINGS 11:4', pop: popAt(t, T(5, 6), 'YEAR 7', '#ffd84a'),
    cam: {pos: kf(t, [[T(5, 5), [SR.x - 0.7, 1.7, SR.z + 6.0]], [T(5, 10), [SR.x - 0.6, 1.65, SR.z + 5.2]]]), look: [SR.x - 0.7, 1.3, SR.z + 0.4], fov: 46},
    cast: {...who('priest', lerp(SR.x - 1.7, SR.x - 0.9, k), SR.z + 1.0, {motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'determined', look: 0.4})}});
});
// ===== 5c. handed the guards (the priest gives a spear to a guard)
sh(T(5, 10), (t) => base({throne: false, rack: true, coc: 8,
  cam: {pos: kf(t, [[T(5, 10), [SR.x - 0.3, 1.55, SR.z + 5.6]], [T(5, 13), [SR.x - 0.3, 1.5, SR.z + 5.1]]]), look: [SR.x - 0.32, 1.2, SR.z + 1.0], fov: 44},
  cast: {...who('priest', SR.x - 0.9, SR.z + 1.0, {pose: 'give', item: 'spear', face: 'determined', look: 0.4}), ...who('g0', SR.x + 0.25, SR.z + 1.15, {pose: 'reach', face: 'shock', look: -0.4})}}));
// ===== 5d. King David's own spears. (close on the rack; gold sparkle)
sh(T(5, 13), (t) => base({throne: false, rack: true, coc: 10, ref: '2 KINGS 11:10', pop: popAt(t, T(5, 14), "KING DAVID'S SPEARS", '#ffd84a'),
  sparkle: {at: [SR.x, 1.6, SR.z + 0.3], k: k01(t, T(5, 14), T(5, 17)), s: 0.8},
  cam: {pos: kf(t, [[T(5, 13), [SR.x + 0.3, 1.4, SR.z + 3.0]], [T(5, 17), [SR.x + 0.2, 1.45, SR.z + 2.5]]]), look: [SR.x, 1.3, SR.z], fov: 44, roll: -3},
  cast: {}}));
// ===== 5e. They had been stored in the temple. (wide: the guards armed, the sanctuary behind)
sh(T(5, 17), (t) => base({throne: false, rack: true, coc: 2, pop: popAt(t, T(5, 21), 'IN THE TEMPLE', '#ffd84a'),
  cam: {pos: kf(t, [[T(5, 17), [TC.x + 0.8, 3.0, 6.2]], [T(6, 0), [TC.x + 0.7, 2.6, 5.0]]]), look: [TC.x + 0.8, 1.6, -4.5], fov: 50},
  cast: {...who('priest', SR.x - 0.9, SR.z + 1.0, {pose: 'point', face: 'determined', look: 0.3}),
    ...who('g0', TC.x - 1.6, -2.4, {item: 'spearS', face: 'determined', look: 0.3}), ...who('g1', TC.x - 0.6, -2.0, {item: 'spearS', face: 'determined', look: 0.2}),
    ...who('g2', TC.x + 0.4, -2.2, {item: 'spearS', face: 'determined', look: 0}), ...who('g3', TC.x + 1.4, -2.0, {item: 'spearS', face: 'determined', look: -0.2})}}));

// ===== 6. The guards made a ring of spears (high wide: the ring around the boy)
sh(T(6, 0), (t) => base({throne: false, coc: 2, ref: '2 KINGS 11:8', pop: popAt(t, T(6, 4), 'A RING OF SPEARS', '#ffd84a'),
  cam: {pos: kf(t, [[T(6, 0), [RG.x + 0.2, 4.6, RG.z + 7.2]], [T(6, 7), [RG.x + 0.2, 3.9, RG.z + 6.0]]]), look: [RG.x, 0.9, RG.z - 0.3], fov: 46},
  cast: {...RING(), ...who('boy', RG.x, RG.z, {face: 'worried', look: 0})}}));
// ===== 6b. around a seven-year-old boy. (close on the boy inside the ring)
sh(T(6, 7), (t) => base({throne: false, coc: 9, ref: '2 KINGS 11:21', pop: popAt(t, T(6, 9), 'AGE 7', '#ffffff'),
  cam: CLOSE(t, T(6, 7), T(7, 0), RG, {dx: 0.2, d0: 3.2, d1: 2.8, y: 1.2, ly: 1.1, roll: 2}),
  cast: {...RING(), ...who('boy', RG.x, RG.z, {face: 'worried', look: 0.1})}}));

// ===== 7. The priest put the crown on his head. (the platform by the pillar)
const PLAT = (t: number, crowned: boolean, o: Partial<CastSt> = {}) => ({
  ...who(crowned ? 'boyK' : 'boy', ST.x, ST.z, {y: ST.y, face: crowned ? 'grin' : 'worried', look: 0.3, ...o}),
  ...who('priest', ST.x + 0.8, ST.z + 0.1, {y: ST.y, pose: crowned ? 'bless' : 'hold', item: crowned ? '' : 'crownH', face: 'grin', look: -0.4}),
});
sh(T(7, 0), (t) => {
  const crowned = t >= T(7, 4);
  return base({throne: false, stage: true, coc: 9, ref: '2 KINGS 11:12', pop: popAt(t, T(7, 4), 'THE CROWN', '#ffd84a'), shake: shakeAt(t, T(7, 4), 3, 0.3),
    sparkle: {at: [ST.x, ST.y + 1.45, ST.z + 0.1], k: k01(t, T(7, 4), T(7, 8)), s: 0.5},
    cam: CLOSE(t, T(7, 0), T(7, 8), {x: ST.x + 0.55, z: ST.z}, {dx: 0.2, d0: 3.8, d1: 3.3, y: 1.75, ly: 1.55}),
    cast: PLAT(t, crowned)});
});
// ===== 7b. And the people clapped and shouted, (wide: the crowd cheers before the platform)
sh(T(7, 8), (t) => base({throne: false, stage: true, coc: 1, pop: popAt(t, T(7, 11), 'CLAP! CLAP!', '#ffffff'),
  cam: {pos: kf(t, [[T(7, 8), [TC.x + 0.1, 3.0, 7.4]], [T(8, 0), [TC.x + 0.0, 2.7, 6.4]]]), look: [TC.x - 0.4, 1.3, -2.4], fov: 52},
  cast: {...PLAT(t, true, {pose: 'wave'}), ...CROWDS({pose: 'cheer', face: 'laugh'})}}));
// ===== 8. [crowd] God save the king! (close on the crowd shouting)
sh(T(8, 0), (t) => base({throne: false, stage: true, coc: 10, ref: '2 KINGS 11:12', pop: popAt(t, T(8, 0), 'GOD SAVE THE KING!', '#ffd84a'), shake: shakeAt(t, T(8, 0), 2, 0.4),
  cam: CLOSE(t, T(8, 0), T(9, 0), {x: TC.x + 0.4, z: -0.95}, {dx: 0.2, d0: 3.0, d1: 2.6, y: 1.3, ly: 1.05, roll: -2}),
  cast: {...CROWDS({pose: 'cheer', face: 'laugh', talk: 0.5 + 0.4 * Math.sin(t * 19)})}}));

// ===== 9. Athaliah heard the noise (the queen on her throne, startled)
sh(T(9, 0), (t) => base({coc: 11, ref: '2 KINGS 11:13', shake: shakeAt(t, T(9, 3), 3, 0.4),
  cam: KCLOSE(t, T(9, 0), T(9, 4), {dx: 0.3, d0: 3.0, d1: 2.6, roll: -3}),
  cast: {...QUEEN({pose: 'scared', face: 'shock', look: 0.5})}}));
// ===== 9b. and ran into the temple. (she storms in past the crowd)
sh(T(9, 4), (t) => {
  const k = k01(t, T(9, 4), T(9, 9));
  return base({throne: false, stage: true, coc: 4,
    cam: {pos: [lerp(AW.x + 1.2, AW.x + 0.2, k), 1.7, AW.z + 5.2], look: [lerp(AW.x + 0.9, AW.x - 0.6, k), 1.3, AW.z - 1.0], fov: 48},
    cast: {...who('ath', lerp(AW.x + 1.6, AW.x, k), AW.z, {motion: k < 1 ? 'walk' : 'none', face: 'angry', look: -0.5}), ...PLAT(t, true), ...CROWDS({face: 'shock'})}});
});
// ===== 9c. She tore her clothes (close: the rip)
sh(T(9, 9), (t) => {
  const torn = t >= T(9, 10);
  return base({throne: false, stage: true, coc: 11, ref: '2 KINGS 11:14', shake: shakeAt(t, T(9, 10), 2.5, 0.8), pop: popAt(t, T(9, 10), 'RIIIP!', '#ff6a5a'),
    cam: CLOSE(t, T(9, 9), T(10, 0), AW, {dx: -0.3, d0: 2.7, d1: 2.35, roll: 4}),
    cast: {...who(torn ? 'athT' : 'ath', AW.x, AW.z, {pose: torn ? 'grip' : 'fists', face: torn ? 'yell' : 'angry', look: -0.3})}});
});
// ===== 10. [athaliah] Treason! Treason!
sh(T(10, 0), (t) => base({throne: false, stage: true, coc: 12, shake: Math.max(shakeAt(t, T(10, 0), 2.5, 0.6), shakeAt(t, T(10, 1), 2.5, 0.8)),
  pop: t >= T(10, 1) ? {text: 'TREASON!', sub: 'TREASON!', k: k01(t, T(10, 1), T(10, 1) + 0.6), color: '#ff6a5a'} : popAt(t, T(10, 0), 'TREASON!', '#ff6a5a'),
  cam: CLOSE(t, T(10, 0), T(11, 0), AW, {dx: 0.25, d0: 2.4, d1: 2.1, roll: -4}),
  cast: {...who('athT', AW.x, AW.z, {pose: 'point', face: 'yell', talk: talk(t), look: -0.4})}}));
// ===== 11. But she was the one who stole the throne. (gray memory: her on the stolen throne)
sh(T(11, 0), (t) => base({coc: 6, gray: 0.85, pop: popAt(t, T(11, 6), 'SHE STOLE THE THRONE', '#ff6a5a'),
  cam: {pos: kf(t, [[T(11, 0), [TC.x + 0.2, 1.8, TH.z + 4.0]], [T(11, 9), [TC.x + 0.15, 1.75, TH.z + 3.3]]]), look: [TH.x, 1.4, TH.z], fov: 44},
  cast: {...QUEEN({pose: 'sitHold', item: 'sceptre', face: 'smug'}), ...GUARDS()}}));
// ===== 11b. And her reign ended that day. (the guards lead her out of the temple court)
sh(T(11, 9), (t) => {
  const k = k01(t, T(11, 9), T(12, 0));
  const x = lerp(AW.x, AW.x + 2.2, k);
  return base({throne: false, coc: 4, ref: '2 KINGS 11:16', pop: popAt(t, T(11, 11), 'HER REIGN: OVER', '#ffffff'),
    cam: {pos: [AW.x + 0.6, 1.7, AW.z + 5.2], look: [x - 0.2, 1.25, AW.z], fov: 46},
    cast: {...who('athT', x, AW.z, {pose: 'grip', motion: 'walk', face: 'sad', look: 0.5}),
      ...who('g2', x - 1.0, AW.z - 0.9, {item: 'spearS', motion: 'walk', face: 'determined', look: 0.5}), ...who('g3', x + 1.0, AW.z - 1.0, {item: 'spearS', motion: 'walk', face: 'determined', look: 0.5})}});
});

// ===== 12. A baby prince was hidden in the temple (callback: the hook framing)
sh(T(12, 0), (t) => HOOK(t, true));
// ===== 12b. for six years. (the boy at six beside the women)
sh(T(12, 8), (t) => ({...YEAR(t, T(12, 8), T(12, 11), '6 YEARS', {scale: 1, face: 'grin', pose: 'wave'}, 0.2, {pose: 'stand', item: '', face: 'grin'})}));
// ===== 12c. Then he walked out, (the young king walks through the court inside his ring of guards, the crowd bows)
sh(T(12, 11), (t) => {
  const k = k01(t, T(12, 11), T(12, 15));
  const z = lerp(-2.6, -0.6, k);
  return base({throne: false, coc: 3, ref: '2 KINGS 11:19',
    cam: {pos: [TC.x + 0.4, 1.9, z + 5.6], look: [TC.x + 0.3, 1.0, z - 0.2], fov: 46},
    cast: {...who('boyK', TC.x + 0.3, z, {motion: 'walk', face: 'grin', look: 0}), ...RING({motion: 'walk'}, TC.x + 0.3, z),
      ...who('priest', TC.x - 1.3, z + 0.9, {motion: 'walk', face: 'grin', look: 0.3}), ...who('c2', TC.x + 2.1, z + 1.4, {pose: 'cheer', face: 'laugh', look: -0.4})}});
});
// ===== 12d. and sat on the throne. (the hall, the boy king on the big throne; pull back)
sh(T(12, 15), (t) => {
  const k = sstep(k01(t, T(12, 15), END));
  return base({coc: lerp(6, 1, k), rays: 0.3 + 0.3 * k, pop: popAt(t, T(12, 17), 'KING JOASH', '#ffd84a'),
    sparkle: {at: [TH.x, 1.7, TH.z + 0.1], k: k01(t, T(12, 16), T(12, 16) + 1.4), s: 0.5},
    cam: {pos: lerp3([TC.x + 0.2, 1.5, TH.z + 3.6], [TC.x + 0.3, 2.2, TH.z + 6.6], k), look: lerp3([TH.x, 1.15, TH.z], [TH.x, 1.3, TH.z], k), fov: lerp(42, 48, k)},
    cast: {...who('boyK', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'grin', look: 0}), ...GUARDS(), ...who('priest', TH.x + 1.5, TH.z + 1.2, {face: 'grin', look: -0.4})}});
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

// ---------------- NEW: temple repairs, idols, the king's platform (street-local, in the court) ----------------
// King David's spears and shields, kept in the temple (2 Kings 11:10): a cedar rack with spears + round shields (street-local, at SR)
function buildRack() {
  const G = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({color: '#8a5a2e'}), shaft = new THREE.MeshLambertMaterial({color: '#b07a44'}), steel = new THREE.MeshLambertMaterial({color: '#dfe6ee', emissive: new THREE.Color('#1a2028')});
  const red = new THREE.MeshLambertMaterial({color: '#b8262f'}), gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')});
  for (const dx of [-1.25, 1.25]) box(G, 0.14, 2.5, 0.14, wood, SR.x + dx, 1.25, SR.z - 0.3);
  for (const y of [0.35, 2.3]) box(G, 2.64, 0.12, 0.16, wood, SR.x, y, SR.z - 0.3);
  for (let i = 0; i < 6; i++) {
    const x = SR.x - 1.0 + i * 0.4;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.7, 6), shaft); s.position.set(x, 1.35, SR.z - 0.12); s.rotation.z = 0.04 * (i - 2.5); G.add(s);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 4), steel); h.position.set(x - 0.055 * (i - 2.5), 2.86, SR.z - 0.12); G.add(h);
  }
  for (let i = 0; i < 3; i++) {
    const x = SR.x - 0.8 + i * 0.8;
    const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 24), red); sh2.rotation.x = Math.PI / 2; sh2.position.set(x, 1.2, SR.z + 0.05); G.add(sh2);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 6, 24), gold); rim.position.set(x, 1.2, SR.z + 0.09); G.add(rim);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), gold); boss.position.set(x, 1.2, SR.z + 0.09); G.add(boss);
  }
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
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
  box(G, 0.12, 1.1, 1.2, gold, BED.x - 1.16, 0.55, BED.z);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}
function buildStage() {
  const G = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({color: '#efe2c2'}), gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')}), red = new THREE.MeshLambertMaterial({color: '#b8262f'});
  box(G, 2.0, 0.5, 1.6, stone, ST.x, 0.25, ST.z); box(G, 2.1, 0.05, 1.7, gold, ST.x, 0.51, ST.z); box(G, 1.2, 0.25, 0.5, stone, ST.x, 0.12, ST.z + 1.0);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.4, 16), stone); p.position.set(ST.x - 0.75, 2.7, ST.z - 0.55); G.add(p);
  box(G, 0.8, 0.2, 0.8, gold, ST.x - 0.75, 4.95, ST.z - 0.55);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), red); rug.rotation.x = -Math.PI / 2; rug.position.set(ST.x, 0.53, ST.z); G.add(rug);
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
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
  thr!: THREE.Group; rackG!: THREE.Group; stageG!: THREE.Group;
  feastL!: THREE.Group; vegL!: THREE.Group; tableG!: THREE.Group;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches, cushions and rugs in the middle of the court
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const thr = buildThrone(); thr.position.set(TC.x, 0, TC.z); this.street.add(thr); this.thr = thr;
    this.rackG = buildRack(); this.street.add(this.rackG);
    this.stageG = buildStage(); this.street.add(this.stageG);
    // the dining room: locations9 room in day light with the widow's vessels hidden, plus the feast table
    const room = buildRoom(glowTex()); room.position.set(RM.x, 0, RM.z); this.street.add(room);
    const ud = room.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (ud[k]) ud[k].visible = false;
    room.traverse((o) => { o.castShadow = false; });
    room.add(buildBed()); const tb = buildTable(); room.add(tb.G); this.tableG = tb.G; this.feastL = tb.feastL; this.vegL = tb.vegL;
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
    this.thr.visible = st.throne !== false; this.rackG.visible = !!st.rack; this.stageG.visible = !!st.stage;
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
// the book card (2 Kings 22:8): an old scroll of the law, dusty, with a stamp
const BookCard: React.FC<{k: number; n: boolean}> = ({k, n}) => {
  const sc = 0.7 + 0.3 * sstep(k);
  const lines = Array.from({length: 7});
  return (
    <div style={{position: 'absolute', left: 140, top: 500, width: 800, height: 640, opacity: Math.min(1, k * 2), transform: 'scale(' + sc + ') rotate(-2deg)', transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', left: 30, top: 0, width: 740, height: 640, background: 'linear-gradient(180deg,#f3e2bc,#dcc290)', border: '8px solid #141014', borderRadius: 10, boxShadow: '0 14px 0 rgba(0,0,0,0.3)', overflow: 'hidden'}}>
        <div style={{textAlign: 'center', marginTop: 24, fontFamily: 'Poppins', fontWeight: 700, fontSize: 52, color: '#2f5fb0'}}>THE BOOK OF THE LAW</div>
        <div style={{margin: '14px 50px 6px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: '#3a2a1a'}}>"I have found the book of the law in the house of the LORD."</div>
        <div style={{margin: '0 50px 12px', fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, color: '#6a5038'}}>2 KINGS 22:8</div>
        {lines.map((_, i) => <div key={i} style={{height: 11, margin: '15px 56px', width: 600 - ((i * 53) % 140), background: '#8a7050', borderRadius: 6, opacity: 0.5}} />)}
        {[[90, 120], [620, 90], [180, 520], [560, 470], [380, 300]].map(([x, y], i) => <div key={'d' + i} style={{position: 'absolute', left: x, top: y, width: 120, height: 70, borderRadius: '50%', background: 'rgba(120,96,60,0.28)', filter: 'blur(8px)'}} />)}
      </div>
      {[0, 770].map((x) => <div key={x} style={{position: 'absolute', left: x, top: -20, width: 30, height: 680, background: '#b07a40', border: '7px solid #141014', borderRadius: 14}} />)}
      {n ? <div style={{position: 'absolute', left: 80, top: 400, padding: '16px 30px', background: '#fff', border: '9px solid #c0222a', borderRadius: 18, transform: 'rotate(-7deg)', fontFamily: 'Poppins', fontWeight: 700, fontSize: 54, color: '#c0222a', whiteSpace: 'nowrap'}}>LOST IN GOD'S HOUSE</div> : null}
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const JoashEp: React.FC = () => {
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
      {s.book !== undefined ? <BookCard k={s.book} n={!!s.bookN} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
