// Episode 48: Jonathan's arrows (1 Samuel 20), ~54 s, Formula v3. Engine = Cave.tsx (Whisper lineage, locations12 desert).
// NEW: the stone Ezel in the field at RUN (22, 5), the new-moon feast on Saul's palace porch (low table, cushions, cups, bread, David's empty seat),
// 3D arrows (flying arc + stuck in the ground: st.arrow / st.stuck), a 3D spear Saul throws into the wall (st.spear 0..1), the boy (lad, scale 0.74).
// toon2 = toon2-cave.ts + shoot / loose poses (toon2-arrows.ts).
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
import {buildDesert, groundH, box, makeSheep} from './locations12';
import {twoTone} from './shade';
import timing from '../../public/episodes/48-arrows/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/48-arrows/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const ARR_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = ARR_FRAMES / 30;
// ---------------- set constants ----------------
let FLOOR = 0;
const gH = (x: number, z: number) => (Math.hypot(x - -60, z - 20) < 7.6 ? FLOOR : groundH(x, z));
const ALTAR = {x: -30, z: 3};          // (unused Whisper set pieces, kept far from every camera)
const ELA = {x: ALTAR.x - 1.3, z: ALTAR.z + 0.6};
const RUN = {x: 22, z: 5};             // the field by the stone Ezel
const ER = {x: RUN.x - 2, z: RUN.z};
const PAL = {x: 40, z: 2};             // Saul's palace porch (Gibeah) = the new-moon feast
const JZ = {x: PAL.x, z: PAL.z + 0.2};
const TREE = {x: 8.5, z: -4.0};
const EL = {x: 8.3, z: -2.7};
const ANG = {x: 7.45, z: -2.55};
const COAL = {x: 9.35, z: -2.35};
const CAVE = {x: -14, z: -10};
const CMO = {x: -14, z: -9.85};
const CROWD = {x: 60, z: 3};
const INS = {x: -60, z: 20};
const MOUTHZ = INS.z - 6.6;
const PEN = {x: CAVE.x + 5.5, z: CAVE.z + 2.5};
const SOUT = {x: CAVE.x + 1.5, z: CAVE.z + 4.2};
const DKN = {x: CAVE.x - 0.5, z: CAVE.z + 2.4};
// ---- the field ----
const F = RUN;
const JN = {x: F.x - 3.0, z: F.z + 0.5};          // Jonathan's shooting spot
const EZ = {x: F.x + 2.6, z: F.z - 2.6};          // the stone Ezel
const DH = {x: EZ.x + 1.7, z: EZ.z - 0.2};      // David hiding behind it (peeks out on the right)
const NEAR = {x: F.x - 0.2, z: F.z + 0.4};        // arrows "on this side"
const FAR = {x: F.x + 4.6, z: F.z - 0.2};         // arrows "beyond thee"
const LAD0 = {x: JN.x + 0.9, z: JN.z + 0.4};
const LADF = {x: F.x + 3.0, z: F.z + 0.1};
const FR = {x: EZ.x - 2.7, z: EZ.z + 2.0};         // where the two friends meet (left of the stone)
// ---- the feast ----
const SEATZ = PAL.z - 0.45;
const ABN = {x: PAL.x - 1.25, z: SEATZ};
const SAULS = {x: PAL.x - 0.3, z: SEATZ};
const DSEAT = {x: PAL.x + 0.6, z: SEATZ};
const JON = {x: PAL.x + 1.45, z: SEATZ};
const SPH = {x: SAULS.x - 0.5, z: SAULS.z - 0.1};        // the spear by the king's seat
const WALLHIT: V3 = [PAL.x + 2.15, 1.55, PAL.z - 2.2];

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  saul: {body: '#6a2a7a', body2: '#e8c860', long: 1.75, belt: '#e8c860', cape: '#a82a2a', hair: '#2a1c14', beard: '#2a1c14', crown: '#f2c94a', scale: 1.1} as Costume,
  david: {body: '#3f7a4a', long: 1.3, belt: '#6a3a1a', hair: '#8a3a1a', skin: '#f4cfae'} as Costume,
  jonathan: {body: '#2f5fa8', long: 1.45, belt: '#e8c860', sash: '#e8c860', hair: '#4a2a14', goatee: '#4a2a14'} as Costume,
  lad: {body: '#d88a3a', long: 1.1, belt: '#6a3a1a', hair: '#2a1a12', skin: '#f2c8a0'} as Costume,
  abner: {body: '#7a3424', long: 1.3, belt: '#3a1a10', helm: '#c8a040', plume: '#c23a2e', beard: '#2a1c14'} as Costume,
  s1: {body: '#8a3a2a', long: 1.2, belt: '#3a1a10', helm: '#a8aeb8', plume: '#c23a2e', beard: '#2a1c14'} as Costume,
  s2: {body: '#7a3424', long: 1.2, belt: '#3a1a10', helm: '#a8aeb8', plume: '#c23a2e', goatee: '#3b2a20'} as Costume,
};
const CAST_KEYS = Object.keys(COST);

// ---------------- shot state ----------------
type CastSt = {x: number; z: number; y?: number; pose?: string; face?: Face2; motion?: string; seed?: number; look?: number; item?: string; talk?: number; scale?: number; flip?: boolean};
type Arrow = {k: number; from: [number, number]; to: [number, number]; h?: number};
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
  lt?: number; popY?: number; wind?: number; quake?: number; cake?: number; rockfall?: number;
  arrow?: Arrow; stuck?: [number, number][]; spear?: number;
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'desert', mood: 'day', shake: 0, coc: 0, cast: {}, fire: 0, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});

