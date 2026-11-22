// Particles, floating score text, ambient weather and the speech bubble.
// All cosmetic: these use Math.random and real frame time.

import { TAU, G } from '../config.js';
import { rand, clamp } from '../util.js';
import { BIOMES, biomeIdx } from '../biomes.js';

export const parts = [];
export const popups = [];

export function clearFx(){ parts.length = 0; popups.length = 0; }
export const add = p => { if (parts.length < 600) parts.push(p); };

export function dustBurst(x, y, n, power, col){
  for (let i = 0; i < n; i++) add({ k:'puff', x:x + rand(-8, 8), y, vx:rand(-90, 90) * power, vy:-rand(20, 70) * power, life:rand(.3, .5), max:.5, r:rand(3, 6), col });
}
export function sparkle(x, y, n, cols, speed = 1){
  for (let k = 0; k < n; k++){
    const a = rand(0, TAU), v = rand(60, 180) * speed;
    add({ k:'star', x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 40, life:rand(.3, .5), max:.5, r:rand(2.5, 4.5), col:cols[k % cols.length] });
  }
}
export function ring(x, y, r, R, col, life = .35){ add({ k:'ring', x, y, life, max:life, r, R, col }); }
export function confetti(x, y, n){
  const cols = ['#FF6FA8', '#FFC83D', '#7DE3FF', '#8CE07A', '#B48CFF', '#FFFFFF'];
  for (let i = 0; i < n; i++) add({ k:'chunk', x, y, vx:rand(-260, 260), vy:rand(-520, -120), life:rand(.9, 1.4), max:1.4, r:rand(2, 3.5), col:cols[i % cols.length], line:null, rot:rand(0, TAU), vr:rand(-12, 12) });
}
// screen: x, y are screen coordinates and the text stays put instead of scrolling with the world
export function popup(x, y, txt, big, life = .8, screen = false){ popups.push({ x, y, txt, life, max:life, big, screen }); }

// ---------- weather ----------
let ambT = 0;
export function ambient(dt, camX, camY, VW, VH, refY){
  ambT -= dt; if (ambT > 0) return; ambT = .12;
  const id = BIOMES[biomeIdx(camX + VW * .5)].id, x = camX + rand(0, VW + 200), y = camY + rand(-20, VH);
  const right = camX + VW + 20;
  switch (id){
    case 'meadow':
      add({ k:'petal', x:right, y:camY + rand(0, VH * .7), vx:-rand(40, 100), vy:rand(10, 30), life:8, max:8, r:rand(2.5, 4), col:Math.random() < .5 ? '#FFC1D9' : '#FFFFFF', rot:rand(0, TAU) });
      if (Math.random() < .05) add({ k:'butterfly', x:right, y:camY + rand(VH * .3, VH * .6), vx:-rand(20, 50), vy:0, life:12, max:12, r:1, col:['#FFB13D', '#8FD3FF', '#FF8FC8'][Math.floor(rand(0, 3))], rot:rand(0, TAU) });
      break;
    case 'maple':
      if (Math.random() < .8) add({ k:'leaf', x:camX + rand(VW * .2, VW + 120), y:camY - 14, vx:-rand(30, 80), vy:rand(30, 55), life:9, max:9, r:rand(3.5, 5.5), col:['#E8792F', '#D2452E', '#F2B933', '#C9602B'][Math.floor(rand(0, 4))], rot:rand(0, TAU) });
      break;
    case 'desert':
      if (Math.random() < .6) add({ k:'sand', x:right, y:camY + rand(VH * .3, VH), vx:-rand(300, 500), vy:rand(-10, 10), life:3, max:3, r:rand(10, 30), col:'#FFE7B0' });
      if (Math.random() < .025) add({ k:'tumble', x:right + 30, y:refY - 12, gy:refY - 12, vx:-rand(160, 240), vy:0, life:7, max:7, r:rand(9, 12), col:'#B98A4E', rot:0 });
      break;
    case 'coast':
      if (Math.random() < .06) add({ k:'gull', x:right + 20, y:camY + rand(VH * .1, VH * .4), vx:-rand(50, 90), vy:rand(-6, 6), life:14, max:14, r:rand(.9, 1.2), col:'#FFFFFF', rot:rand(0, TAU) });
      if (Math.random() < .5) add({ k:'mote', x, y, vx:-rand(5, 20), vy:-rand(2, 10), life:3, max:3, r:rand(1, 1.8), col:'#FFFFFF', rot:rand(0, TAU) });
      break;
    case 'frost':
      add({ k:'snow', x, y:camY - 10, vx:-rand(20, 60), vy:rand(40, 80), life:8, max:8, r:rand(1.5, 3.2), col:'#FFFFFF' });
      add({ k:'snow', x:camX + rand(0, VW + 200), y:camY - 10, vx:-rand(20, 60), vy:rand(40, 80), life:8, max:8, r:rand(1, 2), col:'#FFFFFF' });
      break;
    case 'cinder':
      add({ k:'ember', x:camX + rand(0, VW + 100), y:camY + VH + 10, vx:-rand(10, 40), vy:-rand(40, 90), life:6, max:6, r:rand(1.2, 2.4), col:Math.random() < .5 ? '#FF8A3D' : '#FFC24D', rot:rand(0, TAU) });
      if (Math.random() < .5) add({ k:'snow', x, y:camY - 10, vx:-rand(10, 30), vy:rand(20, 40), life:8, max:8, r:rand(1, 2), col:'#8A7A82' });
      break;
    case 'glowcap':
      add({ k:'fly', x, y, vx:rand(-20, 20), vy:rand(-15, 15), life:5, max:5, r:rand(1.5, 2.5), col:'#C9FF8A', rot:rand(0, TAU) });
      break;
    case 'skyward':
      add({ k:'mote', x, y, vx:-rand(10, 30), vy:-rand(5, 15), life:5, max:5, r:rand(1.2, 2.4), col:Math.random() < .5 ? '#FFF2B8' : '#FFFFFF', rot:rand(0, TAU) });
      if (Math.random() < .06) add({ k:'feather', x:right, y:camY - 10, vx:-rand(30, 60), vy:rand(15, 30), life:10, max:10, r:4, col:'#FFFFFF', rot:rand(0, TAU) });
      break;
  }
}

