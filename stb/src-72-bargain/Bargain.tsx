// Episode 72: Abraham bargains with God for Sodom (Genesis 18:16-33, 19:27-29), ~54 s, Formula v3. Engine = Anoint.tsx (Saul/Pot engine).
// Sets: Mamre camp = Abraham's tents; HL (22, 5) = the place where he stood before the LORD (gold light, no figure for God);
// NEW Sodom: walled mud-brick city at SOD (62, -4) on the plain with a gate facing the hill; NEW smoke column sprites (st.smoke) for 19:28.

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
import timing from '../../public/episodes/72-bargain/words.json';
import {makeResolver, Timing} from '../engine/core';

const OFF: Record<string, boolean> = ((getInputProps() as any).off ?? {});
const AUDIO: string = (getInputProps() as any).audio ?? 'episodes/72-bargain/voice.wav';
const TM = timing as Timing;
const A = makeResolver(TM);
export const BARGAIN_FRAMES = Math.ceil((TM.duration + 0.3) * 30);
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
const END = BARGAIN_FRAMES / 30;
const gH = (x: number, z: number) => groundH(x, z);
// ---------------- set constants ----------------
// Mamre camp at the origin (tent at z -3.6, oak at x 4.6). HL = where Abraham stood before the LORD; Sodom at SOD on the plain, gate toward the hill.
const HL = {x: 22, z: 5.2};
const SOD = {x: 62, z: -4};
const UD = Math.hypot(SOD.x - HL.x, SOD.z - HL.z), UX = (SOD.x - HL.x) / UD, UZ = (SOD.z - HL.z) / UD;
const P = (a: number, b: number) => ({x: HL.x + a * UX - b * UZ, z: HL.z + a * UZ + b * UX});   // a = toward Sodom, b = sideways (+ = toward the viewer side)
const PV = (a: number, b: number, y: number): V3 => { const p = P(a, b); return [p.x, y, p.z]; };
const GODP = P(1.6, 0);                               // the gold light: the LORD (no figure)
const AB = P(0, 0);                                   // Abraham on the hill
const CAMP = {x: -1.4, z: 0.4};                       // Abraham in front of his tent
const GATE = {x: SOD.x - 7, z: SOD.z};                // Sodom's gate
const LOTS = {x: SOD.x - 8.0, z: SOD.z + 3.4};        // Lot sitting on the bench by the gate
const SHEEP_AT: [number, number, number][] = [[-6.4, 3.2, 0.4], [-7.4, 5.4, 2.4], [-5.2, 6.4, -0.6], [-8.6, 3.6, 2.8], [-9.2, 6.2, 0.9], [-4.6, 4.4, 0.2], [-7.0, 1.8, 3.1], [-10.0, 4.6, -0.3], [-5.8, 2.0, 0.6]];

// ---------------- cast ----------------
const COST: Record<string, Costume> = {
  abraham: {body: '#e8dcc0', body2: '#8a5a3a', stripes: true, long: 1.7, belt: '#7a2a2a', wrap: '#d8c8a0', beard: '#ece8e0', hair: '#ece8e0', old: true} as Costume,
  lot: {body: '#3a7a5a', long: 1.5, belt: '#d8a83a', hair: '#3a2414', beard: '#3a2414'} as Costume,
  d1: {body: '#c86a8a', long: 1.1, belt: '#5a2a3a', hair: '#2a1a12', lashes: true} as Costume,
  d2: {body: '#d8a83a', long: 1.1, belt: '#7a4a20', hood: '#8a5a3a', lashes: true} as Costume,
  ang1: {body: '#f4f0e6', long: 1.6, belt: '#d8b84a', hair: '#e8c878', wings: true} as Costume,
  ang2: {body: '#f4f0e6', long: 1.6, belt: '#d8b84a', hair: '#c89858', wings: true} as Costume,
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
  holy?: number; holyAt?: [number, number]; holyDz?: number; smoke?: number;
  lt?: number; popY?: number; heart?: number; dk?: any[];
};
type Shot = {at: number; st: (t: number) => State};
const SHOTS: Shot[] = [];
const sh = (at: number, st: (t: number) => State) => SHOTS.push({at, st});
const base = (o: Partial<State>): State => ({loc: 'hill', mood: 'day', shake: 0, coc: 0, cast: {}, cam: {pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 42}, ...o} as State);
const close = (p: {x: number; z: number}, dx: number, d: number, t0: number, t1: number, t: number, dy = 0, push = 0.35, ly = 1.3): {pos: V3; look: V3} => ({
  pos: kf(t, [[t0, [p.x + dx, 1.45 + dy, p.z + d + 0.3]], [t1, [p.x + dx * 0.85, 1.45 + dy, p.z + d + 0.3 - push]]]), look: [p.x + dx * 0.1, ly + 0.12, p.z]});
