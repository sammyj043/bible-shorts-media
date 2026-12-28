// Episode 71-crumbs (STB 5 PM): the Syrophenician / Canaanite woman, "the dogs eat of the crumbs" (Mark 7:24-30, Matt 15:21-28), ~53.5 s, Formula v3.
// Visit.tsx engine (JosephDream). locations9 street = Bethany (main house door at x 0 = Martha's house);
// locations9 room at x +150 = Martha's house with NEW kitchen corner (clay oven + steam, work table, jars), guests' low table, Jesus' cushion bench.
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
import {drawChar, POSES2, CW, CH, Costume, Face2, INK2} from './toon2';
import {buildStreet, buildRoom, box, LAMPS, makeLamp, makeVessel} from './locations9';
import timing from '../../public/episodes/71-crumbs/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/71-crumbs/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const CR_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = CR_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  woman: {body: '#8a2f6a', body2: '#f4e2c8', long: 1.5, hood: '#d8452f', hair: '#2a1610', lashes: true},
  girl: {body: '#f2b92b', body2: '#fff2d0', long: 1.3, hair: '#2a1610', lashes: true},
  jesus: {body: '#f2ede0', body2: '#e8dcc0', long: 1.5, belt: '#8a5a32', sash: '#b8322a', hair: '#4a2e1a', beard: '#4a2e1a', mustache: '#4a2e1a'} as Costume,
  d1: {body: '#2f5a9a', body2: '#e8dcc0', long: 1.45, belt: '#c9a24a', hair: '#5a5048', beard: '#8a8278', mustache: '#8a8278'},
  d2: {body: '#b8622a', body2: '#f6e2b8', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#3b2a20'},
  d3: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.3, belt: '#5a4028', hair: '#2a1a12', beard: '#2a1a12'},
  kid1: {body: '#3f8f8a', body2: '#f4ecd8', long: 1.2, hair: '#4a2a1a'},
  kid2: {body: '#c2453f', body2: '#f4ecd8', long: 1.2, hair: '#2a1a12', lashes: true},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; lie?: boolean};
type Dog = {x: number; z: number; y?: number; s?: number; beg?: boolean; look?: number; c?: number};
type State = {
  loc: string; mood: string;
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string; y?: number};
  gray?: number; freeze?: number; question?: number;
  rays?: number; ref?: string; pov?: number;
  sparkle?: {at: V3; k: number; s?: number};
  halo?: {at: V3; s: number; o?: number};
  steam?: number;
  lt?: number;
  map?: number;
  dogs?: Dog[];
  crumbs?: V3;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'street', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space). Room at x +150 = the house with the table; home at x -150 = the mother's house with the girl's bed
const RM = {x: 150, z: 0};
const RH = {x: -150, z: 0};
type P2 = {x: number; z: number};
const R = (x: number, z: number): P2 => ({x: RM.x + x, z});
const H = (x: number, z: number): P2 => ({x: RH.x + x, z});
const Q = (x: number, z: number): P2 => ({x, z});
const J = R(0.9, -1.7);           // (dinner prop anchors, unused by the cast)
const MY = R(0.05, -1.05);
const TB = R(2.55, -1.3);         // the low table with bread
const BED = {x: RH.x - 2.1, z: -2.7, top: 0.56};
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const at = (k: string, p: P2, o: Partial<CastSt> = {}) => who(k, p.x, p.z, o);
// the street meeting spot in front of the main house: woman kneels on the LEFT, Jesus on the right, disciples behind him
const WK = Q(0.35, 3.05), JS = Q(1.45, 2.9);
const JES = (o: Partial<CastSt> = {}) => at('jesus', JS, {face: 'calm', look: -0.5, ...o});
const WOM = (o: Partial<CastSt> = {}) => at('woman', WK, {pose: 'kneel', y: -0.05, face: 'worried', look: 0.6, ...o});
const DIS = (o: Partial<CastSt> = {}) => ({...who('d1', 2.25, 2.35, {face: 'smug', look: -0.5, ...o}), ...who('d2', 2.9, 2.75, {face: 'neutral', look: -0.6}), ...who('d3', 2.6, 1.8, {face: 'neutral', look: -0.5})});
const GIRLLIE = (o: Partial<CastSt> = {}) => who('girl', BED.x + 0.8, BED.z + 0.2, {y: BED.top + 0.1, lie: true, scale: 0.66, face: 'sleep', ...o});
const GIRLSIT = (o: Partial<CastSt> = {}) => who('girl', BED.x + 0.2, BED.z + 0.25, {y: 0.18, scale: 0.66, pose: 'sit', face: 'grin', look: 0.4, ...o});
const KIDS = (o: Partial<CastSt> = {}) => ({...who('kid1', TB.x - 0.75, TB.z - 0.72, {pose: 'sit', scale: 0.68, face: 'grin', item: 'bread', look: 0.3, ...o}), ...who('kid2', TB.x + 0.7, TB.z - 0.68, {pose: 'sit', scale: 0.68, face: 'laugh', look: -0.3, ...o})});
const DOGS = (beg = true): Dog[] => [{x: TB.x - 0.22, z: TB.z + 0.85, beg, look: 1, c: 0}, {x: TB.x + 0.32, z: TB.z + 0.8, beg, look: -1, c: 1, s: 0.85}];
// cameras
const CLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.0)]], [b, [p.x + (o.dx ?? 0) * 0.7, o.y ?? 1.45, p.z + (o.d1 ?? 2.6)]]]) as V3,
  look: [p.x, o.ly ?? 1.22, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const KCLOSE = (t: number, a: number, b: number, o: {dx?: number; roll?: number} = {}) => CLOSE(t, a, b, WK, {y: 1.0, ly: 0.78, d0: 2.7, d1: 2.35, dx: o.dx ?? 0.3, roll: o.roll});
const JCLOSE = (t: number, a: number, b: number, o: {dx?: number; roll?: number} = {}) => CLOSE(t, a, b, JS, {d0: 2.9, d1: 2.5, ly: 1.27, dx: o.dx ?? -0.3, roll: o.roll});
const MOVE = (t: number, a: number, b: number, p0: V3, p1: V3, look: V3, fov = 46, roll?: number) => ({pos: kf(t, [[a, p0], [b, p1]]) as V3, look, fov, roll});
const PAIR = (t: number, a: number, b: number, z0 = 7.6, z1 = 6.9, roll = 0) => MOVE(t, a, b, [1.0, 1.5, z0], [0.95, 1.45, z1], [0.9, 0.95, 2.95], 46, roll);
const ROOM = (o: Partial<State>) => base({loc: 'room', ...o});
const HOMEX = (o: Partial<State>) => base({loc: 'home', ...o});
const BEDCAM = (t: number, a: number, b: number, dx = 0, d = 0) => MOVE(t, a, b, [BED.x + 0.1 + dx, 1.45, BED.z + 3.6 + d], [BED.x + 0.05 + dx, 1.4, BED.z + 3.1 + d], [BED.x - 0.1, 0.75, BED.z], 44);
const TABLECAM = (t: number, a: number, b: number, d0 = 3.6, d1 = 3.1, roll = 0) => MOVE(t, a, b, [TB.x + 0.05, 1.15, TB.z + d0], [TB.x, 1.05, TB.z + d1], [TB.x, 0.5, TB.z + 0.1], 52, roll);
const DOGCAM = (t: number, a: number, b: number, roll = 0) => MOVE(t, a, b, [TB.x + 0.1, 0.75, TB.z + 3.4], [TB.x + 0.05, 0.7, TB.z + 3.0], [TB.x + 0.05, 0.45, TB.z + 0.6], 48, roll);

// walking group (moving toward -x); woman following behind at higher x
const WALK = (x: number, o: {mo?: boolean; jface?: Face2} = {}) => { const mo = o.mo ?? true;
  return {...who('jesus', x, 2.9, {motion: mo ? 'walk' : undefined, face: o.jface ?? 'calm', look: -0.6}), ...who('d1', x + 0.9, 3.5, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6}),
    ...who('d2', x + 1.5, 2.6, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6}), ...who('d3', x + 2.1, 3.3, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6})}; };

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A mother begged Jesus for help. (frame 0: she kneels at his feet, he stands silent)
const HOOK = (t: number, a: number, b: number): State => base({coc: 3,
  cam: PAIR(t, a, b + 1.2, 7.7, 7.0, -2),
  cast: {...JES({face: 'calm'}), ...WOM({pose: 'kneel', face: 'worried', talk: 0.5 + 0.5 * Math.sin(t * 12)}), ...DIS()}});
