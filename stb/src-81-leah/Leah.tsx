// Episode 81: Jacob serves seven years for Rachel and is given Leah (Genesis 29:1-30), ~54 s, Formula v3. Engine = Anoint.tsx (Saul/Pot/Abigail engine).
// Sets: Mamre camp = Jesse's house at Bethlehem (sons lined up in front of the tent, feast rug under the oak); open desert at x ~ -14 = the road;
// x ~ 22 = the sheep field (locations12 sheep moved there, David's sitting rock). No new toon2 items (horn / hornPour / staff).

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
import {groundH, box, makeSheep} from './locations12';
import {buildMamre} from './locations15';
import {twoTone} from './shade';
import timing from '../../public/episodes/81-leah/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/81-leah/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const LEAH_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = LEAH_FRAMES / 30;
const gH = (x: number, z: number) => groundH(x, z);
// ---------------- set constants ----------------
// FARM = the Mamre camp at the origin = Laban's tents in Haran (feast rug under the oak). ROAD = open desert at x ~ -14.
// FD = the field out at x ~ 22 with the well (great stone on its mouth) and the flocks.
const LB = {x: -1.3, z: 2.3};                        // Laban at the farm
const LE = {x: 0.15, z: 1.95};                       // Leah (elder)
const RA = {x: 0.95, z: 1.85};                       // Rachel (younger)
const JF = {x: 2.4, z: 2.3};                         // Jacob at the farm, facing Laban (-x)
const TD = {x: 0.0, z: -1.2};                        // just outside the tent door (morning)
const SM = {x: -12.0, z: 7.2};                       // the road
const FD = {x: 22, z: 5};                            // the field
const WELL = {x: 22.0, z: 3.8};                      // the well
const JW = {x: 20.95, z: 4.7};                       // Jacob at the well (left)
const RW = {x: 23.05, z: 4.75};                      // Rachel at the well (right)
const SHEEP_AT: [number, number, number][] = [[19.0, 3.4, 0.4], [19.6, 6.4, 2.4], [24.6, 6.4, -0.6], [24.9, 3.6, 2.8], [25.8, 5.2, 0.9], [18.2, 5.0, 0.2], [23.8, 2.2, 3.1], [26.4, 3.0, -0.3], [20.4, 2.0, 0.6]];
const EXTRA_SHEEP: [number, number, number][] = [[17.4, 3.0, 1.2], [17.0, 6.0, -0.4], [27.0, 4.6, 2.0], [26.0, 7.0, 0.3], [21.2, 1.4, 2.6], [22.9, 1.2, -1.0], [18.8, 7.6, 1.8], [27.6, 2.2, 0.7]];
const FEAST: [number, number][] = [[2.2, 1.4], [2.9, 1.65], [4.3, 1.55], [5.0, 1.2], [5.3, 0.4], [1.8, 0.7]];

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  jacob: {body: '#2f7a8a', body2: '#e8d8b0', long: 1.35, belt: '#c8902a', hair: '#3a2414', beard: '#3a2414'} as Costume,
  jacobF: {body: '#2f7a8a', long: 1.35, belt: '#c8902a', hair: '#3a2414', beard: '#3a2414', fur: '#8a6a4a'} as Costume,
  rachel: {body: '#d0506a', body2: '#f2d0a0', stripes: true, long: 1.55, belt: '#e8b030', hair: '#2a1a12', circlet: '#e8b030', lashes: true} as Costume,
  leah: {body: '#6a5aa8', long: 1.55, belt: '#d8a83a', hair: '#4a2a14', circlet: '#d8a83a', lashes: true} as Costume,
  bride: {body: '#6a5aa8', long: 1.55, belt: '#d8a83a', hair: '#4a2a14', lashes: true, hood: '#f4ecd8'} as Costume,
  laban: {body: '#8a3a2a', body2: '#d8a83a', stripes: true, long: 1.6, belt: '#3a2210', wrap: '#e8dcc0', beard: '#c8c0b8', old: true} as Costume,
  isaac: {body: '#7a6a5a', long: 1.5, belt: '#3a2210', wrap: '#e8e0d0', beard: '#e8e4dc', hair: '#e8e4dc', old: true} as Costume,
  g1: {body: '#2f6fa8', long: 1.35, belt: '#1a2a3a', hair: '#2a1a12', goatee: '#2a1a12'} as Costume,
  g2: {body: '#3a7a4a', long: 1.35, belt: '#1a3a2a', hair: '#3a2414', mustache: '#3a2414'} as Costume,
  g3: {body: '#8a6a4a', long: 1.35, belt: '#3a2210', hood: '#6a4a2a', beard: '#2a1c14'} as Costume,
  g4: {body: '#a85a3a', long: 1.35, belt: '#4a2010', bandana: '#3a6a5a', goatee: '#2a1c14'} as Costume,
  g5: {body: '#4a5a7a', long: 1.35, belt: '#1a2a3a', hair: '#1a1210', beard: '#1a1210'} as Costume,
  g6: {body: '#6a4a6a', long: 1.35, belt: '#2a1a2a', hair: '#4a2a14', beard: '#4a2a14'} as Costume,
};
const CAST_KEYS = Object.keys(COST);
const GUESTS = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'];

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
  lt?: number; popY?: number; heart?: number; dk?: any[]; stone?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'farm', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});
