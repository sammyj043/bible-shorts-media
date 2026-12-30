// locations18: the holy place of the temple (Luke 1:9-11). Golden altar of incense in the middle, the woven veil behind it,
// the seven-branched lampstand on the left, the table of shewbread on the right, cedar walls carved with gold palms and flowers
// (1 Kings 6:29), a gold floor. Origin = centre of the room; camera side = +z. No ceiling above z > 1 so the sun lights it.
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {box} from './locations9';

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const INK = '#2c1a17';

function goldFloor() {
  const [c, g] = cv(512, 512); const r = rnd(7);
  g.fillStyle = '#c9963a'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = 0.85 + r() * 0.25; g.fillStyle = `rgb(${Math.round(222 * v)},${Math.round(172 * v)},${Math.round(70 * v)})`; g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
    g.strokeStyle = 'rgba(255,240,180,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x * 128 + 10, y * 128 + 14); g.lineTo(x * 128 + 60, y * 128 + 10); g.stroke();
  }
  g.strokeStyle = INK; g.lineWidth = 4; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, k * 128); g.lineTo(512, k * 128); g.stroke(); }
  return tex(c, [3, 3]);
}
function cedarWall() {
  // cedar panels, each with a gold palm tree and two open flowers
  const [c, g] = cv(512, 512); const r = rnd(11);
  g.fillStyle = '#8a4f28'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(40,18,6,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 90; i++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, 170, x - 8, 340, x + 4, 512); g.stroke(); }
  for (let p = 0; p < 2; p++) {
    const x0 = p * 256;
    g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(x0 + 14, 14, 228, 484);
    g.strokeStyle = '#e8b03a'; g.lineWidth = 4; g.strokeRect(x0 + 24, 24, 208, 464);
    // palm tree
    const cx = x0 + 128;
    g.fillStyle = '#e8b03a'; g.strokeStyle = '#6a4208'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - 7, 420); g.lineTo(cx - 4, 190); g.lineTo(cx + 4, 190); g.lineTo(cx + 7, 420); g.closePath(); g.fill(); g.stroke();
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; g.beginPath(); g.moveTo(cx, 190); g.quadraticCurveTo(cx + Math.cos(a) * 50, 190 + Math.sin(a) * 50 - 15, cx + Math.cos(a) * 85, 190 + Math.sin(a) * 85 + 25); g.lineWidth = 9; g.strokeStyle = '#e8b03a'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#6a4208'; g.stroke(); }
    for (const fy of [80, 460]) { g.fillStyle = '#f2c94a'; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * 16, fy + Math.sin(a) * 16, 12, 7, a, 0, 7); g.fill(); g.stroke(); } g.fillStyle = '#b8262f'; g.beginPath(); g.arc(cx, fy, 8, 0, 7); g.fill(); g.stroke(); }
  }
  return tex(c, [3, 1]);
}
function veilTex() {
  // woven curtain: blue, purple, scarlet with gold cherub-wing stitching (stylised, no figures)
  const [c, g] = cv(512, 512);
  const cols = ['#2f4fa0', '#6a2f8a', '#b8262f'];
  for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 3]; g.fillRect(i * 43, 0, 43, 512); }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let y = 0; y < 512; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + 2); g.stroke(); }
  g.strokeStyle = '#f2c94a'; g.lineWidth = 5;
  for (const y of [70, 250, 430]) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + (x / 16 % 2) * 10); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 3; for (let x = 0; x <= 512; x += 43) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  return tex(c, [1, 1]);
}
function smokeTex() {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,250,240,0.85)'); gr.addColorStop(0.5, 'rgba(240,235,225,0.35)'); gr.addColorStop(1, 'rgba(230,225,215,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(60,50,60,0.45)'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 34, 0.3, 2.6); g.stroke(); g.beginPath(); g.arc(70, 58, 18, 3.4, 5.6); g.stroke();
  return new THREE.CanvasTexture(c);
}

