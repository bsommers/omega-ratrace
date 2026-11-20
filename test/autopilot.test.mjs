import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/sim/game.js';
import { createAutopilot } from '../src/sim/autopilot.js';

const DT = 1 / 60;
function run(seed, skill, secs) {
  const g = createGame({ seed }); const ap = createAutopilot({ skill }); const log = [];
  for (let i = 0; i < secs * 60 && g.state !== 'gameover'; i++) {
    const inp = ap.act(g);
    for (const k of ['rot', 'thrust']) assert.ok(Number.isFinite(inp[k]), k);
    assert.ok(inp.aim === null || Number.isFinite(inp.aim));
    assert.equal(typeof inp.fire, 'boolean'); assert.equal(typeof inp.bomb, 'boolean');
    g.update(DT, inp);
    for (const v of [g.ship.x, g.ship.y, g.ship.vx, g.ship.vy, g.ship.angle, g.score]) assert.ok(Number.isFinite(v), 'NaN in sim');
    if (i % 60 === 0) log.push([g.ship.x.toFixed(2), g.ship.y.toFixed(2), g.score].join(','));
  }
  return { g, sig: log.join('|') + g.score + g.wave };
}

test('deterministic for same seed and skill', () => {
  assert.equal(run(3, 0.7, 40).sig, run(3, 0.7, 40).sig);
});

test('never NaN across seeds and skills, input shape valid', () => {
  for (const seed of [1, 2, 5]) for (const skill of [0, 0.5, 1]) run(seed, skill, 30);
});

test('survives odd game states (dead ship, no ents, missing fields)', () => {
  const ap = createAutopilot({});
  assert.doesNotThrow(() => ap.act({}));
  assert.doesNotThrow(() => ap.act({ state: 'play', ship: { alive: false } }));
  const i = ap.act({ state: 'play', wave: 1, t: 1, bombs: 0, ents: [{ kind: 'mouse', team: 'enemy', x: NaN, y: undefined }], ship: { x: 100, y: 100, vx: 0, vy: 0, angle: 0, r: 11, alive: true, invuln: 0 } });
  assert.ok(Number.isFinite(i.thrust));
});

test('bot scores and scores more than idle', () => {
  const { g } = run(4, 0.7, 60);
  const idle = createGame({ seed: 4 });
  for (let i = 0; i < 3600 && idle.state !== 'gameover'; i++) idle.update(DT, {});
  assert.ok(g.score > idle.score);
  assert.ok(g.score > 0);
});
