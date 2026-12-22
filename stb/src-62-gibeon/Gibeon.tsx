// Episode 62: the Gibeonites trick Joshua with mouldy bread (Joshua 9:3-27), ~54 s, Formula v3. Engine = Saul.tsx (Pot/Abigail engine).
// Sets: Mamre camp = Gibeon (the Gibeonites' tents, pack donkeys); open desert road at x ~ -14 = the march; x ~ 22 = Gilgal, Israel's camp
// (Joshua on the flat stone, tents, banners, camp supplies). toon2 NEW: `rags` costume flag (patches + frayed hem), items moldy / skin / sandal / wood / pitcher.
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
import timing from '../../public/episodes/62-gibeon/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/62-gibeon/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const GIB_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = GIB_FRAMES / 30;
const gH = (x: number, z: number) => groundH(x, z);
// ---------------- set constants ----------------
// HOME = the Mamre camp at the origin = Gibeon (the Gibeonites' tents). ROAD = open desert at x ~ -14. GL = Gilgal, Israel's camp out at x ~ 22
// (tents, banners, the flat stone where Joshua stands, the pile of camp supplies behind).
const HG1 = {x: 0.6, z: 1.7}, HG2 = {x: -0.6, z: 1.95}, HG3 = {x: -1.7, z: 2.3};
const PEN = {x: -3.2, z: 2.6};
const RDZ = 7.0;
const MZ = {x: 22, z: 5};
const JS = {x: 20.6, z: 3.1};                        // Joshua on the stone at Gilgal
const BAG = {x: 24.9, z: 3.3};
const G1 = {x: 21.95, z: 3.95}, G2 = {x: 22.85, z: 4.45}, G3 = {x: 23.7, z: 4.9};   // the three Gibeonites in front of Joshua
const CR: [number, number][] = [[18.4, 6.2], [19.5, 7.0], [20.7, 6.4], [21.9, 7.2], [23.0, 6.3], [24.0, 7.1], [22.6, 5.4], [19.6, 5.3]];

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  joshua: {body: '#8a4a2a', cape: '#b8322a', long: 1.45, belt: '#d8a83a', beard: '#6a5444', hair: '#6a5444'} as Costume,
  g1: {body: '#8a7a5a', long: 1.5, belt: '#4a3a20', hood: '#7a6a4a', beard: '#d8d0c8', old: true, rags: true} as Costume,
  g2: {body: '#6a5a4a', long: 1.4, belt: '#3a2a14', bandana: '#8a6a3a', beard: '#2a1c14', rags: true} as Costume,
  g3: {body: '#9a8a6a', long: 1.4, belt: '#4a3010', hair: '#3a2414', mustache: '#3a2414', rags: true} as Costume,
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
const base = (o: Partial<State>): State => ({loc: 'gl', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});
const JOSH = (o: Partial<CastSt> = {}): CastSt => ({...JS, y: 0.32, pose: 'stand', face: 'calm', seed: 9, look: 0.4, scale: 1.05, ...o});
const GB1 = (o: Partial<CastSt> = {}): CastSt => ({...G1, pose: 'stand', face: 'calm', seed: 2, look: -0.5, flip: true, ...o});
const GB2 = (o: Partial<CastSt> = {}): CastSt => ({...G2, pose: 'stand', face: 'calm', seed: 5, look: -0.5, flip: true, ...o});
const GB3 = (o: Partial<CastSt> = {}): CastSt => ({...G3, pose: 'stand', face: 'calm', seed: 7, look: -0.5, flip: true, ...o});
const PK = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
// the Israelites gathered in front of Joshua's stone
const CROWD = (face: Face2 = 'calm', o: Partial<CastSt> = {}, faces?: Face2[], n = 8): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  PK.slice(0, n).forEach((k, i) => { const [x, z] = CR[i]; r[k] = {x, z, pose: 'stand', face: faces?.[i] ?? face, seed: 3 + i * 3, look: x < JS.x + 1 ? -0.3 : -0.5, flip: x > JS.x + 0.5, ...o}; });
  return r;
};
// pack donkeys loaded with the old sacks
const DKPEN = (): DkSt[] => [0, 1, 2].map((i) => ({x: PEN.x - 0.9 * i, z: PEN.z + 0.9 * i - 0.4, ry: 0.25 * i, walk: 0, load: true}));
const DKAT = (x: number, z: number, walk = 0): DkSt[] => [0, 1].map((i) => ({x: x - 1.3 * i, z: z + 0.5 * i, ry: 0, walk, load: true}));
const roadX = (k: number) => -19 + k * 5.2;

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: Some strangers tricked Joshua. (Gilgal: a ragged stranger holds up a mouldy loaf to Joshua)
sh(0, (t) => base({coc: 5, ref: 'JOSHUA 9:5',
  pop: {text: 'TRICKED', k: 0.3 + t, color: '#ffd84a'}, popY: 290,
  cam: {pos: kf(t, [[0, [21.35, 1.75, 8.6]], [1.84, [21.3, 1.7, 8.0]]]), look: [21.3, 1.25, 3.6], fov: 46, roll: -2},
  cast: {joshua: JOSH({pose: 'cross', face: 'smug'}), g1: GB1({pose: 'give', item: 'moldy', face: 'grin'}), g2: GB2({face: 'worried', item: 'skin', pose: 'hold'})}}));
