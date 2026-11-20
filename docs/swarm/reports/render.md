# render report
## What I built
- `src/render/particles.js`: pooled (1500 hard cap) particles; handles all FX_TYPES via `fx` bus events; `spawn/update/draw/clear/count`.
- `src/render/background.js`: parallax stars, cheese moon, faint grid.
- `src/render/renderer.js`: `createRenderer(canvas,{bus,settings})` -> `{draw,resize,setCRT,shot}` plus `particles`, `background`, `destroy`. Letterbox/DPR scaling, shake, flash, wall hot-flash on `sfx bounce`, CRT (offscreen, chromatic fringe, bloom via ctx.filter, cached scanline+vignette canvas), ui.screens/ui.hud callbacks, prev-position interpolation. Optional `../art/vector.js` loaded via top-level await with rectangle fallback.
- `test/render.test.mjs`: 7 tests with Proxy mock ctx.
## Verification evidence
`node --test test/render.test.mjs`: 7 pass, 0 fail. Not visually inspected (art/vector.js absent at the time; fallback path only tested).
## Deviations from the contract
- Renderer advances its own clock via performance.now (draw takes no dt). Renderer exposes extra `particles`, `background`, `destroy`.
- Hit-stop ignored as specified.
## Mistakes I made and how I fixed them
None noted.
## Learnings for a future agent
- Mock canvas needs `__makeCanvas` in Node; browsers use document.createElement.
- Wall flash is driven by `sfx bounce` events (no dedicated event).
## Requests for other modules
- art-vector: `drawWallRect` opts honoring `{color, hot}` is optional; renderer also overdraws a hot outline itself.
- main: call `resize()` on window resize; entities may provide `prev:{x,y}` or `px/py`; `e.hurt` (0..1) is passed to sprites.
