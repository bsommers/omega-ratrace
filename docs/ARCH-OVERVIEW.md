# Architecture Overview

This is a short tour of how Omega Ratrace is put together. The binding contract is [ARCHITECTURE.md](../ARCHITECTURE.md) at the repo root; this document describes what is actually in the tree and links each part to its module.

## Principles

- **Zero assets, zero dependencies.** Sprites are canvas paths drawn by `src/art/vector.js`. Sound and music are synthesized with WebAudio in `src/audio/`. There is no bundler needed to play: `index.html` loads `src/main.js` as an ES module.
- **Deterministic simulation.** All randomness in the simulation comes from a seeded RNG (`game.rng`, `src/core/rng.js`). The same seed and the same inputs give the same run, which is what lets the autopilot play headless and makes tests repeatable.
- **Simulation is pure.** `src/core`, `src/sim` and `src/art` import in Node with no DOM. Only `src/main.js`, `src/render`, `src/audio` and `src/ui` touch the browser.
- **Communication by events.** The simulation never calls the renderer, audio or HUD. It emits events on a bus (`src/core/events.js`), and the presentation layers subscribe. The event types are listed in `defs.EVENTS`.
- **Frozen contract.** `src/core/defs.js` holds the shared constants (playfield size, tuning, enemy kinds, palette, sprite, sound and event names). It is read-only for every module.

## Layers

```
            +-----------------------------------------------+
            | src/main.js  (app shell, state machine,        |
            |   fixed-timestep loop, URL options)            |
            +-----------+-----------------------+-----------+
                        | poll()                | render / play
            +-----------v-----------+   +-------v-----------------------+
            | src/core/input.js     |   | src/render/  renderer,        |
            | keyboard, gamepad,    |   |   background, particles       |
            | touch -> input state  |   | src/ui/  hud, menus, font     |
            +-----------+-----------+   | src/audio/  audio, sfx, music |
                        | input         +-------^-----------------------+
            +-----------v-----------+           | bus events
            | src/sim/  game.js     +-----------+
            |   player, shots,      |  (sfx, fx, shake, score, wave, ...)
            |   enemies, waves,     |
            |   score, autopilot    |
            +-----------+-----------+
                        | draws with
            +-----------v-----------+
            | src/art/vector.js     |
            +-----------------------+
   src/core/{defs,events,rng,settings}.js is shared by all layers.
```

Each layer depends only on the layers below it and on `src/core`. The simulation depends on nothing above it.

## Modules

| Path | Role |
|---|---|
| `index.html`, `style.css` | Page shell: a single full-window canvas and a footer. |
| `src/main.js` | Boots the game, runs the fixed 1/60 s timestep with an accumulator, interpolates rendering, reads URL options (`autostart`, `seed`, `wave`, `bot`, `debug`, `vic`). |
| `src/core/defs.js` | Frozen constants: `W=800`, `H=450`, the central `BOX`, `TUNING`, `KINDS`, `PALETTE`, `SPRITES`, `SFX`, `MUSIC`, `EVENTS`, `FX_TYPES`, `TAUNTS`. |
| `src/core/events.js` | Tiny synchronous event bus. |
| `src/core/rng.js` | Seeded random number generator. |
| `src/core/settings.js` | Settings and high-score table, persisted to `localStorage` through a storage object. Keeps the top 8 scores. |
| `src/core/input.js` | Turns keyboard, gamepad and touch into one input state per frame. |
| `src/sim/game.js` | `createGame(opts)` returns the game object `g`. `g.update(dt, input)` advances one tick: states (intro, play, waveclear, dying, gameover), spawning, collisions, bombs, pickups. |
| `src/sim/player.js` | Ship physics: rotation, thrust, drag, wall bounce, death and respawn. |
| `src/sim/shots.js` | Player hairballs (ricochet once) and enemy cheese pellets. |
| `src/sim/enemies.js`, `src/sim/waves.js` | Enemy behaviours (`BEHAVIORS`) and the wave schedules (24 hand-authored, then procedural). |
| `src/sim/score.js` | Scoring, the combo chain (up to x5), extra lives. |
| `src/sim/autopilot.js` | `createAutopilot()` returns `{ act(game) -> input }`. Used by the attract-mode title screen and `?bot=1`. |
| `src/art/vector.js` | `drawSprite`, `drawWallRect`, `drawMouseHole`, `drawColbyPortrait`, `drawLogo`. |
| `src/render/renderer.js` | `createRenderer(canvas, {bus, settings})`. Draws the playfield each frame from the game state; reads the CRT setting. |
| `src/render/vic.js` | VIC-20 mode: 16-colour VIC-I palette, nearest-colour lookup table, 232x130 low-res target. The renderer draws the scene there, quantises it, and upscales it with nearest-neighbour. Toggled by `settings.vic`, the V key or `?vic=1`. |
| `src/render/background.js` | Seeded backdrop behind the playfield. |
| `src/render/particles.js` | Particle pool for `fx` events, capped at `MAX_PARTICLES = 1500`. |
| `src/audio/audio.js` | `createAudio({bus, ctxFactory})`. Plays `sfx` and `music` events; mute and volumes come from settings. |
| `src/audio/sfx.js`, `src/audio/music.js` | Synthesized effects and looping music. |
| `src/ui/hud.js`, `src/ui/menus.js`, `src/ui/font.js` | HUD (score, lives, bombs, wave, combo), title, pause, options, game-over and initials screens; bitmap font (`font.js` is frozen). |

## Data flow for one frame

1. `main.js` calls `input.poll()` to get this frame's input state.
2. `main.js` calls `game.update(dt, input)` zero or more times on the fixed timestep.
3. Inside `update`, the simulation changes entities and emits events: `sfx`, `fx`, `shake`, `score`, `combo`, `life`, `bombs`, `wave`, `banner`, `popup`.
4. The renderer, particles, audio and HUD handle those events and draw the current state. Rendering interpolates between the last two ticks for smooth motion.
5. The state machine in `main.js` switches between title, play, pause, options, game over and initials entry.

## Module boundaries

Each module has one owner in the swarm that built it. Ownership is in the layout section of `ARCHITECTURE.md`. The simulation never imports rendering or audio code, and rendering never mutates the simulation. This keeps the simulation testable in Node (`test/sim-core.test.mjs`, `test/sim-enemies.test.mjs`).

## Testing and tooling

- `npm test` runs the `node:test` suites in `test/` (70 tests in 10 files at v0.1.0).
- `npm run lint:imports` (`tools/check-imports.mjs`) checks that every import resolves and that the named export exists.
- `tools/shot.mjs` drives headless Chrome for screenshots and smoke tests; `--strict` fails on console errors.
- `tools/botplay.mjs` runs the autopilot over many seeds and reports waves, score and deaths.
- `tools/build-web.mjs` produces the minified web build and a single-file HTML. See [BUILD.md](BUILD.md).

## Where to change what

- A new enemy: add its entry to `KINDS` and `BEHAVIORS` (a contract change, record it in your report), then the wave schedule in `waves.js`.
- A new sound: add the name to `SFX`, then synthesize it in `sfx.js`.
- A new visual: draw it in `vector.js` or `renderer.js`; do not add image files.
- A new rule: change `game.js` or the owning sim module, and add a test in `test/`.
