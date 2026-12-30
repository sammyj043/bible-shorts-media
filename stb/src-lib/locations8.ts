// Eutychus (Acts 20:7-12): Troas at night: a three-storey house (third-floor window with a ledge, lit), a little
// square with neighbours, palms and lit windows; and the upper room inside (packed, full of lamps, an open window
// onto the night sky with a sill to sit on). Textures adapted from locations7.ts (Naaman), standalone.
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

// ---------- textures ----------
function flagstones(seed = 3, rep: [number, number] = [4, 10]) {
  const [c, g] = cv(512, 512); const r = rnd(seed);
  g.fillStyle = '#6a5040'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = -(y / 64 % 2) * 48; x < 512; x += 96) {
    g.fillStyle = shadeHex('#d8b98a', (r() - 0.5) * 0.2); g.beginPath(); g.roundRect(x + 4, y + 4, 88, 56, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 8, y + 8, 80, 8);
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
function mudbrick(base: string, seed: number, opts: {door?: boolean; windows?: number; trim?: string; lit?: boolean} = {}) {
  const [c, g] = cv(512, 768); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 768);
  g.globalAlpha = 0.35;
  for (let y = 0; y < 768; y += 34) for (let x = -(y / 34 % 2) * 40; x < 512; x += 80) { if (r() < 0.35) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.3); g.fillRect(x + 3, y + 3, 74, 28); } }
  g.globalAlpha = 1;
  if (opts.trim) { g.fillStyle = opts.trim; g.fillRect(0, 0, 512, 40); g.fillStyle = shadeHex(opts.trim, -0.3); g.fillRect(0, 40, 512, 8); }
  const nw = opts.windows ?? 2;
  for (let k = 0; k < nw; k++) {
    const x = nw === 1 ? 256 : 110 + k * 292, y = 170;
    g.fillStyle = opts.lit && k === 0 ? '#ffb347' : '#2c1a17'; g.beginPath(); g.roundRect(x - 34, y, 68, 96, [34, 34, 4, 4]); g.fill();
    g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#4a2c1c'; g.fillRect(x - 40, y + 96, 80, 12);
  }
  if (opts.door) {
    g.fillStyle = '#5a3418'; g.beginPath(); g.roundRect(196, 470, 120, 298, [60, 60, 0, 0]); g.fill();
    g.strokeStyle = '#2c1a17'; g.lineWidth = 8; g.stroke();
    g.strokeStyle = '#3e2412'; g.lineWidth = 4; for (const x of [226, 256, 286]) { g.beginPath(); g.moveTo(x, 490); g.lineTo(x, 768); g.stroke(); }
  }
  g.strokeStyle = 'rgba(44,26,23,0.9)'; g.lineWidth = 10; g.strokeRect(0, 0, 512, 768);
  return tex(c);
}
/** front of the tall house: 6 x 9.6 m (3 floors of 3.2 m). Door on the ground floor, small dark windows on floors 1-2,
 *  the big third-floor window (1.4 x 1.6 m at x 0, y 6.95..8.55) is cut dark here and gets a glowing pane in front. */
