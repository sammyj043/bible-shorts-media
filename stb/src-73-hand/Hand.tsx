// Episode 73-hand (STB 5 PM): the man with the withered hand healed on the sabbath (Mark 3:1-6, Luke 6:6-11, Matt 12:9-14), ~49.6 s, Formula v3.
// Crumbs.tsx engine (Martha/Visit). locations9 street = the town (main house door = the synagogue door); locations9 room at x +150 = the synagogue;
// second locations9 room at x -150 = where the Pharisees meet Herod's men.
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
import timing from '../../public/episodes/73-hand/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/73-hand/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const HA_FRAMES = Math.ceil((TM.duration + 0.3) * 30);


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
const END = HA_FRAMES / 30;


// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  jesus: {body: '#f2ede0', body2: '#e8dcc0', long: 1.5, belt: '#8a5a32', sash: '#b8322a', hair: '#4a2e1a', beard: '#4a2e1a', mustache: '#4a2e1a'} as Costume,
  man: {body: '#9a7448', body2: '#efe0c0', long: 1.35, belt: '#5a3a20', hair: '#3a2416', beard: '#3a2416'},
  ph1: {body: '#2f4f8a', body2: '#e8dcc0', stripes: true, long: 1.55, sash: '#1a2a5a', wrap: '#f4efe2', beard: '#8a8278', mustache: '#8a8278', old: true},
  ph2: {body: '#5a2e6a', body2: '#efe2c8', long: 1.55, belt: '#c9a24a', wrap: '#e8d8b0', beard: '#2a1a12', mustache: '#2a1a12'},
  ph3: {body: '#2a6a5a', body2: '#f1e2c0', stripes: true, long: 1.55, sash: '#c9a24a', wrap: '#f4efe2', beard: '#5a4a40', mustache: '#5a4a40'},
  her1: {body: '#8a1f3a', body2: '#f6e2b8', long: 1.5, sash: '#e0b23a', cap: '#2a1a40', goatee: '#2a1a12', mustache: '#2a1a12'},
  her2: {body: '#2f3a7a', body2: '#f1e2c0', long: 1.5, belt: '#e0b23a', cap: '#8a1f3a', hair: '#2a1a12', beard: '#2a1a12'},
  c1: {body: '#c2453f', body2: '#f4ecd8', long: 1.4, hair: '#4a2a1a', beard: '#4a2a1a'},
  c2: {body: '#3f8f8a', body2: '#f4ecd8', long: 1.4, hood: '#d8a23a', hair: '#2a1a12', lashes: true},
  c3: {body: '#b8622a', body2: '#f6e2b8', stripes: true, long: 1.4, hair: '#3b2a20', beard: '#8a8278', old: true},
  c4: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.4, wrap: '#e8dcc0', hair: '#2a1a12', beard: '#2a1a12'},
  d1: {body: '#2f5a9a', body2: '#e8dcc0', long: 1.45, belt: '#c9a24a', hair: '#5a5048', beard: '#8a8278', mustache: '#8a8278'},
  d2: {body: '#b8622a', body2: '#f6e2b8', stripes: true, long: 1.45, belt: '#2a1a12', hair: '#3b2a20'},
  d3: {body: '#5f7f3a', body2: '#f1e2c0', long: 1.3, belt: '#5a4028', hair: '#2a1a12', beard: '#2a1a12'},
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
  halo?: {at: V3; s: number; o?: number};
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'street', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);

