// Episode 47: Death in the pot (2 Kings 4:38-44), ~48 s, Formula v3. Engine = Abigail.tsx (Mamre camp = the prophets' camp at Gilgal).
// NEW: 3D great pot on three stones with a fire, stew colour state (plain / poisoned green with gourd bits / healed gold), flour puff,
// a wild vine with gourds out in the field at VINE (22, 5), one pack donkey for the man from Baal-shalisha; toon2 items gourds / flour / loaves.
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
import {groundH, box} from './locations12';
import {buildMamre, TENT, RUG, OAK} from './locations15';
import {twoTone} from './shade';
import timing from '../../public/episodes/47-pot/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/47-pot/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const POT_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = POT_FRAMES / 30;
const gH = (x: number, z: number) => groundH(x, z);
// ---------------- set constants ----------------
const POT = {x: 0.3, z: 1.5};                       // the great pot on three stones over a fire, in front of the tent
const SIT: [number, number][] = [[-1.25, 0.75], [-0.35, 0.25], [0.95, 0.25], [1.85, 0.75]];   // prophets sitting round the pot (behind it)
const EL = {x: 2.55, z: 1.95};                      // Elisha standing right of the pot
const SV = {x: -1.75, z: 2.0};                      // the servant kneeling left of the pot (kneelReach points right, at the pot)
const GA = {x: -1.25, z: 2.55};                     // the gatherer standing left-front of the pot
const BACK: [number, number][] = [[-2.6, -0.3], [-1.4, -0.9], [2.1, -0.8], [3.2, -0.2]];   // more prophets standing behind (the hundred)
const VINE = {x: 22, z: 5};                         // the wild vine out in the field
const GV = {x: VINE.x - 0.9, z: VINE.z + 0.6};      // the gatherer at the vine
const BM = {x: 3.9, z: 2.6};                        // the man from Baal-shalisha, arrived (donkey behind him)

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  elisha: {body: '#7a4a2a', body2: '#e8dcc0', stripes: true, long: 1.65, belt: '#d8a83a', beard: '#3a2a1e', skin: '#e8b890'} as Costume,
  servant: {body: '#3f7ab0', long: 1.2, belt: '#24364e', hair: '#2a1a12'} as Costume,
  gath: {body: '#c8843a', long: 1.2, belt: '#5a3010', bandana: '#3a8a5a', beard: '#3a2414'} as Costume,
  p1: {body: '#8a6a4a', long: 1.4, belt: '#3a2210', hood: '#6a4a2a', beard: '#2a1c14'} as Costume,
  p2: {body: '#5a6a3a', long: 1.4, belt: '#2a2a14', hair: '#3a2414', goatee: '#3b2a20'} as Costume,
  p3: {body: '#8a4a5a', long: 1.4, belt: '#3a1a20', hood: '#c9a678', mustache: '#3a2a20'} as Costume,
  p4: {body: '#4a5a7a', long: 1.4, belt: '#1a2a3a', hair: '#1a1210', beard: '#1a1210'} as Costume,
  p5: {body: '#9a7a4a', long: 1.4, belt: '#4a3010', hood: '#8a5a3a'} as Costume,
  p6: {body: '#6a4a6a', long: 1.4, belt: '#2a1a2a', hair: '#4a2a14', beard: '#4a2a14'} as Costume,
  p7: {body: '#3a6a5a', long: 1.4, belt: '#1a3a2a', bandana: '#c8843a', goatee: '#2a1c14'} as Costume,
  p8: {body: '#a85a3a', long: 1.4, belt: '#4a2010', hood: '#5a6a3a', mustache: '#2a1c14'} as Costume,
  bman: {body: '#b0423a', body2: '#f2c94a', long: 1.35, belt: '#f2c94a', wrap: '#f0e4c8', beard: '#5a3a24'} as Costume,
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; flip?: boolean};
type DkSt = {x: number; z: number; ry?: number; walk?: number; load?: boolean};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; badge2?: string;
  sparkle?: {at: V3; k: number; s?: number};
  fire?: number; fireAt?: [number, number]; fireY?: number; fireSpread?: number;
  holy?: number; holyAt?: [number, number];
  lt?: number; popY?: number;
  dk?: DkSt[];
  stew?: number;        // 0 plain pottage, 1 poisoned (green, gourd bits), 2 healed (golden)
  flour?: number;       // 0..1 flour puff over the pot
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
// every camp shot has the cooking fire under the pot
const base = (o: Partial<State>): State => ({loc: 'camp', mood: 'day', shake: 0, coc: 0, cast: {}, fire: 0.42, fireAt: [POT.x, POT.z], fireSpread: 0.28, stew: 0, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});
const PK = ['p1', 'p2', 'p3', 'p4'];
// the four prophets sitting round the pot
const RING = (face: Face2 = 'calm', o: Partial<CastSt> = {}, faces?: Face2[]): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  PK.forEach((k, i) => { const [x, z] = SIT[i]; r[k] = {x, z, pose: 'sit', face: faces?.[i] ?? face, seed: 3 + i * 3, look: x < POT.x ? 0.5 : -0.5, flip: x > POT.x, ...o}; });
  return r;
};
const CROWD = (face: Face2 = 'grin', o: Partial<CastSt> = {}): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  ['p5', 'p6', 'p7', 'p8'].forEach((k, i) => { const [x, z] = BACK[i]; r[k] = {x, z, pose: 'stand', face, seed: 13 + i * 2, look: x < POT.x ? 0.4 : -0.4, flip: x > POT.x, ...o}; });
  return r;
};
const ELISHA = (o: Partial<CastSt> = {}): CastSt => ({...EL, pose: 'stand', face: 'calm', seed: 9, look: -0.5, flip: true, ...o});
const SERV = (o: Partial<CastSt> = {}): CastSt => ({...SV, pose: 'kneelReach', face: 'calm', seed: 6, look: 0.5, ...o});
const GATH = (o: Partial<CastSt> = {}): CastSt => ({...GA, pose: 'stand', face: 'grin', seed: 7, look: 0.5, ...o});
const DKA = (k = 1, walk = 0): DkSt[] => [{x: BM.x + 1.5 + (1 - k) * 5, z: BM.z - 0.5, ry: Math.PI, load: true, walk}];

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Someone poisoned the prophets' soup. (frame 0: the green pot, prophets spitting and shocked)
sh(0, (t) => base({coc: 2, ref: '2 KINGS 4:40', stew: 1,
  pop: {text: 'POISONED SOUP', k: 0.3 + t, color: '#a8e04a'}, popY: 290,
  cam: {pos: kf(t, [[0, [POT.x + 0.2, 2.3, POT.z + 5.6]], [1.8, [POT.x + 0.1, 2.1, POT.z + 4.9]]]), look: [POT.x + 0.15, 0.75, POT.z - 0.4], fov: 48, roll: -2},
  cast: {...RING('shock', {item: 'bowlEmpty', pose: 'sitHold'}, ['shock', 'yell', 'scared', 'shock']), elisha: ELISHA({face: 'worried'}), servant: SERV({face: 'scared'})}}));
// ===== 0b. By accident. (the gatherer with his armful of gourds, shrugging innocently)
sh(W('0:By'), (t) => base({coc: 11, stew: 1, pop: popAt(t, W('0:By'), 'BY ACCIDENT', '#ffffff'), popY: 300,
  cam: {...close(GA, 0.4, 2.5, W('0:By'), W('1:You'), t), fov: 42, roll: 3},
  cast: {gath: GATH({pose: 'hold', item: 'gourds', face: 'worried'})}}));
// ===== 1. You see, there's a famine. (high wide over the camp: dry ground, an empty pot, thin prophets)
sh(W('1:You'), (t) => base({coc: 0, fire: 0, pop: popAt(t, W('1:famine'), 'FAMINE', '#ffb84a'), ref: '2 KINGS 4:38',
  cam: {pos: kf(t, [[W('1:You'), [POT.x + 3.5, 5.6, POT.z + 9.5]], [W('1:And'), [POT.x + 2.4, 4.6, POT.z + 8.4]]]), look: [POT.x - 0.4, 0.8, POT.z - 1.6], fov: 46, roll: 2},
  cast: {...RING('sad')}}));