const JAC = (o: Partial<CastSt> = {}): CastSt => ({...JF, pose: 'stand', face: 'calm', seed: 7, look: -0.4, flip: true, ...o});
const LAB = (o: Partial<CastSt> = {}): CastSt => ({...LB, pose: 'stand', face: 'smug', seed: 2, look: 0.4, ...o});
const LEA = (o: Partial<CastSt> = {}): CastSt => ({...LE, pose: 'stand', face: 'calm', seed: 5, look: 0.3, ...o});
const RAC = (o: Partial<CastSt> = {}): CastSt => ({...RA, pose: 'stand', face: 'calm', seed: 11, look: 0.3, ...o});
const FEASTROW = (face: Face2 = 'grin', o: Partial<CastSt> = {}): Record<string, CastSt> => {
  const r: Record<string, CastSt> = {};
  GUESTS.forEach((k, i) => { const [x, z] = FEAST[i]; r[k] = {x, z, pose: i % 2 ? 'cheer' : 'stand', face, seed: 3 + i * 3, look: x > 3.6 ? -0.5 : 0.4, flip: x > 3.6, ...o}; });
  return r;
};
const roadX = (k: number) => -19 + k * 5.2;

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A man worked seven years for his bride. (Jacob with the flock by the well, staff)
sh(0, (t) => base({loc: 'field', coc: 3, ref: 'GENESIS 29:20', stone: 0,
  pop: {text: '7 YEARS', k: 0.3 + t, color: '#ffd84a'}, popY: 300,
  cam: {pos: kf(t, [[0, [JW.x + 1.0, 1.75, JW.z + 5.2]], [2.2, [JW.x + 0.9, 1.65, JW.z + 4.4]]]), look: [JW.x + 0.7, 1.05, JW.z - 0.3], fov: 46, roll: -2},
  cast: {jacob: {...JW, pose: 'hold', item: 'staff', face: 'grin', seed: 7, look: 0.4}}}));
// ===== 0b. And married her sister. (the farm in the morning light: Jacob next to Leah, shocked; Rachel behind)
sh(W('0:And'), (t) => base({coc: 4, mood: 'dawn', pop: popAt(t, W('0:sister'), 'HER SISTER', '#ff5a3a'), popY: 300, shake: shakeAt(t, W('0:sister'), 3, 0.3),
  cam: {pos: kf(t, [[W('0:And'), [0.9, 1.65, 6.4]], [W('1:You'), [0.8, 1.6, 5.8]]]), look: [0.8, 1.05, 1.9], fov: 46, roll: 3},
  cast: {jacob: JAC({x: 1.5, z: 2.0, face: 'shock'}), leah: LEA({x: 0.55, z: 2.0, face: 'giggle', look: 0.5}), rachel: RAC({x: 0.0, z: 1.2, pose: 'cross', face: 'angry', look: 0.5})}}));
// ===== 1. You see, Jacob runs to his uncle Laban, (Jacob running down the desert road with his staff)
sh(W('1:You'), (t) => {
  const k = k01(t, W('1:You'), W('1:in'));
  const x = lerp(roadX(0), roadX(1.1), k);
  return base({loc: 'road', coc: 3, ref: 'GENESIS 27:43',
    cam: {pos: [x + 1.6, 1.55, SM.z + 4.6], look: [x + 0.6, 1.0, SM.z], fov: 46, roll: 2},
    cast: {jacob: {x, z: SM.z, pose: 'stand', motion: 'run', face: 'worried', seed: 7, look: 0.6, item: 'staff'}}});
});
// ===== 1b. in Haran. (the farm: Laban runs out to meet him, arms wide)
sh(W('1:in'), (t) => base({coc: 3, pop: popAt(t, W('1:Haran'), 'HARAN', '#ffd84a'),
  cam: {pos: kf(t, [[W('1:in'), [0.4, 2.1, 8.6]], [W('2:At'), [0.5, 1.95, 7.6]]]), look: [0.4, 1.1, 2.2], fov: 46, roll: -2},
  cast: {laban: LAB({x: -0.6, z: 2.3, pose: 'welcome', face: 'grin'}), jacob: JAC({x: 1.4, z: 2.4, pose: 'wave', face: 'grin', item: 'staff'})}}));
// ===== 2. At a well, (insert: the well with the great stone on its mouth, sheep lying round it)
sh(W('2:At'), (t) => base({loc: 'field', coc: 4, stone: 0, ref: 'GENESIS 29:2',
  sparkle: {at: [WELL.x, 0.75, WELL.z], k: k01(t, W('2:well'), W('2:well') + 0.9), s: 0.7},
  cam: {pos: kf(t, [[W('2:At'), [WELL.x + 0.6, 1.5, WELL.z + 3.4]], [W('2:he'), [WELL.x + 0.5, 1.4, WELL.z + 2.9]]]), look: [WELL.x, 0.55, WELL.z], fov: 44, roll: 3},
  cast: {}}));
