# OMEGA RATRACE — Architecture & Contracts (2D web game)

Binding contract. If your module disagrees with it, your module is wrong. If the contract is wrong/ambiguous, do the sensible thing and record the deviation + "Requests" in `docs/swarm/reports/<id>.md`.

## 1. Vision
A 2026 remake of **Omega Race** (Vic-20 / arcade, 1981) in the Colby Jack cat universe (siblings: catxzzon, duum/KÄSEKRIEG). You are **Colby**, a marbled orange-and-white (Colby Jack cheese colours) cat; **the cat is the spaceship** (a vector cat-head ship, ears forward, tail = thrust flame). Mice and rats are the enemies; the central rectangle is their **Mouse Hole** (cheese-wheel box) from which they launch. Colby flies the ring corridor around it with **Newtonian inertia** (rotate + thrust + fire), bouncing off the **force-field walls** (outer rect and inner box) without damage. Pillars: (1) tight physical flight + ricochet shots, (2) juice (particles, shake, glow, CRT), (3) charm (cat puns), (4) **zero assets, zero deps**: neon-vector art drawn by code with canvas paths, all audio synthesized, plain ES modules, no bundler to play. Original art only; no real brands.
Rules: sim randomness ONLY from `game.rng` (never `Math.random`); `core/`, `sim/`, `art/` modules must import in Node (no DOM at import time); touch only files you own (§3); never edit FROZEN files (`src/core/{defs,events,rng,settings}.js`, `src/ui/font.js`, this file).

## 2. Canonical data
`src/core/defs.js` (read it): `W=800,H=450` logical coords, `BOX`, `TUNING`, `KINDS`, `PALETTE`, `SPRITES`, `SFX`, `MUSIC`, `EVENTS`, `FX_TYPES`, `TAUNTS`. Origin top-left, +y down. Angle 0 = +x (right), positive = clockwise on screen (canvas convention); ship heading vector = `(cos a, sin a)`.
Playfield: outer wall rect `[0,0,W,H]` and inner `BOX`. Ship/enemies live in the ring between them. Walls are elastic force fields: circle-vs-rect reflection with `restitution` (ship `TUNING.ship.bounce`); a wall hit emits `sfx bounce` and `fx spark` (throttled ≥0.1 s per entity). Nothing dies from walls.

## 3. Layout & ownership
```
index.html style.css src/main.js         ui-shell
src/core/{defs,events,rng,settings}.js   FROZEN        src/ui/font.js FROZEN
src/core/input.js                        ui-shell
src/sim/{game,player,shots,score}.js     sim-core      src/sim/{enemies,waves}.js   sim-enemies
src/sim/autopilot.js tools/botplay.mjs   qa-bot
src/art/vector.js                        art-vector    (drawSprite etc.)
src/render/{renderer,background}.js      render        src/render/particles.js      render
src/audio/{audio,sfx,music}.js           audio
src/ui/{hud,screens,menus}.js            ui-shell
tools/{serve,shot,sheet,check-imports,build-web}.mjs  factory (done)  docs/ README.md  docs-site
```
Tests: `test/<id>.test.mjs` (node:test, `npm test`). Previews/screens → `out/`. Big build output → `/datanapps/...`, never `/tmp`.