const GOD = (k = 1): Partial<State> => ({holy: k, holyAt: [GODP.x, GODP.z], holyDz: 0});
const ABR = (o: Partial<CastSt> = {}): CastSt => ({...AB, pose: 'plead', face: 'worried', seed: 4, look: 0.5, ...o});
// counter pop: a big number with a sub line
const num = (t: number, at: number, n: string, color = '#ffffff', sub?: string): State['pop'] => ({text: n, k: Math.max(0.3, k01(t, at, at + 0.6)), color, sub});
// behind-Abraham framing with Sodom on the horizon: camera a0 back along the line, `side` metres off it
const BEH = (t: number, t0: number, t1: number, a0 = -4, side = 1.2, la = 3): {pos: V3; look: V3} => ({pos: kf(t, [[t0, PV(a0, side, 1.8)], [t1, PV(a0 + 0.5, side, 1.75)]]), look: PV(la, 0, 1.2)});
// side two-shot: Abraham left, the light right
const TWO = (t: number, t0: number, t1: number, d = 6.2): {pos: V3; look: V3} => ({pos: kf(t, [[t0, PV(0.8, d * 0.8, 1.7)], [t1, PV(0.8, d * 0.8 - 0.4, 1.68)]]), look: PV(0.8, 0, 1.2)});

// =========================================================================================
// STORYBOARD (line numbers = script.txt lines, 0-based)
// =========================================================================================
// ===== 0. HOOK: A man bargained with God. (Abraham pleading before the gold light, Sodom on the horizon)
sh(0, (t) => base({...GOD(1), coc: 2, ref: 'GENESIS 18:24', pop: {text: '50 → 10', sub: 'BARGAINING WITH GOD', k: 0.3 + t, color: '#ffd84a'}, popY: 280,
  cam: {...BEH(t, 0, 1.4, -4.2, 1.3, 2.4), fov: 46, roll: -2},
  cast: {abraham: ABR({talk: 0.4 * Math.abs(Math.sin(t * 9))})}}));
// ===== 0b. From fifty down to ten. (close: Abraham; the counter rolls 50 -> 10)
sh(W('0:From'), (t) => {
  const k = k01(t, W('0:fifty'), W('0:ten') + 0.1);
  const n = Math.round(lerp(50, 10, k) / 5) * 5;
  return base({...GOD(0.8), coc: 10, pop: {text: `${n}`, k: 0.4 + k, color: n <= 10 ? '#ffd84a' : '#ffffff'}, popY: 300,
    cam: {...close(AB, 0.6, 2.6, W('0:From'), W('1:You'), t, 0.1, 0.3, 1.32), fov: 42, roll: 3},
    cast: {abraham: ABR({pose: 'pointUp', face: 'determined'})}});
});
// ===== 1. You see, God tells Abraham (the camp at Mamre: Abraham at his tent, gold light beside him)
sh(W('1:You'), (t) => base({loc: 'camp', coc: 1, holy: k01(t, W('1:God'), W('1:God') + 0.6), holyAt: [CAMP.x + 1.6, CAMP.z - 0.2], holyDz: 0, ref: 'GENESIS 18:20', pop: popAt(t, W('1:Abraham'), 'ABRAHAM', '#ffffff'),
  cam: {pos: kf(t, [[W('1:You'), [-0.6, 1.9, 5.8]], [W('1:sin'), [-0.7, 1.8, 5.2]]]), look: [-0.6, 1.15, 0.2], fov: 46, roll: -2},
  cast: {abraham: {...CAMP, pose: 'stand', face: 'calm', seed: 4, look: 0.5}}}));
// ===== 1b. the sin of Sodom is very grievous. (Sodom on the plain)
sh(W('1:sin'), (t) => base({loc: 'sodom', coc: 1, pop: after(t, W('1:very')) ? popAt(t, W('1:very'), 'VERY GRIEVOUS', '#ff5a3a') : popAt(t, W('1:Sodom'), 'SODOM', '#ffffff'),
  cam: {pos: kf(t, [[W('1:sin'), [SOD.x - 26, 4.2, SOD.z + 13]], [W('1:And'), [SOD.x - 23, 3.8, SOD.z + 11.5]]]), look: [SOD.x - 1, 2.4, SOD.z], fov: 44, roll: 2}}));
// ===== 1c. And he's going down to see. (close: Abraham, shocked, in the gold light)
sh(W('1:And'), (t) => base({loc: 'camp', coc: 10, holy: 1, holyAt: [CAMP.x + 1.6, CAMP.z - 0.2], holyDz: 0, pop: popAt(t, W('1:see#2'), 'GOING TO SEE', '#ffd84a'),
  cam: {...close(CAMP, 0.6, 2.6, W('1:And'), W('2:Abraham'), t, 0.1, 0.3, 1.32), fov: 42, roll: -3},
  cast: {abraham: {...CAMP, pose: 'scared', face: 'shock', seed: 4, look: 0.5}}}));
