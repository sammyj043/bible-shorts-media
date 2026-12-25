// Episode 70: Elijah and the widow of Zarephath (1 Kings 17:8-16), ~53 s, Formula v3. Shunem engine: locations8 tall house (day) = the widow's house in
// Zarephath, locations8 upper room = her house inside (NEW meal jar with a rising flour level, oil cruse, clay oven with fire; table bread only at the end),
// loc 'field' reworked into the drought land: dry road, dead trees, and the walled town gate of Zarephath at GX.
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
import timing from '../../public/episodes/70-zarephath/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/70-zarephath/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const ZAR_FRAMES = Math.ceil((TM.duration + 0.3) * 30);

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
const END = ZAR_FRAMES / 30;


const GPOS: Record<string, V3> = {street: [0, 0, -1200], room: [1200, 0, 0], field: [-1200, 0, 0]};

// ---------------- cast ----------------
const KIN = (body: string, wrap: string): Costume => ({body, body2: '#f1e2c0', long: 1.5, wrap, lashes: true, belt: '#5a3a20'});
const DIS = (body: string, hair: string, o: Partial<Costume> = {}): Costume => ({body, body2: '#f1e2c0', long: 0.9, belt: '#5a3a20', hair, beard: hair, ...o});
const COST: Record<string, Costume> = {
  widow: KIN('#6a5a8a', '#3f3a52'),
  boy: {body: '#c9a26a', body2: '#f1e2c0', long: 0.6, belt: '#8a5a32', hair: '#2c1a17'},
  elijah: {body: '#7a5a3a', body2: '#e8dcc0', long: 1.3, belt: '#3a2a20', cape: '#4a3a2a', hair: '#4a3a2c', beard: '#5a4a3a', mustache: '#5a4a3a'},
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; lie?: number; scale?: number};
type State = {
  loc: string; // street | room | field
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
  donkey?: {x: number; z: number; walk: number};
  popY?: number;
  lt?: number;
  meal?: number; cakes?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'room', mood: 'roomDay', shake: 0, coc: 0, cast: {}, bar: 0, cam: {pos: [0, 1.6, 4], look: [0, 1.5, 0], fov: 40}, ...o} as State);
const street = (o: Partial<State>): State => base({loc: 'street', mood: 'day', ...o});
const field = (o: Partial<State>): State => base({loc: 'field', mood: 'day', ...o});

// --- placements ---
type Cam = {pos: V3; look: V3; fov: number; roll?: number};
// close-up on a standing character at (x, z)
const CLOSE = (t: number, a: number, b: number, x: number, z: number, dx = 0.35, y0 = 0): Cam =>
  ({pos: kf(t, [[a, [x + dx, y0 + 1.48, z + 2.9]], [b, [x + dx * 0.8, y0 + 1.45, z + 2.5]]]), look: [x, y0 + 1.28, z], fov: 40});
// the little chamber (room): bed under the window on the back wall, table, stool, lamp; the plank door at x 2.7
const BED = {x: -2.35, z: -2.75, top: 0.56};
const DOOR: V3 = [2.7, 1.05, -3.42];
const STOOL = {x: 1.45, z: -2.0};
const BOYLIE = (o: Partial<CastSt> = {}): CastSt => ({x: -1.55, y: 0.66, z: -2.55, lie: 1, scale: 0.66, pose: 'stand', face: 'sleep', seed: 9, ...o});
const BOY = (o: Partial<CastSt> = {}): CastSt => ({x: 0, z: 0, scale: 0.66, pose: 'stand', face: 'grin', seed: 9, ...o});
const WOM = (o: Partial<CastSt> = {}): CastSt => ({x: -0.6, z: -1.6, pose: 'stand', face: 'calm', seed: 5, look: -0.3, ...o});
const ELI = (o: Partial<CastSt> = {}): CastSt => ({x: -0.6, z: -1.6, pose: 'stand', face: 'calm', seed: 3, look: -0.3, ...o});
const BEDCAM = (t: number, a: number, b: number, dx = 0): Cam => ({pos: kf(t, [[a, [-1.55 + dx, 1.55, 0.9]], [b, [-1.6 + dx, 1.5, 0.4]]]), look: [-2.0, 0.85, -2.6], fov: 42});
// the street: the tall house (door at x 0, z 0), outside stairs on the left (x -3.5, rising toward -z)
const HOME = {x: 0.7, z: 1.7};
const SEAT = {x: -1.3, z: 1.35}; // a low stool in front of the house (box at z - 0.5)
// the field (wheat) around the origin; the road runs along z 3.2; Mount Carmel ground at x 62
const DAD = {x: 0.9, z: 0.4};
const CAR = {x: 62, z: 0.5};
const RIDE = (k: number) => lerp(8, 34, k);
// the widow's house (room): the meal jar by the door, the cruse on the table, the clay oven on the left
const JAR = {x: 1.75, z: -2.85, h: 0.95};
const CRUSE: V3 = [0.75, 0.54, -2.0];
const OVEN = {x: -2.6, z: 0.6};
const WID = (o: Partial<CastSt> = {}): CastSt => ({x: 0, z: 0, pose: 'stand', face: 'sad', seed: 5, look: -0.3, ...o});
// the land (field loc): the dry road along z 3.2; the gate of Zarephath at GX (wall front at z -2.25)
const GX = 30;
const WG = {x: GX - 0.9, z: 0.9}; // the widow by the gate
const EG = {x: GX - 2.5, z: 1.3}; // Elijah in front of her
const WALK = (k: number) => lerp(4, 24, k);

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A prophet asked a starving widow for her last meal. (frame 0: at the gate, Elijah holds out his hand, she clutches two sticks)
sh(0, (t) => field({coc: 3,
  pop: {text: 'HER LAST MEAL', sub: 'A PROPHET ASKED FOR', k: 0.3 + t},
  cam: {pos: kf(t, [[0, [GX - 1.7, 1.55, 6.6]], [W('0:widow'), [GX - 1.7, 1.52, 5.9]]]), look: [GX - 1.7, 1.2, 1.0], fov: 46, roll: -2},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'reach', face: 'calm', look: 0.5}), widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'sad', look: -0.5})}}));
