// Episode 48: Doubting Thomas (John 20:19-29), ~49 s, Formula v3. Sheet/Tabitha engine: locations8 upper room at night
// (+ NEW barred door on the back wall, holy gold light for Jesus appearing behind shut doors), locations8 street at night
// (Thomas told by the others; sepia flashback). NEW toon2 item `wounds` = small nail prints in the open palms (no gore).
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
import {buildStreet, buildUpper, LAMPS} from './locations8';
import {box} from './locations8';
import {planks} from './paint2';
import timing from '../../public/episodes/48-thomas/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/48-thomas/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const THOMAS_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const END = THOMAS_FRAMES / 30;


const GPOS: Record<string, V3> = {street: [0, 0, -1200], room: [1200, 0, 0]};

// ---------------- cast ----------------
const KIN = (body: string, wrap: string): Costume => ({body, body2: '#f1e2c0', long: 1.5, wrap, lashes: true, belt: '#5a3a20'});
const SOLD = (body: string): Costume => ({body, body2: '#f1e2c0', long: 0.5, belt: '#7a4a28', cap: '#c9ccd4', crest: '#c2453f', beard: '#2c1a17'});
const DIS = (body: string, hair: string, o: Partial<Costume> = {}): Costume => ({body, body2: '#f1e2c0', long: 0.9, belt: '#5a3a20', hair, beard: hair, ...o});
const COST: Record<string, Costume> = {
  jesus: {body: '#f4efe2', body2: '#f1e2c0', long: 1.3, belt: '#c2453f', cape: '#2f5ba0', hair: '#4a2e1a', beard: '#4a2e1a', mustache: '#4a2e1a'},
  thomas: {body: '#3f8f6a', body2: '#f1e2c0', long: 1.0, belt: '#e8b84a', hair: '#2c1a17', beard: '#2c1a17'},
  peter: {body: '#3a6aa8', body2: '#f1e2c0', long: 1.0, belt: '#e8b84a', hair: '#8a8478', beard: '#8a8478', mustache: '#8a8478'},
  d1: DIS('#c9772f', '#2c1a17'), d2: DIS('#8a4fa8', '#4a3020', {cap: '#e8d7b0'}), d3: DIS('#b8322e', '#2c1a17', {goatee: '#2c1a17', beard: undefined}),
  d4: DIS('#2f7a8a', '#6a4a30'), d5: DIS('#a8743a', '#2c1a17', {cap: '#c2453f'}),
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; lie?: number; scale?: number};
type State = {
  loc: string; // street | room
  mood: string; // day | roomDay
  cam: {pos: V3; look: V3; fov: number; roll?: number};
  cast: Record<string, CastSt | undefined>;
  shake: number; coc: number;
  pop?: {text: string; sub?: string; k: number; color?: string};
  gray?: number; freeze?: number; question?: number; sepia?: number;
  rays?: number;
  ref?: string;
  sparkle?: {at: V3; k: number; s?: number};
  holy?: {at: V3; k: number};
  bar?: number;
  counter?: {n: number; label: string; k: number};
  zz?: {at: V3; k: number}; notes?: {at: V3; k: number};
  lt?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'room', mood: 'room', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
const street = (o: Partial<State>): State => base({loc: 'street', mood: 'night', ...o});

// --- placements ---
// the upper room (night): Jesus appears in the middle of the rug; the barred door is on the back wall at x 2.7
const J = {x: 0.45, z: 0.0};
const T = {x: -0.95, z: 0.35};
const DOOR: V3 = [2.7, 1.05, -3.42];
type Cam = {pos: V3; look: V3; fov: number; roll?: number};
const CLOSE = (t: number, a: number, b: number, x: number, z: number, dx = 0.35, y0 = 0): Cam =>
  ({pos: kf(t, [[a, [x + dx, y0 + 1.48, z + 2.9]], [b, [x + dx * 0.8, y0 + 1.45, z + 2.5]]]), look: [x, y0 + 1.28, z], fov: 40});
const TWO = (t: number, a: number, b: number, dx = 0): Cam => {
  const cx = (J.x + T.x) / 2;
  return {pos: kf(t, [[a, [cx + dx, 1.6, J.z + 5.8]], [b, [cx + dx * 0.8, 1.55, J.z + 5.3]]]), look: [cx, 1.15, (J.z + T.z) / 2], fov: 44};
};
const ROOMW = (t: number, a: number, b: number): Cam => ({pos: kf(t, [[a, [0.2, 1.75, 6.3]], [b, [0.2, 1.7, 5.7]]]), look: [0.15, 1.15, -0.5], fov: 48});
const DISC = (face: Face2, pose: string, o: {thomas?: boolean; sit?: boolean} = {}): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {
    peter: {x: 1.5, z: -0.6, pose, face, seed: 1, look: -0.4},
    d1: {x: -1.35, z: -0.9, pose, face, seed: 41, look: 0.4},
    d2: {x: -0.45, z: -1.45, pose, face, seed: 42, look: 0.2},
    d3: {x: 1.95, z: 0.25, pose, face, seed: 43, look: -0.5},
    d4: {x: 0.95, z: -1.5, pose, face, seed: 44, look: -0.2},
    d5: {x: -1.9, z: 0.3, pose, face, seed: 45, look: 0.5},
  };
  if (o.thomas) r.thomas = {x: T.x, z: T.z, pose, face, seed: 7, look: 0.4};
  return r;
};
const JESUS = (o: Partial<CastSt> = {}): CastSt => ({x: J.x, z: J.z, pose: 'welcome', face: 'calm', seed: 3, look: -0.2, ...o});
const THOM = (o: Partial<CastSt> = {}): CastSt => ({x: T.x, z: T.z, pose: 'stand', face: 'worried', seed: 7, look: 0.4, ...o});
// the street (night): the tall house, its door lamp at (1.0, 2.6); Thomas meets the others in front of it
const SQ = {x: 1.2, z: 1.8};

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: His friends saw Jesus alive. (frame 0: Thomas, arms crossed, in front of his cheering friends)
sh(0, (t) => base({coc: 3,
  pop: {text: 'HE REFUSED', sub: 'THEY SAW JESUS ALIVE', k: 0.3 + t},
  cam: {pos: kf(t, [[0, [-0.6, 1.62, 4.6]], [W('0:Thomas'), [-0.6, 1.58, 4.0]]]), look: [-0.55, 1.2, -0.2], fov: 44, roll: -2},
  cast: {thomas: THOM({pose: 'cross', face: 'angry', look: 0.5}),
    peter: {x: 0.55, z: -0.9, pose: 'cheer', face: 'laugh', seed: 1, look: -0.4}, d1: {x: -1.9, z: -1.0, pose: 'armsUp', face: 'laugh', seed: 41, look: 0.4}, d2: {x: -0.4, z: -1.7, pose: 'pointUp', face: 'grin', seed: 42, look: 0.2}}}));