// --- placements (street-group local space). Synagogue = locations9 room at x +150; the plotting room = second room at x -150
const RM = {x: 150, z: 0};
const RH = {x: -150, z: 0};
type P2 = {x: number; z: number};
const R = (x: number, z: number): P2 => ({x: RM.x + x, z});
const H = (x: number, z: number): P2 => ({x: RH.x + x, z});
const Q = (x: number, z: number): P2 => ({x, z});
const who = (k: string, x: number, z: number, o: Partial<CastSt> = {}): Record<string, CastSt> => ({[k]: {x, z, pose: 'stand', face: 'neutral', seed: CAST_KEYS.indexOf(k) * 1.7 + 1, look: 0, ...o}});
const at = (k: string, p: P2, o: Partial<CastSt> = {}) => who(k, p.x, p.z, o);
// synagogue spots: Jesus and the man in the midst, the Pharisees on the front bench at the left, the man's bench at the right, congregation at the back
const JS = R(-0.25, 1.55), MID = R(0.6, 1.35), MSEAT = R(2.55, 0.3), BEMA = R(0.55, -1.55), JT = R(0.55, -0.95);
const PH: P2[] = [R(-1.95, 0.3), R(-1.3, 0.3), R(-2.6, 0.3)];
const SIT = {pose: 'sit', y: 0.02};
const JES = (o: Partial<CastSt> = {}) => at('jesus', JS, {face: 'calm', look: 0.4, ...o});
const MAN = (o: Partial<CastSt> = {}) => at('man', MID, {face: 'worried', look: -0.5, item: 'withered', ...o});
const MANSIT = (o: Partial<CastSt> = {}) => at('man', MSEAT, {...SIT, face: 'sad', look: -0.4, item: 'withered', ...o});
const PHAR = (o: Partial<CastSt> = {}, sit = true) => ({...at('ph1', PH[0], {...(sit ? SIT : {}), face: 'smug', look: 0.6, ...o}), ...at('ph2', PH[1], {...(sit ? SIT : {}), face: 'smug', look: 0.6, ...o}), ...at('ph3', PH[2], {...(sit ? SIT : {}), face: 'angry', look: 0.6, ...o})});
const CONG = (o: Partial<CastSt> = {}) => ({...who('c1', RM.x - 3.2, -2.45, {...SIT, look: 0.4, ...o}), ...who('c2', RM.x - 2.1, -2.45, {...SIT, look: 0.4, ...o}), ...who('c3', RM.x - 0.95, -2.45, {...SIT, look: 0.5, ...o}), ...who('c4', RM.x + 3.45, 0.3, {...SIT, look: -0.5, ...o})});
// the plotting room: two Pharisees + two of Herod's men in a huddle around a lamp table
const PL = (o: {f?: Face2} = {}) => ({...who('ph1', RH.x + 0.45, 0.75, {face: o.f ?? 'angry', look: 0.6, pose: 'point'}), ...who('ph2', RH.x + 1.05, 0.3, {face: o.f ?? 'smug', look: 0.5, pose: 'think'}),
  ...who('her1', RH.x + 1.95, 0.45, {face: o.f ?? 'smug', look: -0.5, pose: 'cross'}), ...who('her2', RH.x + 2.6, 0.85, {face: o.f ?? 'angry', look: -0.6, pose: 'fists'})});
// cameras
const CLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; d0?: number; d1?: number; y?: number; ly?: number; roll?: number; fov?: number; lx?: number} = {}) => ({
  pos: kf(t, [[a, [p.x + (o.dx ?? 0), o.y ?? 1.45, p.z + (o.d0 ?? 3.0)]], [b, [p.x + (o.dx ?? 0) * 0.7, o.y ?? 1.45, p.z + (o.d1 ?? 2.6)]]]) as V3,
  look: [p.x + (o.lx ?? 0), o.ly ?? 1.22, p.z] as V3, fov: o.fov ?? 40, roll: o.roll});
const SCLOSE = (t: number, a: number, b: number, p: P2, o: {dx?: number; roll?: number} = {}) => CLOSE(t, a, b, p, {y: 1.2, ly: 1.02, d0: 2.7, d1: 2.35, dx: o.dx ?? 0.3, roll: o.roll});
const JCLOSE = (t: number, a: number, b: number, o: {dx?: number; roll?: number} = {}) => CLOSE(t, a, b, JS, {d0: 2.9, d1: 2.5, ly: 1.27, dx: o.dx ?? -0.3, roll: o.roll});
const MCLOSE = (t: number, a: number, b: number, o: {dx?: number; roll?: number} = {}) => CLOSE(t, a, b, MID, {d0: 2.9, d1: 2.5, ly: 1.25, dx: o.dx ?? 0.3, roll: o.roll});
const MOVE = (t: number, a: number, b: number, p0: V3, p1: V3, look: V3, fov = 46, roll?: number) => ({pos: kf(t, [[a, p0], [b, p1]]) as V3, look, fov, roll});
// Jesus + the man in the midst
const PAIR = (t: number, a: number, b: number, z0 = 5.3, z1 = 4.8, roll = 0) => MOVE(t, a, b, [RM.x + 0.35, 1.5, z0], [RM.x + 0.3, 1.45, z1], [RM.x + 0.25, 1.0, 1.45], 46, roll);
// diagonal wide from the front-right: the midst + the Pharisees' bench behind-left
const DIAG = (t: number, a: number, b: number, roll = 0, k = 0) => MOVE(t, a, b, [RM.x + 0.65 + k, 1.55, 5.3], [RM.x + 0.55 + k, 1.5, 4.9], [RM.x - 0.1, 1.0, 0.9], 52, roll);
const PHCAM = (t: number, a: number, b: number, roll = 0) => MOVE(t, a, b, [RM.x - 1.75, 1.3, 3.9], [RM.x - 1.85, 1.25, 3.4], [RM.x - 1.95, 0.9, 0.3], 46, roll);
const SYN = (o: Partial<State>) => base({loc: 'room', ...o});
const PLOT = (o: Partial<State>) => base({loc: 'home', mood: 'dusk', ...o});
const PLOTCAM = (t: number, a: number, b: number, d0 = 4.6, d1 = 4.0, roll = 0) => MOVE(t, a, b, [RH.x + 1.55, 1.55, d0], [RH.x + 1.5, 1.5, d1], [RH.x + 1.5, 1.05, 0.55], 46, roll);
// the man's hand as a sparkle anchor (front hand, screen-right of his card)
const HANDAT = (p: P2, y = 1.05): V3 => [p.x + 0.35, y, p.z + 0.1];

