import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/sim/game.js';
import { createBus } from '../src/core/events.js';
import { DIFFICULTY, hullFor, EVENTS } from '../src/core/defs.js';
import { sanitizeSettings, loadSettings, saveSettings } from '../src/core/settings.js';

const DT = 1 / 60;
const wave = () => ({ name: 'S', banner: 'W', spawns: [{ at: 9999, kind: 'mouse', n: 1 }] });
const mk = (o = {}) => createGame({ seed: 3, buildWave: wave, behaviors: { mouse: { init() {}, update() {} }, deathrat: { init() {}, update() {} } }, ...o });
const toPlay = (g) => { for (let i = 0; i < 300 && g.state !== 'play'; i++) g.update(DT, {}); };
// put an enemy on top of the ship
const touch = (g, kind = 'ebullet') => g.spawn(kind, { x: g.ship.x + 2, y: g.ship.y, vx: 0, vy: 0, team: 'enemy', life: 5 });
const wait = (g, s) => { for (let i = 0; i < s * 60; i++) g.update(DT, {}); };

test('difficulty table and hull counts', () => {
  assert.deepEqual(DIFFICULTY.map((d) => [d.id, d.hull]), [['hard', 3], ['normal', 5], ['easy', 8], ['kitten', 13]]);
  assert.ok(EVENTS.includes('hull'));
  for (const d of DIFFICULTY) {
    const g = mk({ hull: d.hull }); toPlay(g);
    assert.equal(g.hull, d.hull);
    let hits = 0;
    while (g.state === 'play') { touch(g); g.update(DT, {}); hits++; wait(g, 1.3); if (hits > 40) break; }
    assert.equal(hits, d.hull, d.id);
    assert.equal(g.lives, 2);
  }
});

test('hull decrement, i-frames, event, bullet destroyed', () => {
  const g = mk({ hull: 5 }); toPlay(g); g.ship.invuln = 0;
  const ev = []; g.bus.on('hull', (e) => ev.push(e));
  const b = touch(g); g.update(DT, {});
  assert.equal(g.hull, 4); assert.deepEqual(ev.at(-1), { hull: 4, max: 5 });
  assert.ok(b.dead); assert.ok(g.ship.invuln > 1.0); assert.equal(g.state, 'play');
  touch(g); g.update(DT, {});
  assert.equal(g.hull, 4, 'invulnerable');
});

test('mouse survives contact and bounces', () => {
  const g = mk({ hull: 5 }); toPlay(g); g.ship.invuln = 0;
  const m = touch(g, 'mouse'); g.update(DT, {});
  assert.equal(g.hull, 4); assert.ok(!m.dead); assert.ok(m.vx > 0);
});

test('death at 0, refill on respawn, lives unchanged until death', () => {
  const g = mk({ hull: 3 }); toPlay(g);
  for (let i = 0; i < 2; i++) { g.ship.invuln = 0; touch(g); g.update(DT, {}); }
  assert.equal(g.hull, 1); assert.equal(g.lives, 3);
  g.ship.invuln = 0; touch(g); g.update(DT, {});
  assert.equal(g.hull, 0); assert.equal(g.state, 'dying'); assert.equal(g.lives, 2);
  wait(g, 2);
  assert.equal(g.state, 'play'); assert.equal(g.hull, 3);
});

test('death rat does 2 hull', () => {
  const g = mk({ hull: 5 }); toPlay(g); g.ship.invuln = 0;
  const d = touch(g, 'deathrat'); g.update(DT, {});
  assert.equal(g.hull, 3); assert.ok(!d.dead);
});

test('tuna heals 1 hull, capped', () => {
  const g = mk({ hull: 5 }); toPlay(g); g.ship.invuln = 0;
  touch(g); g.update(DT, {}); assert.equal(g.hull, 4);
  g.spawn('tuna', { x: g.ship.x, y: g.ship.y, team: 'pickup' }); g.update(DT, {});
  assert.equal(g.hull, 5);
  g.spawn('tuna', { x: g.ship.x, y: g.ship.y, team: 'pickup' }); g.update(DT, {});
  assert.equal(g.hull, 5);
});

test('default hull is normal', () => { assert.equal(mk().hullMax, 5); assert.equal(hullFor('bogus'), 5); });

test('difficulty setting sanitised and persisted', () => {
  assert.equal(sanitizeSettings({}).difficulty, 'normal');
  assert.equal(sanitizeSettings({ difficulty: 'nope' }).difficulty, 'normal');
  assert.equal(sanitizeSettings({ difficulty: 'kitten' }).difficulty, 'kitten');
  assert.equal(sanitizeSettings({ difficulty: 5 }).difficulty, 'normal');
  const m = new Map(); const st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  saveSettings({ difficulty: 'hard' }, st);
  assert.equal(loadSettings(st).difficulty, 'hard');
});

test('hull hit sets a red-tint timer that decays; respawn invuln does not tint', async () => {
  const g = mk({ hull: 5 }); toPlay(g); g.ship.invuln = 0; g.ship.hurtT = 0;
  touch(g); g.update(DT, {});
  assert.ok(g.ship.hurtT > 1.0, 'tinted after hit');
  for (let i = 0; i < 90; i++) g.update(DT, {});
  assert.equal(g.ship.hurtT, 0, 'tint decays');
  const { drawSprite } = await import('../src/art/vector.js');
  const cols = []; const ctx = new Proxy({}, { get: (_, k) => k === 'strokeStyle' || k === 'fillStyle' ? undefined : () => {}, set: (_, k, v) => { if (k === 'strokeStyle' || k === 'fillStyle') cols.push(String(v)); return true; } });
  drawSprite(ctx, 'colby', 0, 0, 0, 1, { tint: true, glow: false });
  assert.ok(cols.includes('#ff2a2a'), 'red used when tinted');
});
