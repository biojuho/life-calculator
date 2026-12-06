import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const K = createRequire(import.meta.url)(path.join(ROOT, 'js/kr2026.js'));

test('종합소득세: 국세청 예시 과세표준 3,000만원 → 324만원, 누진공제 표', () => {
  assert.equal(K.incomeTax(30_000_000).tax, 3_240_000);
  assert.equal(K.incomeTax(60_000_000).tax, 8_640_000);
  assert.equal(K.incomeTax(14_000_000).tax, 840_000);
  assert.equal(K.incomeTax(88_000_000).tax, 15_360_000);
});

test('근로소득공제·근로소득세액공제: 소득세법 제47조·제59조 예시', () => {
  assert.equal(K.earnedIncomeDeduction(30_000_000), 9_750_000);
  assert.equal(K.earnedIncomeDeduction(80_000_000), 13_750_000);
  assert.equal(K.earnedIncomeDeduction(500_000_000), 20_000_000);
  assert.equal(Math.round(K.earnedTaxCredit(900_000, 30_000_000)), 495_000);
  assert.equal(K.earnedTaxCredit(2_000_000, 60_000_000), 660_000);
  assert.equal(K.earnedTaxCredit(5_000_000, 150_000_000), 200_000);
});

test('2026 4대보험: 보수월액 200만원 건강보험 71,900원, 장기요양 13.14%, 연금 4.75%', () => {
  const s = K.socialInsurance(2_000_000);
  assert.equal(Math.round(s.health), 71_900);
  assert.equal(Math.floor(s.care / 10) * 10, 9_440);
  assert.equal(s.pension, 95_000);
  assert.equal(K.socialInsurance(10_000_000).pension, 6_590_000 * 0.0475);
});

test('구직급여 2026: 상한 68,100원, 8시간 하한 66,048원, 6시간 하한 49,536원', () => {
  assert.equal(K.unemploymentDaily(3_000_000, 8).daily, 66_048);
  assert.equal(K.unemploymentDaily(4_200_000, 8).daily, 68_100);
  assert.equal(K.unemploymentDaily(1_000_000, 6).daily, 49_536);
});

test('카드 소득공제: 최저사용금액은 신용카드분부터 차감(총급여 5,000만원 예시)', () => {
  assert.equal(K.cardDeduction(50_000_000, 15_000_000, 5_000_000).deduction, 1_875_000);
  assert.equal(K.cardDeduction(50_000_000, 10_000_000, 10_000_000).deduction, 2_250_000);
  assert.equal(K.cardDeduction(50_000_000, 5_000_000, 5_000_000).deduction, 0);
  assert.equal(K.cardDeduction(80_000_000, 0, 40_000_000).deduction, 2_500_000);
  assert.equal(K.rentCredit(50_000_000, 12_000_000).credit, 1_700_000);
  assert.equal(K.rentCredit(90_000_000, 6_000_000).credit, 0);
});

test('주택 취득세: 6~9억 산식, 중과 지방교육세 0.4%·농특세', () => {
  assert.equal(K.acquisitionTax(750_000_000, 1, false).rate, 0.02);
  assert.equal(K.acquisitionTax(700_000_000, 1, false).rate, 0.016667);
  assert.equal(K.acquisitionTax(500_000_000, 1, false).total, 5_500_000);
  const h = K.acquisitionTax(500_000_000, 3, true);
  assert.equal(h.rate, 0.12); assert.equal(h.edu, 0.004); assert.equal(h.rural, 0.01);
});

test('BMR: Mifflin-St Jeor 남녀 차이 166kcal', () => {
  assert.equal(K.bmr(1, 65, 170, 30) - K.bmr(2, 65, 170, 30), 166);
  assert.equal(K.bmr(1, 70, 175, 30), 1648.75);
});

test('산식 교체 7개 페이지: kr2026.js 로드, 기본값 계산이 유한한 숫자', () => {
  const slugs = ['salary-after-tax-2026', 'comprehensive-income-tax-est', 'year-end-tax-credit', 'unemployment-benefit-est', 'bmr-tdee-calorie', 'house-acquisition-tax', 'auto-insurance-deductible'];
  const lib = fs.readFileSync(path.join(ROOT, 'js/kr2026.js'), 'utf8');
  for (const slug of slugs) {
    const html = fs.readFileSync(path.join(ROOT, 'ko', slug, 'index.html'), 'utf8');
    assert.ok(html.includes('<script src="/life-calculator/js/kr2026.js"></script>'), `${slug} kr2026.js 누락`);
    const els = Object.fromEntries([...html.matchAll(/<input id="(in_[A-Za-z0-9_]+)"[^>]*value="([^"]*)"/g)].map((m) => [m[1], { value: m[2] }]));
    const script = html.match(/<script>\s*(function v\(k\)[\s\S]*?)function render\(/)[1];
    const ctx = { document: { getElementById: (id) => els[id] || null } };
    vm.createContext(ctx); vm.runInContext(lib, ctx);
    const r = vm.runInContext(script + '\ncalc();', ctx);
    assert.match(r.big, /\d/, `${slug} 결과 없음`);
    assert.doesNotMatch(r.big + r.sub, /NaN|Infinity|undefined/, `${slug} 계산 오류`);
  }
});

test('실업급여 페이지에 갱신 전 상한 66,000·하한 63,104 산식이 남아 있지 않음', () => {
  const html = fs.readFileSync(path.join(ROOT, 'ko/unemployment-benefit-est/index.html'), 'utf8');
  assert.doesNotMatch(html, /Math\.min\(66000|63104/);
});