// ===== 0b. With moldy bread. (close on the old man and his loaf)
sh(W('0:With'), (t) => base({coc: 11, pop: popAt(t, W('0:moldy'), 'MOLDY BREAD', '#9ad86a'),
  cam: {...close({x: G1.x + 0.3, z: G1.z}, 0.0, 2.7, W('0:With'), W('1:You'), t, 0.05, 0.3, 1.2), fov: 42, roll: 3},
  cast: {g1: GB1({pose: 'give', item: 'moldy', face: 'grin', look: 0.2, flip: false})}}));
// ===== 1. You see, Israel had just taken Jericho. (Gilgal: the camp of Israel cheering)
sh(W('1:You'), (t) => base({coc: 3, ref: 'JOSHUA 9:3', pop: popAt(t, W('1:Jericho'), 'JERICHO', '#ffd84a', 99, 'FALLEN'), popY: 340,
  cam: {pos: kf(t, [[W('1:You'), [21.0, 2.3, 13.4]], [W('1:Every'), [21.2, 2.1, 12.4]]]), look: [21.2, 1.2, 6.0], fov: 46, roll: 2},
  cast: {...CROWD('laugh', {pose: 'cheer'}, ['laugh', 'grin', 'laugh', 'grin', 'laugh', 'grin', 'laugh', 'grin']), joshua: JOSH({pose: 'armsUp', face: 'grin'})}}));
// ===== 1b. Every city around was terrified. (Gibeon: three men peeking out, scared)
sh(W('1:Every'), (t) => base({loc: 'home', coc: 6, pop: popAt(t, W('1:terrified'), 'TERRIFIED', '#ffffff'),
  cam: {pos: kf(t, [[W('1:Every'), [-0.4, 1.7, 7.4]], [W('2:So'), [-0.4, 1.65, 6.6]]]), look: [-0.4, 1.15, 2.0], fov: 46, roll: -2},
  cast: {g1: {...HG1, pose: 'scared', face: 'scared', seed: 2, look: 0.4}, g2: {...HG2, pose: 'cower', face: 'scared', seed: 5, look: 0.5}, g3: {...HG3, pose: 'scared', face: 'worried', seed: 7, look: 0.5}}}));
