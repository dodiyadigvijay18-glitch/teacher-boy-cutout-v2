import { PALETTE } from './palette.js';
export const CARD_W = 512, CARD_H = 1024, CARD_M = 1.75;          // texture px, card height in metres
export const HEAD_D = 0.38 * CARD_H, R = HEAD_D / 2, CX = CARD_W / 2, CY = 40 + R;
const OUTLINE = 0.023 * HEAD_D;                                     // ≈ 9 px, heavier on the shadow side
const LIMB = 0.021 * HEAD_D;                                        // ≈ 6 px
const BODY_TOP = CY + R * 0.78, BODY_H = 0.72 * HEAD_D, BODY_BOT = BODY_TOP + BODY_H;
const FOOT_Y = 1008;
const INK = PALETTE.ink;

// ---------------------------------------------------------------- shapes
function headRadius(a) { return R * (1 + 0.022 * Math.sin(3 * a + 0.7) + 0.013 * Math.sin(5 * a + 2.1) - 0.012 * Math.cos(2 * a)); }
function headPath(ctx, grow = () => 0, sx = 0, sy = 0) {
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, r = headRadius(a) + grow(a);
    const x = CX + sx + Math.cos(a) * r, y = CY + sy + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function bodyPath(ctx, inflate = 0) {
  const t = BODY_TOP, b = BODY_BOT, i = inflate;
  ctx.beginPath();
  ctx.moveTo(CX, t - i);
  ctx.bezierCurveTo(CX + 62 + i, t - i, CX + 82 + i, t + 90, CX + 104 + i, b - 110);
  ctx.bezierCurveTo(CX + 128 + i, b - 40, CX + 92 + i, b + i, CX, b + i);
  ctx.bezierCurveTo(CX - 92 - i, b + i, CX - 128 - i, b - 40, CX - 104 - i, b - 110);
  ctx.bezierCurveTo(CX - 82 - i, t + 90, CX - 62 - i, t - i, CX, t - i);
  ctx.closePath();
}
const stroke = (ctx, w, col = INK) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };

// rubber-hose limb through S, bowing through E (elbow/knee), to H
function hose(ctx, S, E, Hd) {
  const C = [2 * E[0] - (S[0] + Hd[0]) / 2, 2 * E[1] - (S[1] + Hd[1]) / 2];
  ctx.beginPath(); ctx.moveTo(...S); ctx.quadraticCurveTo(...C, ...Hd); stroke(ctx, LIMB);
}

