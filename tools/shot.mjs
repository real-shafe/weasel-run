// Screenshot helper (dev only): node tools/shot.mjs <url> <out.png> [w] [h] [scale] [js-to-run-first]
// Uses playwright-core from a sibling project and the system Chrome.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/home/shafe/Desktop/portfolio-site/arabic-sound-lab/node_modules/playwright-core');

const [url, out, w = '1200', h = '630', scale = '1', js = ''] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args:['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport:{ width:+w, height:+h }, deviceScaleFactor:+scale });
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text()));
page.on('pageerror', e => logs.push('pageerror: ' + e.message));
await page.goto(url, { waitUntil:'networkidle' });
await page.waitForTimeout(400);
await page.addScriptTag({ type:'module', content:readFileSync(new URL('./autopilot.mjs', import.meta.url), 'utf8') });
await page.waitForFunction(() => window.__auto || !window.__weasel, null, { timeout:5000 }).catch(() => {});
if (js){ const r = await page.evaluate(`(async () => { ${js} })()`); if (r !== undefined) console.log('eval:', JSON.stringify(r)); }
await page.waitForTimeout(150);
await page.screenshot({ path:out });
if (logs.length) console.log(logs.join('\n'));
await browser.close();
