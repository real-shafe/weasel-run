// Music and sound effects, all synthesised with WebAudio. Each biome has its
// own little generated tune; the song switches on the next bar.

import { mulberry, clamp } from './util.js';

const SONGS = [
  { bpm:136, root:60, scale:[0,2,4,5,7,9,11], prog:[0,5,3,4], lead:'square',   leadVol:.055, leadCut:2600, arp:'triangle', drums:'pop',     seed:11 }, // meadow
  { bpm:112, root:58, scale:[0,2,4,5,7,9,10], prog:[0,3,6,4], lead:'triangle', leadVol:.10,  leadCut:5000, arp:'square',   drums:'shuffle', seed:17 }, // maple
  { bpm:118, root:62, scale:[0,1,4,5,7,8,10], prog:[0,0,6,1], lead:'sawtooth', leadVol:.045, leadCut:1800, arp:'square',   drums:'shuffle', seed:23 }, // desert
  { bpm:126, root:64, scale:[0,2,4,5,7,9,11], prog:[0,4,5,3], lead:'square',   leadVol:.05,  leadCut:3000, arp:'triangle', drums:'pop',     seed:29 }, // coast
  { bpm:110, root:57, scale:[0,2,3,5,7,9,10], prog:[0,6,5,3], lead:'triangle', leadVol:.10,  leadCut:5000, arp:'sine',     drums:'march',   seed:37 }, // frost
  { bpm:140, root:50, scale:[0,1,4,5,7,8,10], prog:[0,1,5,4], lead:'sawtooth', leadVol:.04,  leadCut:2200, arp:'square',   drums:'drive',   seed:53 }, // cinder
  { bpm:94,  root:52, scale:[0,2,3,5,7,8,10], prog:[0,5,2,6], lead:'sine',     leadVol:.10,  leadCut:5000, arp:'triangle', drums:'soft',    seed:41 }, // glowcap
  { bpm:100, root:65, scale:[0,2,4,6,7,9,11], prog:[0,1,4,5], lead:'sine',     leadVol:.09,  leadCut:5000, arp:'triangle', drums:'soft',    seed:61 }, // skyward
];

let ac = null, master, musicBus, sfxBus, musicFilter, noiseBuf;
const seq = { song:0, pending:0, step:0, next:0, mel:[], playing:false };
export const audioState = { musicOn:true, sfxOn:true };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function deg(s, d){ const n = s.scale.length, o = Math.floor(d / n); return s.root + s.scale[((d % n) + n) % n] + 12 * o; }

function genMelody(s){
  const r = mulberry(s.seed), out = new Array(128).fill(null), n = s.scale.length;
  const rhythms = [0, 1, 2].map(() => { const a = []; for (let i = 0; i < 16; i++){ const p = i % 4 === 0 ? .8 : i % 2 === 0 ? .45 : .18; a.push(r() < p); } a[0] = true; return a; });
  let cur = n + 2;
  const bars = [];
  for (let b = 0; b < 4; b++){
    const rh = rhythms[b === 3 ? 2 : b % 2], cd = s.prog[b], bar = [];
    for (let i = 0; i < 16; i++){
      if (!rh[i]){ bar.push(null); continue; }
      if (i % 4 === 0){
        const opts = [cd, cd + 2, cd + 4, cd + n, cd + n + 2, cd + n + 4].filter(x => x >= n - 2 && x <= 2 * n);
        opts.sort((a, c) => Math.abs(a - cur) - Math.abs(c - cur));
        cur = opts[r() < .7 || opts.length < 2 ? 0 : 1];
      } else cur = clamp(cur + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)], n - 2, 2 * n);
      bar.push(cur);
    }
    bars.push(bar);
  }
  const ending = bars[3].map((x, i) => x === null ? null : (i >= 12 ? s.prog[3] + n : x));
  [bars[0], bars[1], bars[2], bars[3], bars[0], bars[1], bars[2], ending].forEach((bar, b) => bar.forEach((d, i) => {
    if (d === null) return;
    let len = 1; while (i + len < 16 && bar[i + len] === null && len < 4) len++;
    out[b * 16 + i] = { m:deg(s, d), len };
  }));
  return out;
}

export function initAudio(){
  if (ac){ if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e){ return; }
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = .85; master.connect(comp);
  musicFilter = ac.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 18000; musicFilter.connect(master);
  musicBus = ac.createGain(); musicBus.gain.value = audioState.musicOn ? .5 : 0; musicBus.connect(musicFilter);
  sfxBus = ac.createGain(); sfxBus.gain.value = audioState.sfxOn ? .7 : 0; sfxBus.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  SONGS.forEach((s, i) => seq.mel[i] = genMelody(s));
  seq.next = ac.currentTime + .1;
  setInterval(schedule, 25);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); });
}
export function setMusic(on){ audioState.musicOn = on; if (musicBus) musicBus.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .05); }
export function setSfx(on){ audioState.sfxOn = on; if (sfxBus) sfxBus.gain.setTargetAtTime(on ? .7 : 0, ac.currentTime, .05); }
export function playSong(i){ seq.pending = i % SONGS.length; }
export function musicPlaying(on){ seq.playing = on; }
export function muffle(on){ if (ac) musicFilter.frequency.setTargetAtTime(on ? 500 : 18000, ac.currentTime, on ? .1 : .2); }