// ===== 2. So the men of Gibeon (close: the old man of Gibeon)
sh(W('2:So'), (t) => base({loc: 'home', coc: 10, pop: popAt(t, W('2:Gibeon'), 'GIBEON', '#ffd84a'),
  cam: {...close(HG1, 0.3, 2.5, W('2:So'), W('2:came'), t, 0.05, 0.3, 1.25), fov: 42, roll: 2},
  cast: {g1: {...HG1, pose: 'stand', face: 'worried', seed: 2, look: -0.3}}}));
// ===== 2b. came up with a plan. (the three lean in, the old man taps his head)
sh(W('2:came'), (t) => base({loc: 'home', coc: 6, pop: popAt(t, W('2:plan'), 'A PLAN', '#ffd84a'), ref: 'JOSHUA 9:4',
  cam: {pos: kf(t, [[W('2:came'), [-0.5, 1.6, 6.4]], [W('3:Old'), [-0.5, 1.55, 5.8]]]), look: [-0.5, 1.15, 2.0], fov: 44, roll: 3},
  cast: {g1: {...HG1, pose: 'pointUp', face: 'smug', seed: 2, look: -0.5, flip: true}, g2: {...HG2, pose: 'stand', face: 'grin', seed: 5, look: 0.5}, g3: {...HG3, pose: 'stand', face: 'giggle', seed: 7, look: 0.5}}}));
// ===== 3. Old sacks on their donkeys. (the donkeys loaded with old patched sacks)
sh(W('3:Old'), (t) => base({loc: 'home', coc: 3, pop: popAt(t, W('3:sacks'), 'OLD SACKS', '#ffffff'), dk: DKPEN(),
  cam: {pos: kf(t, [[W('3:Old'), [PEN.x - 0.2, 1.8, PEN.z + 6.0]], [W('3:Torn'), [PEN.x - 0.4, 1.7, PEN.z + 5.3]]]), look: [PEN.x - 0.8, 0.95, PEN.z + 0.4], fov: 46, roll: -2},
  cast: {g3: {x: PEN.x + 1.1, z: PEN.z + 0.6, pose: 'reach', face: 'grin', seed: 7, look: -0.5, flip: true}}}));
// ===== 3b. Torn wineskins.
sh(W('3:Torn'), (t) => base({loc: 'home', coc: 11, pop: popAt(t, W('3:Torn'), 'TORN WINESKINS', '#ffffff'),
  cam: {...close({x: HG2.x + 0.3, z: HG2.z}, 0.0, 2.7, W('3:Torn'), W('3:Patched'), t, 0.05, 0.3, 1.25), fov: 42, roll: 3},
  cast: {g2: {...HG2, pose: 'give', item: 'skin', face: 'grin', seed: 5, look: 0.2}}}));
// ===== 3c. Patched sandals.
sh(W('3:Patched'), (t) => base({loc: 'home', coc: 11, pop: popAt(t, W('3:Patched'), 'PATCHED SANDALS', '#ffffff'),
  cam: {...close({x: HG3.x + 0.3, z: HG3.z}, 0.0, 2.7, W('3:Patched'), W('3:And'), t, 0.05, 0.3, 1.25), fov: 42, roll: -3},
  cast: {g3: {...HG3, pose: 'give', item: 'sandal', face: 'giggle', seed: 7, look: 0.2}}}));
// ===== 3d. And dry, moldy bread. (the old man sniffs the loaf: perfect)
sh(W('3:And'), (t) => base({loc: 'home', coc: 10, ref: 'JOSHUA 9:5', pop: popAt(t, W('3:moldy'), 'DRY + MOLDY', '#9ad86a'),
  cam: {...close({x: HG1.x + 0.3, z: HG1.z}, 0.0, 2.7, W('3:And'), W('4:They'), t, 0.05, 0.35, 1.25), fov: 42, roll: 2},
  cast: {g1: {...HG1, pose: 'give', item: 'moldy', face: 'smug', seed: 2, look: 0.1}}}));
