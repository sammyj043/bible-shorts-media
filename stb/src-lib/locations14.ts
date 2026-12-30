// Episode 20 sets (trimmed: temple court + far city only; buildRoad omitted for this restore).
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {shadeHex} from './paint2';
import {box, makeLamp, LAMPS} from './locations9';

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };

function limestone(seed = 9, rep: [number, number] = [6, 6], base = '#efe0c0') {
  const [c, g] = cv(512, 512); const r = rnd(seed);
  g.fillStyle = '#9a8460'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = -((y / 128) % 2) * 64; x < 512; x += 128) {
    g.fillStyle = shadeHex(base, (r() - 0.5) * 0.12); g.fillRect(x + 3, y + 3, 122, 122);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x + 6, y + 6, 116, 10);
    for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(120,95,60,0.18)'; g.fillRect(x + 8 + r() * 110, y + 8 + r() * 110, 3, 3); }
    if (r() < 0.35) { g.strokeStyle = 'rgba(90,70,40,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 20 + r() * 80, y + 10); g.lineTo(x + 30 + r() * 80, y + 60); g.lineTo(x + 20 + r() * 80, y + 110); g.stroke(); }
  }
  return tex(c, rep);
}
function ashlar(base = '#f1e4c6', seed = 4, rep: [number, number] = [2, 2]) {
  const [c, g] = cv(512, 512); const r = rnd(seed);
  g.fillStyle = shadeHex(base, -0.25); g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = -((y / 64) % 2) * 80; x < 512; x += 160) {
    g.fillStyle = shadeHex(base, -0.06 + (r() - 0.5) * 0.06); g.fillRect(x + 2, y + 2, 156, 60);
    g.fillStyle = shadeHex(base, 0.04 + (r() - 0.5) * 0.05); g.fillRect(x + 10, y + 9, 140, 46);
  }
  return tex(c, rep);
}
function veilTex() {
  const [c, g] = cv(256, 512);
  const cols = ['#2f4fa0', '#6a2f8a', '#b8262f', '#2f4fa0', '#6a2f8a', '#b8262f'];
  cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 86, 256, 86); });
  g.strokeStyle = '#f2c94a'; g.lineWidth = 4;
  for (let y = 40; y < 512; y += 86) { g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + (x / 16 % 2) * 8); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; for (let x = 20; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 512); g.stroke(); }
  return tex(c);
}
function vineTex() {
  const [c, g] = cv(512, 128);
  g.clearRect(0, 0, 512, 128);
  g.strokeStyle = '#c98a1e'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= 512; x += 8) g.lineTo(x, 50 + Math.sin(x * 0.03) * 18); g.stroke();
  for (let x = 20; x < 512; x += 40) {
    g.fillStyle = '#f2c94a'; g.strokeStyle = '#8a5a12'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, 30 + Math.sin(x * 0.03) * 18, 16, 10, 0.5, 0, 7); g.fill(); g.stroke();
    for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + 12 + (k % 2) * 9, 70 + Math.sin(x * 0.03) * 18 + Math.floor(k / 2) * 9, 6, 0, 7); g.fill(); g.stroke(); }
  }
  return tex(c);
}
function column(G: THREE.Object3D, x: number, z: number, h: number, r = 0.32, m: THREE.Material, cap: THREE.Material) {
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 16), m); sh.position.set(x, h / 2, z); sh.castShadow = sh.receiveShadow = true; G.add(sh);
  box(G, r * 2.6, 0.22, r * 2.6, cap, x, 0.11, z);
  box(G, r * 2.8, 0.3, r * 2.8, cap, x, h + 0.15, z);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 0.95, 0.3, 16), cap); ring.position.set(x, h - 0.12, z); G.add(ring);
}
function pottedPalm(G: THREE.Object3D, x: number, z: number) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.7, 12), lam({color: '#b8623a'})); pot.position.set(x, 0.35, z); pot.castShadow = true; G.add(pot);
  const lm = lam({color: '#3f8f3a', side: THREE.DoubleSide});
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const l = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.4), lm); l.position.set(x + Math.cos(a) * 0.45, 1.3, z + Math.sin(a) * 0.45); l.rotation.set(0.9 * Math.sin(a), -a, 0.9 * Math.cos(a)); G.add(l); }
}
function scrollRack(G: THREE.Object3D, x: number, z: number, ry = 0) {
  const wood = lam({color: '#8a5a32'}), parch = lam({color: '#f0dcae'});
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; G.add(grp);
  box(grp, 1.6, 1.5, 0.5, wood, 0, 0.75, 0);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 10), parch); s.rotation.x = Math.PI / 2; s.position.set(-0.6 + k * 0.3, 0.35 + row * 0.45, 0.12); grp.add(s); }
}

