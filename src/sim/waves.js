// Wave schedules (ARCHITECTURE.md section 4). buildWave(n, rng) -> { name, spawns:[{at,kind,n,gap?}], banner }
// Waves 1..24 are hand-authored escalating mixes; beyond that they are procedural (seeded by rng, capped to stay beatable).
const M = 'mouse', R = 'rat', C = 'commander', X = 'mine';
const s = (at, kind, n, gap) => (gap === undefined ? { at, kind, n } : { at, kind, n, gap });

const HAND = [
  ['First Whiskers',       [s(0, M, 4, 0.6)]],
  ['Mouse Pack',           [s(0, M, 6, 0.5), s(5, M, 3, 0.5)]],
  ['Cheese Mines',         [s(0, M, 5, 0.5), s(3, X, 2, 1.5), s(7, M, 3, 0.5)]],
  ['Rat Race',             [s(0, M, 5, 0.5), s(4, R, 3, 1.2)]],
  ['Commander Cheddar',    [s(0, M, 5, 0.5), s(4, C, 1), s(7, R, 2, 1)]],
  ['Double Pack',          [s(0, M, 8, 0.4), s(6, R, 2, 1.0), s(9, X, 2, 1.2)]],
  ['Chaser Squad',         [s(0, R, 4, 1.0), s(6, M, 6, 0.4)]],
  ['Pellet Storm',         [s(0, C, 2, 3), s(2, R, 2, 1), s(4, M, 8, 0.5), s(8, X, 3, 1)]],
  ['Mine Field',           [s(0, X, 5, 0.9), s(3, M, 6, 0.5), s(8, R, 2, 1)]],
  ['Rat Pack',             [s(0, R, 5, 0.8), s(5, M, 8, 0.35)]],
  ['Brie Brigade',         [s(0, C, 2, 2.5), s(3, R, 3, 1), s(8, M, 8, 0.35)]],
  ['Swiss Swarm',          [s(0, M, 12, 0.3), s(5, X, 4, 0.8), s(9, R, 3, 0.9)]],
  ['Gouda Gauntlet',       [s(0, R, 4, 0.7), s(3, C, 2, 2), s(8, M, 8, 0.35), s(11, X, 3, 0.8)]],
  ['Stilton Stampede',     [s(0, M, 14, 0.25), s(6, R, 5, 0.7)]],
  ['Commander Council',    [s(0, C, 3, 2), s(5, R, 4, 0.8), s(10, M, 8, 0.3)]],
  ['Mousetrap',            [s(0, X, 6, 0.6), s(2, M, 10, 0.3), s(8, R, 4, 0.7), s(11, C, 1)]],
  ['Ratatouille Rush',     [s(0, R, 7, 0.6), s(5, M, 10, 0.3), s(10, C, 2, 2)]],
  ['Parmesan Panic',       [s(0, M, 16, 0.22), s(4, X, 5, 0.7), s(8, R, 5, 0.6), s(12, C, 1)]],
  ['Camembert Chaos',      [s(0, C, 3, 1.5), s(3, R, 6, 0.6), s(9, M, 12, 0.25), s(12, X, 4, 0.6)]],
  ['Feta Fury',            [s(0, R, 8, 0.5), s(4, C, 3, 1.5), s(9, M, 14, 0.22), s(12, X, 4, 0.6)]],
  ['Gorgonzola Gale',      [s(0, M, 18, 0.2), s(3, R, 8, 0.45), s(8, C, 3, 1.4), s(11, X, 6, 0.5)]],
  ['Roquefort Riot',       [s(0, R, 9, 0.45), s(3, C, 4, 1.2), s(8, M, 16, 0.2), s(11, X, 6, 0.5)]],
  ['Manchego Mayhem',      [s(0, C, 4, 1.2), s(3, M, 20, 0.18), s(6, R, 9, 0.4), s(11, X, 7, 0.45)]],
  ['Omega Ratrace',        [s(0, R, 10, 0.4), s(3, C, 5, 1.0), s(7, M, 22, 0.16), s(10, X, 8, 0.4)]],
];

const NAMES_A = ['Sharp', 'Aged', 'Smoky', 'Moldy', 'Stinky', 'Crumbly', 'Gooey', 'Whiskered', 'Nine-Lives', 'Purr-fect'];
const NAMES_B = ['Stampede', 'Gauntlet', 'Frenzy', 'Onslaught', 'Rodeo', 'Scramble', 'Siege', 'Blitz', 'Cheesefest', 'Reckoning'];

export const HAND_WAVES = HAND.length;

export function buildWave(n, rng) {
  n = Math.max(1, Math.floor(n) || 1);
  if (n <= HAND.length) {
    const [name, spawns] = HAND[n - 1];
    return { name, spawns: spawns.map((x) => ({ ...x })), banner: `WAVE ${n}: ${name.toUpperCase()}` };
  }
  // Procedural: scales from wave-24 counts but caps so >=0.15 s gaps and bounded totals keep it beatable.
  const k = n - HAND.length;                                  // 1, 2, 3...
  const nm = rng ? `${NAMES_A[rng.int(0, NAMES_A.length - 1)]} ${NAMES_B[rng.int(0, NAMES_B.length - 1)]}` : `Wave ${n}`;
  const cap = (v, m) => Math.min(m, Math.max(0, Math.round(v)));
  const j = (v) => (rng ? Math.round(v * (0.85 + 0.3 * rng.next())) : Math.round(v));
  const rats = cap(j(10 + k * 0.6), 18);
  const cmds = cap(j(5 + k * 0.25), 8);
  const mice = cap(j(22 + k * 1.0), 34);
  const mines = cap(j(8 + k * 0.3), 12);
  const gap = (g) => Math.max(0.15, g - k * 0.005);
  const spawns = [s(0, R, rats, gap(0.4)), s(3, C, cmds, gap(1.0)), s(7, M, mice, gap(0.16)), s(10, X, mines, gap(0.4))];
  return { name: nm, spawns: spawns.filter((x) => x.n > 0), banner: `WAVE ${n}: ${nm.toUpperCase()}` };
}

export function waveTotals(w) {
  const t = {};
  for (const sp of w.spawns) t[sp.kind] = (t[sp.kind] || 0) + sp.n;
  return t;
}
