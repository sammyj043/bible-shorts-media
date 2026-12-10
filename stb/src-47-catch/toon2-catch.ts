// "Bean" character style (base toon2.ts, trimmed for the Walking-on-water episode: sailors, oar, + reach / sink / rebuke poses).
// Drawn with Canvas2D onto a 600x1000 card, soles at y = 975, centre x = 300.
export const CW = 600, CH = 1000, SOLE = 975;
export const INK2 = '#2c1a17';

export type Costume = {
  body: string; body2?: string; stripes?: boolean; long?: number; belt?: string; sash?: string; cape?: string;
  wrap?: string; hair?: string; beard?: string; goatee?: string; mustache?: string; cap?: string; bandana?: string; hood?: string; skin?: string;
  scale?: number; lashes?: boolean;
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
  row: P({fl: [88, 4], bl: [82, 0], fa: [75, 55], ba: [70, 50], lean: 8, drop: 185}),
  pray: P({fa: [28, 172], ba: [-28, -172], head: 12}),
  thumb: P({fa: [150, -150], ba: [-12, -4], head: -4}),
  shake: P({fa: [70, 75], ba: [60, 70], lean: 14, head: 10}),
  kneel: P({fl: [60, -90], bl: [55, -90], fa: [62, 100], ba: [50, 95], lean: 16, head: 12, drop: 268}),
  bless: P({fa: [120, 150], ba: [-120, -150], head: -2}),
  give: P({fa: [88, 70], ba: [-12, -4], lean: 6, head: 4}),
  cower: P({fa: [60, 170], ba: [-60, -170], lean: 14, head: 16, fl: [20, -10], bl: [-14, 4], drop: 40}),
  climb: P({fa: [150, 170], ba: [-150, -178], fl: [50, -30], bl: [-8, 4], head: -6}),
  // walking on water
  reach: P({fa: [98, 96], ba: [-14, -6], lean: 10, head: 6}),          // arm stretched out to catch / to be caught
  reachUp: P({fa: [150, 158], ba: [-60, -120], head: -8, lean: -3}),   // sinking: one hand up for help
  balance: P({fa: [88, 100], ba: [-88, -100], fl: [14, -4], bl: [-14, 4], head: 2}), // arms out like a tightrope walker
  step: P({fa: [40, 70], ba: [-40, -70], fl: [30, 10], bl: [-20, 6], lean: 4}),
  welcome: P({fa: [70, 100], ba: [-70, -100], head: 2}),                // open arms, "Come"
  // catch of fish
  haul: P({fa: [62, 30], ba: [52, 22], lean: -10, fl: [18, 2], bl: [-20, 6], head: -4}),          // pulling a heavy net
  wash: P({fa: [70, 140], ba: [56, 130], lean: 20, head: 14, fl: [22, -14], bl: [-12, 8]}),      // bent over, rinsing the net
  sitTeach: P({fl: [88, 4], bl: [82, 0], fa: [118, 150], ba: [-10, 20], drop: 185}),
  sitPoint: P({fl: [88, 4], bl: [82, 0], fa: [84, 92], ba: [-10, 20], drop: 185, lean: 3}),
};

