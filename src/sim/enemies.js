// Enemy behaviours (ARCHITECTURE.md section 4). Deterministic: only g.rng, no Math.random.
import { W, H, BOX, KINDS, TUNING } from '../core/defs.js';

const hyp = Math.hypot;
const wave = (g) => Math.max(1, g.wave || 1);
const speedScale = (g) => Math.min(1.6, 1 + (wave(g) - 1) * 0.025);

function limit(e, max) {
  const s = hyp(e.vx, e.vy);
  if (s > max) { e.vx *= max / s; e.vy *= max / s; }
}
function setSpeed(e, sp) {
  const s = hyp(e.vx, e.vy);
  if (s < 1e-6) { e.vx = sp; e.vy = 0; return; }
  e.vx *= sp / s; e.vy *= sp / s;
}

// Repulsion vector from walls and the Mouse Hole box (wall-aware steering). Magnitude 0..1 each.
function wallAvoid(x, y, r, margin) {
  let ax = 0, ay = 0;
  const m = margin + r;
  if (x < m) ax += (m - x) / m;
  if (x > W - m) ax -= (x - (W - m)) / m;
  if (y < m) ay += (m - y) / m;
  if (y > H - m) ay -= (y - (H - m)) / m;
  // nearest point on BOX
  const cx = Math.max(BOX.x0, Math.min(BOX.x1, x)), cy = Math.max(BOX.y0, Math.min(BOX.y1, y));
  let dx = x - cx, dy = y - cy;
  let d = hyp(dx, dy);
  if (d === 0) { // inside box: push out to nearest edge
    const l = x - BOX.x0, rr = BOX.x1 - x, t = y - BOX.y0, b = BOX.y1 - y;
    const mn = Math.min(l, rr, t, b);
    dx = mn === l ? -1 : mn === rr ? 1 : 0; dy = mn === t ? -1 : mn === b ? 1 : 0; d = 0.001;
    ax += dx * 2; ay += dy * 2;
  } else if (d < m) {
    const k = (m - d) / m;
    ax += (dx / d) * k; ay += (dy / d) * k;
  }
  return [ax, ay];
}

function segHitsBox(x0, y0, x1, y1, pad) {
  const n = Math.max(2, Math.ceil(hyp(x1 - x0, y1 - y0) / 8));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    if (x > BOX.x0 - pad && x < BOX.x1 + pad && y > BOX.y0 - pad && y < BOX.y1 + pad) return true;
  }
  return false;
}

// Steer velocity toward (tx,ty) at speed sp, turn rate limited, with wall avoidance.
function steer(e, tx, ty, sp, dt, turn, margin = 46, avoidK = 2.2) {
  let dx = tx - e.x, dy = ty - e.y;
  let d = hyp(dx, dy) || 1;
  dx /= d; dy /= d;
  // path blocked by the Mouse Hole? head for the best inflated corner instead (shortest detour)
  const pad = e.r + margin + 8;
  if (segHitsBox(e.x, e.y, tx, ty, e.r + 2)) {
    let best = null, bd = Infinity;
    const st = e.st || (e.st = {});
    const cs = [[BOX.x0 - pad, BOX.y0 - pad], [BOX.x1 + pad, BOX.y0 - pad], [BOX.x1 + pad, BOX.y1 + pad], [BOX.x0 - pad, BOX.y1 + pad]];
    if (st.wp != null) { // hysteresis: keep the chosen corner until reached
      const w = cs[st.wp];
      if (hyp(w[0] - e.x, w[1] - e.y) > 30 && !segHitsBox(e.x, e.y, w[0], w[1], e.r + 2)) best = w; else st.wp = null;
    }
    if (!best) for (let i = 0; i < 4; i++) {
      const [cx, cy] = cs[i];
      if (hyp(cx - e.x, cy - e.y) < 30 || segHitsBox(e.x, e.y, cx, cy, e.r + 2)) continue;
      const tot = hyp(cx - e.x, cy - e.y) + hyp(tx - cx, ty - cy);
      if (tot < bd) { bd = tot; best = cs[i]; st.wp = i; }
    }
    if (!best) { // inside the margin ring: pick nearest corner
      for (const [cx, cy] of cs) { const t = hyp(cx - e.x, cy - e.y); if (t < bd) { bd = t; best = [cx, cy]; } }
    }
    dx = best[0] - e.x; dy = best[1] - e.y;
    d = hyp(dx, dy) || 1; dx /= d; dy /= d;
  }
  else if (e.st) e.st.wp = null;
  const [ax, ay] = wallAvoid(e.x, e.y, e.r, margin);
  dx += ax * avoidK; dy += ay * avoidK;
  const dl = hyp(dx, dy) || 1;
  dx /= dl; dy /= dl;
  // rotate current heading toward desired, limited by turn*dt
  const cur = Math.atan2(e.vy, e.vx);
  let want = Math.atan2(dy, dx) - cur;
  while (want > Math.PI) want -= 2 * Math.PI;
  while (want < -Math.PI) want += 2 * Math.PI;
  const lim = turn * dt;
  const a = cur + Math.max(-lim, Math.min(lim, want));
  e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
  e.angle = a;
}

