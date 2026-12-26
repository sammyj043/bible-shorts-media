// Episode 66: the golden calf (Exodus 32:1-24), ~55 s, Formula v3. Engine = Gibeon.tsx (Saul/Pot/Abigail engine) + Pot's fire cards.
// Sets: Mamre camp = Israel's camp below the mount (locations12 mountain = Sinai); NEW golden calf on a pedestal, altar, crucible, earring heap, water basin, broken tablets, cloud on the mount.
// toon2 NEW items: earrings / tablets / cup / dust.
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
import timing from '../../public/episodes/66-calf/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/66-calf/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const CALF_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = CALF_FRAMES / 30;
const gH = (x: number, z: number) => groundH(x, z);

// ---------------- set constants ----------------
// The Mamre camp at the origin = Israel's camp at the foot of the mountain (locations12's big mountain at (6, -60) = Sinai).
// CALF on a stone pedestal in front of the tent, a small altar beside it, FIRE = a clay crucible on three stones, HEAP = the earrings
// piled on a cloth, WAT = a stone water basin, MS = the slope where Moses comes down, MC = where he stops at the camp edge.
const CALF = {x: 0.6, z: 1.0};
const ALT = {x: -0.75, z: 1.75};
const FIRE = {x: -2.4, z: 2.1};
const HEAP = {x: -1.15, z: 3.0};
const WAT = {x: -3.6, z: 5.2};
const MS = {x: 4.0, z: -23.0};
const MC = {x: 2.9, z: 5.2};
const AT = {x: -0.5, z: -1.15};            // Aaron at his tent door
const T_MADE = W('5:made');
const T_DUST = W('15:ground');
const T_ALTAR = W('9:The');

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  moses: {body: '#8a2a2a', long: 1.5, belt: '#d8a83a', beard: '#ece6de', hair: '#ece6de', old: true} as Costume,
  aaron: {body: '#2f5ba0', long: 1.5, belt: '#d8a83a', hood: '#d8c8a0', beard: '#8a8278'} as Costume,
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
  fire?: number; fireAt?: [number, number]; fireY?: number; fireSpread?: number;
  calf?: number;                    // 0..1 calf scale (undefined = by time)
  calfAt?: [number, number, number]; calfRy?: number; calfWalk?: number;
  dust?: boolean; heap?: number; melt?: number; gold?: number; fall?: number; broken?: boolean; cloud?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'camp', mood: 'day', shake: 0, coc: 0, cast: {}, fire: 0.36, fireAt: [FIRE.x, FIRE.z], fireSpread: 0.26, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});
const AAR = (o: Partial<CastSt> = {}): CastSt => ({...AT, pose: 'stand', face: 'calm', seed: 4, look: 0.3, scale: 1.04, ...o});
const MOS = (o: Partial<CastSt> = {}): CastSt => ({...MC, pose: 'hold2', item: 'tablets', face: 'calm', seed: 8, look: -0.4, scale: 1.06, flip: true, ...o});
const PK = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
const ANG = [160, 128, 96, 64, 32, 6, 188, -14];
// the people in a ring around the calf; `spin` turns the ring (degrees) for the dance
const RING = (face: Face2 = 'calm', o: Partial<CastSt> = {}, faces?: Face2[], n = 8, spin = 0, r = 2.25): Record<string, CastSt> => {
  const res: Record<string, CastSt> = {};
  PK.slice(0, n).forEach((k, i) => {
    const a = THREE.MathUtils.degToRad(ANG[i] + spin);
    const x = CALF.x + Math.cos(a) * r, z = CALF.z + Math.sin(a) * r * 0.9;
    res[k] = {x, z, pose: 'stand', face: faces?.[i] ?? face, seed: 3 + i * 3, look: x < CALF.x ? 0.4 : -0.4, flip: x > CALF.x + 0.2, ...o};
  });
  return res;
};
const DANCE = (t: number, n = 8) => RING('laugh', {motion: 'stomp'}, ['laugh', 'grin', 'giggle', 'laugh', 'grin', 'laugh', 'giggle', 'grin'], n, t * 14);
const dayN = (t: number, a: number, b: number) => Math.min(40, 1 + Math.floor(sstep(k01(t, a, b)) * 39));

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A whole nation melted their earrings. (Aaron + a man drop gold earrings into the glowing crucible)
sh(0, (t) => base({coc: 6, ref: 'EXODUS 32:3', melt: 1, fire: 0.5,
  pop: {text: 'GOLD EARRINGS', k: 0.3 + t, color: '#ffd84a'}, popY: 300,
  sparkle: {at: [FIRE.x, 0.7, FIRE.z], k: (t * 0.9) % 1, s: 0.5},
  cam: {pos: kf(t, [[0, [FIRE.x + 0.1, 1.6, FIRE.z + 5.0]], [W('0:To'), [FIRE.x + 0.1, 1.55, FIRE.z + 4.5]]]), look: [FIRE.x + 0.1, 0.95, FIRE.z], fov: 46, roll: -2},
  cast: {aaron: AAR({x: FIRE.x + 0.75, z: FIRE.z + 0.25, pose: 'give', item: 'earrings', face: 'determined', flip: true, look: -0.4}),
    p3: {x: FIRE.x - 0.7, z: FIRE.z + 0.35, pose: 'give', item: 'earrings', face: 'grin', seed: 9, look: 0.4}}}));
// ===== 0b. To make a cow. (low hero angle: the golden calf on its pedestal, sparkle)
sh(W('0:To'), (t) => base({coc: 4, calf: 1, pop: popAt(t, W('0:cow'), 'A COW?!', '#ffd84a'), popY: 300, rays: 0.5,
  sparkle: {at: [CALF.x + 0.2, 1.4, CALF.z], k: k01(t, W('0:cow'), W('0:cow') + 0.9), s: 0.8},
  cam: {pos: kf(t, [[W('0:To'), [CALF.x + 1.0, 0.7, CALF.z + 4.6]], [W('1:You'), [CALF.x + 0.8, 0.75, CALF.z + 4.0]]]), look: [CALF.x + 0.15, 1.15, CALF.z], fov: 46, roll: 3},
  cast: {p1: {x: CALF.x - 1.35, z: CALF.z + 0.6, pose: 'cheer', face: 'laugh', seed: 3, look: 0.4}, p2: {x: CALF.x + 1.55, z: CALF.z + 0.5, pose: 'armsUp', face: 'grin', seed: 6, look: -0.4, flip: true}}}));
