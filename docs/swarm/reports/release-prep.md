# release-prep report

## What I built
- `LICENSE` (Apache-2.0, copied from catxzzon, "Copyright 2026 Bill Sommers" in the appendix; name inferred from the bsommers GitHub handle, adjust if wrong).
- Screenshots in `docs/site/img/`: title, wave1, wave8, vic, pause, options, gameover (initials), mobile (844x390 narrow window), bot-play.gif (24 frames, 470 KB, ffmpeg). Removed the old shot-play/shot-title.
- README rewritten (badges, hero, screenshot table, features incl. VIC, controls, quick start, layout, how it was made, license). `docs/HOW-IT-WAS-MADE.md` new.
- HOW-TO-PLAY (VIC section, options, `?vic=1`), ARCH-OVERVIEW (vic.js, test count), BUILD (sizes, port, Releases) updated.
- `docs/site/index.html`: 9 figures, VIC row, download/source links, absolute OG/Twitter image, canonical, favicon, apple-touch-icon.
- `.github/workflows/release.yml`, `CHANGELOG.md` (0.1.0), `package.json` version 0.1.0 (it already was).
- `test/links.test.mjs`: every relative link/image in README, CHANGELOG, docs/*.md and the site resolves (negative-tested).

## Verification evidence
- npm test: 70 pass, 0 fail (10 files). check-imports: 25 files, 0 errors. build: 86.8 KB html (33.3 KB gzip), app.js 84.7 KB.
- tools/smoke_web.sh: SMOKE_WEB OK. All shots ran with "errors": []. Each shot viewed once.

## Deviations from the contract
- None. Touched only owned files plus test/links.test.mjs.

## Mistakes I made and how I fixed them
- Docs said `npm start` serves on 4781; package.json uses 4796 (serve.mjs alone defaults to 4781). Fixed in README, BUILD, site.
- Options and pause shots first overlapped the wave banner; options retaken from the title screen. Pause still overlaps (see Requests).

## Learnings for a future agent
- `window.__omega.screens.setMode('options')` / `.pauseGame()` / `.onGameOver(score)` via `--eval` give clean menu shots; `--frames N --interval ms` writes f-001.png... for GIFs.
- Headless shots have no touch, so the "mobile" shot is only a narrow viewport.

## Requests for other modules
- ui-shell/render: the "WAVE N" / "WAVE CLEAR" banner is drawn over the pause and options menus; hide it when mode is pause/options.
- vic-mode: HUD text is tiny at 232x130; the large red Mouse Hole blob in VIC mode looks odd (palette quantisation of the glow fill).
