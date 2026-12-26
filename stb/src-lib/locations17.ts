// Episode 37: Rebekah at the well (Genesis 24). The well of water outside the city of Nahor (v11, v13, v16, v20) at WELL
// on the locations12 desert (groundH is flattened there): a round stone well head with dark water, a long stone trough whose
// water level can rise and fall, a mud-brick city wall with an arched gate and flat-roofed houses behind it, palms, jars,
// rocks. Plus NEW 3D camels (makeCamel / setCamel: stand, walk, kneel, drink) with red saddle blankets and packs.
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {shadeHex} from './paint2';
import {box, lumpyRock, rockTex, leafTex, palm, groundH} from './locations12';

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const INK = '#2c1a17';

export const WELL = {x: 60, z: -1};                       // centre of the well yard
export const WH = {x: WELL.x - 2.2, z: WELL.z - 0.6};      // the well head (round stone ring)
export const TR = {x0: WELL.x - 1.0, x1: WELL.x + 3.0, z: WELL.z - 0.9};   // the trough
export const GATE = {x: WELL.x - 4.0, z: WELL.z - 9.0};    // city gate (Rebekah comes out of it)

function brickTex(base = '#c99a6a', seed = 3, rep: [number, number] = [6, 2]) {
  const S = 512; const [c, g] = cv(S, S); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.22); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * S, r() * S, 30 + r() * 60, 12 + r() * 30, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  g.strokeStyle = shadeHex(base, -0.38); g.lineWidth = 3;
  const bh = 32;
  for (let y = 0; y < S; y += bh) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke();
    const off = (y / bh) % 2 ? 0 : 40;
    for (let x = off; x < S; x += 80) { if (r() < 0.85) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + bh); g.stroke(); } }
  }
  // plaster patches + cracks
  for (let i = 0; i < 10; i++) { g.fillStyle = shadeHex(base, 0.16); g.globalAlpha = 0.8; g.beginPath(); g.ellipse(r() * S, r() * S, 30 + r() * 50, 20 + r() * 30, r(), 0, 7); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(60,30,20,0.55)'; g.lineWidth = 2;
  for (let k = 0; k < 8; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 40; y += r() * 30; g.lineTo(x, y); } g.stroke(); }
  return tex(c, rep);
}
function stoneTex(base = '#a89080', seed = 5, rep: [number, number] = [3, 1]) {
  const S = 256; const [c, g] = cv(S, S); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 42) for (let x = ((y / 42) % 2) * 30; x < S; x += 60) {
    g.fillStyle = shadeHex(base, (r() - 0.5) * 0.3); g.beginPath(); g.roundRect(x + 3, y + 3, 54, 36, 10); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  }
  return tex(c, rep);
}
function waterTex() {
  const [c, g] = cv(256, 256); g.fillStyle = '#2f8fb8'; g.fillRect(0, 0, 256, 256);
  const r = rnd(9);
  g.strokeStyle = 'rgba(220,245,255,0.8)'; g.lineWidth = 3;
  for (let k = 0; k < 14; k++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.ellipse(x, y, 14 + r() * 20, 5 + r() * 6, 0, 0, Math.PI * 1.3); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.7)'; for (let k = 0; k < 20; k++) { g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 3, 0, 7); g.fill(); }
  return tex(c, [2, 1]);
}

const gy = (x: number, z: number) => groundH(x, z);

