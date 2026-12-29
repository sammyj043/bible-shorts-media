// "Bean" character style (toon2-water base, for Naaman: + leprosy spots, crested helmet, fists / bow poses).
// Drawn with Canvas2D onto a 600x1000 card, soles at y = 975, centre x = 300.
export const CW = 600, CH = 1000, SOLE = 975;
export const INK2 = '#2c1a17';

export type Costume = {
  body: string; body2?: string; stripes?: boolean; long?: number; belt?: string; sash?: string; cape?: string;
  wrap?: string; hair?: string; beard?: string; goatee?: string; mustache?: string; cap?: string; bandana?: string; hood?: string; skin?: string;
  scale?: number; rags?: boolean; fur?: string; old?: boolean; lashes?: boolean; spots?: number; helm?: string; plume?: string; nemes?: string; circlet?: string; crown?: string; wings?: boolean; bump?: boolean;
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
  think: P({fa: [38, 163], ba: [30, 100], head: 4}),
  sitThink: P({fl: [88, 4], bl: [82, 0], fa: [38, 160], ba: [42, 96], drop: 185, head: 5}),
  belly: P({fa: [22, -72], ba: [-22, 72], head: 6}),
  peek: P({fa: [70, 150], ba: [-12, -4], lean: 6, head: 4}),
  // Feet (John 13)
  stop: P({fa: [100, 158], ba: [-14, -6], lean: -5, head: -4}),
  sitStop: P({fl: [88, 4], bl: [82, 0], fa: [100, 158], ba: [-14, -6], lean: -5, head: -4, drop: 185}),
  sitCross: P({fl: [88, 4], bl: [82, 0], fa: [30, 112], ba: [26, 106], head: -3, drop: 185}),
  sitArms: P({fl: [88, 4], bl: [82, 0], fa: [128, 160], ba: [-128, -160], head: -5, drop: 185}),
  sitPlead: P({fl: [88, 4], bl: [82, 0], fa: [70, 120], ba: [-60, -120], lean: 6, head: 4, drop: 185}),
  sitShock: P({fl: [88, 4], bl: [82, 0], fa: [40, 150], ba: [-40, -150], lean: -5, head: -3, drop: 185}),
  sitHead: P({fl: [88, 4], bl: [82, 0], fa: [150, 175], ba: [-60, -120], head: -4, drop: 185}),
  pourLow: P({fl: [60, -90], bl: [55, -90], fa: [70, 60], ba: [50, 95], lean: 14, head: 12, drop: 268}),
};

