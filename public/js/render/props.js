// Coins, floating power-ups, the "Best" flag and power-up effects on the weasel.

import { TAU, PW, PH } from '../config.js';
import { POWERS } from '../sim.js';

export function drawCoins(ctx, coins, camX, camY, VW, t){
  for (const c of coins){
    const x = c.x - camX, y = c.y - camY + Math.sin(t * 4 + c.seed) * 2.5;
    if (x < -30 || x > VW + 30) continue;
    ctx.save(); ctx.translate(x, y);
    if (c.gem){
      const g = .5 + .5 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(125,227,255,${.2 + .2 * g})`; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill();
      ctx.rotate(Math.sin(t * 3 + c.seed) * .2);
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(11, -4); ctx.lineTo(0, 14); ctx.lineTo(-11, -4); ctx.closePath();
      ctx.fillStyle = '#7DE3FF'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#123A55'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(11, -4); ctx.moveTo(0, -14); ctx.lineTo(-4, -4); ctx.lineTo(0, 14); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-5, -9, 3, 3);
    } else {
      const k = Math.cos(t * 5 + c.seed);
      ctx.scale(Math.max(.18, Math.abs(k)), 1);
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fillStyle = '#FFC83D'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5A3A08'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = '#E39A12'; ctx.stroke();
      if (k > 0){ ctx.fillStyle = '#FFF6D0'; ctx.fillRect(-5, -6, 2.5, 6); }
    }
    ctx.restore();
  }
}

function bubbleIcon(ctx, kind){
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'magnet'){
    ctx.beginPath(); ctx.arc(0, -1, 8, Math.PI, 0, true); ctx.lineWidth = 10; ctx.strokeStyle = '#1A110B'; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = '#E8453C'; ctx.stroke();
    ctx.fillStyle = '#DDE3EA'; ctx.strokeStyle = '#1A110B'; ctx.lineWidth = 2;
    for (const sx of [-8, 8]){ ctx.fillRect(sx - 4, -7, 8, 5); ctx.strokeRect(sx - 4, -7, 8, 5); }
  } else if (kind === 'frenzy'){
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fillStyle = '#FFC83D'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5A3A08'; ctx.stroke();
    ctx.font = "13px 'Lilita One', system-ui, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5A3A08'; ctx.fillText('x2', 0, 1); ctx.textBaseline = 'alphabetic';
  } else {
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fillStyle = 'rgba(190,235,255,.9)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#2C6E96'; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-3.5, -3.5, 3.2, 2, -.7, 0, TAU); ctx.fill();
    ctx.font = "11px 'Lilita One', system-ui, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2C6E96'; ctx.fillText('+1', 1, 2.5); ctx.textBaseline = 'alphabetic';
  }
}
export function drawPowerBubbles(ctx, list, camX, camY, VW, t){
  for (const b of list){
    const x = b.x - camX, y = b.y - camY + Math.sin(t * 2.5 + b.seed) * 6; if (x < -40 || x > VW + 40) continue;
    const col = POWERS[b.kind].col, pulse = 1 + Math.sin(t * 5 + b.seed) * .04;
    ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
    ctx.globalAlpha = .25 + .1 * Math.sin(t * 4); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#1A110B'; ctx.stroke();
    bubbleIcon(ctx, b.kind);
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-9, -10, 4, 2.4, -.7, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

export function drawRecordFlag(ctx, W, camX, camY, VW, t){
  if (W.farthest < 600) return;
  const wx = 80 + W.farthest, x = wx - camX; if (x < -40 || x > VW + 40) return;
  let gy = null;
  for (const s of W.segs) if (!s.falling && wx >= s.x && wx <= s.x + s.w) gy = gy === null ? s.y : Math.min(gy, s.y);
  const y = (gy === null ? W.refY : gy) - camY, top = y - 74;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.lineWidth = 7; ctx.strokeStyle = '#1A110B'; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#F5EBDD'; ctx.stroke();
  const wave = Math.sin(t * 6) * 3;
  ctx.beginPath(); ctx.moveTo(x + 2, top + 2); ctx.quadraticCurveTo(x + 22, top - 2 + wave, x + 44, top + 4); ctx.lineTo(x + 44, top + 26); ctx.quadraticCurveTo(x + 22, top + 20 + wave, x + 2, top + 26); ctx.closePath();
  ctx.fillStyle = W.recordPassed ? '#8CE07A' : '#D8382C'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#1A110B'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.font = "12px 'Lilita One', system-ui, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Best', x + 23, top + 14 + wave * .4);
  ctx.beginPath(); ctx.arc(x, top, 4, 0, TAU); ctx.fillStyle = '#FFC83D'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
  ctx.textBaseline = 'alphabetic';
}

// Magnet rings while it lasts; the bubble shield only shows for a moment when
// you pick one up (bubbleShow > 0) or when one catches you.
export function drawPowerFx(ctx, W, px, py, t, bubbleShow, playing){
  const cx = px + PW / 2, cy = py + PH / 2;
  if (W.pw.magnet > 0 && playing){
    ctx.strokeStyle = 'rgba(232,69,60,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++){ const u = ((t * 1.4 + i * .5) % 1); ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(cx, cy, 70 * (1 - u) + 20, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (bubbleShow > 0 && playing){
    const a = Math.min(1, bubbleShow / .35), grow = bubbleShow > 1.2 ? 1 + (bubbleShow - 1.2) * .8 : 1;
    const r = (38 + Math.sin(t * 4) * 1.5) * grow;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(160,220,255,.22)'; ctx.beginPath(); ctx.arc(cx, cy - 4, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(cx - r * .45, cy - 4 - r * .5, 7, 4, -.7, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

let tint = null, tintKey = '';
export function drawFrenzyTint(ctx, W, VW, VH, t, playing){
  if (W.pw.frenzy <= 0 || !playing) return;
  const key = Math.round(VW) + 'x' + Math.round(VH);
  if (key !== tintKey){
    tintKey = key;
    tint = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.max(VW, VH) * .75);
    tint.addColorStop(0, 'rgba(255,200,61,0)'); tint.addColorStop(1, 'rgba(255,200,61,1)');
  }
  ctx.globalAlpha = .22 + .07 * Math.sin(t * 8);
  ctx.fillStyle = tint; ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 1;
}