// cast helpers
const JSHOOT = (pose = 'shoot', face: Face2 = 'determined', talkK = 0): CastSt => ({...JN, pose, face, seed: 6, look: 0.6, item: 'bow', talk: talkK});
const DHIDE = (face: Face2 = 'worried', pose = 'peek'): CastSt => ({...DH, pose, face, seed: 4, look: -0.5, flip: true});
const LAD = (k: number, face: Face2 = 'grin'): CastSt => ({x: lerp(LAD0.x, LADF.x, k), z: lerp(LAD0.z, LADF.z, k), pose: 'stand', motion: k > 0 && k < 1 ? 'run' : 'none', face, seed: 8, look: 0.6, scale: 0.74});
const SHOT1 = (k: number, to = FAR, h = 2.6): Arrow => ({k, from: [JN.x + 0.55, JN.z], to: [to.x, to.z], h});
const STK_NEAR: [number, number][] = [[NEAR.x, NEAR.z], [NEAR.x + 0.4, NEAR.z - 0.3], [NEAR.x - 0.3, NEAR.z + 0.2]];
// the feast (everyone seated behind the low table)
const FEAST = (o: {saul?: Partial<CastSt>; jon?: Partial<CastSt>; abn?: Partial<CastSt>; guards?: boolean} = {}): Record<string, CastSt> => ({
  abner: {...ABN, pose: 'sit', face: 'calm', seed: 9, look: 0.3, ...o.abn},
  saul: {...SAULS, pose: 'sit', face: 'smug', seed: 2, look: 0.4, ...o.saul},
  jonathan: {...JON, pose: 'sit', face: 'worried', seed: 6, look: -0.4, flip: true, ...o.jon},
  ...(o.guards ? {s1: {x: PAL.x - 2.7, z: PAL.z - 0.9, pose: 'stand', face: 'determined', seed: 3, look: 0.3}, s2: {x: PAL.x + 2.7, z: PAL.z - 0.9, pose: 'stand', face: 'determined', seed: 5, look: -0.3, flip: true}} : {}),
});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A prince shot three arrows. (frame 0: Jonathan at full draw, an arrow leaves the bow)
const HOOK = (t: number, title = true): State => {
  const k = k01(t, 0.55, 1.6);
  return base({mood: 'dawn', coc: 4, ref: title ? '1 SAMUEL 20' : undefined,
    pop: title ? {text: '3 ARROWS', sub: 'A PRINCE SHOT', k: 0.3 + t, color: '#ffd84a'} : undefined, popY: 260,
    cam: {pos: kf(t, [[0, [JN.x + 0.9, 1.45, JN.z + 3.4]], [1.6, [JN.x + 1.0, 1.45, JN.z + 3.0]]]), look: [JN.x + 0.45, 1.2, JN.z], fov: 46, roll: -2},
    arrow: SHOT1(k, NEAR, 1.2),
    cast: {jonathan: JSHOOT(t < 0.55 ? 'shoot' : 'loose')}});
};
sh(0, (t) => HOOK(t));
// ===== 0b. To tell his best friend to run. (David peeking from behind the stone)
const PEEK = (t: number, t0: number, t1: number, pop = true): State => base({mood: 'dawn', coc: 8,
  pop: pop ? (popAt(t, t0, 'HIS BEST FRIEND', '#8af07a', W('0:run') - 0.05) ?? popAt(t, W('0:run') - 0.05, 'RUN!', '#ff6a3a')) : undefined,
  shake: shakeAt(t, W('0:run'), 3, 0.5),
  cam: {...close(DH, 0.9, 2.5, t0, t1, t, 0, 0.3, 1.2), fov: 44, roll: 3},
  cast: {david: DHIDE('scared')}});
sh(W('0:To'), (t) => PEEK(t, W('0:To'), W('1:You')));
// ===== 1. You see, King Saul (palace porch: the king)
sh(W('1:You'), (t) => base({mood: 'dusk', coc: 11, pop: popAt(t, W('1:King'), 'KING SAUL', '#d8a0ff'),
  cam: {...close(JZ, 0.45, 2.7, W('1:You'), W('1:wanted'), t, 0.15, 0.3, 1.45), fov: 42, roll: -2},
  cast: {saul: {...JZ, pose: 'stand', face: 'smug', seed: 2, look: 0.4}}}));
// ===== 1b. wanted David dead.
sh(W('1:wanted'), (t) => base({mood: 'dusk', coc: 11, shake: shakeAt(t, W('1:dead'), 3, 0.5), pop: popAt(t, W('1:David'), 'WANTED DAVID DEAD', '#ff5a4a'), ref: '1 SAMUEL 19:1',
  cam: {...close(JZ, -0.4, 2.5, W('1:wanted'), W('1:But'), t, 0.1, 0.25, 1.45), fov: 42, roll: 3},
  cast: {saul: {...JZ, pose: 'fists', face: 'angry', seed: 2, look: 0.4}}}));
// ===== 1c. But his son Jonathan (the prince in the field with his bow)
sh(W('1:But'), (t) => base({mood: 'day', coc: 10, pop: popAt(t, W('1:Jonathan'), 'JONATHAN', '#7ab8ff', 99, 'HIS SON'),
  cam: {...close(JN, 0.4, 2.6, W('1:But'), W('1:loved'), t, 0, 0.3, 1.3), fov: 42, roll: -2},
  cast: {jonathan: {...JN, pose: 'stand', face: 'grin', seed: 6, look: 0.3, item: 'bow'}}}));
// ===== 1d. loved David as his own soul. (the two friends together)
const TWO = (t: number, t0: number, t1: number, jf: Face2, df: Face2, jtalk = 0, jpose = 'welcome', dpose = 'welcome') => ({
  cam: {pos: kf(t, [[t0, [F.x - 0.6, 1.5, F.z + 3.9]], [t1, [F.x - 0.6, 1.5, F.z + 3.5]]]) as V3, look: [F.x - 0.6, 1.3, F.z] as V3, fov: 44, roll: 2},
  cast: {david: {x: F.x - 1.15, z: F.z, pose: dpose, face: df, seed: 4, look: 0.5}, jonathan: {x: F.x - 0.05, z: F.z, pose: jpose, face: jf, seed: 6, look: -0.5, flip: true, item: 'bow', talk: jtalk}}});
sh(W('1:loved'), (t) => base({mood: 'day', coc: 6, ref: '1 SAMUEL 20:17', pop: popAt(t, W('1:own') - 0.1, 'AS HIS OWN SOUL', '#ff8ac8'),
  ...TWO(t, W('1:loved'), W('2:So'), 'grin', 'grin')}));
// ===== 2. So they made a secret plan. (heads together, whispering)
sh(W('2:So'), (t) => base({mood: 'day', coc: 8, pop: popAt(t, W('2:secret') - 0.05, 'A SECRET PLAN', '#ffd84a'),
  cam: {pos: kf(t, [[W('2:So'), [F.x - 0.25, 1.45, F.z + 2.9]], [W('2:David'), [F.x - 0.3, 1.45, F.z + 2.6]]]), look: [F.x - 0.6, 1.3, F.z], fov: 42, roll: -3},
  cast: {david: {x: F.x - 1.0, z: F.z, pose: 'stand', face: 'worried', seed: 4, look: 0.5}, jonathan: {x: F.x - 0.2, z: F.z, pose: 'point', face: 'determined', seed: 6, look: -0.5, flip: true, item: 'bow', talk: 0.5 + 0.5 * Math.sin(t * 20)}}}));
// ===== 2b. David hides by a big stone in the field. (wide: the stone, David slipping behind it)
sh(W('2:David'), (t) => {
  const k = k01(t, W('2:David'), W('2:stone'));
  return base({mood: 'day', coc: 2, ref: '1 SAMUEL 20:19', pop: popAt(t, W('2:big'), 'BY A BIG STONE', '#ffffff'),
    cam: {pos: kf(t, [[W('2:David'), [EZ.x + 0.2, 1.9, EZ.z + 8.2]], [W('3:I'), [EZ.x + 0.4, 1.8, EZ.z + 7.4]]]), look: [EZ.x + 0.4, 1.0, EZ.z], fov: 46, roll: 2},
    cast: {david: k < 1 ? {x: lerp(EZ.x - 1.6, DH.x, k), z: lerp(EZ.z + 1.2, DH.z, k), pose: 'stand', motion: 'walk', face: 'worried', seed: 4, look: 0.5} : DHIDE('worried')}});
});
// ===== 3. [jonathan] I will shoot three arrows on the side thereof, (close on the prince, talking)
sh(W('3:I'), (t) => base({mood: 'day', coc: 10, ref: '1 SAMUEL 20:20', pop: popAt(t, W('3:three'), 'THREE ARROWS', '#ffd84a'),
  cam: {...close(JN, 0.5, 2.6, W('3:I'), W('3:as'), t, 0, 0.3, 1.3), fov: 42, roll: 2},
  cast: {jonathan: {...JN, pose: 'hold', face: 'determined', seed: 6, look: 0.3, item: 'bow', talk: talk(t)}}}));