// ===== 2b. he meets Laban's daughter Rachel, (Rachel walks in with the sheep; Jacob by the well turns)
sh(W('2:he'), (t) => {
  const k = sstep(k01(t, W('2:he'), W('2:with')));
  const x = lerp(RW.x + 1.6, RW.x, k);
  return base({loc: 'field', coc: 6, stone: 0, pop: popAt(t, W('2:Rachel'), 'RACHEL', '#ff8aa8'),
    cam: {pos: kf(t, [[W('2:he'), [x + 0.5, 1.55, RW.z + 3.4]], [W('2:with'), [RW.x + 0.4, 1.5, RW.z + 3.0]]]), look: [x + 0.15, 1.25, RW.z], fov: 42, roll: -2},
    cast: {rachel: {x, z: RW.z, pose: 'hold', item: 'staff', motion: k < 1 ? 'walk' : 'none', face: 'calm', seed: 11, look: -0.4, flip: true}}});
});
// ===== 2c. with her father's sheep. (wide: the flock round the well, both of them)
sh(W('2:with'), (t) => base({loc: 'field', coc: 0, stone: 0, pop: popAt(t, W('2:sheep'), "LABAN'S SHEEP", '#ffffff'),
  cam: {pos: kf(t, [[W('2:with'), [FD.x, 2.6, FD.z + 7.8]], [W('3:He'), [FD.x, 2.4, FD.z + 7.0]]]), look: [FD.x, 0.9, FD.z - 0.8], fov: 46, roll: 2},
  cast: {jacob: {...JW, pose: 'stand', item: 'staff', face: 'shock', seed: 7, look: 0.5}, rachel: {...RW, pose: 'hold', item: 'staff', face: 'calm', seed: 11, look: -0.4, flip: true}}}));
// ===== 3. He rolls the stone off the well, (Jacob heaves; the great stone rolls off on its edge)
sh(W('3:He'), (t) => base({loc: 'field', coc: 5, ref: 'GENESIS 29:10', stone: sstep(k01(t, W('3:stone'), W('3:and'))), pop: popAt(t, W('3:stone'), 'THE BIG STONE', '#ffd84a'), popY: 290,
  shake: shakeAt(t, W('3:off'), 3, 0.3),
  cam: {pos: kf(t, [[W('3:He'), [WELL.x - 0.8, 1.6, WELL.z + 4.8]], [W('3:and'), [WELL.x - 0.75, 1.5, WELL.z + 4.3]]]), look: [WELL.x - 0.75, 0.95, WELL.z + 0.4], fov: 44, roll: -3},
  cast: {jacob: {x: WELL.x - 1.05, z: WELL.z + 0.55, pose: 'grip', face: 'determined', seed: 7, look: 0.6}}}));
// ===== 3b. and kisses her. (two-shot by the open well)
sh(W('3:and'), (t) => base({loc: 'field', coc: 8, stone: 1, sparkle: {at: [WELL.x + 0.1, 1.55, WELL.z + 0.9], k: k01(t, W('3:kisses'), W('3:kisses') + 0.9), s: 0.6},
  cam: {pos: kf(t, [[W('3:and'), [WELL.x + 0.1, 1.55, WELL.z + 5.8]], [W('3:And#2'), [WELL.x + 0.1, 1.5, WELL.z + 5.3]]]), look: [WELL.x + 0.1, 1.2, WELL.z + 0.9], fov: 42, roll: 2},
  cast: {jacob: {x: WELL.x - 0.4, z: WELL.z + 0.9, pose: 'welcome', face: 'giggle', seed: 7, look: 0.6}, rachel: {x: WELL.x + 0.55, z: WELL.z + 0.9, pose: 'stand', face: 'shock', seed: 11, look: -0.5, flip: true}}}));
// ===== 3c. And weeps. (close: Jacob, eyes shut, overcome)
sh(W('3:And#2'), (t) => base({loc: 'field', coc: 11, stone: 1, pop: popAt(t, W('3:weeps'), 'HE WEEPS', '#9ad8ff'),
  cam: {...close({x: WELL.x - 0.4, z: WELL.z + 0.9}, 0.3, 2.5, W('3:And#2'), W('4:Laban'), t, 0.05, 0.3, 1.3), fov: 42, roll: -2},
  cast: {jacob: {x: WELL.x - 0.4, z: WELL.z + 0.9, pose: 'cradle', face: 'sad', seed: 7, look: 0.4}}}));
// ===== 4. Laban has two daughters. (the farm: Laban with Leah and Rachel)
sh(W('4:Laban'), (t) => base({coc: 3, ref: 'GENESIS 29:16', pop: popAt(t, W('4:two'), '2 DAUGHTERS', '#ffd84a'), popY: 290,
  cam: {pos: kf(t, [[W('4:Laban'), [-0.2, 1.85, 7.6]], [W('4:Leah'), [-0.15, 1.75, 6.9]]]), look: [-0.15, 1.1, 2.0], fov: 46, roll: -2},
  cast: {laban: LAB({pose: 'welcome', face: 'grin'}), leah: LEA(), rachel: RAC()}}));
// ===== 4b. Leah, (close: Leah, the elder)
sh(W('4:Leah'), (t) => base({coc: 10, pop: popAt(t, W('4:Leah'), 'LEAH', '#c8a8ff', 99, 'THE OLDER'),
  cam: {...close(LE, -0.3, 2.5, W('4:Leah'), W('4:and'), t, 0.05, 0.3, 1.3), fov: 42, roll: 2},
  cast: {leah: LEA({face: 'giggle'})}}));
