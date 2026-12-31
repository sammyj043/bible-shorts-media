// The widow's oil (2 Kings 4:1-7): a sunny village street (the widow's two-storey house at x 0, neighbours with doors,
// the prophet's house in the back row, palms, pots) + the widow's room inside (window, shelves, a few lamps) that
// fills up with borrowed vessels (jars / pots / bowls / pitchers), each with an oil surface that rises to the brim.
// Textures adapted from locations8.ts (Eutychus), standalone.
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {planks, shadeHex, crate} from './paint2';

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const INK = '#2c1a17';

export const box = (G: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; G.add(b); return b;
};

function flagstones(seed = 3, rep: [number, number] = [4, 10]) {
  const [c, g] = cv(512, 512); const r = rnd(seed);
  g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = -(y / 64 % 2) * 48; x < 512; x += 96) {
    g.fillStyle = shadeHex('#e6c896', (r() - 0.5) * 0.2); g.beginPath(); g.roundRect(x + 4, y + 4, 88, 56, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x + 8, y + 8, 80, 8);
    if (r() < 0.3) { g.strokeStyle = 'rgba(80,50,30,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 20 + r() * 40, y + 10); g.lineTo(x + 30 + r() * 40, y + 50); g.stroke(); }
  }
  return tex(c, rep);
}
function sand(base = '#e2c08a', seed = 1, rep: [number, number] = [8, 8]) {
  const S = 512; const [c, g] = cv(S, S); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 120; i++) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.16); g.globalAlpha = 0.45; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 50, 8 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? shadeHex(base, -0.25) : shadeHex(base, 0.18); g.globalAlpha = 0.5; g.fillRect(r() * S, r() * S, 2, 2); }
  g.globalAlpha = 1;
  return tex(c, rep);
}
function mudbrick(base: string, seed: number, opts: {door?: boolean; windows?: number; trim?: string; doorCol?: string} = {}) {
  const [c, g] = cv(512, 768); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 768);
  g.globalAlpha = 0.35;
  for (let y = 0; y < 768; y += 34) for (let x = -(y / 34 % 2) * 40; x < 512; x += 80) { if (r() < 0.35) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.3); g.fillRect(x + 3, y + 3, 74, 28); } }
  g.globalAlpha = 1;
  for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(80,50,30,0.45)'; g.lineWidth = 3; const x = r() * 480, y = 300 + r() * 400; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 30); g.lineTo(x + 6, y + 60); g.stroke(); }
  if (opts.trim) { g.fillStyle = opts.trim; g.fillRect(0, 0, 512, 40); g.fillStyle = shadeHex(opts.trim, -0.3); g.fillRect(0, 40, 512, 8); }
  const nw = opts.windows ?? 2;
  for (let k = 0; k < nw; k++) {
    const x = nw === 1 ? 256 : 110 + k * 292, y = 170;
    g.fillStyle = '#2c1a17'; g.beginPath(); g.roundRect(x - 34, y, 68, 96, [34, 34, 4, 4]); g.fill();
    g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#4a2c1c'; g.fillRect(x - 40, y + 96, 80, 12);
  }
  if (opts.door) {
    g.fillStyle = opts.doorCol ?? '#5a3418'; g.beginPath(); g.roundRect(196, 470, 120, 298, [60, 60, 0, 0]); g.fill();
    g.strokeStyle = '#2c1a17'; g.lineWidth = 8; g.stroke();
    g.strokeStyle = shadeHex(opts.doorCol ?? '#5a3418', -0.3); g.lineWidth = 4; for (const x of [226, 256, 286]) { g.beginPath(); g.moveTo(x, 490); g.lineTo(x, 768); g.stroke(); }
    g.fillStyle = '#e8b84a'; g.beginPath(); g.arc(290, 640, 7, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(44,26,23,0.9)'; g.lineWidth = 10; g.strokeRect(0, 0, 512, 768);
  return tex(c);
}
/** the widow's house: 6 x 6.4 m (2 floors), front face at z 0, door at x 0 (1.1 m wide, 2.0 m tall) */
export const HOUSE = {w: 6, h: 6.4, d: 6, doorW: 1.1, doorH: 2.0};
function houseFacade(seed = 5) {
  const W = 640, Hh = 683; const [c, g] = cv(W, Hh); const r = rnd(seed); const base = '#eccb98';
  const py = (m: number) => Hh - (m / HOUSE.h) * Hh; const px = (m: number) => W / 2 + (m / HOUSE.w) * W;
  g.fillStyle = base; g.fillRect(0, 0, W, Hh);
  g.globalAlpha = 0.35;
  for (let y = 0; y < Hh; y += 24) for (let x = -(y / 24 % 2) * 30; x < W; x += 60) { if (r() < 0.4) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.3); g.fillRect(x + 2, y + 2, 56, 20); } }
  g.globalAlpha = 1;
  for (const fy of [3.2, 6.4]) {
    g.fillStyle = '#2f6fb0'; g.fillRect(0, py(fy), W, 14); g.fillStyle = shadeHex('#2f6fb0', -0.3); g.fillRect(0, py(fy) + 14, W, 5);
    for (let x = 30; x < W; x += 70) { g.fillStyle = '#6b4226'; g.beginPath(); g.arc(x, py(fy) + 30, 9, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  }
  const dw = px(HOUSE.doorW / 2) - px(-HOUSE.doorW / 2), dh = (HOUSE.doorH / HOUSE.h) * Hh, dx = W / 2 - dw / 2, dy = Hh - dh;
  g.fillStyle = '#2f6fb0'; g.beginPath(); g.roundRect(dx - 14, dy - 14, dw + 28, dh + 14, [dw / 2 + 14, dw / 2 + 14, 0, 0]); g.fill();
  g.fillStyle = '#7a4a24'; g.beginPath(); g.roundRect(dx, dy, dw, dh, [dw / 2, dw / 2, 0, 0]); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  g.strokeStyle = '#4a2c14'; g.lineWidth = 4; for (const k of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(dx + dw * k, dy + 20); g.lineTo(dx + dw * k, Hh); g.stroke(); }
  for (const [mx, my] of [[-1.9, 1.0], [1.9, 1.0], [-1.6, 4.2], [1.6, 4.2]] as [number, number][]) {
    const x = px(mx), y = py(my + 1.05);
    g.fillStyle = INK; g.beginPath(); g.roundRect(x - 34, y, 68, 90, [34, 34, 4, 4]); g.fill();
    g.fillStyle = '#5a3418'; g.beginPath(); g.roundRect(x - 27, y + 7, 54, 80, [27, 27, 4, 4]); g.fill();
    g.fillStyle = '#8a5a32'; g.fillRect(x - 42, y + 90, 84, 12); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x - 42, y + 90, 84, 12);
    g.fillStyle = '#c2453f'; g.beginPath(); g.ellipse(x, y + 112, 30, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#3f9a3a'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(x + k * 12, y + 98, 8, 0, 7); g.fill(); }
  }
  g.strokeStyle = 'rgba(44,26,23,0.9)'; g.lineWidth = 10; g.strokeRect(0, 0, W, Hh);
  return tex(c);
}
function rug(a = '#b8262f', b = '#f2b92b', c2 = '#2f5ba0') {
  const [c, g] = cv(512, 768);
  g.fillStyle = a; g.fillRect(0, 0, 512, 768);
  g.fillStyle = b; g.fillRect(24, 24, 464, 720);
  g.fillStyle = c2; g.fillRect(44, 44, 424, 680);
  g.fillStyle = a; g.fillRect(70, 70, 372, 628);
  for (let k = 0; k < 5; k++) { const y = 140 + k * 120; g.fillStyle = k % 2 ? b : '#f3e3c3'; g.beginPath(); g.moveTo(256, y - 50); g.lineTo(330, y); g.lineTo(256, y + 50); g.lineTo(182, y); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); }
  return tex(c);
}
function skyDay() {
  const [c, g] = cv(256, 320); const r = rnd(5);
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#3f86e0'); gr.addColorStop(1, '#bfe2ff');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(255,255,255,0.9)'; const x = r() * 256, y = 40 + r() * 120; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + j * 18, y + Math.sin(j) * 6, 16 + r() * 8, 0, 7); g.fill(); } }
  g.fillStyle = '#7aa05a'; g.beginPath(); g.moveTo(0, 320); for (let x = 0; x <= 256; x += 32) g.lineTo(x, 262 - Math.sin(x * 0.05) * 16); g.lineTo(256, 320); g.fill();
  g.fillStyle = '#e8c595'; for (let k = 0; k < 5; k++) g.fillRect(20 + k * 48, 270 - (k % 2) * 10, 30, 30);
  return tex(c);
}
function leafTex(col = '#3f9a3a', vein = '#2a6a26') {
  const [c, g] = cv(256, 128);
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(128, -10, 256, 64); g.quadraticCurveTo(128, 138, 0, 64); g.fill();
  g.strokeStyle = vein; g.lineWidth = 6; g.beginPath(); g.moveTo(4, 64); g.lineTo(250, 64); g.stroke();
  for (let x = 30; x < 240; x += 24) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 18, 30); g.moveTo(x, 64); g.lineTo(x + 18, 98); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(128, -10, 256, 64); g.quadraticCurveTo(128, 138, 0, 64); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeLamp(glow: THREE.Texture, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), lam({color: '#b8623a'})); body.scale.set(1.3, 0.55, 1); g.add(body);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(3.4, 2.2, 0.7)})); flame.position.set(0.16, 0.14, 0); flame.layers.set(NOINK); g.add(flame);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffa94a, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.scale.set(1.3, 1.3, 1); halo.position.set(0.16, 0.16, 0); halo.layers.set(NOINK); g.add(halo);
  g.scale.setScalar(s);
  g.userData.flame = flame; g.userData.halo = halo;
  return g;
}
function palm(G: THREE.Group, x: number, z: number, h: number, lean: number, leaf: THREE.Texture) {
  const P = new THREE.Group(); P.position.set(x, 0, z); P.rotation.z = lean; G.add(P);
  for (let k = 0; k < 7; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - k * 0.012, 0.26 - k * 0.012, h / 7, 8), lam({color: k % 2 ? '#8a5a32' : '#9a6a3a'})); seg.position.y = h / 14 + (k * h) / 7; seg.castShadow = true; P.add(seg); }
  for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshLambertMaterial({map: leaf, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); l.geometry.translate(1.6, 0, 0); l.position.y = h; l.rotation.set(0, (k / 8) * Math.PI * 2, -0.45); l.castShadow = true; l.layers.set(NOINK); P.add(l); }
}

