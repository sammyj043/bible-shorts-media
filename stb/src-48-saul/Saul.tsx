// Episode 48: Saul hides among the stuff (1 Samuel 9:1-10:24), ~55 s, Formula v3. Engine = Pot.tsx (Abigail engine) minus the pot/vine/fire.
// Sets: Mamre camp = Kish's farm; open desert at x ~ -14 = the road where Samuel meets Saul (anointing at dawn); x ~ 22 = Mizpeh
// assembly with Samuel's stone, tents, banners and NEW pile of stuff (crates, sacks, rolled rugs, jars) that Saul hides behind.
// toon2 item NEW: horn / hornPour (anointing oil).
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
import {buildMamre} from './locations15';
import {twoTone} from './shade';
import timing from '../../public/episodes/48-saul/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/48-saul/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const SAUL_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = SAUL_FRAMES / 30;
const gH = (x: number, z: number) => groundH(x, z);
// ---------------- set constants ----------------
// FARM = the Mamre camp at the origin (Kish's tents). ROAD = open desert at x ~ -14. MZ = Mizpeh assembly out at x ~ 22.
const KI = {x: 0.9, z: 1.6};                         // Kish at home
const SA = {x: -0.5, z: 1.9};                        // Saul at home
const SV = {x: -1.5, z: 2.3};                        // the servant
const UN = {x: 1.0, z: 1.8};                         // Saul's uncle (homecoming)
const PEN = {x: -3.2, z: 2.6};                       // where the donkeys start
const RDZ = 7.0;                                     // the road line (z)
const SM = {x: -12.0, z: 7.2};                       // Samuel on the road
const AN = {x: -14.6, z: 7.0};                       // anointing spot (Samuel stands here, Saul kneels right of him)
const MZ = {x: 22, z: 5};                            // Mizpeh
const SMZ = {x: 20.6, z: 3.1};                       // Samuel on his stone at Mizpeh
const BAG = {x: 24.9, z: 3.3};                       // the pile of stuff
const SH = {x: 25.15, z: 2.55};                      // Saul hiding behind the pile
const CR: [number, number][] = [[18.4, 6.2], [19.5, 7.0], [20.7, 6.4], [21.9, 7.2], [23.0, 6.3], [24.0, 7.1], [22.6, 5.4], [19.6, 5.3]];

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  saul: {body: '#2f6fa8', body2: '#e8dcc0', long: 1.3, belt: '#d8a83a', hair: '#1a1210'} as Costume,
  servant: {body: '#c8843a', long: 1.2, belt: '#5a3010', bandana: '#3a8a5a', hair: '#2a1a12'} as Costume,
  kish: {body: '#7a5a3a', long: 1.5, belt: '#3a2210', wrap: '#e8dcc0', beard: '#d8d0c8', old: true} as Costume,
  uncle: {body: '#5a6a3a', long: 1.4, belt: '#2a2a14', hood: '#8a6a4a', beard: '#4a3a2a'} as Costume,
  samuel: {body: '#ece4d0', body2: '#7a5a3a', stripes: true, long: 1.7, belt: '#3a5a8a', beard: '#e8e4dc', hair: '#e8e4dc', old: true} as Costume,
  p1: {body: '#8a6a4a', long: 1.4, belt: '#3a2210', hood: '#6a4a2a', beard: '#2a1c14'} as Costume,
  p2: {body: '#5a6a3a', long: 1.4, belt: '#2a2a14', hair: '#3a2414', goatee: '#3b2a20'} as Costume,
  p3: {body: '#8a4a5a', long: 1.4, belt: '#3a1a20', hood: '#c9a678', mustache: '#3a2a20'} as Costume,
  p4: {body: '#4a5a7a', long: 1.4, belt: '#1a2a3a', hair: '#1a1210', beard: '#1a1210'} as Costume,
  p5: {body: '#9a7a4a', long: 1.4, belt: '#4a3010', hood: '#8a5a3a'} as Costume,
  p6: {body: '#6a4a6a', long: 1.4, belt: '#2a1a2a', hair: '#4a2a14', beard: '#4a2a14'} as Costume,
  p7: {body: '#3a6a5a', long: 1.4, belt: '#1a3a2a', bandana: '#c8843a', goatee: '#2a1c14'} as Costume,
  p8: {body: '#a85a3a', long: 1.4, belt: '#4a2010', hood: '#5a6a3a', mustache: '#2a1c14'} as Costume,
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
  holy?: number; holyAt?: [number, number];
  lt?: number; popY?: number;
  dk?: DkSt[];
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'farm', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});
const TALL = 1.15;
const SAUL = (o: Partial<CastSt> = {}): CastSt => ({...SA, pose: 'stand', face: 'calm', seed: 4, look: 0.3, scale: TALL, ...o});
const SERV = (o: Partial<CastSt> = {}): CastSt => ({...SV, pose: 'stand', face: 'calm', seed: 6, look: 0.4, ...o});
const KISH = (o: Partial<CastSt> = {}): CastSt => ({...KI, pose: 'stand', face: 'calm', seed: 2, look: -0.5, flip: true, ...o});
const SAM = (o: Partial<CastSt> = {}): CastSt => ({...SMZ, y: 0.32, pose: 'stand', face: 'calm', seed: 9, look: 0.4, ...o});
const PK = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
// the Mizpeh crowd in front of Samuel's stone
const CROWD = (face: Face2 = 'calm', o: Partial<CastSt> = {}, faces?: Face2[], n = 8): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  PK.slice(0, n).forEach((k, i) => { const [x, z] = CR[i]; r[k] = {x, z, pose: 'stand', face: faces?.[i] ?? face, seed: 3 + i * 3, look: x < SMZ.x + 1 ? -0.3 : -0.5, flip: x > SMZ.x + 0.5, ...o}; });
  return r;
};
// donkeys: k = 0 at the pen, 1 = wandered off to -x
const DKS = (k: number, walk: number): DkSt[] => [0, 1, 2].map((i) => ({x: PEN.x - 0.6 * i - k * (6 + i), z: PEN.z + 0.9 * i - 0.4, ry: Math.PI + (i - 1) * 0.15, walk, load: false}));
const DKHOME = (): DkSt[] => [0, 1, 2].map((i) => ({x: PEN.x - 0.8 * i, z: PEN.z + 0.9 * i - 0.4, ry: 0.3 * i, walk: 0, load: false}));
const roadX = (k: number) => -19 + k * 5.2;                  // Saul + servant walking the road

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Israel picked its first king. (Mizpeh: the crowd searching, the pile of bags, Saul peeking over it)
sh(0, (t) => base({loc: 'mz', coc: 3, ref: '1 SAMUEL 10:22',
  pop: {text: 'FIRST KING', k: 0.3 + t, color: '#ffd84a'}, popY: 290,
  cam: {pos: kf(t, [[0, [BAG.x - 0.8, 1.8, BAG.z + 6.0]], [1.7, [BAG.x - 0.7, 1.75, BAG.z + 5.3]]]), look: [BAG.x - 0.5, 1.0, BAG.z], fov: 46, roll: -2},
  cast: {saul: {...SH, pose: 'kneel', face: 'scared', seed: 4, look: -0.6, scale: TALL}, samuel: SAM({face: 'worried', look: 0.6}),
    p1: {x: BAG.x - 1.5, z: BAG.z + 1.5, pose: 'shrug', face: 'worried', seed: 3, look: -0.5, flip: true}, p2: {x: BAG.x - 2.3, z: BAG.z + 2.4, pose: 'stand', face: 'worried', seed: 6, look: 0.6}}}));
