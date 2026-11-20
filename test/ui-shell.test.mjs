import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/events.js';
import { loadSettings, topScore, DEFAULT_HI } from '../src/core/settings.js';
import { readPad, createInput, KEYMAP } from '../src/core/input.js';
import { createMenu, menuAction } from '../src/ui/menus.js';
import { createScreens } from '../src/ui/screens.js';
import { createHud, drawHud } from '../src/ui/hud.js';
import { createGame } from '../src/sim/game.js';

function stubCtx() {
  let n = 0;
  return new Proxy({}, { get: (t, k) => (k === 'calls' ? n : k in t ? t[k] : (...a) => { n++; }), set: (t, k, v) => { t[k] = v; return true; } });
}
const mk = () => {
  const bus = createBus(), ev = [], calls = {};
  bus.on('*', (t, p) => ev.push([t, p]));
  const s = createScreens({ settings: loadSettings({ getItem: () => null }), hi: DEFAULT_HI.map((e) => ({ ...e })), bus,
    cb: { start: () => (calls.start = 1), quit: () => (calls.quit = 1), setPaused: (b) => (calls.paused = b), applySettings: () => (calls.apply = (calls.apply || 0) + 1), saveHi: (l) => (calls.hi = l) } });
  return { s, ev, calls };
};

test('input is node-importable and polls neutral', () => {
  const i = createInput(null);
  assert.deepEqual(i.poll(), { rot: 0, thrust: 0, fire: false, bomb: false, aim: null });
  assert.equal(KEYMAP.Space, 'fire'); i.dispose();
});
test('keys map to rot/thrust/fire', () => {
  const i = createInput(null); i._key('ArrowLeft', true); i._key('KeyW', true); i._key('Space', true);
  const p = i.poll(); assert.equal(p.rot, -1); assert.equal(p.thrust, 1); assert.equal(p.fire, true);
});
test('gamepad stick gives aim+thrust, dpad rotates', () => {
  const b = (n, on) => Array.from({ length: 17 }, (_, k) => ({ pressed: on.includes(k), value: on.includes(k) ? 1 : 0 }));
  const a = readPad({ axes: [1, 0], buttons: b(17, [0]) }); assert.equal(a.aim, 0); assert.ok(a.thrust > 0.9); assert.ok(a.fire);
  const d = readPad({ axes: [0, 0], buttons: b(17, [15]) }); assert.equal(d.rot, 1); assert.equal(d.aim, null);
  assert.equal(readPad(null).thrust, 0);
});
test('menu wraps and adjusts', () => {
  let v = 0; const m = createMenu([{ label: 'A', adjust: (d) => (v += d) }, { label: 'B', act: () => (v = 99) }]);
  menuAction(m, 'right'); assert.equal(v, 1); menuAction(m, 'up'); assert.equal(m.sel, 1); menuAction(m, 'select'); assert.equal(v, 99);
});
test('title -> play -> pause -> resume -> quit', () => {
  const { s, calls } = mk();
  s.action('select'); assert.equal(s.mode, 'play'); assert.ok(calls.start);
  s.action('pause'); assert.equal(s.mode, 'pause'); assert.equal(calls.paused, true);
  s.action('pause'); assert.equal(s.mode, 'play'); assert.equal(calls.paused, false);
  s.action('pause'); s.action('down'); s.action('down'); s.action('select'); assert.equal(s.mode, 'title'); assert.ok(calls.quit);
});
test('options adjust volume, toggle crt, back returns to pause', () => {
  const { s, calls } = mk(); s.action('select'); s.action('pause'); s.action('down'); s.action('select'); assert.equal(s.mode, 'options');
  const m0 = s.settings.master; s.action('left'); assert.ok(s.settings.master < m0);
  s.action('down'); s.action('down'); s.action('down'); const c = s.settings.crt; s.action('select'); assert.equal(s.settings.crt, !c);
  s.action('pause'); assert.equal(s.mode, 'pause'); assert.ok(calls.apply >= 2);
});
test('game over: initials entry inserts into hi table', () => {
  const { s, calls } = mk(); s.action('select'); s.onGameOver(60000); assert.equal(s.mode, 'initials');
  s.action({ char: 'C' }); s.action({ char: 'O' }); s.action({ char: 'L' }); s.action('select');
  assert.equal(s.mode, 'gameover'); assert.equal(calls.hi[0].name, 'COL'); assert.equal(topScore(calls.hi), 60000);
  s.update(1.5); s.action('select'); assert.equal(s.mode, 'title');
});
test('low score skips initials', () => {
  const { s } = mk(); s.action('select'); s.onGameOver(5); assert.equal(s.mode, 'gameover');
});
test('initials up/down cycle', () => {
  const { s } = mk(); s.action('select'); s.onGameOver(60000); s.action('up'); s.action('right'); s.action('down');
  assert.deepEqual(s.letters, [1, 35, 0]);
});
test('screens and hud draw on every mode without throwing', () => {
  const bus = createBus(), { s } = mk(), hud = createHud(bus), ctx = stubCtx();
  const g = createGame({ bus, seed: 3 }); for (let i = 0; i < 120; i++) g.update(1 / 60, {});
  bus.emit('taunt', { text: 'SQUEAK!', dur: 2 }); bus.emit('popup', { text: '+100', x: 100, y: 100 });
  hud.update(0.1); hud.draw(ctx, g, 1); drawHud(ctx, g, 0);
  for (const m of ['title', 'play', 'pause', 'options', 'gameover']) { s.mode = m; s.pending = { score: 10, rank: -1 }; s.draw(ctx, 1); }
  s.mode = 'initials'; s.draw(ctx, 1); assert.ok(ctx.calls > 100);
});
test('options DIFFICULTY row cycles and wraps', () => {
  const { s } = mk(); s.action('select'); s.action('pause'); s.action('down'); s.action('select');
  for (let i = 0; i < 7; i++) s.action('down');
  assert.equal(s.settings.difficulty ?? 'normal', 'normal'); assert.equal(s.difficultyText(), 'NORMAL (5 HITS)');
  s.action('right'); assert.equal(s.settings.difficulty, 'easy'); s.action('right'); assert.equal(s.settings.difficulty, 'kitten');
  s.action('right'); assert.equal(s.settings.difficulty, 'hard'); assert.equal(s.difficultyText(), 'HARD (3 HITS)');
  s.action('left'); assert.equal(s.settings.difficulty, 'kitten');
});