// ---------- vessels ----------
const PROFILES: Record<string, [number, number][]> = {
  // [radius, height] from the base up to the lip; the mouth radius is the last point
  jar: [[0.0, 0], [0.14, 0], [0.24, 0.12], [0.27, 0.32], [0.22, 0.5], [0.11, 0.6], [0.1, 0.68], [0.13, 0.71]],
  pot: [[0.0, 0], [0.14, 0], [0.22, 0.1], [0.23, 0.22], [0.16, 0.32], [0.14, 0.35], [0.17, 0.37]],
  bowl: [[0.0, 0], [0.12, 0], [0.24, 0.07], [0.31, 0.16], [0.33, 0.18]],
  pitcher: [[0.0, 0], [0.12, 0], [0.19, 0.1], [0.2, 0.28], [0.13, 0.42], [0.1, 0.5], [0.13, 0.55]],
};
const VCOL = ['#c0663a', '#b8823a', '#2f7f6a', '#a8562e', '#d9a46b', '#3f6fa8', '#c2453f', '#8a5a32'];
export type Vessel = THREE.Group & {userData: {oil: THREE.Mesh; top: number; mouth: number}};
export function makeVessel(kind: string, col: string, s = 1): Vessel {
  const g = new THREE.Group() as Vessel;
  const pts = PROFILES[kind].map(([r, h]) => new THREE.Vector2(r, h));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), lam({color: col, side: THREE.DoubleSide}));
  body.castShadow = body.receiveShadow = true; g.add(body);
  // painted band
  const top = pts[pts.length - 1].y, mouth = pts[pts.length - 1].x;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(pts[3].x + 0.006, pts[3].x + 0.006, 0.035, 20, 1, true), lam({color: shadeHex(col, -0.35)}));
  band.position.y = pts[3].y; g.add(band);
  // inside darkness + the oil surface (scaled radius/height as it fills)
  const dark = new THREE.Mesh(new THREE.CircleGeometry(mouth * 0.96, 18), new THREE.MeshBasicMaterial({color: '#1a0c06'}));
  dark.rotation.x = -Math.PI / 2; dark.position.y = top - 0.02; g.add(dark);
  const oil = new THREE.Mesh(new THREE.CircleGeometry(mouth * 0.95, 20), new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 1.45, 0.25)}));
  oil.rotation.x = -Math.PI / 2; oil.position.y = top - 0.012; oil.visible = false; oil.layers.set(NOINK); g.add(oil);
  g.scale.setScalar(s);
  g.userData = {oil, top, mouth};
  return g;
}
/** floor spots for the borrowed vessels, in fill order (front-centre first, then outward) */
export const VSPOTS: [number, number, string][] = [];
{
  const r = rnd(41); const kinds = ['jar', 'pot', 'jar', 'bowl', 'pitcher', 'jar', 'pot', 'jar'];
  let k = 0;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
    const x = -3.2 + col * 1.0 + (row % 2) * 0.45 + (r() - 0.5) * 0.18, z = -2.7 + row * 0.95 + (r() - 0.5) * 0.18;
    if (x > 0.7 && x < 2.6 && z > -0.6 && z < 1.8) continue; // keep the pouring spot + widow clear
    VSPOTS.push([x, z, kinds[k++ % kinds.length]]);
  }
  VSPOTS.sort((a, b) => Math.hypot(a[0] - 1.2, a[1] - 0.4) - Math.hypot(b[0] - 1.2, b[1] - 0.4));
}

