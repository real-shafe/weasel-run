// Entry point: input, the state machine (title / play / dead), the fixed-step
// loop with interpolated rendering, and turning simulation events into
// sound, particles, HUD updates and things for the weasel to say.

import { STEP, PW, PH, UPM, TAU, START_X, speedAt } from './config.js';
import { clamp, lerp, rand } from './util.js';
import { BIOMES, biomeIdx } from './biomes.js';
import { createRun, step, press, stream, POWERS } from './sim.js';
import { createCam, updateCam, leadFor } from './camera.js';
import { view, setupCanvas, watchFrames } from './render/view.js';
import { drawScenery, warmScenery } from './render/scenery.js';
import { drawSeg, drawDeco, drawSpring } from './render/terrain.js';
import { drawCritters } from './render/critters.js';
import { drawCoins, drawPowerBubbles, drawRecordFlag, drawPowerFx, drawFrenzyTint } from './render/props.js';
import { drawWeasel } from './render/weasel.js';
import * as fx from './render/fx.js';
import { SKINS, skinById } from './skins.js';
import { createTalker, say, updateTalker } from './blurbs.js';
import * as audio from './audio.js';
import * as hud from './hud.js';

const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch (e){} },
};
let best = { coins:0, dist:0 };
try { const b = JSON.parse(store.get('weasel-best', 'null')); if (b && typeof b.coins === 'number') best = { coins:b.coins, dist:b.dist || 0 }; } catch (e){}
let farthest = +store.get('weasel-far', 0) || 0;
let skin = skinById(store.get('weasel-skin', 'bandit'));
audio.audioState.musicOn = store.get('weasel-music', '1') !== '0';
audio.audioState.sfxOn = store.get('weasel-sfx', '1') !== '0';

const g = {
  state:'title', stateT:0, W:null, cam:null, prev:{ px:0, py:0, cx:0, cy:0 }, acc:0, t:0,
  talker:createTalker(skin.id), bubbleShow:0, flash:0, info:null, panelShown:false,
  blinkT:2, blink:0, speedMark:0, dead:{ vy:0, ang:0 }, lastStreamX:-1e9, recordT:-9,
};

setupCanvas(document.getElementById('game'));
hud.initHud(pickSkin);
hud.syncButtons(audio.audioState.musicOn, audio.audioState.sfxOn);

function newWorld(seed){
  g.W = createRun(seed ?? ((Math.random() * 1e9) | 0), { farthest, ahead:Math.max(1600, view.VW + 1100) });
  g.cam = createCam(g.W, view.VW, view.VH);
  syncPrev();
  fx.clearFx();
  g.lastStreamX = g.W.P.x;
}
function syncPrev(){ const P = g.W.P; g.prev.px = P.x; g.prev.py = P.y; g.prev.cx = g.cam.x; g.prev.cy = g.cam.y; }

function toTitle(){
  newWorld();
  g.state = 'title'; g.stateT = 0;
  hud.showTitle(skin.id, best, Math.floor(farthest / UPM));
  hud.updateHud(g.W, false);
}
function start(seed){
  newWorld(seed);
  g.state = 'play'; g.stateT = 0; g.panelShown = false; g.acc = 0; g.speedMark = 0; g.bubbleShow = 0; g.flash = 0;
  g.talker = createTalker(skin.id); g.talker.m = 0;
  hud.hidePanel();
  audio.playSong(0); audio.musicPlaying(true); audio.muffle(false);
  hud.showBanner(BIOMES[0].name);
  hud.updateHud(g.W, true);
}
function pickSkin(id){
  if (id === skin.id){ say(g.talker, 'hello'); return; }
  skin = skinById(id); store.set('weasel-skin', id);
  hud.markSkin(id);
  audio.initAudio(); audio.sfx('blip', SKINS.indexOf(skin));
  g.talker = createTalker(id); say(g.talker, 'hello');
}

