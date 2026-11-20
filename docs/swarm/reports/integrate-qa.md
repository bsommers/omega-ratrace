# integrate-qa report

## What I built
`test/integration.test.mjs`: full headless sim with the autopilot for seeds 1-5 (up to 120 s each), asserting no throw and no NaN in ship, score or entities.

## Verification evidence
- check-imports: 24 files, 0 errors, 0 warnings
- npm test: 54/54 pass (49 existing plus 5 new)
- botplay seeds 1-6: avg wave 7.2, 6/6 game over, nan 0
- npm run build: OK (dist/omega-ratrace.html 84.5 KB)
- smoke_web.sh: OK, no console errors
- shot --strict: title, wave1, wave8 (bot=1&wave=8) and gameover (bot, wave=12, 25 s) all with 0 errors. Gameover shows the NEW HIGH SCORE initials screen. Files are in out/shots/.

## Deviations from the contract
None.

## Mistakes I made and how I fixed them
None.

## Learnings for a future agent
- Set SCRATCH=/datanapps/claude-tmp/shot and TMPDIR for shot.mjs, which otherwise uses /tmp.
- URL params: autostart, seed, wave, bot, debug.
- Title "O OPTIONS" footer: the coordinator suspected a missing KeyO binding. It works through the generic `{char:'O'}` action (input.js:54 into screens.js:66). No change was needed.

## Requests for other modules
None. Observation: the bot (skill 0.7) dies around wave 3-10, which is fine as difficulty.