// ===== 0b. He was hiding in the luggage. (close: Saul's head over the bags, eyes darting)
sh(W('0:He'), (t) => base({loc: 'mz', coc: 10, pop: popAt(t, W('0:hiding'), 'IN THE LUGGAGE', '#ffffff'), popY: 300,
  cam: {pos: kf(t, [[W('0:He'), [SH.x - 0.3, 1.55, SH.z + 3.6]], [W('1:You'), [SH.x - 0.25, 1.5, SH.z + 3.2]]]), look: [SH.x - 0.1, 1.15, SH.z], fov: 42, roll: 3},
  cast: {saul: {...SH, pose: 'kneel', face: 'scared', seed: 4, look: -0.3, scale: TALL}}}));
// ===== 1. You see, it starts with lost donkeys. (the farm: three donkeys wandering off into the desert)
sh(W('1:You'), (t) => {
  const k = k01(t, W('1:You'), W('1:Kish'));
  return base({coc: 0, ref: '1 SAMUEL 9:3', pop: popAt(t, W('1:lost'), 'LOST DONKEYS', '#ffd84a'), dk: DKS(0.2 + k * 0.8, 1),
    cam: {pos: kf(t, [[W('1:You'), [PEN.x - 2.0, 2.6, PEN.z + 8.0]], [W('1:Kish'), [PEN.x - 4.0, 2.2, PEN.z + 7.2]]]), look: [PEN.x - 3.0, 0.9, PEN.z], fov: 46, roll: 2},
    cast: {}});
});
// ===== 1b. Kish sends his son (Kish pointing out into the desert, Saul and the servant)
sh(W('1:Kish'), (t) => base({coc: 6, pop: popAt(t, W('1:Kish'), 'KISH', '#ffffff', W('1:Saul')),
  cam: {pos: kf(t, [[W('1:Kish'), [KI.x - 0.4, 1.6, KI.z + 4.6]], [W('1:Saul'), [KI.x - 0.5, 1.55, KI.z + 4.1]]]), look: [KI.x - 0.7, 1.15, KI.z], fov: 44, roll: -2},
  cast: {kish: KISH({pose: 'point', face: 'worried', flip: true, look: -0.6}), saul: SAUL({face: 'calm'})}}));
// ===== 1c. Saul to find them. (close: young Saul, eager)
sh(W('1:Saul'), (t) => base({coc: 11, pop: popAt(t, W('1:Saul'), 'SAUL', '#ffd84a'),
  cam: {...close(SA, 0.3, 2.7, W('1:Saul'), W('2:Saul'), t, 0.1, 0.35, 1.45), fov: 42, roll: 3},
  cast: {saul: SAUL({face: 'grin', pose: 'stand', motion: 'none'})}}));
