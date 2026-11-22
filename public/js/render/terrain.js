// Platforms, their decorations, and springs.
// Platform bodies are filled with a per-biome texture baked once into a
// repeating pattern, so a platform costs a couple of fills, not hundreds.

import { TAU } from '../config.js';
import { hash, rgba } from '../util.js';
import { BIOMES } from '../biomes.js';
import { view } from './view.js';

function rrPath(ctx, x, y, w, h, rt, rb){
  ctx.beginPath();
  ctx.moveTo(x + rt, y); ctx.lineTo(x + w - rt, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rt);
  ctx.lineTo(x + w, y + h - rb); if (rb) ctx.quadraticCurveTo(x + w, y + h, x + w - rb, y + h);
  ctx.lineTo(x + rb, y + h); if (rb) ctx.quadraticCurveTo(x, y + h, x, y + h - rb);
  ctx.lineTo(x, y + rt); ctx.quadraticCurveTo(x, y, x + rt, y); ctx.closePath();
}
export function rrect(ctx, x, y, w, h, r){ ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

// ---------- body textures ----------
// draw(c, B, W, H): W x H tile; anything crossing an edge is drawn wrapped
function wrap(W, H, x, y, r, fn){
  const dxs = [0], dys = [0];
  if (x - r < 0) dxs.push(W); if (x + r > W) dxs.push(-W);
  if (y - r < 0) dys.push(H); if (y + r > H) dys.push(-H);
  for (const dx of dxs) for (const dy of dys) fn(x + dx, y + dy);
}
const TEX = {
  bricks:{ W:312, H:96, draw(c, B, W, H, glow){
    c.lineWidth = 2;
    for (let r = 0; r < 4; r++){
      const off = (r % 2) * 26;
      for (let bx = -off; bx < W; bx += 52){
        const k = hash(bx * .71 + r * 5.3 + 3);
        c.fillStyle = k > .55 ? B.bodyAlt : B.body;
        rrect(c, bx + 2, r * 24 + 2, 48, 20, 5); c.fill(); c.strokeStyle = B.bodyDark; c.stroke();
        if (bx < 0){ rrect(c, bx + W + 2, r * 24 + 2, 48, 20, 5); c.fill(); c.stroke(); }
        c.fillStyle = rgba('#FFFFFF', .12); c.fillRect(bx + 7, r * 24 + 5, 30, 2.5);
        if (bx < 0) c.fillRect(bx + W + 7, r * 24 + 5, 30, 2.5);
        const cx = bx + 26 < 0 ? bx + 26 + W : bx + 26;
        if (glow && k > .88){
          c.fillStyle = 'rgba(127,240,224,.28)'; c.beginPath(); c.arc(cx, r * 24 + 12, 11, 0, TAU); c.fill();
          c.fillStyle = '#7FF0E0'; c.beginPath(); c.moveTo(cx, r * 24 + 5); c.lineTo(cx + 4, r * 24 + 12); c.lineTo(cx, r * 24 + 19); c.lineTo(cx - 4, r * 24 + 12); c.closePath(); c.fill();
        } else if (!glow && k < .08){
          c.fillStyle = '#7FAE58'; c.beginPath(); c.ellipse(cx - 12, r * 24 + 4, 9, 4, 0, 0, TAU); c.fill();
        }
      }
    }
  } },
  loam:{ W:240, H:120, draw(c, B, W, H){
    c.fillStyle = B.bodyAlt;
    for (let i = 0; i < 26; i++){ const x = hash(i * 3.1) * W, y = hash(i * 4.7) * H, r = 3 + hash(i * 1.9) * 5; wrap(W, H, x, y, r * 1.3, (X, Y) => { c.beginPath(); c.ellipse(X, Y, r * 1.3, r, hash(i) * 3, 0, TAU); c.fill(); }); }
    c.strokeStyle = B.bodyDark; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 5; i++){
      const x = hash(i * 9.1 + 1) * W, y = hash(i * 7.3 + 2) * (H - 30) + 10;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y + 10, x + 6, y + 22); c.quadraticCurveTo(x, y + 30, x + 12, y + 34); c.stroke();
    }
    for (let i = 0; i < 18; i++){
      const x = hash(i * 5.5 + 3) * W, y = hash(i * 2.2 + 4) * H, r = 2.4 + hash(i * 8.8) * 2.5;
      wrap(W, H, x, y, r + 2, (X, Y) => {
        c.fillStyle = '#B9A48E'; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill();
        c.strokeStyle = B.bodyDark; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(X - r * .3, Y - r * .3, r * .35, 0, TAU); c.fill();
      });
    }
    for (let i = 0; i < 8; i++){
      const x = hash(i * 6.6 + 5) * W, y = hash(i * 3.9 + 6) * H;
      wrap(W, H, x, y, 6, (X, Y) => { c.fillStyle = ['#E8792F', '#D2452E', '#F2B933'][i % 3]; c.beginPath(); c.ellipse(X, Y, 5, 2.5, hash(i * 2) * 3, 0, TAU); c.fill(); });
    }
  } },
  strata:{ W:260, H:104, draw(c, B, W, H){
    for (let r = 0; r < 4; r++){
      const yy = r * 26 + 14, ph = r * 1.7, k = TAU / W;
      c.beginPath(); c.moveTo(0, yy + 3 * Math.sin(ph));
      for (let x = 0; x <= W; x += 5) c.lineTo(x, yy + 3 * Math.sin(x * k * 2 + ph));
      for (let x = W; x >= 0; x -= 5) c.lineTo(x, yy + 10 + 3 * Math.sin(x * k * 2 + ph + 1));
      c.closePath(); c.fillStyle = B.bodyAlt; c.fill();
      c.fillStyle = B.bodyDark;
      for (let x = 12; x < W; x += 30) if (hash(x + r * 9) > .7){ c.beginPath(); c.arc(x, yy + 19, 2.2, 0, TAU); c.fill(); }
    }
    c.fillStyle = rgba('#FFFFFF', .18);
    for (let i = 0; i < 6; i++){ const x = hash(i * 4.4) * W, y = hash(i * 1.3) * H; wrap(W, H, x, y, 8, (X, Y) => c.fillRect(X, Y, 14, 2)); }
  } },
  sandstone:{ W:280, H:96, draw(c, B, W, H){
    for (let r = 0; r < 3; r++){
      const yy = r * 32 + 8, k = TAU / W;
      c.beginPath(); c.moveTo(0, yy);
      for (let x = 0; x <= W; x += 5) c.lineTo(x, yy + 2 * Math.sin(x * k * 3 + r));
      for (let x = W; x >= 0; x -= 5) c.lineTo(x, yy + 14 + 2 * Math.sin(x * k * 2 + r + 2));
      c.closePath(); c.fillStyle = B.bodyAlt; c.fill();
      c.strokeStyle = rgba('#FFFFFF', .22); c.lineWidth = 1.5; c.beginPath();
      for (let x = 0; x <= W; x += 5) c.lineTo(x, yy + 2 * Math.sin(x * k * 3 + r)); c.stroke();
    }
    for (let i = 0; i < 7; i++){
      const x = hash(i * 7.7 + 1) * W, y = hash(i * 3.3 + 2) * H, kind = i % 3;
      wrap(W, H, x, y, 9, (X, Y) => {
        c.save(); c.translate(X, Y); c.rotate(hash(i) * 6);
        if (kind === 0){ // shell
          c.fillStyle = '#F6E3CF'; c.beginPath(); c.moveTo(0, 5); c.arc(0, 0, 6.5, Math.PI * .85, Math.PI * .15); c.closePath(); c.fill();
          c.strokeStyle = B.bodyDark; c.lineWidth = 1.2; c.stroke();
          c.beginPath(); for (const a of [-.9, -.3, .3, .9]){ c.moveTo(0, 5); c.lineTo(Math.sin(a) * 6, -Math.cos(a) * 6); } c.stroke();
        } else if (kind === 1){ // starfish
          c.fillStyle = '#F28A6B'; c.beginPath();
          for (let j = 0; j < 10; j++){ const a = j / 10 * TAU, rr = j % 2 ? 2.4 : 6.5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          c.closePath(); c.fill(); c.strokeStyle = B.bodyDark; c.lineWidth = 1.2; c.stroke();
        } else { c.fillStyle = '#E9CFA6'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill(); }
        c.restore();
      });
    }
  } },
  rocks:{ W:204, H:136, draw(c, B, W, H){
    const cs = 34; c.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let col = 0; col < 6; col++){
      const k = hash(col * 1.3 + r * 7.7 + 2); if (k < .4) continue;
      const cx = col * cs + 14 + (k - .5) * 12, cy = r * cs + 16 + (k * 7 % 1) * 10, rad0 = 7 + k * 6;
      wrap(W, H, cx, cy, rad0 + 2, (X, Y) => {
        c.beginPath();
        for (let a = 0; a < 6; a++){ const ang = a / 6 * TAU + k * 3, rad = rad0 * (.75 + .25 * hash(k * 10 + a)); c.lineTo(X + Math.cos(ang) * rad, Y + Math.sin(ang) * rad * .8); }
        c.closePath(); c.fillStyle = B.bodyAlt; c.fill(); c.strokeStyle = B.bodyDark; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(X - rad0 * .25, Y - rad0 * .3, rad0 * .4, rad0 * .2, -.3, 0, TAU); c.fill();
      });
    }
  } },
  basalt:{ W:180, H:104, draw(c, B, W, H){
    let x = 0, i = 0;
    while (x < W){
      const w = i === 5 ? W - x : 26 + hash(i * 3.7) * 12;
      c.fillStyle = i % 2 ? B.bodyAlt : B.body; c.fillRect(x + 1, 0, w - 2, H);
      c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x + 3, 0, 4, H);
      c.strokeStyle = B.bodyDark; c.lineWidth = 2;
      for (let y = 10 + hash(i) * 30; y < H; y += 36 + hash(i + y) * 20){ c.beginPath(); c.moveTo(x + 1, y); c.lineTo(x + w - 1, y + 4 * (hash(i * y) - .5)); c.stroke(); }
      if (hash(i * 5.1 + 2) > .45){
        c.strokeStyle = 'rgba(255,110,40,.35)'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
        c.strokeStyle = '#FF8A3D'; c.lineWidth = 2; c.stroke();
      } else { c.strokeStyle = B.bodyDark; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      x += w; i++;
      if (i > 5) break;
    }
  } },
  marble:{ W:288, H:96, draw(c, B, W, H){
    c.lineWidth = 2;
    for (let r = 0; r < 2; r++){
      const off = (r % 2) * 36;
      for (let bx = -off; bx < W; bx += 72){
        const k = hash(bx * .37 + r * 3.1 + 9);
        for (const X of bx < 0 ? [bx, bx + W] : [bx]){
          c.fillStyle = k > .5 ? B.bodyAlt : B.body;
          rrect(c, X + 2, r * 48 + 2, 68, 44, 4); c.fill(); c.strokeStyle = B.bodyDark; c.stroke();
          c.strokeStyle = k > .82 ? '#E9C46A' : rgba(B.bodyDark, .55); c.lineWidth = k > .82 ? 2 : 1.2;
          c.beginPath(); c.moveTo(X + 8, r * 48 + 10 + k * 20); c.quadraticCurveTo(X + 30, r * 48 + 4 + k * 30, X + 46, r * 48 + 24); c.quadraticCurveTo(X + 56, r * 48 + 34, X + 66, r * 48 + 30); c.stroke();
          c.lineWidth = 2;
          c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X + 6, r * 48 + 5, 40, 2.5);
        }
      }
    }
  } },
};
TEX.glowbricks = { W:312, H:96, draw:(c, B, W, H) => TEX.bricks.draw(c, B, W, H, true) };