// ===== 3b. as though I shot at a mark. (pretend target practice: the draw and release)
sh(W('3:as'), (t) => {
  const k = k01(t, W('3:shot'), W('3:shot') + 1.0);
  return base({mood: 'day', coc: 5, pop: popAt(t, W('3:mark') - 0.1, 'AT A MARK', '#ffffff'),
    cam: {pos: [JN.x + 2.4, 1.4, JN.z + 4.4], look: [JN.x + 1.8, 1.25, JN.z], fov: 46, roll: -2},
    arrow: SHOT1(k, NEAR, 1.3), stuck: k >= 1 ? STK_NEAR.slice(0, 1) : [],
    cast: {jonathan: JSHOOT(after(t, W('3:shot')) ? 'loose' : 'shoot', 'determined', talk(t))}});
});
// ===== 4. If he tells the boy they're on this side, (the boy by arrows near him)
sh(W('4:If'), (t) => base({mood: 'day', coc: 8, pop: popAt(t, W('4:this') - 0.05, 'ON THIS SIDE', '#8af07a'), stuck: STK_NEAR,
  cam: {pos: [NEAR.x - 0.1, 1.3, NEAR.z + 3.7], look: [NEAR.x - 0.25, 0.85, NEAR.z], fov: 44, roll: 2},
  cast: {lad: {x: NEAR.x - 0.6, z: NEAR.z + 0.15, pose: 'point', face: 'grin', seed: 8, look: 0.4, scale: 0.74}}}));
// ===== 4b. David is safe.
sh(W('4:David'), (t) => base({mood: 'day', coc: 9, pop: popAt(t, W('4:safe') - 0.05, 'SAFE', '#8af07a'),
  cam: {...close(DH, 0.9, 2.5, W('4:David'), W('4:If#2'), t, 0, 0.3, 1.2), fov: 44, roll: -2},
  cast: {david: DHIDE('grin')}}));
// ===== 4c. If they're beyond him, (the arrow sails over the boy)
sh(W('4:If#2'), (t) => {
  const k = k01(t, W('4:If#2'), W('4:run') - 0.1);
  return base({mood: 'day', coc: 2, pop: popAt(t, W('4:beyond') - 0.05, 'BEYOND HIM', '#ff6a3a'),
    cam: {pos: [F.x + 0.8, 1.7, F.z + 7.4], look: [F.x + 1.2, 1.2, F.z], fov: 46, roll: 2},
    arrow: {k, from: [F.x - 2.2, F.z + 0.3], to: [FAR.x, FAR.z], h: 2.2},
    cast: {lad: {x: F.x - 0.2, z: F.z + 0.4, pose: 'reachUp', face: 'shock', seed: 8, look: 0.6, scale: 0.74}}});
});
// ===== 4d. run. (David's face)
sh(W('4:run') - 0.05, (t) => base({mood: 'day', coc: 11, shake: shakeAt(t, W('4:run'), 3, 0.6), pop: popAt(t, W('4:run') - 0.05, 'RUN!', '#ff4a4a'),
  cam: {...close(DH, 0.7, 2.3, W('4:run'), W('5:At'), t, 0, 0.25, 1.25), fov: 42, roll: 4},
  cast: {david: DHIDE('scared')}}));
// ===== 5. At the king's feast, (wide: the new-moon feast)
sh(W('5:At'), (t) => base({mood: 'dusk', coc: 3, ref: '1 SAMUEL 20:24', pop: popAt(t, W('5:feast') - 0.05, "THE KING'S FEAST", '#ffd84a'),
  cam: {pos: kf(t, [[W('5:At'), [PAL.x + 0.1, 1.7, PAL.z + 5.6]], [W("5:David's"), [PAL.x + 0.1, 1.65, PAL.z + 5.0]]]), look: [PAL.x + 0.1, 0.85, SEATZ], fov: 46},
  cast: FEAST({guards: true})}));
// ===== 5b. David's seat is empty. (insert: the empty cushion + his cup)
sh(W("5:David's"), (t) => base({mood: 'dusk', coc: 8, pop: popAt(t, W('5:empty') - 0.1, 'EMPTY', '#ffffff'),
  sparkle: {at: [DSEAT.x, 0.45, DSEAT.z + 0.6], k: k01(t, W('5:empty'), W('5:empty') + 0.9), s: 0.5},
  cam: {pos: kf(t, [[W("5:David's"), [DSEAT.x + 0.1, 1.35, DSEAT.z + 3.2]], [W('6:But'), [DSEAT.x + 0.1, 1.3, DSEAT.z + 2.8]]]), look: [DSEAT.x, 0.55, DSEAT.z], fov: 44, roll: 2},
  cast: FEAST({saul: {face: 'angry', look: 0.6}})}));
// ===== 6. But here's the weird part. (freeze + gray + "?": the king glaring at the empty seat)
const FROZE = (t: number) => base({mood: 'dusk', coc: 7,
  cam: {pos: [SAULS.x + 0.35, 1.15, SAULS.z + 2.8], look: [SAULS.x + 0.2, 0.95, SAULS.z], fov: 44, roll: -3},
  cast: FEAST({saul: {face: 'angry', look: 0.6}})});
sh(W('6:But'), (t) => ({...FROZE(t), freeze: W('6:But') - 0.02, gray: 1, question: k01(t, W('6:weird'), W('6:weird') + 0.6)}));
// ===== 7. Saul isn't just angry at David. (close: the king)
sh(W('7:Saul'), (t) => base({mood: 'dusk', coc: 11, pop: popAt(t, W('7:David') - 0.05, 'NOT JUST DAVID', '#ffffff'), ref: '1 SAMUEL 20:30',
  cam: {...close(SAULS, -0.35, 2.4, W('7:Saul'), W("7:He's"), t, -0.3, 0.25, 0.9), fov: 42, roll: 2},
  cast: FEAST({saul: {face: 'angry', look: 0.5}})}));
// ===== 7b. He's angry at his son. (the king turns on Jonathan)
sh(W("7:He's"), (t) => base({mood: 'dusk', coc: 6, shake: shakeAt(t, W('7:son'), 3, 0.5), pop: popAt(t, W('7:son') - 0.1, 'AT HIS SON', '#ff5a4a'),
  cam: {pos: [PAL.x + 0.55, 1.4, SEATZ + 5.2], look: [PAL.x + 0.55, 1.0, SEATZ], fov: 44, roll: -2},
  cast: FEAST({saul: {pose: 'point', face: 'yell', look: 0.6, y: 0}, jon: {face: 'shock'}})}));