// walking group (moving toward -x), toward the synagogue door (the main house at x 0)
const WALK = (x: number, o: {mo?: boolean; jface?: Face2} = {}) => { const mo = o.mo ?? true;
  return {...who('jesus', x, 3.9, {motion: mo ? 'walk' : undefined, face: o.jface ?? 'calm', look: -0.6}), ...who('d1', x + 0.9, 4.5, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6}),
    ...who('d2', x + 1.5, 3.6, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6}), ...who('d3', x + 2.1, 4.3, {motion: mo ? 'walk' : undefined, face: 'neutral', look: -0.6})}; };

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Jesus healed a man's hand. (frame 0: the man holds up his healed hand, the Pharisees glare from their bench)
const HOOK = (t: number, a: number, b: number, rays = 0.4): State => SYN({coc: 3, rays,
  cam: DIAG(t, a, b + 1.0, -2),
  cast: {...JES({face: 'tender', look: 0.5}), ...MAN({pose: 'hands', item: 'whole', face: 'laugh', look: -0.3}), ...PHAR({face: 'angry'}), ...CONG({face: 'shock'})}});
sh(0, (t) => ({...HOOK(t, 0, W('0:So')), ref: 'MARK 3:5', pop: {sub: 'ON THE SABBATH', text: 'HEALED A HAND', k: 0.3 + t, color: '#ffd84a', y: 275}}));
// ===== 0b. So they planned to kill him. (the plotting huddle)
sh(W('0:So'), (t) => PLOT({coc: 4, ref: 'MARK 3:6', pop: popAt(t, W('0:planned'), 'PLANNED TO KILL HIM', '#ff6a5a'),
  cam: PLOTCAM(t, W('0:So'), W('1:You'), 4.2, 3.7, 3), cast: PL()}));
// ===== 1. You see, it was the Sabbath, (street: Jesus and his disciples walking to the synagogue)
sh(W('1:You'), (t) => { const x = lerp(6.8, 4.2, k01(t, W('1:You'), W('1:Jesus')));
  return base({coc: 2, ref: 'LUKE 6:6', pop: popAt(t, W('1:Sabbath'), 'THE SABBATH', '#ffd84a', 99, 'DAY OF REST'),
    cam: {pos: [x + 1.6, 1.7, 9.4 - k01(t, W('1:You'), W('1:Jesus')) * 0.6], look: [x + 0.9, 1.25, 4.0], fov: 48, roll: 2}, cast: WALK(x)}); });
// ===== 1b. and Jesus walked into the synagogue. (follow him to the door)
sh(W('1:Jesus'), (t) => { const x = lerp(3.6, 0.9, k01(t, W('1:Jesus'), W('2:Sitting')));
  return base({coc: 4, pop: popAt(t, W('1:synagogue'), 'THE SYNAGOGUE', '#ffffff'),
    cam: MOVE(t, W('1:Jesus'), W('2:Sitting'), [5.0, 1.3, 8.4], [3.4, 1.35, 8.0], [x - 0.2, 1.3, 3.6], 46, -2), cast: WALK(x)}); });
// ===== 2. Sitting there was a man (inside: the man on his bench at the right)
sh(W('2:Sitting'), (t) => SYN({coc: 5, cam: MOVE(t, W('2:Sitting'), W('2:withered'), [MSEAT.x - 0.6, 1.35, 4.2], [MSEAT.x - 0.45, 1.3, 3.6], [MSEAT.x + 0.3, 0.9, 0.3], 44, 2),
  cast: {...MANSIT({face: 'sad'}), ...CONG()}}));
// ===== 2b. whose right hand was withered. (insert: the hand)
sh(W('2:withered'), (t) => SYN({coc: 10, pop: popAt(t, W('2:withered'), 'WITHERED', '#ff8a3a'),
  cam: MOVE(t, W('2:withered'), W('2:Shriveled'), [MSEAT.x + 0.45, 1.05, 2.75], [MSEAT.x + 0.4, 1.0, 2.45], [MSEAT.x + 0.2, 0.85, 0.3], 40, -3), cast: {...MANSIT({face: 'sad', look: 0.5})}}));