let patGen = -1;
const pats = [], shades = [];
const PM = typeof DOMMatrix !== 'undefined' ? new DOMMatrix() : null;
function ensurePatterns(ctx){
  if (patGen === view.gen) return;
  patGen = view.gen;
  BIOMES.forEach((B, i) => {
    const T = TEX[B.texture], S = view.S;
    const cv = document.createElement('canvas');
    cv.width = Math.round(T.W * S); cv.height = Math.round(T.H * S);
    const c = cv.getContext('2d');
    c.scale(cv.width / T.W, cv.height / T.H);
    c.fillStyle = B.body; c.fillRect(0, 0, T.W, T.H);
    T.draw(c, B, T.W, T.H);
    pats[i] = { p:ctx.createPattern(cv, 'repeat'), W:cv.width / S };
    shades[i] = [rgba(B.bodyDark, .16), rgba(B.bodyDark, .2)];
  });
}

// ---------- platform ----------
function capWave(b, wx){
  switch (BIOMES[b].id){
    case 'meadow': case 'maple': return 3 * Math.sin(wx * .3) + 2 * Math.sin(wx * .11);
    case 'desert': case 'coast': return 2 * Math.sin(wx * .05);
    case 'frost': { const k = Math.floor(wx / 14), f = wx / 14 - k; return 2 + (hash(k) > .55 ? 9 * Math.sin(f * Math.PI) : 0); }
    case 'cinder': return 2.5 * Math.abs(Math.sin(wx * .09)) + 1.5 * Math.sin(wx * .4);
    case 'skyward': return 2 * Math.sin(wx * .18) + 1.5 * Math.sin(wx * .5);
    default: return 3 * Math.sin(wx * .2);
  }
}

