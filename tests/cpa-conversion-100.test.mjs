// 2026-12-19 고의도 CPA 전환 100점 보강 — 결과 직하 전환 동선·무CTA 해소·단일 CTA·HOLD(태아·개인회생·장기렌트/리스) 준수
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const PAID = /<a\b[^>]*href="https:\/\/(?:[^"]*?)(?:albarich\.com\/pt\/|sens\.kr|appu\.kr|iryan\.kr|bitl\.kr|deg\.kr)[^"]*"[^>]*>/g;
const paidAnchors = (h) => [...h.matchAll(PAID)].map((m) => m[0]);

// 2026-12-19 준법 보류(1309c12): 태아보험·개인회생·장기렌트(리스) CTA는 복구하지 않는다.
// ko/car-installment-monthly는 패치에서 카슐랭 #412 CTA를 제외했으므로 전환 CTA 1개 대상에서 빠진다.
const CONVERSION_PAGES = [
  'ko/penalty-breakeven-switch',
  'tools/rental',
  'tools/water-rental',
  'tools/internet',
];

test('결과 직하 전환 4장: 제휴 CTA 1개 · #out 바로 아래 · 손실회피 1줄 · sponsored·고지·가드', () => {
  for (const p of CONVERSION_PAGES) {
    const h = read(`${p}/index.html`);
    const paid = paidAnchors(h);
    assert.equal(paid.length, 1, `${p}: 제휴 CTA ${paid.length}개 (1개여야 함)`);
    const a = paid[0];
    assert.match(a, /rel="sponsored nofollow[^"]*"/, `${p}: sponsored nofollow 없음`);
    assert.match(a, /\bnoopener\b/, `${p}: noopener 없음`);
    assert.match(a, /data-campaign="/, `${p}: data-campaign 없음`);
    assert.match(a, /data-cta="/, `${p}: data-cta 없음`);
    const outIdx = h.indexOf('id="out"');
    const ctaIdx = h.indexOf(a);
    assert.ok(outIdx > 0 && ctaIdx > outIdx, `${p}: CTA가 결과(#out) 뒤에 있지 않음`);
    assert.ok(ctaIdx - outIdx <= 3500, `${p}: CTA가 결과에서 너무 멂 (${ctaIdx - outIdx}자)`);
    assert.match(h, /lossLine|loss-line/, `${p}: 손실회피 1줄 없음`);
    assert.match(h, /제휴 수수료/, `${p}: 제휴 수수료 고지 없음`);
    assert.match(h, /cpa-source-guard\.js/, `${p}: cpa-source-guard 없음`);
    assert.match(h, /track\.js/, `${p}: track.js 없음`);
  }
});

test('ko/car-installment-monthly: 장기렌트(리스) HOLD 유지(카슐랭 #412 제외) + 이자 손실회피 1줄', () => {
  const h = read('ko/car-installment-monthly/index.html');
  assert.equal(paidAnchors(h).length, 0, '보류 대상 장기렌트(리스) CTA가 들어가면 안 됨');
  assert.ok(!h.includes('X2eOnRWvHu'), '카슐랭 #412 링크');
  assert.ok(!h.includes('carchelin'), '카슐랭 캠페인');
  assert.ok(!h.includes('장기렌트'), '장기렌트 상담 유도 문구');
  assert.match(h, /이자로만 /);
  assert.match(h, /60개월 총납입/);
  assert.match(h, /cpa-source-guard\.js/);
});

test('무CTA 해소(계산기 4장): 결과 직하 CTA 1개 + 자가진단 + 공정위 고지', () => {
  // tools/internet: JS 미실행 대비 정적 대체 CTA(#283) 1개 + cpa-prequal 자가진단
  const net = read('tools/internet/index.html');
  assert.match(net, /id="fallbackCta"/);
  assert.match(net, /data-campaign="albarich_internet_283"/);
  assert.match(net, /cpa-prequal\.js/);
  assert.match(net, /제휴 수수료/);
  assert.equal(paidAnchors(net).length, 1);

  // tools/severance: #283 + 결과 직하 + 자가진단(cpa-prequal) + 고지
  const sev = read('tools/severance/index.html');
  assert.match(sev, /id="resultCta"/);
  assert.match(sev, /albarich\.com\/pt\/vM0b5AW0ex/);
  assert.match(sev, /data-campaign="albarich_internet_283"/);
  assert.match(sev, /cpa-prequal\.js/);
  assert.match(sev, /제휴 수수료/);
  assert.equal(paidAnchors(sev).length, 1);

  // tools/salary: #283 + 결과 직하 + 자가진단 + 고지
  const sal = read('tools/salary/index.html');
  assert.match(sal, /id="resultCta"/);
  assert.match(sal, /albarich\.com\/pt\/vM0b5AW0ex/);
  assert.match(sal, /data-campaign="albarich_internet_283"/);
  assert.match(sal, /cpa-prequal\.js/);
  assert.match(sal, /제휴 수수료/);
  assert.equal(paidAnchors(sal).length, 1);

  // ko/bmi-healthy-weight: 전 채널 허용 #885(인공관절) + 자가점검 + 비의료·비법률 고지
  const bmi = read('ko/bmi-healthy-weight/index.html');
  assert.match(bmi, /albarich\.com\/pt\/NTv159m1Ao/);
  assert.match(bmi, /data-campaign="albarich_sanjae_885"/);
  assert.match(bmi, /self-check/);
  assert.match(bmi, /의학적 진단·치료나 노무·법률 자문이 아닙니다/);
  assert.match(bmi, /제휴 수수료/);
  assert.match(bmi, /cpa-source-guard\.js/);
  assert.equal(paidAnchors(bmi).length, 1);
});

test('HOLD 준수: 태아보험·개인회생·장기렌트(리스) CTA·링크 미복구, internet 사전자격 중복 CTA 제거', () => {
  // 보류 3종 페이지: 활성 제휴 링크가 없어야 한다
  for (const [p, link] of [
    ['tools/taea-insurance', 'albarich.com/pt/zwFNVlTJjh'],
    ['tools/debt-relief', 'albarich.com/pt/FSwA1tWzve'],
    ['tools/car-lease', 'albarich.com/pt/X2eOnRWvHu'],
    ['ko/long-term-rent-vs-buy', 'albarich.com/pt/X2eOnRWvHu'],
    ['ko/car-installment-monthly', 'albarich.com/pt/X2eOnRWvHu'],
  ]) {
    const h = read(`${p}/index.html`);
    assert.ok(!h.includes(`href="https://${link}"`), `${p}: HOLD 링크 ${link} 복구됨`);
  }
  for (const p of CONVERSION_PAGES) {
    const h = read(`${p}/index.html`);
    assert.ok(!h.includes('albarich.com/pt/FSwA1tWzve'), `${p}: HOLD 오퍼 #394 링크`);
    assert.ok(!h.includes('albarich.com/pt/zwFNVlTJjh'), `${p}: HOLD 오퍼 #471 링크`);
    assert.ok(!h.includes('albarich.com/pt/X2eOnRWvHu'), `${p}: HOLD 오퍼 #412 링크`);
  }
  const taea = read('tools/taea-insurance/index.html');
  assert.match(taea, /data-hold-compliance="true"/);
  assert.match(taea, /id="stickyCta"[^>]*hidden|hidden[^>]*id="stickyCta"/);
  const carLease = read('tools/car-lease/index.html');
  assert.match(carLease, /data-cta-enabled="false"/);

  const ks = JSON.parse(read('js/cpa-kill-switch.json'));
  assert.ok(ks.disabled_offers.includes('albarich_seonyul_394'), '킬스위치 #394 HOLD 유지');
  const router = read('js/cpa-router.js');
  for (const id of ['albarich_carchelin_412', 'albarich_seonyul_394', 'albarich_taea_471']) {
    const m = router.match(new RegExp(`\\{ id: '${id}'[^}]*\\}`));
    assert.ok(m, `라우터에서 ${id} 항목을 찾지 못함`);
    assert.match(m[0], /status: 'HOLD_COMPLIANCE'/, `${id}: HOLD_COMPLIANCE 유지`);
  }
  const pq = read('js/cpa-prequal.js');
  const car = pq.slice(pq.indexOf("'car-lease': {"), pq.indexOf("'demolition': {"));
  assert.match(car, /bridgeUrl: ''/, 'car-lease 사전자격 bridgeUrl 보류 유지');
  assert.ok(!car.includes('albarich.com/pt/X2eOnRWvHu'), 'car-lease 사전자격 HOLD 링크');
  const start = pq.indexOf("'internet': {");
  const end = pq.indexOf("'internet-contract': {");
  assert.ok(start > 0 && end > start, 'PREQUAL internet 블록을 찾지 못함');
  const block = pq.slice(start, end);
  assert.ok(!/bridgeUrl/.test(block), 'internet 사전자격에 bridgeUrl이 남아 CTA가 2개가 됨');
  assert.match(pq, /querySelector\('\.result-cta'\) \|\| panel\.querySelector\('\.out'\)/, '사전자격 카드가 결과 CTA 아래에 붙지 않음');
});
