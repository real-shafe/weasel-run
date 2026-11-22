// Canvas sizing. The view always shows at least VIEW_W x VIEW_H world units;
// S is device pixels per world unit. Resolution drops a step if the browser
// keeps missing frames, and the backing store never exceeds a pixel budget
// (software-rendered canvases choke on 4K-sized fills).

import { VIEW_W, VIEW_H } from '../config.js';

export const view = { VW:VIEW_W, VH:VIEW_H, SC:1, DPR:1, S:1, quality:1, gen:0, cv:null, ctx:null };

const BUDGET = 3.4e6;

export function setupCanvas(cv){
  view.cv = cv;
  view.ctx = cv.getContext('2d', { alpha:false });
  resize();
  addEventListener('resize', resize);
}

export function resize(){
  const w = innerWidth, h = innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.SC = Math.min(h / VIEW_H, w / VIEW_W);
  view.VW = w / view.SC; view.VH = h / view.SC;
  let px = dpr * view.quality;
  const need = w * h * px * px;
  if (need > BUDGET) px *= Math.sqrt(BUDGET / need);
  view.DPR = px; view.S = view.SC * px;
  view.cv.width = Math.round(w * px); view.cv.height = Math.round(h * px);
  view.gen++;
}

// frame-time watchdog: called once per frame with the time since the last one
const deltas = [];
let lastDrop = 0;
export function watchFrames(dtMs, now, playing){
  if (!playing || dtMs > 250){ deltas.length = 0; return; }
  deltas.push(dtMs);
  if (deltas.length < 120) return;
  const sorted = deltas.slice().sort((a, b) => a - b), median = sorted[60];
  const slow = deltas.filter(d => d > median * 1.7).length;
  deltas.length = 0;
  // the median frame itself is slow (under ~40 fps) or a fifth of frames are hitches
  if ((median > 25 || slow > 24) && view.quality > .55 && now - lastDrop > 3000){
    lastDrop = now;
    view.quality = Math.max(.55, view.quality * .8);
    resize();
  }
}
