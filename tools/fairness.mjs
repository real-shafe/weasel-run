// Fairness bot: plays generated courses with the real simulation and measures,
// for every tap the course demands, how wide the window of tap times is that
// still lets the run continue (assuming good play afterwards). A window of a
// few frames means "only a machine could do this".
//
//   node tools/fairness.mjs [--seeds 8] [--to 2500] [--old]
//
// It also reports how early the platform you are jumping to comes on screen
// (worst case: the narrowest view, 560 units wide).

import { createRun, step, press, stream, timeToLand } from '../public/js/sim.js';
import { STEP, LAND_GRACE, UPM, VIEW_W } from '../public/js/config.js';
import { leadFor } from '../public/js/camera.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : Number(args[i + 1]); };
const SEEDS = opt('seeds', 8), TO_M = opt('to', 2500), FIRST = opt('first', 1);
const TICK = 2;          // steps per decision tick (1/60 s)
const H = 110;           // look-ahead horizon in ticks
const MS = 1000 * STEP * TICK;

function snap(W){
  const P = W.P;
  const segs = [];
  for (const s of W.segs) if (s.cr || s.falling) segs.push([s, s.ct, s.armed, s.falling, s.vy, s.y]);
  return { P:{ ...P }, dist:W.dist, speed:W.speed, refY:W.refY, blocked:W.blocked, time:W.time, dead:W.dead, curBiome:W.curBiome, segs };
}
function restore(W, S){
  Object.assign(W.P, S.P);
  W.dist = S.dist; W.speed = S.speed; W.refY = S.refY; W.blocked = S.blocked; W.time = S.time; W.dead = S.dead; W.curBiome = S.curBiome;
  for (const [s, ct, armed, falling, vy, y] of S.segs){ s.ct = ct; s.armed = armed; s.falling = falling; s.vy = vy; s.y = y; }
  W.ev.length = 0;
}
function advance(W, ticks){ for (let i = 0; i < ticks * TICK && !W.dead; i++) step(W, STEP); W.ev.length = 0; }
function pressMatters(W){
  const P = W.P;
  return P.ground || P.coy > 0 || (P.canDouble && timeToLand(W) >= LAND_GRACE);
}
function key(W){
  const P = W.P;
  let k = `${Math.round(P.x)},${Math.round(P.y)},${Math.round(P.vy / 8)},${+P.canDouble}${+P.ground}${+(P.coy > 0)}${+(P.buf > 0)}`;
  for (const s of W.segs) if (s.armed) k += '|' + Math.round(s.ct * 30) + (s.falling ? 'f' : '');
  return k;
}
// is there any way to stay alive for t more ticks (and be standing at the end)?
// Bumping into a wall is not fatal in the game, but it counts as a failure
// here so the windows describe clean play.
let budget = 0;
function survive(W, t, memo){
  if (W.dead || W.blocked) return false;
  if (--budget < 0) return true;
  if (t <= 0 && W.P.ground) return true;
  if (t < -200) return true;
  const k = key(W), f = memo.get(k);
  if (f !== undefined && f <= t) return false;
  const S = snap(W);
  advance(W, 1);
  if (survive(W, t - 1, memo)){ restore(W, S); return true; }
  restore(W, S);
  if (pressMatters(W)){
    press(W); advance(W, 1);
    if (survive(W, t - 1, memo)){ restore(W, S); return true; }
    restore(W, S);
  }
  memo.set(k, t);
  return false;
}
const canWait = W => { budget = 60000; const S = snap(W); advance(W, 1); const ok = survive(W, H, new Map()); restore(W, S); return ok; };
const pressOk = W => { budget = 60000; const S = snap(W); if (!pressMatters(W)){ restore(W, S); return false; } press(W); advance(W, 1); const ok = survive(W, H, new Map()); restore(W, S); return ok; };

function nextLanding(W){
  const S = snap(W); let seg = null;
  for (let i = 0; i < 400 && !W.dead; i++){
    const was = W.P.ground; step(W, STEP); W.ev.length = 0;
    if (W.P.ground && !was){ seg = W.segs.find(s => !s.falling && W.P.x + 24 > s.x + 2 && W.P.x < s.x + s.w - 2 && Math.abs(s.y - (W.P.y + 48)) < 1); break; }
  }
  restore(W, S); return seg;
}