// ===== 2. Saul is head and shoulders taller than everybody. (low angle: Saul towering over the servant and Kish)
sh(W('2:Saul'), (t) => base({coc: 4, ref: '1 SAMUEL 9:2', pop: {text: 'HEAD & SHOULDERS', sub: 'TALLER', k: k01(t, W('2:head'), W('2:head') + 0.6), color: '#ffd84a'}, popY: 340,
  cam: {pos: kf(t, [[W('2:Saul'), [SA.x + 0.1, 0.7, SA.z + 4.4]], [W('3:Three'), [SA.x + 0.2, 0.8, SA.z + 3.9]]]), look: [SA.x + 0.0, 1.55, SA.z], fov: 46, roll: -3},
  cast: {saul: SAUL({face: 'smug', scale: 1.22}), servant: SERV({x: SA.x - 0.95, face: 'shock', look: 0.6}), kish: KISH({x: SA.x + 1.0, face: 'calm', flip: true})}}));
// ===== 3. Three days. (walking the desert road, the sun sliding: DAY 1, 2, 3)
sh(W('3:Three'), (t) => {
  const k = k01(t, W('3:Three'), W('3:So'));
  const x = roadX(0.1 + k * 0.4);
  const d = Math.min(3, 1 + Math.floor(k * 3));
  return base({loc: 'road', coc: 3, pop: {text: `DAY ${d}`, k: 0.3 + (k * 3) % 1, color: '#ffd84a'}, popY: 290,
    cam: {pos: [x + 0.4, 2.0, RDZ + 6.2], look: [x + 0.2, 1.0, RDZ], fov: 46, roll: 2},
    cast: {saul: {x: x + 0.4, z: RDZ, pose: 'stand', motion: 'walk', face: k > 0.5 ? 'sad' : 'calm', seed: 4, look: 0.5, scale: TALL}, servant: {x: x - 0.6, z: RDZ + 0.3, pose: 'stand', motion: 'walk', face: k > 0.5 ? 'sad' : 'calm', seed: 6, look: 0.5}}});
});
// ===== 3b. So they go ask the prophet Samuel. (the servant points ahead; Samuel waiting on the road)
sh(W('3:So'), (t) => {
  const x = roadX(0.55);
  return base({loc: 'road', coc: 5, pop: popAt(t, W('3:Samuel'), 'SAMUEL', '#ffffff'),
    cam: {pos: kf(t, [[W('3:So'), [x - 1.6, 1.7, RDZ + 4.6]], [W('4:God'), [x - 1.3, 1.65, RDZ + 4.1]]]), look: [x - 0.6, 1.15, RDZ], fov: 44, roll: -2},
    cast: {servant: {x: x - 1.1, z: RDZ + 0.3, pose: 'point', face: 'grin', seed: 6, look: 0.6}, saul: {x: x, z: RDZ, pose: 'shrug', face: 'worried', seed: 4, look: 0.4, scale: TALL}}});
});
// ===== 4. God already told Samuel, (Samuel alone on the road, gold light on him)
sh(W('4:God'), (t) => base({loc: 'road', coc: 10, holy: k01(t, W('4:God'), W('4:God') + 0.8), holyAt: [SM.x, SM.z], ref: '1 SAMUEL 9:15',
  cam: {...close(SM, -0.4, 2.8, W('4:God'), W('4:tomorrow'), t, 0.1, 0.35, 1.35), fov: 42, roll: 2},
  cast: {samuel: {...SM, pose: 'pray', face: 'calm', seed: 9, look: 0.3}}}));
// ===== 4b. tomorrow I'm sending you a king. (Samuel looks up: TOMORROW)
sh(W('4:tomorrow'), (t) => base({loc: 'road', coc: 8, holy: 1, holyAt: [SM.x, SM.z], pop: popAt(t, W('4:tomorrow'), 'TOMORROW', '#ffd84a'), sparkle: {at: [SM.x, 1.9, SM.z], k: k01(t, W('4:king'), W('4:king') + 0.8), s: 0.7},
  cam: {pos: kf(t, [[W('4:tomorrow'), [SM.x + 0.5, 1.2, SM.z + 3.6]], [W('5:As'), [SM.x + 0.4, 1.15, SM.z + 3.2]]]), look: [SM.x + 0.1, 1.45, SM.z], fov: 44, roll: -3},
  cast: {samuel: {...SM, pose: 'pointUp', face: 'shock', seed: 9, look: 0.2}}}));
// ===== 5. [samuel] As for thine asses that were lost, (two-shot: Samuel greets Saul on the road)
sh(W('5:As'), (t) => base({loc: 'road', coc: 7, ref: '1 SAMUEL 9:20',
  cam: {pos: kf(t, [[W('5:As'), [SM.x - 1.0, 1.65, SM.z + 5.0]], [W('5:set'), [SM.x - 0.9, 1.6, SM.z + 4.5]]]), look: [SM.x - 1.0, 1.2, SM.z], fov: 44, roll: 2},
  cast: {samuel: {...SM, pose: 'welcome', face: 'grin', seed: 9, look: -0.5, flip: true, talk: talk(t)}, saul: {x: SM.x - 1.9, z: SM.z - 0.1, pose: 'stand', face: 'shock', seed: 4, look: 0.5, scale: TALL}, servant: {x: SM.x - 2.9, z: SM.z + 0.2, pose: 'stand', face: 'shock', seed: 6, look: 0.5}}}));
// ===== 5b. set not thy mind on them; (close: Samuel, kind, talking)
sh(W('5:set'), (t) => base({loc: 'road', coc: 11,
  cam: {...close(SM, -0.3, 2.6, W('5:set'), W('5:for#2'), t, 0.1, 0.35, 1.4), fov: 42, roll: -2},
  cast: {samuel: {...SM, pose: 'give', face: 'calm', seed: 9, look: -0.4, flip: true, talk: talk(t)}}}));