// ===== 4c. and the younger, Rachel. (close: Rachel)
sh(W('4:and'), (t) => base({coc: 10, pop: popAt(t, W('4:younger'), 'RACHEL', '#ff8aa8', 99, 'THE YOUNGER'),
  cam: {...close(RA, 0.3, 2.5, W('4:and'), W('5:I'), t, 0.05, 0.3, 1.3), fov: 42, roll: -2},
  cast: {rachel: RAC({face: 'grin'})}}));
// ===== 5. [jacob] I will serve thee seven years (two-shot: Jacob to Laban)
sh(W('5:I'), (t) => base({coc: 6, ref: 'GENESIS 29:18', pop: popAt(t, W('5:seven'), '7 YEARS', '#ffd84a'), popY: 290,
  cam: {pos: kf(t, [[W('5:I'), [0.55, 1.7, 8.6]], [W('5:for'), [0.55, 1.65, 8.0]]]), look: [0.55, 1.1, 2.3], fov: 46, roll: 2},
  cast: {jacob: JAC({x: 1.5, pose: 'give', face: 'determined', talk: talk(t)}), laban: LAB({x: -0.4, face: 'smug'})}}));
// ===== 5b. for Rachel thy younger daughter. (close: Jacob, Rachel peeking in behind)
sh(W('5:for'), (t) => base({coc: 9, pop: popAt(t, W('5:Rachel'), 'FOR RACHEL', '#ff8aa8'),
  cam: {...close({x: 1.5, z: 2.3}, 0.35, 2.6, W('5:for'), W('6:Seven'), t, 0.05, 0.3, 1.3), fov: 42, roll: -2},
  cast: {jacob: JAC({x: 1.5, pose: 'point', face: 'grin', talk: talk(t)})}}));
// ===== 6. Seven years. (montage: Jacob with the flock, days flying by; counter YEAR 1..7)
sh(W('6:Seven'), (t) => {
  const k = k01(t, W('6:Seven'), W('6:they'));
  const yr = Math.min(7, 1 + Math.floor(k * 7));
  const moods = ['day', 'dusk', 'dawn', 'day', 'dusk', 'dawn', 'day'];
  return base({loc: 'field', mood: moods[yr - 1], coc: 2, stone: yr % 2 ? 0 : 1, pop: {text: `YEAR ${yr}`, k: 0.3, color: '#ffd84a'}, popY: 290,
    cam: {pos: kf(t, [[W('6:Seven'), [FD.x - 1.4, 2.2, FD.z + 6.6]], [W('6:they'), [FD.x + 1.4, 2.1, FD.z + 6.2]]]), look: [FD.x, 0.95, FD.z - 0.6], fov: 46, roll: -2},
    cast: {jacob: {x: lerp(19.6, 24.4, k), z: 5.6, pose: 'hold', item: 'staff', motion: 'walk', face: 'calm', seed: 7, look: 0.6}}});
});
// ===== 6b. And they seemed unto him but a few days, (Jacob watching Rachel across the field, grinning)
sh(W('6:they'), (t) => base({loc: 'field', mood: 'dusk', coc: 7, pop: popAt(t, W('6:few'), 'A FEW DAYS', '#ffd84a'), stone: 0,
  cam: {pos: kf(t, [[W('6:they'), [JW.x + 0.8, 1.6, JW.z + 5.8]], [W('6:for'), [JW.x + 0.95, 1.55, JW.z + 5.2]]]), look: [JW.x + 0.9, 1.15, JW.z - 0.2], fov: 44, roll: 2},
  cast: {jacob: {...JW, pose: 'hold', item: 'staff', face: 'giggle', seed: 7, look: 0.6}, rachel: {x: RW.x - 0.3, z: RW.z - 0.4, pose: 'wave', face: 'giggle', seed: 11, look: -0.4, flip: true}}}));
// ===== 6c. for the love he had to her. (close: Rachel, sunset, sparkle)
sh(W('6:for'), (t) => base({loc: 'field', mood: 'dusk', coc: 11, stone: 0, ref: 'GENESIS 29:20', pop: popAt(t, W('6:love'), 'LOVE', '#ff8aa8'),
  sparkle: {at: [RW.x, 1.5, RW.z], k: k01(t, W('6:love'), W('6:love') + 0.9), s: 0.7},
  cam: {...close(RW, 0.3, 2.5, W('6:for'), W('7:Then'), t, 0.05, 0.3, 1.3), fov: 42, roll: -2},
  cast: {rachel: {...RW, pose: 'stand', face: 'giggle', seed: 11, look: -0.3, flip: true}}}));
// ===== 7. Then the wedding feast. (dusk, the feast under the oak, guests cheering, Jacob beaming)
sh(W('7:Then'), (t) => base({mood: 'dusk', coc: 3, ref: 'GENESIS 29:22', pop: popAt(t, W('7:wedding'), 'WEDDING FEAST', '#ffd84a'), popY: 290,
  cam: {pos: kf(t, [[W('7:Then'), [3.2, 2.2, 7.8]], [W('7:And'), [3.4, 2.05, 7.0]]]), look: [3.4, 1.0, 1.1], fov: 46, roll: -2},
  cast: {...FEASTROW('laugh'), jacob: {x: 3.5, z: 2.4, pose: 'cheer', face: 'laugh', seed: 7, look: 0.3}, laban: {x: 2.1, z: 2.5, pose: 'welcome', face: 'smug', seed: 2, look: 0.4}}}));
