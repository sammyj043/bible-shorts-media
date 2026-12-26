// "Bean" character style (toon2-eutychus base + widow's-oil items: jar / pot / bowl / pitcher, carry + pour poses,
// cry face with tears). Drawn with Canvas2D onto a 600x1000 card, soles at y = 975, centre x = 300.
export const CW = 600, CH = 1000, SOLE = 975;
export const INK2 = '#2c1a17';

export type Costume = {
  body: string; body2?: string; stripes?: boolean; long?: number; belt?: string; sash?: string; cape?: string;
  wrap?: string; hair?: string; beard?: string; goatee?: string; mustache?: string; cap?: string; hood?: string; skin?: string;
  scale?: number; lashes?: boolean; bald?: boolean; blind?: boolean;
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
  scared: P({fa: [40, 150], ba: [-40, -150], lean: -5, head: -3}),
  sit: P({fl: [88, 4], bl: [82, 0], fa: [40, 60], ba: [-10, 20], drop: 185}),
  sitTalk: P({fl: [88, 4], bl: [82, 0], fa: [70, 120], ba: [-10, 20], drop: 185}),
  pray: P({fa: [28, 172], ba: [-28, -172], head: 12}),
  kneel: P({fl: [60, -90], bl: [55, -90], fa: [62, 100], ba: [50, 95], lean: 16, head: 12, drop: 268}),
  bless: P({fa: [120, 150], ba: [-120, -150], head: -2}),
  give: P({fa: [88, 70], ba: [-12, -4], lean: 6, head: 4}),
  reach: P({fa: [98, 96], ba: [-14, -6], lean: 10, head: 6}),
  welcome: P({fa: [70, 100], ba: [-70, -100], head: 2}),
  plead: P({fa: [70, 120], ba: [-60, -120], lean: 8, head: 6}),
  hands: P({fa: [55, 160], ba: [-55, -160], head: -6}),
  slump: P({fa: [8, 0], ba: [-8, 0], head: 22, lean: 4}),
  hug: P({fa: [75, 150], ba: [60, 140], lean: 16, head: 10, fl: [40, -60], bl: [30, -70], drop: 150}),
  carry: P({fa: [40, 112], ba: [30, 104], head: 2}),
  sitRead: P({fl: [88, 4], bl: [82, 0], fa: [40, 112], ba: [30, 104], head: 6, drop: 185}),
  sitAsk: P({fl: [88, 4], bl: [82, 0], fa: [110, 150], ba: [-10, 20], head: -4, drop: 185}),
  sitShrug: P({fl: [88, 4], bl: [82, 0], fa: [32, 118], ba: [-32, -118], head: 4, drop: 185}),
  pour: P({fa: [70, 128], ba: [40, 110], lean: 8, head: 10}),
  knock: P({fa: [90, 150], ba: [-12, -4], lean: 4}),
  cry: P({fa: [30, 160], ba: [-30, -160], head: 14, lean: 4}),
};

export type Face2 = 'neutral' | 'smug' | 'worried' | 'scared' | 'yell' | 'grin' | 'laugh' | 'angry' | 'sleep' | 'shock' | 'sad' | 'determined' | 'calm' | 'drowsy' | 'cry';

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

