// One critter per biome. All share the same hitbox (about 30 x 22 units,
// origin at the feet); only the drawing differs.

import { TAU } from '../config.js';
import { clamp } from '../util.js';
import { BIOMES } from '../biomes.js';
import { rrect } from './terrain.js';

const fs = ctx => { ctx.fill(); ctx.stroke(); };
function eye(ctx, x, y, r, L, dead, look = .5){
  ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.strokeStyle = L;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); fs(ctx);
  if (dead){
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - r * .55, y - r * .55); ctx.lineTo(x + r * .55, y + r * .55); ctx.moveTo(x + r * .55, y - r * .55); ctx.lineTo(x - r * .55, y + r * .55); ctx.stroke();
    return;
  }
  ctx.fillStyle = L; ctx.beginPath(); ctx.arc(x + r * look * .5, y + r * .1, r * .55, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x + r * look * .5 + r * .2, y - r * .2, r * .2, 0, TAU); ctx.fill();
}
function legs(ctx, xs, lp, L){
  ctx.strokeStyle = L; ctx.lineWidth = 2.5;
  ctx.beginPath(); xs.forEach((lx, i) => { const o = i % 2 ? -lp : lp; ctx.moveTo(lx, -4); ctx.lineTo(lx + o - 2, 0); }); ctx.stroke();
}