sh(0, (t) => ({...HOOK(t, 0, W('0:He')), ref: 'MATTHEW 15:22', pop: {sub: 'SHE BEGGED FOR HELP', text: 'NOT A WORD', k: 0.3 + t, color: '#ffd84a', y: 275}}));
// ===== 0b. He didn't say a word. (Jesus close, silent)
sh(W('0:He'), (t) => base({coc: 11, pop: popAt(t, W('0:word'), 'NOT A WORD', '#ffffff'),
  cam: JCLOSE(t, W('0:He'), W('1:You'), {roll: 2}), cast: {...JES({face: 'calm', look: -0.6})}}));
// ===== 1. You see, Jesus went north, (map: Galilee -> Tyre and Sidon)
sh(W('1:You'), (t) => { const x = lerp(7.2, 4.8, k01(t, W('1:You'), W('1:trying')));
  return base({coc: 2, map: k01(t, W('1:You'), W('1:trying') - 0.2),
    cam: MOVE(t, W('1:You'), W('1:trying'), [5.4, 2.1, 12.0], [5.0, 2.0, 11.0], [5.0, 1.4, 2.4], 48, 2), cast: WALK(x)}); });
// ===== 1b. trying to stay hidden. (low, behind pots: they slip quietly along the street)
sh(W('1:trying'), (t) => { const x = lerp(4.4, 3.3, k01(t, W('1:trying'), W('2:But')));
  return base({coc: 4, ref: 'MARK 7:24', pop: popAt(t, W('1:hidden'), 'STAY HIDDEN', '#ffffff'),
    cam: MOVE(t, W('1:trying'), W('2:But'), [5.6, 1.0, 6.4], [5.3, 1.05, 6.0], [3.6, 1.1, 2.9], 46, -3), cast: WALK(x, {jface: 'neutral'})}); });
// ===== 2. But a Canaanite mother found him. (she peeks out of a doorway, spots him)
sh(W('2:But'), (t) => base({coc: 9, ref: 'MATTHEW 15:22', pop: popAt(t, W('2:Canaanite'), 'A CANAANITE', '#ff8a3a', 99, 'NOT FROM ISRAEL'),
  cam: CLOSE(t, W('2:But'), W('2:Her'), Q(-7.7, 1.45), {dx: 0.5, d0: 3.0, d1: 2.6, roll: 2, ly: 1.4}),
  cast: {...who('woman', -7.7, 1.45, {pose: t > W('2:found') ? 'point' : 'peek', face: t > W('2:found') ? 'shock' : 'worried', look: 0.7})}}));
// ===== 2b. Her little girl was at home, (night: the girl on her bed)
sh(W('2:Her'), (t) => HOMEX({mood: 'night', coc: 4, pop: popAt(t, W('2:little'), 'HER LITTLE GIRL', '#ffffff'),
  cam: BEDCAM(t, W('2:Her'), W('2:tormented'), 0.2, 0.6), cast: {...GIRLLIE({face: 'sad', motion: 'none'})}}));
// ===== 2c. tormented by a demon. (close: tossing in bed)
sh(W('2:tormented'), (t) => HOMEX({mood: 'night', coc: 8, pop: popAt(t, W('2:tormented'), 'TORMENTED', '#ff6a5a'), shake: 0.25 + 0.15 * Math.sin(t * 9),
  cam: MOVE(t, W('2:tormented'), W('3:Have'), [BED.x + 0.1, 1.2, BED.z + 2.3], [BED.x + 0.05, 1.15, BED.z + 1.9], [BED.x - 0.15, 0.75, BED.z], 42, 3),
  cast: {...GIRLLIE({face: 'hurt', motion: 'shake'})}}));
// ===== 3. [woman] Have mercy on me, O Lord, thou son of David! (she runs after the group, shouting)
sh(W('3:Have'), (t) => { const k = k01(t, W('3:Have'), W('3:thou')); const x = lerp(3.2, 2.4, k);
  return base({coc: 3, ref: 'MATTHEW 15:22', pop: popAt(t, W('3:mercy'), 'HAVE MERCY!', '#ff6a5a'),
    cam: MOVE(t, W('3:Have'), W('3:thou'), [4.6, 1.7, 9.4], [4.2, 1.65, 8.7], [4.1, 1.15, 3.0], 46, -2),
    cast: {...WALK(x), ...who('woman', x + 3.0, 3.1, {motion: 'run', pose: 'reach', face: 'yell', look: -0.7, talk: talk(t)})}}); });