// ===== 1. You see, Moses had gone up the mountain (Moses climbing the slope, the cloud on the mountain)
sh(W('1:You'), (t) => {
  const k = k01(t, W('1:You'), W('1:meet'));
  return base({coc: 2, cloud: 1, ref: 'EXODUS 24:18', pop: popAt(t, W('1:Moses'), 'MOSES', '#ffd84a', 99, 'UP THE MOUNTAIN'), popY: 300,
    cam: {pos: kf(t, [[W('1:You'), [MS.x + 1.0, 1.3, MS.z + 5.6]], [W('1:meet'), [MS.x + 0.9, 1.3, MS.z + 4.9]]]), look: [MS.x + 0.2, 1.3, MS.z + 0.4], fov: 46, roll: -2},
    cast: {moses: {x: MS.x, z: MS.z + 1.2 - k * 1.0, pose: 'stand', item: 'staff', motion: 'walk', face: 'determined', seed: 8, look: -0.3, scale: 1.06}}});
});
// ===== 1b. to meet God. (tilt up to the cloud and glow on the top of the mount)
sh(W('1:meet'), (t) => base({coc: 0, cloud: 1, rays: 0.7, pop: popAt(t, W('1:God'), 'TO MEET GOD', '#ffd84a'), popY: 300,
  cam: {pos: kf(t, [[W('1:meet'), [-2, 1.4, 6.5]], [W('1:Forty'), [-2, 1.6, 5.5]]]), look: [6, 21, -58], fov: 46, roll: 2}}));
// ===== 1c. Forty days later, (the camp waiting, a day counter ticking up to 40)
sh(W('1:Forty'), (t) => base({coc: 4, calf: 0, pop: {text: `DAY ${dayN(t, W('1:Forty'), W('1:he') + 0.2)}`, k: t < W('1:Forty') + 0.3 ? k01(t, W('1:Forty'), W('1:Forty') + 0.6) : 1, color: '#ffd84a'}, popY: 300,
  cam: {pos: kf(t, [[W('1:Forty'), [0.6, 1.75, 9.6]], [W('1:still'), [0.6, 1.7, 8.9]]]), look: [0.6, 1.15, 2.8], fov: 46, roll: 2},
  cast: {p1: {x: -0.9, z: 3.0, pose: 'cross', face: 'calm', seed: 3, look: -0.2}, p2: {x: 0.2, z: 3.4, pose: 'hands', face: 'worried', seed: 6, look: -0.3}, p4: {x: 1.3, z: 3.1, pose: 'cross', face: 'sad', seed: 12, look: -0.3, flip: true}, p5: {x: 2.2, z: 2.7, pose: 'stand', face: 'worried', seed: 15, look: -0.4, flip: true}}}));
// ===== 1d. he still wasn't back. (close: a man staring at the empty mountain: ?)
sh(W('1:still'), (t) => base({coc: 10, calf: 0, question: k01(t, W('1:back'), W('1:back') + 0.5),
  cam: {...close({x: 0.2, z: 3.4}, 0.25, 2.5, W('1:still'), W('2:So'), t, 0.05, 0.3, 1.25), fov: 42, roll: -3},
  cast: {p2: {x: 0.2, z: 3.4, pose: 'hands', face: 'worried', seed: 6, look: -0.5}}}));
// ===== 2. So the people went to his brother Aaron. (the crowd walks up to Aaron's tent)
sh(W('2:So'), (t) => {
  const k = sstep(k01(t, W('2:So'), W('2:Aaron') + 0.3)); const w = k < 1 ? 'walk' : 'none';
  return base({coc: 3, calf: 0,
    cam: {pos: kf(t, [[W('2:So'), [1.2, 1.8, 7.2]], [W('2:brother'), [1.1, 1.75, 6.6]]]), look: [1.2, 1.15, -0.3], fov: 46, roll: -2},
    cast: {aaron: AAR({face: 'calm'}), p1: {x: 2.2 - k * 1.0, z: 0.4, pose: 'stand', motion: w, face: 'determined', seed: 3, look: -0.5, flip: true}, p2: {x: 2.8 - k * 1.1, z: 1.1, pose: 'stand', motion: w, face: 'worried', seed: 6, look: -0.5, flip: true},
      p4: {x: 2.4 - k * 1.0, z: 1.8, pose: 'stand', motion: w, face: 'angry', seed: 12, look: -0.5, flip: true}}});
});
// ===== 2b. his brother Aaron. (close: Aaron at his tent door)
sh(W('2:brother'), (t) => base({coc: 10, calf: 0, pop: popAt(t, W('2:Aaron'), 'AARON', '#ffd84a', 99, "MOSES' BROTHER"), popY: 270,
  cam: {...close(AT, 0.3, 2.6, W('2:brother'), W('3:Up'), t, 0.05, 0.3, 1.25), fov: 42, roll: 2},
  cast: {aaron: AAR({face: 'worried', look: 0.4})}}));
// ===== 3. [people] Up, make us gods. (the crowd yells at Aaron)
sh(W('3:Up'), (t) => base({coc: 5, calf: 0, ref: 'EXODUS 32:1', pop: popAt(t, W('3:make'), 'MAKE US GODS', '#ffd84a', W('3:As')), shake: shakeAt(t, W('3:Up'), 3, 0.3),
  cam: {pos: kf(t, [[W('3:Up'), [0.35, 1.7, 5.9]], [W('3:As'), [0.35, 1.65, 5.3]]]), look: [0.3, 1.2, -0.3], fov: 44, roll: 2},
  cast: {aaron: AAR({face: 'worried', pose: 'scared'}), p1: {x: 0.75, z: 0.15, pose: 'fists', face: 'yell', seed: 3, look: -0.5, flip: true, talk: talk(t)}, p4: {x: 1.5, z: 0.7, pose: 'pointUp', face: 'angry', seed: 12, look: -0.5, flip: true}}}));
// ===== 3b. As for this Moses, we wot not what is become of him. (close: a man shrugs at the mountain)
sh(W('3:As'), (t) => base({coc: 10, calf: 0, pop: popAt(t, W('3:wot'), 'NO IDEA', '#ffffff'),
  cam: {...close({x: 1.5, z: 0.7}, -0.3, 2.5, W('3:As'), W('4:And'), t, 0.05, 0.3, 1.25), fov: 42, roll: -2},
  cast: {p4: {x: 1.5, z: 0.7, pose: 'shrug', face: 'angry', seed: 12, look: -0.3, flip: true, talk: talk(t)}}}));
// ===== 4. And Aaron didn't argue. (close: Aaron, a shrug)
sh(W('4:And'), (t) => base({coc: 10, calf: 0, pop: popAt(t, W('4:argue'), 'NO ARGUMENT', '#ffffff'),
  cam: {...close(AT, -0.3, 2.6, W('4:And'), W('4:He'), t, 0.05, 0.3, 1.25), fov: 42, roll: 3},
  cast: {aaron: AAR({pose: 'shrug', face: 'calm', look: 0.2})}}));