// ===== 7b. And in the evening, Laban brings him the bride. (night: Laban leads the veiled bride to Jacob)
sh(W('7:And'), (t) => {
  const k = sstep(k01(t, W('7:Laban'), W('8:But')));
  return base({mood: 'night', coc: 5, pop: popAt(t, W('7:bride'), 'THE BRIDE', '#ffffff'),
    cam: {pos: kf(t, [[W('7:And'), [0.3, 1.8, 8.8]], [W('8:But'), [0.55, 1.7, 8.0]]]), look: [0.4, 1.1, 2.0], fov: 46, roll: 2},
    cast: {laban: {x: lerp(-1.1, -0.4, k), z: 2.1, pose: 'give', motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'smug', seed: 2, look: 0.4},
      bride: {x: lerp(-0.2, 0.55, k), z: 1.9, pose: 'cradle', motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'calm', seed: 5, look: 0.4},
      jacob: JAC({x: 1.45, z: 2.1, face: 'grin', pose: 'welcome'})}});
});
// ===== 8. But here's the weird part. (gray freeze on the night handover)
sh(W('8:But'), (t) => base({mood: 'night', coc: 2, gray: 0.9, freeze: W('8:But') + 0.3, pop: popAt(t, W('8:weird'), 'THE WEIRD PART', '#ffffff'),
  cam: {pos: [0.6, 1.9, 8.2], look: [0.65, 1.1, 2.0], fov: 46, roll: -2},
  cast: {laban: {x: -0.4, z: 2.1, pose: 'give', face: 'smug', seed: 2, look: 0.4}, bride: {x: 0.55, z: 1.9, pose: 'cradle', face: 'calm', seed: 5, look: 0.4}, jacob: JAC({x: 1.45, z: 2.1, face: 'grin', pose: 'welcome'})}}));
// ===== 9. In the morning, (dawn: Jacob steps out of the tent, stretching)
sh(W('9:In'), (t) => base({mood: 'dawn', coc: 4, ref: 'GENESIS 29:25',
  cam: {pos: kf(t, [[W('9:In'), [TD.x + 1.2, 1.7, TD.z + 5.6]], [W('9:behold'), [TD.x + 1.0, 1.65, TD.z + 5.0]]]), look: [TD.x + 0.4, 1.15, TD.z], fov: 46, roll: 2},
  cast: {jacob: {x: TD.x + 0.9, z: TD.z, pose: 'armsUp', face: 'giggle', seed: 7, look: 0.3}}}));
// ===== 9b. behold, it was Leah. (punch: Leah right beside him; Jacob's face drops)
sh(W('9:behold'), (t) => base({mood: 'dawn', coc: 6, pop: popAt(t, W('9:Leah'), 'IT WAS LEAH', '#c8a8ff'), popY: 290, shake: shakeAt(t, W('9:Leah'), 3, 0.5),
  cam: {pos: kf(t, [[W('9:behold'), [TD.x + 0.45, 1.55, TD.z + 3.8]], [W('10:What'), [TD.x + 0.45, 1.5, TD.z + 3.3]]]), look: [TD.x + 0.45, 1.2, TD.z], fov: 42, roll: -3},
  cast: {jacob: {x: TD.x + 0.9, z: TD.z, pose: 'scared', face: after(t, W('9:Leah')) ? 'shock' : 'giggle', seed: 7, look: -0.5, flip: true},
    leah: {x: TD.x - 0.05, z: TD.z, pose: 'stand', face: 'giggle', seed: 5, look: 0.5}}}));
// ===== 10. [jacob] What is this thou hast done unto me? (Jacob storms up to Laban)
sh(W('10:What'), (t) => base({coc: 8, ref: 'GENESIS 29:25', pop: popAt(t, W('10:done'), 'WHAT HAST THOU DONE?', '#ff5a3a'), popY: 290,
  cam: {pos: kf(t, [[W('10:What'), [0.5, 1.65, 7.6]], [W('11:It'), [0.5, 1.6, 7.0]]]), look: [0.5, 1.15, 2.3], fov: 44, roll: 3},
  cast: {jacob: JAC({x: 1.3, pose: 'point', face: 'yell', motion: 'stomp', talk: talk(t)}), laban: LAB({x: -0.3, face: 'smug', pose: 'cross'})}}));
// ===== 11. [laban] It must not be so done in our country, (close: Laban, unbothered)
sh(W('11:It'), (t) => base({coc: 10, ref: 'GENESIS 29:26', pop: popAt(t, W('11:country'), 'OUR CUSTOM', '#ffffff'),
  cam: {...close({x: -0.3, z: 2.3}, -0.3, 2.6, W('11:It'), W('11:to'), t, 0.05, 0.3, 1.3), fov: 42, roll: -2},
  cast: {laban: LAB({x: -0.3, pose: 'shrug', face: 'smug', talk: talk(t)})}}));