export const LAMPS: THREE.Object3D[] = [];

// ---------- the village street (day) ----------
export const PROPHET = {x: -4.5, z: -9.85};       // the prophet's door (back row, facing +z)
export const DOORS: [number, number][] = [[-8.5, 0.55], [8.2, 0.05], [-13.5, 0.05], [13.5, 0.55]]; // neighbours' doors
export function buildStreet(glow: THREE.Texture) {
  const G = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), lam({map: flagstones(3, [10, 8])})); ground.rotation.x = -Math.PI / 2; ground.position.z = 2; ground.receiveShadow = true; G.add(ground);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({map: sand('#d9b47c', 4, [60, 60])})); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true; G.add(outer);
  const hillM = lam({color: '#8aa060'}), hillB = lam({color: '#a8b878'});
  for (const [x, z, s, m] of [[-120, -200, 60, hillM], [-30, -230, 50, hillB], [70, -220, 70, hillM], [160, -190, 55, hillB]] as [number, number, number, THREE.Material][]) { const h = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 12), m); h.scale.y = 0.35; h.position.set(x, 0, z); G.add(h); }
  const T = HOUSE, wallC = '#e6c38e';
  const side = lam({map: mudbrick(wallC, 61, {windows: 1})});
  box(G, T.w, T.h, T.d, [side, side, lam({color: '#c49a64'}), lam({color: wallC}), lam({map: houseFacade()}), side], 0, T.h / 2, -T.d / 2);
  const pm = lam({color: '#d8b07c'});
  box(G, T.w, 0.4, 0.2, pm, 0, T.h + 0.2, -0.1); box(G, T.w, 0.4, 0.2, pm, 0, T.h + 0.2, -T.d + 0.1);
  box(G, 0.2, 0.4, T.d, pm, -T.w / 2 + 0.1, T.h + 0.2, -T.d / 2); box(G, 0.2, 0.4, T.d, pm, T.w / 2 - 0.1, T.h + 0.2, -T.d / 2);
  // awning over the door + a bench
  box(G, 2.4, 0.08, 1.0, lam({color: '#c2453f'}), 0, 2.55, 0.5);
  for (const sx of [-1.1, 1.1]) box(G, 0.08, 2.55, 0.08, lam({color: '#6b4226'}), sx, 1.27, 0.95);
  const stM = lam({color: '#cfa875'});
  for (let i = 0; i < 9; i++) { const hh = (i + 1) * 0.355; box(G, 1.0, hh, 0.5, stM, -T.w / 2 - 0.5, hh / 2, -0.4 - i * 0.5 - 0.25); }
  const potM = lam({color: '#b8623a'}), potB = lam({color: '#2f7f6a'}), crateM = lam({map: crate()});
  for (const [x, z, m] of [[-4.2, -0.2, potM], [4.0, -0.3, potB], [6.6, 1.4, potB], [-11.2, 1.4, potM]] as [number, number, THREE.Material][]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), m); p.scale.set(1, 1.25, 1); p.position.set(x, 0.46, z); p.castShadow = true; G.add(p); }
  box(G, 0.9, 0.9, 0.9, crateM, 10.6, 0.45, 1.4, 0.3); box(G, 0.7, 0.7, 0.7, crateM, 10.7, 1.25, 1.4, -0.2);
  // neighbours: front rows (doors facing +z at the DOORS spots) + back row (prophet's house)
  const cols = ['#e3b77c', '#d9a46b', '#eccb95', '#cf9a5f', '#e8c08a'];
  const trims = ['#2f5ba0', '#c2453f', '#3f8f6a', '#f2b92b'];
  const doorC = ['#2f6fb0', '#c2453f', '#3f8f6a', '#7a4a24'];
  const nb = (x: number, z: number, w: number, h: number, d: number, k: number, door: boolean, ry = 0) => {
    const c = cols[k % cols.length];
    const fm = lam({map: mudbrick(c, 70 + k * 9, {door, windows: 2, trim: trims[k % trims.length], doorCol: doorC[k % doorC.length]})});
    const pl = lam({color: c});
    box(G, w, h, d, [pl, pl, lam({color: shadeHex(c, -0.08)}), pl, fm, pl], x, h / 2, z, ry);
  };
  nb(-8.5, -2.5, 5, 4.6, 6, 0, true); nb(-13.5, -3, 4.5, 3.4, 6, 1, true); nb(8.2, -3, 4.6, 5.4, 6, 2, true); nb(13.5, -2.5, 4.4, 4.0, 6, 3, true);
  nb(-4.5, -12, 5, 6.5, 4, 4, true); nb(1.5, -13, 5.5, 4.6, 4, 5, true); nb(7.5, -12, 4.5, 7, 4, 6, true);
  nb(-12, 16, 5, 3.8, 5, 7, true, Math.PI); nb(-5, 17, 5, 4.4, 5, 8, true, Math.PI); nb(3, 16.5, 5, 3.6, 5, 9, true, Math.PI); nb(11, 16, 5, 4.2, 5, 10, true, Math.PI);
  // the prophet's doorway gets a little vine + lamp so it reads as a place
  const lampP = makeLamp(glow, 1.0); lampP.position.set(PROPHET.x + 0.9, 2.4, PROPHET.z + 0.2); G.add(lampP); LAMPS.push(lampP);
  const leaf = leafTex('#3f9a3a', '#2a6a26');
  palm(G, -5.4, -0.8, 6.5, 0.1, leaf); palm(G, 4.8, -0.6, 7.2, -0.12, leaf); palm(G, -11, 8, 5.8, 0.18, leaf); palm(G, 12, 9, 6.4, -0.15, leaf); palm(G, -1.2, -8.6, 6.0, -0.08, leaf);
  return G;
}