// arm poses for the LEFT side of the card (screen left); the right side mirrors unless the pose overrides it
const ARMS = {
  stand: { L: [[CX - 74, BODY_TOP + 78], [CX - 134, BODY_TOP + 160], [CX - 112, BODY_TOP + 250]] },
  point: { L: [[CX - 74, BODY_TOP + 78], [CX - 134, BODY_TOP + 160], [CX - 112, BODY_TOP + 250]], R: [[CX + 74, BODY_TOP + 80], [CX + 160, BODY_TOP + 118], [CX + 236, BODY_TOP + 66]], finger: true },
  raise: { L: [[CX - 70, BODY_TOP + 64], [22, BODY_TOP + 6], [34, CY - 14]] },
  shrug: { L: [[CX - 74, BODY_TOP + 74], [CX - 180, BODY_TOP + 130], [CX - 222, BODY_TOP + 52]] },
  stunned: { L: [[CX - 74, BODY_TOP + 78], [CX - 168, BODY_TOP + 172], [CX - 214, BODY_TOP + 250]] },
  // fix round: both hands together in front of the chest (holding a prop: card.hold())
  hold: { L: [[CX - 74, BODY_TOP + 78], [CX - 138, BODY_TOP + 150], [CX - 34, BODY_TOP + 172]] },
  // fix round: one hand up holding something high (a roller, a glass), the other on the hip
  lift: { L: [[CX - 74, BODY_TOP + 78], [CX - 140, BODY_TOP + 150], [CX - 70, BODY_TOP + 176]], R: [[CX + 74, BODY_TOP + 70], [CX + 190, BODY_TOP + 60], [CX + 222, BODY_TOP - 30]] },
  // fix round: both arms reaching to screen right (pushing, painting a wall); pushL mirrors it
  push: { L: [[CX - 74, BODY_TOP + 80], [CX + 30, BODY_TOP + 168], [CX + 190, BODY_TOP + 118]], R: [[CX + 74, BODY_TOP + 80], [CX + 162, BODY_TOP + 134], [CX + 236, BODY_TOP + 88]] },
};
// fix round, part 3: acting poses with a verb (cheer, hips, run, walk, thumb, wave, lean, peek). `legs` picks a leg set.
Object.assign(ARMS, {
  cheer: { L: [[CX - 70, BODY_TOP + 64], [CX - 196, BODY_TOP + 10], [CX - 232, CY - 70]], R: [[CX + 70, BODY_TOP + 64], [CX + 200, BODY_TOP + 4], [CX + 236, CY - 80]], open: 'both' },
  hips: { L: [[CX - 74, BODY_TOP + 78], [CX - 176, BODY_TOP + 150], [CX - 100, BODY_TOP + 214]] },
  run: { L: [[CX - 74, BODY_TOP + 78], [CX - 160, BODY_TOP + 90], [CX - 196, BODY_TOP + 8]], R: [[CX + 74, BODY_TOP + 80], [CX + 120, BODY_TOP + 190], [CX + 200, BODY_TOP + 240]], legs: 'run' },
  walk: { L: [[CX - 74, BODY_TOP + 78], [CX - 140, BODY_TOP + 140], [CX - 150, BODY_TOP + 226]], R: [[CX + 74, BODY_TOP + 80], [CX + 112, BODY_TOP + 172], [CX + 172, BODY_TOP + 230]], legs: 'walk' },
  thumb: { L: [[CX - 74, BODY_TOP + 78], [CX - 134, BODY_TOP + 160], [CX - 112, BODY_TOP + 250]], R: [[CX + 74, BODY_TOP + 80], [CX + 196, BODY_TOP + 150], [CX + 226, BODY_TOP + 50]], thumb: true },
  wave: { L: [[CX - 74, BODY_TOP + 78], [CX - 134, BODY_TOP + 160], [CX - 112, BODY_TOP + 250]], R: [[CX + 70, BODY_TOP + 66], [CX + 214, BODY_TOP + 30], [CX + 232, CY - 30]], open: true },
  lean: { L: [[CX - 74, BODY_TOP + 78], [CX - 176, BODY_TOP + 150], [CX - 100, BODY_TOP + 214]], R: [[CX + 74, BODY_TOP + 80], [CX + 170, BODY_TOP + 150], [CX + 236, BODY_TOP + 196]], legs: 'cross' },
  peek: { L: [[CX - 74, BODY_TOP + 78], [CX - 40, BODY_TOP + 10], [CX - 96, CY + R * 0.5]], R: [[CX + 74, BODY_TOP + 78], [CX + 40, BODY_TOP + 10], [CX + 96, CY + R * 0.5]], legs: 'knees' },
});
const mirror = (p) => [CARD_W - p[0], p[1]];
ARMS.pushL = { L: ARMS.push.R.map(mirror), R: ARMS.push.L.map(mirror) };
ARMS.runL = { L: ARMS.run.R.map(mirror), R: ARMS.run.L.map(mirror), legs: 'runL' };
for(let i=0;i<8;i++){const a=2*Math.PI*i/8,v=Math.sin(a);const arm=d=>[[CX+d*74,BODY_TOP+78],[CX+d*126+v*38*d,BODY_TOP+148],[CX+d*116+v*64*d,BODY_TOP+238-Math.abs(v)*22]];ARMS['stride'+i]={L:arm(-1),R:arm(1),legs:'stride'+i};}
export const POSES = Object.keys(ARMS);
const toM = (h) => [+(((h[0] - CX) / CARD_W) * (CARD_M / 2)).toFixed(3), +(CARD_M * (1 - h[1] / CARD_H)).toFixed(3)];
/** Where each pose's prop hand is, in card metres from the card's foot centre ([x right, y up]). */
export const HANDS = Object.fromEntries(Object.entries(ARMS).map(([k, a]) => [k, toM((a.R || a.L.map(mirror))[2])]));
HANDS.hold = [0, +(CARD_M * (1 - (BODY_TOP + 172) / CARD_H)).toFixed(3)];
/** Both hands of each pose in card metres: { L: [x, y], R: [x, y] } (L = screen left). */
export const GRIPS = Object.fromEntries(Object.entries(ARMS).map(([k, a]) => [k, { L: toM(a.L[2]), R: toM((a.R || a.L.map(mirror))[2]) }]));

// legs: [hip, knee, foot] per side (s = −1 screen left, +1 right) and the toe direction
const LEGS = {
  stand: (s) => [[CX + s * 42, BODY_BOT - 14], [CX + s * 60, (BODY_BOT + FOOT_Y) / 2], [CX + s * 56, FOOT_Y - 10], s],
  run: (s) => (s < 0 ? [[CX - 40, BODY_BOT - 14], [CX - 120, BODY_BOT + 60], [CX - 150, FOOT_Y - 120], -1] : [[CX + 40, BODY_BOT - 14], [CX + 110, (BODY_BOT + FOOT_Y) / 2 + 20], [CX + 70, FOOT_Y - 10], 1]),
  walk: (s) => (s < 0 ? [[CX - 40, BODY_BOT - 14], [CX - 84, (BODY_BOT + FOOT_Y) / 2], [CX - 92, FOOT_Y - 24], -1] : [[CX + 40, BODY_BOT - 14], [CX + 84, (BODY_BOT + FOOT_Y) / 2], [CX + 96, FOOT_Y - 10], 1]),
  cross: (s) => (s < 0 ? [[CX - 42, BODY_BOT - 14], [CX - 20, (BODY_BOT + FOOT_Y) / 2], [CX + 40, FOOT_Y - 10], 1] : [[CX + 42, BODY_BOT - 14], [CX + 60, (BODY_BOT + FOOT_Y) / 2], [CX + 56, FOOT_Y - 10], 1]),
  knees: (s) => [[CX + s * 42, BODY_BOT - 14], [CX + s * 110, (BODY_BOT + FOOT_Y) / 2 + 30], [CX + s * 60, FOOT_Y - 10], s],
};
LEGS.runL = (s) => { const [h, k, f, d] = LEGS.run(-s); return [mirror(h), mirror(k), mirror(f), -d]; };

