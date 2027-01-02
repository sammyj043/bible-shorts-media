// Hand-painted Canvas2D textures for the 3D world (seeded, deterministic).
import * as THREE from 'three';

const rnd = (s: number) => {
  let x = s >>> 0 || 1;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
};
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1]) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  return t;
};
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};

export function planks(base = '#b5753d', seam = '#3a1f10', n = 8, seed = 3, rep: [number, number] = [1, 1]) {
  const [c, g] = canvas(1024, 1024);
  const r = rnd(seed);
  const w = 1024 / n;
  for (let i = 0; i < n; i++) {
    const k = (r() - 0.5) * 0.16;
    g.fillStyle = shadeHex(base, k);
    g.fillRect(i * w, 0, w, 1024);
    // grain
    g.strokeStyle = shadeHex(base, -0.3);
    g.globalAlpha = 0.55;
    for (let j = 0; j < 9; j++) {
      g.lineWidth = 1 + r() * 2;
      const x = i * w + 8 + r() * (w - 16);
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= 1024; y += 64) g.lineTo(x + Math.sin(y / 90 + j) * 4, y);
      g.stroke();
    }
    g.globalAlpha = 1;
    // butt joints
    let y = r() * 300;
    while (y < 1024) {
      g.fillStyle = seam; g.fillRect(i * w, y, w, 5);
      g.fillStyle = '#2a160b'; g.beginPath(); g.arc(i * w + 14, y + 18, 4, 0, 7); g.arc(i * w + w - 14, y + 18, 4, 0, 7); g.fill();
      y += 300 + r() * 400;
    }
    g.fillStyle = seam; g.fillRect(i * w, 0, 9, 1024);
    g.fillStyle = 'rgba(255,240,210,0.18)'; g.fillRect(i * w + 9, 0, 4, 1024);
  }
  return tex(c, rep);
}

export function sailcloth(seed = 5) {
  const [c, g] = canvas(1024, 1024);
  const r = rnd(seed);
  g.fillStyle = '#efe2c2'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? 'rgba(160,120,70,0.10)' : 'rgba(255,255,255,0.08)';
    g.fillRect(i * 114, 0, 114, 1024);
    g.strokeStyle = 'rgba(110,80,40,0.45)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(i * 114, 0); g.lineTo(i * 114, 1024); g.stroke();
  }
  // patches
  for (let k = 0; k < 3; k++) {
    const x = 100 + r() * 700, y = 150 + r() * 650, w = 90 + r() * 80;
    g.fillStyle = '#d9c39a'; g.fillRect(x, y, w, w * 0.8);
    g.setLineDash([10, 8]); g.strokeStyle = '#7a5a30'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, w * 0.8 - 12); g.setLineDash([]);
  }
  // red band
  g.fillStyle = '#b8402f'; g.fillRect(0, 430, 1024, 70);
  return tex(c);
}

export function crate(seed = 9) {
  const [c, g] = canvas(512, 512);
  const r = rnd(seed);
  g.fillStyle = '#c48a4a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = shadeHex('#c48a4a', (r() - 0.5) * 0.15); g.fillRect(0, i * 102, 512, 98);
    g.fillStyle = '#5a3418'; g.fillRect(0, i * 102 + 98, 512, 4);
  }
  g.fillStyle = '#8f5a2b';
  g.fillRect(0, 0, 512, 46); g.fillRect(0, 466, 512, 46); g.fillRect(0, 0, 46, 512); g.fillRect(466, 0, 46, 512);
  g.save(); g.translate(256, 256); g.rotate(Math.PI / 4); g.fillRect(-340, -24, 680, 48); g.restore();
  g.strokeStyle = '#3a1f10'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 506);
  return tex(c);
}

export function barrel(seed = 11) {
  const [c, g] = canvas(512, 512);
  const r = rnd(seed);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = shadeHex('#a8642e', (r() - 0.5) * 0.2); g.fillRect(i * 43, 0, 43, 512);
    g.fillStyle = '#4a2810'; g.fillRect(i * 43, 0, 3, 512);
  }
  for (const y of [70, 236, 402]) { g.fillStyle = '#3d3a40'; g.fillRect(0, y, 512, 40); g.fillStyle = '#6a6670'; g.fillRect(0, y + 4, 512, 8); }
  return tex(c);
}

export function rope() {
  const [c, g] = canvas(64, 256);
  g.fillStyle = '#c9a66b'; g.fillRect(0, 0, 64, 256);
  g.strokeStyle = '#7a5a30'; g.lineWidth = 6;
  for (let y = -64; y < 320; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 30); g.stroke(); }
  return tex(c, [1, 8]);
}

export function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
