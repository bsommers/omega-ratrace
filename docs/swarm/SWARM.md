# Swarm manifest — <project>

Single source of truth for the agent swarm. `node <tracker>/bin/swarm-plan.mjs` turns this file into
`docs/swarm/prompts/<id>.md` (preamble + task + role appendix) and `.tracker/plan.json`.
Agent header: `## id | model | phase | role | Name`, then an `owns:` line, then the task.
Spawn each agent with: "Read {{root}}/docs/swarm/prompts/<id>.md and execute it exactly."


## @meta
project: Omega Ratrace (2D)
tagline: Vic-20 Omega Race remade in 2026. Colby the cat vs the rats of the Mouse Hole.

## @preamble
You are subagent `{{id}}` ({{name}}) in a parallel swarm building **Omega Ratrace** in `{{root}}`. Model tier: {{model}}.

Rules:
1. `ARCHITECTURE.md` and `src/core/defs.js` is the binding contract. Read only what your task needs: list the
   sections (`grep -n '^## ' ARCHITECTURE.md`), Read those with offset/limit, grep shared files instead of reading them whole.
2. You own ONLY: {{owns}}. Besides those you may write your tests under `test/`, your report, and scratch output.
   Other agents are writing other modules **right now**: their files may be missing or half-written. Code against the
   contract, guard with fallbacks, never edit a file you do not own; list what you need under "Requests" in your report.
3. Progress reporting (drives a live dashboard): first `node <tracker>/bin/track.mjs {{id}} start "<plan in a few words>"`;
   then `track.mjs {{id}} progress <pct> "<what just landed>"` at 4 or more milestones; finally
   `track.mjs {{id}} done "<one-line result>"` (or `blocked` / `failed` with the reason). Run from {{root}} or set TRACKER_ROOT.
4. Verify for real before claiming done: run it, test it, look at it. Report failures honestly.
5. If you must wait for another agent's file, poll (`for i in $(seq 90); do [ -f <path> ] && break; sleep 10; done`),
   then proceed with a fallback if it still is not there.
6. Finish by writing `docs/swarm/reports/{{id}}.md` with sections: **What I built** · **Verification evidence** ·
   **Deviations from the contract** · **Mistakes I made and how I fixed them** · **Learnings for a future agent** ·
   **Requests for other modules**. Report shared-library defects here too, do not only work around them.
7. Keep chat output minimal (status lines only). Final reply: 8 lines max.
8. Save work to disk early and often; the swarm can be interrupted by usage limits. If your owned files already exist,
   you are RESUMING: inspect them and continue instead of starting over.
9. Install no new dependencies. No git commands unless told. Never kill processes you did not start.
10. Context budget — your whole context is re-sent on every tool call, so keep it small: read files with offset/limit
    or grep, never whole large files; pipe command output through `tail`/`grep` (40 lines max); look at an image only
    when you will act on it (about 6 in total; prefer numeric checks); never re-read a file you just wrote.
11. Checkpoints — keep `docs/swarm/progress/{{id}}.md` (30 lines max: **Done** · **Next steps, in order** ·
    **Gotchas** · **Commands to verify**) and update it at every milestone. If it exists when you start, you are a fresh
    agent continuing the job: read it first, trust it, do not re-derive. After about 25 tool calls, or at a milestone with
    substantial work left, update the checkpoint and END your turn with a last line `CONTINUE: <next step>`. Only write
    the report and call `track.mjs ... done` when the whole task is finished.
12. Stamp times with `date -u`; never type a timestamp.

Your task:


## sim-core | sonnet | p2 | sim | Sim core
owns: src/sim/game.js, src/sim/player.js, src/sim/shots.js, src/sim/score.js, test/sim-core.test.mjs
Implement ARCHITECTURE.md §4 exactly: `createGame`, ship physics (rotate/aim, inertial thrust, wall+BOX bounce via `g.wallBounce`), hairballs with ricochet, enemy bullets, collisions (circle), bombs, lives/score/combo/extra lives, wave flow with `buildWave` imported from `./waves.js` (sim-enemies owns it; guard a missing module with a tiny built-in fallback wave) and `BEHAVIORS` from `./enemies.js` (guard missing). Pickup `tuna`, Death Rat timer. Emit every bus event in §5. Deterministic. Tests with node:test (deterministic replay, bounce, ricochet, death/respawn, wave clear with a stub behaviour set).

