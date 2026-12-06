import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
function htmlFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'tests') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...htmlFiles(p)); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

test('제휴(sponsored) 링크: nofollow 포함, 새 창이면 noopener 포함, 페이지에 광고·수수료 고지', () => {
  for (const f of htmlFiles(ROOT)) {
    const html = fs.readFileSync(f, 'utf8');
    const tags = [...html.matchAll(/<a\b[^>]*rel="[^"]*sponsored[^"]*"[^>]*>/g)].map((m) => m[0]);
    if (!tags.length) continue;
    const rel = path.relative(ROOT, f);
    for (const t of tags) {
      assert.match(t, /rel="[^"]*nofollow/, `${rel}: sponsored 링크에 nofollow 없음`);
      if (/target="_blank"/.test(t)) assert.match(t, /noopener/, `${rel}: 새 창 제휴 링크에 noopener 없음`);
    }
    assert.match(html, /광고|수수료/, `${rel}: 제휴 링크가 있는데 광고·수수료 고지가 없음`);
  }
});