export function drawSeg(ctx, s, camX, camY, VW, VH, t){
  const B = BIOMES[s.b];
  let x = s.x - camX, y = s.y - camY;
  if (x > VW + 10 || x + s.w < -10 || y > VH + 30) return;
  ensurePatterns(ctx);
  const crumbling = s.ct > 0 || s.falling;
  if (s.ct > 0) y += (1 - s.ct / .42) * 3;      // sinks a little before it goes
  const w = s.w, led = s.t === 'l', h = led ? 24 : Math.max(40, VH - y + 30), r = led ? 12 : 10;
  ctx.save();
  rrPath(ctx, x, y, w, h, r, led ? r : 0);
  ctx.clip();
  const P = pats[s.b], S = view.S;
  if (PM){
    // exactly one pattern pixel per device pixel, at a whole-pixel offset: a plain copy
    PM.a = 1 / S; PM.d = 1 / S; PM.e = Math.round((x - (s.tex % P.W)) * S) / S; PM.f = Math.round((y + B.capH + 2) * S) / S;
    P.p.setTransform(PM);
  }
  ctx.fillStyle = PM ? P.p : B.body; ctx.fillRect(x, y, w, h);
  if (!led && h > 70){
    // depth: two flat darker bands rather than a gradient (much cheaper to fill)
    ctx.fillStyle = shades[s.b][0]; ctx.fillRect(x, y + 70, w, h - 70);
    if (h > 170){ ctx.fillStyle = shades[s.b][1]; ctx.fillRect(x, y + 170, w, h - 170); }
  }
  const capH = led ? 9 : B.capH;
  ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + w + 4, y - 4);
  for (let xx = w + 4; xx >= -4; xx -= 6) ctx.lineTo(x + xx, y + capH + capWave(s.b, s.x + xx));
  ctx.closePath(); ctx.fillStyle = B.top; ctx.fill(); ctx.strokeStyle = B.topDark; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = B.topHi; ctx.fillRect(x, y + 2, w, 3);
  if (B.grass === 'cracks'){
    ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let xx = 14; xx < w - 10; xx += 26){ const k = hash(s.x * .3 + xx); if (k < .45) continue; ctx.moveTo(x + xx, y + 3); ctx.lineTo(x + xx + 4, y + 8 + k * 4); ctx.lineTo(x + xx + 1, y + capH + 3); }
    ctx.stroke();
  }
  if (led && s.cr){
    const open = s.ct > 0 ? 1 - s.ct / .42 : 0;
    ctx.strokeStyle = B.line; ctx.lineWidth = 2 + open * 1.5;
    ctx.beginPath();
    for (let xx = 18; xx < w - 10; xx += 30){ ctx.moveTo(x + xx, y + 6); ctx.lineTo(x + xx + 5, y + 12); ctx.lineTo(x + xx - 2, y + 17); ctx.lineTo(x + xx + 3, y + 24); }
    ctx.stroke();
  }
  ctx.restore();
  rrPath(ctx, x, y, w, h, r, led ? r : 0); ctx.lineWidth = 3.5; ctx.strokeStyle = B.line; ctx.lineJoin = 'round'; ctx.stroke();
  if (!crumbling || s.ct > 0) topDetail(ctx, s, B, x, y, w, t);
}

