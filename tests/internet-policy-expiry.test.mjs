import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { buildInternetCtaHtml } from '../js/cta-internet.js';
import { CTA } from '../js/cta-config.js';

const require = createRequire(import.meta.url);
const guard = require('../js/cpa-source-guard.js');
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const ID = 'dbsense_internet_l7no';
const URL_L7 = 'https://l7nopd392j.sens.kr';
const POLICY = JSON.parse(read('js/cpa-kill-switch.json'));
const UPDATED = Date.parse(POLICY.updated_at_kst);
const LIMIT = POLICY.stale_after_hours * 3600 * 1000;
const FRESH = UPDATED + 3600 * 1000;
const withStatus = (status) => ({ ...POLICY, verified_offers: { [ID]: { ...POLICY.verified_offers[ID], status } } });
const block = (killSwitch, nowMs = FRESH, policyState) => guard.offerPolicyBlock(ID, { killSwitch, nowMs, policyState });

const mkStorage = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
const mkButton = () => {
  const attrs = { href: URL_L7, 'data-campaign': ID, 'data-cta': ID };
  return {
    tagName: 'A',
    style: { display: '' },
    setAttribute: (k, v) => { attrs[k] = v; },
    getAttribute: (k) => attrs[k] ?? null,
    removeAttribute: (k) => { delete attrs[k]; },
    hasAttribute: (k) => k in attrs,
  };
};
const mkDoc = (btn) => ({
  referrer: '',
  querySelectorAll: (sel) => (sel.includes(ID) || sel.includes('sens.kr') ? [btn] : []),
  querySelector: () => null,
  getElementById: () => null,
});
const apply = (btn, options, search = '?utm_source=naver') => guard.applyGuard(mkDoc(btn), { search }, { storage: mkStorage(), ...options });
const assertHidden = (btn, reason) => {
  assert.equal(btn.getAttribute('data-guard-blocked'), reason);
  assert.equal(btn.style.display, 'none');
  assert.equal(btn.getAttribute('href'), '#blocked');
};
const assertShown = (btn) => {
  assert.equal(btn.hasAttribute('hidden'), false);
  assert.equal(btn.hasAttribute('data-guard-blocked'), false);
  assert.equal(btn.style.display, '');
  assert.equal(btn.getAttribute('href'), URL_L7);
};

test('인터넷 오퍼 정책: 유효기간 끝까지는 노출, 1ms라도 지나면 만료', () => {
  assert.equal(block(POLICY, UPDATED + LIMIT), null);
  assert.equal(block(POLICY, UPDATED + LIMIT + 1), 'policy_stale');
  assert.equal(block({ ...POLICY, updated_at_kst: undefined }), 'policy_stale');
  assert.equal(block({ ...POLICY, updated_at_kst: '날짜 아님' }), 'policy_stale');
});

test('인터넷 오퍼 정책: ACTIVE가 아니거나 등록·전체 상태가 막히면 차단', () => {
  assert.equal(block(withStatus('ACTIVE')), null);
  for (const s of ['PAUSED', 'HOLD_COMPLIANCE', 'active', '', undefined]) assert.equal(block(withStatus(s)), 'policy_offer_inactive', String(s));
  assert.equal(block({ ...POLICY, verified_offers: {} }), 'policy_offer_unverified');
  assert.equal(block({ ...POLICY, verified_offers: undefined }), 'policy_offer_unverified');
  assert.equal(block({ ...POLICY, disabled_offers: [ID] }), 'policy_offer_disabled');
  assert.equal(block({ ...POLICY, global_kill: true }), 'policy_global_kill');
});

test('인터넷 오퍼 정책: JSON을 못 불러오거나 확인 전이면 숨기고, 다른 오퍼는 영향 없음', () => {
  assert.equal(block(null, FRESH, 'failed'), 'policy_unavailable');
  assert.equal(block(null, FRESH, 'pending'), 'policy_pending');
  assert.equal(guard.offerPolicyBlock('dbsense_coway_y184', { policyState: 'failed' }), null);
});

test('가드: 만료·중지·실패 시 sens.kr 버튼을 숨기고, 유효하면 원래 링크로 되돌린다', () => {
  const btn = mkButton();
  apply(btn, { policyState: 'pending' });
  assertHidden(btn, 'policy_pending');
  apply(btn, { killSwitch: POLICY, nowMs: FRESH });
  assertShown(btn);
  apply(btn, { killSwitch: POLICY, nowMs: UPDATED + LIMIT + 1 });
  assertHidden(btn, 'policy_stale');
  apply(btn, { killSwitch: withStatus('PAUSED'), nowMs: FRESH });
  assertHidden(btn, 'policy_offer_inactive');
  apply(btn, { policyState: 'failed' });
  assertHidden(btn, 'policy_unavailable');
});

test('가드: 정책이 유효해도 SNS 유입으로 숨긴 버튼은 되살리지 않는다', () => {
  const btn = mkButton();
  const storage = mkStorage();
  apply(btn, { policyState: 'pending', storage }, '?utm_source=threads');
  apply(btn, { killSwitch: POLICY, nowMs: FRESH, storage }, '?utm_source=threads');
  assertHidden(btn, 'utm_source=threads');
});

test('인터넷 결과 카드: 차단되면 광고 문구·링크가 없고, 유효하면 그대로, 손해 안내는 항상 우선', () => {
  const gain = { savings: 200_000, warnLoss: false };
  const base = { cta: CTA.internet, live: true, diagnosis: gain, remainingMonths: 0 };
  const shown = buildInternetCtaHtml({ ...base, policyBlock: null });
  assert.ok(shown.includes(`href="${URL_L7}"`));
  const blocked = buildInternetCtaHtml({ ...base, policyBlock: 'policy_stale' });
  assert.doesNotMatch(blocked, /sens\.kr|48만원|sponsored|준비 중/);
  assert.match(blocked, /\.\.\/internet-contract\//);
  const loss = buildInternetCtaHtml({ ...base, diagnosis: { savings: -1, warnLoss: true }, policyBlock: 'policy_stale' });
  assert.match(loss, /data-calendar-download="1"/);
});

test('이 오퍼를 쓰는 페이지는 모두 가드를 싣고, 버튼에 정책 식별자가 붙어 있다', () => {
  for (const p of ['tools/internet', 'tools/internet-contract', 'ko/penalty-breakeven-switch']) {
    assert.match(read(`${p}/index.html`), /js\/cpa-source-guard\.js/, p);
  }
  const page = read('tools/internet/index.html');
  assert.match(page, /offerPolicyBlock\(c\.campaignId\)/);
  assert.match(page, /addEventListener\('lc:policy'/);
  assert.equal(CTA.internet.campaignId, ID);
  assert.match(read('js/cpa-prequal.js'), new RegExp(`campaignId: '${ID}'`));
  const ko = read('ko/penalty-breakeven-switch/index.html');
  for (const m of ko.matchAll(/<a\b[^>]*sens\.kr[^>]*>/g)) assert.match(m[0], new RegExp(`data-campaign="${ID}"`));
});
