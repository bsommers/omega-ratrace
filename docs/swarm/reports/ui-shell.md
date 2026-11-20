# ui-shell report

## What I built
- `src/core/input.js`: keyboard, Gamepad (stick aim+thrust, dpad, A/B/Start), touch overlay (stick, FIRE, BOMB, pause; shown on first touch). `onAction()` delivers discrete UI actions.
- `src/ui/hud.js` (`createHud(bus)`, `drawHud`), `menus.js`, `screens.js` (title / play / pause / options / initials / gameover state machine, hi-score table).
- `src/main.js`: fixed 1/60 loop, hit-stop, attract demo (autopilot on a separate bus, only fx/shake/flash forwarded), URL params (autostart, seed, wave, bot, debug), music per wave, auto-pause on blur, fullscreen, resize -> renderer.resize(), audio.resume() on first gesture.
- `index.html`, `style.css`, `test/ui-shell.test.mjs` (10 tests).

## Verification evidence
- `npm test` 49 pass; `check-imports` 0 errors; shot.mjs --strict (title, play+bot, pause, initials, gameover) no console errors; browser eval drove play -> gameover -> initials -> table -> title.

## Deviations from the contract
- `drawHud(ctx,game,t,state?)` takes optional state; banner/popup/taunt need the bus, so use `createHud(bus)`.
- Input poll() has no `pause`; pause arrives as an action and main sets `input.pause` on game.update.

## Mistakes I made and how I fixed them
- P/Esc emitted both 'pause' and 'back' (double toggle); now only 'pause'. HUD banner overlapped the initials screen; HUD hidden in initials/gameover. Banner too wide at scale 4; auto-shrinks to 3.

## Learnings for a future agent
- shot.mjs `--keys` fire before `--eval`; test flows by dispatching KeyboardEvents in `--eval`. `window.__omega` exposes internals. Set SCRATCH=/datanapps/... for shot.mjs.

## Requests for other modules
- None. Audio not audibly verified (headless).