// ===== 7c. About the crown. (insert: the king's crown, sparkle)
sh(W('7:About'), (t) => base({mood: 'dusk', coc: 10, pop: popAt(t, W('7:crown') - 0.1, 'THE CROWN', '#ffd84a'),
  sparkle: {at: [SAULS.x, 1.55, SAULS.z], k: k01(t, W('7:crown') - 0.1, W('7:crown') + 0.9), s: 0.5},
  cam: {pos: kf(t, [[W('7:About'), [SAULS.x + 0.15, 1.35, SAULS.z + 2.9]], [W('8:As'), [SAULS.x + 0.15, 1.35, SAULS.z + 2.6]]]), look: [SAULS.x + 0.05, 1.25, SAULS.z], fov: 42, roll: 3}, popY: 230,
  cast: FEAST({saul: {pose: 'point', face: 'angry', look: 0.6}})}));
// ===== 8. [saul] As long as the son of Jesse liveth, (the king on his feet, yelling)
sh(W('8:As'), (t) => base({mood: 'dusk', coc: 10, ref: '1 SAMUEL 20:31', pop: popAt(t, W('8:son') - 0.05, 'THE SON OF JESSE', '#ffffff'),
  cam: {...close(SAULS, 0.45, 2.7, W('8:As'), W('8:thou'), t, 0.1, 0.3, 1.4), fov: 42, roll: -2},
  cast: {saul: {...SAULS, pose: 'fists', face: 'yell', seed: 2, look: 0.5, talk: talk(t)}}}));
// ===== 8b. thou shalt not be established, nor thy kingdom. (two-shot: the king over his son)
sh(W('8:thou'), (t) => base({mood: 'dusk', coc: 5, pop: popAt(t, W('8:kingdom') - 0.1, 'NOR THY KINGDOM', '#ffd84a'),
  cam: {pos: kf(t, [[W('8:thou'), [PAL.x + 0.75, 1.5, SEATZ + 5.6]], [W('9:Jonathan'), [PAL.x + 0.75, 1.5, SEATZ + 5.0]]]), look: [PAL.x + 0.75, 1.05, SEATZ], fov: 44, roll: 2},
  cast: {...FEAST({jon: {face: 'worried'}}), saul: {...SAULS, x: SAULS.x + 0.3, pose: 'point', face: 'yell', seed: 2, look: 0.6, talk: talk(t)}}}));
// ===== 9. Jonathan was the next king. (close on the prince: a crown pops over him)
sh(W('9:Jonathan'), (t) => base({mood: 'dusk', coc: 11, pop: popAt(t, W('9:next') - 0.05, 'THE NEXT KING', '#ffd84a'),
  cam: {...close(JON, -0.4, 2.3, W('9:Jonathan'), W('9:Saving'), t, -0.3, 0.25, 0.9), fov: 42, roll: -2},
  cast: FEAST({jon: {face: 'calm'}})}));
// ===== 9b. Saving David could cost him the throne. (the prince looks down)
sh(W('9:Saving'), (t) => base({mood: 'dusk', coc: 11, pop: popAt(t, W('9:cost') - 0.05, 'COST HIM THE THRONE', '#ff8a5a'),
  cam: {...close(JON, 0.35, 2.4, W('9:Saving'), W('10:And'), t, -0.3, 0.3, 0.9), fov: 42, roll: 2},
  cast: FEAST({jon: {face: 'sad'}})}));
// ===== 10. And Saul throws a spear at his own son. (the spear flies; the prince ducks; it sticks in the wall)
sh(W('10:And'), (t) => {
  const k = k01(t, W('10:spear') - 0.15, W('10:spear') + 0.35);
  return base({mood: 'dusk', coc: 4, ref: '1 SAMUEL 20:33', shake: shakeAt(t, W('10:spear') + 0.35, 3, 0.9),
    pop: popAt(t, W('10:spear') - 0.1, 'A SPEAR!', '#ff4a4a', W('10:own')) ?? popAt(t, W('10:own'), 'AT HIS OWN SON', '#ff4a4a'),
    spear: after(t, W('10:spear') - 0.15) ? Math.max(0.001, k) : 0,
    cam: {pos: [PAL.x + 0.7, 1.5, SEATZ + 5.6], look: [PAL.x + 0.7, 1.1, SEATZ - 0.4], fov: 46, roll: 3},
    cast: {...FEAST({jon: {pose: after(t, W('10:spear') + 0.1) ? 'scared' : 'sit', face: after(t, W('10:spear')) ? 'scared' : 'worried'}}),
      saul: {...SAULS, pose: after(t, W('10:spear') - 0.15) ? 'point' : 'fists', face: 'yell', seed: 2, look: 0.6}}});
});
// ===== 11. Next morning, (dawn: the field; the prince and a little boy walk out)
sh(W('11:Next'), (t) => {
  const k = k01(t, W('11:Next'), W('11:Jonathan'));
  return base({mood: 'dawn', coc: 2, ref: '1 SAMUEL 20:35', pop: popAt(t, W('11:morning') - 0.1, 'NEXT MORNING', '#ffd8a0'),
    cam: {pos: [JN.x - 0.3, 2.0, JN.z + 6.4], look: [JN.x - 0.3, 1.0, JN.z], fov: 46, roll: -2},
    cast: {jonathan: {x: JN.x - 1.6 + k * 1.6, z: JN.z, pose: 'stand', motion: k < 1 ? 'walk' : 'none', face: 'determined', seed: 6, look: 0.6, item: 'bow'},
      lad: {x: JN.x - 0.9 + k * 1.8, z: JN.z + 0.5, pose: 'stand', motion: k < 1 ? 'walk' : 'none', face: 'grin', seed: 8, look: 0.6, scale: 0.74}}});
});
// ===== 11b. Jonathan shoots. (the draw + release)
sh(W('11:Jonathan'), (t) => {
  const k = k01(t, W('11:shoots'), W('11:shoots') + 1.4);
  return base({mood: 'dawn', coc: 5, pop: popAt(t, W('11:shoots') - 0.05, 'SHOOTS', '#ffffff'),
    cam: {...close(JN, 1.0, 2.8, W('11:Jonathan'), W('11:little'), t, 0, 0.3, 1.25), fov: 44, roll: -2},
    arrow: SHOT1(k, FAR, 2.8),
    cast: {jonathan: JSHOOT(after(t, W('11:shoots')) ? 'loose' : 'shoot')}});
});
// ===== 11c. A little boy runs. (the boy running across the field)
sh(W('11:little') - 0.05, (t) => {
  const k = k01(t, W('11:little') - 0.05, W('12:Is') + 0.8);
  const lx = lerp(JN.x + 1.6, F.x + 1.4, k);
  return base({mood: 'dawn', coc: 4, pop: popAt(t, W('11:little'), 'A LITTLE BOY', '#ffd84a'),
    cam: {pos: [lx + 0.6, 1.1, JN.z + 3.4], look: [lx + 0.3, 0.75, JN.z + 0.4], fov: 44, roll: 3},
    arrow: SHOT1(k01(t, W('11:shoots'), W('11:shoots') + 1.4), FAR, 2.8),
    cast: {lad: {x: lx, z: JN.z + 0.4, pose: 'stand', motion: 'run', face: 'grin', seed: 8, look: 0.6, scale: 0.74}}});
});
// ===== 12. [jonathan] Is not the arrow beyond thee? (the prince shouts after the boy)
sh(W('12:Is'), (t) => base({mood: 'dawn', coc: 10, ref: '1 SAMUEL 20:37', pop: popAt(t, W('12:beyond') - 0.05, 'BEYOND THEE?', '#ff6a3a'),
  cam: {...close(JN, 0.5, 2.6, W('12:Is'), W('12:Make'), t, 0, 0.3, 1.3), fov: 42, roll: 2},
  cast: {jonathan: {...JN, pose: 'point', face: 'yell', seed: 6, look: 0.6, item: 'bow', talk: talk(t)}}}));
