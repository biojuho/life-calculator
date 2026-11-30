import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('CI 워크플로우: 배포 전 node --test 테스트 게이트가 있다', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8');
  assert.match(yml, /node --test/);
  assert.match(yml, /needs:\s*test/);
});

test('AEO 색인: llms.txt가 존재하고 핵심 계산기와 pSEO 경로를 포함한다', () => {
  const llms = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
  assert.match(llms, /\/tools\/salary\//);
  assert.match(llms, /\/tools\/internet\//);
  assert.match(llms, /\/salary-table\//);
  assert.match(llms, /\/pyeong\//);
  assert.match(llms, /\/en\//);
});

test('UX 업그레이드: 17종 계산기 전수 등록 및 CONTEXT_PAIRS 문맥 매핑이 있다', () => {
  const ux = fs.readFileSync(path.join(ROOT, 'js/ux-upgrade.js'), 'utf8');
  assert.match(ux, /CONTEXT_PAIRS/);
  const required = [
    'salary', 'loan', 'severance', 'vat', 'electricity', 'car-lease',
    'internet', 'internet-contract', 'water-rental', 'rental', 'tire-rental',
    'moving', 'area', 'demolition', 'tutoring', 'counter', 'dday'
  ];
  for (const slug of required) {
    assert.ok(ux.includes(`slug:'${slug}'`), `TOOLS 누락: ${slug}`);
  }
});

test('PWA: sw.js가 존재하고 ux-upgrade.js에서 등록한다', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const ux = fs.readFileSync(path.join(ROOT, 'js/ux-upgrade.js'), 'utf8');
  assert.match(sw, /caches\.open/);
  assert.match(ux, /serviceWorker/);
});