// ===== 0b. widow for her last meal. (close: her thin, sad face)
sh(W('0:widow'), (t) => field({coc: 10,
  pop: popAt(t, W('0:last'), 'LAST MEAL', '#ffd84a'),
  cam: {...CLOSE(t, W('0:widow'), W('1:You'), WG.x, WG.z, 0.4), roll: 2},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'sad', look: -0.4})}}));

// ===== 1. You see, there's no rain in the land. (the dry road, cracked earth, a dead tree)
sh(W('1:You'), (t) => field({coc: 0, ref: '1 KINGS 17:1',
  pop: popAt(t, W('1:rain'), 'NO RAIN', '#ff8a3a'),
  cam: {pos: kf(t, [[W('1:You'), [2.5, 1.9, 9.8]], [W('1:So'), [3.6, 1.7, 8.2]]]), look: [5.2, 1.3, 3.3], fov: 50},
  cast: {elijah: ELI({x: WALK(k01(t, W('1:You'), W('1:Zarephath'))), z: 3.3, motion: 'walk', face: 'determined', look: 0.5})}}));
// ===== 1b. So God sends Elijah (follow him along the road)
sh(W('1:So'), (t) => {
  const x = WALK(k01(t, W('1:You'), W('1:Zarephath')));
  return field({coc: 2,
    pop: popAt(t, W('1:Elijah'), 'ELIJAH', '#ffd84a', 99, 'THE PROPHET'),
    cam: {pos: [x - 1.4, 1.62, 7.6], look: [x + 0.4, 1.25, 3.3], fov: 46},
    cast: {elijah: ELI({x, z: 3.3, motion: 'walk', face: 'determined', look: 0.5})}});
});
// ===== 1c. to a town called Zarephath. (the walled town ahead)
sh(W('1:Zarephath'), (t) => field({coc: 0, ref: '1 KINGS 17:9',
  pop: popAt(t, W('1:Zarephath'), 'ZAREPHATH', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:Zarephath'), [GX - 9, 2.4, 13.5]], [W('2:I'), [GX - 7.5, 2.2, 12.0]]]), look: [GX - 1, 2.6, -2], fov: 50},
  cast: {elijah: ELI({x: lerp(GX - 8.5, GX - 7.8, k01(t, W('1:Zarephath'), W('2:I'))), z: 3.3, motion: 'walk', face: 'calm', look: 0.5})}}));

// ===== 2. [god] I have commanded a widow woman there to sustain thee. (gold light on Elijah on the road, no figure for God)
sh(W('2:I'), (t) => field({coc: 3,
  holy: {at: [GX - 7.8, 0, 3.3], k: k01(t, W('2:I') - 0.2, W('2:I') + 0.6) * 0.75},
  rays: 0.35,
  pop: popAt(t, W('2:widow'), 'A WIDOW', '#ffd84a', 99, 'GOD SAYS'),
  cam: {pos: kf(t, [[W('2:I'), [GX - 7.4, 1.7, 8.4]], [W('2:sustain'), [GX - 7.5, 1.6, 7.6]]]), look: [GX - 7.8, 1.35, 3.3], fov: 46},
  cast: {elijah: ELI({x: GX - 7.8, z: 3.3, pose: 'hands', face: 'shock', look: 0.1})}}));
// ===== 2b. to sustain thee. (close: Elijah listens)
sh(W('2:sustain'), (t) => field({coc: 10,
  holy: {at: [GX - 7.8, 0, 3.3], k: 0.75}, rays: 0.3,
  pop: popAt(t, W('2:sustain'), 'TO FEED YOU', '#ffd84a'),
  cam: {...CLOSE(t, W('2:sustain'), W('3:At'), GX - 7.8, 3.3, -0.35)},
  cast: {elijah: ELI({x: GX - 7.8, z: 3.3, pose: 'stand', face: 'grin', look: 0.2})}}));

// ===== 3. At the town gate, he finds her. (Elijah walks up to the gate; she is bent over by the wall)
sh(W('3:At'), (t) => field({coc: 2, ref: '1 KINGS 17:10',
  pop: popAt(t, W('3:gate'), 'THE TOWN GATE', '#ffd84a'),
  cam: {pos: kf(t, [[W('3:At'), [GX - 3.6, 2.0, 10.5]], [W('3:Picking'), [GX - 3.0, 1.8, 9.0]]]), look: [GX - 1.4, 1.6, 0.0], fov: 48},
  cast: {elijah: ELI({x: lerp(GX - 6.0, EG.x, k01(t, W('3:At'), W('3:Picking'))), z: lerp(3.0, EG.z, k01(t, W('3:At'), W('3:Picking'))), motion: after(t, W('3:Picking') - 0.1) ? 'none' : 'walk', face: 'calm', look: 0.5}),
    widow: WID({x: WG.x, z: WG.z, pose: 'bend', face: 'sad', look: -0.2})}}));
// ===== 3b. Picking up sticks. (close on her, bending for sticks)
sh(W('3:Picking'), (t) => field({coc: 9,
  pop: popAt(t, W('3:Picking'), 'PICKING UP STICKS', '#ffffff'),
  cam: {pos: kf(t, [[W('3:Picking'), [WG.x + 0.5, 1.25, WG.z + 3.2]], [W('4:Bring'), [WG.x + 0.45, 1.2, WG.z + 2.8]]]), look: [WG.x + 0.1, 0.85, WG.z], fov: 42, roll: 2},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: after(t, W('3:sticks')) ? 'carry' : 'bend', item: after(t, W('3:sticks')) ? 'sticks' : '', face: 'sad', look: 0.1})}}));