// ===== 2. Abraham's nephew Lot lives there. (Lot sitting on the bench by Sodom's gate)
sh(W('2:Abraham'), (t) => base({loc: 'sodom', coc: 4, ref: 'GENESIS 19:1', pop: popAt(t, W('2:Lot'), 'LOT', '#ffd84a', 99, 'HIS NEPHEW'), popY: 290,
  cam: {pos: kf(t, [[W('2:Abraham'), [GATE.x - 4.6, 1.7, GATE.z + 5.6]], [W('3:So'), [GATE.x - 4.3, 1.65, GATE.z + 5.0]]]), look: [GATE.x - 1.6, 1.4, GATE.z + 1.0], fov: 44, roll: 2},
  cast: {lot: {x: GATE.x - 2.0, z: GATE.z + 1.6, pose: 'wave', face: 'grin', seed: 5, look: 0.4}}}));
// ===== 3. So Abraham walks right up to God. (tracking: Abraham walking toward the gold light)
sh(W('3:So'), (t) => {
  const k = sstep(k01(t, W('3:So'), W('4:Shall') - 0.1));
  const p = P(lerp(-3.2, 0, k), lerp(0.4, 0, k));
  return base({...GOD(1), coc: 3, ref: 'GENESIS 18:23', pop: popAt(t, W('3:walks'), 'HE DREW NEAR', '#ffd84a'),
    cam: {pos: [p.x + 0.9, 1.7, p.z + 4.6], look: [p.x + 0.5, 1.15, p.z], fov: 46, roll: 2},
    cast: {abraham: ABR({...p, pose: 'stand', motion: k < 1 ? 'walk' : 'none', face: 'determined'})}});
});
// ===== 4. [abraham] Shall not the Judge of all the earth do right? (close: Abraham pleading)
sh(W('4:Shall'), (t) => base({...GOD(1), coc: 10, ref: 'GENESIS 18:25', pop: popAt(t, W('4:Judge'), 'JUDGE OF ALL THE EARTH', '#ffd84a'),
  cam: {...close(AB, 0.55, 2.6, W('4:Shall'), W('4:Peradventure'), t, 0.1, 0.3, 1.32), fov: 42, roll: 2},
  cast: {abraham: ABR({pose: 'plead', face: 'worried', talk: talk(t)})}}));
// ===== 4b. Peradventure there be fifty righteous. (behind Abraham: the light, and Sodom beyond)
sh(W('4:Peradventure'), (t) => base({...GOD(1), coc: 3, pop: popAt(t, W('4:fifty'), '50?', '#ffffff', 99, 'RIGHTEOUS'), popY: 290,
  cam: {...BEH(t, W('4:Peradventure'), W('5:If'), -3.6, -1.3, 2.6), fov: 44, roll: -2},
  cast: {abraham: ABR({pose: 'hands', face: 'worried', talk: talk(t)})}}));
// ===== 5. [god] If I find fifty righteous, (the light flares; Abraham listens)
sh(W('5:If'), (t) => base({...GOD(1), rays: 0.45, coc: 4, ref: 'GENESIS 18:26', pop: popAt(t, W('5:fifty'), '50', '#ffd84a'),
  cam: {...TWO(t, W('5:If'), W('5:I#3'), 6.2), fov: 46, roll: 2},
  cast: {abraham: ABR({pose: 'stand', face: 'shock'})}}));
// ===== 5b. I will spare all the place for their sakes. (Sodom, gold sparkle over the city)
sh(W('5:I#3'), (t) => base({loc: 'sodom', coc: 1, pop: popAt(t, W('5:spare'), 'SPARED', '#8af07a'),
  sparkle: {at: [SOD.x - 1, 4.5, SOD.z], k: k01(t, W('5:spare'), W('5:spare') + 1.2), s: 4},
  cam: {pos: kf(t, [[W('5:I#3'), [SOD.x - 20, 3.0, SOD.z + 9]], [W('6:So'), [SOD.x - 18, 2.8, SOD.z + 8]]]), look: [SOD.x - 2, 2.6, SOD.z], fov: 44, roll: -2}}));
// ===== 6. So Abraham keeps going. (low angle: Abraham steps closer, fists tight)
sh(W('6:So'), (t) => base({...GOD(1), coc: 6, pop: popAt(t, W('6:keeps'), 'KEEPS GOING', '#ffffff'),
  cam: {pos: kf(t, [[W('6:So'), PV(-1.0, 3.2, 0.7)], [W('6:Forty'), PV(-0.8, 2.8, 0.75)]]), look: PV(0.3, 0, 1.55), fov: 46, roll: -3},
  cast: {abraham: ABR({pose: 'fists', face: 'determined'})}}));
// ===== 6b. Forty-five? (close: Abraham, one more ask)
sh(W('6:Forty'), (t) => base({...GOD(1), coc: 10, pop: num(t, W('6:Forty'), '45?'), popY: 300,
  cam: {...close(AB, -0.4, 2.6, W('6:Forty'), W('6:Yes'), t, 0.1, 0.3, 1.32), fov: 42, roll: 2},
  cast: {abraham: ABR({pose: 'plead', face: 'worried'})}}));
// ===== 6c. Yes. (the light pulses)
sh(W('6:Yes'), (t) => base({...GOD(1.0), rays: 0.6, coc: 4, pop: num(t, W('6:Yes'), 'YES', '#8af07a', '45'), popY: 290, shake: shakeAt(t, W('6:Yes'), 4, 0.2),
  cam: {...TWO(t, W('6:Yes'), W('6:Forty#2'), 5.6), fov: 46, roll: -2},
  cast: {abraham: ABR({pose: 'stand', face: 'shock'})}}));
