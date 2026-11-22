// DOM overlay: coin count, distance, combo, power-up pills, and the
// title / game-over panels with the weasel picker. Elements are built once
// and only their text or transform changes, so the HUD never forces layout
// mid-frame.

import { UPM } from './config.js';
import { POWERS } from './sim.js';
import { SKINS } from './skins.js';
import { portrait } from './render/weasel.js';

const $ = id => document.getElementById(id);
const el = {};
let onPick = null;

export function initHud(pick){
  onPick = pick;
  for (const id of ['coins', 'coinsBox', 'dist', 'combo', 'powers', 'overlay', 'panel', 'banner', 'musicBtn', 'sfxBtn']) el[id] = $(id);
  el.pills = {};
  for (const k of ['magnet', 'frenzy', 'shield']){
    const p = document.createElement('span'); p.className = 'pill hidden';
    p.innerHTML = `<i style="background:${POWERS[k].col}"></i><span class="lbl">${POWERS[k].name}</span>` + (k === 'shield' ? '' : `<span class="bar"><b style="background:${POWERS[k].col}"></b></span>`);
    el.powers.appendChild(p);
    el.pills[k] = { p, lbl:p.querySelector('.lbl'), bar:p.querySelector('.bar b'), last:'' };
  }
}

let last = { got:-1, m:-1, combo:'', shown:false };
export function updateHud(W, playing){
  const m = Math.floor(W.dist / UPM);
  if (W.got !== last.got){ el.coins.textContent = W.got; last.got = W.got; }
  if (m !== last.m){ el.dist.textContent = m + ' m'; last.m = m; }
  const show = playing && W.combo >= 3 && W.time - W.lastCoinT < .7;
  if (show !== last.shown){ el.combo.classList.toggle('on', show); last.shown = show; }
  if (show){ const c = 'x' + W.combo + ' combo'; if (c !== last.combo){ el.combo.textContent = c; last.combo = c; } }
  const pw = W.pw;
  setPill('magnet', playing && pw.magnet > 0, pw.magnet / POWERS.magnet.dur, pw.magnet < 1.5);
  setPill('frenzy', playing && pw.frenzy > 0, pw.frenzy / POWERS.frenzy.dur, pw.frenzy < 1.5);
  const sh = el.pills.shield, txt = pw.bubbles > 1 ? `Bubble x${pw.bubbles}` : 'Bubble';
  if (sh.lbl.textContent !== txt) sh.lbl.textContent = txt;
  toggle(sh, playing && pw.bubbles > 0, false);
}
function toggle(P, on, ending){
  const key = (on ? 1 : 0) + (ending ? 'e' : '');
  if (key === P.last) return;
  P.last = key;
  P.p.classList.toggle('hidden', !on); P.p.classList.toggle('ending', !!ending);
}
function setPill(k, on, frac, ending){
  const P = el.pills[k];
  toggle(P, on, on && ending);
  if (on) P.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, frac)).toFixed(3)})`;
}

export function popCoins(){
  el.coinsBox.animate?.([{ transform:'scale(1)' }, { transform:'scale(1.18) rotate(-4deg)', offset:.4 }, { transform:'scale(1)' }], { duration:250, easing:'ease-out' });
}
export function bubbleBump(){
  el.pills.shield.p.animate?.([{ transform:'scale(1)' }, { transform:'scale(1.25)', offset:.35 }, { transform:'scale(1)' }], { duration:380, easing:'ease-out' });
}

let bannerAnim = null;
export function showBanner(text){
  el.banner.textContent = text;
  bannerAnim?.cancel();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  bannerAnim = el.banner.animate(reduce
    ? [{ opacity:0 }, { opacity:1, offset:.1 }, { opacity:1, offset:.8 }, { opacity:0 }]
    : [{ opacity:0, transform:'translateY(-30px) scale(.7)' }, { opacity:1, transform:'scale(1.06)', offset:.12 }, { transform:'none', offset:.2 }, { opacity:1, offset:.8 }, { opacity:0, transform:'translateY(12px)' }],
  { duration:2400, easing:'ease-out' });
}

export function syncButtons(musicOn, sfxOn){
  el.musicBtn.textContent = musicOn ? 'Music on' : 'Music off'; el.musicBtn.setAttribute('aria-pressed', String(musicOn));
  el.sfxBtn.textContent = sfxOn ? 'Sounds on' : 'Sounds off'; el.sfxBtn.setAttribute('aria-pressed', String(sfxOn));
}

// ---------- panels ----------
const portraits = {};
function skinRow(cur, compact){
  const row = document.createElement('div');
  row.className = 'skins' + (compact ? ' compact' : ''); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Pick your weasel');
  for (const s of SKINS){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'skin'; b.dataset.id = s.id;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(s.id === cur)); b.tabIndex = s.id === cur ? 0 : -1;
    b.setAttribute('aria-label', `${s.name}, ${s.tag}`);
    const cv = portraits[s.id] || (portraits[s.id] = portrait(s, 56));
    const img = document.createElement('img'); img.alt = ''; img.src = cv.toDataURL(); img.width = 56; img.height = 56;
    const nm = document.createElement('span'); nm.textContent = s.name;
    b.append(img, nm);
    b.addEventListener('click', () => onPick(s.id));
    row.appendChild(b);
  }
  return row;
}
// one tab stop for the whole picker; the arrow keys move the selection and the focus together
export function markSkin(id){
  const s = SKINS.find(x => x.id === id), hadFocus = !!document.activeElement?.closest?.('.skins');
  for (const b of el.panel.querySelectorAll('.skin')){
    const on = b.dataset.id === id;
    b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
    if (on && hadFocus) b.focus({ preventScroll:true });
  }
  const tag = el.panel.querySelector('.tag'); if (tag) tag.textContent = `${s.name}: ${s.tag}`;
}
export function focusPicker(){ el.panel.querySelector('.skin[aria-checked="true"]')?.focus({ preventScroll:true }); }

// mouse-and-keyboard devices get told about the Space bar
const desk = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const startWord = again => desk() ? `Click or press Space to ${again ? 'run again' : 'start'}` : `Tap to ${again ? 'run again' : 'start'}`;
function goButton(again){
  const f = document.createDocumentFragment();
  const go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.textContent = startWord(again);
  f.appendChild(go);
  if (desk()){ const k = document.createElement('div'); k.className = 'keys'; k.innerHTML = '<kbd>←</kbd> <kbd>→</kbd> switch weasel · <kbd>Space</kbd> jump · <kbd>M</kbd> music'; f.appendChild(k); }
  return f;
}

const plural = n => n === 1 ? 'coin' : 'coins';
export function showTitle(skinId, best, farthestM){
  el.panel.innerHTML = `
    <h1>Weasel Run</h1>
    <p>${desk() ? 'Click or press Space to jump. Again in the air to double jump.' : 'Tap to jump. Tap again in the air to double jump.'}</p>
    <p class="sub">Bop critters, chain coins, and stack bubbles to survive a fall.</p>
    <div class="pick">Pick your weasel: same moves, different attitude</div>`;
  el.panel.appendChild(skinRow(skinId, false));
  const tag = document.createElement('div'); tag.className = 'tag'; el.panel.appendChild(tag);
  if (best.coins || farthestM){ const b = document.createElement('p'); b.className = 'sub best'; b.textContent = `Best: ${best.coins} ${plural(best.coins)} · Farthest: ${farthestM} m`; el.panel.appendChild(b); }
  el.panel.appendChild(goButton(false));
  markSkin(skinId);
  el.overlay.classList.remove('hidden'); el.overlay.dataset.mode = 'title';
}
export function showDeath(info, skin, best, farthestM){
  const { got, m, nb, far, stomps, saves } = info;
  const head = nb && got > 0 ? 'New best!' : skin.death[Math.floor(Math.random() * skin.death.length)];
  // each number once: this run big, then only what is different about your records
  const rec = [];
  if (!nb) rec.push(`Best: ${best.coins} ${plural(best.coins)}`);
  rec.push(far && m > 0 ? 'Your farthest run yet!' : `Farthest: ${farthestM} m`);
  const extra = [stomps ? `Critters bopped: ${stomps}` : '', saves ? `Bubbles popped: ${saves}` : ''].filter(Boolean).join(' · ');
  el.panel.innerHTML = `
    <h1>${head}</h1>
    <p class="score">${got} ${plural(got)} · ${m} m</p>
    <p class="sub">${rec.join(' · ')}</p>
    ${extra ? `<p class="sub">${extra}</p>` : ''}`;
  el.panel.appendChild(skinRow(skin.id, true));
  const tag = document.createElement('div'); tag.className = 'tag'; el.panel.appendChild(tag);
  el.panel.appendChild(goButton(true));
  markSkin(skin.id);
  el.overlay.classList.remove('hidden'); el.overlay.dataset.mode = 'dead';
}
export function hidePanel(){ el.overlay.classList.add('hidden'); }