// ===== 3b. thou son of David! (woman close, crying out)
sh(W('3:thou'), (t) => base({coc: 10, pop: popAt(t, W('3:David'), 'SON OF DAVID', '#ffd84a'),
  cam: CLOSE(t, W('3:thou'), W('4:Jesus'), Q(4.8, 3.1), {dx: -0.4, d0: 2.9, d1: 2.5, roll: -2}),
  cast: {...who('woman', 4.8, 3.1, {pose: 'plead', face: 'yell', look: -0.7, talk: talk(t)})}}));
// ===== 4. Jesus answered her not a word. (Jesus walking, mouth shut)
sh(W('4:Jesus'), (t) => { const x = lerp(2.2, 1.6, k01(t, W('4:Jesus'), W('4:So')));
  return base({coc: 10, pop: popAt(t, W('4:not'), 'NOT A WORD', '#ffffff'),
    cam: {pos: [x - 0.3, 1.45, 5.6], look: [x, 1.27, 2.9], fov: 40, roll: 2}, cast: {...who('jesus', x, 2.9, {motion: 'walk', face: 'calm', look: -0.6})}}); });
// ===== 4b. So she kept shouting. (wide: she keeps following, the disciples glance back)
sh(W('4:So'), (t) => { const x = lerp(1.4, 0.9, k01(t, W('4:So'), W('5:Send')));
  return base({coc: 3, pop: popAt(t, W('4:shouting'), 'KEPT SHOUTING', '#ff6a5a'),
    cam: MOVE(t, W('4:So'), W('5:Send'), [2.8, 1.75, 9.6], [2.6, 1.7, 9.0], [2.6, 1.15, 3.0], 46, 2),
    cast: {...WALK(x), ...who('woman', x + 3.0, 3.2, {motion: 'run', pose: 'reach', face: 'yell', look: -0.7, talk: 0.5 + 0.5 * Math.sin(t * 13)})}}); });
// ===== 5. [disciple] Send her away; for she crieth after us. (the disciple, annoyed, thumb over his shoulder)
sh(W('5:Send'), (t) => base({coc: 10, ref: 'MATTHEW 15:23', pop: popAt(t, W('5:away'), 'SEND HER AWAY', '#ff6a5a'),
  cam: CLOSE(t, W('5:Send'), W('5:for'), Q(1.9, 3.5), {dx: -0.35, d0: 2.9, d1: 2.5, roll: -2}),
  cast: {...who('d1', 1.9, 3.5, {pose: 'point', face: 'angry', look: -0.6, talk: talk(t)})}}));
sh(W('5:for'), (t) => base({coc: 3, pop: popAt(t, W('5:crieth'), 'SHE KEEPS CRYING', '#ffffff'),
  cam: MOVE(t, W('5:for'), W('6:Then'), [2.4, 1.65, 8.4], [2.3, 1.6, 7.8], [2.4, 1.1, 3.0], 46),
  cast: {...WALK(0.9, {mo: false}), ...who('d1', 1.8, 3.5, {pose: 'point', face: 'angry', look: 0.6, talk: talk(t)}), ...who('woman', 3.9, 3.2, {pose: 'plead', face: 'yell', look: -0.7, talk: 0.5 + 0.5 * Math.sin(t * 12)})}}));
// ===== 6. Then she fell down at his feet. (she runs in front and drops to her knees)
sh(W('6:Then'), (t) => { const k = sstep(k01(t, W('6:Then'), W('6:feet'))); const x = lerp(-0.6, WK.x, k);
  return base({coc: 3, ref: 'MARK 7:25', pop: popAt(t, W('6:feet'), 'AT HIS FEET', '#ffd84a'),
    cam: PAIR(t, W('6:Then'), W('7:Lord'), 7.8, 7.2, 2),
    cast: {...JES({face: 'calm'}), ...DIS({face: 'neutral'}), ...who('woman', x, WK.z, k < 0.9 ? {motion: 'run', face: 'worried', look: 0.7} : {pose: 'kneel', y: -0.05, face: 'sad', look: 0.6})}}); });
// ===== 7. [woman] Lord, help me. (close, kneeling)
sh(W('7:Lord'), (t) => base({coc: 11, ref: 'MATTHEW 15:25', pop: popAt(t, W('7:help'), 'LORD, HELP ME', '#ffd84a'),
  cam: KCLOSE(t, W('7:Lord'), W('8:But'), {dx: 0.35, roll: 2}), cast: {...WOM({pose: 'kneel', face: 'sad', talk: talk(t)})}}));
// ===== 8. But here's the weird part. (freeze, gray, ?)
sh(W('8:But'), (t) => ({...base({coc: 11, cam: KCLOSE(W('8:But') - 0.05, W('7:Lord'), W('8:But'), {dx: 0.35, roll: 2}), cast: {...WOM({pose: 'kneel', face: 'sad'})}}),
  freeze: W('8:But') - 0.05, gray: 1, question: k01(t, W('8:weird'), W('8:weird') + 0.6)}));
// ===== 8b. When Jesus finally answers, (Jesus turns to her)
sh(W('8:When'), (t) => base({coc: 10, pop: popAt(t, W('8:finally'), 'FINALLY', '#ffffff'),
  cam: JCLOSE(t, W('8:When'), W('8:it'), {dx: 0.35, roll: -2}), cast: {...JES({face: 'neutral', look: -0.6, talk: 0})}}));
// ===== 8c. it sounds like a no. (her face falls)
sh(W('8:it'), (t) => base({coc: 11, pop: popAt(t, W('8:no'), 'SOUNDS LIKE A NO', '#ff6a5a'),
  cam: KCLOSE(t, W('8:it'), W('9:It'), {dx: -0.35, roll: -2}), cast: {...WOM({pose: 'kneel', face: t > W('8:no') ? 'hurt' : 'worried'})}}));
// ===== 9. [jesus] It is not meet to take the children's bread, (Jesus speaking)
sh(W('9:It'), (t) => base({coc: 10, ref: 'MATTHEW 15:26',
  cam: JCLOSE(t, W('9:It'), W('9:children'), {dx: 0.3, roll: 2}), cast: {...JES({face: 'neutral', look: -0.6, talk: talk(t), pose: 'hands'})}}));