for(let i=0;i<8;i++){const a=2*Math.PI*i/8;LEGS['stride'+i]=s=>{const phase=a+(s===1?Math.PI:0), swing=Math.sin(phase), lift=Math.max(0,Math.cos(phase))*55;return [[CX+s*42,BODY_BOT-14],[CX+s*55+swing*38,(BODY_BOT+FOOT_Y)/2-lift*.45],[CX+s*55+swing*73,FOOT_Y-10-lift],swing<0?-1:1];};}
// ---------------------------------------------------------------- faces
export const EXPRESSIONS = {
  neutral: { eyes: 'oval', brow: [0, 0], mouth: 'smirk' },
  happy: { eyes: 'arc', brow: [-0.15, 8], mouth: 'grin', cheeks: true },
  shout: { eyes: 'oval', brow: [0.5, -4], mouth: 'shout' },
  surprised: { eyes: 'wide', brow: [-0.25, 16], mouth: 'o' },
  smug: { eyes: 'half', brow: [0.08, 0], browUp: true, mouth: 'smirk' },
  angry: { eyes: 'oval', brow: [0.55, -6], mouth: 'gritted' },
  stunned: { eyes: 'wide', brow: [-0.35, 12], mouth: 'o', dazed: true },
  blink: { eyes: 'closed', brow: [0, 0], mouth: 'smirk' },
  talk: {eyes:'oval',brow:[0,0],mouth:'o'},
  worried: {eyes:'half',brow:[-.45,8],mouth:'o'},
  delighted: {eyes:'wide',brow:[-.15,10],mouth:'grin'},
};