// clay vessel drawn around (x, y) = its base centre; kind: jar | pot | bowl | pitcher; tilt in radians; oil 0..1 shows a gold rim
export function drawVessel(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, s = 1, tilt = 0, col = '#c0663a') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  ctx.lineWidth = 7; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
  ctx.fillStyle = col;
  ctx.beginPath();
  if (kind === 'bowl') {
    ctx.moveTo(-70, -50); ctx.quadraticCurveTo(-66, 10, 0, 10); ctx.quadraticCurveTo(66, 10, 70, -50); ctx.closePath();
  } else if (kind === 'pot') {
    ctx.moveTo(-26, -96); ctx.lineTo(26, -96); ctx.quadraticCurveTo(22, -78, 40, -64); ctx.quadraticCurveTo(66, -30, 40, 0);
    ctx.lineTo(-40, 0); ctx.quadraticCurveTo(-66, -30, -40, -64); ctx.quadraticCurveTo(-22, -78, -26, -96); ctx.closePath();
  } else {
    // jar / pitcher: tall amphora
    ctx.moveTo(-24, -150); ctx.lineTo(24, -150); ctx.quadraticCurveTo(20, -128, 44, -108); ctx.quadraticCurveTo(80, -60, 36, 0);
    ctx.lineTo(-36, 0); ctx.quadraticCurveTo(-80, -60, -44, -108); ctx.quadraticCurveTo(-20, -128, -24, -150); ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = shade(col.startsWith('#') ? col : '#c0663a', -0.3); ctx.lineWidth = 5;
  if (kind !== 'bowl') { ctx.beginPath(); ctx.moveTo(-50, kind === 'pot' ? -40 : -70); ctx.quadraticCurveTo(0, kind === 'pot' ? -30 : -60, 50, kind === 'pot' ? -40 : -70); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(-22, kind === 'bowl' ? -24 : kind === 'pot' ? -40 : -70, 8, kind === 'bowl' ? 12 : 26, 0.1, 0, 7); ctx.fill();
  if (kind === 'pitcher') { ctx.strokeStyle = INK2; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(40, -130); ctx.quadraticCurveTo(84, -120, 56, -70); ctx.stroke(); }
  // dark mouth
  ctx.fillStyle = '#2a140c';
  const my = kind === 'bowl' ? -50 : kind === 'pot' ? -96 : -150, mw = kind === 'bowl' ? 68 : 24;
  ctx.beginPath(); ctx.ellipse(0, my, mw, kind === 'bowl' ? 12 : 7, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK2; ctx.stroke();
  ctx.restore();
}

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
  } else if (motion === 'walk' || motion === 'run') {
    const sp = motion === 'run' ? 2.8 : 1.8;
    const s = Math.sin(ph * sp + seed);
    q.fl = [24 * s, 24 * s - 22 * Math.max(0, -Math.cos(ph * sp + seed))];
    q.bl = [-24 * s, -24 * s - 22 * Math.max(0, Math.cos(ph * sp + seed))];
    if (pose === POSES2.stand) { q.fa = [-14 * s, -14 * s + 6]; q.ba = [14 * s, 14 * s + 6]; }
    if (motion === 'run') q.lean += 8;
    bob = Math.abs(Math.cos(ph * sp + seed)) * (motion === 'run' ? 12 : 9);
  } else if (motion === 'knock') {
    const s = Math.max(0, Math.sin(ph * 2.6 + seed));
    q.fa = [q.fa[0] + s * 18, q.fa[1] + s * 26];
    bob = Math.sin(ph * 0.45 + seed) * 2.5;
  } else if (motion === 'sob') {
    bob = Math.abs(Math.sin(ph * 2.2 + seed)) * 5;
    q.head += Math.sin(ph * 2.2) * 3;
  } else if (motion === 'shake') {
    q.head += Math.sin(ph * 3.2 + seed) * 10;
    bob = Math.sin(ph * 0.45 + seed) * 2.5;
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
  if (c.hair && c.bald) {
    ctx.fillStyle = c.hair;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * R * 0.92, -R * 0.12, R * 0.22, R * 0.4, sd * 0.3, 0, 7); ctx.fill(); }
  } else if (c.hair) {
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
  drawFace(ctx, face, t, seed, c, look, talk);
  if (c.hood) {
    hoodPath(); ctx.ellipse(6, R * 0.04, R * 0.8, R * 0.86, 0, 0, Math.PI * 2, true);
    ctx.fillStyle = c.hood; ctx.fill('evenodd');
    ctx.lineWidth = OUT; ctx.strokeStyle = INK2; hoodPath(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6, R * 0.04, R * 0.8, R * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  // carried vessel sits between the two hands, drawn before the front arm so the front hand overlaps it
  const hand = arm(1, q.fa);
  const handC = toCanvas(hand);
  if (item === 'jar' || item === 'bowl' || item === 'pitcher') {
    const mx = (hand[0] + backHand[0]) / 2, my = Math.max(hand[1], backHand[1]) + (item === 'bowl' ? 30 : 70);
    drawVessel(ctx, item, mx, my, item === 'bowl' ? 0.9 : 0.85, 0, item === 'pitcher' ? '#b8823a' : item === 'bowl' ? '#2f7f6a' : '#c0663a');
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(hand[0], hand[1], 10, 0, 7); ctx.arc(backHand[0], backHand[1], 10, 0, 7); ctx.fill();
  } else if (item === 'scroll') {
    // an open scroll held between both hands: parchment + two wooden rollers + inked lines of text
    const x0 = Math.min(hand[0], backHand[0]) - 6, x1 = Math.max(hand[0], backHand[0]) + 6, my = (hand[1] + backHand[1]) / 2 + 4;
    const w = Math.max(70, x1 - x0), cx = (x0 + x1) / 2;
    ctx.save();
    ctx.fillStyle = '#f3e2b8'; ctx.lineWidth = 6; ctx.strokeStyle = INK2;
    ctx.beginPath(); ctx.rect(cx - w / 2, my - 40, w, 80); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(44,26,23,0.55)'; ctx.lineWidth = 4;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(cx - w / 2 + 14, my - 24 + k * 16); ctx.lineTo(cx + w / 2 - 14 - (k % 2) * 16, my - 24 + k * 16); ctx.stroke(); }
    for (const rx of [cx - w / 2, cx + w / 2]) { ctx.fillStyle = '#8a5a32'; ctx.beginPath(); ctx.roundRect(rx - 10, my - 54, 20, 108, 8); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK2; ctx.stroke(); }
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(hand[0], hand[1], 10, 0, 7); ctx.arc(backHand[0], backHand[1], 10, 0, 7); ctx.fill();
    ctx.restore();
  } else if (item === 'pot') {
    // the widow's little pot, tilted to pour (mouth toward the viewer's right)
    drawVessel(ctx, 'pot', hand[0] + 10, hand[1] + 50, 0.75, pose === POSES2.pour ? 1.25 : 0, '#a8562e');
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(hand[0], hand[1], 10, 0, 7); ctx.fill();
  } else if (item === 'bread') {
    ctx.save();
    ctx.fillStyle = '#d99a4a'; ctx.beginPath(); ctx.ellipse(hand[0], hand[1] - 8, 46, 28, -0.2, 0, 7); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.restore();
  } else if (item === 'stone') {
    ctx.save();
    ctx.fillStyle = '#b5aea2'; ctx.beginPath(); ctx.ellipse(hand[0], hand[1] - 22, 44, 36, 0.3, 0, 7); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.stroke();
    ctx.strokeStyle = 'rgba(44,26,23,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hand[0] - 12, hand[1] - 20); ctx.lineTo(hand[0] + 6, hand[1] - 10); ctx.stroke();
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(hand[0], hand[1], 10, 0, 7); ctx.fill();
    ctx.restore();
  } else if (item === 'garland') {
    // a ring of flowers held up between both hands
    ctx.save();
    const mx = (hand[0] + backHand[0]) / 2, my = Math.min(hand[1], backHand[1]) + 34, rx = Math.max(60, Math.abs(hand[0] - backHand[0]) / 2 + 10);
    const cols = ['#ff5a7a', '#ffd84a', '#ffffff', '#ff8a3a'];
    ctx.lineWidth = 10; ctx.strokeStyle = '#3f7f3a'; ctx.beginPath(); ctx.ellipse(mx, my, rx, 46, 0, 0, 7); ctx.stroke();
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; const x = mx + Math.cos(a) * rx, y = my + Math.sin(a) * 46;
      ctx.fillStyle = cols[k % 4]; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK2; ctx.stroke(); ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.arc(hand[0], hand[1], 10, 0, 7); ctx.arc(backHand[0], backHand[1], 10, 0, 7); ctx.fill();
    ctx.restore();
  } else if (item === 'coins') {
    ctx.save();
    for (let k = 0; k < 5; k++) { ctx.fillStyle = '#f2c94a'; ctx.beginPath(); ctx.ellipse(hand[0] + (k - 2) * 12, hand[1] - 8 - (k % 2) * 10, 16, 10, 0, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK2; ctx.stroke(); }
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
  const blink = (t + seed * 0.37) % per < 0.1 && !['sleep', 'shock', 'scared', 'laugh', 'drowsy', 'cry'].includes(face);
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
    if (blink || c.blind) return stroke([[x - rx - 2, ey + 2], [x, ey + 8], [x + rx + 2, ey + 2]], 8);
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
    if (c.blind) return stroke([[x - R * 0.13, ey - 2], [x, ey + 8], [x + R * 0.13, ey - 2]], 9);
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
  const tears = () => {
    ctx.fillStyle = '#7fc8ff'; ctx.strokeStyle = INK2; ctx.lineWidth = 4;
    for (const x of [L, Rr]) {
      const k = (t * 1.3 + (x > fx ? 0.5 : 0)) % 1;
      ctx.beginPath(); ctx.moveTo(x - 7, ey + 18); ctx.quadraticCurveTo(x - 10, ey + 50 + k * 60, x, ey + 60 + k * 60); ctx.quadraticCurveTo(x + 10, ey + 50 + k * 60, x + 7, ey + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
  const browY = ey - R * 0.3;
  if (talk > 0.04) {
    const angry = face === 'yell' || face === 'angry';
    if (angry) { brow(L, browY + 12, 15); brow(Rr, browY + 12, -15); } else if (face === 'worried' || face === 'sad' || face === 'scared' || face === 'cry') { brow(L, browY - 2, -9); brow(Rr, browY - 2, 9); } else { brow(L, browY, 1); brow(Rr, browY - 2, -2); }
    eye(L, angry ? 0.34 : 0.28); eye(Rr, angry ? 0.34 : 0.28);
    mustache();
    if (face === 'cry') tears();
    if (angry || face === 'worried' || face === 'sad' || face === 'scared' || face === 'cry') { angryMouth(fx + 6, R * 0.22, 26 + talk * 16, 14 + talk * 44); return; }
    const x = fx + 6, y = R * 0.24, h = 10 + talk * 52, w = 30 + talk * 16;
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 6, x + w, y); ctx.quadraticCurveTo(x + w * 0.85, y + h, x, y + h); ctx.quadraticCurveTo(x - w * 0.85, y + h, x - w, y); ctx.fill();
    if (h > 24) { ctx.fillStyle = '#fff'; ctx.fillRect(x - w * 0.75, y + 1, w * 1.5, 9); ctx.fillStyle = '#c8505e'; ctx.beginPath(); ctx.ellipse(x, y + h - 9, w * 0.45, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  switch (face) {
    case 'smug': brow(L, browY + 4, 2); brow(Rr, browY - 6, -6); eye(L, 0.42); eye(Rr, 0.42); mustache(); mouthCrescent(R * 0.3, 7); break;
    case 'calm': brow(L, browY + 2, 0); brow(Rr, browY + 2, 0); eye(L, 0.4); eye(Rr, 0.4); mustache(); mouthCrescent(R * 0.26, 5); break;
    case 'drowsy': brow(L, browY + 6, -2); brow(Rr, browY + 6, 2); eye(L, 0.68); eye(Rr, 0.68); mustache(); ctx.fillStyle = INK2; ctx.beginPath(); ctx.ellipse(fx + 6, R * 0.33, 10, 7, 0, 0, Math.PI * 2); ctx.fill(); break;
    case 'worried': brow(L, browY - 2, -9); brow(Rr, browY - 2, 9); eye(L, 0.12); eye(Rr, 0.12); mustache(); stroke([[fx - 22, R * 0.34], [fx, R * 0.26], [fx + 26, R * 0.33]], 8); break;
    case 'sad': brow(L, browY + 2, -8); brow(Rr, browY + 2, 8); eye(L, 0.38); eye(Rr, 0.38); mustache(); stroke([[fx - 24, R * 0.36], [fx + 2, R * 0.27], [fx + 26, R * 0.36]], 8); break;
    case 'cry': brow(L, browY + 2, -10); brow(Rr, browY + 2, 10); stroke([[L - 16, ey + 4], [L, ey - 4], [L + 16, ey + 4]], 8); stroke([[Rr - 16, ey + 4], [Rr, ey - 4], [Rr + 16, ey + 4]], 8); mustache(); tears(); angryMouth(fx + 6, R * 0.24, 28, 34); break;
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