// ===== 12b. Make speed, haste, stay not. (behind the stone: David hears the signal)
sh(W('12:Make'), (t) => base({mood: 'dawn', coc: 8, ref: '1 SAMUEL 20:38', pop: popAt(t, W('12:haste') - 0.1, 'HASTE, STAY NOT!', '#ff4a4a'),
  shake: shakeAt(t, W('12:haste'), 3, 0.5),
  cam: {...close(DH, 0.9, 2.5, W('12:Make'), W('13:The'), t, 0, 0.35, 1.2), fov: 44, roll: -3},
  cast: {david: DHIDE('scared')}}));
// ===== 13. The boy never knew. (the boy trots back with the arrows, smiling)
sh(W('13:The'), (t) => {
  const k = k01(t, W('13:The'), W('13:Then'));
  return base({mood: 'dawn', coc: 6, ref: '1 SAMUEL 20:39', pop: popAt(t, W('13:never') - 0.05, 'NEVER KNEW', '#ffffff'),
    cam: {pos: [F.x + 0.5 - k * 0.6, 1.25, F.z + 3.6], look: [F.x + 0.2 - k * 0.6, 0.85, F.z], fov: 44, roll: 2},
    cast: {lad: {x: F.x + 0.6 - k * 1.2, z: F.z + 0.3, pose: 'hold', motion: 'walk', face: 'grin', seed: 8, look: -0.5, flip: true, scale: 0.74}}});
});
// ===== 13b. Then the two friends weep together. (by the stone: David and Jonathan)
sh(W('13:Then'), (t) => base({mood: 'dawn', coc: 6, ref: '1 SAMUEL 20:41', pop: popAt(t, W('13:weep') - 0.05, 'THEY WEPT TOGETHER', '#8ad8ff'),
  cam: {pos: kf(t, [[W('13:Then'), [FR.x + 0.3, 1.45, FR.z + 3.6]], [W('14:prince'), [FR.x + 0.3, 1.45, FR.z + 3.1]]]), look: [FR.x + 0.3, 1.25, FR.z], fov: 44, roll: -2},
  cast: {david: {x: FR.x - 0.15, z: FR.z, pose: 'cross', face: 'sad', seed: 4, look: 0.5}, jonathan: {x: FR.x + 0.75, z: FR.z, pose: 'cross', face: 'sad', seed: 6, look: -0.5, flip: true}}}));