function topDetail(ctx, s, B, x, y, w, t){
  if (B.grass === 'blades'){
    ctx.lineWidth = 1.5; ctx.strokeStyle = B.line; ctx.fillStyle = B.top; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let xx = 6; xx < w - 6; xx += 9){
      const k = hash(s.x * .3 + xx); if (k < .5) continue;
      const hh = 4 + k * 6;
      ctx.moveTo(x + xx - 3, y + 1); ctx.lineTo(x + xx + (k - .5) * 4, y - hh); ctx.lineTo(x + xx + 3, y + 1);
    }
    ctx.fill(); ctx.stroke();
  } else if (B.grass === 'snow'){
    ctx.lineWidth = 2.5; ctx.strokeStyle = B.line; ctx.fillStyle = '#FFFFFF';
    for (let xx = 14; xx < w - 14; xx += 22){
      const k = hash(s.x * .2 + xx); if (k < .55) continue;
      const r = 4 + k * 4; ctx.beginPath(); ctx.arc(x + xx, y + 1, r, Math.PI, 0); ctx.fill(); ctx.stroke();
    }
  } else if (B.grass === 'glow'){
    for (let xx = 8; xx < w - 8; xx += 16){
      const k = hash(s.x * .5 + xx); if (k < .6) continue;
      const g = .5 + .5 * Math.sin(t * 3 + k * 20);
      ctx.fillStyle = `rgba(216,255,233,${.2 + .3 * g})`; ctx.beginPath(); ctx.arc(x + xx, y + 5, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#E4FFF1'; ctx.beginPath(); ctx.arc(x + xx, y + 5, 1.6, 0, TAU); ctx.fill();
    }
  }
}