function die(){
  const W = g.W, m = Math.floor(W.dist / UPM);
  g.state = 'dead'; g.stateT = 0; g.flash = .25;
  g.dead.vy = -900; g.dead.ang = 0;
  audio.sfx('die'); audio.muffle(true);
  const nb = W.got > best.coins || (W.got === best.coins && m > best.dist);
  if (nb){ best = { coins:W.got, dist:m }; store.set('weasel-best', JSON.stringify(best)); }
  const far = W.dist > farthest;
  if (far){ farthest = W.dist; store.set('weasel-far', String(Math.round(W.dist))); }
  g.info = { got:W.got, m, nb, far, stomps:W.stomps, saves:W.saves };
  g.talker.cur = null;
  // pop the weasel back up into view so you can see it go
  W.P.y = Math.min(W.P.y, g.cam.y + view.VH + 8 - PH); g.dead.vy = -760;
}

// ---------- input ----------
function onPress(){
  audio.initAudio();
  if (g.state === 'title'){ start(); return; }
  if (g.state === 'dead'){ if (g.stateT > .7 && g.panelShown) start(); return; }
  press(g.W);
}
const musicBtn = document.getElementById('musicBtn'), sfxBtn = document.getElementById('sfxBtn');
let lastKeyboard = false;
addEventListener('pointerdown', e => {
  lastKeyboard = false;
  if (e.target.closest && e.target.closest('.btn, .skin')) return;
  e.preventDefault(); onPress();
}, { passive:false });
addEventListener('keydown', e => {
  lastKeyboard = true;
  if (e.repeat) return;
  const onBtn = e.target.closest && e.target.closest('.btn'), inPicker = e.target.closest && e.target.closest('.skins');
  if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey){ musicBtn.click(); return; }
  if (g.state !== 'play' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || (inPicker && (e.code === 'ArrowUp' || e.code === 'ArrowDown')))){
    const i = SKINS.indexOf(skin), back = e.code === 'ArrowLeft' || e.code === 'ArrowUp';
    pickSkin(SKINS[(i + (back ? SKINS.length - 1 : 1)) % SKINS.length].id); e.preventDefault(); return;
  }
  // Space and Enter start from anywhere on the panels (a focused weasel tile included); the
  // Music and Sounds buttons keep Enter and Space for themselves
  if (((e.code === 'Space' || e.code === 'Enter') && !onBtn) || e.code === 'ArrowUp' || e.code === 'KeyW'){ e.preventDefault(); onPress(); }
});

musicBtn.addEventListener('click', e => {
  audio.initAudio(); audio.setMusic(!audio.audioState.musicOn); store.set('weasel-music', audio.audioState.musicOn ? '1' : '0');
  hud.syncButtons(audio.audioState.musicOn, audio.audioState.sfxOn);
  if (e.detail) musicBtn.blur();   // a mouse click: let Space go back to jumping. Keyboard users keep their focus.
});
sfxBtn.addEventListener('click', e => {
  audio.initAudio(); audio.setSfx(!audio.audioState.sfxOn); store.set('weasel-sfx', audio.audioState.sfxOn ? '1' : '0');
  hud.syncButtons(audio.audioState.musicOn, audio.audioState.sfxOn);
  if (e.detail) sfxBtn.blur();
});
addEventListener('resize', () => { if (g.state !== 'play' && g.W){ g.cam = createCam(g.W, view.VW, view.VH); syncPrev(); } });

