// Episode 49: Paul and Barnabas at Lystra (Acts 14:8-20), Gate engine. Formerly: Episode 20: the boy Jesus lost for three days, found in the temple (Luke 2:41-52), ~50 s, Formula v3.
// Engine from Bartimaeus.tsx. Sets: locations9 village street = Jerusalem; locations14 road home (x +150) and
// temple court (x -150) added as children of the street group, Jerusalem skyline far behind the street.
// The sun + shadow camera follow the camera's look point so every set gets shadows.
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
import {buildTempleCourt, buildRoad, buildCityFar} from './locations14';
import timing from '../../public/episodes/49-lystra/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/49-lystra/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const LYS_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const END = LYS_FRAMES / 30;


// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  paul: {body: '#b8423a', body2: '#efe0c0', long: 1.45, belt: '#6b4226', wrap: '#e8d8b0', beard: '#3b2a20', mustache: '#3b2a20', bald: true},
  barn: {body: '#2f5ba0', body2: '#efe0c0', long: 1.5, sash: '#e0b13a', beard: '#8a7a6a', mustache: '#8a7a6a', hair: '#8a7a6a'},
  lame: {body: '#9a8a6a', body2: '#d8c9a4', long: 1.3, stripes: true, belt: '#5a4028', beard: '#5a3b26', mustache: '#5a3b26', hair: '#5a3b26'},
  priest: {body: '#f3ead6', body2: '#ffffff', long: 1.6, sash: '#d8a32a', wrap: '#b8262f', beard: '#e8e8e8', mustache: '#e8e8e8'},
  ag1: {body: '#4a3a5a', body2: '#d8c9a4', long: 1.4, belt: '#2c1a17', hood: '#3a2c48', beard: '#2c1a17', mustache: '#2c1a17'},
  ag2: {body: '#5a4a3a', body2: '#d8c9a4', long: 1.35, wrap: '#3a3a3a', beard: '#3b2a20', goatee: '#3b2a20'},
  c0: {body: '#c2453f', body2: '#f3e3c3', long: 1.4, wrap: '#2f5ba0', lashes: true},
  c1: {body: '#5f9a4a', body2: '#ead9b2', long: 1.1, beard: '#6b4429', mustache: '#2c1a17', hood: '#9a7a4e'},
  c2: {body: '#e0b13a', body2: '#f3e3c3', long: 1.5, wrap: '#8f3a6a', lashes: true},
  c3: {body: '#4a6fa5', body2: '#f1e2c0', long: 1.2, belt: '#c98a2e', beard: '#3b2a20', hair: '#3b2a20'},
  c4: {body: '#b0603a', body2: '#ead9b2', long: 1.3, hair: '#2c1a17', mustache: '#2c1a17'},
  c5: {body: '#7a9a9a', body2: '#f3e3c3', long: 1.5, wrap: '#d27d3a', lashes: true},
  c6: {body: '#9a4a5a', body2: '#f1e2c0', long: 1.2, beard: '#2c1a17', wrap: '#e8d8b0'},
  c7: {body: '#3f8f6a', body2: '#f3e3c3', long: 1.1, hair: '#5a3b26', goatee: '#5a3b26'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  cloak?: number;
  litter?: V3; mat?: boolean; bowl3d?: boolean;
  oxen?: {x: number; z: number; walk: boolean};
  rocks?: boolean;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'temple', mood: 'day', shake: 0, coc: 0, cast: {}, mat: false, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local). The locations14 court at x -150 = the temple of Jupiter "before their city"; its gate (z 14) opens on a paved square.
const TC = {x: -150, z: 0};
const RD = {x: 150, z: 0};
const GZ = 14;
const PA = {x: TC.x + 0.5, z: GZ + 5.0};    // Paul preaching
const BA = {x: TC.x - 0.7, z: GZ + 4.7};    // Barnabas beside him
const LM = {x: TC.x + 2.5, z: GZ + 6.6};    // the lame man on his mat
const STATUE = {x: TC.x - 5.8, z: GZ + 3.0};
const OXZ = GZ + 5.9;                        // the oxen walk in along x at this z
const LIE = {x: RD.x + 3.0, z: 0.6};         // Paul lying on the road outside town
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const SPOTS: [string, number, number][] = [['c0', -0.9, -0.5], ['c1', 1.0, -0.4], ['c2', 1.9, 0.5], ['c3', -1.8, 0.6], ['c4', 2.6, -0.6], ['c5', -2.7, -0.4], ['c6', 0.4, -1.3], ['c7', 3.3, 0.4]];
type Mood = 'walk' | 'still' | 'cheer' | 'shrug' | 'shock' | 'kneel' | 'stone' | 'angry' | 'worried';
const CM: Record<Mood, [string, Face2, string, string?]> = {walk: ['stand', 'neutral', 'walk'], still: ['stand', 'neutral', 'none'], cheer: ['cheer', 'laugh', 'none'], shrug: ['shrug', 'worried', 'none'], shock: ['scared', 'shock', 'none'],
  kneel: ['kneel', 'grin', 'none'], stone: ['pointUp', 'angry', 'none', 'stone'], angry: ['point', 'angry', 'none'], worried: ['stand', 'worried', 'none']};