// ===== 9b. the children's bread, (insert: children at the table with bread)
sh(W('9:children'), (t) => ROOM({coc: 4, pop: popAt(t, W('9:bread'), "THE CHILDREN'S BREAD", '#ffd84a'),
  sparkle: {at: [TB.x - 0.45, 0.62, TB.z + 0.1], k: k01(t, W('9:bread'), W('9:bread') + 0.9), s: 0.6},
  cam: TABLECAM(t, W('9:children'), W('9:and'), 3.4, 3.0, 2), cast: {...KIDS()}}));
// ===== 9c. and to cast it to dogs. (insert: a puppy on the floor)
sh(W('9:and'), (t) => ROOM({coc: 6, pop: popAt(t, W('9:dogs'), 'DOGS?', '#ff6a5a'),
  cam: DOGCAM(t, W('9:and'), W('10:Children'), -2), cast: {...KIDS()}, dogs: DOGS(false)}));
// ===== 10. Children at the table. (wide room insert)
sh(W('10:Children'), (t) => ROOM({coc: 3, pop: popAt(t, W('10:table'), 'AT THE TABLE', '#ffffff'),
  cam: TABLECAM(t, W('10:Children'), W('10:Little'), 4.2, 3.7), cast: {...KIDS({face: 'laugh'})}, dogs: DOGS(true)}));
// ===== 10b. Little dogs underneath. (low: puppies begging, tails wagging)
sh(W('10:Little'), (t) => ROOM({coc: 6, pop: popAt(t, W('10:Little'), 'LITTLE DOGS', '#ffd84a', 99, 'PUPPIES'),
  cam: DOGCAM(t, W('10:Little'), W('10:Anyone'), 2), cast: {...KIDS()}, dogs: DOGS(true)}));
// ===== 10c. Anyone else would've left. (the disciples, waiting for her to walk off)
sh(W('10:Anyone'), (t) => base({coc: 9, pop: popAt(t, W('10:left'), "ANYONE ELSE WOULD'VE LEFT", '#ffffff'),
  cam: MOVE(t, W('10:Anyone'), W('11:She'), [2.3, 1.5, 6.2], [2.4, 1.45, 5.6], [2.55, 1.2, 2.4], 44, -2), cast: {...DIS({face: 'smug'})}}));
// ===== 11. She didn't. (her chin comes up)
sh(W('11:She'), (t) => base({coc: 11, pop: popAt(t, W('11:didn'), "SHE DIDN'T", '#ffd84a'),
  cam: KCLOSE(t, W('11:She'), W('11:She#2'), {dx: 0.35, roll: 2}), cast: {...WOM({pose: 'kneel', face: 'determined'})}}));
// ===== 11b. She used his own words. (two-shot)
sh(W('11:She#2'), (t) => base({coc: 3, pop: popAt(t, W('11:own'), 'HIS OWN WORDS', '#ffd84a'),
  cam: PAIR(t, W('11:She#2'), W('12:Truth'), 6.9, 6.4, -2), cast: {...JES({face: 'neutral'}), ...WOM({pose: 'kneel', face: 'determined'}), ...DIS({face: 'neutral'})}}));
// ===== 12. [woman] Truth, Lord: yet the dogs (close, she answers)
sh(W('12:Truth'), (t) => base({coc: 11, ref: 'MATTHEW 15:27', pop: popAt(t, W('12:Truth'), 'TRUTH, LORD', '#ffffff', W('12:dogs')),
  cam: KCLOSE(t, W('12:Truth'), W('12:dogs'), {dx: -0.3, roll: -2}), cast: {...WOM({pose: 'kneel', face: 'determined', talk: talk(t)})}}));
// ===== 12b. the dogs eat of the crumbs which fall (insert: crumbs falling, puppies catching them)
sh(W('12:dogs'), (t) => ROOM({coc: 6, pop: popAt(t, W('12:crumbs'), 'CRUMBS', '#ffd84a'),
  crumbs: [TB.x + 0.05, 0.45, TB.z + 0.45],
  cam: DOGCAM(t, W('12:dogs'), W('12:from'), 2), cast: {...KIDS()}, dogs: DOGS(true)}));
// ===== 12c. from their masters' table. (back to her, a small smile)
sh(W('12:from'), (t) => base({coc: 3, pop: popAt(t, W('12:table'), "THE MASTERS' TABLE", '#ffffff'),
  cam: PAIR(t, W('12:from'), W('13:O'), 7.2, 6.6, 2), cast: {...JES({face: 'grin'}), ...WOM({pose: 'plead', face: 'tender', talk: talk(t), y: 0}), ...DIS({face: 'shock'})}}));
// ===== 13. [jesus] O woman, great is thy faith. (Jesus beaming, gold rays)
sh(W('13:O'), (t) => base({coc: 10, rays: 0.6, ref: 'MATTHEW 15:28', pop: popAt(t, W('13:great'), 'GREAT FAITH', '#ffd84a'),
  cam: JCLOSE(t, W('13:O'), W('13:Be'), {dx: 0.35, roll: 2}), cast: {...JES({face: 'laugh', look: -0.6, talk: talk(t), pose: 'hands'})}}));
// ===== 13b. Be it unto thee even as thou wilt. (two-shot: he gives, she lights up)
sh(W('13:Be'), (t) => base({coc: 3, rays: 0.6, pop: popAt(t, W('13:wilt'), 'AS THOU WILT', '#ffd84a'),
  cam: PAIR(t, W('13:Be'), W('14:She'), 7.4, 6.8, -2), cast: {...JES({face: 'tender', pose: 'give', talk: talk(t)}), ...WOM({pose: 'kneel', face: t > W('13:thou') ? 'laugh' : 'shock'}), ...DIS({face: 'shock'})}}));
// ===== 14. She ran home, (running up to her door)
sh(W('14:She'), (t) => { const x = lerp(4.6, 7.6, k01(t, W('14:She'), W('14:and')));
  return base({coc: 3, pop: popAt(t, W('14:home'), 'HOME', '#ffffff'),
    cam: MOVE(t, W('14:She'), W('14:and'), [5.4, 1.6, 7.6], [6.4, 1.55, 7.0], [7.0, 1.15, 1.6], 46, 2),
    cast: {...who('woman', x, lerp(2.6, 1.5, k01(t, W('14:She'), W('14:and'))), {motion: 'run', face: 'laugh', look: 0.7})}}); });