// ===== 5c. for they are found. (cut home: the three donkeys back at the farm, Kish beaming)
sh(W('5:for#2'), (t) => base({coc: 5, pop: popAt(t, W('5:found'), 'FOUND!', '#8af07a'), dk: DKHOME(),
  sparkle: {at: [PEN.x - 0.8, 1.2, PEN.z + 0.5], k: k01(t, W('5:found'), W('5:found') + 0.8), s: 0.9},
  cam: {pos: kf(t, [[W('5:for#2'), [PEN.x + 0.6, 1.9, PEN.z + 5.4]], [W('6:Then'), [PEN.x + 0.4, 1.8, PEN.z + 4.8]]]), look: [PEN.x - 0.2, 0.95, PEN.z], fov: 46, roll: 2},
  cast: {kish: KISH({x: PEN.x + 1.3, z: PEN.z + 0.3, face: 'laugh', pose: 'cheer'})}}));
// ===== 6. Then Samuel pours oil on Saul's head. (dawn: Saul kneeling, Samuel pours the horn of oil)
sh(W('6:Then'), (t) => base({loc: 'road', mood: 'dawn', coc: 7, ref: '1 SAMUEL 10:1', pop: popAt(t, W('6:oil'), 'ANOINTED', '#ffd84a'),
  sparkle: {at: [AN.x + 0.55, 1.55, AN.z - 0.1], k: k01(t, W('6:head'), W('6:head') + 0.9), s: 0.5},
  cam: {pos: kf(t, [[W('6:Then'), [AN.x + 0.1, 1.55, AN.z + 4.3]], [W('6:In'), [AN.x + 0.2, 1.5, AN.z + 3.8]]]), look: [AN.x + 0.3, 1.2, AN.z], fov: 44, roll: -2},
  cast: {samuel: {...AN, pose: 'reachUp', item: after(t, W('6:pours')) ? 'hornPour' : 'horn', face: 'calm', seed: 9, look: 0.4}, saul: {x: AN.x + 0.45, z: AN.z - 0.2, pose: 'kneel', face: 'shock', seed: 4, look: -0.3, scale: TALL}}}));
// ===== 6b. In secret. (close: Saul, eyes wide, oil dripping; Samuel's finger to his lips)
sh(W('6:In'), (t) => base({loc: 'road', mood: 'dawn', coc: 11, pop: popAt(t, W('6:secret'), 'IN SECRET', '#ffffff'),
  cam: {...close({x: AN.x + 0.45, z: AN.z - 0.2}, 0.3, 2.6, W('6:In'), W('7:But'), t, -0.2, 0.3, 1.1), fov: 42, roll: 3},
  cast: {saul: {x: AN.x + 0.45, z: AN.z - 0.2, pose: 'kneel', face: 'shock', seed: 4, look: -0.2, scale: TALL}}}));
// ===== 7. But here's the weird part. (gray freeze on the anointing)
sh(W('7:But'), (t) => base({loc: 'road', mood: 'dawn', coc: 3, gray: 0.9, freeze: W('7:But') + 0.3, pop: popAt(t, W('7:weird'), 'THE WEIRD PART', '#ffffff'),
  cam: {pos: [AN.x + 0.3, 1.9, AN.z + 5.2], look: [AN.x + 0.3, 1.1, AN.z], fov: 46, roll: -2},
  cast: {samuel: {...AN, pose: 'reachUp', item: 'hornPour', face: 'calm', seed: 9, look: 0.4}, saul: {x: AN.x + 0.45, z: AN.z - 0.2, pose: 'kneel', face: 'shock', seed: 4, look: -0.3, scale: TALL}}}));
// ===== 8. His uncle asks what the prophet said. (home: the uncle, curious)
sh(W('8:His'), (t) => base({coc: 7, ref: '1 SAMUEL 10:15', pop: popAt(t, W('8:uncle'), 'HIS UNCLE', '#ffffff'),
  cam: {pos: kf(t, [[W('8:His'), [UN.x - 0.6, 1.65, UN.z + 4.6]], [W('8:Saul'), [UN.x - 0.55, 1.6, UN.z + 4.0]]]), look: [UN.x - 0.7, 1.2, UN.z], fov: 44, roll: 2},
  cast: {uncle: {...UN, pose: 'shrug', face: 'smug', seed: 5, look: -0.5, flip: true}, saul: SAUL({x: UN.x - 1.5, face: 'calm'})}}));
// ===== 8b. Saul only mentions the donkeys. (close: Saul shrugs it off)
sh(W('8:Saul'), (t) => base({coc: 11, ref: '1 SAMUEL 10:16', pop: popAt(t, W('8:donkeys'), 'THE DONKEYS WERE FOUND', '#ffffff'), popY: 300,
  cam: {...close({x: UN.x - 1.5, z: SA.z}, 0.3, 2.8, W('8:Saul'), W('8:Not'), t, 0.1, 0.35, 1.45), fov: 42, roll: -2},
  cast: {saul: SAUL({x: UN.x - 1.5, face: 'grin', pose: 'shrug'})}}));
