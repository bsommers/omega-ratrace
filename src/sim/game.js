// Omega Ratrace simulation core. Pure logic, deterministic, no DOM. See ARCHITECTURE.md section 4.
import { W, H, BOX, TUNING, KINDS, TAUNTS, HULL_INVULN } from '../core/defs.js';
import { createRng } from '../core/rng.js';
import { createBus } from '../core/events.js';
import { makeShip, respawnShip, updateShip, killShip } from './player.js';
import { updateShots } from './shots.js';
import { initScore, chainKill, resetCombo, tickCombo, addScore } from './score.js';

// Sibling modules are owned by sim-enemies; tolerate them being absent or half-written.
let buildWaveExt = null, BEHAVIORS_EXT = null;
try { const m = await import('./waves.js'); if (typeof m.buildWave === 'function') buildWaveExt = m.buildWave; } catch { /* fallback */ }
try { const m = await import('./enemies.js'); if (m.BEHAVIORS) BEHAVIORS_EXT = m.BEHAVIORS; } catch { /* fallback */ }

function fallbackWave(n) {
  return { name: 'Fallback ' + n, banner: 'WAVE ' + n, spawns: [{ at: 0.5, kind: 'mouse', n: 3 + n, gap: 0.5 }] };
}

const ENEMY_KINDS = new Set(['mouse', 'rat', 'commander', 'mine', 'deathrat']);
const PICKUPS = new Set(['tuna']);

