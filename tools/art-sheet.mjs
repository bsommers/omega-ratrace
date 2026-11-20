#!/usr/bin/env node
// Contact sheet of every sprite + hole/walls/portrait/logo -> out/previews/art-sheet.png (via tools/shot.mjs).
// node tools/art-sheet.mjs [--no-shot]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SPRITES } from '../src/core/defs.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.mkdirSync(path.join(ROOT, 'out/previews'), { recursive: true });
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#05030f}canvas{display:block}</style>
<canvas id="c" width="1280" height="860"></canvas>
<script type="module">
import { drawSprite, drawWallRect, drawMouseHole, drawColbyPortrait, drawLogo, spriteRadius } from '/src/art/vector.js';
const names = ${JSON.stringify(SPRITES)};
const c = document.getElementById('c'), ctx = c.getContext('2d');
ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, 1280, 860);
ctx.font = '11px monospace'; ctx.textAlign = 'center';
const label = (s, x, y) => { ctx.save(); ctx.shadowBlur = 0; ctx.fillStyle = '#7a7aa8'; ctx.fillText(s, x, y); ctx.restore(); };
// row 1: sprites at 5x ; row 2: same at 1x (actual game size 2x for the 22px check) and with thrust/hurt
names.forEach((n, i) => {
  const x = 60 + i * 110;
  drawSprite(ctx, n, x, 70, -Math.PI / 6, 3, { t: 0.4, thrust: n === 'colby' ? 1 : 0 });
  label(n + ' r' + spriteRadius(n), x, 120);
  drawSprite(ctx, n, x, 175, 0, 1, { t: 0.4 });
  drawSprite(ctx, n, x + 36, 175, Math.PI * 0.75, 1, { t: 1.1, hurt: n === 'colby' ? 0.7 : 0 });
  label('1x', x, 205);
});
// walls + hole at half scale
ctx.save(); ctx.translate(20, 230); ctx.scale(0.5, 0.5);
drawWallRect(ctx, 2, 2, 798, 448, 0.7, {}); drawMouseHole(ctx, 0.7); drawWallRect(ctx, 190, 130, 610, 320, 0.7, {}); ctx.restore();
label('wall rect + mouse hole (0.5x)', 220, 470);
ctx.save(); ctx.translate(450, 230); ctx.scale(0.5, 0.5); drawWallRect(ctx, 2, 2, 798, 448, 0.7, { hot: 1 }); ctx.restore();
label('wall hot', 650, 470);
drawColbyPortrait(ctx, 960, 340, 1.7, 1.0);
drawLogo(ctx, 640, 520, 1.0);
drawColbyPortrait(ctx, 160, 760, 0.8, 0);
drawSprite(ctx, 'colby', 330, 760, 0, 3, { thrust: 0.5, t: 0.3 });
document.title = 'ready'; window.__done = true;
</script>`;
const htmlPath = path.join(ROOT, 'out/art-sheet.html');
fs.writeFileSync(htmlPath, html);
if (process.argv.includes('--no-shot')) process.exit(0);
const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/shot.mjs'), '--url', '/out/art-sheet.html', '--out', path.join(ROOT, 'out/previews/art-sheet.png'),
  '--size', '1280x860', '--wait-for', 'window.__done===true', '--strict'], { stdio: 'inherit', env: { ...process.env, SCRATCH: process.env.SCRATCH || '/datanapps/claude-tmp/game-shot' } });
process.exit(r.status ?? 1);
