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
import timing from '../../public/episodes/48-josiah/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/48-josiah/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const JO_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = JO_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  king: {body: '#b8262f', body2: '#f3e3c3', long: 1.5, cape: '#5a2a8a', sash: '#e8b03a', hair: '#2a1a12', beard: '#2a1a12', mustache: '#2a1a12', crown: '#f2c23a'},
  kingT: {body: '#b8262f', body2: '#f3e3c3', long: 1.5, cape: '#5a2a8a', hair: '#2a1a12', beard: '#2a1a12', mustache: '#2a1a12', crown: '#f2c23a', torn: true},
  boy: {body: '#b8262f', body2: '#f3e3c3', long: 1.3, cape: '#5a2a8a', sash: '#e8b03a', hair: '#2a1a12', crown: '#f2c23a', scale: 0.72},
  shaphan: {body: '#3f8f8a', body2: '#f1e2c0', long: 1.35, belt: '#e0b13a', cap: '#3f8f8a', hair: '#2c1a17', mustache: '#2c1a17'},
  hilkiah: {body: '#2f5fb0', body2: '#ffffff', long: 1.45, sash: '#e8b03a', wrap: '#fbf6ea', beard: '#d8d4cc', mustache: '#d8d4cc', old: true},
  huldah: {body: '#8a4a9a', body2: '#f1e2c0', long: 1.45, hood: '#e8d4b0', lashes: true, belt: '#e0b13a'},
  g0: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', mustache: '#3b2a20'},
  g1: {body: '#8a3a2a', body2: '#e8d4a8', long: 1.2, belt: '#5a4028', helm: '#a8a8b8', plume: '#b8262f', beard: '#2c1a17'},
  w0: {body: '#c27a3f', body2: '#f1e2c0', long: 1.1, belt: '#5a4028', bandana: '#d8321e', beard: '#3b2a20'},
  w1: {body: '#6a8a3a', body2: '#f1e2c0', long: 1.1, stripes: true, belt: '#5a4028', bandana: '#2f6fd0', mustache: '#2c1a17'},
  w2: {body: '#9a7a5a', body2: '#e8d4a8', long: 1.1, belt: '#3b2a20', bandana: '#e0b13a', beard: '#5a3b26'},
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
  throne?: boolean; repair?: boolean; idols?: number; stage?: boolean;
  book?: number; bookN?: boolean;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hall', mood: 'day', shake: 0, coc: 0, cast: {}, table: 'none', throne: true, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space)
