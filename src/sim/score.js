// Scoring, combo chain and extra lives. All functions take the game `g`.
import { TUNING } from '../core/defs.js';

export function initScore(g, hiscore = 0) {
  g.score = 0; g.hiscore = hiscore; g.combo = 0; g.comboMult = 1; g.comboT = 0;
  g.extraIdx = 0;
}

export function multFor(n) { return Math.min(5, 1 + Math.floor((Math.max(n, 1) - 1) / 2)); }

/** Register a kill in the combo chain; returns the multiplier to apply to this kill. */
export function chainKill(g) {
  g.combo += 1; g.comboT = 2;
  g.comboMult = multFor(g.combo);
  g.bus.emit('combo', { n: g.combo, mult: g.comboMult });
  return g.comboMult;
}

export function resetCombo(g) {
  if (g.combo === 0 && g.comboMult === 1) return;
  g.combo = 0; g.comboMult = 1; g.comboT = 0;
  g.bus.emit('combo', { n: 0, mult: 1 });
}

export function tickCombo(g, dt) {
  if (g.combo > 0) { g.comboT -= dt; if (g.comboT <= 0) resetCombo(g); }
}

export function nextExtraAt(g) {
  const list = TUNING.extraLifeAt;
  if (g.extraIdx < list.length) return list[g.extraIdx];
  return list[list.length - 1] + (g.extraIdx - list.length + 1) * TUNING.extraLifeEvery;
}

export function addScore(g, delta, combo = g.combo) {
  if (!delta) return;
  g.score += delta;
  if (g.score > g.hiscore) g.hiscore = g.score;
  g.bus.emit('score', { score: g.score, delta, combo });
  while (g.score >= nextExtraAt(g)) {
    g.extraIdx++; g.lives++;
    g.bus.emit('life', { lives: g.lives });
    g.sfx('extralife');
    g.popup('EXTRA LIFE!', g.ship.x, g.ship.y - 24, '#7df9ff');
  }
}
