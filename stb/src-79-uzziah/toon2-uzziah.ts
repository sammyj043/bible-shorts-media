// "Bean" character style (toon2-water base, for Naaman: + leprosy spots, crested helmet, fists / bow poses).
// Drawn with Canvas2D onto a 600x1000 card, soles at y = 975, centre x = 300.
export const CW = 600, CH = 1000, SOLE = 975;
export const INK2 = '#2c1a17';

export type Costume = {
  body: string; body2?: string; stripes?: boolean; long?: number; belt?: string; sash?: string; cape?: string;
  wrap?: string; hair?: string; beard?: string; goatee?: string; mustache?: string; cap?: string; bandana?: string; hood?: string; skin?: string;
  scale?: number; fur?: string; old?: boolean; lashes?: boolean; spots?: number; helm?: string; plume?: string; nemes?: string; circlet?: string; crown?: string; wild?: boolean; torn?: boolean; brow?: number;
};

export type Pose2 = {fa: [number, number]; ba: [number, number]; fl: [number, number]; bl: [number, number]; lean: number; head: number; drop?: number};
const P = (o: Partial<Pose2>): Pose2 => ({fa: [12, 4], ba: [-12, -4], fl: [5, -2], bl: [-5, 2], lean: 0, head: 0, ...o});
export const POSES2: Record<string, Pose2> = {
  stand: P({}),
  point: P({fa: [84, 92], lean: 3}),
  pointUp: P({fa: [150, 168]}),
  armsUp: P({fa: [128, 160], ba: [-128, -160], head: -4}),
  cheer: P({fa: [150, 175], ba: [-150, -175], head: -5}),
  shrug: P({fa: [32, 118], ba: [-32, -118], head: 4}),
  cross: P({fa: [30, 112], ba: [26, 106], head: -2}),
  hold: P({fa: [50, 115], ba: [42, 108]}),
  grip: P({fa: [35, 100], ba: [-30, -95], lean: 5, fl: [14, 0], bl: [-16, 0]}),
  scared: P({fa: [40, 150], ba: [-40, -150], lean: -5, head: -3}),
  wave: P({fa: [140, 175], ba: [-12, -4]}),
  sit: P({fl: [88, 4], bl: [82, 0], fa: [40, 60], ba: [-10, 20], drop: 185}),
  sitHold: P({fl: [88, 4], bl: [82, 0], fa: [50, 115], ba: [42, 108], drop: 185}),
  sitReach: P({fl: [88, 4], bl: [82, 0], fa: [98, 96], ba: [-14, -6], lean: 6, drop: 185}),
  pray: P({fa: [28, 172], ba: [-28, -172], head: 12}),
  kneel: P({fl: [60, -90], bl: [55, -90], fa: [62, 100], ba: [50, 95], lean: 16, head: 12, drop: 268}),
  bless: P({fa: [120, 150], ba: [-120, -150], head: -2}),
  give: P({fa: [88, 70], ba: [-12, -4], lean: 6, head: 4}),
  cower: P({fa: [60, 170], ba: [-60, -170], lean: 14, head: 16, fl: [20, -10], bl: [-14, 4], drop: 40}),
  reach: P({fa: [98, 96], ba: [-14, -6], lean: 10, head: 6}),
  reachUp: P({fa: [150, 158], ba: [-60, -120], head: -8, lean: -3}),
  welcome: P({fa: [70, 100], ba: [-70, -100], head: 2}),
  // Naaman
  fists: P({fa: [38, -30], ba: [-38, 30], fl: [12, -2], bl: [-12, 2], lean: -3, head: -3}),   // furious, fists at the hips
  plead: P({fa: [70, 120], ba: [-60, -120], lean: 8, head: 6}),                             // servant: hands out, begging
  hands: P({fa: [55, 160], ba: [-55, -160], head: -6}),                                     // looks at his own hands (healed)
  hold2: P({fa: [70, 140], ba: [-70, -140]}),                                                 // holding reins high
  cradle: P({fa: [62, 118], ba: [48, 112], head: 10}),                                      // baby in both arms, looking down
  hush: P({fa: [62, 118], ba: [48, 112], head: 12, lean: 4}),
  kneelReach: P({fl: [60, -90], bl: [55, -90], fa: [96, 100], ba: [80, 96], lean: 18, head: 10, drop: 268}),
  peek: P({fa: [70, 150], ba: [-12, -4], lean: 6, head: 4}),
  // Jacob (Genesis 32)
  wrestle: P({fa: [72, 96], ba: [58, 90], fl: [16, -4], bl: [-22, 4], lean: 12, head: 6}),          // grappling, both arms forward
  touch: P({fa: [62, 84], ba: [-14, -6], lean: 6, head: 8}),                                       // one hand reaches low (the hip)
  hurt: P({fa: [-8, 70], ba: [-30, -60], fl: [24, 14], bl: [-8, 2], lean: -8, head: -6, drop: 24}), // hand on the hip, buckling
  limp: P({fa: [-6, 66], ba: [-20, -10], fl: [22, 12], bl: [-6, 2], lean: -5, head: 3, drop: 16}),
};

export type Face2 = 'neutral' | 'smug' | 'worried' | 'scared' | 'yell' | 'grin' | 'laugh' | 'angry' | 'sleep' | 'shock' | 'sad' | 'determined' | 'calm' | 'giggle';

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (deg: number, len: number): [number, number] => [Math.sin(rad(deg)) * len, Math.cos(rad(deg)) * len];

export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const R = 150;
const TW = 196, TH = 340;
const LEG = 370;
const UP = 125, FORE = 120;
const LW = 10.5;
const OUT = 7.5;

// leprosy blotches (head coords), fixed so they never jump between frames
const SPOTS: [number, number, number, number][] = [[-70, -40, 26, 18], [62, 30, 22, 16], [-30, 70, 18, 13], [88, -50, 16, 12], [-95, 30, 14, 20], [20, -78, 20, 12], [40, 82, 14, 10]];