const TC = {x: -150, z: 0};
const RM = {x: 150, z: 0};
const TH = {x: TC.x, z: -4.2, y: 0.45};              // the king on his throne
const GD = [{x: TC.x - 2.1, z: -2.4}, {x: TC.x + 2.3, z: -2.4}];
const KG = {x: TC.x - 0.45, z: -1.9};                 // the king standing in front of the dais
const SP = {x: TC.x + 0.85, z: -1.45};                // Shaphan reading to him
const HK = {x: TC.x + 0.3, z: -2.6};                  // Hilkiah finding the scroll in the court
const RB = {x: TC.x + 0.85, z: -3.3};                 // the rubble heap
const WK = [{x: TC.x - 1.7, z: -1.6}, {x: TC.x - 0.4, z: -0.6}, {x: TC.x + 1.8, z: -1.5}];
const ST = {x: TC.x - 1.7, z: -3.6, y: 0.5};          // the king on the platform by the pillar (reading to everyone)
const HD = {x: 8.2, z: 1.0};                          // Huldah at her door (street)
const TZ = -0.5;
const LX = [-0.75, -1.45, -2.15, -2.85], RX = [0.75, 1.45, 2.15, 2.85];
const CROWD: [string, number, number][] = [['c2', -0.55, -2.3], ['c3', 0.35, -2.55], ['c4', 1.25, -2.2], ['c7', 2.15, -2.6], ['c0', -0.3, -1.0], ['c1', 0.45, -0.85], ['c5', 1.3, -1.05], ['c6', 2.2, -0.75]];
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const KING = (o: Partial<CastSt> = {}) => who('king', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'calm', look: 0, ...o});
const GUARDS = (o: Partial<CastSt> = {}) => ({...who('g0', GD[0].x, GD[0].z, {pose: 'hold', face: 'determined', look: 0.3, ...o}), ...who('g1', GD[1].x, GD[1].z, {pose: 'cross', face: 'determined', look: -0.3, ...o})});
const KSTAND = (torn: boolean, o: Partial<CastSt> = {}) => who(torn ? 'kingT' : 'king', KG.x, KG.z, {pose: 'stand', face: 'worried', look: 0.4, ...o});
const SHAPHAN = (o: Partial<CastSt> = {}) => who('shaphan', SP.x, SP.z, {pose: 'hold', item: 'scroll', face: 'calm', look: -0.4, ...o});
const WORKERS = (t: number) => ({
  ...who('w0', WK[0].x, WK[0].z, {pose: 'point', item: 'hammer', face: 'determined', look: 0.3}),
  ...who('w1', WK[1].x + Math.sin(t * 0.9) * 0.6, WK[1].z, {pose: 'hold2', item: 'plank', motion: 'walk', face: 'calm', look: 0.2}),
  ...who('w2', WK[2].x, WK[2].z, {pose: 'hold2', item: 'stone', face: 'determined', look: -0.3}),
});
const CROWDS = (o: Partial<CastSt> = {}) => Object.assign({}, ...CROWD.map(([k, x, z], i) => who(k, TC.x + x, z, {face: i % 3 ? 'calm' : 'worried', look: -0.4 + (i % 4) * 0.1, ...o})));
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
// ===== 0. HOOK: A king tore his clothes. (hall: Josiah, robe ripped down the front, hands up in grief)
const HOOK = (t: number, end = false): State => {
  const a = end ? W('13:A') : 0, b = end ? W('13:because') : W('0:Because');
  return base({coc: 8, ref: end ? undefined : '2 KINGS 22:11', shake: end ? 0 : shakeAt(t, 0, 2.5, 0.5),
    pop: end ? popAt(t, W('13:tore'), 'TORE HIS CLOTHES', '#ff6a5a') : {sub: 'A KING', text: 'TORE HIS CLOTHES', k: 0.3 + t, color: '#ff6a5a'},
    cam: {pos: kf(t, [[a, [KG.x + 0.35, 1.5, KG.z + 3.3]], [b, [KG.x + 0.3, 1.48, KG.z + 2.7]]]), look: [KG.x + 0.05, 1.22, KG.z], fov: 42, roll: end ? 0 : -3},
    cast: {...KSTAND(true, {pose: 'grip', face: 'sad', look: 0.2})}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. Because someone read him a book. (two-shot: the scribe reads from the scroll, the king listens)
const READ = (t: number, a: number, b: number, torn: boolean, ref?: string) => base({coc: 6, ref,
  cam: {pos: kf(t, [[a, [TC.x + 0.25, 1.6, KG.z + 4.6]], [b, [TC.x + 0.15, 1.55, KG.z + 3.9]]]), look: [TC.x + 0.2, 1.2, KG.z + 0.1], fov: 44},
  cast: {...KSTAND(torn, {face: torn ? 'sad' : 'worried', look: 0.5}), ...SHAPHAN({talk: talk(t), look: -0.5}), ...GUARDS()}});
sh(W('0:Because'), (t) => ({...READ(t, W('0:Because'), W('1:You'), false), pop: popAt(t, W('0:book'), 'A BOOK', '#ffd84a')}));

// ===== 1. You see, Josiah became king of Judah (the boy on the big throne)
sh(W('1:You'), (t) => base({coc: 5, ref: '2 KINGS 22:1', pop: popAt(t, W('1:Josiah'), 'JOSIAH', '#ffd84a'),
  sparkle: {at: [TH.x, 1.55, TH.z + 0.1], k: k01(t, W('1:king'), W('1:Judah') + 0.3), s: 0.5},
  cam: {pos: kf(t, [[W('1:You'), [TC.x + 0.3, 2.0, TH.z + 6.2]], [W('1:just'), [TC.x + 0.2, 1.7, TH.z + 4.4]]]), look: [TH.x, 1.1, TH.z], fov: 46},
  cast: {...who('boy', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'grin', look: 0.1}), ...GUARDS()}}));
// ===== 1b. at just eight years old. (close: the little king, crown slipping)
sh(W('1:just'), (t) => base({coc: 11, pop: popAt(t, W('1:eight'), 'AGE 8', '#ffffff'),
  cam: {pos: kf(t, [[W('1:just'), [TH.x + 0.3, 1.3, TH.z + 2.6]], [W('2:At'), [TH.x + 0.25, 1.28, TH.z + 2.2]]]), look: [TH.x, 1.05, TH.z], fov: 40, roll: 3},
  cast: {...who('boy', TH.x, TH.z, {y: TH.y, pose: 'sit', face: 'giggle', look: 0.2})}}));
// ===== 2. At twenty-six, (the grown king on the same throne)
sh(W('2:At'), (t) => base({coc: 10, ref: '2 KINGS 22:3', pop: popAt(t, W('2:twenty'), 'AGE 26', '#ffd84a'),
  cam: KCLOSE(t, W('2:At'), W('2:he'), {dx: -0.3, d0: 3.2, d1: 2.8, roll: -2}),
  cast: {...KING({face: 'determined', look: 0.2})}}));
// ===== 2b. he sent money (the king hands a purse to the scribe)
sh(W('2:he'), (t) => base({coc: 6, sparkle: {at: [TH.x + 0.7, 1.1, TH.z + 0.6], k: k01(t, W('2:money'), W('2:repair') + 0.2), s: 0.4},
  cam: {pos: kf(t, [[W('2:he'), [TH.x + 0.9, 1.7, TH.z + 6.0]], [W('2:repair'), [TH.x + 0.8, 1.65, TH.z + 5.3]]]), look: [TH.x + 0.65, 1.15, TH.z + 0.7], fov: 46},
  cast: {...KING({pose: 'give', item: 'purse', face: 'calm', look: 0.4}), ...who('shaphan', TH.x + 1.35, TH.z + 1.5, {pose: 'reach', face: 'calm', look: -0.5})}}));
// ===== 2c. to repair God's temple. (the temple court wide: scaffolds, timber, stone)
sh(W('2:repair'), (t) => base({throne: false, repair: true, coc: 1, pop: popAt(t, W('2:temple'), "GOD'S TEMPLE", '#ffd84a'),
  cam: {pos: kf(t, [[W('2:repair'), [TC.x + 0.5, 4.2, 8.5]], [W('2:Carpenters'), [TC.x + 0.4, 3.4, 6.6]]]), look: [TC.x, 2.2, -6], fov: 50},
  cast: {...WORKERS(t)}}));
// ===== 2d. Carpenters. Builders. Masons. (three quick inserts, one per trade)
sh(W('2:Carpenters'), (t) => base({throne: false, repair: true, coc: 11, pop: popAt(t, W('2:Carpenters'), 'CARPENTERS', '#ffffff'),
  cam: CLOSE(t, W('2:Carpenters'), W('2:Builders'), WK[0], {dx: 0.4, d0: 2.7, d1: 2.4, roll: 3}),
  cast: {...WORKERS(t)}}));
sh(W('2:Builders'), (t) => base({throne: false, repair: true, coc: 11, pop: popAt(t, W('2:Builders'), 'BUILDERS', '#ffffff'),
  cam: CLOSE(t, W('2:Builders'), W('2:Masons'), {x: WK[1].x + Math.sin(t * 0.9) * 0.6, z: WK[1].z}, {dx: -0.3, d0: 3.0, d1: 2.7, roll: -3}),
  cast: {...WORKERS(t)}}));
sh(W('2:Masons'), (t) => base({throne: false, repair: true, coc: 11, pop: popAt(t, W('2:Masons'), 'MASONS', '#ffffff'),
  cam: CLOSE(t, W('2:Masons'), W('3:And'), WK[2], {dx: -0.4, d0: 2.7, d1: 2.4, roll: 2}),
  cast: {...WORKERS(t)}}));
// ===== 3. And during the repairs, (wide: the work going on, the high priest walking through the rubble)
sh(W('3:And'), (t) => base({throne: false, repair: true, coc: 3,
  cam: {pos: kf(t, [[W('3:And'), [TC.x - 0.6, 2.4, 6.2]], [W('3:high'), [TC.x - 0.2, 2.1, 4.8]]]), look: [TC.x + 0.1, 1.2, -2.2], fov: 48},
  cast: {...WORKERS(t), ...who('hilkiah', HK.x - 0.9 + k01(t, W('3:And'), W('3:high')) * 0.9, HK.z, {motion: 'walk', face: 'calm', look: 0.4})}}));
// ===== 3b. the high priest found a scroll. (close: he kneels at the rubble and lifts a dusty scroll; sparkle)
sh(W('3:high'), (t) => base({throne: false, repair: true, coc: 12, ref: '2 KINGS 22:8', pop: popAt(t, W('3:scroll'), 'A SCROLL', '#ffd84a'),
  sparkle: {at: [HK.x + 0.25, 0.9, HK.z + 0.2], k: k01(t, W('3:found'), W('4:I') + 0.1), s: 0.6},
  cam: CLOSE(t, W('3:high'), W('4:I'), HK, {dx: 0.6, d0: 2.8, d1: 2.4, y: 1.25, ly: 0.95}),
  cast: {...who('hilkiah', HK.x, HK.z, {pose: t < W('3:found') ? 'kneelReach' : 'kneel', item: t < W('3:found') ? '' : 'scroll', face: t < W('3:found') ? 'calm' : 'shock', look: 0.2})}}));
// ===== 4. [hilkiah] I have found the book of the law (he holds it up to the scribe)
sh(W('4:I'), (t) => base({throne: false, repair: true, coc: 8, pop: popAt(t, W('4:law'), 'THE BOOK OF THE LAW', '#ffd84a'),
  cam: {pos: kf(t, [[W('4:I'), [HK.x + 0.4, 1.55, HK.z + 4.0]], [W('4:house'), [HK.x + 0.35, 1.5, HK.z + 3.5]]]), look: [HK.x + 0.45, 1.25, HK.z], fov: 44},
  cast: {...who('hilkiah', HK.x, HK.z, {pose: 'hold', item: 'scroll', face: 'grin', talk: talk(t), look: 0.5}), ...who('shaphan', HK.x + 1.05, HK.z + 0.2, {face: 'shock', look: -0.5})}}));
// ===== 4b. in the house of the LORD. (low angle up at the sanctuary)
sh(W('4:house'), (t) => base({throne: false, repair: true, coc: 1, rays: 0.35,
  cam: {pos: kf(t, [[W('4:house'), [TC.x + 0.2, 0.9, 1.5]], [W('5:The'), [TC.x + 0.2, 1.3, 0.4]]]), look: [TC.x, 4.2, -14], fov: 50, roll: 3},
  cast: {...who('hilkiah', HK.x, HK.z, {pose: 'hold', item: 'scroll', face: 'grin', talk: talk(t), look: 0.2})}}));
// ===== 5. The scribe carried it to the palace. (Shaphan hurries up the red runner toward the throne)
sh(W('5:The'), (t) => {
  const z = lerp(SP.z + 3.0, SP.z, sstep(k01(t, W('5:The'), W('5:And'))));
  return base({coc: 5, pop: popAt(t, W('5:palace'), 'THE PALACE', '#ffd84a'),
    cam: {pos: kf(t, [[W('5:The'), [SP.x + 0.6, 1.7, z + 3.4]], [W('5:And'), [SP.x + 0.3, 1.8, SP.z + 4.4]]]), look: [TC.x + 0.2, 1.3, (z + TH.z) / 2], fov: 48},
    cast: {...who('shaphan', SP.x, z, {pose: 'hold', item: 'scroll', motion: 'walk', face: 'determined', look: -0.2}), ...KING({face: 'calm'}), ...GUARDS()}});
});
// ===== 5b. And read it out loud to the king. (two-shot reading)
sh(W('5:And'), (t) => ({...READ(t, W('5:And'), W('6:But'), false, '2 KINGS 22:10'), pop: popAt(t, W('5:loud'), 'OUT LOUD', '#ffffff')}));
// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(W('6:But'), (t) => ({...READ(W('6:But') - 0.05, W('5:And'), W('6:But'), false), freeze: W('6:But') - 0.05, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. This was God's own law. (the book card over the blurred court)
sh(W('6:This'), (t) => base({throne: false, repair: true, coc: 16, ref: '2 KINGS 22:8', book: k01(t, W('6:This'), W('6:This') + 0.5), bookN: t > W('6:lost'),
  cam: {pos: [HK.x + 0.4, 1.6, HK.z + 3.6 - (t - W('6:This')) * 0.1], look: [HK.x + 0.4, 1.3, HK.z], fov: 42},
  cast: {...who('hilkiah', HK.x, HK.z, {pose: 'hold', item: 'scroll', face: 'calm', look: 0.3})}}));
// ===== 6c. inside God's own house. (high wide over the court and sanctuary)
sh(W('6:inside'), (t) => base({throne: false, repair: true, coc: 0, pop: popAt(t, W('6:house'), "GOD'S OWN HOUSE", '#ffd84a'),
  cam: {pos: kf(t, [[W('6:inside'), [TC.x + 1.5, 7.5, 10]], [W('7:Josiah'), [TC.x + 1.2, 6.6, 8.4]]]), look: [TC.x, 2.0, -6], fov: 50},
  cast: {...WORKERS(t), ...who('hilkiah', HK.x, HK.z, {pose: 'hold', item: 'scroll', face: 'calm', look: 0.3})}}));
// ===== 7. Josiah heard every word. (close: the king, worried)
sh(W('7:Josiah'), (t) => base({coc: 11,
  cam: CLOSE(t, W('7:Josiah'), W('7:And'), KG, {dx: -0.3, d0: 2.7, d1: 2.3, roll: 2}),
  cast: {...KSTAND(false, {face: t > W('7:every') ? 'scared' : 'worried', look: 0.5})}}));
// ===== 7b. And he ripped his royal robe. (punch: the robe tears, shake)
sh(W('7:And'), (t) => {
  const torn = t > W('7:ripped');
  return base({coc: 10, shake: shakeAt(t, W('7:ripped'), 2.5, 0.8), pop: popAt(t, W('7:ripped'), 'RIIIP!', '#ff6a5a'),
    cam: CLOSE(t, W('7:And'), W('8:Great'), KG, {dx: 0.4, d0: 2.6, d1: 2.25, roll: -4}),
    cast: {...KSTAND(torn, {pose: torn ? 'grip' : 'fists', face: torn ? 'sad' : 'scared', look: 0.3})}});
});
// ===== 8. [josiah] Great is the wrath of the LORD, (torn robe, pleading)
sh(W('8:Great'), (t) => base({coc: 10, ref: '2 KINGS 22:13',
  cam: CLOSE(t, W('8:Great'), W('8:because'), KG, {dx: 0.2, d0: 2.9, d1: 2.5, roll: 2}),
  cast: {...KSTAND(true, {pose: 'plead', face: 'sad', talk: talk(t), look: 0.4})}}));
// ===== 8b. because our fathers have not hearkened unto the words of this book. (wider: the court listens)
sh(W('8:because'), (t) => base({coc: 5,
  cam: {pos: kf(t, [[W('8:because'), [TC.x + 0.2, 1.75, KG.z + 5.2]], [W('9:So'), [TC.x + 0.1, 1.7, KG.z + 4.4]]]), look: [TC.x + 0.15, 1.2, KG.z], fov: 46},
  cast: {...KSTAND(true, {pose: 'point', face: 'sad', talk: talk(t), look: 0.5}), ...SHAPHAN({face: 'worried'}), ...who('hilkiah', TC.x - 1.35, KG.z + 0.4, {face: 'worried', look: 0.4}), ...GUARDS()}}));
// ===== 9. So they asked a prophetess named Huldah. (street: the priest and the scribe at her door)
sh(W('9:So'), (t) => base({loc: 'street', coc: 4, pop: popAt(t, W('9:Huldah'), 'HULDAH', '#ffd84a'), ref: '2 KINGS 22:14',
  cam: {pos: kf(t, [[W('9:So'), [HD.x + 0.9, 1.8, HD.z + 6.0]], [W('9:And'), [HD.x + 0.8, 1.7, HD.z + 5.0]]]), look: [HD.x + 0.8, 1.25, HD.z], fov: 46},
  cast: {...who('huldah', HD.x, HD.z, {face: 'calm', look: 0.4}), ...who('hilkiah', HD.x + 1.05, HD.z + 0.35, {face: 'worried', look: -0.4}), ...who('shaphan', HD.x + 1.85, HD.z + 0.2, {pose: 'hold', item: 'scroll', face: 'worried', look: -0.5})}}));
// ===== 9b. And God answered. (Huldah close; gold light)
sh(W('9:And'), (t) => base({loc: 'street', coc: 11, rays: k01(t, W('9:God'), W('10:Because')) * 0.8,
  cam: CLOSE(t, W('9:And'), W('10:Because'), HD, {dx: 0.3, d0: 2.8, d1: 2.4, roll: -2}),
  cast: {...who('huldah', HD.x, HD.z, {pose: 'pointUp', face: 'calm', look: 0.3})}}));
// ===== 10. [huldah] Because thine heart was tender, (she speaks)
sh(W('10:Because'), (t) => base({loc: 'street', coc: 11, rays: 0.8, pop: popAt(t, W('10:tender'), 'A TENDER HEART', '#ff9ab0'),
  cam: CLOSE(t, W('10:Because'), W('10:I'), HD, {dx: -0.3, d0: 2.6, d1: 2.3, roll: 2}),
  cast: {...who('huldah', HD.x, HD.z, {pose: 'plead', face: 'calm', talk: talk(t), look: 0.3})}}));
// ===== 10b. I also have heard thee. (the king kneels in his torn robe; gold rays)
sh(W('10:I'), (t) => base({coc: 9, rays: 0.9, ref: '2 KINGS 22:19',
  cam: CLOSE(t, W('10:I'), W('11:The'), KG, {dx: 0.4, d0: 3.0, d1: 2.6, roll: -2}),
  cast: {...KSTAND(true, {pose: 'pray', face: 'sad', look: 0.2})}}));
// ===== 11. The king gathered the whole city at the temple, (crowd wide; the king on a platform by the pillar)
sh(W('11:The'), (t) => base({throne: false, stage: true, coc: 1, pop: popAt(t, W('11:city'), 'THE WHOLE CITY', '#ffd84a'),
  cam: {pos: kf(t, [[W('11:The'), [TC.x + 0.1, 3.0, 7.4]], [W('11:small'), [TC.x + 0.0, 2.6, 6.2]]]), look: [TC.x - 0.1, 1.3, -2.2], fov: 52},
  cast: {...who('king', ST.x, ST.z, {y: ST.y, pose: 'hold', item: 'scroll', face: 'determined', look: 0.4}), ...CROWDS()}}));
// ===== 11b. small and great. (a child and an old man side by side)
sh(W('11:small'), (t) => base({throne: false, stage: true, coc: 10, pop: popAt(t, W('11:small'), 'SMALL AND GREAT', '#ffffff'),
  cam: CLOSE(t, W('11:small'), W('11:And'), {x: TC.x + 0.1, z: -0.9}, {dx: 0.2, d0: 3.0, d1: 2.6, y: 1.3, ly: 1.0}),
  cast: {...CROWDS({face: 'calm'})}}));
// ===== 11c. And read them every word. (low angle: the king reading the scroll aloud)
sh(W('11:And'), (t) => base({throne: false, stage: true, coc: 9, ref: '2 KINGS 23:2',
  cam: CLOSE(t, W('11:And'), W('12:They'), {x: ST.x, z: ST.z}, {dx: 0.5, d0: 3.0, d1: 2.6, y: 1.5, ly: 1.7, roll: 3}),
  cast: {...who('king', ST.x, ST.z, {y: ST.y, pose: 'hold', item: 'scroll', face: 'determined', talk: talk(t), look: 0.3})}}));
// ===== 12. They threw out the idols. (the gold idols topple off their pedestals)
sh(W('12:They'), (t) => base({throne: false, coc: 4, idols: k01(t, W('12:out'), W('12:And')), shake: shakeAt(t, W('12:idols'), 3, 0.5), ref: '2 KINGS 23:24',
  pop: popAt(t, W('12:idols'), 'OUT WITH THE IDOLS', '#ffd84a'),
  cam: {pos: kf(t, [[W('12:They'), [TC.x + 0.3, 2.0, 4.4]], [W('12:And'), [TC.x + 0.2, 1.85, 3.3]]]), look: [TC.x, 1.15, -4.0], fov: 50},
  cast: {...who('w0', TC.x - 1.0, -2.9, {pose: 'hold2', item: 'idol', motion: 'walk', face: 'determined', look: 0.3}), ...who('w2', TC.x + 1.4, -2.8, {pose: 'point', face: 'grin', look: -0.4})}}));
// ===== 12b. And kept a Passover (night: families around the table)
const FEAST = (o: Partial<CastSt> = {}) => Object.assign({},
  ...[['c3', LX[0]], ['c2', LX[1]], ['c0', LX[2]], ['c1', RX[0]], ['c4', RX[1]], ['c6', RX[2]]].map(([k, x], i) => who(k as string, RM.x + (x as number), RM.z + TZ - 0.8, {pose: i % 2 ? 'hold' : 'stand', item: i % 3 === 0 ? 'cup' : i % 3 === 1 ? 'bread' : '', face: i % 2 ? 'grin' : 'laugh', look: 0.2 - (i % 3) * 0.2, ...o})));
sh(W('12:And'), (t) => base({loc: 'room', mood: 'dusk', table: 'feast', coc: 9, pop: popAt(t, W('12:Passover'), 'PASSOVER', '#ffd84a'), ref: '2 KINGS 23:21',
  cam: CLOSE(t, W('12:And'), W('12:like'), {x: RM.x - 0.9, z: RM.z + TZ - 0.8}, {dx: 0.3, d0: 3.4, d1: 3.0, y: 1.5, ly: 1.05}),
  cast: {...FEAST()}}));
// ===== 12c. like none since the judges. (wide feast table)
sh(W('12:like'), (t) => base({loc: 'room', mood: 'dusk', table: 'feast', coc: 3, pop: popAt(t, W('12:none'), 'NOT SINCE THE JUDGES', '#ffffff'),
  cam: {pos: kf(t, [[W('12:like'), [RM.x, 2.7, RM.z + 3.6]], [W('13:A'), [RM.x, 2.5, RM.z + 3.1]]]), look: [RM.x, 0.95, RM.z + TZ - 0.9], fov: 50},
  cast: {...FEAST()}}));
// ===== 13. A king tore his clothes (callback: the hook framing)
sh(W('13:A'), (t) => HOOK(t, true));
// ===== 13b. because someone read him a book. (the reading two-shot again)
sh(W('13:because'), (t) => READ(t, W('13:because'), W('13:Then'), true));
// ===== 13c. Then he read it to everyone. (pull back: the king reading to the whole crowd)
sh(W('13:Then'), (t) => {
  const k = sstep(k01(t, W('13:Then'), END));
  return base({throne: false, stage: true, coc: lerp(3, 0, k), rays: 0.3 + 0.4 * k, pop: popAt(t, W('13:everyone'), 'TO EVERYONE', '#ffd84a'),
    cam: {pos: lerp3([TC.x - 0.4, 2.2, 3.4], [TC.x + 0.5, 3.6, 8.2], k), look: lerp3([ST.x + 0.6, 1.6, ST.z + 0.4], [TC.x + 0.3, 1.3, -2.2], k), fov: lerp(46, 50, k)},
    cast: {...who('king', ST.x, ST.z, {y: ST.y, pose: 'hold', item: 'scroll', face: 'grin', talk: talk(t), look: 0.4}), ...CROWDS({face: 'calm'})}});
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
function buildRepair() {
  const G = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({color: '#b07a44'}), wood2 = new THREE.MeshLambertMaterial({color: '#8a5a2e'}), stone = new THREE.MeshLambertMaterial({color: '#e2d2ae'}), stone2 = new THREE.MeshLambertMaterial({color: '#c8b48c'}), rope = new THREE.MeshLambertMaterial({color: '#d8b878'});
  // timber stack (left), cut-stone blocks (right), scaffold against the back porch, rubble heap where the scroll lies
  for (let i = 0; i < 6; i++) box(G, 2.6, 0.14, 0.18, i % 2 ? wood : wood2, TC.x - 2.7, 0.07 + Math.floor(i / 2) * 0.15, -3.3 + (i % 2) * 0.22, 0.05);
  for (let i = 0; i < 5; i++) box(G, 0.6, 0.4, 0.45, i % 2 ? stone : stone2, TC.x + 2.5 + (i % 3) * 0.62, 0.2 + Math.floor(i / 3) * 0.4, -3.6 + (i % 2) * 0.1, (i % 2) * 0.2);
  for (const x of [-4.4, -3.0, -1.6]) { box(G, 0.12, 4.2, 0.12, wood2, TC.x + x, 2.1, -5.4); }
  for (const y of [1.4, 2.8]) box(G, 3.1, 0.1, 0.55, wood, TC.x - 3.0, y, -5.4);
  for (const x of [-3.7, -2.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 6), rope); r.position.set(TC.x + x, 1.5, -5.15); G.add(r); }
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.05, 0), i % 2 ? stone : stone2); r.position.set(RB.x - 0.35 + (i % 4) * 0.22, 0.08 + (i > 5 ? 0.12 : 0), RB.z + (i % 3) * 0.18); r.rotation.set(i, i * 2, 0); G.add(r); }
  G.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return G;
}
function buildIdol() {
  const G = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#4a2a00')}), stone = new THREE.MeshLambertMaterial({color: '#cdbb98'});
  box(G, 0.62, 0.7, 0.62, stone, 0, 0.35, 0);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.9, 10), gold); b.position.y = 1.15; G.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), gold); h.position.y = 1.78; G.add(h);
  for (const sx of [-1, 1]) { const hn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 8), gold); hn.position.set(sx * 0.17, 2.0, 0); hn.rotation.z = -sx * 0.5; G.add(hn); }
  G.traverse((o) => { o.castShadow = true; });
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
  thr!: THREE.Group; repairG!: THREE.Group; idolG: THREE.Group[] = []; stageG!: THREE.Group;
  feastL!: THREE.Group; vegL!: THREE.Group; tableG!: THREE.Group;
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    // hide the teachers' benches, cushions and rugs in the middle of the court
    for (const o of [...court.children]) { const p = o.position; if (Math.abs(p.x) < 3.3 && p.z > -5.3 && p.z < 0.9 && p.y < 0.8) o.visible = false; }
    const thr = buildThrone(); thr.position.set(TC.x, 0, TC.z); this.street.add(thr); this.thr = thr;
    this.repairG = buildRepair(); this.street.add(this.repairG);
    this.stageG = buildStage(); this.street.add(this.stageG);
    for (const x of [-1.5, 0, 1.5]) { const g = buildIdol(); g.position.set(TC.x + x, 0, -4.4); this.street.add(g); this.idolG.push(g); }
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
    this.thr.visible = st.throne !== false; this.repairG.visible = !!st.repair; this.stageG.visible = !!st.stage;
    this.idolG.forEach((g, i) => { g.visible = st.idols !== undefined; const k = sstep(Math.min(1, Math.max(0, (st.idols ?? 0) * 1.6 - i * 0.3))); g.rotation.set(k * 1.45, 0, (i - 1) * 0.25 * k); g.position.y = -0.1 * k; });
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

export const JosiahEp: React.FC = () => {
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