export const TEACHERS: [number, number][] = [[-1.9, -2.0], [-1.0, -2.75], [1.0, -2.75], [1.9, -2.0]];
export const BOY = {x: 0, z: -1.7};
export const SANCT_Z = -22;
export function buildTempleCourt(glow: THREE.Texture) {
  const G = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), lam({map: limestone(9, [14, 14])})); floor.rotation.x = -Math.PI / 2; floor.position.z = -10; floor.receiveShadow = true; G.add(floor);
  const colM = lam({color: '#f4ead2'}), capM = lam({color: '#e8d6ae'}), gold = lam({color: '#e8b03a', emissive: new THREE.Color('#5a3a00')});
  for (let i = -5; i <= 5; i++) column(G, i * 2.4, -6.5, 6, 0.34, colM, capM);
  for (let j = 0; j < 5; j++) column(G, -13.2, -4.1 + j * 2.4 - 2.4 * 2, 6, 0.34, colM, capM);
  box(G, 28, 0.6, 1.0, capM, 0, 6.6, -6.5);
  box(G, 28, 0.25, 5.0, lam({color: '#9a6a3e'}), 0, 7.0, -8.8);
  for (let i = -6; i <= 6; i++) box(G, 0.18, 0.22, 5.0, lam({color: '#6b4226'}), i * 2.2, 6.82, -8.8);
  box(G, 28, 6.9, 0.5, lam({map: ashlar('#efe2c2', 5, [6, 2])}), 0, 3.45, -11.2);
  const stepM = lam({map: limestone(12, [6, 1], '#f3e6c8')});
  for (let k = 0; k < 6; k++) box(G, 18 - k * 0.6, 0.35, 1.2, stepM, 0, 0.175 + k * 0.35, SANCT_Z + 7.0 - k * 1.2);
  const wallM = lam({map: ashlar('#f6ecd4', 8, [3, 3])});
  box(G, 22, 18, 10, wallM, 0, 9 + 2.1, SANCT_Z - 5);
  box(G, 34, 11, 9, wallM, 0, 5.5 + 2.1, SANCT_Z - 7);
  box(G, 7.0, 11.0, 0.6, gold, 0, 2.1 + 5.5, SANCT_Z + 0.05);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 10.0), lam({map: veilTex(), side: THREE.DoubleSide})); veil.position.set(0, 2.1 + 5.1, SANCT_Z + 0.4); veil.layers.set(NOINK); G.add(veil);
  const vine = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.2), new THREE.MeshLambertMaterial({map: vineTex(), transparent: true, alphaTest: 0.4})); vine.position.set(0, 14.2, SANCT_Z + 0.42); vine.layers.set(NOINK); G.add(vine);
  for (const sx of [-10.5, 10.5]) box(G, 1.0, 18.4, 10.4, capM, sx, 9.2 + 2.1, SANCT_Z - 5);
  box(G, 22.6, 0.8, 10.6, gold, 0, 20.4, SANCT_Z - 5);
  for (let i = -10; i <= 10; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.9, 6), gold); sp.position.set(i, 21.2, SANCT_Z - 0.1); G.add(sp); }
  const benchM = lam({color: '#d9c49a'}), cushion = lam({color: '#2f5ba0'}), cushion2 = lam({color: '#b8262f'});
  for (const [x, z] of TEACHERS) { const ry = Math.atan2(-x, 3.0); box(G, 0.85, 0.42, 0.5, benchM, x - Math.sin(ry) * 0.55, 0.21, z - Math.cos(ry) * 0.55, ry); box(G, 0.8, 0.07, 0.45, x < 0 ? cushion : cushion2, x - Math.sin(ry) * 0.55, 0.45, z - Math.cos(ry) * 0.55, ry); }
  box(G, 0.6, 0.3, 0.45, benchM, BOY.x, 0.15, BOY.z - 0.55);
  const rugM = lam({color: '#a8562e'}); const rug = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), rugM); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.015, -2.2); rug.receiveShadow = true; G.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.65, 32), lam({color: '#f2b92b'})); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, 0.02, -2.2); G.add(rug2);
  scrollRack(G, -4.2, -5.4); scrollRack(G, 4.4, -5.4);
  pottedPalm(G, -6.6, -4.8); pottedPalm(G, 6.8, -4.6); pottedPalm(G, -9.0, 3.0); pottedPalm(G, 9.4, 2.4);
  for (const [x, z] of [[-3.2, -4.6], [3.2, -4.6], [-7.8, -1.0], [7.8, -1.2]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.8, 8), gold); st.position.set(x, 0.9, z); G.add(st);
    const l = makeLamp(glow, 1.1); l.position.set(x, 1.85, z); G.add(l); LAMPS.push(l);
  }
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.8, 0.9, 20), lam({color: '#b87a3a'})); basin.position.set(9.5, 0.45, -3.4); basin.castShadow = true; G.add(basin);
  for (const [x, z, c] of [[-10.5, 0.5, '#b8623a'], [10.8, -0.4, '#2f7f6a'], [-11.2, 1.6, '#c0663a']] as [number, number, string][]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), lam({color: c})); p.scale.set(1, 1.25, 1); p.position.set(x, 0.48, z); p.castShadow = true; G.add(p); }
  const outer = lam({map: ashlar('#ead9b4', 11, [8, 2])});
  box(G, 0.8, 7, 30, outer, -17, 3.5, 0); box(G, 0.8, 7, 30, outer, 17, 3.5, 0);
  box(G, 13, 7, 0.8, outer, -10.5, 3.5, 14); box(G, 13, 7, 0.8, outer, 10.5, 3.5, 14);
  return G;
}

