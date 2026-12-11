// Episode 50: Nehemiah rebuilds the wall of Jerusalem in 52 days (Nehemiah 1-6), ~51 s, Formula v3.
// Engine from Nain.tsx; Jerusalem = the locations17 city with its front wall swapped for course-by-course WALL SEGMENTS (st.wall), rubble, a burned gate; Shushan throne room at x -150; a fox card; night overlay.
// Engine + set from Well.tsx (locations17 well yard; its city gate = the gate of Nain). Camels hidden.
// NEW: a 3D bier (open stretcher) carried by four bearers (st.bier), the dead son on it with the `lie` flag (from Centurion), procession out of the gate (proc), Jesus' crowd arriving from the left (jg).
//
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
import {Sheep, groundH, box, lumpyRock, rockTex, palm, leafTex} from './locations12';
import {buildMamre, DOOR} from './locations15';
import {buildNahor, makeCamel, setCamel, Camel, WELL, WH, TR, GATE} from './locations17';
import timing from '../../public/episodes/50-wall/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/50-wall/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const NEH_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = NEH_FRAMES / 30;
const gH = (x: number, z: number) => (x < -100 ? 0 : groundH(x, z));

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  neh: {body: '#2f6fa8', body2: '#f1e6cc', long: 1.5, belt: '#e2a83a', sash: '#e2a83a', wrap: '#f2e8d2', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  king: {body: '#6a2a8a', body2: '#f2e2b8', stripes: true, long: 1.55, belt: '#e2a83a', cape: '#a82a3a', beard: '#1e1610', mustache: '#1e1610', crown: '#f2c13a'} as Costume,
  b1: {body: '#7a5a3a', body2: '#efe0bc', long: 1.45, belt: '#3b2a20', wrap: '#e6d2a6', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  b2: {body: '#5a6a4a', body2: '#efe0bc', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#2a1a12', goatee: '#2a1a12'} as Costume,
  b3: {body: '#a83a3a', body2: '#f1e6cc', stripes: true, long: 1.45, belt: '#2f6fa8', hair: '#2a1a12', goatee: '#2a1a12', mustache: '#2a1a12'} as Costume,
  b4: {body: '#4a5a7a', body2: '#efe0bc', stripes: true, long: 1.45, belt: '#e2a83a', hair: '#3b2a20', mustache: '#3b2a20'} as Costume,
  b5: {body: '#d0782e', body2: '#f6e2b8', long: 1.45, belt: '#5a3418', wrap: '#f2e8d2', beard: '#e2ddd4', mustache: '#e2ddd4', old: true} as Costume,
  b6: {body: '#3f7a5a', body2: '#efe0bc', long: 1.45, belt: '#c2453f', wrap: '#f2e8d2', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  san: {body: '#2a2a36', body2: '#c23a3a', stripes: true, long: 1.5, belt: '#e2a83a', wrap: '#c23a3a', beard: '#1e1610', mustache: '#1e1610'} as Costume,
  tob: {body: '#4a7a2a', body2: '#e6d2a6', long: 1.5, belt: '#2a1a12', hair: '#2a1a12', goatee: '#2a1a12', mustache: '#2a1a12'} as Costume,
  ges: {body: '#e8dcc0', body2: '#8a5a2a', stripes: true, long: 1.5, belt: '#8a3a2a', hood: '#f2ece0', beard: '#3b2a20', mustache: '#3b2a20'} as Costume,
  woman: {body: '#3f5aa8', body2: '#f1e6cc', long: 1.55, belt: '#e2a83a', hood: '#e6d2a6', lashes: true} as Costume,
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type CamelSt = {f: 'camp' | 'road' | 'well' | 'home' | 'none'; k?: number; drink?: number; kneel?: number; rider?: boolean; look?: number};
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
  camels?: CamelSt; water?: number; jar?: boolean;
  bier?: {x: number; z: number; walk?: boolean};
  wall?: number; fox?: {x: number; z: number; hop?: number}; night?: number; smoke?: number;
  lt?: number; popY?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'wall', mood: 'day', shake: 0, coc: 0, cast: {}, camels: {f: 'none'}, water: 0.35, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);

// positions. Jerusalem = the locations17 city with its front wall replaced by WALL SEGMENTS (st.wall 0 broken .. 1 finished),
// the burned gate = the locations17 gateway at GATE (56, -10) with charred door leaves lying in front of it.
// Shushan palace = a throne room at PAL (-150, 0), off the desert (gH = 0 there).
const PAL = {x: -150, z: 0};
const JAR = {x: 200, z: 200};
const BH = 0.95;
const KING = {x: PAL.x + 0.15, z: -3.15};                       // king seated on the throne (card origin; seat top 0.95)
const KY = 0.53;
const NP = {x: PAL.x - 1.55, z: -2.35};                         // Nehemiah beside the throne with the cup
const NSIT = {x: PAL.x - 5.2, z: -1.7};                         // Nehemiah sitting on the side bench, weeping
const NEH = {x: 57.4, z: -5.4};                                 // Nehemiah in front of the wall
const BLD: [number, number][] = [[45.2, -8.3], [47.9, -8.5], [50.6, -8.3], [60.6, -8.4], [63.3, -8.5], [66.0, -8.3]];
const BKEYS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
const EN: Record<string, [number, number]> = {san: [68.4, -2.4], tob: [69.7, -3.2], ges: [71.0, -2.3]};
const FOXP = {x: 62.0, z: -9.35};
const y0 = (p: {x: number; z: number}) => gH(p.x, p.z);
const C = (p: {x: number; z: number}, o: Partial<CastSt>, key: string, seed: number): Record<string, CastSt> => ({[key]: {x: p.x, z: p.z, y: y0(p), pose: 'stand', face: 'calm', seed, look: 0, ...o}});
const neh = (o: Partial<CastSt> = {}, p = NEH) => C(p, {look: 0.2, ...o}, 'neh', 3);
const king = (o: Partial<CastSt> = {}) => ({king: {x: KING.x, z: KING.z, y: KY, pose: 'sit', face: 'calm', seed: 5, look: -0.5, ...o} as CastSt});
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, hy = 1.25, push = 0.35, y00?: number): {pos: V3; look: V3} => {
  const g = y00 ?? y0(p);
  return {pos: kf(t, [[t0, [p.x + dx, g + hy + 0.07, p.z + d]], [t1, [p.x + dx * 0.85, g + hy + 0.07, p.z + d - push]]]), look: [p.x + dx * 0.1, g + hy, p.z]};
};
// builders along the wall: work = alternate lifting poses; item brick / brickSword
const builders = (t: number, o: {item?: string; face?: Face2; work?: boolean; pose?: string} = {}): Record<string, CastSt> => {
  const m: Record<string, CastSt> = {};
  BLD.forEach(([x, z], i) => {
    const up = Math.sin(t * 3.2 + i * 1.7) > 0;
    m[BKEYS[i]] = {x, z, y: gH(x, z), pose: o.pose ?? (o.work === false ? 'stand' : up ? 'reachUp' : 'hold'), face: o.face ?? 'determined', seed: 30 + i, look: i < 3 ? 0.3 : -0.3, item: o.item ?? 'brick', motion: 'none'};
  });
  return m;
};
const enemies = (t: number, o: {face?: Face2; pose?: string; talk?: string} = {}): Record<string, CastSt> => {
  const m: Record<string, CastSt> = {};
  Object.entries(EN).forEach(([k, [x, z]], i) => {
    m[k] = {x, z, y: gH(x, z), pose: o.pose ?? (i === 1 ? 'point' : 'cheer'), face: o.face ?? 'laugh', seed: 60 + i, look: -0.6, talk: o.talk === k ? talk(t) : 0, motion: o.face === undefined || o.face === 'laugh' ? 'shake' : 'none'};
  });
  return m;
};
const PALB = (o: Partial<State>): State => base({loc: 'palace', mood: 'palace', ...o});
const WALLB = (o: Partial<State>): State => base({loc: 'wall', mood: 'day', wall: 0.1, ...o});
const dayN = (t: number, a: number, b: number, n0: number, n1: number) => Math.round(lerp(n0, n1, sstep(k01(t, a, b))));

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A wine taster rebuilt a city wall. (frame 0: Nehemiah with the gold cup, the wall going up behind him)
const HOOK = (t: number, end = false): State => WALLB({coc: 5, wall: end ? 1 : 0.55 + 0.04 * t,
  pop: end ? undefined : {text: 'REBUILT A WALL', sub: 'A WINE TASTER', k: 0.3 + t, color: '#ffd84a'},
  cam: {pos: kf(t, [[0, [54.9, 1.72, -0.6]], [2.6, [55.1, 1.7, -1.1]]]), look: [58.6, 1.5, -7.6], fov: 44, roll: -2},
  cast: {...builders(t, {face: end ? 'grin' : 'determined', work: !end, pose: end ? 'cheer' : undefined, item: end ? '' : 'brick'}), ...neh({item: 'cup', pose: 'give', face: end ? 'grin' : 'determined', look: 0.3})}});
sh(0, (t) => HOOK(t));
// ===== 0b. In fifty-two days. (timelapse down the wall, courses popping up, counter)
sh(W('0:In') - 0.05, (t) => {
  const k = k01(t, W('0:In'), W('1:You'));
  return WALLB({coc: 2, wall: 0.45 + 0.55 * sstep(k), pop: popAt(t, W('0:fifty'), (dayN(t, W('0:fifty'), W('1:You') - 0.3, 1, 52) < 52 ? `DAY ${dayN(t, W('0:fifty'), W('1:You') - 0.3, 1, 52)}` : '52 DAYS'), '#ffd84a'), shake: shakeAt(t, W('1:You') - 0.25, 3, 0.3),
    cam: {pos: kf(t, [[W('0:In'), [41.5, 3.4, 2.4]], [W('1:You'), [42.5, 3.0, 1.6]]]), look: [57.5, 1.8, -9.5], fov: 46, roll: 2}, cast: builders(t)});
});

// ===== 1. You see, Nehemiah was the cupbearer (Shushan palace: Nehemiah beside the throne with the cup)
sh(W('1:You'), (t) => PALB({coc: 4, ref: 'NEHEMIAH 1:11', pop: popAt(t, W('1:Nehemiah'), 'NEHEMIAH', '#ffd84a', W('1:cupbearer')) ?? popAt(t, W('1:cupbearer'), 'CUPBEARER', '#ffffff'),
  cam: {pos: kf(t, [[W('1:You'), [PAL.x - 1.3, 1.55, 4.0]], [W('1:king'), [PAL.x - 1.2, 1.5, 3.4]]]), look: [PAL.x - 0.75, 1.15, -2.6], fov: 44, roll: -2},
  cast: {...king({face: 'smug'}), ...neh({item: 'cup', pose: 'give', face: 'calm', look: 0.5}, NP)}}));
// ===== 1b. to the king of Persia. (the king on his throne)
sh(W('1:king') - 0.05, (t) => PALB({coc: 9, pop: popAt(t, W('1:Persia'), 'KING OF PERSIA', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:king'), [KING.x + 0.5, 1.75, KING.z + 3.4]], [W('1:He'), [KING.x + 0.45, 1.7, KING.z + 3.0]]]), look: [KING.x + 0.1, 1.35, KING.z], fov: 42, roll: 2},
  cast: {...king({face: 'smug', look: -0.2}), ...neh({item: 'cup', pose: 'give', face: 'calm', look: 0.5}, NP)}}));
// ===== 1c. He tasted the king's wine. (close on Nehemiah lifting the cup)
sh(W('1:He'), (t) => PALB({coc: 11, pop: popAt(t, W('1:tasted'), 'TASTED THE WINE', '#ff8aa8'),
  cam: {...close(NP, -0.4, 2.6, W('1:He'), W('2:Then'), t, 1.28, 0.35, 0), fov: 40, roll: -2},
  cast: {...king({face: 'smug'}), ...neh({item: 'cup', pose: 'pointUp', face: 'calm', look: 0.4}, NP)}}));

// ===== 2. Then he heard that Jerusalem's walls (Jerusalem in ruins, wide)
sh(W('2:Then'), (t) => WALLB({coc: 1, wall: 0, ref: 'NEHEMIAH 1:3', mood: 'ruin', pop: popAt(t, W('2:Jerusalem'), 'JERUSALEM', '#ffffff'),
  cam: {pos: kf(t, [[W('2:Then'), [55.6, 4.6, 9.0]], [W('2:broken'), [55.6, 4.0, 7.6]]]), look: [55.6, 1.6, -9.5], fov: 46, roll: 0}, cast: {}}));
// ===== 2b. were broken down, (low along the rubble)
sh(W('2:broken') - 0.05, (t) => WALLB({coc: 4, wall: 0, mood: 'ruin', pop: popAt(t, W('2:broken'), 'BROKEN DOWN', '#ff8a3a'), shake: shakeAt(t, W('2:broken'), 3, 0.3),
  cam: {pos: kf(t, [[W('2:broken'), [44.0, 1.1, -5.0]], [W('2:gates'), [45.2, 1.1, -5.4]]]), look: [52.0, 0.7, -9.6], fov: 44, roll: 3}, cast: {}}));
// ===== 2c. and its gates were burned with fire. (the charred gate leaves on the ground)
sh(W('2:gates') - 0.05, (t) => WALLB({coc: 5, wall: 0, mood: 'ruin', pop: popAt(t, W('2:burned'), 'BURNED', '#ff5a4a'), smoke: 1,
  cam: {pos: kf(t, [[W('2:gates'), [57.2, 2.1, -1.4]], [W('3:Nehemiah'), [57.1, 2.0, -2.2]]]), look: [56.0, 0.8, -8.8], fov: 44, roll: -2}, cast: {}}));

// ===== 3. Nehemiah sat down and wept. (on the side bench in the palace)
sh(W('3:Nehemiah'), (t) => PALB({coc: 10, pop: popAt(t, W('3:wept'), 'HE WEPT', '#7fd4ff'),
  cam: {...close(NSIT, 0.35, 2.6, W('3:Nehemiah'), W('3:one'), t, 0.95, 0.4, 0), fov: 40, roll: 2},
  cast: {...neh({pose: 'sit', face: 'sad', y: 0.03, motion: 'shiver', look: 0.2}, NSIT)}}));
// ===== 3b. And one day, the king saw (the king looking over, Nehemiah serving with the cup)
sh(W('3:one'), (t) => PALB({coc: 5,
  cam: {pos: [PAL.x - 0.7, 1.6, 3.6], look: [PAL.x - 0.75, 1.2, -2.8], fov: 44, roll: -2},
  cast: {...king({face: 'worried', look: -0.6}), ...neh({item: 'cup', pose: 'give', face: 'sad', look: 0.4}, NP)}}));
// ===== 3c. his sad face. (close on the sad face)
sh(W('3:sad') - 0.1, (t) => PALB({coc: 12, pop: popAt(t, W('3:sad'), 'A SAD FACE', '#7fd4ff'),
  cam: {...close(NP, 0.35, 2.4, W('3:sad'), W('4:Why'), t, 1.3, 0.3, 0), fov: 40, roll: 3},
  cast: {...king({face: 'worried'}), ...neh({item: 'cup', pose: 'give', face: 'sad', look: 0.5}, NP)}}));

// ===== 4. [king] Why is thy countenance sad? (the king speaking)
sh(W('4:Why') - 0.05, (t) => PALB({coc: 9, ref: 'NEHEMIAH 2:2', pop: popAt(t, W('4:Why'), '"WHY SO SAD?"', '#ffffff'),
  cam: {pos: kf(t, [[W('4:Why'), [KING.x + 0.4, 1.7, KING.z + 3.0]], [W('5:Nehemiah'), [KING.x + 0.35, 1.68, KING.z + 2.6]]]), look: [KING.x + 0.05, 1.4, KING.z], fov: 42, roll: -2},
  cast: {...king({face: 'worried', talk: talk(t), pose: 'sit', look: -0.5}), ...neh({item: 'cup', pose: 'give', face: 'sad', look: 0.5}, NP)}}));

// ===== 5. Nehemiah was terrified. (close, shaking)
sh(W('5:Nehemiah'), (t) => PALB({coc: 12, pop: popAt(t, W('5:terrified'), 'TERRIFIED', '#ff5a4a'), shake: shakeAt(t, W('5:terrified'), 3, 0.4),
  cam: {...close(NP, -0.35, 2.4, W('5:Nehemiah'), W('5:But'), t, 1.3, 0.3, 0), fov: 40, roll: -3},
  cast: {...king({face: 'worried'}), ...neh({item: 'cup', pose: 'scared', face: 'scared', motion: 'shiver', look: 0.5}, NP)}}));
// ===== 5b. But he prayed, (eyes closed, quick prayer; sparkle)
sh(W('5:But'), (t) => PALB({coc: 11, pop: popAt(t, W('5:prayed'), 'HE PRAYED', '#ffd84a'),
  sparkle: {at: [NP.x, 2.2, NP.z + 0.1], k: k01(t, W('5:prayed'), W('5:prayed') + 1.0), s: 0.5},
  cam: {...close(NP, 0.4, 2.5, W('5:But'), W('5:asked'), t, 1.3, 0.3, 0), fov: 40, roll: 2},
  cast: {...king({face: 'worried'}), ...neh({pose: 'pray', face: 'sleep', look: 0.5}, NP)}}));
// ===== 5c. and asked to go build. (two-shot: Nehemiah asks the king)
sh(W('5:asked'), (t) => PALB({coc: 4, ref: 'NEHEMIAH 2:5', pop: popAt(t, W('5:build'), 'LET ME BUILD', '#ffffff'),
  cam: {pos: kf(t, [[W('5:asked'), [PAL.x - 0.6, 1.55, 3.2]], [W('5:king'), [PAL.x - 0.6, 1.5, 2.8]]]), look: [PAL.x - 0.6, 1.15, -2.7], fov: 44, roll: -2},
  cast: {...king({face: 'calm', look: -0.6}), ...neh({pose: 'plead', face: 'determined', talk: talk(t), look: 0.6}, {x: NP.x + 0.2, z: NP.z + 0.3})}}));
// ===== 5d. And the king said yes. (the king, granting)
sh(W('5:king') - 0.1, (t) => PALB({coc: 9, pop: popAt(t, W('5:yes'), 'YES!', '#7fe07f'), shake: shakeAt(t, W('5:yes'), 3, 0.3),
  cam: {pos: kf(t, [[W('5:king'), [KING.x + 0.3, 1.72, KING.z + 3.2]], [W('6:But'), [KING.x + 0.3, 1.7, KING.z + 2.9]]]), look: [KING.x, 1.4, KING.z], fov: 42, roll: 2},
  cast: {...king({face: 'grin', pose: 'sit', look: -0.5}), ...neh({pose: 'plead', face: 'grin', look: 0.6}, {x: NP.x + 0.2, z: NP.z + 0.3})}}));

// ===== 6. But here's the weird part. (freeze + gray + "?": the builders at the low broken wall, enemies watching)
sh(W('6:But'), (t) => ({...WALLB({coc: 2, wall: 0.12, cam: {pos: [58.8, 1.9, 1.4], look: [58.6, 1.2, -7.0], fov: 46, roll: 2},
  cast: {...builders(t), ...neh({look: 0.4, face: 'worried'})}}),
  freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. Their enemies laughed. (the three men on the rise, laughing)
sh(W('6:Their'), (t) => WALLB({coc: 5, wall: 0.12, ref: 'NEHEMIAH 4:1', pop: popAt(t, W('6:enemies'), 'ENEMIES', '#ff5a4a', W('6:laughed')) ?? popAt(t, W('6:laughed'), 'HA HA HA', '#ffffff'),
  cam: {pos: kf(t, [[W('6:Their'), [69.7, 1.7, 5.4]], [W('6:They'), [69.7, 1.65, 4.8]]]), look: [69.8, 1.2, -2.8], fov: 44, roll: -2},
  cast: {...builders(t), ...enemies(t, {face: 'laugh'})}}));
// ===== 6c. They said the wall was so weak, (low wall, builders struggling)
sh(W('6:They'), (t) => WALLB({coc: 4, wall: 0.14, pop: popAt(t, W('6:weak'), 'TOO WEAK', '#ff8a3a'),
  cam: {pos: kf(t, [[W('6:They'), [61.8, 1.4, -4.2]], [W('6:fox'), [62.0, 1.35, -4.8]]]), look: [62.2, 1.0, -9.2], fov: 44, roll: 2},
  cast: {...builders(t)}}));
// ===== 6d. a fox could knock it down. (a fox trots onto the wall)
sh(W('6:fox') - 0.05, (t) => WALLB({coc: 6, wall: 0.14, pop: popAt(t, W('6:fox'), 'A FOX?!', '#ff8a3a'), fox: {x: lerp(FOXP.x + 1.6, FOXP.x, sstep(k01(t, W('6:fox'), W('6:fox') + 0.7))), z: FOXP.z, hop: 1},
  cam: {pos: kf(t, [[W('6:fox'), [FOXP.x + 0.2, 1.6, FOXP.z + 3.6]], [W('7:If'), [FOXP.x + 0.2, 1.55, FOXP.z + 3.2]]]), look: [FOXP.x + 0.2, 1.2, FOXP.z], fov: 42, roll: -3}, cast: {}}));

// ===== 7. [tobiah] If a fox go up, he shall even break down their stone wall. (Tobiah mocking, close)
const TOB = {x: EN.tob[0], z: EN.tob[1]};
sh(W('7:If') - 0.05, (t) => WALLB({coc: 10, wall: 0.14, ref: 'NEHEMIAH 4:3', pop: popAt(t, W('7:fox'), '"IF A FOX GO UP..."', '#ffffff'),
  cam: {...close(TOB, -0.4, 2.6, W('7:If'), W('7:break'), t), fov: 40, roll: 2},
  cast: {...enemies(t, {face: 'smug', talk: 'tob'}), tob: {...enemies(t).tob, pose: 'point', face: 'smug', talk: talk(t), motion: 'none'}}}));
// ===== 7b. break down their stone wall. (the fox hops on the wall top, a shake)
sh(W('7:break') - 0.05, (t) => WALLB({coc: 5, wall: 0.14, pop: popAt(t, W('7:break'), 'BREAK IT DOWN', '#ff5a4a'), shake: shakeAt(t, W('7:break'), 3, 0.5),
  fox: {x: FOXP.x, z: FOXP.z, hop: 1 + Math.abs(Math.sin((t - W('7:break')) * 9)) * 0.25},
  cam: {pos: kf(t, [[W('7:break'), [FOXP.x - 1.2, 1.7, FOXP.z + 5.2]], [W('8:So'), [FOXP.x - 1.2, 1.65, FOXP.z + 4.6]]]), look: [FOXP.x - 0.6, 1.0, FOXP.z], fov: 44, roll: 2}, cast: {...builders(t, {face: 'worried', work: false})}}));

// ===== 8. So every builder worked with one hand, (builders, stone in one hand, sword in the other: tracking down the line)
sh(W('8:So'), (t) => { const k = k01(t, W('8:So'), W('8:held'));
  return WALLB({coc: 3, wall: 0.3 + 0.05 * k, ref: 'NEHEMIAH 4:17', pop: popAt(t, W('8:one'), 'ONE HAND BUILDS', '#ffd84a'),
    cam: {pos: [lerp(45.8, 48.6, k), 1.7, -4.3], look: [lerp(47.2, 49.8, k), 1.3, -8.4], fov: 44, roll: -2}, cast: builders(t, {item: 'brickSword', pose: 'hold'})}); });
// ===== 8b. and held a weapon in the other. (close on a builder's sword)
const B2 = {x: BLD[1][0], z: BLD[1][1]};
sh(W('8:held') - 0.05, (t) => WALLB({coc: 11, wall: 0.35, pop: popAt(t, W('8:weapon'), 'ONE HOLDS A WEAPON', '#ff5a4a'),
  cam: {...close(B2, 0.45, 2.6, W('8:held'), W('9:They'), t), fov: 40, roll: 3}, cast: builders(t, {item: 'brickSword', pose: 'hold'})}));

// ===== 9. They didn't even take off their clothes at night. (night: torches, still working)
sh(W('9:They'), (t) => WALLB({coc: 3, mood: 'night', night: 1, wall: 0.5, ref: 'NEHEMIAH 4:23', pop: popAt(t, W('9:clothes'), 'SLEPT IN THEIR CLOTHES', '#7fd4ff'),
  cam: {pos: kf(t, [[W('9:They'), [57.5, 2.2, 1.5]], [W('9:And'), [57.0, 2.1, 0.6]]]), look: [61.0, 1.3, -8.0], fov: 44, roll: 2},
  cast: {...builders(t, {item: 'brickSword', face: 'determined', pose: 'hold'}), ...neh({look: 0.3, pose: 'cross'})}}));
// ===== 9b. And the wall kept rising. (timelapse from the gate, wall rising + day counter)
sh(W('9:And'), (t) => { const k = k01(t, W('9:And'), W('10:On'));
  return WALLB({coc: 1, wall: 0.5 + 0.42 * sstep(k), pop: popAt(t, W('9:And'), `DAY ${dayN(t, W('9:And'), W('10:On'), 20, 51)}`, '#ffffff'),
    cam: {pos: kf(t, [[W('9:And'), [55.8, 1.6, 4.0]], [W('10:On'), [55.8, 3.4, 4.6]]]), look: [55.8, 2.1, -9.5], fov: 46, roll: 0}, cast: builders(t)}); });

// ===== 10. On day fifty-two, the wall was finished. (DAY 52, full wall, shake, everyone cheers)
sh(W('10:On'), (t) => WALLB({coc: 1, wall: 1, ref: 'NEHEMIAH 6:15', pop: popAt(t, W('10:fifty'), 'DAY 52', '#ffd84a', W('10:finished')) ?? popAt(t, W('10:finished'), 'FINISHED!', '#7fe07f'), shake: shakeAt(t, W('10:finished'), 3, 0.5),
  sparkle: {at: [55.2, 5.0, -9.0], k: k01(t, W('10:finished'), W('10:finished') + 1.0), s: 1.4},
  cam: {pos: kf(t, [[W('10:On'), [42.0, 2.2, 3.0]], [W('11:And'), [43.0, 2.0, 2.2]]]), look: [57.0, 2.2, -9.4], fov: 46, roll: -2},
  cast: {...builders(t, {pose: 'cheer', face: 'laugh', item: ''}), ...neh({pose: 'armsUp', face: 'laugh', look: 0.3})}}));

// ===== 11. And the men who laughed (the enemies, not laughing now)
sh(W('11:And'), (t) => WALLB({coc: 5, wall: 1,
  cam: {pos: kf(t, [[W('11:And'), [69.7, 1.7, 5.4]], [W('11:knew'), [69.7, 1.65, 4.8]]]), look: [69.8, 1.2, -2.8], fov: 44, roll: 2},
  cast: {...enemies(t, {face: 'shock', pose: 'scared'})}}));
// ===== 11b. knew this work was done by God. (gold light over the finished wall; enemies small in the foreground)
sh(W('11:knew'), (t) => WALLB({coc: 3, wall: 1, ref: 'NEHEMIAH 6:16', pop: popAt(t, W('11:God'), 'DONE BY GOD', '#ffd84a'),
  rays: k01(t, W('11:God') - 0.3, W('11:God') + 0.4) * 0.8,
  cam: {pos: kf(t, [[W('11:knew'), [72.0, 1.7, 1.2]], [W('12:A'), [72.2, 1.9, 0.4]]]), look: [62.0, 2.4, -9.5], fov: 46, roll: -2},
  cast: {...enemies(t, {face: 'sad', pose: 'stand'}), ...builders(t, {pose: 'cheer', face: 'grin', item: ''})}}));

// ===== 12. callback: A wine taster rebuilt a city wall in fifty-two days. (hook framing, finished wall)
sh(W('12:A'), (t) => ({...HOOK(t - W('12:A') + 0.3, true), pop: popAt(t, W('12:fifty'), '52 DAYS', '#ffd84a')}));
// ===== 12b. And the men who laughed couldn't stop it. (final crane up from Nehemiah to the whole wall)
sh(W('12:And'), (t) => {
  const k = sstep(k01(t, W('12:And'), END));
  return WALLB({coc: k > 0.5 ? 0 : 5, wall: 1, pop: popAt(t, W('12:stop'), "COULDN'T STOP IT", '#ffffff'),
    cam: {pos: lerp3([NEH.x - 0.4, 1.6, NEH.z + 3.6], [NEH.x + 0.4, 7.0, NEH.z + 15.0], k), look: lerp3([NEH.x - 0.2, 1.3, NEH.z], [NEH.x + 0.5, 2.6, -9.5], k), fov: 44, roll: 0},
    cast: {...builders(t, {pose: 'cheer', face: 'grin', item: ''}), ...neh({item: 'cup', pose: 'give', face: 'grin', look: 0.3}), ...enemies(t, {face: 'sad', pose: 'stand'})}});
});

const after = (t: number, at: number) => t >= at;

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

// ---------------- world ----------------
const CAMP_HIDE = (x: number, z: number) => x > 0.6 && x < 16 && z > 1.6 && z < 9.5;   // scrub + rocks where the camp camels / Isaac stand
class RebWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  camels: Camel[] = []; nahor: THREE.Group; jar: THREE.Group; bier: THREE.Group;
  segs: {x: number; n0: number; s: number; courses: THREE.Mesh[]; mer: THREE.Mesh; base: number}[] = []; rubble: THREE.Object3D[] = []; burnt!: THREE.Group; smoke: THREE.Sprite[] = []; torches: THREE.Group[] = []; fox!: THREE.Mesh; palace!: THREE.Group; gateTop: THREE.Mesh[] = []; towers: THREE.Mesh[] = [];
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    // clear desert scrub/rocks out of the camp camel line + Isaac's field
    this.G.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.geometry as any).type === 'IcosahedronGeometry' && m.position.y < 1.2 && CAMP_HIDE(m.position.x, m.position.z)) m.visible = false; });
    this.nahor = buildNahor(this.G);
    // clear palms, jars, rocks and the well head out of the meeting ground between the road and the gate
    this.G.updateMatrixWorld(true);
    const clearOut = (grp: THREE.Object3D) => grp.children.forEach((c) => { if (c === this.nahor) return; const wp = new THREE.Vector3(); c.getWorldPosition(wp); const bb = new THREE.Box3().setFromObject(c); const sz = bb.getSize(new THREE.Vector3()); if (sz.x > 12 || sz.z > 12) return; if (wp.x > 37.5 && wp.x < 75 && wp.z > -9.6 && wp.z < 9) c.visible = false; });
    clearOut(this.G); clearOut(this.nahor);
    // ---- Jerusalem: swap the locations17 front wall for course-by-course segments ----
    this.nahor.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && Math.abs(m.position.z - GATE.z) < 0.05 && Math.abs(m.position.x - GATE.x) > 2.95 && m.position.y < 5.5) m.visible = false; });
    const stoneTx = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; let x0 = 7; const r = () => ((x0 = (x0 * 9301 + 49297) % 233280) / 233280);
      g.fillStyle = '#b8a688'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 64) for (let x = ((y / 64) % 2) * 48 - 96; x < 256; x += 96) { g.fillStyle = `hsl(${34 + r() * 8}, ${22 + r() * 14}%, ${68 + r() * 12}%)`; g.beginPath(); g.roundRect(x + 4, y + 4, 88, 56, 9); g.fill(); g.strokeStyle = '#3a2a1e'; g.lineWidth = 4; g.stroke(); g.strokeStyle = 'rgba(90,60,40,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 20 + r() * 30, y + 14); g.lineTo(x + 30 + r() * 40, y + 30 + r() * 20); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.75, 0.25); return t; };
    const stM = twoTone(new THREE.MeshLambertMaterial({map: stoneTx()}));
    const SEGX: number[] = []; for (let x = 38.5; x <= 52.4; x += 1.4) SEGX.push(x); for (let x = 59.6; x <= 74.2; x += 1.4) SEGX.push(x);
    let rs = 11; const rr = () => ((rs = (rs * 9301 + 49297) % 233280) / 233280);
    SEGX.forEach((x) => {
      const n0 = Math.floor(rr() * 3.3), s = rr(), base = gH(x, GATE.z) - 0.12;
      const courses: THREE.Mesh[] = [];
      for (let c = 0; c < 7; c++) { const m = box(this.nahor, 1.42, 0.6, 1.1, stM, x + (rr() - 0.5) * 0.06, base + 0.3 + c * 0.6, GATE.z + (rr() - 0.5) * 0.06) as THREE.Mesh; m.castShadow = m.receiveShadow = true; courses.push(m); }
      const mer = box(this.nahor, 0.75, 0.5, 1.1, stM, x, base + 4.2 + 0.25, GATE.z) as THREE.Mesh; mer.castShadow = true;
      this.segs.push({x, n0, s, courses, mer, base});
    });
    this.nahor.children.forEach((c) => { const m = c as THREE.Mesh; if (!m.isMesh || Math.abs(m.position.x - GATE.x) > 3.6 || m.position.z < GATE.z - 0.3 || m.position.z > GATE.z + 0.5) return; if (m.position.y > 3.0) this.gateTop.push(m); else if (m.position.y > 2.6 && m.position.z > GATE.z + 0.1) this.towers.push(m); });
    // rubble in front of the broken wall (kept off the builders' spots)
    const rockM = twoTone(new THREE.MeshLambertMaterial({map: rockTex(41, '#c8b49a')}));
    for (let i = 0; i < 46; i++) {
      const x = 38.5 + rr() * 35.5, z = -9.45 + rr() * (i % 3 === 0 ? 1.6 : 0.6);
      if (Math.abs(x - GATE.x) < 2.6 && z > -9.2) continue;
      if (BLD.some(([bx]) => Math.abs(bx - x) < 0.9) && z > -9.0) continue;
      const sz = 0.22 + rr() * 0.36; const r = lumpyRock(rockM, sz, 100 + i * 7); r.position.set(x, gH(x, z) + sz * 0.15, z); this.nahor.add(r); this.rubble.push(r);
    }
    // the burned gate: two charred door leaves lying in front of the gateway + smoke
    const charM = new THREE.MeshLambertMaterial({color: '#2a1a14'}), embM = new THREE.MeshBasicMaterial({color: '#ff6a2a'});
    this.burnt = new THREE.Group(); this.nahor.add(this.burnt);
    for (const [x, z, ry] of [[55.3, -8.7, 0.25], [56.9, -8.1, -0.4]]) { const d = box(this.burnt, 1.2, 0.1, 2.6, charM, x, gH(x, z) + 0.06, z, ry) as THREE.Mesh; d.castShadow = true;
      for (let k = 0; k < 4; k++) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.06 + rr() * 0.05, 8), embM); e.rotation.x = -Math.PI / 2; e.position.set(x + (rr() - 0.5) * 0.8, gH(x, z) + 0.12, z + (rr() - 0.5) * 1.8); e.layers.set(NOINK); this.burnt.add(e); } }
    const smT = glowTex();
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: smT, color: '#5a5048', transparent: true, opacity: 0.5, depthWrite: false})); sp.layers.set(NOINK); this.G.add(sp); this.smoke.push(sp); }
    // night torches along the wall
    for (const [x, z] of [[49.2, -7.4], [58.6, -7.2], [64.8, -7.4]]) {
      const tg = new THREE.Group(); tg.position.set(x, gH(x, z), z); this.G.add(tg);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 6), new THREE.MeshLambertMaterial({color: '#5a3a20'})); pole.position.y = 0.95; tg.add(pole);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(2.2, 1.1, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); fl.position.y = 2.0; fl.scale.set(1.1, 1.4, 1); fl.layers.set(NOINK); tg.add(fl);
      this.torches.push(tg);
    }
    // the fox (2D card)
    { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#1e1410';
      g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(40, 92); g.quadraticCurveTo(8, 70, 14, 40); g.quadraticCurveTo(40, 70, 70, 86); g.closePath(); g.fill(); g.stroke();   // tail
      g.fillStyle = '#f4f0e8'; g.beginPath(); g.ellipse(16, 44, 10, 8, -0.6, 0, 7); g.fill();
      g.fillStyle = '#e8742a'; g.beginPath(); g.ellipse(112, 92, 56, 28, 0, 0, 7); g.fill(); g.stroke();                                                            // body
      for (const lx of [78, 98, 130, 150]) { g.beginPath(); g.moveTo(lx, 108); g.lineTo(lx - 2, 146); g.stroke(); g.fillStyle = '#2a1a12'; g.beginPath(); g.ellipse(lx - 2, 148, 7, 4, 0, 0, 7); g.fill(); }
      g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(150, 80); g.lineTo(176, 40); g.lineTo(222, 64); g.lineTo(240, 78); g.lineTo(200, 96); g.closePath(); g.fill(); g.stroke();   // head
      g.fillStyle = '#f4f0e8'; g.beginPath(); g.moveTo(196, 82); g.lineTo(240, 78); g.lineTo(200, 96); g.closePath(); g.fill();
      g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(176, 44); g.lineTo(172, 12); g.lineTo(194, 46); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(190, 50); g.lineTo(196, 18); g.lineTo(208, 56); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1e1410'; g.beginPath(); g.arc(204, 64, 5, 0, 7); g.fill(); g.beginPath(); g.arc(240, 78, 5, 0, 7); g.fill();
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.PlaneGeometry(0.95, 0.6); geo.translate(0, 0.3, 0);
      this.fox = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); this.fox.layers.set(NOINK); this.G.add(this.fox); }
    // ---- Shushan: the king's throne room at PAL ----
    this.palace = new THREE.Group(); this.palace.position.set(PAL.x, 0, PAL.z); this.G.add(this.palace);
    { const P = this.palace;
      const tileC = document.createElement('canvas'); tileC.width = tileC.height = 256; const tg = tileC.getContext('2d')!;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { tg.fillStyle = (x + y) % 2 ? '#e8dcc0' : '#3f8a8a'; tg.fillRect(x * 64, y * 64, 64, 64); tg.strokeStyle = '#2c1a17'; tg.lineWidth = 3; tg.strokeRect(x * 64, y * 64, 64, 64); }
      const tileT = new THREE.CanvasTexture(tileC); tileT.colorSpace = THREE.SRGBColorSpace; tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(8, 6);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), twoTone(new THREE.MeshLambertMaterial({map: tileT}))); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.005, 2); floor.receiveShadow = true; P.add(floor);
      const glC = document.createElement('canvas'); glC.width = 512; glC.height = 512; const gg = glC.getContext('2d')!;
      gg.fillStyle = '#2f5ba8'; gg.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) for (let x = ((y / 32) % 2) * 32 - 64; x < 512; x += 64) { gg.fillStyle = `hsl(${214 + ((x * 7 + y * 3) % 12)}, 55%, ${36 + ((x + y) % 9)}%)`; gg.fillRect(x + 2, y + 2, 60, 28); }
      gg.fillStyle = '#e8b830'; gg.fillRect(0, 200, 512, 56); gg.fillStyle = '#f4ead0';
      for (let x = 32; x < 512; x += 64) { gg.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; gg.ellipse(x + Math.cos(a) * 12, 228 + Math.sin(a) * 12, 7, 7, 0, 0, 7); } gg.fill(); gg.fillStyle = '#c23a3a'; gg.beginPath(); gg.arc(x, 228, 7, 0, 7); gg.fill(); gg.fillStyle = '#f4ead0'; }
      const glT = new THREE.CanvasTexture(glC); glT.colorSpace = THREE.SRGBColorSpace; glT.wrapS = glT.wrapT = THREE.RepeatWrapping; glT.repeat.set(4, 1);
      const wallM = twoTone(new THREE.MeshLambertMaterial({map: glT}));
      box(P, 26, 7, 0.6, wallM, 0, 3.5, -6.2);
      for (const sx of [-1, 1]) box(P, 0.6, 7, 16, wallM, sx * 11, 3.5, 1.5);
      const colM = twoTone(new THREE.MeshLambertMaterial({color: '#efe4cc'})), goldM = twoTone(new THREE.MeshLambertMaterial({color: '#e8b830'}));
      for (const x of [-8.2, -5.0, -2.4, 2.4, 5.0, 8.2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 6.0, 16), colM); c.position.set(x, 3.0, -4.9); c.castShadow = true; P.add(c); box(P, 1.1, 0.35, 1.1, goldM, x, 6.15, -4.9); box(P, 1.0, 0.25, 1.0, colM, x, 0.12, -4.9); }
      const banM = new THREE.MeshLambertMaterial({color: '#6a2a8a', side: THREE.DoubleSide}), banB = new THREE.MeshLambertMaterial({color: '#e8b830', side: THREE.DoubleSide});
      for (const x of [-6.6, -3.7, 3.7, 6.6]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.4), banM); b.position.set(x, 4.2, -5.85); P.add(b); const bb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.25), banB); bb.position.set(x, 2.6, -5.84); P.add(bb); }
      box(P, 4.2, 0.45, 3.2, twoTone(new THREE.MeshLambertMaterial({color: '#d8c8a8'})), 0.15, 0.225, -3.6);
      const run = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 8), new THREE.MeshLambertMaterial({color: '#b02a2a'})); run.rotation.x = -Math.PI / 2; run.position.set(0.15, 0.02, 2.0); P.add(run);
      box(P, 1.15, 0.5, 0.8, goldM, 0.15, 0.7, -3.5);
      box(P, 1.15, 1.7, 0.18, goldM, 0.15, 1.3, -3.95);
      box(P, 1.0, 0.12, 0.7, twoTone(new THREE.MeshLambertMaterial({color: '#6a2a8a'})), 0.15, 0.98, -3.45);
      for (const sx of [-1, 1]) box(P, 0.14, 0.4, 0.8, goldM, 0.15 + sx * 0.62, 1.15, -3.5);
      box(P, 2.4, 0.45, 0.55, twoTone(new THREE.MeshLambertMaterial({color: '#c9a878'})), NSIT.x - PAL.x, 0.225, NSIT.z - 0.68);
      const lf = leafTex('#3f8a3a', '#2a5a26');
      for (const x of [-9.0, 9.0]) { palm(P, x, -3.6, 4.6, 0.05, lf); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 14), twoTone(new THREE.MeshLambertMaterial({color: '#c9804a'}))); pot.position.set(x, 0.35, -3.6); P.add(pot); }
      P.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.geometry instanceof THREE.CylinderGeometry)) { m.castShadow = false; m.receiveShadow = true; } });
    }
    // the woman's water jar, left behind by the well (v28)
    this.jar = new THREE.Group();
    const jm = new THREE.MeshLambertMaterial({color: '#c8703a'}), bandM = new THREE.MeshLambertMaterial({color: '#2f6fa8'});
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), jm); body.scale.y = 1.35; body.position.y = 0.27; body.castShadow = true; this.jar.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 14), jm); neck.position.y = 0.58; this.jar.add(neck);
    const lipm = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 16), jm); lipm.rotation.x = Math.PI / 2; lipm.position.y = 0.66; this.jar.add(lipm);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.06, 16, 1, true), bandM); band.position.y = 0.36; this.jar.add(band);
    this.jar.position.set(JAR.x, gH(JAR.x, JAR.z), JAR.z); this.G.add(this.jar);
    // the bier: an open wooden stretcher with a linen sheet, carried at hand height by four men (Luke 7:12, 14)
    this.bier = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({color: '#8a5a32'}), linen = new THREE.MeshLambertMaterial({color: '#f2ede0'}), dark = new THREE.MeshLambertMaterial({color: '#5a3a20'});
    for (const z of [-0.3, 0.3]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.7, 8), wood); pole.rotation.z = Math.PI / 2; pole.position.set(0, -0.02, z); pole.castShadow = true; this.bier.add(pole); }
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.64), dark); bed.castShadow = true; this.bier.add(bed);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.03, 0.7), linen); sheet.position.y = 0.045; this.bier.add(sheet);
    for (const x of [-1.0, 1.0]) for (const z of [-0.3, 0.3]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), wood); leg.position.set(x, -0.1, z); this.bier.add(leg); }
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 0.02), new THREE.MeshLambertMaterial({color: '#2f5ba0'})); fringe.position.set(0, -0.02, 0.36); this.bier.add(fringe);
    this.G.add(this.bier);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    R.add(this.sun, this.sun.target);
    for (let i = 0; i < 10; i++) { const c = makeCamel(101 + i * 13, ['#c2453f', '#2f5ba0', '#f2b92b', '#2f7f6a', '#8a3a8a'][i % 5]); this.G.add(c); this.camels.push(c); }
    for (const k of CAST_KEYS) {
      const card = new Card(COST[k], 2.05); this.G.add(card.mesh); this.cards[k] = card;
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); this.G.add(blob); this.blobs[k] = blob;
    }
    // Rebekah riding: a separate card that sits on the lead camel in the 'home' caravan
    const rider = new Card(COST.woman, 2.05); this.G.add(rider.mesh); this.cards.rider = rider;
    const stt = starTex();
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stt, color: new THREE.Color(3.0, 2.6, 1.5), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false})); s.layers.set(NOINK); s.renderOrder = 10; this.G.add(s); this.sparks.push(s); }
    // holy light: crossed soft planes (a shaft from above) + a gold pool on the ground
    const stx = shaftTex();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9), new THREE.MeshBasicMaterial({map: stx, color: new THREE.Color(1.5, 1.2, 0.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
      m.rotation.y = (i * Math.PI) / 3; m.layers.set(NOINK); this.G.add(m); this.shaft.push(m);
    }
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.4, 1.0, 0.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.pool.rotation.x = -Math.PI / 2; this.pool.layers.set(NOINK); this.G.add(this.pool);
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

  placeCamels(t: number, cs: CamelSt | undefined) {
    const f = cs?.f ?? 'none';
    const ride = this.cards.rider; ride.mesh.visible = false;
    this.camels.forEach((c, i) => {
      c.visible = f !== 'none';
      if (!c.visible) return;
      let x = 0, z = 0, ry = 0, kneel = cs?.kneel ?? 0, drink = 0, walk: number | null = null, look = 0;
      if (f === 'camp') {
        // a line beside the tent, heads toward the tent (-x)
        x = 1.6 + i * 1.25; z = 5.6 + (i % 2) * 0.35; ry = Math.PI; look = Math.sin(i * 1.7) * 0.4;
      } else if (f === 'road' || f === 'home') {
        // caravan in single file; road = going +x (to Nahor), home = coming -x toward the camp
        const k = cs?.k ?? 0;
        if (f === 'road') { x = lerp(28.6, 32.6, k) - i * 2.0; z = 6.0; ry = 0; }
        else { x = lerp(19, 14.5, k) + i * 2.0; z = 6.0; ry = Math.PI; }
        walk = t * 5.2 + i * 0.7; kneel = 0;
      } else if (f === 'well') {
        // 4 drinking at the trough (standing, heads toward +z), 6 kneeling behind
        if (i < 4) { x = TR.x0 + 0.5 + i * 1.0; z = TR.z - 1.95; ry = -Math.PI / 2; drink = cs?.drink ?? 0; kneel = drink > 0 ? 0 : (cs?.kneel ?? 1); }
        else { const j = i - 4; x = WELL.x - 0.2 + j * 1.25 + (j % 2) * 0.3; z = WELL.z - 4.9 - (j % 2) * 0.9; ry = -Math.PI / 2 + Math.sin(j * 2.1) * 0.35; kneel = cs?.drink ? 1 : (cs?.kneel ?? 1); look = Math.sin(j * 1.3 + t * 0.5) * 0.3; }
      }
      c.position.set(x, gH(x, z), z); c.rotation.y = ry;
      setCamel(c, {kneel, drink, walk, t, look});
      if (f === 'home' && i === 0 && cs?.rider) {
        const a: CastSt = {x, z, y: gH(x, z) + 1.55, pose: 'sit', face: 'grin', seed: 7, look: -0.5, item: ''};
        ride.mesh.visible = true; ride.mesh.position.set(a.x - 0.1, a.y!, a.z + 0.05); ride.mesh.scale.setScalar(1); ride.draw(a, t);
      }
    });
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const G = this.G;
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
    sm.uniforms.uT.value = t;
    sm.uniforms.uZen.value.set(...P.zen); sm.uniforms.uHor.value.set(...P.hor);
    sm.uniforms.uCloud.value.set(...(P.cloud ?? [1, 1, 1])); sm.uniforms.uCloudAmt.value = P.cloudAmt ?? 1;
    sm.uniforms.uSunCol.value.set(...(P.sunCol ?? [1, 0.85, 0.55])); sm.uniforms.uSunAmt.value = P.sunAmt ?? 1;
    sm.uniforms.uSunDir.value.set(...(P.sunDir ?? [-0.5, 0.45, -0.75])).normalize();
    // sun + shadow camera follow the look point so the far-off well yard gets shadows too
    const lp = st.cam.look;
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(lp[0] + spos[0], spos[1], lp[2] + spos[2]);
    this.sun.target.position.set(lp[0], 0, lp[2]);
    this.sun.intensity = 1;
    (G.userData.E as THREE.Group).visible = false;
    (G.userData.sheep as Sheep[]).forEach((s) => { const ph = s.userData.ph; const d = Math.max(0, Math.sin(t * 0.9 + ph)); s.userData.head.position.y = 0.66 - d * 0.32; s.userData.head.rotation.z = -d * 0.6; });
    // trough water level
    const wat = this.nahor.userData.water as THREE.Mesh; const wl = st.water ?? 0;
    wat.visible = wl > 0.02; wat.position.y = (this.nahor.userData.ty as number) + 0.14 + wl * 0.3;
    (wat.material as THREE.MeshLambertMaterial).map!.offset.set(t * 0.05, Math.sin(t) * 0.02);
    this.nahor.visible = st.loc === 'wall';
    this.palace.visible = st.loc === 'palace';
    const wallK = st.wall ?? 0;
    const segTop = (sg: {x: number; n0: number; s: number; base: number}) => { const p = Math.max(0, Math.min(1, (wallK - sg.s * 0.3) / 0.7)); const n = wallK >= 0.999 ? 7 : sg.n0 + (7 - sg.n0) * p; return n; };
    this.segs.forEach((sg) => { const n = segTop(sg); sg.courses.forEach((m, c) => { m.visible = c < Math.floor(n + 1e-6); }); sg.mer.visible = wallK >= 0.995; });
    this.rubble.forEach((r, i) => { r.visible = wallK < 0.6 + (i % 5) * 0.08; });
    this.burnt.visible = wallK < 0.99;
    const ruin = wallK < 0.45;
    this.gateTop.forEach((m) => (m.visible = !ruin));
    this.towers.forEach((m) => { if (m.userData.y0 === undefined) m.userData.y0 = m.position.y; const sc = ruin ? 0.5 : 1; m.scale.y = sc; m.position.y = m.userData.y0 * sc; });
    this.smoke.forEach((sp, i) => { sp.visible = !!st.smoke && st.loc === 'wall'; if (!sp.visible) return; const ph = (t * 0.35 + i / 6) % 1; sp.position.set(56 + Math.sin(i * 2.3) * 0.7 + ph * 0.4, gH(56, -8.4) + 0.2 + ph * 3.2, -8.4 + Math.cos(i) * 0.5); const sz = 0.6 + ph * 1.8; sp.scale.set(sz, sz, 1); (sp.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - ph); });
    this.torches.forEach((tg, i) => { tg.visible = !!st.night && st.loc === 'wall'; const fl = tg.children[1] as THREE.Sprite; const f = 1 + Math.sin(t * 13 + i * 2) * 0.08; fl.scale.set(1.1 * f, 1.4 * f, 1); });
    this.fox.visible = !!st.fox && st.loc === 'wall';
    if (st.fox) { const fx = st.fox; const sg = this.segs.reduce((a, b) => (Math.abs(b.x - fx.x) < Math.abs(a.x - fx.x) ? b : a)); const top = sg.base + Math.floor(segTop(sg) + 1e-6) * 0.6; this.fox.position.set(fx.x, top + Math.max(0, (fx.hop ?? 1) - 1) * 1.2, fx.z); }
    this.jar.visible = !!st.jar && st.loc === 'well';
    const bb = st.bier; this.bier.visible = !!bb;
    if (bb) { const bob = bb.walk ? Math.abs(Math.sin(t * 6.4)) * 0.03 : 0; this.bier.position.set(bb.x, gH(bb.x, bb.z) + BH + bob, bb.z); }
    this.placeCamels(t, st.camels);
    // holy light
    const hk = st.holy ?? 0; const ha = st.holyAt ?? [0, 0];
    this.shaft.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk) * (0.16 + 0.04 * Math.sin(t * 2.2 + i)); m.visible = hk > 0.01; m.position.set(ha[0], gH(ha[0], ha[1]) + 4.5, ha[1] - 0.9); });
    (this.pool.material as THREE.MeshBasicMaterial).opacity = Math.min(0.6, hk * 0.6); this.pool.visible = hk > 0.01; this.pool.position.set(ha[0], gH(ha[0], ha[1]) + 0.06, ha[1]);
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
    TONE.uWarmPos.value.copy(new THREE.Vector3(ha[0], 1.2, ha[1]).applyMatrix4(cam.matrixWorldInverse));
    const wk = Math.min(1, hk) * 0.5;
    TONE.uWarmCol.value.set(1.5 * wk, 0.8 * wk, 0.3 * wk); TONE.uWarmR.value = 6;
    if (this.cards.rider.mesh.visible) this.cards.rider.face(cam);
    if (this.fox.visible) { const cp = new THREE.Vector3(); cam.getWorldPosition(cp); this.fox.rotation.set(0, Math.atan2(cp.x - this.fox.position.x, cp.z - this.fox.position.z), 0); }
    // ---- sparkles ----
    const spk = st.sparkle;
    this.sparks.forEach((sp2, i) => {
      sp2.visible = !!spk && spk.k > 0 && spk.k < 1;
      if (!spk || !sp2.visible) return;
      const a = (i / 7) * Math.PI * 2 + spk.k * 2, r = (0.25 + (i % 3) * 0.18) * (spk.s ?? 1) * (0.4 + spk.k);
      sp2.position.set(spk.at[0] + Math.cos(a) * r, spk.at[1] + Math.sin(a) * r * 0.8 + (i % 2) * 0.1 * (spk.s ?? 1), spk.at[2]);
      const life = Math.sin(Math.min(1, spk.k * 1.4 - (i % 4) * 0.08) * Math.PI);
      const sz = Math.max(0.001, life) * 0.45 * (spk.s ?? 1) * (0.7 + (i % 3) * 0.3);
      sp2.scale.set(sz, sz, 1);
    });
    // ---- cast ----
    for (const [k, card] of Object.entries(this.cards)) {
      if (k === 'rider') continue;
      const a = st.cast[k];
      const blob = this.blobs[k];
      card.mesh.visible = !!a; blob.visible = false;
      if (!a) continue;
      card.mesh.position.set(a.x, a.y ?? 0, a.z);
      card.mesh.scale.setScalar(a.scale ?? 1);
      if (!a.lie) { blob.visible = true; blob.position.set(a.x, (a.y ?? 0) + 0.04, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
  // the king's throne room at Shushan: bright, warm
  palace: {lit: [1.6, 1.44, 1.22], shd: [0.64, 0.58, 0.92], tint: [1.0, 0.97, 0.93], zen: [0.1, 0.32, 0.86], hor: [0.7, 0.8, 0.95], fog: '#e8d0b0', fogNear: 90, fogFar: 460, cloudAmt: 0.5, sunPos: [-4, 18, 9], sunDir: [0.15, 0.9, 0.35], sat: 1.15},
  // Jerusalem in ruins: dusty, overcast
  ruin: {lit: [1.45, 1.32, 1.18], shd: [0.56, 0.52, 0.8], tint: [0.98, 0.95, 0.92], zen: [0.32, 0.4, 0.6], hor: [0.8, 0.76, 0.72], fog: '#c8b8a8', fogNear: 70, fogFar: 380, cloud: [0.86, 0.84, 0.83], cloudAmt: 0.95, sunAmt: 0.5, sunPos: [-6, 16, 10], sat: 0.98},
  // night shift at the wall (Neh 4:21-23)
  night: {lit: [1.0, 1.0, 1.32], shd: [0.4, 0.4, 0.76], tint: [0.9, 0.92, 1.06], zen: [0.03, 0.05, 0.2], hor: [0.14, 0.18, 0.38], fog: '#1a2040', fogNear: 40, fogFar: 260, cloud: [0.3, 0.32, 0.45], cloudAmt: 0.25, sunCol: [0.6, 0.7, 1], sunAmt: 0.3, sunDir: [-0.3, 0.5, -0.6], sunPos: [-6, 16, 10], sat: 1.0},
  // noon at Sychar (v6 "about the sixth hour"): high white sun, deep blue sky, short shadows
  noon: {lit: [1.64, 1.46, 1.22], shd: [0.6, 0.56, 0.92], tint: [1.0, 0.97, 0.93], zen: [0.08, 0.3, 0.88], hor: [0.68, 0.8, 0.96], fog: '#e8d0b0', fogNear: 90, fogFar: 460,
    cloud: [1, 0.98, 0.95], cloudAmt: 0.5, sunCol: [1, 0.92, 0.7], sunAmt: 1.2, sunDir: [0.15, 0.92, 0.35], sunPos: [-4, 18, 7], sat: 1.18},
  // bright desert afternoon at Abraham's camp
  day: {lit: [1.62, 1.42, 1.18], shd: [0.62, 0.56, 0.9], tint: [1.0, 0.96, 0.92], zen: [0.1, 0.32, 0.86], hor: [0.7, 0.8, 0.95], fog: '#e8c8a8', fogNear: 90, fogFar: 460,
    cloud: [1, 0.97, 0.94], cloudAmt: 0.6, sunCol: [1, 0.85, 0.6], sunAmt: 1, sunDir: [-0.4, 0.5, 0.75], sunPos: [-9, 15, 12], sat: 1.18},
  // evening at the well (v11): golden low sun, still bright, warm sky
  eve: {lit: [1.6, 1.4, 1.12], shd: [0.58, 0.52, 0.9], tint: [1.02, 0.96, 0.9], zen: [0.12, 0.3, 0.8], hor: [0.95, 0.84, 0.68], fog: '#f0c090', fogNear: 80, fogFar: 420,
    cloud: [1, 0.86, 0.72], cloudAmt: 0.65, sunCol: [1, 0.72, 0.4], sunAmt: 1.2, sunDir: [-0.6, 0.25, 0.5], sunPos: [-11, 9, 9], sat: 1.2},
  // eventide back home (v63): orange-pink dusk
  dusk: {lit: [1.6, 1.18, 0.92], shd: [0.52, 0.42, 0.8], tint: [1.06, 0.9, 0.86], zen: [0.22, 0.22, 0.55], hor: [1.0, 0.62, 0.45], fog: '#e8a080', fogNear: 70, fogFar: 380,
    cloud: [1, 0.72, 0.6], cloudAmt: 0.75, sunCol: [1, 0.6, 0.3], sunAmt: 1.3, sunDir: [0.7, 0.14, 0.2], sunPos: [12, 6, 6], sat: 1.2},
};

const GRADE_DAY: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.84, 0.95, 1], sat: [1.1, 1.2, 1.1], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.008, 0.006], vig: [0.16, 0.42]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new RebWorld(), []);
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
      WebkitTextStroke: '10px #141014', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.35), 0 0 16px rgba(0,0,0,0.3)', letterSpacing: -0.5}}>{w.w.replace(/^five\b/i, '5')}</div>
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

export const NehEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  if (s.popY === undefined && s.coc >= 10) s.popY = 285;
  const filt = s.gray ? `grayscale(${s.gray}) contrast(1.15)` : '';
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: filt || undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
        {s.night ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: s.night, background: 'radial-gradient(ellipse at 55% 55%, rgba(255,214,170,1) 0%, rgba(150,150,210,1) 45%, rgba(40,50,110,1) 100%)'}} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.popY ?? 330} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
