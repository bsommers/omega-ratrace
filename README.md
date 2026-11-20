# OMEGA RATRACE

[![Play](https://img.shields.io/badge/play-in%20browser-f5a623)](https://bsommers.github.io/omega-ratrace/play/)
[![Pages](https://github.com/bsommers/omega-ratrace/actions/workflows/pages.yml/badge.svg)](https://github.com/bsommers/omega-ratrace/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
![Dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen)
![Assets](https://img.shields.io/badge/image%20%26%20audio%20files-0-purple)

**Play in your browser: https://bsommers.github.io/omega-ratrace/play/** (site: https://bsommers.github.io/omega-ratrace/, single file: [omega-ratrace.html](https://bsommers.github.io/omega-ratrace/omega-ratrace.html))

A 2026 remake of the 1981 arcade classic **Omega Race**, in the Colby Jack cat universe. You are **Colby**, a marbled orange-and-white cat, and *the cat is the spaceship*. Rats and mice launch out of the central Mouse Hole; you fly the ring corridor around it, bounce off the force-field walls, and shoot them down.

This is a remake inspired by Omega Race. It contains no original assets: no art, sounds, music or code from the 1981 game are used. Everything here is drawn with canvas paths, synthesized with WebAudio, or written from scratch.

![Omega Ratrace hero art](docs/site/img/hero.png)

| | |
|---|---|
| ![Title](docs/site/img/title.png) | ![Wave 1](docs/site/img/wave1.png) |
| Title screen | Wave 1, played by the bot |
| ![Wave 8](docs/site/img/wave8.png) | ![VIC-20 mode](docs/site/img/vic.png) |
| Wave 8 with a combo | VIC-20 mode (`V`) |
| ![Pause](docs/site/img/pause.png) | ![Options](docs/site/img/options.png) |
| Pause menu | Options |
| ![High score](docs/site/img/gameover.png) | ![Narrow window](docs/site/img/mobile.png) |
| Initials entry | Narrow window (844x390) |

![Bot playing](docs/site/img/bot-play.gif)

## Features

- Newtonian flight: rotate, thrust and fire with real inertia. Walls are elastic force fields that bounce you back without damage.
- Ricochet shots: each hairball bounces off a wall once before it expires.
- Mouse Hole enemies: droid mice, chaser rats, slow Commander Cheddar, Swiss cheese mines, and the unkillable Death Rat that hunts you 42 seconds into a wave.
- Yarn bombs, tuna pickups, a x1 to x5 combo multiplier, and extra lives at 10,000 and 30,000 points.
- 24 hand-authored waves, then seeded procedural waves that keep escalating.
- Hull and difficulty: Colby takes several hits per life (HARD 3, NORMAL 5, EASY 8, KITTEN 13); pick it in Options or with `?difficulty=hard|normal|easy|kitten`.
- VIC-20 retro mode (press `V`): the whole game redrawn at 232x130 in the 16-colour VIC-I palette with hard pixel edges.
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
  npm start              # serves the game on http://localhost:4796 (set PORT to change it)
  npm test               # node:test suites
  npm run lint:imports   # every import resolves and is exported
  npm run build          # dist/web/ and dist/omega-ratrace.html (see docs/BUILD.md)
  ```
- **Single file:** after `npm run build`, open `dist/omega-ratrace.html` directly from disk. It is one self-contained HTML file.
- **Release build:** the `v*` tag workflow attaches `omega-ratrace-<version>.html` and `SHA256SUMS` to a GitHub Release.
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
docs/        how-to-play, architecture overview, build notes, how it was made, swarm reports, Pages site (docs/site/)
.github/     pages.yml (site + game) and release.yml (tag builds)
```

Read [docs/ARCH-OVERVIEW.md](docs/ARCH-OVERVIEW.md) for how the modules fit together and [docs/BUILD.md](docs/BUILD.md) for the build and deploy steps.

## How it was made

Built by a swarm of AI agents working in parallel against a frozen contract (`ARCHITECTURE.md`, `src/core/defs.js`), then integrated and tested by an orchestrator. The story, with what went wrong, is in [docs/HOW-IT-WAS-MADE.md](docs/HOW-IT-WAS-MADE.md); lessons are in [docs/LEARNINGS.md](docs/LEARNINGS.md) and per-agent reports are in `docs/swarm/reports/`. Test and size numbers at v0.1.0: 70 tests passing, single file 86.8 KB (33.3 KB gzip), 25 source files.

More: [HOW-TO-PLAY](docs/HOW-TO-PLAY.md), [ARCH-OVERVIEW](docs/ARCH-OVERVIEW.md), [BUILD](docs/BUILD.md), [CHANGELOG](CHANGELOG.md).

## Credits

- Inspired by **Omega Race** (1981), the arcade game that this remake pays homage to. No original assets are reused.
- Part of the Colby Jack cat universe, alongside the sibling games catxzzon and duum/KÄSEKRIEG.
- Promo art (`docs/site/img/`) is rendered with Blender from the `tools/blender/` scripts. The game itself ships no images.

## License

[Apache-2.0](LICENSE).