// ===== 4. They walked into Joshua's camp. (Gilgal: the ragged three + donkeys limp in, the camp stares)
sh(W('4:They'), (t) => {
  const k = sstep(k01(t, W('4:They'), W('5:We') + 0.2));
  const dx = (1 - k) * 1.8;
  const w = k < 1 ? 1 : 0;
  return base({coc: 3, pop: popAt(t, W('4:camp'), 'GILGAL', '#ffd84a'), ref: 'JOSHUA 9:6', dk: DKAT(G3.x + 1.6 + dx, G3.z + 0.6, w),
    cam: {pos: kf(t, [[W('4:They'), [23.2, 1.9, 10.0]], [W('5:We'), [23.2, 1.85, 9.3]]]), look: [23.2, 1.15, 4.6], fov: 46, roll: -2},
    cast: {joshua: JOSH({face: 'calm'}), g1: GB1({x: G1.x + dx, face: 'worried', motion: w ? 'walk' : 'none', look: -0.5}), g2: GB2({x: G2.x + dx, face: 'worried', motion: w ? 'walk' : 'none', item: 'skin', pose: 'hold'}), g3: GB3({x: G3.x + dx, face: 'worried', motion: w ? 'walk' : 'none'}),
      p1: {x: 20.8, z: 5.6, pose: 'stand', face: 'shock', seed: 3, look: 0.5}, p3: {x: 24.6, z: 6.2, pose: 'stand', face: 'worried', seed: 9, look: -0.5, flip: true}}});
});
// ===== 5. [gibeon] We be come from a far country: (two-shot: the old man pleads, Joshua listens)
sh(W('5:We'), (t) => base({coc: 7, ref: 'JOSHUA 9:6',
  cam: {pos: kf(t, [[W('5:We'), [21.3, 1.75, 8.3]], [W('5:far'), [21.3, 1.7, 7.7]]]), look: [21.3, 1.3, 3.5], fov: 44, roll: 2},
  cast: {joshua: JOSH({face: 'calm', look: 0.5}), g1: GB1({pose: 'plead', face: 'sad', talk: talk(t)})}}));
// ===== 5b. far country (close: FAR COUNTRY)
sh(W('5:far'), (t) => base({coc: 11, pop: popAt(t, W('5:far'), 'A FAR COUNTRY', '#ffd84a', W('5:now')),
  cam: {...close(G1, -0.35, 2.4, W('5:far'), W('5:now'), t, 0.05, 0.3, 1.25), fov: 42, roll: -2},
  cast: {g1: GB1({pose: 'point', face: 'sad', look: -0.3, flip: false, talk: talk(t)})}}));
// ===== 5c. now therefore make ye a league with us. (close: Joshua, one eyebrow up)
sh(W('5:now'), (t) => base({coc: 11, pop: popAt(t, W('5:league'), 'PEACE DEAL?', '#ffffff'),
  cam: {...close(JS, 0.3, 2.6, W('5:now'), W('6:This'), t, 0.35, 0.35, 1.6), fov: 42, roll: 2},
  cast: {joshua: JOSH({pose: 'cross', face: 'smug', look: 0.3})}}));
// ===== 6. [gibeon] This our bread we took hot out of our houses. (the old man holds out the loaf)
sh(W('6:This'), (t) => base({coc: 9, ref: 'JOSHUA 9:12', pop: popAt(t, W('6:hot'), 'HOT', '#ff7a3a', W('6:Behold')),
  cam: {pos: kf(t, [[W('6:This'), [G1.x - 0.5, 1.6, G1.z + 4.3]], [W('6:Behold'), [G1.x - 0.5, 1.55, G1.z + 3.9]]]), look: [G1.x - 0.5, 1.2, G1.z], fov: 42, roll: -2},
  cast: {g1: GB1({pose: 'give', item: 'moldy', face: 'sad', talk: talk(t)}), p2: {x: G1.x - 1.0, z: G1.z + 0.35, pose: 'stand', face: 'calm', seed: 6, look: 0.5}}}));
