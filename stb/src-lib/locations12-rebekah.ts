// Moses and the burning bush (Exodus 3): the backside of the desert under Horeb, the mountain of God.
// Rippled orange-tan sand with pebbles and cracks, lumpy rocks with strata, dry scrub + an acacia, layered red ridges and
// the big mountain behind, a 3D flock of sheep, THE BUSH (a thorny green shrub; its flame is a 2D card drawn per frame in
// Bush.tsx), Moses' sandals (shown once he takes them off). Far behind the camera (z ~ +300): an Egypt vignette for the
// "his people suffering in Egypt" beat: brick kiln yard, brick stacks, pyramids, palms.
// Standalone (helpers adapted from locations10.ts).
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {shadeHex} from './paint2';

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const INK = '#2c1a17';

export const box = (G: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); b.castShadow = b.receiveShadow = true; G.add(b); return b;
};

export function sandTex(base = '#d9a066', seed = 1, rep: [number, number] = [10, 10]) {
  const S = 512; const [c, g] = cv(S, S); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.2); g.globalAlpha = 0.45; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 50, 8 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  g.strokeStyle = shadeHex(base, -0.34); g.lineWidth = 2.5; g.globalAlpha = 0.55;
  for (let y = 10; y < S; y += 26 + r() * 12) { g.beginPath(); const x0 = r() * S * 0.4; g.moveTo(x0, y); for (let x = x0; x < x0 + 120 + r() * 200; x += 12) g.lineTo(x, y + Math.sin(x * 0.05) * 4); g.stroke(); }
  // dry cracks
  g.strokeStyle = 'rgba(60,30,20,0.45)'; g.lineWidth = 2;
  for (let k = 0; k < 10; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? shadeHex(base, -0.28) : shadeHex(base, 0.2); g.globalAlpha = 0.5; g.fillRect(r() * S, r() * S, 2, 2); }
  g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, s = 4 + r() * 8; g.fillStyle = r() < 0.5 ? '#8a6a5a' : '#c09a7a'; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); }
  // tiny dry grass tufts
  g.strokeStyle = '#7a7a3a'; g.lineWidth = 2;
  for (let i = 0; i < 24; i++) { const x = r() * S, y = r() * S; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * 3, y - 8 - r() * 6); g.stroke(); } }
  return tex(c, rep);
}
export function rockTex(seed = 7, base = '#a8705a') {
  const [c, g] = cv(256, 256); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  // strata bands
  for (let y = 0; y < 256; y += 18 + r() * 14) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.3); g.fillRect(0, y, 256, 8 + r() * 10); g.strokeStyle = 'rgba(50,25,20,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.07 + y) * 3); g.stroke(); }
  g.strokeStyle = 'rgba(40,20,15,0.6)'; g.lineWidth = 2.5;
  for (let k = 0; k < 8; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 40; y += r() * 30; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = '#7a8a3a'; g.globalAlpha = 0.6; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(r() * 256, r() * 50, 3 + r() * 7, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  return tex(c);
}
export function lumpyRock(m: THREE.Material, s: number, seed: number) {
  const geo = new THREE.IcosahedronGeometry(1, 3); const p = geo.attributes.position; const r = rnd(seed);
  const off = [r() * 10, r() * 10, r() * 10];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = 1 + 0.16 * Math.sin(v.x * 3 + off[0]) * Math.cos(v.y * 2.5 + off[1]) + 0.1 * Math.sin(v.z * 4 + off[2]);
    v.multiplyScalar(n); if (v.y < -0.2) v.y = -0.2 + (v.y + 0.2) * 0.3;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m); mesh.scale.set(s * (1 + r() * 0.5), s * (0.6 + r() * 0.4), s); mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function leafTex(col = '#3f9a3a', vein = '#2a6a26') {
  const [c, g] = cv(256, 128);
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(128, -10, 256, 64); g.quadraticCurveTo(128, 138, 0, 64); g.fill();
  g.strokeStyle = vein; g.lineWidth = 6; g.beginPath(); g.moveTo(4, 64); g.lineTo(250, 64); g.stroke();
  for (let x = 30; x < 240; x += 24) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 18, 30); g.moveTo(x, 64); g.lineTo(x + 18, 98); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(128, -10, 256, 64); g.quadraticCurveTo(128, 138, 0, 64); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// leafy blob texture for the bush (dense inked leaves on green)
export function bushTex(seed = 3, base = '#3f8a34') {
  const [c, g] = cv(256, 256); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = r() * 256, y = r() * 256, a = r() * 6.3, l = 10 + r() * 8;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = r() < 0.5 ? shadeHex(base, 0.22) : shadeHex(base, -0.18);
    g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,40,20,0.7)'; g.lineWidth = 1.6; g.stroke();
    g.restore();
  }
  return tex(c, [2, 2]);
}
export function palm(G: THREE.Group, x: number, z: number, h: number, lean: number, leaf: THREE.Texture) {
  const P = new THREE.Group(); P.position.set(x, 0, z); P.rotation.z = lean; G.add(P);
  for (let k = 0; k < 7; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - k * 0.012, 0.26 - k * 0.012, h / 7, 8), lam({color: k % 2 ? '#8a5a32' : '#9a6a3a'})); seg.position.y = h / 14 + (k * h) / 7; seg.castShadow = true; P.add(seg); }
  for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshLambertMaterial({map: leaf, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); l.geometry.translate(1.6, 0, 0); l.position.y = h; l.rotation.set(0, (k / 8) * Math.PI * 2, -0.5); l.castShadow = true; l.layers.set(NOINK); P.add(l); }
}