// ===== 4b. He said, bring me your gold earrings. (people bring earrings to Aaron; the heap grows)
sh(W('4:He'), (t) => base({coc: 4, calf: 0, ref: 'EXODUS 32:2', heap: k01(t, W('4:bring'), W('5:He')), pop: popAt(t, W('4:gold'), 'GOLD EARRINGS', '#ffd84a'),
  cam: {pos: kf(t, [[W('4:He'), [HEAP.x + 0.1, 1.65, HEAP.z + 5.4]], [W('4:earrings'), [HEAP.x + 0.1, 1.6, HEAP.z + 4.9]]]), look: [HEAP.x + 0.1, 0.9, HEAP.z], fov: 46, roll: -2},
  cast: {aaron: AAR({x: HEAP.x - 0.65, z: HEAP.z - 0.35, pose: 'give', face: 'calm', look: 0.4}), p3: {x: HEAP.x + 0.7, z: HEAP.z + 0.15, pose: 'give', item: 'earrings', face: 'grin', seed: 9, look: -0.4, flip: true},
    p5: {x: HEAP.x + 0.35, z: HEAP.z - 0.9, pose: 'hold', item: 'earrings', face: 'laugh', seed: 15, look: -0.4, flip: true}}}));
// ===== 4c. earrings (insert: the pile of gold earrings)
sh(W('4:earrings'), (t) => base({coc: 9, calf: 0, heap: 1, sparkle: {at: [HEAP.x, 0.25, HEAP.z], k: k01(t, W('4:earrings'), W('5:He')), s: 0.5},
  cam: {pos: kf(t, [[W('4:earrings'), [HEAP.x + 0.2, 0.95, HEAP.z + 1.7]], [W('5:He'), [HEAP.x + 0.15, 0.85, HEAP.z + 1.4]]]), look: [HEAP.x, 0.15, HEAP.z], fov: 44, roll: 4}}));
// ===== 5. He melted them down, (the earrings go into the glowing crucible)
sh(W('5:He'), (t) => base({coc: 8, calf: 0, melt: k01(t, W('5:He'), W('5:down') + 0.3), fire: 0.55, heap: 0.3, pop: popAt(t, W('5:melted'), 'MELTED', '#ff9a3a', W('5:shaped')),
  cam: {pos: kf(t, [[W('5:He'), [FIRE.x + 0.4, 1.2, FIRE.z + 2.9]], [W('5:shaped'), [FIRE.x + 0.4, 1.1, FIRE.z + 2.5]]]), look: [FIRE.x + 0.4, 0.75, FIRE.z], fov: 44, roll: -3},
  cast: {aaron: AAR({x: FIRE.x + 0.75, z: FIRE.z + 0.2, pose: 'give', item: 'earrings', face: 'determined', flip: true, look: -0.4})}}));
// ===== 5b. shaped it with a tool, (Aaron works on the half-made calf: sparkles on each touch)
sh(W('5:shaped'), (t) => base({coc: 6, calf: 0.55 + 0.4 * k01(t, W('5:shaped'), W('5:made')), ref: 'EXODUS 32:4', pop: popAt(t, W('5:tool'), 'A GRAVING TOOL', '#ffffff', W('5:made')),
  sparkle: {at: [CALF.x + 0.5, 1.4, CALF.z], k: (k01(t, W('5:shaped'), W('5:made')) * 3) % 1, s: 0.5},
  cam: {pos: kf(t, [[W('5:shaped'), [CALF.x - 0.35, 1.5, CALF.z + 4.0]], [W('5:made'), [CALF.x - 0.3, 1.45, CALF.z + 3.5]]]), look: [CALF.x - 0.35, 1.0, CALF.z + 0.2], fov: 46, roll: 2},
  cast: {aaron: AAR({x: CALF.x - 0.8, z: CALF.z + 0.55, pose: 'reach', face: 'determined', look: 0.4})}}));
// ===== 5c. and made a golden calf. (the finished calf, low angle, rays)
sh(W('5:made'), (t) => base({coc: 4, calf: 1, rays: 0.6, pop: popAt(t, W('5:golden'), 'A GOLDEN CALF', '#ffd84a'),
  sparkle: {at: [CALF.x + 0.2, 1.4, CALF.z], k: k01(t, W('5:golden'), W('5:golden') + 0.9), s: 0.8},
  cam: {pos: kf(t, [[W('5:made'), [CALF.x - 0.6, 0.7, CALF.z + 4.0]], [W('6:But'), [CALF.x - 0.3, 0.75, CALF.z + 3.5]]]), look: [CALF.x + 0.1, 1.15, CALF.z], fov: 46, roll: -3},
  cast: {}}));
// ===== 6. But here's the weird part. (gray freeze: the crowd stares at the calf)
sh(W('6:But'), (t) => base({coc: 2, gray: 0.9, freeze: W('6:But') + 0.3, pop: popAt(t, W('6:weird'), 'THE WEIRD PART', '#ffffff'),
  cam: {pos: [0.9, 2.3, 9.8], look: [0.7, 1.15, 1.8], fov: 46, roll: -2},
  cast: {...RING('shock', {}, undefined, 6), aaron: AAR({x: CALF.x - 1.1, z: CALF.z + 0.4, pose: 'welcome', face: 'grin'})}}));
// ===== 7. They pointed at a calf they had just made, (the crowd points at it)
sh(W('7:They'), (t) => base({coc: 3, pop: popAt(t, W('7:pointed'), 'POINTING', '#ffffff', W('7:just')),
  cam: {pos: kf(t, [[W('7:They'), [1.6, 1.75, 8.2]], [W('7:just'), [1.4, 1.7, 7.5]]]), look: [0.8, 1.15, 1.8], fov: 46, roll: 2},
  cast: RING('grin', {pose: 'point'}, ['grin', 'laugh', 'grin', 'shock', 'grin', 'laugh'], 6)}));
// ===== 7b. they had just made, (insert: the fresh calf, still shining)
sh(W('7:just'), (t) => base({coc: 8, pop: popAt(t, W('7:just'), 'JUST MADE', '#ffd84a'),
  sparkle: {at: [CALF.x + 0.3, 1.3, CALF.z], k: k01(t, W('7:just'), W('8:These')), s: 0.6},
  cam: {pos: kf(t, [[W('7:just'), [CALF.x + 0.7, 1.45, CALF.z + 3.9]], [W('8:These'), [CALF.x + 0.6, 1.4, CALF.z + 3.5]]]), look: [CALF.x + 0.4, 1.15, CALF.z], fov: 44, roll: -3}}));
// ===== 8. [people] These be thy gods, O Israel, (close: a man points at the calf and shouts)
sh(W('8:These'), (t) => base({coc: 9, ref: 'EXODUS 32:4', pop: popAt(t, W('8:gods'), 'THY GODS', '#ffd84a', W('8:which')),
  cam: {pos: kf(t, [[W('8:These'), [CALF.x - 0.5, 1.5, CALF.z + 4.8]], [W('8:which'), [CALF.x - 0.45, 1.45, CALF.z + 4.3]]]), look: [CALF.x - 0.35, 1.3, CALF.z + 1.9], fov: 42, roll: 2},
  cast: {p1: {x: CALF.x - 0.75, z: CALF.z + 2.0, pose: 'point', face: 'yell', seed: 3, look: 0.4, talk: talk(t)}}}));
