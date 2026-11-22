// Sky and the three parallax layers behind the course.
//
// Each layer is drawn procedurally into 256-unit-wide tiles that are cached
// as canvases, so the scenery can be detailed without being redrawn every
// frame. Placement comes from a hash of the tile index, so nothing repeats,
// and every biome has a one-off landmark. Animated bits (windmill sails,
// the lighthouse beam, smoke, boats, the sky whale...) are drawn live on top.

import { TAU, BIOME_LEN } from '../config.js';
import { hash, mix, clamp } from '../util.js';
import { BIOMES, NB, biomeBlend } from '../biomes.js';
import { view } from './view.js';

const CW = 256, M = 3;
export const LAYERS = [
  { f:.1,  fy:.08, base:30,  top:320, bot:60 },  // far
  { f:.28, fy:.2,  base:72,  top:250, bot:60 },  // mid
  { f:.52, fy:.36, base:116, top:300, bot:60 },  // near
];
const LM_SCREEN = 300; // landmarks sit about here on screen when the camera is 45% through the biome

const R = (k, seed, i) => hash(k * 7.13 + seed + i * 3.71);
function each(u0, u1, size, margin, seed, fn){
  const k0 = Math.floor((u0 - margin) / size), k1 = Math.floor((u1 + margin) / size);
  for (let k = k0; k <= k1; k++) fn(k * size, i => R(k, seed, i), k);
}
function band(c, u0, u1, col, fv, step = 4){
  c.fillStyle = col; c.beginPath(); c.moveTo(u0 - M - 4, 400);
  for (let u = u0 - M - 4; u <= u1 + M + 4; u += step) c.lineTo(u, fv(u));
  c.lineTo(u1 + M + 4, 400); c.closePath(); c.fill();
}
function circles(c, list, col){ c.fillStyle = col; c.beginPath(); for (const [x, y, r] of list){ c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
function poly(c, pts, col){ c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
const sn = (u, a, f, p = 0) => a * Math.sin(u * f + p);

// landmark positions (layer units) for biome b in layer li that touch [u0, u1]
function landmarks(b, li, u0, u1, pad = 400){
  const f = LAYERS[li].f, out = [];
  const n0 = Math.floor(((u0 - pad - LM_SCREEN) / f) / BIOME_LEN) - 1, n1 = Math.ceil(((u1 + pad - LM_SCREEN) / f) / BIOME_LEN) + 1;
  for (let n = n0; n <= n1; n++){
    if (((n % NB) + NB) % NB !== b) continue;
    const u = (n * BIOME_LEN + BIOME_LEN * .45) * f + LM_SCREEN;
    if (u > u0 - pad && u < u1 + pad) out.push(u);
  }
  return out;
}
const nearLm = (lms, u, d) => lms.some(l => Math.abs(l - u) < d);

// ---------- shared shapes ----------
function roundTree(c, x, y, s, trunk, leaf, hi, shade){
  c.fillStyle = trunk; c.fillRect(x - 3 * s, y - 22 * s, 6 * s, 22 * s);
  circles(c, [[x, y - 34 * s, 16 * s], [x - 11 * s, y - 25 * s, 11 * s], [x + 11 * s, y - 26 * s, 12 * s]], leaf);
  if (shade) circles(c, [[x + 6 * s, y - 22 * s, 9 * s]], shade);
  if (hi) circles(c, [[x - 5 * s, y - 39 * s, 7 * s]], hi);
}
function pine(c, x, y, s, col, snow){
  for (let i = 0; i < 3; i++){
    const yb = y - i * 13 * s, hw = (15 - i * 3.5) * s, hh = (22 - i * 2) * s;
    poly(c, [x - hw, yb, x, yb - hh, x + hw, yb], col);
    if (snow) poly(c, [x - hw * .35, yb - hh * .62, x, yb - hh, x + hw * .35, yb - hh * .62, x + hw * .1, yb - hh * .55, x - hw * .1, yb - hh * .6], snow);
  }
}
function tower(c, x, y, w, h, col, dark, roof){
  c.fillStyle = col; c.fillRect(x, y - h, w, h);
  const m = w / 7;
  for (const i of [0, 2, 4, 6]) c.fillRect(x + i * m, y - h - m * 1.3, m, m * 1.3 + 1);
  if (roof) poly(c, [x - 3, y - h - m * 1.3, x + w / 2, y - h - m * 1.3 - w * .9, x + w + 3, y - h - m * 1.3], roof);
  c.fillStyle = dark;
  c.beginPath(); const wx = x + w * .38, ww = w * .24, wy = y - h * .66;
  c.rect(wx, wy, ww, h * .14); c.moveTo(wx + ww, wy); c.arc(wx + ww / 2, wy, ww / 2, 0, Math.PI, true); c.fill();
}
function house(c, x, y, w, h, wall, roof, dark){
  c.fillStyle = wall; c.fillRect(x, y - h, w, h);
  poly(c, [x - 4, y - h, x + w / 2, y - h - w * .5, x + w + 4, y - h], roof);
  c.fillStyle = dark; c.fillRect(x + w * .2, y - h * .55, w * .2, h * .25); c.fillRect(x + w * .58, y - h * .5, w * .22, h * .5);
}
function column(c, x, y, w, h, col, shade, broken, k){
  c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h);
  c.fillStyle = shade; c.fillRect(x + w * .18, y - h, w * .32, h);
  c.fillStyle = col; c.fillRect(x - w * .75, y - 6, w * 1.5, 6);
  if (broken){ poly(c, [x - w / 2, y - h, x - w * .2, y - h - 6 - k * 8, x + w * .1, y - h - 2, x + w * .3, y - h - 9, x + w / 2, y - h], col); }
  else { c.fillRect(x - w * .75, y - h - 6, w * 1.5, 6); }
}

// ---------- the biomes ----------
// each layer: draw(c, u0, u1, lms) in layer units (v = 0 is the layer's base,
// negative is up) and the colour that continues below the tile.
const SCENES = [
  // 0 The Meadow
  {
    far:{ ground:'#A9C8E6', draw(c, u0, u1, lms){
      band(c, u0, u1, '#BCD6EE', u => -70 + sn(u, 22, .004, 2) + sn(u, 9, .013));
      each(u0, u1, 230, 120, 11, (x, r) => {
        if (r(0) < .5 || nearLm(lms, x, 320)) return;
        const tx = x + r(1) * 80, gy = -44 + sn(tx, 14, .006) + sn(tx, 8, .017, 1);
        const n = 1 + Math.floor(r(2) * 3);
        for (let i = 0; i < n; i++) tower(c, tx + i * 34, gy + 4, 26 + r(3 + i) * 12, 46 + r(6 + i) * 70, '#9DBBDF', '#8AA9D2', r(9) > .6 ? '#8DA9CF' : null);
        if (n > 1){ c.fillStyle = '#9DBBDF'; c.fillRect(tx + 10, gy - 24, (n - 1) * 34 + 10, 28); }
      });
      for (const L of lms){
        const gy = -40;
        c.save(); c.translate(L, gy); c.scale(.6, .6); c.translate(-L, -gy);
        c.fillStyle = '#97B5DA'; c.fillRect(L - 120, gy - 60, 240, 64);
        for (let i = 0; i < 12; i++) c.fillRect(L - 120 + i * 20.5, gy - 70, 11, 12);
        tower(c, L - 150, gy + 4, 44, 140, '#97B5DA', '#7F9DC7', '#7F9DC7');
        tower(c, L + 106, gy + 4, 44, 150, '#97B5DA', '#7F9DC7', '#7F9DC7');
        tower(c, L - 40, gy + 4, 80, 190, '#A3C0E2', '#86A4CC', '#86A4CC');
        c.fillStyle = '#7F9DC7'; c.beginPath(); c.moveTo(L - 22, gy + 4); c.lineTo(L - 22, gy - 26); c.arc(L, gy - 26, 22, Math.PI, 0); c.lineTo(L + 22, gy + 4); c.fill();
        for (const [fx, fh] of [[L - 128, 166], [L + 128, 176], [L, 226]]){ c.fillStyle = '#86A4CC'; c.fillRect(fx - 1, gy - fh - 20, 2, 22); poly(c, [fx + 1, gy - fh - 20, fx + 18, gy - fh - 15, fx + 1, gy - fh - 10], '#E4A2A8'); }
        c.restore();
      }
      band(c, u0, u1, '#A9C8E6', u => -36 + sn(u, 14, .006) + sn(u, 8, .017, 1));
    } },
    mid:{ ground:'#8CCB69', draw(c, u0, u1, lms){
      const hy = u => -26 + sn(u, 20, .005) + sn(u, 9, .013, 2) + sn(u, 4, .031);
      band(c, u0, u1, '#8CCB69', hy);
      // patchwork fields
      c.save(); c.beginPath(); c.moveTo(u0 - M - 4, 400); for (let u = u0 - M - 4; u <= u1 + M + 4; u += 4) c.lineTo(u, hy(u)); c.lineTo(u1 + M + 4, 400); c.closePath(); c.clip();
      each(u0, u1, 110, 60, 21, (x, r) => {
        const col = ['#9BD677', '#82C25F', '#A6DC80', '#93CF6F', '#C9D97A'][Math.floor(r(0) * 5)];
        c.fillStyle = col; c.beginPath(); const y0 = hy(x) + 10 + r(1) * 14;
        c.moveTo(x, y0); c.lineTo(x + 110, y0 - 8 + r(2) * 16); c.lineTo(x + 130, y0 + 30); c.lineTo(x + 10, y0 + 34); c.fill();
        c.fillStyle = '#6FAE52'; for (let i = 0; i < 9; i++) c.fillRect(x + i * 12, y0 - 1 + (r(2) * 16 - 8) * i / 9, 8, 3);
      });
      c.restore();
      each(u0, u1, 64, 40, 23, (x, r) => {
        if (r(0) < .45 || nearLm(lms, x, 80)) return;
        const tx = x + r(1) * 40;
        roundTree(c, tx, hy(tx) + 3, .6 + r(2) * .5, '#7A5A3A', '#5FAE4B', '#7DC463', '#4E9A3E');
      });
      each(u0, u1, 380, 60, 25, (x, r) => {
        if (r(0) < .55 || nearLm(lms, x, 160)) return;
        const tx = x + r(1) * 200; house(c, tx, hy(tx + 18) + 6, 36, 24, '#F3EBDD', r(2) > .5 ? '#D9574A' : '#5B6FA8', '#8E7F6F');
      });
      for (const L of lms){
        const gy = hy(L) + 6;
        poly(c, [L - 20, gy, L - 13, gy - 92, L + 13, gy - 92, L + 20, gy], '#F1E4CF');
        poly(c, [L - 17, gy - 90, L, gy - 112, L + 17, gy - 90], '#B4583F');
        c.fillStyle = '#9C7A5A'; c.fillRect(L - 6, gy - 22, 12, 22); c.fillRect(L - 4, gy - 64, 8, 10);
      }
    } },
    near:{ ground:'#6CB155', draw(c, u0, u1){
      const hy = u => -10 + sn(u, 8, .008) + sn(u, 4, .021);
      each(u0, u1, 250, 140, 31, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 120, s = .8 + r(2) * .5, gy = hy(tx) + 4;
        c.fillStyle = '#6B4B30'; poly(c, [tx - 9 * s, gy, tx - 5 * s, gy - 120 * s, tx + 5 * s, gy - 120 * s, tx + 10 * s, gy], '#6B4B30');
        poly(c, [tx, gy - 80 * s, tx + 30 * s, gy - 110 * s, tx + 32 * s, gy - 104 * s, tx + 4 * s, gy - 72 * s], '#6B4B30');
        const cl = [[0, -150, 42], [-34, -128, 32], [34, -126, 34], [-14, -172, 30], [22, -160, 28], [48, -104, 22], [-44, -104, 22]];
        circles(c, cl.map(([a, b, rr]) => [tx + a * s, gy + b * s, rr * s]), '#4E9A3E');
        circles(c, cl.slice(0, 5).map(([a, b, rr]) => [tx + a * s - 8 * s, gy + b * s - 9 * s, rr * .55 * s]), '#62B04D');
        circles(c, [[tx + 18 * s, gy - 112 * s, 18 * s], [tx - 20 * s, gy - 108 * s, 14 * s]], '#428A35');
      });
      band(c, u0, u1, '#6CB155', hy);
      each(u0, u1, 80, 40, 33, (x, r) => {
        if (r(0) < .4) return;
        const tx = x + r(1) * 40, gy = hy(tx) + 2, s = .7 + r(2) * .6;
        circles(c, [[tx - 12 * s, gy - 8 * s, 11 * s], [tx + 10 * s, gy - 9 * s, 12 * s], [tx, gy - 16 * s, 13 * s]], '#58A646');
        const fc = ['#FF8FB5', '#FFE27A', '#FFFFFF'][Math.floor(r(3) * 3)];
        circles(c, [[tx - 8 * s, gy - 14 * s, 2.6 * s], [tx + 6 * s, gy - 20 * s, 2.6 * s], [tx + 13 * s, gy - 10 * s, 2.6 * s], [tx - 1 * s, gy - 7 * s, 2.6 * s]], fc);
      });
    } },
  },

  // 1 Maple Hollow
  {
    far:{ ground:'#A898C4', draw(c, u0, u1, lms){
      band(c, u0, u1, '#C2B2D6', u => -64 + sn(u, 18, .005, 1) - Math.abs(sn(u, 7, .07)) - Math.abs(sn(u, 4, .19, 2)), 3);
      each(u0, u1, 320, 80, 41, (x, r) => {
        if (r(0) < .55) return;
        const tx = x + r(1) * 160, gy = -58 + sn(tx, 18, .005, 1);
        c.fillStyle = '#AE9DC6'; c.fillRect(tx, gy - 30, 14, 32); poly(c, [tx - 2, gy - 30, tx + 7, gy - 56, tx + 16, gy - 30], '#AE9DC6');
      });
      band(c, u0, u1, '#A898C4', u => -34 + sn(u, 12, .007) - Math.abs(sn(u, 6, .06, 1)), 3);
    } },
    mid:{ ground:'#D7A458', draw(c, u0, u1, lms){
      const hy = u => -22 + sn(u, 16, .006, 1) + sn(u, 8, .02);
      band(c, u0, u1, '#D7A458', hy);
      each(u0, u1, 52, 30, 51, (x, r) => {
        if (r(0) < .35 || nearLm(lms, x, 90)) return;
        const tx = x + r(1) * 30, cols = [['#E8792F', '#F49B52'], ['#D2452E', '#E86A4E'], ['#F2B933', '#F8D36A'], ['#C9602B', '#E08446']][Math.floor(r(2) * 4)];
        roundTree(c, tx, hy(tx) + 3, .55 + r(3) * .45, '#6A4428', cols[0], cols[1], null);
      });
      each(u0, u1, 170, 40, 53, (x, r) => {
        if (r(0) < .6 || nearLm(lms, x, 120)) return;
        const tx = x + r(1) * 100, gy = hy(tx) + 4;
        c.fillStyle = '#E9C46A'; c.beginPath(); c.arc(tx, gy, 13, Math.PI, 0); c.fill();
        c.fillStyle = '#D1A94C'; c.fillRect(tx - 12, gy - 6, 24, 2); c.fillRect(tx - 9, gy - 11, 18, 2);
      });
      for (const L of lms){
        const gy = hy(L) + 6;
        c.fillStyle = '#C9C2B8'; c.fillRect(L + 34, gy - 78, 22, 78); c.beginPath(); c.arc(L + 45, gy - 78, 11, Math.PI, 0); c.fill();
        c.fillStyle = '#B8402E'; c.fillRect(L - 34, gy - 44, 68, 44);
        poly(c, [L - 40, gy - 44, L - 26, gy - 66, L + 26, gy - 66, L + 40, gy - 44], '#8F2E22');
        c.fillStyle = '#F4E9D8'; c.fillRect(L - 12, gy - 30, 24, 30); c.fillStyle = '#B8402E'; c.fillRect(L - 1, gy - 30, 2, 30);
        c.fillStyle = '#F4E9D8'; c.fillRect(L - 6, gy - 58, 12, 9);
      }
    } },
    near:{ ground:'#B4843F', draw(c, u0, u1){
      const hy = u => -8 + sn(u, 7, .009) + sn(u, 3, .03);
      each(u0, u1, 230, 140, 61, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 120, s = .8 + r(2) * .45, gy = hy(tx) + 4;
        poly(c, [tx - 8 * s, gy, tx - 5 * s, gy - 110 * s, tx + 5 * s, gy - 110 * s, tx + 9 * s, gy], '#5A3A22');
        const pal = r(3) > .5 ? ['#D9542C', '#EE7A3E', '#B83E24'] : ['#E88C2A', '#F6B04A', '#C46A1E'];
        const cl = [[0, -140, 40], [-32, -118, 30], [32, -118, 32], [-12, -166, 28], [20, -156, 26], [-46, -98, 18], [46, -98, 20]];
        circles(c, cl.map(([a, b, rr]) => [tx + a * s, gy + b * s, rr * s]), pal[0]);
        circles(c, cl.slice(0, 5).map(([a, b, rr]) => [tx + a * s - 7 * s, gy + b * s - 8 * s, rr * .5 * s]), pal[1]);
        circles(c, [[tx + 16 * s, gy - 104 * s, 16 * s]], pal[2]);
      });
      band(c, u0, u1, '#B4843F', hy);
      each(u0, u1, 150, 60, 63, (x, r) => {
        if (r(0) < .5) return;
        const tx = x + r(1) * 60, gy = hy(tx) + 3;
        c.fillStyle = '#8A6342';
        for (let i = 0; i < 4; i++) c.fillRect(tx + i * 22, gy - 24, 5, 24);
        c.fillRect(tx - 2, gy - 19, 72, 4); c.fillRect(tx - 2, gy - 10, 72, 4);
      });
    } },
  },

  // 2 Sunscorch Desert
  {
    far:{ ground:'#E5A56C', draw(c, u0, u1, lms){
      band(c, u0, u1, '#EDB988', u => -48 + sn(u, 10, .004) + sn(u, 6, .011, 2));
      each(u0, u1, 280, 160, 71, (x, r) => {
        if (r(0) < .4 || nearLm(lms, x, 340)) return;
        const tx = x + r(1) * 60, tw = 110 + r(2) * 150, th = 50 + r(3) * 80, gy = -36;
        poly(c, [tx, gy, tx + 14, gy - th, tx + tw - 14, gy - th, tx + tw, gy], '#DB8F5E');
        c.fillStyle = '#C97A4D'; for (const fr of [.35, .65]) c.fillRect(tx + 14 * fr, gy - th * fr, tw - 28 * fr, 5);
        poly(c, [tx + tw * .7, gy - th, tx + tw - 14, gy - th, tx + tw, gy, tx + tw * .8, gy], '#CC7F50');
      });
      for (const L of lms){
        const gy = -36;
        for (const [dx, w] of [[-170, 120], [40, 200], [190, 90]]){
          const h = w * .62;
          poly(c, [L + dx - w / 2, gy, L + dx, gy - h, L + dx + w / 2, gy], '#E7AE72');
          poly(c, [L + dx, gy - h, L + dx + w / 2, gy, L + dx + w * .1, gy], '#CD8C55');
          c.fillStyle = '#D99A60'; for (let i = 1; i < 6; i++) c.fillRect(L + dx - w / 2 * (1 - i / 6) , gy - h * i / 6, w * (1 - i / 6) * .55, 1.5);
        }
      }
      band(c, u0, u1, '#E5A56C', u => -30 + sn(u, 8, .006) + sn(u, 4, .02, 1));
    } },
    mid:{ ground:'#EAB66A', draw(c, u0, u1, lms){
      const hy = u => -20 + sn(u, 18, .0045) + sn(u, 8, .012, 1);
      band(c, u0, u1, '#F0C27C', u => hy(u) - 14 + sn(u, 10, .008, 3));
      band(c, u0, u1, '#EAB66A', hy);
      each(u0, u1, 140, 60, 81, (x, r) => {
        if (r(0) < .5 || nearLm(lms, x, 140)) return;
        const tx = x + r(1) * 80, gy = hy(tx) + 4, s = .6 + r(2) * .5;
        c.fillStyle = '#B58B48';
        c.fillRect(tx - 3 * s, gy - 34 * s, 6 * s, 34 * s);
        c.fillRect(tx - 12 * s, gy - 22 * s, 4 * s, 12 * s); c.fillRect(tx - 12 * s, gy - 13 * s, 10 * s, 4 * s);
        c.fillRect(tx + 8 * s, gy - 28 * s, 4 * s, 12 * s); c.fillRect(tx + 2 * s, gy - 19 * s, 10 * s, 4 * s);
      });
      for (const L of lms){
        // a camel caravan
        const gy = hy(L) + 4;
        for (let i = 0; i < 3; i++){
          const x = L - 60 + i * 52;
          c.fillStyle = '#B07A3E';
          c.beginPath(); c.ellipse(x, gy - 22, 16, 8, 0, 0, TAU); c.fill();
          circles(c, [[x - 4, gy - 30, 6], [x + 6, gy - 28, 5]], '#B07A3E');
          poly(c, [x + 12, gy - 24, x + 22, gy - 36, x + 27, gy - 34, x + 17, gy - 20], '#B07A3E');
          c.fillRect(x + 22, gy - 38, 8, 4);
          for (const lx of [-11, -5, 6, 11]) c.fillRect(x + lx, gy - 16, 2.5, 16);
          if (i === 0){ c.fillStyle = '#C24C3A'; c.fillRect(x - 3, gy - 46, 7, 12); circles(c, [[x + .5, gy - 49, 4]], '#C24C3A'); }
        }
      }
    } },
    near:{ ground:'#D99C58', draw(c, u0, u1){
      const hy = u => -8 + sn(u, 6, .01) + sn(u, 3, .03);
      each(u0, u1, 300, 160, 91, (x, r) => {
        if (r(0) < .5) return;
        const tx = x + r(1) * 140, gy = hy(tx) + 4;
        if (r(2) > .5){
          // rock arch
          c.fillStyle = '#C97F4A'; c.beginPath(); c.moveTo(tx - 70, gy); c.lineTo(tx - 64, gy - 90); c.quadraticCurveTo(tx, gy - 150, tx + 64, gy - 92); c.lineTo(tx + 70, gy);
          c.lineTo(tx + 40, gy); c.quadraticCurveTo(tx + 36, gy - 92, tx, gy - 96); c.quadraticCurveTo(tx - 36, gy - 92, tx - 40, gy); c.closePath(); c.fill();
          c.fillStyle = '#B56E3D'; c.fillRect(tx - 66, gy - 60, 26, 4); c.fillRect(tx + 42, gy - 40, 26, 4);
        } else {
          const s = .9 + r(3) * .5;
          c.fillStyle = '#6E9A4A';
          const arm = (ax, ay, dir, h) => { c.fillRect(tx + ax, gy - ay, 9 * s * dir, 7 * s); c.fillRect(tx + ax + (dir > 0 ? 9 * s : -16 * s), gy - ay - h, 7 * s, h + 7 * s); };
          c.beginPath(); c.roundRect ? c.roundRect(tx - 8 * s, gy - 110 * s, 16 * s, 110 * s, 8 * s) : c.rect(tx - 8 * s, gy - 110 * s, 16 * s, 110 * s); c.fill();
          arm(7 * s, 60 * s, 1, 26 * s); arm(-7 * s, 46 * s, -1, 22 * s);
          c.fillStyle = '#5C8640'; c.fillRect(tx - 1, gy - 106 * s, 2.5, 104 * s);
        }
      });
      band(c, u0, u1, '#D99C58', hy);
    } },
  },

  // 3 Saltspray Coast
  {
    far:{ ground:'#2479BE', draw(c, u0, u1, lms){
      const sea = -52;
      each(u0, u1, 420, 160, 101, (x, r) => {
        if (r(0) < .45 || nearLm(lms, x, 300)) return;
        const tx = x + r(1) * 200, w = 80 + r(2) * 140, h = 16 + r(3) * 26;
        c.fillStyle = '#86B6AE'; c.beginPath(); c.moveTo(tx - w / 2, sea + 1); c.quadraticCurveTo(tx - w * .2, sea - h * 1.4, tx, sea - h); c.quadraticCurveTo(tx + w * .3, sea - h * 1.2, tx + w / 2, sea + 1); c.fill();
      });
      for (const L of lms){
        c.fillStyle = '#8F9A9A'; c.beginPath(); c.moveTo(L - 60, sea + 1); c.quadraticCurveTo(L - 40, sea - 30, L, sea - 26); c.quadraticCurveTo(L + 40, sea - 30, L + 64, sea + 1); c.fill();
        poly(c, [L - 12, sea - 24, L - 8, sea - 112, L + 8, sea - 112, L + 12, sea - 24], '#F7F3EC');
        c.fillStyle = '#D9473C'; for (const y of [-44, -72, -100]) poly(c, [L - 11.5 + (y + 24) / -88 * 4, sea + y, L + 11.5 - (y + 24) / -88 * 4, sea + y, L + 11 - (y + 12) / -88 * 4, sea + y + 12, L - 11 + (y + 12) / -88 * 4, sea + y + 12], '#D9473C');
        c.fillStyle = '#3B4652'; c.fillRect(L - 12, sea - 116, 24, 5); c.fillStyle = '#FFE9A0'; c.fillRect(L - 7, sea - 130, 14, 14);
        poly(c, [L - 10, sea - 130, L, sea - 142, L + 10, sea - 130], '#D9473C');
      }
      const g = c.createLinearGradient(0, sea, 0, sea + 120);
      g.addColorStop(0, '#4BAAE0'); g.addColorStop(1, '#1F70B6');
      c.fillStyle = g; c.fillRect(u0 - M - 4, sea, u1 - u0 + 2 * M + 8, 400);
      c.fillStyle = '#7CC6EE';
      each(u0, u1, 24, 10, 103, (x, r) => { const y = sea + 4 + r(0) * 60; c.fillRect(x + r(1) * 20, y, 6 + r(2) * 14 * (1 + (y - sea) / 40), 1.6); });
      c.fillStyle = '#BFE6FA'; c.fillRect(u0 - M - 4, sea, u1 - u0 + 2 * M + 8, 1.5);
    } },
    mid:{ ground:'#F0D8A0', draw(c, u0, u1, lms){
      const hy = u => -14 + sn(u, 12, .007) + sn(u, 6, .023, 1);
      band(c, u0, u1, '#F0D8A0', hy);
      each(u0, u1, 36, 20, 111, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 20, gy = hy(tx) + 3; c.fillStyle = '#B5B26A';
        for (let i = -2; i <= 2; i++){ c.beginPath(); c.moveTo(tx + i * 2, gy); c.quadraticCurveTo(tx + i * 3, gy - 8, tx + i * 6, gy - 14 + Math.abs(i) * 2); c.lineTo(tx + i * 2 + 1.5, gy); c.fill(); }
      });
      each(u0, u1, 240, 60, 113, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 140, gy = hy(tx + 14) + 6, cols = [['#FF8C7A', '#FFF3E6'], ['#6FC6EE', '#FFFFFF'], ['#FFD36B', '#FFF6DA']][Math.floor(r(2) * 3)];
        c.fillStyle = cols[1]; c.fillRect(tx, gy - 24, 28, 24);
        c.fillStyle = cols[0]; for (let i = 0; i < 4; i++) c.fillRect(tx + i * 7, gy - 24, 3.5, 24);
        poly(c, [tx - 4, gy - 24, tx + 14, gy - 36, tx + 32, gy - 24], '#C45A4A');
        c.fillStyle = '#6B5242'; c.fillRect(tx + 11, gy - 13, 7, 13);
        c.fillStyle = '#9A7A5A'; c.fillRect(tx - 2, gy - 1, 6, 8); c.fillRect(tx + 24, gy - 1, 6, 8);
      });
    } },
    near:{ ground:'#E5C885', draw(c, u0, u1){
      const hy = u => -8 + sn(u, 6, .009) + sn(u, 3, .027);
      each(u0, u1, 190, 150, 121, (x, r) => {
        if (r(0) < .4) return;
        const tx = x + r(1) * 90, s = .8 + r(2) * .5, gy = hy(tx) + 4, lean = (r(3) - .3) * 60 * s;
        c.fillStyle = '#A97C50';
        const n = 9;
        for (let i = 0; i < n; i++){
          const t0 = i / n, t1 = (i + 1) / n, w = (9 - 3 * t0) * s;
          const x0 = tx + lean * t0 * t0, x1 = tx + lean * t1 * t1, y0 = gy - 150 * s * t0, y1 = gy - 150 * s * t1;
          poly(c, [x0 - w, y0, x1 - w * .95, y1 - 1, x1 + w * .95, y1 - 1, x0 + w, y0], i % 2 ? '#A97C50' : '#987046');
        }
        const topx = tx + lean, topy = gy - 150 * s;
        for (const [a, l, col] of [[-2.6, 62, '#3E8F4B'], [-.5, 60, '#3E8F4B'], [-2, 54, '#4DAA5A'], [-1.1, 56, '#4DAA5A'], [-3.1, 44, '#4DAA5A'], [.1, 46, '#4DAA5A']]){
          c.fillStyle = col; c.beginPath(); c.moveTo(topx, topy);
          const ex = topx + Math.cos(a) * l * s, ey = topy + Math.sin(a) * l * s + 26 * s;
          c.quadraticCurveTo(topx + Math.cos(a) * l * .5 * s, topy + Math.sin(a) * l * s - 12 * s, ex, ey);
          c.quadraticCurveTo(topx + Math.cos(a) * l * .55 * s, topy + Math.sin(a) * l * s * .4, topx, topy + 5 * s); c.fill();
        }
        circles(c, [[topx - 4 * s, topy + 5 * s, 5 * s], [topx + 5 * s, topy + 6 * s, 5 * s]], '#7A5230');
      });
      band(c, u0, u1, '#E5C885', hy);
    } },
  },

  // 4 Frostpeak Mountains
  {
    far:{ ground:'#B4C6DC', draw(c, u0, u1, lms){
      const peak = (tx, tw, th, ax, cols) => {
        const gy = -30;
        poly(c, [tx, gy, ax, gy - th, tx + tw, gy], cols[0]);
        poly(c, [ax, gy - th, tx + tw, gy, ax + tw * .1, gy], cols[1]);
        const k = .32, lx = ax + (tx - ax) * k, rx = ax + (tx + tw - ax) * k, yy = gy - th + th * k;
        c.fillStyle = '#F4F8FC'; c.beginPath(); c.moveTo(ax, gy - th); c.lineTo(rx, yy);
        for (let i = 1; i < 7; i++) c.lineTo(rx + (lx - rx) * i / 7, yy + (i % 2 ? 9 : -2));
        c.lineTo(lx, yy); c.closePath(); c.fill();
        poly(c, [ax, gy - th, rx, yy, ax + (rx - ax) * .5, yy + 4], '#DCE7F2');
      };
      each(u0, u1, 170, 260, 131, (x, r) => {
        if (nearLm(lms, x, 260)) return;
        const tx = x + r(1) * 60, tw = 200 + r(2) * 160, th = 110 + r(3) * 120;
        peak(tx, tw, th, tx + tw * (.4 + r(4) * .2), ['#97ADCB', '#7A92B3']);
      });
      for (const L of lms){
        peak(L - 230, 460, 270, L, ['#8EA5C6', '#7088AA']);
        const ty = -30 - 270;
        c.fillStyle = '#E8EEF6'; c.beginPath(); c.arc(L, ty + 18, 13, Math.PI, 0); c.fill(); c.fillRect(L - 13, ty + 18, 26, 10);
        c.fillStyle = '#7088AA'; c.fillRect(L - 2, ty + 6, 4, 12);
      }
      band(c, u0, u1, '#B4C6DC', u => -26 + sn(u, 8, .007) + sn(u, 4, .02, 1));
    } },
    mid:{ ground:'#DEE8F3', draw(c, u0, u1, lms){
      const hy = u => -22 + sn(u, 16, .006) + sn(u, 8, .017, 2) + sn(u, 4, .031);
      each(u0, u1, 22, 30, 141, (x, r) => {
        if (r(0) < .2 || nearLm(lms, x, 70)) return;
        const tx = x + r(1) * 10; pine(c, tx, hy(tx) + 6, .7 + r(2) * .6, '#3F6562', '#EEF4FA');
      });
      band(c, u0, u1, '#DEE8F3', hy);
      c.fillStyle = '#C7D6E6';
      each(u0, u1, 130, 40, 143, (x, r) => { if (r(0) < .5) return; const tx = x + r(1) * 60; c.beginPath(); c.ellipse(tx, hy(tx) + 8, 30, 4, 0, 0, TAU); c.fill(); });
      for (const L of lms){
        const gy = hy(L) + 6;
        c.fillStyle = '#8A5E3C'; c.fillRect(L - 26, gy - 26, 52, 26);
        c.fillStyle = '#6E472C'; for (let i = 0; i < 5; i++) c.fillRect(L - 26, gy - 24 + i * 5, 52, 1.5);
        poly(c, [L - 32, gy - 24, L, gy - 46, L + 32, gy - 24], '#F4F8FC');
        c.fillStyle = '#FFD27A'; c.fillRect(L - 16, gy - 18, 9, 8); c.fillRect(L + 7, gy - 18, 9, 8);
        c.fillStyle = '#6E7480'; c.fillRect(L + 12, gy - 52, 8, 18);
      }
    } },
    near:{ ground:'#D0DEEC', draw(c, u0, u1){
      const hy = u => -10 + sn(u, 7, .009) + sn(u, 3, .03);
      each(u0, u1, 120, 90, 151, (x, r) => {
        if (r(0) < .35) return;
        const tx = x + r(1) * 70, s = 2 + r(2) * 1.6;
        pine(c, tx, hy(tx) + 6, s, '#2F5450', '#F2F7FC');
        c.fillStyle = '#5B4232'; c.fillRect(tx - 3 * s, hy(tx) - 2, 6 * s, 10);
      });
      band(c, u0, u1, '#D0DEEC', hy);
    } },
  },

  // 5 Cinder Caldera
  {
    far:{ ground:'#3E2230', draw(c, u0, u1, lms){
      each(u0, u1, 150, 160, 161, (x, r) => {
        if (nearLm(lms, x, 300)) return;
        const tx = x + r(1) * 60, tw = 120 + r(2) * 120, th = 60 + r(3) * 90, gy = -30;
        poly(c, [tx, gy, tx + tw * .3, gy - th * .7, tx + tw * .45, gy - th, tx + tw * .6, gy - th * .8, tx + tw, gy], '#4A2836');
        poly(c, [tx + tw * .45, gy - th, tx + tw * .6, gy - th * .8, tx + tw, gy, tx + tw * .55, gy], '#3D2030');
      });
      for (const L of lms){
        const gy = -30, w = 520, h = 250;
        poly(c, [L - w / 2, gy, L - 46, gy - h, L + 46, gy - h, L + w / 2, gy], '#4D2834');
        poly(c, [L + 10, gy - h, L + 46, gy - h, L + w / 2, gy, L + 60, gy], '#3F1F2C');
        c.fillStyle = '#FF7A3A'; c.beginPath(); c.ellipse(L, gy - h, 46, 7, 0, 0, TAU); c.fill();
        c.fillStyle = '#FFC24D'; c.beginPath(); c.ellipse(L, gy - h, 30, 4, 0, 0, TAU); c.fill();
        c.strokeStyle = '#FF7A3A'; c.lineCap = 'round';
        for (const [x0, x1, wd] of [[-20, -70, 5], [12, 40, 4], [30, 110, 3]]){
          c.lineWidth = wd; c.beginPath(); c.moveTo(L + x0, gy - h + 4); c.quadraticCurveTo(L + (x0 + x1) / 2 + 8, gy - h * .6, L + x1, gy - h * .25); c.stroke();
        }
      }
      band(c, u0, u1, '#3E2230', u => -26 + sn(u, 8, .008) - Math.abs(sn(u, 6, .05, 1)), 3);
    } },
    mid:{ ground:'#31202A', draw(c, u0, u1, lms){
      const hy = u => -24 + sn(u, 14, .006) - Math.abs(sn(u, 16, .021, 1)) + sn(u, 4, .05);
      band(c, u0, u1, '#31202A', hy, 3);
      each(u0, u1, 160, 80, 171, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 90, gy = hy(tx) + 18;
        c.strokeStyle = '#E8582E'; c.lineWidth = 3.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(tx - 60, gy + 8); c.quadraticCurveTo(tx - 20, gy - 4, tx + 10, gy + 6); c.quadraticCurveTo(tx + 40, gy + 14, tx + 70, gy + 4); c.stroke();
        c.strokeStyle = '#FFB347'; c.lineWidth = 1.4; c.stroke();
      });
      each(u0, u1, 110, 60, 173, (x, r) => {
        if (r(0) < .5) return;
        const tx = x + r(1) * 70, gy = hy(tx) + 6, h = 40 + r(2) * 50;
        poly(c, [tx - 10, gy, tx - 3, gy - h, tx + 4, gy - h * .85, tx + 11, gy], '#24161F');
        poly(c, [tx - 3, gy - h, tx + 4, gy - h * .85, tx + 1, gy], '#4A3048');
      });
    } },
    near:{ ground:'#2A1B24', draw(c, u0, u1){
      const hy = u => -10 + sn(u, 6, .01) + sn(u, 3, .033);
      each(u0, u1, 200, 140, 181, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 100, gy = hy(tx) + 4, s = .9 + r(2) * .5;
        if (r(3) > .45){
          c.strokeStyle = '#21151C'; c.lineCap = 'round';
          const br = (x0, y0, a, l, w, d) => {
            const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
            c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
            if (d > 0){ br(x1, y1, a - .5, l * .7, w * .65, d - 1); br(x1, y1, a + .45, l * .65, w * .65, d - 1); }
          };
          br(tx, gy, -Math.PI / 2 + (r(4) - .5) * .2, 60 * s, 9 * s, 3);
        } else {
          for (let i = 0; i < 4; i++){
            const cx = tx + i * 16 - 24, h = (50 + R(i, r(5) * 99, 1) * 60) * s;
            poly(c, [cx - 8, gy, cx - 8, gy - h, cx, gy - h - 5, cx + 8, gy - h, cx + 8, gy], i % 2 ? '#2E2029' : '#34252F');
            c.fillStyle = '#4A3644'; c.fillRect(cx - 8, gy - h, 16, 2);
          }
        }
      });
      band(c, u0, u1, '#2A1B24', hy);
    } },
  },

  // 6 Glowcap Forest
  {
    far:{ ground:'#2C2352', draw(c, u0, u1, lms){
      each(u0, u1, 64, 90, 191, (x, r) => {
        const th = 100 + r(0) * 100, tx = x + r(1) * 30, gy = -26;
        c.fillStyle = '#3A2E66'; c.fillRect(tx + 24, gy - th, 10, th);
        circles(c, [[tx + 29, gy - th, 26], [tx + 12, gy - th + 18, 20], [tx + 46, gy - th + 16, 20]], '#3A2E66');
        circles(c, [[tx + 22, gy - th - 8, 4], [tx + 38, gy - th - 2, 3]], '#463A7A');
      });
      for (const L of lms){
        const gy = -26;
        c.fillStyle = '#453878'; c.fillRect(L - 14, gy - 230, 28, 230);
        c.fillStyle = '#4F4290'; c.beginPath(); c.ellipse(L, gy - 230, 110, 46, 0, Math.PI, 0); c.fill(); c.fillRect(L - 110, gy - 232, 220, 10);
        circles(c, [[L - 50, gy - 250, 9], [L + 10, gy - 262, 11], [L + 60, gy - 244, 8], [L - 18, gy - 238, 6]], '#6E62B0');
      }
      band(c, u0, u1, '#2C2352', u => -24 + sn(u, 10, .009));
    } },
    mid:{ ground:'#2A2350', draw(c, u0, u1, lms){
      const hy = u => -20 + sn(u, 16, .006) + sn(u, 8, .017, 2);
      each(u0, u1, 46, 40, 201, (x, r) => {
        if (r(0) < .3) return;
        const tx = x + r(1) * 30, gy = hy(tx) + 6, s = .7 + r(2) * .6;
        c.fillStyle = '#211B44'; c.fillRect(tx - 3 * s, gy - 50 * s, 6 * s, 50 * s);
        circles(c, [[tx, gy - 58 * s, 18 * s], [tx - 12 * s, gy - 48 * s, 12 * s], [tx + 12 * s, gy - 49 * s, 13 * s]], '#241E4A');
      });
      band(c, u0, u1, '#2A2350', hy);
      each(u0, u1, 70, 40, 203, (x, r) => {
        if (r(0) < .5) return;
        const px = x + r(1) * 40, gy = hy(px) + 4, col = ['#7FF0E0', '#FF8AE0', '#B4A6FF'][Math.floor(r(2) * 3)];
        c.fillStyle = '#3B3466'; c.fillRect(px - 1, gy - 7, 2, 7);
        c.fillStyle = col; c.beginPath(); c.arc(px, gy - 7, 4.5, Math.PI, 0); c.fill();
      });
    } },
    near:{ ground:'#211A43', draw(c, u0, u1){
      const hy = u => -8 + sn(u, 6, .01);
      each(u0, u1, 230, 140, 211, (x, r) => {
        if (r(0) < .45) return;
        const tx = x + r(1) * 110, s = .9 + r(2) * .5, gy = hy(tx) + 4, col = r(3) > .5 ? ['#3E2C6A', '#4C3880'] : ['#24405A', '#2E5270'];
        poly(c, [tx - 10 * s, gy, tx - 7 * s, gy - 130 * s, tx + 7 * s, gy - 130 * s, tx + 12 * s, gy], '#3D3363');
        c.fillStyle = col[0]; c.beginPath(); c.ellipse(tx, gy - 130 * s, 62 * s, 30 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = col[1]; c.beginPath(); c.ellipse(tx - 14 * s, gy - 142 * s, 26 * s, 10 * s, -.15, Math.PI, 0); c.fill();
        c.fillStyle = '#2C2552'; c.fillRect(tx - 62 * s, gy - 131 * s, 124 * s, 5 * s);
        circles(c, [[tx - 30 * s, gy - 146 * s, 5 * s], [tx + 12 * s, gy - 152 * s, 6 * s], [tx + 38 * s, gy - 140 * s, 4 * s]], '#6FA7A8');
        c.strokeStyle = '#3D3363'; c.lineWidth = 2;
        for (const vx of [-40, 26]){ const len = (30 + R(vx, r(4) * 50, 1) * 40) * s; c.beginPath(); c.moveTo(tx + vx * s, gy - 128 * s); c.lineTo(tx + vx * s, gy - 128 * s + len); c.stroke(); circles(c, [[tx + vx * s, gy - 128 * s + len, 3.5]], '#7BC9B2'); }
      });
      band(c, u0, u1, '#211A43', hy);
    } },
  },

  // 7 Skyward Ruins
  {
    far:{ ground:'#F5D6E4', draw(c, u0, u1, lms){
      const island = (tx, ty, w, h, temple) => {
        poly(c, [tx - w / 2, ty, tx - w * .3, ty + h * .5, tx - w * .05, ty + h, tx + w * .15, ty + h * .55, tx + w / 2, ty], '#A496CC');
        poly(c, [tx - w * .05, ty + h, tx + w * .15, ty + h * .55, tx + w / 2, ty, tx + w * .1, ty], '#8E80BC');
        c.fillStyle = '#B9E6CC'; c.beginPath(); c.ellipse(tx, ty, w / 2, 5, 0, 0, TAU); c.fill();
        c.fillStyle = '#EAF4FF'; c.fillRect(tx + w * .22, ty + 2, 4, h * 1.4);
        c.fillStyle = 'rgba(234,244,255,.5)'; c.fillRect(tx + w * .22 - 2, ty + 2, 8, h * 1.4);
        if (temple){
          const tw = w * .5;
          c.fillStyle = '#E9E1F6'; c.fillRect(tx - tw / 2, ty - 6, tw, 6);
          for (let i = 0; i < 5; i++) c.fillRect(tx - tw / 2 + 4 + i * (tw - 12) / 4, ty - 44, 5, 40);
          c.fillRect(tx - tw / 2 - 2, ty - 50, tw + 4, 7); poly(c, [tx - tw / 2 - 2, ty - 50, tx, ty - 70, tx + tw / 2 + 2, ty - 50], '#E9E1F6');
        }
      };
      each(u0, u1, 300, 160, 221, (x, r) => {
        if (r(0) < .45 || nearLm(lms, x, 280)) return;
        island(x + r(1) * 140, -120 - r(2) * 110, 60 + r(3) * 70, 40 + r(4) * 30, false);
      });
      for (const L of lms) island(L, -190, 200, 110, true);
      const cl = u => -40 + sn(u, 8, .01) - Math.abs(sn(u, 12, .045));
      band(c, u0, u1, '#FBE7F0', u => cl(u) - 8, 3);
      band(c, u0, u1, '#F5D6E4', cl, 3);
    } },
    mid:{ ground:'#FCE9F1', draw(c, u0, u1, lms){
      const hy = u => -30 + sn(u, 10, .008) - Math.abs(sn(u, 14, .03, 1));
      each(u0, u1, 150, 60, 231, (x, r) => {
        if (r(0) < .35) return;
        const tx = x + r(1) * 80, gy = hy(tx) + 12;
        if (r(2) > .55){
          const n = 2 + Math.floor(r(3) * 3);
          for (let i = 0; i < n; i++) column(c, tx + i * 24, gy, 11, 50 + R(i, r(4) * 77, 2) * 30, '#DDD3EC', '#C2B5DA', R(i, r(5) * 33, 3) > .5, R(i, 9, 4));
          c.fillStyle = '#DDD3EC'; if (r(6) > .5) c.fillRect(tx - 8, gy - 72, n * 24, 7);
        } else {
          c.fillStyle = '#DDD3EC'; c.beginPath(); c.moveTo(tx - 26, gy); c.lineTo(tx - 26, gy - 40); c.arc(tx, gy - 40, 26, Math.PI, 0); c.lineTo(tx + 26, gy);
          c.lineTo(tx + 16, gy); c.lineTo(tx + 16, gy - 40); c.arc(tx, gy - 40, 16, 0, Math.PI, true); c.lineTo(tx - 16, gy); c.closePath(); c.fill();
        }
      });
      band(c, u0, u1, '#FCE9F1', hy, 3);
    } },
    near:{ ground:'#FFF2F7', draw(c, u0, u1){
      const hy = u => -10 + sn(u, 6, .01) - Math.abs(sn(u, 10, .04));
      each(u0, u1, 260, 140, 241, (x, r) => {
        if (r(0) < .5) return;
        const tx = x + r(1) * 140, gy = hy(tx) + 10, h = 120 + r(2) * 90;
        column(c, tx, gy, 22, h, '#E4DBF0', '#CBBFE0', true, r(3));
        c.strokeStyle = '#7FC59A'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx - 11, gy - h + 10);
        for (let y = gy - h + 10; y < gy; y += 14) c.quadraticCurveTo(tx + 14, y + 7, tx - 11 + (y % 3), y + 14);
        c.stroke();
      });
      band(c, u0, u1, '#FFF2F7', hy, 3);
    } },
  },
];

