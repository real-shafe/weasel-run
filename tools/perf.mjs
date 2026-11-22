// Dev-only: rough per-frame cost (ms: sim + render + raster; SOFT=1 for pure software raster) for the
// new build, per biome, and for an old single-file build if one is served.
//   node tools/perf.mjs [newUrl] [oldUrl]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/shafe/Desktop/portfolio-site/arabic-sound-lab/node_modules/playwright-core');
const [NEW = 'http://localhost:8815/', OLD = ''] = process.argv.slice(2);
const ARGS = process.env.SOFT ? ['--disable-gpu', '--disable-gpu-compositing'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args:ARGS });
const page = await browser.newPage({ viewport:{ width:1280, height:720 }, deviceScaleFactor:1 });

await page.goto(NEW, { waitUntil:'networkidle' });
await page.addScriptTag({ type:'module', content:readFileSync(new URL('./autopilot.mjs', import.meta.url), 'utf8') });
await page.waitForFunction(() => window.__auto);
const rows = await page.evaluate(async () => {
  const out = [], ctx = document.getElementById('game').getContext('2d');
  for (let b = 0; b < 8; b++){
    __weasel.warp(b * 5200 + 1900); __auto.play(1);
    for (let i = 0; i < 20; i++){ __weasel.advance(1 / 60); __weasel.render(); } // warm tile cache
    ctx.getImageData(0, 0, 1, 1);
    const ts = [];
    for (let i = 0; i < 90; i++){
      const t0 = performance.now(); __weasel.advance(1 / 60); __weasel.render(); ctx.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0);
      if (__weasel.state !== 'play') break;
    }
    ts.sort((a, c) => a - c);
    out.push({ b, median:ts[ts.length >> 1].toFixed(2), p95:ts[Math.floor(ts.length * .95)].toFixed(2), n:ts.length });
  }
  return out;
});
console.log('new build, ms per frame (sim + render + raster):');
for (const r of rows) console.log(`  biome ${r.b}: median ${r.median}  p95 ${r.p95}  (${r.n} frames)`);

if (OLD){
  await page.goto(OLD, { waitUntil:'networkidle' });
  const r = await page.evaluate(async () => {
    const W = window.__weasel, ctx = document.getElementById('game').getContext('2d'), ts = [];
    W.start();
    for (let i = 0; i < 20; i++) W.step(1 / 60);
    for (let i = 0; i < 90; i++){ const t0 = performance.now(); W.step(1 / 60); ctx.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); }
    ts.sort((a, c) => a - c);
    return { median:ts[45].toFixed(2), p95:ts[85].toFixed(2), state:W.state };
  });
  console.log(`old build (meadow only): median ${r.median}  p95 ${r.p95}  (${r.state})`);
}
await browser.close();
