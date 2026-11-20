# sim-core report
## What I built
`src/sim/{game,player,shots,score}.js` per ARCHITECTURE section 4: createGame, ship physics, hairball ricochet, ebullets, circle collisions, bombs, tuna, mines (6 crumbs), combo x1..x5, extra lives, wave flow, Death Rat, all section 5 events. `waves.js`/`enemies.js` loaded via guarded top-level `await import` with fallback wave; `createGame` opts also accept `behaviors`, `buildWave`, `hiscore` (for tests/injection).
## Verification evidence
`node --test test/sim-core.test.mjs`: 8/8 pass (deterministic replay, event validity, wall/BOX bounce, ricochet, maxShots, death/respawn/gameover, wave clear, combo/extralife/bomb/tuna/mine/deathrat). 3600-step smoke run with the real enemies/waves modules runs clean.
## Deviations from the contract
- `g.combo` = chain count (number); multiplier in `g.comboMult` (mult = min(5, 1+floor((n-1)/2))).
- Ship has extra fields `cool`, `st`. Extra entity field `life` for hairball/ebullet.
- `waveT` starts at 0 when `play` begins (not during intro). Wave-clear bonus = wave*250, awarded on entering waveclear.
- Unarmed mines (t<1 s) do not hurt the ship; armed mine contact kills mine and ship. Ebullets die on wall contact. Bomb removes ebullets without score.
- `input.pause` is a level (true=paused), emits `pause` on change.
## Mistakes I made and how I fixed them
Ship lacked `st` (wallBounce throttle crashed): added. Tests attached the bus after the initial wave event: pass bus into createGame.
## Learnings for a future agent
`wallBounce` is pure circle-vs-rect; works for any entity with `st`. Tests must keep `g.schedule` non-empty or the wave auto-clears.
## Requests for other modules
None. (Behaviours should not integrate position themselves; core does.)