// ===== 11b. to give the younger before the firstborn. (Laban gestures: Rachel (younger), Leah (firstborn))
sh(W('11:to'), (t) => base({coc: 4, pop: after(t, W('11:firstborn')) ? popAt(t, W('11:firstborn'), 'FIRSTBORN FIRST', '#c8a8ff') : popAt(t, W('11:younger'), 'NOT THE YOUNGER', '#ff8aa8'), popY: 290,
  cam: {pos: kf(t, [[W('11:to'), [-0.4, 1.8, 8.6]], [W('12:Jacob'), [-0.35, 1.75, 8.0]]]), look: [-0.4, 1.1, 2.0], fov: 46, roll: 2},
  cast: {laban: LAB({pose: 'point', face: 'smug', talk: talk(t), flip: false}), leah: LEA({face: 'sad'}), rachel: RAC({face: 'sad', pose: 'cross'})}}));
// ===== 12. Jacob, of all people. (close: Jacob, the anger drains away)
sh(W('12:Jacob'), (t) => base({coc: 10,
  cam: {...close({x: 1.3, z: 2.3}, 0.3, 2.6, W('12:Jacob'), W('12:He'), t, 0.05, 0.3, 1.3), fov: 42, roll: 2},
  cast: {jacob: JAC({x: 1.3, pose: 'stand', face: 'worried'})}}));
// ===== 12b. He once tricked his blind father, (flashback, gray: young Jacob in goat hair kneels before blind old Isaac with a bowl)
sh(W('12:He'), (t) => base({coc: 5, gray: 0.75, ref: 'GENESIS 27:19', pop: popAt(t, W('12:blind'), 'HIS BLIND FATHER', '#ffffff'), popY: 290,
  cam: {pos: kf(t, [[W('12:He'), [3.0, 1.45, 5.4]], [W('12:pretending'), [3.0, 1.4, 4.9]]]), look: [3.0, 0.85, 1.1], fov: 44, roll: -2},
  cast: {isaac: {x: 3.55, z: 0.95, pose: 'sit', face: 'sleep', seed: 4, look: -0.4, flip: true}, jacobF: {x: 2.45, z: 1.25, pose: 'kneel', item: 'bowl', face: 'worried', seed: 7, look: 0.5}}}));
// ===== 12c. pretending to be the firstborn. (close on young Jacob, "I AM ESAU")
sh(W('12:pretending'), (t) => base({coc: 9, gray: 0.75, pop: popAt(t, W('12:firstborn'), '"I AM ESAU"', '#ffffff', 99, 'THY FIRSTBORN'), popY: 280,
  cam: {...close({x: 2.45, z: 1.25}, 0.3, 2.4, W('12:pretending'), W('12:Now'), t, -0.25, 0.3, 0.95), fov: 42, roll: 2},
  cast: {jacobF: {x: 2.45, z: 1.25, pose: 'kneel', item: 'bowl', face: 'smug', seed: 7, look: 0.5}, isaac: {x: 3.55, z: 0.95, pose: 'sit', face: 'sleep', seed: 4, look: -0.4, flip: true}}}));
// ===== 12d. Now he got tricked. (back in colour: Laban giggles, Jacob slumps)
sh(W('12:Now'), (t) => base({coc: 5, pop: popAt(t, W('12:tricked#2'), 'TRICKED', '#ff5a3a'), popY: 290,
  cam: {pos: kf(t, [[W('12:Now'), [0.5, 1.65, 7.8]], [W('13:So'), [0.5, 1.6, 7.2]]]), look: [0.5, 1.15, 2.3], fov: 44, roll: -2},
  cast: {jacob: JAC({x: 1.3, pose: 'shrug', face: 'sad'}), laban: LAB({x: -0.3, face: 'giggle', pose: 'cross'})}}));
// ===== 13. So Laban makes a new deal. (two-shot: Laban offers his hand)
sh(W('13:So'), (t) => base({coc: 6, ref: 'GENESIS 29:27', pop: popAt(t, W('13:deal'), 'A NEW DEAL', '#ffd84a'),
  cam: {pos: kf(t, [[W('13:So'), [0.45, 1.7, 7.8]], [W('13:Rachel'), [0.45, 1.65, 7.2]]]), look: [0.45, 1.15, 2.3], fov: 44, roll: 2},
  cast: {laban: LAB({x: -0.2, pose: 'give', face: 'smug', look: 0.5}), jacob: JAC({x: 1.2, face: 'worried'})}}));
// ===== 13b. Rachel too. (Rachel steps in beside her father)
sh(W('13:Rachel'), (t) => base({coc: 8, pop: popAt(t, W('13:Rachel'), 'RACHEL TOO', '#ff8aa8'),
  cam: {...close({x: 0.4, z: 2.1}, 0.2, 3.0, W('13:Rachel'), W('13:For'), t, 0.05, 0.3, 1.3), fov: 44, roll: -2},
  cast: {rachel: {x: 0.4, z: 2.0, pose: 'welcome', face: 'grin', seed: 11, look: 0.4}, laban: LAB({x: -0.5, z: 2.2, pose: 'point', face: 'smug', flip: false})}}));
// ===== 13c. For seven more years. (Laban holds up seven fingers' worth: +7 YEARS)
sh(W('13:For'), (t) => base({coc: 9, pop: popAt(t, W('13:seven'), '+7 YEARS', '#ffd84a'), shake: shakeAt(t, W('13:years'), 3, 0.25),
  cam: {...close({x: -0.3, z: 2.3}, -0.3, 2.6, W('13:For'), W('14:And'), t, 0.05, 0.3, 1.3), fov: 42, roll: 2},
  cast: {laban: LAB({x: -0.3, pose: 'pointUp', face: 'grin'})}}));