// ===== 2c. Shriveled up. Useless. (his face)
sh(W('2:Shriveled'), (t) => SYN({coc: 11, pop: popAt(t, W('2:Useless'), 'USELESS', '#ffffff'),
  cam: SCLOSE(t, W('2:Shriveled'), W('3:In'), MSEAT, {dx: -0.35, roll: 2}), cast: {...MANSIT({face: t > W('2:Useless') ? 'hurt' : 'sad', look: 0.4}), ...CONG()}}));
// ===== 3. In the front row, (the Pharisees on their bench)
sh(W('3:In'), (t) => SYN({coc: 3, pop: popAt(t, W('3:front'), 'THE FRONT ROW', '#ffffff'),
  cam: PHCAM(t, W('3:In'), W('3:Pharisees'), -2), cast: {...PHAR(), ...CONG()}}));
// ===== 3b. the Pharisees watched him. (close: narrowed eyes)
sh(W('3:Pharisees'), (t) => SYN({coc: 11, ref: 'LUKE 6:7', pop: popAt(t, W('3:watched'), 'WATCHING', '#ff8a3a', 99, 'THE PHARISEES'),
  cam: SCLOSE(t, W('3:Pharisees'), W('3:Not'), PH[0], {dx: 0.35, roll: 2}), cast: {...PHAR({face: 'smug', look: 0.8})}}));
// ===== 3c. Not to learn. (over their shoulders: Jesus teaching at the reading desk)
sh(W('3:Not'), (t) => SYN({coc: 4, pop: popAt(t, W('3:learn'), 'NOT TO LEARN', '#ffffff'),
  cam: MOVE(t, W('3:Not'), W('3:catch') - 0.3, [RM.x - 2.4, 1.6, 2.6], [RM.x - 2.1, 1.55, 2.4], [JT.x, 1.15, JT.z], 44, 2),
  cast: {...PHAR({face: 'smug', look: 0.6}), ...at('jesus', JT, {face: 'calm', pose: 'give', look: -0.4, talk: 0.4 + 0.4 * Math.sin(t * 11)}), ...CONG({face: 'calm'})}}));
// ===== 3d. To catch him. (close: the second Pharisee, a sly look)
sh(W('3:catch') - 0.3, (t) => SYN({coc: 11, pop: popAt(t, W('3:catch'), 'TO CATCH HIM', '#ff6a5a'),
  cam: SCLOSE(t, W('3:catch') - 0.3, W('4:Rise'), PH[1], {dx: -0.3, roll: -3}), cast: {...PHAR({face: 'smug', look: 0.7})}}));
// ===== 4. [jesus] Rise up, and stand forth in the midst. (Jesus speaks to the man)
sh(W('4:Rise'), (t) => SYN({coc: 10, ref: 'LUKE 6:8', pop: popAt(t, W('4:Rise'), 'RISE UP', '#ffd84a', W('4:stand')),
  cam: CLOSE(t, W('4:Rise'), W('4:stand'), JT, {dx: 0.3, d0: 2.9, d1: 2.5, ly: 1.27, roll: 2}), cast: {...at('jesus', JT, {face: 'calm', pose: 'point', look: 0.6, talk: talk(t)}), ...CONG({face: 'shock'})}}));
// ===== 4b. stand forth in the midst. (the man walks out into the middle)
sh(W('4:stand'), (t) => { const k = sstep(k01(t, W('4:stand'), W('5:Is') - 0.2)); const x = lerp(MSEAT.x, MID.x, k), z = lerp(MSEAT.z, MID.z, k);
  return SYN({coc: 3, pop: popAt(t, W('4:midst'), 'IN THE MIDST', '#ffffff'),
    cam: DIAG(t, W('4:stand'), W('5:Is'), 2),
    cast: {...JES({face: 'calm', talk: talk(t), pose: 'welcome'}), ...who('man', x, z, k < 0.95 ? {motion: 'walk', face: 'worried', look: -0.5, item: 'withered'} : {face: 'worried', look: -0.5, item: 'withered'}), ...PHAR(), ...CONG({face: 'shock'})}}); });
// ===== 5. [jesus] Is it lawful on the sabbath days to do good, (Jesus turns to the Pharisees)
sh(W('5:Is'), (t) => SYN({coc: 10, ref: 'MARK 3:4', cam: JCLOSE(t, W('5:Is'), W('5:good'), {dx: 0.35, roll: -2}), cast: {...JES({face: 'determined', look: -0.6, talk: talk(t), pose: 'shrug'})}}));
// ===== 5b. or to do evil? (the Pharisees, uncomfortable)
sh(W('5:good'), (t) => SYN({coc: 4, pop: t < W('5:evil') ? popAt(t, W('5:good'), 'DO GOOD?', '#ffd84a') : popAt(t, W('5:evil'), 'OR EVIL?', '#ff6a5a'),
  cam: PHCAM(t, W('5:good'), W('5:save') - 0.3, 2), cast: {...PHAR({face: 'worried', look: 0.6}), ...CONG({face: 'worried'})}}));