function star(ctx, x, y, r){
  ctx.beginPath();
  for (let i = 0; i < 8; i++){ const a = i / 8 * TAU - Math.PI / 2, rad = i % 2 ? r * .4 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill();
}
export function drawParts(ctx, dt, camX, camY, t){
  let j = 0;
  for (let i = 0; i < parts.length; i++){
    const p = parts[i];
    p.life -= dt; if (p.life <= 0) continue;
    parts[j++] = p;
    const u = 1 - p.life / p.max;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const x = p.x - camX, y = p.y - camY, fade = Math.min(1, u * 5, (1 - u) * 5);
    switch (p.k){
      case 'puff': p.vx *= .92; p.vy *= .92; ctx.globalAlpha = (1 - u) * .85; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r * (1 + u * 1.2), 0, TAU); ctx.fill(); break;
      case 'star': p.vy += 400 * dt; ctx.globalAlpha = 1 - u; ctx.fillStyle = p.col; star(ctx, x, y, p.r * (1 - u * .5)); break;
      case 'ring': ctx.globalAlpha = 1 - u; ctx.strokeStyle = p.col; ctx.lineWidth = 3 * (1 - u) + 1; ctx.beginPath(); ctx.arc(x, y, p.r + u * (p.R || 26), 0, TAU); ctx.stroke(); break;
      case 'chunk':
        p.vy += G * .6 * dt; p.rot += p.vr * dt; ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
        if (p.line){ ctx.strokeStyle = p.line; ctx.lineWidth = 2; ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2); }
        ctx.restore(); break;
      case 'drop': p.vy += G * .5 * dt; ctx.globalAlpha = 1 - u; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill(); break;
      case 'petal':
        p.vy = 20 + Math.sin(t * 2 + p.rot) * 25; p.rot += dt * 3; ctx.globalAlpha = fade * .9;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .55, 0, 0, TAU); ctx.fill(); ctx.restore(); break;
      case 'leaf':
        p.vx += Math.sin(t * 1.5 + p.rot) * 30 * dt; p.rot += dt * 2.4; ctx.globalAlpha = fade;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(t * 3 + p.rot));
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(-p.r, 0); ctx.quadraticCurveTo(0, -p.r * .8, p.r, 0); ctx.quadraticCurveTo(0, p.r * .8, -p.r, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(80,30,10,.4)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-p.r, 0); ctx.lineTo(p.r, 0); ctx.stroke(); ctx.restore(); break;
      case 'sand': ctx.globalAlpha = fade * .5; ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + p.r, y); ctx.stroke(); break;
      case 'tumble': {
        p.rot += p.vx / p.r * dt; const hop = Math.abs(Math.sin(t * 5 + p.max)) * 14;
        ctx.globalAlpha = fade * .9; ctx.save(); ctx.translate(x, y - hop); ctx.rotate(p.rot);
        ctx.strokeStyle = p.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU);
        for (let i = 0; i < 5; i++){ const a = i * 1.3; ctx.moveTo(Math.cos(a) * p.r, Math.sin(a) * p.r); ctx.lineTo(Math.cos(a + 2.4) * p.r * .7, Math.sin(a + 2.4) * p.r * .7); }
        ctx.stroke(); ctx.restore(); break; }
      case 'snow': p.vx += Math.sin(t * 2 + p.y * .05) * 10 * dt; ctx.globalAlpha = fade * .9; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill(); break;
      case 'ember': {
        p.vx += Math.sin(t * 3 + p.rot) * 25 * dt; const g = .6 + .4 * Math.sin(t * 9 + p.rot * 4);
        ctx.globalAlpha = fade * g; ctx.fillStyle = 'rgba(255,120,50,.3)'; ctx.beginPath(); ctx.arc(x, y, p.r * 3, 0, TAU); ctx.fill();
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill(); break; }
      case 'fly': {
        p.vx += Math.cos(t * 2 + p.rot) * 20 * dt; p.vy += Math.sin(t * 2.6 + p.rot) * 20 * dt;
        const g = .5 + .5 * Math.sin(t * 6 + p.rot * 5);
        ctx.globalAlpha = fade * (.3 + .7 * g); ctx.fillStyle = 'rgba(201,255,138,.25)'; ctx.beginPath(); ctx.arc(x, y, p.r * 4, 0, TAU); ctx.fill();
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill(); break; }
      case 'mote': {
        const g = .5 + .5 * Math.sin(t * 4 + p.rot * 3);
        ctx.globalAlpha = fade * (.3 + .6 * g); ctx.fillStyle = p.col;
        ctx.fillRect(x - p.r, y - .4, p.r * 2, .8); ctx.fillRect(x - .4, y - p.r, .8, p.r * 2); break; }
      case 'feather':
        p.vx += Math.sin(t * 1.2 + p.rot) * 30 * dt; p.vy = 18 + Math.sin(t * 2 + p.rot) * 14;
        ctx.globalAlpha = fade * .9; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + p.rot) * .8);
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.4, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(150,140,200,.6)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.stroke(); ctx.restore(); break;
      case 'butterfly': {
        p.vy = Math.sin(t * 2 + p.rot) * 30; const f = Math.abs(Math.sin(t * 14 + p.rot));
        ctx.globalAlpha = fade; ctx.save(); ctx.translate(x, y); ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.ellipse(-3, -2, 4 * f + .6, 3.4, -.4, 0, TAU); ctx.ellipse(3, -2, 4 * f + .6, 3.4, .4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3A2A1A'; ctx.fillRect(-.6, -4, 1.2, 6); ctx.restore(); break; }
      case 'gull': {
        const f = Math.sin(t * 6 + p.rot) * 4;
        ctx.globalAlpha = fade; ctx.strokeStyle = '#4A5A6A'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 9, y - f); ctx.quadraticCurveTo(x - 4, y - 4, x, y); ctx.quadraticCurveTo(x + 4, y - 4, x + 9, y - f); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.stroke(); break; }
    }
  }
  parts.length = j;
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, dt, camX, camY){
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = "20px 'Lilita One', system-ui, sans-serif";
  let j = 0;
  for (let i = 0; i < popups.length; i++){
    const p = popups[i];
    p.life -= dt; if (p.life <= 0) continue;
    popups[j++] = p;
    const u = 1 - p.life / p.max;
    const s = (p.big ? 1.4 : 1) * (u < .15 ? u / .15 * 1.25 : 1.25 - .25 * Math.min(1, (u - .15) * 4));
    ctx.save(); ctx.translate(p.screen ? p.x : p.x - camX, Math.max(18 * s, (p.screen ? p.y : p.y - camY) - u * 30)); ctx.scale(s, s);
    ctx.globalAlpha = Math.min(1, p.life / p.max * 3);
    ctx.lineWidth = 5; ctx.strokeStyle = '#1A110B'; ctx.strokeText(p.txt, 0, 0);
    ctx.fillStyle = p.big ? '#FFC83D' : '#FFFFFF'; ctx.fillText(p.txt, 0, 0);
    ctx.restore();
  }
  popups.length = j;
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}