export type DrawOut = {hand: [number, number]; hand2: [number, number]};
export function drawChar(ctx: CanvasRenderingContext2D, c: Costume, pose: Pose2, face: Face2, t: number, seed = 0, motion = 'none', look = 0, item = '', talk = 0, _blanket = ''): DrawOut {
  ctx.clearRect(0, 0, CW, CH);
  ctx.save();
  const sc = (c.scale ?? 1) * 0.9;
  ctx.translate(CW / 2, SOLE);
  ctx.scale(sc, sc);
  ctx.translate(-CW / 2, -SOLE);
  const cx = CW / 2;
  const q: Pose2 = JSON.parse(JSON.stringify(pose));
  let bob = 0;
  const ph = t * Math.PI * 2;
  if (motion === 'panic') {
    const j = Math.sin(ph * 4.5 + seed) * 14;
    q.fa = [q.fa[0] + j, q.fa[1] - j];
    q.ba = [q.ba[0] - j, q.ba[1] + j];
    bob = Math.abs(Math.sin(ph * 4.5 + seed)) * 7;
  } else if (motion === 'walk' || motion === 'stomp') {
    const sp = motion === 'stomp' ? 2.6 : 1.8;
    const s = Math.sin(ph * sp + seed);
    q.fl = [24 * s, 24 * s - 22 * Math.max(0, -Math.cos(ph * sp + seed))];
    q.bl = [-24 * s, -24 * s - 22 * Math.max(0, Math.cos(ph * sp + seed))];
    if (pose === POSES2.stand) { q.fa = [-14 * s, -14 * s + 6]; q.ba = [14 * s, 14 * s + 6]; }
    bob = Math.abs(Math.cos(ph * sp + seed)) * (motion === 'stomp' ? 12 : 9);
  } else if (motion === 'flail') {
    const j = Math.sin(ph * 3.5 + seed) * 22;
    q.fa = [q.fa[0] + j, q.fa[1] + j * 0.6]; q.ba = [q.ba[0] - j, q.ba[1] - j * 0.6];
    q.fl = [10 + j * 0.8, -10]; q.bl = [-10 - j * 0.8, 10];
    bob = Math.sin(ph * 3.5 + seed) * 6;
  } else if (motion === 'shiver') {
    bob = Math.sin(ph * 9 + seed) * 2;
    q.lean += Math.sin(ph * 11) * 1.2;
  } else if (motion === 'shake') {
    bob = Math.sin(ph * 6 + seed) * 3;
    q.fa = [q.fa[0] + Math.sin(ph * 6) * 10, q.fa[1]]; q.ba = [q.ba[0] - Math.sin(ph * 6) * 10, q.ba[1]];
  } else {
    bob = Math.sin(ph * 0.45 + seed) * 2.5;
  }
  const hipY = SOLE - LEG - bob + (q.drop ?? 0);
  const long = c.long ?? 0;
  const tBot = Math.min(hipY + 40 + long * 125, SOLE - 8);
  const tTop = hipY + 40 - TH;

  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK2; ctx.fillStyle = INK2;
  if (c.cape) {
    ctx.fillStyle = shade(c.cape, -0.18);
    ctx.beginPath();
    ctx.moveTo(cx - TW * 0.42, tTop + 40);
    ctx.bezierCurveTo(cx - TW * 0.9, tTop + 220, cx - TW * 0.85, SOLE - 60, cx - TW * 0.7, SOLE - 25);
    ctx.lineTo(cx + TW * 0.2, SOLE - 30); ctx.lineTo(cx + TW * 0.35, tTop + 40); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
  }
  const leg = (dx: number, a: [number, number], back: boolean) => {
    const r: [number, number] = [cx + dx, hipY];
    const v1 = dir(a[0], LEG * 0.5), j: [number, number] = [r[0] + v1[0], r[1] + v1[1]];
    const v2 = dir(a[1], LEG * 0.5), e: [number, number] = [j[0] + v2[0], j[1] + v2[1]];
    ctx.lineWidth = LW; ctx.strokeStyle = back ? shade(INK2, 0.08) : INK2;
    ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.quadraticCurveTo(j[0] + 3, j[1], e[0], e[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(e[0] - 2, e[1]); ctx.quadraticCurveTo(e[0] + 10, e[1] + 4, e[0] + 22, e[1] - 2); ctx.stroke();
  };
  leg(-34, q.bl, true); leg(34, q.fl, false);

  ctx.save();
  ctx.translate(cx, hipY); ctx.rotate(rad(q.lean * 0.6)); ctx.translate(-cx, -hipY);
  const shY = tTop + 80;
  const arm = (side: number, a: [number, number]) => {
    const r: [number, number] = [cx + side * (TW / 2 - 14), shY];
    const v1 = dir(a[0], UP), j: [number, number] = [r[0] + v1[0], r[1] + v1[1]];
    const v2 = dir(a[1], FORE), e: [number, number] = [j[0] + v2[0], j[1] + v2[1]];
    ctx.lineWidth = LW; ctx.strokeStyle = INK2;
    ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.quadraticCurveTo(j[0], j[1], e[0], e[1]); ctx.stroke();
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(e[0], e[1], 10, 0, Math.PI * 2); ctx.fill();
    if (c.wild) { const L2 = Math.hypot(v2[0], v2[1]) || 1, ux = v2[0] / L2, uy = v2[1] / L2; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const sp of [-0.55, 0, 0.55]) { const ax = ux * Math.cos(sp) - uy * Math.sin(sp), ay = ux * Math.sin(sp) + uy * Math.cos(sp); ctx.beginPath(); ctx.moveTo(e[0] + ax * 8, e[1] + ay * 8); ctx.quadraticCurveTo(e[0] + ax * 22 - ay * 4, e[1] + ay * 22 + ax * 4, e[0] + ax * 30 - ay * 10, e[1] + ay * 30 + ax * 10); ctx.stroke(); } ctx.lineWidth = LW; }
    return e;
  };
  const toCanvas = (p: [number, number]): [number, number] => { const m = ctx.getTransform(); const r = m.transformPoint(new DOMPoint(p[0], p[1])); return [r.x, r.y]; };
  const backHand = arm(-1, q.ba);
  const backHandC = toCanvas(backHand);

  const body = c.body;
  const hw = TW / 2;
  const flare = long * 22;
  const capsule = () => {
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.86, tTop + hw * 0.7);
    ctx.bezierCurveTo(cx - hw * 0.86, tTop - hw * 0.08, cx + hw * 0.86, tTop - hw * 0.08, cx + hw * 0.86, tTop + hw * 0.7);
    ctx.bezierCurveTo(cx + hw * 1.0, tTop + TH * 0.45, cx + hw + flare, tBot - hw * 0.9, cx + hw * 0.98 + flare, tBot - hw * 0.55);
    ctx.bezierCurveTo(cx + hw * 0.95 + flare, tBot + 6, cx - hw * 0.95 - flare, tBot + 6, cx - hw * 0.98 - flare, tBot - hw * 0.55);
    ctx.bezierCurveTo(cx - hw - flare, tBot - hw * 0.9, cx - hw * 1.0, tTop + TH * 0.45, cx - hw * 0.86, tTop + hw * 0.7);
    ctx.closePath();
  };
  capsule(); ctx.fillStyle = body; ctx.fill();
  ctx.save(); capsule(); ctx.clip();
  const L = cx - hw - flare - 10, Wd = TW + flare * 2 + 20;
  if (c.stripes && c.body2) { ctx.fillStyle = c.body2; for (let y = tTop + 30; y < tBot; y += 52) ctx.fillRect(L, y, Wd, 24); }
  if (c.body2 && !c.stripes) {
    ctx.fillStyle = c.body2;
    ctx.beginPath(); ctx.moveTo(cx - 30, tTop - 5); ctx.lineTo(cx, tTop + 130); ctx.lineTo(cx + 30, tTop - 5); ctx.closePath(); ctx.fill();
  }
  if (c.fur) {
    // hairy animal-skin tunic: rows of little ink-edged tufts
    ctx.strokeStyle = shade(c.fur, -0.35); ctx.lineWidth = 4; ctx.lineCap = 'round';
    let r = 0;
    for (let y = tTop + 20; y < tBot + 10; y += 34, r++) for (let x = L + (r % 2) * 18; x < L + Wd; x += 36) {
      ctx.fillStyle = (r + Math.round(x / 36)) % 3 ? c.fur : shade(c.fur, 0.15);
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.quadraticCurveTo(x - 6, y + 22, x, y + 26); ctx.quadraticCurveTo(x + 6, y + 22, x + 12, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  if (c.sash) {
    ctx.fillStyle = c.sash;
    ctx.fillRect(cx - 24, tTop - 10, 22, TH + 200); ctx.fillRect(cx + 6, tTop - 10, 22, TH + 200);
    ctx.fillStyle = shade(c.sash, -0.3); for (let y = tTop + 90; y < tBot; y += 110) ctx.fillRect(cx - 30, y, 64, 10);
  }
  if (c.belt) {
    ctx.fillStyle = c.belt; ctx.fillRect(L, hipY - 20, Wd, 26);
    ctx.fillStyle = shade(c.belt, -0.25); ctx.fillRect(L, hipY + 2, Wd, 4);
  }
  const sg = ctx.createLinearGradient(cx - hw, 0, cx + hw + flare, 0);
  sg.addColorStop(0, 'rgba(255,255,255,0.10)'); sg.addColorStop(0.45, 'rgba(255,255,255,0)'); sg.addColorStop(0.7, 'rgba(25,8,20,0.06)'); sg.addColorStop(1, 'rgba(25,8,20,0.26)');
  ctx.fillStyle = sg; ctx.fillRect(L, tTop - 20, Wd, tBot - tTop + 40);
  ctx.restore();
  capsule(); ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
  if (c.torn) {
    // the robe ripped from the neckline down the chest: a jagged gap showing the under-tunic, two hanging flaps
    const zz: [number, number][] = [[cx - 4, tTop - 4], [cx + 14, tTop + 30], [cx - 12, tTop + 62], [cx + 16, tTop + 96], [cx - 8, tTop + 132], [cx + 10, tTop + 168], [cx + 2, tTop + 196]];
    ctx.save(); capsule(); ctx.clip();
    ctx.fillStyle = c.body2 ?? '#f1e2c0';
    ctx.beginPath(); ctx.moveTo(cx - 34, tTop - 10); zz.forEach(([x, y], i) => ctx.lineTo(x - 38 + (i % 2) * 14, y)); ctx.lineTo(cx + 2, tTop + 215);
    for (let i = zz.length - 1; i >= 0; i--) ctx.lineTo(zz[i][0] + 40 - (i % 2) * 14, zz[i][1]); ctx.lineTo(cx + 46, tTop - 10); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = INK2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = shade(body, -0.4); ctx.lineWidth = 5;
    for (const sgn of [-1, 1]) for (let i = 1; i < zz.length; i += 2) { ctx.beginPath(); ctx.moveTo(zz[i][0] + sgn * 40, zz[i][1]); ctx.lineTo(zz[i][0] + sgn * 58, zz[i][1] + 12); ctx.stroke(); }
    ctx.restore();
  }

  // ---- head ----
  const hx = cx + Math.sin(rad(q.head)) * 6 + look * 4;
  const hy = tTop - R * 0.66;
  ctx.save();
  ctx.translate(hx, hy); ctx.rotate(rad(q.head * 0.5));
  if (c.wrap) {
    ctx.fillStyle = shade(c.wrap, -0.14);
    ctx.beginPath(); ctx.moveTo(-R * 0.85, -R * 0.1); ctx.quadraticCurveTo(-R * 1.25, R * 0.55, -R * 1.02, R * 1.15); ctx.lineTo(-R * 0.55, R * 0.45); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
  }
  const hoodPath = () => {
    ctx.beginPath(); ctx.moveTo(0, -R * 1.42);
    ctx.bezierCurveTo(R * 0.7, -R * 1.25, R * 1.25, -R * 0.6, R * 1.2, R * 0.2);
    ctx.bezierCurveTo(R * 1.18, R * 0.85, R * 0.7, R * 1.1, 0, R * 1.1);
    ctx.bezierCurveTo(-R * 0.7, R * 1.1, -R * 1.18, R * 0.85, -R * 1.2, R * 0.2);
    ctx.bezierCurveTo(-R * 1.25, -R * 0.6, -R * 0.7, -R * 1.25, 0, -R * 1.42); ctx.closePath();
  };
  if (c.hood) { hoodPath(); ctx.fillStyle = shade(c.hood, -0.2); ctx.fill(); ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke(); }
  const headPath = () => {
    ctx.beginPath(); ctx.moveTo(0, -R);
    ctx.bezierCurveTo(R * 0.56, -R, R, -R * 0.58, R, 0);
    ctx.bezierCurveTo(R, R * 0.6, R * 0.55, R * 0.94, 0, R * 0.95);
    ctx.bezierCurveTo(-R * 0.55, R * 0.94, -R, R * 0.6, -R, 0);
    ctx.bezierCurveTo(-R, -R * 0.58, -R * 0.56, -R, 0, -R); ctx.closePath();
  };
  if ((c.circlet || c.lashes) && c.hair) { ctx.fillStyle = c.hair; ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.3); ctx.bezierCurveTo(-R * 1.25, R * 0.4, -R * 1.2, R * 1.2, -R * 0.9, R * 1.45); ctx.lineTo(R * 0.9, R * 1.45); ctx.bezierCurveTo(R * 1.2, R * 1.2, R * 1.25, R * 0.4, R * 0.95, -R * 0.3); ctx.closePath(); ctx.fill(); ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke(); }
  if (c.wild && c.hair) {
    // hair grown like eagles' feathers: a shaggy mane of long feather spikes behind the head
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI * 1.05 + (i / 14) * Math.PI * 1.6 - Math.PI * 0.18, len = R * (1.55 + 0.35 * Math.sin(i * 2.7)), w = 0.2;
      const bx = Math.cos(a) * R * 0.6, by = Math.sin(a) * R * 0.6 + R * 0.15, tx = Math.cos(a) * len, ty = Math.sin(a) * len + R * 0.35 + (Math.sin(a) > 0 ? R * 0.4 : 0);
      ctx.fillStyle = i % 2 ? c.hair : shade(c.hair, 0.18);
      ctx.beginPath(); ctx.moveTo(Math.cos(a - w) * R * 0.7, Math.sin(a - w) * R * 0.7 + R * 0.15); ctx.quadraticCurveTo(bx * 1.6 + 6, by * 1.6, tx, ty); ctx.quadraticCurveTo(bx * 1.6 - 6, by * 1.6 + 8, Math.cos(a + w) * R * 0.7, Math.sin(a + w) * R * 0.7 + R * 0.15); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = INK2; ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = shade(c.hair, -0.3); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo((bx + tx) / 2, (by + ty) / 2); ctx.stroke();
    }
  }
  const skin = c.skin ?? '#fbf8f5';
  headPath(); ctx.fillStyle = skin; ctx.fill();
  ctx.save(); headPath(); ctx.clip();
  const hg = ctx.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.5, -R * 0.1, -R * 0.1, R * 1.35);
  hg.addColorStop(0, 'rgba(60,30,60,0)'); hg.addColorStop(0.72, 'rgba(60,30,60,0.02)'); hg.addColorStop(1, 'rgba(60,30,60,0.17)');
  ctx.fillStyle = hg; ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
  if (c.spots && c.spots > 0.01) {
    ctx.globalAlpha = Math.min(1, c.spots);
    for (const [x, y, rx, ry] of SPOTS) {
      ctx.fillStyle = '#d9b7b0'; ctx.beginPath(); ctx.ellipse(x, y, rx + 4, ry + 4, 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2e6e2'; ctx.beginPath(); ctx.ellipse(x - 2, y - 2, rx, ry, 0.4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(150,90,90,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, rx + 4, ry + 4, 0.4, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (c.hair) {
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.moveTo(-R - 5, -R * 0.05); ctx.bezierCurveTo(-R * 0.9, -R * 1.3, R * 0.9, -R * 1.3, R + 5, -R * 0.15);
    ctx.bezierCurveTo(R * 0.5, -R * 0.62, -R * 0.2, -R * 0.82, -R * 0.55, -R * 0.4); ctx.closePath(); ctx.fill();
  }
  if (c.beard) {
    ctx.fillStyle = c.beard;
    ctx.beginPath(); ctx.moveTo(-R, R * 0.18); ctx.bezierCurveTo(-R * 0.8, R * 0.32, -R * 0.55, R * 0.62, 0, R * 0.64);
    ctx.bezierCurveTo(R * 0.55, R * 0.62, R * 0.8, R * 0.32, R, R * 0.18); ctx.lineTo(R, R * 1.1); ctx.lineTo(-R, R * 1.1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  headPath(); ctx.lineWidth = OUT + 0.5; ctx.strokeStyle = INK2; ctx.stroke();
  if (c.wild && c.beard) {
    // long ragged beard hanging over the chest
    ctx.fillStyle = c.beard; ctx.beginPath(); ctx.moveTo(-R * 0.92, R * 0.3);
    for (let i = 0; i <= 8; i++) { const x = -R * 0.8 + (i / 8) * R * 1.6; ctx.lineTo(x, R * (1.55 + (i % 2 ? 0.35 : 0) + 0.15 * Math.sin(i * 1.9))); }
    ctx.lineTo(R * 0.92, R * 0.3); ctx.bezierCurveTo(R * 0.5, R * 0.62, -R * 0.5, R * 0.62, -R * 0.92, R * 0.3); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
  }
  if (c.goatee) {
    ctx.fillStyle = c.goatee;
    ctx.beginPath(); ctx.moveTo(-14, R * 0.86); ctx.quadraticCurveTo(0, R * 1.35, 6, R * 1.38); ctx.quadraticCurveTo(10, R * 1.1, 16, R * 0.86); ctx.closePath(); ctx.fill();
  }
  if (c.wrap) {
    ctx.fillStyle = c.wrap;
    ctx.beginPath(); ctx.moveTo(-R - 8, -R * 0.12); ctx.bezierCurveTo(-R * 0.98, -R * 1.42, R * 0.98, -R * 1.42, R + 8, -R * 0.12);
    ctx.bezierCurveTo(R * 0.62, -R * 0.5, -R * 0.62, -R * 0.5, -R - 8, -R * 0.12); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.strokeStyle = shade(c.wrap, -0.22); ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(-R * 0.97, -R * 0.24); ctx.bezierCurveTo(-R * 0.5, -R * 0.56, R * 0.5, -R * 0.56, R * 0.97, -R * 0.24); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-R * 0.6, -R * 0.95); ctx.bezierCurveTo(-R * 0.2, -R * 1.12, R * 0.3, -R * 1.1, R * 0.6, -R * 0.92); ctx.stroke();
  }
  if (c.nemes) {
    // striped royal headcloth with lappets down to the shoulders + gold band + cobra
    const nm = c.nemes;
    const nPath = () => { ctx.beginPath(); ctx.moveTo(-R - 14, -R * 0.2); ctx.bezierCurveTo(-R * 1.0, -R * 1.5, R * 1.0, -R * 1.5, R + 14, -R * 0.2);
      ctx.lineTo(R + 34, R * 1.25); ctx.lineTo(R * 0.72, R * 1.25); ctx.lineTo(R * 0.86, -R * 0.12); ctx.bezierCurveTo(R * 0.5, -R * 0.46, -R * 0.5, -R * 0.46, -R * 0.86, -R * 0.12);
      ctx.lineTo(-R * 0.72, R * 1.25); ctx.lineTo(-R - 34, R * 1.25); ctx.closePath(); };
    nPath(); ctx.fillStyle = '#f2c94a'; ctx.fill();
    ctx.save(); nPath(); ctx.clip(); ctx.fillStyle = nm;
    for (let y = -R * 1.6; y < R * 1.4; y += 34) ctx.fillRect(-R * 1.4, y, R * 2.8, 17);
    ctx.restore();
    nPath(); ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.fillStyle = '#e8b84a'; ctx.beginPath(); ctx.roundRect(-R - 10, -R * 0.36, R * 2 + 20, 28, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8b84a'; ctx.beginPath(); ctx.moveTo(-10, -R * 0.36); ctx.quadraticCurveTo(-16, -R * 0.75, 4, -R * 0.82); ctx.quadraticCurveTo(18, -R * 0.7, 10, -R * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (c.crown) {
    // pointed gold king's crown with red jewels (sits higher on a `brow` costume so the forehead shows)
    if (c.brow !== undefined) { ctx.save(); ctx.translate(0, -30); }
    ctx.fillStyle = c.crown; ctx.strokeStyle = INK2; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-R * 0.78, -R * 0.62);
    const pts = [[-R * 0.84, -R * 1.25], [-R * 0.45, -R * 0.92], [-R * 0.05, -R * 1.42], [R * 0.38, -R * 0.92], [R * 0.82, -R * 1.25], [R * 0.82, -R * 0.62]];
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.bezierCurveTo(R * 0.4, -R * 0.5, -R * 0.4, -R * 0.5, -R * 0.78, -R * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d8283a'; for (const x of [-R * 0.42, 0, R * 0.42]) { ctx.beginPath(); ctx.arc(x, -R * 0.68, 9, 0, 7); ctx.fill(); ctx.stroke(); }

    if (c.brow !== undefined) ctx.restore();
  }
  if (c.circlet) {
    ctx.fillStyle = c.circlet; ctx.strokeStyle = INK2; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.42); ctx.bezierCurveTo(-R * 0.5, -R * 0.72, R * 0.5, -R * 0.72, R * 0.95, -R * 0.42);
    ctx.lineTo(R * 0.93, -R * 0.3); ctx.bezierCurveTo(R * 0.5, -R * 0.6, -R * 0.5, -R * 0.6, -R * 0.93, -R * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3fb8c8'; ctx.beginPath(); ctx.arc(8, -R * 0.6, 11, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (c.helm) {
    // crested bronze helmet with a red plume
    if (c.plume) {
      ctx.fillStyle = c.plume;
      ctx.beginPath(); ctx.moveTo(-R * 0.15, -R * 1.18);
      ctx.bezierCurveTo(-R * 0.6, -R * 1.9, R * 0.9, -R * 2.0, R * 1.25, -R * 0.95);
      ctx.bezierCurveTo(R * 0.8, -R * 1.45, R * 0.3, -R * 1.4, R * 0.15, -R * 1.15); ctx.closePath(); ctx.fill();
      ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
      ctx.strokeStyle = shade(c.plume, -0.3); ctx.lineWidth = 4;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-R * 0.05 + k * 18, -R * 1.25); ctx.lineTo(R * 0.1 + k * 30, -R * 1.6 + k * 6); ctx.stroke(); }
    }
    ctx.fillStyle = c.helm;
    ctx.beginPath(); ctx.moveTo(-R - 10, -R * 0.22); ctx.bezierCurveTo(-R * 0.95, -R * 1.5, R * 0.95, -R * 1.5, R + 10, -R * 0.22); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.fillStyle = shade(c.helm, -0.22);
    ctx.beginPath(); ctx.roundRect(-R - 12, -R * 0.36, R * 2 + 24, 30, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-R * 0.4, -R * 0.85, 26, 12, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2b92b'; for (const x of [-R * 0.7, -R * 0.25, R * 0.25, R * 0.7]) { ctx.beginPath(); ctx.arc(x, -R * 0.21, 6, 0, 7); ctx.fill(); }
  }
  if (c.cap) {
    ctx.fillStyle = c.cap;
    ctx.beginPath(); ctx.moveTo(-R - 6, -R * 0.28); ctx.bezierCurveTo(-R * 0.9, -R * 1.45, R * 0.9, -R * 1.45, R + 6, -R * 0.28); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.fillStyle = shade(c.cap, -0.18);
    ctx.beginPath(); ctx.roundRect(-R - 8, -R * 0.38, R * 2 + 16, 30, 10); ctx.fill(); ctx.stroke();
  }
  if (c.bandana) {
    ctx.fillStyle = c.bandana;
    ctx.beginPath(); ctx.moveTo(-R - 4, -R * 0.24); ctx.bezierCurveTo(-R * 0.82, -R * 1.36, R * 0.82, -R * 1.36, R + 4, -R * 0.24);
    ctx.bezierCurveTo(R * 0.5, -R * 0.5, -R * 0.5, -R * 0.5, -R - 4, -R * 0.24); ctx.closePath(); ctx.fill();
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
  }
  drawFace(ctx, face, t, seed, c, look, talk);
  if (c.brow && c.brow > 0.01) {
    // leprosy rising on the forehead (2 Chronicles 26:19): pale patches with a sore pink rim
    const fx = 10 + look * 10, k = Math.min(1, c.brow);
    const P: [number, number, number, number][] = [[fx - 34, -86, 30, 17], [fx + 30, -92, 24, 14], [fx + 2, -74, 15, 10], [fx - 70, -60, 13, 10], [fx + 68, -64, 12, 9], [fx + 84, 30, 13, 10]];
    P.forEach(([x, y, rx, ry], i) => {
      const s = Math.min(1, Math.max(0, k * 1.6 - i * 0.12));
      if (s <= 0) return;
      ctx.globalAlpha = s;
      ctx.fillStyle = '#e6a8a0'; ctx.beginPath(); ctx.ellipse(x, y, rx * s + 5, ry * s + 5, 0.25, 0, 7); ctx.fill();
      ctx.fillStyle = '#fbf4ee'; ctx.beginPath(); ctx.ellipse(x - 2, y - 1, rx * s, ry * s, 0.25, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(170,80,80,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, rx * s + 5, ry * s + 5, 0.25, 0, 7); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  if (c.hood) {
    hoodPath(); ctx.ellipse(6, R * 0.04, R * 0.8, R * 0.86, 0, 0, Math.PI * 2, true);
    ctx.fillStyle = c.hood; ctx.fill('evenodd');
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; hoodPath(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6, R * 0.04, R * 0.8, R * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  const hand = arm(1, q.fa);
  const handC = toCanvas(hand);
  if (item === 'baby' || item === 'babyCry' || item === 'basket') {
    const mx = (hand[0] + backHand[0]) / 2, my = (hand[1] + backHand[1]) / 2 - 18;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(-0.18); ctx.lineWidth = 6; ctx.strokeStyle = INK2;
    if (item === 'basket') {
      ctx.fillStyle = '#c9a05a'; ctx.beginPath(); ctx.ellipse(0, 0, 92, 46, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 92, 46, 0, 0, 7); ctx.clip();
      ctx.strokeStyle = '#8a6a32'; ctx.lineWidth = 4; for (let x = -100; x < 100; x += 16) { ctx.beginPath(); ctx.moveTo(x, -50); ctx.lineTo(x + 14, 50); ctx.stroke(); }
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(-100, 14, 200, 40);
      ctx.restore();
      ctx.strokeStyle = INK2; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 92, 46, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#b08a48'; ctx.beginPath(); ctx.ellipse(0, -22, 80, 16, 0, 0, 7); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#f3ead8'; ctx.beginPath(); ctx.ellipse(18, 0, 66, 38, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c9b48e'; ctx.lineWidth = 4; for (const x of [0, 26, 52]) { ctx.beginPath(); ctx.moveTo(x, -34); ctx.quadraticCurveTo(x + 10, 0, x, 34); ctx.stroke(); }
      ctx.strokeStyle = INK2; ctx.lineWidth = 6;
      ctx.fillStyle = '#f6d9c4'; ctx.beginPath(); ctx.arc(-44, -6, 32, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f3ead8'; ctx.beginPath(); ctx.arc(-44, -6, 36, Math.PI * 0.9, Math.PI * 1.9); ctx.lineTo(-44, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (item === 'babyCry') {
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-60, -2); ctx.lineTo(-50, 2); ctx.moveTo(-38, -2); ctx.lineTo(-28, 2); ctx.stroke();
        ctx.fillStyle = INK2; ctx.beginPath(); ctx.ellipse(-44, 12, 8 + Math.abs(Math.sin(t * 9)) * 3, 7 + Math.abs(Math.sin(t * 9)) * 4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#7fd4ff'; ctx.beginPath(); ctx.ellipse(-62, 8 + ((t * 40) % 16), 4, 7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-26, 8 + ((t * 40 + 8) % 16), 4, 7, 0, 0, 7); ctx.fill();
      } else {
        ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-55, -4, 6, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(-33, -4, 6, 0.2, Math.PI - 0.2); ctx.stroke();
        ctx.beginPath(); ctx.arc(-44, 10, 5, 0.3, Math.PI - 0.3); ctx.stroke();
        ctx.fillStyle = 'rgba(240,120,120,0.45)'; ctx.beginPath(); ctx.arc(-62, 6, 6, 0, 7); ctx.arc(-26, 6, 6, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
  if (item === 'purse') {
    ctx.save(); ctx.translate(hand[0], hand[1] - 10); ctx.lineWidth = 6; ctx.strokeStyle = INK2;
    ctx.fillStyle = '#8a5a32'; ctx.beginPath(); ctx.moveTo(-26, -20); ctx.quadraticCurveTo(-40, 30, 0, 34); ctx.quadraticCurveTo(40, 30, 26, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c94a'; for (const [x, y] of [[-10, -26], [8, -30], [0, -20]]) { ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  if (item === 'bowl' || item === 'bowlEmpty') {
    // clay bowl of red lentil stew, held at the hand, with curling steam
    ctx.save(); ctx.translate(hand[0] - 34, hand[1] - 14); ctx.scale(1.15, 1.15); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    ctx.fillStyle = '#b8623a'; ctx.beginPath(); ctx.moveTo(-62, -6); ctx.quadraticCurveTo(-58, 46, 0, 48); ctx.quadraticCurveTo(58, 46, 62, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(-30, 14, 10, 18, 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = item === 'bowl' ? '#d8321e' : '#7a3a22'; ctx.beginPath(); ctx.ellipse(0, -6, 62, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (item === 'bowl') {
      ctx.fillStyle = '#f07a3a'; for (const [x, y] of [[-26, -8], [-6, -3], [16, -9], [32, -4], [-38, -3], [4, -11]]) { ctx.beginPath(); ctx.ellipse(x, y, 6, 3.5, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const ph = t * 2.2 + k * 2.1; const x0 = -26 + k * 26; ctx.globalAlpha = 0.55 + 0.35 * Math.sin(ph);
        ctx.beginPath(); ctx.moveTo(x0, -22); ctx.bezierCurveTo(x0 + 14 * Math.sin(ph), -48, x0 - 14 * Math.sin(ph), -70, x0 + 6 * Math.sin(ph * 0.7), -96); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  if (item === 'bread' || item === 'meat') {
    // a round flat loaf, or a roast leg with a bone, held at the hand
    ctx.save(); ctx.translate(hand[0] - 20, hand[1] - 12); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    if (item === 'bread') {
      ctx.fillStyle = '#d99a4e'; ctx.beginPath(); ctx.ellipse(0, 0, 46, 30, -0.15, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a5222'; ctx.lineWidth = 5; for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(dx - 8, -14); ctx.lineTo(dx + 8, 10); ctx.stroke(); }
    } else {
      ctx.fillStyle = '#f2ead8'; ctx.beginPath(); ctx.roundRect(18, -8, 40, 14, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(60, -8, 9, 0, 7); ctx.arc(60, 8, 9, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a8442a'; ctx.beginPath(); ctx.ellipse(-6, 0, 40, 28, 0.2, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,180,0.4)'; ctx.beginPath(); ctx.ellipse(-16, -10, 12, 6, 0.3, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  if (item === 'bow') {
    // hunter's bow held upright in the front hand, string toward the body
    ctx.save(); ctx.translate(hand[0] + 4, hand[1]); ctx.lineCap = 'round';
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14, -150); ctx.lineTo(-14, 150); ctx.stroke();
    ctx.strokeStyle = INK2; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(-14, -150); ctx.quadraticCurveTo(46, 0, -14, 150); ctx.stroke();
    ctx.strokeStyle = '#a8662e'; ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = '#3a2214'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(14, 14); ctx.stroke();
    ctx.restore();
  }
  if (item === 'censer') {
    // a gold fire pan on a short handle, held up in front of the chest, glowing coals + incense smoke (2 Chronicles 26:19)
    const hx = hand[0], hy = hand[1];
    ctx.save(); ctx.lineCap = 'round'; ctx.translate(hx - 150, hy + 95); ctx.scale(1.35, 1.35); ctx.translate(-hx, -hy);
    const bx = hand[0] - 70, by = hand[1] - 100;
    ctx.strokeStyle = INK2; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(bx + 20, by + 22); ctx.stroke();
    ctx.strokeStyle = '#e8b03a'; ctx.lineWidth = 9; ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = INK2; ctx.fillStyle = '#f2c23a';
    ctx.beginPath(); ctx.moveTo(bx - 50, by - 6); ctx.quadraticCurveTo(bx, by + 52, bx + 50, by - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.ellipse(bx, by - 6, 42, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd24a'; for (const dx of [-20, 2, 22]) { ctx.beginPath(); ctx.arc(bx + dx, by - 8, 7, 0, 7); ctx.fill(); }
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.6 + i / 3) % 1; const sy = by - 24 - ph * 130, sx = bx + Math.sin(t * 2 + i * 2) * 14 * (0.4 + ph);
      ctx.globalAlpha = 0.6 * Math.sin(ph * Math.PI); ctx.fillStyle = '#f4f0ea'; ctx.beginPath(); ctx.arc(sx, sy, 14 + ph * 20, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(70,60,80,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy, 10 + ph * 14, 0.4, 2.4); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.restore();
  }
  if (item === 'sceptre') {
    // golden sceptre held out from the front hand, knob at the far end
    ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(-0.55); ctx.lineCap = 'round';
    ctx.strokeStyle = INK2; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(150, 0); ctx.stroke();
    ctx.strokeStyle = '#f2c23a'; ctx.lineWidth = 11; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.fillStyle = '#f7d04a'; ctx.beginPath(); ctx.arc(162, 0, 22, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d8321e'; ctx.beginPath(); ctx.arc(162, 0, 8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(155, -8, 5, 0, 7); ctx.fill();
    ctx.restore();
  }
  if (item === 'scroll') {
    // the king's decree: an open scroll with lines and a red wax seal, held low in front of the body
    const mx = (hand[0] + backHand[0]) / 2, my = (hand[1] + backHand[1]) / 2 + 40;
    ctx.save(); ctx.translate(mx, my); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    ctx.fillStyle = '#f4e6c4'; ctx.beginPath(); ctx.rect(-70, -56, 140, 112); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a46a'; for (const x of [-78, 78]) { ctx.beginPath(); ctx.roundRect(x - 10, -64, 20, 128, 9); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = '#6a5038'; ctx.lineWidth = 4; for (let y = -38; y <= 18; y += 14) { ctx.beginPath(); ctx.moveTo(-52, y); ctx.lineTo(52 - ((y + 38) % 28), y); ctx.stroke(); }
    ctx.strokeStyle = INK2; ctx.lineWidth = 5; ctx.fillStyle = '#c0222a'; ctx.beginPath(); ctx.arc(30, 36, 15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (item === 'ring') {
    ctx.save(); ctx.translate(hand[0] + 6, hand[1] - 26); ctx.lineWidth = 6; ctx.strokeStyle = INK2;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.stroke(); ctx.strokeStyle = '#f2c23a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.stroke();
    ctx.fillStyle = '#3a8ad8'; ctx.strokeStyle = INK2; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, -22, 12, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (item === 'cup') {
    ctx.save(); ctx.translate(hand[0], hand[1] - 30); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round'; ctx.fillStyle = '#f2c23a';
    ctx.beginPath(); ctx.moveTo(-30, -34); ctx.quadraticCurveTo(-30, 10, 0, 12); ctx.quadraticCurveTo(30, 10, 30, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-6, 12, 12, 22); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 36, 22, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a1428'; ctx.beginPath(); ctx.ellipse(0, -34, 30, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (item === 'hammer') {
    ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(-0.9 + Math.sin(t * 9) * 0.35); ctx.lineCap = 'round';
    ctx.strokeStyle = INK2; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -95); ctx.stroke();
    ctx.strokeStyle = '#a8743e'; ctx.lineWidth = 8; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.fillStyle = '#8a8f9a'; ctx.beginPath(); ctx.roundRect(-34, -120, 68, 30, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (item === 'plank' || item === 'stone' || item === 'idol') {
    const mx = (hand[0] + backHand[0]) / 2, my = (hand[1] + backHand[1]) / 2 - 10;
    ctx.save(); ctx.translate(mx, my); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    if (item === 'plank') {
      ctx.rotate(-0.12); ctx.fillStyle = '#c08a4e'; ctx.beginPath(); ctx.rect(-170, -18, 340, 36); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; for (const y of [-6, 7]) { ctx.beginPath(); ctx.moveTo(-150, y); ctx.bezierCurveTo(-60, y - 5, 40, y + 5, 150, y); ctx.stroke(); }
    } else if (item === 'stone') {
      ctx.fillStyle = '#d9c6a0'; ctx.beginPath(); ctx.roundRect(-62, -50, 124, 86, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9a8460'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -20); ctx.lineTo(-10, -6); ctx.lineTo(-18, 18); ctx.stroke();
    } else {
      // a small gold idol held out at arm's length
      ctx.fillStyle = '#e8b03a'; ctx.beginPath(); ctx.moveTo(-26, 40); ctx.lineTo(-18, -40); ctx.lineTo(18, -40); ctx.lineTo(26, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -62, 22, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -78); ctx.lineTo(-30, -100); ctx.lineTo(-10, -84); ctx.moveTo(22, -78); ctx.lineTo(30, -100); ctx.lineTo(10, -84); ctx.stroke();
      ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(-8, -64, 4, 0, 7); ctx.arc(8, -64, 4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  if (item === 'spear' || item === 'spearS') {
    // a tall spear held upright in the front hand (point up), optional round shield on the back arm
    if (item === 'spearS') {
      ctx.save(); ctx.translate(backHand[0] - 6, backHand[1] - 20); ctx.lineWidth = 7; ctx.strokeStyle = INK2;
      ctx.fillStyle = '#b8262f'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e8b03a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 56, 0, 7); ctx.stroke();
      ctx.fillStyle = '#f2c23a'; ctx.strokeStyle = INK2; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    const top = Math.max(70, hand[1] - 300);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = INK2; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(hand[0], top + 40); ctx.lineTo(hand[0], SOLE - 4); ctx.stroke();
    ctx.strokeStyle = '#9a6a3a'; ctx.lineWidth = 8; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.fillStyle = '#e4ebf2';
    ctx.beginPath(); ctx.moveTo(hand[0], top - 46); ctx.lineTo(hand[0] + 18, top + 18); ctx.lineTo(hand[0], top + 44); ctx.lineTo(hand[0] - 18, top + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8b03a'; ctx.beginPath(); ctx.roundRect(hand[0] - 12, top + 40, 24, 16, 5); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (item === 'crownH') {
    // a gold crown held up between both hands
    const mx = (hand[0] + backHand[0]) / 2, my = Math.min(hand[1], backHand[1]) - 10;
    ctx.save(); ctx.translate(mx, my); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round'; ctx.fillStyle = '#f2c23a';
    ctx.beginPath(); ctx.moveTo(-62, 26); ctx.lineTo(-62, -22); ctx.lineTo(-36, 0); ctx.lineTo(-14, -34); ctx.lineTo(0, -6); ctx.lineTo(14, -34); ctx.lineTo(36, 0); ctx.lineTo(62, -22); ctx.lineTo(62, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d8321e'; for (const x of [-30, 0, 30]) { ctx.beginPath(); ctx.arc(x, 12, 7, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-40, 6, 8, 4, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  if (item === 'staff') {
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = INK2; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(hand[0], hand[1] - 200); ctx.lineTo(hand[0], SOLE - 4); ctx.stroke();
    ctx.strokeStyle = '#9a6a3a'; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
  return {hand: handC, hand2: backHandC};
}

function drawFace(ctx: CanvasRenderingContext2D, face: Face2, t: number, seed: number, c: Costume, look: number, talk = 0) {
  const fx = 10 + look * 10;
  const ey = -R * 0.13, ex = R * 0.29;
  const L = fx - ex, Rr = fx + ex;
  const per = 2.3 + ((seed * 37) % 10) / 7;
  const blink = (t + seed * 0.37) % per < 0.1 && !['sleep', 'shock', 'scared', 'laugh'].includes(face);
  ctx.strokeStyle = INK2; ctx.fillStyle = INK2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const EYE = '#2a1712';
  const stroke = (pts: number[][], w = 9) => {
    ctx.lineWidth = w; ctx.strokeStyle = INK2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    else for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  };
  const brow = (x: number, y: number, tilt: number, len = R * 0.34) => {
    const x0 = x - len / 2, x1 = x + len / 2, y0 = y - tilt, y1 = y + tilt;
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x, (y0 + y1) / 2 - 12, x1, y1); ctx.quadraticCurveTo(x, (y0 + y1) / 2 + 4, x0, y0); ctx.fill();
  };
  const eye = (x: number, lid = 0.32, rx = R * 0.1, ry = R * 0.13) => {
    if (blink) return stroke([[x - rx - 2, ey + 2], [x, ey + 8], [x + rx + 2, ey + 2]], 8);
    ctx.beginPath(); ctx.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = EYE; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + rx * 0.35, ey - ry * 0.35, rx * 0.28, 0, 7); ctx.fill();
    if (c.lashes) { const sd = x < fx ? -1 : 1; stroke([[x + sd * rx * 0.7, ey - ry * 0.75], [x + sd * (rx + 12), ey - ry - 8]], 6); stroke([[x + sd * rx * 0.2, ey - ry * 0.95], [x + sd * (rx * 0.5 + 6), ey - ry - 14]], 6); }
    if (lid > 0) {
      const ly = ey - ry + ry * 2 * lid;
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, ey, rx + 3, ry + 3, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = c.skin ?? '#fbf8f5'; ctx.fillRect(x - rx - 6, ey - ry - 6, rx * 2 + 12, ly - (ey - ry) + 6);
      ctx.restore();
      stroke([[x - rx - 6, ly + 2], [x, ly - 3], [x + rx + 6, ly + 1]], 9);
    }
  };
  const roundEye = (x: number, r = R * 0.16) => {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, ey, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.fillStyle = EYE; ctx.beginPath(); ctx.arc(x + 3, ey + 2, r * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 6, ey - 2, r * 0.12, 0, 7); ctx.fill();
  };
  const smileEye = (x: number) => stroke([[x - R * 0.11, ey + 6], [x, ey - 10], [x + R * 0.11, ey + 6]], 9);
  const mouthCrescent = (w: number, depth: number, y = R * 0.27, x = fx + 8) => {
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + depth * 2, x + w / 2, y - depth * 0.4); ctx.quadraticCurveTo(x, y + depth * 0.7, x - w / 2, y); ctx.fill();
  };
  const teeth = (w: number, h: number, y = R * 0.26, x = fx + 6) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y + 8, x + w / 2, y);
    ctx.quadraticCurveTo(x + w * 0.42, y + h, x, y + h); ctx.quadraticCurveTo(x - w * 0.42, y + h, x - w / 2, y); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.stroke();
    stroke([[x - w * 0.45, y + h * 0.45], [x + w * 0.45, y + h * 0.45]], 3.5);
    for (let k = -2; k <= 2; k++) stroke([[x + (k * w) / 6, y + 4], [x + (k * w) / 6, y + h - 3]], 3.5);
  };
  const mustache = () => {
    if (!c.mustache) return;
    ctx.fillStyle = c.mustache;
    ctx.beginPath(); ctx.moveTo(fx + 6, R * 0.12);
    ctx.bezierCurveTo(fx - 30, R * 0.04, fx - 56, R * 0.2, fx - 64, R * 0.1);
    ctx.bezierCurveTo(fx - 54, R * 0.3, fx - 20, R * 0.26, fx + 6, R * 0.2);
    ctx.bezierCurveTo(fx + 32, R * 0.26, fx + 66, R * 0.3, fx + 76, R * 0.1);
    ctx.bezierCurveTo(fx + 66, R * 0.2, fx + 40, R * 0.04, fx + 6, R * 0.12); ctx.fill();
  };
  const angryMouth = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = INK2; ctx.beginPath();
    ctx.moveTo(x - w, y + h * 0.8); ctx.quadraticCurveTo(x, y - h * 0.45, x + w, y + h * 0.8);
    ctx.quadraticCurveTo(x, y + h * 1.12, x - w, y + h * 0.8); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(x - w, y + h * 0.78, w * 2, h * 0.3); ctx.restore();
  };
  const browY = ey - R * 0.3;
  if (c.old) { for (const x of [L, Rr]) { const sd = x < fx ? -1 : 1; stroke([[x - 16, ey + R * 0.2], [x, ey + R * 0.25], [x + 16, ey + R * 0.2]], 4); stroke([[x + sd * R * 0.2, ey - 6], [x + sd * R * 0.29, ey - 12]], 4); stroke([[x + sd * R * 0.2, ey + 4], [x + sd * R * 0.3, ey + 6]], 4); } stroke([[fx - R * 0.42, R * 0.16], [fx - R * 0.36, R * 0.34]], 4); stroke([[fx + R * 0.46, R * 0.16], [fx + R * 0.4, R * 0.34]], 4); }
  if (talk > 0.04) {
    const angry = face === 'yell' || face === 'angry';
    if (angry) { brow(L, browY + 12, 15); brow(Rr, browY + 12, -15); } else if (face === 'worried' || face === 'sad' || face === 'scared') { brow(L, browY - 2, -9); brow(Rr, browY - 2, 9); } else { brow(L, browY, 1); brow(Rr, browY - 2, -2); }
    eye(L, angry ? 0.34 : 0.28); eye(Rr, angry ? 0.34 : 0.28);
    mustache();
    if (angry || face === 'worried' || face === 'sad' || face === 'scared') { angryMouth(fx + 6, R * 0.22, 26 + talk * 16, 14 + talk * 44); return; }
    const x = fx + 6, y = R * 0.24, h = 10 + talk * 52, w = 30 + talk * 16;
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 6, x + w, y); ctx.quadraticCurveTo(x + w * 0.85, y + h, x, y + h); ctx.quadraticCurveTo(x - w * 0.85, y + h, x - w, y); ctx.fill();
    if (h > 24) { ctx.fillStyle = '#fff'; ctx.fillRect(x - w * 0.75, y + 1, w * 1.5, 9); ctx.fillStyle = '#c8505e'; ctx.beginPath(); ctx.ellipse(x, y + h - 9, w * 0.45, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  switch (face) {
    case 'smug': brow(L, browY + 4, 2); brow(Rr, browY - 6, -6); eye(L, 0.42); eye(Rr, 0.42); mustache(); mouthCrescent(R * 0.3, 7); break;
    case 'calm': brow(L, browY + 2, 0); brow(Rr, browY + 2, 0); eye(L, 0.4); eye(Rr, 0.4); mustache(); mouthCrescent(R * 0.26, 5); break;
    case 'worried': brow(L, browY - 2, -9); brow(Rr, browY - 2, 9); eye(L, 0.12); eye(Rr, 0.12); mustache(); stroke([[fx - 22, R * 0.34], [fx, R * 0.26], [fx + 26, R * 0.33]], 8); break;
    case 'sad': brow(L, browY + 2, -8); brow(Rr, browY + 2, 8); eye(L, 0.38); eye(Rr, 0.38); mustache(); stroke([[fx - 24, R * 0.36], [fx + 2, R * 0.27], [fx + 26, R * 0.36]], 8); break;
    case 'scared': brow(L, browY - 12, -8); brow(Rr, browY - 12, 8); roundEye(L); roundEye(Rr); mustache(); ctx.fillStyle = INK2; ctx.beginPath(); ctx.ellipse(fx + 6, R * 0.34, 24, 15, 0, 0, Math.PI * 2); ctx.fill(); break;
    case 'shock': brow(L, browY - 16, -2); brow(Rr, browY - 16, 2); roundEye(L, R * 0.18); roundEye(Rr, R * 0.18); mustache(); ctx.fillStyle = INK2; ctx.beginPath(); ctx.ellipse(fx + 6, R * 0.38, 15, 22, 0, 0, Math.PI * 2); ctx.fill(); break;
    case 'yell': brow(L, browY + 12, 15); brow(Rr, browY + 12, -15); eye(L, 0.25); eye(Rr, 0.25); mustache(); angryMouth(fx + 6, R * 0.2, 40, 50); break;
    case 'grin': brow(L, browY + 2, 3); brow(Rr, browY - 4, -4); eye(L, 0.45); eye(Rr, 0.45); mustache(); teeth(R * 0.62, R * 0.3); break;
    case 'giggle': brow(L, browY - 6, -4); brow(Rr, browY - 6, 4); smileEye(L); smileEye(Rr); mustache(); mouthCrescent(R * 0.34, 10); break;
    case 'laugh': brow(L, browY - 4, -3); brow(Rr, browY - 4, 3); smileEye(L); smileEye(Rr); mustache(); teeth(R * 0.55, R * 0.32); break;
    case 'angry': brow(L, browY + 10, 12); brow(Rr, browY + 10, -12); eye(L, 0.36); eye(Rr, 0.36); mustache(); stroke([[fx - 22, R * 0.36], [fx + 4, R * 0.28], [fx + 28, R * 0.36]], 9); break;
    case 'determined': brow(L, browY + 6, 6); brow(Rr, browY + 6, -6); eye(L, 0.3); eye(Rr, 0.3); mustache(); stroke([[fx - 20, R * 0.31], [fx + 26, R * 0.29]], 8); break;
    case 'sleep':
      stroke([[L - 16, ey], [L, ey + 10], [L + 16, ey]], 8); stroke([[Rr - 16, ey], [Rr, ey + 10], [Rr + 16, ey]], 8);
      mustache(); ctx.fillStyle = INK2; ctx.beginPath(); ctx.ellipse(fx + 6, R * 0.33, 8 + Math.sin(t * 3) * 2, 10, 0, 0, Math.PI * 2); ctx.fill(); break;
    default: brow(L, browY, 1); brow(Rr, browY - 2, -2); eye(L, 0.3); eye(Rr, 0.3); mustache(); stroke([[fx - 14, R * 0.31], [fx + 6, R * 0.34], [fx + 24, R * 0.3]], 8);
  }
}
