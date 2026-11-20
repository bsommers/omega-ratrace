# qa-bot report
## What I built
- `src/sim/autopilot.js`: `createAutopilot({skill, dodgeR?, cruise?, tcMax?, flee?})` -> `{act(game)}` returning the s4 input (uses `aim`, `fire`, `thrust`, `bomb`; `rot` always 0). Orbits ring mid-line clockwise at low cruise speed, closed-form intercept lead (shot inherits 0.5x ship velocity), predicts closest approach (tcMax 0.8 s) for dodging mines/enemies/ebullets, extra margin for Death Rat, pulls toward tuna, pushes off walls/BOX, bombs when swarmed. No Math.random; wobble from `g.t`; skill 0..1 scales lead, aim tolerance, wobble, speed, dodge radius.
- `tools/botplay.mjs`: `--seeds 1-6 --maxSeconds 240 [--skill --startWave --dodgeR --cruise --tcMax --flee]`; prints waves/score/deaths/nearest-killer per seed; exit 1 on NaN.
- `test/autopilot.test.mjs`: 4 tests (determinism, no NaN across seeds/skills, odd-state robustness, beats idle).
## Verification evidence
`npm test`: 39/39 pass. `check-imports`: 0 errors. `botplay --seeds 1-6 --maxSeconds 240` (skill .7): waves 7,3,8,10,8,7 (avg 7.2), all 6 game over (3-5 deaths each), 0 NaN. 12-seed sweep: skill 0.3 avg wave 4.2, skill 0.7 ~7, skill 1 7.2.
## Deviations from the contract
None. (Bot never uses `rot`; always `aim`.)
## Mistakes I made and how I fixed them
- Lead ignored the 0.5x ship-velocity inheritance: avg wave 3 -> 4 after proper intercept solve.
- Large dodge radius / fast orbit made it worse (distracted aim, wall hugging): swept params, small dodge + slow cruise won (avg 3 -> 7).
- Ring mid-line pull was too weak (ship hugged outer wall); gain raised.
## Learnings for a future agent
Killing fast beats dodging. Fleeing steals `aim` from shooting; keep dodge margin tight. Bot dies at 3 lives always within 240 s; seeds with slow clears hit Death Rat (42 s) and die.
## Requests for other modules
- None blocking. Observation: wave 2-4 with a stationary player is lethal fast (mice launch into ring); consider that the bot, at ~7 waves, is stronger than a casual human. Death Rat arrives while a slow wave is still on (seed 2 wave 3): consider tuning `deathRatAfter` or shot hit-feel if too punishing.
- No sim defects found (checked: no NaN, hairball team 'player' not hurting ship, bomb/tuna paths executed).