// ===== 6d. Forty? (behind Abraham again)
sh(W('6:Forty#2'), (t) => base({...GOD(1), coc: 3, pop: num(t, W('6:Forty#2'), '40?'), popY: 300,
  cam: {...BEH(t, W('6:Forty#2'), W('6:Yes#2'), -3.2, 1.0, 2.4), fov: 44, roll: 2},
  cast: {abraham: ABR({pose: 'hands', face: 'worried'})}}));
// ===== 6e. Yes. (close on Abraham, surprised)
sh(W('6:Yes#2'), (t) => base({...GOD(1), rays: 0.6, coc: 10, pop: num(t, W('6:Yes#2'), 'YES', '#8af07a', '40'), popY: 290,
  cam: {...close(AB, 0.5, 2.5, W('6:Yes#2'), W('7:But'), t, 0.1, 0.3, 1.32), fov: 42, roll: -2},
  cast: {abraham: ABR({pose: 'stand', face: 'grin'})}}));
// ===== 7. But here's the weird part. (gray freeze, wide two-shot)
sh(W('7:But'), (t) => base({...GOD(1), coc: 2, gray: 0.9, freeze: W('7:But') + 0.3, pop: popAt(t, W('7:weird'), 'THE WEIRD PART', '#ffffff'),
  cam: {pos: PV(0.8, 5.0, 1.9), look: PV(0.8, 0, 1.15), fov: 46, roll: -2},
  cast: {abraham: ABR({pose: 'plead', face: 'worried'})}}));
// ===== 8. God never says no. (low on the light, rays)
sh(W('8:God'), (t) => base({...GOD(1), rays: 0.7, coc: 5, pop: popAt(t, W('8:never'), 'NEVER SAYS NO', '#ffd84a'),
  cam: {pos: kf(t, [[W('8:God'), PV(0.8, 4.6, 0.6)], [W('8:Not'), PV(0.8, 4.2, 0.65)]]), look: PV(0.8, 0, 1.45), fov: 46, roll: 3},
  cast: {abraham: ABR({pose: 'stand', face: 'calm'})}}));
// ===== 8b. Not once. (close: Abraham amazed)
sh(W('8:Not'), (t) => base({...GOD(1), coc: 10, pop: popAt(t, W('8:once'), 'NOT ONCE', '#ffd84a'),
  cam: {...close(AB, 0.55, 2.4, W('8:Not'), W('9:Thirty'), t, 0.05, 0.3, 1.32), fov: 42, roll: 2},
  cast: {abraham: ABR({pose: 'shrug', face: 'shock'})}}));
// ===== 9. Thirty. Yes. (fast: low angle, counter)
sh(W('9:Thirty'), (t) => base({...GOD(1), rays: after(t, W('9:Yes')) ? 0.5 : 0, coc: 5,
  pop: after(t, W('9:Yes')) ? num(t, W('9:Yes'), 'YES', '#8af07a', '30') : num(t, W('9:Thirty'), '30?'), popY: 290,
  cam: {pos: kf(t, [[W('9:Thirty'), PV(-0.8, -3.0, 0.8)], [W('9:Twenty'), PV(-0.6, -2.7, 0.85)]]), look: PV(0.0, 0, 1.45), fov: 46, roll: 3},
  cast: {abraham: ABR({pose: 'plead', face: 'worried', look: -0.5})}}));
// ===== 9b. Twenty. Yes. (fast: the other side)
sh(W('9:Twenty'), (t) => base({...GOD(1), rays: after(t, W('9:Yes#2')) ? 0.5 : 0, coc: 5,
  pop: after(t, W('9:Yes#2')) ? num(t, W('9:Yes#2'), 'YES', '#8af07a', '20') : num(t, W('9:Twenty'), '20?'), popY: 290,
  cam: {pos: kf(t, [[W('9:Twenty'), PV(0.2, 4.4, 1.2)], [W('10:Oh'), PV(0.3, 4.0, 1.2)]]), look: PV(0.15, 0, 1.25), fov: 46, roll: -3},
  cast: {abraham: ABR({pose: 'hands', face: 'worried'})}}));
// ===== 10. [abraham] Oh let not the Lord be angry, (Abraham drops to his knees)
sh(W('10:Oh'), (t) => base({...GOD(1), coc: 4, ref: 'GENESIS 18:32', pop: popAt(t, W('10:angry'), "DON'T BE ANGRY", '#ffffff'),
  cam: {...TWO(t, W('10:Oh'), W('10:and'), 5.4), fov: 46, roll: 2},
  cast: {abraham: ABR({pose: 'kneel', face: 'worried', y: -0.05, talk: talk(t)})}}));