// ===== 8c. Not one word about being king. (the uncle nods, none the wiser; Saul smug)
sh(W('8:Not'), (t) => base({coc: 6, pop: {text: 'NOT ONE WORD', sub: 'ABOUT THE KINGDOM', k: k01(t, W('8:Not'), W('8:Not') + 0.6), color: '#ff6a3a'}, popY: 340,
  cam: {pos: kf(t, [[W('8:Not'), [UN.x - 0.7, 1.9, UN.z + 5.0]], [W('9:Then'), [UN.x - 0.7, 1.8, UN.z + 4.4]]]), look: [UN.x - 0.75, 1.15, UN.z], fov: 44, roll: 3},
  cast: {uncle: {...UN, pose: 'stand', face: 'calm', seed: 5, look: -0.5, flip: true}, saul: SAUL({x: UN.x - 1.5, face: 'smug', pose: 'cross'})}}));
// ===== 9. Then all Israel meets at Mizpeh, (high wide: the assembly, Samuel on his stone, the pile of stuff at the side)
sh(W('9:Then'), (t) => base({loc: 'mz', coc: 0, ref: '1 SAMUEL 10:17', pop: popAt(t, W('9:Mizpeh'), 'MIZPEH', '#ffffff'),
  cam: {pos: kf(t, [[W('9:Then'), [MZ.x + 0.6, 5.2, MZ.z + 10.5]], [W('9:pick'), [MZ.x + 0.5, 4.4, MZ.z + 9.2]]]), look: [MZ.x + 0.4, 0.9, MZ.z - 0.8], fov: 46, roll: -2},
  cast: {...CROWD('calm'), samuel: SAM({face: 'calm'}), saul: {x: 23.4, z: 7.6, pose: 'stand', face: 'worried', seed: 4, look: -0.4, flip: true, scale: TALL}}}));
// ===== 9b. to pick the king by lot. (Samuel holds up a lot stone)
sh(W('9:pick'), (t) => base({loc: 'mz', coc: 10, pop: popAt(t, W('9:lot'), 'BY LOT', '#ffd84a'),
  cam: {...close({x: SMZ.x, z: SMZ.z}, 0.3, 2.9, W('9:pick'), W('10:The'), t, 0.4, 0.35, 1.65), fov: 42, roll: 2},
  cast: {samuel: SAM({pose: 'pointUp', face: 'determined'})}}));
// ===== 10. The tribe of Benjamin. (Samuel calls out over the crowd)
sh(W('10:The'), (t) => base({loc: 'mz', coc: 4, pop: popAt(t, W('10:Benjamin'), 'BENJAMIN', '#ffd84a', W('10:The#2')),
  cam: {pos: kf(t, [[W('10:The'), [SMZ.x - 1.5, 1.9, SMZ.z + 7.6]], [W('10:The#2'), [SMZ.x - 1.2, 1.85, SMZ.z + 7.0]]]), look: [SMZ.x + 0.2, 1.3, SMZ.z + 1.6], fov: 46, roll: -2},
  cast: {...CROWD('calm', {}, ['calm', 'worried', 'calm', 'calm', 'worried', 'calm', 'calm', 'worried']), samuel: SAM({pose: 'point', face: 'determined'})}}));
// ===== 10b. The family of Matri. (the crowd leans in)
sh(W('10:The#2'), (t) => base({loc: 'mz', coc: 6, pop: popAt(t, W('10:Matri'), 'MATRI', '#ffd84a', W('10:Saul')),
  cam: {pos: kf(t, [[W('10:The#2'), [21.2, 1.7, 11.0]], [W('10:Saul'), [21.0, 1.65, 10.4]]]), look: [21.2, 1.15, 6.6], fov: 44, roll: 3},
  cast: {...CROWD('shock', {}, ['shock', 'grin', 'shock', 'worried', 'shock', 'grin', 'worried', 'shock'])}}));
// ===== 10c. Saul, the son of Kish! (punch on Samuel: SAUL!)
sh(W('10:Saul'), (t) => base({loc: 'mz', coc: 9, ref: '1 SAMUEL 10:21', pop: popAt(t, W('10:Saul'), 'SAUL!', '#ff6a3a'), shake: shakeAt(t, W('10:Saul'), 3, 0.4),
  cam: {...close({x: SMZ.x, z: SMZ.z}, -0.3, 3.0, W('10:Saul'), W('11:Everyone'), t, 0.35, 0.4, 1.6), fov: 42, roll: -3},
  cast: {samuel: SAM({pose: 'pointUp', face: 'yell'})}}));
// ===== 11. Everyone turns. (the crowd turns to where Saul stood: an empty spot)
sh(W('11:Everyone'), (t) => base({loc: 'mz', coc: 3,
  cam: {pos: kf(t, [[W('11:Everyone'), [MZ.x + 0.2, 2.4, MZ.z + 8.6]], [W('11:Saul'), [MZ.x + 0.6, 2.2, MZ.z + 8.0]]]), look: [MZ.x + 0.8, 1.0, MZ.z + 1.6], fov: 46, roll: 2},
  cast: {...CROWD('worried', {look: 0.6, flip: false}), samuel: SAM({face: 'worried'})}}));