// ---------- tile cache ----------
// Tiles are a whole number of device pixels wide (tw px = CWu units) and are
// blitted at whole-pixel positions, so drawing one is a straight copy. Each
// tile is cropped to the rows that actually have something in them.
const cache = new Map();
let cacheGen = -1, TW = 0, CWu = CW;
const MAX_TILES = 44;
const LNAMES = ['far', 'mid', 'near'];

// Records the highest point anything is drawn at, so the tile can be cropped.
// It assumes the tile's own transform; the few places that scale shapes only
// scale them down, which just makes the crop a little loose.
function trackTop(c, S, top0){
  let top = Infinity;
  const see = (y, r = 0) => { const yy = (y - r + top0) * S; if (yy < top) top = yy; };
  for (const k of ['moveTo', 'lineTo']){ const o = c[k].bind(c); c[k] = (x, y) => { see(y); o(x, y); }; }
  const q = c.quadraticCurveTo.bind(c); c.quadraticCurveTo = (a, b, x, y) => { see(b); see(y); q(a, b, x, y); };
  const bz = c.bezierCurveTo.bind(c); c.bezierCurveTo = (a, b, d, e, x, y) => { see(b); see(e); see(y); bz(a, b, d, e, x, y); };
  const ar = c.arc.bind(c); c.arc = (x, y, r, ...rest) => { see(y, r); ar(x, y, r, ...rest); };
  const el = c.ellipse.bind(c); c.ellipse = (x, y, rx, ry, ...rest) => { see(y, Math.max(rx, ry)); el(x, y, rx, ry, ...rest); };
  for (const k of ['fillRect', 'rect', 'strokeRect']){ const o = c[k].bind(c); c[k] = (x, y, w, h) => { see(Math.min(y, y + h)); o(x, y, w, h); }; }
  if (c.roundRect){ const o = c.roundRect.bind(c); c.roundRect = (x, y, w, h, r) => { see(y); o(x, y, w, h, r); }; }
  return () => top;
}
export const bakeStats = { n:0, max:0, total:0, worst:'' };
function bake(li, b, k){
  const t0 = performance.now();
  const L = LAYERS[li], S = view.S, u0 = k * CWu, u1 = u0 + CWu;
  const H = Math.ceil((L.top + L.bot) * S);
  let cv = document.createElement('canvas');
  cv.width = TW + Math.ceil(2 * M * S); cv.height = H;
  const c = cv.getContext('2d');
  const top = trackTop(c, S, L.top);
  c.setTransform(S, 0, 0, S, -(u0 - M) * S, L.top * S);
  SCENES[b][LNAMES[li]].draw(c, u0, u1, landmarks(b, li, u0, u1));
  const y0 = Math.max(0, Math.min(H - 2, Math.floor(top()) - 3));
  if (y0 > 8){
    const cut = document.createElement('canvas');
    cut.width = cv.width; cut.height = H - y0;
    cut.getContext('2d').drawImage(cv, 0, -y0);
    cv = cut;
  }
  const d = performance.now() - t0; bakeStats.n++; bakeStats.total += d; if (d > bakeStats.max){ bakeStats.max = d; bakeStats.worst = `${BIOMES[b].id} ${LNAMES[li]}`; }
  return { cv, y0 };
}
function tile(li, b, k, make){
  const key = li * 1e7 + b * 1e6 + k;
  let t = cache.get(key);
  if (t){ cache.delete(key); cache.set(key, t); return t; }
  if (!make) return null;
  t = bake(li, b, k); cache.set(key, t);
  while (cache.size > MAX_TILES) cache.delete(cache.keys().next().value);
  return t;
}
function checkGen(){
  if (cacheGen === view.gen) return;
  cache.clear(); cacheGen = view.gen;
  TW = Math.round(CW * view.S); CWu = TW / view.S;
}
// Bake at most one missing tile per frame, before it is needed: everything on
// screen plus the next tile, for the next biome too as a blend approaches.
// Returns true if it baked one.
export function warmScenery(camX, VW){
  checkGen();
  const bb = biomeBlend(camX + VW * .5), soon = (camX + VW * .5) % BIOME_LEN > BIOME_LEN * .7;
  for (const b of bb.t > 0 || soon ? [bb.i, bb.j] : [bb.i]) for (let li = 0; li < 3; li++){
    const off = camX * LAYERS[li].f, k0 = Math.floor(off / CWu), k1 = Math.floor((off + VW) / CWu) + 1;
    for (let k = k0; k <= k1; k++) if (!tile(li, b, k, false)){ tile(li, b, k, true); return true; }
  }
  return false;
}

