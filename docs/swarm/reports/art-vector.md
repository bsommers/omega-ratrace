# art-vector report

## What I built
- `src/art/vector.js`: drawSprite (all 11 SPRITES), spriteRadius (= KINDS r; colby = TUNING.ship.r), drawWallRect (opts.hot 0..1 pink flash), drawMouseHole (arches drawn inside BOX), drawColbyPortrait, drawLogo (stroked neon letters + cheese holes).
- `tools/art-sheet.mjs`: writes out/art-sheet.html, renders out/previews/art-sheet.png via tools/shot.mjs.
- `test/art-vector.test.mjs`: 7 mock-ctx tests.

## Verification evidence
- `node --test test/art-vector.test.mjs`: all pass (balanced save/restore, no NaN, radii, thrust adds strokes, opts not mutated).
- Contact sheet viewed twice; fixed mouse-hole arches pointing outside the box and oversized sprites.

## Deviations from the contract
- Extra opts: `armed` (mine, default true). `drawWallRect` opts: `{color, hot, glow}`. Colby ship head is 11 r but ear tips reach ~14.

## Mistakes I made and how I fixed them
- Test mock lacked globalAlpha default (NaN); initialised. Arch rotations were inverted; flipped.

## Learnings for a future agent
- Sprites face +x; glow via ctx.shadowBlur (set in style()); renderer may skip glow with opts.glow=false.
- Uses ctx.ellipse when present, falls back to arc. Uses setLineDash guarded.

## Requests for other modules
- Renderer: pass `hot` in opts to drawWallRect on bounce; drawMouseHole draws in absolute BOX coords.