// ===== 0b. Thomas refused to believe them. (close: he shakes his head)
sh(W('0:Thomas'), (t) => base({coc: 10,
  pop: popAt(t, W('0:refused'), 'REFUSED', '#ff8a3a'),
  cam: {...CLOSE(t, W('0:Thomas'), W('1:You'), T.x, T.z, 0.4), roll: 2},
  cast: {thomas: THOM({pose: 'cross', face: 'angry', motion: 'shake', look: 0.4})}}));

// ===== 1. You see, on the night Jesus rose, (street at night: the house with the lit upper window)
sh(W('1:You'), (t) => street({coc: 0, ref: 'JOHN 20:19',
  pop: popAt(t, W('1:night'), 'THE NIGHT HE ROSE', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:You'), [4.2, 5.2, 15.5]], [W('1:his'), [3.4, 4.4, 13.0]]]), look: [0, 5.6, -2], fov: 48},
  cast: {}}));
// ===== 1b. his disciples were hiding (the room: huddled, scared)
sh(W('1:his'), (t) => base({coc: 0,
  pop: popAt(t, W('1:hiding'), 'HIDING', '#ffffff'),
  cam: ROOMW(t, W('1:his'), W('1:locked')),
  cast: {...DISC('scared', 'scared')}}));
// ===== 1c. behind locked doors. (close on the barred door)
sh(W('1:locked'), (t) => base({coc: 8, bar: 1,
  pop: popAt(t, W('1:locked'), 'LOCKED DOORS', '#ff8a3a'),
  shake: shakeAt(t, W('1:doors'), 4, 0.3),
  cam: {pos: kf(t, [[W('1:locked'), [1.7, 1.45, -0.6]], [W('2:Then'), [1.85, 1.4, -1.0]]]), look: [DOOR[0], 1.15, DOOR[2]], fov: 42, roll: 2},
  cast: {d3: {x: 3.6, z: -2.0, pose: 'scared', face: 'scared', seed: 43, look: -0.5}}}));

// ===== 2. Then Jesus was just standing there. (gold light; he is suddenly there, everyone jumps)
sh(W('2:Then'), (t) => {
  const k = k01(t, W('2:Then'), W('2:Jesus') + 0.3);
  return base({coc: 2, rays: 0.6 * k,
    pop: popAt(t, W('2:standing'), 'JUST STANDING THERE', '#ffd84a'),
    holy: {at: [J.x, 0, J.z], k},
    sparkle: {at: [J.x, 1.3, J.z], k: k01(t, W('2:Then'), W('2:Then') + 1.0), s: 1.3},
    shake: shakeAt(t, W('2:Jesus'), 4, 0.35),
    cam: ROOMW(t, W('2:Then'), W('2:In')),
    cast: {...DISC(k > 0.5 ? 'shock' : 'scared', k > 0.5 ? 'scared' : 'stand'), ...(k > 0.25 ? {jesus: JESUS({pose: 'stand'})} : {})}});
});
// ===== 2b. In the middle of the room. (high top-down: Jesus in the middle, ring of disciples)
sh(W('2:In'), (t) => base({coc: 0, rays: 0.4,
  pop: popAt(t, W('2:middle'), 'IN THE MIDDLE', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.8},
  cam: {pos: kf(t, [[W('2:In'), [0.5, 4.1, 5.4]], [W('3:He'), [0.5, 4.0, 4.8]]]), look: [0.4, 0.7, -0.5], fov: 48},
  cast: {...DISC('shock', 'scared'), jesus: JESUS({pose: 'welcome'})}}));

// ===== 3. He showed them his hands, (close: open hands, the nail prints)
sh(W('3:He'), (t) => base({coc: 10, ref: 'JOHN 20:20',
  pop: popAt(t, W('3:hands'), 'HIS HANDS', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.5},
  cam: {pos: kf(t, [[W('3:He'), [J.x - 0.2, 1.5, J.z + 4.0]], [W('3:side'), [J.x - 0.15, 1.45, J.z + 3.6]]]), look: [J.x, 1.12, J.z], fov: 42},
  cast: {jesus: JESUS({pose: 'welcome', item: 'wounds', face: 'grin'})}}));
// ===== 3b. and his side. (the disciples, glad: v20)
sh(W('3:side'), (t) => base({coc: 4,
  pop: popAt(t, W('3:side'), 'THE LORD!', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.6},
  cam: {pos: kf(t, [[W('3:side'), [1.8, 1.6, 4.0]], [W('3:But'), [1.7, 1.55, 3.6]]]), look: [1.6, 1.15, -0.6], fov: 44, roll: 2},
  cast: {peter: {x: 1.65, z: -0.7, pose: 'cheer', face: 'laugh', seed: 1, look: -0.4}, d3: {x: 2.55, z: 0.15, pose: 'armsUp', face: 'laugh', seed: 43, look: -0.5}, d4: {x: 0.85, z: -1.75, pose: 'armsUp', face: 'grin', seed: 44, look: -0.2}}}));
// ===== 3c. But Thomas wasn't there. (street at night: Thomas walking alone)
sh(W('3:But'), (t) => street({coc: 3, ref: 'JOHN 20:24',
  pop: popAt(t, W("3:wasn't"), "THOMAS WASN'T THERE", '#ff8a3a'),
  cam: {pos: kf(t, [[W('3:But'), [2.6, 1.7, 8.2]], [W('4:We'), [2.3, 1.68, 7.6]]]), look: [2.0, 1.2, 3.4], fov: 46},
  cast: {thomas: THOM({x: lerp(3.0, 1.65, k01(t, W('3:But'), W('4:We'))), z: 3.4, motion: 'walk', face: 'calm', look: -0.4})}}));

// ===== 4. [disciple] We have seen the Lord! (in front of the house, the friends run up to him)
sh(W('4:We'), (t) => street({coc: 3, ref: 'JOHN 20:25',
  pop: popAt(t, W('4:We'), 'WE HAVE SEEN THE LORD!', '#ffd84a'),
  cam: {pos: kf(t, [[W('4:We'), [0.85, 1.65, 9.6]], [W('5:Except'), [0.85, 1.62, 9.0]]]), look: [0.8, 1.2, 3.0], fov: 44},
  cast: {thomas: THOM({x: 1.65, z: 3.4, look: -0.4, face: 'worried'}),
    d1: {x: 0.75, z: 3.0, pose: 'cheer', face: 'laugh', talk: talk(t), seed: 41, look: 0.4}, peter: {x: -0.15, z: 2.6, pose: 'armsUp', face: 'grin', seed: 1, look: 0.4}}}));

// ===== 5. [thomas] Except I shall see in his hands (close: Thomas, arms crossed)
sh(W('5:Except'), (t) => street({coc: 10,
  pop: popAt(t, W('5:see'), 'EXCEPT I SEE', '#ffffff'),
  cam: {...CLOSE(t, W('5:Except'), W('5:print'), 1.65, 3.4, -0.4), roll: -2},
  cast: {thomas: THOM({x: 1.65, z: 3.4, pose: 'cross', face: 'determined', talk: talk(t), look: -0.4})}}));
// ===== 5b. the print of the nails, (he jabs at his own palm)
sh(W('5:print'), (t) => street({coc: 9,
  pop: popAt(t, W('5:nails'), 'THE NAILS', '#ff8a3a'),
  cam: {...CLOSE(t, W('5:print'), W('5:put'), 1.65, 3.4, 0.5), roll: 2},
  cast: {thomas: THOM({x: 1.65, z: 3.4, pose: 'hands', face: 'angry', talk: talk(t), look: -0.4})}}));
// ===== 5c. and put my finger into the print of the nails, (finger up)
sh(W('5:put'), (t) => street({coc: 9,
  pop: popAt(t, W('5:finger'), 'MY FINGER', '#ffd84a'),
  cam: {...CLOSE(t, W('5:put'), W('5:will'), 1.65, 3.4, -0.2), roll: -2},
  cast: {thomas: THOM({x: 1.65, z: 3.4, pose: 'pointUp', face: 'determined', talk: talk(t), look: -0.3})}}));
// ===== 5d. I will not believe. (wide: he turns his back on the others)
sh(W('5:will'), (t) => street({coc: 3,
  pop: popAt(t, W('5:believe'), 'I WILL NOT BELIEVE', '#ff8a3a'),
  shake: shakeAt(t, W('5:believe'), 4, 0.35),
  cam: {pos: kf(t, [[W('5:will'), [0.85, 1.65, 9.6]], [W('6:But'), [0.85, 1.62, 9.2]]]), look: [0.8, 1.2, 3.0], fov: 44},
  cast: {thomas: THOM({x: 1.65, z: 3.4, pose: 'cross', face: 'angry', talk: talk(t), look: 0.6}),
    d1: {x: 0.75, z: 3.0, pose: 'shrug', face: 'worried', seed: 41, look: 0.4}, peter: {x: -0.15, z: 2.6, pose: 'stand', face: 'sad', seed: 1, look: 0.4}}}));

// ===== 6. But here's the weird part. (freeze + gray + "?")
sh(W('6:But'), (t) => ({...street({coc: 3,
  cam: {pos: [0.85, 1.62, 9.2], look: [0.8, 1.2, 3.0], fov: 44},
  cast: {thomas: THOM({x: 1.65, z: 3.4, pose: 'cross', face: 'angry', look: 0.6}),
    d1: {x: 0.75, z: 3.0, pose: 'shrug', face: 'worried', seed: 41, look: 0.4}, peter: {x: -0.15, z: 2.6, pose: 'stand', face: 'sad', seed: 1, look: 0.4}}}),
  freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 6b. Eight days later, (the room again, Thomas with them this time)
sh(W('6:Eight'), (t) => base({coc: 0, ref: 'JOHN 20:26',
  counter: {n: 8, label: 'DAYS LATER', k: k01(t, W('6:Eight'), W('6:Eight') + 0.6)},
  cam: ROOMW(t, W('6:Eight'), W('6:doors')),
  cast: {...DISC('worried', 'stand', {thomas: true}), thomas: THOM({pose: 'cross', face: 'worried'})}}));
// ===== 6c. the doors are shut again. (the bar slides across)
sh(W('6:doors'), (t) => base({coc: 8, bar: sstep(k01(t, W('6:doors'), W('6:shut') + 0.2)),
  pop: popAt(t, W('6:shut'), 'SHUT AGAIN', '#ff8a3a'),
  shake: shakeAt(t, W('6:shut') + 0.15, 4, 0.3),
  cam: {pos: kf(t, [[W('6:doors'), [2.0, 1.4, -1.0]], [W('6:And'), [2.1, 1.38, -1.3]]]), look: [DOOR[0], 1.15, DOOR[2]], fov: 42, roll: -2},
  cast: {d3: {x: 3.4, z: -2.2, pose: 'carry', face: 'determined', seed: 43, look: -0.5}}}));
// ===== 6d. And Jesus walks in. (gold light, he is there again, Thomas jumps)
sh(W('6:And'), (t) => {
  const k = k01(t, W('6:And'), W('6:walks') + 0.2);
  return base({coc: 2, rays: 0.6 * k,
    pop: popAt(t, W('6:walks'), 'JESUS WALKS IN', '#ffd84a'),
    holy: {at: [J.x, 0, J.z], k},
    sparkle: {at: [J.x, 1.3, J.z], k: k01(t, W('6:And'), W('6:And') + 1.0), s: 1.3},
    cam: ROOMW(t, W('6:And'), W('7:He')),
    cast: {...DISC('shock', 'scared', {thomas: true}), ...(k > 0.25 ? {jesus: JESUS({pose: 'stand'})} : {})}});
});

// ===== 7. He goes straight to Thomas. (Jesus turns to him; two-shot)
sh(W('7:He'), (t) => base({coc: 4,
  pop: popAt(t, W('7:straight'), 'STRAIGHT TO THOMAS', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.6},
  cam: TWO(t, W('7:He'), W('7:uses')),
  cast: {jesus: JESUS({pose: 'point', face: 'calm', look: -0.6}), thomas: THOM({face: 'scared', pose: 'scared', look: 0.5}),
    d2: {x: -0.55, z: -1.5, pose: 'stand', face: 'shock', seed: 42, look: 0.2}, d4: {x: 0.85, z: -1.75, pose: 'stand', face: 'shock', seed: 44, look: -0.2}}}));
// ===== 7b. And uses Thomas's own words. (close: Thomas, caught)
sh(W('7:uses'), (t) => base({coc: 10,
  pop: popAt(t, W('7:own'), 'HIS OWN WORDS', '#ff8a3a'),
  cam: {...CLOSE(t, W('7:uses'), W('8:Reach'), T.x, T.z, -0.35), roll: 2},
  cast: {thomas: THOM({pose: 'scared', face: 'shock', look: 0.5})}}));

// ===== 8. [jesus] Reach hither thy finger, (close: Jesus, open hands)
sh(W('8:Reach'), (t) => base({coc: 10, ref: 'JOHN 20:27',
  pop: popAt(t, W('8:finger'), 'REACH HITHER THY FINGER', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.4},
  cam: {pos: kf(t, [[W('8:Reach'), [J.x + 0.3, 1.5, J.z + 3.9]], [W('8:behold'), [J.x + 0.25, 1.45, J.z + 3.5]]]), look: [J.x, 1.12, J.z], fov: 42},
  cast: {jesus: JESUS({pose: 'welcome', item: 'wounds', face: 'calm', talk: talk(t), look: -0.5})}}));
// ===== 8b. and behold my hands. (over Thomas's shoulder: the hands held out to him)
sh(W('8:behold'), (t) => base({coc: 5,
  pop: popAt(t, W('8:hands'), 'BEHOLD MY HANDS', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.5},
  cam: {pos: kf(t, [[W('8:behold'), [-1.3, 1.6, 4.9]], [W('8:not'), [-1.1, 1.55, 4.5]]]), look: [-0.2, 1.15, 0.15], fov: 44, roll: -2},
  cast: {jesus: JESUS({pose: 'welcome', item: 'wounds', face: 'grin', talk: talk(t), look: -0.5}), thomas: THOM({face: 'shock', look: 0.5})}}));
// ===== 8c. And be not faithless, but believing. (close: Jesus, gentle)
sh(W('8:not'), (t) => base({coc: 10,
  pop: popAt(t, W('8:faithless'), 'NOT FAITHLESS', '#ffffff', W('8:believing')) ?? popAt(t, W('8:believing'), 'BUT BELIEVING', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.4},
  cam: {...CLOSE(t, W('8:not'), W('9:Thomas'), J.x, J.z, -0.4), roll: 2},
  cast: {jesus: JESUS({pose: 'give', face: 'grin', talk: talk(t), look: -0.5})}}));

// ===== 9. Thomas said it when Jesus wasn't in the room. (flashback, sepia: the street, no Jesus)
sh(W('9:Thomas'), (t) => street({coc: 3, sepia: 1,
  pop: popAt(t, W("9:wasn't"), "JESUS WASN'T THERE", '#ffd84a'),
  cam: {pos: kf(t, [[W('9:Thomas'), [0.85, 1.65, 9.6]], [W('9:Jesus#2'), [0.95, 1.62, 9.0]]]), look: [0.8, 1.2, 3.0], fov: 44},
  cast: {thomas: THOM({x: 1.65, z: 3.4, pose: 'pointUp', face: 'determined', talk: Math.max(0, Math.sin(t * 12)) * 0.6, look: -0.3}),
    d1: {x: 0.75, z: 3.0, pose: 'stand', face: 'worried', seed: 41, look: 0.4}, peter: {x: -0.15, z: 2.6, pose: 'stand', face: 'worried', seed: 1, look: 0.4}}}));
// ===== 9b. Jesus repeated it anyway. (back in the room: the two of them)
sh(W('9:Jesus#2'), (t) => base({coc: 3,
  pop: popAt(t, W('9:repeated'), 'WORD FOR WORD', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.5},
  cam: TWO(t, W('9:Jesus#2'), W('10:And'), 0.3),
  cast: {jesus: JESUS({pose: 'welcome', item: 'wounds', face: 'grin', look: -0.6}), thomas: THOM({pose: 'scared', face: 'shock', look: 0.5})}}));

// ===== 10. And the Bible never says Thomas touched him. (Thomas's hand stops short)
sh(W('10:And'), (t) => base({coc: 4,
  pop: popAt(t, W('10:never'), 'NEVER SAYS HE TOUCHED', '#ffffff'),
  holy: {at: [J.x, 0, J.z], k: 0.5},
  cam: {pos: kf(t, [[W('10:And'), [-0.25, 1.5, 5.4]], [W('10:touched'), [-0.25, 1.45, 4.9]]]), look: [-0.25, 1.12, 0.15], fov: 42},
  cast: {jesus: JESUS({pose: 'welcome', item: 'wounds', face: 'calm', look: -0.6}), thomas: THOM({pose: 'reach', face: 'cry', look: 0.5})}}));
// ===== 10b. touched him. (close: Thomas, tears)
sh(W('10:touched'), (t) => base({coc: 10,
  cam: {...CLOSE(t, W('10:touched'), W('11:My'), T.x, T.z, 0.4), roll: -2},
  cast: {thomas: THOM({pose: 'cross', face: 'cry', look: 0.5})}}));

// ===== 11. [thomas] My Lord and my God. (he kneels)
sh(W('11:My'), (t) => base({coc: 4, rays: 0.5, ref: 'JOHN 20:28',
  pop: popAt(t, W('11:My'), 'MY LORD AND MY GOD', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.8},
  cam: {pos: kf(t, [[W('11:My'), [-0.5, 1.4, 5.2]], [W('12:His'), [-0.5, 1.38, 4.8]]]), look: [-0.45, 0.95, 0.15], fov: 44},
  cast: {jesus: JESUS({pose: 'welcome', face: 'grin', look: -0.6}), thomas: THOM({pose: 'kneel', face: 'cry', talk: talk(t), look: 0.5})}}));

// ===== 12. His friends saw Jesus alive. (wide: everyone)
sh(W('12:His'), (t) => base({coc: 0, rays: 0.4,
  pop: popAt(t, W('12:alive'), 'THEY SAW HIM ALIVE', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.6},
  cam: ROOMW(t, W('12:His'), W('12:Thomas')),
  cast: {...DISC('laugh', 'cheer'), jesus: JESUS({pose: 'welcome', face: 'grin'}), thomas: THOM({pose: 'kneel', face: 'cry'})}}));
// ===== 12b. Thomas refused to believe them. (close: kneeling Thomas)
sh(W('12:Thomas'), (t) => base({coc: 10,
  pop: popAt(t, W('12:refused'), 'HE REFUSED', '#ff8a3a'),
  cam: {pos: kf(t, [[W('12:Thomas'), [T.x + 0.3, 1.05, T.z + 2.7]], [W('12:So'), [T.x + 0.25, 1.02, T.z + 2.4]]]), look: [T.x, 0.82, T.z], fov: 40, roll: 2},
  cast: {thomas: THOM({pose: 'kneel', face: 'cry', look: 0.5})}}));
// ===== 12c. So Jesus came back. (close: Jesus smiling down at him)
sh(W('12:So'), (t) => base({coc: 10,
  pop: popAt(t, W('12:came'), 'HE CAME BACK', '#ffd84a'),
  holy: {at: [J.x, 0, J.z], k: 0.5},
  cam: {...CLOSE(t, W('12:So'), W('12:Just'), J.x, J.z, 0.35), roll: -2},
  cast: {jesus: JESUS({pose: 'give', face: 'laugh', look: -0.6})}}));
// ===== 12d. Just for him. (final: Jesus helps Thomas up, slow pull back)
sh(W('12:Just'), (t) => {
  const k = sstep(k01(t, W('12:Just'), END));
  return base({coc: lerp(4, 0, k), rays: 0.4,
    pop: popAt(t, W('12:Just'), 'JUST FOR HIM', '#ffd84a'),
    holy: {at: [J.x, 0, J.z], k: 0.6},
    cam: {pos: lerp3([-0.25, 1.5, 5.0], [-0.1, 1.9, 7.2], k), look: lerp3([-0.25, 1.15, 0.15], [0.0, 1.05, -0.3], k), fov: 44},
    cast: {jesus: JESUS({pose: 'welcome', face: 'laugh', look: -0.6, x: J.x + 0.1}), thomas: THOM({pose: 'give', face: 'laugh', look: 0.5, x: T.x + 0.1}),
      peter: {x: 1.65, z: -0.9, pose: 'cheer', face: 'laugh', seed: 1, look: -0.4}, d2: {x: -0.55, z: -1.6, pose: 'armsUp', face: 'laugh', seed: 42, look: 0.2}, d4: {x: 0.85, z: -1.85, pose: 'cheer', face: 'grin', seed: 44, look: -0.2}}});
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
  face(cam: THREE.Camera, lie = 0) {
    const p = new THREE.Vector3(); cam.getWorldPosition(p);
    const wp = new THREE.Vector3(); this.mesh.getWorldPosition(wp);
    const parentQ = new THREE.Quaternion(); this.mesh.parent!.getWorldQuaternion(parentQ);
    const yaw = Math.atan2(p.x - wp.x, p.z - wp.z);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.mesh.quaternion.copy(parentQ.invert().multiply(q));
    if (lie) this.mesh.rotateZ((Math.PI / 2) * lie);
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
function noteTex() {
  // an inked eighth note
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  const path = () => { g.beginPath(); g.ellipse(100, 188, 40, 28, -0.45, 0, Math.PI * 2); g.moveTo(134, 180); g.lineTo(134, 40); g.quadraticCurveTo(150, 80, 196, 96); g.quadraticCurveTo(170, 110, 150, 96); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = 34; g.strokeStyle = '#141014'; path(); g.stroke();
  g.beginPath(); g.ellipse(100, 188, 40, 28, -0.45, 0, Math.PI * 2); g.fillStyle = '#141014'; g.fill();
  g.lineWidth = 14; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(134, 176); g.lineTo(134, 44); g.quadraticCurveTo(150, 84, 192, 98); g.stroke();
  g.beginPath(); g.ellipse(100, 188, 30, 19, -0.45, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  return new THREE.CanvasTexture(c);
}
function zzTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.font = 'bold 150px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = '#141014'; g.strokeText('Z', 128, 128); g.fillStyle = '#ffffff'; g.fillText('Z', 128, 128);
  return new THREE.CanvasTexture(c);
}

// ---------------- world ----------------
class ThomasWorld {
  root = new THREE.Group();
  groups: Record<string, THREE.Group> = {};
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  zz: THREE.Sprite[] = [];
  notes: THREE.Sprite[] = [];
  shaft: THREE.Mesh; pool: THREE.Mesh; bar: THREE.Mesh;
  constructor() {
    const R = this.root;
    { // holy light: soft gold shaft + floor pool
      const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d')!;
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
      const st = new THREE.CanvasTexture(c);
      this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.25, 6, 24, 1, true), new THREE.MeshBasicMaterial({map: st, color: new THREE.Color(1.5, 1.15, 0.5), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
      this.shaft.layers.set(NOINK); R.add(this.shaft);
      this.pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.6, 1.2, 0.45), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
      this.pool.rotation.x = -Math.PI / 2; this.pool.layers.set(NOINK); R.add(this.pool);
    }
    const street = buildStreet(glowTex()); const room = buildUpper(glowTex());
    this.groups = {street, room};
    { // NEW: a heavy plank door on the back wall of the upper room with a sliding wooden bar
      const tw = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
      const doorM = tw({map: planks('#7a4a26', '#24120a', 5, 131, [1, 1])}), frameM = tw({color: '#4a2a14'}), ironM = tw({color: '#3a3a42'});
      const [dx, dy, dz] = DOOR;
      box(room, 1.0, 2.1, 0.08, doorM, dx, dy, dz);
      box(room, 0.14, 2.3, 0.16, frameM, dx - 0.57, 1.15, dz); box(room, 0.14, 2.3, 0.16, frameM, dx + 0.57, 1.15, dz); box(room, 1.28, 0.16, 0.16, frameM, dx, 2.26, dz);
      for (const yy of [0.45, 1.75]) box(room, 0.95, 0.07, 0.03, ironM, dx, yy, dz + 0.055);
      for (const sx of [-0.62, 0.62]) box(room, 0.1, 0.24, 0.16, ironM, dx + sx, 1.12, dz + 0.1);
      this.bar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.13, 0.11), tw({map: planks('#9a6a3a', '#2a160b', 1, 17, [1, 1])}));
      this.bar.castShadow = true; room.add(this.bar); this.bar.position.set(dx, 1.12, dz + 0.13);
    }
    for (const [k, g] of Object.entries(this.groups)) { g.position.set(...GPOS[k]); R.add(g); }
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
    const zt = zzTex();
    const nt = noteTex();
    for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: nt, color: new THREE.Color(i % 2 ? 1.25 : 1.1, i % 2 ? 1.05 : 1.15, 0.55), transparent: true, depthWrite: false, depthTest: false, fog: false})); s.layers.set(NOINK); s.renderOrder = 11; R.add(s); this.notes.push(s); }
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: zt, transparent: true, depthWrite: false, depthTest: false, fog: false})); s.layers.set(NOINK); s.renderOrder = 11; R.add(s); this.zz.push(s); }

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uT: {value: 0}, uZen: {value: new THREE.Vector3()}, uHor: {value: new THREE.Vector3()},
        uCloud: {value: new THREE.Vector3(1, 1, 1)}, uCloudAmt: {value: 1}, uSunCol: {value: new THREE.Vector3(1, 0.85, 0.55)}, uSunAmt: {value: 1}, uSunDir: {value: new THREE.Vector3(-0.5, 0.45, -0.75).normalize()},
        uStars: {value: 0}, uMoon: {value: 0}},
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uCloud; uniform float uCloudAmt; uniform vec3 uSunCol; uniform float uSunAmt; uniform vec3 uSunDir; uniform float uStars; uniform float uMoon;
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
          vec2 sp = vec2(atan(vP.z, vP.x) * 180.0, vP.y * 380.0);
          vec2 cell = floor(sp); vec2 fr = fract(sp) - 0.5;
          float st = step(0.985, h(cell)) * smoothstep(0.32, 0.0, length(fr)) * (0.6 + 0.4 * sin(uT * 3.0 + h(cell + 3.1) * 40.0));
          c += vec3(1.0, 0.97, 0.88) * st * uStars * smoothstep(0.04, 0.25, y) * (1.0 - dayCl * 0.8);
          float sg = max(dot(vP, normalize(uSunDir)), 0.0);
          c += uSunCol * (pow(sg, 60.0) * 1.6 + pow(sg, 6.0) * 0.18) * uSunAmt;
          c = mix(c, vec3(1.6, 1.55, 1.35), smoothstep(0.99935, 0.9996, sg) * uMoon);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.sky.layers.set(NOINK); R.add(this.sky);
  }

  update(t: number, st: State, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const G = this.groups[st.loc] ?? this.groups.room;
    const P = LOOKS[st.mood] ?? LOOKS.room;
    if (!scene.fog) scene.fog = new THREE.Fog('#1a2450', 60, 400);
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
    sm.uniforms.uStars.value = P.stars ?? 0; sm.uniforms.uMoon.value = P.moon ?? 0;
    const gp = G.position;
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(gp.x + spos[0], gp.y + spos[1], gp.z + spos[2] + 3);
    this.sun.target.position.set(gp.x, gp.y, gp.z + 3);
    this.sun.intensity = 1;
    // window sky: day
    const ru = this.groups.room.userData; (ru.sky.material as THREE.MeshBasicMaterial).map = st.mood === 'roomDawn' ? ru.dawn : ru.night;
    // holy shaft + pool
    const ho = st.holy;
    this.shaft.visible = this.pool.visible = !!ho && ho.k > 0;
    if (ho && ho.k > 0) {
      if (this.shaft.parent !== G) { G.add(this.shaft); G.add(this.pool); }
      this.shaft.position.set(ho.at[0], ho.at[1] + 3.0, ho.at[2] - 0.9); this.pool.position.set(ho.at[0], ho.at[1] + 0.03, ho.at[2]);
      const fl = 1 + 0.05 * Math.sin(t * 9);
      (this.shaft.material as THREE.MeshBasicMaterial).opacity = 0.16 * ho.k * fl; (this.pool.material as THREE.MeshBasicMaterial).opacity = 0.85 * ho.k;
    }
    // lamp flicker
    LAMPS.forEach((l, i) => { const f = 1 + 0.12 * Math.sin(t * 17 + i * 2.3) + 0.06 * Math.sin(t * 29 + i); (l.userData.flame as THREE.Mesh).scale.set(1, f, 1); (l.userData.halo as THREE.Sprite).material.opacity = 0.5 * f; });
    this.bar.position.x = DOOR[0] + 1.25 * (1 - (st.bar ?? 1));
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
    // warm practical light: room centre (lamps everywhere) / the door + window outside
    const lw = G.worldToLocal(look.clone());
    const wl = st.loc === 'room' ? new THREE.Vector3(0, 2.4, -0.5) : new THREE.Vector3(0.4, 2.4, 1.6);
    TONE.uWarmPos.value.copy(G.localToWorld(wl).applyMatrix4(cam.matrixWorldInverse));
    const wk = st.loc === 'room' ? 1.0 : 0.3;
    if (ho && ho.k > 0) TONE.uWarmCol.value.set(1.5 * wk, 1.2 * wk, 0.6 * wk); else TONE.uWarmCol.value.set(1.5 * wk, 0.8 * wk, 0.3 * wk);
    TONE.uWarmR.value = st.loc === 'room' ? 9 : 4.5;
    // ---- sparkles + Zz ----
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
    const z = st.zz;
    this.zz.forEach((s, i) => {
      s.visible = !!z && z.k > 0;
      if (!z || !s.visible) return;
      const ph = ((t * 0.6 + i / 3) % 1);
      s.position.copy(G.localToWorld(new THREE.Vector3(z.at[0] + ph * 0.5 + Math.sin(ph * 6 + i) * 0.08, z.at[1] + ph * 0.9, z.at[2])));
      const sz = (0.18 + ph * 0.28) * Math.min(1, z.k * 3);
      s.scale.set(sz, sz, 1);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI);
    });
    const nn = st.notes;
    this.notes.forEach((s, i) => {
      s.visible = !!nn && nn.k > 0;
      if (!nn || !s.visible) return;
      const ph = ((t * 0.45 + i / 5) % 1);
      s.position.copy(G.localToWorld(new THREE.Vector3(nn.at[0] + (i - 2) * 0.28 + Math.sin(ph * 5 + i) * 0.15, nn.at[1] + ph * 1.1, nn.at[2])));
      const sz = (0.2 + ph * 0.16) * Math.min(1, nn.k * 3);
      s.scale.set(sz, sz, 1);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI);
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
      card.face(cam, a.lie ?? 0);
    }
    return look;
  }
}

