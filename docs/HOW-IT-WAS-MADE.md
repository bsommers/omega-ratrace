# How it was made

Omega Ratrace was built by a swarm of AI agents (Claude models) coordinated by an orchestrator session, working in parallel on separate files in one repo. A human set the goal and reviewed; the agents wrote the code, tests, art scripts and docs. This page records how that worked and what went wrong, taken from `docs/swarm/reports/` and `docs/LEARNINGS.md`.

## The contract first

Before any agent started, `ARCHITECTURE.md` and `src/core/defs.js` fixed the shared contract: playfield size, constants, enemy kinds, event names, sprite and sound names, and which agent owns which files. Every agent was told to code against that contract, never edit a file it did not own, and list what it needed from others under "Requests" in its report. `tools/check-imports.mjs` then checks that every import resolves and is exported, which found drifting export names in about a second.

## The swarm

The manifest is `docs/swarm/SWARM.md`; each agent got a generated prompt in `docs/swarm/prompts/` and reported live progress to a small tracker (`tools/swarm-tracker`).

| Phase | Agent | Model tier | Job |
|---|---|---|---|
| 2 | sim-core | sonnet | Simulation core: game loop states, ship physics, shots, score |
| 2 | sim-enemies | sonnet | Enemy behaviours and the wave schedules |
| 2 | art-vector | sonnet | Vector sprites drawn with canvas paths |
| 2 | render | sonnet | Renderer, background, particles, CRT |
| 2 | audio | sonnet | WebAudio synthesis for effects and music |
| 3 | ui-shell | sonnet | App shell, input, HUD, screens |
| 3 | qa-bot | sonnet | Autopilot and bot harness |
| 4 | docs-site | haiku | First README, how-to-play, build notes |
| 4 | blender-art | sonnet | Blender scripts for the promo art |
| 5 | integrate-qa | sonnet | Integration tests and polish |
| 6 | vic-mode | sonnet | VIC-20 retro palette mode |
| 7 | release-prep | sonnet | Screenshots, README, site, release workflow |

## What shipped, with numbers

- 25 source files under `src/`, about 2,900 lines of JavaScript, no runtime dependencies, no image or audio files.
- 70 tests in 10 files, all passing (`npm test`).
- A single-file build of 86.8 KB (33.3 KB gzip).
- The autopilot (`?bot=1`) plays the game headless; in the integration QA run over seeds 1 to 6 it averaged wave 7.2 and always died eventually, with no NaN in any state.

## What went wrong, and the fixes

- **Test mocks, not game bugs.** Several early failures were in tests: a canvas mock without a default `globalAlpha` (NaN), tests attaching the event bus after the first wave event, tests with an empty wave schedule so the wave cleared itself.
- **Real bugs found by running things.** The ship lacked a state object, crashing the wall-bounce throttle. P and Esc emitted two events and toggled pause twice. The HUD banner overlapped the initials screen. Enemy pathing oscillated at box corners until corner waypoints and hysteresis were added.
- **Tuning by measurement.** The first autopilot ignored that shots inherit half the ship's velocity (average wave 3 to 4 after fixing the aim). A bigger dodge radius made it worse; sweeping parameters showed that small dodging and slow cruising won (average 3 to 7).
- **Docs written from guesses.** The first how-to-play guessed the gamepad mapping and included an invented link; the agent re-checked `src/core/input.js` and fixed both.
- **Blender surprises.** The default AgX view blew out the neon, a glass dome rendered opaque, and a cyan light tinted the orange cat. Each was fixed in the render scripts.
- **Temp files.** `tools/shot.mjs` defaults to the system temp directory; the swarm learned to point `SCRATCH` at a disk path.

## Known rough edges

Honest list from release prep: the "WAVE N" and "WAVE CLEAR" banners are still drawn when the game is paused or the options menu is open, so they overlap the menu title. The VIC-20 mode HUD text is small at 232x130 (the reports suggest a larger font scale). The mobile screenshot is a narrow viewport capture; touch buttons only appear on real touch devices and were not captured.

## Lessons

See `docs/LEARNINGS.md` and the per-agent reports in `docs/swarm/reports/`. The short version: a frozen contract plus an import checker lets agents work in parallel; run and look at everything; tune with a bot and numbers instead of guessing.