// ---------- simulation events ----------
function handleEvents(){
  const W = g.W, T = g.talker, dust = () => BIOMES[W.curBiome].dust;
  // a message that stays next to the weasel rather than scrolling away with the world
  const near = (txt, life, dy = -6) => fx.popup(W.P.x + PW / 2 - g.cam.x + 74, clamp(W.P.y - g.cam.y + dy, 40, view.VH * .7), txt, true, life, true);
  for (const e of W.ev){
    switch (e.k){
      case 'jump': audio.sfx('jump'); fx.dustBurst(e.x, e.y, 6, .6, dust()); break;
      case 'double':
        audio.sfx('double'); fx.ring(e.x, e.y - 4, 6, 34, '#FFFFFF');
        for (let i = 0; i < 8; i++){ const a = i / 8 * TAU; fx.add({ k:'puff', x:e.x, y:e.y, vx:Math.cos(a) * 130, vy:Math.sin(a) * 60 + 40, life:.35, max:.35, r:5, col:'#FFFFFF' }); }
        break;
      case 'land':
        fx.dustBurst(e.x, e.y, 4 + Math.round(e.imp * 10), .5 + e.imp, dust());
        if (e.imp > .8) audio.sfx('land');
        if (e.edge){ near('Phew!', .9); say(T, 'phew'); }
        break;
      case 'bonk': audio.sfx('bonk'); fx.sparkle(e.x, e.y, 5, ['#FFFFFF', '#FFF1B8'], .6); say(T, 'bonk'); break;
      case 'spring':
        audio.sfx('spring'); fx.dustBurst(e.x, e.y, 10, 1, dust()); fx.ring(e.x, e.y - 10, 8, 40, '#FF8A80', .4);
        say(T, 'spring'); break;
      case 'crumble': {
        const s = e.s, B = BIOMES[s.b]; audio.sfx('crumble');
        for (let i = 0; i < 10; i++) fx.add({ k:'chunk', x:s.x + rand(0, s.w), y:s.y + rand(0, 18), vx:rand(-40, 40), vy:rand(-80, 20), life:1, max:1, r:rand(3, 6), col:B.body, line:B.line, rot:rand(0, TAU), vr:rand(-8, 8) });
        break; }
      case 'coin':
        if (e.gem){ audio.sfx('gem'); fx.sparkle(e.x, e.y, 16, ['#7DE3FF', '#FFFFFF']); }
        else { audio.sfx('coin', e.combo - 1); fx.sparkle(e.x, e.y, 8, ['#FFF1B8', '#FFC83D']); }
        fx.ring(e.x, e.y, 6, 22, '#FFE58A', .3);
        fx.popup(e.x, e.y - 12, '+' + e.val, e.gem || e.val > 1, .7);
        if (e.combo >= 5 && e.combo % 5 === 0 && g.t - g.recordT > 1.5) fx.popup(e.x, e.y - 40, e.combo + ' combo!', true, 1.1);
        if (e.combo >= 6 && e.combo % 6 === 0) say(T, 'combo');
        hud.popCoins();
        break;
      case 'power': {
        audio.sfx('power');
        const P0 = POWERS[e.kind];
        fx.ring(e.x, e.y, 16, 40, P0.col, .4); fx.sparkle(e.x, e.y, 12, ['#FFFFFF', P0.col], 1.2);
        if (e.kind === 'shield'){
          g.bubbleShow = 1.6; hud.bubbleBump();
          near(e.count > 1 ? `Bubble x${e.count}!` : 'Bubble!', 1.2);
          say(T, 'bubble');
        } else { near(P0.name + '!', 1.2); say(T, e.kind); }
        break; }
      case 'stomp':
        audio.sfx('stomp'); hud.popCoins();
        fx.popup(e.c.x, e.c.y - 34, 'Bop! +' + e.val, true, .9); fx.ring(e.c.x, e.c.y - 8, 8, 30, '#FFFFFF', .3);
        for (let i = 0; i < 8; i++){ const a = rand(Math.PI, TAU), v = rand(80, 180); fx.add({ k:'star', x:e.c.x, y:e.c.y - 10, vx:Math.cos(a) * v, vy:Math.sin(a) * v, life:.4, max:.4, r:rand(2.5, 4), col:'#FFF1B8' }); }
        say(T, 'stomp'); break;
      case 'bowl': audio.sfx('bonk'); fx.popup(e.c.x, e.c.y - 30, 'Bonk', false, .6); break;
      case 'record':
        audio.sfx('record'); g.flash = .15; g.recordT = g.t;
        near('New record!', 1.4, -50); fx.confetti(e.x + 60, e.y - 20, 40);
        say(T, 'record'); break;
      case 'biome':
        hud.showBanner(BIOMES[e.i].name); audio.sfx('biome'); audio.playSong(e.i);
        say(T, 'biome', BIOMES[e.i].id); break;
      case 'saved':
        audio.sfx('pop'); audio.sfx('spring'); g.flash = .18; g.bubbleShow = .35;
        fx.ring(e.x, e.y, 20, 60, '#BDEBFF', .5);
        for (let i = 0; i < 16; i++){ const a = i / 16 * TAU; fx.add({ k:'drop', x:e.x + Math.cos(a) * 26, y:e.y + Math.sin(a) * 30, vx:Math.cos(a) * 170, vy:Math.sin(a) * 170 - 60, life:.5, max:.5, r:rand(2.5, 4), col:'#DDF4FF' }); }
        fx.popup(e.x - g.cam.x + 80, view.VH * .42, e.left ? `Saved! ${e.left} left` : 'Saved!', true, 1.3, true);
        say(T, 'saved'); break;
      case 'die': die(); break;
    }
  }
  W.ev.length = 0;
}