// ===== 8b. which brought thee up out of the land of Egypt. (the crowd cheers around the calf)
sh(W('8:which'), (t) => base({coc: 3, pop: popAt(t, W('8:Egypt'), 'OUT OF EGYPT?!', '#ffd84a'), popY: 290,
  cam: {pos: kf(t, [[W('8:which'), [-1.2, 1.9, 8.6]], [W('9:The'), [1.8, 1.9, 8.4]]]), look: [0.6, 1.15, 1.8], fov: 46, roll: -2},
  cast: RING('laugh', {pose: 'armsUp'}, ['laugh', 'yell', 'grin', 'laugh', 'yell', 'grin', 'laugh', 'grin'], 7)}));
// ===== 9. The next day, a feast. (dawn: the altar smoking, the people gathered)
sh(W('9:The'), (t) => base({mood: 'dawn', coc: 2, ref: 'EXODUS 32:6', fire: 0.42, fireAt: [ALT.x, ALT.z], fireY: 0.5, fireSpread: 0.35, pop: popAt(t, W('9:next'), 'NEXT DAY', '#ffd84a', W('9:feast')),
  cam: {pos: kf(t, [[W('9:The'), [0.2, 2.6, 10.6]], [W('9:Eating'), [0.2, 2.3, 9.4]]]), look: [0.2, 1.2, 1.8], fov: 46, roll: 2},
  cast: RING('grin', {pose: 'cheer'}, undefined, 6)}));
sh(W('9:feast'), (t) => base({mood: 'dawn', coc: 2, fire: 0.42, fireAt: [ALT.x, ALT.z], fireY: 0.5, fireSpread: 0.35, pop: popAt(t, W('9:feast'), 'A FEAST', '#ffd84a'),
  cam: {pos: kf(t, [[W('9:feast'), [0.2, 2.2, 9.0]], [W('9:Eating'), [0.2, 2.1, 8.5]]]), look: [0.2, 1.2, 1.8], fov: 46, roll: 2},
  cast: RING('laugh', {pose: 'cheer'}, undefined, 6)}));
// ===== 9b. Eating, (close: a man with a loaf)
sh(W('9:Eating'), (t) => base({coc: 10, fire: 0.42, fireAt: [ALT.x, ALT.z], fireY: 0.5, fireSpread: 0.35, pop: popAt(t, W('9:Eating'), 'EATING', '#ffffff'),
  cam: {...close({x: -1.2, z: 3.3}, 0.3, 2.5, W('9:Eating'), W('9:drinking'), t, 0.05, 0.3, 1.25), fov: 42, roll: 3},
  cast: {p4: {x: -1.2, z: 3.3, pose: 'give', item: 'bread', face: 'laugh', seed: 12, look: 0.3}}}));
// ===== 9c. drinking, (close: a man with a cup)
sh(W('9:drinking'), (t) => base({coc: 10, pop: popAt(t, W('9:drinking'), 'DRINKING', '#ffffff'),
  cam: {...close({x: 2.2, z: 3.2}, -0.3, 2.5, W('9:drinking'), W('9:dancing'), t, 0.05, 0.3, 1.25), fov: 42, roll: -3},
  cast: {p6: {x: 2.2, z: 3.2, pose: 'hold', item: 'cup', face: 'giggle', seed: 18, look: -0.3}}}));
// ===== 9d. dancing. (the whole ring dances around the calf, camera circling)
sh(W('9:dancing'), (t) => {
  const k = k01(t, W('9:dancing'), W('10:Then'));
  const a = -0.5 + k * 0.6;
  return base({coc: 3, pop: popAt(t, W('9:dancing'), 'DANCING', '#ffd84a'),
    cam: {pos: [CALF.x + Math.sin(a) * 8.6, 2.2, CALF.z + Math.cos(a) * 8.6], look: [CALF.x, 1.15, CALF.z + 0.6], fov: 46, roll: 3},
    cast: DANCE(t)});
});
// ===== 10. Then Moses came down with two stone tablets. (Moses walks down the slope, tablets in his arms)
sh(W('10:Then'), (t) => {
  const k = k01(t, W('10:Then'), W('10:two'));
  return base({coc: 3, cloud: 1, ref: 'EXODUS 32:15', pop: popAt(t, W('10:Moses'), 'MOSES', '#ffd84a', 99, 'COMING DOWN'), popY: 290,
    cam: {pos: kf(t, [[W('10:Then'), [MS.x + 1.0, 0.9, MS.z + 5.6]], [W('10:two'), [MS.x + 0.9, 0.95, MS.z + 5.0]]]), look: [MS.x + 0.3, 1.5, MS.z + 0.4], fov: 46, roll: 2},
    cast: {moses: {x: MS.x, z: MS.z - 0.5 + k * 1.0, pose: 'hold2', item: 'tablets', motion: 'walk', face: 'calm', seed: 8, look: 0.2, scale: 1.06}}});
});
// ===== 10b. two stone tablets. (close: the two tablets)
sh(W('10:two'), (t) => base({coc: 10, cloud: 1, pop: popAt(t, W('10:two'), '2 STONE TABLETS', '#ffffff'), popY: 260,
  cam: {...close({x: MS.x, z: MS.z + 0.5}, 0.2, 2.5, W('10:two'), W('10:Written'), t, -0.2, 0.3, 1.0), fov: 42, roll: -2},
  cast: {moses: {x: MS.x, z: MS.z + 0.5, pose: 'hold2', item: 'tablets', face: 'calm', seed: 8, look: 0.1, scale: 1.06}}}));
// ===== 10c. Written by God himself. (gold light on the tablets)
sh(W('10:Written'), (t) => base({coc: 9, cloud: 1, holy: k01(t, W('10:Written'), W('10:Written') + 0.6), holyAt: [MS.x, MS.z + 0.5], rays: 0.6, ref: 'EXODUS 32:16', pop: popAt(t, W('10:God'), 'WRITTEN BY GOD', '#ffd84a'), popY: 260,
  sparkle: {at: [MS.x - 0.2, 1.15, MS.z + 0.7], k: k01(t, W('10:God'), W('10:God') + 0.9), s: 0.6},
  cam: {...close({x: MS.x, z: MS.z + 0.5}, -0.2, 2.6, W('10:Written'), W('11:He'), t, -0.2, 0.3, 1.0), fov: 42, roll: 2},
  cast: {moses: {x: MS.x, z: MS.z + 0.5, pose: 'hold2', item: 'tablets', face: 'grin', seed: 8, look: -0.1, scale: 1.06}}}));
// ===== 11. He saw the dancing. (the camp edge: the dance in full swing, Moses walks in, shocked)
sh(W('11:He'), (t) => base({coc: 3, pop: popAt(t, W('11:dancing'), 'DANCING?!', '#ff6a3a'),
  cam: {pos: kf(t, [[W('11:He'), [1.9, 1.9, 10.8]], [W('11:And'), [1.9, 1.85, 10.1]]]), look: [1.9, 1.2, 3.0], fov: 46, roll: -3},
  cast: {...DANCE(t, 6), moses: MOS({face: 'shock'})}}));