// ---------- decorations ----------
function outlineStroke(ctx, pathFn, w, col, line){ pathFn(); ctx.lineWidth = w + 4; ctx.strokeStyle = line; ctx.stroke(); pathFn(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
export function drawDeco(ctx, s, camX, camY, VW, t){
  if (!s.deco.length) return;
  const B = BIOMES[s.b], L = B.line;
  for (const d of s.deco){
    const x = s.x + d.x - camX, y = s.y - camY;
    if (x < -50 || x > VW + 50) continue;
    ctx.save(); ctx.translate(x, y + 1); ctx.scale(d.sc, d.sc);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = L; ctx.lineWidth = 2.5;
    const sway = Math.sin(t * 2 + d.h * 10) * .08;
    DECO[d.k](ctx, d, B, L, sway, t);
    ctx.restore();
  }
}
const fillStroke = ctx => { ctx.fill(); ctx.stroke(); };
const DECO = {
  flower(ctx, d, B, L, sway){
    ctx.rotate(sway);
    outlineStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); }, 2.5, '#3F8F2F', L);
    ctx.lineWidth = 1.6; ctx.fillStyle = d.c;
    for (let i = 0; i < 5; i++){ const a = i / 5 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 4.2, -19 + Math.sin(a) * 4.2, 3.6, 0, TAU); fillStroke(ctx); }
    ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(0, -19, 2.6, 0, TAU); fillStroke(ctx);
  },
  daisy(ctx, d, B, L, sway){
    ctx.rotate(sway * 1.3);
    outlineStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -10, 0, -22); }, 2, '#3F8F2F', L);
    ctx.lineWidth = 1.4; ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 8; i++){ ctx.save(); ctx.translate(0, -24); ctx.rotate(i / 8 * TAU); ctx.beginPath(); ctx.ellipse(0, -4.5, 2, 4, 0, 0, TAU); fillStroke(ctx); ctx.restore(); }
    ctx.fillStyle = '#FFC83D'; ctx.beginPath(); ctx.arc(0, -24, 2.8, 0, TAU); fillStroke(ctx);
  },
  tuft(ctx, d, B, L, sway){ grassTuft(ctx, B.top, sway); },
  dry(ctx, d, B, L, sway){ grassTuft(ctx, '#D9B25E', sway); },
  beachgrass(ctx, d, B, L, sway){ grassTuft(ctx, '#BDB866', sway * 1.5, 1.4); },
  bush(ctx, d){
    ctx.fillStyle = '#4F9A3A';
    for (const [ox, oy, r] of [[-10, -7, 8], [11, -7, 8], [0, -12, 11]]){ ctx.beginPath(); ctx.arc(ox, oy, r, 0, TAU); fillStroke(ctx); }
    ctx.fillStyle = '#4F9A3A'; ctx.fillRect(-14, -8, 28, 8);
    ctx.fillStyle = '#7CC74A'; ctx.beginPath(); ctx.arc(-3, -16, 3.5, 0, TAU); ctx.fill();
    if (d.h > .5){ ctx.fillStyle = '#E8453C'; for (const [ox, oy] of [[6, -10], [-8, -6], [2, -4]]){ ctx.beginPath(); ctx.arc(ox, oy, 2, 0, TAU); ctx.fill(); } }
  },
  cactus(ctx, d, B, L){
    const paths = [
      () => { ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -38); },
      () => { ctx.beginPath(); ctx.moveTo(-1, -14); ctx.lineTo(-12, -14); ctx.lineTo(-12, -25); },
      () => { ctx.beginPath(); ctx.moveTo(1, -22); ctx.lineTo(11, -22); ctx.lineTo(11, -32); },
    ];
    const ws = [12, 7, 7];
    paths.forEach((p, i) => { p(); ctx.lineWidth = ws[i] + 4.5; ctx.strokeStyle = L; ctx.stroke(); });
    paths.forEach((p, i) => { p(); ctx.lineWidth = ws[i]; ctx.strokeStyle = '#5DA24F'; ctx.stroke(); });
    ctx.strokeStyle = '#3F7E37'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(2, -34); ctx.stroke();
    if (d.h > .6){ ctx.fillStyle = d.c; ctx.strokeStyle = L; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -42, 3.5, 0, TAU); fillStroke(ctx); }
  },
  barrel(ctx, d, B, L){
    ctx.fillStyle = '#6FA552'; ctx.beginPath(); ctx.ellipse(0, -9, 10, 10, 0, 0, TAU); fillStroke(ctx);
    ctx.strokeStyle = '#4C7F38'; ctx.lineWidth = 1.4; ctx.beginPath(); for (const x of [-5, 0, 5]){ ctx.moveTo(x, -18); ctx.quadraticCurveTo(x * 1.4, -9, x, 0); } ctx.stroke();
    ctx.fillStyle = '#FF6FA8'; ctx.strokeStyle = L; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -19, 3, 0, TAU); fillStroke(ctx);
  },
  skull(ctx, d, B, L){
    ctx.fillStyle = '#F4EBDA'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -9); ctx.quadraticCurveTo(-20, -16, -17, -20); ctx.quadraticCurveTo(-12, -14, -7, -12); ctx.lineTo(7, -12); ctx.quadraticCurveTo(12, -14, 17, -20); ctx.quadraticCurveTo(20, -16, 14, -9);
    ctx.quadraticCurveTo(8, -6, 6, 0); ctx.lineTo(-6, 0); ctx.quadraticCurveTo(-8, -6, -14, -9); ctx.closePath(); fillStroke(ctx);
    ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(-4, -7, 2, 2.4, 0, 0, TAU); ctx.ellipse(4, -7, 2, 2.4, 0, 0, TAU); ctx.fill();
  },
  rock(ctx, d, B){ rockShape(ctx, B, false); },
  snowrock(ctx, d, B){ rockShape(ctx, B, true); },
  pine(ctx){
    ctx.fillStyle = '#6B4A30'; ctx.fillRect(-2.5, -8, 5, 8); ctx.strokeRect(-2.5, -8, 5, 8);
    [[22, 16], [17, 14], [12, 11]].forEach(([hw, hh], i) => {
      const base = -6 - i * 10;
      ctx.fillStyle = '#2F5E4E'; ctx.beginPath(); ctx.moveTo(-hw / 1.6, base); ctx.lineTo(0, base - hh - 6); ctx.lineTo(hw / 1.6, base); ctx.closePath(); fillStroke(ctx);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(-4, base - hh + 1); ctx.lineTo(0, base - hh - 6); ctx.lineTo(4, base - hh + 1); ctx.closePath(); ctx.fill();
    });
  },
  snowman(ctx, d, B, L){
    ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -9, 10, 0, TAU); fillStroke(ctx);
    ctx.beginPath(); ctx.arc(0, -24, 7, 0, TAU); fillStroke(ctx);
    ctx.fillStyle = L; ctx.beginPath(); ctx.arc(-2.5, -25.5, 1.2, 0, TAU); ctx.arc(2.5, -25.5, 1.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(0, -23.5); ctx.lineTo(7, -22.5); ctx.lineTo(0, -21.5); ctx.fill();
    ctx.fillStyle = '#D8382C'; ctx.fillRect(-7, -18.5, 14, 3.5); ctx.fillRect(3, -17, 3.5, 7);
    ctx.fillStyle = '#2A3240'; ctx.fillRect(-6, -33, 12, 3); ctx.fillRect(-4, -40, 8, 7);
    ctx.strokeStyle = '#6B4A30'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(-17, -17); ctx.moveTo(9, -11); ctx.lineTo(16, -18); ctx.stroke();
  },
  pumpkin(ctx, d, B){
    ctx.fillStyle = '#E8792F'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(-5, -8, 7, 8, 0, 0, TAU); ctx.ellipse(5, -8, 7, 8, 0, 0, TAU); fillStroke(ctx);
    ctx.fillStyle = '#F49B52'; ctx.beginPath(); ctx.ellipse(0, -8, 5, 8.5, 0, 0, TAU); fillStroke(ctx);
    ctx.fillStyle = '#5E7A2E'; ctx.fillRect(-1.5, -20, 3, 5); ctx.strokeRect(-1.5, -20, 3, 5);
    ctx.strokeStyle = '#5E7A2E'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1, -18); ctx.quadraticCurveTo(7, -22, 9, -16); ctx.stroke();
  },
  leafpile(ctx, d){
    const cols = ['#E8792F', '#D2452E', '#F2B933', '#C9602B'];
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 7; i++){
      ctx.save(); ctx.translate((i - 3) * 4.5, -3 - Math.sin(i / 6 * Math.PI) * 7); ctx.rotate(hash(d.h * 9 + i) * 6);
      ctx.fillStyle = cols[(i + Math.floor(d.h * 4)) % 4]; ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 3, 0, 0, TAU); fillStroke(ctx); ctx.restore();
    }
  },
  redshroom(ctx, d, B, L){
    ctx.fillStyle = '#F2E6D0'; ctx.lineWidth = 2.2; rrect(ctx, -3, -11, 6, 11, 3); fillStroke(ctx);
    ctx.fillStyle = '#D8382C'; ctx.beginPath(); ctx.moveTo(-11, -10); ctx.quadraticCurveTo(-11, -22, 0, -22); ctx.quadraticCurveTo(11, -22, 11, -10); ctx.closePath(); fillStroke(ctx);
    ctx.fillStyle = '#FFFFFF'; for (const [ox, oy, r] of [[-5, -16, 2], [4, -18, 1.6], [6, -13, 1.3]]){ ctx.beginPath(); ctx.arc(ox, oy, r, 0, TAU); ctx.fill(); }
  },
  stump(ctx, d, B, L){
    ctx.fillStyle = '#8A5E3C'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-10, -14); ctx.lineTo(10, -14); ctx.lineTo(13, 0); ctx.closePath(); fillStroke(ctx);
    ctx.fillStyle = '#E3C08E'; ctx.beginPath(); ctx.ellipse(0, -14, 10, 3.5, 0, 0, TAU); fillStroke(ctx);
    ctx.strokeStyle = '#B98E5E'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, -14, 5, 1.6, 0, 0, TAU); ctx.stroke();
  },
  shell(ctx, d, B, L){
    ctx.fillStyle = d.c === '#FFFFFF' ? '#FFE3D8' : d.c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, -1, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); fillStroke(ctx);
    ctx.lineWidth = 1.2; ctx.beginPath(); for (const a of [-1, -.45, 0, .45, 1]){ ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * 8.5, -1 - Math.cos(a) * 8.5); } ctx.stroke();
  },
  starfish(ctx, d, B, L){
    ctx.fillStyle = '#F28A6B'; ctx.lineWidth = 2; ctx.translate(0, -6); ctx.rotate(d.h);
    ctx.beginPath(); for (let j = 0; j < 10; j++){ const a = j / 10 * TAU - Math.PI / 2, rr = j % 2 ? 3.6 : 9; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); fillStroke(ctx);
    ctx.fillStyle = '#FFD1BF'; for (let j = 0; j < 5; j++){ const a = j / 5 * TAU - Math.PI / 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 1, 0, TAU); ctx.fill(); }
  },
  sandcastle(ctx, d, B, L){
    ctx.fillStyle = '#EED29A'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(-14, -12, 28, 12); fillStroke(ctx);
    ctx.beginPath(); ctx.rect(-7, -24, 14, 12); fillStroke(ctx);
    for (const x of [-14, -5, 5]){ ctx.beginPath(); ctx.rect(x + .5, -16, 4, 4); fillStroke(ctx); }
    ctx.strokeStyle = '#6B4A30'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = '#FF7B6B'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(7, -31); ctx.lineTo(0, -28); ctx.fill();
    ctx.fillStyle = '#C9A66B'; ctx.fillRect(-3, -6, 6, 6);
  },
  umbrella(ctx, d, B, L, sway){
    ctx.rotate(-.12 + sway * .2);
    ctx.strokeStyle = L; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    const cols = [d.c === '#FFFFFF' ? '#FF7B6B' : d.c, '#FFFFFF'];
    for (let i = 0; i < 4; i++){
      ctx.fillStyle = cols[i % 2]; ctx.beginPath(); ctx.moveTo(0, -36);
      ctx.arc(0, -24, 20, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); ctx.closePath(); ctx.fill();
    }
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -24, 20, Math.PI, 0); ctx.lineTo(0, -36); ctx.closePath(); ctx.stroke();
  },
  obsidian(ctx, d, B, L, sway, t){
    const g = .5 + .5 * Math.sin(t * 2 + d.h * 9);
    ctx.fillStyle = `rgba(255,120,60,${.12 + .14 * g})`; ctx.beginPath(); ctx.arc(0, -10, 16, 0, TAU); ctx.fill();
    ctx.lineWidth = 2; ctx.fillStyle = '#2A1D2E';
    for (const [ox, h, rot] of [[-6, 14, -.3], [0, 22, 0], [7, 15, .35]]){
      ctx.save(); ctx.translate(ox, 0); ctx.rotate(rot);
      ctx.beginPath(); ctx.moveTo(-3.5, 0); ctx.lineTo(-3.5, -h + 5); ctx.lineTo(0, -h); ctx.lineTo(3.5, -h + 5); ctx.lineTo(3.5, 0); ctx.closePath(); fillStroke(ctx);
      ctx.fillStyle = '#6A4A7A'; ctx.fillRect(-2, -h + 5, 1.6, h - 7); ctx.fillStyle = '#2A1D2E';
      ctx.restore();
    }
  },
  vent(ctx, d, B, L, sway, t){
    ctx.fillStyle = '#4A3C45'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-8, -10, -4, -10); ctx.lineTo(4, -10); ctx.quadraticCurveTo(8, -10, 12, 0); ctx.closePath(); fillStroke(ctx);
    ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.ellipse(0, -10, 4, 1.6, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++){
      const u = (t * .6 + i / 3 + d.h) % 1;
      ctx.fillStyle = `rgba(150,130,140,${(1 - u) * .55})`; ctx.beginPath(); ctx.arc(Math.sin(u * 5 + d.h * 9) * 4, -12 - u * 34, 3 + u * 7, 0, TAU); ctx.fill();
    }
  },
  charstump(ctx){
    ctx.fillStyle = '#2B2026'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -22); ctx.lineTo(-2, -16); ctx.lineTo(1, -28); ctx.lineTo(5, -18); ctx.lineTo(9, 0); ctx.closePath(); fillStroke(ctx);
    ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(-1, -10); ctx.lineTo(2, -8); ctx.stroke();
  },
  glowrock(ctx, d, B, L, sway, t){
    const g = .5 + .5 * Math.sin(t * 2.4 + d.h * 7);
    rockShape(ctx, B, false);
    ctx.strokeStyle = `rgba(255,${140 + 60 * g},60,1)`; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-3, -8); ctx.lineTo(2, -5); ctx.lineTo(7, -10); ctx.stroke();
  },
  mush(ctx, d, B, L, sway, t){
    const g = .5 + .5 * Math.sin(t * 2.5 + d.h * 12);
    ctx.fillStyle = d.c; ctx.globalAlpha = .18 + .17 * g; ctx.beginPath(); ctx.arc(0, -12, 20, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#F2E6D0'; ctx.lineWidth = 2.2; rrect(ctx, -3.5, -12, 7, 12, 3); fillStroke(ctx);
    ctx.fillStyle = d.c; ctx.beginPath(); ctx.moveTo(-12, -11); ctx.quadraticCurveTo(-12, -24, 0, -24); ctx.quadraticCurveTo(12, -24, 12, -11); ctx.closePath(); fillStroke(ctx);
    ctx.fillStyle = '#FFFFFF'; for (const [ox, oy, r] of [[-5, -17, 2], [4, -19, 1.6], [6, -14, 1.3]]){ ctx.beginPath(); ctx.arc(ox, oy, r, 0, TAU); ctx.fill(); }
  },
  fern(ctx, d, B, L, sway){
    ctx.rotate(sway);
    for (const a of [-.6, 0, .6]) outlineStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 10, -14, Math.sin(a) * 18, -16 + Math.abs(a) * 6); }, 3, '#4FB07A', L);
  },
  crystal(ctx, d, B, L, sway, t){
    const g = .5 + .5 * Math.sin(t * 2 + d.h * 9);
    ctx.fillStyle = `rgba(127,240,224,${.15 + .2 * g})`; ctx.beginPath(); ctx.arc(0, -10, 18, 0, TAU); ctx.fill();
    ctx.lineWidth = 2; ctx.fillStyle = '#7FF0E0';
    for (const [ox, h, rot] of [[-6, 12, -.3], [0, 20, 0], [7, 14, .35]]){
      ctx.save(); ctx.translate(ox, 0); ctx.rotate(rot);
      ctx.beginPath(); ctx.moveTo(-3.5, 0); ctx.lineTo(-3.5, -h + 5); ctx.lineTo(0, -h); ctx.lineTo(3.5, -h + 5); ctx.lineTo(3.5, 0); ctx.closePath(); fillStroke(ctx);
      ctx.restore();
    }
  },
  column(ctx, d, B, L){
    ctx.fillStyle = '#F1ECF7'; ctx.lineWidth = 2.2;
    const h = 20 + d.h * 14;
    ctx.beginPath(); ctx.rect(-9, -5, 18, 5); fillStroke(ctx);
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(-6, -h); ctx.lineTo(-2, -h - 4); ctx.lineTo(1, -h + 1); ctx.lineTo(6, -h - 3); ctx.lineTo(6, -5); ctx.closePath(); fillStroke(ctx);
    ctx.strokeStyle = '#C9BEDD'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-2, -h + 1); ctx.moveTo(2, -6); ctx.lineTo(2, -h); ctx.stroke();
  },
  urn(ctx, d, B, L){
    ctx.fillStyle = '#E9C46A'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-7, -4); ctx.quadraticCurveTo(-12, -12, -6, -18); ctx.lineTo(-4, -20); ctx.lineTo(4, -20); ctx.lineTo(6, -18); ctx.quadraticCurveTo(12, -12, 7, -4); ctx.lineTo(5, 0); ctx.closePath(); fillStroke(ctx);
    ctx.strokeStyle = '#B98E3A'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-9, -11); ctx.lineTo(9, -11); ctx.stroke();
    ctx.fillStyle = '#FFF0C2'; ctx.fillRect(-5, -16, 2, 6);
  },
  vine(ctx, d, B, L, sway){
    ctx.rotate(sway * .6);
    outlineStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-8, -10, 8, -18, 0, -30); }, 2.2, '#5DAE80', L);
    ctx.fillStyle = '#7FD39E'; ctx.lineWidth = 1.4;
    for (const [x, y, a] of [[-3, -9, -.6], [3, -18, .6], [-1, -26, -.4]]){ ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 2.4, 0, 0, TAU); fillStroke(ctx); ctx.restore(); }
    ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(0, -31, 2.6, 0, TAU); fillStroke(ctx);
  },
  statue(ctx, d, B, L){
    ctx.fillStyle = '#EDE7F5'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-12, -14, -4, -20); ctx.quadraticCurveTo(4, -24, 9, -16); ctx.quadraticCurveTo(13, -8, 10, 0); ctx.closePath(); fillStroke(ctx);
    ctx.strokeStyle = L; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(1, -12); ctx.quadraticCurveTo(4, -13, 6, -12); ctx.moveTo(-5, -12); ctx.quadraticCurveTo(-3, -13, -1, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1, -8); ctx.lineTo(3, -5); ctx.stroke();
    ctx.fillStyle = '#9FE0B5'; ctx.beginPath(); ctx.ellipse(-4, -21, 6, 2.5, -.3, 0, TAU); ctx.fill();
  },
};
function grassTuft(ctx, col, sway, k = 1){
  ctx.rotate(sway); ctx.fillStyle = col; ctx.lineWidth = 1.6;
  for (const [ox, h] of [[-5, 9], [0, 14], [5, 10]]){ ctx.beginPath(); ctx.moveTo(ox - 3, 0); ctx.quadraticCurveTo(ox, -h * .6 * k, ox + (ox / 2), -h * k); ctx.quadraticCurveTo(ox + 1, -h * .5 * k, ox + 3, 0); fillStroke(ctx); }
}
function rockShape(ctx, B, snow){
  ctx.fillStyle = B.rock; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-13, -12, -2, -13); ctx.quadraticCurveTo(12, -12, 13, 0); ctx.closePath(); fillStroke(ctx);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-4, -8, 4, 2, -.3, 0, TAU); ctx.fill();
  if (snow){ ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(-10, -8); ctx.quadraticCurveTo(-4, -16, 8, -11); ctx.quadraticCurveTo(2, -8, -10, -8); fillStroke(ctx); }
}