export type Face2 = 'neutral' | 'smug' | 'worried' | 'scared' | 'yell' | 'grin' | 'laugh' | 'angry' | 'sleep' | 'shock' | 'sad' | 'determined' | 'calm';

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
  } else if (motion === 'walk') {
    const s = Math.sin(ph * 1.8 + seed);
    q.fl = [24 * s, 24 * s - 22 * Math.max(0, -Math.cos(ph * 1.8 + seed))];
    q.bl = [-24 * s, -24 * s - 22 * Math.max(0, Math.cos(ph * 1.8 + seed))];
    if (pose === POSES2.stand) { q.fa = [-14 * s, -14 * s + 6]; q.ba = [14 * s, 14 * s + 6]; }
    bob = Math.abs(Math.cos(ph * 1.8 + seed)) * 9;
  } else if (motion === 'flail') {
    const j = Math.sin(ph * 3.5 + seed) * 22;
    q.fa = [q.fa[0] + j, q.fa[1] + j * 0.6]; q.ba = [q.ba[0] - j, q.ba[1] - j * 0.6];
    q.fl = [10 + j * 0.8, -10]; q.bl = [-10 - j * 0.8, 10];
    bob = Math.sin(ph * 3.5 + seed) * 6;
  } else if (motion === 'shiver') {
    bob = Math.sin(ph * 9 + seed) * 2;
    q.lean += Math.sin(ph * 11) * 1.2;
  } else {
    bob = Math.sin(ph * 0.45 + seed) * 2.5;
  }
  if (motion === 'row') { const r = Math.sin(t * Math.PI * 2 * 0.9 + seed); q.fa = [q.fa[0] + r * 25, q.fa[1] + r * 30]; q.ba = [q.ba[0] + r * 25, q.ba[1] + r * 30]; q.lean += r * 8; }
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
  const skin = c.skin ?? '#fbf8f5';
  headPath(); ctx.fillStyle = skin; ctx.fill();
  ctx.save(); headPath(); ctx.clip();
  const hg = ctx.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.5, -R * 0.1, -R * 0.1, R * 1.35);
  hg.addColorStop(0, 'rgba(60,30,60,0)'); hg.addColorStop(0.72, 'rgba(60,30,60,0.02)'); hg.addColorStop(1, 'rgba(60,30,60,0.17)');
  ctx.fillStyle = hg; ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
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
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y] of [[-70, -95], [-20, -118], [35, -110], [80, -80], [-95, -55], [10, -70], [60, -50], [-45, -62]]) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
    ctx.fillStyle = c.bandana;
    ctx.beginPath(); ctx.moveTo(-R + 4, -R * 0.3); ctx.lineTo(-R - 46, -R * 0.12); ctx.lineTo(-R - 18, R * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  drawFace(ctx, face, t, seed, c, look, talk);
  if (c.hood) {
    hoodPath(); ctx.ellipse(6, R * 0.04, R * 0.8, R * 0.86, 0, 0, Math.PI * 2, true);
    ctx.fillStyle = c.hood; ctx.fill('evenodd');
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; hoodPath(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6, R * 0.04, R * 0.8, R * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  const hand = arm(1, q.fa);
  const handC = toCanvas(hand);
  if (item === 'net') {
    // a wet net hanging between both hands: sagging mesh with knots + cork floats
    const a = hand, b = backHand; const sag = 150;
    const lo = Math.max(a[1], b[1]) + sag;
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + 20, lo + 60, b[0], b[1]); ctx.closePath();
    ctx.fillStyle = 'rgba(120,100,70,0.18)'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = '#4a3622'; ctx.lineWidth = 4;
    const x0 = Math.min(a[0], b[0]) - 40, x1 = Math.max(a[0], b[0]) + 40;
    for (let k = -400; k < 400; k += 26) { ctx.beginPath(); ctx.moveTo(x0 + k, a[1] - 20); ctx.lineTo(x0 + k + 300, lo + 80); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1 - k, a[1] - 20); ctx.lineTo(x1 - k - 300, lo + 80); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = INK2; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + 20, lo + 60, b[0], b[1]); ctx.stroke();
    ctx.fillStyle = '#d49a4a';
    for (let k = 1; k < 5; k++) { const u = k / 5; const x = (1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * ((a[0] + b[0]) / 2 + 20) + u * u * b[0]; const y = (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * (lo + 60) + u * u * b[1]; ctx.beginPath(); ctx.ellipse(x, y, 13, 9, 0, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = INK2; for (const h of [hand, backHand]) { ctx.beginPath(); ctx.arc(h[0], h[1], 11, 0, 7); ctx.fill(); }
  }
  if (item === 'oar') {
    ctx.save(); ctx.lineCap = 'round';
    const a: [number, number] = [hand[0] - 60, hand[1] - 40], b: [number, number] = [hand[0] + 200, hand[1] + 260];
    ctx.strokeStyle = INK2; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = '#b07840'; ctx.lineWidth = 9; ctx.stroke();
    ctx.translate(b[0], b[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    ctx.fillStyle = '#b07840'; ctx.beginPath(); ctx.ellipse(10, 0, 60, 22, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = INK2; for (const h of [hand, backHand]) { ctx.beginPath(); ctx.arc(h[0], h[1], 11, 0, 7); ctx.fill(); }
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
    case 'laugh': brow(L, browY - 4, -3); brow(Rr, browY - 4, 3); smileEye(L); smileEye(Rr); mustache(); teeth(R * 0.55, R * 0.32); break;
    case 'angry': brow(L, browY + 10, 12); brow(Rr, browY + 10, -12); eye(L, 0.36); eye(Rr, 0.36); mustache(); stroke([[fx - 22, R * 0.36], [fx + 4, R * 0.28], [fx + 28, R * 0.36]], 9); break;
    case 'determined': brow(L, browY + 6, 6); brow(Rr, browY + 6, -6); eye(L, 0.3); eye(Rr, 0.3); mustache(); stroke([[fx - 20, R * 0.31], [fx + 26, R * 0.29]], 8); break;
    case 'sleep':
      stroke([[L - 16, ey], [L, ey + 10], [L + 16, ey]], 8); stroke([[Rr - 16, ey], [Rr, ey + 10], [Rr + 16, ey]], 8);
      mustache(); ctx.fillStyle = INK2; ctx.beginPath(); ctx.ellipse(fx + 6, R * 0.33, 8 + Math.sin(t * 3) * 2, 10, 0, 0, Math.PI * 2); ctx.fill(); break;
    default: brow(L, browY, 1); brow(Rr, browY - 2, -2); eye(L, 0.3); eye(Rr, 0.3); mustache(); stroke([[fx - 14, R * 0.31], [fx + 6, R * 0.34], [fx + 24, R * 0.3]], 8);
  }
}

export const CAST = {
  sailor1: {body: '#2f5ba0', body2: '#f3f0ea', stripes: true, bandana: '#d23a35'} as Costume,
  sailor2: {body: '#b23a33', body2: '#f3f0ea', stripes: true, bandana: '#2f5ba0', mustache: '#2c1a17'} as Costume,
  sailor3: {body: '#3d7a4e', body2: '#f1e2c0', cap: '#2f5ba0', beard: '#6b4429'} as Costume,
};