// ===== 6b. Behold, it is dry, and it is mouldy. (an Israelite sniffs it: yuck)
sh(W('6:Behold'), (t) => base({coc: 10, pop: popAt(t, W('6:mouldy'), 'DRY & MOULDY', '#9ad86a'),
  cam: {pos: kf(t, [[W('6:Behold'), [G1.x - 0.5, 1.55, G1.z + 3.8]], [W('7:But'), [G1.x - 0.5, 1.5, G1.z + 3.4]]]), look: [G1.x - 0.5, 1.2, G1.z], fov: 42, roll: 3},
  cast: {g1: GB1({pose: 'give', item: 'moldy', face: 'calm', talk: talk(t)}), p2: {x: G1.x - 0.95, z: G1.z + 0.35, pose: 'reach', face: after(t, W('6:mouldy')) ? 'shock' : 'worried', seed: 6, look: 0.5}}}));
// ===== 7. But here's the weird part. (gray freeze on the inspection)
sh(W('7:But'), (t) => base({coc: 3, gray: 0.9, freeze: W('7:But') + 0.3, pop: popAt(t, W('7:weird'), 'THE WEIRD PART', '#ffffff'),
  cam: {pos: [21.2, 1.9, 8.8], look: [21.4, 1.2, 4.0], fov: 46, roll: -2},
  cast: {joshua: JOSH({pose: 'cross', face: 'calm'}), g1: GB1({pose: 'give', item: 'moldy', face: 'calm'}), g2: GB2({pose: 'hold', item: 'skin', face: 'worried'}), p2: {x: G1.x - 0.95, z: G1.z + 0.35, pose: 'reach', face: 'shock', seed: 6, look: 0.5}}}));
// ===== 8. The men checked the bread. (two Israelites poke the loaf and the wineskin, nodding)
sh(W('8:The'), (t) => base({coc: 6, pop: popAt(t, W('8:checked'), 'CHECKED THE BREAD', '#ffffff', W('8:But')), ref: 'JOSHUA 9:14',
  cam: {pos: kf(t, [[W('8:The'), [22.5, 1.7, 9.0]], [W('8:But'), [22.5, 1.65, 8.4]]]), look: [22.6, 1.2, 4.2], fov: 44, roll: 2},
  cast: {g1: GB1({pose: 'give', item: 'moldy', face: 'grin'}), g2: GB2({pose: 'give', item: 'skin', face: 'grin'}), p2: {x: G1.x - 0.95, z: G1.z + 0.4, pose: 'reach', face: 'calm', seed: 6, look: 0.5}, p4: {x: G2.x + 0.9, z: G2.z + 0.2, pose: 'shrug', face: 'calm', seed: 12, look: 0.5}}}));
// ===== 8b. But nobody asked God. (close: Joshua nodding, sky empty above: ?)
sh(W('8:But'), (t) => base({coc: 9, question: k01(t, W('8:God'), W('8:God') + 0.5),
  cam: {pos: kf(t, [[W('8:But'), [JS.x + 0.2, 1.3, JS.z + 3.4]], [W('8:Bible'), [JS.x + 0.2, 1.25, JS.z + 3.0]]]), look: [JS.x + 0.1, 1.8, JS.z], fov: 44, roll: -3},
  cast: {joshua: JOSH({pose: 'stand', face: 'grin', look: 0.4})}}));
// ===== 8c. The Bible says they asked not counsel at the mouth of the Lord. (wide: the deal under an empty sky)
sh(W('8:Bible'), (t) => base({coc: 3, ref: 'JOSHUA 9:14', pop: popAt(t, W('8:asked'), 'ASKED NOT COUNSEL', '#ffd84a', 99, 'OF THE LORD'), popY: 340,
  cam: {pos: kf(t, [[W('8:Bible'), [21.8, 2.6, 12.6]], [W('9:So'), [21.8, 3.2, 13.8]]]), look: [21.8, 1.5, 4.5], fov: 46, roll: 2},
  cast: {...CROWD('calm', {}, undefined, 4), joshua: JOSH({face: 'calm'}), g1: GB1({pose: 'give', item: 'moldy', face: 'grin'}), g2: GB2({face: 'grin'}), g3: GB3({face: 'giggle'})}}));