## sim-enemies | sonnet | p2 | sim | Enemies and waves
owns: src/sim/enemies.js, src/sim/waves.js, test/sim-enemies.test.mjs
Implement the `BEHAVIORS` (mouse, rat, commander, mine, deathrat, tuna) per ARCHITECTURE.md §4 and `buildWave(n, rng)` in waves.js: 20+ distinct escalating waves then procedural scaling (mixes of mouse packs, chaser rats, commanders firing cheese-pellet bursts aimed with lead, mines, with launches staggered from the Mouse Hole; wave n always beatable). Mice chase with wall-aware steering and slight flocking. Tune speeds from `KINDS`. Test with a minimal fake game object (the real `game.js` is written in parallel; code against the §4 API only).

## art-vector | sonnet | p2 | art | Neon vector art
owns: src/art/vector.js, tools/art-sheet.mjs, test/art-vector.test.mjs
Implement ARCHITECTURE.md §6: all sprites, wall rect, mouse hole, Colby portrait, logo. Cute-but-neon: Colby is a marbled orange/white cat (Colby Jack cheese colours) with expressive ears and whiskers; mice and rats are charming but readable at 22px. Create `tools/art-sheet.mjs` that renders a contact sheet PNG of every sprite (use headless Chrome through `tools/shot.mjs` on a tiny `out/art-sheet.html` you generate) into `out/previews/art-sheet.png`. Look at it twice at most and refine. Test with a mock ctx.

## render | sonnet | p2 | render | Renderer, particles, CRT
owns: src/render/renderer.js, src/render/particles.js, src/render/background.js, test/render.test.mjs
Implement ARCHITECTURE.md §7. Import sprites from `../art/vector.js` (art-vector writes it in parallel; guard with a rectangle fallback if missing). Particles: crumbs (cheese), sparks, rings, thrust flame puffs, confetti, launch swirls, with pooling and a hard cap of 1500. CRT pass: scanlines + vignette + subtle bloom/chromatic fringe, toggled by `setCRT`. Screen shake and flash. Test with a mock canvas ctx.

## audio | sonnet | p2 | audio | WebAudio synth
owns: src/audio/audio.js, src/audio/sfx.js, src/audio/music.js, tools/sfx-wav.mjs, test/audio.test.mjs
Implement ARCHITECTURE.md §8: every name in `SFX` and `MUSIC` of `src/core/defs.js`. Chiptune-vs-vector flavour: sawtooth thrust rumble, zappy hairball, rubbery wall bounce (pitch-bent sine), squeaks for mouse deaths, cat meows for pickups/extra life. Offline-renderable tracks so `tools/sfx-wav.mjs` can dump WAVs to out/ for a numeric sanity check (non-silent, no clipping).

## ui-shell | sonnet | p3 | ui | App shell, input, HUD, screens
owns: index.html, style.css, src/main.js, src/core/input.js, src/ui/hud.js, src/ui/screens.js, src/ui/menus.js, test/ui-shell.test.mjs
Implement ARCHITECTURE.md §9 and wire every module (`sim/game`, `sim/autopilot`, `render/renderer`, `art/vector`, `audio/audio`) via the contracts. Keyboard + gamepad + touch controls, title with attract demo, pause/options, game over with initials, hi-score table, fullscreen, responsive. Missing sibling modules at start: poll for them, then wire. Verify with `tools/shot.mjs --strict` screenshots of title, play, pause, gameover.

## qa-bot | sonnet | p3 | qa | Autopilot and bot harness
owns: src/sim/autopilot.js, tools/botplay.mjs, test/autopilot.test.mjs
Autopilot `createAutopilot({skill})` → `{act(game)}` returning the §4 input: orbit the ring, aim with lead at nearest threat, dodge mines/bullets, avoid wall-camping, collect tuna. `tools/botplay.mjs --seeds 1-6 --maxSeconds 240` runs the real sim headless and reports waves reached, score, deaths; tune until the bot clears wave 5+ on most seeds yet still dies sometimes (tests: determinism, never NaN). Find sim bugs: report them in your report under Requests, do not edit sim files.

