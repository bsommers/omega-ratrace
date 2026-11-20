import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/sim/game.js';
import { createBus } from '../src/core/events.js';
import { BOX, W, H, TUNING, EVENTS } from '../src/core/defs.js';

const DT = 1 / 60;
const stubWave = (n) => ({ name: 'Stub', banner: 'WAVE ' + n, spawns: [{ at: 0.1, kind: 'mouse', n: 2, gap: 0.2 }] });
const stubBeh = { mouse: { init() {}, update() {} } };
const mk = (o = {}) => createGame({ seed: 7, buildWave: stubWave, behaviors: stubBeh, ...o });
const toPlay = (g) => { for (let i = 0; i < 200 && g.state !== 'play'; i++) g.update(DT, {}); };

test('deterministic replay', () => {
  const run = () => {
    const g = mk(); const log = [];
    g.bus.on('*', (t, p) => log.push(t + JSON.stringify(p)));
    for (let i = 0; i < 900; i++) g.update(DT, { rot: Math.sin(i / 30), thrust: i % 90 < 50 ? 1 : 0, fire: i % 7 === 0 });
    return JSON.stringify([g.ship, g.ents, g.score, g.state]) + log.join('|');
  };
  assert.equal(run(), run());
});

test('events are all valid types', () => {
  const bus = createBus(); const seen = new Set();
  bus.on('*', (t) => seen.add(t)); const g = mk({ bus });
  for (let i = 0; i < 300; i++) g.update(DT, { fire: true, thrust: 1 });
  for (const t of seen) assert.ok(EVENTS.includes(t), t);
  for (const t of ['wave', 'banner', 'music', 'life', 'bombs', 'score']) assert.ok(seen.has(t), 'missing ' + t);
});

test('ship bounces off outer wall and BOX, never dies', () => {
  const g = mk(); g.ents.length = 0; toPlay(g); g.schedule = [];
  Object.assign(g.ship, { x: 14, y: 225, vx: -200, vy: 0, invuln: 99 });
  g.update(DT, {}); g.update(DT, {});
  assert.ok(g.ship.vx > 0 && g.ship.x >= g.ship.r);
  Object.assign(g.ship, { x: BOX.x0 - g.ship.r - 1, y: 225, vx: 200, vy: 0 });
  for (let i = 0; i < 5; i++) g.update(DT, {});
  assert.ok(g.ship.vx < 0 && g.ship.alive);
  assert.ok(g.wallBounce({ x: 400, y: 225, r: 5, vx: 0, vy: 10, st: {} }, 1)); // inside box
});

test('hairball ricochets once then dies', () => {
  const g = mk(); toPlay(g); g.ents.length = 0; g.schedule = [];
  Object.assign(g.ship, { x: 100, y: 40, angle: -Math.PI / 2, vx: 0, vy: 0 });
  g.update(DT, { fire: true });
  const h = g.ents.find((e) => e.kind === 'hairball'); assert.ok(h);
  let bounced = false;
  for (let i = 0; i < 40 && !h.dead; i++) { const vy0 = h.vy; g.update(DT, {}); if (h.vy * vy0 < 0) bounced = true; }
  assert.ok(bounced, 'bounced');
  for (let i = 0; i < 120 && !h.dead; i++) g.update(DT, {});
  assert.ok(h.dead, 'dies');
});

test('maxShots limits live hairballs', () => {
  const g = mk(); toPlay(g);
  for (let i = 0; i < 60; i++) g.update(DT, { fire: true });
  assert.ok(g.ents.filter((e) => e.kind === 'hairball').length <= TUNING.ship.maxShots);
});

test('death, respawn with invuln, then gameover', () => {
  const g = mk({ hull: 1 }); toPlay(g); g.schedule = []; g.ents.length = 0;
  const lives = g.lives;
  g.spawn('mouse', { x: g.ship.x, y: g.ship.y });
  g.update(DT, {});
  assert.equal(g.state, 'dying'); assert.equal(g.lives, lives - 1);
  for (let i = 0; i < 200 && g.state === 'dying'; i++) g.update(DT, {});
  assert.equal(g.state, 'play'); assert.ok(g.ship.alive && g.ship.invuln > 0);
  g.spawn('mouse', { x: g.ship.x, y: g.ship.y }); g.update(DT, {});
  assert.equal(g.state, 'play', 'invulnerable');
  g.lives = 1; g.ship.invuln = 0; g.ents.length = 0;
  g.spawn('ebullet', { x: g.ship.x, y: g.ship.y });
  let over = false; g.bus.on('gameover', () => (over = true));
  for (let i = 0; i < 200 && g.state !== 'gameover'; i++) g.update(DT, {});
  assert.equal(g.state, 'gameover'); assert.ok(over);
});

test('wave clear advances wave with bonus', () => {
  const g = mk(); toPlay(g);
  for (let i = 0; i < 1000 && g.state !== 'waveclear'; i++) {
    g.ship.invuln = 99;
    for (const e of g.ents) if (e.kind === 'mouse') g.kill(e, 'test');
    g.update(DT, {});
  }
  assert.equal(g.state, 'waveclear');
  for (let i = 0; i < 300 && g.wave === 1; i++) g.update(DT, {});
  assert.equal(g.wave, 2); assert.equal(g.state, 'intro');
  assert.ok(g.score >= 250);
});

test('combo multiplier, extra life, bomb, tuna, mine, deathrat', () => {
  const g = mk(); toPlay(g); g.schedule = [{ at: 1e9, kind: 'mouse' }]; g.ents.length = 0; g.ship.invuln = 99;
  for (let i = 0; i < 5; i++) g.kill(g.spawn('mouse', { x: 300, y: 60 }), 't');
  assert.ok(g.combo === 5 && g.comboMult === 3);
  for (let i = 0; i < 130; i++) g.update(DT, {});
  assert.equal(g.combo, 0);
  const lives = g.lives; g.score = 9950; g.kill(g.spawn('mouse', { x: 300, y: 60 }), 't');
  assert.equal(g.lives, lives + 1);
  g.ents.length = 0; const b = g.bombs;
  g.spawn('tuna', { x: g.ship.x, y: g.ship.y }); g.update(DT, {});
  assert.equal(g.bombs, b + 1);
  g.spawn('mouse', { x: g.ship.x + 60, y: g.ship.y }); g.spawn('deathrat', { x: g.ship.x + 40, y: g.ship.y });
  g.update(DT, { bomb: true });
  assert.equal(g.bombs, b);
  assert.ok(g.ents.every((e) => e.kind !== 'mouse') && g.ents.some((e) => e.kind === 'deathrat'));
  g.ents.length = 0;
  const m = g.spawn('mine', { x: 300, y: 60 }); g.kill(m, 't');
  assert.equal(g.ents.filter((e) => e.kind === 'ebullet').length, 6);
  g.hurt(g.spawn('deathrat', { x: 300, y: 60 }), 99); assert.ok(g.ents.some((e) => e.kind === 'deathrat' && !e.dead));
  g.ents.length = 0; g.waveT = TUNING.deathRatAfter - 0.01; g.state = 'play'; g.update(DT, {});
  assert.ok(g.ents.some((e) => e.kind === 'deathrat'));
});