// ===== 4. [elijah] Bring me, I pray thee, a morsel of bread. (close: Elijah asks, hand out)
sh(W('4:Bring'), (t) => field({coc: 10, ref: '1 KINGS 17:11',
  pop: popAt(t, W('4:bread'), 'BREAD?', '#ffffff'),
  cam: {...CLOSE(t, W('4:Bring'), W('5:I'), EG.x, EG.z, -0.4), roll: -2},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'give', face: 'calm', talk: talk(t), look: 0.4})}}));
// ===== 5. [widow] I have not a cake, (close: her)
sh(W('5:I'), (t) => field({coc: 10, ref: '1 KINGS 17:12',
  pop: popAt(t, W('5:cake'), 'NO BREAD', '#9fb4ff'),
  cam: {...CLOSE(t, W('5:I'), W('5:handful'), WG.x, WG.z, 0.4), roll: 2},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'sad', talk: talk(t), look: -0.4})}}));
// ===== 5b. but an handful of meal in a barrel, (looking down into the jar: a handful of flour at the bottom)
sh(W('5:handful'), (t) => base({coc: 6, meal: 0,
  pop: popAt(t, W('5:handful'), 'A HANDFUL OF FLOUR', '#ffffff'),
  cam: {pos: kf(t, [[W('5:handful'), [JAR.x, 2.25, JAR.z + 0.5]], [W('5:and'), [JAR.x, 2.05, JAR.z + 0.4]]]), look: [JAR.x, 0.1, JAR.z - 0.02], fov: 40}, cast: {}}));
// ===== 5c. and a little oil. (the little cruse on the table)
sh(W('5:and'), (t) => base({coc: 9,
  pop: popAt(t, W('5:oil'), 'A LITTLE OIL', '#ffd84a'),
  cam: {pos: kf(t, [[W('5:and'), [CRUSE[0] + 0.2, 0.95, CRUSE[2] + 1.3]], [W('6:I'), [CRUSE[0] + 0.15, 0.9, CRUSE[2] + 1.05]]]), look: [CRUSE[0], 0.66, CRUSE[2]], fov: 40, roll: -2}, cast: {}}));

// ===== 6. [widow] I am gathering two sticks, (two-shot at the gate: she holds up the sticks)
sh(W('6:I'), (t) => field({coc: 4,
  pop: popAt(t, W('6:two'), 'TWO STICKS', '#ffd84a'),
  cam: {pos: kf(t, [[W('6:I'), [GX - 1.7, 1.55, 6.3]], [W('6:for'), [GX - 1.7, 1.52, 5.7]]]), look: [GX - 1.7, 1.2, 1.0], fov: 46},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'stand', face: 'calm', look: 0.5}), widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'sad', talk: talk(t), look: -0.5})}}));
// ===== 6b. for me and my son, (her house: the thin little boy waiting at the door)
sh(W('6:for'), (t) => street({coc: 6,
  pop: popAt(t, W('6:son'), 'HER SON', '#ffffff'),
  cam: {pos: kf(t, [[W('6:for'), [0.4, 1.15, 4.6]], [W('6:that'), [0.35, 1.1, 4.0]]]), look: [0.1, 0.85, 0.7], fov: 42},
  cast: {boy: BOY({x: 0.1, z: 0.7, pose: 'cross', face: 'sad', look: 0.2})}}));
// ===== 6c. that we may eat it, and die. (close: her, tears)
sh(W('6:that'), (t) => field({coc: 11,
  pop: popAt(t, W('6:die'), 'AND DIE', '#ff6a4a'),
  shake: shakeAt(t, W('6:die'), 3, 0.3),
  cam: {...CLOSE(t, W('6:that'), W('7:But'), WG.x, WG.z, -0.35), roll: -2},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'cry', talk: talk(t), look: -0.3})}}));

// ===== 7. But here's the weird part. (freeze + gray + "?")
sh(W('7:But'), (t) => ({...field({coc: 11,
  cam: {pos: [WG.x - 0.28, 1.45, WG.z + 2.5], look: [WG.x, 1.28, WG.z], fov: 40, roll: -2},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'cry', look: -0.3})}}),
  freeze: W('7:But') - 0.02, gray: 1, question: k01(t, W('7:weird'), W('7:weird') + 0.6)}));
// ===== 8. God said he'd told a widow to feed Elijah. (Elijah, puzzled, the memory of the gold light)
sh(W('8:God'), (t) => field({coc: 10, sepia: 1,
  holy: {at: [EG.x, 0, EG.z], k: 0.6},
  pop: popAt(t, W('8:told'), 'A WIDOW WILL FEED YOU', '#ffd84a', 99, 'GOD SAID'),
  cam: {...CLOSE(t, W('8:God'), W('8:But'), EG.x, EG.z, 0.4)},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'pointUp', face: 'worried', look: 0.3})}}));
