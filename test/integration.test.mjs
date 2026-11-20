import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/sim/game.js';
import { createAutopilot } from '../src/sim/autopilot.js';
import { createBus } from '../src/core/events.js';

const finite = (v) => Number.isFinite(v);
for (const seed of [1, 2, 3, 4, 5]) {
  test(`full headless bot run, seed ${seed}: no errors/NaN`, () => {
    const bus = createBus(); let events = 0;
    bus.on('*', () => { events++; });
    const g = createGame({ seed, bus });
    const ap = createAutopilot({ skill: 0.7 });
    let steps = 0;
    while (g.t < 120 && g.state !== 'gameover') {
      g.update(1 / 60, ap.act(g)); steps++;
      if (steps % 30 === 0 || !finite(g.ship.x)) {
        assert.ok(finite(g.ship.x) && finite(g.ship.y) && finite(g.score), `ship/score NaN at t=${g.t}`);
        for (const e of g.ents) assert.ok(finite(e.x) && finite(e.y) && finite(e.r), `entity ${e.kind} NaN`);
      }
    }
    assert.ok(steps > 600, 'ran a meaningful number of steps');
    assert.ok(g.score >= 0 && g.wave >= 1);
    assert.ok(events > 0, 'events were emitted');
  });
}