export const TALL = {w: 6, h: 9.6, d: 6, winY0: 6.95, winY1: 8.55, winW: 1.4};
function tallFacade(seed = 5) {
  const W = 640, Hh = 1024; const [c, g] = cv(W, Hh); const r = rnd(seed); const base = '#e8c595';
  const py = (m: number) => Hh - (m / TALL.h) * Hh; const px = (m: number) => W / 2 + (m / TALL.w) * W;
  g.fillStyle = base; g.fillRect(0, 0, W, Hh);
  g.globalAlpha = 0.35;
  for (let y = 0; y < Hh; y += 24) for (let x = -(y / 24 % 2) * 30; x < W; x += 60) { if (r() < 0.4) { g.fillStyle = shadeHex(base, (r() - 0.5) * 0.3); g.fillRect(x + 2, y + 2, 56, 20); } }
  g.globalAlpha = 1;
  for (let k = 0; k < 7; k++) { g.fillStyle = shadeHex(base, 0.12); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(r() * W, r() * Hh, 50 + r() * 50, 24 + r() * 24, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // floor bands with beam ends
  for (const fy of [3.2, 6.4, 9.6]) {
    g.fillStyle = '#3f8f6a'; g.fillRect(0, py(fy), W, 16); g.fillStyle = shadeHex('#3f8f6a', -0.3); g.fillRect(0, py(fy) + 16, W, 5);
    for (let x = 30; x < W; x += 70) { g.fillStyle = '#6b4226'; g.beginPath(); g.arc(x, py(fy) + 34, 9, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  }
  // ground-floor door
  const dw = 120, dh = 220, dx = W / 2 - dw / 2, dy = Hh - dh;
  g.fillStyle = '#3f8f6a'; g.beginPath(); g.roundRect(dx - 14, dy - 14, dw + 28, dh + 14, [dw / 2 + 14, dw / 2 + 14, 0, 0]); g.fill();
  const gr = g.createLinearGradient(0, dy, 0, Hh); gr.addColorStop(0, '#2a140e'); gr.addColorStop(1, '#8a4a1c');
  g.fillStyle = gr; g.beginPath(); g.roundRect(dx, dy, dw, dh, [dw / 2, dw / 2, 0, 0]); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  // small windows, floors 1 and 2
  for (const [mx, my, lit] of [[-1.9, 1.4, 0], [1.9, 1.4, 1], [-1.9, 4.5, 1], [1.9, 4.5, 0]] as [number, number, number][]) {
    const x = px(mx), y = py(my + 0.95);
    g.fillStyle = INK; g.beginPath(); g.roundRect(x - 34, y, 68, 90, [34, 34, 4, 4]); g.fill();
    g.fillStyle = lit ? '#f2a03a' : '#5a3418'; g.beginPath(); g.roundRect(x - 27, y + 7, 54, 80, [27, 27, 4, 4]); g.fill();
    g.fillStyle = '#8a5a32'; g.fillRect(x - 42, y + 90, 84, 12); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x - 42, y + 90, 84, 12);
  }
  // the big upper window (dark cut; the glowing pane is a separate mesh)
  const wx0 = px(-TALL.winW / 2), wx1 = px(TALL.winW / 2), wy0 = py(TALL.winY1), wy1 = py(TALL.winY0);
  g.fillStyle = '#3f8f6a'; g.beginPath(); g.roundRect(wx0 - 14, wy0 - 14, wx1 - wx0 + 28, wy1 - wy0 + 20, [70, 70, 4, 4]); g.fill();
  g.fillStyle = '#1a0c08'; g.beginPath(); g.roundRect(wx0, wy0, wx1 - wx0, wy1 - wy0, [60, 60, 0, 0]); g.fill();
  g.strokeStyle = 'rgba(44,26,23,0.9)'; g.lineWidth = 10; g.strokeRect(0, 0, W, Hh);
  return tex(c);
}
function glowPane(w = 256, h = 300, col = '#ffcf6a') {
  const [c, g] = cv(w, h);
  const gr = g.createRadialGradient(w / 2, h * 0.65, 10, w / 2, h * 0.6, h * 0.8); gr.addColorStop(0, '#fff2c4'); gr.addColorStop(0.45, col); gr.addColorStop(1, '#c86a1e');
  g.fillStyle = gr; g.beginPath(); g.roundRect(0, 0, w, h, [w / 2, w / 2, 0, 0]); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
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
/** the view out of the upper-room window: night (stars + moon) or dawn */
export function skyWindow(dawn: boolean) {
  const [c, g] = cv(256, 320); const r = rnd(dawn ? 7 : 3);
  const gr = g.createLinearGradient(0, 0, 0, 320);
  if (dawn) { gr.addColorStop(0, '#4f7fd0'); gr.addColorStop(0.55, '#ffb070'); gr.addColorStop(1, '#ffe2a0'); }
  else { gr.addColorStop(0, '#0b1640'); gr.addColorStop(1, '#2a4a8a'); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  if (!dawn) {
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,240,0.9)'; const s = 1 + r() * 2.5; g.fillRect(r() * 256, r() * 220, s, s); }
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(180, 80, 26, 0, 7); g.fill();
    g.fillStyle = '#0d1a48'; g.beginPath(); g.arc(194, 72, 24, 0, 7); g.fill();
  } else {
    g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(128, 262, 40, 0, 7); g.fill();
  }
  g.fillStyle = dawn ? '#6a5a7a' : '#101830';
  g.beginPath(); g.moveTo(0, 320); for (let x = 0; x <= 256; x += 32) g.lineTo(x, 270 - Math.sin(x * 0.05) * 14 - (x % 64 ? 0 : 18)); g.lineTo(256, 320); g.fill();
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
  // little clay oil lamp with a flame + halo
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), lam({color: '#b8623a'})); body.scale.set(1.3, 0.55, 1); g.add(body);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(3.4, 2.2, 0.7)})); flame.position.set(0.16, 0.14, 0); flame.layers.set(NOINK); g.add(flame);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffa94a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.scale.set(1.6, 1.6, 1); halo.position.set(0.16, 0.16, 0); halo.layers.set(NOINK); g.add(halo);
  g.scale.setScalar(s);
  g.userData.flame = flame; g.userData.halo = halo;
  return g;
}
function palm(G: THREE.Group, x: number, z: number, h: number, lean: number, leaf: THREE.Texture) {
  const P = new THREE.Group(); P.position.set(x, 0, z); P.rotation.z = lean; G.add(P);
  for (let k = 0; k < 7; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - k * 0.012, 0.26 - k * 0.012, h / 7, 8), lam({color: k % 2 ? '#8a5a32' : '#9a6a3a'})); seg.position.y = h / 14 + (k * h) / 7; seg.castShadow = true; P.add(seg); }
  for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshLambertMaterial({map: leaf, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide})); l.geometry.translate(1.6, 0, 0); l.position.y = h; l.rotation.set(0, (k / 8) * Math.PI * 2, -0.45); l.castShadow = true; l.layers.set(NOINK); P.add(l); }
}