// ===== 11b. And he smashed (close: Moses lifts the tablets over his head)
sh(W('11:And'), (t) => base({coc: 10, pop: popAt(t, W('11:smashed'), 'SMASH!', '#ff6a3a'),
  cam: {...close(MC, 0.3, 2.9, W('11:And'), W('11:tablets'), t, 0.1, 0.35, 1.45), fov: 44, roll: -4},
  cast: {moses: MOS({pose: 'armsUp', face: 'yell'})}}));
// ===== 11c. the tablets on the ground. (punch: the broken pieces at his feet)
sh(W('11:tablets'), (t) => base({coc: 6, broken: true, shake: shakeAt(t, W('11:tablets'), 2.2, 1), ref: 'EXODUS 32:19', pop: popAt(t, W('11:ground'), 'BROKEN', '#ffffff'),
  cam: {pos: kf(t, [[W('11:tablets'), [MC.x - 0.3, 0.9, MC.z + 3.6]], [W('12:He'), [MC.x - 0.3, 1.0, MC.z + 3.9]]]), look: [MC.x - 0.2, 0.75, MC.z + 0.3], fov: 46, roll: 4},
  cast: {moses: MOS({pose: 'fists', item: '', face: 'angry'})}}));
// ===== 12. He asked Aaron what happened. (Moses points at the calf, Aaron squirms)
sh(W('12:He'), (t) => base({coc: 4, ref: 'EXODUS 32:21', pop: popAt(t, W('12:what'), 'WHAT HAPPENED?', '#ffffff', W('12:And')),
  cam: {pos: kf(t, [[W('12:He'), [CALF.x + 0.6, 1.7, CALF.z + 7.4]], [W('13:I'), [CALF.x + 0.6, 1.65, CALF.z + 6.7]]]), look: [CALF.x + 0.6, 1.2, CALF.z + 1.6], fov: 46, roll: 2},
  cast: {moses: {x: CALF.x + 1.65, z: CALF.z + 1.75, pose: 'point', face: 'angry', seed: 8, look: -0.5, flip: true, scale: 1.06}, aaron: AAR({x: CALF.x - 0.45, z: CALF.z + 1.9, pose: 'scared', face: 'worried', look: 0.4})}}));
// ===== 13. [aaron] I cast it into the fire, (close: Aaron, sheepish, waving at the fire)
sh(W('13:I'), (t) => base({coc: 10, ref: 'EXODUS 32:24', pop: popAt(t, W('13:fire'), 'INTO THE FIRE', '#ff9a3a', W('13:there')),
  cam: {...close({x: CALF.x - 0.45, z: CALF.z + 1.9}, -0.3, 2.5, W('13:I'), W('13:there'), t, 0.05, 0.3, 1.25), fov: 42, roll: -2},
  cast: {aaron: AAR({x: CALF.x - 0.45, z: CALF.z + 1.9, pose: 'shrug', face: 'grin', look: -0.2, talk: talk(t)})}}));
// ===== 13b. and there came out this calf. (gag: the calf rises up out of the flames)
sh(W('13:there'), (t) => {
  const k = sstep(k01(t, W('13:there'), W('13:calf')));
  return base({coc: 6, fire: 0.75, fireSpread: 0.5, calf: 0.5 + k * 0.5, fireAt: [FIRE.x + 0.95, FIRE.z], calfAt: [FIRE.x + 0.95, FIRE.z - 0.1, -0.45 + k * 0.5], calfRy: -0.2, pop: popAt(t, W('13:calf'), 'THIS CALF', '#ffd84a'),
    sparkle: {at: [FIRE.x + 0.95, 0.9, FIRE.z], k: k01(t, W('13:calf'), W('13:calf') + 0.8), s: 0.6},
    cam: {pos: kf(t, [[W('13:there'), [FIRE.x + 0.8, 1.0, FIRE.z + 3.8]], [W('14:Like'), [FIRE.x + 0.8, 0.95, FIRE.z + 3.4]]]), look: [FIRE.x + 1.05, 0.75, FIRE.z], fov: 44, roll: 3}});
});
// ===== 14. Like it just walked out. (the calf trots out of the fire; Moses, arms crossed, isn't buying it)
sh(W('14:Like'), (t) => {
  const k = k01(t, W('14:Like'), W('15:So'));
  return base({coc: 4, fire: 0.6, fireSpread: 0.4, fireAt: [FIRE.x + 0.95, FIRE.z], calf: 1, calfAt: [FIRE.x + 1.0 + k * 0.9, FIRE.z + 0.1, 0.05 + Math.abs(Math.sin(k * 14)) * 0.05], calfRy: 0, calfWalk: 1,
    pop: popAt(t, W('14:walked'), 'IT JUST WALKED OUT', '#ffffff'),
    cam: {pos: kf(t, [[W('14:Like'), [FIRE.x + 1.5, 1.25, FIRE.z + 5.6]], [W('15:So'), [FIRE.x + 1.6, 1.2, FIRE.z + 5.2]]]), look: [FIRE.x + 1.55, 0.85, FIRE.z], fov: 46, roll: -2},
    cast: {moses: {x: FIRE.x + 2.6, z: FIRE.z + 0.35, pose: 'cross', face: 'smug', seed: 8, look: -0.5, flip: true, scale: 1.06}}});
});
// ===== 15. So Moses burned the calf, (the calf burns on its pedestal)
sh(W('15:So'), (t) => base({coc: 5, calf: 1, fire: 1.1, fireAt: [CALF.x, CALF.z], fireY: 0.45, fireSpread: 0.55, ref: 'EXODUS 32:20', pop: popAt(t, W('15:burned'), 'BURNED', '#ff6a3a'),
  cam: {pos: kf(t, [[W('15:So'), [CALF.x + 0.9, 1.6, CALF.z + 5.2]], [W('15:ground'), [CALF.x + 0.9, 1.55, CALF.z + 4.6]]]), look: [CALF.x + 0.6, 1.1, CALF.z + 0.4], fov: 46, roll: 2},
  cast: {moses: {x: CALF.x + 1.35, z: CALF.z + 1.0, pose: 'point', face: 'angry', seed: 8, look: -0.5, flip: true, scale: 1.06}}}));
// ===== 15b. ground it to powder, (insert: a pile of gold dust on the pedestal)
sh(W('15:ground'), (t) => base({coc: 8, dust: true, calf: 0, pop: popAt(t, W('15:powder'), 'POWDER', '#ffd84a'),
  sparkle: {at: [CALF.x, 0.75, CALF.z], k: k01(t, W('15:powder'), W('15:threw')), s: 0.5},
  cam: {pos: kf(t, [[W('15:ground'), [CALF.x + 0.2, 1.25, CALF.z + 1.9]], [W('15:threw'), [CALF.x + 0.15, 1.15, CALF.z + 1.6]]]), look: [CALF.x, 0.55, CALF.z], fov: 44, roll: -3}}));