// ===== 10b. and I will speak yet but this once. (close: kneeling Abraham)
sh(W('10:and'), (t) => base({...GOD(1), coc: 10, pop: popAt(t, W('10:once'), 'JUST ONCE MORE', '#ffd84a'),
  cam: {...close(AB, 0.5, 2.6, W('10:and'), W('10:Peradventure'), t, -0.35, 0.3, 0.85), fov: 42, roll: -2},
  cast: {abraham: ABR({pose: 'kneel', face: 'worried', y: -0.05, talk: talk(t)})}}));
// ===== 10c. Peradventure ten. (behind: kneeling Abraham, the light, Sodom; big 10?)
sh(W('10:Peradventure'), (t) => base({...GOD(1), coc: 3, pop: num(t, W('10:ten'), '10?', '#ffd84a'), popY: 290,
  cam: {...BEH(t, W('10:Peradventure'), W('11:I'), -3.4, 1.2, 2.6), fov: 44, roll: 2},
  cast: {abraham: ABR({pose: 'kneel', face: 'worried', y: -0.05, talk: talk(t)})}}));
// ===== 11. [god] I will not destroy it for ten's sake. (low on the light, full rays)
sh(W('11:I'), (t) => base({...GOD(1), rays: 0.8, coc: 4, ref: 'GENESIS 18:32', pop: popAt(t, W("11:ten"), "FOR TEN'S SAKE", '#ffd84a'),
  cam: {pos: kf(t, [[W('11:I'), PV(0.4, 4.0, 0.8)], [W('12:And'), PV(0.5, 3.6, 0.85)]]), look: PV(0.7, 0, 1.4), fov: 46, roll: -3},
  cast: {abraham: ABR({pose: 'kneel', face: 'shock', y: -0.05})}}));
// ===== 12. And then Abraham stops asking. (he stands, turns and walks home; dusk)
sh(W('12:And'), (t) => {
  const k = sstep(k01(t, W('12:stops'), W('12:God') + 0.2));
  const p = P(lerp(0, -2.4, k), lerp(0, 0.6, k));
  return base({mood: 'dusk', holy: 1, holyAt: [GODP.x, GODP.z], holyDz: 0, coc: 3, ref: 'GENESIS 18:33', pop: popAt(t, W('12:stops'), 'HE STOPS ASKING', '#ffffff'),
    cam: {pos: PV(-0.6, 6.4, 1.8), look: PV(-0.4, 0, 1.15), fov: 46, roll: 2},
    cast: {abraham: ABR({...p, pose: 'stand', motion: k > 0 && k < 1 ? 'walk' : 'none', face: 'calm', look: -0.5, flip: true})}});
});
// ===== 12b. God didn't stop him. (the light alone on the hill, fading)
sh(W('12:God'), (t) => base({mood: 'dusk', holy: lerp(1, 0.55, k01(t, W('12:God'), W('12:He'))), holyAt: [GODP.x, GODP.z], holyDz: 0, coc: 2, pop: popAt(t, W('12:stop#2'), "GOD DIDN'T STOP HIM", '#ffd84a'),
  cam: {pos: kf(t, [[W('12:God'), PV(-1.5, 4.6, 1.6)], [W('12:He'), PV(-1.2, 4.2, 1.6)]]), look: PV(2.0, 0, 1.4), fov: 46, roll: -2}}));
// ===== 12c. He stopped. (close: Abraham back at his tent at dusk)
sh(W('12:He'), (t) => base({loc: 'camp', mood: 'dusk', coc: 10, pop: popAt(t, W('12:stopped'), 'HE STOPPED', '#ffffff'),
  cam: {...close(CAMP, 0.55, 2.6, W('12:He'), W('13:There'), t, 0.05, 0.3, 1.32), fov: 42, roll: 2},
  cast: {abraham: {...CAMP, pose: 'cross', face: 'sad', seed: 4, look: 0.3}}}));
// ===== 13. There weren't even ten. (Sodom at nightfall)
sh(W('13:There'), (t) => base({loc: 'sodom', mood: 'night', coc: 1, pop: popAt(t, W('13:ten'), 'NOT EVEN 10', '#ff5a3a'),
  cam: {pos: kf(t, [[W('13:There'), [SOD.x - 22, 3.4, SOD.z + 10]], [W('13:Next'), [SOD.x - 20, 3.2, SOD.z + 9]]]), look: [SOD.x - 2, 2.6, SOD.z], fov: 44, roll: 2}}));
// ===== 13b. Next morning, (dawn: Abraham back at the same spot, looking toward Sodom)
sh(W('13:Next'), (t) => base({mood: 'dawn', coc: 2, ref: 'GENESIS 19:27', smoke: 1, pop: popAt(t, W('13:morning'), 'NEXT MORNING', '#ffffff'),
  cam: {...BEH(t, W('13:Next'), W('13:smoke'), -4.0, 1.3, 4), fov: 44, roll: -2},
  cast: {abraham: ABR({pose: 'stand', face: 'shock'})}}));