// ---------- frame ----------
let prevNow = performance.now();
function frame(now){
  if (g.frozen){ prevNow = now; requestAnimationFrame(frame); return; }
  const dtMs = now - prevNow; prevNow = now;
  const dt = Math.min(.1, Math.max(0, dtMs / 1000));
  watchFrames(dtMs, now, g.state === 'play');
  g.t += dt; g.stateT += dt;
  const W = g.W, P = W.P;

  if (g.state === 'play'){
    g.acc += dt;
    let n = 0;
    while (g.acc >= STEP && n < 14 && g.state === 'play'){
      syncPrev();
      step(W, STEP);
      g.talker.m = W.dist / UPM;
      updateCam(g.cam, W, STEP, view.VW, view.VH);
      if (W.ev.length) handleEvents();
      g.acc -= STEP; n++;
    }
    if (n >= 14) g.acc = 0;
    if (P.x - g.lastStreamX > 48){ stream(W); g.lastStreamX = P.x; }
    if (g.stateT > .45 && g.stateT - dt <= .45) say(g.talker, 'start');
    const marks = [300, 350, 385];
    if (g.speedMark < marks.length && W.speed > marks[g.speedMark]){ g.speedMark++; say(g.talker, 'fast'); }
    hud.updateHud(W, g.state === 'play');
  } else if (g.state === 'dead'){
    g.dead.vy += 1900 * dt; P.y += g.dead.vy * dt; g.dead.ang += dt * 9;
    syncPrev();
    if (g.stateT > .75 && !g.panelShown){ g.panelShown = true; hud.showDeath(g.info, skin, best, Math.floor(farthest / UPM)); hud.updateHud(W, false); if (lastKeyboard) hud.focusPicker(); }
  } else {
    P.phase = g.t; syncPrev();
  }

  updateTalker(g.talker, dt, g.state === 'play');
  g.bubbleShow = Math.max(0, g.bubbleShow - dt);
  g.flash = Math.max(0, g.flash - dt * 1.5);
  g.blinkT -= dt; if (g.blinkT <= 0){ g.blink = .12; g.blinkT = rand(2.2, 5); } g.blink = Math.max(0, g.blink - dt);

  const alpha = g.state === 'play' ? clamp(g.acc / STEP, 0, 1) : 1;
  const camX = lerp(g.prev.cx, g.cam.x, alpha), camY = lerp(g.prev.cy, g.cam.y, alpha);
  fx.ambient(dt, camX, camY, view.VW, view.VH, W.refY);
  render(dt, alpha, camX, camY);
  // keep tiles baked ahead; on the game-over screen, get the start of the next run ready
  if (!warmScenery(camX, view.VW) && g.state === 'dead') warmScenery(START_X - leadFor(view.VW, speedAt(0)), view.VW);
  requestAnimationFrame(frame);
}