export const LAMPS: THREE.Object3D[] = [];

// ---------- Troas street: the tall house (front face at z 0, centre x 0) ----------
export function buildStreet(glow: THREE.Texture) {
  const G = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), lam({map: flagstones(3, [10, 8])})); ground.rotation.x = -Math.PI / 2; ground.position.z = 6; ground.receiveShadow = true; G.add(ground);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam({map: sand('#c9a978', 4, [60, 60])})); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true; G.add(outer);
  const hillM = lam({color: '#6a7a5a'});
  for (const [x, z, s] of [[-120, -200, 60], [-30, -230, 50], [70, -220, 70], [160, -190, 55]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 12), hillM); h.scale.y = 0.35; h.position.set(x, 0, z); G.add(h); }
  const T = TALL, wallC = '#e2bd8a';
  const side = lam({map: mudbrick(wallC, 61, {windows: 1, lit: true})});
  box(G, T.w, T.h, T.d, [side, side, lam({color: '#c49a64'}), lam({color: wallC}), lam({map: tallFacade()}), side], 0, T.h / 2, -T.d / 2);
  const pm = lam({color: '#d8b07c'});
  box(G, T.w, 0.4, 0.2, pm, 0, T.h + 0.2, -0.1); box(G, T.w, 0.4, 0.2, pm, 0, T.h + 0.2, -T.d + 0.1);
  box(G, 0.2, 0.4, T.d, pm, -T.w / 2 + 0.1, T.h + 0.2, -T.d / 2); box(G, 0.2, 0.4, T.d, pm, T.w / 2 - 0.1, T.h + 0.2, -T.d / 2);
  // the upper window: glowing pane + ledge to sit on
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(T.winW, T.winY1 - T.winY0), new THREE.MeshBasicMaterial({map: glowPane(), color: new THREE.Color(1.6, 1.4, 1.1)}));
  pane.position.set(0, (T.winY0 + T.winY1) / 2, 0.015); pane.layers.set(NOINK); G.add(pane);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffb35a, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.scale.set(4.2, 4.2, 1); halo.position.set(0, (T.winY0 + T.winY1) / 2, 0.3); halo.layers.set(NOINK); G.add(halo);
  box(G, T.winW + 0.5, 0.16, 0.5, lam({color: '#8a5a32'}), 0, T.winY0 - 0.08, 0.2);
  // outside stairs (left side) + a lamp by the door
  const stM = lam({color: '#cfa875'});
  for (let i = 0; i < 9; i++) { const hh = (i + 1) * 0.355; box(G, 1.0, hh, 0.5, stM, -T.w / 2 - 0.5, hh / 2, -0.4 - i * 0.5 - 0.25); }
  const door = makeLamp(glow, 1.2); door.position.set(1.0, 2.6, 0.25); G.add(door); LAMPS.push(door);
  // props in the square
  const potM = lam({color: '#b8623a'}), potB = lam({color: '#2f7f6a'}), crateM = lam({map: crate()});
  for (const [x, z, m] of [[-2.2, 0.5, potM], [1.8, 0.55, potB], [-6.8, 1.6, potM], [2.5, 0.6, potM]] as [number, number, THREE.Material][]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), m); p.scale.set(1, 1.25, 1); p.position.set(x, 0.46, z); p.castShadow = true; G.add(p); }
  box(G, 0.9, 0.9, 0.9, crateM, 5.2, 0.45, 1.2, 0.3); box(G, 0.7, 0.7, 0.7, crateM, 5.3, 1.25, 1.2, -0.2);
  // neighbours (lower, some windows lit)
  const cols = ['#e3b77c', '#d9a46b', '#eccb95', '#cf9a5f', '#e8c08a'];
  const trims = ['#2f5ba0', '#c2453f', '#3f8f6a', '#f2b92b'];
  const nb = (x: number, z: number, w: number, h: number, d: number, k: number, ry = 0) => {
    const c = cols[k % cols.length];
    const fm = lam({map: mudbrick(c, 70 + k * 9, {door: k % 2 === 0, windows: 2, trim: trims[k % trims.length], lit: k % 3 !== 1})});
    const pl = lam({color: c});
    box(G, w, h, d, [pl, pl, lam({color: shadeHex(c, -0.08)}), pl, fm, pl], x, h / 2, z, ry);
  };
  nb(-8.5, -2.5, 5, 4.6, 6, 0); nb(-13.5, -3, 4.5, 3.4, 6, 1); nb(8.2, -3, 4.6, 5.4, 6, 2); nb(13.5, -2.5, 4.4, 4.0, 6, 3);
  nb(-4.5, -12, 5, 6.5, 4, 4); nb(1.5, -13, 5.5, 4.6, 4, 5); nb(7.5, -12, 4.5, 7, 4, 6);
  nb(-12, 16, 5, 3.8, 5, 7, Math.PI); nb(-5, 17, 5, 4.4, 5, 8, Math.PI); nb(3, 16.5, 5, 3.6, 5, 9, Math.PI); nb(11, 16, 5, 4.2, 5, 10, Math.PI);
  const leaf = leafTex('#2f7a3a', '#1f5a26');
  palm(G, -5.4, -0.8, 6.5, 0.1, leaf); palm(G, 4.8, -0.6, 7.2, -0.12, leaf); palm(G, -11, 8, 5.8, 0.18, leaf); palm(G, 12, 9, 6.4, -0.15, leaf);
  return G;
}