## 4. Simulation API (`src/sim/game.js`, owner sim-core)
```js
import { createGame } from './sim/game.js';
const g = createGame({ seed, bus, startWave: 1 });  // fixed step 1/60 (dt <= 1/30)
g.update(dt, input);
```
`input = { rot:-1..1, thrust:0..1, fire:bool, bomb:bool /*edge: true for one update*/, aim:number|null /*if non-null: target heading rad; ship turns toward it at TUNING.ship.aimRate, rot ignored*/ , pause?:bool }`.
State (read-only for others): `g.t, g.state ('intro'|'play'|'dying'|'waveclear'|'gameover'), g.wave, g.waveT (seconds since wave start), g.ship, g.ents, g.score, g.hiscore, g.lives, g.bombs, g.combo (kills within 2 s chain, mult ×1..×5), g.rng, g.bus, g.shake`.
`g.ship = {x,y,vx,vy,angle,r,alive,invuln,thrusting,shots}`. Entity: `{id,kind,x,y,vx,vy,angle,r,hp,t,dead,team:'enemy'|'player'|'pickup',st:{}, ...props}`. `g.ents` includes enemies, hairballs, ebullets, pickups.
Engine API for behaviours: `g.spawn(kind, props)` (fills r/hp/team from KINDS; props override) → entity; `g.spawnFromBox(kind, props)` (random point on BOX edge, velocity outward, emits `sfx launch` + `fx launch`); `g.hurt(e,dmg,src)`; `g.kill(e,src)` (score+combo+`fx`+`onDeath`); `g.sfx(name)`; `g.fx(type,x,y,opts)`; `g.popup(text,x,y,color)`; `g.shakeScreen(mag,dur)`; `g.rng`; `g.ship`; `g.wallBounce(e, restitution)` (reflects circle `e` off outer wall + BOX, returns true if it bounced); `g.enemiesAlive()`.
**Behaviours** (sim-enemies exports `BEHAVIORS` from `enemies.js`): `{init(e,g), update(e,dt,g), onHit?(e,dmg,g,src), onDeath?(e,g)}` keyed by kind (`mouse rat commander mine deathrat tuna`). sim-core integrates position (`e.x += e.vx*dt`) AFTER behaviour update, handles wall bounce for kinds with `restitution`, collisions, hairball/ebullet motion. **Waves** (sim-enemies exports `buildWave(n, rng)` from `waves.js`) → `{ name, spawns:[{at:seconds, kind, n, gap?:seconds}] , banner:string }`; sim-core runs the schedule via `spawnFromBox`; wave clears when schedule finished and no enemy except `deathrat` alive.
**Rules (sim-core):** `intro` (TUNING.introTime, banner "WAVE n") → `play`. Ship: rotate/aim, thrust accel along heading (tiny drag), max speed clamp, bounce on walls, auto-limit `maxShots` live hairballs, `fireCooldown`; hairballs ricochet `TUNING.shot.ricochets` times, inherit 0.5×ship velocity. Ship collision with enemy/ebullet/mine (not invulnerable) → `dying` (TUNING.dyingTime, big explosion), lose life; respawn at ring centre-left with `invulnAfterDeath` (blink) — if lives 0 → `gameover`. Bomb (`bombs`, start 1, max 3, via tuna): kills everything but deathrat within `bombRadius`, big shake. Mine: when killed bursts 6 `ebullet`-like crumbs (speed 150, radius 4, life 1.5 s) outward; mines arm 1 s after launch; touching ship kills it. Combo: kills within 2 s chain (`×1..×5` multiplier on `KINDS.score`). Extra lives per TUNING. `deathrat` is spawned by sim-core at `waveT >= TUNING.deathRatAfter` (emit `sfx deathrat_warn`, `taunt`). Wave clear: `waveclear` for `TUNING.waveClearDelay`, bonus = 100×remaining-lives-ish (`wave*250`), then wave+1. Deterministic for same `(seed,input stream)`.

## 5. Events (`bus.emit(type, payload)`; types in `defs.EVENTS`)
`sfx {name,x?,y?}` · `music {name|null}` · `fx {type,x,y,opts?}` (types `FX_TYPES`; opts may hold `color, n, angle, speed, r`) · `shake {mag,dur}` · `flash {color,a,dur}` · `hitstop {ms}` · `popup {text,x,y,color?}` · `wave {n,name}` · `banner {text,sub?,dur}` · `score {score,delta,combo}` · `life {lives}` · `bombs {n}` · `combo {n,mult}` · `gameover {score}` · `pause {on}` · `taunt {text,dur}`. Sim emits, render/audio/ui subscribe. Audio listens to `sfx`/`music` only.

## 6. Art API (`src/art/vector.js`, owner art-vector)
Neon-vector style: bright strokes on dark, glow done by the renderer (`ctx.shadowBlur`/additive pass), sprites are path draw functions, **no bitmaps**. Exports:
`drawSprite(ctx, name, x, y, angle=0, scale=1, opts={})` for every name in `SPRITES` (`opts: {t (seconds, for animation), thrust:0..1 (colby flame), hurt:0..1 (white flash), blink:bool, glow:bool, color}`), `spriteRadius(name)` (matches `KINDS` r at scale 1, Colby ≈ `TUNING.ship.r`), `drawWallRect(ctx, x0,y0,x1,y1, t, opts)` (animated force-field rectangle with corner posts), `drawMouseHole(ctx, t)` (BOX decorated as a cheese wheel with mouse-hole arches, drawn inside BOX), `drawColbyPortrait(ctx, x, y, scale, t)` (large title-screen Colby, marbled orange/white, ears, whiskers), `drawLogo(ctx, cx, y, t)` ("OMEGA RATRACE" neon title with cheese holes). Colby: cat-head triangle ship with two ears, whiskers as thrust-reaction, cream marbled patches, tail flame behind. Mice: round body, big ears, tail; rat: angular & menacing with red eyes; commander: rat with crown/epaulettes; mine: Swiss wheel with holes pulsing when armed; deathrat: skull-rat, red. Must run in Node with a recording stub context (test with a mock ctx counting calls).