// ===== 9. So Joshua made peace with them. (Joshua grips the old man's hand)
sh(W('9:So'), (t) => base({coc: 7, pop: popAt(t, W('9:peace'), 'PEACE', '#8af07a', W('9:And')), ref: 'JOSHUA 9:15',
  sparkle: {at: [21.3, 1.4, 3.6], k: k01(t, W('9:peace'), W('9:peace') + 0.9), s: 0.6},
  cam: {pos: kf(t, [[W('9:So'), [21.3, 1.75, 7.6]], [W('9:And'), [21.3, 1.7, 7.0]]]), look: [21.3, 1.3, 3.5], fov: 44, roll: -2},
  cast: {joshua: JOSH({pose: 'give', face: 'grin', look: 0.5}), g1: GB1({pose: 'give', face: 'laugh'})}}));
// ===== 9b. And swore an oath. (Joshua and the princes raise their hands)
sh(W('9:And'), (t) => base({coc: 4, pop: popAt(t, W('9:oath'), 'AN OATH', '#ffd84a'), shake: shakeAt(t, W('9:oath'), 3, 0.3),
  cam: {pos: kf(t, [[W('9:And'), [20.5, 1.2, 10.6]], [W('10:Three'), [20.5, 1.3, 9.9]]]), look: [20.5, 1.8, 4.0], fov: 46, roll: 2},
  cast: {joshua: JOSH({pose: 'pointUp', face: 'determined'}), p1: {x: 19.55, z: 3.5, pose: 'pointUp', face: 'determined', seed: 3, look: 0.4}, p4: {x: 21.65, z: 3.7, pose: 'pointUp', face: 'determined', seed: 12, look: -0.4, flip: true}}}));
// ===== 10. Three days later, the truth came out. (Israel marching down the road: DAY 3)
sh(W('10:Three'), (t) => {
  const k = k01(t, W('10:Three'), W('10:Gibeon'));
  const x = roadX(0.1 + k * 0.5);
  return base({loc: 'road', coc: 3, pop: popAt(t, W('10:Three'), 'DAY 3', '#ffd84a'), ref: 'JOSHUA 9:16',
    cam: {pos: [x + 0.2, 2.1, RDZ + 7.0], look: [x, 1.1, RDZ], fov: 46, roll: 2},
    cast: {joshua: {x: x + 0.6, z: RDZ, pose: 'stand', motion: 'walk', face: 'determined', seed: 9, look: 0.5, scale: 1.05}, p1: {x: x - 0.5, z: RDZ + 0.4, pose: 'stand', motion: 'walk', face: 'calm', seed: 3, look: 0.5}, p4: {x: x - 1.4, z: RDZ - 0.2, pose: 'stand', motion: 'walk', face: 'calm', seed: 12, look: 0.5}, p7: {x: x + 1.6, z: RDZ + 0.5, pose: 'stand', motion: 'walk', face: 'grin', seed: 21, look: 0.5}}});
});
// ===== 10b. Gibeon was just down the road. (home: the 'far travellers' caught at their own tents)
sh(W('10:Gibeon'), (t) => base({loc: 'home', coc: 4, pop: popAt(t, W('10:down'), 'JUST DOWN THE ROAD', '#ffffff'), shake: shakeAt(t, W('10:Gibeon'), 3, 0.3), dk: DKPEN(),
  cam: {pos: kf(t, [[W('10:Gibeon'), [0.2, 2.2, 9.6]], [W('11:The'), [0.3, 2.1, 8.8]]]), look: [0.0, 1.1, 2.6], fov: 46, roll: -2},
  cast: {g1: {...HG1, pose: 'scared', face: 'scared', seed: 2, look: 0.5}, g2: {...HG2, pose: 'cower', face: 'scared', seed: 5, look: 0.5}, g3: {...HG3, pose: 'scared', face: 'shock', seed: 7, look: 0.5},
    joshua: {x: 2.3, z: 3.6, pose: 'point', face: 'angry', seed: 9, look: -0.5, flip: true, scale: 1.05}}}));