// ===== 11b. Saul is gone. (close on the empty spot: a dust puff, GONE)
sh(W('11:Saul'), (t) => base({loc: 'mz', coc: 8, pop: popAt(t, W('11:gone'), 'GONE', '#ffffff'), question: k01(t, W('11:gone') + 0.3, W('11:gone') + 0.8),
  cam: {pos: kf(t, [[W('11:Saul'), [23.6, 1.6, 11.2]], [W('12:So'), [23.5, 1.55, 10.7]]]), look: [23.4, 1.05, 7.6], fov: 44, roll: -3},
  cast: {p6: {x: CR[5][0], z: CR[5][1], pose: 'shrug', face: 'shock', seed: 18, look: -0.5, flip: true}, p5: {x: CR[4][0], z: CR[4][1], pose: 'shrug', face: 'worried', seed: 15, look: 0.5}}}));
// ===== 12. So they ask God where he went. (Samuel prays; the crowd kneels; gold light)
sh(W('12:So'), (t) => base({loc: 'mz', coc: 5, holy: k01(t, W('12:God'), W('12:God') + 0.8) * 0.8, holyAt: [SMZ.x, SMZ.z],
  cam: {pos: kf(t, [[W('12:So'), [SMZ.x + 0.4, 3.4, SMZ.z + 7.2]], [W('13:Behold'), [SMZ.x + 0.4, 3.1, SMZ.z + 6.6]]]), look: [SMZ.x + 0.3, 1.2, SMZ.z + 0.8], fov: 46, roll: -2},
  cast: {...CROWD('calm', {pose: 'kneel'}, undefined, 6), samuel: SAM({pose: 'pray', face: 'calm'})}}));
// ===== 13. [god] Behold, he hath hid himself (the gold light swings onto the pile of stuff)
sh(W('13:Behold'), (t) => base({loc: 'mz', coc: 3, holy: 1, holyAt: [BAG.x, BAG.z], ref: '1 SAMUEL 10:22',
  cam: {pos: kf(t, [[W('13:Behold'), [BAG.x - 2.6, 2.4, BAG.z + 7.4]], [W('13:among'), [BAG.x - 1.6, 2.0, BAG.z + 6.0]]]), look: [BAG.x - 0.8, 1.0, BAG.z], fov: 46, roll: 2},
  cast: {...CROWD('shock', {look: 0.6, flip: false}, undefined, 6)}}));
// ===== 13b. among the stuff. (close: the bags... and Saul's head behind them)
sh(W('13:among'), (t) => base({loc: 'mz', coc: 8, holy: 1, holyAt: [BAG.x, BAG.z], pop: popAt(t, W('13:stuff'), 'AMONG THE STUFF', '#ffd84a'),
  cam: {pos: kf(t, [[W('13:among'), [SH.x - 0.4, 1.6, SH.z + 4.0]], [W('14:They'), [SH.x - 0.35, 1.55, SH.z + 3.5]]]), look: [SH.x - 0.1, 1.1, SH.z], fov: 42, roll: -3},
  cast: {saul: {...SH, pose: 'kneel', face: 'scared', seed: 4, look: -0.2, scale: TALL}}}));
// ===== 14. They pull him out from behind the bags. (two men haul Saul out by the arms)
sh(W('14:They'), (t) => {
  const k = sstep(k01(t, W('14:pull'), W('14:bags') + 0.3));
  const sx = SH.x + 0.2 - k * 2.2, sz = SH.z + k * 2.3;
  return base({loc: 'mz', coc: 4, pop: popAt(t, W('14:pull'), 'PULLED OUT', '#ffffff', W('14:He')),
    cam: {pos: kf(t, [[W('14:They'), [BAG.x - 1.2, 1.8, BAG.z + 6.4]], [W('14:He'), [BAG.x - 1.8, 1.7, BAG.z + 6.0]]]), look: [BAG.x - 1.2, 1.1, BAG.z + 1.0], fov: 46, roll: 2},
    cast: {saul: {x: sx, z: sz, pose: k < 0.5 ? 'cower' : 'stand', motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'scared', seed: 4, look: -0.3, scale: TALL},
      p1: {x: sx - 0.9, z: sz + 0.25, pose: 'reach', face: 'grin', seed: 3, look: 0.5, motion: k > 0 && k < 1 ? 'walk' : 'none'}, p4: {x: sx - 1.7, z: sz + 0.5, pose: 'point', face: 'laugh', seed: 12, look: 0.5}}});
});
// ===== 14b. He's head and shoulders above everyone. (low angle: Saul stands up among the crowd, towering)
sh(W('14:He'), (t) => base({loc: 'mz', coc: 4, ref: '1 SAMUEL 10:23', pop: {text: 'HEAD & SHOULDERS', sub: 'ABOVE EVERYONE', k: k01(t, W('14:head'), W('14:head') + 0.6), color: '#ffd84a'}, popY: 340,
  cam: {pos: kf(t, [[W('14:He'), [22.6, 0.75, 10.6]], [W('15:God'), [22.6, 0.85, 9.9]]]), look: [22.6, 1.75, 6.4], fov: 46, roll: -2},
  cast: {saul: {x: 22.6, z: 6.4, pose: 'stand', face: 'worried', seed: 4, look: 0.2, scale: 1.22}, p2: {x: 21.6, z: 6.6, pose: 'stand', face: 'shock', seed: 6, look: 0.5}, p3: {x: 23.6, z: 6.7, pose: 'stand', face: 'shock', seed: 9, look: -0.5, flip: true}, p7: {x: 21.0, z: 5.6, pose: 'stand', face: 'grin', seed: 21, look: 0.5}, p8: {x: 24.3, z: 5.7, pose: 'stand', face: 'grin', seed: 24, look: -0.5, flip: true}}}));
