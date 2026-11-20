# audio report
## What I built
- `src/audio/sfx.js`: layered pure-JS synth (`SFX_DEFS`, `renderSfx(name, sr)` -> Float32Array, 22050 Hz), all 20 SFX names. 
- `src/audio/music.js`: `TRACKS` (5, 8 bars each, 11-27 s), `renderTrack`, `trackSeconds`; seamless loop via wrapped tails.
- `src/audio/audio.js`: `createAudio({bus, ctxFactory?})`, subscribes to `sfx`/`music`; thrust = looping buffer, gain auto-fades 0.15 s after last retrigger.
- `tools/sfx-wav.mjs`: dumps WAVs + peak/rms (`node tools/sfx-wav.mjs [dir]`, default out/audio).
- `test/audio.test.mjs`: 4 tests (render sanity, tracks, Node import, stub ctx).
## Verification evidence
`node --test test/audio.test.mjs` 4/4 pass. All SFX peak 0.64, rms 0.12-0.35; tracks peak 0.75, rms 0.10-0.17; no NaN. Not auditioned by ear.
## Deviations from the contract
Rendering is offline pure JS into AudioBuffers (not live node graphs); `renderSfx` returns samples. Tracks are not "steps scheduled live".
## Mistakes I made and how I fixed them
Noise lowpass sweep cutoff was double-scaled; simplified before first run.
## Learnings for a future agent
Pure-sample synthesis makes everything testable in Node with a stub ctx.
## Requests for other modules
ui-shell: call `audio.resume()` on first user gesture (autoplay policy).