// ===== 14b. and found her daughter lying on the bed. (day now: the girl lies calm)
sh(W('14:and'), (t) => HOMEX({coc: 4, ref: 'MARK 7:30', pop: popAt(t, W('14:bed'), 'ON THE BED', '#ffffff'),
  cam: BEDCAM(t, W('14:and'), W('14:Healed'), -0.1, 0.5), cast: {...GIRLLIE({face: 'calm'}), ...who('woman', BED.x + 0.95, BED.z + 1.05, {pose: 'cradle', face: 'shock', look: -0.6})}}));
// ===== 14c. Healed. (she sits up smiling, sparkles)
sh(W('14:Healed'), (t) => HOMEX({coc: 8, rays: 0.35, pop: popAt(t, W('14:Healed'), 'HEALED', '#ffd84a'),
  sparkle: {at: [BED.x + 0.55, 0.85, BED.z + 0.35], k: k01(t, W('14:Healed'), W('14:Healed') + 1.0), s: 0.6},
  cam: MOVE(t, W('14:Healed'), W('15:A'), [BED.x + 0.35, 1.2, BED.z + 2.5], [BED.x + 0.3, 1.15, BED.z + 2.15], [BED.x + 0.2, 0.75, BED.z], 42, 2),
  cast: {...GIRLSIT({face: 'laugh'})}}));
// ===== 15. A mother begged Jesus for help. (the hook framing again)
sh(W('15:A'), (t) => ({...HOOK(t, W('15:A'), W('15:She')), pop: popAt(t, W('15:help'), 'SHE BEGGED', '#ffffff')}));
// ===== 15b. She only asked for crumbs. (the crumbs again)
sh(W('15:She'), (t) => ROOM({coc: 6, pop: popAt(t, W('15:crumbs'), 'ONLY CRUMBS', '#ffd84a'),
  crumbs: [TB.x + 0.05, 0.45, TB.z + 0.45],
  cam: DOGCAM(t, W('15:She'), W('15:And'), -2), cast: {...KIDS()}, dogs: DOGS(true)}));
// ===== 15c. And he gave her everything. (home: mother and daughter together, gold, slow pull back)
sh(W('15:And'), (t) => { const k = sstep(k01(t, W('15:And'), END));
  return HOMEX({coc: lerp(5, 3, k), rays: 0.7 + 0.5 * k, pop: popAt(t, W('15:everything'), 'EVERYTHING', '#ffd84a'),
    cam: {pos: lerp3([BED.x + 0.75, 1.4, BED.z + 4.0], [BED.x + 0.85, 1.8, BED.z + 6.0], k), look: [BED.x + 0.7, 0.85, BED.z + 0.5], fov: 46},
    cast: {...GIRLSIT({face: 'laugh', pose: 'cheer', x: BED.x + 0.3}), ...who('woman', BED.x + 1.15, BED.z + 0.95, {pose: 'welcome', face: 'laugh', look: -0.6})}}); });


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
// ---------------- NEW props (room-local): Martha's kitchen corner, the guests' table, Jesus' cushion bench ----------------
const wd = (c: string) => twoTone(new THREE.MeshLambertMaterial({color: c}));
function buildDinner(glow: THREE.Texture) {
  const G = new THREE.Group();
  const clay = wd('#c0663a'), wood = wd('#7a4a26'), wood2 = wd('#5a3418'), bread = wd('#d89a4a'), cloth = wd('#f0e2c0'), sackM = wd('#d8c08a'), cush = wd('#b8322a'), cush2 = wd('#2f6fa0'), bowlM = wd('#e0a050'), bowl2 = wd('#3f8f8a');
  // clay oven in the back-left corner with a glowing mouth
  const ov = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), clay); ov.scale.set(1, 1.25, 1); ov.position.set(-3.55, 0, -2.65); G.add(ov);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.5, 0.12)})); mouth.position.set(-3.29, 0.38, -1.93); mouth.rotation.y = 0.35; mouth.layers.set(NOINK); G.add(mouth);
  const og = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xff9a3a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending})); og.position.set(-3.25, 0.42, -1.8); og.scale.set(1.3, 1.1, 1); og.layers.set(NOINK); G.add(og);
  // work table along the left wall: dough board, loaves, a stack of bowls
  box(G, 0.7, 0.08, 1.9, wood, -3.95, 0.82, -0.55); for (const z of [-1.4, 0.3]) box(G, 0.6, 0.8, 0.1, wood2, -3.95, 0.4, z);
  box(G, 0.5, 0.04, 0.6, wd('#e8c890'), -3.95, 0.88, -0.2);
  const loaf = (x: number, y: number, z: number, s = 1) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 12, 8), bread); l.scale.set(1.3, 0.55, 1); l.position.set(x, y, z); G.add(l); };
  for (let i = 0; i < 4; i++) loaf(-3.95 + (i % 2) * 0.16, 0.92, -1.15 + i * 0.16);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17 - i * 0.004, 0.11, 0.08, 14), i % 2 ? bowlM : bowl2); b.position.set(-3.9, 0.9 + i * 0.07, 0.15); G.add(b); }
  // water jars under the window, a flour sack, a basket of figs
  const jars: [number, number, string, number][] = [[-3.2, -3.05, '#c0663a', 1.0], [-2.1, -3.1, '#a8562e', 0.85], [-1.6, -3.0, '#c9884a', 0.7]];
  for (const [x, z, c, s] of jars) { const v = makeVessel('jar', c, s); v.position.set(x, 0, z); G.add(v); }
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), sackM); sack.scale.set(1, 1.2, 0.9); sack.position.set(-2.65, 0.34, -3.05); G.add(sack);
  // the guests' low table: cloth, bread, bowls, a cup
  box(G, 1.5, 0.08, 0.85, wood, TB.x - RM.x, 0.4, TB.z); for (const dx of [-0.62, 0.62]) for (const dz of [-0.32, 0.32]) box(G, 0.08, 0.38, 0.08, wood2, TB.x - RM.x + dx, 0.19, TB.z + dz);
  box(G, 1.2, 0.012, 0.5, cloth, TB.x - RM.x, 0.45, TB.z);
  for (let i = 0; i < 3; i++) loaf(TB.x - RM.x - 0.45 + i * 0.4, 0.5, TB.z + (i % 2 ? 0.12 : -0.1), 1.1);
  for (const [dx, dz] of [[-0.2, 0.2], [0.25, -0.2], [0.55, 0.18]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.07, 14), bowlM); b.position.set(TB.x - RM.x + dx, 0.49, TB.z + dz); G.add(b); }
  for (const [dx, dz, m] of [[-0.75, -0.75, cush2], [0.7, -0.7, cush], [1.0, 0.4, cush2]] as [number, number, THREE.Material][]) box(G, 0.6, 0.12, 0.6, m, TB.x - RM.x + dx, 0.06, TB.z + dz);
  // Jesus' cushion bench (0.6 m behind him so it never covers his legs) + a lamp stand beside it
  box(G, 1.5, 0.42, 0.55, wood2, J.x - RM.x, 0.21, J.z - 0.62); box(G, 1.4, 0.12, 0.5, cush, J.x - RM.x, 0.48, J.z - 0.62);
  for (const dx of [-0.55, 0.55]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), cush2); p.scale.set(1, 0.7, 0.6); p.position.set(J.x - RM.x + dx, 0.66, J.z - 0.8); G.add(p); }
  box(G, 0.7, 0.06, 0.7, cush2, MY.x - RM.x, 0.03, MY.z - 0.15);
  // steam above the oven
  const steam: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false})); s.layers.set(NOINK); G.add(s); steam.push(s); }
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return {G, steam, og};
}