// ===== 8b. But she has nothing. (her empty hands)
sh(W('8:But'), (t) => field({coc: 10,
  pop: popAt(t, W('8:nothing'), 'NOTHING', '#9fb4ff'),
  cam: {...CLOSE(t, W('8:But'), W('8:And'), WG.x, WG.z, 0.4), roll: 2},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: 'shrug', face: 'sad', look: -0.4})}}));
// ===== 8c. And she's not even from Israel. (wide: the foreign town's gate)
sh(W('8:And'), (t) => field({coc: 0, ref: 'LUKE 4:26',
  pop: popAt(t, W('8:Israel'), 'NOT FROM ISRAEL', '#ff8a3a'),
  cam: {pos: kf(t, [[W('8:And'), [GX - 1.2, 2.0, 11.5]], [W('8:lives'), [GX - 1.4, 2.6, 13.0]]]), look: [GX - 1.0, 2.3, -1.5], fov: 50},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'stand', face: 'calm', look: 0.5}), widow: WID({x: WG.x, z: WG.z, pose: 'stand', face: 'sad', look: -0.5})}}));
// ===== 8d. She lives in Sidon, Queen Jezebel's homeland. (her town: the tall house)
sh(W('8:lives'), (t) => street({coc: 0, ref: '1 KINGS 16:31',
  pop: popAt(t, W('8:Sidon'), 'SIDON', '#ffd84a', W('8:Queen')) ?? popAt(t, W('8:Queen'), "JEZEBEL'S HOMELAND", '#ff6a4a'),
  cam: {pos: kf(t, [[W('8:lives'), [2.4, 2.2, 13.0]], [W('9:And'), [2.0, 2.0, 11.2]]]), look: [0.3, 2.8, -1], fov: 50},
  cast: {boy: BOY({x: 0.1, z: 0.7, pose: 'cross', face: 'sad', look: 0.2})}}));

// ===== 9. And Elijah still says, (close: Elijah, determined)
sh(W('9:And'), (t) => field({coc: 10,
  cam: {...CLOSE(t, W('9:And'), W('10:Make'), EG.x, EG.z, -0.4), roll: -2},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'stand', face: 'determined', look: 0.4})}}));
// ===== 10. [elijah] Make me thereof a little cake first. (he points: me first)
sh(W('10:Make'), (t) => field({coc: 10, ref: '1 KINGS 17:13',
  pop: popAt(t, W('10:first'), 'ME FIRST', '#ffd84a'),
  cam: {...CLOSE(t, W('10:Make'), W('10:first'), EG.x, EG.z, -0.3)},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'point', face: 'calm', talk: talk(t), look: 0.4})}}));
// ===== 10b. first. (her, shocked)
sh(W('10:first'), (t) => field({coc: 10,
  shake: shakeAt(t, W('10:first') + 0.1, 3, 0.3),
  cam: {...CLOSE(t, W('10:first'), W('11:The'), WG.x, WG.z, 0.45), roll: 3},
  cast: {widow: WID({x: WG.x, z: WG.z, pose: 'scared', face: 'shock', look: -0.4})}}));
// ===== 11. [elijah] The barrel of meal shall not waste, (two-shot, gold light, he points up)
sh(W('11:The'), (t) => field({coc: 4, ref: '1 KINGS 17:14',
  holy: {at: [EG.x + 0.8, 0, EG.z - 0.2], k: k01(t, W('11:The'), W('11:waste')) * 0.6},
  pop: popAt(t, W('11:waste'), "THE FLOUR WON'T RUN OUT", '#ffd84a'),
  cam: {pos: kf(t, [[W('11:The'), [GX - 1.7, 1.55, 6.1]], [W('11:neither'), [GX - 1.7, 1.52, 5.5]]]), look: [GX - 1.7, 1.2, 1.0], fov: 46},
  cast: {elijah: ELI({x: EG.x, z: EG.z, pose: 'pointUp', face: 'grin', talk: talk(t), look: 0.5}), widow: WID({x: WG.x, z: WG.z, pose: 'carry', item: 'sticks', face: 'worried', look: -0.5})}}));
// ===== 11b. neither shall the cruse of oil fail. (the cruse on her table, sparkling)
sh(W('11:neither'), (t) => base({coc: 9,
  pop: popAt(t, W('11:fail'), "THE OIL WON'T FAIL", '#ffd84a'),
  sparkle: {at: [CRUSE[0], 0.85, CRUSE[2]], k: k01(t, W('11:cruse'), W('11:cruse') + 1.2), s: 0.7},
  cam: {pos: kf(t, [[W('11:neither'), [CRUSE[0] - 0.2, 1.0, CRUSE[2] + 1.4]], [W('12:So'), [CRUSE[0] - 0.15, 0.95, CRUSE[2] + 1.1]]]), look: [CRUSE[0], 0.68, CRUSE[2]], fov: 40, roll: 2}, cast: {}}));

// ===== 12. So she bakes her last little cake, (her house: she bends at the clay oven, fire)
sh(W('12:So'), (t) => base({coc: 4, ref: '1 KINGS 17:15',
  pop: popAt(t, W('12:last'), 'HER LAST CAKE', '#ffd84a'),
  cam: {pos: kf(t, [[W('12:So'), [OVEN.x - 0.75, 1.35, OVEN.z + 3.9]], [W('12:and'), [OVEN.x - 0.75, 1.3, OVEN.z + 3.4]]]), look: [OVEN.x - 0.65, 0.85, OVEN.z + 0.2], fov: 46},
  cast: {widow: WID({x: OVEN.x - 1.05, z: OVEN.z + 0.35, pose: 'bend', face: 'sad', look: 0.4})}}));
