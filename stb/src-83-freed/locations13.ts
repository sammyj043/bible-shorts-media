// Prison set (from ep 18 Peter, Acts 12), standalone version for ep 83 (Acts 5): torches are additive glow sprites
// (exported in FLAMES so the episode can flicker them) instead of locations8 lamps.
// Cell (group origin): stone walls left/back/right, open toward +z, low stone bench along the back wall
// with wall rings, straw, torches, a small barred moon window, a hinged cell door in the left wall.
// Ward corridor at x = WARD.x: torches, side grille, the iron gate (two swinging leaves) at z = WARD.gateZ, the city beyond.
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {shadeHex} from './paint2';

export const FLAMES: THREE.Sprite[] = [];
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const INK = '#2c1a17';
const box = (G: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, ry = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = true; b.receiveShadow = true; G.add(b); return b;
};

function stones(base = '#9a8a74', seed = 11, rep: [number, number] = [2, 1]) {
  const S = 512; const [c, g] = cv(S, S); const r = rnd(seed);
  g.fillStyle = '#4a3a30'; g.fillRect(0, 0, S, S);
  const rowH = 64;
  for (let y = 0; y < S; y += rowH) {
    let x = -(r() * 60);
    while (x < S) {
      const w = 80 + r() * 70;
      g.fillStyle = shadeHex(base, (r() - 0.5) * 0.28);
      g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, rowH - 8, 10); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 10, y + 8, w - 24, 6);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 8, y + rowH - 16, w - 18, 7);
      if (r() < 0.25) { g.fillStyle = 'rgba(70,110,50,0.45)'; g.beginPath(); g.ellipse(x + r() * w, y + rowH - 10, 16 + r() * 20, 6 + r() * 5, 0, 0, 7); g.fill(); }
      if (r() < 0.3) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); const cx0 = x + 10 + r() * (w - 20); g.moveTo(cx0, y + 8); g.lineTo(cx0 + (r() - 0.5) * 20, y + 26); g.lineTo(cx0 + (r() - 0.5) * 30, y + 44); g.stroke(); }
      g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, rowH - 8, 10); g.stroke();
      x += w;
    }
  }
  return tex(c, rep);
}
function floorStones(seed = 5, rep: [number, number] = [3, 3]) {
  const S = 512; const [c, g] = cv(S, S); const r = rnd(seed);
  g.fillStyle = '#3a2e26'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 128) for (let x = -(y / 128 % 2) * 64; x < S; x += 128) {
    g.fillStyle = shadeHex('#8a7a66', (r() - 0.5) * 0.25); g.beginPath(); g.roundRect(x + 5, y + 5, 118, 118, 12); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + 10 + r() * 100, y + 10 + r() * 100, 3, 3); }
  }
  return tex(c, rep);
}
function strawTex() {
  const S = 256; const [c, g] = cv(S, S); const r = rnd(9);
  for (let i = 0; i < 420; i++) {
    const x = S / 2 + (r() - 0.5) * S * 0.9 * Math.sqrt(r()), y = S / 2 + (r() - 0.5) * S * 0.6 * Math.sqrt(r());
    const a = r() * Math.PI, l = 14 + r() * 26;
    g.strokeStyle = r() < 0.15 ? INK : shadeHex('#e2b84a', (r() - 0.5) * 0.4); g.lineWidth = r() < 0.15 ? 1.5 : 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function moonPane() {
  const [c, g] = cv(128, 128); const r = rnd(3);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 90); gr.addColorStop(0, '#d8e4ff'); gr.addColorStop(1, '#2a3a7a');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 10; i++) { g.fillStyle = '#ffffff'; g.fillRect(r() * 128, r() * 128, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const iron = () => lam({color: '#4a4e5a'});
function bars(G: THREE.Object3D, w: number, h: number, n: number, x: number, y: number, z: number, r = 0.035) {
  const m = iron();
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), m); b.position.set(x - w / 2 + (i + 0.5) * (w / n), y + h / 2, z); b.castShadow = true; G.add(b); }
  for (const yy of [0.12, h - 0.12, h / 2]) box(G, w, 0.07, 0.07, m, x, y + yy, z);
}
function wallRing(G: THREE.Object3D, x: number, y: number, z: number) {
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 14), iron()); r.position.set(x, y, z); G.add(r);
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), iron()); p.position.set(x, y + 0.09, z - 0.02); G.add(p);
}
function torch(G: THREE.Object3D, glow: THREE.Texture, x: number, y: number, z: number, ry = 0) {
  const T = new THREE.Group(); T.position.set(x, y, z); T.rotation.y = ry; G.add(T);
  box(T, 0.1, 0.1, 0.25, iron(), 0, 0, 0.1);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.55, 8), lam({color: '#6b4226'})); stick.position.set(0, 0.18, 0.24); stick.rotation.x = 0.25; T.add(stick);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: new THREE.Color(1.0, 0.75, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  core.position.set(0, 0.55, 0.3); core.scale.set(0.35, 0.5, 1); core.layers.set(NOINK); T.add(core); FLAMES.push(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: new THREE.Color(0.7, 0.36, 0.12), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  halo.position.set(0, 0.55, 0.35); halo.scale.set(1.6, 1.6, 1); halo.layers.set(NOINK); T.add(halo); FLAMES.push(halo);
  return T;
}

export const CELL = {w: 8, d: 7, h: 4.2, backZ: -3.4, benchZ: -3.05, benchH: 0.45};
export const WARD = {x: 30, gateZ: -10, w: 4.4};

export function buildPrison(glow: THREE.Texture) {
  const G = new THREE.Group();
  // ---------- the cell ----------
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(CELL.w, CELL.d + 4), lam({map: floorStones(5, [3, 4])})); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl);
  const wm = lam({map: stones('#9a8a74', 11, [3, 1.6])});
  box(G, CELL.w + 0.6, CELL.h, 0.5, wm, 0, CELL.h / 2, CELL.backZ - 0.25);
  const sm = lam({map: stones('#92826c', 13, [2.6, 1.6])});
  box(G, 0.5, CELL.h, CELL.d + 4, sm, -CELL.w / 2 - 0.25, CELL.h / 2, 0);
  box(G, 0.5, CELL.h, CELL.d + 4, sm, CELL.w / 2 + 0.25, CELL.h / 2, 0);
  box(G, CELL.w + 1, 0.3, CELL.d + 4, lam({color: '#2a1c16'}), 0, CELL.h + 0.15, 0);
  for (let k = -3; k <= 3; k++) box(G, 0.22, 0.25, CELL.d + 4, lam({color: '#4a3020'}), k * 1.2, CELL.h - 0.1, 0);
  box(G, 5.2, CELL.benchH, 0.5, lam({map: stones('#a89880', 17, [2, 0.3])}), 0, CELL.benchH / 2, CELL.benchZ);
  for (const x of [-1.5, -0.35, 0.35, 1.5]) wallRing(G, x, 1.15, CELL.backZ + 0.03);
  const st = strawTex();
  for (const [x, z, s] of [[-2.6, -2.2, 1.4], [2.4, -1.6, 1.2], [0.2, -1.9, 1.8], [-1.0, 0.6, 1.0], [2.9, 1.0, 0.9]] as [number, number, number][]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * s, 0.9 * s), new THREE.MeshLambertMaterial({map: st, transparent: true, alphaTest: 0.3})); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.015, z); p.receiveShadow = true; G.add(p);
  }
  const jug = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.14, 0.02], [0.18, 0.18], [0.12, 0.36], [0.07, 0.42], [0.09, 0.48]].map(([a, b]) => new THREE.Vector2(a, b)), 14), lam({color: '#b8623a'})); jug.position.set(-3.1, 0, -2.6); jug.castShadow = true; G.add(jug);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam({color: '#8a5a32', side: THREE.DoubleSide})); bowl.position.set(-2.7, 0.15, -2.4); G.add(bowl);
  const mw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({map: moonPane()})); mw.position.set(2.2, 3.2, CELL.backZ + 0.01); mw.layers.set(NOINK); G.add(mw);
  bars(G, 0.9, 0.7, 4, 2.2, 2.85, CELL.backZ + 0.05, 0.025);
  torch(G, glow, -CELL.w / 2 + 0.02, 2.2, -1.2, Math.PI / 2);
  torch(G, glow, CELL.w / 2 - 0.02, 2.2, 0.8, -Math.PI / 2);
  const DP = new THREE.Group(); DP.position.set(-CELL.w / 2 + 0.06, 0, 1.6); G.add(DP);
  const door = box(DP, 0.12, 2.3, 1.2, lam({color: '#5a3820'}), 0, 1.15, 0.6);
  door.castShadow = false;
  for (const y of [0.4, 1.15, 1.9]) box(DP, 0.14, 0.08, 1.22, iron(), 0.01, y, 0.6);
  G.userData.cellDoor = DP;
  { const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), new THREE.MeshBasicMaterial({color: '#0a0a14'})); hole.rotation.y = Math.PI / 2; hole.position.set(-CELL.w / 2 + 0.01, 1.15, 2.2); G.add(hole); }

  // ---------- the ward corridor + iron gate ----------
  const C = new THREE.Group(); C.position.x = WARD.x; G.add(C);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(WARD.w, 30), lam({map: floorStones(7, [2, 12])})); cf.rotation.x = -Math.PI / 2; cf.position.z = 2; cf.receiveShadow = true; C.add(cf);
  const cw = lam({map: stones('#9a8a74', 21, [6, 1.8])});
  box(C, 0.5, 4.6, 30, cw, -WARD.w / 2 - 0.25, 2.3, 2);
  box(C, 0.5, 4.6, 30, cw, WARD.w / 2 + 0.25, 2.3, 2);
  box(C, WARD.w + 1, 0.3, 30, lam({color: '#2a1c16'}), 0, 4.75, 2);
  for (let k = 0; k < 10; k++) box(C, WARD.w + 0.4, 0.3, 0.3, lam({color: '#4a3020'}), 0, 4.45, 14 - k * 2.6);
  for (const z of [6, 0, -6]) torch(C, glow, -WARD.w / 2 + 0.02, 2.4, z, Math.PI / 2);
  for (const z of [3, -3]) torch(C, glow, WARD.w / 2 - 0.02, 2.4, z, -Math.PI / 2);
  bars(C, 1.6, 2.6, 7, -WARD.w / 2 + 0.06, 0, 4.0);
  box(C, 0.45, 0.45, 0.45, lam({color: '#7a5030'}), 1.6, 0.225, 4.6);
  box(C, 0.45, 0.45, 0.45, lam({color: '#7a5030'}), -1.6, 0.225, -1.2);
  const gw = lam({map: stones('#a08e76', 23, [3, 1.8])});
  const gz = WARD.gateZ;
  box(C, (WARD.w - 2.4) / 2 + 0.5, 4.6, 0.8, gw, -(2.4 / 2 + ((WARD.w - 2.4) / 2 + 0.5) / 2), 2.3, gz);
  box(C, (WARD.w - 2.4) / 2 + 0.5, 4.6, 0.8, gw, (2.4 / 2 + ((WARD.w - 2.4) / 2 + 0.5) / 2), 2.3, gz);
  box(C, 2.4, 1.4, 0.8, gw, 0, 3.9, gz);
  const leaf = (side: number) => {
    const pv = new THREE.Group(); pv.position.set(side * 1.2, 0, gz + 0.05); C.add(pv);
    const Lf = new THREE.Group(); Lf.position.x = -side * 0.6; pv.add(Lf);
    bars(Lf, 1.2, 3.2, 6, 0, 0, 0, 0.045);
    box(Lf, 1.2, 0.12, 0.1, iron(), 0, 1.6, 0);
    for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), iron()); sp.position.set(-0.6 + (i + 0.5) * 0.2, 3.3, 0); Lf.add(sp); }
    return pv;
  };
  const gL = leaf(-1), gR = leaf(1);
  const out = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), lam({map: floorStones(9, [10, 10])})); out.rotation.x = -Math.PI / 2; out.position.set(0, 0.0, gz - 30.5); out.receiveShadow = true; C.add(out);
  const r = rnd(31);
  for (let k = 0; k < 8; k++) {
    const w = 3 + r() * 3, h = 3 + r() * 4;
    const hb = box(C, w, h, 3, lam({color: shadeHex('#c9a878', (r() - 0.5) * 0.3)}), (k % 2 ? 1 : -1) * (4 + r() * 6), h / 2, gz - 8 - Math.floor(k / 2) * 6);
    hb.castShadow = false;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.62, 0.26)})); win.layers.set(NOINK);
    win.position.set(hb.position.x + (hb.position.x > 0 ? -w / 2 - 0.01 : w / 2 + 0.01), h * 0.6, hb.position.z); win.rotation.y = hb.position.x > 0 ? -Math.PI / 2 : Math.PI / 2; C.add(win);
  }
  G.userData.gateL = gL; G.userData.gateR = gR;
  return G;
}