type Look = {lit: V3; shd: V3; tint: V3; side?: V3; zen: V3; hor: V3; fog: string; fogNear?: number; fogFar?: number; sat?: number; cloud?: V3; cloudAmt?: number; sunCol?: V3; sunAmt?: number; sunDir?: V3; sunPos?: V3; stars?: number; moon?: number};
const LOOKS: Record<string, Look> = {
  // Joppa by day: vivid blue sky, warm sun
  day: {lit: [1.8, 1.55, 1.25], shd: [0.42, 0.46, 0.78], tint: [1.03, 0.98, 0.94], side: [0.92, 0.95, 1.05], zen: [0.16, 0.38, 0.92], hor: [0.7, 0.84, 1.0], fog: '#b8d0ea', fogNear: 80, fogFar: 420,
    cloud: [1.05, 1.05, 1.08], cloudAmt: 0.8, sunCol: [1.0, 0.9, 0.7], sunAmt: 1.2, sunDir: [-0.5, 0.6, -0.7], sunPos: [-8, 16, 10], sat: 1.15},
  // the upper room by day: warm lamps + daylight window
  roomDay: {lit: [1.62, 1.28, 0.98], shd: [0.55, 0.44, 0.62], tint: [1.04, 0.95, 0.88], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.75, 0.5], fog: '#4a3020', fogNear: 30, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [-5, 12, 10], sat: 1.14},
  // Troas at midnight: deep navy, cool moonlight, warm pools from the windows and the door lamp
  night: {lit: [0.48, 0.55, 0.92], shd: [0.16, 0.2, 0.48], tint: [0.9, 0.93, 1.06], side: [0.85, 0.88, 1.05], zen: [0.02, 0.04, 0.16], hor: [0.1, 0.16, 0.38], fog: '#1a2450', fogNear: 60, fogFar: 380,
    cloud: [0.3, 0.36, 0.55], cloudAmt: 0.5, sunCol: [0.7, 0.75, 0.9], sunAmt: 0.25, sunDir: [-0.35, 0.55, -0.75], sunPos: [-8, 16, 12], sat: 1.12, stars: 1.2, moon: 1},
  // dawn outside
  dawn: {lit: [1.7, 1.25, 0.95], shd: [0.46, 0.38, 0.7], tint: [1.04, 0.92, 0.86], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.68, 0.45], fog: '#e0a880', fogNear: 60, fogFar: 380,
    cloud: [1.0, 0.75, 0.65], cloudAmt: 0.7, sunCol: [1.0, 0.6, 0.3], sunAmt: 1.8, sunDir: [0.4, 0.12, 0.9], sunPos: [10, 8, 14], sat: 1.15},
  // the upper room at night: warm lamplight everywhere
  room: {lit: [1.55, 1.2, 0.88], shd: [0.52, 0.38, 0.56], tint: [1.04, 0.92, 0.84], zen: [0.05, 0.08, 0.25], hor: [0.12, 0.18, 0.4], fog: '#3a2418', fogNear: 30, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [5, 14, 10], sat: 1.14},
  // Herod's prison: cold blue stone, warm torch pools
  cell: {lit: [1.05, 0.92, 0.85], shd: [0.22, 0.24, 0.46], tint: [0.98, 0.94, 0.98], side: [0.85, 0.88, 1.05], zen: [0.02, 0.03, 0.1], hor: [0.06, 0.09, 0.22], fog: '#141626', fogNear: 30, fogFar: 160,
    cloud: [0.3, 0.36, 0.55], cloudAmt: 0.4, sunCol: [0.7, 0.75, 0.9], sunAmt: 0.2, sunDir: [-0.35, 0.55, -0.75], sunPos: [-6, 14, 10], sat: 1.14, stars: 1.2, moon: 1},
  // the same cell lit by the angel
  cellHoly: {lit: [1.3, 1.18, 0.96], shd: [0.36, 0.34, 0.56], tint: [1.04, 0.98, 0.9], zen: [0.02, 0.03, 0.1], hor: [0.06, 0.09, 0.22], fog: '#2a2430', fogNear: 30, fogFar: 160,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [-2, 14, 8], sat: 1.14},
  // the upper room at sunrise
  roomDawn: {lit: [1.65, 1.3, 1.0], shd: [0.55, 0.44, 0.62], tint: [1.04, 0.94, 0.88], zen: [0.25, 0.42, 0.85], hor: [1.0, 0.7, 0.45], fog: '#4a3020', fogNear: 30, fogFar: 200,
    cloudAmt: 0, sunAmt: 0, sunDir: [0.4, 0.7, 0.6], sunPos: [-6, 10, 12], sat: 1.12},
};