// ===== 15c. and threw it in the water. (Moses scatters the gold dust on the water; it turns gold)
sh(W('15:threw'), (t) => base({coc: 5, dust: false, calf: 0, fall: k01(t, W('15:threw'), W('16:A')), gold: k01(t, W('15:water') - 0.2, W('15:water') + 0.6), pop: popAt(t, W('15:water'), 'IN THE WATER', '#7ac8ff'),
  cam: {pos: kf(t, [[W('15:threw'), [WAT.x + 0.5, 1.7, WAT.z + 4.6]], [W('16:A'), [WAT.x + 0.5, 1.75, WAT.z + 4.1]]]), look: [WAT.x + 0.5, 0.8, WAT.z], fov: 46, roll: 2},
  cast: {moses: {x: WAT.x + 1.25, z: WAT.z + 0.35, pose: 'give', item: 'dust', face: 'angry', seed: 8, look: -0.5, flip: true, scale: 1.06}}}));
// ===== 16. A whole nation melted their earrings to make a cow. (the people line up at the gold water with cups)
sh(W('16:A'), (t) => base({coc: 4, calf: 0, gold: 1, pop: popAt(t, W('16:earrings'), 'THEIR EARRINGS', '#ffd84a', W('16:And')),
  cam: {pos: kf(t, [[W('16:A'), [WAT.x + 0.3, 1.8, WAT.z + 6.4]], [W('16:And'), [WAT.x + 0.3, 1.75, WAT.z + 5.7]]]), look: [WAT.x + 0.3, 1.1, WAT.z + 0.6], fov: 46, roll: -2},
  cast: {p1: {x: WAT.x - 0.75, z: WAT.z + 1.0, pose: 'hold', item: 'cup', face: 'worried', seed: 3, look: 0.3}, p2: {x: WAT.x + 0.1, z: WAT.z + 1.25, pose: 'hold', item: 'cup', face: 'sad', seed: 6, look: 0.1},
    p4: {x: WAT.x + 1.1, z: WAT.z + 1.0, pose: 'hold', item: 'cup', face: 'worried', seed: 12, look: -0.3, flip: true}, moses: {x: WAT.x + 0.3, z: WAT.z - 1.3, pose: 'cross', face: 'determined', seed: 8, look: 0, scale: 1.06}}}));
