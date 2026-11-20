import test from 'node:test';
import assert from 'node:assert/strict';
import { BEHAVIORS, leadAngle } from '../src/sim/enemies.js';
import { buildWave, waveTotals, HAND_WAVES } from '../src/sim/waves.js';
import { createRng } from '../src/core/rng.js';
import { KINDS, BOX, W, H, TUNING } from '../src/core/defs.js';

function fakeGame(wave = 1, seed = 7) {
  const g = {
    t: 0, wave, rng: createRng(seed), ents: [], nextId: 1, log: [],
    ship: { x: 100, y: 60, vx: 0, vy: 0, alive: true },
    spawn(kind, p = {}) {
      const k = KINDS[kind];
      const e = { id: this.nextId++, kind, x: 0, y: 0, vx: 0, vy: 0, angle: 0, r: k.r, hp: k.hp, t: 0, dead: false, team: 'enemy', st: {}, ...p };
      this.ents.push(e); return e;
    },
    sfx() {}, fx() {},
    wallBounce(e, rest) {
      let b = false;
      if (e.x < e.r) { e.x = e.r; e.vx = Math.abs(e.vx) * rest; b = true; }
      if (e.x > W - e.r) { e.x = W - e.r; e.vx = -Math.abs(e.vx) * rest; b = true; }
      if (e.y < e.r) { e.y = e.r; e.vy = Math.abs(e.vy) * rest; b = true; }
      if (e.y > H - e.r) { e.y = H - e.r; e.vy = -Math.abs(e.vy) * rest; b = true; }
      const inside = e.x > BOX.x0 - e.r && e.x < BOX.x1 + e.r && e.y > BOX.y0 - e.r && e.y < BOX.y1 + e.r;
      if (inside) {
        const dl = e.x - (BOX.x0 - e.r), dr = (BOX.x1 + e.r) - e.x, dt = e.y - (BOX.y0 - e.r), db = (BOX.y1 + e.r) - e.y;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) { e.x = BOX.x0 - e.r; e.vx = -Math.abs(e.vx) * rest; }
        else if (m === dr) { e.x = BOX.x1 + e.r; e.vx = Math.abs(e.vx) * rest; }
        else if (m === dt) { e.y = BOX.y0 - e.r; e.vy = -Math.abs(e.vy) * rest; }
        else { e.y = BOX.y1 + e.r; e.vy = Math.abs(e.vy) * rest; }
        b = true;
      }
      return b;
    },
  };
  return g;
}
function spawnAt(g, kind, x, y, vx = 1, vy = 0) {
  const e = g.spawn(kind, { x, y, vx, vy });
  BEHAVIORS[kind].init(e, g); return e;
}
function step(g, dt = 1 / 60) {
  g.t += dt;
  for (const e of g.ents.slice()) {
    if (e.dead || !BEHAVIORS[e.kind]) continue;
    e.t += dt; BEHAVIORS[e.kind].update(e, dt, g);
    e.x += e.vx * dt; e.y += e.vy * dt;
    const rest = TUNING.restitution[e.kind];
    if (rest) g.wallBounce(e, rest);
  }
}
const inBox = (e) => e.x > BOX.x0 && e.x < BOX.x1 && e.y > BOX.y0 && e.y < BOX.y1;

test('behaviors cover all kinds', () => {
  for (const k of ['mouse', 'rat', 'commander', 'mine', 'deathrat', 'tuna']) {
    assert.equal(typeof BEHAVIORS[k].init, 'function'); assert.equal(typeof BEHAVIORS[k].update, 'function');
  }
});

test('rat and mouse close in on the ship and never enter the box', () => {
  for (const kind of ['rat', 'mouse', 'deathrat']) {
    const g = fakeGame(5);
    g.ship.x = 700; g.ship.y = 385; // opposite side of the box from spawn
    const e = spawnAt(g, kind, 90, 65, 1, 0);
    let minD = 1e9;
    for (let i = 0; i < 60 * 25; i++) {
      step(g);
      assert.ok(!inBox(e), `${kind} entered box at step ${i}`);
      minD = Math.min(minD, Math.hypot(e.x - g.ship.x, e.y - g.ship.y));
    }
    assert.ok(minD < 60, `${kind} never got near ship (min ${minD.toFixed(0)})`);
  }
});

