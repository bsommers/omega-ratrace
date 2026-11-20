import test from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES, KINDS, TUNING } from '../src/core/defs.js';
import { drawSprite, spriteRadius, drawWallRect, drawMouseHole, drawColbyPortrait, drawLogo } from '../src/art/vector.js';

function mockCtx() {
  const calls = {}; let depth = 0, minDepth = 0, bad = 0;
  const state = { globalAlpha: 1, lineWidth: 1, shadowBlur: 0, lineDashOffset: 0 };
  const ctx = new Proxy(state, {
    get(t, k) {
      if (k === '__calls') return calls;
      if (k === '__depth') return depth;
      if (k === '__bad') return bad;
      if (k in t) return t[k];
      return (...a) => {
        calls[k] = (calls[k] || 0) + 1;
        if (k === 'save') depth++;
        if (k === 'restore') { depth--; minDepth = Math.min(minDepth, depth); }
        for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) bad++;
      };
    },
    set(t, k, v) { if (typeof v === 'number' && !Number.isFinite(v)) bad++; t[k] = v; return true; },
  });
  return ctx;
}
const strokes = c => (c.__calls.stroke || 0) + (c.__calls.fill || 0);

test('every sprite draws, balanced save/restore, finite numbers', () => {
  for (const n of SPRITES) for (const opts of [{}, { t: 1.3, thrust: 1, hurt: 0.7, blink: true, glow: false }, { t: 2, thrust: 0.4, hurt: 0.2 }]) {
    const c = mockCtx();
    drawSprite(c, n, 100, 80, 0.7, 1.5, opts);
    assert.ok(strokes(c) >= 2, n + ' draws something');
    assert.equal(c.__depth, 0, n + ' save/restore balanced');
    assert.equal(c.__bad, 0, n + ' no NaN/Infinity');
  }
});
test('drawSprite defaults and unknown name', () => {
  const c = mockCtx(); drawSprite(c, 'mouse', 1, 2); assert.ok(strokes(c) > 0);
  const d = mockCtx(); drawSprite(d, 'nope', 0, 0); assert.equal(strokes(d), 0);
});
test('spriteRadius matches KINDS and ship', () => {
  for (const k of Object.keys(KINDS)) assert.equal(spriteRadius(k), KINDS[k].r, k);
  assert.equal(spriteRadius('colby'), TUNING.ship.r);
  for (const n of SPRITES) assert.ok(spriteRadius(n) > 0, n);
});
test('thrust adds flame strokes to colby', () => {
  const a = mockCtx(), b = mockCtx();
  drawSprite(a, 'colby', 0, 0, 0, 1, { thrust: 0 }); drawSprite(b, 'colby', 0, 0, 0, 1, { thrust: 1, t: 0.2 });
  assert.ok(strokes(b) > strokes(a));
});
test('opts not mutated', () => {
  const o = Object.freeze({ hurt: 1 }); drawSprite(mockCtx(), 'rat', 0, 0, 0, 1, o);
});
test('wall rect, mouse hole, portrait, logo', () => {
  for (const f of [c => drawWallRect(c, 0, 0, 800, 450, 1.2, {}), c => drawWallRect(c, 190, 130, 610, 320, 0, { hot: 1 }),
    c => drawMouseHole(c, 2), c => drawColbyPortrait(c, 400, 200, 2, 3.9), c => drawLogo(c, 400, 60, 1)]) {
    const c = mockCtx(); f(c);
    assert.ok(strokes(c) > 5); assert.equal(c.__depth, 0); assert.equal(c.__bad, 0);
  }
});
test('imports with no DOM', async () => { assert.equal(typeof globalThis.document, 'undefined'); });
