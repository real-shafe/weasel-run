// Course generation. Everything that affects play comes from the seeded rng
// W.r, so a seed always gives the same course (the fairness bot relies on it).
// Cosmetic choices (decorations, wobble phases) use W.rc so they never shift
// the layout.

import { G, JV, DJV, SPRING, PW, PH, START_X, speedAt } from './config.js';
import { clamp, mulberry, rng, rngInt, pickWeighted } from './util.js';
import { BIOMES, biomeIdx, biomeBlend } from './biomes.js';

export function airtime(v, dh){ const d = v * v - 2 * G * dh; return d < 0 ? 0 : (v + Math.sqrt(d)) / G; }
export const reach1 = (sp, dh) => sp * airtime(JV, dh);
export function reach2(sp, dh){
  const h1 = JV * JV / (2 * G), t1 = JV / G, d = DJV * DJV + 2 * G * (h1 - dh);
  return sp * (t1 + (DJV + Math.sqrt(Math.max(0, d))) / G);
}
const spAt = x => speedAt(x - START_X);

export function createWorld(seed){
  const W = {
    seed, r:mulberry(seed), rc:mulberry(seed * 7919 + 17),
    segs:[], springs:[], coins:[], critters:[], bubbles:[],
    cursor:null, nextCritX:1400, nextPowX:1800,
  };
  const s0 = addGround(W, -500, 1100, 280, 0, 'start');
  W.cursor = { x:600, y:280, seg:s0 };
  for (let i = 0; i < 5; i++) W.coins.push(coin(W, 330 + i * 36, 280 - 26));
  return W;
}

// keep the course generated far enough ahead of x
export function extend(W, x){ while (W.cursor.x < x) gen(W); }

function segBiome(W, x){ const b = biomeBlend(x); return W.r() < b.t ? b.j : b.i; }
const coin = (W, x, y, gem) => ({ x, y, seed:W.rc() * 6, gem:!!gem, pulled:false });
const nextY = (W, y, lo, up, down) => clamp(y + rng(W.r, -up, down), Math.max(lo, y - up), 320);

function makeDeco(W, s){
  const B = BIOMES[s.b], out = [], n = Math.floor(s.w / 80), rc = W.rc;
  for (let i = 0; i < n; i++) out.push({ x:rng(rc, 16, s.w - 16), k:B.deco[Math.floor(rc() * B.deco.length)], sc:rng(rc, .8, 1.2), c:B.cols[Math.floor(rc() * B.cols.length)], h:rc() });
  out.sort((a, b) => a.x - b.x);
  return out;
}
function addGround(W, x, w, y, b, kind){
  const s = { t:'g', kind, x, w, y, y0:y, b, ct:0, armed:false, falling:false, vy:0, tex:W.rc() * 400 };
  s.deco = makeDeco(W, s); W.segs.push(s);
  if (x > W.nextCritX && w >= 230){
    W.nextCritX = x + rng(W.r, 900, 2200) * (1 - .4 * Math.min(1, x / 40000));
    W.critters.push({ x:x + w * rng(W.r, .45, .75), y, seg:s, b, vx:-rng(W.r, 30, 55), hop:W.rc() * 6, dead:null, t:0, vy:0, rot:0 });
  }
  if (x > W.nextPowX && w >= 180){
    W.nextPowX = x + rng(W.r, 3200, 5200);
    W.bubbles.push({ x:x + w / 2, y:y - 95, kind:['magnet', 'frenzy', 'shield'][rngInt(W.r, 0, 2)], seed:W.rc() * 6 });
  }
  return s;
}
function addLedge(W, x, w, y, b, cr){
  const s = { t:'l', kind:cr ? 'crumble' : 'ledge', x, w, y, y0:y, b, cr, ct:0, armed:false, falling:false, vy:0, deco:[], tex:W.rc() * 400 };
  W.segs.push(s); return s;
}

function gen(W){
  const sp = spAt(W.cursor.x), hard = Math.min(1, W.cursor.x / 45000), b = biomeIdx(W.cursor.x);
  // pillar, stairs, ledges, crumbling ledges, spring
  const weights = [
    [5, 3, 2, .6, 1.2], [4.5, 2.5, 2, .8, 1.5], [4, 1.5, 1.5, 1, 3], [4, 2, 2.5, 1.5, 1.5],
    [3, 3, 2.2, 2.5, 1.2], [3, 2, 2.5, 2.5, 1.8], [3, 1.5, 3, 2, 2], [3, 2, 3, 1.5, 2.5],
  ][b];
  [genPillar, genStairs, genLedges, genCrumble, genSpring][pickWeighted(W.r, weights)](W, sp, hard);
}
function arcCoins(W, edge, y0, sp, dh, dbl){
  const x0 = edge - sp * .06, n = dbl ? 9 : 6, h1 = JV * JV / (2 * G), t1 = JV / G;
  const T = (dbl ? t1 + (DJV + Math.sqrt(Math.max(0, DJV * DJV + 2 * G * (h1 - dh)))) / G : airtime(JV, dh)) * .82;
  for (let i = 0; i < n; i++){
    const t = T * (i + .6) / n;
    let up; if (!dbl || t < t1) up = JV * t - .5 * G * t * t; else { const u = t - t1; up = h1 + DJV * u - .5 * G * u * u; }
    W.coins.push(coin(W, x0 + sp * t + PW / 2, y0 - PH * .5 - up));
  }
}
function rowCoins(W, s){
  if (W.r() < .25) return;
  const n = clamp(Math.floor((s.w - 80) / 36), 2, 6), st = s.x + (s.w - (n - 1) * 36) / 2, arch = W.r() < .35;
  for (let i = 0; i < n; i++) W.coins.push(coin(W, st + i * 36, s.y - 26 - (arch ? Math.sin(i / (n - 1) * Math.PI) * 34 : 0)));
}
function bonus(W, s){
  if (s.w > 240 && W.r() < .22){ for (let i = 0; i < 3; i++) W.coins.push(coin(W, s.x + s.w / 2 + (i - 1) * 30, s.y - 165 + Math.abs(i - 1) * 10)); }
  else if (W.r() < .06) W.coins.push(coin(W, s.x + s.w / 2, s.y - 190, true));
}