// ===== 11. The people were furious. (the camp of Israel, angry)
sh(W('11:The'), (t) => base({coc: 3, pop: popAt(t, W('11:furious'), 'FURIOUS', '#ff6a3a'), ref: 'JOSHUA 9:18', shake: shakeAt(t, W('11:furious'), 3, 0.25),
  cam: {pos: kf(t, [[W('11:The'), [21.4, 2.1, 12.4]], [W('11:But'), [21.4, 2.0, 11.6]]]), look: [21.4, 1.2, 5.6], fov: 46, roll: 2},
  cast: {...CROWD('angry', {pose: 'fists'}, ['angry', 'yell', 'angry', 'yell', 'angry', 'angry', 'yell', 'angry']), joshua: JOSH({face: 'worried'})}}));
// ===== 11b. But the leaders said, we swore by the Lord. (close: Joshua, hand up)
sh(W('11:But'), (t) => base({coc: 9, ref: 'JOSHUA 9:19', pop: popAt(t, W('11:swore'), 'WE SWORE', '#ffd84a', W('11:cannot') - 0.15),
  cam: {...close(JS, -0.3, 2.9, W('11:But'), W('11:cannot') - 0.15, t, 0.35, 0.35, 1.6), fov: 42, roll: -2},
  cast: {joshua: JOSH({pose: 'pointUp', face: 'determined', look: 0.3})}}));
// ===== 11c. We cannot touch them. (Joshua stands between the crowd and the Gibeonites)
sh(W('11:cannot') - 0.15, (t) => base({coc: 4, pop: popAt(t, W('11:touch'), 'HANDS OFF', '#ffffff'),
  cam: {pos: kf(t, [[W('11:cannot') - 0.15, [22.5, 1.8, 11.4]], [W('12:So'), [22.5, 1.75, 10.8]]]), look: [22.5, 1.2, 5.2], fov: 46, roll: 3},
  cast: {joshua: {x: 22.4, z: 5.4, pose: 'welcome', face: 'determined', seed: 9, look: 0.2, scale: 1.05}, g1: {x: 23.25, z: 4.7, pose: 'scared', face: 'shock', seed: 2, look: -0.5, flip: true}, g2: {x: 23.95, z: 5.0, pose: 'cower', face: 'scared', seed: 5, look: -0.5, flip: true},
    p2: {x: 21.6, z: 6.0, pose: 'fists', face: 'angry', seed: 6, look: 0.5}, p5: {x: 20.95, z: 5.5, pose: 'fists', face: 'angry', seed: 15, look: 0.5}}}));
// ===== 12. So the tricksters became woodcutters (an old man carrying firewood)
sh(W('12:So'), (t) => {
  const k = k01(t, W('12:So'), W('12:water'));
  return base({coc: 6, ref: 'JOSHUA 9:21', pop: popAt(t, W('12:woodcutters'), 'WOODCUTTERS', '#ffd84a', W('12:water')),
    cam: {pos: [18.3 + k * 1.5, 1.65, 10.2], look: [18.3 + k * 1.5, 1.15, 6.4], fov: 44, roll: -2},
    cast: {g1: {x: 19.0 + k * 1.5, z: 6.2, pose: 'hold', item: 'wood', motion: 'walk', face: 'sad', seed: 2, look: 0.5}, g3: {x: 18.0 + k * 1.5, z: 6.6, pose: 'hold', item: 'wood', motion: 'walk', face: 'worried', seed: 7, look: 0.5}}});
});
// ===== 12b. and water carriers (a man with a jar)
sh(W('12:water'), (t) => base({coc: 10, pop: popAt(t, W('12:water'), 'WATER CARRIERS', '#7ac8ff', W('12:God')),
  cam: {...close({x: 22.6, z: 6.0}, 0.3, 2.5, W('12:water'), W('12:God'), t, 0.05, 0.3, 1.25), fov: 42, roll: 2},
  cast: {g2: {x: 22.6, z: 6.0, pose: 'hold', item: 'pitcher', motion: 'walk', face: 'calm', seed: 5, look: 0.5}}}));