function env(g, t, peak, dur){ g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
function osc(type, freq, t, dur, vol, bus, f2, cut){
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, vol, dur); o.connect(g);
  if (cut){ const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; g.connect(f); f.connect(bus); } else g.connect(bus);
  o.start(t); o.stop(t + dur + .03);
}
function noise(t, dur, vol, bus, type, freq){
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); env(g, t, vol, dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
}
const kick = (t, v = 1) => osc('sine', 150, t, .18, .55 * v, musicBus, 42);
const snare = (t, v = 1) => { noise(t, .14, .22 * v, musicBus, 'highpass', 1500); osc('triangle', 220, t, .08, .08 * v, musicBus, 140); };
const hat = (t, v) => noise(t, .04, v, musicBus, 'highpass', 7500);

function tick(t, step){
  const s = SONGS[seq.song], bar = Math.floor(step / 16) % 8, i = step % 16, cd = s.prog[bar % 4], sd = 60 / s.bpm / 4, dk = s.drums;
  if (dk === 'pop'){ if (i === 0 || i === 8 || i === 10) kick(t); if (i === 4 || i === 12) snare(t); if (i % 2 === 0) hat(t, .05); }
  else if (dk === 'shuffle'){ if (i === 0 || i === 7 || i === 10) kick(t); if (i === 4 || i === 12) snare(t, .7); if (i % 4 !== 1) hat(t, i % 4 === 3 ? .06 : .035); }
  else if (dk === 'march'){ if (i % 8 === 0) kick(t); if (i === 4 || i === 12) snare(t, .55); if (bar % 4 === 3 && i >= 13) snare(t, .3); hat(t, .022); }
  else if (dk === 'drive'){ if (i % 4 === 0) kick(t, .9); if (i === 4 || i === 12) snare(t, .8); hat(t, i % 2 ? .03 : .055); if (bar % 4 === 3 && i >= 12 && i % 2 === 0) snare(t, .4); }
  else { if (i === 0 || i === 10) kick(t, .55); if (i % 4 === 2) hat(t, .03); }
  if (i % 4 === 0 || i === 14){
    const n = i === 8 ? deg(s, cd + 4) - 24 : i === 14 ? deg(s, cd + 2) - 24 : deg(s, cd) - 24;
    osc(dk === 'soft' ? 'sine' : 'triangle', mtof(n), t, sd * (i === 14 ? 1.5 : 3), dk === 'soft' ? .32 : .28, musicBus);
  }
  if (i % 2 === 0) osc(s.arp, mtof(deg(s, cd + [0, 2, 4, 7][(i / 2) % 4])), t, sd * 1.6, s.arp === 'square' ? .03 : .05, musicBus, null, 3500);
  const m = seq.mel[seq.song] && seq.mel[seq.song][step % 128];
  if (m) osc(s.lead, mtof(m.m), t, sd * m.len * .95, s.leadVol, musicBus, null, s.leadCut);
}
function schedule(){
  if (!ac) return;
  if (!audioState.musicOn || ac.state !== 'running' || !seq.playing){ seq.next = ac.currentTime + .05; return; }
  if (seq.next < ac.currentTime) seq.next = ac.currentTime + .02;
  while (seq.next < ac.currentTime + .12){
    if (seq.step % 16 === 0 && seq.pending !== seq.song) seq.song = seq.pending;
    tick(seq.next, seq.step);
    seq.next += 60 / SONGS[seq.song].bpm / 4;
    seq.step = (seq.step + 1) % 128;
  }
}

const COMBO_STEPS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
export function sfx(name, x = 0){
  if (!ac || !audioState.sfxOn) return;
  const t = ac.currentTime, B = sfxBus;
  switch (name){
    case 'jump': osc('square', 330, t, .12, .11, B, 620, 3000); break;
    case 'double': osc('triangle', 520, t, .2, .18, B, 1250); noise(t, .2, .1, B, 'bandpass', 2600); break;
    case 'land': osc('sine', 140, t, .12, .3, B, 55); noise(t, .07, .08, B, 'lowpass', 800); break;
    case 'coin': { const f = 987.8 * Math.pow(2, COMBO_STEPS[Math.min(x, 11)] / 12); osc('square', f, t, .06, .08, B, null, 5000); osc('square', f * 1.335, t + .055, .13, .08, B, null, 5000); break; }
    case 'gem': [0, 4, 7, 12, 16].forEach((k, i) => osc('triangle', 880 * Math.pow(2, k / 12), t + i * .05, .16, .13, B)); break;
    case 'spring': osc('sine', 170, t, .4, .32, B, 900); osc('square', 340, t, .12, .05, B, 1400, 2000); break;
    case 'crumble': noise(t, .32, .25, B, 'lowpass', 600); break;
    case 'bonk': osc('square', 170, t, .1, .12, B, 90, 1200); break;
    case 'die': osc('square', 620, t, .6, .14, B, 80, 1800); noise(t, .3, .1, B, 'lowpass', 1000); break;
    case 'stomp': osc('square', 260, t, .09, .12, B, 520, 2500); osc('sine', 600, t + .06, .16, .14, B, 1100); break;
    case 'power': [0, 4, 7, 12].forEach((k, i) => osc('square', 660 * Math.pow(2, k / 12), t + i * .06, .12, .06, B, null, 4000)); osc('sine', 330, t, .4, .12, B, 990); break;
    case 'pop': noise(t, .12, .2, B, 'highpass', 2000); osc('sine', 900, t, .1, .15, B, 300); break;
    case 'record': [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => osc('square', 523 * Math.pow(2, k / 12), t + i * .07, .14, .07, B, null, 4000)); break;
    case 'biome': [0, 7, 12, 19].forEach((k, i) => osc('triangle', 523 * Math.pow(2, k / 12), t + i * .08, .32, .12, B)); break;
    case 'blip': osc('triangle', 700 + x * 40, t, .06, .07, B, 900); break;
  }
}
