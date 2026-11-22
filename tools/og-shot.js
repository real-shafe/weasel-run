document.querySelector('.btns').style.visibility = 'hidden';
const api = __weasel, PW = 24;
let found = null; const fx = await import('/js/render/fx.js');
outer: for (let seed = 1; seed < 60; seed++) for (let off = 250; off < 1400; off += 230){
  api.warp(3 * 5200 + off, seed);
  for (let i = 0; i < 240 && api.state === 'play'; i++){
    __auto.play(1 / 60);
    const W = api.W, P = W.P, cam = api.g.cam, sx = P.x - cam.x, sy = P.y - cam.y, VW = api.view.VW;
    if (P.ground || P.vy < -320 || P.vy > 120 || sy < 120 || sy > 200) continue;
    if (W.segs.some(s => !s.falling && P.x + 12 > s.x && P.x + 12 < s.x + s.w)) continue;
    const ahead = W.coins.filter(c => c.x > P.x + 30 && c.x < P.x + 300 && Math.abs(c.y - P.y) < 110).length;
    const crit = W.critters.some(c => !c.dead && c.x - cam.x > sx + 140 && c.x - cam.x < VW - 60);
    const edgeBubble = W.bubbles.some(b => b.x - cam.x < 70 && b.x - cam.x > -60);
    if (ahead >= 4 && crit && !edgeBubble){ found = { seed, off, i, ahead, sy:Math.round(sy) }; break outer; }
  }
}
api.freeze(); document.getElementById('banner').getAnimations().forEach(a => a.cancel()); document.getElementById('banner').style.opacity = 0;
const g = api.g;
g.talker.cur = { text:"It's weaselin' time!", age:1, dur:4, prio:3 };
g.bubbleShow = 0; g.flash = 0; fx.popups.length = 0;
api.render(); api.render();
document.getElementById('coins').textContent = '42'; document.getElementById('dist').textContent = Math.floor(api.W.dist / 32) + ' m';
return found;
