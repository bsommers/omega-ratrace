// Ship: rotate/aim, inertial thrust, firing, death and respawn.
import { TUNING, BOX, H } from '../core/defs.js';
import { fireShot } from './shots.js';

const TAU = Math.PI * 2;
const wrapPi = (a) => { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };

export function makeShip() {
  return { x: BOX.x0 / 2, y: H / 2, vx: 0, vy: 0, angle: 0, r: TUNING.ship.r, alive: true, invuln: 0, thrusting: false, shots: 0, cool: 0, st: {} };
}

export function respawnShip(g) {
  const s = g.ship;
  Object.assign(s, makeShip(), { invuln: TUNING.ship.invulnAfterDeath });
  g.hull = g.hullMax; g.bus.emit('hull', { hull: g.hull, max: g.hullMax });
  g.fx('ring', s.x, s.y, { color: '#ff9b2e' });
}

/** Update ship motion. canFire false during intro. */
export function updateShip(g, dt, input, canFire) {
  const s = g.ship, T = TUNING.ship;
  if (!s.alive) return;
  if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
  if (s.hurtT > 0) s.hurtT = Math.max(0, s.hurtT - dt);
  s.cool = Math.max(0, s.cool - dt);
  if (input.aim != null && Number.isFinite(input.aim)) {
    const d = wrapPi(input.aim - s.angle), m = T.aimRate * dt;
    s.angle += Math.abs(d) <= m ? d : Math.sign(d) * m;
  } else s.angle += (input.rot || 0) * T.rotSpeed * dt;
  s.angle = wrapPi(s.angle);
  const th = Math.max(0, Math.min(1, input.thrust || 0));
  s.thrusting = th > 0;
  if (s.thrusting) {
    s.vx += Math.cos(s.angle) * T.thrust * th * dt;
    s.vy += Math.sin(s.angle) * T.thrust * th * dt;
    if (((g.tickN) % 3) === 0) g.fx('thrust', s.x - Math.cos(s.angle) * s.r, s.y - Math.sin(s.angle) * s.r, { angle: s.angle + Math.PI });
    if (((g.tickN) % 8) === 0) g.sfx('thrust');
  }
  const k = Math.exp(-T.drag * dt);
  s.vx *= k; s.vy *= k;
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > T.maxSpeed) { s.vx *= T.maxSpeed / sp; s.vy *= T.maxSpeed / sp; }
  s.x += s.vx * dt; s.y += s.vy * dt;
  g.wallBounce(s, T.bounce);
  if (canFire && input.fire && s.cool <= 0) fireShot(g);
}

/** Ship destroyed: lose a life, enter `dying`. */
export function killShip(g, src) {
  const s = g.ship;
  if (!s.alive || s.invuln > 0) return false;
  s.alive = false; s.thrusting = false;
  g.state = 'dying'; g.stateT = 0;
  g.lives = Math.max(0, g.lives - 1);
  g.fx('boom_big', s.x, s.y, { color: '#ff9b2e', n: 40 });
  g.sfx('death'); g.sfx('boom_big');
  g.shakeScreen(14, 0.6);
  g.bus.emit('flash', { color: '#ffffff', a: 0.6, dur: 0.25 });
  g.bus.emit('hitstop', { ms: 90 });
  g.bus.emit('life', { lives: g.lives });
  g.resetCombo();
  return true;
}