function drawEyes(ctx, type, ex, ey, turn, locked=false) {
  const dx = R * 0.3, w = R * (locked ? 0.085 : 0.115), h = R * (locked ? 0.14 : 0.19);
  for (const s of [-1, 1]) {
    const x = ex + s * dx;
    ctx.save();
    if (type === 'oval' || type === 'half') {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, ey, w, h, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - w * 0.3 + turn * w * 0.25, ey - h * 0.42, w * 0.36, 0, Math.PI * 2); ctx.fill();
      if (type === 'half') {          // heavy lid over the top half
        ctx.fillStyle = PALETTE.head; ctx.fillRect(x - w * 1.6, ey - h * 1.5, w * 3.2, h * 1.45);
        ctx.beginPath(); ctx.moveTo(x - w * 1.35, ey - h * 0.02); ctx.lineTo(x + w * 1.35, ey - h * 0.1); stroke(ctx, 8);
      }
    } else if (type === 'arc') {
      ctx.beginPath(); ctx.arc(x, ey + h * 0.35, w * 1.25, Math.PI * 1.12, Math.PI * 1.88); stroke(ctx, 9);
    } else if (type === 'closed') {
      ctx.beginPath(); ctx.moveTo(x - w * 1.2, ey); ctx.quadraticCurveTo(x, ey + h * 0.35, x + w * 1.2, ey); stroke(ctx, 8);
    } else if (type === 'wide') {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, ey, w * 1.75, h * 1.25, 0, 0, Math.PI * 2); ctx.fill(); stroke(ctx, 6);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + turn * w * 0.5, ey + h * 0.1, w * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + turn * w * 0.5 - w * 0.2, ey - h * 0.08, w * 0.18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

const BROW_W = 13, BROW_GAP = 7;
/** Lowest y the cap brim reaches at x (its line plus the brim ellipse sticking out to the right), with its ink. */
function capBrimBottom(x) {
  const line = CY - R * 0.42, bx = CX + R * 0.78, a = R * 0.42, u = (x - bx) / a;
  return line + (Math.abs(u) < 1 ? R * 0.085 * Math.sqrt(1 - u * u) : 0) + 3.5;
}

function drawBrows(ctx, e, ex, ey, cfg = {}) {
  const [tilt, lift] = e.brow, dx = R * 0.3, len = R * 0.25;
  for (const s of [-1, 1]) {
    const up = e.browUp && s === 1 ? 14 : 0;
    let by = ey - R * 0.3 - lift - up - (e.eyes === 'wide' ? R * 0.06 : 0);
    const x0 = ex + s * dx - len / 2, x1 = ex + s * dx + len / 2;
    // tilt > 0: inner ends down (angry); < 0: inner ends up (worried)
    const inner = s === -1 ? x1 : x0, outer = s === -1 ? x0 : x1;
    let yo = by - tilt * len * 0.25, yi = by + tilt * len * 0.45;
    if (cfg.hat === 'cap') {       // brows stay clear of the cap brim (gate 1): push the whole brow down if an end touches it
      const push = Math.max(0, capBrimBottom(outer) + BROW_GAP + BROW_W / 2 - yo, capBrimBottom(inner) + BROW_GAP + BROW_W / 2 - yi);
      yo += push; yi += push;
    }
    ctx.beginPath(); ctx.moveTo(outer, yo); ctx.lineTo(inner, yi); stroke(ctx, BROW_W);
  }
}

function drawMouth(ctx, type, mx, my, turn) {
  ctx.save();
  const w = R * 0.3;
  if (type === 'smirk') {
    ctx.beginPath(); ctx.moveTo(mx - w * 0.55, my + 2); ctx.quadraticCurveTo(mx + w * 0.05, my + 12, mx + w * 0.6, my - 10); stroke(ctx, 8);
  } else if (type === 'o') {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(mx, my + 4, w * 0.2, w * 0.27, 0, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'grin') {
    ctx.beginPath(); ctx.moveTo(mx - w * 0.8, my - 8); ctx.quadraticCurveTo(mx, my - 2, mx + w * 0.8, my - 8); ctx.quadraticCurveTo(mx, my + w * 0.95, mx - w * 0.8, my - 8); ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - w, my - 12, w * 2, w * 0.3); ctx.fillStyle = PALETTE.tongue; ctx.beginPath(); ctx.ellipse(mx, my + w * 0.75, w * 0.4, w * 0.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(mx - w * 0.8, my - 8); ctx.quadraticCurveTo(mx, my - 2, mx + w * 0.8, my - 8); ctx.quadraticCurveTo(mx, my + w * 0.95, mx - w * 0.8, my - 8); stroke(ctx, 6);
  } else if (type === 'gritted') {
    const gw = w * 1.4, gh = w * 0.5;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(mx - gw / 2, my - gh / 2, gw, gh, gh * 0.4); ctx.fill(); stroke(ctx, 7);
    ctx.beginPath(); ctx.moveTo(mx - gw / 2, my); ctx.lineTo(mx + gw / 2, my);
    for (let i = 1; i < 5; i++) { const x = mx - gw / 2 + (gw * i) / 5; ctx.moveTo(x, my - gh / 2); ctx.lineTo(x, my + gh / 2); }
    stroke(ctx, 4);
  } else if (type === 'shout') {
    ctx.beginPath(); ctx.moveTo(mx - w * 0.75, my - w * 0.2); ctx.quadraticCurveTo(mx, my - w * 0.42, mx + w * 0.75, my - w * 0.2);
    ctx.quadraticCurveTo(mx + w * 0.6, my + w * 1.15, mx, my + w * 1.2); ctx.quadraticCurveTo(mx - w * 0.6, my + w * 1.15, mx - w * 0.75, my - w * 0.2); ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = PALETTE.tongue; ctx.beginPath(); ctx.ellipse(mx, my + w * 1.05, w * 0.48, w * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(mx - w, my - w * 0.45, w * 2, w * 0.28); ctx.restore();
  }
  ctx.restore();
}

function drawNose(ctx, nx, ny, turn) {
  const d = turn >= 0 ? 1 : -1;
  ctx.beginPath(); ctx.moveTo(nx - d * 4, ny - 16); ctx.quadraticCurveTo(nx + d * 16, ny + 2, nx - d * 4, ny + 8); stroke(ctx, 6);
}

// ---------------------------------------------------------------- outfits
function drawBodyPattern(ctx, cfg) {
  ctx.save(); bodyPath(ctx); ctx.clip();
  const p = cfg.pattern || [];
  if (p.includes('stripes')) {
    ctx.fillStyle = cfg.patternColor || 'rgba(255,255,255,0.35)';
    for (let y = BODY_TOP + 40; y < BODY_BOT; y += 44) ctx.fillRect(0, y, CARD_W, 16);
  }
  if (p.includes('pinstripe')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    for (let x = CX - 140; x < CX + 140; x += 22) { ctx.beginPath(); ctx.moveTo(x, BODY_TOP); ctx.lineTo(x, BODY_BOT); ctx.stroke(); }
  }
  if (p.includes('vest')) {
    ctx.fillStyle = PALETTE.shirt;
    ctx.beginPath(); ctx.moveTo(CX - 46, BODY_TOP); ctx.lineTo(CX, BODY_TOP + 120); ctx.lineTo(CX + 46, BODY_TOP); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(CX - 46, BODY_TOP); ctx.lineTo(CX, BODY_TOP + 120); ctx.lineTo(CX + 46, BODY_TOP); stroke(ctx, 5);
  }
  if (p.includes('hivis')) {
    // a hi-vis safety vest over the shirt: two orange panels with a gap down the middle, white reflective bands
    const vc = cfg.vestColor || '#ff7a1a';
    ctx.fillStyle = vc;
    ctx.fillRect(0, BODY_TOP, CX - 26, CARD_H); ctx.fillRect(CX + 26, BODY_TOP, CARD_W, CARD_H);
    ctx.fillStyle = '#f4f6f8';
    for (const y of [BODY_TOP + 150, BODY_TOP + 230]) { ctx.fillRect(0, y, CX - 26, 18); ctx.fillRect(CX + 26, y, CARD_W, 18); }
    for (const x of [CX - 26, CX + 26]) { ctx.beginPath(); ctx.moveTo(x, BODY_TOP); ctx.lineTo(x, BODY_BOT); stroke(ctx, 4, 'rgba(26,26,31,0.7)'); }
  }
  if (p.includes('collar') || p.includes('tie')) {
    ctx.fillStyle = PALETTE.shirt;
    ctx.beginPath(); ctx.moveTo(CX - 40, BODY_TOP + 4); ctx.lineTo(CX, BODY_TOP + 46); ctx.lineTo(CX + 40, BODY_TOP + 4); ctx.lineTo(CX, BODY_TOP - 10); ctx.closePath(); ctx.fill(); stroke(ctx, 5);
  }
  if (p.includes('tie')) {
    ctx.fillStyle = cfg.tie || PALETTE.tieRed;
    ctx.beginPath(); ctx.moveTo(CX - 12, BODY_TOP + 34); ctx.lineTo(CX + 12, BODY_TOP + 34); ctx.lineTo(CX + 20, BODY_TOP + 160); ctx.lineTo(CX, BODY_TOP + 184); ctx.lineTo(CX - 20, BODY_TOP + 160); ctx.closePath(); ctx.fill(); stroke(ctx, 5);
  }
  if (p.includes('buttons')) {
    ctx.beginPath(); ctx.moveTo(CX, BODY_TOP + 40); ctx.lineTo(CX, BODY_BOT); stroke(ctx, 4, 'rgba(26,26,31,0.6)');
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(CX + 18, BODY_TOP + 80 + i * 62, 10, 0, Math.PI * 2); ctx.fill(); stroke(ctx, 4); }
  }
  if (p.includes('belt')) { ctx.fillStyle = INK; ctx.fillRect(0, BODY_BOT - 70, CARD_W, 16); ctx.fillStyle = PALETTE.hatYellow; ctx.fillRect(CX - 14, BODY_BOT - 74, 28, 24); }
  ctx.restore();
}

function drawHair(ctx, cfg, singed) {
  const top = CY - R;
  if (singed) {                       // frizzy dark tuft + a curl of smoke
    ctx.beginPath(); let x = CX - 72; ctx.moveTo(x, top + 22);
    for (let i = 0; i < 12; i++) { x += 12; ctx.lineTo(x, top - 6 - (i % 2 ? 24 : 0) - Math.abs(Math.sin(i * 1.7)) * 6); }
    ctx.lineTo(CX + 72, top + 22); ctx.closePath(); ctx.fillStyle = PALETTE.soot; ctx.fill(); stroke(ctx, 5);
    ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(CX + R * 0.95, top + 40, 14, Math.PI * 0.2, Math.PI * 1.6); ctx.moveTo(CX + R * 1.12, top + 6); ctx.arc(CX + R * 1.02, top + 8, 10, 0, Math.PI * 1.4); stroke(ctx, 6, '#8a8f9c'); ctx.globalAlpha = 1;
    return;
  }
  if (cfg.hair === 'tuft') {
    ctx.beginPath(); ctx.moveTo(CX - 18, top + 6); ctx.quadraticCurveTo(CX - 30, top - 30, CX - 4, top - 34);
    ctx.moveTo(CX + 2, top + 4); ctx.quadraticCurveTo(CX + 4, top - 36, CX + 30, top - 30); stroke(ctx, 8);
  } else if (cfg.hair === 'part') {
    ctx.save(); headPath(ctx); ctx.clip();
    ctx.fillStyle = PALETTE.hair; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(CARD_W, 0); ctx.lineTo(CARD_W, CY - R * 0.62);
    for (let i = 0; i <= 10; i++) ctx.lineTo(CARD_W - (i / 10) * CARD_W, CY - R * 0.62 + Math.sin(i * 1.4) * 8 - (i > 6 ? 10 : 0));
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(CX - R * 0.35, top + 4); ctx.lineTo(CX - R * 0.25, CY - R * 0.66); stroke(ctx, 5, '#555');
    ctx.restore();
  } else if (cfg.hair === 'curls') {
    ctx.fillStyle = PALETTE.hair;
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.15 + (i / 6) * 0.7); ctx.beginPath(); ctx.arc(CX + Math.cos(a) * R * 0.97, CY + Math.sin(a) * R * 0.97, 24, 0, Math.PI * 2); ctx.fill(); }
  }
}