// ---------- drawing ----------
export const camNeutral = VH => 280 - VH * .66;
const layerBase = (li, camY, VH) => VH * .66 + LAYERS[li].base - (camY - camNeutral(VH)) * LAYERS[li].fy;

function drawLayer(ctx, li, b, camX, camY, VW, VH, t){
  const L = LAYERS[li], S = view.S, off = camX * L.f, base = layerBase(li, camY, VH);
  const k0 = Math.floor(off / CWu), k1 = Math.floor((off + VW) / CWu);
  const ox = Math.round(-off * S - M * S), oy = Math.round((base - L.top) * S);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let k = k0; k <= k1; k++){
    const tl = tile(li, b, k, true);
    ctx.drawImage(tl.cv, k * TW + ox, oy + tl.y0);
  }
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = SCENES[b][LNAMES[li]].ground;
  ctx.fillRect(-2, base + L.bot - 1, VW + 4, VH - base - L.bot + 4);
  LIVE[b]?.[li]?.(ctx, off, base, t, VW, b);
}

export function drawScenery(ctx, camX, camY, VW, VH, t){
  checkGen();
  const bb = biomeBlend(camX + VW * .5);
  drawSky(ctx, bb, camX, camY, VW, VH, t);
  for (let li = 0; li < 3; li++){
    if (bb.t < 1) drawLayer(ctx, li, bb.i, camX, camY, VW, VH, t);
    if (bb.t > 0){ ctx.globalAlpha = bb.t; drawLayer(ctx, li, bb.j, camX, camY, VW, VH, t); ctx.globalAlpha = 1; }
  }
}