const crowd = (mood: Mood, cx: number, cz: number, n = 8, o: {skip?: string[]; look?: number; dx?: number; sc?: number} = {}): Record<string, CastSt> => {
  const [pose, face, motion, item] = CM[mood];
  const out: Record<string, CastSt> = {};
  const sc = o.sc ?? 1;
  SPOTS.slice(0, n).forEach(([k, dx, dz], i) => {
    if (o.skip?.includes(k)) return;
    out[k] = {x: cx + dx * sc + (o.dx ?? 0), z: cz + dz * sc, pose: mood === 'shock' && i % 2 ? 'shrug' : mood === 'stone' && i % 3 === 2 ? 'point' : pose, face, motion, item: mood === 'stone' && i % 3 !== 2 ? item : undefined, seed: 11 + i * 1.3, look: o.look ?? (i % 2 ? 0.4 : -0.4)};
  });
  return out;
};
const fakeTalk = (t: number) => 0.45 + 0.35 * Math.sin(t * 17) * Math.sin(t * 5.3);
const PAUL = (o: Partial<CastSt> = {}) => who('paul', PA.x, PA.z, {face: 'calm', look: 0.3, ...o});
const BARN = (o: Partial<CastSt> = {}) => who('barn', BA.x, BA.z, {face: 'calm', look: 0.3, ...o});
const LAME = (o: Partial<CastSt> = {}) => who('lame', LM.x, LM.z, {pose: 'sit', face: 'neutral', look: -0.5, ...o});
const leapY = (t: number, a = 0.4) => Math.abs(Math.sin(t * 5.5)) * a;
// worshipping crowd kneeling in front of the gate, behind Paul + Barnabas (cards face the camera, so they read as the audience)
const WSPOTS: [string, number, number][] = [['c0', -1.45, 1.2], ['c1', 1.65, 1.2], ['c4', -1.1, 2.2], ['c5', 1.3, 2.2], ['c2', -2.1, 0.6], ['c3', 2.2, 0.6], ['c6', -1.9, 2.0], ['c7', 2.0, 2.0]];
const WORSHIP = (n = 8): Record<string, CastSt> => Object.fromEntries(WSPOTS.slice(0, n).map(([k, dx, dz], i) => [k, {x: TC.x - 0.1 + dx, z: PA.z + dz, pose: 'kneel', face: i % 2 ? 'grin' : 'laugh', seed: 11 + i * 1.3, look: dx < 0 ? 0.6 : -0.6} as CastSt]));
const CLOSE = (x: number, z: number, t: number, a: number, b: number, o: {dx?: number; y?: number; ly?: number; d0?: number; d1?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [x + (o.dx ?? 0), o.y ?? 1.42, z + (o.d0 ?? 3.3)]], [b, [x + (o.dx ?? 0) * 0.9, o.y ?? 1.42, z + (o.d1 ?? 2.85)]]]) as V3,
  look: [x, o.ly ?? 1.32, z] as V3, fov: o.fov ?? 40, roll: o.roll});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A crowd tried to worship Paul as a god. (frame 0: crowd kneeling before Paul + Barnabas at the gate, priest with a garland, oxen, gold statue)
const HOOK = (t: number, a: number, b: number, gray = 0): State => base({coc: 0, gray, oxen: {x: TC.x - 3.0, z: OXZ - 1.6, walk: false},
  pop: gray ? undefined : {text: 'WORSHIPPED AS A GOD', k: 0.3 + (t - a), color: '#ffd84a'},
  cam: {pos: kf(t, [[a, [TC.x + 0.4, 2.5, GZ + 12.8]], [b, [TC.x + 0.4, 2.4, GZ + 11.8]]]), look: [TC.x - 0.1, 1.25, PA.z + 0.6], fov: 46, roll: -2},
  cast: {...WORSHIP(7), ...PAUL({pose: 'scared', face: 'shock', look: 0}), ...BARN({pose: 'scared', face: 'shock', look: 0}), ...who('priest', TC.x + 1.9, GZ + 5.4, {pose: 'give', item: 'garland', face: 'grin', look: -0.5})}});
sh(0, (t) => HOOK(t, 0, W('0:Then')));
// ===== 0b. Then they stoned him. (low angle: the same crowd on its feet with stones raised)
const STONES = (t: number, a: number, b: number, gray = 0): State => base({coc: 9, gray, shake: shakeAt(t, a + 0.2, 3, 0.4),
  pop: popAt(t, a + 0.15, 'STONED', '#ff6a4a'),
  cam: {pos: kf(t, [[a, [TC.x + 0.2, 0.75, GZ + 9.6]], [b, [TC.x + 0.2, 0.8, GZ + 8.8]]]), look: [TC.x + 0.1, 1.75, GZ + 4.6], fov: 46, roll: 4},
  cast: {...crowd('stone', TC.x + 0.1, GZ + 4.4, 8, {look: 0, sc: 0.9})}});
sh(W('0:Then'), (t) => STONES(t, W('0:Then'), W('1:You')));

