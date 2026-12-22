// Episode 65-visit (STB 5 PM): Joseph finds out Mary is with child (Matthew 1:18-25), ~52 s, Formula v3.
// Engine from Josiah.tsx minus the temple. Sets: locations9 street = Nazareth (DOORS HOUSE door at x 0 = Joseph's house);
// locations9 room at x +150 = Joseph's workshop (day), bedroom (night / dream) and the birth (manger).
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
import {buildStreet, buildRoom, box, LAMPS, makeLamp} from './locations9';
import timing from '../../public/episodes/65-visit/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/65-visit/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const VS_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = VS_FRAMES / 30;

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  mary: {body: '#3f7fd0', body2: '#f4ecd8', long: 1.5, hood: '#a9d4f5', hair: '#4a2a1a', lashes: true},
  eli: {body: '#7a4aa0', body2: '#f1e2c0', long: 1.4, hood: '#e0a43a', lashes: true, old: true, bump: true},
  eliN: {body: '#7a4aa0', body2: '#f1e2c0', long: 1.4, hood: '#e0a43a', lashes: true, old: true},
  zach: {body: '#f2ecdc', body2: '#c9a24a', long: 1.4, sash: '#2f6fa0', cap: '#f4f0e6', beard: '#e6e2da', mustache: '#e6e2da', old: true},
  angel: {body: '#fffaf0', body2: '#f6d271', long: 1.6, sash: '#f2c23a', hair: '#e8b84a', wings: true, scale: 1.05},
  john: {body: '#8a5a2e', long: 1.2, fur: '#a87a44', belt: '#3b2418', hair: '#2a1a12', beard: '#2a1a12'},
  v0: {body: '#c0566a', body2: '#f1e2c0', long: 1.4, hood: '#f0e2c0', lashes: true},
  v1: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.2, belt: '#5a4028', cap: '#d8703a', beard: '#e6e2da', old: true},
  v3: {body: '#d86a3a', body2: '#f1e2c0', long: 1.2, bandana: '#3f8f8a', mustache: '#2c1a17'},
  v4: {body: '#3f8f8a', body2: '#f1e2c0', long: 1.2, stripes: true, hair: '#2a1a12', beard: '#2a1a12'},
  v5: {body: '#b8443a', body2: '#f1e2c0', long: 1.3, cap: '#e0b13a', beard: '#3b2a20'},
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
  set?: 'shop' | 'bed' | 'manger' | 'home'; blanket?: boolean;
  halo?: {at: V3; s: number; o?: number};
  card?: number; cardN?: number; think?: number; map?: number;
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'street', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space); the room is at x +150 (right wall door at room x 4.4, z ~2.6)
const RM = {x: 150, z: 0};
type P2 = {x: number; z: number};
const R = (x: number, z: number): P2 => ({x: RM.x + x, z});
const EL = R(0.3, -0.7);          // Elisabeth in her house
const MY = R(1.75, -0.5);         // Mary once she has come in
const MDOOR = R(3.0, 1.6);        // just inside the door
const ZA = R(-1.55, -1.7);        // Zacharias, back left by the window
const MA = R(-0.85, -1.0);        // Mary in her own room (Nazareth)
const GA = R(0.6, -1.5);          // Gabriel, floating
const GY = 0.3;
const MH = {x: 8.2, z: 1.1};      // Mary's door on the Nazareth street
const ZH = {x: 0.1, z: 2.2};      // in front of Zacharias's house (street main door)
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const at = (k: string, p: P2, o: Partial<CastSt> = {}) => who(k, p.x, p.z, o);
const ANGEL = (t: number, p: P2, o: Partial<CastSt> = {}) => who('angel', p.x, p.z, {y: GY + Math.sin(t * 2) * 0.04, pose: 'welcome', face: 'tender', look: -0.4, ...o});
const GHALO = (p: P2, o = 1) => ({at: [p.x, GY + 1.35, p.z - 0.35] as V3, s: 4.0, o});
// cameras
const CLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.0)]], [b, [p.x + (o.dx ?? 0) * 0.7, o.y ?? 1.45, p.z + (o.d1 ?? 2.6)]]]) as V3,
  look: [p.x, o.ly ?? 1.22, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const MOVE = (t: number, a: number, b: number, p0: V3, p1: V3, look: V3, fov = 46, roll?: number) => ({pos: kf(t, [[a, p0], [b, p1]]) as V3, look, fov, roll});
const HOME = (o: Partial<State>) => base({loc: 'room', set: 'home', ...o});
const belly = (p: P2, k: number, s = 0.9) => ({at: [p.x, 0.95, p.z + 0.35] as V3, k, s});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A baby jumped for joy. (Elisabeth, hands on her belly, a burst of light)
const HOOK = (t: number, a: number, b: number): State => HOME({coc: 8,
  cam: MOVE(t, a, b, [EL.x + 0.35, 1.5, EL.z + 3.3], [EL.x + 0.2, 1.45, EL.z + 2.85], [EL.x, 1.2, EL.z], 42, -2),
  shake: shakeAt(t, a + 0.35, 2.5, 0.5),
  cast: {...at('eli', EL, {pose: 'belly', face: t - a > 0.35 ? 'laugh' : 'shock', look: 0.3})}, sparkle: belly(EL, 0.15 + (t - a) * 0.45, 1.0)});
sh(0, (t) => ({...HOOK(t, 0, W('0:Before')), ref: 'LUKE 1:44', pop: {sub: 'A BABY', text: 'JUMPED FOR JOY', k: 0.3 + t, color: '#ffd84a', y: 275}}));
// ===== 0b. Before he was even born.
sh(W('0:Before'), (t) => HOME({coc: 11, pop: popAt(t, W('0:born'), 'NOT BORN YET', '#ff6a5a'), sparkle: belly(EL, k01(t, W('0:Before'), W('1:You') + 0.3), 0.7),
  cam: CLOSE(t, W('0:Before'), W('1:You'), EL, {dx: -0.35, d0: 2.9, d1: 2.5, y: 1.35, ly: 1.15, roll: 3}),
  cast: {...at('eli', EL, {pose: 'belly', face: 'giggle', look: 0.2})}}));
// ===== 1. You see, an angel had just told a young girl (Mary's room in Nazareth, warm light)
const ANN = (o: Partial<State>) => HOME({mood: 'dusk', ...o});
sh(W('1:You'), (t) => ANN({coc: 4, rays: 1, halo: GHALO(GA, k01(t, W('1:You'), W('1:angel') + 0.3)), ref: 'LUKE 1:31', pop: popAt(t, W('1:angel'), 'AN ANGEL', '#ffd84a'),
  cam: MOVE(t, W('1:You'), W('1:Mary'), [RM.x - 0.1, 1.75, 4.0], [RM.x - 0.15, 1.65, 3.4], [RM.x - 0.12, 1.2, -1.2], 46, 2),
  cast: {...at('mary', MA, {pose: 'scared', face: 'shock', look: 0.5}), ...ANGEL(t, GA, {pose: 'welcome'})}}));
// ===== 1b. named Mary
sh(W('1:Mary'), (t) => ANN({coc: 10, pop: popAt(t, W('1:Mary'), 'MARY', '#ffffff'),
  cam: CLOSE(t, W('1:Mary'), W('1:God'), MA, {dx: 0.4, d0: 3.0, d1: 2.6, roll: -2}), cast: {...at('mary', MA, {pose: 'pray', face: 'shock', look: 0.5})}}));
// ===== 1c. God's son. (Gabriel, finger up, gold)
sh(W('1:God'), (t) => ANN({coc: 10, rays: 1.3, halo: GHALO(GA, 0.9), pop: popAt(t, W('1:God'), "GOD'S SON", '#ffd84a'),
  cam: CLOSE(t, W('1:God'), W('2:And'), GA, {dx: -0.4, d0: 4.0, d1: 3.5, y: 1.75, ly: 1.5, roll: 2}), cast: {...ANGEL(t, GA, {pose: 'pointUp'})}}));
// ===== 2. And he told her one more thing. (over Mary's shoulder)
sh(W('2:And'), (t) => ANN({coc: 6, rays: 1, halo: GHALO(GA, 0.8), pop: popAt(t, W('2:one'), 'ONE MORE THING', '#ffffff'),
  cam: MOVE(t, W('2:And'), W('2:old'), [RM.x - 1.3, 1.65, 3.2], [RM.x - 1.0, 1.6, 2.7], [RM.x + 0.2, 1.25, -1.3], 44, -2),
  cast: {...at('mary', MA, {pose: 'hands', face: 'tender', look: 0.6}), ...ANGEL(t, GA, {pose: 'bless'})}}));
// ===== 2b. Her old cousin Elisabeth, (her house, alone, faded)
sh(W('2:old'), (t) => HOME({coc: 9, gray: 0.5, pop: popAt(t, W('2:Elisabeth'), 'ELISABETH', '#ffffff'),
  cam: CLOSE(t, W('2:old'), W('2:who'), EL, {dx: 0.3, d0: 3.1, d1: 2.7, roll: 2}), cast: {...at('eliN', EL, {pose: 'hands', face: 'tender', look: -0.2})}}));
// ===== 2c. who could never have kids, (the old couple alone in a quiet house)
sh(W('2:who'), (t) => HOME({coc: 4, gray: 0.6, pop: popAt(t, W('2:never'), 'NO KIDS', '#ff6a5a'), ref: 'LUKE 1:7',
  cam: MOVE(t, W('2:who'), W('2:six'), [RM.x - 0.4, 1.8, 4.6], [RM.x - 0.5, 1.7, 4.0], [RM.x - 0.6, 1.15, -1.2], 46),
  cast: {...at('eliN', EL, {pose: 'cross', face: 'hurt', look: -0.4}), ...at('zach', ZA, {pose: 'hands', face: 'sad', look: 0.4})}}));
// ===== 2d. was six months pregnant. (color back, she laughs)
sh(W('2:six'), (t) => HOME({coc: 10, ref: 'LUKE 1:36', pop: popAt(t, W('2:six'), '6 MONTHS', '#ffd84a'), sparkle: belly(EL, k01(t, W('2:six'), W('3:So')), 0.8),
  cam: CLOSE(t, W('2:six'), W('3:So'), EL, {dx: -0.3, d0: 3.1, d1: 2.6, y: 1.4, ly: 1.15, roll: -3}),
  cast: {...at('eli', EL, {pose: 'belly', face: 'laugh', look: 0.2})}}));
// ===== 3. So Mary hurried (out of her door in Nazareth, running)
sh(W('3:So'), (t) => { const k = k01(t, W('3:So'), W('3:hill')); const x = lerp(MH.x - 0.3, MH.x - 3.2, k);
  return base({coc: 3, ref: 'LUKE 1:39', pop: popAt(t, W('3:hurried'), 'HURRIED', '#ffd84a'),
    cam: {pos: [x - 0.6, 1.6, 6.6], look: [x - 0.4, 1.2, 1.8], fov: 44, roll: -2},
    cast: {...who('mary', x, 1.8, {motion: 'run', face: 'determined', look: -0.6})}}); });
// ===== 3b. to the hill country, (the map)
sh(W('3:hill'), (t) => base({coc: 3, map: k01(t, W('3:hill') - 0.1, W("3:Elisabeth")),
  cam: MOVE(t, W('3:hill'), W("3:Elisabeth"), [3.5, 8.8, 15.5], [2.6, 7.4, 13.5], [0, 1.8, -1], 50),
  cast: {...who('mary', lerp(4.5, 1.0, k01(t, W('3:hill'), W('3:Elisabeth'))), 3.2, {motion: 'walk', look: -0.6})}}));
// ===== 3c. to Elisabeth's house. (arriving at Zacharias's door)
sh(W("3:Elisabeth"), (t) => { const k = k01(t, W('3:Elisabeth') - 0.2, W('4:She')); const x = lerp(ZH.x + 2.4, ZH.x + 0.5, k);
  return base({coc: 2, pop: popAt(t, W('3:house'), 'HER HOUSE', '#ffffff'),
    cam: MOVE(t, W('3:Elisabeth'), W('4:She'), [1.6, 1.9, 9.2], [1.2, 1.8, 8.2], [0.6, 1.5, 0], 50, 2),
    cast: {...who('mary', x, ZH.z, {motion: k < 1 ? 'walk' : undefined, pose: 'wave', face: 'grin', look: -0.4})}}); });
// ===== 4. She walked in and said hello. (inside: Mary comes in from the door)
sh(W('4:She'), (t) => { const k = sstep(k01(t, W('4:She'), W('4:hello') + 0.1)); const p = {x: lerp(MDOOR.x, MY.x, k), z: lerp(MDOOR.z, MY.z, k)};
  return HOME({coc: 3, ref: 'LUKE 1:40', pop: popAt(t, W('4:hello'), 'HELLO', '#ffffff'),
    cam: MOVE(t, W('4:She'), W('4:That'), [RM.x + 1.9, 1.75, 6.4], [RM.x + 1.7, 1.7, 5.8], [RM.x + 1.55, 1.15, 0.3], 50),
    cast: {...at('mary', p, {pose: k > 0.8 ? 'wave' : 'stand', motion: k < 0.95 ? 'walk' : undefined, face: 'grin', look: -0.6}), ...at('eli', EL, {pose: 'hands', face: 'neutral', look: t > W('4:hello') ? 0.6 : -0.3})}}); });
// ===== 4b. That's it. Just hello. (Mary close)
sh(W('4:That'), (t) => HOME({coc: 11, pop: popAt(t, W('4:Just'), 'JUST HELLO', '#ffffff'),
  cam: CLOSE(t, W('4:That'), W('5:And'), MY, {dx: 0.3, d0: 2.9, d1: 2.6, roll: 2}), cast: {...at('mary', MY, {pose: 'wave', face: 'grin', look: -0.6})}}));
// ===== 5. And the second Elisabeth heard her voice, (Elisabeth close)
sh(W('5:And'), (t) => HOME({coc: 11,
  cam: CLOSE(t, W('5:And'), W('5:baby'), EL, {dx: -0.3, d0: 2.9, d1: 2.55, roll: -2}),
  cast: {...at('eli', EL, {pose: 'hands', face: t > W('5:heard') ? 'shock' : 'neutral', look: 0.5})}}));
// ===== 5b. the baby inside her jumped. (burst of light, shake)
const JUMP = (t: number, a: number, b: number) => HOME({coc: 10, pop: popAt(t, W('5:jumped'), 'JUMPED!', '#ffd84a'), shake: shakeAt(t, W('5:jumped'), 2.5, 0.7),
  sparkle: belly(EL, k01(t, W('5:jumped') - 0.15, W('6:But') + 0.4), 1.1),
  cam: CLOSE(t, a, b, EL, {dx: 0.35, d0: 3.0, d1: 2.6, y: 1.35, ly: 1.12, roll: 3}),
  cast: {...at('eli', EL, {pose: 'belly', face: t > W('5:jumped') ? 'laugh' : 'shock', look: 0.3})}});
sh(W('5:baby'), (t) => JUMP(t, W('5:baby'), W('6:But')));
// ===== 6. But here's the weird part. (freeze, gray, ?)
sh(W('6:But'), (t) => ({...JUMP(W('6:But') - 0.05, W('5:baby'), W('6:But')), freeze: W('6:But') - 0.05, gray: 1, pop: undefined, sparkle: undefined, shake: 0, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. Mary hadn't said a word about her baby.
sh(W('6:Mary'), (t) => HOME({coc: 11, pop: popAt(t, W('6:word'), 'NOT A WORD', '#ff6a5a'),
  cam: CLOSE(t, W('6:Mary'), W('6:And'), MY, {dx: -0.35, d0: 3.0, d1: 2.6, roll: -3}), cast: {...at('mary', MY, {pose: 'hush', face: 'giggle', look: -0.5})}}));
// ===== 6c. And Elisabeth already knew. (gold light on her)
sh(W('6:And'), (t) => HOME({coc: 10, rays: k01(t, W('6:And'), W('6:knew')) * 1.2, halo: {at: [EL.x, 1.55, EL.z - 0.45], s: 3.2, o: k01(t, W('6:And'), W('6:knew'))}, ref: 'LUKE 1:41',
  pop: popAt(t, W('6:knew'), 'SHE KNEW', '#ffd84a'), sparkle: {at: [EL.x, 1.6, EL.z + 0.2], k: k01(t, W('6:Elisabeth'), W('7:Blessed') + 0.2), s: 1.0},
  cam: CLOSE(t, W('6:And'), W('7:Blessed'), EL, {dx: 0.3, d0: 3.0, d1: 2.6, roll: 2}), cast: {...at('eli', EL, {pose: 'hands', face: t > W('6:knew') ? 'laugh' : 'shock', look: 0.5})}}));
// ===== 7. [eli] Blessed art thou among women, (she cries out, arms up)
sh(W('7:Blessed'), (t) => HOME({coc: 5, rays: 1, ref: 'LUKE 1:42', pop: popAt(t, W('7:Blessed') + 0.15, 'BLESSED', '#ffd84a', W('7:and')),
  cam: MOVE(t, W('7:Blessed'), W('7:and'), [RM.x + 1.0, 1.65, 4.3], [RM.x + 1.0, 1.6, 3.8], [RM.x + 1.02, 1.2, -0.6], 44, 2),
  cast: {...at('eli', EL, {pose: 'armsUp', face: 'laugh', look: 0.6, talk: talk(t)}), ...at('mary', MY, {pose: 'hands', face: 'giggle', look: -0.6})}}));
// ===== 7b. and blessed is the fruit of thy womb. (Mary close, a soft glow on her)
sh(W('7:and'), (t) => HOME({coc: 11, rays: 0.8, sparkle: belly(MY, k01(t, W('7:fruit') - 0.2, W('8:Whence') + 0.3), 0.6),
  cam: CLOSE(t, W('7:and'), W('8:Whence'), MY, {dx: 0.3, d0: 3.0, d1: 2.6, roll: 2}), cast: {...at('mary', MY, {pose: 'belly', face: 'tender', look: -0.5})}}));
// ===== 8. Whence is this to me, (two-shot, Elisabeth reaching to Mary)
sh(W('8:Whence'), (t) => HOME({coc: 4, rays: 0.8, ref: 'LUKE 1:43',
  cam: MOVE(t, W('8:Whence'), W('8:mother'), [RM.x + 0.8, 1.6, 4.4], [RM.x + 0.9, 1.55, 4.0], [RM.x + 0.98, 1.15, -0.6], 44, -2),
  cast: {...at('eli', EL, {pose: 'reach', face: 'tender', look: 0.6, talk: talk(t)}), ...at('mary', MY, {pose: 'hands', face: 'tender', look: -0.6})}}));
// ===== 8b. the mother of my Lord (Elisabeth close, bowing in prayer)
sh(W('8:mother'), (t) => HOME({coc: 10, rays: 1, halo: {at: [EL.x, 1.5, EL.z - 0.45], s: 2.8, o: 0.6}, pop: popAt(t, W('8:Lord'), 'MY LORD', '#ffd84a'),
  cam: CLOSE(t, W('8:mother'), W('9:Her'), EL, {dx: -0.3, d0: 2.9, d1: 2.6, roll: -2}), cast: {...at('eli', EL, {pose: 'pray', face: 'tender', look: 0.5, talk: talk(t)})}}));
// ===== 9. Her husband the priest still couldn't talk. (Zacharias, lips shut)
sh(W('9:Her'), (t) => HOME({coc: 10, ref: 'LUKE 1:20', pop: popAt(t, W('9:talk'), "CAN'T TALK", '#ff6a5a'),
  cam: CLOSE(t, W('9:Her'), W('9:lost'), ZA, {dx: 0.35, d0: 3.0, d1: 2.6, roll: 2}), cast: {...at('zach', ZA, {pose: 'hush', face: 'grin', look: 0.5})}}));
// ===== 9b. He'd lost his voice for doubting an angel. (faded memory: Gabriel and Zacharias)
const ZG = R(-0.4, -1.6);
sh(W('9:lost'), (t) => HOME({mood: 'dusk', coc: 4, gray: 0.6, halo: GHALO(GA, 0.8), pop: popAt(t, W('9:doubting'), 'DOUBTED', '#ff6a5a'),
  cam: MOVE(t, W('9:lost'), W('10:Mary'), [RM.x + 0.1, 1.75, 4.0], [RM.x + 0.1, 1.7, 3.5], [RM.x + 0.1, 1.25, -1.4], 46),
  cast: {...at('zach', ZG, {pose: 'shrug', face: 'worried', look: 0.5}), ...ANGEL(t, GA, {pose: 'point', face: 'neutral'})}}));
// ===== 10. Mary stayed about three months. (the three of them, evening light)
sh(W('10:Mary'), (t) => HOME({mood: 'dusk', coc: 3, ref: 'LUKE 1:56', pop: popAt(t, W('10:three'), '3 MONTHS', '#ffd84a'),
  cam: MOVE(t, W('10:Mary'), W('10:And'), [RM.x + 0.15, 1.9, 6.8], [RM.x + 0.1, 1.8, 6.2], [RM.x + 0.1, 1.15, -0.9], 52),
  cast: {...at('eli', EL, {pose: 'belly', face: 'laugh', look: 0.6}), ...at('mary', MY, {pose: 'hands', face: 'laugh', look: -0.6}), ...at('zach', ZA, {pose: 'hush', face: 'grin', look: 0.6})}}));
// ===== 10b. And that jumping baby (born: Elisabeth holds him)
sh(W('10:And'), (t) => HOME({coc: 10, rays: 0.6, pop: popAt(t, W('10:jumping'), 'THAT BABY', '#ffffff', W('10:grew')),
  cam: CLOSE(t, W('10:And'), W('10:grew'), EL, {dx: 0.3, d0: 3.0, d1: 2.6, roll: 2}), cast: {...at('eliN', EL, {pose: 'cradle', item: 'baby', face: 'giggle', look: 0.2})}}));
// ===== 10c. grew up to be John the Baptist. (grown up, preaching in the street)
sh(W('10:grew'), (t) => base({coc: 4, ref: 'MATTHEW 3:1', pop: popAt(t, W('10:John'), 'JOHN THE BAPTIST', '#ffd84a'),
  cam: MOVE(t, W('10:grew'), W('11:A'), [0.4, 1.7, 8.0], [0.3, 1.6, 7.0], [0.1, 1.25, 2.0], 46, -2),
  cast: {...who('john', 0.1, 2.6, {pose: 'pointUp', face: 'determined', talk: 0.5 + 0.5 * Math.sin(t * 14), item: 'staff'}),
    ...who('v0', -1.2, 1.4, {pose: 'pray', face: 'tender', look: 0.4}), ...who('v1', -0.4, 1.0, {pose: 'hands', face: 'shock', look: 0.2}), ...who('v4', 1.2, 1.2, {pose: 'cross', face: 'neutral', look: -0.3}), ...who('v5', 1.9, 1.6, {pose: 'cheer', face: 'grin', look: -0.4})}}));
// ===== 11. A baby jumped for joy before he was even born. (the hook framing again)
sh(W('11:A'), (t) => ({...HOOK(t, W('11:A'), W('11:Because')), pop: popAt(t, W('11:joy'), 'JUMPED FOR JOY', '#ffd84a')}));
// ===== 11b. Because Jesus had just walked in. (Mary in the doorway, light around her)
sh(W('11:Because'), (t) => { const k = sstep(k01(t, W('11:Because'), W('11:And'))); const p = {x: lerp(MDOOR.x, MDOOR.x - 0.9, k), z: lerp(MDOOR.z, MDOOR.z - 0.9, k)};
  return HOME({coc: 6, rays: 1.2, ref: 'LUKE 1:43', pop: popAt(t, W('11:Jesus'), 'JESUS', '#ffd84a'), sparkle: belly(p, k01(t, W('11:Jesus') - 0.2, W('11:And') + 0.3), 0.7),
    cam: MOVE(t, W('11:Because'), W('11:And'), [p.x - 1.2, 1.6, 6.3], [p.x - 1.0, 1.55, 5.6], [p.x - 0.3, 1.2, p.z], 44, -2),
    cast: {...at('mary', p, {pose: 'belly', motion: 'walk', face: 'tender', look: -0.5})}}); });
// ===== 11c. And he wasn't born yet either. (both women, two babies, gold light; slow pull back)
sh(W('11:And'), (t) => { const k = sstep(k01(t, W('11:And'), END));
  return HOME({coc: lerp(6, 3, k), rays: 0.8 + 0.8 * k, halo: {at: [RM.x + 1.0, 1.4, -1.2], s: 4.2, o: 0.6}, pop: popAt(t, W('11:born#2'), 'NOT BORN YET', '#ffd84a'),
    sparkle: belly(MY, k01(t, W('11:And'), END + 0.4), 0.7),
    cam: {pos: lerp3([RM.x + 1.0, 1.6, 4.4], [RM.x + 1.05, 1.8, 5.6], k), look: [RM.x + 1.02, 1.15, -0.6], fov: 48},
    cast: {...at('eli', EL, {pose: 'belly', face: 'laugh', look: 0.6}), ...at('mary', MY, {pose: 'belly', face: 'giggle', look: -0.6})}}); });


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
// ---------------- NEW props (room-local) ----------------
const wd = (c: string) => twoTone(new THREE.MeshLambertMaterial({color: c}));
function grainTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#c08a4e'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#8a5a2e'; g.lineWidth = 4;
  for (let y = 12; y < 128; y += 22) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y - 10, 340, y + 12, 512, y); g.stroke(); }
  g.beginPath(); g.ellipse(180, 60, 26, 10, 0, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the carpenter's bench: Joseph works behind it (z -1.95), front edge z -1.0
function buildShop() {
  const G = new THREE.Group(); const w = twoTone(new THREE.MeshLambertMaterial({map: grainTex()})), d = wd('#7a4a26'), st = wd('#aab2be'), sh2 = wd('#f0cf96');
  box(G, 2.3, 0.1, 0.62, w, 0, 0.62, -1.3); for (const x of [-1.0, 1.0]) for (const z of [-1.5, -1.1]) box(G, 0.1, 0.6, 0.1, d, x, 0.3, z);
  box(G, 2.0, 0.08, 0.1, d, 0, 0.25, -1.1);
  box(G, 1.2, 0.06, 0.2, w, -0.15, 0.7, -1.25, 0.08);
  // saw
  box(G, 0.5, 0.012, 0.12, st, 0.75, 0.68, -1.2, 0.3); box(G, 0.14, 0.05, 0.12, d, 1.02, 0.69, -1.28, 0.3);
  // shavings
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 10, 4.4), sh2); s.position.set(-1.1 + (i * 0.37) % 2.3, i % 3 ? 0.03 : 0.7, -1.05 + (i % 4) * 0.2); s.rotation.set(1.3, i, i * 2); G.add(s); }
  // timber leaning on the wall + a half-made door + stool
  for (let i = 0; i < 6; i++) { const b = box(G, 0.16, 2.6, 0.08, i % 2 ? w : d, -1.5 + i * 0.22, 1.28, -3.2 + (i % 2) * 0.06); b.rotation.x = -0.12; }
  const dr = box(G, 1.0, 2.0, 0.1, w, 2.3, 1.0, -3.1); dr.rotation.x = -0.1; for (const y of [0.5, 1.5]) box(G, 1.0, 0.14, 0.08, d, 2.3, y, -3.0 - (y - 1) * 0.1);
  for (let i = 0; i < 4; i++) box(G, 1.5, 0.12, 0.16, i % 2 ? w : d, -2.4, 0.07 + Math.floor(i / 2) * 0.13, -1.9 + (i % 2) * 0.2, 0.1);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}
