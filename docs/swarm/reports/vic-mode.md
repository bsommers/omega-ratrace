# vic-mode report

## What I built
- `src/render/vic.js`: 16-colour VIC-I palette, 32768-entry nearest-colour LUT (palette entries forced to self), quantize, 232x130 low-res target, nearest-neighbour blit, optional scanlines (off).
- Renderer `setVic(on)` / `setVicScanlines(on)`: scene (incl. HUD/screens/font) drawn at 232x130, quantised, upscaled letterboxed; no CRT/glow in this path. Normal path untouched.
- `settings.vic` (default false, sanitised); V key (`ACTION_KEYS.KeyV='vic'`); Options row "VIC-20 MODE"; `?vic=1`; persisted via applySettings.
- Docs: README controls table, docs/HOW-TO-PLAY.md.

## Verification evidence
- `npm test`: 60 pass, 0 fail (test/vic-mode.test.mjs: palette self-map, LUT range/NaN, quantize, settings sanitise/persist, V key). `check-imports`: 0 errors.
- `tools/shot.mjs --strict` on `?autostart=1&vic=1&seed=1`: no console errors; viewed, only palette colours, blocky pixel look.

## Deviations from the contract
- Input action list gained 'vic' (input.js header comment updated). Menu row placed after MUTE to keep existing menu test indices.

## Mistakes I made and how I fixed them
- Initial scene() param shadowing outer scale/ox/oy; replaced with an override object. Test first used KEYMAP instead of ACTION_KEYS.

## Learnings for a future agent
- At 232x130 the 1x HUD text is barely legible; scale 2 text is fine. Dark backgrounds quantise to black.

## Requests for other modules
- None. Optional: HUD could use font scale >=2 in VIC mode.