// ===== 1. You see, Paul and Barnabas are preaching (two-shot, Paul preaching, crowd listening behind)
sh(W('1:You'), (t) => base({coc: 9, pop: popAt(t, W('1:Paul'), 'PAUL & BARNABAS', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:You'), [TC.x - 0.1, 1.35, GZ + 9.3]], [W('1:town'), [TC.x - 0.1, 1.35, GZ + 8.6]]]), look: [TC.x - 0.1, 1.2, PA.z], fov: 44, roll: 2},
  cast: {...PAUL({pose: 'hands', talk: fakeTalk(t), look: 0.1}), ...BARN({look: 0.4}), ...crowd('still', TC.x - 0.2, GZ + 2.2, 6, {look: 0})}}));
// ===== 1b. in a town called Lystra. (high wide over the square: gate, gold statue, crowd)
sh(W('1:town'), (t) => base({coc: 0, ref: 'ACTS 14:6-8', pop: popAt(t, W('1:Lystra'), 'LYSTRA', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:town'), [TC.x + 3.0, 4.6, GZ + 17.5]], [W('2:In'), [TC.x + 2.6, 4.0, GZ + 16.0]]]), look: [TC.x - 1.2, 2.4, GZ + 3], fov: 50},
  cast: {...PAUL({pose: 'hands', talk: fakeTalk(t)}), ...BARN(), ...LAME(), ...crowd('still', TC.x - 0.2, GZ + 2.2, 8, {look: 0})}}));

// ===== 2. In the crowd sits a man who has never walked. (side push on the lame man on his mat among standing people)
sh(W('2:In'), (t) => base({coc: 10, mat: true, ref: 'ACTS 14:8', pop: popAt(t, W('2:never'), 'NEVER WALKED', '#ffffff'),
  cam: {pos: kf(t, [[W('2:In'), [LM.x - 0.3, 1.05, LM.z + 3.6]], [W('3:Paul'), [LM.x - 0.25, 1.0, LM.z + 2.7]]]), look: [LM.x + 0.1, 0.95, LM.z], fov: 42, roll: -3},
  cast: {...LAME({face: 'sad', look: -0.6}), ...who('c2', LM.x - 1.3, LM.z - 0.9, {look: -0.4}), ...who('c4', LM.x + 1.4, LM.z - 1.1, {look: -0.6})}}));

// ===== 3. Paul sees (Paul close, eyes locked to the right)
sh(W('3:Paul'), (t) => base({coc: 12, cam: CLOSE(PA.x, PA.z, t, W('3:Paul'), W('3:faith'), {dx: -0.3, roll: 3}),
  cast: {...PAUL({face: 'determined', look: 0.8})}}));
// ===== 3b. he has faith to be healed. (the lame man looks up, hopeful)
sh(W('3:faith'), (t) => base({coc: 12, mat: true, pop: popAt(t, W('3:faith'), 'FAITH', '#ffd84a'), sparkle: {at: [LM.x + 0.2, 1.8, LM.z + 0.1], k: k01(t, W('3:faith'), W('3:faith') + 1.0), s: 0.45},
  cam: {pos: kf(t, [[W('3:faith'), [LM.x + 0.1, 1.1, LM.z + 3.0]], [W('4:Stand'), [LM.x + 0.1, 1.1, LM.z + 2.6]]]), look: [LM.x, 1.02, LM.z], fov: 40},
  cast: {...LAME({face: 'calm', look: -0.7})}}));

// ===== 4. [paul] Stand upright on thy feet. (two-shot: Paul points at him, loud)
sh(W('4:Stand'), (t) => base({coc: 8, mat: true, ref: 'ACTS 14:10', pop: popAt(t, W('4:Stand'), 'STAND UP!', '#ffd84a'),
  cam: {pos: kf(t, [[W('4:Stand'), [LM.x - 0.65, 1.3, LM.z + 5.8]], [W('5:And'), [LM.x - 0.65, 1.3, LM.z + 5.2]]]), look: [LM.x - 0.65, 1.05, LM.z - 0.3], fov: 44, roll: -2},
  cast: {...who('paul', LM.x - 1.35, LM.z - 0.6, {pose: 'point', face: 'yell', talk: talk(t), look: 0.6}), ...LAME({face: 'shock', look: -0.6})}}));

// ===== 5. And the man leaps up, and walks. (he springs up, then walks)
sh(W('5:And'), (t) => {
  const jump = t < W('5:walks') - 0.1;
  const x = LM.x - 1.0 * k01(t, W('5:walks') - 0.1, W('6:The'));
  return base({coc: 7, mat: t < W('5:leaps'), pop: popAt(t, W('5:leaps'), 'LEAPS!', '#ffd84a', W('5:walks')) ?? popAt(t, W('5:walks'), 'WALKS!', '#ffffff'),
    cam: {pos: kf(t, [[W('5:And'), [LM.x - 0.4, 1.4, LM.z + 5.4]], [W('6:The'), [LM.x - 0.8, 1.4, LM.z + 5.0]]]), look: [x, 1.4, LM.z], fov: 44},
    cast: {...who('lame', x, LM.z, {pose: t < W('5:leaps') ? 'sit' : jump ? 'cheer' : 'stand', motion: jump ? 'none' : 'walk', y: t >= W('5:leaps') && jump ? leapY(t, 0.5) : 0, face: t < W('5:leaps') ? 'shock' : 'laugh', look: -0.3}),
      ...who('c2', LM.x - 2.2, LM.z - 1.0, {pose: 'scared', face: 'shock', look: 0.4}), ...who('c4', LM.x + 1.4, LM.z - 1.1, {pose: 'scared', face: 'shock', look: -0.5})}});
});

// ===== 6. The crowd goes wild. (wide: crowd cheering around the healed man)
sh(W('6:The'), (t) => base({coc: 3, shake: shakeAt(t, W('6:wild'), 3, 0.4), pop: popAt(t, W('6:wild'), 'GOES WILD', '#ffd84a'),
  cam: {pos: kf(t, [[W('6:The'), [TC.x + 1.2, 1.9, GZ + 14.5]], [W('7:The'), [TC.x + 1.0, 2.1, GZ + 13.0]]]), look: [TC.x + 0.8, 1.3, GZ + 5.0], fov: 48, roll: 3},
  cast: {...who('lame', LM.x - 0.8, LM.z, {pose: 'cheer', face: 'laugh', y: leapY(t, 0.35)}), ...PAUL({face: 'grin'}), ...BARN({face: 'grin'}), ...crowd('cheer', TC.x + 0.4, GZ + 3.0, 8, {look: 0})}}));

// ===== 7. [crowd] The gods are come down to us (a man in the crowd yelling, arms up)
sh(W('7:The'), (t) => base({coc: 12, ref: 'ACTS 14:11', pop: popAt(t, W('7:gods'), 'THE GODS ARE HERE!', '#ffd84a'),
  cam: CLOSE(TC.x + 1.0, GZ + 3.3, t, W('7:The'), W('7:likeness'), {dx: 0.3, roll: -4}),
  cast: {...who('c1', TC.x + 1.0, GZ + 3.3, {pose: 'armsUp', face: 'yell', talk: talk(t), look: 0}), ...who('c3', TC.x - 0.6, GZ + 2.6, {pose: 'cheer', face: 'laugh'})}}));
// ===== 7b. in the likeness of men! (low wide: the crowd drops to its knees before Paul + Barnabas)
sh(W('7:likeness'), (t) => base({coc: 5, shake: shakeAt(t, W('7:likeness') + 0.1, 3, 0.25),
  cam: {pos: kf(t, [[W('7:likeness'), [TC.x - 0.3, 2.3, GZ + 12.0]], [W('8:They'), [TC.x - 0.3, 2.2, GZ + 11.2]]]), look: [TC.x - 0.1, 1.2, PA.z + 0.6], fov: 46},
  cast: {...WORSHIP(8), ...PAUL({pose: 'shrug', face: 'worried', look: 0}), ...BARN({pose: 'shrug', face: 'worried', look: 0})}}));

// ===== 8. They call Barnabas (Barnabas close, puzzled)
sh(W('8:They'), (t) => base({coc: 12, ref: 'ACTS 14:12', cam: CLOSE(BA.x, BA.z, t, W('8:They'), W('8:Jupiter'), {dx: 0.3, roll: -3}),
  cast: {...BARN({face: 'worried', pose: 'shrug', look: 0.2})}}));
// ===== 8b. Jupiter, king of the gods. (crane up the gold statue of Jupiter with its thunderbolt)
sh(W('8:Jupiter'), (t) => base({coc: 0, pop: popAt(t, W('8:Jupiter'), 'JUPITER', '#ffd84a', 99, after(t, W('8:king')) ? 'KING OF THE GODS' : undefined),
  sparkle: {at: [STATUE.x + 0.75, 4.9, STATUE.z + 0.2], k: k01(t, W('8:Jupiter'), W('8:Jupiter') + 1.2), s: 1.0},
  cam: {pos: kf(t, [[W('8:Jupiter'), [STATUE.x + 1.8, 1.6, STATUE.z + 10.5]], [W('9:Then'), [STATUE.x + 1.6, 2.4, STATUE.z + 9.6]]]), look: kf(t, [[W('8:Jupiter'), [STATUE.x + 0.3, 3.0, STATUE.z]], [W('9:Then'), [STATUE.x + 0.3, 3.3, STATUE.z]]]) as V3, fov: 46},
  cast: {...BARN({x: STATUE.x + 1.9, z: STATUE.z + 1.6, face: 'worried', look: -0.5} as any)}}));

// ===== 9. Then the priest of Jupiter (the priest walks out of the temple gate, garland in hand)
sh(W('9:Then'), (t) => {
  const z = lerp(GZ - 2.0, GZ + 3.0, sstep(k01(t, W('9:Then'), W('9:oxen') + 0.2)));
  return base({coc: 7, ref: 'ACTS 14:13', pop: popAt(t, W('9:priest'), 'PRIEST OF JUPITER', '#ffd84a'),
    cam: {pos: [TC.x + 0.9, 1.45, z + 3.6], look: [TC.x + 0.4, 1.3, z], fov: 44},
    cast: {...who('priest', TC.x + 0.4, z, {pose: 'carry', item: 'garland', motion: 'walk', face: 'grin', look: 0})}});
});
// ===== 9b. brings oxen (side tracking shot: two oxen with garlands walk in along the square)
const oxX = (t: number) => lerp(TC.x - 9.5, TC.x - 3.6, sstep(k01(t, W('9:oxen') - 0.2, W('9:sacrifice') + 0.3)));
sh(W('9:oxen'), (t) => {
  const x = oxX(t);
  return base({coc: 6, oxen: {x, z: OXZ, walk: true}, pop: popAt(t, W('9:oxen'), 'OXEN', '#ffffff', W('9:garlands')) ?? popAt(t, W('9:garlands'), '+ GARLANDS', '#ff7aa0'),
    cam: {pos: [x + 0.9, 1.5, OXZ + 7.6], look: [x + 0.9, 1.0, OXZ], fov: 44, roll: 2},
    cast: {...who('priest', x + 2.6, OXZ + 0.5, {pose: 'carry', item: 'garland', motion: 'walk', face: 'grin', look: 0.6}), ...who('c6', x - 0.6, OXZ + 1.3, {motion: 'walk', face: 'grin', look: 0.6})}});
});
// ===== 9c. to sacrifice to them. (wide: oxen, priest offering the garland to Paul, crowd kneeling)
sh(W('9:sacrifice'), (t) => base({coc: 3, oxen: {x: TC.x - 3.6, z: OXZ, walk: false}, pop: popAt(t, W('9:sacrifice'), 'A SACRIFICE', '#ffd84a'),
  cam: {pos: kf(t, [[W('9:sacrifice'), [TC.x - 0.8, 1.7, GZ + 14.0]], [W('10:But'), [TC.x - 0.6, 1.8, GZ + 13.0]]]), look: [TC.x - 0.8, 1.2, GZ + 5.0], fov: 46, roll: -2},
  cast: {...WORSHIP(6), ...PAUL({pose: 'scared', face: 'shock', look: -0.2}), ...BARN({pose: 'scared', face: 'shock', look: 0.3}), ...who('priest', TC.x - 1.6, GZ + 5.6, {pose: 'give', item: 'garland', face: 'grin', look: 0.6})}}));

// ===== 10. But here's the weird part. (freeze + gray + "?")
const PRE10 = (t: number) => base({coc: 3, oxen: {x: TC.x - 3.6, z: OXZ, walk: false}, cam: {pos: [TC.x - 0.6, 1.8, GZ + 13.0], look: [TC.x - 0.8, 1.2, GZ + 5.0], fov: 46, roll: -2},
  cast: {...WORSHIP(6), ...PAUL({pose: 'scared', face: 'shock', look: -0.2}), ...BARN({pose: 'scared', face: 'shock', look: 0.3}), ...who('priest', TC.x - 1.6, GZ + 5.6, {pose: 'give', item: 'garland', face: 'grin', look: 0.6})}});
sh(W('10:But'), (t) => ({...PRE10(t), freeze: W('10:But') - 0.02, gray: 1, question: k01(t, W('10:weird'), W('10:weird') + 0.6)}));

// ===== 11. Paul gets called Mercury. (Paul close, gold sparkle)
sh(W('11:Paul'), (t) => base({coc: 12, ref: 'ACTS 14:12', pop: popAt(t, W('11:Mercury'), 'MERCURY', '#ffd84a', 99, after(t, W('11:Mercury')) ? "THE GODS' MESSENGER" : undefined),
  sparkle: {at: [PA.x + 0.45, 1.85, PA.z + 0.1], k: k01(t, W('11:Mercury'), W('11:Mercury') + 1.0), s: 0.7},
  cam: CLOSE(PA.x, PA.z, t, W('11:Paul'), W('11:Because'), {dx: 0.25, roll: 3}),
  cast: {...PAUL({face: 'shock', pose: 'shrug', look: 0.1})}}));
// ===== 11b. Because he does all the talking. (two-shot: Paul talking nonstop, Barnabas silent)
sh(W('11:Because'), (t) => base({coc: 9, pop: popAt(t, W('11:talking'), 'CHIEF SPEAKER', '#ffffff'),
  cam: {pos: kf(t, [[W('11:Because'), [TC.x - 0.1, 1.35, GZ + 9.0]], [W('12:Paul'), [TC.x - 0.1, 1.35, GZ + 8.2]]]), look: [TC.x - 0.1, 1.22, PA.z], fov: 42, roll: -2},
  cast: {...PAUL({pose: 'hands', face: 'determined', talk: fakeTalk(t), look: 0.2}), ...BARN({face: 'smug', look: 0.6})}}));

// ===== 12. Paul and Barnabas tear their clothes (both, hands at their collars, shaking)
sh(W('12:Paul'), (t) => base({coc: 9, ref: 'ACTS 14:14', pop: popAt(t, W('12:tear'), 'TORE THEIR CLOTHES', '#ff6a4a'),
  cam: {pos: kf(t, [[W('12:Paul'), [TC.x - 0.1, 1.3, GZ + 9.4]], [W('12:rush'), [TC.x - 0.1, 1.3, GZ + 8.8]]]), look: [TC.x - 0.1, 1.2, PA.z], fov: 44, roll: 3},
  cast: {...PAUL({pose: 'cry', face: 'worried', motion: 'shake', look: 0}), ...BARN({pose: 'cry', face: 'worried', motion: 'shake', look: 0})}}));
// ===== 12b. and rush in. (they run at the camera into the kneeling crowd)
sh(W('12:rush'), (t) => {
  const z = lerp(PA.z - 2.0, PA.z + 1.6, k01(t, W('12:rush'), W('13:Sirs')));
  return base({coc: 6, shake: 0.15,
    cam: {pos: [TC.x + 0.1, 1.2, z + 4.0], look: [TC.x, 1.25, z], fov: 46},
    cast: {...who('paul', TC.x + 0.5, z, {motion: 'run', face: 'worried', look: 0}), ...who('barn', TC.x - 0.7, z - 0.4, {motion: 'run', face: 'worried', look: 0}),
      ...crowd('kneel', TC.x, z - 2.2, 5, {look: 0})}});
});

// ===== 13. [paul] Sirs, why do ye these things? (Paul pleading, close)
sh(W('13:Sirs'), (t) => base({coc: 12, ref: 'ACTS 14:15', pop: popAt(t, W('13:why'), 'WHY?!', '#ffffff'),
  cam: CLOSE(PA.x, PA.z + 1.6, t, W('13:Sirs'), W('13:We'), {dx: -0.25, roll: -3}),
  cast: {...who('paul', PA.x, PA.z + 1.6, {pose: 'plead', face: 'worried', talk: talk(t), look: 0})}}));
// ===== 13b. We also are men. (Paul + Barnabas, palms out; crowd on its knees, confused)
sh(W('13:We'), (t) => base({coc: 6, pop: popAt(t, W('13:men'), 'JUST MEN', '#ffd84a'),
  cam: {pos: kf(t, [[W('13:We'), [TC.x + 0.1, 1.4, GZ + 11.8]], [W('14:Then'), [TC.x + 0.1, 1.4, GZ + 11.0]]]), look: [TC.x, 1.15, GZ + 5.4], fov: 44},
  cast: {...who('paul', TC.x + 0.5, GZ + 6.6, {pose: 'hands', face: 'determined', talk: talk(t), look: 0}), ...who('barn', TC.x - 0.8, GZ + 6.3, {pose: 'hands', face: 'calm', look: 0}),
    ...crowd('kneel', TC.x - 0.1, GZ + 3.4, 7, {look: 0})}}));

// ===== 14. Then men from Antioch and Iconium arrive, (two hooded men stride into the square from the side)
sh(W('14:Then'), (t) => {
  const x = lerp(TC.x + 9.0, TC.x + 3.6, sstep(k01(t, W('14:Then'), W('14:turn'))));
  return base({coc: 8, ref: 'ACTS 14:19', pop: popAt(t, W('14:Antioch'), 'FROM ANTIOCH', '#ffffff', W('14:Iconium')) ?? popAt(t, W('14:Iconium'), '+ ICONIUM', '#ffffff'),
    cam: {pos: [x - 1.0, 1.3, GZ + 10.4], look: [x - 0.3, 1.2, GZ + 6.6], fov: 44, roll: 3},
    cast: {...who('ag1', x, GZ + 6.6, {motion: 'walk', face: 'angry', look: -0.6}), ...who('ag2', x + 0.9, GZ + 5.7, {motion: 'walk', face: 'smug', look: -0.6})}});
});
// ===== 14b. and turn the crowd. (an agitator points at Paul; the crowd gets up, angry)
sh(W('14:turn'), (t) => base({coc: 6, pop: popAt(t, W('14:turn'), 'TURN THE CROWD', '#ff6a4a'),
  cam: {pos: kf(t, [[W('14:turn'), [TC.x + 2.7, 1.45, GZ + 12.4]], [W('15:Now'), [TC.x + 2.7, 1.45, GZ + 11.6]]]), look: [TC.x + 2.7, 1.2, GZ + 5.4], fov: 46, roll: -3},
  cast: {...who('ag1', TC.x + 3.6, GZ + 6.6, {pose: 'point', face: 'angry', talk: 0.5 + 0.4 * Math.sin(t * 15), look: -0.6}), ...who('ag2', TC.x + 4.6, GZ + 6.0, {pose: 'point', face: 'angry', look: -0.6}),
    ...crowd('angry', TC.x + 1.6, GZ + 3.6, 6, {look: 0.3, sc: 0.8})}}));

// ===== 15. Now the same crowd picks up stones. (low angle, stones raised)
sh(W('15:Now'), (t) => STONES(t, W('15:Now'), W('15:They')));
// ===== 15b. They drag Paul out of town, (the road outside town: two men haul him along the dust)
sh(W('15:They'), (t) => {
  const x = lerp(LIE.x - 5.0, LIE.x, sstep(k01(t, W('15:They'), W('15:thinking'))));
  return base({coc: 6, pop: popAt(t, W('15:out'), 'OUT OF TOWN', '#ffffff'),
    cam: {pos: [x - 0.6, 1.5, LIE.z + 6.4], look: [x - 0.4, 0.9, LIE.z], fov: 46, roll: 2},
    cast: {...who('paul', x, LIE.z, {lie: true, face: 'sleep'}), ...who('c4', x + 0.6, LIE.z - 0.6, {pose: 'carry', motion: 'walk', face: 'angry', look: 0.6}), ...who('c3', x + 1.5, LIE.z - 0.3, {pose: 'carry', motion: 'walk', face: 'angry', look: 0.6})}});
});
// ===== 15c. thinking he's dead. (high angle: Paul alone on the road among the stones)
sh(W('15:thinking'), (t) => base({coc: 4, rocks: true, gray: 0.35, pop: popAt(t, W('15:dead'), 'DEAD?', '#ffffff'),
  cam: {pos: kf(t, [[W('15:thinking'), [LIE.x - 0.8, 4.2, LIE.z + 4.2]], [W('16:His'), [LIE.x - 0.8, 3.6, LIE.z + 3.6]]]), look: [LIE.x - 0.8, 0.3, LIE.z], fov: 46},
  cast: {...who('paul', LIE.x, LIE.z, {lie: true, face: 'sleep'})}}));

// ===== 16. His friends gather around him. (they stand around him, worried)
sh(W('16:His'), (t) => base({coc: 5, rocks: true, ref: 'ACTS 14:20',
  cam: {pos: kf(t, [[W('16:His'), [LIE.x - 0.6, 2.2, LIE.z + 6.0]], [W('17:A'), [LIE.x - 0.6, 2.0, LIE.z + 5.3]]]), look: [LIE.x - 0.8, 0.8, LIE.z], fov: 46},
  cast: {...who('paul', LIE.x, LIE.z, {lie: true, face: 'sleep'}), ...who('barn', LIE.x - 1.9, LIE.z - 0.9, {face: 'cry', pose: 'cry', look: 0.4}),
    ...who('c0', LIE.x - 0.9, LIE.z - 1.3, {face: 'worried', look: 0.2}), ...who('c7', LIE.x + 0.5, LIE.z - 1.0, {face: 'worried', pose: 'pray', look: -0.3}), ...who('c5', LIE.x + 1.3, LIE.z - 0.4, {face: 'sad', look: -0.5})}}));

// ===== 17. A crowd tried to worship Paul as a god. Then they stoned him. (callback: the hook images, quick, grayed)
sh(W('17:A'), (t) => HOOK(t, W('17:A'), W('17:Then'), 0.7));
sh(W('17:Then'), (t) => STONES(t, W('17:Then'), W('17:And'), 0.7));
// ===== 17b. And he got up, (on the road: Paul stands up among his friends)
const FRIENDS = (cheer: boolean) => ({...who('barn', LIE.x - 2.4, LIE.z - 0.9, {face: cheer ? 'laugh' : 'shock', pose: cheer ? 'cheer' : 'scared', look: 0.4}),
  ...who('c0', LIE.x - 0.9, LIE.z - 1.3, {face: cheer ? 'grin' : 'shock', pose: 'scared', look: 0.2}), ...who('c7', LIE.x + 1.1, LIE.z - 1.0, {face: cheer ? 'laugh' : 'shock', pose: cheer ? 'cheer' : 'scared', look: -0.3})});
sh(W('17:And'), (t) => {
  const up = after(t, W('17:got') + 0.1);
  return base({coc: 6, rocks: true, pop: popAt(t, W('17:got'), 'GOT UP', '#ffd84a'), shake: shakeAt(t, W('17:got') + 0.1, 3, 0.3),
    cam: {pos: kf(t, [[W('17:And'), [LIE.x - 0.7, 1.4, LIE.z + 5.4]], [W('17:walked'), [LIE.x - 0.6, 1.4, LIE.z + 4.6]]]), look: [LIE.x - 0.6, 1.0, LIE.z], fov: 46},
    cast: {...(up ? who('paul', LIE.x - 0.6, LIE.z + 0.2, {face: 'determined', look: 0}) : who('paul', LIE.x, LIE.z, {lie: true, face: 'sleep'})), ...FRIENDS(up)}});
});
// ===== 17c. and walked right back into town. (final: Paul walks back into the square past the gold statue; the crowd stares; pull back + up)
sh(W('17:walked'), (t) => {
  const k = sstep(k01(t, W('17:walked'), END));
  const z = lerp(GZ + 9.5, GZ + 6.0, k);
  return base({coc: lerp(4, 0, k), rays: 0.3 * k, pop: popAt(t, W('17:town'), 'BACK INTO TOWN', '#ffd84a'),
    cam: {pos: lerp3([TC.x + 0.6, 1.5, GZ + 13.5], [TC.x + 1.6, 4.6, GZ + 20], k), look: lerp3([TC.x + 0.3, 1.3, z], [TC.x - 0.6, 2.8, GZ + 3], k), fov: 48},
    cast: {...who('paul', TC.x + 0.3, z, {motion: 'walk', face: 'determined', look: 0}), ...who('barn', TC.x - 1.0, z + 0.5, {motion: 'walk', face: 'grin', look: 0}),
      ...crowd('shock', TC.x - 0.2, GZ + 3.0, 8, {look: 0})}});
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
// the beggar's cloak: an inked, patched brown cloak drawn on a card
function cloakTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8a5a32'; g.strokeStyle = INK2; g.lineWidth = 14; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(180, 40); g.lineTo(332, 40); g.bezierCurveTo(420, 120, 470, 330, 490, 470); g.quadraticCurveTo(256, 500, 22, 470); g.bezierCurveTo(42, 330, 92, 120, 180, 40); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#6a4224'; for (const [x, y, w, h] of [[150, 260, 70, 60], [300, 340, 80, 56], [250, 150, 50, 50]]) { g.fillRect(x, y, w, h); g.lineWidth = 5; g.strokeRect(x, y, w, h); }
  g.strokeStyle = 'rgba(44,26,23,0.5)'; g.lineWidth = 6; for (const x of [140, 256, 372]) { g.beginPath(); g.moveTo(256 + (x - 256) * 0.35, 60); g.lineTo(x, 470); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}


// the woven reed mat
function matTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#c9a25e'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = (y / 16) % 2 ? '#b48a48' : '#d8b878'; g.fillRect(0, y, 256, 8); }
  g.strokeStyle = 'rgba(70,40,20,0.55)'; g.lineWidth = 3; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.strokeStyle = '#8a3a2a'; g.lineWidth = 10; g.strokeRect(6, 6, 244, 244);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the Beautiful gate: two tall pillars + a gold-trimmed lintel spanning the front-wall gap (x -4..4, z 14), bronze doors swung open inward
function buildGate() {
  const G = new THREE.Group();
  const stoneM = new THREE.MeshLambertMaterial({color: '#f1e4c4'}), goldM = new THREE.MeshLambertMaterial({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')});
  const bronze = new THREE.MeshLambertMaterial({color: '#c07a3a', emissive: new THREE.Color('#2a1404')});
  for (const sx of [-4.4, 4.4]) {
    box(G, 1.2, 8.2, 1.4, stoneM, sx, 4.1, GZ);
    box(G, 1.4, 0.3, 1.6, goldM, sx, 0.15, GZ); box(G, 1.4, 0.35, 1.6, goldM, sx, 6.5, GZ);
    for (const yy of [1.6, 3.2, 4.8]) box(G, 1.24, 0.12, 1.44, goldM, sx, yy, GZ);
  }
  box(G, 10.0, 1.3, 1.5, stoneM, 0, 8.75, GZ);
  box(G, 10.2, 0.3, 1.6, goldM, 0, 9.5, GZ); box(G, 10.0, 0.22, 1.56, goldM, 0, 8.05, GZ);
  for (let i = -4; i <= 4; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), goldM); r.position.set(i * 0.9, 8.75, GZ + 0.76); G.add(r); }
  // door leaves: hinged at the pillars, swung ~75 deg into the court
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group(); leaf.position.set(s * 3.8, 0, GZ - 0.4);
    box(leaf, 3.6, 7.6, 0.18, bronze, -s * 1.8, 3.8, 0);
    for (const yy of [1.2, 3.8, 6.4]) box(leaf, 3.4, 0.16, 0.24, goldM, -s * 1.8, yy, 0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), goldM); st.position.set(-s * (0.45 + i * 0.9), 0.6 + j * 1.3, 0.12); leaf.add(st); }
    leaf.rotation.y = s * 1.3; G.add(leaf);
  }
  // the paved square outside the gate (the court floor stops at z 25)
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(80, 70), new THREE.MeshLambertMaterial({map: matTex2()})); sq.rotation.x = -Math.PI / 2; sq.position.set(0, -0.005, GZ + 35); sq.receiveShadow = true; G.add(sq);
  return G;
}
function matTex2() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!;
  g.fillStyle = '#e9d6a8'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(120,90,50,0.55)'; g.lineWidth = 4;
  for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = ((y / 64) % 2) * 48; x < 512; x += 96) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(150,120,80,${0.1 + Math.random() * 0.15})`; g.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 14); return t;
}


// ---------------- new props: gold Jupiter statue, garlanded oxen, scattered stones ----------------
function buildJupiter() {
  const G = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({color: '#e9dcc0'}), gold = new THREE.MeshLambertMaterial({color: '#f0b53a', emissive: new THREE.Color('#4a2c00')});
  box(G, 1.7, 0.35, 1.7, stone, 0, 0.175, 0); box(G, 1.3, 1.6, 1.3, stone, 0, 1.15, 0); box(G, 1.6, 0.25, 1.6, stone, 0, 2.05, 0);
  box(G, 1.32, 0.1, 1.32, gold, 0, 1.75, 0); box(G, 1.32, 0.1, 1.32, gold, 0, 0.5, 0);
  const robe = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.62, 0), new THREE.Vector2(0.58, 0.4), new THREE.Vector2(0.48, 1.3), new THREE.Vector2(0.52, 1.75), new THREE.Vector2(0.3, 2.05), new THREE.Vector2(0.0, 2.1)], 20), gold);
  robe.position.y = 2.17; G.add(robe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), gold); head.position.y = 4.55; G.add(head);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 14), gold); beard.rotation.x = Math.PI; beard.position.set(0, 4.22, 0.14); G.add(beard);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.2, 14, 1, true), gold); crown.position.y = 4.85; G.add(crown);
  // raised right arm holding a thunderbolt
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.0, 10), gold); arm.position.set(0.62, 4.5, 0); arm.rotation.z = -0.5; G.add(arm);
  const sh2 = new THREE.Shape(); sh2.moveTo(0, 0.6); sh2.lineTo(0.18, 0.12); sh2.lineTo(0.06, 0.12); sh2.lineTo(0.2, -0.5); sh2.lineTo(-0.12, 0.02); sh2.lineTo(0.0, 0.02); sh2.lineTo(-0.1, 0.6); sh2.closePath();
  const bolt = new THREE.Mesh(new THREE.ExtrudeGeometry(sh2, {depth: 0.08, bevelEnabled: false}), new THREE.MeshLambertMaterial({color: '#ffe066', emissive: new THREE.Color('#7a5a00')}));
  bolt.position.set(0.88, 4.75, 0); bolt.scale.setScalar(1.2); G.add(bolt);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 10), gold); armL.position.set(-0.5, 3.4, 0.1); armL.rotation.z = 0.25; G.add(armL);
  G.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}
function makeOx(i: number) {
  const G = new THREE.Group();
  const hide = new THREE.MeshLambertMaterial({color: i ? '#f1e6d2' : '#a8673a'}), dark = new THREE.MeshLambertMaterial({color: '#3a2a20'}), horn = new THREE.MeshLambertMaterial({color: '#efe3c0'});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), hide); body.scale.set(1.75, 1.0, 0.95); body.position.y = 1.05; G.add(body);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), hide); hump.position.set(0.55, 1.45, 0); G.add(hump);
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) {
    const p = new THREE.Group(); p.position.set(lx, 0.85, lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.8, 8), hide); leg.position.y = -0.4; p.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.1, 8), dark); hoof.position.y = -0.8; p.add(hoof);
    G.add(p); legs.push(p);
  }
  const head = new THREE.Group(); head.position.set(0.95, 1.3, 0);
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), hide); sk.scale.set(1.1, 1, 0.9); head.add(sk);
  const muz = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshLambertMaterial({color: '#d9a58a'})); muz.position.set(0.24, -0.12, 0); muz.scale.set(1, 0.8, 1.1); head.add(muz);
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 8), horn); h.position.set(0.02, 0.2, s * 0.26); h.rotation.x = s * -0.9; head.add(h);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), dark); e.position.set(0.2, 0.06, s * 0.16); head.add(e);
  }
  G.add(head);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.6, 6), hide); tail.position.set(-0.88, 0.85, 0); tail.rotation.z = 0.2; G.add(tail);
  // flower garland around the neck + one on the horns
  const cols = ['#ff5a7a', '#ffd84a', '#ffffff', '#ff8a3a'];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshLambertMaterial({color: cols[k % 4], emissive: new THREE.Color(cols[k % 4]).multiplyScalar(0.15)}));
    f.position.set(0.72 + Math.cos(a) * 0.08, 1.2 + Math.sin(a) * 0.34, Math.cos(a) * 0.34); G.add(f);
  }
  for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshLambertMaterial({color: cols[(k + 1) % 4]})); f.position.set(0.0, 0.28, -0.3 + k * 0.1); head.add(f); }
  G.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  G.userData.legs = legs; G.userData.head = head;
  return G;
}
function buildRocks(G: THREE.Group) {
  const m = ['#d8cfbe', '#e6dcc4', '#c4baa8'].map((c) => new THREE.MeshLambertMaterial({color: c, emissive: new THREE.Color('#3a3328')}));
  let sd = 3;
  const rnd = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  for (let i = 0; i < 16; i++) {
    const r = 0.08 + rnd() * 0.12;
    const g = new THREE.DodecahedronGeometry(r, 0);
    const s = new THREE.Mesh(g, m[i % 3]); s.scale.set(1, 0.7, 1.1);
    const a = rnd() * Math.PI * 2, d = 0.5 + rnd() * 1.6;
    s.position.set(-0.9 + Math.cos(a) * d * 1.3, r * 0.6, Math.sin(a) * d * 0.7); s.rotation.set(rnd() * 3, rnd() * 3, 0); s.castShadow = true; G.add(s);
  }
}

// ---------------- world ----------------
class TempleWorld {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  cloak: THREE.Mesh;
  litter = new THREE.Group(); matG = new THREE.Group(); bowl = new THREE.Group();
  oxen: THREE.Group[] = []; rocksG = new THREE.Group();
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    const court = buildTempleCourt(glowTex()); court.position.set(TC.x, 0, TC.z); this.street.add(court);
    court.add(buildGate());
    // the beggar's spot: a low stone to sit on (behind him), a woven mat under him
    const stone = new THREE.MeshLambertMaterial({color: '#cdb78f'});
    box(this.matG, 0.7, 0.38, 0.42, stone, 0, 0.19, -0.55);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshLambertMaterial({map: matTex()})); mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.012, -0.1); mat.receiveShadow = true; this.matG.add(mat);
    this.matG.position.set(LM.x, 0, LM.z); this.street.add(this.matG);
    // an empty clay begging bowl (callback shot)
    const bw = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshLambertMaterial({color: '#2f7f6a', side: THREE.DoubleSide})); bw.position.y = 0.17; this.bowl.add(bw);
    this.bowl.position.set(LM.x + 0.45, 0, LM.z + 0.15); this.street.add(this.bowl);
    // the litter: two poles + a slung mat (carried along z)
    const wood = new THREE.MeshLambertMaterial({color: '#7a4f2a'});
    for (const sx of [-0.32, 0.32]) box(this.litter, 0.07, 0.07, 2.4, wood, sx, 0, 0);
    box(this.litter, 0.62, 0.04, 0.9, new THREE.MeshLambertMaterial({map: matTex()}), 0, 0.0, 0);
    this.street.add(this.litter);
    const road = buildRoad(); road.position.set(RD.x, 0, RD.z); this.street.add(road);
    const jup = buildJupiter(); jup.position.set(STATUE.x, 0, STATUE.z); this.street.add(jup);
    for (let i = 0; i < 2; i++) { const o = makeOx(i); this.oxen.push(o); this.street.add(o); }
    buildRocks(this.rocksG); this.rocksG.position.set(LIE.x, 0, LIE.z); this.street.add(this.rocksG);
    const city = buildCityFar(1.3); city.position.set(-10, 0, -120); this.street.add(city);
    this.cloak = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshLambertMaterial({map: cloakTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide}));
    this.cloak.castShadow = true; this.cloak.layers.set(NOINK); this.street.add(this.cloak);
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
    // ---- cloak: hidden while worn, flies on an arc, then lies on the road ----
    const ck = st.cloak;
    this.cloak.visible = ck !== undefined && ck > 0;
    if (this.cloak.visible) {
      const k = sstep(ck!);
      const p = lerp3([0, 0, 0], [0, 0, 0], k);
      this.cloak.position.set(p[0], p[1] + Math.sin(k * Math.PI) * 0.6, p[2]);
      this.cloak.rotation.set(lerp(0, -Math.PI / 2, k), lerp(0, 0.6, k), Math.sin(k * Math.PI) * 1.4);
    }
    this.litter.visible = !!st.litter; if (st.litter) this.litter.position.set(...st.litter);
    this.matG.visible = st.mat !== false; this.bowl.visible = !!st.bowl3d;
    this.rocksG.visible = !!st.rocks;
    this.oxen.forEach((o, i) => {
      o.visible = !!st.oxen; if (!st.oxen) return;
      o.position.set(st.oxen.x - i * 2.7, 0, st.oxen.z - i * 0.9);
      const legs = o.userData.legs as THREE.Object3D[];
      legs.forEach((l, j) => { l.rotation.z = st.oxen!.walk ? Math.sin(t * 7 + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI / 2 : 0) + i) * 0.35 : 0; });
      (o.userData.head as THREE.Object3D).rotation.z = Math.sin(t * 2.3 + i) * 0.06 - 0.05;
      o.position.y = st.oxen.walk ? Math.abs(Math.sin(t * 7 + i)) * 0.03 : 0;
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
    TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse));
    TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6;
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
      if (a.y === undefined || Math.abs(a.y) < 0.01) { blob.visible = true; blob.position.set(a.x, 0.02, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) { card.mesh.rotateZ(Math.PI / 2); card.mesh.position.y = (a.y ?? 0) + 0.22; blob.visible = false; }
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const LOOKS: Record<string, Look> = {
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
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const LystraEp: React.FC = () => {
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
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