// ---------- sky ----------
function drawSky(ctx, bb, camX, camY, VW, VH, t){
  const A = BIOMES[bb.i], B = BIOMES[bb.j], k = bb.t;
  const g = ctx.createLinearGradient(0, 0, 0, VH * .9);
  g.addColorStop(0, k ? mix(A.sky[0], B.sky[0], k) : A.sky[0]);
  g.addColorStop(1, k ? mix(A.sky[1], B.sky[1], k) : A.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(-2, -2, VW + 4, VH + 4);
  const dy = (camY - camNeutral(VH)) * .03;
  for (const [Bm, a] of [[A, 1 - k], [B, k]]){
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    if (Bm.stars) stars(ctx, Bm.stars, VW, VH, t);
    if (Bm.sun) sun(ctx, Bm.sun, VW, VH, dy, t, Bm.id === 'desert');
    if (Bm.moon) moon(ctx, VW, VH);
    if (Bm.clouds) clouds(ctx, Bm, camX, VW, VH, dy, t);
    if (Bm.id === 'meadow' || Bm.id === 'maple' || Bm.id === 'coast') birds(ctx, camX, VW, VH, t, Bm.id === 'maple' ? '#6B4F5E' : '#3E5A7A');
  }
  ctx.globalAlpha = 1;
}
function stars(ctx, n, VW, VH, t){
  ctx.fillStyle = '#FFF8E6';
  const a0 = ctx.globalAlpha;
  for (let i = 0; i < n; i++){
    const sx = hash(i) * VW, sy = hash(i + 99) * VH * .55, tw = .5 + .5 * Math.sin(t * 3 + i), big = hash(i + 5) > .8;
    ctx.globalAlpha = a0 * (.35 + .65 * tw);
    ctx.fillRect(sx, sy, big ? 2.5 : 1.5, big ? 2.5 : 1.5);
  }
  ctx.globalAlpha = a0;
}
function sun(ctx, S, VW, VH, dy, t, rays){
  const x = VW * S.x, y = VH * S.y - dy, a0 = ctx.globalAlpha;
  if (rays){
    ctx.fillStyle = S.glow; ctx.globalAlpha = a0 * .1;
    ctx.beginPath();
    for (let i = 0; i < 12; i++){ const a = i / 12 * TAU + t * .05; ctx.moveTo(x, y); ctx.arc(x, y, S.r * 3.2, a, a + .13); }
    ctx.fill();
  }
  ctx.fillStyle = S.glow;
  ctx.globalAlpha = a0 * .16; ctx.beginPath(); ctx.arc(x, y, S.r * 1.9, 0, TAU); ctx.fill();
  ctx.globalAlpha = a0 * .3; ctx.beginPath(); ctx.arc(x, y, S.r * 1.35 + Math.sin(t * 2) * 2, 0, TAU); ctx.fill();
  ctx.globalAlpha = a0; ctx.fillStyle = S.col; ctx.beginPath(); ctx.arc(x, y, S.r, 0, TAU); ctx.fill();
}
function moon(ctx, VW, VH){
  const mx = VW * .78, my = VH * .2, a0 = ctx.globalAlpha;
  ctx.fillStyle = '#F0E6FF'; ctx.globalAlpha = a0 * .18; ctx.beginPath(); ctx.arc(mx, my, 50, 0, TAU); ctx.fill();
  ctx.globalAlpha = a0; ctx.fillStyle = '#F3EEFF'; ctx.beginPath(); ctx.arc(mx, my, 26, 0, TAU); ctx.fill();
  ctx.fillStyle = '#D9D0F0'; ctx.beginPath();
  for (const [dx, dy, r] of [[-8, -6, 5], [7, 4, 4], [-3, 10, 3]]){ ctx.moveTo(mx + dx + r, my + dy); ctx.arc(mx + dx, my + dy, r, 0, TAU); }
  ctx.fill();
}
function clouds(ctx, Bm, camX, VW, VH, dy, t){
  const off = camX * .05 + t * 8, size = 270;
  const k0 = Math.floor(off / size) - 1, k1 = Math.floor((off + VW) / size) + 1;
  for (let k = k0; k <= k1; k++){
    if (hash(k * 3.1 + 7) < .42) continue;
    const cx = k * size - off + hash(k + 1) * 110, cy = 36 + hash(k + 2) * VH * .26 - dy * 1.5, s = .65 + hash(k + 3) * .65;
    ctx.fillStyle = Bm.cloudShade; ctx.beginPath(); ctx.ellipse(cx + 4 * s, cy + 7 * s, 52 * s, 13 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = Bm.clouds; ctx.beginPath();
    for (const [ox, oy, r] of [[-30, 0, 17], [-10, -11, 23], [16, -6, 20], [36, 2, 14]]){ ctx.moveTo(cx + ox * s + r * s, cy + oy * s); ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, TAU); }
    ctx.rect(cx - 44 * s, cy, 88 * s, 9 * s);
    ctx.fill();
  }
}
function birds(ctx, camX, VW, VH, t, col){
  const off = camX * .04 + t * 22, size = 520;
  const k0 = Math.floor(off / size) - 1, k1 = Math.floor((off + VW) / size) + 1;
  ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let k = k0; k <= k1; k++){
    if (hash(k * 5.7 + 3) < .5) continue;
    const n = 2 + Math.floor(hash(k + 11) * 3), bx = k * size - off + hash(k + 12) * 200, by = 50 + hash(k + 13) * VH * .22;
    for (let i = 0; i < n; i++){
      const x = bx + i * 16 - i * i * 2, y = by + i * 7 + Math.sin(t * 1.3 + i) * 2, w = 5.5, f = Math.sin(t * 9 + i * 1.7 + k) * 3;
      ctx.beginPath(); ctx.moveTo(x - w, y - f); ctx.quadraticCurveTo(x - w * .4, y - 2, x, y); ctx.quadraticCurveTo(x + w * .4, y - 2, x + w, y - f); ctx.stroke();
    }
  }
}

