// The weasel. A small skeleton (hip, chest, head, two-bone limbs, a bezier
// tail) is posed procedurally and skinned with smooth filled shapes: one
// shared outline pass behind everything, flat fills, then cel shading,
// face and accessories on top. Origin is between the feet, facing right.

import { TAU } from '../config.js';

const OUT = 2.4;
const V = (x, y) => [x, y];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];

function bez(p0, p1, p2, u){ const a = 1 - u; return [a * a * p0[0] + 2 * a * u * p1[0] + u * u * p2[0], a * a * p0[1] + 2 * a * u * p1[1] + u * u * p2[1]]; }
function ik(a, foot, len, dir){
  const dx = foot[0] - a[0], dy = foot[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const k = Math.sqrt(Math.max(0, len * len - (L / 2) * (L / 2)));
  return [a, [(a[0] + foot[0]) / 2 + (dy / L) * k * dir, (a[1] + foot[1]) / 2 - (dx / L) * k * dir], foot];
}

function posed(kind, ph, t){
  let hip, chest, feet, hands, bob = 0, tilt = 0;
  if (kind === 'run'){
    bob = -Math.abs(Math.cos(ph)) * 2.2;
    hip = V(-2, -17.5); chest = V(6.5, -34.5);
    feet = [ph, ph + Math.PI].map(a => V(-1 + Math.sin(a) * 12, -Math.max(0, Math.cos(a)) * 8));
    hands = [ph + Math.PI, ph].map(a => V(10.5 - Math.sin(a) * 7, -23 - Math.max(0, -Math.cos(a)) * 3));
    tilt = Math.sin(ph * 2) * .02;
  } else if (kind === 'rise'){
    hip = V(-2, -19); chest = V(5, -36);
    feet = [V(8, -11), V(-9, -5)]; hands = [V(19, -37), V(-5, -46)]; tilt = -.05;
  } else if (kind === 'fall'){
    hip = V(-2, -18); chest = V(6, -34.5);
    feet = [V(6, -1), V(-6, -3)]; hands = [V(18, -30), V(-9, -32)]; tilt = .04;
  } else if (kind === 'hurt'){
    hip = V(-2, -19); chest = V(3, -35);
    feet = [V(11, -8), V(-10, -6)]; hands = [V(19, -40), V(-11, -44)];
  } else {
    const br = Math.sin(t * 2.6) * .6;
    hip = V(-1, -17.5); chest = V(3.5, -35 + br);
    feet = [V(5, 0), V(-5, 0)]; hands = [V(9, -23 + br), V(1, -22 + br)];
  }
  const sh = add(chest, V(.5, 3));
  const head = add(chest, V(5.5, -10.5));
  return { hip, chest, head, bob, tilt, legs:feet.map(f => ik(hip, f, 10.6, 1)), arms:hands.map(h => ik(sh, h, 7, -1)) };
}

function tailShape(t, amp, hip, lift){
  const w1 = Math.sin(t * 9) * 3 * amp, w2 = Math.sin(t * 9 + 1.2) * 5 * amp;
  const p0 = add(hip, V(-3, 1)), p1 = V(-26, -11 + w1 - lift * .4), p2 = V(-33, -35 + w2 - lift);
  const L = [], R = [], N = 16;
  for (let i = 0; i <= N; i++){
    const u = i / N, pt = bez(p0, p1, p2, u), q = bez(p0, p1, p2, Math.min(1, u + .01)), pr = bez(p0, p1, p2, Math.max(0, u - .01));
    let dx = q[0] - pr[0], dy = q[1] - pr[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const th = 1.8 + 4.4 * Math.sin(Math.PI * Math.min(1, .12 + u * .86)) * (u > .86 ? 1 - (u - .86) * 2.4 : 1);
    L.push([pt[0] - dy * th, pt[1] + dx * th]); R.push([pt[0] + dy * th, pt[1] - dx * th]);
  }
  return { L, R };
}
function tailPath(ctx, L, R, from = 0){
  ctx.beginPath(); ctx.moveTo(L[from][0], L[from][1]);
  for (let i = from + 1; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = R.length - 1; i >= from; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath();
}

// smooth bean from hip to chest
function torsoPath(ctx, hip, chest, rh, rc){
  const dx = chest[0] - hip[0], dy = chest[1] - hip[1], l = Math.hypot(dx, dy) || 1;
  const d = [dx / l, dy / l], n = [-d[1], d[0]];              // n points to the belly
  const mid = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2], rw = (rh + rc) / 2;
  const an = Math.atan2(n[1], n[0]);
  ctx.beginPath();
  ctx.moveTo(hip[0] - n[0] * rh, hip[1] - n[1] * rh);
  ctx.quadraticCurveTo(mid[0] - n[0] * rw * .86, mid[1] - n[1] * rw * .86, chest[0] - n[0] * rc, chest[1] - n[1] * rc);
  ctx.arc(chest[0], chest[1], rc, an + Math.PI, an + TAU);
  ctx.quadraticCurveTo(mid[0] + n[0] * rw * 1.12, mid[1] + n[1] * rw * 1.12, hip[0] + n[0] * rh, hip[1] + n[1] * rh);
  ctx.arc(hip[0], hip[1], rh, an, an + Math.PI);
  ctx.closePath();
  return { d, n, mid };
}
function headPath(ctx, h){
  ctx.beginPath();
  ctx.arc(h[0], h[1], 10.2, 0, TAU);
  ctx.moveTo(h[0] + 19, h[1] + 2.5);
  ctx.ellipse(h[0] + 9.5, h[1] + 2.6, 9.6, 6.6, .07, 0, TAU);
}

export function drawWeasel(ctx, o){
  const S = o.skin, p = posed(o.pose, o.phase, o.t), Ln = S.line;
  ctx.save(); ctx.translate(o.x, o.y);
  if (o.scale) ctx.scale(o.scale, o.scale);
  if (o.ang){ ctx.translate(0, -27); ctx.rotate(o.ang); ctx.translate(0, 27); }
  ctx.scale((1 - o.sq * .5), (1 + o.sq));
  ctx.translate(0, p.bob);
  if (p.tilt){ ctx.translate(0, -20); ctx.rotate(p.tilt); ctx.translate(0, 20); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const limbCol = S.limbs || S.fur, limbBack = S.limbs ? S.furD : S.furD;
  const limb = (pts, w, col, pass) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.lineWidth = w + (pass ? OUT * 2 : 0); ctx.strokeStyle = pass ? Ln : col; ctx.stroke();
  };
  const blob = (pass, col) => { if (pass){ ctx.lineWidth = OUT * 2; ctx.strokeStyle = Ln; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); } };
  const foot = (f, col, pass) => { ctx.beginPath(); ctx.ellipse(f[0] + 2.2, f[1] - 1.6, 5, 2.9, 0, 0, TAU); blob(pass, col); };
  const paw = (h, col, pass) => { ctx.beginPath(); ctx.arc(h[0], h[1], 2.9, 0, TAU); blob(pass, col); };

  // back limbs
  for (const pass of [true, false]){
    limb(p.arms[1], 4.4, limbBack, pass); paw(p.arms[1][2], limbBack, pass);
    limb(p.legs[1], 6.2, limbBack, pass); foot(p.legs[1][2], limbBack, pass);
  }

  const amp = o.amp, tail = tailShape(o.t, amp, p.hip, o.pose === 'rise' ? 8 : o.pose === 'fall' ? -6 : 0);
  const h = p.head;

  // trailing accessory parts sit behind the body
  if (S.acc === 'goggles') scarfTail(ctx, S, p, o, Ln);
  if (S.acc === 'bandana') bandanaTails(ctx, S, p, o, Ln);

  // body group: outline pass, then fills
  const earBack = add(h, V(1.5, -10.5)), earFront = add(h, V(-4.5, -8.5));
  for (const pass of [true, false]){
    tailPath(ctx, tail.L, tail.R); blob(pass, S.limbs ? S.furD : S.fur);
    ctx.beginPath(); ctx.arc(earBack[0], earBack[1], 3.6, 0, TAU); blob(pass, S.furD);
    torsoPath(ctx, p.hip, p.chest, 8.6, 8.2); blob(pass, S.fur);
    limb(p.legs[0], 6.2, limbCol, pass); foot(p.legs[0][2], limbCol, pass);
    ctx.beginPath(); ctx.arc(earFront[0], earFront[1], 4.6, 0, TAU); blob(pass, S.fur);
    headPath(ctx, h); blob(pass, S.fur);
  }
  // tail tip
  ctx.save(); tailPath(ctx, tail.L, tail.R); ctx.clip(); tailPath(ctx, tail.L, tail.R, 11); ctx.fillStyle = S.tip; ctx.fill(); ctx.restore();

  // torso shading and belly
  ctx.save();
  const T = torsoPath(ctx, p.hip, p.chest, 8.6, 8.2); ctx.clip();
  const n = T.n, mid = T.mid;
  ctx.strokeStyle = S.shade; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(p.hip[0] - n[0] * 9, p.hip[1] - n[1] * 9); ctx.quadraticCurveTo(mid[0] - n[0] * 7.6, mid[1] - n[1] * 7.6, p.chest[0] - n[0] * 8.6, p.chest[1] - n[1] * 8.6); ctx.stroke();
  if (!S.chinOnly){
    ctx.strokeStyle = S.belly; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(p.chest[0] + n[0] * 8.4 - T.d[0] * 6, p.chest[1] + n[1] * 8.4 - T.d[1] * 6);
    ctx.quadraticCurveTo(mid[0] + n[0] * 9.8, mid[1] + n[1] * 9.8, p.hip[0] + n[0] * 8.8 + T.d[0] * 2, p.hip[1] + n[1] * 8.8 + T.d[1] * 2); ctx.stroke();
  }
  ctx.restore();

  // head details
  ctx.save(); headPath(ctx, h); ctx.clip();
  ctx.fillStyle = S.shade; ctx.beginPath(); ctx.arc(h[0] - 8, h[1] + 5, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = S.belly; ctx.beginPath(); ctx.ellipse(h[0] + 10, h[1] + 7.2, 11, 4.6, .05, 0, TAU); ctx.fill();
  if (S.mask){
    ctx.fillStyle = S.mask; ctx.beginPath(); ctx.ellipse(h[0] + 3.5, h[1] - 2.2, 8.6, 4.6, -.12, 0, TAU); ctx.fill();
    ctx.fillStyle = S.belly; ctx.beginPath(); ctx.ellipse(h[0] + 13, h[1] + 3, 8, 4.8, .1, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(h[0] - 2, h[1] - 7.5, 6, 2.6, -.4, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = S.inner; ctx.beginPath(); ctx.arc(earFront[0] + .3, earFront[1] + .3, 2.5, 0, TAU); ctx.fill();

  face(ctx, S, o, h, Ln);
  accessoriesFront(ctx, S, p, o, h, Ln);

  // front arm
  for (const pass of [true, false]){ limb(p.arms[0], 4.4, limbCol, pass); paw(p.arms[0][2], limbCol, pass); }
  ctx.restore();
}

function face(ctx, S, o, h, Ln){
  const hurt = o.pose === 'hurt', ex = h[0] + 4.2, ey = h[1] - 2.6;
  const blink = !hurt && o.blink;
  // cheek
  ctx.fillStyle = 'rgba(255,120,140,.28)'; ctx.beginPath(); ctx.ellipse(h[0] + 6.5, h[1] + 4, 3.2, 1.8, 0, 0, TAU); ctx.fill();
  if (hurt){
    ctx.strokeStyle = Ln; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(ex - 3, ey - 3); ctx.lineTo(ex + 2.5, ey); ctx.lineTo(ex - 3, ey + 3); ctx.stroke();
  } else if (blink){
    ctx.strokeStyle = Ln; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(ex - 3.4, ey + .6); ctx.quadraticCurveTo(ex, ey + 2.4, ex + 3.4, ey + .6); ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.7, 4.5, 0, 0, TAU); ctx.fill();
    const lx = o.look ? o.look[0] : 1.2, ly = o.look ? o.look[1] : .5;
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 3.7, 4.5, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = '#1B120C'; ctx.beginPath(); ctx.arc(ex + lx, ey + ly, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex + lx + .9, ey + ly - 1.1, 1, 0, TAU); ctx.fill();
    if (S.brow === 'posh'){ ctx.fillStyle = S.fur; ctx.fillRect(ex - 5, ey - 6, 10, 4.2); }
    ctx.restore();
    ctx.strokeStyle = Ln; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(ex, ey, 3.7, 4.5, 0, 0, TAU); ctx.stroke();
    if (S.brow === 'posh'){ ctx.beginPath(); ctx.moveTo(ex - 3.8, ey - 1.6); ctx.lineTo(ex + 3.8, ey - 1.9); ctx.stroke(); }
  }
  if (S.lashes && !hurt){ ctx.strokeStyle = Ln; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(ex + 3, ey - 2.2); ctx.lineTo(ex + 6, ey - 4); ctx.moveTo(ex + 3.6, ey - .6); ctx.lineTo(ex + 6.6, ey - 1.6); ctx.stroke(); }
  // brow
  ctx.strokeStyle = Ln; ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (S.brow === 'cocky'){ ctx.moveTo(ex - 3.6, ey - 6.2); ctx.quadraticCurveTo(ex, ey - 8.4, ex + 4, ey - 8.8); }
  else if (S.brow === 'posh'){ ctx.moveTo(ex - 3, ey - 7.2); ctx.quadraticCurveTo(ex + 1, ey - 8.4, ex + 4, ey - 7); }
  else if (S.brow === 'worried'){ ctx.moveTo(ex - 3.6, ey - 8.6); ctx.quadraticCurveTo(ex, ey - 7, ex + 3.8, ey - 6); }
  else { ctx.moveTo(ex - 3.6, ey - 7); ctx.quadraticCurveTo(ex, ey - 10, ex + 4, ey - 7.4); }
  ctx.stroke();
  // nose
  const nx = h[0] + 18.6, ny = h[1] + .8;
  ctx.fillStyle = S.nose; ctx.beginPath(); ctx.ellipse(nx, ny, 3.1, 2.5, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = Ln; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(nx - .8, ny - .9, .8, 0, TAU); ctx.fill();
  // mouth
  const open = hurt ? .9 : o.pose === 'rise' ? .55 : 0;
  ctx.strokeStyle = Ln; ctx.lineWidth = 1.5;
  if (open > .08){
    ctx.fillStyle = '#7A2420'; ctx.beginPath(); ctx.ellipse(h[0] + 13, h[1] + 5.8, 3.1, 1 + 2.4 * open, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E8737A'; ctx.beginPath(); ctx.ellipse(h[0] + 13, h[1] + 6.6 + 1.2 * open, 2, .9 * open, 0, 0, TAU); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(h[0] + 9, h[1] + 4.6); ctx.quadraticCurveTo(h[0] + 13, h[1] + 7.6, h[0] + 16.6, h[1] + 4.2); ctx.stroke();
    if (S.brow === 'cocky'){ ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(h[0] + 13.6, h[1] + 6); ctx.lineTo(h[0] + 15.2, h[1] + 5.3); ctx.lineTo(h[0] + 14.6, h[1] + 7.2); ctx.fill(); }
  }
  // whiskers
  ctx.strokeStyle = 'rgba(30,20,12,.55)'; ctx.lineWidth = .9;
  ctx.beginPath(); ctx.moveTo(h[0] + 16, h[1] + 3); ctx.lineTo(h[0] + 27, h[1] + .5); ctx.moveTo(h[0] + 16, h[1] + 4); ctx.lineTo(h[0] + 27, h[1] + 5.5); ctx.stroke();
}

function bandanaTails(ctx, S, p, o, Ln){
  const k = add(p.chest, V(-6.5, -3)), f = Math.sin(o.t * 16) * 3 * o.amp, f2 = Math.sin(o.t * 16 + 1.4) * 3 * o.amp;
  for (const [dx, dy, ff] of [[-15, -5, f], [-13, 4, f2]]){
    ctx.beginPath(); ctx.moveTo(k[0], k[1]);
    ctx.quadraticCurveTo(k[0] - 8, k[1] + dy * .5 + ff, k[0] + dx, k[1] + dy + ff * 1.5);
    ctx.lineTo(k[0] + dx + 3, k[1] + dy + 5 + ff); ctx.quadraticCurveTo(k[0] - 6, k[1] + dy * .3 + 3, k[0], k[1]); ctx.closePath();
    ctx.fillStyle = S.accCol; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = Ln; ctx.stroke();
  }
}
function scarfTail(ctx, S, p, o, Ln){
  const k = add(p.chest, V(-5, -4)), w = Math.max(.35, o.amp), top = [], bot = [];
  for (let i = 0; i <= 8; i++){
    const u = i / 8, x = k[0] - u * 28, y = k[1] + u * 4 + Math.sin(o.t * 15 - u * 6) * 3.6 * w * u, hw = 2.6 - u * .6;
    top.push([x, y - hw]); bot.push([x, y + hw]);
  }
  ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
  for (const q of top) ctx.lineTo(q[0], q[1]);
  ctx.lineTo(bot[8][0] - 3, bot[8][1] + 1.5);
  for (let i = 8; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  ctx.fillStyle = S.accCol; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = Ln; ctx.stroke();
  ctx.strokeStyle = S.accDark; ctx.lineWidth = 1.1; ctx.beginPath();
  for (const i of [6, 7]){ ctx.moveTo(top[i][0], top[i][1]); ctx.lineTo(bot[i][0], bot[i][1]); }
  ctx.stroke();
}

function accessoriesFront(ctx, S, p, o, h, Ln){
  const neckA = add(p.chest, V(-7, -2.5)), neckB = add(p.chest, V(6.5, -1));
  if (S.acc === 'bandana'){
    ctx.beginPath(); ctx.moveTo(neckA[0], neckA[1]); ctx.lineTo(neckB[0], neckB[1]);
    ctx.lineWidth = 8.6; ctx.strokeStyle = Ln; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = S.accCol; ctx.stroke();
    const c = add(p.chest, V(2, 0));
    ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + 9, c[1] - 1.5); ctx.lineTo(c[0] + 6.5, c[1] + 9); ctx.closePath();
    ctx.fillStyle = S.accCol; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = Ln; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(c[0] + 5, c[1] + 2.2, .9, 0, TAU); ctx.arc(c[0] + 7, c[1] + 4.4, .7, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(neckA[0], neckA[1], 2.8, 0, TAU); ctx.fillStyle = S.accCol; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = Ln; ctx.stroke();
  } else if (S.acc === 'crown'){
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = 'rgba(60,40,40,.55)'; ctx.lineWidth = .8;
    for (let i = 0; i <= 6; i++){ const u = i / 6, x = neckA[0] + (neckB[0] - neckA[0]) * u, y = neckA[1] + (neckB[1] - neckA[1]) * u + Math.sin(u * Math.PI) * 3.2; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.save(); ctx.translate(h[0] - 1.5, h[1] - 10.5); ctx.rotate(-.3);
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6.5, -7); ctx.lineTo(-3, -3.5); ctx.lineTo(0, -8.5); ctx.lineTo(3, -3.5); ctx.lineTo(6.5, -7); ctx.lineTo(6, 0); ctx.closePath();
    ctx.fillStyle = S.accCol; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = Ln; ctx.stroke();
    ctx.fillStyle = '#E8455A'; ctx.beginPath(); ctx.arc(0, -2.4, 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFF3B0'; ctx.fillRect(-5, -1.6, 2, 1);
    ctx.restore();
  } else if (S.acc === 'glasses'){
    const c = add(p.chest, V(4, -1.5));
    ctx.fillStyle = S.accCol; ctx.strokeStyle = Ln; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] - 4, c[1] - 3.5); ctx.lineTo(c[0] - 4, c[1] + 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + 4, c[1] - 3.5); ctx.lineTo(c[0] + 4, c[1] + 3.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(c[0], c[1], 1.5, 0, TAU); ctx.fillStyle = S.accDark; ctx.fill();
    const ex = h[0] + 4.4, ey = h[1] - 2.4;
    ctx.strokeStyle = '#2C2C34'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(ex, ey, 5.4, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(200,230,255,.25)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(ex - 5.3, ey - .6); ctx.lineTo(h[0] - 6, h[1] - 4.5); ctx.moveTo(ex + 5.2, ey + .4); ctx.lineTo(ex + 8, ey + 1.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ex, ey, 3.8, -2.4, -1.6); ctx.stroke();
  } else if (S.acc === 'goggles'){
    ctx.beginPath(); ctx.moveTo(neckA[0], neckA[1]); ctx.lineTo(neckB[0], neckB[1]);
    ctx.lineWidth = 8.6; ctx.strokeStyle = Ln; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = S.accCol; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(h[0], h[1], 10.2, 0, TAU); ctx.clip();
    ctx.strokeStyle = '#3A2A20'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(h[0] - 12, h[1] - 4); ctx.quadraticCurveTo(h[0] - 2, h[1] - 11, h[0] + 9, h[1] - 9); ctx.stroke();
    ctx.restore();
    const gx = h[0] + 3.5, gy = h[1] - 9.6;
    ctx.fillStyle = '#B9C3CC'; ctx.strokeStyle = Ln; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(gx, gy, 5, 4, -.25, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5FD3F5'; ctx.beginPath(); ctx.ellipse(gx + .4, gy, 3.2, 2.5, -.25, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(gx - .6, gy - .8, .9, 0, TAU); ctx.fill();
  }
}

// small portrait canvas for the picker
export function portrait(skin, size){
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * dpr);
  const c = cv.getContext('2d');
  c.scale(cv.width / 64, cv.height / 64);
  drawWeasel(c, { x:35, y:61, pose:'idle', phase:0, t:.4, sq:0, ang:0, amp:.3, skin, scale:.9 });
  return cv;
}