export type Face2 = 'neutral' | 'smug' | 'worried' | 'scared' | 'yell' | 'grin' | 'laugh' | 'angry' | 'sleep' | 'shock' | 'sad' | 'determined' | 'calm' | 'giggle' | 'tender' | 'hurt';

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
  } else if (motion === 'run') {
    const sp = 2.9; const s = Math.sin(ph * sp + seed);
    q.fl = [42 * s, 42 * s - 40 * Math.max(0, -Math.cos(ph * sp + seed))];
    q.bl = [-42 * s, -42 * s - 40 * Math.max(0, Math.cos(ph * sp + seed))];
    q.fa = [-40 * s + 20, -40 * s + 100]; q.ba = [40 * s + 20, 40 * s + 100]; q.lean += 9;
    bob = Math.abs(Math.cos(ph * sp + seed)) * 16;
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
  if (c.wings) {
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(cx + sd * 30, tTop + 70); ctx.scale(sd, 1);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(90, -120, 210, -110, 250, -40);
      for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(230 - k * 50, 20 + k * 40, 200 - k * 55, 30 + k * 50);
      ctx.quadraticCurveTo(60, 200, 0, 120); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke();
      ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(30, 20); ctx.quadraticCurveTo(140, -40, 220, -30); ctx.stroke();
      ctx.restore();
    }
  }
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
  if (c.fur) {
    // hairy animal-skin tunic: rows of little ink-edged tufts
    ctx.strokeStyle = shade(c.fur, -0.35); ctx.lineWidth = 4; ctx.lineCap = 'round';
    let r = 0;
    for (let y = tTop + 20; y < tBot + 10; y += 34, r++) for (let x = L + (r % 2) * 18; x < L + Wd; x += 36) {
      ctx.fillStyle = (r + Math.round(x / 36)) % 3 ? c.fur : shade(c.fur, 0.15);
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.quadraticCurveTo(x - 6, y + 22, x, y + 26); ctx.quadraticCurveTo(x + 6, y + 22, x + 12, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  if (c.rags) {
    // worn-out clothes: stitched patches + frayed hem (Gibeonites' disguise, Josh 9:5)
    const pc = ['#a88a5a', '#7a6a4a', '#b89a6a', '#6a5a3a'];
    const pts: [number, number, number, number][] = [[cx - 44, tTop + 70, 46, 40], [cx + 18, tTop + 150, 40, 44], [cx - 36, tBot - 110, 50, 38], [cx + 30, tBot - 60, 38, 30]];
    pts.forEach(([x, y, w, h], i) => { ctx.fillStyle = pc[i]; ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate((i - 1.5) * 0.12); ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.setLineDash([7, 6]); ctx.strokeStyle = INK2; ctx.lineWidth = 3; ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8); ctx.setLineDash([]); ctx.restore(); });
    ctx.fillStyle = shade(body, -0.35);
    for (let x = L; x < L + Wd; x += 22) { ctx.beginPath(); ctx.moveTo(x, tBot + 8); ctx.lineTo(x + 11, tBot - 18 - ((x * 7) % 13)); ctx.lineTo(x + 22, tBot + 8); ctx.closePath(); ctx.fill(); }
  }
  if (c.sash) {
    ctx.fillStyle = c.sash;
    ctx.fillRect(cx - 24, tTop - 10, 22, TH + 200); ctx.fillRect(cx + 6, tTop - 10, 22, TH + 200);
    ctx.fillStyle = shade(c.sash, -0.3); for (let y = tTop + 90; y < tBot; y += 110) ctx.fillRect(cx - 30, y, 64, 10);
  }
  if (c.bump) {
    // a round expecting belly: lit dome + soft shadow crescent under it
    const by = hipY - 30, gb = ctx.createRadialGradient(cx - 22, by - 34, 8, cx, by, 92);
    gb.addColorStop(0, shade(body, 0.34)); gb.addColorStop(0.7, body); gb.addColorStop(1, shade(body, -0.12));
    ctx.fillStyle = gb; ctx.beginPath(); ctx.ellipse(cx, by, 84, 80, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = shade(body, -0.45); ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(cx, by, 84, 80, 0, 0.25, Math.PI - 0.25); ctx.stroke();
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
  if (c.circlet && c.hair) { ctx.fillStyle = c.hair; ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.3); ctx.bezierCurveTo(-R * 1.25, R * 0.4, -R * 1.2, R * 1.2, -R * 0.9, R * 1.45); ctx.lineTo(R * 0.9, R * 1.45); ctx.bezierCurveTo(R * 1.2, R * 1.2, R * 1.25, R * 0.4, R * 0.95, -R * 0.3); ctx.closePath(); ctx.fill(); ctx.lineWidth = OUT; ctx.strokeStyle = INK2; ctx.stroke(); }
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
    // pointed gold king's crown with red jewels
    ctx.fillStyle = c.crown; ctx.strokeStyle = INK2; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-R * 0.78, -R * 0.62);
    const pts = [[-R * 0.84, -R * 1.25], [-R * 0.45, -R * 0.92], [-R * 0.05, -R * 1.42], [R * 0.38, -R * 0.92], [R * 0.82, -R * 1.25], [R * 0.82, -R * 0.62]];
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.bezierCurveTo(R * 0.4, -R * 0.5, -R * 0.4, -R * 0.5, -R * 0.78, -R * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d8283a'; for (const x of [-R * 0.42, 0, R * 0.42]) { ctx.beginPath(); ctx.arc(x, -R * 0.68, 9, 0, 7); ctx.fill(); ctx.stroke(); }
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
  if (item === 'cloth' || item === 'knife') {
    // the corner cut from the king's robe (purple, gold border + fringe), or a small knife, held at the hand
    ctx.save(); ctx.translate(hand[0] - 6, hand[1] - 10); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    if (item === 'cloth') {
      ctx.fillStyle = '#7a2a8a'; ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(62, -6); ctx.lineTo(30, 70); ctx.lineTo(-24, 52); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f2c94a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-22, 44); ctx.lineTo(28, 62); ctx.stroke();
      ctx.strokeStyle = '#e8b830'; ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { const x = -18 + i * 9, y = 50 + i * 3.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 16); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(40, 0); ctx.lineTo(20, 20); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#6a4426'; ctx.beginPath(); ctx.roundRect(-8, -6, 16, 30, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(3, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  if (item === 'sword') {
    // a short iron sword held point-up at the hand (Abigail: "Gird ye on every man his sword")
    ctx.save(); ctx.translate(hand[0], hand[1] - 6); ctx.rotate(-0.18); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    ctx.fillStyle = '#6a4426'; ctx.beginPath(); ctx.roundRect(-8, -4, 16, 34, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8a040'; ctx.beginPath(); ctx.roundRect(-26, -14, 52, 12, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(10, -14); ctx.lineTo(8, -120); ctx.lineTo(0, -138); ctx.lineTo(-8, -120); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(2, -22); ctx.lineTo(2, -118); ctx.stroke();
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
  if (item === 'scroll') {
    const mx = (hand[0] + backHand[0]) / 2, my = (hand[1] + backHand[1]) / 2 + 70;
    const w = Math.max(120, Math.abs(hand[0] - backHand[0]) + 30);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(-0.06); ctx.lineWidth = 6; ctx.strokeStyle = INK2;
    ctx.fillStyle = '#f4e4bc'; ctx.beginPath(); ctx.rect(-w / 2, -48, w, 96); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 18, -30 + k * 15); ctx.lineTo(w / 2 - 18 - (k % 2) * 20, -30 + k * 15); ctx.stroke(); }
    for (const sd of [-1, 1]) { ctx.fillStyle = '#c89a5a'; ctx.beginPath(); ctx.roundRect(sd * w / 2 - 14, -62, 28, 124, 12); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.stroke();
      ctx.fillStyle = '#6a3a1a'; for (const yy of [-70, 62]) { ctx.beginPath(); ctx.roundRect(sd * w / 2 - 7, yy, 14, 10, 4); ctx.fill(); } }
    ctx.restore();
  }
  if (item === 'gourds') {
    // an armful (lap full) of wild gourds: round green-yellow striped gourds piled at the hands
    ctx.save(); ctx.translate(hand[0] - 30, hand[1] - 18); ctx.lineWidth = 6; ctx.strokeStyle = INK2;
    const G: [number, number, number, string][] = [[-44, 10, 26, '#9ac23a'], [0, 16, 28, '#c8d84a'], [42, 8, 25, '#8ab030'], [-22, -22, 24, '#b8cc3a'], [22, -24, 26, '#a4c43e'], [0, -50, 22, '#d4dc5a']];
    for (const [x, y, r, col] of G) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,90,20,0.7)'; ctx.lineWidth = 3; for (const dx of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.ellipse(x + dx * r, y, r * 0.12, r * 0.9, 0, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = INK2; ctx.lineWidth = 6;
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.15, -0.6, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  if (item === 'flour') {
    // a clay bowl heaped with white meal (flour), dusting off the top
    ctx.save(); ctx.translate(hand[0] - 30, hand[1] - 14); ctx.scale(1.1, 1.1); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    ctx.fillStyle = '#f6f0e2'; ctx.beginPath(); ctx.moveTo(-56, -6); ctx.quadraticCurveTo(-30, -52, 0, -56); ctx.quadraticCurveTo(30, -52, 56, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8623a'; ctx.beginPath(); ctx.moveTo(-62, -6); ctx.quadraticCurveTo(-58, 46, 0, 48); ctx.quadraticCurveTo(58, 46, 62, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 6; k++) { const ph = (t * 0.7 + k / 6) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(-30 + k * 12 + Math.sin(t * 3 + k) * 6, -60 - ph * 50, 5 + ph * 6, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.restore();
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
  if (item === 'moldy' || item === 'skin' || item === 'sandal' || item === 'wood' || item === 'pitcher') {
    ctx.save(); ctx.translate(hand[0] - 66, hand[1] - 14); if (item !== 'wood') ctx.scale(1.35, 1.35); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (item === 'moldy') {
      // a dry, cracked, mouldy loaf (Josh 9:5, 12)
      ctx.fillStyle = '#a88a5a'; ctx.beginPath(); ctx.ellipse(0, 0, 50, 32, -0.15, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5a4026'; ctx.lineWidth = 4; for (const [a, b, c2, d] of [[-30, -10, -8, 6], [-4, -20, 10, 2], [14, -6, 34, 10]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo((a + c2) / 2 + 4, (b + d) / 2 - 5); ctx.lineTo(c2, d); ctx.stroke(); }
      for (const [x, y, r] of [[-22, -12, 11], [12, 8, 13], [26, -14, 8], [-6, 16, 7], [-34, 8, 6]]) { ctx.fillStyle = '#6a9a4a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#9ac86a'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, 7); ctx.fill(); }
      ctx.strokeStyle = INK2; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 50, 32, -0.15, 0, 7); ctx.stroke();
    } else if (item === 'skin') {
      // an old goatskin wine bottle, rent and bound up (Josh 9:4, 13)
      ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.moveTo(-10, -44); ctx.bezierCurveTo(40, -40, 60, 10, 40, 40); ctx.bezierCurveTo(20, 62, -40, 60, -50, 30); ctx.bezierCurveTo(-60, 0, -40, -30, -10, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5a3218'; ctx.fillRect(-18, -58, 16, 18); ctx.strokeRect(-18, -58, 16, 18);
      ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 5; for (const [x, y] of [[-20, 10], [12, 26]]) { ctx.beginPath(); ctx.moveTo(x - 14, y - 8); ctx.lineTo(x + 14, y + 8); ctx.moveTo(x - 14, y + 8); ctx.lineTo(x + 14, y - 8); ctx.stroke(); }
      ctx.strokeStyle = INK2; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(34, -2); ctx.lineTo(28, 8); ctx.stroke();
      ctx.fillStyle = '#8a1a3a'; ctx.beginPath(); ctx.ellipse(32, 22, 5, 9, 0, 0, 7); ctx.fill();
    } else if (item === 'sandal') {
      // a worn-out, patched sandal held up (Josh 9:5 "old shoes and clouted")
      ctx.rotate(-0.5);
      ctx.fillStyle = '#8a5a32'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 52, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8a070'; ctx.fillRect(-14, 8, 26, 22); ctx.setLineDash([5, 5]); ctx.lineWidth = 3; ctx.strokeRect(-12, 10, 22, 18); ctx.setLineDash([]);
      ctx.lineWidth = 5; ctx.strokeStyle = '#4a2a12'; ctx.beginPath(); ctx.moveTo(-22, -16); ctx.lineTo(22, -26); ctx.moveTo(-22, -34); ctx.lineTo(10, -40); ctx.stroke();
      ctx.strokeStyle = INK2; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-4, 40); ctx.lineTo(4, 52); ctx.lineTo(-6, 60); ctx.stroke();
    } else if (item === 'wood') {
      // a bundle of firewood on the shoulder (hewers of wood, Josh 9:21)
      ctx.rotate(-0.35);
      for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#8a5a32' : '#a8743a'; ctx.beginPath(); ctx.roundRect(-70, -26 + k * 9, 140, 12, 6); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 6; for (const x of [-36, 36]) { ctx.beginPath(); ctx.moveTo(x, -32); ctx.lineTo(x, 34); ctx.stroke(); }
    } else {
      // a water jar carried at the hand (drawers of water)
      ctx.fillStyle = '#b8623a'; ctx.beginPath(); ctx.ellipse(0, 10, 34, 40, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillRect(-14, -42, 28, 20); ctx.strokeRect(-14, -42, 28, 20);
      ctx.fillStyle = '#5ab0d8'; ctx.beginPath(); ctx.ellipse(0, -42, 14, 5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a3a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 6); ctx.lineTo(30, 6); ctx.stroke();
    }
    ctx.restore();
  }
  if (item === 'towel') {
    // a white linen towel hanging from the hand (John 13:4-5)
    ctx.save(); ctx.translate(hand[0], hand[1]); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    const sw = Math.sin(t * 2.2) * 4;
    ctx.fillStyle = '#fbf7ec'; ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(26, -8); ctx.quadraticCurveTo(32 + sw, 50, 24 + sw, 104); ctx.lineTo(-24 + sw, 104); ctx.quadraticCurveTo(-30 + sw, 50, -26, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c9b48a'; ctx.lineWidth = 4; for (const y of [78, 90]) { ctx.beginPath(); ctx.moveTo(-22 + sw, y); ctx.lineTo(22 + sw, y); ctx.stroke(); }
    ctx.strokeStyle = INK2; ctx.lineWidth = 3; for (let k = -18; k <= 18; k += 9) { ctx.beginPath(); ctx.moveTo(k + sw, 104); ctx.lineTo(k + sw + 1, 116); ctx.stroke(); }
    ctx.restore();
  }
  if (item === 'pour') {
    // a clay pitcher tipped over, water streaming down into the basin (John 13:5)
    ctx.save(); ctx.translate(hand[0] + 10, hand[1] - 6); ctx.scale(1.45, 1.45); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.save(); ctx.rotate(1.15);
    ctx.fillStyle = '#b8623a'; ctx.beginPath(); ctx.ellipse(0, 10, 32, 40, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillRect(-13, -42, 26, 20); ctx.strokeRect(-13, -42, 26, 20);
    ctx.strokeStyle = '#7a3a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-28, 6); ctx.lineTo(28, 6); ctx.stroke();
    ctx.restore();
    const ph = t * 9;
    ctx.strokeStyle = 'rgba(120,200,240,0.95)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(44, -10);
    ctx.bezierCurveTo(62, 10, 58 + Math.sin(ph) * 2, 80, 58, 190); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([14, 18]); ctx.lineDashOffset = -t * 160; ctx.beginPath(); ctx.moveTo(46, -6);
    ctx.bezierCurveTo(62, 12, 58, 80, 58, 186); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  if (item === 'loaves') {
    // a basket of small round barley loaves held in both arms
    ctx.save(); ctx.translate(hand[0] - 30, hand[1] - 10); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    for (const [x, y] of [[-40, -22], [-12, -30], [16, -28], [42, -20], [-26, -46], [2, -52], [30, -44]]) {
      ctx.fillStyle = '#d8a050'; ctx.beginPath(); ctx.ellipse(x, y, 22, 16, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a5222'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 8, y - 6); ctx.lineTo(x + 8, y + 4); ctx.stroke(); ctx.strokeStyle = INK2; ctx.lineWidth = 6;
    }
    ctx.fillStyle = '#b8864a'; ctx.beginPath(); ctx.moveTo(-66, -14); ctx.lineTo(66, -14); ctx.lineTo(52, 34); ctx.lineTo(-52, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 4; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 24, -12); ctx.lineTo(k * 20, 32); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-60, 10); ctx.lineTo(60, 10); ctx.stroke();
    ctx.restore();
  }
  if (item === 'horn' || item === 'hornPour') {
    // a small horn / vial of anointing oil; hornPour tips it and pours a gold stream down from the tip
    ctx.save(); ctx.translate(hand[0], hand[1] - 6); ctx.lineWidth = 6; ctx.strokeStyle = INK2; ctx.lineJoin = 'round';
    const pour = item === 'hornPour';
    ctx.rotate(pour ? 0.9 : -0.5);
    ctx.fillStyle = '#e8d2a0'; ctx.beginPath(); ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-34, -30, -10, -62); ctx.lineTo(8, -58); ctx.quadraticCurveTo(-8, -28, 18, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8945a'; ctx.beginPath(); ctx.ellipse(-1, 13, 20, 8, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,80,40,0.6)'; ctx.lineWidth = 3; for (const y of [-10, -30]) { ctx.beginPath(); ctx.moveTo(-24, y); ctx.lineTo(10, y + 2); ctx.stroke(); }
    ctx.restore();
    if (pour) {
      const tx = hand[0] + 58, ty = hand[1] - 40;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = INK2; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + 26, ty + 40, tx + 30, ty + 150); ctx.stroke();
      ctx.strokeStyle = '#f2c23a'; ctx.lineWidth = 9; ctx.stroke();
      ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = INK2; ctx.lineWidth = 4;
      for (let k = 0; k < 4; k++) { const ph = (t * 1.6 + k / 4) % 1; ctx.beginPath(); ctx.ellipse(tx + 30 + Math.sin(k * 2.3) * 10, ty + 160 + ph * 70, 7, 10, 0, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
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
    if (angry) { brow(L, browY + 12, 15); brow(Rr, browY + 12, -15); } else if (face === 'worried' || face === 'sad' || face === 'scared') { brow(L, browY - 2, -9); brow(Rr, browY - 2, 9); } else if (face === 'tender') { brow(L, browY - 8, -7); brow(Rr, browY - 8, 7); } else { brow(L, browY, 1); brow(Rr, browY - 2, -2); }
    const lid = angry ? 0.34 : face === 'tender' ? 0 : 0.28; eye(L, lid); eye(Rr, lid);
    mustache();
    if (angry || face === 'worried' || face === 'sad' || face === 'scared') { angryMouth(fx + 6, R * 0.22, 26 + talk * 16, 14 + talk * 44); return; }
    const x = fx + 6, y = R * 0.24, h = 10 + talk * 52, w = 30 + talk * 16;
    ctx.fillStyle = INK2; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 6, x + w, y); ctx.quadraticCurveTo(x + w * 0.85, y + h, x, y + h); ctx.quadraticCurveTo(x - w * 0.85, y + h, x - w, y); ctx.fill();
    if (h > 24) { ctx.fillStyle = '#fff'; ctx.fillRect(x - w * 0.75, y + 1, w * 1.5, 9); ctx.fillStyle = '#c8505e'; ctx.beginPath(); ctx.ellipse(x, y + h - 9, w * 0.45, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  switch (face) {
    case 'tender': brow(L, browY - 8, -7); brow(Rr, browY - 8, 7); eye(L, 0); eye(Rr, 0); mustache(); mouthCrescent(R * 0.27, 9); break;
    case 'hurt': brow(L, browY - 8, -13); brow(Rr, browY - 8, 13); eye(L, 0); eye(Rr, 0); mustache(); stroke([[fx - 22, R * 0.38], [fx + 4, R * 0.28], [fx + 28, R * 0.38]], 8); ctx.fillStyle = '#7ec8f2'; ctx.strokeStyle = INK2; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(Rr + 12, ey + R * 0.32, 8, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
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
