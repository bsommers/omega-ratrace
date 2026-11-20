// Player hairballs (ricochet) and enemy bullets.
import { TUNING } from '../core/defs.js';

export function fireShot(g) {
  const s = g.ship, T = TUNING.shot;
  if (s.shots >= TUNING.ship.maxShots) return null;
  s.cool = TUNING.ship.fireCooldown;
  const c = Math.cos(s.angle), sn = Math.sin(s.angle);
  const e = g.spawn('hairball', {
    x: s.x + c * (s.r + 2), y: s.y + sn * (s.r + 2),
    vx: c * T.speed + s.vx * 0.5, vy: sn * T.speed + s.vy * 0.5, angle: s.angle, life: T.life,
  });
  e.st.bounces = 0;
  s.shots++;
  g.sfx('fire');
  return e;
}

/** Integrate hairballs and enemy bullets. */
export function updateShots(g, dt) {
  for (const e of g.ents) {
    if (e.dead) continue;
    if (e.kind !== 'hairball' && e.kind !== 'ebullet') continue;
    e.t += dt;
    if (e.t >= (e.life ?? 99)) { e.dead = true; continue; }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.kind === 'hairball') {
      if (g.wallBounce(e, 1)) {
        e.st.bounces = (e.st.bounces || 0) + 1;
        if (e.st.bounces > TUNING.shot.ricochets) { e.dead = true; g.fx('spark', e.x, e.y, { n: 4 }); }
        else e.angle = Math.atan2(e.vy, e.vx);
      }
    } else if (g.wallBounce(e, 1)) {
      e.dead = true; g.fx('spark', e.x, e.y, { n: 3 });
    }
  }
}