export function buildCityFar(s = 1) {
  const G = new THREE.Group();
  const hill = new THREE.Mesh(new THREE.SphereGeometry(40 * s, 24, 12), lam({color: '#b0a46a'})); hill.scale.y = 0.28; G.add(hill);
  const wallM = lam({color: '#e2cfa4'}), gold = lam({color: '#e8b03a'}), white = lam({color: '#f6ecd4'});
  box(G, 50 * s, 5 * s, 2 * s, wallM, 0, 10 * s, 12 * s);
  for (let i = -4; i <= 4; i++) box(G, 3 * s, 8 * s, 3 * s, wallM, i * 6 * s, 11 * s, 12 * s);
  const r = rnd(5);
  for (let i = 0; i < 26; i++) box(G, (2.5 + r() * 3) * s, (3 + r() * 4) * s, (2.5 + r() * 3) * s, lam({color: ['#e8c99a', '#dcb98a', '#f0dcb4'][i % 3]}), (r() - 0.5) * 44 * s, 11.5 * s, (r() - 0.5) * 20 * s);
  box(G, 22 * s, 3 * s, 16 * s, white, 0, 11.5 * s, -4 * s);
  box(G, 8 * s, 14 * s, 8 * s, white, 0, 17 * s, -6 * s);
  box(G, 8.4 * s, 1 * s, 8.4 * s, gold, 0, 24.5 * s, -6 * s);
  box(G, 3 * s, 6 * s, 0.3 * s, gold, 0, 15 * s, -1.9 * s);
  return G;
}