// ---------------- NEW: little dogs (inked 2D puppy cards that face the camera; sit + beg with a wagging tail) ----------------
const DOGCOL = [['#c98a4a', '#f3e2c4', '#6a3e1e'], ['#f2ead8', '#ffffff', '#b07a4a'], ['#4a3a32', '#d8b890', '#2a1a12']];
class DogCard {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mesh: THREE.Mesh;
  constructor(public i: number) {
    this.canvas = document.createElement('canvas'); this.canvas.width = 320; this.canvas.height = 320;
    this.ctx = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(0.62, 0.62); geo.translate(0, 0.31, 0);
    this.mesh = new THREE.Mesh(geo, cardShade(new THREE.MeshLambertMaterial({map: this.tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})));
    this.mesh.layers.set(NOINK);
  }
  draw(t: number, beg: boolean, look: number, c: number) {
    const g = this.ctx, [fur, belly, ear] = DOGCOL[c % 3];
    g.clearRect(0, 0, 320, 320); g.save();
    if (look < 0) { g.translate(320, 0); g.scale(-1, 1); }
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK2; g.lineWidth = 9;
    const bob = Math.sin(t * 7 + c) * 3, wag = Math.sin(t * 16 + c * 2) * 0.6;
    const blob = (x: number, y: number, rx: number, ry: number, col: string, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = col; g.fill(); g.stroke(); };
    // tail
    g.save(); g.translate(beg ? 108 : 92, beg ? 250 : 205); g.rotate(-0.9 + wag); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-34, -30, -26, -66); g.lineWidth = 22; g.strokeStyle = INK2; g.stroke(); g.lineWidth = 12; g.strokeStyle = fur; g.stroke(); g.restore();
    // legs
    g.lineWidth = 9; g.strokeStyle = INK2;
    const leg = (x: number, y: number, h: number) => { g.beginPath(); g.roundRect(x - 12, y, 24, h, 10); g.fillStyle = fur; g.fill(); g.stroke(); };
    if (beg) { leg(120, 240, 54); leg(176, 250, 46); }
    else { leg(108, 215, 70); leg(140, 222, 64); leg(196, 215, 70); leg(222, 222, 64); }
    // body
    if (beg) { blob(150, 230 + bob * 0.3, 58, 64, fur, -0.25); blob(170, 236 + bob * 0.3, 30, 40, belly, -0.2); }
    else { blob(165, 200 + bob * 0.3, 82, 44, fur); blob(172, 214 + bob * 0.3, 52, 22, belly); }
    // head
    const hx = beg ? 186 : 236, hy = (beg ? 138 : 150) + bob;
    blob(hx - 30, hy - 18, 20, 38, ear, 0.5);
    blob(hx, hy, 54, 48, fur);
    blob(hx + 30, hy + 18, 30, 22, belly);
    blob(hx + 52, hy + 8, 11, 9, INK2);
    blob(hx + 4, hy - 8, 8, 10, INK2); g.beginPath(); g.arc(hx + 6, hy - 11, 3, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); g.moveTo(hx + 26, hy + 30); g.quadraticCurveTo(hx + 40, hy + 40, hx + 52, hy + 28); g.lineWidth = 6; g.stroke();
    if (beg) { g.beginPath(); g.ellipse(hx + 40, hy + 42, 9, 13, 0, 0, Math.PI); g.fillStyle = '#e8606a'; g.fill(); g.lineWidth = 5; g.stroke(); }
    blob(hx - 4, hy - 34, 18, 32, ear, -0.35);
    g.restore(); this.tex.needsUpdate = true;
  }
  face(cam: THREE.Camera) {
    const p = new THREE.Vector3(); cam.getWorldPosition(p);
    const wp = new THREE.Vector3(); this.mesh.getWorldPosition(wp);
    const parentQ = new THREE.Quaternion(); this.mesh.parent!.getWorldQuaternion(parentQ);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(p.x - wp.x, p.z - wp.z));
    this.mesh.quaternion.copy(parentQ.invert().multiply(q));
  }
}
// ---------------- NEW: the girl's bed (frame, mattress, striped blanket, pillow) in the home room (room-local) ----------------
function buildBed() {
  const G = new THREE.Group(); const x = BED.x - RH.x, z = BED.z, top = BED.top;
  const wood = wd('#8a5a34'), wood2 = wd('#5a3418');
  box(G, 2.3, 0.36, 1.05, wood, x, 0.18, z);
  for (const sx of [-1.12, 1.12]) box(G, 0.1, 0.62, 1.1, wood2, x + sx, 0.31, z);
  box(G, 2.15, 0.16, 0.95, wd('#f1e2c0'), x, top - 0.08, z);
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 128; const bg = bc.getContext('2d')!;
  bg.fillStyle = '#2f5ba0'; bg.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 8; i++) { bg.fillStyle = ['#f2b92b', '#c2453f', '#f3e3c3'][i % 3]; bg.fillRect(i * 32 + 8, 0, 10, 128); }
  const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
  box(G, 1.3, 0.06, 1.0, twoTone(new THREE.MeshLambertMaterial({map: btex})), x + 0.35, top + 0.01, z + 0.02);
  const pil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), wd('#e8d7b0')); pil.scale.set(1.0, 0.35, 1.3); pil.position.set(x - 0.82, top + 0.06, z); G.add(pil);
  box(G, 0.45, 0.45, 0.45, wood, x + 1.75, 0.225, z + 0.2);
  const lamp = makeLamp(glowTex(), 0.8); lamp.position.set(x + 1.75, 0.5, z + 0.2); G.add(lamp); LAMPS.push(lamp);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}

