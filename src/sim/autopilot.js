// Autopilot: createAutopilot({skill}) -> { act(game) } returning the ARCHITECTURE s4 input.
// Pure/deterministic: no Math.random; wobble derives from game.t. Node-safe.
import { BOX, W, H, TUNING } from '../core/defs.js';

const CX = (BOX.x0 + BOX.x1) / 2, CY = (BOX.y0 + BOX.y1) / 2;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// Nearest point on BOX rect / outer wall distance helper: how far is p from the "ring mid-line" rectangle.
function ringTangent(x, y, dir) {
  // Mid-line rectangle: inset midway between BOX and outer wall.
  const mx0 = BOX.x0 / 2, mx1 = (BOX.x1 + W) / 2, my0 = BOX.y0 / 2, my1 = (BOX.y1 + H) / 2;
  const cx = Math.min(Math.max(x, mx0), mx1), cy = Math.min(Math.max(y, my0), my1);
  // Determine which side we are nearest to and give clockwise (screen) tangent, plus pull toward mid-line.
  const dl = Math.abs(x - mx0), dr = Math.abs(x - mx1), dt = Math.abs(y - my0), db = Math.abs(y - my1);
  const m = Math.min(dl, dr, dt, db);
  let tx = 0, ty = 0;
  if (m === dt) { tx = 1; ty = Math.max(-1.2, Math.min(1.2, (my0 - y) * 0.05)); }          // top: go right
  else if (m === dr) { ty = 1; tx = Math.max(-1.2, Math.min(1.2, (mx1 - x) * 0.05)); }     // right: go down
  else if (m === db) { tx = -1; ty = Math.max(-1.2, Math.min(1.2, (my1 - y) * 0.05)); }    // bottom: go left
  else { ty = -1; tx = Math.max(-1.2, Math.min(1.2, (mx0 - x) * 0.05)); }                  // left: go up
  void cx; void cy;
  return { x: tx * dir, y: ty * dir };
}

