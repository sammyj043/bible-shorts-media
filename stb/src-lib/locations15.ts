// Sarah laughs (Genesis 18): Abraham's tent by the oak at the plains of Mamre, built on the locations12 desert
// (bush, sandals and Egypt hidden; the flock stays). Adds: a striped goat-hair tent with an open door (Sarah stands in it),
// a big inked oak with a rug + low bread board under it, a clay hearth with flat cakes, water jar + basin, spare clutter.
import * as THREE from 'three';
import {twoTone} from './shade';
import {NOINK} from './ink';
import {shadeHex} from './paint2';
import {buildDesert, box} from './locations12';

const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
const INK = '#2c1a17';

export const TENT = {x: 0, z: -3.6, w: 5.2, d: 3.6, h: 2.5};
export const DOOR = {x: 0, z: TENT.z + TENT.d / 2 - 0.12};       // Sarah stands just inside the doorway
export const OAK = {x: 4.6, z: -1.4};
export const RUG = {x: 3.6, z: 0.5};
export const ABE = {x: 1.2, z: 0.9};

function tentTex(seed = 2) {
  const S = 512; const [c, g] = cv(S, S); const r = rnd(seed);
  const cols = ['#4a2e22', '#6b4430', '#3a241c', '#c9a678', '#5a3626'];
  let y = 0, k = 0;
  while (y < S) { const h = k % 2 ? 22 : 54 + r() * 20; g.fillStyle = k % 2 ? '#d9b27a' : cols[(k / 2) % 3 | 0]; g.fillRect(0, y, S, h); y += h; k++; }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,210,0.08)'; g.fillRect(r() * S, r() * S, 2 + r() * 6, 1.5); }
  g.strokeStyle = 'rgba(30,15,10,0.6)'; g.lineWidth = 2;
  for (let x = 0; x < S; x += 64 + r() * 30) { g.beginPath(); g.moveTo(x, 0); for (let yy = 0; yy <= S; yy += 32) g.lineTo(x + Math.sin(yy * 0.05 + x) * 3, yy); g.stroke(); }
  return tex(c, [2, 1]);
}
function leafBlobTex(seed = 3, base = '#3f7f34') {
  const [c, g] = cv(256, 256); const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 170; i++) {
    const x = r() * 256, y = r() * 256, a = r() * 6.3, l = 11 + r() * 9;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = r() < 0.5 ? shadeHex(base, 0.24) : shadeHex(base, -0.2);
    g.beginPath(); g.ellipse(0, 0, l, l * 0.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(25,35,15,0.7)'; g.lineWidth = 1.6; g.stroke();
    g.restore();
  }
  return tex(c, [2, 2]);
}
function barkTex() {
  const [c, g] = cv(128, 256); const r = rnd(9);
  g.fillStyle = '#6a4426'; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = 'rgba(30,15,8,0.7)'; g.lineWidth = 3;
  for (let x = 6; x < 128; x += 12 + r() * 8) { g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 20) g.lineTo(x + (r() - 0.5) * 8, y); g.stroke(); }
  return tex(c, [2, 1]);
}
function rugTex() {
  const [c, g] = cv(256, 384);
  g.fillStyle = '#b8322a'; g.fillRect(0, 0, 256, 384);
  g.fillStyle = '#f2c14a'; g.fillRect(14, 14, 228, 356); g.fillStyle = '#b8322a'; g.fillRect(26, 26, 204, 332);
  g.fillStyle = '#2f5ba0'; for (let y = 60; y < 340; y += 56) { g.beginPath(); g.moveTo(128, y - 22); g.lineTo(160, y); g.lineTo(128, y + 22); g.lineTo(96, y); g.closePath(); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(14, 14, 228, 356);
  return tex(c);
}

export function buildMamre() {
  const G = buildDesert();
  const U = G.userData as any;
  U.bush.visible = false; U.sandals.visible = false; U.E.visible = false;

  // ---- the tent ----
  const T = new THREE.Group(); T.position.set(TENT.x, 0, TENT.z); G.add(T);
  const cloth = lam({map: tentTex(2), side: THREE.DoubleSide});
  const cloth2 = lam({map: tentTex(5), side: THREE.DoubleSide});
  const {w, d, h} = TENT;
  // roof: two sloped panels with a low ridge (Bedouin-style, wide and flat)
  const roofW = Math.hypot(w / 2, 0.5);
  for (const sd of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(roofW + 0.4, d + 0.5, 6, 4), cloth);
    const pp = p.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin((pp.getY(i) / (d + 0.5)) * Math.PI * 3) * 0.05);
    p.geometry.computeVertexNormals();
    p.rotation.set(-Math.PI / 2, 0, 0); p.rotateY(sd * Math.atan2(0.5, w / 2));
    p.position.set(sd * (w / 4 + 0.1), h + 0.25 - 0.25, 0); p.castShadow = p.receiveShadow = true; T.add(p);
  }
  // back + side walls
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cloth2); back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; T.add(back);
  for (const sd of [-1, 1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(d, h), cloth2); s.rotation.y = Math.PI / 2; s.position.set(sd * w / 2, h / 2, 0); s.castShadow = s.receiveShadow = true; T.add(s); }
  // front wall with a doorway 1.5 m wide, the flap rolled up above it
  const DW = 1.5;
  const fw = (w - DW) / 2;
  for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(fw, h), cloth2); f.position.set(sd * (DW / 2 + fw / 2), h / 2, d / 2); f.castShadow = f.receiveShadow = true; T.add(f); }
  const lintel = new THREE.Mesh(new THREE.PlaneGeometry(DW, 0.35), cloth2); lintel.position.set(0, h - 0.17, d / 2); T.add(lintel);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, DW + 0.2, 10), lam({color: '#5a3626'})); roll.rotation.z = Math.PI / 2; roll.position.set(0, h - 0.36, d / 2 + 0.12); roll.castShadow = true; T.add(roll);
  // dim warm interior: floor rug, cushions, pots, a lamp glow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, d - 0.2), lam({map: rugTex()})); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; T.add(floor);
  for (const [x, z, c] of [[-1.6, -1.2, '#c2453f'], [1.5, -1.3, '#2f5ba0'], [1.9, 0.2, '#f2b92b']] as [number, number, string][]) { const cu = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), lam({color: c})); cu.scale.set(1.2, 0.45, 0.9); cu.position.set(x, 0.18, z); cu.castShadow = true; T.add(cu); }
  const potM = lam({color: '#b8623a'});
  for (const [x, z, s] of [[-2.0, 0.6, 0.32], [-1.7, -0.3, 0.26], [2.1, -0.9, 0.3]] as [number, number, number][]) { const p = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), potM); p.scale.y = 1.25; p.position.set(x, s, z); p.castShadow = true; T.add(p); }
  // poles + guy ropes
  const poleM = lam({color: '#7a5030'});
  for (const [x, z] of [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [-DW / 2, d / 2], [DW / 2, d / 2]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h + 0.1, 6), poleM); p.position.set(x, (h + 0.1) / 2, z); p.castShadow = true; T.add(p); }
  const ropeM = new THREE.LineBasicMaterial({color: INK});
  for (const [x, z, ex, ez] of [[-w / 2, d / 2, -w / 2 - 1.4, d / 2 + 1.0], [w / 2, d / 2, w / 2 + 1.4, d / 2 + 1.0], [-w / 2, -d / 2, -w / 2 - 1.4, -d / 2 - 1.0], [w / 2, -d / 2, w / 2 + 1.4, -d / 2 - 1.0]]) {
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, h, z), new THREE.Vector3(ex, 0.05, ez)]), ropeM); T.add(ln);
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.3, 5), poleM); peg.position.set(ex, 0.1, ez); T.add(peg);
  }

  // ---- the oak (the tree of v4/v8) ----
  const bark = lam({map: barkTex()});
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 3.4, 10), bark); tr.position.set(OAK.x, 1.7, OAK.z); tr.rotation.z = -0.06; tr.castShadow = true; G.add(tr);
  for (const [dx, dz, a] of [[-0.9, 0.1, 0.8], [0.9, -0.2, -0.7], [0.1, 0.8, 0.5], [0.2, -0.9, -0.5]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.17, 2.0, 7), bark); b.position.set(OAK.x + dx * 0.6, 3.6, OAK.z + dz * 0.6); b.rotation.set(dz * 0.7, 0, -dx * 0.8 + a * 0); b.castShadow = true; G.add(b); }
  const lm1 = lam({map: leafBlobTex(3, '#3a7a32')}), lm2 = lam({map: leafBlobTex(8, '#4a8a3a')});
  const lr = rnd(44);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, rr = k < 4 ? 0.4 : 1.4 + lr() * 0.9;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 + lr() * 0.5, 2), k % 2 ? lm1 : lm2);
    m.position.set(OAK.x + Math.cos(a) * rr, 4.3 + lr() * 1.1 + (k < 4 ? 0.9 : 0), OAK.z + Math.sin(a) * rr * 0.8); m.scale.y = 0.78; m.castShadow = true; m.receiveShadow = true; G.add(m);
  }
  // roots
  for (let k = 0; k < 5; k++) { const a = k * 1.3; const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 1.0, 6), bark); r.position.set(OAK.x + Math.cos(a) * 0.5, 0.12, OAK.z + Math.sin(a) * 0.5); r.rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3); G.add(r); }
  // rug + low board with bread, butter bowl, milk jug under the tree
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), lam({map: rugTex()})); rug.rotation.set(-Math.PI / 2, 0, 0.25); rug.position.set(RUG.x, 0.05, RUG.z - 0.6); rug.receiveShadow = true; G.add(rug);
  const board = box(G, 1.1, 0.12, 0.6, lam({color: '#8a5a32'}), RUG.x + 0.3, 0.22, RUG.z - 1.0, 0.25);
  for (const lx of [-0.45, 0.45]) box(G, 0.08, 0.18, 0.5, lam({color: '#6a4426'}), RUG.x + 0.3 + lx, 0.09, RUG.z - 1.0 + lx * 0.25, 0.25);
  board.castShadow = true;
  const breadM = lam({color: '#d9a04a'});
  for (const [dx, dz] of [[-0.25, -0.05], [0.05, 0.1], [0.35, -0.05]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.05, 16), breadM); b.position.set(RUG.x + 0.3 + dx, 0.31, RUG.z - 1.0 + dz); b.castShadow = true; G.add(b); }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam({color: '#2f7f6a', side: THREE.DoubleSide})); bowl.position.set(RUG.x + 0.75, 0.42, RUG.z - 0.95); G.add(bowl);
  const jug = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), lam({color: '#c0663a'})); jug.scale.y = 1.5; jug.position.set(RUG.x - 0.3, 0.5, RUG.z - 1.1); jug.castShadow = true; G.add(jug);

  // ---- hearth (Sarah's cakes on the hot stones) at the tent's left front ----
  const HX = -2.4, HZ = TENT.z + d / 2 + 0.9;
  const stM = lam({color: '#8a6a5a'});
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12 + (k % 3) * 0.03, 1), stM); s.position.set(HX + Math.cos(a) * 0.42, 0.08, HZ + Math.sin(a) * 0.36); s.castShadow = true; G.add(s); }
  const ember = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 0.55, 0.15)})); ember.rotation.x = -Math.PI / 2; ember.position.set(HX, 0.06, HZ); ember.layers.set(NOINK); G.add(ember);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18), lam({color: '#3a3030'})); plate.position.set(HX, 0.2, HZ); G.add(plate);
  for (const [dx, dz] of [[-0.12, 0.05], [0.13, -0.06]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.04, 14), breadM); b.position.set(HX + dx, 0.24, HZ + dz); G.add(b); }
  // water jar + basin by the door (water for their feet)
  const jar = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), potM); jar.scale.y = 1.5; jar.position.set(2.0, 0.42, TENT.z + d / 2 + 0.5); jar.castShadow = true; G.add(jar);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.16, 18), lam({color: '#9a5a34'})); basin.position.set(RUG.x - 1.2, 0.09, RUG.z + 0.6); basin.castShadow = true; G.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.36, 18), new THREE.MeshLambertMaterial({color: '#5ab0d8'})); water.rotation.x = -Math.PI / 2; water.position.set(RUG.x - 1.2, 0.17, RUG.z + 0.6); G.add(water);
  // sacks + a second smaller tent behind for depth
  const sackM = lam({color: '#c9a678'});
  for (const [x, z] of [[-3.1, -1.4], [-3.5, -2.0], [2.9, -1.6]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), sackM); s.scale.set(1, 1.3, 0.9); s.position.set(x, 0.36, z); s.castShadow = true; G.add(s); }
  const T2 = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.0, 4, 1, true), cloth); T2.position.set(-7.5, 1.0, -9); T2.rotation.y = 0.5; T2.castShadow = true; G.add(T2);
  const T3 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.7, 4, 1, true), cloth2); T3.position.set(9, 0.85, -10); T3.rotation.y = 0.2; T3.castShadow = true; G.add(T3);

  G.userData = {...U, ember};
  return G;
}