## docs-site | haiku | p4 | docs | README, how-to-play, build
owns: README.md, docs/HOW-TO-PLAY.md, docs/ARCH-OVERVIEW.md, docs/BUILD.md, docs/site/, .github/workflows/pages.yml
Write README (style of ~/src/fun/catxzzon/README.md: badges, features, controls, quick start, layout, credits; state that it is a remake inspired by 1981 Omega Race with no original assets), HOW-TO-PLAY, ARCH-OVERVIEW, BUILD, and a small static GitHub Pages site under docs/site (index.html using screenshots from docs/site/img produced by `tools/shot.mjs` once the game runs; if it does not run yet, poll for src/main.js up to 15 minutes). Keep claims verifiable.

## blender-art | sonnet | p4 | art | Blender promo art
owns: tools/blender/, docs/site/img/hero.png, docs/site/img/favicon.png, docs/site/img/og.png
Use Blender (`blender -b -P script.py`, v5.x at /snap/bin/blender; see ~/src/fun/game-factory/examples/ratops/blender for builders) to render promo art: a low-poly Colby cat in a spacesuit-ship chased by cartoon mice around a glowing cheese-wheel arena, neon palette matching `PALETTE` in defs.js. Output hero.png (1600x900), og.png (1200x630) and favicon.png (128x128). Render output/temp goes under /datanapps/claude-tmp, never /tmp. EEVEE only, <=3 minutes per render. The game itself stays asset-free; these images are for README/site only.

## integrate-qa | sonnet | p5 | qa | Integration and polish
owns: test/integration.test.mjs, docs/swarm/reports/integrate-qa.md
Run `node tools/check-imports.mjs`, `npm test`, `node tools/botplay.mjs`, and `tools/shot.mjs --strict` screenshots (title, wave 1, wave 8, gameover) and `tools/smoke_web.sh` after `npm run build`. Triage failures to owning modules; you may fix trivial cross-module wiring/typo bugs in any file with a minimal diff (record each in your report). Add test/integration.test.mjs running the full sim headlessly with the bot for 5 seeds without errors/NaN. Final reply: pass/fail list.

## vic-mode | sonnet | p6 | render | VIC-20 retro palette mode
owns: src/render/vic.js, src/render/renderer.js, src/core/settings.js, src/core/input.js, src/ui/screens.js, src/ui/menus.js, src/main.js, test/vic-mode.test.mjs
Add a VIC-20 retro mode (orchestrator authorises editing the otherwise-frozen `settings.js`: add boolean `vic`, default false, sanitised). Renderer `setVic(on)`: render the scene to a low-res offscreen canvas (e.g. 200x112 or 232x130, nearest-neighbour upscaled, no smoothing), no glow/CRT blur, then quantise every pixel to the 16-colour VIC-20 VIC-I palette (black, white, red, cyan, purple, green, blue, yellow, orange, light orange, pink, light cyan, light purple, light green, light blue, light yellow; use the standard NTSC/PAL values) via a precomputed nearest-colour LUT; optional faint scanline off by default. Pixel font/HUD go through the same path. Toggle: key V, an Options menu row "VIC-20 MODE", and `?vic=1` URL param; persists in settings. Keep normal mode untouched and 60 fps. Tests: LUT correctness (each palette entry maps to itself, no NaN), settings sanitising. Verify with `tools/shot.mjs --strict` screenshots (`?autostart=1&vic=1&seed=1`), look at one. Update README controls table and docs/HOW-TO-PLAY.md with the V key (small edit). Run `npm test` and `node tools/check-imports.mjs`.