// ===== 16b. And Moses made them drink it. (close on one man drinking, then a crane up over the camp and the mountain)
sh(W('16:And'), (t) => {
  const k = sstep(k01(t, W('16:drink'), END));
  return base({coc: 6 - k * 4, calf: 0, gold: 1, pop: popAt(t, W('16:drink'), 'DRINK IT', '#ffd84a'),
    cam: {pos: lerp3([WAT.x + 0.35, 1.5, WAT.z + 3.6], [WAT.x + 0.8, 3.2, WAT.z + 8.2], k), look: lerp3([WAT.x + 0.15, 1.3, WAT.z + 1.2], [WAT.x + 0.5, 1.3, WAT.z], k), fov: 44, roll: 2},
    cast: {p1: {x: WAT.x - 1.0, z: WAT.z + 1.0, pose: 'hold', item: 'cup', face: 'worried', seed: 3, look: 0.3}, p2: {x: WAT.x + 0.1, z: WAT.z + 1.25, pose: 'hold', item: 'cup', face: 'sad', seed: 6, look: 0.1},
      p4: {x: WAT.x + 1.1, z: WAT.z + 1.0, pose: 'hold', item: 'cup', face: 'worried', seed: 12, look: -0.3, flip: true}, moses: {x: WAT.x + 0.3, z: WAT.z - 1.3, pose: 'cross', face: 'determined', seed: 8, look: 0, scale: 1.06}}});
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
type CalfG = THREE.Group & {userData: {legs: THREE.Object3D[]; head: THREE.Object3D}};
function makeCalf(lam: (o: THREE.MeshLambertMaterialParameters) => THREE.Material): CalfG {
  const C = new THREE.Group() as CalfG;
  const gold = lam({color: '#f2b82a'}), gold2 = lam({color: '#c8861a'}), dark = lam({color: '#3a2410'}), lite = lam({color: '#ffe27a'});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), gold); body.scale.set(1.08, 0.6, 0.52); body.position.set(0, 0.64, 0); body.castShadow = true; C.add(body);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), lite); back.scale.set(1.4, 0.35, 0.6); back.position.set(0.02, 0.86, 0); C.add(back);
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz] of [[0.34, 0.14], [-0.32, -0.14], [0.34, -0.14], [-0.32, 0.14]]) {
    const pv = new THREE.Group(); pv.position.set(lx, 0.6, lz); C.add(pv);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.56, 10), gold); l.position.y = -0.3; l.castShadow = true; pv.add(l);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 10), gold2); h.position.y = -0.58; pv.add(h);
    legs.push(pv);
  }
  const H = new THREE.Group(); H.position.set(0.46, 0.7, 0); C.add(H);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.4, 12), gold); neck.rotation.z = -1.15; neck.position.set(0.1, 0.06, 0); neck.castShadow = true; H.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), gold); head.scale.set(1.25, 1.0, 0.9); head.position.set(0.3, 0.16, 0); head.castShadow = true; H.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), gold2); snout.scale.set(0.9, 0.8, 1.0); snout.position.set(0.5, 0.08, 0); H.add(snout);
  for (const sz of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 8), lite); horn.position.set(0.24, 0.36, sz * 0.14); horn.rotation.set(sz * -0.9, 0, 0.1); horn.castShadow = true; H.add(horn);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gold2); ear.scale.set(0.6, 0.35, 1.3); ear.position.set(0.18, 0.22, sz * 0.22); ear.rotation.x = sz * 0.4; H.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), dark); eye.position.set(0.42, 0.22, sz * 0.1); H.add(eye);
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), dark); nos.position.set(0.62, 0.08, sz * 0.05); H.add(nos);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.42, 6), gold); tail.position.set(-0.56, 0.5, 0); tail.rotation.z = -0.25; C.add(tail);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), gold2); tuft.scale.y = 1.6; tuft.position.set(-0.61, 0.28, 0); C.add(tuft);
  C.userData = {legs, head: H};
  return C;
}
function waterTex(gold: boolean) {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  if (gold) { gr.addColorStop(0, '#c88a1a'); gr.addColorStop(0.7, '#f2b82a'); gr.addColorStop(1, '#ffe27a'); }
  else { gr.addColorStop(0, '#123a6a'); gr.addColorStop(0.55, '#1f6aa0'); gr.addColorStop(0.9, '#3aa8c0'); gr.addColorStop(1, '#8ad8d0'); }
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = gold ? 'rgba(255,246,200,0.8)' : 'rgba(220,245,255,0.7)'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const r = 20 + i * 12, a = i * 0.9; g.beginPath(); g.arc(S / 2 + Math.cos(a) * 10, S / 2 + Math.sin(a) * 8, r, a, a + 1.1); g.stroke(); }
  g.strokeStyle = 'rgba(30,20,20,0.5)'; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) { const r = 40 + i * 16, a = 2 + i * 1.3; g.beginPath(); g.arc(S / 2, S / 2, r, a, a + 0.7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
class CalfWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  flames: THREE.Mesh[] = []; flameCtx: CanvasRenderingContext2D; flameTex: THREE.CanvasTexture; fireGlow: THREE.Sprite;
  calf: CalfG; ped: THREE.Mesh; dust: THREE.Mesh; altar: THREE.Group; molten: THREE.Mesh; rings: THREE.Mesh[] = []; heapCloth: THREE.Mesh;
  water: THREE.Mesh; waterGold: THREE.Mesh; fallen: THREE.Sprite[] = []; broken: THREE.Group; clouds: THREE.Sprite[] = []; peakGlow: THREE.Sprite;
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    const U = this.G.userData as any;
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;
    (U.sheep as THREE.Object3D[]).forEach((s) => { s.visible = false; });
    // clear locations12 rocks/scrub out of the camp front, the set pieces and Moses' path down the slope
    const spots = [CALF, ALT, FIRE, HEAP, WAT, MC, {x: 2.5, z: 4}, {x: -1, z: 5}, {x: 1, z: 7}, {x: 3, z: 8}, {x: -3, z: 8}, {x: 5, z: 9}, {x: -5, z: 4}, {x: 6, z: 3},
      ...[-12, -15, -18, -21, -24, -27].flatMap((z) => [1, 4, 7].map((x) => ({x, z})))];
    this.G.children.forEach((c) => {
      if (c === U.bush || c === U.sandals || c === U.E || (U.sheep as THREE.Object3D[]).includes(c)) return;
      const p = c.position;
      if (Math.abs(p.z) > 45 || (p.x === 0 && p.z === 0)) return;
      if (Math.hypot(p.x, p.z + 2.5) < 6.5 && p.z < 0.5) return; // the tent itself
      if (spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < 2.6)) c.visible = false;
    });
    const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    let seed = 91; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const stoneM = lam({color: '#9a8070'}), stone2 = lam({color: '#7a6658'});
    // ---- the tents of the camp of Israel ----
    {
      const tM = [lam({color: '#6b4430', side: THREE.DoubleSide}), lam({color: '#c9a678', side: THREE.DoubleSide}), lam({color: '#4a2e22', side: THREE.DoubleSide})];
      for (const [x, z, s, i] of [[-8, -1.5, 1.8, 0], [-6, -7.5, 2.2, 1], [7.8, -6, 1.9, 2], [10.5, -1.5, 1.6, 0], [-11.5, 3.5, 1.7, 2], [12.5, 3.5, 1.8, 1], [-4, -11, 1.6, 2], [3.5, -11.5, 1.7, 0]] as [number, number, number, number][]) {
        const tt = new THREE.Mesh(new THREE.ConeGeometry(s, s * 1.05, 5, 1, true), tM[i]); tt.position.set(x, gH(x, z) + s * 0.5, z); tt.rotation.y = x; tt.castShadow = true; this.G.add(tt);
      }
    }
    // ---- the golden calf on a stone pedestal + its gold-dust pile ----
    this.ped = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.5, 18), stoneM); this.ped.position.set(CALF.x, gH(CALF.x, CALF.z) + 0.25, CALF.z); this.ped.castShadow = this.ped.receiveShadow = true; this.G.add(this.ped);
    this.calf = makeCalf(lam); this.G.add(this.calf);
    this.dust = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.26, 18), lam({color: '#f2b82a'})); this.dust.position.set(CALF.x, gH(CALF.x, CALF.z) + 0.63, CALF.z); this.dust.castShadow = true; this.G.add(this.dust);
    // ---- the altar before it (Ex 32:5) ----
    this.altar = new THREE.Group(); this.altar.position.set(ALT.x, gH(ALT.x, ALT.z), ALT.z); this.G.add(this.altar);
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.3), i % 2 ? stoneM : stone2); b.position.set(((i % 3) - 1) * 0.3, 0.1 + Math.floor(i / 3) * 0.17, (rr() - 0.5) * 0.05); b.rotation.y = (rr() - 0.5) * 0.2; b.castShadow = true; this.altar.add(b); }
    // ---- the clay crucible on three stones over the fire ----
    {
      const y0 = gH(FIRE.x, FIRE.z);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), stone2); s.scale.set(1, 0.9, 1); s.position.set(FIRE.x + Math.cos(a) * 0.3, y0 + 0.12, FIRE.z + Math.sin(a) * 0.3); s.castShadow = true; this.G.add(s); }
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.3, 18, 1, true), lam({color: '#9a4a2a', side: THREE.DoubleSide})); pot.position.set(FIRE.x, y0 + 0.4, FIRE.z); pot.castShadow = true; this.G.add(pot);
      const bot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), lam({color: '#6a3018'})); bot.rotation.x = -Math.PI / 2; bot.position.set(FIRE.x, y0 + 0.26, FIRE.z); this.G.add(bot);
      this.molten = new THREE.Mesh(new THREE.CircleGeometry(0.255, 22), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.68, 0.16)}));
      this.molten.rotation.x = -Math.PI / 2; this.molten.position.set(FIRE.x, y0 + 0.5, FIRE.z); this.molten.layers.set(NOINK); this.G.add(this.molten);
      for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), lam({color: '#5a3418'})); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.2; l.position.set(FIRE.x, y0 + 0.05, FIRE.z); this.G.add(l); }
    }
    // ---- the heap of gold earrings on a cloth ----
    {
      const y0 = gH(HEAP.x, HEAP.z);
      this.heapCloth = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), lam({color: '#8a2a3a'})); this.heapCloth.rotation.x = -Math.PI / 2; this.heapCloth.position.set(HEAP.x, y0 + 0.02, HEAP.z); this.G.add(this.heapCloth);
      const rg = new THREE.TorusGeometry(0.055, 0.016, 6, 14); const rm = lam({color: '#f2b82a'});
      for (let i = 0; i < 46; i++) {
        const r = Math.sqrt(rr()) * 0.36 * (1 - i / 80); const a = rr() * Math.PI * 2;
        const m = new THREE.Mesh(rg, rm); m.position.set(HEAP.x + Math.cos(a) * r, y0 + 0.04 + (1 - r / 0.36) * 0.12 + rr() * 0.03, HEAP.z + Math.sin(a) * r);
        m.rotation.set(rr() * 3, rr() * 3, rr() * 3); m.castShadow = true; this.G.add(m); this.rings.push(m);
      }
    }
    // ---- the stone water basin ----
    {
      const y0 = gH(WAT.x, WAT.z);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), i % 2 ? stoneM : stone2); s.scale.set(1.1, 0.8, 0.9); s.position.set(WAT.x + Math.cos(a) * 0.95, y0 + 0.12, WAT.z + Math.sin(a) * 0.95); s.rotation.y = -a; s.castShadow = true; this.G.add(s); }
      this.water = new THREE.Mesh(new THREE.CircleGeometry(0.92, 28), new THREE.MeshBasicMaterial({map: waterTex(false)})); this.water.rotation.x = -Math.PI / 2; this.water.position.set(WAT.x, y0 + 0.16, WAT.z); this.water.layers.set(NOINK); this.G.add(this.water);
      this.waterGold = new THREE.Mesh(new THREE.CircleGeometry(0.92, 28), new THREE.MeshBasicMaterial({map: waterTex(true), transparent: true, opacity: 0, depthWrite: false})); this.waterGold.rotation.x = -Math.PI / 2; this.waterGold.position.set(WAT.x, y0 + 0.165, WAT.z); this.waterGold.layers.set(NOINK); this.G.add(this.waterGold);
    }
    // ---- the broken tablets at the camp edge ----
    {
      this.broken = new THREE.Group(); this.broken.position.set(MC.x - 0.55, gH(MC.x - 0.55, MC.z + 0.5), MC.z + 0.5); this.G.add(this.broken); this.broken.visible = false;
      const tm = lam({color: '#b8b0a8'});
      for (const [x, z, w, d, ry, rz] of [[-0.3, 0.1, 0.34, 0.26, 0.4, 0.1], [0.15, -0.15, 0.3, 0.3, -0.6, -0.15], [0.42, 0.25, 0.22, 0.2, 1.2, 0.2], [-0.05, 0.38, 0.26, 0.18, 2.0, 0], [-0.55, -0.25, 0.18, 0.16, 0.9, 0.3], [0.35, -0.45, 0.16, 0.14, 0.2, 0]] as [number, number, number, number, number, number][]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), tm); p.position.set(x, 0.05, z); p.rotation.set(0, ry, rz); p.castShadow = true; this.broken.add(p);
      }
    }
    // ---- cloud + glow on the top of the mount (Ex 24:15-17) ----
    {
      const gt = glowTex();
      for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: gt, color: new THREE.Color(0.95, 0.92, 0.95), transparent: true, opacity: 0.85, depthWrite: false, fog: false})); s.position.set(6 + (i - 4) * 4.0, 25 + (i % 3) * 2.5, -42 + (i % 2) * 3); s.scale.set(16, 8, 1); s.layers.set(NOINK); this.G.add(s); this.clouds.push(s); }
      this.peakGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: gt, color: new THREE.Color(1.0, 0.75, 0.3), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); this.peakGlow.position.set(6, 28, -44); this.peakGlow.scale.set(22, 22, 1); this.peakGlow.layers.set(NOINK); this.G.add(this.peakGlow);
    }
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
    for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(1.0, 0.8, 0.25), transparent: true, depthWrite: false, fog: false})); s.layers.set(NOINK); s.renderOrder = 9; this.G.add(s); this.fallen.push(s); }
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
    const [cx, cy, cz] = st.cam.pos, [lx, ly, lz] = st.cam.look;
    const gnd = Math.hypot(lx - cx, lz - cz) > 12 ? gH(cx, cz) : gH(lx, lz);
    const spos: V3 = P.sunPos ?? [-8, 16, 10];
    this.sun.position.set(lx + spos[0], spos[1] + gnd, lz + spos[2]);
    this.sun.target.position.set(lx, gnd, lz);
    this.sun.intensity = 1;
    // ---- the calf / dust / altar ----
    const burned = t >= T_DUST;
    const ck = st.calf ?? (burned ? 0 : t >= T_MADE ? 1 : 0);
    const dust = st.dust ?? burned;
    this.calf.visible = ck > 0.02;
    if (this.calf.visible) {
      const [ax, az, ay] = st.calfAt ?? [CALF.x, CALF.z, 0.5];
      this.calf.position.set(ax, gH(ax, az) + ay, az); this.calf.rotation.y = st.calfRy ?? -0.55; this.calf.scale.setScalar(ck);
      const w = st.calfWalk ?? 0;
      this.calf.userData.legs.forEach((l, j) => { l.rotation.z = w * Math.sin(t * 14 + (j % 2 ? Math.PI : 0)) * 0.5; });
      this.calf.userData.head.rotation.z = Math.sin(t * 1.3) * 0.04 + w * Math.sin(t * 14) * 0.08;
    }
    const pedOn = (ck > 0.02 && !st.calfAt) || dust;
    this.ped.visible = pedOn || (t >= T_MADE);
    this.dust.visible = dust;
    this.altar.visible = t >= T_ALTAR - 0.01 || ((st.calf ?? 0) > 0.9 && t < 3);
    this.molten.visible = (st.melt ?? 0) > 0.05;
    if (this.molten.visible) (this.molten.material as THREE.MeshBasicMaterial).color.setRGB(1.0, 0.62 + 0.08 * Math.sin(t * 6), 0.14);
    const hp = st.heap ?? 0; const nOn = Math.round(hp * this.rings.length);
    this.rings.forEach((r, i) => { r.visible = i < nOn; }); this.heapCloth.visible = hp > 0;
    const gk = st.gold ?? 0; (this.waterGold.material as THREE.MeshBasicMaterial).opacity = gk;
    this.broken.visible = !!st.broken;
    const cl = st.cloud ?? 0; this.clouds.forEach((c) => { c.visible = cl > 0; }); this.peakGlow.visible = cl > 0;
    if (cl > 0) { this.peakGlow.scale.setScalar(22 + Math.sin(t * 2) * 1.5); }
    // falling gold dust from Moses' hand into the water
    const fl = st.fall ?? 0;
    this.fallen.forEach((s, i) => {
      s.visible = fl > 0 && fl < 1; if (!s.visible) return;
      const ph = (fl * 2.2 + i / 16) % 1;
      const sx = WAT.x + 0.75, sz = WAT.z + 0.35, ex = WAT.x + (((i * 37) % 11) / 11 - 0.5) * 0.9, ez = WAT.z + (((i * 53) % 7) / 7 - 0.5) * 0.7;
      s.position.set(lerp(sx, ex, ph), gH(WAT.x, WAT.z) + 1.25 + ph * 0.25 - ph * ph * 1.3, lerp(sz, ez, ph));
      const z2 = 0.07 + (i % 3) * 0.025; s.scale.set(z2, z2, 1);
    });
    // ---- fire (crucible / altar / the burning calf) ----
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
    this.shaft.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk) * (0.16 + 0.03 * Math.sin(t * 2.2 + i)); m.visible = hk > 0.01; m.position.set(hx, hg + 4.5, hz - 0.9); });
    (this.pool.material as THREE.MeshBasicMaterial).opacity = Math.min(1, hk * 0.5); this.pool.visible = hk > 0.01; this.pool.position.set(hx, hg + 0.06, hz);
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
    const wkk = Math.min(1.6, fk) * (1 + 0.08 * Math.sin(t * 17)) * (P.fireK ?? 0.4) + Math.min(1, hk) * 0.35;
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
  const world = useMemo(() => new CalfWorld(), []);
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

export const CalfEp: React.FC = () => {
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