// ===== 15. [crowd] God save the king! (everyone cheering round him)
sh(W('15:God'), (t) => base({loc: 'mz', coc: 2, ref: '1 SAMUEL 10:24', pop: popAt(t, W('15:God'), 'GOD SAVE THE KING!', '#ffd84a'), shake: shakeAt(t, W('15:king'), 3, 0.3),
  sparkle: {at: [22.6, 2.4, 6.4], k: k01(t, W('15:king'), W('15:king') + 0.9), s: 1.0},
  cam: {pos: kf(t, [[W('15:God'), [22.5, 2.3, 13.0]], [W('16:Israel'), [22.5, 2.5, 13.6]]]), look: [22.5, 1.2, 6.4], fov: 46, roll: 2},
  cast: {saul: {x: 22.6, z: 6.4, pose: 'stand', face: 'grin', seed: 4, look: 0.1, scale: TALL}, p1: {x: 20.4, z: 7.4, pose: 'cheer', face: 'laugh', seed: 3, look: 0.5}, p2: {x: 21.5, z: 7.0, pose: 'cheer', face: 'laugh', seed: 6, look: 0.5}, p3: {x: 23.7, z: 7.0, pose: 'cheer', face: 'laugh', seed: 9, look: -0.5, flip: true},
    p4: {x: 24.8, z: 7.5, pose: 'cheer', face: 'grin', seed: 12, look: -0.5, flip: true}, p5: {x: 19.9, z: 5.8, pose: 'armsUp', face: 'grin', seed: 15, look: 0.5}, p6: {x: 25.2, z: 5.9, pose: 'armsUp', face: 'laugh', seed: 18, look: -0.5, flip: true}, samuel: SAM({face: 'grin', pose: 'bless'})}}));
// ===== 16. Israel picked its first king. (dusk: the king among his people, the pile behind)
sh(W('16:Israel'), (t) => base({loc: 'mz', mood: 'dusk', coc: 3, pop: popAt(t, W('16:first'), 'FIRST KING', '#ffd84a', W('16:And')),
  cam: {pos: kf(t, [[W('16:Israel'), [23.6, 1.7, 10.4]], [W('16:And'), [23.8, 1.65, 9.8]]]), look: [23.6, 1.25, 5.6], fov: 44, roll: -2},
  cast: {...CROWD('grin', {}, undefined, 8), saul: {x: 23.7, z: 5.0, pose: 'wave', face: 'grin', seed: 4, look: 0.2, scale: TALL}}}));
