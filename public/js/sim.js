// The run: player physics, collisions, pickups and critters, advanced in
// fixed steps. Nothing here touches the DOM, audio or canvas; anything the
// presentation should react to is pushed onto W.ev as an event, so the same
// code runs in the browser and in the Node fairness bot.

import { G, JV, DJV, SPRING, SAVE_V, PW, PH, STEP_UP, COYOTE, LAND_GRACE, START_X, SAVE_DEPTH, DEATH_DEPTH, speedAt } from './config.js';
import { clamp } from './util.js';
import { biomeIdx } from './biomes.js';
import { createWorld, extend } from './world.js';

export const POWERS = {
  magnet:{ name:'Magnet', col:'#E8453C', dur:9 },
  frenzy:{ name:'Coin frenzy', col:'#FFC83D', dur:8 },
  shield:{ name:'Bubble', col:'#7DD3FF', dur:0 },
};

export function createRun(seed, opts = {}){
  const W = createWorld(seed);
  Object.assign(W, {
    P:{ x:START_X, y:280 - PH, vy:0, ground:true, coy:0, buf:0, canDouble:true, sq:0, spin:0, phase:0 },
    time:0, speed:speedAt(0), dist:0, got:0, combo:0, lastCoinT:-9, refY:280, curBiome:0,
    blocked:false, blockedT:0, stomps:0, dead:false, saves:0,
    pw:{ magnet:0, frenzy:0, bubbles:0 },
    farthest:opts.farthest || 0, recordPassed:false,
    bare:!!opts.bare,          // physics only: no coins, critters or power-ups (fairness bot)
    ahead:opts.ahead || 1600,  // generate this far ahead of the weasel
    ev:[],
  });
  stream(W);
  return W;
}

const emit = (W, k, o) => { o = o || {}; o.k = k; W.ev.push(o); };

// generate ahead, forget what is far behind
export function stream(W){
  const P = W.P;
  extend(W, P.x + W.ahead);
  const back = P.x - 700;
  W.segs = W.segs.filter(s => s.x + s.w > back && !(s.falling && s.y > s.y0 + 900));
  W.springs = W.springs.filter(p => p.x > back);
  W.coins = W.coins.filter(c => c.x > back + 300);
  W.critters = W.critters.filter(c => c.x > back + 200 && c.y < W.refY + 900 && !(c.dead === 'squash' && c.t > .6));
  W.bubbles = W.bubbles.filter(b => b.x > back + 300);
}

function jump(W){
  const P = W.P;
  P.vy = -JV; P.ground = false; P.coy = 0; P.buf = 0; P.sq = .3; P.tapped = true;
  emit(W, 'jump', { x:P.x + PW / 2, y:P.y + PH });
}
function doubleJump(W){
  const P = W.P;
  P.vy = -DJV; P.canDouble = false; P.spin = 1; P.sq = .25; P.tapped = true;
  emit(W, 'double', { x:P.x + PW / 2, y:P.y + PH });
}

// seconds until the weasel lands on something solid on its current arc, or Infinity
export function timeToLand(W){
  const P = W.P;
  if (P.vy < -60) return Infinity;
  let t0 = Infinity;
  for (const s of W.segs){
    if (s.falling || (s.ct > 0 && s.ct < .15)) continue;
    const d = s.y - (P.y + PH); if (d < -1) continue;
    const t = (-P.vy + Math.sqrt(Math.max(0, P.vy * P.vy + 2 * G * Math.max(0, d)))) / G;
    const x = P.x + W.speed * t;
    if (x + PW > s.x + 2 && x < s.x + s.w - 2 && t < t0) t0 = t;
  }
  return t0;
}

export function press(W){
  const P = W.P;
  if (W.dead) return;
  if (P.ground || P.coy > 0) jump(W);
  else if (timeToLand(W) < LAND_GRACE) P.buf = LAND_GRACE + .04;   // nearly landed: keep the tap as a jump
  else if (P.canDouble) doubleJump(W);
  else P.buf = .14;
}