// ---------------- world ----------------
class World {
  root = new THREE.Group();
  street: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  steam: THREE.Sprite[] = []; og!: THREE.Sprite; halo!: THREE.Sprite; shelf: THREE.Object3D[] = []; skyWins: THREE.Mesh[] = [];
  dogs: DogCard[] = []; crumbs: THREE.Mesh[] = [];
  constructor() {
    const R = this.root;
    this.street = buildStreet(glowTex()); R.add(this.street);
    // the dining room: locations9 room in day light with the widow's vessels hidden, plus the feast table
    const room = buildRoom(glowTex()); room.position.set(RM.x, 0, RM.z); this.street.add(room);
    const ud = room.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (ud[k]) ud[k].visible = false;
    room.traverse((o) => { o.castShadow = false; });
    room.traverse((o) => { const m = o as THREE.Mesh; const mt = m.material as any; if (!m.isMesh) return;
      if (Math.abs(o.position.z + 3.25) < 0.02 && o.position.x > 0.5 && o.position.y > 2.3) this.shelf.push(o);
      if (mt.blending === THREE.AdditiveBlending && (m.geometry as any).type === 'PlaneGeometry') this.shelf.push(o);
      if (Math.abs(o.position.z + 4.6) < 0.02) this.skyWins.push(m); });
    for (const o of room.children) if (o.userData.flame && Math.abs(o.position.z + 3.25) < 0.02) this.shelf.push(o);
    const dn = buildDinner(glowTex()); room.add(dn.G); this.steam = dn.steam; this.og = dn.og;
    const lampB = makeLamp(glowTex(), 0.8); lampB.position.set(J.x - RM.x - 1.05, 0.55, J.z - 0.6); room.add(lampB); LAMPS.push(lampB);
    // the mother's house: a second locations9 room at x -150 (vessels hidden) with the girl's bed under the window
    const home = buildRoom(glowTex()); home.position.set(RH.x, 0, RH.z); this.street.add(home);
    const hd = home.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (hd[k]) hd[k].visible = false;
    home.traverse((o) => { o.castShadow = false; const m = o as THREE.Mesh; if (m.isMesh && Math.abs(o.position.z + 4.6) < 0.02) this.skyWins.push(m); });
    home.add(buildBed());
    for (let i = 0; i < 3; i++) { const d = new DogCard(i); this.street.add(d.mesh); this.dogs.push(d); }
    const crM = new THREE.MeshLambertMaterial({color: '#e0a050'});
    for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.028 + (i % 3) * 0.008, 0), crM); c.layers.set(NOINK); this.street.add(c); this.crumbs.push(c); }
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0xffd070, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.halo.layers.set(NOINK); this.street.add(this.halo);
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
    if (NIGHTS.includes(st.mood)) {
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(lk[0] + 0.4, 1.6, lk[2] + 0.8)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.55, 0.34, 0.12); TONE.uWarmR.value = 7;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = NIGHTS.includes(st.mood) ? 0.5 : 1;
    const nt = NIGHTS.includes(st.mood);
    this.steam.forEach((s, i) => { const ph = (t * 0.35 + i / 4) % 1; s.visible = !!st.steam; s.position.set(-3.2 + Math.sin(t + i) * 0.08, 0.6 + ph * 1.4, -1.85); const sz = 0.3 + ph * 0.5; s.scale.set(sz, sz, 1); (s.material as THREE.SpriteMaterial).opacity = 0.22 * Math.sin(ph * Math.PI); });
    (this.og.material as THREE.SpriteMaterial).opacity = 0.5 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 23);
    for (const sw of this.skyWins) (sw.material as THREE.MeshBasicMaterial).color.set(...(nt ? [0.1, 0.13, 0.42] : [1.3, 1.3, 1.3]) as V3);
    // ---- puppies ----
    this.dogs.forEach((d, i) => { const a = st.dogs?.[i]; d.mesh.visible = !!a; if (!a) return;
      d.mesh.position.set(a.x, a.y ?? 0, a.z); d.mesh.scale.setScalar(a.s ?? 1); d.draw(t, !!a.beg, a.look ?? 1, a.c ?? i); d.face(cam); });
    // ---- crumbs falling off the table edge ----
    this.crumbs.forEach((c, i) => { const cr = st.crumbs; c.visible = !!cr; if (!cr) return;
      const ph = (t * 0.85 + i / this.crumbs.length) % 1; const dx = ((i * 37) % 11) / 11 - 0.5;
      c.position.set(cr[0] + dx * 0.9, Math.max(0.03, cr[1] - 0.5 * 9.8 * (ph * 0.32) ** 2 * 4), cr[2] + ((i * 13) % 5) * 0.04);
      c.rotation.set(t * 3 + i, t * 2 + i, 0); });
    this.halo.visible = !!st.halo;
    if (st.halo) { this.halo.position.set(...st.halo.at); const s = st.halo.s * (1 + 0.04 * Math.sin(t * 5)); this.halo.scale.set(s, s, 1); (this.halo.material as THREE.SpriteMaterial).opacity = 0.75 * (st.halo.o ?? 1); }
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
      if (!a.lie && (a.y === undefined || Math.abs(a.y) < 0.01)) { blob.visible = true; blob.position.set(a.x, 0.02, a.z); }
      card.draw(a, t);
      card.face(cam);
      if (a.lie) card.mesh.rotateZ(Math.PI / 2);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3};