function runSeed(seed){
  const W = createRun(seed, { bare:true, ahead:2800 });
  const hist = [], out = [];
  let fail = null;
  while (!W.dead && W.dist < TO_M * UPM){
    stream(W);
    if (canWait(W)){ hist.push(snap(W)); if (hist.length > 80) hist.shift(); advance(W, 1); continue; }
    const kind = W.P.ground || W.P.coy > 0 ? 'jump' : 'double';
    const now = snap(W);
    if (!pressOk(W)){
      fail = { m:W.dist / UPM, speed:W.speed, kind, x:W.P.x, seg:W.segs.find(s => s.x + s.w > W.P.x)?.kind };
      break;
    }
    // the widest run of tap times since the last tap that keep the run going
    const frames = [...hist, now], ok = frames.map(S => { restore(W, S); return pressOk(W); });
    let best = [0, -1];
    for (let i = 0; i < ok.length; i++){ if (!ok[i]) continue; let j = i; while (j + 1 < ok.length && ok[j + 1]) j++; if (j - i > best[1] - best[0]) best = [i, j]; i = j; }
    const ticks = best[1] - best[0] + 1, mid = Math.floor((best[0] + best[1]) / 2);
    restore(W, frames[best[0]]);
    const startX = W.P.x;
    restore(W, frames[best[1]]);
    const endX = W.P.x;
    restore(W, frames[mid]);
    hist.length = 0;
    press(W); W.ev.length = 0;
    const land = nextLanding(W);
    let preview = null, late = null;
    if (land && land.x > W.P.x + 30){
      const appear = land.x + leadFor(VIEW_W, W.speed) - VIEW_W;   // weasel x when that platform comes on screen
      preview = (startX - appear) / W.speed;
      late = (endX - appear) / W.speed;
    }
    out.push({ m:W.dist / UPM, speed:W.speed, kind, ms:ticks * MS, preview, late, to:land?.kind, from:W.segs.find(s => s.x <= W.P.x + 12 && s.x + s.w >= W.P.x + 12)?.kind });
    advance(W, 1);
  }
  return { seed, out, fail, reached:W.dist / UPM };
}

const pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN;
const all = [], fails = [];
const t0 = Date.now();
for (let s = FIRST; s < FIRST + SEEDS; s++){
  const r = runSeed(s);
  all.push(...r.out.map(o => ({ ...o, seed:s })));
  if (r.fail) fails.push({ seed:s, ...r.fail });
  console.log(`seed ${s}: reached ${r.reached.toFixed(0)} m, ${r.out.length} taps${r.fail ? `, IMPOSSIBLE at ${r.fail.m.toFixed(0)} m (${r.fail.kind}, speed ${r.fail.speed.toFixed(0)}, ${r.fail.seg})` : ''}`);
}
const bands = [[0, 400], [400, 800], [800, 1200], [1200, 1800], [1800, 99999]];
console.log('\nwindow (ms) of tap times that keep the run alive, by distance:');
for (const [a, b] of bands){
  const w = all.filter(o => o.m >= a && o.m < b).map(o => o.ms).sort((x, y) => x - y);
  const pv = all.filter(o => o.m >= a && o.m < b && o.preview !== null).map(o => o.late).sort((x, y) => x - y);
  if (!w.length) continue;
  console.log(`  ${String(a).padStart(4)}-${String(b === 99999 ? '' : b).padEnd(4)} m  n=${String(w.length).padStart(4)}  min ${w[0].toFixed(0).padStart(3)}  p5 ${pct(w, .05).toFixed(0).padStart(3)}  median ${pct(w, .5).toFixed(0).padStart(3)}   seen-before-last-tap min ${pv.length ? pv[0].toFixed(2) : '-'} s  p5 ${pv.length ? pct(pv, .05).toFixed(2) : '-'} s`);
}
const tight = all.slice().sort((a, b) => a.ms - b.ms).slice(0, 12);
console.log('\ntightest taps:');
for (const o of tight) console.log(`  seed ${o.seed} ${o.m.toFixed(0).padStart(5)} m  speed ${o.speed.toFixed(0)}  ${o.kind.padEnd(6)} ${o.from || '?'} -> ${o.to || '?'}  window ${o.ms.toFixed(0)} ms  seen ${o.late === null ? '-' : o.late.toFixed(2) + ' s'} before last tap`);
const blind = all.filter(o => o.late !== null && o.late < .45);
console.log(`\n${blind.length} taps where the landing spot shows up less than 0.45 s before the last moment to tap:`);
for (const o of blind.slice(0, 15)) console.log(`  seed ${o.seed} ${o.m.toFixed(0).padStart(5)} m  speed ${o.speed.toFixed(0)}  ${o.kind.padEnd(6)} ${o.from || '?'} -> ${o.to || '?'}  window ${o.ms.toFixed(0)} ms  seen ${o.late.toFixed(2)} s`);
if (fails.length) console.log(`\n${fails.length} impossible spots`);
console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)} s`);