// ===== 12b. and gives it away. (at the gate, she hands Elijah the cake)
sh(W('12:and'), (t) => field({coc: 4,
  pop: popAt(t, W('12:away'), 'GIVES IT AWAY', '#ffd84a'),
  cam: {pos: kf(t, [[W('12:and'), [GX - 1.75, 1.55, 6.0]], [W('13:Then'), [GX - 1.75, 1.52, 5.5]]]), look: [GX - 1.75, 1.2, 1.0], fov: 46},
  cast: {widow: WID({x: EG.x + 0.05, z: EG.z, pose: 'give', item: 'cake', face: 'calm', look: 0.5}), elijah: ELI({x: WG.x - 0.2, z: WG.z, pose: 'welcome', face: 'grin', look: -0.5})}}));

// ===== 13. Then she reaches into the barrel. (her house: she reaches into the jar)
sh(W('13:Then'), (t) => base({coc: 4, meal: 0, ref: '1 KINGS 17:16',
  cam: {pos: kf(t, [[W('13:Then'), [JAR.x - 0.6, 1.5, JAR.z + 3.6]], [W("13:There's"), [JAR.x - 0.6, 1.45, JAR.z + 3.0]]]), look: [JAR.x - 0.55, 1.0, JAR.z], fov: 44},
  cast: {widow: WID({x: JAR.x - 0.75, z: JAR.z + 0.4, pose: 'reach', face: 'worried', look: 0.5})}}));
// ===== 13b. There's flour. (down into the jar: full of flour, sparkle)
sh(W("13:There's"), (t) => base({coc: 6, meal: sstep(k01(t, W("13:There's"), W('13:flour') + 0.4)),
  pop: popAt(t, W('13:flour'), 'FLOUR!', '#ffd84a'),
  sparkle: {at: [JAR.x, 0.95, JAR.z], k: k01(t, W('13:flour'), W('13:flour') + 1.0), s: 0.6},
  cam: {pos: kf(t, [[W("13:There's"), [JAR.x, 2.25, JAR.z + 0.5]], [W('13:next'), [JAR.x, 2.1, JAR.z + 0.42]]]), look: [JAR.x, 0.3, JAR.z - 0.02], fov: 40}, cast: {}}));
// ===== 13c. The next day, still flour. (dawn light: she lifts a full bowl out, Elijah and the boy watch)
sh(W('13:next'), (t) => base({coc: 3, mood: 'roomDawn', meal: 1,
  pop: popAt(t, W('13:next'), 'THE NEXT DAY', '#ffffff', W('13:still')) ?? popAt(t, W('13:still'), 'STILL FLOUR', '#ffd84a'),
  cam: {pos: kf(t, [[W('13:next'), [JAR.x - 1.85, 1.6, JAR.z + 6.6]], [W('13:Every'), [JAR.x - 1.85, 1.55, JAR.z + 6.0]]]), look: [JAR.x - 1.85, 1.05, JAR.z + 0.6], fov: 46},
  cast: {widow: WID({x: JAR.x - 0.75, z: JAR.z + 0.4, pose: 'carry', item: 'bowl', face: 'laugh', look: -0.4}), boy: BOY({x: JAR.x - 2.0, z: JAR.z + 0.9, pose: 'armsUp', face: 'laugh', look: 0.5}),
    elijah: ELI({x: JAR.x - 2.9, z: JAR.z + 0.6, pose: 'stand', face: 'grin', look: 0.5})}}));
// ===== 13d. Every day. (counter: the days tick by, the boy eats)
sh(W('13:Every'), (t) => {
  const k = k01(t, W('13:Every') - 0.1, W('14:A') - 0.1);
  const n = 3 + Math.floor(sstep(k) * 97);
  return base({coc: 9, meal: 1,
    counter: {n, label: 'DAYS', k: 0.3 + k * 2},
    cam: {...CLOSE(t, W('13:Every'), W('14:A'), JAR.x - 1.7, JAR.z + 0.9, 0.3), look: [JAR.x - 1.7, 0.85, JAR.z + 0.9]},
    cast: {boy: BOY({x: JAR.x - 1.7, z: JAR.z + 0.9, pose: 'give', item: 'cake', face: 'laugh', look: 0.3})}});
});

// ===== 14. A prophet asked a starving widow for her last meal. (the table: cakes for all three, warm lamps)
sh(W('14:A'), (t) => base({coc: 4, meal: 1, cakes: 1,
  cam: {pos: kf(t, [[W('14:A'), [0.22, 1.6, 4.6]], [W('14:And'), [0.22, 1.56, 4.1]]]), look: [0.22, 1.1, -1.4], fov: 46},
  cast: {elijah: ELI({x: -0.7, z: -1.35, pose: 'give', item: 'cake', face: 'grin', look: 0.5}), widow: WID({x: 1.15, z: -1.45, pose: 'welcome', face: 'grin', look: -0.4}), boy: BOY({x: 0.25, z: -1.25, pose: 'cheer', face: 'laugh', look: 0.3})}}));
