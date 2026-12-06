import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const koDirs = fs.readdirSync(path.join(ROOT, 'ko')).filter((d) => fs.existsSync(path.join(ROOT, 'ko', d, 'index.html')));

test('ko 계산기마다 다른 ko·tools 계산기로 가는 내부 링크 3개 이상, 링크 대상이 실제로 있음', () => {
  for (const s of koDirs) {
    const h = fs.readFileSync(path.join(ROOT, 'ko', s, 'index.html'), 'utf8');
    const links = [...new Set([...h.matchAll(/href="\/life-calculator\/((?:ko|tools)\/[a-z0-9-]+)\/"/g)].map((m) => m[1]))].filter((l) => l !== `ko/${s}`);
    assert.ok(links.length >= 3, `ko/${s}: 내부 링크 ${links.length}개`);
    for (const l of links) assert.ok(fs.existsSync(path.join(ROOT, l, 'index.html')), `ko/${s} → ${l} 없음`);
  }
});

test('사이트 안 이동 링크에 pseo_loop UTM을 붙이지 않음(중복 URL 방지)', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'tests' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  for (const f of walk(ROOT)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /utm_medium=pseo_loop/, path.relative(ROOT, f));
});