// Lead-aim: angle to hit a target moving (tvx,tvy) with projectile speed s from (x,y).
export function leadAngle(x, y, tx, ty, tvx, tvy, s) {
  const rx = tx - x, ry = ty - y;
  const a = tvx * tvx + tvy * tvy - s * s;
  const b = 2 * (rx * tvx + ry * tvy);
  const c = rx * rx + ry * ry;
  let t;
  if (Math.abs(a) < 1e-6) t = b !== 0 ? -c / b : 0;
  else {
    const disc = b * b - 4 * a * c;
    if (disc < 0) t = hyp(rx, ry) / s;
    else {
      const sq = Math.sqrt(disc);
      const t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
      t = Math.min(t1 > 0 ? t1 : Infinity, t2 > 0 ? t2 : Infinity);
      if (!isFinite(t)) t = hyp(rx, ry) / s;
    }
  }
  t = Math.max(0, Math.min(t, 1.5));
  return Math.atan2(ry + tvy * t, rx + tvx * t);
}

function shipOk(g) { return g.ship && g.ship.alive !== false; }

function fireBullet(g, e, ang) {
  const sp = TUNING.ebullet.speed;
  g.spawn('ebullet', {
    x: e.x + Math.cos(ang) * (e.r + 4), y: e.y + Math.sin(ang) * (e.r + 4),
    vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, angle: ang, life: TUNING.ebullet.life,
  });
}