// ===== 14b. And it was never her last meal again. (close on her, then a slow pull back)
sh(W('14:And'), (t) => {
  const k = sstep(k01(t, W('14:And'), END));
  return base({coc: lerp(9, 2, k), meal: 1, cakes: 1, rays: 0.35,
    pop: popAt(t, W('14:never'), 'NEVER AGAIN', '#ffd84a'),
    cam: {pos: lerp3([1.45, 1.45, 1.1], [0.12, 1.95, 5.4], k), look: lerp3([1.15, 1.28, -1.45], [0.12, 1.1, -1.4], k), fov: 44},
    cast: {elijah: ELI({x: -0.7, z: -1.35, pose: 'give', item: 'cake', face: 'grin', look: 0.5}), widow: WID({x: 1.15, z: -1.45, pose: 'welcome', face: 'laugh', look: -0.4}), boy: BOY({x: 0.25, z: -1.25, pose: 'cheer', face: 'laugh', look: 0.3})}});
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
class ZarWorld {
  root = new THREE.Group();
  groups: Record<string, THREE.Group> = {};
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  zz: THREE.Sprite[] = [];
  notes: THREE.Sprite[] = [];
  shaft: THREE.Mesh; pool: THREE.Mesh; bar: THREE.Mesh; donkey!: THREE.Mesh;
  meal!: THREE.Mesh; mealR!: (y: number) => number; bread: THREE.Mesh[] = []; flames: THREE.Mesh[] = []; fireHalo!: THREE.Sprite;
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
    { // NEW: the prophet's bed under the window (frame, mattress, striped blanket, pillow) + a stool + a low stool in the street
      const tw = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
      const wood = tw({map: planks('#8a5a34', '#2a160b', 3, 57, [1, 1])});
      const {x, z, top} = BED;
      box(room, 2.3, 0.36, 1.05, wood, x, 0.18, z);
      for (const sx of [-1.12, 1.12]) box(room, 0.1, 0.62, 1.1, wood, x + sx, 0.31, z);
      box(room, 2.15, 0.16, 0.95, tw({color: '#f1e2c0'}), x, top - 0.08, z);
      const bc = document.createElement('canvas'); bc.width = 256; bc.height = 128; const bg = bc.getContext('2d')!;
      bg.fillStyle = '#c2453f'; bg.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 8; i++) { bg.fillStyle = ['#f2b92b', '#2f5ba0', '#f3e3c3'][i % 3]; bg.fillRect(i * 32 + 8, 0, 10, 128); }
      const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace;
      box(room, 1.3, 0.06, 1.0, tw({map: btex}), x + 0.35, top + 0.01, z + 0.02);
      const pil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), tw({color: '#e8d7b0'})); pil.scale.set(1.0, 0.35, 1.3); pil.position.set(x - 0.82, top + 0.06, z); pil.castShadow = true; room.add(pil);
      box(street, 0.55, 0.45, 0.45, tw({map: planks('#9a6a3a', '#2a160b', 2, 19, [1, 1])}), SEAT.x, 0.225, SEAT.z - 0.5);
    }
    { // NEW: the widow's meal jar (lathe clay jar, flour surface st.meal), the oil cruse on the table, the clay oven with fire
      const tw = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
      const prof = [[0.02, 0], [0.25, 0.03], [0.36, 0.3], [0.38, 0.5], [0.32, 0.78], [0.24, 0.9], [0.27, 0.95]];
      const jar = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24), tw({color: '#b8623a', side: THREE.DoubleSide}));
      jar.position.set(JAR.x, 0, JAR.z); jar.castShadow = true; room.add(jar);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 6, 24), tw({color: '#e8b84a'})); band.rotation.x = Math.PI / 2; band.position.set(JAR.x, 0.5, JAR.z); room.add(band);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshLambertMaterial({color: '#3a1e10', side: THREE.DoubleSide})); inner.rotation.x = -Math.PI / 2; inner.scale.setScalar(0.25); inner.position.set(JAR.x, 0.04, JAR.z); room.add(inner);
      const meal = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), tw({color: '#f3e6c4'})); meal.position.set(JAR.x, 0.05, JAR.z); room.add(meal);
      this.meal = meal; this.mealR = (y: number) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const k = (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]); return lerp(prof[i - 1][0], prof[i][0], k); } return 0.24; };
      const cprof = [[0.01, 0], [0.09, 0.01], [0.12, 0.08], [0.1, 0.16], [0.04, 0.22], [0.04, 0.27], [0.06, 0.29]];
      const cruse = new THREE.Mesh(new THREE.LatheGeometry(cprof.map(([r, y]) => new THREE.Vector2(r, y)), 18), tw({color: '#2f7f6a', side: THREE.DoubleSide}));
      cruse.position.set(...CRUSE); cruse.castShadow = true; room.add(cruse);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), tw({color: '#2f7f6a'})); handle.position.set(CRUSE[0] + 0.09, CRUSE[1] + 0.17, CRUSE[2]); handle.rotation.z = -Math.PI / 2; room.add(handle);
      // table bread: hidden until the last scene (st.cakes)
      room.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && Math.abs(m.position.y - 0.62) < 0.02 && Math.abs(m.position.z + 2.2) < 0.05) this.bread.push(m); });
      room.children.forEach((c) => { const m = c as THREE.Mesh; if (m.isMesh && Math.abs(m.position.y - 0.63) < 0.02 && Math.abs(m.position.z + 2.0) < 0.05) m.visible = false; });
      // clay oven (dome with a dark mouth facing +z) + fire
      const ov = new THREE.Mesh(new THREE.SphereGeometry(0.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), tw({color: '#b06a40'})); ov.scale.y = 1.15; ov.position.set(OVEN.x, 0, OVEN.z); ov.castShadow = true; room.add(ov);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({color: '#1a0a04'})); mouth.position.set(OVEN.x, 0.24, OVEN.z + 0.585); room.add(mouth);
      const fire = new THREE.Group(); fire.position.set(OVEN.x, 0.1, OVEN.z + 0.6); room.add(fire);
      for (const [dx, h, c] of [[-0.07, 0.22, [1.0, 0.45, 0.1]], [0.06, 0.18, [1.0, 0.6, 0.15]], [0, 0.28, [1.0, 0.8, 0.3]]] as [number, number, V3][]) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, h, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(...c).multiplyScalar(2.2)})); f.position.set(dx, h / 2, 0.01); f.layers.set(NOINK); fire.add(f); this.flames.push(f);
      }
      const fh = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: 0xff9a3a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending})); fh.scale.set(1.1, 1.1, 1); fh.position.set(0, 0.15, 0.05); fh.layers.set(NOINK); fire.add(fh); this.fireHalo = fh;
    }
    const field = new THREE.Group(); this.groups.field = field;
    { // NEW: wheat field (reaped patch around the origin, standing wheat around it), the road along z 3.2, Mount Carmel ground at x 62
      const tw = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), tw({map: (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!;
        g.fillStyle = '#d2a868'; g.fillRect(0, 0, 512, 512); let sd = 3; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
        for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,110,60,0.25)' : 'rgba(240,210,150,0.3)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 40, 8 + r() * 16, r() * 3, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(90,55,30,0.75)'; g.lineWidth = 3; // drought cracks
        for (let i = 0; i < 46; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
        const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(90, 90); return tx; })()}));
      gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; field.add(gr);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 2.4), tw({color: '#e2c896'})); road.rotation.x = -Math.PI / 2; road.position.set(30, 0.01, 3.2); road.receiveShadow = true; field.add(road);
      const yard = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), tw({color: '#e0c390'})); yard.rotation.x = -Math.PI / 2; yard.position.set(GX, 0.012, 0.2); yard.receiveShadow = true; field.add(yard);
      const hillM = tw({color: '#b89a68'}), carM = tw({color: '#9a8a62'});
      for (const [x, z, s] of [[-120, -200, 60], [-30, -230, 50], [70, -260, 70], [-160, -120, 55]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 12), hillM); h.scale.y = 0.35; h.position.set(x, 0, z); field.add(h); }
      const mt = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 14), carM); mt.scale.set(1.6, 0.5, 1); mt.position.set(140, -4, -110); field.add(mt);
      const rockM = tw({color: '#a89a86'});
      for (const [x, z, s] of [[-6, -4, 0.9], [9, -5.5, 0.7], [16, -3.0, 0.6], [21, -6, 1.1], [GX + 9, -0.5, 0.8], [GX - 12, -1.2, 0.7]]) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); r.scale.y = 0.7; r.position.set(x, s * 0.45, z); r.castShadow = true; field.add(r); }
      // dead trees: bare trunk + crooked branches, no leaves
      const deadM = tw({color: '#6a4a32'});
      const dead = (x: number, z: number, h: number) => {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, h, 7), deadM); tr.position.set(x, h / 2, z); tr.rotation.z = 0.06; tr.castShadow = true; field.add(tr);
        for (const [a, l, y] of [[0.8, 1.1, 0.75], [-0.9, 0.9, 0.6], [0.3, 0.8, 0.95], [-0.4, 0.7, 0.85]]) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, l, 5), deadM); br.position.set(x + Math.sin(a) * l * 0.45, h * y + Math.cos(a) * l * 0.4, z); br.rotation.z = -a; br.castShadow = true; field.add(br); }
      };
      dead(2, -2.5, 2.6); dead(12, -3.5, 3.0); dead(GX - 6.5, -1.2, 2.8); dead(GX + 7, -1.8, 2.4); dead(-8, -6, 2.4);
      // dry shrubs
      const shrubM = tw({color: '#9a7a4a'});
      for (const [x, z] of [[-2, 0.8], [6, 0.6], [10, 0.9], [17, 1.0], [22, -0.6], [GX - 9, 0.5], [GX + 5, 0.9]] as [number, number][]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), shrubM); b.scale.y = 0.55; b.position.set(x, 0.15, z); field.add(b); }
      // the gate of Zarephath: mud-brick wall along z -3 with an arched gate at GX, two towers, houses behind
      const wallM = tw({color: '#b8957a'}), towM = tw({color: '#a8876c'}), trimM = tw({color: '#7a5a42'}), darkM = new THREE.MeshBasicMaterial({color: '#24140c'});
      const WZ = -3, WH = 4.4, WD = 1.5, GAP = 2.4, GH = 3.2;
      box(field, 20, WH, WD, wallM, GX - GAP / 2 - 10, WH / 2, WZ); box(field, 20, WH, WD, wallM, GX + GAP / 2 + 10, WH / 2, WZ);
      box(field, GAP, WH - GH, WD, wallM, GX, GH + (WH - GH) / 2, WZ);
      box(field, GAP + 0.3, 0.22, WD + 0.1, trimM, GX, GH + 0.1, WZ + 0.02);
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(GAP, GH), darkM); hole.position.set(GX, GH / 2, WZ - 0.3); field.add(hole);
      for (const sx of [-1, 1]) {
        box(field, 2.6, 6.2, 2.6, towM, GX + sx * (GAP / 2 + 1.3), 3.1, WZ + 0.3);
        for (let k = 0; k < 3; k++) box(field, 0.6, 0.5, 0.6, towM, GX + sx * (GAP / 2 + 0.5 + k * 0.8), 6.45, WZ + 1.35);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.8), darkM); win.position.set(GX + sx * (GAP / 2 + 1.3), 4.6, WZ + 1.61); field.add(win);
      }
      for (let x = GX - 20; x <= GX + 20; x += 1.2) if (Math.abs(x - GX) > 3.6) box(field, 0.6, 0.45, 0.4, wallM, x, WH + 0.22, WZ + 0.55);
      const hc = ['#c9a88a', '#b89880', '#d4b898', '#ae8e74'];
      [[-9, -8, 6], [-4, -9.5, 7], [4, -8.5, 6.5], [9, -10, 7.5], [14, -8, 5.8], [-14, -9, 6.2]].forEach(([dx, z, h], i) => box(field, 3.6, h, 3.6, tw({color: hc[i % 4]}), GX + dx, h / 2, z));
      // sticks lying by the gate
      for (const [x, z, r] of [[GX - 0.2, 1.7, 0.4], [GX + 0.7, 1.2, -0.9], [GX - 1.8, 0.2, 1.2], [GX + 1.3, 0.6, 0.2], [GX - 0.6, -0.4, 2.2]] as [number, number, number][]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.9, 5), deadM); st.rotation.set(Math.PI / 2, 0, r); st.position.set(x, 0.03, z); field.add(st); }
    }
    { // NEW: 2D inked donkey card (from Lepers), faces the camera
      const c = document.createElement('canvas'); c.width = 320; c.height = 256; const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = '#1e1410';
      const col = '#8a8478', mane = '#4a4038';
      g.fillStyle = col; for (const [lx, ly] of [[100, 150], [124, 150], [206, 150], [228, 150]]) { g.beginPath(); g.roundRect(lx - 9, ly, 18, 234 - ly, 6); g.fill(); g.stroke(); g.fillStyle = '#2a1a12'; g.fillRect(lx - 10, 226, 20, 10); g.fillStyle = col; }
      g.beginPath(); g.ellipse(162, 130, 84, 44, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(76, 120); g.quadraticCurveTo(52, 150, 58, 196); g.lineWidth = 12; g.strokeStyle = mane; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#1e1410';
      g.beginPath(); g.moveTo(224, 112); g.lineTo(250, 50); g.lineTo(280, 52); g.lineTo(254, 136); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(280, 62, 34, 18, 0.5, 0, 7); g.fill(); g.stroke();
      for (const ex of [258, 270]) { g.beginPath(); g.ellipse(ex, 22, 8, 22, -0.2, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#e8e2d8'; g.beginPath(); g.ellipse(298, 72, 12, 9, 0.5, 0, 7); g.fill();
      g.fillStyle = '#1e1410'; g.beginPath(); g.arc(276, 54, 5, 0, 7); g.fill();
      g.fillStyle = '#c23a3a'; g.fillRect(126, 86, 74, 30); g.strokeRect(126, 86, 74, 30);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const w = 2.0, h = (w * 256) / 320; const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
      this.donkey = new THREE.Mesh(geo, cardShade(new THREE.MeshLambertMaterial({map: tx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})));
      this.donkey.layers.set(NOINK); this.donkey.castShadow = true; field.add(this.donkey);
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
    const lk = st.cam.look;
    this.sun.position.set(gp.x + lk[0] + spos[0], gp.y + spos[1], gp.z + lk[2] + spos[2]);
    this.sun.target.position.set(gp.x + lk[0], gp.y, gp.z + lk[2]);
    this.sun.intensity = 1;
    // window sky: day
    const ru = this.groups.room.userData; (ru.sky.material as THREE.MeshBasicMaterial).map = st.mood === 'room' ? ru.night : ru.dawn;
    const dk = st.donkey; this.donkey.visible = !!dk;
    if (dk) this.donkey.position.set(dk.x, Math.abs(Math.sin(dk.walk * 9)) * 0.05, dk.z);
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
    { const lv = st.meal ?? 0; const y = lerp(0.07, 0.82, lv); const r = this.mealR(y) * 0.97; this.meal.position.y = y - 0.02; this.meal.scale.set(r * (lv > 0.02 ? 1 : 0.55), lerp(0.06, 0.12, lv), r * (lv > 0.02 ? 1 : 0.55)); }
    this.bread.forEach((b) => (b.visible = !!st.cakes));
    this.flames.forEach((f, i) => f.scale.set(1, 1 + 0.25 * Math.sin(t * 19 + i * 2.1) + 0.1 * Math.sin(t * 31 + i), 1));
    this.fireHalo.material.opacity = 0.55 + 0.1 * Math.sin(t * 23);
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
    const wl = st.loc === 'room' ? new THREE.Vector3(0, 2.4, -0.5) : new THREE.Vector3(st.cam.look[0], 2.4, st.cam.look[2]);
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
    if (st.donkey) { const p = new THREE.Vector3(); cam.getWorldPosition(p); const wp = new THREE.Vector3(); this.donkey.getWorldPosition(wp); this.donkey.rotation.y = Math.atan2(p.x - wp.x, p.z - wp.z); }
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
  const world = useMemo(() => new ZarWorld(), []);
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
  fx.grade.set(s.mood === 'night' ? GRADE_NIGHT : GRADE_GOLD);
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

export const ZarephathEp: React.FC = () => {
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