// ===== 13c. smoke rises from Sodom like a furnace. (the smoke column over the city)
sh(W('13:smoke'), (t) => base({loc: 'sodom', mood: 'dawn', coc: 1, smoke: 1, ref: 'GENESIS 19:28', pop: popAt(t, W('13:furnace'), 'LIKE A FURNACE', '#ff8a3a'),
  cam: {pos: kf(t, [[W('13:smoke'), [SOD.x - 34, 3.0, SOD.z + 12]], [W('14:But'), [SOD.x - 31, 3.4, SOD.z + 11]]]), look: [SOD.x - 1, 8, SOD.z], fov: 46, roll: 2}}));
// ===== 14. But God remembered Abraham, (close: Abraham at dawn; a soft gold light)
sh(W('14:But'), (t) => base({mood: 'dawn', coc: 10, smoke: 1, holy: k01(t, W('14:remembered'), W('14:remembered') + 0.6) * 0.7, holyAt: [AB.x, AB.z], holyDz: -0.9, ref: 'GENESIS 19:29', pop: popAt(t, W('14:remembered'), 'GOD REMEMBERED', '#ffd84a'),
  cam: {...close(AB, 0.5, 2.6, W('14:But'), W('14:and'), t, 0.1, 0.3, 1.32), fov: 42, roll: -2},
  cast: {abraham: ABR({pose: 'pray', face: 'calm'})}}));
// ===== 14b. and sent Lot out. (two angels lead Lot and his daughters out of the gate; smoke behind)
const exitK = (t: number, a: number, b: number) => sstep(k01(t, a, b));
const EXIT = (k: number): Record<string, CastSt> => {
  const x = lerp(GATE.x - 1.5, GATE.x - 8, k), z = GATE.z + 1.2;
  const m = k > 0.001 && k < 0.999 ? 'walk' : 'none';
  return {ang1: {x: x - 0.9, z: z - 0.5, pose: 'hold', motion: m, face: 'calm', seed: 11, look: -0.5, flip: true},
    lot: {x: x + 0.1, z: z, pose: 'stand', motion: m, face: 'worried', seed: 5, look: -0.5, flip: true},
    d1: {x: x + 0.9, z: z + 0.25, pose: 'stand', motion: m, face: 'scared', seed: 6, look: -0.5, flip: true, scale: 0.9},
    d2: {x: x + 1.7, z: z - 0.1, pose: 'stand', motion: m, face: 'worried', seed: 8, look: -0.5, flip: true, scale: 0.9},
    ang2: {x: x + 2.6, z: z + 0.3, pose: 'hold', motion: m, face: 'calm', seed: 12, look: -0.5, flip: true}};
};
sh(W('14:and'), (t) => {
  const k = exitK(t, W('14:and'), W('15:A') + 0.4) * 0.55;
  const x = lerp(GATE.x - 1.5, GATE.x - 8, k);
  return base({loc: 'sodom', mood: 'dawn', coc: 2, smoke: 1, pop: popAt(t, W('14:out'), 'SENT LOT OUT', '#8af07a'),
    cam: {pos: [x - 4.2, 1.8, GATE.z + 9.2], look: [x + 0.4, 1.25, GATE.z + 0.6], fov: 46, roll: 2},
    cast: EXIT(k)});
});
// ===== 15. A man bargained with God (callback: the hook framing, now at dawn with the smoke)
sh(W('15:A'), (t) => base({mood: 'dawn', smoke: 1, holy: 0.6, holyAt: [GODP.x, GODP.z], holyDz: 0, coc: 2, pop: {text: '50 → 10', sub: 'BARGAINING WITH GOD', k: 0.3 + (t - W('15:A')), color: '#ffd84a'}, popY: 280,
  cam: {...BEH(t, W('15:A'), W('15:And'), -4.2, 1.3, 2.4), fov: 46, roll: -2},
  cast: {abraham: ABR({pose: 'stand', face: 'calm'})}}));