// ---------- live bits, per biome and layer ----------
function liveLandmarks(b, li, off, VW){ return landmarks(b, li, off, off + VW, 300).map(u => u - off); }
const LIVE = {
  0:{ 1:(ctx, off, base, t, VW, b) => {           // windmill sails
    for (const x of liveLandmarks(b, 1, off, VW)){
      const hy = -26 + sn(x + off, 20, .005) + sn(x + off, 9, .013, 2) + sn(x + off, 4, .031);
      const cx = x, cy = base + hy + 6 - 78;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 1.4);
      ctx.fillStyle = '#F7F0E2'; ctx.strokeStyle = '#9C7A5A'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++){ ctx.rotate(TAU / 4); ctx.fillRect(-2, 0, 4, 52); ctx.fillRect(2, 10, 11, 40); ctx.strokeRect(2, 10, 11, 40); }
      ctx.restore();
      ctx.fillStyle = '#9C7A5A'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, TAU); ctx.fill();
    }
  } },
  1:{ 0:(ctx, off, base, t, VW) => {              // hot-air balloons
    const size = 700, k0 = Math.floor(off / size) - 1, k1 = Math.floor((off + VW) / size) + 1;
    for (let k = k0; k <= k1; k++){
      if (hash(k * 2.3 + 1) < .35) continue;
      const x = k * size - off + hash(k + 4) * 400 + Math.sin(t * .2 + k) * 10, y = base - 200 - hash(k + 5) * 60 + Math.sin(t * .7 + k) * 8;
      const cols = [['#E8573C', '#F6C64A'], ['#4E8FD0', '#F4F0E6'], ['#8C5BC2', '#F49B52']][Math.floor(hash(k + 6) * 3)];
      ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.ellipse(x, y, 16, 19, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.ellipse(x, y, 6, 19, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6B4F3A'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(x - 9, y + 15); ctx.lineTo(x - 4, y + 27); ctx.moveTo(x + 9, y + 15); ctx.lineTo(x + 4, y + 27); ctx.stroke();
      ctx.fillStyle = '#8A6342'; ctx.fillRect(x - 4.5, y + 26, 9, 6);
    }
  } },
  3:{ 0:(ctx, off, base, t, VW, b) => {           // boats, sparkles, the lighthouse beam
    const sea = base - 52;
    const size = 360, k0 = Math.floor(off / size) - 1, k1 = Math.floor((off + VW) / size) + 1;
    for (let k = k0; k <= k1; k++){
      if (hash(k * 4.1 + 2) < .45) continue;
      const x = k * size - off + hash(k + 8) * 200 + t * 4 % 40, y = sea + 8 + hash(k + 9) * 26, bob = Math.sin(t * 1.6 + k) * 1.2, s = .7 + (y - sea) / 40;
      ctx.fillStyle = '#7A4A32'; ctx.beginPath(); ctx.moveTo(x - 12 * s, y + bob); ctx.lineTo(x + 12 * s, y + bob); ctx.lineTo(x + 8 * s, y + 5 * s + bob); ctx.lineTo(x - 8 * s, y + 5 * s + bob); ctx.fill();
      ctx.fillStyle = hash(k + 10) > .5 ? '#FFFFFF' : '#F07E6E';
      ctx.beginPath(); ctx.moveTo(x, y - 24 * s + bob); ctx.lineTo(x + 11 * s, y - 1 + bob); ctx.lineTo(x, y - 1 + bob); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x - 1, y - 18 * s + bob); ctx.lineTo(x - 1, y - 1 + bob); ctx.lineTo(x - 8 * s, y - 1 + bob); ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 14; i++){
      const x = ((hash(i * 3.3) * VW * 1.3 - off * .3) % VW + VW) % VW, y = sea + 4 + hash(i * 5.1) * 50, a = Math.max(0, Math.sin(t * 2.2 + i * 1.7));
      if (a < .6) continue;
      ctx.globalAlpha *= 1; ctx.fillRect(x - 3 * a, y, 6 * a, 1.2); ctx.fillRect(x - .6, y - 2 * a, 1.2, 4.4 * a);
    }
    for (const x of liveLandmarks(b, 0, off, VW)){
      const lx = x, ly = sea - 123, a = Math.sin(t * 1.1), a0 = ctx.globalAlpha;
      ctx.fillStyle = '#FFF4C0'; ctx.globalAlpha = a0 * .22 * Math.abs(a);
      const dir = a > 0 ? 1 : -1, len = 260 * Math.abs(a);
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + dir * len, ly - 22); ctx.lineTo(lx + dir * len, ly + 22); ctx.fill();
      ctx.globalAlpha = a0;
      ctx.fillStyle = '#FFF4C0'; ctx.beginPath(); ctx.arc(lx, ly, 4 + Math.abs(a) * 2, 0, TAU); ctx.fill();
    }
  } },
  4:{ 1:(ctx, off, base, t, VW, b) => {           // cabin chimney smoke
    for (const x of liveLandmarks(b, 1, off, VW)){
      const hy = -22 + sn(x + off, 16, .006) + sn(x + off, 8, .017, 2) + sn(x + off, 4, .031);
      const cx = x + 16, cy = base + hy + 6 - 54;
      ctx.fillStyle = '#EEF2F8';
      for (let i = 0; i < 5; i++){
        const u = (t * .35 + i / 5) % 1, a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * (1 - u) * .8;
        ctx.beginPath(); ctx.arc(cx + u * 30 + Math.sin(u * 6 + t) * 4, cy - u * 70, 4 + u * 10, 0, TAU); ctx.fill();
        ctx.globalAlpha = a0;
      }
    }
  } },
  5:{ 0:(ctx, off, base, t, VW, b) => {           // volcano plume and glow
    for (const x of liveLandmarks(b, 0, off, VW)){
      const cy = base - 30 - 250, a0 = ctx.globalAlpha;
      ctx.fillStyle = '#FF7A3A'; ctx.globalAlpha = a0 * (.25 + .12 * Math.sin(t * 2.3));
      ctx.beginPath(); ctx.ellipse(x, cy, 80, 26, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 9; i++){
        const u = (t * .12 + i / 9) % 1;
        ctx.globalAlpha = a0 * (1 - u) * .85; ctx.fillStyle = u < .15 ? '#7A3A3A' : '#4E2E3C';
        ctx.beginPath(); ctx.arc(x + Math.sin(u * 5 + i) * 14 + u * 60, cy - 10 - u * 180, 16 + u * 46, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = a0;
    }
  }, 1:(ctx, off, base, t, VW) => {
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * (.08 + .05 * Math.sin(t * 1.7)); ctx.fillStyle = '#FF6A2A';
    ctx.fillRect(0, base - 10, VW, 40); ctx.globalAlpha = a0;
  } },
  6:{ 1:(ctx, off, base, t, VW) => {              // pulsing glow on the little mushrooms
    const size = 70, k0 = Math.floor(off / size), k1 = Math.floor((off + VW) / size) + 1, a0 = ctx.globalAlpha;
    for (let k = k0; k <= k1; k++){
      if (R(k, 203, 0) < .5) continue;
      const px = k * size + R(k, 203, 1) * 40, u = px;
      const gy = base - 20 + sn(u, 16, .006) + sn(u, 8, .017, 2) + 4;
      const g = .5 + .5 * Math.sin(t * 2 + k);
      ctx.globalAlpha = a0 * (.12 + .16 * g); ctx.fillStyle = ['#7FF0E0', '#FF8AE0', '#B4A6FF'][Math.floor(R(k, 203, 2) * 3)];
      ctx.beginPath(); ctx.arc(px - off, gy - 7, 13, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = a0;
  } },
  7:{ 0:(ctx, off, base, t, VW) => {              // the sky whale
    const size = 1400, k0 = Math.floor(off / size) - 1, k1 = Math.floor((off + VW) / size) + 1;
    for (let k = k0; k <= k1; k++){
      if (hash(k * 1.9 + 4) < .4) continue;
      const x = k * size - off + hash(k + 3) * 600 - t * 6 % 1400, y = base - 230 - hash(k + 2) * 40 + Math.sin(t * .5 + k) * 6;
      ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1);
      ctx.fillStyle = '#B2A6E0';
      ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-40, -22, 0, -20); ctx.quadraticCurveTo(36, -18, 50, -4); ctx.quadraticCurveTo(70, -2, 82, -14 + Math.sin(t * 1.2) * 4);
      ctx.quadraticCurveTo(78, 2, 84, 12 + Math.sin(t * 1.2) * 4); ctx.quadraticCurveTo(66, 4, 50, 6); ctx.quadraticCurveTo(20, 20, -20, 16); ctx.quadraticCurveTo(-46, 12, -46, 0); ctx.fill();
      ctx.fillStyle = '#D9D1F4'; ctx.beginPath(); ctx.moveTo(-40, 6); ctx.quadraticCurveTo(0, 22, 40, 8); ctx.quadraticCurveTo(0, 12, -40, 6); ctx.fill();
      ctx.fillStyle = '#9A8DD0'; ctx.beginPath(); ctx.ellipse(-4, 10, 14, 4, .5 + Math.sin(t * 1.5) * .2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4A3F7A'; ctx.beginPath(); ctx.arc(-30, -4, 2, 0, TAU); ctx.fill();
      ctx.restore();
    }
  } },
};
