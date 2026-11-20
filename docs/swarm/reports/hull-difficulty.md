# hull-difficulty report

## What I built
Per-life hull (g.hull/g.hullMax, `createGame({hull})`), `DIFFICULTY` table + `hullFor` + `HULL_INVULN` in defs.js, `hull` event, `difficulty` setting (sanitised, persisted), `?difficulty=` param, Options row + title line, HUD hull pip bar (VIC-readable, red flash at 1), tuna heal, Death Rat = 2 hull, docs/CHANGELOG.

## Verification evidence
npm test: 79 pass, 0 fail; check-imports 0 errors. Strict screenshots of HUD in normal and VIC mode (out/shots/hull-normal.png, hull-vic.png), no console errors.
botplay seeds 1-6 (240 s cap; tools/botplay.mjs has no hull flag so a scratch copy with hull param was used): HARD(3) avg wave 10.0 (4/6 gameovers), NORMAL(5) 10.3 (1/6), KITTEN(13) 9.7 (0/6; time-capped at 240 s, so lower waves just mean slower, not worse).

## Deviations from the contract
defs.js/settings.js edited as authorised; settings.js now imports defs.js. Mine contact still destroys the mine (mine is a "bullet/mine/crumb").

## Mistakes I made and how I fixed them
Initial VIC pips were a thin unreadable strip for 13 hull; enlarged. Existing sim-core death test assumed one-hit death; now passes hull:1. Empty stub wave clears instantly in tests; used a far-future spawn.

## Learnings for a future agent
Put new Options rows after existing ones: ui-shell tests navigate by index.

## Requests for other modules
tools/botplay.mjs: add a `--hull N` flag. Renderer could tint the ship red during hull i-frames.
