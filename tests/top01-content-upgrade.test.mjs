import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('상위 0.1% 3대 고단가 랜딩(포장이사·장기렌트·철거) 비교표·질문지 복사버튼·FAQ 구조화 검증', () => {
  const targets = [
    'daangn-moving/index.html',
    'tools/car-lease/index.html',
    'tools/demolition/index.html',
  ];
  for (const rel of targets) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(html.includes('<table'), `${rel}에 비교표(<table>)가 없음`);
    assert.ok(html.includes('data-copy-questions'), `${rel}에 질문지 복사 버튼이 없음`);
    assert.ok(html.includes('navigator.clipboard'), `${rel}에 클립보드 복사 스크립트가 없음`);
    assert.ok(html.includes('FAQPage'), `${rel}에 FAQPage JSON-LD가 없음`);
  }
});

test('오퍼 매체 방화벽: 카슐랭(장기렌트) 페이지 당근·SNS 금지 준수 및 포장이사 가격 금지문구 0건', () => {
  const carLease = fs.readFileSync(path.join(ROOT, 'tools/car-lease/index.html'), 'utf8');
  assert.ok(!carLease.includes('당근 광고'), 'car-lease 페이지에 당근 광고 문구 금지');
  assert.ok(!carLease.includes('스레드 전용'), 'car-lease 페이지에 스레드 전용 문구 금지');

  const dm = fs.readFileSync(path.join(ROOT, 'daangn-moving/index.html'), 'utf8');
  assert.ok(dm.includes('수수료를 제공받'), 'daangn-moving FTC 고지 필수');
  assert.ok(dm.indexOf('수수료를 제공받') < dm.indexOf('<header'), 'daangn-moving FTC 고지는 header 이전 배치');
  for (const bad of ['짐싸', '위매치', '모두이사', '100만원', '20만원', '20~40만']) {
    assert.ok(!dm.includes(bad), `daangn-moving 금지 문구 검출: ${bad}`);
  }
});