// ---------- the upper room: back wall z -3.5, open window at x -2.6 (sill y 1.0), lamps everywhere ----------
export const ROOM_WIN = {x: -2.6, sill: 1.0, w: 1.3, h: 1.6};
export function buildUpper(glow: THREE.Texture) {
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), lam({map: planks('#8a5a34', '#2a160b', 10, 41, [2, 2])})); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; G.add(fl);
  const rugM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6), lam({map: rug()})); rugM.rotation.x = -Math.PI / 2; rugM.position.set(0.6, 0.01, 0.4); rugM.rotation.z = Math.PI / 2; rugM.receiveShadow = true; G.add(rugM);
  const wallM = lam({map: mudbrick('#e8c9a0', 97, {windows: 0, trim: '#3f8f6a'}), side: THREE.DoubleSide});
  // back wall in pieces around the window opening
  const W = ROOM_WIN, x0 = W.x - W.w / 2, x1 = W.x + W.w / 2, y0 = W.sill, y1 = W.sill + W.h;
  const wallPiece = (ax: number, bx: number, ay: number, by: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(bx - ax, by - ay), wallM); m.position.set((ax + bx) / 2, (ay + by) / 2, -3.5); m.receiveShadow = true; G.add(m); };
  wallPiece(-5, x0, 0, 5); wallPiece(x1, 5, 0, 5); wallPiece(x0, x1, 0, y0); wallPiece(x0, x1, y1, 5);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), wallM); w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 4.5, 2.5, 1); w.receiveShadow = true; G.add(w); }
  const cm = lam({map: planks('#6a4224', '#1d0e06', 8, 99, [2, 1]), side: THREE.DoubleSide});
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 9), cm); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.6, 1); G.add(ceil);
  const bm = lam({color: '#4a2a14'});
  for (const z of [-2.6, -1.0, 1.6, 3.2]) box(G, 9, 0.22, 0.22, bm, 0, 4.48, z);
  // window: thick frame + sill, sky behind (swap night/dawn via userData)
  const frameM = lam({color: '#5a3418'});
  box(G, W.w + 0.3, 0.2, 0.6, frameM, W.x, y0 - 0.1, -3.35); box(G, W.w + 0.3, 0.16, 0.5, frameM, W.x, y1 + 0.08, -3.4);
  box(G, 0.16, W.h, 0.5, frameM, x0 - 0.08, (y0 + y1) / 2, -3.4); box(G, 0.16, W.h, 0.5, frameM, x1 + 0.08, (y0 + y1) / 2, -3.4);
  const night = skyWindow(false), dawn = skyWindow(true);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({map: night})); sky.position.set(W.x, (y0 + y1) / 2, -4.6); sky.layers.set(NOINK); G.add(sky);
  G.userData.sky = sky; G.userData.night = night; G.userData.dawn = dawn;
  // bench along the right wall, cushions on the floor, a table with bread
  const benchM = lam({map: planks('#8a5a34', '#2a160b', 3, 101, [1, 1])});
  box(G, 0.7, 0.45, 4.0, benchM, 3.9, 0.22, 0.6);
  const cush = [lam({color: '#c2453f'}), lam({color: '#2f5ba0'}), lam({color: '#e8b84a'}), lam({color: '#3f8f6a'})];
  for (const [x, z, k] of [[-0.8, 0.6, 0], [0.7, 1.1, 1], [2.2, 0.7, 2], [-2.0, 1.5, 3], [-0.3, 2.4, 2], [1.6, 2.6, 0]] as [number, number, number][]) box(G, 0.6, 0.18, 0.5, cush[k], x, 0.09, z);
  const tableM = lam({map: planks('#9a6a3a', '#2a160b', 4, 77, [1, 1])});
  box(G, 1.8, 0.08, 0.8, tableM, 0.2, 0.5, -2.2); for (const [dx, dz] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) box(G, 0.08, 0.5, 0.08, tableM, 0.2 + dx, 0.25, -2.2 + dz);
  const breadM = lam({color: '#d99a4a'});
  for (const dx of [-0.5, 0.1, 0.6]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), breadM); b.scale.set(1.3, 0.5, 1); b.position.set(0.2 + dx, 0.62, -2.2); G.add(b); }
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.18, 10), lam({color: '#e8b84a'})); cup.position.set(0.5, 0.63, -2.0); G.add(cup);
  // shelves with pots
  box(G, 2.4, 0.1, 0.5, benchM, 1.8, 2.4, -3.25); box(G, 0.5, 0.1, 2.4, benchM, -4.25, 2.2, 0.4);
  const potM = lam({color: '#c0663a'}), potB = lam({color: '#2f7f6a'});
  for (const [x, m] of [[1.0, potM], [2.4, potB]] as [number, THREE.Material][]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m); p.scale.y = 1.3; p.position.set(x, 2.71, -3.25); G.add(p); }
  // LAMPS: on the shelves, the table, stands, the sill and hanging from the beams
  const lamp = (x: number, y: number, z: number, s = 1) => { const l = makeLamp(glow, s); l.position.set(x, y, z); G.add(l); LAMPS.push(l); return l; };
  lamp(1.7, 2.53, -3.25); lamp(3.0, 2.53, -3.25); lamp(-4.25, 2.33, -0.2); lamp(-4.25, 2.33, 1.2); lamp(-0.4, 0.62, -2.05, 0.9);
  for (const [x, z] of [[-3.6, -1.6], [3.4, -2.4]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.5, 8), lam({color: '#3a2a20'})); st.position.set(x, 0.75, z); G.add(st); lamp(x, 1.55, z, 1.1); }
  const chainM = lam({color: '#3a2a20'});
  for (const [x, z] of [[-1.2, -0.6], [1.4, 0.2], [0.0, 2.0], [-2.6, 2.2]]) { box(G, 0.03, 1.3, 0.03, chainM, x, 3.85, z); box(G, 0.5, 0.04, 0.5, chainM, x, 3.2, z); lamp(x, 3.27, z, 1.7); }
  lamp(W.x + 0.55, y0 + 0.05, -3.35, 0.8);
  return G;
}
