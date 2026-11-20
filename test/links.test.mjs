// Every relative link/image in README.md, docs/*.md and docs/site/index.html must resolve to a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['README.md', 'CHANGELOG.md', ...fs.readdirSync(path.join(ROOT, 'docs')).filter(f => f.endsWith('.md')).map(f => 'docs/' + f), 'docs/site/index.html'];
// Files that exist only in the deployed Pages site (assembled by pages.yml), not in the source tree.
const DEPLOYED = new Set(['docs/site/play/', 'docs/site/omega-ratrace.html', 'docs/site/']);

function refs(file, text) {
  const out = [];
  if (file.endsWith('.html')) for (const m of text.matchAll(/(?:src|href)="([^"]+)"/g)) out.push(m[1]);
  else {
    for (const m of text.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)) out.push(m[1]);
  }
  return out.filter(r => !/^(https?:|mailto:|#|data:)/.test(r)).map(r => r.split('#')[0].split('?')[0]).filter(Boolean);
}

for (const f of files) {
  test(`relative links resolve in ${f}`, () => {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const bad = [];
    for (const r of refs(f, text)) {
      const p = path.normalize(path.join(path.dirname(f), r));
      const rel = p.replace(/\\/g, '/');
      if (DEPLOYED.has(rel) || DEPLOYED.has(rel + '/')) continue;
      if (!fs.existsSync(path.join(ROOT, p))) bad.push(r);
    }
    assert.deepEqual(bad, []);
  });
}