// ===== 5c. To save life, or to kill? (two-shot, the man between them)
sh(W('5:save') - 0.3, (t) => SYN({coc: 3, pop: t < W('5:kill') - 0.1 ? popAt(t, W('5:save'), 'SAVE LIFE?', '#ffd84a') : popAt(t, W('5:kill') - 0.1, 'OR KILL?', '#ff6a5a'),
  cam: PAIR(t, W('5:save') - 0.3, W('6:Nobody'), 5.2, 4.7, 2), cast: {...JES({face: 'determined', look: -0.6, talk: talk(t), pose: 'shrug'}), ...MAN({face: 'worried'})}}));
// ===== 6. Nobody answered. (the bench, silent, eyes down)
sh(W('6:Nobody'), (t) => SYN({coc: 3, pop: popAt(t, W('6:answered'), 'SILENCE', '#ffffff', 99, 'NOBODY ANSWERED'),
  cam: PHCAM(t, W('6:Nobody'), W('6:Jesus'), -2), cast: {...PHAR({face: 'neutral', look: 0.2}), ...CONG({face: 'worried'})}}));
// ===== 6b. Jesus looked around at them, angry, (slow arc on Jesus)
sh(W('6:Jesus'), (t) => SYN({coc: 10, pop: popAt(t, W('6:angry'), 'ANGRY', '#ff6a5a'),
  cam: MOVE(t, W('6:Jesus'), W('6:grieved') - 0.1, [JS.x + 1.0, 1.45, JS.z + 2.5], [JS.x - 0.7, 1.45, JS.z + 2.6], [JS.x, 1.25, JS.z], 40),
  cast: {...JES({face: t > W('6:angry') ? 'angry' : 'neutral', look: Math.sin(k01(t, W('6:Jesus'), W('6:grieved')) * Math.PI * 1.6) * 0.8})}}));
// ===== 6c. and grieved by their hard hearts. (close, sorrowful)
sh(W('6:grieved') - 0.1, (t) => SYN({coc: 11, ref: 'MARK 3:5', pop: popAt(t, W('6:hard'), 'HARD HEARTS', '#ffffff', 99, 'GRIEVED'),
  cam: JCLOSE(t, W('6:grieved') - 0.1, W('7:But'), {dx: -0.35, roll: 2}), cast: {...JES({face: 'sad', look: -0.5})}}));
// ===== 7. But here's the weird part. (freeze, gray, ?)
sh(W('7:But'), (t) => ({...SYN({coc: 11, cam: JCLOSE(W('7:But') - 0.05, W('6:grieved') - 0.1, W('7:But'), {dx: -0.35, roll: 2}), cast: {...JES({face: 'sad', look: -0.5})}}),
  freeze: W('7:But') - 0.05, gray: 1, question: k01(t, W('7:weird'), W('7:weird') + 0.6)}));
// ===== 7b. Jesus never touches him. (two-shot: a clear gap between them)
sh(W('7:Jesus'), (t) => SYN({coc: 3, pop: popAt(t, W('7:touches'), 'NO TOUCH', '#ffd84a'),
  cam: PAIR(t, W('7:Jesus'), W('7:No'), 5.0, 4.5, -2), cast: {...JES({face: 'calm', look: 0.5}), ...MAN({face: 'worried'})}}));
// ===== 7c. No mud. (Jesus close, empty hands)
sh(W('7:No'), (t) => SYN({coc: 10, pop: popAt(t, W('7:mud'), 'NO MUD', '#ffffff'),
  cam: JCLOSE(t, W('7:No'), W('7:medicine') - 0.15, {dx: 0.3, roll: 2}), cast: {...JES({face: 'calm', look: 0.5, pose: 'shrug'})}}));
// ===== 7d. No medicine. (the man close)
sh(W('7:medicine') - 0.15, (t) => SYN({coc: 10, pop: popAt(t, W('7:medicine'), 'NO MEDICINE', '#ffffff'),
  cam: MCLOSE(t, W('7:medicine') - 0.15, W('7:Nothing'), {dx: -0.3, roll: -2}), cast: {...MAN({face: 'worried', look: -0.5})}}));
// ===== 7e. Nothing you could call work. (the Pharisees, frowning: nothing to accuse)
sh(W('7:Nothing'), (t) => SYN({coc: 4, pop: popAt(t, W('7:work'), 'NO WORK', '#ff6a5a', 99, 'NOTHING TO ACCUSE'),
  cam: PHCAM(t, W('7:Nothing'), W('8:Stretch'), 2), cast: {...PHAR({face: t > W('7:work') ? 'angry' : 'worried', look: 0.6})}}));
