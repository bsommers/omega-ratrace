# OMEGA RATRACE

![Zero assets](https://img.shields.io/badge/image%20%26%20audio%20files-0-purple)
![Dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen)

A 2026 remake of the 1981 arcade classic **Omega Race**, in the Colby Jack cat universe. You are **Colby**, a marbled orange-and-white cat, and *the cat is the spaceship*. Rats and mice launch out of the central Mouse Hole; you fly the ring corridor around it, bounce off the force-field walls, and shoot them down.

This is a remake inspired by Omega Race. It contains no original assets: no art, sounds, music or code from the 1981 game are used. Everything here is drawn with canvas paths, synthesized with WebAudio, or written from scratch.

![Omega Ratrace hero art](docs/site/img/hero.png)

## Features

- Newtonian flight: rotate, thrust and fire with real inertia. Walls are elastic force fields that bounce you back without damage.
- Ricochet shots: each hairball bounces off a wall once before it expires.
- Mouse Hole enemies: droid mice, chaser rats, slow Commander Cheddar, Swiss cheese mines, and the unkillable Death Rat that hunts you 42 seconds into a wave.
- Yarn bombs, tuna pickups, a x1 to x5 combo multiplier, and extra lives at 10,000 and 30,000 points.
- 24 hand-authored waves, then seeded procedural waves that keep escalating.
- Juice: particles, screen shake, hit-stop, glow, optional CRT scanlines, cat puns and taunts.
- Zero assets and zero runtime dependencies: plain ES modules, no bundler needed to play.
- Deterministic simulation (seeded RNG), so an autopilot can play headless (`?bot=1`).
- Keyboard, gamepad and touch input; persistent 8-entry high-score table; options menu.

## Controls

| Action | Keys |
|---|---|
| Rotate | Left/Right arrows or A/D |
| Thrust | Up arrow or W |
| Fire | Space or Z |
| Yarn bomb | X or Shift |
| Pause | P or Esc |
| Mute | M |
| CRT filter | C |
| VIC-20 retro mode | V |
| Select | Enter |
| Fullscreen | F |

Gamepad and touch controls work too. See [docs/HOW-TO-PLAY.md](docs/HOW-TO-PLAY.md) for the full rules and scoring.

## Quick start

- **From source:** needs Node 22 or newer and nothing else.
  ```sh
  npm start              # serves the game on http://localhost:4781
  npm test               # node:test suites
  npm run lint:imports   # every import resolves and is exported
  npm run build          # dist/web/ and dist/omega-ratrace.html (see docs/BUILD.md)
  ```
- **Single file:** after `npm run build`, open `dist/omega-ratrace.html` directly from disk. It is one self-contained HTML file.
- **Tracker:** `npm run plan && npm run tracker` opens the swarm tracker at http://127.0.0.1:4780/.

## Project layout

```
index.html style.css src/main.js   app shell and state machine
src/core/    defs (frozen constants), events, rng, settings, input
src/sim/     deterministic simulation: game, player, shots, enemies, waves, score, autopilot
src/art/     vector sprite drawing (canvas paths)
src/render/  renderer, background, particles
src/audio/   WebAudio synthesis: sfx, music
src/ui/      HUD, screens, menus, font
tools/       serve, shot (headless screenshots), build-web, check-imports, botplay
test/        node:test suites
docs/        how-to-play, architecture overview, build notes, Pages site (docs/site/)
```

Read [docs/ARCH-OVERVIEW.md](docs/ARCH-OVERVIEW.md) for how the modules fit together and [docs/BUILD.md](docs/BUILD.md) for the build and deploy steps.

## Credits

- Inspired by **Omega Race** (1981), the arcade game that this remake pays homage to. No original assets are reused.
- Part of the Colby Jack cat universe, alongside the sibling games catxzzon and duum/KÄSEKRIEG.
- Promo art (`docs/site/img/`) is rendered with Blender from the `tools/blender/` scripts. The game itself ships no images.
