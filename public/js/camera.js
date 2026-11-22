// Camera: follows the weasel, and slides it further left as the speed climbs
// so there is always at least ~1.2 s of course visible ahead.

import { clamp } from './util.js';

export const leadFor = (VW, speed) => clamp(VW - (speed * 1.2 + 40), VW * .16, VW * .3);

export function createCam(W, VW, VH){
  const lead = leadFor(VW, W.speed);
  return { x:W.P.x - lead, y:W.refY - VH * .66, lead, px:0, py:0 };
}

export function updateCam(cam, W, dt, VW, VH){
  const want = leadFor(VW, W.speed);
  cam.lead += (want - cam.lead) * Math.min(1, dt * 1.5);
  cam.x = W.P.x - cam.lead;
  let ty = W.refY - VH * .66;
  if (W.P.y - ty < 70) ty = W.P.y - 70;
  cam.y += (ty - cam.y) * Math.min(1, dt * 5);
}
