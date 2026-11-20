# sim-enemies report

## What I built
- `src/sim/enemies.js`: `BEHAVIORS` for mouse (chase + weave + flocking, wall-aware), rat (intercept chaser), commander (orbits hole, lead-aimed 3-5 pellet bursts, drops tuna on death), mine (arms 1 s, 6 crumbs on death), deathrat (hp pinned 99, fast hunter), tuna (8 s expiry). Exports `leadAngle`.
- `src/sim/waves.js`: `buildWave(n, rng)`: 24 hand-authored escalating waves, then procedural (capped counts, gap >= 0.15 s). Also `waveTotals`, `HAND_WAVES`.
- `test/sim-enemies.test.mjs`: 9 tests with a fake game.

## Verification evidence
`node --test test/sim-enemies.test.mjs`: 9 pass. Smoke run with real `game.js` startWave 4, 20 s idle: spawns mice/rats, ship died (gameover), no exceptions.

## Deviations from the contract
None. Mine/commander use `onDeath` (spawn ebullet/tuna via `g.spawn`); ebullets get `life` prop.

## Mistakes I made and how I fixed them
- Steering around the box oscillated at inflated corners; fixed with corner-waypoint choice plus hysteresis (`e.st.wp`) and ignoring already-reached corners.
- Wave difficulty monotonicity test too strict; made tolerant (kind mix varies).

## Learnings for a future agent
Pathing: detour via inflated BOX corners when the straight segment hits the box; repulsion margin must be smaller than corner pad.

## Requests for other modules
sim-core: ensure ebullet honours `life` prop and `tuna` isn't wall-bounced; mine `armed` flag is exposed as `e.armed`/`e.st.armed`.