export const BEHAVIORS = {
  mouse: {
    init(e, g) {
      e.st.base = KINDS.mouse.speed * speedScale(g) * (0.85 + 0.3 * g.rng.next());
      e.st.phase = g.rng.next() * 6.283;
      e.st.chase = Math.min(0.9, 0.35 + wave(g) * 0.03); // how strongly it homes
      if (!e.vx && !e.vy) { const a = g.rng.next() * 6.283; e.vx = Math.cos(a); e.vy = Math.sin(a); }
      setSpeed(e, e.st.base);
    },
    update(e, dt, g) {
      const sp = e.st.base;
      let tx = e.x + e.vx, ty = e.y + e.vy;
      if (shipOk(g)) { tx = g.ship.x; ty = g.ship.y; }
      // flocking: light cohesion/alignment/separation vs nearby mice
      let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
      const ents = g.ents || [];
      for (let i = 0; i < ents.length; i++) {
        const o = ents[i];
        if (o === e || o.kind !== 'mouse' || o.dead) continue;
        const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy);
        if (d > 90 || d === 0) continue;
        n++; ax += o.vx; ay += o.vy; cx += o.x; cy += o.y;
        if (d < 32) { sx += dx / d * (32 - d) / 32; sy += dy / d * (32 - d) / 32; }
      }
      // base desired direction: weave toward ship
      let dx = tx - e.x, dy = ty - e.y;
      const dl = hyp(dx, dy) || 1;
      dx /= dl; dy /= dl;
      const wob = Math.sin(g.t * 1.7 + e.st.phase) * 0.35;
      const c = Math.cos(wob), s = Math.sin(wob);
      let wx = dx * c - dy * s, wy = dx * s + dy * c;
      wx *= e.st.chase; wy *= e.st.chase;
      const hl = hyp(e.vx, e.vy) || 1;
      wx += (e.vx / hl) * (1 - e.st.chase * 0.5); wy += (e.vy / hl) * (1 - e.st.chase * 0.5);
      if (n) {
        wx += (ax / n / sp) * 0.25 + ((cx / n - e.x) / 90) * 0.12;
        wy += (ay / n / sp) * 0.25 + ((cy / n - e.y) / 90) * 0.12;
      }
      wx += sx * 0.9; wy += sy * 0.9;
      const l = hyp(wx, wy) || 1;
      steer(e, e.x + (wx / l) * 100, e.y + (wy / l) * 100, sp, dt, 2.2, 34, 1.8);
    },
  },

  rat: {
    init(e, g) {
      e.st.base = KINDS.rat.speed * speedScale(g);
      if (!e.vx && !e.vy) { const a = g.rng.next() * 6.283; e.vx = Math.cos(a); e.vy = Math.sin(a); }
      setSpeed(e, e.st.base * 0.8);
      e.st.lock = 0;
    },
    update(e, dt, g) {
      const base = e.st.base;
      e.st.lock += dt;
      // ramp up to full speed over 1 s after launch
      const sp = base * Math.min(1, 0.6 + 0.4 * e.st.lock);
      let tx = e.x + e.vx, ty = e.y + e.vy;
      if (shipOk(g)) {
        // intercept: aim slightly ahead of the ship
        const d = hyp(g.ship.x - e.x, g.ship.y - e.y);
        const t = Math.min(0.6, d / Math.max(sp, 1));
        tx = g.ship.x + (g.ship.vx || 0) * t * 0.5; ty = g.ship.y + (g.ship.vy || 0) * t * 0.5;
      }
      steer(e, tx, ty, sp, dt, 3.0, 40, 2.4);
    },
  },

  commander: {
    init(e, g) {
      e.st.base = KINDS.commander.speed * Math.min(1.4, speedScale(g));
      e.st.cd = 1.2 + g.rng.next() * 1.0;
      e.st.burstLeft = 0; e.st.burstGap = 0; e.st.burstAng = 0;
      e.st.dir = g.rng.chance(0.5) ? 1 : -1;
      if (!e.vx && !e.vy) { const a = g.rng.next() * 6.283; e.vx = Math.cos(a); e.vy = Math.sin(a); }
      setSpeed(e, e.st.base);
    },
    update(e, dt, g) {
      // keep orbiting the Mouse Hole at medium distance, cheese-pellet bursts at the ship
      const cxb = (BOX.x0 + BOX.x1) / 2, cyb = (BOX.y0 + BOX.y1) / 2;
      const ox = e.x - cxb, oy = e.y - cyb, ol = hyp(ox, oy) || 1;
      const tx = e.x + (-oy / ol) * e.st.dir * 100, ty = e.y + (ox / ol) * e.st.dir * 100;
      steer(e, tx, ty, e.st.base, dt, 1.6, 44, 2.0);
      if (!shipOk(g)) return;
      if (e.st.burstLeft > 0) {
        e.st.burstGap -= dt;
        if (e.st.burstGap <= 0) {
          fireBullet(g, e, e.st.burstAng + (g.rng.next() - 0.5) * 0.08);
          g.sfx && g.sfx('ebullet');
          e.st.burstLeft--; e.st.burstGap = 0.11;
          if (e.st.burstLeft === 0) e.st.cd = Math.max(1.4, 2.8 - wave(g) * 0.05) + g.rng.next() * 0.8;
        }
      } else {
        e.st.cd -= dt;
        if (e.st.cd <= 0) {
          e.st.burstAng = leadAngle(e.x, e.y, g.ship.x, g.ship.y, g.ship.vx || 0, g.ship.vy || 0, TUNING.ebullet.speed);
          e.st.burstLeft = Math.min(5, 3 + Math.floor(wave(g) / 8));
          e.st.burstGap = 0;
        }
      }
    },
    onDeath(e, g) {
      g.spawn('tuna', { x: e.x, y: e.y, vx: 0, vy: 0 });
    },
  },

  mine: {
    init(e, g) {
      e.st.armT = 1;
      e.st.armed = false;
      const a = Math.atan2(e.vy, e.vx);
      const sp = KINDS.mine.speed;
      e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
    },
    update(e, dt, g) {
      e.st.armT -= dt;
      if (!e.st.armed && e.st.armT <= 0) e.st.armed = true;
      e.armed = e.st.armed;
      limit(e, KINDS.mine.speed);
      const [ax, ay] = wallAvoid(e.x, e.y, e.r, 20);
      e.vx += ax * 40 * dt; e.vy += ay * 40 * dt;
      e.angle = (e.angle || 0) + dt * 1.5;
    },
    onDeath(e, g) {
      g.sfx && g.sfx('mine_burst');
      g.fx && g.fx('crumbs', e.x, e.y, { n: 12 });
      const a0 = g.rng.next() * 6.283;
      for (let i = 0; i < 6; i++) {
        const a = a0 + i * Math.PI / 3;
        g.spawn('ebullet', { x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 6,
          vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, angle: a, r: 4, life: 1.5 });
      }
    },
  },

  deathrat: {
    init(e, g) {
      e.st.base = KINDS.deathrat.speed;
      if (!e.vx && !e.vy) { e.vx = e.st.base; e.vy = 0; }
      setSpeed(e, e.st.base);
    },
    update(e, dt, g) {
      e.hp = 99;
      let tx = e.x + e.vx, ty = e.y + e.vy;
      if (shipOk(g)) { tx = g.ship.x + (g.ship.vx || 0) * 0.25; ty = g.ship.y + (g.ship.vy || 0) * 0.25; }
      steer(e, tx, ty, e.st.base, dt, 2.6, 40, 2.4);
    },
    onHit(e) { e.hp = 99; },
  },

  tuna: {
    init(e) { e.vx = 0; e.vy = 0; e.st.life = 8; },
    update(e, dt) {
      e.vx = 0; e.vy = 0;
      e.st.life -= dt;
      e.angle = (e.angle || 0) + dt * 2;
      e.wobble = Math.sin(e.t * 5) * 2;
      if (e.st.life <= 0) e.dead = true;
    },
  },
};