const BED = {x: -0.55, z: -1.9};     // mattress centre; a lying character's feet go at x +0.25, head at about x -1.35
function buildBed() {
  const G = new THREE.Group(); const d = wd('#6b4226'), m = wd('#e9d8b2'), p = wd('#f7efdc');
  box(G, 2.5, 0.16, 1.05, d, BED.x, 0.12, BED.z); box(G, 2.4, 0.14, 0.95, m, BED.x, 0.26, BED.z);
  const pl = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), p); pl.scale.set(1.0, 0.42, 1.2); pl.position.set(-1.3, 0.38, BED.z - 0.12); G.add(pl);
  box(G, 0.45, 0.42, 0.45, d, -1.98, 0.22, -2.35);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#b8443a'; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 64) { g.fillStyle = '#f0c25a'; g.fillRect(x, 0, 14, 256); g.fillStyle = '#2f6fa0'; g.fillRect(x + 24, 0, 20, 256); }
  const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
  const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({map: bt})));
  bl.scale.set(0.66, 0.52, 0.5); bl.position.set(-0.1, 0.32, BED.z + 0.08); G.add(bl);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return {G, blanket: bl};
}
const MG = {x: 0, z: -1.4};
function buildManger() {
  const G = new THREE.Group(); G.position.set(0, 0, -0.15); G.scale.set(0.85, 0.8, 0.9); const w = twoTone(new THREE.MeshLambertMaterial({map: grainTex()})), d = wd('#7a4a26'), hay = wd('#e8c45a'), hay2 = wd('#d0a23e');
  const L = box(G, 1.1, 0.36, 0.07, w, MG.x, 0.5, MG.z + 0.26); L.rotation.x = 0.35; const R2 = box(G, 1.1, 0.36, 0.07, w, MG.x, 0.5, MG.z - 0.26); R2.rotation.x = -0.35;
  for (const x of [-0.52, 0.52]) { for (const s of [-1, 1]) { const l = box(G, 0.08, 0.95, 0.08, d, MG.x + x, 0.4, MG.z); l.rotation.x = s * 0.6; } box(G, 0.06, 0.3, 0.5, w, MG.x + x, 0.5, MG.z); }
  for (let i = 0; i < 46; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 4), i % 2 ? hay : hay2); h.position.set(MG.x - 0.45 + ((i * 0.31) % 0.9), 0.62 + (i % 4) * 0.02, MG.z - 0.2 + ((i * 0.17) % 0.4)); h.rotation.set(1.3 + (i % 5) * 0.12, i, 1.2 + (i % 3) * 0.3); G.add(h); }
  for (let i = 0; i < 70; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 4), i % 2 ? hay : hay2); h.position.set(-2.4 + ((i * 0.73) % 4.8), 0.03, -2.4 + ((i * 0.41) % 2.6)); h.rotation.set(Math.PI / 2, 0, i * 1.7); G.add(h); }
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
  shopG!: THREE.Group; bedG!: THREE.Group; blanketG!: THREE.Object3D; mangerG!: THREE.Group; halo!: THREE.Sprite; shelf: THREE.Object3D[] = []; skyWin?: THREE.Mesh;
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
      if (Math.abs(o.position.z + 4.6) < 0.02) this.skyWin = m; });
    for (const o of room.children) if (o.userData.flame && Math.abs(o.position.z + 3.25) < 0.02) this.shelf.push(o);
    this.shopG = buildShop(); room.add(this.shopG);
    const bd = buildBed(); room.add(bd.G); this.bedG = bd.G; this.blanketG = bd.blanket;
    const lampB = makeLamp(glowTex(), 0.8); lampB.position.set(-1.95, 0.55, -2.35); bd.G.add(lampB); LAMPS.push(lampB);
    this.mangerG = buildManger(); room.add(this.mangerG);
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
      TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(RM.x - 0.6, 1.6, RM.z - 1.2)).applyMatrix4(cam.matrixWorldInverse));
      TONE.uWarmCol.value.set(0.55, 0.34, 0.12); TONE.uWarmR.value = 7;
    } else { TONE.uWarmPos.value.copy(G.localToWorld(new THREE.Vector3(0, 2.0, 1.0)).applyMatrix4(cam.matrixWorldInverse)); TONE.uWarmCol.value.set(0, 0, 0); TONE.uWarmR.value = 6; }
    this.sun.intensity = NIGHTS.includes(st.mood) ? 0.5 : 1;
    this.shopG.visible = st.set === 'shop'; this.bedG.visible = st.set === 'bed'; this.blanketG.visible = !!st.blanket; this.mangerG.visible = st.set === 'manger';
    const nt = NIGHTS.includes(st.mood); this.shelf.forEach((o) => { o.visible = st.set === 'shop' || st.set === 'home'; });
    if (this.skyWin) (this.skyWin.material as THREE.MeshBasicMaterial).color.set(...(nt ? [0.1, 0.13, 0.42] : [1.3, 1.3, 1.3]) as V3);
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
  const P0 = [520, 250], P1 = [420, 470], P2 = [470, 690];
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
        <text x={560} y={240} fontFamily="Poppins" fontWeight={700} fontSize={50} fill="#2c1a17">NAZARETH</text>
        <text x={250} y={770} fontFamily="Poppins" fontWeight={700} fontSize={44} fill="#2c1a17">HILL COUNTRY</text>
        <text x={330} y={110} fontFamily="Poppins" fontWeight={700} fontSize={40} fill="#6a5038">WITH HASTE</text>
      </svg>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const VisitEp: React.FC = () => {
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
      {s.map !== undefined ? <MapCard k={s.map} /> : null}
      {s.card !== undefined ? <QuoteCard k={s.card} n={s.cardN ?? 0} /> : null}
      {s.think !== undefined ? <Think k={s.think} t={t} /> : null}
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} y={s.pop.y} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