export function step(W, dt){
  const P = W.P;
  if (W.dead) return;
  W.time += dt;
  W.speed = speedAt(W.dist);
  P.buf -= dt; P.coy -= dt;
  if (P.buf > 0 && P.ground) jump(W);

  // horizontal, stopped by the wall of taller ground
  const segs = W.segs;
  let nx = P.x + W.speed * dt, hit = false;
  for (let i = 0; i < segs.length; i++){
    const s = segs[i];
    if (s.t !== 'g' || s.falling || s.x > nx + PW + 4 || s.x + s.w < P.x) continue;
    if (P.y + PH > s.y + 1 && P.x + PW <= s.x + .5 && nx + PW > s.x){
      // a lip this small is stepped over instead of stopping the weasel dead
      if (P.y + PH - s.y <= STEP_UP){ P.y = s.y - PH; if (P.vy > 0) P.vy = 0; }
      else { nx = s.x - PW; hit = true; }
    }
  }
  if (hit && !W.blocked){ P.sq = -.12; emit(W, 'bonk', { x:P.x + PW, y:P.y + PH / 2 }); }
  W.blocked = hit;
  // stuck against a wall for a while: scramble up it rather than stand there forever
  W.blockedT = hit ? W.blockedT + dt : 0;
  if (W.blockedT > 2.5 && P.ground){ W.blockedT = 0; jump(W); }
  W.dist += Math.max(0, nx - P.x); P.x = nx;

  // vertical
  const prevVy = P.vy;
  P.vy = Math.min(P.vy + G * dt, 1400);
  let ny = P.y + P.vy * dt;
  const was = P.ground; P.ground = false; let landed = null;
  for (let i = 0; i < segs.length; i++){
    const s = segs[i];
    if (s.falling || P.x + PW <= s.x + 2 || P.x >= s.x + s.w - 2) continue;
    if (P.vy >= 0 && P.y + PH <= s.y + 1 && ny + PH >= s.y){ ny = s.y - PH; P.vy = 0; P.ground = true; landed = s; }
  }
  P.y = ny;
  if (P.ground){
    W.refY = landed.y; P.canDouble = true; P.spin = 0;
    if (landed.t === 'l' && landed.cr && !landed.armed){ landed.armed = true; landed.ct = .42; }
    if (!was){
      const imp = clamp(prevVy / 1200, 0, 1);
      P.sq = -.12 - .3 * imp;
      emit(W, 'land', { x:P.x + PW / 2, y:P.y + PH, imp, edge:!!P.tapped && P.x + PW - landed.x < 13 && prevVy > 150 });
      P.tapped = false;
    }
  }
  if (was && !P.ground && P.vy >= 0) P.coy = COYOTE;

  // springs
  for (const sp of W.springs){
    if (P.ground && Math.abs(P.x + PW / 2 - (sp.x + sp.w / 2)) < sp.w / 2 + 4 && Math.abs(P.y + PH - sp.y) < 2){
      P.vy = -SPRING; P.ground = false; P.canDouble = true; P.sq = .4; sp.comp = 1;
      emit(W, 'spring', { x:sp.x + sp.w / 2, y:sp.y });
    }
    sp.comp = Math.max(0, sp.comp - dt * 4);
  }

  // running animation (cosmetic, but cheap enough to keep with the physics)
  if (P.ground) P.phase += W.speed * dt * .05;
  if (P.spin > 0) P.spin = Math.max(0, P.spin - dt / .42);
  P.sq += (0 - P.sq) * Math.min(1, dt * 10);

  // crumbling ledges
  for (let i = 0; i < segs.length; i++){
    const s = segs[i];
    if (s.ct > 0){
      s.ct -= dt;
      if (s.ct <= 0){ s.ct = 0; s.falling = true; emit(W, 'crumble', { s }); }
    }
    if (s.falling){ s.vy += G * .7 * dt; s.y += s.vy * dt; }
  }

  if (!W.bare) pickups(W, dt);

  // passing your farthest run
  if (!W.recordPassed && W.farthest > 600 && W.dist > W.farthest){ W.recordPassed = true; emit(W, 'record', { x:P.x, y:P.y }); }

  const bi = biomeIdx(P.x);
  if (bi !== W.curBiome){ W.curBiome = bi; emit(W, 'biome', { i:bi }); }

  // a bubble catches one fall
  if (W.pw.bubbles > 0 && P.vy > 0 && P.y > W.refY + SAVE_DEPTH){
    W.pw.bubbles--; W.saves++;
    P.vy = -SAVE_V; P.canDouble = true; P.spin = 1;
    emit(W, 'saved', { x:P.x + PW / 2, y:P.y + PH / 2, left:W.pw.bubbles });
  }

  if (P.y > W.refY + DEATH_DEPTH){ W.dead = true; emit(W, 'die', {}); }
}