// ===== 15b. And God still got his nephew out. (final: Lot and the daughters safe on the road, the city smoking behind; crane up)
sh(W('15:And'), (t) => {
  const k = sstep(k01(t, W('15:And'), END));
  const kk = 0.55 + exitK(t, W('15:And'), END) * 0.45;
  const x = lerp(GATE.x - 1.5, GATE.x - 8, kk);
  return base({loc: 'sodom', mood: 'dawn', smoke: 1, coc: lerp(3, 1, k), pop: popAt(t, W('15:nephew') - 0.05, 'GOT HIM OUT', '#ffd84a'),
    cam: {pos: lerp3([x - 5.0, 1.6, GATE.z + 6.8], [x - 7.5, 3.4, GATE.z + 11.5], k), look: [x + 1.6, lerp(1.2, 2.6, k), GATE.z + 0.4], fov: 46, roll: 2},
    cast: {...EXIT(kk), lot: {...EXIT(kk).lot, face: 'calm'}, d1: {...EXIT(kk).d1, face: 'calm'}}});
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
function smokeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!;
  let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) {
    const x = 128 + (r() - 0.5) * 90, y = 128 + (r() - 0.5) * 90, rad = 50 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(c);
}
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
class BargainWorld {
  root = new THREE.Group();
  G: THREE.Group;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  cards: Record<string, Card> = {}; blobs: Record<string, THREE.Mesh> = {};
  sparks: THREE.Sprite[] = [];
  shaft: THREE.Mesh[] = []; pool: THREE.Mesh;
  donkeys: Donkey[] = [];
  smoke: THREE.Sprite[] = []; ember: THREE.Sprite[] = [];
  constructor() {
    const R = this.root;
    this.G = buildMamre(); R.add(this.G);
    const U = this.G.userData as any;
    U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;
    // clear locations12 rocks/scrub around the hill spot, the walk from the camp, the view line to Sodom and the city itself
    const spots: {x: number; z: number}[] = [];
    for (let dx = -6; dx <= 6; dx += 3) for (let dz = -3; dz <= 12; dz += 3) spots.push({x: HL.x + dx, z: HL.z + dz});
    for (let x = 2; x <= 20; x += 3) for (const z of [3, 6, 9, 12]) spots.push({x, z});
    for (let k = 0; k <= 1; k += 0.08) spots.push({x: lerp(HL.x, SOD.x, k), z: lerp(HL.z, SOD.z, k)});
    for (let dx = -16; dx <= 12; dx += 3) for (let dz = -12; dz <= 14; dz += 3) spots.push({x: SOD.x + dx, z: SOD.z + dz});
    this.G.children.forEach((c) => {
      if (c === U.bush || c === U.sandals || c === U.E || (U.sheep as THREE.Object3D[]).includes(c)) return;
      if (Math.hypot(c.position.x, c.position.z + 2) < 11 && c.position.z < 3) return; // the camp itself
      const p = c.position;
      if (Math.abs(p.z) > 40 || (p.x === 0 && p.z === 0)) return;
      if (spots.some((s) => Math.hypot(p.x - s.x, p.z - s.z) < 3.6)) c.visible = false;
    });
    const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
    let seed = 91; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // ---- Abraham's flock grazing beside the camp ----
    (U.sheep as THREE.Object3D[]).forEach((sp, i) => { const q = SHEEP_AT[i % SHEEP_AT.length]; sp.position.set(q[0], gH(q[0], q[1]), q[1]); sp.rotation.y = q[2]; sp.visible = true; });
    // ---- Sodom: walled mud-brick city on the plain, gate facing the hill (-x) ----
    {
      const S = new THREE.Group(); S.position.set(SOD.x, 0, SOD.z); this.G.add(S);
      const brick = lam({color: '#c89a6a'}), brick2 = lam({color: '#b07e52'}), brick3 = lam({color: '#d8b080'}), dark = lam({color: '#4a2e22'}), roofM = lam({color: '#9a6a44'}), cloth = lam({color: '#8a2a3a'});
      const gy = (x: number, z: number) => gH(SOD.x + x, SOD.z + z);
      const WX = 7, WZ = 6.5, WH = 3.4, T = 0.7;
      // walls: back, two sides, front split by the gate gap (2.4 m)
      box(S, T, WH, WZ * 2, brick2, WX, gy(WX, 0) + WH / 2, 0);
      box(S, WX * 2, WH, T, brick2, 0, gy(0, -WZ) + WH / 2, -WZ);
      box(S, WX * 2, WH, T, brick2, 0, gy(0, WZ) + WH / 2, WZ);
      for (const sd of [-1, 1]) box(S, T, WH, WZ - 1.2, brick2, -WX, gy(-WX, sd * 3.5) + WH / 2, sd * (1.2 + (WZ - 1.2) / 2));
      // crenellations
      for (let i = -6; i <= 6; i++) { box(S, 0.5, 0.45, T + 0.05, brick, i * 1.05, gy(i, WZ) + WH + 0.2, WZ); box(S, 0.5, 0.45, T + 0.05, brick, i * 1.05, gy(i, -WZ) + WH + 0.2, -WZ); }
      for (let i = -5; i <= 5; i++) { if (Math.abs(i) < 2) continue; box(S, T + 0.05, 0.45, 0.5, brick, -WX, gy(-WX, i) + WH + 0.2, i * 1.1); }
      // gate towers + lintel + dark passage
      for (const sd of [-1, 1]) { box(S, 1.8, WH + 1.6, 1.6, brick, -WX, gy(-WX, sd * 2.0) + (WH + 1.6) / 2, sd * 2.0);
        for (let k = -1; k <= 1; k++) box(S, 0.4, 0.45, 0.4, brick, -WX - 0.7, gy(-WX, sd * 2) + WH + 1.8, sd * 2.0 + k * 0.6); }
      box(S, 1.6, 0.9, 2.4, brick3, -WX, gy(-WX, 0) + WH - 0.2, 0);
      box(S, 0.2, WH - 0.65, 2.4, dark, -WX + 0.5, gy(-WX, 0) + (WH - 0.65) / 2, 0);
      // banners on the gate towers
      for (const sd of [-1, 1]) box(S, 0.06, 1.4, 0.7, cloth, -WX - 0.93, gy(-WX, sd * 2) + WH + 0.2, sd * 2.0);
      // stone bench by the gate (Lot sat in the gate of Sodom, 19:1)
      box(S, 0.6, 0.42, 1.6, brick3, -WX - 1.0, gy(-WX - 1, 3.4) + 0.21, 3.4);
      // houses inside, rising toward the back, flat roofs with parapets, a tall temple-tower at the back
      const HS: [number, number, number, number, number][] = [];
      for (let i = 0; i < 18; i++) { const x = -4.8 + (i % 6) * 2.0 + rr() * 0.4, z = -4.6 + Math.floor(i / 6) * 3.2 + rr() * 0.5; HS.push([x, z, 1.6 + rr() * 0.6, 1.5 + rr() * 0.6, 2.6 + (x + 5) * 0.28 + rr() * 1.4]); }
      HS.forEach(([x, z, w, d, h], i) => {
        const m = [brick, brick3, brick2][i % 3];
        box(S, w, h, d, m, x, gy(x, z) + h / 2, z);
        box(S, w + 0.12, 0.18, d + 0.12, roofM, x, gy(x, z) + h + 0.06, z);
        box(S, 0.3, 0.42, 0.04, dark, x - w / 2 - 0.01 + 0.4, gy(x, z) + h * 0.6, z + d / 2 + 0.01);
        if (i % 4 === 1) box(S, 0.7, 0.5, 0.7, roofM, x + 0.3, gy(x, z) + h + 0.4, z - 0.2);
      });
      for (let k = 0; k < 3; k++) box(S, 3.6 - k * 1.0, 1.6, 3.6 - k * 1.0, k % 2 ? brick : brick3, 4.6, gy(4.6, -1) + 0.8 + k * 1.6 + 3.0, -1);
      box(S, 4.0, 3.0, 4.0, brick2, 4.6, gy(4.6, -1) + 1.5, -1);
      S.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      // a few palms + pots outside the gate
      const bark = lam({color: '#7a5a3a'}), leaf = lam({color: '#4a8a3a', side: THREE.DoubleSide});
      for (const [px, pz] of [[-9.6, -4.6], [-9.8, -6.6], [-12.2, -2.8]] as [number, number][]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 4.2, 8), bark); tr.position.set(px, gy(px, pz) + 2.1, pz); tr.rotation.z = 0.08; S.add(tr);
        for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.42), leaf); lf.position.set(px + Math.cos(k * 0.9) * 0.8, gy(px, pz) + 4.1, pz + Math.sin(k * 0.9) * 0.8); lf.rotation.set(0, -k * 0.9, -0.45); S.add(lf); }
      }
      for (const [px, pz] of [[-8.2, -1.8], [-8.4, -2.3], [-8.0, 2.0]] as [number, number][]) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), roofM); pt.scale.y = 1.3; pt.position.set(px, gy(px, pz) + 0.33, pz); pt.castShadow = true; S.add(pt); }
    }
    // ---- smoke column over Sodom (19:28) ----
    {
      const smT = smokeTex();
      for (let i = 0; i < 22; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: smT, color: new THREE.Color(i % 3 ? '#3a3236' : '#5a4a4a'), transparent: true, depthWrite: false, opacity: 0, fog: false}));
        s.layers.set(NOINK); this.G.add(s); this.smoke.push(s); }
      for (let i = 0; i < 3; i++) { const g = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), color: new THREE.Color(2.0, 0.8, 0.25), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false}));
        g.layers.set(NOINK); this.G.add(g); this.ember.push(g); }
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
    // holy light
    const hk = st.holy ?? 0; const [hx, hz] = st.holyAt ?? [0, 0]; const hg = groundH(hx, hz);
    const hdz = st.holyDz ?? 0;
    this.shaft.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(2.4, hk * (st.holyDz === 0 ? 2.2 : 1)) * (0.2 + 0.04 * Math.sin(t * 2.2 + i)); m.visible = hk > 0.01; m.position.set(hx, hg + 4.5, hz + hdz); });
    // smoke over Sodom
    const smk = st.smoke ?? 0;
    this.smoke.forEach((s, i) => {
      s.visible = smk > 0.01; if (!s.visible) return;
      const ph = (t * 0.07 + i / this.smoke.length) % 1;
      const sx = SOD.x + 0.6 + Math.sin(i * 2.3) * 3.0 + ph * 5.0, sz = SOD.z - 1 + Math.cos(i * 1.7) * 2.5;
      s.position.set(sx, gH(SOD.x, SOD.z) + 2.5 + ph * 26, sz);
      const sc = 6 + ph * 16; s.scale.set(sc, sc, 1);
      (s.material as THREE.SpriteMaterial).opacity = smk * Math.min(1, ph * 6) * (1 - ph) * 0.95;
      s.material.rotation = i + t * 0.05;
    });
    this.ember.forEach((g, i) => { g.visible = smk > 0.01; g.position.set(SOD.x - 1 + i * 2.5, gH(SOD.x, SOD.z) + 2.5 + i, SOD.z - 1); const sc = 12 + i * 3 + Math.sin(t * 5 + i) * 0.8; g.scale.set(sc, sc * 0.6, 1); (g.material as THREE.SpriteMaterial).opacity = smk * 0.55; });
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
  const world = useMemo(() => new BargainWorld(), []);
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

export const BargainEp: React.FC = () => {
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