export function createAutopilot(opts = {}) {
  const skill = Math.min(1, Math.max(0, fin(opts.skill, 0.7)));
  const cruise = opts.cruise ?? (20 + 57 * skill);
  const dodgeR = opts.dodgeR ?? (10 + 21 * skill);
  const aimErrMax = 0.32 - 0.22 * skill;       // fire tolerance (rad)
  const wobble = (1 - skill) * 0.25;
  let dir = 1, lastFlip = 0, lastWave = -1, lastBomb = -99;

  function act(g) {
    const out = { rot: 0, thrust: 0, fire: false, bomb: false, aim: null };
    const s = g && g.ship;
    if (!s || !s.alive || (g.state !== 'play' && g.state !== 'intro')) return out;
    const sx = fin(s.x), sy = fin(s.y), svx = fin(s.vx), svy = fin(s.vy);
    const ents = g.ents || [];
    const t = fin(g.t);
    if (g.wave !== lastWave) { lastWave = g.wave; }

    // --- classify entities
    let nearT = null, nearD = 1e9, tuna = null, tunaD = 1e9;
    let rx = 0, ry = 0, danger = 0, minDanger = 1e9, bombThreat = 0;
    for (const e of ents) {
      if (!e || e.dead) continue;
      const ex = fin(e.x), ey = fin(e.y), evx = fin(e.vx), evy = fin(e.vy);
      const dx = ex - sx, dy = ey - sy; const d = Math.hypot(dx, dy) || 1e-3;
      if (e.team === 'pickup' || e.kind === 'tuna') { if (d < tunaD) { tunaD = d; tuna = e; } continue; }
      const isShotAtMe = e.kind === 'ebullet' || e.kind === 'crumb';
      const harmful = e.team === 'enemy' || isShotAtMe || e.kind === 'mine';
      if (!harmful) continue;
      // closing speed
      const rvx = evx - svx, rvy = evy - svy;
      const closing = -(dx * rvx + dy * rvy) / d;
      // time-to-closest approach
      const rv2 = rvx * rvx + rvy * rvy;
      let tc = rv2 > 1 ? -(dx * rvx + dy * rvy) / rv2 : 0; tc = Math.min(Math.max(tc, 0), opts.tcMax ?? 0.8);
      const cxp = dx + rvx * tc, cyp = dy + rvy * tc; const dmin = Math.hypot(cxp, cyp);
      const rad = fin(e.r, 10) + s.r + dodgeR * (e.kind === 'deathrat' ? 1.5 : 1);
      if (dmin < rad || d < rad) {
        const w = (rad - Math.min(dmin, d) + 1) / rad * (1 + Math.max(0, closing) / 200);
        rx -= (dx / d) * w; ry -= (dy / d) * w; danger += w; if (d < minDanger) minDanger = d;
      }
      if (d < 70) bombThreat++;
      // target selection: enemies only (mines are shootable too but lower priority; not deathrat)
      if (e.kind === 'deathrat' || isShotAtMe) continue;
      if (e.kind === 'mine' && e.t < 0) continue;
      let pri = d;
      if (e.kind === 'mine') pri = d * 1.3; // shooting mines makes crumbs; prefer others unless close
      if (e.kind === 'commander') pri = d * 0.8;
      if (pri < nearD) { nearD = pri; nearT = e; }
    }

    // --- bomb when swarmed or deathrat very close
    if (g.bombs > 0 && (bombThreat >= 3 || (minDanger < 38 && danger > 2.2)) && t - lastBomb > 1.5 && s.invuln <= 0) {
      out.bomb = true; lastBomb = t;
    }

    // --- desired velocity: orbit + tuna pull + dodge
    const tan = ringTangent(sx, sy, dir);
    let dvx = tan.x * cruise, dvy = tan.y * cruise;
    if (tuna && tunaD < 260 && tunaD > 1) { const k = tunaD < 40 ? 1 : 0.9; dvx = (tuna.x - sx) / tunaD * 170 * k; dvy = (tuna.y - sy) / tunaD * 170 * k; }
    // anti wall-camp: push away from outer wall / BOX when slow & touching
    const dOut = Math.min(sx, W - sx, sy, H - sy);
    const dBox = Math.max(BOX.x0 - sx, sx - BOX.x1, BOX.y0 - sy, sy - BOX.y1);
    const margin = 28;
    if (dOut < margin) { dvx += (CX - sx) * 0.004 * 60 * (margin - dOut) / margin; dvy += (CY - sy) * 0.004 * 60 * (margin - dOut) / margin; }
    if (dBox < margin) { dvx += (sx - CX) * 0.2; dvy += (sy - CY) * 0.2; }
    // dodge pushes in speed units
    const dmag = Math.hypot(rx, ry);
    const fleeing = dmag > 0.25;
    if (fleeing) { const k = Math.min(1, dmag) * (opts.flee ?? 260); dvx += rx / dmag * k; dvy += ry / dmag * k; }

    // --- aim at lead target
    let aimAng = null, aimErr = 9;
    if (nearT) {
      const spd = TUNING.shot.speed;
      const px = nearT.x - sx, py = nearT.y - sy;
      const lead = 0.6 + 0.4 * skill;
      const vx = (fin(nearT.vx) - 0.5 * svx) * lead, vy = (fin(nearT.vy) - 0.5 * svy) * lead;
      // solve |P + V t| = spd t
      const A = vx * vx + vy * vy - spd * spd, B = 2 * (px * vx + py * vy), C = px * px + py * py;
      let tf = Math.sqrt(C) / spd;
      const disc = B * B - 4 * A * C;
      if (disc >= 0 && Math.abs(A) > 1e-6) {
        const t1 = (-B - Math.sqrt(disc)) / (2 * A), t2 = (-B + Math.sqrt(disc)) / (2 * A);
        const c = [t1, t2].filter((q) => q > 0); if (c.length) tf = Math.min(...c);
      }
      tf = Math.min(tf, TUNING.shot.life);
      aimAng = Math.atan2(py + vy * tf, px + vx * tf) + Math.sin(t * 3.1) * wobble;
      aimErr = Math.abs(angDiff(aimAng, s.angle));
    }

    // --- decide heading: flee/thrust direction vs aim
    const wantMag = Math.hypot(dvx - svx, dvy - svy);
    const wantAng = Math.atan2(dvy - svy, dvx - svx);
    if (fleeing && wantMag > 30) {
      out.aim = wantAng;
      out.thrust = Math.abs(angDiff(wantAng, s.angle)) < 1.0 ? 1 : 0;
      // still shoot if lined up incidentally
      if (aimAng !== null && aimErr < aimErrMax && nearD < 520) out.fire = true;
    } else if (aimAng !== null && nearD < 560) {
      out.aim = aimAng;
      out.fire = aimErr < aimErrMax;
      // coast/thrust only when heading agrees with desired accel
      if (wantMag > 25 && Math.abs(angDiff(wantAng, s.angle)) < 0.7) out.thrust = 1;
    } else {
      out.aim = wantMag > 8 ? wantAng : null;
      out.thrust = wantMag > 20 && Math.abs(angDiff(wantAng, s.angle)) < 0.8 ? 1 : 0;
    }

    // occasionally flip orbit direction to avoid predictability / being pinned
    if (t - lastFlip > 14 && danger > 1.5) { dir = -dir; lastFlip = t; }
    // sanitize
    out.rot = 0;
    if (out.aim !== null && !Number.isFinite(out.aim)) out.aim = null;
    out.thrust = Number.isFinite(out.thrust) ? out.thrust : 0;
    return out;
  }
  return { act, skill };
}
export default createAutopilot;