function pickups(W, dt){
  const P = W.P, cx = P.x + PW / 2, cy = P.y + PH / 2, pw = W.pw;
  // coins, pulled in by the magnet
  for (let i = W.coins.length - 1; i >= 0; i--){
    const c = W.coins[i];
    if (pw.magnet > 0){
      const dx = cx - c.x, dy = cy - c.y, d = Math.hypot(dx, dy);
      if (d < 170 || c.pulled){ c.pulled = true; const v = (700 + W.speed) * dt / Math.max(1, d); c.x += dx * Math.min(1, v); c.y += dy * Math.min(1, v); }
    }
    if (Math.abs(c.x - cx) < PW / 2 + 11 && Math.abs(c.y - cy) < PH / 2 + 11){
      W.coins.splice(i, 1);
      W.combo = W.time - W.lastCoinT < .7 ? W.combo + 1 : 1; W.lastCoinT = W.time;
      const val = (c.gem ? 5 : 1) * (pw.frenzy > 0 ? 2 : 1);
      W.got += val;
      emit(W, 'coin', { x:c.x, y:c.y, gem:c.gem, val, combo:W.combo });
    }
  }
  if (pw.magnet > 0) pw.magnet = Math.max(0, pw.magnet - dt);
  if (pw.frenzy > 0) pw.frenzy = Math.max(0, pw.frenzy - dt);

  // power-up bubbles
  for (let i = W.bubbles.length - 1; i >= 0; i--){
    const b = W.bubbles[i], by = b.y + Math.sin(W.time * 2.5 + b.seed) * 6;
    if (Math.abs(b.x - cx) < PW / 2 + 20 && Math.abs(by - cy) < PH / 2 + 20){
      W.bubbles.splice(i, 1);
      if (b.kind === 'shield') pw.bubbles++; else pw[b.kind] = POWERS[b.kind].dur;
      emit(W, 'power', { kind:b.kind, x:b.x, y:by, count:pw.bubbles });
    }
  }

  // critters
  for (const c of W.critters){
    c.t += dt;
    if (c.dead === 'bowl'){ c.vy += G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 14; continue; }
    if (c.dead === 'squash') continue;
    c.x += c.vx * dt;
    if (c.x < c.seg.x + 14 || c.x > c.seg.x + c.seg.w - 14){ c.vx = -c.vx; c.x = clamp(c.x, c.seg.x + 14, c.seg.x + c.seg.w - 14); }
    c.hop += dt * 9;
    const top = c.y - 22, left = c.x - 15, right = c.x + 15;
    if (P.x + PW > left && P.x < right && P.y + PH > top && P.y < c.y){
      if (P.vy > 0 && P.y + PH - top < 20){
        c.dead = 'squash'; c.t = 0; W.stomps++;
        P.vy = -JV * .95; P.canDouble = true; P.sq = .35; P.ground = false;
        W.combo = W.time - W.lastCoinT < .9 ? W.combo + 1 : 1; W.lastCoinT = W.time;
        const val = 3 * (pw.frenzy > 0 ? 2 : 1); W.got += val;
        emit(W, 'stomp', { c, val });
      } else {
        c.dead = 'bowl'; c.vx = W.speed + 160; c.vy = -520; c.t = 0;
        emit(W, 'bowl', { c });
      }
    }
  }
}