## 7. Render API (`src/render/renderer.js`, owner render; `particles.js`, `background.js`)
`createRenderer(canvas, { bus, settings }) → { draw(game, alpha, ui?), resize(), setCRT(on), shot() }`. Draws logical 800×450 scaled to fit canvas (letterbox, crisp, devicePixelRatio aware). Order: background (`background.js` `createBackground(seed)` → `{update(dt), draw(ctx,t)}` parallax stars + drifting cheese-moon + faint grid) → mouse hole + walls (flash hot-pink when something bounces) → pickups/enemies/ebullets → hairballs (with trails) → ship (blink while invulnerable, hidden while dying) → particles (`particles.js` `createParticles(bus)` → `{update(dt), draw(ctx), clear()}` subscribing to `fx` events: all `FX_TYPES`) → screen shake (`shake` events) → flash overlay → optional CRT pass (scanlines, vignette, slight chromatic aberration/bloom) via offscreen canvas → `ui.hud(ctx)` / `ui.screens(ctx)` callbacks supplied by main. Interpolate with `alpha` using `prev` positions if present, else raw. Hit-stop freezes sim for N ms (main loop handles; renderer just exposes nothing).

## 8. Audio API (`src/audio/audio.js`, owner audio)
`createAudio({ bus }) → { resume(), setVolume({master,sfx,music}), play(name), music(name|null), muted, setMuted(b) }`, self-subscribes to `sfx`/`music` bus events. WebAudio only; synthesize everything (noise bursts, FM, square/saw chip, simple step sequencer). Every name in `SFX` and `MUSIC` must exist. `sfx.js` exports `SFX_DEFS`/`renderSfx`; `music.js` exports `TRACKS` (loopable, ≥8 bars, distinct moods: title heroic/jaunty, wave_a driving minor with chip arps, wave_b faster, gameover sad, hiscore fanfare). Guard `AudioContext` (Node-importable, testable with an offline stub). `thrust` is a looping engine rumble controlled by repeated `sfx thrust` events (retrigger every ≤0.1 s while thrusting, auto-fade after 0.15 s without).

## 9. UI (`src/main.js`, `src/core/input.js`, `src/ui/*`, `index.html`, `style.css`, owner ui-shell)
Fixed-timestep loop (1/60, accumulator, hit-stop support), render interpolation. URL params: `?autostart=1` (skip title), `?seed=N`, `?wave=N`, `?bot=1` (autopilot plays; uses `src/sim/autopilot.js` `createAutopilot()` → `{ act(game) → input }`), `?debug=1` (FPS/entity count). Input (`core/input.js`): `createInput(target) → { poll() → input (see §4), dispose() }`: keyboard (←/→ or A/D rotate, ↑/W thrust, Space/Z fire, X/Shift bomb, P/Esc pause, M mute, C CRT, Enter select, F fullscreen), Gamepad API (left stick = `aim`+thrust when pushed, or dpad; A/RT fire, B/X bomb, Start pause), touch (on-screen: left virtual stick → `aim` + thrust magnitude; right FIRE and BOMB buttons; multi-touch; auto-detected, hidden on non-touch). States: title (Colby portrait + logo + attract demo driven by autopilot + hi-score table + "PRESS FIRE"), play, pause menu (resume/options/quit), options (volumes, CRT, autofire, mute), game over + 3-letter initials entry (localStorage via `core/settings.js`), HUD (`ui/hud.js` `drawHud(ctx,game,t)`: score, hi, lives as Colby icons, bomb yarn icons, wave number, combo ×N, taunt speech bubble, death-rat warning). Text via `ui/font.js` `drawText`. Responsive full-window canvas, pointer-lock-free, `touch-action:none`. Page is dark, centred, with a footer line linking to README/controls.

## 10. QA
`node tools/shot.mjs --url "/index.html?autostart=1&seed=1" --out out/shots/x.png --wait 1500` (headless Chrome screenshot; `--strict` fails on console errors). `node tools/check-imports.mjs` (every import resolves and exported). `tools/botplay.mjs` runs the autopilot headless over N seeds and reports waves/score/deaths. `npm test` stays green. Tracker: `npm run plan && npm run tracker` → http://127.0.0.1:4780/.