// ===== 1b. And at Gilgal, (wide on the camp: tents, the oak)
sh(W('1:And'), (t) => base({coc: 0, fire: 0, pop: popAt(t, W('1:Gilgal'), 'GILGAL', '#ffffff'),
  cam: {pos: kf(t, [[W('1:And'), [POT.x - 5.0, 2.2, POT.z + 8.6]], [W('1:crowd'), [POT.x - 3.8, 2.0, POT.z + 8.0]]]), look: [POT.x + 0.6, 1.2, POT.z - 2.2], fov: 46, roll: -2},
  cast: {...RING('sad'), elisha: ELISHA({face: 'calm'})}}));
// ===== 1c. a crowd of hungry prophets (the ring of sad prophets, stomachs empty)
sh(W('1:crowd'), (t) => base({coc: 5, fire: 0, pop: popAt(t, W('1:hungry'), 'HUNGRY PROPHETS', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:crowd'), [POT.x + 0.1, 1.9, POT.z + 5.4]], [W('1:sits'), [POT.x + 0.1, 1.75, POT.z + 4.8]]]), look: [POT.x + 0.2, 0.85, POT.z - 0.8], fov: 46, roll: 2},
  cast: {...RING('sad', {}, ['sad', 'worried', 'sad', 'worried'])}}));
// ===== 1d. sits around Elisha. (Elisha steps in among them)
sh(W('1:sits'), (t) => base({coc: 8, fire: 0, pop: popAt(t, W('1:Elisha'), 'ELISHA', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:sits'), [EL.x - 0.9, 1.6, EL.z + 4.6]], [W('2:Set'), [EL.x - 0.8, 1.55, EL.z + 4.0]]]), look: [EL.x - 0.7, 1.15, EL.z - 0.4], fov: 44, roll: -2},
  cast: {elisha: ELISHA({face: 'calm', item: 'staff'}), p3: {x: SIT[2][0], z: SIT[2][1], pose: 'sit', face: 'sad', seed: 9, look: 0.5}, p4: {x: SIT[3][0], z: SIT[3][1], pose: 'sit', face: 'worried', seed: 12, look: 0.5}}}));
// ===== 2. [elisha] Set on the great pot, (Elisha points at the pot, the servant ready)
sh(W('2:Set'), (t) => base({coc: 9, fire: k01(t, W('2:pot'), W('2:pot') + 0.6) * 0.42, pop: popAt(t, W('2:great'), 'THE GREAT POT', '#ffd84a'),
  cam: {pos: kf(t, [[W('2:Set'), [EL.x - 0.2, 1.55, EL.z + 3.9]], [W('2:seethe'), [EL.x - 0.15, 1.5, EL.z + 3.4]]]), look: [EL.x - 0.55, 1.15, EL.z - 0.2], fov: 44, roll: 3},
  cast: {elisha: ELISHA({pose: 'point', face: 'determined', talk: talk(t), look: -0.6})}}));
// ===== 2b. and seethe pottage for the sons of the prophets. (insert: the pot heating, servant stirring, steam)
sh(W('2:seethe'), (t) => base({coc: 10, ref: '2 KINGS 4:38', pop: popAt(t, W('2:pottage'), 'POTTAGE = STEW', '#ffb84a'),
  sparkle: {at: [POT.x, 0.85, POT.z + 0.1], k: k01(t, W('2:pottage'), W('2:pottage') + 0.8), s: 0.5},
  cam: {pos: kf(t, [[W('2:seethe'), [SV.x + 0.7, 1.7, SV.z + 4.1]], [W('3:One'), [SV.x + 0.75, 1.6, SV.z + 3.6]]]), look: [SV.x + 0.6, 0.85, SV.z - 0.3], fov: 44, roll: -2},
  cast: {servant: SERV({face: 'grin'})}}));
// ===== 3. One man goes out for herbs. (he sets off with an empty sack, walking out of camp)
sh(W('3:One'), (t) => {
  const k = k01(t, W('3:One'), W('4:He'));
  const x = GA.x + 1.0 + k * 2.4, z = GA.z + 1.6 + k * 0.6;
  return base({coc: 5, pop: popAt(t, W('3:herbs'), 'HERBS', '#8af07a'),
    cam: {pos: [x - 1.4, 1.6, z + 5.2], look: [x - 0.2, 1.1, z - 0.4], fov: 46, roll: 2},
    cast: {gath: {x, z, pose: 'stand', motion: 'walk', face: 'grin', seed: 7, look: 0.6}, ...RING('calm')}});
});
// ===== 4. He finds a wild vine, (the field: the vine sprawling with gourds; he spots it)
sh(W('4:He'), (t) => base({loc: 'field', coc: 4, fire: 0, pop: popAt(t, W('4:wild'), 'A WILD VINE', '#8af07a'),
  cam: {pos: kf(t, [[W('4:He'), [VINE.x + 1.6, 1.9, VINE.z + 5.6]], [W('4:and'), [VINE.x + 1.0, 1.7, VINE.z + 4.8]]]), look: [VINE.x - 0.1, 0.65, VINE.z], fov: 46, roll: -2},
  cast: {gath: {...GV, pose: 'point', face: 'grin', seed: 7, look: 0.5}}}));
// ===== 4b. and fills his lap with wild gourds. (close: arms full of gourds, delighted)
sh(W('4:and'), (t) => base({loc: 'field', coc: 11, fire: 0, pop: popAt(t, W('4:gourds'), 'WILD GOURDS', '#c8e04a'),
  sparkle: {at: [GV.x + 0.25, 1.05, GV.z + 0.1], k: k01(t, W('4:gourds'), W('4:gourds') + 0.8), s: 0.6},
  cam: {...close(GV, 0.3, 2.4, W('4:and'), W('4:Nobody'), t), fov: 42, roll: 3},
  cast: {gath: {...GV, pose: 'hold', item: 'gourds', face: 'grin', seed: 7, look: 0.4}}}));
// ===== 4c. Nobody knows what they are. (low angle: he holds one up, puzzled; big ?)
sh(W('4:Nobody'), (t) => base({loc: 'field', coc: 9, fire: 0, question: k01(t, W('4:what'), W('4:what') + 0.6),
  cam: {pos: kf(t, [[W('4:Nobody'), [GV.x - 0.6, 0.9, GV.z + 3.0]], [W('5:He'), [GV.x - 0.5, 0.95, GV.z + 2.6]]]), look: [GV.x, 1.4, GV.z], fov: 44, roll: -4},
  cast: {gath: {...GV, pose: 'shrug', item: 'gourds', face: 'worried', seed: 7, look: 0.3}}}));
// ===== 5. He shreds them into the pot. (back at camp: gourds into the pot, the stew turns green)
sh(W('5:He'), (t) => base({coc: 9, stew: k01(t, W('5:into'), W('5:pot') + 0.2), pop: popAt(t, W('5:shreds'), 'INTO THE POT', '#c8e04a'),
  shake: shakeAt(t, W('5:pot'), 3, 0.2),
  cam: {pos: kf(t, [[W('5:He'), [POT.x - 0.3, 1.9, POT.z + 4.2]], [W('6:They'), [POT.x - 0.25, 1.8, POT.z + 3.7]]]), look: [POT.x - 0.45, 1.05, POT.z + 0.4], fov: 44, roll: 2},
  cast: {gath: GATH({x: POT.x - 1.0, z: POT.z + 0.75, pose: 'give', item: after(t, W('5:pot')) ? '' : 'gourds', face: 'grin'}), servant: SERV({face: 'calm'})}}));
// ===== 6. They take a bite. (the ring eating happily from bowls)
sh(W('6:They'), (t) => base({coc: 4, stew: 1, pop: popAt(t, W('6:bite'), 'A BITE...', '#ffffff', W('6:Then')),
  cam: {pos: kf(t, [[W('6:They'), [POT.x + 0.1, 2.0, POT.z + 5.0]], [W('6:Then'), [POT.x + 0.1, 1.9, POT.z + 4.5]]]), look: [POT.x + 0.2, 0.8, POT.z - 0.7], fov: 46, roll: -2},
  cast: {...RING('calm', {pose: 'sitHold', item: 'bowlEmpty'}, ['grin', 'calm', 'grin', 'calm'])}}));
// ===== 6b. Then they start shouting. (punch: everyone yells, bowls flung)
sh(W('6:Then'), (t) => base({coc: 3, stew: 1, shake: shakeAt(t, W('6:shouting'), 2.5, 0.8), pop: popAt(t, W('6:shouting'), 'SHOUTING!', '#ff6a3a'),
  cam: {pos: kf(t, [[W('6:Then'), [POT.x + 0.4, 1.7, POT.z + 4.6]], [W('7:O'), [POT.x + 0.2, 1.65, POT.z + 4.0]]]), look: [POT.x + 0.2, 0.9, POT.z - 0.6], fov: 46, roll: 3},
  cast: {...RING('yell', {pose: 'scared'}, ['yell', 'shock', 'scared', 'yell']), elisha: ELISHA({face: 'shock'})}}));
// ===== 7. [prophets] O thou man of God, there is death in the pot! (close: a prophet yelling, pointing at the pot)
sh(W('7:O'), (t) => base({coc: 11, stew: 1, ref: '2 KINGS 4:40', pop: popAt(t, W('7:death'), 'DEATH IN THE POT!', '#a8e04a'),
  cam: {...close({x: SIT[1][0], z: SIT[1][1]}, 0.3, 2.2, W('7:O'), W('8:But'), t, -0.3, 0.3, 0.85), fov: 42, roll: -3},
  cast: {p2: {x: SIT[1][0], z: SIT[1][1], pose: 'sitReach', face: 'yell', talk: talk(t), seed: 6, look: 0.6}}}));
// ===== 8. But here's the weird part. (gray freeze on the green pot and the shocked ring)
sh(W('8:But'), (t) => base({coc: 2, stew: 1, gray: 0.9, freeze: W('8:But') + 0.3, pop: popAt(t, W('8:weird'), 'THE WEIRD PART', '#ffffff'),
  cam: {pos: [POT.x + 0.3, 2.4, POT.z + 5.4], look: [POT.x + 0.4, 0.8, POT.z - 0.4], fov: 48, roll: -2},
  cast: {...RING('shock', {pose: 'scared'}), elisha: ELISHA({face: 'calm'}), servant: SERV({face: 'scared'})}}));
// ===== 9. Elisha doesn't pray. (Elisha calm, hands down, no praying)
sh(W('9:Elisha'), (t) => base({coc: 11, stew: 1, pop: popAt(t, W('9:pray'), 'NO PRAYER', '#ffffff'),
  cam: {...close(EL, -0.4, 2.5, W('9:Elisha'), W('9:dump'), t), fov: 42, roll: 2},
  cast: {elisha: ELISHA({face: 'calm', pose: 'stand'})}}));
// ===== 9b. He doesn't dump it out. (insert: the green pot, still bubbling)
sh(W('9:dump'), (t) => base({coc: 12, stew: 1, pop: popAt(t, W('9:dump'), 'NOT DUMPED', '#c8e04a'),
  cam: {pos: kf(t, [[W('9:dump'), [POT.x + 0.6, 1.55, POT.z + 2.2]], [W('9:asks'), [POT.x + 0.5, 1.45, POT.z + 1.9]]]), look: [POT.x, 0.7, POT.z], fov: 42, roll: -3},
  cast: {}}));
// ===== 9c. He asks for flour. (Elisha holds out his hand; the servant blinks)
sh(W('9:asks'), (t) => base({coc: 9, stew: 1, pop: popAt(t, W('9:flour'), 'FLOUR?', '#ffffff'),
  cam: {pos: kf(t, [[W('9:asks'), [EL.x - 0.6, 1.6, EL.z + 4.3]], [W('9:Plain'), [EL.x - 0.55, 1.55, EL.z + 3.8]]]), look: [EL.x - 0.75, 1.1, EL.z - 0.2], fov: 44, roll: 2},
  cast: {elisha: ELISHA({pose: 'give', face: 'calm'}), servant: SERV({pose: 'kneel', face: 'shock'})}}));
// ===== 9d. Plain flour. (close: the servant holds up a bowl of plain white meal)
sh(W('9:Plain'), (t) => base({coc: 11, stew: 1, pop: popAt(t, W('9:Plain'), 'PLAIN FLOUR', '#ffffff'),
  sparkle: {at: [SV.x + 0.5, 1.1, SV.z + 0.1], k: k01(t, W('9:Plain'), W('9:Plain') + 0.8), s: 0.5},
  cam: {...close({x: SV.x, z: SV.z}, 0.3, 2.4, W('9:Plain'), W('10:Then'), t, -0.1), fov: 42, roll: -3},
  cast: {servant: SERV({pose: 'hold', item: 'flour', face: 'worried'})}}));
// ===== 10. [elisha] Then bring meal. (close: Elisha, firm)
sh(W('10:Then'), (t) => base({coc: 11, stew: 1, ref: '2 KINGS 4:41', pop: popAt(t, W('10:meal'), 'BRING MEAL', '#ffd84a'),
  cam: {...close(EL, 0.4, 2.4, W('10:Then'), W('11:He'), t), fov: 42, roll: 3},
  cast: {elisha: ELISHA({pose: 'pointUp', face: 'determined', talk: talk(t)})}}));
// ===== 11. He tosses it in, (Elisha pours the flour in: a white puff, the stew turns golden)
sh(W('11:He'), (t) => base({coc: 8, stew: 1 + k01(t, W('11:in'), W('11:in') + 0.6), flour: k01(t, W('11:tosses'), W('11:tosses') + 1.1),
  sparkle: {at: [POT.x, 0.95, POT.z], k: k01(t, W('11:in'), W('11:in') + 0.9), s: 0.8},
  cam: {pos: kf(t, [[W('11:He'), [POT.x + 1.0, 1.85, POT.z + 4.0]], [W('11:tells'), [POT.x + 0.95, 1.75, POT.z + 3.5]]]), look: [POT.x + 0.85, 0.95, POT.z + 0.2], fov: 44, roll: -2},
  cast: {elisha: ELISHA({x: POT.x + 1.15, z: POT.z + 0.5, pose: 'give', item: after(t, W('11:in')) ? '' : 'flour', face: 'calm'})}}));
// ===== 11b. and tells them to serve it again. (the ring hesitates, holding out bowls)
sh(W('11:tells'), (t) => base({coc: 4, stew: 2, pop: popAt(t, W('11:serve'), 'SERVE IT AGAIN', '#ffffff'),
  cam: {pos: kf(t, [[W('11:tells'), [POT.x - 0.6, 1.9, POT.z + 5.0]], [W('11:And'), [POT.x - 0.4, 1.85, POT.z + 4.5]]]), look: [POT.x + 0.4, 0.9, POT.z - 0.4], fov: 46, roll: 2},
  cast: {...RING('worried', {pose: 'sitHold', item: 'bowlEmpty'}), elisha: ELISHA({pose: 'welcome', face: 'smug'})}}));
// ===== 11c. And there's no harm in the pot. (they eat: big grins)
sh(W('11:And'), (t) => base({coc: 3, stew: 2, pop: popAt(t, W('11:harm'), 'NO HARM', '#8af07a'),
  sparkle: {at: [POT.x, 0.95, POT.z], k: k01(t, W('11:harm'), W('11:harm') + 0.8), s: 0.6},
  cam: {pos: kf(t, [[W('11:And'), [POT.x + 0.2, 2.1, POT.z + 5.2]], [W('12:Then'), [POT.x + 0.2, 2.0, POT.z + 4.6]]]), look: [POT.x + 0.2, 0.85, POT.z - 0.6], fov: 46, roll: -2},
  cast: {...RING('laugh', {pose: 'sitHold', item: 'bowlEmpty'}, ['laugh', 'grin', 'laugh', 'grin']), elisha: ELISHA({face: 'grin'})}}));
// ===== 12. Then a man brings Elisha twenty barley loaves. (the man from Baal-shalisha walks in with his donkey)
sh(W('12:Then'), (t) => {
  const k = sstep(k01(t, W('12:Then') - 0.2, W('12:twenty') + 0.2));
  const x = BM.x + (1 - k) * 4.5;
  return base({coc: 4, stew: 2, ref: '2 KINGS 4:42', dk: DKA(k, k < 1 ? 1 : 0),
    cam: {pos: [x - 0.9, 1.6, BM.z + 4.3], look: [x - 0.5, 1.2, BM.z - 0.2], fov: 46, roll: 2},
    cast: {bman: {x, z: BM.z, pose: 'hold', item: 'loaves', motion: k < 1 ? 'walk' : 'none', face: 'grin', seed: 8, look: -0.6, flip: true}, elisha: ELISHA({x: EL.x - 0.2, face: 'grin', look: 0.6, flip: false})}});
});
// ===== 12b. twenty barley loaves. (insert: the basket, counter 20)
sh(W('12:twenty'), (t) => base({coc: 11, stew: 2, pop: {text: '20', sub: 'BARLEY LOAVES', k: k01(t, W('12:twenty') - 0.1, W('12:twenty') + 0.5), color: '#ffd84a'}, popY: 150, dk: DKA(),
  cam: {...close(BM, -0.3, 2.3, W('12:twenty'), W('13:What'), t, -0.15, 0.3, 1.05), fov: 42, roll: -2},
  cast: {bman: {...BM, pose: 'hold', item: 'loaves', face: 'grin', seed: 8, look: -0.4, flip: true}}}));
// ===== 13. [servant] What, should I set this before (close: the servant, doubtful, holding the basket)
sh(W('13:What'), (t) => base({coc: 11, stew: 2, ref: '2 KINGS 4:43',
  cam: {...close({x: SV.x + 0.4, z: SV.z + 0.3}, 0.3, 2.4, W('13:What'), W('13:before'), t), fov: 42, roll: 3},
  cast: {servant: {x: SV.x + 0.4, z: SV.z + 0.3, pose: 'hold', item: 'loaves', face: 'worried', talk: talk(t), seed: 6, look: 0.4}}}));
// ===== 13b. an hundred men? (high wide: the whole crowd of prophets vs one small basket)
sh(W('13:before'), (t) => base({coc: 0, stew: 2, pop: {text: '100', sub: 'MEN', k: k01(t, W('13:hundred') - 0.1, W('13:hundred') + 0.5), color: '#ff6a3a'}, popY: 290,
  cam: {pos: kf(t, [[W('13:before'), [POT.x + 0.6, 4.2, POT.z + 8.4]], [W('14:They'), [POT.x + 0.5, 4.8, POT.z + 9.4]]]), look: [POT.x + 0.2, 0.8, POT.z - 0.8], fov: 48, roll: -2},
  cast: {...RING('calm'), ...CROWD('calm'), servant: {x: SV.x + 0.4, z: SV.z + 0.3, pose: 'shrug', item: '', face: 'worried', seed: 6, look: 0.4}, elisha: ELISHA({face: 'smug'}), bman: {...BM, pose: 'stand', face: 'calm', seed: 8, look: -0.4, flip: true}}, dk: DKA()}));
// ===== 14. They all eat. (everyone with bread, grinning)
sh(W('14:They'), (t) => base({coc: 3, stew: 2, pop: popAt(t, W('14:They'), 'THEY ALL EAT', '#ffd84a', W('14:And')),
  cam: {pos: kf(t, [[W('14:They'), [POT.x - 0.4, 2.2, POT.z + 6.6]], [W('14:And'), [POT.x - 0.2, 2.0, POT.z + 5.8]]]), look: [POT.x + 0.3, 1.0, POT.z - 0.8], fov: 46, roll: 2},
  cast: {...RING('grin', {pose: 'sitHold', item: 'bread'}, ['grin', 'laugh', 'grin', 'laugh']), ...CROWD('grin', {item: 'bread', pose: 'hold'})}}));
// ===== 14b. And there's bread left over. (close: the servant with the basket still full, amazed)
sh(W('14:And'), (t) => base({coc: 11, stew: 2, pop: popAt(t, W('14:left'), 'LEFT OVER', '#ffd84a'),
  sparkle: {at: [SV.x + 0.45, 1.2, SV.z + 0.4], k: k01(t, W('14:left'), W('14:left') + 0.8), s: 0.6},
  cam: {...close({x: SV.x + 0.6, z: SV.z + 0.3}, 0.3, 2.5, W('14:And'), W('14:Just'), t), fov: 42, roll: -3},
  cast: {servant: {x: SV.x + 0.4, z: SV.z + 0.3, pose: 'hold', item: 'loaves', face: 'shock', seed: 6, look: 0.4}}}));
// ===== 14c. Just like God said. (Elisha smiles, staff in hand)
sh(W('14:Just'), (t) => base({coc: 11, stew: 2, ref: '2 KINGS 4:44', pop: popAt(t, W('14:God'), 'JUST LIKE GOD SAID', '#ffffff'),
  cam: {...close(EL, 0.4, 2.5, W('14:Just'), W('15:Someone'), t), fov: 42, roll: 2},
  cast: {elisha: ELISHA({face: 'grin', item: 'staff'})}}));
// ===== 15. Someone poisoned the prophets' soup by accident. (dusk wide: the camp content round the golden pot)
sh(W('15:Someone'), (t) => base({mood: 'dusk', coc: 2, stew: 2, pop: popAt(t, W('15:poisoned'), 'POISONED SOUP', '#a8e04a', W('15:And')),
  cam: {pos: kf(t, [[W('15:Someone'), [POT.x - 1.2, 1.9, POT.z + 5.6]], [W('15:And'), [POT.x - 0.6, 1.8, POT.z + 4.9]]]), look: [POT.x + 0.3, 0.85, POT.z - 0.5], fov: 46, roll: -2},
  cast: {...RING('grin', {pose: 'sitHold', item: 'bowlEmpty'}), gath: GATH({face: 'worried', pose: 'shrug'}), elisha: ELISHA({face: 'calm'})}}));
// ===== 15b. And God fixed it with flour. (final crane up and back: Elisha holding the flour bowl by the golden pot)
sh(W('15:And'), (t) => {
  const k = sstep(k01(t, W('15:And'), END));
  return base({mood: 'dusk', coc: 2, stew: 2, pop: popAt(t, W('15:fixed'), 'FIXED WITH FLOUR', '#ffffff'),
    cam: {pos: lerp3([POT.x + 0.9, 1.75, POT.z + 4.9], [POT.x + 0.9, 3.0, POT.z + 8.0], k), look: [POT.x + 0.85, 1.0, POT.z], fov: 46, roll: 2},
    cast: {...RING('grin', {pose: 'sitHold', item: 'bowlEmpty'}), elisha: ELISHA({x: POT.x + 1.4, z: POT.z + 0.6, pose: 'hold', item: 'flour', face: 'grin'}), servant: SERV({pose: 'kneel', face: 'grin'})}});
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
// inked 2D flame, redrawn every frame (playbook rule 13); from Viper.tsx
function drawFlame(g: CanvasRenderingContext2D, t: number) {
  const Wd = 256, Hh = 384; g.clearRect(0, 0, Wd, Hh);
  const tongue = (cx: number, w: number, h: number, ph: number, fill: string, ink: boolean) => {
    const sway = Math.sin(t * 9 + ph) * 14 + Math.sin(t * 15 + ph * 2) * 6;
    const top = Hh - 20 - h * (0.9 + 0.1 * Math.sin(t * 12 + ph));
    g.beginPath(); g.moveTo(cx - w, Hh - 20);
    g.bezierCurveTo(cx - w * 1.1, Hh - 20 - h * 0.45, cx - w * 0.3 + sway * 0.4, top + h * 0.3, cx + sway, top);
    g.bezierCurveTo(cx + w * 0.3 + sway * 0.4, top + h * 0.3, cx + w * 1.1, Hh - 20 - h * 0.45, cx + w, Hh - 20);
    g.closePath(); g.fillStyle = fill; g.fill();
    if (ink) { g.lineWidth = 7; g.strokeStyle = '#2c1a17'; g.stroke(); }
  };
  tongue(96, 46, 200, 1.3, '#e8360c', true); tongue(166, 44, 220, 2.6, '#e8360c', true); tongue(128, 72, 330, 0, '#ff5212', true);
  tongue(128, 50, 240, 0.7, '#ff9a12', false); tongue(110, 26, 150, 3.1, '#ffd84a', false); tongue(146, 24, 130, 4.2, '#ffd84a', false);
  tongue(128, 22, 120, 5.0, '#fff4c8', false);
  g.fillStyle = '#ffd84a';
  for (let i = 0; i < 6; i++) { const k = (t * 0.8 + i * 0.17) % 1; g.beginPath(); g.arc(128 + Math.sin(i * 2.1 + t * 3) * 60 * k, Hh - 60 - k * 320, 5 * (1 - k), 0, 7); g.fill(); }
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
function SKY() {
  return new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uT: {value: 0}, uZen: {value: new THREE.Vector3()}, uHor: {value: new THREE.Vector3()}, uStars: {value: 0},
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()}, uDisk: {value: 0}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir; uniform float uStars; uniform float uDisk;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          float y = clamp(vP.y, -0.1, 1.0);
          vec3 c = mix(uHor, uZen, smoothstep(0.0, 0.6, y));
          vec2 su = vec2(atan(vP.x, vP.z) * 60.0, vP.y * 120.0);
          float st = step(0.985, h(floor(su))) * smoothstep(0.04, 0.3, y);
          c += st * uStars * (0.6 + 0.4 * h(floor(su) + 3.0));
          vec2 uv = vP.xz / max(vP.y + 0.18, 0.05) * 1.3 + vec2(uT * 0.02, uT * 0.02);
          float cl = fbm(uv);
          float dayCl = smoothstep(0.55, 0.72, cl);
          vec3 cloud = mix(uCloud * 0.8, uCloud * 1.2, smoothstep(0.6, 0.9, fbm(uv * 1.6 + 2.0)));
          c = mix(c, cloud, dayCl * smoothstep(-0.05, 0.12, y) * uCloudAmt);
          float sg = max(dot(vP, normalize(uSunDir)), 0.0);
          c += uSunCol * (pow(sg, 60.0) * 1.6 + pow(sg, 6.0) * 0.18) * uSunAmt;
          c = mix(c, uSunCol * 1.3, smoothstep(0.9993, 0.9996, sg) * uDisk);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
}

// flame cards: [dx (x spread), dz (x spread/2), scale]
const FL: [number, number, number][] = [[0, 0, 1.0], [-0.55, 0.15, 0.72], [0.5, 0.1, 0.78], [-1.0, -0.1, 0.55], [1.0, -0.05, 0.6], [-0.25, -0.3, 0.82], [0.3, 0.25, 0.66]];

// ---------------- world ----------------
class PotWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  flames: THREE.Mesh[] = []; flameCtx: CanvasRenderingContext2D; flameTex: THREE.CanvasTexture; fireGlow: THREE.Sprite;
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  donkeys: Donkey[] = []; stew!: THREE.Mesh; chunks: THREE.Mesh[] = []; bubbles: THREE.Mesh[] = []; steam: THREE.Sprite[] = []; puff: THREE.Sprite[] = [];
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    const U = this.G.userData as any;
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;
    // clear locations12 rocks/scrub around every set + camera path (keep the juniper = the acacia at TREE)
    const spots = [VINE, GV, ...[-4, -1, 2, 5].flatMap((dx) => [-2, 1, 4, 7, 10].map((dz) => ({x: VINE.x + dx, z: VINE.z + dz}))), {x: BM.x + 4, z: BM.z}, {x: BM.x + 7, z: BM.z}, {x: 0, z: 6}, {x: -2, z: 7}, {x: 2, z: 8}, {x: 3, z: 9}];
    this.G.children.forEach((c) => {
      if (c === U.bush || c === U.sandals || c === U.E || (U.sheep as THREE.Object3D[]).includes(c)) return;
      if (Math.hypot(c.position.x, c.position.z + 2) < 11) return; // the Mamre camp itself
      const p = c.position;
      if (Math.abs(p.z) > 40 || (p.x === 0 && p.z === 0)) return;
      if (spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < 3.6)) c.visible = false;
    });
    const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    let seed = 91; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // ---- the great pot: clay cauldron on three stones over the fire, stew surface, gourd bits, ladle, steam ----
    {
      const pts = [[0.0, 0], [0.3, 0.0], [0.48, 0.1], [0.56, 0.28], [0.54, 0.46], [0.46, 0.58], [0.5, 0.63], [0.45, 0.65]].map(([x, y]) => new THREE.Vector2(x, y));
      const potM = lam({color: '#8e4a2a', side: THREE.DoubleSide});
      const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), potM); pot.position.set(POT.x, 0.16, POT.z); pot.castShadow = true; this.G.add(pot);
      for (const y of [0.2, 0.42]) { const b = new THREE.Mesh(new THREE.TorusGeometry(y < 0.3 ? 0.52 : 0.55, 0.014, 6, 28), lam({color: '#5a2a14'})); b.rotation.x = Math.PI / 2; b.position.set(POT.x, 0.16 + y, POT.z); this.G.add(b); }
      for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12, Math.PI), potM); h.position.set(POT.x + sd * 0.55, 0.16 + 0.5, POT.z); h.rotation.set(0, Math.PI / 2, 0); this.G.add(h); }
      const stM = lam({color: '#7a6a5e'});
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; const st = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), stM); st.scale.y = 0.8; st.position.set(POT.x + Math.cos(a) * 0.4, 0.1, POT.z + Math.sin(a) * 0.4); st.castShadow = true; this.G.add(st); }
      for (let k = 0; k < 6; k++) { const a = k * 1.05; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.6, 6), lam({color: '#5a3a20'})); l.position.set(POT.x + Math.cos(a) * 0.32, 0.05, POT.z + Math.sin(a) * 0.32); l.rotation.set(Math.PI / 2, 0, a + Math.PI / 2); this.G.add(l); }
      this.stew = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28), new THREE.MeshBasicMaterial({color: new THREE.Color(0.6, 0.36, 0.14)}));
      this.stew.rotation.x = -Math.PI / 2; this.stew.position.set(POT.x, 0.16 + 0.6, POT.z); this.stew.layers.set(NOINK); this.G.add(this.stew);
      for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (k % 3) * 0.015, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam({color: k % 2 ? '#a8c83a' : '#c8d84a'})); const a = k * 2.2, r = 0.08 + (k % 4) * 0.08; c.position.set(POT.x + Math.cos(a) * r, 0.16 + 0.6, POT.z + Math.sin(a) * r); this.G.add(c); this.chunks.push(c); }
      for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.03, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.75, 0.4)})); l.rotation.x = -Math.PI / 2; const a = k * 2.7 + 1, r = 0.1 + (k % 3) * 0.1; l.position.set(POT.x + Math.cos(a) * r, 0.16 + 0.605, POT.z + Math.sin(a) * r); l.layers.set(NOINK); this.G.add(l); this.bubbles.push(l); }
      const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), lam({color: '#8a5a2a'})); ladle.position.set(POT.x - 0.2, 0.16 + 0.8, POT.z + 0.05); ladle.rotation.z = 0.55; this.G.add(ladle);
      const gt = glowTex();
      for (let k = 0; k < 7; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: gt, color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: false})); s.layers.set(NOINK); this.G.add(s); this.steam.push(s); }
      for (let k = 0; k < 10; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: gt, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false})); s.layers.set(NOINK); this.G.add(s); this.puff.push(s); }
      // bowls and a sack of meal by the pot
      const bowlM = lam({color: '#b8623a', side: THREE.DoubleSide});
      for (const [x, z] of [[POT.x - 0.75, POT.z + 0.55], [POT.x + 0.8, POT.z + 0.6]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bowlM); b.position.set(x, 0.13, z); this.G.add(b); }
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), lam({color: '#e8dcc0'})); sack.scale.set(1, 1.25, 0.9); sack.position.set(SV.x - 0.6, 0.3, SV.z - 0.4); sack.castShadow = true; this.G.add(sack);
    }
    // ---- the wild vine in the field: sprawling tendrils, leaves and round gourds ----
    {
      const vM = lam({color: '#3a6a22'}), lfM = lam({color: '#4f8f30', side: THREE.DoubleSide}), lf2 = lam({color: '#6aa83a', side: THREE.DoubleSide});
      const gM = [lam({color: '#a8c83a'}), lam({color: '#c8d84a'}), lam({color: '#8ab030'})];
      for (let k = 0; k < 9; k++) {
        const a0 = (k / 9) * Math.PI * 2; const pts: THREE.Vector3[] = [];
        for (let j = 0; j <= 8; j++) { const r = j * 0.32; const a = a0 + Math.sin(j * 0.9 + k) * 0.5; const x = VINE.x + Math.cos(a) * r, z = VINE.z - 0.6 + Math.sin(a) * r * 0.7; pts.push(new THREE.Vector3(x, groundH(x, z) + 0.06 + Math.sin(j * 1.3 + k) * 0.04, z)); }
        const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 5), vM); this.G.add(tb);
        pts.forEach((p2, j) => {
          if (j === 0) return;
          const lf = new THREE.Mesh(new THREE.CircleGeometry(0.16 + rr() * 0.08, 7), j % 2 ? lfM : lf2); lf.position.set(p2.x + (rr() - 0.5) * 0.2, p2.y + 0.05, p2.z + (rr() - 0.5) * 0.2); lf.rotation.set(-Math.PI / 2 + (rr() - 0.5) * 0.9, rr() * 6, 0); lf.castShadow = true; this.G.add(lf);
          if (j % 3 === 1) { const r = 0.09 + rr() * 0.05; const g = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), gM[(k + j) % 3]); g.position.set(p2.x + 0.1, p2.y + r * 0.8, p2.z + 0.08); g.castShadow = true; this.G.add(g); }
        });
      }
    }
    for (let i = 0; i < 1; i++) { const d = makeDonkey(i); this.G.add(d); this.donkeys.push(d); }
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0005;
    R.add(this.sun, this.sun.target);
    for (const k of CAST_KEYS) {
      const card = new Card(COST[k], 2.05); this.G.add(card.mesh); this.cards[k] = card;
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({map: blobTex(), transparent: true, depthWrite: false}));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); this.G.add(blob); this.blobs[k] = blob;
    }
    const stt = starTex();
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stt, color: new THREE.Color(3.0, 2.6, 1.5), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false})); s.layers.set(NOINK); s.renderOrder = 10; this.G.add(s); this.sparks.push(s); }
    const fc = document.createElement('canvas'); fc.width = 256; fc.height = 384;
    this.flameCtx = fc.getContext('2d')!; this.flameTex = new THREE.CanvasTexture(fc); this.flameTex.colorSpace = THREE.SRGBColorSpace;
    FL.forEach((_, i) => {
      const fg = new THREE.PlaneGeometry(1.5, 2.25); fg.translate(0, 1.0, 0);
      const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({map: this.flameTex, transparent: true, alphaTest: 0.3, color: new THREE.Color(1.0, 0.98, 0.95), side: THREE.DoubleSide, fog: false}));
      m.layers.set(NOINK); m.userData = {i}; m.renderOrder = 2; this.G.add(m); this.flames.push(m);
    });
    this.fireGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0xff9a3a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.fireGlow.layers.set(NOINK); this.G.add(this.fireGlow);
    const stx = shaftTex();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9), new THREE.MeshBasicMaterial({map: stx, color: new THREE.Color(1.5, 1.2, 0.6), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
      m.position.set(0, 4.5, 0); m.rotation.y = (i * Math.PI) / 3; m.layers.set(NOINK); this.G.add(m); this.shaft.push(m);
    }
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.4, 1.0, 0.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.pool.rotation.x = -Math.PI / 2; this.pool.layers.set(NOINK); this.G.add(this.pool);
    this.sky = SKY();
    this.sky.layers.set(NOINK); R.add(this.sky);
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
    const side = P.side ?? [0.9, 0.9, 1.0];
    CHAR.uCharTint.value.set(...P.tint); CHAR.uCharShade.value = 0.86; CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22;
    CHAR.uSideTint.value.set(...side);
    CARD_K.uPx.value = 1; CARD_K.uTintK.value = 0.95;
    const sm = this.sky.material as THREE.ShaderMaterial;
    sm.uniforms.uT.value = t;
    sm.uniforms.uZen.value.set(...P.zen); sm.uniforms.uHor.value.set(...P.hor);
    sm.uniforms.uCloud.value.set(...(P.cloud ?? [1, 1, 1])); sm.uniforms.uCloudAmt.value = P.cloudAmt ?? 1;
    sm.uniforms.uSunCol.value.set(...(P.sunCol ?? [1, 0.85, 0.55])); sm.uniforms.uSunAmt.value = P.sunAmt ?? 1;
    sm.uniforms.uSunDir.value.set(...(P.sunDir ?? [-0.5, 0.45, -0.75])).normalize();
    sm.uniforms.uStars.value = P.stars ?? 0; sm.uniforms.uDisk.value = P.disk ?? 0;
    // camera heights are relative to the ground under the look point (or under the camera for long throws)
    const [cx, cy, cz] = st.cam.pos, [lx, ly, lz] = st.cam.look;
    const gnd = Math.hypot(lx - cx, lz - cz) > 12 ? gH(cx, cz) : gH(lx, lz);
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(lx + spos[0], spos[1], lz + spos[2]);
    this.sun.target.position.set(lx, 0, lz);
    this.sun.intensity = 1;
    this.donkeys.forEach((d, i) => {
      const s = st.dk?.[i]; d.visible = !!s; if (!s) return;
      d.position.set(s.x, gH(s.x, s.z), s.z); d.rotation.y = s.ry ?? 0;
      const U2 = d.userData; const w = s.walk ?? 0;
      U2.legs.forEach((l: THREE.Object3D, j: number) => { l.rotation.z = w * Math.sin(t * 9 + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI / 2 : 0)) * 0.45; });
      U2.body.position.y = w * Math.abs(Math.sin(t * 9)) * 0.03;
      U2.head.rotation.z = Math.sin(t * 1.7 + i) * 0.06 + w * Math.sin(t * 9) * 0.05;
      U2.pack.visible = s.load !== false;
    });
    // ---- the pot: stew colour (plain -> poisoned green -> healed gold), gourd bits, bubbles, steam, flour puff ----
    {
      const sv = st.stew ?? 0; const plain = new THREE.Color(0.6, 0.36, 0.14), bad = new THREE.Color(0.42, 0.72, 0.1), good = new THREE.Color(0.98, 0.74, 0.34);
      const c = sv <= 1 ? plain.clone().lerp(bad, sv) : bad.clone().lerp(good, sv - 1);
      (this.stew.material as THREE.MeshBasicMaterial).color.copy(c);
      this.chunks.forEach((m, i) => { m.visible = sv > 0.3; m.position.y = 0.16 + 0.6 + Math.sin(t * 2.4 + i) * 0.012; (m.material as THREE.MeshLambertMaterial).color.set(sv > 1.5 ? '#e8c060' : (i % 2 ? '#a8c83a' : '#c8d84a')); });
      this.bubbles.forEach((m, i) => { const ph = (t * 1.3 + i * 0.37) % 1; m.scale.setScalar(0.4 + ph * 0.9); m.visible = ph < 0.8; (m.material as THREE.MeshBasicMaterial).color.copy(c.clone().multiplyScalar(1.35)); });
      const hot = (st.fire ?? 0) > 0.05;
      this.steam.forEach((s2, i) => { s2.visible = hot; const ph = (t * 0.45 + i / 7) % 1; s2.position.set(POT.x + Math.sin(t * 1.3 + i * 2) * 0.16 * ph, 0.85 + ph * 1.2, POT.z + Math.cos(t + i) * 0.1); const sz = 0.3 + ph * 0.7; s2.scale.set(sz, sz, 1);
        (s2.material as THREE.SpriteMaterial).opacity = 0.3 * Math.sin(ph * Math.PI); (s2.material as THREE.SpriteMaterial).color.set(sv > 0.5 && sv < 1.5 ? '#d8f0a0' : '#ffffff'); });
      const fp = st.flour ?? 0;
      this.puff.forEach((s2, i) => { s2.visible = fp > 0 && fp < 1; if (!s2.visible) return; const a = i * 0.63; const r = fp * (0.2 + (i % 3) * 0.12); s2.position.set(POT.x + Math.cos(a) * r, 0.85 + fp * (0.3 + (i % 4) * 0.12), POT.z + Math.sin(a) * r * 0.6);
        const sz = 0.2 + fp * 0.5; s2.scale.set(sz, sz, 1); (s2.material as THREE.SpriteMaterial).opacity = 0.8 * Math.sin(fp * Math.PI); });
    }
    // ---- fire (altar / coals / the fire on the mountain) ----
    const fk = st.fire ?? 0; const [fx, fz] = st.fireAt ?? [0, 0]; const fy = st.fireY ?? 0; const fsp = st.fireSpread ?? 0.4;
    this.flames.forEach((m) => { m.visible = fk > 0.02; });
    this.fireGlow.visible = fk > 0.02;
    if (fk > 0.02) {
      drawFlame(this.flameCtx, t); this.flameTex.needsUpdate = true;
      const gs = (1.2 + 0.15 * Math.sin(t * 13)) * fk * (1 + fsp * 0.6);
      this.fireGlow.position.set(fx, groundH(fx, fz) + fy + 0.5 * fk, fz);
      this.fireGlow.scale.set(gs * 1.5, gs * 1.5, 1); (this.fireGlow.material as THREE.SpriteMaterial).opacity = P.fireGlow ?? 0.5;
    }
    // holy light
    const hk = st.holy ?? 0; const [hx, hz] = st.holyAt ?? [0, 0]; const hg = groundH(hx, hz);
    this.shaft.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk) * (0.2 + 0.04 * Math.sin(t * 2.2 + i)); m.visible = hk > 0.01; m.position.set(hx, hg + 4.5, hz - 0.9); });
    (this.pool.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk * 0.55); this.pool.visible = hk > 0.01; this.pool.position.set(hx, hg + 0.06, hz);
    // ---- camera ----
    this.root.updateMatrixWorld(true);
    const shk = st.shake;
    const jit: V3 = [Math.sin(t * 61) * 0.04 * shk, Math.sin(t * 53 + 1) * 0.03 * shk, 0];
    cam.position.set(cx + jit[0], cy + gnd + jit[1], cz);
    const look = new THREE.Vector3(lx, ly + gnd, lz);
    cam.up.set(0, 1, 0);
    cam.fov = st.cam.fov + 5 * (1 - sstep((st.lt ?? 9) / 0.5)); cam.updateProjectionMatrix();
    cam.lookAt(look);
    if (st.cam.roll || shk) cam.rotateZ(THREE.MathUtils.degToRad((st.cam.roll ?? 0) + Math.sin(t * 61) * shk * 1.5));
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    if (fk > 0.02) this.flames.forEach((m, i) => {
      const [dx, dz, s] = FL[i];
      const d = new THREE.Vector3(cam.position.x - fx, 0, cam.position.z - fz).normalize(); const px = new THREE.Vector3(d.z, 0, -d.x);
      const x = fx + px.x * dx * fsp + d.x * dz * fsp * 0.5, z = fz + px.z * dx * fsp + d.z * dz * fsp * 0.5;
      m.position.set(x, groundH(x, z) + fy, z);
      const sc2 = s * fk * 0.45; m.scale.set(sc2 * (0.92 + 0.08 * Math.sin(t * 7 + i)), sc2, sc2); faceCam(m, cam);
    });
    TONE.uWarmPos.value.copy(new THREE.Vector3(fx, groundH(fx, fz) + fy + 0.6, fz).applyMatrix4(cam.matrixWorldInverse));
    const wkk = Math.min(1.6, fk) * (1 + 0.08 * Math.sin(t * 17)) * (P.fireK ?? 0.5) + Math.min(1, hk) * 0.35;
    TONE.uWarmCol.value.set(1.5 * wkk, 0.8 * wkk, 0.3 * wkk); TONE.uWarmR.value = 4 + fsp * 2;
    // ---- sparkles ----
    const spk = st.sparkle;
    this.sparks.forEach((sp2, i) => {
      sp2.visible = !!spk && spk.k > 0 && spk.k < 1;
      if (!spk || !sp2.visible) return;
      const a = (i / 7) * Math.PI * 2 + spk.k * 2, r = (0.25 + (i % 3) * 0.18) * (spk.s ?? 1) * (0.4 + spk.k);
      sp2.position.set(spk.at[0] + Math.cos(a) * r, gH(spk.at[0], spk.at[2]) + spk.at[1] + Math.sin(a) * r * 0.8 + (i % 2) * 0.1 * (spk.s ?? 1), spk.at[2]);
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
      const gy = gH(a.x, a.z);
      card.mesh.position.set(a.x, (a.y ?? 0) + gy, a.z);
      card.mesh.scale.setScalar(a.scale ?? 1);
      if (a.flip) card.mesh.scale.x *= -1;
      if (a.y === undefined || Math.abs(a.y) < 0.01) { blob.visible = true; blob.position.set(a.x, gy + 0.04, a.z); }
      card.draw(a, t);
      card.face(cam);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3;
  stars?: number; disk?: number; waterDark?: number; fireK?: number; fireGlow?: number};
const LOOKS: Record<string, Look> = {
  // cave: dark warm rock, light only from the mouth behind
  cave: {lit: [1.15, 0.95, 0.8], shd: [0.32, 0.24, 0.3], tint: [0.98, 0.88, 0.84], side: [0.85, 0.8, 0.9], zen: [0.1, 0.08, 0.06], hor: [0.2, 0.15, 0.1], fog: '#2a1a14', fogNear: 9, fogFar: 40,
    cloudAmt: 0, sunAmt: 0, sunPos: [-3, 9, -13], sat: 1.05, fireK: 0.5, fireGlow: 0.4},
  day: {lit: [1.62, 1.42, 1.18], shd: [0.62, 0.56, 0.9], tint: [1.0, 0.96, 0.92], zen: [0.1, 0.32, 0.86], hor: [0.7, 0.8, 0.95], fog: '#e8c8a8', fogNear: 90, fogFar: 460,
    cloud: [1, 0.97, 0.94], cloudAmt: 0.45, sunCol: [1, 0.85, 0.6], sunAmt: 1, sunDir: [-0.4, 0.5, 0.75], sunPos: [-9, 15, 12], sat: 1.18},
  // dusk: violet sky, orange horizon, sun low on the right
  dusk: {lit: [1.5, 1.12, 1.0], shd: [0.45, 0.38, 0.8], tint: [1.0, 0.88, 0.94], zen: [0.18, 0.14, 0.45], hor: [1.0, 0.52, 0.32], fog: '#c88078', fogNear: 60, fogFar: 340,
    cloud: [0.9, 0.55, 0.6], cloudAmt: 0.75, sunCol: [1, 0.5, 0.25], sunAmt: 1.4, sunDir: [0.85, 0.12, -0.5], sunPos: [14, 6, 6], sat: 1.2},
  // night (gnight): deep navy, moon up left, stars, moonlit cool characters + a warm campfire
  night: {lit: [0.58, 0.64, 0.98], shd: [0.16, 0.18, 0.42], tint: [0.84, 0.88, 1.04], side: [0.7, 0.75, 1.0], zen: [0.02, 0.04, 0.16], hor: [0.1, 0.16, 0.36], fog: '#1a2448', fogNear: 30, fogFar: 220,
    cloud: [0.3, 0.34, 0.5], cloudAmt: 0.25, sunCol: [0.85, 0.9, 1.0], sunAmt: 1.0, sunDir: [-0.45, 0.42, -0.78], sunPos: [-8, 14, -10], sat: 0.8, stars: 1, disk: 1, waterDark: 0.45, fireK: 0.75, fireGlow: 0.6},
  // predawn: navy turning violet, pink band on the horizon behind them
  predawn: {lit: [0.9, 0.8, 1.04], shd: [0.26, 0.24, 0.5], tint: [0.98, 0.92, 1.02], zen: [0.08, 0.1, 0.3], hor: [0.85, 0.5, 0.55], fog: '#5a4a70', fogNear: 40, fogFar: 260,
    cloud: [0.8, 0.5, 0.6], cloudAmt: 0.5, sunCol: [1, 0.6, 0.5], sunAmt: 0.6, sunDir: [0.0, 0.03, -1.0], sunPos: [-6, 10, -12], sat: 0.95, stars: 0.4, waterDark: 0.25, fireK: 0.6, fireGlow: 0.5},
  // dawn: pink-gold sky, low warm sun straight behind the set (-z)
  dawn: {lit: [1.6, 1.25, 1.1], shd: [0.55, 0.45, 0.8], tint: [1.04, 0.92, 0.9], zen: [0.22, 0.3, 0.7], hor: [1.0, 0.66, 0.58], fog: '#f0a898', fogNear: 70, fogFar: 380,
    cloud: [1, 0.72, 0.68], cloudAmt: 0.8, sunCol: [1, 0.7, 0.45], sunAmt: 1.3, sunDir: [-0.15, 0.08, -1.0], sunPos: [-4, 9, -14], sat: 1.2, fireK: 0.3, fireGlow: 0.35},
  // sunrise: the sun's disk just over the hills, gold everywhere
  sunrise: {lit: [1.7, 1.38, 1.08], shd: [0.6, 0.5, 0.8], tint: [1.05, 0.96, 0.9], zen: [0.2, 0.38, 0.8], hor: [1.0, 0.78, 0.55], fog: '#f2b890', fogNear: 80, fogFar: 420,
    cloud: [1, 0.82, 0.7], cloudAmt: 0.6, sunCol: [1, 0.8, 0.5], sunAmt: 1.5, sunDir: [-0.35, 0.1, -1.0], sunPos: [-5, 10, -14], sat: 1.2, disk: 1, fireK: 0.2, fireGlow: 0.3},
};

const GRADE_DAY: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.84, 0.95, 1], sat: [1.1, 1.2, 1.1], tintS: [0.02, 0.0], tintM: [0, 0], tintH: [-0.008, 0.006], vig: [0.16, 0.42]};
const GRADE_NIGHT: GradeParams = {ky: [0, 0.12, 0.3, 0.6, 0.84, 0.95, 1], sat: [1.0, 1.1, 1.05], tintS: [-0.01, 0.03], tintM: [0, 0], tintH: [0.004, 0.0], vig: [0.18, 0.5]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new PotWorld(), []);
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
  fx.grade.set(s.mood === 'night' || s.mood === 'predawn' || s.mood === 'cave' ? GRADE_NIGHT : GRADE_DAY);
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
const Wind: React.FC<{t: number}> = ({t}) => (
  <svg width={1080} height={1920} style={{position: 'absolute'}}>
    <rect width={1080} height={1920} fill="rgba(170,150,190,0.12)" />
    {Array.from({length: 22}).map((_, i) => {
      const x = ((t * (1800 + (i % 5) * 260) + i * 373) % 1700) - 400, y = (i * 97 + (i % 3) * 211) % 1700 + 80, len = 180 + (i % 4) * 90;
      return <path key={i} d={`M${x} ${y} q ${len / 2} ${-18 - (i % 3) * 8} ${len} 0`} stroke="#f4eeff" strokeOpacity={0.55} strokeWidth={6 + (i % 3) * 3} strokeLinecap="round" fill="none" />;
    })}
  </svg>
);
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
  const fs = Math.min(150, Math.floor(900 / Math.max(1, text.length * 0.62)));
  return (
    <div style={{position: 'absolute', top: y, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color, fontSize: fs, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>
      {sub ? <div style={{fontSize: 64, color: '#fff', WebkitTextStroke: '9px #141014', marginBottom: 10}}>{sub}</div> : null}
      {text}
    </div>
  );
};
const Badge: React.FC<{text: string; top?: number}> = ({text, top = 210}) => (
  <div style={{position: 'absolute', top, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const PotEp: React.FC = () => {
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
        {s.mood === 'cave' ? <AbsoluteFill style={{mixBlendMode: 'multiply', background: 'radial-gradient(ellipse 80% 55% at 50% 42%, rgb(255,236,210) 0%, rgb(190,150,130) 55%, rgb(90,62,60) 100%)'}} /> : null}
        {s.mood === 'night' || s.mood === 'predawn' ? <AbsoluteFill style={{mixBlendMode: 'multiply', background: s.mood === 'night'
          ? 'radial-gradient(ellipse 75% 50% at 50% 45%, rgb(196,204,255) 0%, rgb(120,132,200) 55%, rgb(60,70,130) 100%)'
          : 'radial-gradient(ellipse 75% 50% at 50% 45%, rgb(240,226,240) 0%, rgb(170,150,200) 60%, rgb(110,96,150) 100%)'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.popY ?? 330} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      {s.badge2 ? <Badge text={s.badge2} top={s.ref ? 290 : 210} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};

// ---------------- pack donkey (3D, inked by the ink pass) ----------------
type Donkey = THREE.Group & {userData: {legs: THREE.Object3D[]; body: THREE.Group; head: THREE.Group; pack: THREE.Group}};
function makeDonkey(seed: number): Donkey {
  const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
  const D = new THREE.Group() as Donkey; const B = new THREE.Group(); D.add(B);
  const coat = lam({color: ['#8a7c70', '#7a6a5e', '#968676'][seed % 3]}), light = lam({color: '#d8ccc0'}), dark = lam({color: '#3a2e28'}), hoof = lam({color: '#2a2020'});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), coat); body.scale.set(1.35, 0.62, 0.62); body.position.set(0, 0.86, 0); body.castShadow = true; B.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), light); belly.scale.set(1.3, 0.45, 0.62); belly.position.set(0, 0.74, 0); B.add(belly);
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz] of [[0.42, 0.17], [-0.42, -0.17], [0.42, -0.17], [-0.42, 0.17]]) {
    const pv = new THREE.Group(); pv.position.set(lx, 0.78, lz); B.add(pv);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.72, 8), coat); l.position.y = -0.38; l.castShadow = true; pv.add(l);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.08, 8), hoof); h.position.y = -0.74; pv.add(h);
    legs.push(pv);
  }
  const H = new THREE.Group(); H.position.set(0.58, 1.05, 0); B.add(H);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.55, 10), coat); neck.rotation.z = -0.75; neck.position.set(0.16, 0.16, 0); neck.castShadow = true; H.add(neck);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.05), dark); mane.rotation.z = -0.75; mane.position.set(0.12, 0.3, 0); H.add(mane);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), coat); head.scale.set(1.6, 0.85, 0.85); head.position.set(0.44, 0.34, 0); head.rotation.z = -0.5; head.castShadow = true; H.add(head);
  const muz = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), light); muz.position.set(0.62, 0.2, 0); H.add(muz);
  for (const ez of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 8), coat); e.position.set(0.32, 0.58, ez); e.rotation.set(ez * 3, 0, 0.35); e.castShadow = true; H.add(e);
    const ei = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.24, 6), light); ei.position.set(0.33, 0.56, ez * 1.25); ei.rotation.set(ez * 3, 0, 0.35); H.add(ei); }
  for (const ez of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), dark); e.position.set(0.5, 0.4, ez); H.add(e); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.45, 6), coat); tail.position.set(-0.68, 0.7, 0); tail.rotation.z = -0.3; B.add(tail);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dark); tuft.scale.y = 1.6; tuft.position.set(-0.75, 0.46, 0); B.add(tuft);
  // pack: saddle blanket, two panniers, loaves on top, raisin clusters, fig cakes
  const P = new THREE.Group(); B.add(P);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.72), lam({color: ['#b8402a', '#2f5ba0', '#c8902a'][seed % 3]})); blanket.position.set(0, 1.18, 0); P.add(blanket);
  const sackM = lam({color: '#c9a678'}), breadM = lam({color: '#d8a258'}), figM = lam({color: '#7a4a2a'}), raisM = lam({color: '#5a2a6a'});
  for (const sz of [-1, 1]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), sackM); s.scale.set(1.15, 1.2, 0.75); s.position.set(0, 0.98, sz * 0.4); s.castShadow = true; P.add(s); }
  for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 14), k % 3 === 2 ? figM : breadM); b.position.set(-0.18 + (k % 3) * 0.18, 1.24 + Math.floor(k / 3) * 0.07, (k % 2 ? 0.08 : -0.08)); b.rotation.z = 0.1 * (k % 2 ? 1 : -1); b.castShadow = true; P.add(b); }
  for (let k = 0; k < 9; k++) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), raisM); g.position.set(0.22 + (k % 3) * 0.06 - 0.06, 1.33 - Math.floor(k / 3) * 0.05, ((k % 3) - 1) * 0.04 + 0.12); P.add(g); }
  D.userData = {legs, body: B, head: H, pack: P};
  return D;
}
