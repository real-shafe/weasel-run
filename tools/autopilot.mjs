// Dev-only autopilot, injected into the page by tools/shot.mjs. It plays the
// real game through window.__weasel using the same look-ahead search as the
// fairness bot: wait while waiting is safe, tap when it is not.
//   __auto.play(seconds) -> steps the game synchronously

import { step, press as simPress, timeToLand } from '/js/sim.js';
import { STEP, LAND_GRACE } from '/js/config.js';

const TICK = 2, H = 100;
function snap(W){
  const segs = [];
  for (const s of W.segs) if (s.cr || s.falling) segs.push([s, s.ct, s.armed, s.falling, s.vy, s.y]);
  return { P:{ ...W.P }, dist:W.dist, speed:W.speed, refY:W.refY, blocked:W.blocked, time:W.time, dead:W.dead, curBiome:W.curBiome,
    bubbles:W.pw.bubbles, saves:W.saves, rec:W.recordPassed, ev:W.ev.length, segs, springs:W.springs.map(p => p.comp) };
}
function restore(W, S){
  Object.assign(W.P, S.P);
  W.dist = S.dist; W.speed = S.speed; W.refY = S.refY; W.blocked = S.blocked; W.time = S.time; W.dead = S.dead; W.curBiome = S.curBiome;
  W.pw.bubbles = S.bubbles; W.saves = S.saves; W.recordPassed = S.rec; W.ev.length = S.ev;
  for (const [s, ct, armed, falling, vy, y] of S.segs){ s.ct = ct; s.armed = armed; s.falling = falling; s.vy = vy; s.y = y; }
  W.springs.forEach((p, i) => p.comp = S.springs[i]);
}
function adv(W, ticks){ for (let i = 0; i < ticks * TICK && !W.dead; i++) step(W, STEP); }
const matters = W => W.P.ground || W.P.coy > 0 || (W.P.canDouble && timeToLand(W) >= LAND_GRACE);
let budget = 0;
function survive(W, t, memo){
  if (W.dead || W.blocked || W.saves > memo.saves) return false;
  if (--budget < 0) return true;
  if (t <= 0 && W.P.ground) return true;
  if (t < -200) return true;
  const P = W.P, k = `${Math.round(P.x)},${Math.round(P.y)},${Math.round(P.vy / 8)},${+P.canDouble}${+P.ground}${+(P.coy > 0)}`;
  const f = memo.get(k); if (f !== undefined && f <= t) return false;
  const S = snap(W);
  adv(W, 1); if (survive(W, t - 1, memo)){ restore(W, S); return true; } restore(W, S);
  if (matters(W)){ simPress(W); adv(W, 1); if (survive(W, t - 1, memo)){ restore(W, S); return true; } restore(W, S); }
  memo.set(k, t); return false;
}
function canWait(W){
  const bare = W.bare; W.bare = true; budget = 40000;
  const S = snap(W), memo = new Map(); memo.saves = W.saves;
  adv(W, 1); const ok = survive(W, H, memo); restore(W, S);
  W.bare = bare; return ok;
}

window.__auto = {
  // tap now if waiting would be fatal (for driving the live loop in real time)
  decide(){ const api = window.__weasel; if (api.state === 'play' && !canWait(api.W)) api.press(); },
  // play for `seconds` of game time; stops early if `until(W)` returns true
  play(seconds, until){
    const api = window.__weasel, n = Math.round(seconds * 60);
    for (let i = 0; i < n && api.state === 'play'; i++){
      if (!canWait(api.W)) api.press();
      api.advance(1 / 60);
      if (until && until(api.W)) return true;
    }
    return false;
  },
};