function drawHat(ctx, cfg) {
  // hats hug the skull (the card keeps 40 px of headroom), brims may stick out sideways
  const col = cfg.hatColor || PALETTE.hatYellow;
  const line = cfg.hat === 'cap' ? CY - R * 0.42 : CY - R * 0.36;
  if (!cfg.hat) return;
  ctx.save(); headPath(ctx); ctx.clip();
  ctx.fillStyle = col; ctx.fillRect(0, 0, CARD_W, line);
  if (cfg.hat === 'hardhat') { ctx.beginPath(); ctx.moveTo(CX, 0); ctx.lineTo(CX, line); stroke(ctx, 7); ctx.beginPath(); ctx.moveTo(CX - R * 0.5, line); ctx.quadraticCurveTo(CX - R * 0.45, CY - R * 0.9, CX - R * 0.1, CY - R * 0.98); stroke(ctx, 4, 'rgba(255,255,255,0.7)'); }
  ctx.restore();
  // re-ink the skull edge over the hat, then the brim
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, CARD_W, line + 1); ctx.clip(); headPath(ctx); stroke(ctx, 6); ctx.restore();
  if (cfg.hat === 'cap') {
    ctx.beginPath(); ctx.moveTo(CX - R * 0.92, line); ctx.lineTo(CX + R * 0.6, line); stroke(ctx, 7);
    ctx.beginPath(); ctx.ellipse(CX + R * 0.78, line, R * 0.42, R * 0.085, -0.05, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); stroke(ctx, 7);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(CX, CY - R + 4, 9, 0, Math.PI * 2); ctx.fill(); stroke(ctx, 4);
  } else if (cfg.hat === 'hardhat') {
    ctx.beginPath(); ctx.ellipse(CX, line, R * 1.1, R * 0.1, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); stroke(ctx, 7);
  }
}