// ===== 8. [jesus] Stretch forth thine hand. (Jesus close, gentle)
sh(W('8:Stretch'), (t) => SYN({coc: 10, ref: 'MARK 3:5', pop: popAt(t, W('8:Stretch'), 'STRETCH IT OUT', '#ffd84a'),
  cam: JCLOSE(t, W('8:Stretch'), W('8:hand') - 0.1, {dx: 0.35, roll: -2}), cast: {...JES({face: 'tender', look: 0.6, talk: talk(t), pose: 'give'})}}));
// ===== 8b. thine hand. (insert: the withered hand coming up)
sh(W('8:hand') - 0.1, (t) => SYN({coc: 10, pop: popAt(t, W('8:hand'), 'HIS HAND', '#ffffff'),
  cam: MOVE(t, W('8:hand') - 0.1, W('9:He'), [MID.x + 0.45, 1.5, MID.z + 2.9], [MID.x + 0.4, 1.48, MID.z + 2.6], [MID.x + 0.25, 1.3, MID.z], 40, 2), cast: {...MAN({face: 'worried', pose: 'reach'})}}));
// ===== 9. He stretched it out. And it was whole, (the hand opens, gold sparkle)
sh(W('9:He'), (t) => { const w = t >= W('9:whole') - 0.1;
  return SYN({coc: 3, rays: w ? 0.55 : 0, pop: popAt(t, W('9:whole'), 'WHOLE!', '#ffd84a'),
    sparkle: {at: HANDAT(MID, 1.15), k: k01(t, W('9:whole') - 0.1, W('9:whole') + 0.9), s: 0.7},
    cam: PAIR(t, W('9:He'), W('9:just'), 4.7, 4.2, 2), cast: {...JES({face: w ? 'laugh' : 'calm', look: 0.5}), ...MAN({pose: 'reach', item: w ? 'whole' : 'withered', face: w ? 'shock' : 'worried'})}}); });
// ===== 9b. just like the other one. (close: he stares at both hands)
sh(W('9:just'), (t) => SYN({coc: 10, rays: 0.4, pop: popAt(t, W('9:other'), 'LIKE THE OTHER ONE', '#ffd84a'),
  cam: MCLOSE(t, W('9:just'), W('9:In'), {dx: 0.3, roll: 2}), cast: {...MAN({pose: 'hands', item: 'whole', face: 'laugh', look: 0})}}));
// ===== 9c. In front of everybody. (crane up: the whole synagogue)
sh(W('9:In'), (t) => { const k = sstep(k01(t, W('9:In'), W('10:The')));
  return SYN({coc: 2, rays: 0.3, pop: popAt(t, W('9:everybody'), 'IN FRONT OF EVERYBODY', '#ffffff'),
    cam: {pos: lerp3([RM.x + 0.2, 1.6, 5.2], [RM.x + 0.1, 3.2, 5.4], k), look: [RM.x - 0.4, 0.8, 0.2], fov: 54},
    cast: {...JES({face: 'laugh'}), ...MAN({pose: 'cheer', item: 'whole', face: 'laugh'}), ...PHAR({face: 'angry'}), ...CONG({face: 'shock', pose: 'sit'})}}); });
// ===== 10. The Pharisees walked straight out, (they get up and storm toward the door)
sh(W('10:The'), (t) => { const k = k01(t, W('10:The'), W('10:meet')); const dx = lerp(0, 2.2, k);
  return SYN({coc: 3, pop: popAt(t, W('10:walked'), 'WALKED OUT', '#ff6a5a'),
    cam: MOVE(t, W('10:The'), W('10:meet'), [RM.x - 0.9, 1.6, 5.6], [RM.x - 0.1, 1.55, 5.4], [RM.x - 1.3 + dx, 1.0, 0.9], 52, -2),
    cast: {...who('ph1', PH[0].x + dx, 0.75, {motion: 'walk', face: 'angry', look: 0.7}), ...who('ph2', PH[1].x + dx, 1.05, {motion: 'walk', face: 'angry', look: 0.7}), ...who('ph3', PH[2].x + dx, 0.95, {motion: 'walk', face: 'angry', look: 0.7})}}); });
// ===== 10b. to meet with Herod's men. (the plotting room)
sh(W('10:meet'), (t) => PLOT({coc: 3, ref: 'MARK 3:6', pop: popAt(t, W('10:Herod'), "HEROD'S MEN", '#ff8a3a', 99, 'THE HERODIANS'),
  cam: PLOTCAM(t, W('10:meet'), W('10:People'), 4.8, 4.2, -2), cast: PL({f: 'neutral'})}));