export function buildNahor(G: THREE.Group) {
  const N = new THREE.Group(); G.add(N);
  const stoneM = lam({map: stoneTex('#b09a84', 5, [4, 1])});
  // ---- the well head: round stone ring with dark water + a lip ----
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.75, 24, 1, true), lam({map: stoneTex('#a8907a', 7, [5, 1]), side: THREE.DoubleSide}));
  ring.position.set(WH.x, gy(WH.x, WH.z) + 0.37, WH.z); ring.castShadow = ring.receiveShadow = true; N.add(ring);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.1, 8, 28), lam({color: '#c8b49a'})); lip.rotation.x = Math.PI / 2; lip.position.set(WH.x, ring.position.y + 0.38, WH.z); lip.castShadow = true; N.add(lip);
  const deep = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({color: '#0e2a36'})); deep.rotation.x = -Math.PI / 2; deep.position.set(WH.x, ring.position.y + 0.1, WH.z); deep.layers.set(NOINK); N.add(deep);
  const glint = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({color: '#3a8aa8', transparent: true, opacity: 0.6})); glint.rotation.x = -Math.PI / 2; glint.position.set(WH.x + 0.1, ring.position.y + 0.11, WH.z - 0.1); glint.layers.set(NOINK); N.add(glint);
  // wooden frame over the well: two posts + crossbeam + rope
  const woodM = lam({color: '#7a5030'});
  for (const dx of [-0.95, 0.95]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.0, 7), woodM); p.position.set(WH.x + dx, gy(WH.x, WH.z) + 1.0, WH.z - 0.2); p.castShadow = true; N.add(p); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 7), woodM); beam.rotation.z = Math.PI / 2; beam.position.set(WH.x, gy(WH.x, WH.z) + 1.95, WH.z - 0.2); beam.castShadow = true; N.add(beam);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 5), lam({color: '#d8c090'})); rope.position.set(WH.x, gy(WH.x, WH.z) + 1.35, WH.z - 0.2); N.add(rope);
  // ---- the trough: a long stone trough with water whose level is animated ----
  const tl = TR.x1 - TR.x0, tx = (TR.x0 + TR.x1) / 2, ty = gy(tx, TR.z);
  box(N, tl, 0.12, 0.75, stoneM, tx, ty + 0.06, TR.z);
  for (const dz of [-0.33, 0.33]) box(N, tl, 0.5, 0.1, stoneM, tx, ty + 0.25, TR.z + dz);
  for (const dx of [-tl / 2, tl / 2]) box(N, 0.1, 0.5, 0.75, stoneM, tx + dx, ty + 0.25, TR.z);
  const tw = new THREE.Mesh(new THREE.PlaneGeometry(tl - 0.12, 0.58), new THREE.MeshLambertMaterial({map: waterTex(), color: '#9fe0ff'}));
  tw.rotation.x = -Math.PI / 2; tw.position.set(tx, ty + 0.15, TR.z); tw.layers.set(NOINK); N.add(tw);
  // wet stones + water jars by the well + a stone seat
  const potM = lam({color: '#b8623a'}), potM2 = lam({color: '#c9804a'});
  for (const [x, z, s, m] of [[WH.x - 1.3, WH.z + 0.5, 0.26, potM], [WH.x - 1.6, WH.z - 0.3, 0.32, potM2], [WH.x - 1.05, WH.z - 0.9, 0.22, potM]] as [number, number, number, THREE.Material][]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), m); p.scale.y = 1.4; p.position.set(x, gy(x, z) + s * 1.3, z); p.castShadow = true; N.add(p);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.35, s * 0.45, s * 0.6, 12), m); nk.position.set(x, gy(x, z) + s * 2.6, z); N.add(nk);
  }
  const wet = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshBasicMaterial({color: '#8a5a3a', transparent: true, opacity: 0.35, depthWrite: false})); wet.rotation.x = -Math.PI / 2; wet.position.set(WH.x + 1.2, gy(WH.x, WH.z) + 0.03, WH.z + 0.2); wet.scale.set(1.6, 0.7, 1); wet.layers.set(NOINK); N.add(wet);
  const rockM = lam({map: rockTex(23, '#b08a70')});
  for (const [x, z, s, sd] of [[WELL.x + 6.5, WELL.z + 1.5, 0.5, 3], [WELL.x - 7.5, WELL.z + 2.2, 0.7, 5], [WELL.x + 8.5, WELL.z - 3.5, 0.9, 7], [WELL.x - 9, WELL.z - 4, 1.1, 9], [WELL.x + 4.8, WELL.z - 5.5, 0.4, 11]]) {
    const r = lumpyRock(rockM, s, sd * 17); r.position.set(x, gy(x, z) + s * 0.2, z); N.add(r);
  }
  // ---- the city of Nahor: mud-brick wall with an arched gate, houses behind ----
  const wallM = lam({map: brickTex('#dcc0a0', 3, [10, 1.4])});
  const WZ = GATE.z, WHt = 4.2;
  const gw = 2.4, gh = 3.0;
  const leftW = GATE.x - gw / 2 - (WELL.x - 22), rightW = WELL.x + 22 - (GATE.x + gw / 2);
  box(N, leftW, WHt, 1.0, wallM, WELL.x - 22 + leftW / 2, WHt / 2, WZ);
  box(N, rightW, WHt, 1.0, wallM, GATE.x + gw / 2 + rightW / 2, WHt / 2, WZ);
  box(N, gw, WHt - gh, 1.0, wallM, GATE.x, gh + (WHt - gh) / 2, WZ);
  // crenellations
  for (let x = WELL.x - 21.5; x < WELL.x + 22; x += 1.3) box(N, 0.7, 0.55, 1.0, wallM, x, WHt + 0.27, WZ);
  // gate towers
  for (const dx of [-gw / 2 - 1.0, gw / 2 + 1.0]) { box(N, 1.8, WHt + 1.6, 1.6, wallM, GATE.x + dx, (WHt + 1.6) / 2, WZ + 0.2); for (const cx of [-0.55, 0.55]) box(N, 0.55, 0.5, 1.6, wallM, GATE.x + dx + cx, WHt + 1.85, WZ + 0.2); }
  // dark gateway + wooden door leaves swung open + a lintel beam
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({color: '#3a2418'})); dark.position.set(GATE.x, gh / 2, WZ - 0.45); dark.layers.set(NOINK); N.add(dark);
  const doorM = lam({color: '#6a4426'});
  for (const sd of [-1, 1]) { const d = box(N, 0.12, gh - 0.1, gw / 2, doorM, GATE.x + sd * (gw / 2 - 0.05), gh / 2, WZ + 0.5 + gw / 4); d.castShadow = true; }
  box(N, gw + 0.6, 0.3, 1.2, lam({color: '#5a3a22'}), GATE.x, gh + 0.15, WZ);
  // houses behind the wall (flat roofs, small dark windows)
  const houseCols = ['#e0c08a', '#d4a874', '#e8cc98', '#c9966a', '#dcb684'];
  const hr = rnd(71);
  for (let k = 0; k < 13; k++) {
    const x = WELL.x - 20 + k * 3.2 + hr() * 1.2, z = WZ - 3.2 - hr() * 5, w = 2.4 + hr() * 1.6, h = 4.8 + hr() * 3.2, d = 2.6 + hr() * 1.5;
    const m = lam({map: brickTex(houseCols[k % 5], 10 + k, [2, 1.5])});
    box(N, w, h, d, m, x, h / 2 - 0.3, z);
    box(N, w + 0.25, 0.22, d + 0.25, lam({color: '#8a6040'}), x, h - 0.2, z);
    for (const wx of [-w * 0.22, w * 0.22]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), new THREE.MeshBasicMaterial({color: '#3a2418'})); win.position.set(x + wx, h - 1.3, z + d / 2 + 0.01); win.layers.set(NOINK); N.add(win); }
  }
  // palms + green around the water
  const lf = leafTex('#3f8a3a', '#2a5a26');
  for (const [x, z, h, l] of [[WELL.x + 5.6, WELL.z - 3.2, 6.0, -0.1], [WELL.x - 6.4, WELL.z - 4.0, 6.6, 0.12], [WELL.x + 7.6, WELL.z - 6.5, 5.2, -0.06], [WELL.x - 10, WELL.z - 6.0, 5.6, 0.08]] as [number, number, number, number][]) {
    const before = N.children.length; palm(N, x, z, h, l, lf); for (let i = before; i < N.children.length; i++) N.children[i].position.y += gy(x, z);
  }
  const grassM = lam({color: '#6f9a3a'}), grassM2 = lam({color: '#8aa848'});
  const gr = rnd(33);
  for (let k = 0; k < 26; k++) {
    const a = gr() * Math.PI * 2, rr = 2.6 + gr() * 6;
    const x = WELL.x + Math.cos(a) * rr * 1.3, z = WELL.z - 2.5 + Math.sin(a) * rr * 0.5;
    if (z > WELL.z - 0.2 && Math.abs(x - WELL.x) < 7) continue;            // keep the front of the yard clear for the cast
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + gr() * 0.25, 1), k % 2 ? grassM : grassM2); b.scale.y = 0.55; b.position.set(x, gy(x, z) + 0.1, z); b.castShadow = true; N.add(b);
  }
  N.userData = {water: tw, ty};
  return N;
}

