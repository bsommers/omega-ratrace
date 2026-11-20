import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/events.js';
import { FX_TYPES } from '../src/core/defs.js';
import { createParticles, MAX_PARTICLES } from '../src/render/particles.js';
import { createBackground } from '../src/render/background.js';
import { createRenderer } from '../src/render/renderer.js';

function mockCtx() {
  const calls = {};
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k === '__calls') return calls;
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (k in t) return t[k];
      return (...a) => { calls[k] = (calls[k] || 0) + 1; };
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return ctx;
}
function mockCanvas(w = 800, h = 450) {
  const c = mockCtx();
  const cv = { width: w, height: h, clientWidth: w, clientHeight: h, getContext: () => c, toDataURL: () => 'data:image/png;base64,x', ctx: c };
  cv.__makeCanvas = (ww, hh) => mockCanvas(ww, hh);
  return cv;
}
const game = () => ({ t: 1, state: 'play', ents: [{ id: 1, kind: 'mouse', x: 100, y: 50, vx: 0, vy: 0, angle: 0, t: 0 },
  { id: 2, kind: 'hairball', x: 300, y: 60, vx: 100, vy: 0, prev: { x: 290, y: 60 } }],
  ship: { x: 50, y: 50, vx: 0, vy: 0, angle: 0, alive: true, invuln: 1, thrusting: true } });

test('every FX type spawns particles', () => {
  for (const t of FX_TYPES) {
    const bus = createBus(), p = createParticles(bus);
    bus.emit('fx', { type: t, x: 10, y: 10, opts: { angle: 1 } });
    assert.ok(p.count > 0, t);
    p.update(5); assert.equal(p.count, 0, t + ' expires');
  }
});
test('hard cap 1500 and clear', () => {
  const bus = createBus(), p = createParticles(bus);
  for (let i = 0; i < 100; i++) bus.emit('fx', { type: 'boom_big', x: 0, y: 0 });
  assert.equal(p.count, MAX_PARTICLES);
  p.clear(); assert.equal(p.count, 0);
});
test('unknown fx and missing opts are ignored', () => {
  const bus = createBus(), p = createParticles(bus);
  bus.emit('fx', { type: 'nope', x: 0, y: 0 }); bus.emit('fx', { type: 'ring', x: 1, y: 1 });
  assert.equal(p.count, 1);
});
test('background draws', () => {
  const bg = createBackground(3), c = mockCtx(); bg.update(0.1); bg.draw(c, 0);
  assert.ok(c.__calls.fillRect > 100);
});
for (const crt of [true, false]) test(`renderer draws (crt=${crt})`, () => {
  const bus = createBus(), cv = mockCanvas(), r = createRenderer(cv, { bus, settings: { crt } });
  bus.emit('shake', { mag: 5, dur: 0.3 }); bus.emit('flash', { color: '#fff', a: 0.5, dur: 0.2 }); bus.emit('sfx', { name: 'bounce' });
  bus.emit('fx', { type: 'boom_small', x: 5, y: 5 });
  let hud = 0; r.draw(game(), 0.5, { hud: () => hud++, screens: () => {} });
  assert.equal(hud, 1); assert.ok(cv.ctx.__calls.fillRect > 0);
  r.setCRT(!crt); r.draw(game(), 1); r.draw({ ents: [], ship: null, state: 'dying' }, 0);
  r.resize(); assert.match(r.shot(), /^data:image/);
});
test('letterbox on wide canvas', () => {
  const cv = mockCanvas(1600, 450), r = createRenderer(cv, { bus: createBus() }); r.draw(game(), 1);
  assert.ok(cv.ctx.__calls.setTransform > 0);
});