const KINDS = {
  ladybug(ctx, c, L, t, dead, lp){
    legs(ctx, [-8, 0, 8], lp, L);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-15, -4); ctx.quadraticCurveTo(-15, -24, 0, -24); ctx.quadraticCurveTo(14, -24, 14, -4); ctx.closePath();
    ctx.fillStyle = '#E8453C'; fs(ctx);
    ctx.fillStyle = '#A82A22'; ctx.beginPath(); ctx.moveTo(-15, -4); ctx.quadraticCurveTo(-13, -10, -4, -7); ctx.lineTo(14, -6); ctx.lineTo(14, -4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = L; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-1, -23.5); ctx.lineTo(-2, -5); ctx.stroke();
    ctx.fillStyle = L; ctx.beginPath(); for (const [ox, oy, r] of [[-8, -15, 3], [5, -17, 2.6], [6, -10, 2.2], [-10, -8, 2]]){ ctx.moveTo(ox + r, oy); ctx.arc(ox, oy, r, 0, TAU); } ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-5, -20, 5, 2, -.3, 0, TAU); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = L; ctx.fillStyle = '#2A1A12'; ctx.beginPath(); ctx.arc(15, -9, 7, 0, TAU); fs(ctx);
    eye(ctx, 17, -11, 3.4, L, dead);
    ctx.strokeStyle = L; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(17, -15); ctx.quadraticCurveTo(19, -22, 24, -22); ctx.stroke();
  },
  snail(ctx, c, L, t, dead){
    const st = dead ? 0 : Math.sin(c.hop * .8) * 1.5;
    ctx.lineWidth = 2.5; ctx.strokeStyle = L;
    ctx.fillStyle = '#E9CFA0';
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-16, -6, -8, -6); ctx.lineTo(10, -6 + st * .3); ctx.quadraticCurveTo(18, -8, 18, -14); ctx.quadraticCurveTo(22, -14, 22, -6); ctx.quadraticCurveTo(22, 0, 14, 0); ctx.closePath(); fs(ctx);
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(17, -13); ctx.lineTo(16 + st, -24); ctx.moveTo(20, -13); ctx.lineTo(22 + st, -23); ctx.stroke();
    eye(ctx, 16 + st, -25, 2.6, L, dead); eye(ctx, 22 + st, -24, 2.4, L, dead);
    ctx.lineWidth = 2.5; ctx.fillStyle = '#D98B3A'; ctx.beginPath(); ctx.arc(-1, -14, 11, 0, TAU); fs(ctx);
    ctx.strokeStyle = '#8E5524'; ctx.lineWidth = 2; ctx.beginPath();
    for (let a = 0; a < 10; a += .3){ const r = 9 - a * .85; if (r < .5) break; const x = -1 + Math.cos(a + 1) * r, y = -14 + Math.sin(a + 1) * r; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-5, -21, 4, 2, -.4, 0, TAU); ctx.fill();
  },
  scorpion(ctx, c, L, t, dead, lp){
    legs(ctx, [-9, -3, 3, 9], lp * .8, L);
    const sw = dead ? 0 : Math.sin(c.hop * .7) * .15;
    ctx.lineWidth = 2.5; ctx.strokeStyle = L; ctx.fillStyle = '#C9773A';
    // tail
    ctx.save(); ctx.translate(-12, -8); ctx.rotate(sw);
    const segs = [[-4, -4], [-6, -12], [-3, -20], [4, -24]];
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0); for (const [x, y] of segs) ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = '#C9773A'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#E3A04A'; ctx.strokeStyle = L; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -27); ctx.quadraticCurveTo(12, -26, 10, -18); ctx.quadraticCurveTo(8, -22, 4, -21); ctx.closePath(); fs(ctx);
    ctx.restore();
    ctx.lineWidth = 2.5; ctx.fillStyle = '#C9773A';
    ctx.beginPath(); ctx.ellipse(0, -7, 14, 6.5, 0, 0, TAU); fs(ctx);
    ctx.strokeStyle = '#9C5426'; ctx.lineWidth = 1.4; ctx.beginPath(); for (const x of [-7, -2, 3]){ ctx.moveTo(x, -12.5); ctx.lineTo(x - 1, -2); } ctx.stroke();
    // pincers
    ctx.strokeStyle = L; ctx.lineWidth = 2.2; ctx.fillStyle = '#D9884A';
    for (const [dy, s] of [[-2, 1], [-10, .85]]){
      ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(18, dy); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(21, dy, 4.5 * s, 3.5 * s, 0, 0, TAU); fs(ctx);
      ctx.beginPath(); ctx.moveTo(23, dy - 1); ctx.lineTo(27, dy - 3); ctx.moveTo(23, dy + 1); ctx.lineTo(27, dy + 2); ctx.stroke();
    }
    eye(ctx, 10, -12, 2.4, L, dead);
  },
  crab(ctx, c, L, t, dead, lp){
    ctx.strokeStyle = L; ctx.lineWidth = 2.4;
    ctx.beginPath(); for (const [x, s] of [[-10, 1], [-5, -1], [5, 1], [10, -1]]){ ctx.moveTo(x, -6); ctx.lineTo(x * 1.5 + s * lp, -2); ctx.lineTo(x * 1.6 + s * lp, 0); } ctx.stroke();
    const cl = dead ? 0 : Math.sin(c.hop * 1.2) * 2;
    ctx.fillStyle = '#E8573C';
    for (const sx of [-1, 1]){
      ctx.beginPath(); ctx.moveTo(sx * 9, -12); ctx.lineTo(sx * 15, -20 + cl * sx); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx * 15, -18 + cl * sx); ctx.arc(sx * 15, -22 + cl * sx, 5.5, Math.PI * .5 + (sx > 0 ? -.4 : .4), Math.PI * 2.1 + (sx > 0 ? -.4 : .4)); ctx.closePath(); fs(ctx);
    }
    ctx.beginPath(); ctx.ellipse(0, -10, 14, 8.5, 0, 0, TAU); fs(ctx);
    ctx.fillStyle = '#FF8A6E'; ctx.beginPath(); ctx.ellipse(-3, -14, 7, 2.6, -.2, 0, TAU); ctx.fill();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-4, -17); ctx.lineTo(-4, -22); ctx.moveTo(4, -17); ctx.lineTo(4, -22); ctx.stroke();
    eye(ctx, -4, -24, 2.8, L, dead); eye(ctx, 4, -24, 2.8, L, dead);
  },
  snowpuff(ctx, c, L, t, dead, lp){
    ctx.strokeStyle = L; ctx.lineWidth = 2.5; ctx.fillStyle = '#9CB5CF';
    for (const x of [-6, 6]){ ctx.beginPath(); ctx.ellipse(x + (x > 0 ? lp : -lp) * .5, -1.5, 4, 2.4, 0, 0, TAU); fs(ctx); }
    ctx.fillStyle = '#F7FAFD'; ctx.beginPath();
    for (let i = 0; i < 12; i++){ const a = i / 12 * TAU, r = 13 + (i % 2) * 1.8; ctx.lineTo(Math.cos(a) * r, -13 + Math.sin(a) * r * .9); }
    ctx.closePath(); fs(ctx);
    ctx.fillStyle = '#DCE7F2'; ctx.beginPath(); ctx.ellipse(2, -6, 10, 4, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,190,.7)'; ctx.beginPath(); ctx.ellipse(-2, -10, 2.6, 1.6, 0, 0, TAU); ctx.ellipse(11, -10, 2.4, 1.5, 0, 0, TAU); ctx.fill();
    eye(ctx, 2, -15, 3.6, L, dead); eye(ctx, 9, -15, 3.2, L, dead);
    ctx.strokeStyle = L; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-2, -27); ctx.quadraticCurveTo(0, -31, 3, -27); ctx.stroke();
  },
  newt(ctx, c, L, t, dead, lp){
    const wv = dead ? 0 : Math.sin(c.hop * .9);
    ctx.strokeStyle = L; ctx.lineWidth = 2.4;
    ctx.beginPath(); for (const [x, s] of [[-7, 1], [7, -1]]){ ctx.moveTo(x, -6); ctx.lineTo(x - 4 + s * lp, 0); ctx.moveTo(x + 2, -6); ctx.lineTo(x + 5 - s * lp, 0); } ctx.stroke();
    ctx.fillStyle = '#3B2232'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(14, -6); ctx.quadraticCurveTo(22, -14, 16, -16); ctx.quadraticCurveTo(10, -14, 6, -13);
    ctx.quadraticCurveTo(-6, -13, -12, -9); ctx.quadraticCurveTo(-20, -6 + wv * 2, -28, -9 + wv * 4); ctx.quadraticCurveTo(-20, -2 + wv * 2, -10, -3); ctx.quadraticCurveTo(4, -2, 14, -6); ctx.closePath(); fs(ctx);
    const g = .5 + .5 * Math.sin(t * 4 + c.hop);
    ctx.fillStyle = `rgba(255,138,61,${.25 + .2 * g})`; ctx.beginPath(); ctx.ellipse(-2, -8, 16, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); for (const [x, y, r] of [[-8, -9, 2.2], [-1, -10, 2.4], [6, -9, 2], [-16, -7, 1.6], [12, -12, 1.6]]){ ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
    ctx.fillStyle = '#FFD27A'; ctx.beginPath(); ctx.arc(-1, -10.5, 1, 0, TAU); ctx.fill();
    eye(ctx, 15, -13, 2.8, L, dead);
  },
  shroomling(ctx, c, L, t, dead, lp){
    ctx.strokeStyle = L; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-5 + lp, 0); ctx.moveTo(4, -6); ctx.lineTo(5 - lp, 0); ctx.stroke();
    ctx.fillStyle = '#F2E6D0'; rrect(ctx, -7, -16, 14, 12, 5); fs(ctx);
    const g = .5 + .5 * Math.sin(t * 3 + c.hop);
    ctx.fillStyle = `rgba(255,122,217,${.15 + .2 * g})`; ctx.beginPath(); ctx.arc(0, -18, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = '#C45FE0'; ctx.beginPath(); ctx.moveTo(-15, -14); ctx.quadraticCurveTo(-15, -30, 0, -30); ctx.quadraticCurveTo(15, -30, 15, -14); ctx.quadraticCurveTo(0, -11, -15, -14); ctx.closePath(); fs(ctx);
    ctx.fillStyle = '#FFE8FF'; ctx.beginPath(); for (const [x, y, r] of [[-7, -23, 2.6], [3, -26, 2.2], [9, -19, 1.8], [-1, -18, 1.5]]){ ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
    eye(ctx, 0, -11, 2.4, L, dead); eye(ctx, 5, -11, 2.2, L, dead);
  },
  clockwork(ctx, c, L, t, dead, lp){
    legs(ctx, [-8, 0, 8], lp, L);
    ctx.lineWidth = 2.5; ctx.strokeStyle = L;
    // wind-up key
    ctx.save(); ctx.translate(-3, -23); ctx.rotate(dead ? 0 : t * 4);
    ctx.fillStyle = '#E9C46A'; ctx.fillRect(-1.2, -2, 2.4, 6);
    ctx.beginPath(); ctx.ellipse(-4, -3, 3.5, 2.4, 0, 0, TAU); ctx.ellipse(4, -3, 3.5, 2.4, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 2.5; ctx.fillStyle = '#C9A24A';
    ctx.beginPath(); ctx.moveTo(-15, -4); ctx.quadraticCurveTo(-15, -22, 0, -22); ctx.quadraticCurveTo(14, -22, 14, -4); ctx.closePath(); fs(ctx);
    ctx.fillStyle = '#A8812F'; ctx.fillRect(-14, -8, 28, 4);
    ctx.fillStyle = '#F4E3A6'; ctx.beginPath(); for (const [x, y] of [[-9, -13], [-3, -17], [4, -17], [9, -12]]){ ctx.moveTo(x + 1.3, y); ctx.arc(x, y, 1.3, 0, TAU); } ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-4, -18, 5, 2, -.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7A8494'; ctx.beginPath(); ctx.arc(15, -9, 7, 0, TAU); fs(ctx);
    ctx.fillStyle = '#9AE6FF'; ctx.beginPath(); ctx.arc(17, -10, 3.2, 0, TAU); ctx.fill(); ctx.lineWidth = 1.4; ctx.stroke();
    if (dead){ ctx.strokeStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(15.5, -12); ctx.lineTo(18.5, -8); ctx.moveTo(18.5, -12); ctx.lineTo(15.5, -8); ctx.stroke(); }
    else { ctx.fillStyle = L; ctx.beginPath(); ctx.arc(17.6, -10, 1.3, 0, TAU); ctx.fill(); }
  },
};

export function drawCritters(ctx, list, camX, camY, VW, t){
  for (const c of list){
    const x = c.x - camX, y = c.y - camY; if (x < -40 || x > VW + 40) continue;
    const B = BIOMES[c.b], L = B.line, dir = c.vx < 0 ? -1 : 1;
    ctx.save(); ctx.translate(x, y);
    let sx = 1, sy = 1;
    if (c.dead === 'squash'){ sy = .35; sx = 1.5; ctx.globalAlpha = clamp(1 - (c.t - .3) / .3, 0, 1); }
    else if (c.dead === 'bowl'){ ctx.translate(0, -10); ctx.rotate(c.rot); ctx.translate(0, 10); }
    else { const h = Math.abs(Math.sin(c.hop)); sy = 1 - h * .08; sx = 1 + h * .06; }
    ctx.scale(sx * dir, sy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    KINDS[B.critter](ctx, c, L, t, !!c.dead, c.dead ? 0 : Math.sin(c.hop * 1.3) * 3);
    ctx.restore();
  }
}