// ---------- the widow's room: back wall z -3.5, window at x -2.6 (sill y 1.0), floor fills with vessels ----------
export const ROOM_WIN = {x: -2.6, sill: 1.0, w: 1.3, h: 1.6};
export const POUR = {x: 1.5, z: 0.4};       // the vessel being filled sits here
export const DOOR_IN = {x: 3.2, z: 3.2};    // the door (right wall, near the camera side)
export function buildRoom(glow: THREE.Texture) {
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), lam({map: planks('#9a6a3e', '#2a160b', 10, 41, [2, 2])})); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; G.add(fl);
  const rugM = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.2), lam({map: rug()})); rugM.rotation.x = -Math.PI / 2; rugM.position.set(1.2, 0.01, 0.8); rugM.rotation.z = Math.PI / 2; rugM.receiveShadow = true; G.add(rugM);
  const wallM = lam({map: mudbrick('#f0d2a6', 97, {windows: 0, trim: '#2f6fb0'}), side: THREE.DoubleSide});
  const W = ROOM_WIN, x0 = W.x - W.w / 2, x1 = W.x + W.w / 2, y0 = W.sill, y1 = W.sill + W.h;
  const wallPiece = (ax: number, bx: number, ay: number, by: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(bx - ax, by - ay), wallM); m.position.set((ax + bx) / 2, (ay + by) / 2, -3.5); m.receiveShadow = true; G.add(m); };
  wallPiece(-5, x0, 0, 5); wallPiece(x1, 5, 0, 5); wallPiece(x0, x1, 0, y0); wallPiece(x0, x1, y1, 5);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), wallM); w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 4.5, 2.5, 1); w.receiveShadow = true; G.add(w); }
  // the door on the right wall (closed slab, with a bar)
  const doorM = lam({map: planks('#2f6fb0', '#1a2a50', 4, 12, [1, 1])});
  const door = new THREE.Group(); door.position.set(4.42, 0, DOOR_IN.z); G.add(door); // hinge at the near edge
  box(door, 0.12, 2.2, 1.2, doorM, 0, 1.1, -0.6); box(door, 0.16, 0.12, 1.0, lam({color: '#6b4226'}), -0.08, 1.2, -0.6);
  const gapM = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({color: '#fff2c8'})); gapM.rotation.y = -Math.PI / 2; gapM.position.set(4.49, 1.1, DOOR_IN.z - 0.6); gapM.layers.set(NOINK); G.add(gapM);
  const cm = lam({map: planks('#6a4224', '#1d0e06', 8, 99, [2, 1]), side: THREE.DoubleSide});
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 9), cm); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.6, 1); G.add(ceil);
  const bm = lam({color: '#4a2a14'});
  for (const z of [-2.6, -1.0, 1.6, 3.2]) box(G, 9, 0.22, 0.22, bm, 0, 4.48, z);
  const frameM = lam({color: '#5a3418'});
  box(G, W.w + 0.3, 0.2, 0.6, frameM, W.x, y0 - 0.1, -3.35); box(G, W.w + 0.3, 0.16, 0.5, frameM, W.x, y1 + 0.08, -3.4);
  box(G, 0.16, W.h, 0.5, frameM, x0 - 0.08, (y0 + y1) / 2, -3.4); box(G, 0.16, W.h, 0.5, frameM, x1 + 0.08, (y0 + y1) / 2, -3.4);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({map: skyDay(), color: new THREE.Color(1.3, 1.3, 1.3)})); sky.position.set(W.x, (y0 + y1) / 2, -4.6); sky.layers.set(NOINK); G.add(sky);
  // sunbeam through the window
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5), new THREE.MeshBasicMaterial({color: '#fff0c0', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}));
  beam.position.set(W.x + 0.6, 1.2, -1.6); beam.rotation.set(-0.9, 0, 0.35); beam.layers.set(NOINK); G.add(beam);
  const benchM = lam({map: planks('#8a5a34', '#2a160b', 3, 101, [1, 1])});
  box(G, 2.4, 0.1, 0.5, benchM, 1.8, 2.4, -3.25); box(G, 0.5, 0.1, 2.4, benchM, -4.25, 2.2, 0.4);
  const potM = lam({color: '#c0663a'}), potB = lam({color: '#2f7f6a'});
  for (const [x, m] of [[1.0, potM], [2.4, potB]] as [number, THREE.Material][]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m); p.scale.y = 1.3; p.position.set(x, 2.71, -3.25); G.add(p); }
  // hanging herbs + a loom-ish basket so the corners aren't empty
  const herb = lam({color: '#5a8a3a'});
  for (const x of [-1.6, -1.2, -0.8]) { box(G, 0.02, 0.5, 0.02, bm, x, 4.1, -3.2); const h = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 6), herb); h.position.set(x, 3.75, -3.2); h.rotation.x = Math.PI; G.add(h); }
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.4, 14), lam({color: '#c9a05a'})); basket.position.set(-3.9, 0.2, -2.9); basket.castShadow = true; G.add(basket);
  const lamp = (x: number, y: number, z: number, s = 1) => { const l = makeLamp(glow, s); l.position.set(x, y, z); G.add(l); LAMPS.push(l); return l; };
  lamp(1.7, 2.53, -3.25); lamp(3.0, 2.53, -3.25); lamp(-4.25, 2.33, -0.2);
  // vessels
  const vessels: Vessel[] = [];
  VSPOTS.forEach(([x, z, k], i) => { const v = makeVessel(k, VCOL[i % VCOL.length], 1.0 + ((i * 7) % 5) * 0.06); v.position.set(x, 0, z); v.rotation.y = i * 1.3; v.visible = false; G.add(v); vessels.push(v); });
  // the one being filled + the widow's little pot (hand-held, tilts) + the oil stream
  const fill = makeVessel('jar', '#c0663a', 1.05); fill.position.set(POUR.x, 0, POUR.z); G.add(fill);
  const pot = makeVessel('pot', '#a8562e', 0.75); G.add(pot);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 1, 10), new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 1.55, 0.3)}));
  stream.layers.set(NOINK); G.add(stream);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffc44a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.layers.set(NOINK); G.add(halo);
  G.userData = {vessels, fill, pot, stream, halo, door};
  return G;
}
