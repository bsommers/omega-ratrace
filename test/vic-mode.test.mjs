import test from 'node:test';
import assert from 'node:assert/strict';
import { VIC_PALETTE, buildLUT, getLUT, nearestIndex, quantize } from '../src/render/vic.js';
import { sanitizeSettings, DEFAULTS, loadSettings, saveSettings } from '../src/core/settings.js';
import { ACTION_KEYS } from '../src/core/input.js';

test('palette has 16 distinct colours', () => {
  assert.equal(VIC_PALETTE.length, 16);
  assert.equal(new Set(VIC_PALETTE.map((c) => c.join())).size, 16);
});
test('each palette entry maps to itself', () => {
  const lut = buildLUT();
  VIC_PALETTE.forEach((c, i) => assert.equal(nearestIndex(c[0], c[1], c[2], lut), i));
});
test('LUT has no out-of-range entries; bad input is safe', () => {
  const lut = getLUT();
  assert.equal(lut.length, 32768);
  for (const v of lut) assert.ok(v >= 0 && v < 16);
  assert.equal(nearestIndex(NaN, undefined, Infinity), 0);
  assert.ok(nearestIndex(300, -5, 1e9) < 16);
});
test('quantize outputs only palette colours, opaque', () => {
  const d = new Uint8ClampedArray(4 * 500);
  for (let i = 0; i < d.length; i++) d[i] = (i * 73 + 11) & 255;
  quantize(d);
  const set = new Set(VIC_PALETTE.map((c) => c.join()));
  for (let i = 0; i < d.length; i += 4) { assert.ok(set.has([d[i], d[i + 1], d[i + 2]].join())); assert.equal(d[i + 3], 255); }
});
test('settings.vic defaults false and is sanitised', () => {
  assert.equal(DEFAULTS.vic, false);
  assert.equal(sanitizeSettings(null).vic, false);
  assert.equal(sanitizeSettings({ vic: 'yes' }).vic, false);
  assert.equal(sanitizeSettings({ vic: true }).vic, true);
  const mem = {}; const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  saveSettings({ ...DEFAULTS, vic: true }, st);
  assert.equal(loadSettings(st).vic, true);
});
test('V key maps to vic action', () => assert.equal(ACTION_KEYS.KeyV, 'vic'));
