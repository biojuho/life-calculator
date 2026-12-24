import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../ko/freelancer-33-tax-refund/index.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];

function run({ gross = 400, exp = 60, rate = 6, when = '2027', job = 'general' } = {}) {
  const values = { in_gross: gross, in_exp: exp, in_rate: rate, in_when: when, in_job: job };
  const nodes = {};
  const document = {
    getElementById(id) {
      nodes[id] ??= { value: String(values[id] ?? ''), innerHTML: '', addEventListener() {} };
      return nodes[id];
    },
  };
  vm.runInNewContext(script, { document, Math, Number });
  return nodes.out.innerHTML;
}

test('2027년에 받는 일반 프리랜서 대금은 2.2%를 뗀다', () => {
  const out = run();
  assert.match(out, /3,912,000원\/월/);
  assert.match(out, /월 2\.2% 공제 88,000원 \(3\.3%일 때보다 44,000원 덜 뗌\)/);
  assert.match(out, /다음 해 5월에 더 낼 돈 약 6,000원/);
});

test('2026년에 받는 돈은 3.3%를 뗀다', () => {
  const out = run({ when: '2026' });
  assert.match(out, /3,868,000원\/월/);
  assert.match(out, /월 3\.3% 공제 132,000원 · 다음 해 5월에 돌려받을 돈 약 522,000원/);
  assert.match(out, /2027년 1월 1일부터 받으면 2\.2%로 바뀝니다/);
});

test('세율이 유지되는 일은 두 해 모두 3.3%이고 바뀐다고 말하지 않는다', () => {
  for (const when of ['2026', '2027']) {
    const out = run({ when, job: 'keep3' });
    assert.match(out, /월 3\.3% 공제 132,000원/);
    assert.match(out, /2027년에도 3\.3%가 그대로입니다/);
    assert.doesNotMatch(out, /2\.2%/);
  }
});

test('100만 원은 33,000원에서 22,000원으로 바뀐다', () => {
  assert.match(run({ gross: 100 }), /월 2\.2% 공제 22,000원 \(3\.3%일 때보다 11,000원 덜 뗌\)/);
  assert.match(run({ gross: 100, when: '2026' }), /월 3\.3% 공제 33,000원/);
});

test('본문 예시와 계산 결과가 같다', () => {
  assert.match(html, /<strong>3,912,000원\/월<\/strong>/);
  assert.match(html, /월 2\.2% 공제 88,000원 · 다음 해 5월에 더 낼 돈 약 6,000원/);
  assert.match(html, /제129조 제1항 제3호/);
});