test('speeds stay near KINDS', () => {
  const g = fakeGame(1);
  const r = spawnAt(g, 'rat', 90, 65);
  for (let i = 0; i < 300; i++) step(g);
  const sp = Math.hypot(r.vx, r.vy);
  assert.ok(sp > 0.5 * KINDS.rat.speed && sp < 1.7 * KINDS.rat.speed, sp);
});

test('commander fires aimed bursts of pellets', () => {
  const g = fakeGame(8);
  g.ship.x = 400; g.ship.y = 40; g.ship.vx = 100;
  const c = spawnAt(g, 'commander', 300, 60);
  for (let i = 0; i < 60 * 8; i++) step(g);
  const bs = g.ents.filter((e) => e.kind === 'ebullet');
  assert.ok(bs.length >= 3, `bullets ${bs.length}`);
  assert.ok(bs[0].life > 0 && Math.abs(Math.hypot(bs[0].vx, bs[0].vy) - TUNING.ebullet.speed) < 1);
});

test('lead aim hits a moving target', () => {
  const a = leadAngle(0, 0, 200, 0, 0, 100, 210);
  const t = 200 / (210 * Math.cos(a));
  assert.ok(Math.abs(210 * Math.sin(a) * t - 100 * t) < 1);
});

test('mine arms after 1s and bursts 6 crumbs; commander drops tuna', () => {
  const g = fakeGame(3);
  const m = spawnAt(g, 'mine', 100, 60, 10, 0);
  for (let i = 0; i < 30; i++) step(g);
  assert.ok(!m.armed);
  for (let i = 0; i < 40; i++) step(g);
  assert.ok(m.armed);
  BEHAVIORS.mine.onDeath(m, g);
  assert.equal(g.ents.filter((e) => e.kind === 'ebullet').length, 6);
  const c = spawnAt(g, 'commander', 50, 50);
  BEHAVIORS.commander.onDeath(c, g);
  assert.equal(g.ents.filter((e) => e.kind === 'tuna').length, 1);
});

test('tuna expires after 8s; deathrat unkillable', () => {
  const g = fakeGame(3);
  const t = spawnAt(g, 'tuna', 50, 50, 0, 0);
  for (let i = 0; i < 60 * 8 + 5; i++) step(g);
  assert.ok(t.dead);
  const d = spawnAt(g, 'deathrat', 50, 50);
  d.hp = 1; BEHAVIORS.deathrat.update(d, 1 / 60, g);
  assert.equal(d.hp, 99);
});

test('determinism', () => {
  const run = () => { const g = fakeGame(6, 99); const a = spawnAt(g, 'mouse', 90, 60, 1, 1); const b = spawnAt(g, 'rat', 700, 60, -1, 0);
    for (let i = 0; i < 600; i++) step(g); return [a.x, a.y, b.x, b.y]; };
  assert.deepEqual(run(), run());
});

test('waves: 24 hand-authored, escalating, well-formed, procedural capped', () => {
  assert.ok(HAND_WAVES >= 20);
  let prev = 0; const names = new Set();
  for (let n = 1; n <= 80; n++) {
    const w = buildWave(n, createRng(n));
    assert.ok(w.name && w.banner && w.spawns.length);
    for (const sp of w.spawns) {
      assert.ok(KINDS[sp.kind] && sp.n >= 1 && sp.at >= 0 && (sp.gap === undefined || sp.gap >= 0.15));
    }
    const tot = Object.values(waveTotals(w)).reduce((a, b) => a + b, 0);
    const pw = Object.entries(waveTotals(w)).reduce((a, [k, v]) => a + v * KINDS[k].score, 0);
    assert.ok(tot <= 80, `wave ${n} total ${tot}`);
    if (n <= HAND_WAVES) { assert.ok(pw >= prev * 0.6, `wave ${n} drops (${pw} < ${prev})`); prev = Math.max(pw, prev * 0.9); names.add(w.name); }
  }
  assert.equal(names.size, HAND_WAVES);
  assert.deepEqual(buildWave(30, createRng(5)), buildWave(30, createRng(5)));
  assert.equal(buildWave(1, createRng(1)).spawns.some((s) => s.kind === 'mine' || s.kind === 'commander'), false);
});