export const ALTAR = {x: 0, z: -1.3, top: 1.0};
export function buildHoly(glow: THREE.Texture) {
  const G = new THREE.Group();
  const gold = lam({color: '#e8b03a', emissive: new THREE.Color('#4a2e00')});
  const goldD = lam({color: '#c98a1e', emissive: new THREE.Color('#2a1800')});
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), lam({map: goldFloor()})); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; fl.receiveShadow = true; G.add(fl);
  // back = the veil between two gold posts; side walls = cedar panels
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2), lam({map: veilTex(), side: THREE.DoubleSide})); veil.position.set(0, 2.6, -3.6); veil.layers.set(NOINK); G.add(veil);
  box(G, 7.6, 0.18, 0.18, gold, 0, 5.2, -3.5);
  for (const sx of [-3.7, 3.7]) box(G, 0.3, 5.4, 0.3, gold, sx, 2.7, -3.5);
  // folds: slim dark strips over the veil
  for (let i = -6; i <= 6; i += 2) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 5.0), new THREE.MeshBasicMaterial({color: '#1a1030', transparent: true, opacity: 0.25})); f.position.set(i * 0.5, 2.6, -3.55); f.layers.set(NOINK); G.add(f); }
  const wm = lam({map: cedarWall(), side: THREE.DoubleSide});
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.4), wm); w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 4.2, 2.7, 1.4); w.receiveShadow = true; G.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5), lam({color: '#5a3218', side: THREE.DoubleSide})); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 5.4, -1.2); G.add(ceil);
  for (const z of [-3.2, -2.0, -0.8, 0.4]) box(G, 8.4, 0.24, 0.24, lam({color: '#3e200c'}), 0, 5.28, z);
  // the altar of incense: gold box, crown rim, four horns, ember bed + incense smoke (Exodus 30:1-3)
  const A = ALTAR;
  box(G, 0.62, 0.9, 0.62, gold, A.x, 0.45, A.z);
  box(G, 0.74, 0.08, 0.74, goldD, A.x, 0.94, A.z); box(G, 0.7, 0.06, 0.7, goldD, A.x, 0.1, A.z);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), gold); h.position.set(A.x + dx * 0.3, 1.06, A.z + dz * 0.3); G.add(h); }
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.45, 0.12)})); coals.rotation.x = -Math.PI / 2; coals.position.set(A.x, 0.985, A.z); coals.layers.set(NOINK); G.add(coals);
  const ember = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffa040, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending})); ember.scale.set(0.9, 0.6, 1); ember.position.set(A.x, 1.05, A.z); ember.layers.set(NOINK); G.add(ember);
  const smt = smokeTex(); const smoke: THREE.Sprite[] = [];
  for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: smt, transparent: true, depthWrite: false, opacity: 0.6})); s.layers.set(NOINK); G.add(s); smoke.push(s); }
  // the lampstand (left): base, stem, three pairs of arms curving up, seven lamps with flames
  const L = {x: -2.4, z: -2.3};
  box(G, 0.5, 0.12, 0.5, gold, L.x, 0.06, L.z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 1.7, 10), gold); stem.position.set(L.x, 0.9, L.z); G.add(stem);
  const flames: THREE.Object3D[] = [];
  const fm = new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.8, 0.3)});
  const addFlame = (x: number, y: number) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.035, 0.08, 10), gold); cup.position.set(x, y, L.z); G.add(cup);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), fm); f.position.set(x, y + 0.12, L.z); f.layers.set(NOINK); G.add(f);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: 0xffc860, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending})); h.scale.set(0.5, 0.5, 1); h.position.set(x, y + 0.12, L.z); h.layers.set(NOINK); G.add(h);
    f.userData.halo = h; flames.push(f);
  };
  addFlame(L.x, 1.78);
  for (const r of [0.22, 0.42, 0.62]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 24, Math.PI), gold); arc.rotation.z = Math.PI; arc.position.set(L.x, 1.78 - 0.0 + 0 , L.z); arc.position.y = 1.78; arc.scale.y = 1.25; G.add(arc);
    addFlame(L.x - r, 1.78); addFlame(L.x + r, 1.78);
  }
  // the table of shewbread (right): gold table with two rows of six loaves (Leviticus 24:5-6)
  const T = {x: 2.4, z: -2.3};
  box(G, 1.3, 0.08, 0.7, gold, T.x, 0.82, T.z);
  for (const [dx, dz] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) box(G, 0.07, 0.8, 0.07, goldD, T.x + dx, 0.4, T.z + dz);
  const bread = lam({color: '#d89a52'});
  for (let row = 0; row < 2; row++) for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), bread); b.scale.set(1, 0.35, 0.8); b.position.set(T.x - 0.3 + row * 0.6, 0.92 + k * 0.1, T.z); G.add(b); }
  // two gold incense bowls on the table
  for (const dx of [-0.55, 0.55]) { const bw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gold); bw.position.set(T.x + dx, 0.97, T.z + 0.25); G.add(bw); }
  G.traverse((o) => { o.castShadow = false; });
  G.userData = {smoke, flames, ember};
  return G;
}
export function animateHoly(G: THREE.Group, t: number) {
  const ud = G.userData as {smoke: THREE.Sprite[]; flames: THREE.Mesh[]; ember: THREE.Sprite};
  ud.smoke.forEach((s, i) => {
    const ph = ((t * 0.32 + i / ud.smoke.length) % 1);
    s.position.set(ALTAR.x + Math.sin(t * 1.3 + i * 2.1) * 0.12 * (0.3 + ph) + ph * 0.25, 1.05 + ph * 2.6, ALTAR.z + Math.cos(t + i) * 0.05);
    const sz = 0.25 + ph * 0.9; s.scale.set(sz, sz, 1);
    (s.material as THREE.SpriteMaterial).opacity = 0.65 * Math.sin(Math.min(1, ph * 1.2) * Math.PI);
  });
  ud.flames.forEach((f, i) => { const k = 1 + 0.15 * Math.sin(t * 17 + i * 2.3) + 0.07 * Math.sin(t * 31 + i); f.scale.set(1, k, 1); ((f.userData.halo as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.5 * k; });
  (ud.ember.material as THREE.SpriteMaterial).opacity = 0.6 + 0.12 * Math.sin(t * 9);
}