function drawSoot(ctx) {
  ctx.save(); headPath(ctx); ctx.clip();
  for (const [x, y, r] of [[CX - R * 0.55, CY + R * 0.25, R * 0.26], [CX + R * 0.45, CY - R * 0.48, R * 0.22], [CX + R * 0.6, CY + R * 0.5, R * 0.16]]) {
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(43,37,48,0.62)'); g.addColorStop(1, 'rgba(43,37,48,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}


function drawLockedClothes(ctx,cfg) {
  ctx.save(); bodyPath(ctx); ctx.clip();
  const gold='#e7bd72', dark='#29232a';
  if(cfg.uniform==='robe') {
    const w=34;
    ctx.fillStyle='#f7e4be'; ctx.beginPath();ctx.moveTo(CX-63,BODY_TOP);ctx.lineTo(CX-8,BODY_TOP+95);ctx.lineTo(CX-8,BODY_BOT);ctx.lineTo(CX+28,BODY_BOT);ctx.lineTo(CX+28,BODY_TOP+100);ctx.lineTo(CX+65,BODY_TOP);ctx.closePath();ctx.fill();stroke(ctx,6);
    ctx.fillStyle=cfg.sash || '#bd3434';ctx.fillRect(CX-150,BODY_BOT-100,300,35);ctx.strokeStyle=dark;ctx.lineWidth=5;ctx.strokeRect(CX-150,BODY_BOT-100,300,35);
    ctx.beginPath();ctx.arc(CX-42,BODY_BOT-82,17,0,Math.PI*2);ctx.fill();stroke(ctx,5);
  } else if(cfg.uniform==='armor') {
    for(let y=BODY_TOP+38;y<BODY_BOT;y+=47){ctx.fillStyle=cfg.plate||'#9c3330';ctx.fillRect(CX-128,y,256,34);ctx.strokeStyle=dark;ctx.lineWidth=5;ctx.strokeRect(CX-128,y,256,34);for(let x=CX-77;x<CX+92;x+=25){ctx.fillStyle=gold;ctx.beginPath();ctx.arc(x,y+16,3.8,0,Math.PI*2);ctx.fill();}}
    ctx.fillStyle=dark;ctx.fillRect(CX-11,BODY_TOP,22,BODY_H);ctx.fillStyle=gold;ctx.fillRect(CX-12,BODY_BOT-43,24,18);
  } else if (['casual','overalls','vest','tie','police'].includes(cfg.uniform)) {
    if(cfg.uniform==='overalls') {ctx.fillStyle='#e2ad39';ctx.fillRect(0,BODY_TOP,CARD_W,BODY_H);ctx.fillStyle=cfg.body;ctx.fillRect(CX-75,BODY_TOP+100,150,BODY_H);for(const d of [-1,1]){ctx.fillRect(CX+d*50-12,BODY_TOP,24,115);ctx.fillStyle=gold;ctx.beginPath();ctx.arc(CX+d*50,BODY_TOP+105,7,0,Math.PI*2);ctx.fill();ctx.fillStyle=cfg.body;}ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(CX-40,BODY_TOP+145,80,58);}
    if(cfg.uniform==='vest'||cfg.uniform==='tie'||cfg.uniform==='police'){ctx.fillStyle='#eee6d7';ctx.beginPath();ctx.moveTo(CX-43,BODY_TOP);ctx.lineTo(CX,BODY_TOP+68);ctx.lineTo(CX+43,BODY_TOP);ctx.closePath();ctx.fill();stroke(ctx,5);ctx.fillStyle=cfg.uniform==='police'?'#253143':'#935a32';ctx.beginPath();ctx.moveTo(CX-14,BODY_TOP+40);ctx.lineTo(CX+14,BODY_TOP+40);ctx.lineTo(CX+17,BODY_TOP+170);ctx.lineTo(CX,BODY_TOP+190);ctx.lineTo(CX-17,BODY_TOP+170);ctx.closePath();ctx.fill();stroke(ctx,4);}
    if(cfg.uniform==='police'){ctx.fillStyle=gold;ctx.beginPath();ctx.arc(CX+62,BODY_TOP+95,15,0,Math.PI*2);ctx.fill();stroke(ctx,4);ctx.fillStyle=INK;ctx.fillRect(CX-140,BODY_BOT-42,280,26);ctx.fillStyle=gold;ctx.fillRect(CX-16,BODY_BOT-42,32,25);}
    if(cfg.uniform==='vest'){for(let y=BODY_TOP+75;y<BODY_BOT;y+=43){ctx.fillStyle=gold;ctx.beginPath();ctx.arc(CX+32,y,5,0,Math.PI*2);ctx.fill();}}
    if(cfg.uniform==='casual'){ctx.beginPath();ctx.ellipse(CX,BODY_TOP+7,46,20,0,0,Math.PI*2);stroke(ctx,5);}
  } else { // shirt with small collar and seam
    ctx.fillStyle='#f4e7d4';ctx.beginPath();ctx.moveTo(CX-48,BODY_TOP);ctx.lineTo(CX,BODY_TOP+63);ctx.lineTo(CX+48,BODY_TOP);ctx.closePath();ctx.fill();stroke(ctx,5);
    ctx.beginPath();ctx.moveTo(CX,BODY_TOP+64);ctx.lineTo(CX,BODY_BOT);stroke(ctx,4);
    for(let y=BODY_TOP+94;y<BODY_BOT-20;y+=53){ctx.fillStyle=gold;ctx.beginPath();ctx.arc(CX+15,y,6,0,Math.PI*2);ctx.fill();}
  }
  ctx.restore();
}
function drawLockedHair(ctx,cfg) {
  if(cfg.hairStyle==='bald')return;
  if(cfg.hairStyle==='part') {ctx.save();headPath(ctx);ctx.clip();ctx.fillStyle=cfg.hairColor||INK;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(CARD_W,0);ctx.lineTo(CARD_W,CY-R*.35);ctx.quadraticCurveTo(CX+R*.6,CY-R*.82,CX-R*.15,CY-R*.72);ctx.quadraticCurveTo(CX-R*.7,CY-R*.65,0,CY-R*.3);ctx.closePath();ctx.fill();ctx.restore();return;}
  if(cfg.hairStyle==='curls'){ctx.save();ctx.fillStyle=cfg.hairColor||INK;for(let i=0;i<7;i++){const a=Math.PI*(1.12+i*.76/6);ctx.beginPath();ctx.arc(CX+Math.cos(a)*R*.86,CY+Math.sin(a)*R*.91,34,0,Math.PI*2);ctx.fill();stroke(ctx,4);}ctx.restore();return;}
  ctx.save();headPath(ctx);ctx.clip();ctx.fillStyle=INK;
  ctx.beginPath();ctx.moveTo(CX-R-5,CY+7);ctx.quadraticCurveTo(CX-R+25,CY-R+25,CX-53,CY-R);ctx.lineTo(CX-18,CY-R+44);ctx.lineTo(CX-58,CY-R+54);ctx.quadraticCurveTo(CX-R+54,CY-R+81,CX-R+30,CY+7);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(CX+R+3,CY+1);ctx.quadraticCurveTo(CX+R-12,CY-R+38,CX+44,CY-R);ctx.lineTo(CX+63,CY-R+43);ctx.quadraticCurveTo(CX+R-47,CY-R+50,CX+R-18,CY+4);ctx.closePath();ctx.fill();
  ctx.restore();
}
function drawLockedHat(ctx,cfg) {
  const col=cfg.hatColor || '#27323d', brimY=CY-R*.52, x=CX;
  if(cfg.hat==='none')return;
  if(['moderncap','policecap','flatcap','bowler','hardhat'].includes(cfg.hat)) {
    const h=cfg.hat, y=h==='bowler'?brimY-88:brimY-66;
    ctx.beginPath();ctx.moveTo(x-R*.94,brimY);ctx.bezierCurveTo(x-R*.90,y-36,x+R*.84,y-36,x+R*.94,brimY);ctx.closePath();ctx.fillStyle=col;ctx.fill();stroke(ctx,9);
    ctx.beginPath();ctx.ellipse(x+(h==='moderncap'?R*.18:0),brimY,R*(h==='bowler'?1.18:1.03),h==='flatcap'?18:13,0,0,Math.PI*2);ctx.fillStyle=h==='policecap'||h==='bowler'?'#25252b':col;ctx.fill();stroke(ctx,7);
    if(h==='policecap'){ctx.fillStyle='#eac36b';ctx.beginPath();ctx.arc(x,brimY-32,12,0,Math.PI*2);ctx.fill();stroke(ctx,4);}
    if(h==='hardhat'||h==='flatcap'){for(const u of [-.6,-.3,0,.3,.6]){ctx.beginPath();ctx.moveTo(x+u*45,y-16);ctx.quadraticCurveTo(x+u*R*.7,y+8,x+u*R,brimY-5);stroke(ctx,4,h==='flatcap'?'#d4e5ef':'#b9822a');}}
  } else if(cfg.hat==='cone') {
    ctx.beginPath();ctx.moveTo(x,3);ctx.quadraticCurveTo(x+55,12,x+R*1.12,brimY);ctx.quadraticCurveTo(x,brimY+25,x-R*1.12,brimY);ctx.quadraticCurveTo(x-75,24,x,3);ctx.closePath();ctx.fillStyle=col;ctx.fill();stroke(ctx,9);
    for(const u of [-.72,-.36,0,.36,.72]){ctx.beginPath();ctx.moveTo(x+u*22,22);ctx.quadraticCurveTo(x+u*90,60,x+u*R,brimY);stroke(ctx,4,'#a18b68');}
  }else if(cfg.hat==='captain'||cfg.hat==='helmet'||cfg.hat==='cap'){
    const y=cfg.hat==='captain'?5:16;
    ctx.save();headPath(ctx);ctx.clip();ctx.fillStyle=col;ctx.fillRect(0,0,CARD_W,brimY);ctx.restore();
    ctx.beginPath();ctx.moveTo(x-R*.86,brimY);ctx.bezierCurveTo(x-R*.78,y,x+R*.78,y,x+R*.86,brimY);ctx.closePath();ctx.fillStyle=col;ctx.fill();stroke(ctx,10);
    for(const u of [-.7,-.35,0,.35,.7]){ctx.beginPath();ctx.moveTo(x+u*60,y+29);ctx.quadraticCurveTo(x+u*R*.7,y+44,x+u*R,brimY);stroke(ctx,5,'#bca47d');}
    if(cfg.hat==='captain'){ctx.beginPath();ctx.ellipse(x,brimY+2,R*1.21,18,-.04,0,Math.PI*2);ctx.fillStyle='#2b2429';ctx.fill();stroke(ctx,8);ctx.beginPath();ctx.ellipse(x,brimY+1,R*1.14,13,-.04,0,Math.PI*2);stroke(ctx,4,'#dbb76a');}
    else {ctx.beginPath();ctx.ellipse(x,brimY,R*.98,13,0,0,Math.PI*2);ctx.fillStyle='#2b2429';ctx.fill();stroke(ctx,6);}
    ctx.fillStyle='#e6c078';ctx.beginPath();ctx.arc(x,y+35,11,0,Math.PI*2);ctx.fill();stroke(ctx,4);
  }else if(cfg.hat==='headband') {
    ctx.save();headPath(ctx);ctx.clip();ctx.fillStyle=col;ctx.fillRect(0,CY-R*.73,CARD_W,38);ctx.strokeStyle=INK;ctx.lineWidth=6;ctx.strokeRect(0,CY-R*.73,CARD_W,38);ctx.restore();
    ctx.fillStyle='#ead2a0';ctx.beginPath();ctx.arc(x,CY-R*.73+19,13,0,Math.PI*2);ctx.fill();stroke(ctx,4);
  }
}

/** Paint the whole card. cfg = character look; pose; expression name; marks { soot, singed, turn (-1..1) }. */
export function drawCard(ctx, cfg, pose = 'stand', expr = 'neutral', marks = {}) {
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  const e = EXPRESSIONS[expr] || EXPRESSIONS.neutral, turn = cfg.locked ? 0 : (marks.turn ?? cfg.turn ?? 0.4);
  // legs with hook feet
  const legs = LEGS[(ARMS[pose] || ARMS.stand).legs || 'stand'];
  for (const s of [-1, 1]) {
    const [hip, knee, foot, d] = legs(s);
    hose(ctx, hip, knee, foot);
    // fix round 4: a filled ink shoe, toe pointing `d` (a thin hook read as "no feet")
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(foot[0] + d * 14, foot[1] + 4, 25, 12, d * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  // body
  bodyPath(ctx, 8); ctx.fillStyle = INK; ctx.fill();
  bodyPath(ctx); ctx.fillStyle = cfg.body; ctx.fill();
  if(cfg.locked) drawLockedClothes(ctx,cfg); else drawBodyPattern(ctx, cfg);
  // arms
  const a = ARMS[pose] || ARMS.stand;
  hose(ctx, ...a.L);
  const r = a.R || a.L.map(mirror);
  hose(ctx, ...r);
  if (a.finger) { const h = r[2]; ctx.beginPath(); ctx.moveTo(...h); ctx.lineTo(h[0] + 18, h[1] - 8); stroke(ctx, LIMB * 0.9); }
  // fix round 4: every arm ends in a round ink hand (bare line ends read as "no hands"); drawn hands below add fingers
  ctx.fillStyle = INK;
  for (const h of [a.L[2], r[2]]) { ctx.beginPath(); ctx.arc(h[0], h[1], 12, 0, Math.PI * 2); ctx.fill(); }
  if (a.thumb || a.open) {          // a drawn hand: an ink fist with a thumb up, or an open hand with four fingers
    for (const h of a.open === 'both' ? [a.L[2], r[2]] : [r[2]]) {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(h[0], h[1], 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      if (a.thumb) { ctx.moveTo(h[0] - 3, h[1] - 8); ctx.lineTo(h[0] - 5, h[1] - 40); }
      else for (let i = 0; i < 4; i++) { const an = -Math.PI / 2 + (i - 1.5) * 0.45; ctx.moveTo(h[0] + Math.cos(an) * 8, h[1] + Math.sin(an) * 8); ctx.lineTo(h[0] + Math.cos(an) * 30, h[1] + Math.sin(an) * 30); }
      stroke(ctx, LIMB * 1.3);
    }
  }
  // head: ink first (heavier toward lower right, away from the sun), then the white face
  headPath(ctx, (ang) => OUTLINE * (1 + 0.75 * Math.max(0, Math.cos(ang - Math.PI / 4))));
  ctx.fillStyle = INK; ctx.fill();
  headPath(ctx); ctx.fillStyle = PALETTE.head; ctx.fill();
  if(cfg.locked) drawLockedHair(ctx,cfg); else if (cfg.hair === 'part' && !marks.singed) drawHair(ctx, cfg, false);
  // face
  const fx = CX + turn * R * 0.12, ey = CY - R * 0.02;
  if (e.cheeks) {
    ctx.fillStyle = PALETTE.cheek; ctx.globalAlpha = 0.55;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * R * 0.48, CY + R * 0.28, R * 0.13, R * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  if (marks.soot) drawSoot(ctx);
  drawEyes(ctx, e.eyes, fx, ey, turn, cfg.locked);
  drawBrows(ctx, e, fx, ey, cfg);
  if(cfg.glasses){for(const d of [-1,1]){ctx.beginPath();ctx.arc(fx+d*R*.3,ey,R*.22,0,Math.PI*2);stroke(ctx,6);}ctx.beginPath();ctx.moveTo(fx-R*.08,ey);ctx.lineTo(fx+R*.08,ey);stroke(ctx,5);}
  drawNose(ctx, fx + turn * R * 0.08, CY + R * 0.2, turn);
  drawMouth(ctx, e.mouth, fx + turn * R * 0.05, CY + R * 0.46, turn);
  if (e.dazed) {                       // little dizzy swirl beside the head
    ctx.beginPath(); for (let i = 0; i < 40; i++) { const t = i / 39, an = t * Math.PI * 4, rr = 4 + t * 18; const x = CX + R * 0.88 + Math.cos(an) * rr, y = CY - R * 0.9 + Math.sin(an) * rr * 0.6; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } stroke(ctx, 4);
  }
  if(cfg.locked){drawLockedHat(ctx,cfg);} else {if (cfg.hair !== 'part' || marks.singed) drawHair(ctx, cfg, marks.singed); if (!marks.singed) drawHat(ctx, cfg);}
}