// ---------- springs ----------
export function drawSpring(ctx, p, camX, camY, VW, t){
  const x = p.x - camX, y = p.y - camY; if (x < -60 || x > VW + 60) return;
  const h = 16 - 9 * p.comp + Math.sin(t * 8) * .8;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const coil = () => { ctx.beginPath(); for (let i = 0; i <= 6; i++){ const yy = y - i * h / 6, xx = x + p.w / 2 + (i === 0 || i === 6 ? 0 : (i % 2 ? -11 : 11)); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } };
  coil(); ctx.strokeStyle = '#1A110B'; ctx.lineWidth = 6.5; ctx.stroke();
  coil(); ctx.strokeStyle = '#C9D3DD'; ctx.lineWidth = 3; ctx.stroke();
  rrect(ctx, x, y - h - 9, p.w, 10, 5); ctx.fillStyle = '#E8453C'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1A110B'; ctx.stroke();
  ctx.fillStyle = '#FF9C93'; ctx.fillRect(x + 7, y - h - 7, p.w - 14, 2.5);
  const by = y - h - 24 + Math.sin(t * 6) * 3;
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#1A110B'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x + p.w / 2, by - 8); ctx.lineTo(x + p.w / 2 + 7, by); ctx.lineTo(x + p.w / 2 - 7, by); ctx.closePath(); ctx.fill(); ctx.stroke();
}