// ===== 14. callback: A prince shot three arrows
sh(W('14:prince') - 0.08, (t) => ({...HOOK(t - W('14:prince') + 0.5, false), pop: popAt(t, W('14:three'), '3 ARROWS', '#ffd84a')}));
// ===== 14b. to tell his best friend to run.
sh(W('14:tell'), (t) => PEEK(t, W('14:tell'), W('14:chose'), false));
// ===== 14c. And chose him over his own crown. (crane out: David slips away, the prince stays with his bow)
sh(W('14:chose') - 0.45, (t) => {
  const k = sstep(k01(t, W('14:chose') - 0.45, END));
  return base({mood: 'sunrise', coc: 0, ref: '1 SAMUEL 20:42', pop: popAt(t, W('14:over') - 0.05, 'OVER HIS OWN CROWN', '#ffd84a'), popY: 300,
    cam: {pos: lerp3([FR.x + 0.9, 1.6, FR.z + 5.0], [FR.x + 1.9, 3.4, FR.z + 9.5], k), look: lerp3([FR.x + 0.9, 1.2, FR.z], [FR.x + 1.9, 1.0, FR.z - 1.0], k), fov: 46},
    cast: {jonathan: {x: FR.x, z: FR.z, pose: 'stand', face: 'sad', seed: 6, look: 0.6, item: 'bow'},
      david: {x: FR.x + 1.0 + k * 3.2, z: FR.z - k * 2.4, pose: 'stand', motion: 'walk', face: 'sad', seed: 4, look: 0.6}}});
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
class ArrWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  flames: THREE.Mesh[] = []; flameCtx: CanvasRenderingContext2D; flameTex: THREE.CanvasTexture; fireGlow: THREE.Sprite;
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  debris: THREE.Mesh[] = []; boulders: THREE.Mesh[] = []; cakeG = new THREE.Group();
  arrowF!: THREE.Group; stuckA: THREE.Group[] = []; spearG!: THREE.Group;
  constructor() {
    const R = this.root;
    this.G = buildDesert(); R.add(this.G);
    const U = this.G.userData as any;
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;
    (U.sheep as THREE.Object3D[]).forEach((s) => { s.visible = false; });
    // clear locations12 rocks/scrub around every set + camera path (keep the juniper = the acacia at TREE)
    const spots = [ALTAR, ELA, {x: ALTAR.x + 2.5, z: ALTAR.z + 1}, {x: ALTAR.x, z: ALTAR.z + 4}, {x: ALTAR.x + 1, z: ALTAR.z + 8}, {x: ALTAR.x + 1, z: ALTAR.z + 11},
      RUN, ER, {x: RUN.x + 2, z: RUN.z}, {x: RUN.x + 4, z: RUN.z}, {x: RUN.x + 6, z: RUN.z}, {x: RUN.x, z: RUN.z + 4}, {x: RUN.x + 3, z: RUN.z + 4}, {x: RUN.x + 1, z: RUN.z + 8},
      PAL, {x: PAL.x, z: PAL.z + 4}, EL, COAL, ANG, {x: EL.x, z: EL.z + 3}, {x: EL.x, z: EL.z + 6},
      CAVE, {x: CAVE.x, z: CAVE.z + 3}, {x: CAVE.x + 3, z: CAVE.z + 2}, {x: CAVE.x, z: CAVE.z + 6}, {x: CAVE.x + 2, z: CAVE.z + 8}, {x: CAVE.x, z: CAVE.z + 10}, {x: CAVE.x + 1.5, z: CAVE.z + 13}, {x: CAVE.x - 3, z: CAVE.z + 2},
      PEN, {x: PEN.x + 2, z: PEN.z + 3}, SOUT, DKN, {x: CAVE.x + 4, z: CAVE.z + 6}, {x: CAVE.x + 6, z: CAVE.z + 10}, {x: CAVE.x + 3, z: CAVE.z + 13},
      ...[-8,-4,0,4,8].flatMap((dx) => [-9,-5,-1,3,7].map((dz) => ({x: INS.x + dx, z: INS.z + dz}))),
      JN, EZ, DH, FR, NEAR, FAR, LAD0, LADF, {x: EZ.x, z: EZ.z + 4}, {x: EZ.x - 2, z: EZ.z + 7}, {x: EZ.x + 3, z: EZ.z + 2}, {x: F.x, z: F.z + 7}, {x: JN.x, z: JN.z + 8}, {x: JN.x - 3, z: JN.z},
      CROWD, {x: CROWD.x - 2.4, z: CROWD.z}, {x: CROWD.x + 2.4, z: CROWD.z}, {x: CROWD.x, z: CROWD.z + 5}, {x: CROWD.x, z: CROWD.z + 9}];
    this.G.children.forEach((c) => {
      if (c === U.bush || c === U.sandals || c === U.E) return;
      const p = c.position;
      if (Math.abs(p.z) > 40 || (p.x === 0 && p.z === 0)) return;
      if (Math.abs(p.x - TREE.x) < 0.7 && Math.abs(p.z - TREE.z) < 0.7) return;
      if (spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < 3.6)) c.visible = false;
    });
    const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    let seed = 91; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // ---- Carmel altar: twelve stones + wood ----
    {
      const stoneM = lam({color: '#9a8a7a'}), stone2 = lam({color: '#7e7064'}), woodM = lam({color: '#6a4426'});
      const ag = groundH(ALTAR.x, ALTAR.z);
      for (let i = 0; i < 12; i++) { const row = Math.floor(i / 4), c = i % 4; const s = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.5), i % 2 ? stoneM : stone2); s.position.set(ALTAR.x - 0.55 + c * 0.37 + (row % 2) * 0.05, ag + 0.13 + row * 0.26, ALTAR.z + (c % 2) * 0.03); s.rotation.y = ((i * 0.37) % 0.2) - 0.1; s.castShadow = true; s.receiveShadow = true; this.G.add(s); }
      for (const a of [0.3, -0.3, 1.4]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.2, 7), woodM); l.rotation.set(Math.PI / 2, a, 0); l.position.set(ALTAR.x, ag + 0.84, ALTAR.z); this.G.add(l); }
    }
    // ---- Jezebel's palace porch ----
    {
      const colM = lam({color: '#e8dcc8'}), wallM = lam({color: '#c8a888'}), banM = lam({color: '#6a2a7a', side: THREE.DoubleSide}), goldM = lam({color: '#e0b040'}), rugM = lam({color: '#a82a2a'});
      const pg = groundH(PAL.x, PAL.z);
      for (const dx of [-1.6, 1.6, -3.4, 3.4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 14), colM); c.position.set(PAL.x + dx, pg + 1.8, PAL.z - 1.4); c.castShadow = true; this.G.add(c); }
      box(this.G, 7.6, 0.4, 0.8, colM, PAL.x, pg + 3.8, PAL.z - 1.4);
      box(this.G, 7.6, 4.0, 0.3, wallM, PAL.x, pg + 1.8, PAL.z - 2.4);
      box(this.G, 1.4, 2.4, 0.1, lam({color: '#4a2a1a'}), PAL.x, pg + 1.2, PAL.z - 2.2);
      for (const dx of [-2.5, 2.5]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.0), banM); b.position.set(PAL.x + dx, pg + 2.3, PAL.z - 2.2); this.G.add(b); box(this.G, 1.0, 0.1, 0.06, goldM, PAL.x + dx, pg + 3.32, PAL.z - 2.18); }
      box(this.G, 2.4, 0.02, 3.4, rugM, PAL.x, pg + 0.01, PAL.z);
      box(this.G, 8.4, 0.18, 1.4, colM, PAL.x, pg + 0.09, PAL.z - 1.6);
    }
    // ---- under the juniper: coals, the cake, the cruse of water ----
    {
      const cg = groundH(COAL.x, COAL.z);
      this.cakeG.position.set(COAL.x, cg, COAL.z); this.G.add(this.cakeG);
      const coalM = new THREE.MeshBasicMaterial({color: '#ff6a1a'}), coal2 = new THREE.MeshBasicMaterial({color: '#c83a12'}), ash = lam({color: '#4a4040'});
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.06 + (i % 4) * 0.06; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.02, 0), i % 3 === 0 ? ash : i % 2 ? coalM : coal2); c.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.8); this.cakeG.add(c); }
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.06, 18), lam({color: '#d8a258'})); cake.position.set(0, 0.09, 0); cake.castShadow = true; this.cakeG.add(cake);
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.32, 14), lam({color: '#b8703a'})); jar.position.set(0.42, 0.16, -0.35); jar.castShadow = true; this.cakeG.add(jar);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.08, 12), lam({color: '#a0602e'})); neck.position.set(0.42, 0.36, -0.35); this.cakeG.add(neck);
    }
    // ---- the cave interior (own set at INS): dark rock dome, bright arched mouth at -z ----
    {
      for (let a = 0; a < 6.3; a += 0.4) for (let r = 0; r < 7.5; r += 0.75) FLOOR = Math.max(FLOOR, groundH(INS.x + Math.cos(a) * r, INS.z + Math.sin(a) * r));
      FLOOR += 0.03;
      const IG = new THREE.Group(); IG.position.set(INS.x, FLOOR, INS.z); this.G.add(IG);
      const domeM = lam({color: '#5a3a2c', side: THREE.BackSide}), rockA = lam({color: '#6e4634'}), rockB = lam({color: '#4e3226'}), floorM = lam({color: '#6a4a36'});
      const dome = new THREE.Mesh(new THREE.SphereGeometry(8.2, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.scale.set(1, 0.62, 1); dome.receiveShadow = true; IG.add(dome);
      const fl = new THREE.Mesh(new THREE.CircleGeometry(8.4, 40), floorM); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.0; fl.receiveShadow = true; IG.add(fl);
      for (let k = 0; k < 40; k++) { const a = rr() * Math.PI * 2; if (Math.abs(a - Math.PI * 1.5) < 0.32) continue; const r = 6.6 + rr() * 1.0; const s = 0.6 + rr() * 1.3;
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), rr() < 0.5 ? rockA : rockB); b.position.set(Math.cos(a) * r, rr() * 3.2, Math.sin(a) * r); b.scale.y = 0.7; b.rotation.set(rr() * 3, rr() * 3, 0); IG.add(b); }
      for (let k = 0; k < 18; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + rr() * 0.12, 0), rockB); p.position.set((rr() - 0.5) * 9, 0.04, (rr() - 0.5) * 9); IG.add(p); }
      const ms = new THREE.Shape(); ms.moveTo(-1.5, 0); ms.lineTo(-1.5, 2.0); ms.absarc(0, 2.0, 1.5, Math.PI, 0, true); ms.lineTo(1.5, 0); ms.lineTo(-1.5, 0);
      const mouth = new THREE.Mesh(new THREE.ShapeGeometry(ms, 20), new THREE.MeshBasicMaterial({color: new THREE.Color(1.45, 1.3, 1.0), fog: false})); mouth.position.set(0, -0.05, MOUTHZ - INS.z - 0.05); mouth.layers.set(NOINK); IG.add(mouth);
      for (let k = 0; k <= 12; k++) { const a = Math.PI * (1 - k / 12); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 + rr() * 0.14, 1), rockA); s.scale.z = 0.6; s.position.set(Math.cos(a) * 1.75, 2.0 + Math.sin(a) * 1.75, MOUTHZ - INS.z + 0.05); IG.add(s); }
      for (const sx of [-1, 1]) for (const y of [0.3, 1.0, 1.7]) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), rockB); s.scale.z = 0.6; s.position.set(sx * 1.75, y, MOUTHZ - INS.z + 0.05); IG.add(s); }
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({map: glowTex(), color: new THREE.Color(1.0, 0.85, 0.55), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
      lp.rotation.x = -Math.PI / 2; lp.position.set(0, 0.03, MOUTHZ - INS.z + 1.6); lp.layers.set(NOINK); IG.add(lp);
    }
    // ---- the sheepcote outside the cave: a low stone pen + sheep ----
    {
      const stM = lam({color: '#b09a80'});
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; if (k === 4) continue; const x = PEN.x + Math.cos(a) * 1.9, z = PEN.z + Math.sin(a) * 1.3;
        const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), stM); s.scale.set(1.3, 0.8, 1); s.position.set(x, groundH(x, z) + 0.18, z); s.castShadow = true; this.G.add(s); }
      [[0, 0, 0.4], [0.8, -0.4, 2.2], [-0.7, 0.3, 4.0], [0.2, 0.6, 1.0], [-2.6, 1.6, 5.2]].forEach(([dx, dz, r], i) => { const sp = makeSheep(5 + i, 0.8); const x = PEN.x + dx, z = PEN.z + dz; sp.position.set(x, groundH(x, z), z); sp.rotation.y = r; this.G.add(sp); });
    }
    // ---- Horeb: a rock cliff with a cave mouth ----
    {
      const rockM = lam({color: '#a0644a'}), rock2 = lam({color: '#8a5440'}), darkM = new THREE.MeshBasicMaterial({color: '#140c0e'});
      const cg = groundH(CAVE.x, CAVE.z);
      box(this.G, 10, 6.5, 4, rockM, CAVE.x, cg + 2.25, CAVE.z - 2.5);
      const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), rock2); hill.scale.set(9, 7.5, 6); hill.position.set(CAVE.x, cg + 1.5, CAVE.z - 7); hill.castShadow = true; this.G.add(hill);
      for (let k = 0; k < 26; k++) {
        const s = 0.7 + rr() * 1.5; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), rr() < 0.5 ? rockM : rock2); const side = k % 3;
        let x: number, y: number, z: number;
        if (side === 0) { x = CAVE.x - 5 + rr() * 10; y = cg + 5.5 + rr() * 1.2; z = CAVE.z - 1.6 - rr() * 2.4; }
        else if (side === 1) { x = CAVE.x - 5.2 - rr() * 1.2; y = cg + rr() * 5; z = CAVE.z - 0.9 - rr() * 3; }
        else { x = CAVE.x + 5.2 + rr() * 1.2; y = cg + rr() * 5; z = CAVE.z - 0.9 - rr() * 3; }
        b.position.set(x, y, z); b.scale.y = 0.75; b.rotation.set(rr() * 3, rr() * 3, 0); b.castShadow = true; this.G.add(b);
      }
      const ms = new THREE.Shape(); ms.moveTo(-0.95, 0); ms.lineTo(-0.95, 1.6); ms.absarc(0, 1.6, 0.95, Math.PI, 0, true); ms.lineTo(0.95, 0); ms.lineTo(-0.95, 0);
      const mouth = new THREE.Mesh(new THREE.ShapeGeometry(ms, 16), darkM); mouth.position.set(CAVE.x, cg - 0.1, CAVE.z - 0.48); this.G.add(mouth);
      for (let k = 0; k <= 10; k++) { const a = Math.PI * (1 - k / 10); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 + rr() * 0.12, 1), rock2); s.scale.z = 0.6; s.position.set(CAVE.x + Math.cos(a) * 1.15, cg - 0.1 + 1.6 + Math.sin(a) * 1.15, CAVE.z - 0.42); s.castShadow = true; this.G.add(s); }
      for (const sx of [-1, 1]) for (const y of [0.25, 0.85]) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), rockM); s.scale.z = 0.6; s.position.set(CAVE.x + sx * 1.18, cg + y, CAVE.z - 0.42); this.G.add(s); }
      for (let k = 0; k < 14; k++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + (k % 4) * 0.05, 0), k % 2 ? rockM : rock2); d.visible = false; this.G.add(d); this.debris.push(d); }
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + k * 0.08, 1), rock2); b.visible = false; b.castShadow = true; this.G.add(b); this.boulders.push(b); }
    }

    // ---- Arrows: the stone Ezel in the field ----
    {
      const stA = lam({color: '#b09478'}), stB = lam({color: '#94785e'});
      const g = groundH(EZ.x, EZ.z);
      const big = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), stA); big.scale.set(1.45, 1.2, 1.0); big.position.set(EZ.x, g + 0.95, EZ.z); big.rotation.set(0.2, 0.5, 0.1); big.castShadow = true; big.receiveShadow = true; this.G.add(big);
      const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), stB); b2.position.set(EZ.x - 1.25, g + 0.4, EZ.z + 0.2); b2.scale.y = 0.75; b2.castShadow = true; this.G.add(b2);
      const b3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), stB); b3.position.set(EZ.x + 0.4, g + 0.25, EZ.z + 0.9); b3.scale.y = 0.6; b3.castShadow = true; this.G.add(b3);
      const scrubM = lam({color: '#7a8a3a'});
      for (const [dx, dz, r] of [[-2.2, -0.8, 0.45], [2.4, -1.2, 0.5], [-0.6, -1.6, 0.4]] as [number, number, number][]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), scrubM); const x = EZ.x + dx, z = EZ.z + dz; b.position.set(x, groundH(x, z) + r * 0.6, z); b.scale.y = 0.7; this.G.add(b); }
    }
    // ---- Arrows: the new-moon feast on the palace porch ----
    {
      const pg = groundH(PAL.x, PAL.z);
      const tabM = lam({color: '#7a4a26'}), clothM = lam({color: '#e8dcc0'}), cushM = lam({color: '#6a2a7a'}), cush2 = lam({color: '#c87a2a'}), goldM = lam({color: '#e8b840'}), breadM = lam({color: '#d8a258'}), fruitM = lam({color: '#b83a3a'}), grapeM = lam({color: '#5a3a7a'});
      box(this.G, 3.4, 0.22, 0.62, tabM, PAL.x + 0.05, pg + 0.11, PAL.z + 0.3);
      box(this.G, 3.5, 0.02, 0.7, clothM, PAL.x + 0.05, pg + 0.23, PAL.z + 0.3);
      for (const [p, m] of [[ABN, cush2], [SAULS, cushM], [DSEAT, cushM], [JON, cush2]] as [{x: number; z: number}, THREE.Material][]) box(this.G, 0.62, 0.12, 0.5, m, p.x, pg + 0.06, p.z);
      for (const p of [ABN, SAULS, DSEAT, JON]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.13, 12), goldM); cup.position.set(p.x + 0.18, pg + 0.3, PAL.z + 0.35); this.G.add(cup);
        const bread = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), breadM); bread.scale.y = 0.5; bread.position.set(p.x - 0.12, pg + 0.27, PAL.z + 0.3); this.G.add(bread);
      }
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), goldM); bowl.position.set(PAL.x + 0.15, pg + 0.44, PAL.z + 0.32); this.G.add(bowl);
      for (let i = 0; i < 6; i++) { const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), i % 2 ? fruitM : grapeM); f2.position.set(PAL.x + 0.15 + Math.cos(i) * 0.09, pg + 0.47, PAL.z + 0.32 + Math.sin(i) * 0.08); this.G.add(f2); }
      for (const dx of [-1.9, 2.0]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.3, 10), goldM); l.position.set(PAL.x + dx, pg + 0.65, PAL.z - 1.0); this.G.add(l); }
    }
    // ---- Arrows: arrows (flying + stuck) and the spear (all built along +Z, tip at +z) ----
    {
      const mk = (len: number, r: number, tipM: THREE.Material, shaftM: THREE.Material, fl?: THREE.Material) => {
        const g = new THREE.Group();
        const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), shaftM); sh2.rotation.x = Math.PI / 2; g.add(sh2);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 3.2, r * 9, 6), tipM); tip.rotation.x = Math.PI / 2; tip.position.z = len / 2 + r * 4; g.add(tip);
        if (fl) for (const a of [0, Math.PI / 2]) { const f2 = new THREE.Mesh(new THREE.PlaneGeometry(r * 9, len * 0.2), fl); f2.rotation.set(Math.PI / 2, a, 0); f2.rotateX(0); f2.position.z = -len / 2 + len * 0.1; g.add(f2); }
        g.visible = false; this.G.add(g); return g;
      };
      const shaftM = lam({color: '#d8b080'}), tipM = lam({color: '#8a929c'}), flM = lam({color: '#e84a3a', side: THREE.DoubleSide});
      this.arrowF = mk(1.0, 0.018, tipM, shaftM, flM); this.arrowF.scale.setScalar(1.5);
      for (let i = 0; i < 3; i++) { const a = mk(1.0, 0.018, tipM, shaftM, flM); a.scale.setScalar(0.7); this.stuckA.push(a); }
      this.spearG = mk(2.5, 0.03, lam({color: '#b8c0c8'}), lam({color: '#6a4426'}));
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
    this.cakeG.visible = !!st.cake;
    // ---- wind debris / earthquake rocks / rockfall ----
    const wk = st.wind ?? 0, qk = st.quake ?? 0;
    this.debris.forEach((d, i) => {
      d.visible = wk > 0 || qk > 0; if (!d.visible) return;
      if (wk > 0) { const ph = (t * (7 + (i % 3) * 2) + i * 1.37) % 14; const x = CAVE.x - 7 + ph, z = CAVE.z + 0.6 + (i % 4) * 0.9; d.position.set(x, groundH(x, z) + 0.3 + (i % 5) * 0.55 + Math.sin(t * 6 + i) * 0.2, z); d.rotation.set(t * 9 + i, t * 7, 0); }
      else { const x = CAVE.x - 3 + (i % 7) * 1.0, z = CAVE.z + 0.8 + Math.floor(i / 7) * 1.3; d.position.set(x, groundH(x, z) + 0.08 + Math.abs(Math.sin(t * 14 + i * 1.7)) * 0.25, z); d.rotation.set(t * 5 + i, 0, t * 3); }
    });
    const rf = st.rockfall;
    this.boulders.forEach((b, i) => {
      b.visible = rf !== undefined; if (rf === undefined) return;
      const tt = Math.max(0, rf - i * 0.35); const x0 = CAVE.x - 4 + i * 2.6 + tt * 0.3, z = CAVE.z - 0.1 + tt * 1.0;
      const g = groundH(x0, z); let y = g + 6.2 - 4.9 * tt * tt;
      if (y < g + 0.35) y = g + 0.35 + Math.abs(Math.sin(tt * 8)) * 0.3 * Math.max(0, 1 - (tt - 1.1));
      b.position.set(x0, y, z); b.rotation.set(tt * 4, tt * 2, 0);
    });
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
    // ---- arrows + spear ----
    {
      const ar = st.arrow;
      this.arrowF.visible = !!ar && ar.k > 0.001 && ar.k < 0.999;
      if (ar && this.arrowF.visible) {
        const pos = (k: number) => { const x = lerp(ar.from[0], ar.to[0], k), z = lerp(ar.from[1], ar.to[1], k); const y0 = gH(ar.from[0], ar.from[1]) + 1.45, y1 = gH(ar.to[0], ar.to[1]) + 0.2; return new THREE.Vector3(x, lerp(y0, y1, k) + 4 * k * (1 - k) * (ar.h ?? 2), z); };
        this.arrowF.position.copy(pos(ar.k)); this.arrowF.lookAt(pos(Math.min(1, ar.k + 0.02)));
      }
      const stk = st.stuck ?? [];
      this.stuckA.forEach((a, i) => { const v = stk[i]; a.visible = !!v; if (!v) return; const g = gH(v[0], v[1]); a.position.set(v[0], g + 0.42, v[1]); a.lookAt(v[0] + 0.45, g - 1.0, v[1] - 0.15 * (i - 1)); });
      const sp = st.spear;
      this.spearG.visible = sp !== undefined;
      if (sp !== undefined) {
        const g = gH(SAULS.x, SAULS.z);
        const a = new THREE.Vector3(SAULS.x + 0.35, g + 1.55, SAULS.z + 0.1), b = new THREE.Vector3(WALLHIT[0], g + WALLHIT[1], WALLHIT[2]);
        if (sp <= 0.001) { this.spearG.position.set(SPH.x, g + 1.3, SPH.z); this.spearG.lookAt(SPH.x + 0.05, g + 3, SPH.z + 0.05); }
        else {
          const k = Math.min(1, sp); const p = a.clone().lerp(b, k); p.y += Math.sin(Math.PI * k) * 0.25;
          const ahead = a.clone().lerp(b, Math.min(1, k + 0.05)); ahead.y += Math.sin(Math.PI * Math.min(1, k + 0.05)) * 0.25;
          const dir = b.clone().sub(a).normalize();
          // the spear's tip sits at +1.25 m from its centre: put the centre behind the point
          if (k >= 1) { const c = b.clone().addScaledVector(dir, -1.0); this.spearG.position.copy(c); this.spearG.lookAt(b.clone().addScaledVector(dir, 1)); this.spearG.rotateY(Math.sin(t * 40) * 0.03 * Math.max(0, 1 - (t % 100))); }
          else { this.spearG.position.copy(p); this.spearG.lookAt(ahead.y === p.y && ahead.x === p.x ? b : ahead); }
        }
      }
    }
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
  const world = useMemo(() => new ArrWorld(), []);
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

export const ArrowsEp: React.FC = () => {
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
        {s.wind ? <Wind t={t} /> : null}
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