// ===== 14. And Jacob says yes. (Jacob cheers; Rachel beside him)
sh(W('14:And'), (t) => base({coc: 6, pop: popAt(t, W('14:yes'), 'YES', '#7aff8a'),
  cam: {pos: kf(t, [[W('14:And'), [1.2, 1.65, 6.8]], [W('15:A'), [1.2, 1.6, 6.3]]]), look: [1.25, 1.15, 2.2], fov: 44, roll: -3},
  cast: {jacob: JAC({x: 1.6, pose: 'cheer', face: 'laugh'}), rachel: {x: 0.8, z: 2.0, pose: 'stand', face: 'giggle', seed: 11, look: 0.4}}}));
// ===== 15. A man worked seven years for his bride, (callback: the hook framing at the well)
sh(W('15:A'), (t) => base({loc: 'field', coc: 3, stone: 0, pop: popAt(t, W('15:seven'), '7 YEARS', '#ffd84a'), popY: 300,
  cam: {pos: kf(t, [[W('15:A'), [JW.x + 1.0, 1.75, JW.z + 5.2]], [W('15:and'), [JW.x + 0.9, 1.65, JW.z + 4.5]]]), look: [JW.x + 0.7, 1.05, JW.z - 0.3], fov: 46, roll: -2},
  cast: {jacob: {...JW, pose: 'hold', item: 'staff', face: 'calm', seed: 7, look: 0.4}}}));
// ===== 15b. and married her sister. (Leah at the tent; Jacob shrugs)
sh(W('15:and'), (t) => base({coc: 4, pop: popAt(t, W('15:sister'), 'HER SISTER', '#c8a8ff'), popY: 300,
  cam: {pos: kf(t, [[W('15:and'), [0.9, 1.65, 6.4]], [W('15:So'), [0.8, 1.6, 5.8]]]), look: [0.8, 1.05, 1.9], fov: 46, roll: 3},
  cast: {jacob: JAC({x: 1.5, z: 2.0, face: 'sad', pose: 'shrug'}), leah: LEA({x: 0.55, z: 2.0, face: 'calm', look: 0.5})}}));