// ===== 10c. People they normally couldn't stand. (close on a Pharisee and a Herodian, eyeing each other)
sh(W('10:People'), (t) => PLOT({coc: 10, pop: popAt(t, W('10:stand'), "COULDN'T STAND THEM", '#ffffff'),
  cam: MOVE(t, W('10:People'), W('11:Jesus'), [RH.x + 1.5, 1.45, 3.4], [RH.x + 1.5, 1.42, 3.0], [RH.x + 1.5, 1.2, 0.4], 42, 2),
  cast: {...who('ph2', RH.x + 1.05, 0.3, {face: 'angry', look: 0.6, pose: 'cross'}), ...who('her1', RH.x + 1.95, 0.45, {face: 'angry', look: -0.6, pose: 'cross'})}}));
// ===== 11. Jesus asked them, save life, or kill? (Jesus close in the synagogue)
sh(W('11:Jesus'), (t) => SYN({coc: 10, pop: t < W('11:kill') - 0.1 ? popAt(t, W('11:save'), 'SAVE LIFE?', '#ffd84a') : popAt(t, W('11:kill') - 0.1, 'OR KILL?', '#ff6a5a'),
  cam: JCLOSE(t, W('11:Jesus'), W('11:He'), {dx: -0.3, roll: -2}), cast: {...JES({face: 'determined', look: -0.6})}}));
