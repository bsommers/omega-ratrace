# Changelog

## 0.1.1 - 2026-11-20

- Pressing O during play now pauses and opens Options (it already worked on the title screen); O in the pause menu opens Options too.
- VIC-20 mode: the background cheese-moon and stars no longer quantise into a red blob (plain black backdrop), the HUD yarn-bomb icon is a solid yellow ball, and the wave banner scales to fit the screen.
- Wave banner, popups and taunts are hidden while paused or in Options.

## 0.1.0 - 2026-11-20

First release.

- Omega Race style play: Newtonian flight, elastic force-field walls, ricochet hairballs, yarn bombs, tuna pickups, x1 to x5 combo, extra lives at 10,000 and 30,000.
- Enemies from the central Mouse Hole: droid mice, chaser rats, Commander Cheddar, Swiss cheese mines, and the Death Rat at 42 seconds into a wave.
- 24 hand-authored waves, then seeded procedural waves.
- VIC-20 retro mode (V key, options row, `?vic=1`): 232x130, 16-colour VIC-I palette.
- Zero image or audio files; all art is canvas paths and all sound is WebAudio synthesis. Zero runtime dependencies.
- Keyboard, gamepad and touch input; options menu; persistent top-8 high-score table.
- Deterministic simulation with an autopilot (`?bot=1`).
- Builds: minified bundle and a single-file `omega-ratrace.html` (86.8 KB, 33.3 KB gzip).
- 70 tests across 10 files; GitHub Pages and release workflows.