// ---------------- camels (3D) ----------------
// local +x = the way the head points. Height to the hump ~2.2 m.
export type Camel = THREE.Group & {userData: {body: THREE.Group; neck: THREE.Group; legs: THREE.Group[]; fold: THREE.Group; ph: number; rider?: boolean}};
export function makeCamel(seed: number, blanket = '#c2453f'): Camel {
  const r = rnd(seed);
  const C = new THREE.Group() as Camel;
  const hide = lam({color: r() < 0.5 ? '#c9935a' : '#b8844e'}), hideD = lam({color: '#8a5a32'}), dark = lam({color: '#3a2418'});
  const body = new THREE.Group(); C.add(body);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12), hide); torso.scale.set(1.5, 0.74, 0.62); torso.position.set(0, 1.45, 0); torso.castShadow = true; body.add(torso);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), hide); hump.scale.set(1.15, 0.95, 0.9); hump.position.set(-0.08, 1.8, 0); hump.castShadow = true; body.add(hump);
  // saddle blanket over the hump + tassels + two packs
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.43, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), lam({color: blanket, side: THREE.DoubleSide})); bl.scale.set(1.2, 1.0, 0.98); bl.position.set(-0.08, 1.8, 0); body.add(bl);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.035, 6, 20), lam({color: '#f2b92b'})); band.rotation.x = Math.PI / 2; band.scale.set(1.2, 0.98, 1); band.position.set(-0.08, 1.95, 0); body.add(band);
  for (const sd of [-1, 1]) {
    const pk = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lam({color: r() < 0.5 ? '#d8c09a' : '#c9a678'})); pk.scale.set(1.1, 1.2, 0.7); pk.position.set(-0.15, 1.42, sd * 0.42); pk.castShadow = true; body.add(pk);
    for (let k = 0; k < 4; k++) { const ts = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), lam({color: '#f2b92b'})); ts.position.set(-0.5 + k * 0.28, 1.62, sd * 0.4); body.add(ts); }
  }
  // tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.5, 6), hideD); tail.position.set(-0.85, 1.3, 0); tail.rotation.z = -0.25; body.add(tail);
  // neck: pivot at the chest; a curved neck (2 segments) + head
  const neck = new THREE.Group(); neck.position.set(0.68, 1.5, 0); body.add(neck);
  const n1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.75, 10), hide); n1.position.set(0.28, 0.12, 0); n1.rotation.z = -1.2; n1.castShadow = true; neck.add(n1);
  const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.72, 10), hide); n2.position.set(0.66, 0.48, 0); n2.rotation.z = -0.25; n2.castShadow = true; neck.add(n2);
  const head = new THREE.Group(); head.position.set(0.78, 0.86, 0); neck.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), hide); hd.scale.set(1.15, 0.95, 0.9); head.add(hd);
  const muz = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), hide); muz.scale.set(1.6, 0.8, 0.8); muz.position.set(0.24, -0.06, 0); head.add(muz);
  const lipM = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), hideD); lipM.scale.set(1.3, 0.55, 0.9); lipM.position.set(0.4, -0.12, 0); head.add(lipM);
  for (const z of [-0.12, 0.12]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), hideD); ear.scale.set(0.7, 1.4, 0.6); ear.position.set(-0.08, 0.16, z); head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff'})); eye.position.set(0.06, 0.05, z * 1.15); eye.layers.set(NOINK); head.add(eye);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({color: '#1a0e0a'})); pu.position.set(0.085, 0.05, z * 1.4); pu.layers.set(NOINK); head.add(pu);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), hideD); lid.position.set(0.06, 0.06, z * 1.15); head.add(lid);
  }
  // bridle: red strap + rope
  const br = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 16), lam({color: blanket})); br.rotation.y = Math.PI / 2; br.position.set(0.2, -0.02, 0); head.add(br);
  // legs: pivots at the hips, thin upper + knee + lower + pad foot
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[0.5, 0.2], [0.5, -0.2], [-0.5, 0.2], [-0.5, -0.2]]) {
    const L = new THREE.Group(); L.position.set(x, 1.2, z); body.add(L);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.6, 7), hide); up.position.y = -0.3; up.castShadow = true; L.add(up);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), hideD); kn.position.y = -0.62; L.add(kn);
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.55, 7), hide); lo.position.y = -0.9; lo.castShadow = true; L.add(lo);
    const ft = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hideD); ft.scale.set(1.3, 0.45, 1.1); ft.position.set(0.03, -1.18, 0); L.add(ft);
    legs.push(L);
  }
  // folded legs, shown when kneeling
  const fold = new THREE.Group(); body.add(fold);
  for (const [x, z] of [[0.45, 0.28], [0.45, -0.28], [-0.45, 0.28], [-0.45, -0.28]]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8), hide); f.rotation.z = Math.PI / 2; f.position.set(x, 0.95, z); f.castShadow = true; fold.add(f); }
  fold.visible = false;
  C.userData = {body, neck, legs, fold, ph: r() * 6};
  return C;
}
// kneel 0..1 (body down), drink 0..1 (head down into the trough), walk: phase in radians or null, t: time for idle motion
export function setCamel(c: Camel, o: {kneel?: number; drink?: number; walk?: number | null; t: number; look?: number}) {
  const {body, neck, legs, fold, ph} = c.userData;
  const kn = o.kneel ?? 0, dr = o.drink ?? 0;
  body.position.y = -0.82 * kn;
  legs.forEach((L) => { L.visible = kn < 0.6; L.scale.y = 1 - kn * 0.8; });
  fold.visible = kn >= 0.6;
  const w = o.walk;
  legs.forEach((L, i) => { L.rotation.z = w == null ? 0 : Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.42; });
  if (w != null) body.position.y += Math.abs(Math.sin(w)) * 0.04;
  const idle = Math.sin(o.t * 0.8 + ph) * 0.06;
  neck.rotation.z = -dr * 1.15 + idle + (o.look ?? 0) * 0.3 + (dr > 0 ? Math.sin(o.t * 3 + ph) * 0.05 * dr : 0);
  neck.rotation.y = (o.look ?? 0) * 0.25;
}