// ===== 12c. for God's house. (wood laid by the altar stone in the gold light)
sh(W('12:God'), (t) => base({coc: 5, holy: k01(t, W('12:God'), W('12:God') + 0.6), holyAt: [JS.x, JS.z], pop: popAt(t, W('12:God'), "GOD'S HOUSE", '#ffd84a'), ref: 'JOSHUA 9:27',
  cam: {pos: kf(t, [[W('12:God'), [JS.x + 0.1, 1.9, JS.z + 6.8]], [W('13:Some'), [JS.x + 0.1, 1.85, JS.z + 6.2]]]), look: [JS.x + 0.1, 1.1, JS.z + 0.8], fov: 46, roll: -2},
  cast: {g1: {x: JS.x - 0.75, z: JS.z + 1.1, pose: 'hold', item: 'wood', face: 'calm', seed: 2, look: 0.5}, g2: {x: JS.x + 0.85, z: JS.z + 1.2, pose: 'hold', item: 'pitcher', face: 'calm', seed: 5, look: -0.5, flip: true}}}));
// ===== 13. Some strangers tricked Joshua with moldy bread. (dusk: the old man offers the loaf again, Joshua laughs)
sh(W('13:Some'), (t) => base({mood: 'dusk', coc: 7, pop: popAt(t, W('13:moldy'), 'MOLDY BREAD', '#9ad86a', W('13:And')),
  cam: {pos: kf(t, [[W('13:Some'), [21.3, 1.75, 8.0]], [W('13:And'), [21.3, 1.7, 7.4]]]), look: [21.3, 1.3, 3.5], fov: 44, roll: 2},
  cast: {joshua: JOSH({pose: 'shrug', face: 'laugh', look: 0.5}), g1: GB1({pose: 'give', item: 'moldy', face: 'giggle'})}}));
// ===== 13b. And he kept his promise anyway. (final crane back: Joshua's hand on the old man's shoulder, the camp at dusk)
sh(W('13:And'), (t) => {
  const k = sstep(k01(t, W('13:And'), END));
  return base({mood: 'dusk', coc: 2, pop: popAt(t, W('13:promise'), 'PROMISE KEPT', '#ffd84a'),
    cam: {pos: lerp3([21.6, 1.8, 7.6], [21.6, 3.4, 12.4], k), look: [21.6, 1.2, 4.2], fov: 46, roll: -2},
    cast: {joshua: {x: 21.1, z: 4.2, pose: 'give', face: 'calm', seed: 9, look: 0.5, scale: 1.05}, g1: {x: 22.2, z: 4.3, pose: 'hold', item: 'wood', face: 'giggle', seed: 2, look: -0.5, flip: true},
      g2: {x: 23.1, z: 4.9, pose: 'hold', item: 'pitcher', face: 'calm', seed: 5, look: -0.5, flip: true}, p1: {x: 19.6, z: 5.6, pose: 'stand', face: 'calm', seed: 3, look: 0.5}}});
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
      const P = new THREE.Group(); P.position.set(BAG.x, gH(BAG.x, BAG.z), BAG.z); this.G.add(P); P.visible = false;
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
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.36, 16), lam({color: '#9a8070'})); st.position.set(JS.x, gH(JS.x, JS.z) + 0.14, JS.z); st.castShadow = st.receiveShadow = true; this.G.add(st);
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

export const GibeonEp: React.FC = () => {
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