export function createGame(opts = {}) {
  const { seed = 1, startWave = 1, behaviors = null, buildWave = null, hiscore = 0 } = opts;
  const hullMax = Math.max(1, Math.floor(Number(opts.hull) || 5));
  const bus = opts.bus ?? createBus();
  const BEH = behaviors ?? BEHAVIORS_EXT ?? {};
  const mkWave = buildWave ?? buildWaveExt ?? fallbackWave;
  const rng = createRng(seed);

  const g = {
    t: 0, tickN: 0, state: 'intro', stateT: 0, wave: 0, waveT: 0, ents: [], nextId: 1, paused: false,
    ship: makeShip(), lives: TUNING.lives, bombs: TUNING.ship.bombs, shake: 0, rng, bus, schedule: [], schedIdx: 0,
    deathRatSpawned: false, waveBonus: 0, hull: hullMax, hullMax,
  };
  initScore(g, hiscore);

  g.sfx = (name, x, y) => bus.emit('sfx', x === undefined ? { name } : { name, x, y });
  g.fx = (type, x, y, o) => bus.emit('fx', o ? { type, x, y, opts: o } : { type, x, y });
  g.popup = (text, x, y, color) => bus.emit('popup', { text, x, y, color });
  g.shakeScreen = (mag, dur = 0.3) => { g.shake = Math.max(g.shake, mag); bus.emit('shake', { mag, dur }); };
  g.resetCombo = () => resetCombo(g);

  g.spawn = (kind, props = {}) => {
    const k = KINDS[kind] || {};
    const team = kind === 'hairball' ? 'player' : PICKUPS.has(kind) ? 'pickup' : 'enemy';
    const e = {
      id: g.nextId++, kind, x: 0, y: 0, vx: 0, vy: 0, angle: 0, r: k.r ?? 8, hp: k.hp ?? 1, t: 0, dead: false, team, st: {},
      ...props,
    };
    if (kind === 'ebullet') { e.life = props.life ?? TUNING.ebullet.life; }
    g.ents.push(e);
    BEH[kind]?.init?.(e, g);
    return e;
  };

  g.spawnFromBox = (kind, props = {}) => {
    const k = KINDS[kind] || { r: 8, speed: 60 };
    const wTop = BOX.x1 - BOX.x0, hSide = BOX.y1 - BOX.y0;
    let p = rng.next() * (2 * wTop + 2 * hSide), x, y, nx = 0, ny = 0;
    if (p < wTop) { x = BOX.x0 + p; y = BOX.y0; ny = -1; }
    else if ((p -= wTop) < wTop) { x = BOX.x0 + p; y = BOX.y1; ny = 1; }
    else if ((p -= wTop) < hSide) { x = BOX.x0; y = BOX.y0 + p; nx = -1; }
    else { p -= hSide; x = BOX.x1; y = BOX.y0 + p; nx = 1; }
    const a = Math.atan2(ny, nx) + rng.range(-0.5, 0.5), sp = props.speed ?? k.speed ?? 60;
    x += nx * (k.r + 2); y += ny * (k.r + 2);
    const e = g.spawn(kind, { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, angle: a, ...props });
    g.sfx('launch', x, y); g.fx('launch', x, y, { angle: a });
    return e;
  };

  g.enemiesAlive = () => {
    let n = 0;
    for (const e of g.ents) if (!e.dead && e.team === 'enemy' && ENEMY_KINDS.has(e.kind) && e.kind !== 'deathrat') n++;
    return n;
  };

  g.wallBounce = (e, rest = 1) => {
    const r = e.r; let hit = false;
    if (e.x < r) { e.x = r; if (e.vx < 0) e.vx = -e.vx * rest; hit = true; }
    else if (e.x > W - r) { e.x = W - r; if (e.vx > 0) e.vx = -e.vx * rest; hit = true; }
    if (e.y < r) { e.y = r; if (e.vy < 0) e.vy = -e.vy * rest; hit = true; }
    else if (e.y > H - r) { e.y = H - r; if (e.vy > 0) e.vy = -e.vy * rest; hit = true; }
    const cx = Math.max(BOX.x0, Math.min(BOX.x1, e.x)), cy = Math.max(BOX.y0, Math.min(BOX.y1, e.y));
    let dx = e.x - cx, dy = e.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      let nx, ny;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; e.x = cx + nx * r; e.y = cy + ny * r; }
      else { // centre inside box: exit through nearest face
        const l = e.x - BOX.x0, rr = BOX.x1 - e.x, t = e.y - BOX.y0, b = BOX.y1 - e.y, m = Math.min(l, rr, t, b);
        nx = ny = 0;
        if (m === l) { nx = -1; e.x = BOX.x0 - r; } else if (m === rr) { nx = 1; e.x = BOX.x1 + r; }
        else if (m === t) { ny = -1; e.y = BOX.y0 - r; } else { ny = 1; e.y = BOX.y1 + r; }
      }
      const vn = e.vx * nx + e.vy * ny;
      if (vn < 0) { e.vx -= (1 + rest) * vn * nx; e.vy -= (1 + rest) * vn * ny; }
      hit = true;
    }
    if (hit && (e.st.bt === undefined || g.t - e.st.bt >= 0.1)) {
      e.st.bt = g.t; g.sfx('bounce', e.x, e.y); g.fx('spark', e.x, e.y, { n: 3 });
    }
    return hit;
  };

  g.hurt = (e, dmg = 1, src) => {
    if (e.dead) return;
    if (e.kind === 'deathrat') { g.fx('spark', e.x, e.y, { n: 4 }); g.sfx('hit', e.x, e.y); return; }
    BEH[e.kind]?.onHit?.(e, dmg, g, src);
    e.hp -= dmg;
    if (e.hp <= 0) g.kill(e, src);
    else { g.sfx('hit', e.x, e.y); g.fx('spark', e.x, e.y, { n: 5 }); }
  };

  g.kill = (e, src) => {
    if (e.dead || e.kind === 'deathrat') return;
    e.dead = true;
    const k = KINDS[e.kind] || {};
    if (e.team === 'enemy' && ENEMY_KINDS.has(e.kind)) {
      const mult = chainKill(g), pts = (k.score || 0) * mult;
      addScore(g, pts);
      g.popup(mult > 1 ? `${pts} x${mult}` : String(pts), e.x, e.y - 8);
      const big = e.kind === 'rat' || e.kind === 'commander';
      g.fx(big ? 'boom_big' : 'boom_small', e.x, e.y, { color: undefined });
      g.sfx(big ? 'boom_big' : 'boom_small', e.x, e.y);
      if (big) g.shakeScreen(4, 0.2);
      if (e.kind === 'mine') {
        g.sfx('mine_burst', e.x, e.y); g.fx('crumbs', e.x, e.y, { n: 6 });
        const off = rng.next() * Math.PI * 2;
        for (let i = 0; i < 6; i++) {
          const a = off + (i * Math.PI) / 3;
          g.spawn('ebullet', { x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, angle: a, r: 4, life: 1.5 });
        }
      }
    } else if (e.kind === 'ebullet') g.fx('spark', e.x, e.y, { n: 3 });
    BEH[e.kind]?.onDeath?.(e, g);
  };

  function beginWave(n) {
    g.wave = n; g.waveT = 0; g.state = 'intro'; g.stateT = 0; g.deathRatSpawned = false;
    const w = mkWave(n, rng) || fallbackWave(n);
    const sched = [];
    for (const s of w.spawns || []) {
      const cnt = s.n ?? 1, gap = s.gap ?? 0.4;
      for (let i = 0; i < cnt; i++) sched.push({ at: s.at + i * gap, kind: s.kind });
    }
    sched.sort((a, b) => a.at - b.at);
    g.schedule = sched; g.schedIdx = 0; g.waveName = w.name;
    bus.emit('wave', { n, name: w.name });
    bus.emit('banner', { text: w.banner || `WAVE ${n}`, sub: w.name, dur: TUNING.introTime });
    g.sfx('wave_start');
    bus.emit('music', { name: n % 2 ? 'wave_a' : 'wave_b' });
  }

  function bomb() {
    g.bombs--; bus.emit('bombs', { n: g.bombs });
    g.sfx('bomb'); g.shakeScreen(18, 0.7);
    bus.emit('flash', { color: '#ffffff', a: 0.7, dur: 0.3 });
    g.fx('ring', g.ship.x, g.ship.y, { r: TUNING.bombRadius, color: '#ff9b2e' });
    const R = TUNING.bombRadius;
    for (const e of g.ents.slice()) {
      if (e.dead || e.team !== 'enemy' || e.kind === 'deathrat') continue;
      if (Math.hypot(e.x - g.ship.x, e.y - g.ship.y) <= R + e.r) {
        if (e.kind === 'ebullet') { e.dead = true; g.fx('spark', e.x, e.y, { n: 3 }); } else g.kill(e, 'bomb');
      }
    }
  }

  function updateEntities(dt) {
    for (const e of g.ents.slice()) {
      if (e.dead) continue;
      if (e.kind === 'hairball' || e.kind === 'ebullet') continue;
      e.t += dt;
      BEH[e.kind]?.update?.(e, dt, g);
      if (e.dead) continue;
      if (e.kind === 'tuna' && e.t >= 8) { e.dead = true; continue; }
      e.x += e.vx * dt; e.y += e.vy * dt;
      const rest = TUNING.restitution[e.kind];
      if (rest !== undefined) g.wallBounce(e, rest);
    }
    updateShots(g, dt);
  }

  function collisions() {
    const s = g.ship;
    // shots vs enemies
    for (const h of g.ents) {
      if (h.dead || h.kind !== 'hairball') continue;
      for (const e of g.ents) {
        if (e.dead || e.team !== 'enemy' || !ENEMY_KINDS.has(e.kind)) continue;
        const rr = h.r + e.r;
        if ((h.x - e.x) ** 2 + (h.y - e.y) ** 2 <= rr * rr) { h.dead = true; g.hurt(e, 1, 'shot'); break; }
      }
    }
    if (!s.alive) return;
    for (const e of g.ents.slice()) {
      if (e.dead) continue;
      const rr = s.r + e.r;
      if ((s.x - e.x) ** 2 + (s.y - e.y) ** 2 > rr * rr) continue;
      if (e.team === 'pickup') {
        if (e.kind === 'tuna') {
          e.dead = true; addScore(g, KINDS.tuna.score);
          if (g.bombs < 3) { g.bombs++; bus.emit('bombs', { n: g.bombs }); }
          if (g.hull < g.hullMax) { g.hull++; bus.emit('hull', { hull: g.hull, max: g.hullMax }); }
          g.sfx('pickup', e.x, e.y); g.popup('TUNA! +BOMB +HULL', e.x, e.y - 10, '#7df9ff');
        }
      } else if (e.team === 'enemy') {
        if (e.kind === 'mine' && e.t < 1) continue; // unarmed
        if (s.invuln > 0) continue;
        if (hullHit(e)) return;
      }
    }
  }

  /** Damaging contact: costs hull; returns true if the ship died (caller stops scanning). */
  function hullHit(e) {
    const dmg = e.kind === 'deathrat' ? 2 : 1;
    let nx = s_().x - e.x, ny = s_().y - e.y; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    const sh = s_();
    g.hull = Math.max(0, g.hull - dmg);
    bus.emit('hull', { hull: g.hull, max: g.hullMax });
    if (e.kind === 'mine' || e.kind === 'ebullet' || e.kind === 'crumb') { if (e.kind === 'mine') g.kill(e, 'ship'); else e.dead = true; }
    else { const sp = Math.max(Math.hypot(e.vx, e.vy), 60); e.vx = -nx * sp; e.vy = -ny * sp; e.x -= nx * 4; e.y -= ny * 4; }
    if (g.hull <= 0) { killShip(g, e.kind); return true; }
    sh.invuln = HULL_INVULN; sh.hurtT = HULL_INVULN; // hurtT drives the red hit tint
    sh.vx += nx * 140; sh.vy += ny * 140;
    g.sfx('hit', sh.x, sh.y); g.fx('spark', sh.x, sh.y, { n: 8 });
    g.shakeScreen(6, 0.25);
    return false;
  }
  const s_ = () => g.ship;

  function runSchedule() {
    while (g.schedIdx < g.schedule.length && g.schedule[g.schedIdx].at <= g.waveT) {
      g.spawnFromBox(g.schedule[g.schedIdx].kind); g.schedIdx++;
    }
  }

  g.update = (dt, input = {}) => {
    dt = Math.min(Math.max(dt, 0), 1 / 30);
    if (input.pause !== undefined && !!input.pause !== g.paused) { g.paused = !!input.pause; bus.emit('pause', { on: g.paused }); }
    if (g.paused) return;
    g.t += dt; g.tickN++; g.stateT += dt;
    g.shake = Math.max(0, g.shake - dt * 30);
    tickCombo(g, dt);
    let live = 0;
    for (const e of g.ents) if (!e.dead && e.kind === 'hairball') live++;
    g.ship.shots = live;

    switch (g.state) {
      case 'intro':
        updateShip(g, dt, input, false);
        updateEntities(dt);
        if (g.stateT >= TUNING.introTime) { g.state = 'play'; g.stateT = 0; g.waveT = 0; }
        break;
      case 'play':
        g.waveT += dt;
        updateShip(g, dt, input, true);
        if (input.bomb && g.bombs > 0 && g.ship.alive) bomb();
        runSchedule();
        if (!g.deathRatSpawned && g.waveT >= TUNING.deathRatAfter) {
          g.deathRatSpawned = true; g.spawnFromBox('deathrat'); g.sfx('deathrat_warn');
          bus.emit('taunt', { text: rng.pick(TAUNTS), dur: 2.5 });
        }
        updateEntities(dt);
        collisions();
        if (g.state === 'play' && g.schedIdx >= g.schedule.length && g.enemiesAlive() === 0) {
          g.state = 'waveclear'; g.stateT = 0;
          for (const e of g.ents) if (e.kind === 'ebullet' || e.kind === 'deathrat') e.dead = true;
          g.waveBonus = g.wave * 250;
          addScore(g, g.waveBonus);
          g.sfx('wave_clear');
          bus.emit('banner', { text: 'WAVE CLEAR', sub: `BONUS ${g.waveBonus}`, dur: TUNING.waveClearDelay });
        }
        break;
      case 'dying':
        updateEntities(dt);
        if (g.stateT >= TUNING.ship.dyingTime) {
          if (g.lives <= 0) {
            g.state = 'gameover'; g.stateT = 0;
            bus.emit('gameover', { score: g.score });
            g.sfx('gameover'); bus.emit('music', { name: 'gameover' });
          } else { respawnShip(g); g.state = 'play'; g.stateT = 0; }
        }
        break;
      case 'waveclear':
        updateShip(g, dt, input, false);
        updateEntities(dt);
        if (g.stateT >= TUNING.waveClearDelay) beginWave(g.wave + 1);
        break;
      case 'gameover':
        updateEntities(dt);
        break;
    }
    g.ents = g.ents.filter((e) => !e.dead);
  };

  bus.emit('life', { lives: g.lives }); bus.emit('hull', { hull: g.hull, max: g.hullMax }); bus.emit('bombs', { n: g.bombs });
  bus.emit('score', { score: 0, delta: 0, combo: 0 });
  beginWave(startWave);
  return g;
}