## release-prep | sonnet | p7 | docs | Release polish
owns: README.md, LICENSE, CHANGELOG.md, docs/, .github/workflows/, docs/site/, package.json (version only), out/shots/
Prepare v0.1.0. Repo will be github.com/bsommers/omega-ratrace; Pages at https://bsommers.github.io/omega-ratrace/ (game at /play/, single file /omega-ratrace.html). (1) Add Apache-2.0 LICENSE (copy ~/src/fun/catxzzon/LICENSE, fix names). (2) Capture good screenshots with `tools/shot.mjs` (scratch under /datanapps/claude-tmp): title, wave 1 action (`?bot=1&autostart=1`, wait for enemies + particles), wave 8, pause, options, game over/initials, VIC mode (`?vic=1`), plus a mobile-width touch layout if feasible; save as docs/site/img/*.png, view each once and retake bad ones. Optionally an animated GIF/APNG of the bot playing only if easily done with tools already installed (ffmpeg/ImageMagick). (3) Rewrite README in the style of ~/src/fun/catxzzon/README.md: real badges (Play, Pages CI, License, deps 0, assets 0 pointing at bsommers/omega-ratrace), hero + screenshot table, features incl. VIC-20 mode, controls incl. V, quick start, project layout, how it was made (swarm, link docs/HOW-IT-WAS-MADE.md which you write from docs/swarm/reports + docs/LEARNINGS.md facts, honest), credits, license. (4) Update docs/HOW-TO-PLAY, ARCH-OVERVIEW, BUILD for VIC mode and final layout; keep numbers verifiable (run npm test, build size). (5) Update the Pages site docs/site/index.html with screenshots, VIC-mode shot, download links, OG tags using img/og.png, favicon. (6) Add .github/workflows/release.yml (on tag v*: npm test, build, upload dist/omega-ratrace.html as omega-ratrace-<ver>.html plus SHA256SUMS via `gh release create --generate-notes`; model on ~/src/fun/catxzzon/.github/workflows/release.yml minus desktop packaging). (7) CHANGELOG.md for 0.1.0; set package.json version 0.1.0. (8) Verify: npm test, check-imports, `node tools/build-web.mjs`, tools/smoke_web.sh, and that every relative link/image in README and docs/site resolves (script it). Do NOT run git or gh.

## hull-difficulty | sonnet | p8 | sim | Hull hits and difficulty levels
owns: src/sim/game.js, src/sim/player.js, src/sim/score.js, src/core/defs.js, src/core/settings.js, src/ui/hud.js, src/ui/screens.js, src/ui/menus.js, src/main.js, src/render/renderer.js, test/hull-difficulty.test.mjs, test/sim-core.test.mjs, test/ui-shell.test.mjs, README.md, docs/HOW-TO-PLAY.md, CHANGELOG.md
Orchestrator authorises editing the otherwise-frozen defs.js/settings.js. Today any enemy/ebullet/mine contact kills Colby (one life). Make Colby sturdier: a per-life HULL of N hits. Difficulty levels (setting `difficulty`, sanitised, persisted): HARD=3, NORMAL=5 (default), EASY=8, KITTEN=13 hull hits (define `DIFFICULTY` table in defs.js: id, label, hull). `createGame({..., hull})` reads it (main passes the setting). A damaging contact costs 1 hull, grants ~1.2 s invulnerability (blink/flash, reuse `invuln`), small knockback away from the source, `sfx hit`, shake, `fx spark`, emits a `hull` bus event `{hull,max}` (add 'hull' to EVENTS) and destroys the contact enemy only if it is a bullet/mine/crumb (mice/rats survive and bounce off). Hull 0 → existing death/respawn flow (lives unchanged, hull refills to max on respawn); the Death Rat does 2 hull per hit. Tuna also restores 1 hull (cap max). HUD: a hull bar of N segments (cheese-wedge pips) next to lives, readable in VIC mode too; flashes red at 1 left. Options menu row "DIFFICULTY: NORMAL (5 HITS)" cycles values; also shown on the title screen; `?difficulty=hard|normal|easy|kitten` URL param overrides. Autopilot/bot tests must still pass (botplay uses NORMAL by default; run `node tools/botplay.mjs --seeds 1-6` for HARD and KITTEN and note average waves in your report). Tests: hull decrement, i-frames, death at 0, refill on respawn, tuna heal, each difficulty's hit count, settings sanitise. Update README controls/features, HOW-TO-PLAY, and CHANGELOG (new "Unreleased" section). Run npm test, node tools/check-imports.mjs, and a strict screenshot of the HUD in normal and VIC mode (view one). No git/gh.