// ---------------- sheep (3D) ----------------
export type Sheep = THREE.Group & {userData: {head: THREE.Object3D; ph: number}};
export function makeSheep(seed: number, s = 1): Sheep {
  const r = rnd(seed);
  const S = new THREE.Group() as Sheep;
  const wool = lam({color: r() < 0.25 ? '#e8dcc6' : '#f6f0e4'}), dark = lam({color: '#3a2a24'});
  const body = new THREE.Group(); S.add(body);
  // fluffy body: a cluster of lumpy wool balls
  for (let k = 0; k < 7; k++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + r() * 0.06, 1), wool);
    b.position.set((k - 3) * 0.085, 0.55 + (k % 2) * 0.06 + r() * 0.03, (r() - 0.5) * 0.12); b.castShadow = true; body.add(b);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), wool); core.scale.set(1.45, 0.9, 0.95); core.position.y = 0.52; core.castShadow = true; body.add(core);
  for (const [x, z] of [[-0.22, 0.1], [-0.22, -0.1], [0.22, 0.1], [0.22, -0.1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.42, 6), dark); l.position.set(x, 0.21, z); l.castShadow = true; body.add(l); }
  const head = new THREE.Group(); head.position.set(0.42, 0.66, 0); S.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), dark); hd.scale.set(1.35, 0.95, 0.85); head.add(hd);
  const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 1), wool); tuft.position.set(-0.04, 0.1, 0); head.add(tuft);
  for (const z of [-0.11, 0.11]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dark); e.scale.set(1.6, 0.6, 0.8); e.position.set(-0.03, 0.03, z * 1.2); head.add(e); }
  const eyeM = new THREE.MeshBasicMaterial({color: '#ffffff'});
  for (const z of [-0.06, 0.06]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeM); e.position.set(0.1, 0.03, z); e.layers.set(NOINK); head.add(e); }
  S.scale.setScalar(s);
  S.userData = {head, ph: r() * 6};
  return S;
}

export const BUSH = {x: 0, z: -2};          // the burning bush
export const MOSES0 = {x: -5.2, z: 2.6};      // where Moses stands with the flock at the start
export const NEAR = {x: -1.7, z: 0.2};        // where he stops in front of the bush (holy ground)
export const EGYPT = {x: 0, z: 320};          // vignette origin (behind every desert camera)
export const SHEEP_SPOTS: [number, number, number][] = [[-6.6, 1.4, 0.3], [-7.8, 0.0, 2.6], [-7.4, 3.6, -0.4], [-6.8, 6.6, 2.9], [-8.2, 5.6, 0.8], [-8.6, 2.0, 0.1], [-2.6, 4.6, 3.3], [-5.0, 0.6, -0.2], [-9.4, 4.8, 0.5]];

