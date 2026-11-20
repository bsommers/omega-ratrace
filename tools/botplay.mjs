#!/usr/bin/env node
// Headless autopilot runs: node tools/botplay.mjs --seeds 1-6 --maxSeconds 240 [--skill 0.7] [--lives N]
import { createGame } from '../src/sim/game.js';
import { createAutopilot } from '../src/sim/autopilot.js';
import { createBus } from '../src/core/events.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1] ?? true]] : a), []));
const [s0, s1] = String(args.seeds ?? '1-6').split('-').map(Number);
const seeds = []; for (let s = s0; s <= (s1 || s0); s++) seeds.push(s);
const maxSec = Number(args.maxSeconds ?? 240), skill = Number(args.skill ?? 0.7);
const DT = 1 / 60;
let sumW = 0, died = 0, nan = 0;
for (const seed of seeds) {
  const bus = createBus(); let lifeEv = 0, bad = false;
  bus.on('*', (t) => { if (t === 'life') lifeEv++; });
  const g = createGame({ seed, bus, startWave: Number(args.startWave ?? 1) });
  const ap = createAutopilot({ skill, dodgeR: args.dodgeR ? Number(args.dodgeR) : undefined, cruise: args.cruise ? Number(args.cruise) : undefined, tcMax: args.tcMax ? Number(args.tcMax) : undefined, flee: args.flee ? Number(args.flee) : undefined });
  let steps = 0, maxW = g.wave, deaths = 0, prev = 'play'; const killers = {};
  while (g.t < maxSec && g.state !== 'gameover') {
    const inp = ap.act(g);
    const snap = g.ents.map((e) => ({ k: e.kind, d: Math.hypot(e.x - g.ship.x, e.y - g.ship.y) - e.r }));
    g.update(DT, inp); steps++;
    if (g.state === 'dying' && prev !== 'dying') { deaths++; const n = snap.sort((a, b) => a.d - b.d)[0]; if (n) killers[n.k] = (killers[n.k] || 0) + 1; }
    prev = g.state;
    if (g.wave > maxW) maxW = g.wave;
    if (!Number.isFinite(g.ship.x) || !Number.isFinite(g.ship.y) || !Number.isFinite(g.score)) { bad = true; break; }
  }
  if (bad) nan++;
  if (g.state === 'gameover') died++;
  sumW += maxW;
  console.log(`seed ${seed}: wave ${maxW} score ${g.score} lives ${g.lives} deaths ${deaths} ${JSON.stringify(killers)} ${g.state === 'gameover' ? 'GAMEOVER' : 'alive'} t=${g.t.toFixed(0)}s${bad ? ' NaN!' : ''}`);
}
console.log(`avg wave ${(sumW / seeds.length).toFixed(1)}  gameovers ${died}/${seeds.length}  nan ${nan}`);
process.exit(nan ? 1 : 0);