// ===== 11b. He healed a man's hand. (the hook framing again)
sh(W('11:He'), (t) => ({...HOOK(t, W('11:He'), W('11:And'), 0.5), pop: popAt(t, W('11:hand'), 'HE SAVED', '#ffd84a')}));
// ===== 11c. And they went out and planned to kill him. (the plotters, slow push, dark)
sh(W('11:And'), (t) => { const k = sstep(k01(t, W('11:And'), END));
  return PLOT({coc: lerp(3, 5, k), pop: popAt(t, W('11:planned'), 'THEY PLANNED TO KILL', '#ff6a5a'),
    cam: {pos: lerp3([RH.x + 1.6, 1.6, 5.0], [RH.x + 1.5, 1.45, 3.6], k), look: [RH.x + 1.5, 1.1, 0.55], fov: 46, roll: lerp(0, -4, k)}, cast: PL()}); });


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
// ---------------- NEW props (room-local): the synagogue (benches, reading desk with a scroll, the ark cabinet with a curtain, lamp stands) ----------------
const wd = (c: string) => twoTone(new THREE.MeshLambertMaterial({color: c}));
function buildSyn() {
  const G = new THREE.Group(); const L = (p: P2) => ({x: p.x - RM.x, z: p.z});
  const wood = wd('#8a5a34'), wood2 = wd('#5a3418'), stone = wd('#d8c2a0'), stone2 = wd('#b89e7a'), cush = wd('#2f5ba0'), cush2 = wd('#b8322a'), gold = wd('#e0b23a'), parch = wd('#f1e2bc');
  const bench = (x: number, z: number, w: number, d = 0.5) => { box(G, w, 0.4, d, stone, x, 0.2, z); box(G, w + 0.06, 0.07, d + 0.06, stone2, x, 0.43, z); };
  // back bench (congregation) along the back wall, left of the ark
  bench(-2.0, -3.0, 3.9);
  // front bench for the Pharisees (seat 0.55 m behind the sitters) with cushions
  const p0 = L(PH[2]), p1 = L(PH[1]);
  bench((p0.x + p1.x) / 2, p0.z - 0.6, 2.4); for (const p of PH) box(G, 0.5, 0.06, 0.4, cush2, p.x - RM.x, 0.49, p.z - 0.6);
  // the man's bench at the right
  const m0 = L(MSEAT); bench(m0.x + 0.45, m0.z - 0.6, 1.9);
  // reading desk (bema) with an open scroll and a lamp stand
  const b = L(BEMA); box(G, 1.0, 0.95, 0.55, wood, b.x, 0.475, b.z); box(G, 1.15, 0.06, 0.7, wood2, b.x, 0.98, b.z);
  const sc = new THREE.Group(); sc.position.set(b.x, 1.04, b.z); sc.rotation.x = -0.25; G.add(sc);
  box(sc, 0.62, 0.012, 0.32, parch, 0, 0, 0);
  for (const sx of [-0.33, 0.33]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12), parch); r.rotation.x = Math.PI / 2; r.position.set(sx, 0.03, 0); sc.add(r);
    for (const sz of [-0.24, 0.24]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), wood2); k.position.set(sx, 0.03, sz); sc.add(k); } }
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 128; const lg = lc.getContext('2d')!; lg.fillStyle = '#f1e2bc'; lg.fillRect(0, 0, 256, 128);
  lg.fillStyle = '#3a2416'; for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) for (let k = 0; k < 9; k++) if ((r * 7 + c * 3 + k * 5) % 6) lg.fillRect(20 + c * 118 + k * 11, 14 + r * 15, 8, 5);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const txt = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshBasicMaterial({map: lt})); txt.rotation.x = -Math.PI / 2; txt.position.y = 0.008; sc.add(txt);
  // the ark (Torah cabinet) on the back wall at the right, with a woven curtain
  box(G, 1.5, 1.9, 0.55, wood2, 1.8, 0.95, -3.15); box(G, 1.7, 0.12, 0.65, gold, 1.8, 1.95, -3.12);
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 256; const cg = cc.getContext('2d')!; cg.fillStyle = '#3a3a9a'; cg.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 6; i++) { cg.fillStyle = ['#e0b23a', '#b8322a', '#f3e3c3'][i % 3]; cg.fillRect(0, 30 + i * 36, 128, 8); }
  cg.fillStyle = '#e0b23a'; cg.beginPath(); cg.moveTo(64, 70); cg.lineTo(90, 120); cg.lineTo(64, 170); cg.lineTo(38, 120); cg.closePath(); cg.fill();
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), twoTone(new THREE.MeshLambertMaterial({map: ct}))); cur.position.set(1.8, 0.95, -2.86); G.add(cur);
  // seven-branched lamp stand on the left of the desk + two standing lamps
  const lampStand = (x: number, z: number) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 1.5, 10), gold); p.position.set(x, 0.75, z); G.add(p);
    const l = makeLamp(glowTex(), 0.8); l.position.set(x, 1.5, z); G.add(l); LAMPS.push(l); };
  lampStand(-0.8, -2.3); lampStand(3.8, -2.6); lampStand(-4.0, -1.0);
  // floor mosaic rug strip in the midst
  const mc = document.createElement('canvas'); mc.width = 256; mc.height = 256; const mg = mc.getContext('2d')!;
  mg.fillStyle = '#e8d4b0'; mg.fillRect(0, 0, 256, 256); mg.strokeStyle = '#8a5a34'; mg.lineWidth = 10; mg.strokeRect(14, 14, 228, 228);
  mg.fillStyle = '#2f5ba0'; for (let i = 0; i < 4; i++) { mg.beginPath(); mg.arc(128, 128, 90 - i * 22, 0, 7); mg.fillStyle = ['#2f5ba0', '#e0b23a', '#b8322a', '#f3e3c3'][i]; mg.fill(); }
  const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
  const mo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshLambertMaterial({map: mt})); mo.rotation.x = -Math.PI / 2; mo.position.set(0.3, 0.015, 0.9); mo.receiveShadow = true; G.add(mo);
  G.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return G;
}
// the plotting room: a low table with a lamp, a stool, scrolls
function buildPlot() {
  const G = new THREE.Group(); const wood = wd('#6a4224'), wood2 = wd('#4a2a14');
  box(G, 1.2, 0.08, 0.7, wood, 1.5, 0.78, -0.45); for (const dx of [-0.5, 0.5]) for (const dz of [-0.28, 0.28]) box(G, 0.07, 0.76, 0.07, wood2, 1.5 + dx, 0.38, -0.45 + dz);
  const l = makeLamp(glowTex(), 0.9); l.position.set(1.5, 0.82, -0.45); G.add(l); LAMPS.push(l);
  const parch = wd('#f1e2bc'); for (const [x, z] of [[1.15, -0.5], [1.85, -0.35]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 10), parch); r.rotation.z = Math.PI / 2; r.position.set(x, 0.87, z); G.add(r); }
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
  halo!: THREE.Sprite; shelf: THREE.Object3D[] = []; skyWins: THREE.Mesh[] = [];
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
    room.add(buildSyn());
    // the mother's house: a second locations9 room at x -150 (vessels hidden) with the girl's bed under the window
    const home = buildRoom(glowTex()); home.position.set(RH.x, 0, RH.z); this.street.add(home);
    const hd = home.userData as any;
    for (const k of ['fill', 'pot', 'stream', 'halo']) if (hd[k]) hd[k].visible = false;
    home.traverse((o) => { o.castShadow = false; const m = o as THREE.Mesh; if (m.isMesh && Math.abs(o.position.z + 4.6) < 0.02) this.skyWins.push(m); });
    home.add(buildPlot());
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
    for (const sw of this.skyWins) (sw.material as THREE.MeshBasicMaterial).color.set(...(nt ? [0.1, 0.13, 0.42] : [1.3, 1.3, 1.3]) as V3);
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
const POP: React.FC<{text: string; sub?: string; k: number; y?: number; color?: string}> = ({text, sub, k, y = 255, color = '#ffd84a'}) => {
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

export const HandEp: React.FC = () => {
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
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
