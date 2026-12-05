import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const C = createRequire(import.meta.url)(path.join(ROOT, 'js/calc-r2.js'));
const SLUGS = ['installment-savings-interest', 'deposit-interest', 'business-days-2026', 'date-add-subtract', 'anniversary-100-days', 'pregnancy-due-date', 'gpa-calculator'];

test('이자 세금: 이자소득세 14% + 지방소득세 1.4%, 각각 10원 미만 절사', () => {
  assert.deepEqual(C.interestTax(300_000, 'normal'), { nat: 42_000, local: 4_200, total: 46_200 });
  assert.deepEqual(C.interestTax(123_456, 'normal'), { nat: 17_280, local: 1_720, total: 19_000 });
  assert.equal(C.interestTax(300_000, 'none').total, 0);
});

test('정기적금 단리: 월 100만원·연 3.6%·12개월 이자 234,000원', () => {
  const x = C.savingsInterest({ monthly: 1_000_000, ratePct: 3.6, months: 12 });
  assert.equal(x.interest, 234_000);
  assert.equal(x.net, 12_000_000 + 234_000 - 36_030);
});

test('정기예금: 1,000만원·연 3%·12개월 단리 30만원, 월복리가 더 큼', () => {
  assert.equal(C.depositInterest({ principal: 10_000_000, ratePct: 3, months: 12 }).interest, 300_000);
  const m = C.depositInterest({ principal: 10_000_000, ratePct: 3, months: 12, compound: 'monthly' }).interest;
  assert.ok(m > 300_000 && m < 305_000);
});

test('2026 영업일: 연간 245일, 노동절·제헌절·지방선거일·대체공휴일 반영', () => {
  assert.equal(C.businessDays('2026-01-01', '2026-12-31').days, 245);
  for (const d of ['2026-05-01', '2026-07-17', '2026-06-03', '2026-03-02', '2026-05-25', '2026-08-17', '2026-10-05']) assert.equal(C.isBusinessDay(d), false, d);
  assert.equal(C.isBusinessDay('2026-06-08'), true); // 현충일(토) 대체공휴일 없음
  assert.equal(C.addBusinessDays('2026-09-23', 3), '2026-09-30');
  assert.equal(C.businessDays('2026-12-01', '2026-12-31').days, 22);
});

test('날짜: 1월 31일 + 1개월은 2월 말일, 윤년 처리', () => {
  assert.equal(C.addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(C.addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(C.addDays('2026-12-05', 90), '2027-03-05');
  assert.equal(C.diffDays('2026-12-05', '2027-03-01'), 86);
  assert.equal(C.weekday('2026-12-05'), '토');
});

test('기념일: 시작일이 1일째, 6월 1일 시작 100일째는 9월 8일', () => {
  const a = C.anniversaries('2026-06-01');
  assert.equal(a.find((x) => x.label === '100일').date, '2026-09-08');
  assert.equal(a.find((x) => x.label === '1주년').date, '2027-06-01');
  assert.equal(C.anniversaries('2028-02-29').find((x) => x.label === '1주년').date, '2029-02-28');
});

test('출산 예정일: 마지막 생리 시작일 + 280일, 주기 보정', () => {
  assert.equal(C.dueDate('2026-03-01').due, '2026-12-06');
  assert.equal(C.dueDate('2026-03-01', 35).due, '2026-12-13');
  const x = C.dueDate('2026-03-01', 28, '2026-06-01');
  assert.equal(x.weeks, 13); assert.equal(x.days, 1);
});

test('학점: 4.5 만점 가중평균, P 과목 제외, 소수 셋째 자리 버림', () => {
  const g = C.gpa([{ credit: 3, grade: 'A+' }, { credit: 3, grade: 'B0' }, { credit: 2, grade: 'A0' }, { credit: 1, grade: 'P' }], '4.5');
  assert.equal(g.credits, 8); assert.equal(g.gpa, 3.81);
  assert.equal(C.gpa([{ credit: 3, grade: 'A-' }, { credit: 3, grade: 'B+' }], '4.3').gpa, 3.5);
});

test('신규 7개 페이지: calc-r2.js 로드, 기본값 계산 결과, sitemap·rss·ko 목록 포함, 600자 이상', () => {
  const lib = fs.readFileSync(path.join(ROOT, 'js/calc-r2.js'), 'utf8');
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const rss = fs.readFileSync(path.join(ROOT, 'rss.xml'), 'utf8');
  const ko = fs.readFileSync(path.join(ROOT, 'ko/index.html'), 'utf8');
  for (const slug of SLUGS) {
    const html = fs.readFileSync(path.join(ROOT, 'ko', slug, 'index.html'), 'utf8');
    assert.ok(html.includes('<script src="/life-calculator/js/calc-r2.js"></script>'), slug);
    const els = {};
    for (const m of html.matchAll(/<(input|select|textarea) id="([a-z])"[^>]*>([\s\S]*?)(?=<\/label>)/g)) {
      const [, tag, id, rest] = m; const tagText = m[0];
      let value = (tagText.match(/value="([^"]*)"/) || [])[1];
      if (tag === 'select') value = (rest.match(/<option value="([^"]*)"/) || [])[1];
      if (tag === 'textarea') value = rest.replace(/<\/textarea>[\s\S]*$/, '');
      els[id] = { value };
    }
    const script = html.match(/<script>\s*([\s\S]*?)function render\(/)[1];
    const ctx = { document: { getElementById: (id) => els[id] || null } };
    vm.createContext(ctx); vm.runInContext(lib, ctx);
    const r = vm.runInContext(script + '\ncalc();', ctx);
    assert.match(String(r.big), /\d/, `${slug} 결과 없음`);
    assert.doesNotMatch(r.big + r.sub + r.verdict, /NaN|Infinity|undefined/, `${slug} 계산 오류`);
    assert.ok(sitemap.includes(`/ko/${slug}/`) && rss.includes(`/ko/${slug}/`) && ko.includes(`/ko/${slug}/`), `${slug} 목록 누락`);
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
    assert.ok(text.length >= 600, `${slug} ${text.length}자`);
    assert.doesNotMatch(text, /무료|최저가|무조건/);
  }
});