function genPillar(W, sp, hard){
  const c = W.cursor, ny = nextY(W, c.y, 190, 85, 85), dh = c.y - ny;
  const wide = W.r() < .1 + .15 * hard;
  const mx = wide ? reach2(sp, dh) * .6 : reach1(sp, dh) * (.42 + .28 * hard);
  const gap = Math.max(60, wide ? rng(W.r, mx * .8, mx) : rng(W.r, 70, Math.max(80, mx)));
  const w = Math.max(150, rng(W.r, 220, 480) * (1 - .4 * hard));
  const x = c.x + gap, s = addGround(W, x, w, ny, segBiome(W, x), 'pillar');
  if (wide) arcCoins(W, c.x, c.y, sp, dh, true);
  else if (gap > 90 && W.r() < .6) arcCoins(W, c.x, c.y, sp, dh, false);
  else rowCoins(W, s);
  bonus(W, s);
  W.cursor = { x:x + w, y:ny, seg:s };
}
function genStairs(W, sp){
  const n = rngInt(W.r, 2, 4), c = W.cursor;
  let x = c.x + (W.r() < .5 ? 0 : rng(W.r, 60, Math.max(70, reach1(sp, 0) * .4))), y = c.y;
  for (let i = 0; i < n; i++){
    let ny = nextY(W, y, 190, 60, 60);
    if (y - ny > 0 && y - ny < 24) ny = y;   // no knee-high steps: either flat or a real step
    const w = rng(W.r, 120, 200) * Math.max(1, Math.pow(sp / 250, 1.1)), s = addGround(W, x, w, ny, segBiome(W, x), 'stairs');
    if (W.r() < .5) W.coins.push(coin(W, x + w / 2, ny - 26));
    x += w; y = ny; W.cursor = { x, y, seg:s };
  }
}
function genLedges(W, sp, hard, cr){
  const n = rngInt(W.r, 2, 3 + (hard > .5 ? 1 : 0));
  let c = W.cursor;
  for (let i = 0; i < n; i++){
    const ny = nextY(W, c.y, 175, 80, 60), dh = c.y - ny;
    const gap = Math.max(70, rng(W.r, .35, cr ? .5 : .6) * reach1(sp, dh));
    const w = cr ? rng(W.r, 90, 120) : rng(W.r, 100, 170), x = c.x + gap;
    const s = addLedge(W, x, w, ny, segBiome(W, x), !!cr);
    if (W.r() < .55) arcCoins(W, c.x, c.y, sp, dh, false);
    else for (let k = 0; k < 2; k++) W.coins.push(coin(W, x + w * (k + 1) / 3, ny - 26));
    W.cursor = c = { x:x + w, y:ny, seg:s };
  }
  genPillar(W, sp, hard);
}
function genCrumble(W, sp, hard){ genLedges(W, sp, hard, true); }
function genSpring(W, sp, hard){
  const c = W.cursor;
  if (c.seg.t !== 'g' || c.seg.w < 170){ genPillar(W, sp, hard); return; }
  const sx = c.x - 80; W.springs.push({ x:sx, y:c.y, w:40, comp:0 });
  const ny = clamp(c.y - rng(W.r, -30, 140), 170, 320), dh = c.y - ny;
  const t = airtime(SPRING, dh), rch = sp * t;
  const launchX = sx + 20 - PW / 2, edgeDist = c.x - launchX;
  const gap = Math.max(140, rng(W.r, .45, .62) * rch - edgeDist);
  const x = c.x + gap, w = Math.max(rng(W.r, 260, 420), launchX + rch - x + 160);
  const s = addGround(W, x, w, ny, segBiome(W, x), 'spring');
  for (let i = 0; i < 10; i++){ const tt = t * .8 * (i + .7) / 10; W.coins.push(coin(W, launchX + PW / 2 + sp * tt, c.y - PH * .5 - (SPRING * tt - .5 * G * tt * tt))); }
  if (W.r() < .4) W.coins.push(coin(W, launchX + PW / 2 + sp * SPRING / G, c.y - PH * .5 - SPRING * SPRING / (2 * G) - 30, true));
  W.cursor = { x:x + w, y:ny, seg:s };
}