// ---------- speech bubble ----------
const FONT = "14px 'Lilita One', system-ui, sans-serif", LH = 16, MAXW = 150;
const wrapCache = new Map();
function wrapText(ctx, text){
  let w = wrapCache.get(text); if (w) return w;
  ctx.font = FONT;
  const words = text.split(' '), lines = []; let cur = '';
  for (const word of words){
    const tryLine = cur ? cur + ' ' + word : word;
    if (ctx.measureText(tryLine).width > MAXW && cur){ lines.push(cur); cur = word; } else cur = tryLine;
  }
  if (cur) lines.push(cur);
  w = { lines, width:Math.max(...lines.map(l => ctx.measureText(l).width)) };
  wrapCache.set(text, w); return w;
}
// sp: { text, age, dur, y }; hx, hy: the top of the weasel's head on screen;
// k scales the bubble up where the view is shrunk (tall phones)
export function drawSpeech(ctx, sp, hx, hy, VW, dt, k = 1){
  const { lines, width } = wrapText(ctx, sp.text);
  const bw = width + 18, bh = lines.length * LH + 10;
  const tx = hy - (16 + bh) * k;
  sp.y = sp.y === undefined ? tx : sp.y + (tx - sp.y) * Math.min(1, dt * 10);
  // work in the bubble's own (unscaled) space around the anchor (hx, hy)
  const top = Math.max(6, sp.y), by = hy + (top - hy) / k;
  const bx = clamp(hx - bw * .62, hx - (hx - 6) / k, hx + (VW - 6 - hx) / k - bw);
  const inA = Math.min(1, sp.age / .16), outA = Math.min(1, (sp.dur - sp.age) / .25);
  const s = inA < 1 ? .6 + .4 * inA + Math.sin(inA * Math.PI) * .12 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, outA);
  ctx.translate(hx, hy); ctx.scale(k, k); ctx.translate(-hx, -hy);
  ctx.translate(hx, by + bh); ctx.scale(s, s); ctx.translate(-hx, -(by + bh));
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#1A110B'; ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 9); else ctx.rect(bx, by, bw, bh);
  const tipX = clamp(hx + 2, bx + 12, bx + bw - 8);
  ctx.moveTo(tipX - 8, by + bh - 1); ctx.lineTo(tipX + 3, by + bh + 9); ctx.lineTo(tipX + 2, by + bh - 1);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFDF7'; ctx.fillRect(tipX - 7, by + bh - 3, 9, 4);
  ctx.font = FONT; ctx.fillStyle = '#1A110B'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + 5 + LH / 2 + i * LH + 1));
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.restore();
}

// a bouncing "Jump!" over the weasel when it is stuck against a wall
export function drawStuckHint(ctx, x, y, t){
  const b = Math.abs(Math.sin(t * 7)) * 5;
  ctx.save(); ctx.translate(x, y - b);
  ctx.font = "18px 'Lilita One', system-ui, sans-serif"; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.lineWidth = 5; ctx.strokeStyle = '#1A110B'; ctx.strokeText('Jump!', 0, -16);
  ctx.fillStyle = '#FFC83D'; ctx.fillText('Jump!', 0, -16);
  const arrow = () => { ctx.beginPath(); ctx.moveTo(-7, 6); ctx.lineTo(0, -2); ctx.lineTo(7, 6); ctx.moveTo(0, -1); ctx.lineTo(0, 14); };
  arrow(); ctx.lineWidth = 7; ctx.strokeStyle = '#1A110B'; ctx.stroke();
  arrow(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#FFC83D'; ctx.stroke();
  ctx.restore(); ctx.textAlign = 'left';
}
