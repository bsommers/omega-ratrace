# docs-site report

## What I built
- `README.md`: badges, features, controls, quick start, layout, credits (remake inspired by Omega Race, no original assets).
- `docs/HOW-TO-PLAY.md`: flight, enemies, scoring (combo x1 to x5, 2 s window, extra lives 10k/30k), lives, controls table (keyboard/gamepad/touch), options, URL params.
- `docs/ARCH-OVERVIEW.md`: principles, layer diagram, module table tied to real exports, per-frame data flow, tooling.
- `docs/BUILD.md`: commands, build outputs and measured sizes, checks, Pages assembly, local preview, troubleshooting.
- `.github/workflows/pages.yml`: test, build, assemble `_site/` (docs/site at root, `dist/web` at `/play/`, single file at `/omega-ratrace.html`), deploy. Permissions `contents: read` at top, `pages/id-token: write` on the deploy job only.
- `docs/site/index.html`: single static page, inline CSS, light/dark via prefers-color-scheme, og/twitter meta, controls table, quick rules.
- `docs/site/img/shot-title.png`, `docs/site/img/shot-play.png`: headless screenshots from `tools/shot.mjs` of the running game.

## Verification evidence
- `npm test`: 35 pass, 0 fail.
- `node tools/build-web.mjs`: esbuild bundle; `app.js` 78.3 KB (29.5 KB gz), `omega-ratrace.html` 78.9 KB (30.0 KB gz).
- `node tools/check-imports.mjs`: 24 files, 0 errors.
- `sh tools/smoke_web.sh`: `SMOKE_WEB OK`, `--strict` no console errors.
- Pages preview assembled in `/datanapps/pages-preview`; landing page screenshot at 1280 wide renders; at 390 wide `scrollWidth` = 390 (no horizontal scroll).
- Screenshots read and checked: title screen shows attract demo and hi-score table; play shot shows Colby, enemies, hairballs, lives, wave 1.
- Not verified: the Pages workflow itself has not run in GitHub Actions (no remote configured).

## Deviations from the contract
- README has no absolute Pages or CI badge URLs: the repo has no git remote, so the owner/URL is unknown. Add them once a remote exists.
- No LICENSE badge: no license file exists in the repo.
- Landing page HUD figure was dropped (the play shot already shows the HUD).

## Mistakes I made and how I fixed them
- First draft had gamepad mapping guessed (select on A, invert setting). Checked `src/core/input.js` `readPad` and corrected HOW-TO-PLAY; removed invert and title-screen options path from docs.
- First draft had a fake GitHub search link on the landing page. Replaced with a plain pointer to `docs/HOW-TO-PLAY.md`.

## Learnings for a future agent
- `shot.mjs` defaults its scratch dir to `os.tmpdir()`, which is `/tmp` here. Set `TMPDIR` and `SCRATCH` to `/datanapps/...` before running it.
- The first gameplay shot had no visible ship (captured during a respawn/death). Taking the shot after an intro wait with a few inputs gave a clean frame.
- `tools/build-web.mjs` writes to `dist/` in the repo (gitignored), not to an external directory.

## Requests for other modules
- ui-shell: the title screen footer reads "O OPTIONS", but `src/core/input.js` has no `KeyO` binding. Either bind O to options or fix the hint. Docs currently say options are reached from the pause menu only.
- qa-bot: none. `tools/botplay.mjs` exists but was not run by this agent.