const GRADE_NIGHT: GradeParams = {ky: [0, 0.1, 0.28, 0.6, 0.85, 0.95, 1], sat: [1.15, 1.25, 1.1], tintS: [0.04, -0.005], tintM: [0, 0], tintH: [-0.012, 0.01], vig: [0.24, 0.38]};
const GRADE_GOLD: GradeParams = {ky: [0, 0.09, 0.26, 0.56, 0.82, 0.94, 1], sat: [1.15, 1.25, 1.15], tintS: [0.04, 0.0], tintM: [0, 0], tintH: [-0.012, 0.008], vig: [0.22, 0.4]};

const fwd = new THREE.Vector3();
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const {camera, scene} = useThree();
  const world = useMemo(() => new ThomasWorld(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, {widthNear: 4.2, widthFar: 2.6}),
    lens: new LensBlur({maxCoC: 34, nearScale: 1.0}),
    bloom: new BloomEffect({blendFunction: BlendFunction.ADD, intensity: 0.8, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 4, radius: 0.6}),
    tone: new ToneMappingEffect({mode: ToneMappingMode.NEUTRAL}),
    grade: new GradeEffect(GRADE_NIGHT, 1),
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
  fx.grade.set(s.loc === 'street' ? GRADE_NIGHT : GRADE_GOLD);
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
  const fs = Math.min(150, Math.floor(860 / Math.max(1, text.length * 0.62)));
  return (
    <div style={{position: 'absolute', top: y, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color, fontSize: fs, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>
      {sub ? <div style={{fontSize: 64, color: '#fff', WebkitTextStroke: '9px #141014', marginBottom: 10}}>{sub}</div> : null}
      {text}
    </div>
  );
};
const Counter: React.FC<{n: number; label: string; k: number}> = ({n, label, k}) => {
  const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.55 : k < 0.25 ? 1.15 - ((k - 0.15) / 0.1) * 0.15 : 1;
  return (
    <div style={{position: 'absolute', top: 280, width: '100%', textAlign: 'center', transform: `scale(${sc}) rotate(-3deg)`, fontFamily: 'Poppins', fontWeight: 700, color: '#ffd84a', fontSize: 150, lineHeight: 1,
      WebkitTextStroke: '14px #141014', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>
      {n}
      <div style={{fontSize: 62, color: '#fff', WebkitTextStroke: '9px #141014', marginTop: 8}}>{label}</div>
    </div>
  );
};
const Badge: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', top: 210, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const ThomasEp: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const t = f / 30;
  const {s} = stateAt(t);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: s.gray ? `grayscale(${s.gray}) contrast(1.15)` : s.sepia ? 'sepia(0.75) saturate(0.85) contrast(1.05) brightness(0.98)' : undefined}}>
        <ThreeCanvas width={1080} height={1920} shadows={!OFF.shadows} gl={{antialias: false, stencil: false, toneMappingExposure: 1}} camera={{fov: 40, near: 0.1, far: 1500}}>
          <Inner />
        </ThreeCanvas>
        {s.rays ? <Rays o={s.rays * 0.45} t={t} /> : null}
      </AbsoluteFill>
      {s.pop ? <POP text={s.pop.text} sub={s.pop.sub} k={s.pop.k} color={s.pop.color} /> : null}
      {s.counter ? <Counter n={s.counter.n} label={s.counter.label} k={s.counter.k} /> : null}
      {s.question !== undefined ? <POP text="?" k={s.question} y={330} color="#ffffff" /> : null}
      {s.ref ? <Badge text={s.ref} /> : null}
      <Caption t={t} />
      {OFF.audio ? null : <Audio src={staticFile(AUDIO)} />}
    </AbsoluteFill>
  );
};