const NIGHTS = ['night', 'dream'];
const LOOKS: Record<string, Look> = {
  // inside the dream: violet dark room, gold light on everyone
  dream: {lit: [0.98, 0.78, 0.92], shd: [0.3, 0.22, 0.62], tint: [1.03, 0.97, 0.9], side: [0.95, 0.85, 1.0], zen: [0.05, 0.03, 0.2], hor: [0.2, 0.12, 0.4], fog: '#2a1c50', fogNear: 40, fogFar: 200, cloudAmt: 0, sunAmt: 0, sat: 1.15},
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
  const world = useMemo(() => new World(), []);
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
// "words spoken by Joseph in the whole Bible" card with a big 0
const QuoteCard: React.FC<{k: number; n: number}> = ({k, n}) => (
  <div style={{position: 'absolute', left: 130, top: 420, width: 820, height: 740, opacity: Math.min(1, k * 2.5), transform: 'scale(' + (0.7 + 0.3 * sstep(k)) + ') rotate(-2deg)'}}>
    <div style={{position: 'absolute', left: 25, top: 0, width: 770, height: 740, background: 'linear-gradient(180deg,#f6e7c4,#dfc693)', border: '9px solid #141014', borderRadius: 14, boxShadow: '0 16px 0 rgba(0,0,0,0.3)', textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700, color: '#2c1a17', overflow: 'hidden'}}>
      <div style={{marginTop: 44, fontSize: 62, lineHeight: 1.15}}>WORDS QUOTED<br />FROM JOSEPH</div>
      <div style={{margin: '18px auto 0', width: 560, height: 6, background: '#8a7050'}} />
      <div style={{fontSize: 360, lineHeight: 1.05, color: '#c0222a', transform: `scale(${n < 1 ? 0.5 + 0.5 * sstep(n) : 1})`, opacity: Math.min(1, n * 3)}}>0</div>
      <div style={{fontSize: 38, color: '#6a5038', marginTop: 6}}>IN THE WHOLE BIBLE</div>
    </div>
    {[0, 785].map((x) => <div key={x} style={{position: 'absolute', left: x, top: -20, width: 34, height: 780, background: '#b07a40', border: '7px solid #141014', borderRadius: 16}} />)}
  </div>
);
// a silent thought bubble: three dots
const Think: React.FC<{k: number; t: number}> = ({k, t}) => (
  <div style={{position: 'absolute', left: 560, top: 250, opacity: Math.min(1, k * 3), transform: `scale(${0.7 + 0.3 * sstep(k)})`, transformOrigin: '0% 100%'}}>
    <div style={{width: 380, height: 210, borderRadius: 110, background: '#fff', border: '10px solid #141014', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34}}>
      {[0, 1, 2].map((i) => <div key={i} style={{width: 46, height: 46, borderRadius: 30, background: '#2c1a17', transform: `translateY(${Math.sin(t * 6 - i * 0.9) * 12}px)`}} />)}
    </div>
    <div style={{position: 'absolute', left: 24, top: 224, width: 56, height: 56, borderRadius: 40, background: '#fff', border: '9px solid #141014'}} />
    <div style={{position: 'absolute', left: -26, top: 300, width: 32, height: 32, borderRadius: 30, background: '#fff', border: '8px solid #141014'}} />
  </div>
);
// travel map: Nazareth -> the hill country of Judah, dashed path drawn by k
const MapCard: React.FC<{k: number}> = ({k}) => {
  const p = sstep(Math.min(1, Math.max(0, (k - 0.15) / 0.75)));
  const P0 = [560, 690], P1 = [470, 470], P2 = [300, 300];
  const q = (u: number) => { const a = 1 - u; return [a * a * P0[0] + 2 * a * u * P1[0] + u * u * P2[0], a * a * P0[1] + 2 * a * u * P1[1] + u * u * P2[1]]; };
  const pts = Array.from({length: 41}, (_, i) => q((i / 40) * p)).map((v) => v.join(',')).join(' ');
  const [mx, my] = q(p);
  return (
    <div style={{position: 'absolute', left: 120, top: 400, width: 840, height: 820, opacity: Math.min(1, k * 4), transform: `scale(${0.75 + 0.25 * sstep(Math.min(1, k * 3))}) rotate(-2deg)`}}>
      <svg width={840} height={820} style={{position: 'absolute'}}>
        <rect x={10} y={10} width={820} height={800} rx={18} fill="#f3e2bc" stroke="#141014" strokeWidth={9} />
        <path d="M 640 40 C 600 200 690 380 610 560 C 560 680 640 760 620 800 L 820 800 L 820 40 Z" fill="#b9d8e8" opacity={0.0} />
        <path d="M 40 60 C 120 160 90 380 150 520 C 190 640 120 720 150 800 L 20 800 L 20 40 Z" fill="#a9cfe6" stroke="#6a8aa0" strokeWidth={4} />
        <text x={70} y={330} fontFamily="Poppins" fontWeight={700} fontSize={30} fill="#4a6a80" transform="rotate(-80 70 330)">THE SEA</text>
        {[[560, 560], [610, 610], [520, 640], [600, 690], [650, 560]].map(([x, y], i) => <path key={i} d={`M ${x - 40} ${y} L ${x} ${y - 46} L ${x + 40} ${y} Z`} fill="#c7a46a" stroke="#6a5030" strokeWidth={5} />)}
        <polyline points={pts} fill="none" stroke="#c0222a" strokeWidth={10} strokeDasharray="22 16" strokeLinecap="round" />
        <circle cx={P0[0]} cy={P0[1]} r={20} fill="#2f6fb0" stroke="#141014" strokeWidth={6} />
        <circle cx={P2[0]} cy={P2[1]} r={20} fill="#2f6fb0" stroke="#141014" strokeWidth={6} />
        <circle cx={mx} cy={my} r={16} fill="#ffd84a" stroke="#141014" strokeWidth={6} />
        <text x={470} y={760} fontFamily="Poppins" fontWeight={700} fontSize={50} fill="#2c1a17">GALILEE</text>
        <text x={340} y={310} fontFamily="Poppins" fontWeight={700} fontSize={48} fill="#2c1a17">TYRE</text><circle cx={260} cy={150} r={16} fill="#2f6fb0" stroke="#141014" strokeWidth={5} /><text x={290} y={162} fontFamily="Poppins" fontWeight={700} fontSize={48} fill="#2c1a17">SIDON</text>
        <text x={420} y={470} fontFamily="Poppins" fontWeight={700} fontSize={44} fill="#c0222a" transform="rotate(-8 420 470)">FOREIGN LAND</text>
      </svg>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const CrumbsEp: React.FC = () => {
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
        {s.mood === 'dream' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 42%, rgba(255,248,235,1) 18%, rgba(88,66,170,1) 88%)'}} /> : null}
        {s.mood === 'night' ? <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 45%, rgba(150,150,215,1) 0%, rgba(55,60,125,1) 75%)'}} /> : null}
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.map !== undefined ? <MapCard k={s.map} /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