// ===== 16b. And God had to tell them where he was hiding. (final crane back: Saul glances back at the bags, sheepish)
sh(W('16:And'), (t) => {
  const k = sstep(k01(t, W('16:And'), END));
  return base({loc: 'mz', mood: 'dusk', coc: 2, pop: popAt(t, W('16:hiding'), 'THE LUGGAGE', '#ffffff'),
    cam: {pos: lerp3([BAG.x - 0.6, 1.7, BAG.z + 5.0], [BAG.x - 0.8, 3.2, BAG.z + 8.6], k), look: [BAG.x - 0.8, 1.0, BAG.z + 0.6], fov: 46, roll: 2},
    cast: {saul: {x: BAG.x - 1.4, z: BAG.z + 1.4, pose: 'shrug', face: 'giggle', seed: 4, look: 0.5, scale: TALL}, samuel: {x: BAG.x - 2.6, z: BAG.z + 1.8, pose: 'cross', face: 'smug', seed: 9, look: 0.5}}});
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
class SaulWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  donkeys: Donkey[] = [];
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    const U = this.G.userData as any;
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;
    (U.sheep as THREE.Object3D[]).forEach((s) => { s.visible = false; });
    // clear locations12 rocks/scrub around Mizpeh, the road and the camera paths
    const spots = [...[-4, -1, 2, 5].flatMap((dx) => [-2, 1, 4, 7, 10, 13].map((dz) => ({x: MZ.x + dx, z: MZ.z + dz}))),
      ...[-21, -18, -15, -12, -9].flatMap((x) => [4, 7, 10, 13].map((z) => ({x, z}))), {x: -6, z: 5}, {x: -6, z: 8}, {x: -3, z: 9}, {x: 0, z: 8}, {x: 3, z: 9}];
    this.G.children.forEach((c) => {
      if (c === U.bush || c === U.sandals || c === U.E || (U.sheep as THREE.Object3D[]).includes(c)) return;
      if (Math.hypot(c.position.x, c.position.z + 2) < 11 && c.position.z < 3) return; // the camp itself
      const p = c.position;
      if (Math.abs(p.z) > 40 || (p.x === 0 && p.z === 0)) return;
      if (spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < 3.6)) c.visible = false;
    });
    const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    let seed = 91; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // ---- the pile of stuff at Mizpeh: sacks, crates, rolled rugs, jars, bundles ----
    {
      const P = new THREE.Group(); P.position.set(BAG.x, gH(BAG.x, BAG.z), BAG.z); this.G.add(P);
      const sackMs = [lam({color: '#c9a678'}), lam({color: '#b89060'}), lam({color: '#d8c098'})];
      const crateM = lam({color: '#a8743a'}), crateD = lam({color: '#6a4422'});
      const rugMs = [lam({color: '#b8322a'}), lam({color: '#2f5ba0'}), lam({color: '#c8902a'})];
      const jarM = lam({color: '#b8623a'}), ropeM = lam({color: '#5a3a20'});
      const crate = (x: number, y: number, z: number, w: number, h: number, d: number, ry = 0) => {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; P.add(g);
        box(g, w, h, d, crateM, 0, h / 2, 0);
        for (const sx of [-1, 1]) box(g, 0.06, h + 0.01, d + 0.02, crateD, sx * (w / 2 - 0.03), h / 2, 0);
        box(g, w + 0.01, 0.06, d + 0.02, crateD, 0, h * 0.5, 0);
      };
      crate(-0.75, 0, 0.05, 0.75, 0.6, 0.6, 0.1); crate(0.55, 0, -0.1, 0.8, 0.55, 0.6, -0.15); 
      const sacks: [number, number, number, number][] = [[-1.2, 0.3, 0.35, 0.34], [0.05, 0.3, 0.35, 0.36], [1.1, 0.28, 0.3, 0.32], [-0.6, 0.72, 0.15, 0.26], [0.5, 0.7, 0.1, 0.26], [1.45, 0.25, -0.15, 0.28], [-1.55, 0.25, -0.1, 0.27]];
      sacks.forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), sackMs[i % 3]); m.scale.set(1.15, 0.95, 0.85); m.position.set(x, y, z); m.rotation.z = (rr() - 0.5) * 0.5; m.castShadow = m.receiveShadow = true; P.add(m);
        const tie = new THREE.Mesh(new THREE.TorusGeometry(s * 0.35, 0.025, 6, 12), ropeM); tie.position.set(x, y + s * 0.8, z); tie.rotation.x = Math.PI / 2; P.add(tie); });
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.3, 14), rugMs[i]); r.rotation.z = Math.PI / 2; r.rotation.y = (i - 1) * 0.25; r.position.set(i === 1 ? -2.3 : 2.4, 0.16 + (i === 2 ? 0.3 : 0), 0.5 - i * 0.2); r.castShadow = true; P.add(r);
        for (const sx of [-0.45, 0.45]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 6, 14), ropeM); b.position.set(r.position.x + sx, r.position.y, r.position.z); b.rotation.y = Math.PI / 2 + r.rotation.y; P.add(b); } }
      for (const [x, z, s] of [[1.75, 0.25, 0.26], [-1.85, 0.3, 0.24], [2.05, -0.3, 0.2]] as [number, number, number][]) { const j = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), jarM); j.scale.y = 1.4; j.position.set(x, s * 1.3, z); j.castShadow = true; P.add(j); }
    }
    // ---- Samuel's flat stone at Mizpeh + a few tents and banners behind the assembly ----
    {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.36, 16), lam({color: '#9a8070'})); st.position.set(SMZ.x, gH(SMZ.x, SMZ.z) + 0.14, SMZ.z); st.castShadow = st.receiveShadow = true; this.G.add(st);
      const tM = [lam({color: '#6b4430', side: THREE.DoubleSide}), lam({color: '#c9a678', side: THREE.DoubleSide}), lam({color: '#4a2e22', side: THREE.DoubleSide})];
      for (const [x, z, s, i] of [[17.5, -1.5, 1.8, 0], [21.5, -3.0, 2.2, 1], [26.5, -1.0, 1.9, 2], [29.5, 2.5, 1.6, 0], [14.6, 2.0, 1.5, 2]] as [number, number, number, number][]) {
        const tt = new THREE.Mesh(new THREE.ConeGeometry(s, s * 1.05, 5, 1, true), tM[i]); tt.position.set(x, gH(x, z) + s * 0.5, z); tt.rotation.y = x; tt.castShadow = true; this.G.add(tt);
      }
      const poleM = lam({color: '#6a4426'});
      const bannerCols = ['#b8322a', '#2f5ba0', '#d8a83a', '#3a7a4a'];
      for (let i = 0; i < 4; i++) {
        const x = 17.0 + i * 3.2, z = -0.2 - (i % 2) * 0.8, y0 = gH(x, z);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), poleM); p.position.set(x, y0 + 1.6, z); p.castShadow = true; this.G.add(p);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.0), lam({color: bannerCols[i], side: THREE.DoubleSide})); b.position.set(x + 0.37, y0 + 2.6, z); this.G.add(b);
      }
    }
    for (let i = 0; i < 3; i++) { const d = makeDonkey(i); this.G.add(d); this.donkeys.push(d); }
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
      U2.legs.forEach((l: THREE.Object3D, j: number) => { l.rotation.z = w * Math.sin(t * 9 + i + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI / 2 : 0)) * 0.45; });
      U2.body.position.y = w * Math.abs(Math.sin(t * 9 + i)) * 0.03;
      U2.head.rotation.z = Math.sin(t * 1.7 + i) * 0.06 + w * Math.sin(t * 9) * 0.05;
      U2.pack.visible = s.load !== false;
    });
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
    TONE.uWarmPos.value.copy(new THREE.Vector3(hx, hg + 0.6, hz).applyMatrix4(cam.matrixWorldInverse));
    const wkk = Math.min(1, hk) * 0.35;
    TONE.uWarmCol.value.set(1.5 * wkk, 0.8 * wkk, 0.3 * wkk); TONE.uWarmR.value = 5;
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
  const world = useMemo(() => new SaulWorld(), []);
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

export const SaulEp: React.FC = () => {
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
