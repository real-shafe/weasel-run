# Weasel Run

An endless one-button platformer. Pick one of four weasels and run through eight procedurally generated biomes, bopping critters and grabbing coins.

**Play:** https://weasel-run.shafe.dev

- Four weasels to pick from, each with their own look and personality, and a comment at most every 500 m: Bandit (cocky daredevil), Duchess (posh ermine), Noodle (anxious ferret scientist) and Rocket (has never once slowed down)
- Eight biomes, 1300 m before the first one comes round again: The Meadow, Maple Hollow, Sunscorch Desert, Saltspray Coast, Frostpeak Mountains, Cinder Caldera, Glowcap Forest and Skyward Ruins, each with its own landmark, weather, critter and tune
- Jump and double jump, magnet and coin frenzy power-ups, and bubbles that stack: each one catches you from one fall
- It keeps getting faster, but the speed levels off before it outruns human reactions, and the camera shows more of the course the faster you go
- A "Best" flag marks your farthest run

**Controls:** tap, click or press Space to jump. On the title and game-over screens, tap a weasel (or use the arrow keys) to switch.

## How it is put together

No build step. `public/index.html` loads ES modules from `public/js/`:

- `config.js` physics and speed constants; `util.js` small helpers
- `biomes.js` the eight biomes (palettes, critters, decorations, weather)
- `world.js` course generation from a seeded random number generator
- `sim.js` the run: fixed-step physics, collisions, pickups and critters. It never touches the DOM; it reports what happened as events
- `camera.js` follows the weasel and looks further ahead at speed
- `render/` the canvas: `scenery.js` (sky and three parallax layers, baked into cached tiles), `terrain.js` (platforms, decorations, springs), `critters.js`, `props.js` (coins, power-ups, flag), `weasel.js` (the posed, skinned weasel), `fx.js` (particles, popups, speech bubbles), `view.js` (canvas size, resolution budget)
- `skins.js` and `blurbs.js` the weasels and what they say
- `audio.js` the generated music and sound effects; `hud.js` the overlay and the weasel picker
- `main.js` input, the game states, and the 120 Hz fixed-step loop with interpolated drawing

## Tools

Dev scripts in `tools/` (Node 20+; the screenshot scripts borrow `playwright-core` and use the system Chrome):

- `npm run fairness` plays generated courses with the real simulation and measures, for every tap the course demands, how wide the window of working tap times is and how early the landing spot comes on screen. Options: `--seeds 8 --to 2500`
- `tools/shot.mjs` screenshots a page, optionally after running some code; it injects `tools/autopilot.mjs`, which plays the game with the same search as the fairness bot. `tools/og-shot.js` is the snippet that made `public/og.jpg`
- `tools/perf.mjs` rough frame cost per biome (`SOFT=1` for pure software rendering)
- `tools/ui-check.mjs` clicks through the title, picker, game-over and restart
- `tests/ui/sim.mjs` the simulated-user driver used by the ux-wtf-check workflow

## Deploy

Served by a Cloudflare Worker with static assets (`wrangler.jsonc`). Deploy with:

```bash
npx wrangler deploy
```