function render(dt, alpha, camX, camY){
  const ctx = view.ctx, VW = view.VW, VH = view.VH, W = g.W, P = W.P, t = g.t;
  ctx.setTransform(view.S, 0, 0, view.S, 0, 0);
  drawScenery(ctx, camX, camY, VW, VH, t);
  for (const s of W.segs) drawSeg(ctx, s, camX, camY, VW, VH, t);
  for (const s of W.segs) drawDeco(ctx, s, camX, camY, VW, t);
  for (const p of W.springs) drawSpring(ctx, p, camX, camY, VW, t);
  drawRecordFlag(ctx, W, camX, camY, VW, t);
  drawCoins(ctx, W.coins, camX, camY, VW, W.time);
  drawPowerBubbles(ctx, W.bubbles, camX, camY, VW, W.time);
  drawCritters(ctx, W.critters, camX, camY, VW, t);

  const px = lerp(g.prev.px, P.x, alpha), py = lerp(g.prev.py, P.y, alpha);
  const cx = px + PW / 2 - camX, fy = py + PH - camY;
  if (g.state !== 'dead'){
    let gy = null;
    for (const s of W.segs){ if (s.falling) continue; if (px + PW / 2 >= s.x && px + PW / 2 <= s.x + s.w && s.y >= py + PH - 2 && (gy === null || s.y < gy)) gy = s.y; }
    if (gy !== null){
      const d = gy - (py + PH), a = clamp(1 - d / 260, 0, 1);
      ctx.fillStyle = `rgba(0,0,0,${.22 * a})`; ctx.beginPath(); ctx.ellipse(cx, gy - camY + 1, 16 * (.5 + .5 * a), 4 * (.5 + .5 * a), 0, 0, TAU); ctx.fill();
    }
  }
  let pose = 'run';
  if (g.state === 'title') pose = 'idle'; else if (g.state === 'dead') pose = 'hurt'; else if (!P.ground) pose = P.vy < 0 ? 'rise' : 'fall';
  let ang = 0;
  if (g.state === 'dead') ang = g.dead.ang;
  else if (P.spin > 0){ const u = 1 - P.spin; ang = TAU * (1 - Math.pow(1 - u, 3)); }
  drawWeasel(ctx, { x:cx, y:fy, pose, phase:P.phase, t, sq:P.sq, ang, amp:g.state === 'title' ? .4 : W.speed / 300, skin, blink:g.blink > 0, look:P.vy < -100 ? [1.2, -.6] : null });
  drawPowerFx(ctx, W, px - camX, py - camY, t, g.bubbleShow, g.state === 'play');

  fx.drawParts(ctx, dt, camX, camY, t);
  fx.drawPopups(ctx, dt, camX, camY);
  if (g.talker.cur && g.state !== 'dead') fx.drawSpeech(ctx, g.talker.cur, cx + 8, fy - 56 * (1 + P.sq), VW, dt, Math.max(1, 1 / view.SC));
  if (g.state === 'play' && W.blockedT > .35) fx.drawStuckHint(ctx, cx + 36, fy - 66, t);
  drawFrenzyTint(ctx, W, VW, VH, t, g.state === 'play');
  if (g.flash > 0){ ctx.fillStyle = `rgba(255,255,255,${g.flash})`; ctx.fillRect(0, 0, VW, VH); }
}

toTitle();
requestAnimationFrame(frame);

// test and screenshot hooks
window.__weasel = {
  get g(){ return g; }, get W(){ return g.W; }, get state(){ return g.state; }, view,
  start, press:onPress, pickSkin,
  advance(sec){ const n = Math.round(sec / STEP); for (let i = 0; i < n && g.state === 'play'; i++){ syncPrev(); step(g.W, STEP); updateCam(g.cam, g.W, STEP, view.VW, view.VH); if (g.W.ev.length) handleEvents(); if (i % 6 === 0) stream(g.W); } stream(g.W); syncPrev(); },
  render(){ render(1 / 60, 1, g.cam.x, g.cam.y); },
  freeze(on = true){ g.frozen = on; },
  // dev: start a run at world x (speed jumps to match)
  warp(x, seed){
    start(seed); const W = g.W, a = W.ahead;
    W.ahead = x + 2400; W.P.x = 0; stream(W); W.ahead = a;
    const s = W.segs.find(s => s.t === 'g' && s.x > x && s.w > 200);
    W.P.x = s.x + 20; W.P.y = s.y - PH; W.refY = s.y; W.dist = W.P.x - 80; W.curBiome = biomeIdx(W.P.x);
    stream(W); g.cam = createCam(W, view.VW, view.VH); syncPrev(); W.ev.length = 0;
  },
};