export function groundH(x: number, z: number) {
  let h = Math.sin(x * 0.18) * 0.25 + Math.cos(z * 0.21 + x * 0.05) * 0.2;
  const d = Math.hypot(x - BUSH.x, z - BUSH.z); h *= Math.min(1, d / 8);           // flat around the bush
  h *= Math.min(1, Math.max(0, Math.hypot(x - 60, z + 1) - 7) / 8);                 // ep 37: flat yard around the well of Nahor (60, -1)
  if (z < -14) h += (-14 - z) * 0.18;                                               // rising toward the mountain
  return h;
}
export function buildDesert() {
  const G = new THREE.Group();
  const sandM = lam({map: sandTex('#dca46a', 4, [14, 14])});
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 140, 80, 70), sandM);
  ground.rotation.x = -Math.PI / 2;
  const gp = ground.geometry.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), yy = gp.getY(i); const z = -yy;
    gp.setZ(i, groundH(x, z));
  }
  ground.geometry.computeVertexNormals();
  ground.receiveShadow = true; G.add(ground);

  // ---- the bush: thorny green shrub on gnarled branches ----
  const bush = new THREE.Group(); bush.position.set(BUSH.x, 0, BUSH.z); bush.scale.setScalar(0.82); G.add(bush);
  const branchM = lam({color: '#6a4426'});
  const br = rnd(91);
  for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.0 + br() * 0.4, 6), branchM); const a = (k / 7) * Math.PI * 2; b.position.set(Math.cos(a) * 0.15, 0.45, Math.sin(a) * 0.15); b.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); b.castShadow = true; bush.add(b); }
  const bm1 = lam({map: bushTex(3, '#2e6a30')}), bm2 = lam({map: bushTex(8, '#3a7634')});
  const blobs: [number, number, number, number][] = [[0, 1.0, 0, 0.55], [-0.45, 0.8, 0.1, 0.42], [0.45, 0.85, -0.05, 0.45], [0.1, 1.38, 0.05, 0.4], [-0.25, 1.25, -0.2, 0.36], [0.3, 1.2, 0.25, 0.34], [-0.1, 0.62, 0.3, 0.38], [0.2, 0.6, -0.3, 0.36], [-0.55, 1.1, -0.15, 0.3], [0.6, 1.05, 0.15, 0.3]];
  blobs.forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), i % 2 ? bm1 : bm2); m.position.set(x, y, z); m.scale.y = 0.85; m.castShadow = true; m.receiveShadow = true; bush.add(m); });
  // a few stones around its foot
  const stM = lam({map: rockTex(41, '#9a6a52')});
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.4; const s = lumpyRock(stM, 0.14 + (k % 3) * 0.05, 300 + k); s.position.set(BUSH.x + Math.cos(a) * 0.85, 0.05, BUSH.z + Math.sin(a) * 0.7); G.add(s); }

  // ---- rocks ----
  const rockM = lam({map: rockTex(7, '#b0705a')}), rockM2 = lam({map: rockTex(19, '#a08070')});
  const rocks: [number, number, number, number][] = [[4.2, -3.6, 1.3, 1], [6.5, -1.2, 0.8, 2], [-3.4, -4.6, 1.6, 3], [5.6, 2.8, 0.6, 4], [9.5, -6.5, 2.6, 5], [-9.5, -6.0, 2.8, 6], [-12, 0.5, 1.6, 7], [12.5, 1.5, 1.8, 8], [2.6, 3.6, 0.45, 9], [-1.2, -6.4, 0.9, 10], [14, -12, 4, 11], [-15, -11, 4.5, 12]];
  rocks.forEach(([x, z, s, sd], i) => { const r = lumpyRock(i % 2 ? rockM : rockM2, s, sd * 13); r.position.set(x, s * 0.25, z); r.rotation.y = sd; G.add(r); });

  // ---- dry scrub + an acacia ----
  const scrubM = lam({color: '#7a8a3a'}), scrubM2 = lam({color: '#9a8a4a'});
  const sr = rnd(55);
  for (let k = 0; k < 30; k++) {
    const x = (sr() - 0.5) * 50, z = -2 - sr() * 22; if (Math.hypot(x - BUSH.x, z - BUSH.z) < 3) continue;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25 + sr() * 0.35, 1), k % 2 ? scrubM : scrubM2); b.scale.y = 0.55; b.position.set(x, 0.18, z); b.castShadow = true; G.add(b);
  }
  for (let k = 0; k < 14; k++) { const x = (sr() - 0.5) * 30, z = 3 + sr() * 10; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + sr() * 0.25, 1), k % 2 ? scrubM : scrubM2); b.scale.y = 0.55; b.position.set(x, 0.12, z); b.castShadow = true; G.add(b); }
  const acacia = (x: number, z: number, h: number) => {
    const tM = lam({color: '#6a4426'});
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, h, 7), tM); tr.position.set(x, h / 2, z); tr.rotation.z = 0.12; tr.castShadow = true; G.add(tr);
    for (const [dx, dz] of [[-0.8, 0], [0.9, 0.3], [0, -0.7]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.3, 6), tM); b.position.set(x + dx * 0.5, h - 0.2, z + dz * 0.5); b.rotation.set(dz * 0.8, 0, -dx * 0.8); G.add(b); }
    const cM = lam({map: bushTex(12, '#5f8a3a')});
    const crown = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 10), cM); crown.scale.set(1, 0.22, 0.8); crown.position.set(x + 0.2, h + 0.2, z); crown.castShadow = true; G.add(crown);
  };
  acacia(8.5, -4.0, 3.2); acacia(-11, -3.5, 2.8);

  // ---- ridges + the mountain of God ----
  const ridge = (z: number, col: string, amp: number, seed: number, y0: number) => {
    const shape = new THREE.Shape(); const r = rnd(seed); const Wd = 400;
    shape.moveTo(-Wd / 2, -5); for (let x = -Wd / 2; x <= Wd / 2; x += 8) shape.lineTo(x, y0 + Math.abs(Math.sin(x * 0.02 + seed)) * amp + r() * amp * 0.25); shape.lineTo(Wd / 2, -5); shape.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshLambertMaterial({color: col, fog: true})); m.position.set(0, 0, z); m.layers.set(NOINK); G.add(m);
  };
  ridge(-140, '#c98a6a', 30, 3, 6); ridge(-110, '#b8664a', 20, 7, 4); ridge(-80, '#a85a3e', 12, 11, 2);
  // Horeb: a big lumpy rock mountain with strata, centred behind the bush
  const mtM = lam({map: rockTex(77, '#a0583e')});
  (mtM.map as THREE.Texture).repeat.set(6, 4);
  const mt = lumpyRock(mtM, 26, 5); mt.scale.set(34, 30, 22); mt.position.set(6, -2, -60); mt.castShadow = false; G.add(mt);
  const mt2 = lumpyRock(mtM, 18, 9); mt2.scale.set(24, 18, 16); mt2.position.set(-30, -2, -52); mt2.castShadow = false; G.add(mt2);
  const mt3 = lumpyRock(rockM, 14, 15); mt3.scale.set(20, 12, 14); mt3.position.set(36, -2, -46); mt3.castShadow = false; G.add(mt3);

  // ---- sandals (put off thy shoes): hidden until shown ----
  const sandals = new THREE.Group(); G.add(sandals);
  const solM = lam({color: '#8a5a32'}), strapM = lam({color: '#5a3418'});
  for (const dx of [-0.14, 0.14]) {
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), solM); sole.scale.set(1.15, 1, 2.4); sole.position.set(dx, 0.02, 0); sole.rotation.y = dx * 1.5; sole.castShadow = true; sandals.add(sole);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 12, Math.PI), strapM); strap.position.set(dx, 0.04, 0.05); strap.rotation.y = dx * 1.5; strap.scale.set(1.3, 1.1, 1); sandals.add(strap);
  }
  sandals.position.set(NEAR.x + 0.45, Math.max(0, groundH(NEAR.x + 0.45, NEAR.z + 0.5)) + 0.01, NEAR.z + 0.5); sandals.rotation.y = 0.5; sandals.visible = false;

  // ---- flock ----
  const sheep: Sheep[] = [];
  SHEEP_SPOTS.forEach(([x, z, ry], i) => { const s = makeSheep(31 + i * 7, 0.95 + (i % 3) * 0.08); s.position.set(x, 0, z); s.rotation.y = ry; G.add(s); sheep.push(s); });

  // ---- Egypt vignette (far behind the camera): brick yard under a hot sun ----
  const E = new THREE.Group(); E.position.set(EGYPT.x, 0, EGYPT.z); G.add(E);
  const eSand = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), lam({map: sandTex('#e0b070', 9, [12, 8])})); eSand.rotation.x = -Math.PI / 2; eSand.position.y = 0.01; eSand.receiveShadow = true; E.add(eSand);
  const brickM = lam({color: '#b5683a'}), brickD = lam({color: '#9a5230'});
  // brick stacks
  for (const [x, z, n] of [[-3.5, -2, 5], [3.8, -1.5, 4], [-6.5, 1.5, 3], [6.5, 1.0, 3], [0.5, -5, 6]] as [number, number, number][]) {
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) box(E, 0.5, 0.2, 0.28, (k + j) % 2 ? brickM : brickD, x + (j - 1) * 0.55 + (k % 2) * 0.2, 0.1 + k * 0.21, z, 0);
  }
  // drying rows on the ground
  for (let i = 0; i < 24; i++) box(E, 0.45, 0.12, 0.25, brickM, -6 + (i % 12) * 1.0, 0.06, 3.5 + Math.floor(i / 12) * 0.8);
  // pyramids
  const pyrM = lam({color: '#e3c07a'}), pyrM2 = lam({color: '#d4a85e'});
  for (const [x, z, s, m] of [[-18, -40, 16, pyrM], [8, -55, 22, pyrM2], [30, -38, 12, pyrM]] as [number, number, number, THREE.Material][]) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(s, s * 1.1, 4), m); p.position.set(x, s * 0.55, z); p.rotation.y = Math.PI / 4; p.castShadow = true; E.add(p);
  }
  const eleaf = leafTex('#3f8a3a', '#2a5a26');
  palm(E, -9, -6, 6.2, 0.12, eleaf); palm(E, 10, -7, 6.8, -0.12, eleaf); palm(E, 14, -12, 5.6, 0.1, eleaf);

  G.userData = {bush, sandals, sheep, E};
  return G;
}