// ===== 15c. So he worked seven more. (the field montage again: YEAR 8..14)
sh(W('15:So'), (t) => {
  const k = k01(t, W('15:So'), W('15:For#2'));
  const yr = Math.min(14, 8 + Math.floor(k * 7));
  return base({loc: 'field', mood: yr % 2 ? 'day' : 'dawn', coc: 2, stone: 0, pop: {text: `YEAR ${yr}`, k: 0.3, color: '#ffd84a'}, popY: 290,
    cam: {pos: kf(t, [[W('15:So'), [FD.x + 1.4, 2.2, FD.z + 6.6]], [W('15:For#2'), [FD.x - 1.0, 2.1, FD.z + 6.2]]]), look: [FD.x, 0.95, FD.z - 0.6], fov: 46, roll: 2},
    cast: {jacob: {x: lerp(24.4, 20.0, k), z: 5.6, pose: 'hold', item: 'staff', motion: 'walk', face: 'determined', seed: 7, look: -0.6, flip: true}}});
});
// ===== 15d. For the one he loved. (final: Jacob and Rachel by the well at sunset; crane back over the flock)
sh(W('15:For#2'), (t) => {
  const k = sstep(k01(t, W('15:For#2'), END));
  return base({loc: 'field', mood: 'dusk', coc: lerp(8, 1, k), stone: 1, pop: popAt(t, W('15:loved'), 'LOVED', '#ff8aa8'), popY: 300,
    sparkle: {at: [WELL.x + 0.1, 1.6, WELL.z + 0.9], k: k01(t, W('15:loved'), W('15:loved') + 0.9), s: 0.7},
    cam: {pos: lerp3([WELL.x + 0.1, 1.5, WELL.z + 4.0], [WELL.x + 0.1, 2.8, WELL.z + 7.6], k), look: [WELL.x + 0.1, lerp(1.2, 1.0, k), WELL.z + 0.9], fov: 44, roll: 2},
    cast: {jacob: {x: WELL.x - 0.4, z: WELL.z + 0.9, pose: 'stand', item: 'staff', face: 'giggle', seed: 7, look: 0.6}, rachel: {x: WELL.x + 0.55, z: WELL.z + 0.9, pose: 'stand', face: 'giggle', seed: 11, look: -0.5, flip: true}}});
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
class LeahWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  donkeys: Donkey[] = [];
  lid!: THREE.Group;
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    const U = this.G.userData as any;
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;
    // clear locations12 rocks/scrub around Mizpeh, the road and the camera paths
    const spots = [...[-4, -1, 2, 5].flatMap((dx) => [-2, 1, 4, 7, 10, 13].map((dz) => ({x: FD.x + dx, z: FD.z + dz}))),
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
    // ---- the sheep field: the locations12 flock moved round David, plus his sitting rock and a few scrub tufts ----
    (U.sheep as THREE.Object3D[]).forEach((sp, i) => { const q = SHEEP_AT[i % SHEEP_AT.length]; sp.position.set(q[0], gH(q[0], q[1]), q[1]); sp.rotation.y = q[2]; sp.visible = true; });
    // ---- the well of Haran: two courses of stone blocks, dark water, and the great stone lid (st.stone rolls it off on its edge) ----
    {
      const wg = new THREE.Group(); wg.position.set(WELL.x, gH(WELL.x, WELL.z), WELL.z); this.G.add(wg);
      const stoneM = [lam({color: '#b09a80'}), lam({color: '#a08a72'}), lam({color: '#c0aa8e'})];
      for (let c = 0; c < 2; c++) for (let i = 0; i < 14; i++) {
        const a = ((i + c * 0.5) / 14) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.27, 0.3), stoneM[(i + c) % 3]);
        b.position.set(Math.cos(a) * 0.78, 0.14 + c * 0.28, Math.sin(a) * 0.78); b.rotation.y = -a; b.castShadow = b.receiveShadow = true; wg.add(b);
      }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.09, 8, 28), lam({color: '#c8b498'})); rim.rotation.x = Math.PI / 2; rim.position.y = 0.58; wg.add(rim);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.64, 28), new THREE.MeshBasicMaterial({color: '#1a2a3a'})); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.5; wg.add(hole);
      const wat = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), new THREE.MeshBasicMaterial({color: '#2a6a8a'})); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.505; wg.add(wat);
      const lidG = new THREE.Group(); wg.add(lidG); this.lid = lidG;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.2, 28), lam({color: '#9a8672'})); lid.castShadow = lid.receiveShadow = true; lidG.add(lid);
      for (let i = 0; i < 5; i++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(0.5 + rr() * 0.3, 0.02, 0.03), lam({color: '#6a5a4a'})); cr.position.set(-0.4 + rr() * 0.8, 0.105, -0.4 + rr() * 0.8); cr.rotation.y = rr() * 3; lidG.add(cr); }
      const moss = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), lam({color: '#6a8a3a'})); moss.scale.set(1.4, 0.2, 1.0); moss.position.set(0.45, 0.1, -0.35); lidG.add(moss);
      // stone trough beside it
      const tr = new THREE.Group(); tr.position.set(WELL.x + 1.55, gH(WELL.x + 1.55, WELL.z - 0.7), WELL.z - 0.7); this.G.add(tr);
      box(tr, 1.5, 0.36, 0.5, lam({color: '#a8927a'}), 0, 0.18, 0);
      const tw = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.32), new THREE.MeshBasicMaterial({color: '#3a8aaa'})); tw.rotation.x = -Math.PI / 2; tw.position.set(0, 0.37, 0); tr.add(tw);
      (U.sheep as THREE.Object3D[]).length && EXTRA_SHEEP.forEach((q, i) => { const sp = makeSheep(40 + i, 0.95); sp.position.set(q[0], gH(q[0], q[1]), q[1]); sp.rotation.y = q[2]; this.G.add(sp); });
      for (let i = 0; i < 14; i++) { const x = FD.x - 5 + rr() * 10, z = FD.z - 4 + rr() * 2.4; if (Math.hypot(x - WELL.x, z - WELL.z) < 1.4) continue; const tf = new THREE.Mesh(new THREE.ConeGeometry(0.12 + rr() * 0.08, 0.35, 5), lam({color: i % 2 ? '#7a9a3a' : '#9aaa4a'})); tf.position.set(x, gH(x, z) + 0.15, z); this.G.add(tf); }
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
    // the well's great stone: 0 = on the mouth, 1 = rolled off on its edge beside it
    { const k = st.stone ?? 0; this.lid.position.set(-k * 1.25, 0.66 + k * 0.32, k * 0.15); this.lid.rotation.set(0, 0, k * Math.PI / 2 * 0.92); }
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
  const world = useMemo(() => new LeahWorld(), []);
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
const Heart: React.FC<{k: number; t: number}> = ({k, t}) => {
  const sc = (k < 0.4 ? k / 0.4 * 1.15 : 1.15 - Math.min(0.15, (k - 0.4) * 0.5)) * (1 + 0.06 * Math.sin(t * 9));
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: Math.min(1, k * 3)}}>
      <g transform={`translate(540 760) scale(${sc})`}>
        <circle r={190} fill="#ffd27a" opacity={0.22} />
        <path d="M0 70 C -40 30 -120 -10 -120 -70 C -120 -120 -60 -140 0 -90 C 60 -140 120 -120 120 -70 C 120 -10 40 30 0 70 Z" transform="scale(1.1) translate(0 10)" fill="#e8364a" stroke="#141014" strokeWidth={14} strokeLinejoin="round" />
        <path d="M-70 -80 C -60 -100 -40 -104 -26 -98" stroke="#ffd0d4" strokeWidth={12} strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
};
const Badge: React.FC<{text: string; top?: number}> = ({text, top = 210}) => (
  <div style={{position: 'absolute', top, left: 48, padding: '10px 26px', borderRadius: 40, background: 'rgba(255,250,240,0.92)', border: '5px solid #141014', fontFamily: 'Poppins', fontWeight: 700, fontSize: 38, color: '#141014'}}>{text}</div>
);

export const LeahEp: React.FC = () => {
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
      {s.heart ? <Heart k={s.heart} t={t} /> : null}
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
