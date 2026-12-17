import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const guard = require('../js/cpa-source-guard.js');
const router = require('../js/cpa-router.js');

test('cpa-source-guard: 허용 목록 분류 + 대소문자/다중 UTM + YouTube vs Search 구분', () => {
  assert.equal(guard.detectBlockedOrigin('?utm_source=Threads', ''), 'utm_source=threads');
  assert.equal(guard.detectBlockedOrigin('?utm_source=x_bio&utm_source=naver', ''), 'utm_source=x_bio');
  assert.equal(guard.detectBlockedOrigin('?utm_source=t.co', ''), 'utm_source=t.co');
  assert.equal(guard.detectBlockedOrigin('?utm_source=daangn_ad', ''), 'utm_source=daangn_ad');
  assert.equal(guard.detectBlockedOrigin('?mode=clean', ''), 'mode=clean');
  assert.equal(guard.detectBlockedOrigin('', 'https://l.threads.com/foo'), 'referrer=l.threads.com');
  assert.equal(guard.classifyCurrentRequest('?utm_source=youtube', '').kind, 'youtube');
  assert.equal(guard.classifyCurrentRequest('', 'https://m.youtube.com/shorts/abc').kind, 'youtube');
  assert.equal(guard.classifyCurrentRequest('?utm_source=naver', '').kind, 'search');
  assert.equal(guard.classifyCurrentRequest('', 'https://search.naver.com/').kind, 'search');
  assert.equal(guard.classifyCurrentRequest('', '').kind, 'unknown');
});

test('cpa-source-guard: sessionStorage 최초 유입원 유지 및 SEARCH_ONLY_STRICT 차단 검증', () => {
  const mkStorage = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };
  const mkEl = (href, attrsInit = {}) => {
    const attrs = { ...attrsInit, ...(href ? { href } : {}) };
    return {
      tagName: href ? 'A' : 'DIV',
      style: { display: '' },
      setAttribute: (k, v) => { attrs[k] = v; },
      getAttribute: (k) => attrs[k] ?? null,
    };
  };

  // ⓐ Threads 유입 후 내부 이동(utm/referrer 없음) 시에도 차단 유지
  const s1 = mkStorage();
  const r1 = guard.resolveFirstTouchOrigin('?utm_source=threads', '', s1);
  assert.equal(r1.kind, 'blocked');
  const r2 = guard.resolveFirstTouchOrigin('', 'https://biojuho.github.io/life-calculator/tools/moving/', s1);
  assert.equal(r2.kind, 'blocked');

  // ⓑ referrer + utm 모두 없을 때 SEARCH_ONLY_STRICT(서앤율) 기본 차단
  const strictCta = mkEl('https://albarich.com/pt/FSwA1tWzve', { 'data-search-strict': 'true' });
  const fakeDocDirect = {
    referrer: '',
    querySelectorAll: (sel) => sel.includes('data-search-strict') ? [strictCta] : [],
    querySelector: () => null,
    getElementById: () => null,
  };
  guard.applyGuard(fakeDocDirect, { search: '' }, { storage: mkStorage() });
  assert.equal(strictCta.style.display, 'none');
  assert.equal(strictCta.getAttribute('href'), '#blocked');

  // ⓒ youtube 유입 시 서앤율(strict) 차단 vs 카슐랭(일반) 허용
  const strictYt = mkEl('https://albarich.com/pt/FSwA1tWzve', { 'data-search-strict': 'true' });
  const fakeDocYt = {
    referrer: '',
    querySelectorAll: (sel) => sel.includes('data-search-strict') ? [strictYt] : [],
    querySelector: () => null,
    getElementById: () => null,
  };
  const ytRes = guard.applyGuard(fakeDocYt, { search: '?utm_source=youtube' }, { storage: mkStorage() });
  assert.equal(ytRes.originKind, 'youtube');
  assert.equal(ytRes.blockedReason, null);
  assert.equal(strictYt.style.display, 'none');

  // ⓓ X 전용 허용 오퍼(data-allowed-origins="twitter") 예외 확인
  const xAllowedBtn = mkEl('https://iryan.kr/t8hdfl4lje', { 'data-allowed-origins': 'twitter' });
  const albarichBtn = mkEl('https://albarich.com/pt/X2eOnRWvHu');
  const fakeDocX = {
    referrer: '',
    querySelectorAll: (sel) => sel.includes('.cta-box') ? [xAllowedBtn, albarichBtn] : [],
    querySelector: () => null,
    getElementById: () => null,
  };
  guard.applyGuard(fakeDocX, { search: '?utm_source=twitter' }, { storage: mkStorage() });
  assert.equal(xAllowedBtn.style.display, '');
  assert.equal(albarichBtn.style.display, 'none');
});

test('cpa-source-guard: sessionStorage 예외 시 fail-closed(blocked) 및 킬스위치 오퍼 단위 차단', () => {
  const mkStorage = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };
  const mkEl = (href, attrsInit = {}) => {
    const attrs = { ...attrsInit, ...(href ? { href } : {}) };
    return {
      tagName: href ? 'A' : 'DIV',
      style: { display: '' },
      setAttribute: (k, v) => { attrs[k] = v; },
      getAttribute: (k) => attrs[k] ?? null,
    };
  };

  // ⓔ sessionStorage 예외(일부 인앱 웹뷰 제한) + unknown 유입 시 fail-closed(blocked) 확인
  const throwingStorage = {
    getItem: () => { throw new Error('SecurityError'); },
    setItem: () => { throw new Error('SecurityError'); },
  };
  const failClosedRes = guard.resolveFirstTouchOrigin('', '', throwingStorage);
  assert.equal(failClosedRes.kind, 'blocked');
  assert.equal(failClosedRes.reason, 'storage_fail_closed');

  // ⓕ killSwitch.disabled_offers=['albarich_seonyul_394'] 동작 확인
  const seonyulCta = mkEl('https://albarich.com/pt/FSwA1tWzve', {
    'data-cpa-route': 'debt-relief',
    'data-offer-id': 'albarich_seonyul_394',
    'data-search-strict': 'true',
  });
  const fakeDocKs = {
    referrer: '',
    querySelectorAll: (sel) => (sel.includes('data-offer-id') || sel.includes('data-cpa-route')) ? [seonyulCta] : [],
    querySelector: () => null,
    getElementById: () => null,
  };
  guard.applyGuard(fakeDocKs, { search: '?utm_source=naver' }, {
    storage: mkStorage(),
    killSwitch: { global_kill: false, disabled_verticals: ['debt-relief'], disabled_offers: ['albarich_seonyul_394'] },
  });
  assert.equal(seonyulCta.style.display, 'none');
  assert.equal(seonyulCta.getAttribute('href'), '#blocked');
});

test('cpa-router: EPC 순위, Kill-Switch, Stale 체크, 5단 SubID 검증', () => {
  assert.equal(router.selectActiveOffer('moving').id, 'albarich_modoo_186');

  const failoverTable = {
    moving: [
      { id: 'albarich_modoo_186', payout: 20000, epc: 688.7, status: 'CAP_REACHED', url: 'https://albarich.com/pt/x7KL8MioHX' },
      { id: 'albarich_24bunga_671', payout: 28000, epc: 525.4, status: 'ACTIVE', url: 'https://albarich.com/pt/FKNex47fnx' },
      { id: 'tenping_isabang', payout: 14520, epc: 308.6, status: 'ACTIVE', url: 'https://iryan.kr/t8hdfl4lje' }
    ]
  };
  assert.equal(router.selectActiveOffer('moving', failoverTable).id, 'albarich_24bunga_671');

  assert.equal(router.selectActiveOffer('moving', null, { killSwitch: { global_kill: true } }), null);
  assert.equal(
    router.selectActiveOffer('moving', null, { killSwitch: { global_kill: false, disabled_offers: ['albarich_modoo_186'] } }).id,
    'albarich_24bunga_671'
  );
  assert.equal(router.isKillSwitchStale({ updated_at_kst: '2026-12-01T00:00:00+09:00', stale_after_hours: 48 }, Date.parse('2026-12-09T12:00:00+09:00')), true);

  assert.equal(
    router.buildSubId('YouTube', 'lc-demolition', 'muchon_1001', 'shorts_ep01', 'v3'),
    'youtube__lc-demolition__shorts_ep01__v3__muchon_1001'
  );
  assert.equal(router.selectActiveOffer('taea-insurance'), null);
});

test('cpa-prequal: 사전자격 키가 중복 정의되지 않고 철거 키에 브릿지가 남아 있다', () => {
  const src = require('node:fs').readFileSync(new URL('../js/cpa-prequal.js', import.meta.url), 'utf8');
  const start = src.indexOf('const PREQUAL_CONFIG = {');
  const end = src.indexOf('function buildTrackedUrl');
  assert.ok(start > 0 && end > start, 'PREQUAL_CONFIG 구획을 찾지 못함');
  const block = src.slice(start, end);
  const keys = [...block.matchAll(/^ {4}'([a-z0-9-]+)': \{/gm)].map((m) => m[1]);
  assert.ok(keys.length >= 14, `사전자격 키 ${keys.length}개`);
  assert.equal(keys.length, new Set(keys).size, `중복 키: ${keys.filter((k, i) => keys.indexOf(k) !== i).join(', ')}`);

  const demolition = block.slice(block.indexOf("'demolition':"), block.indexOf("'area':"));
  assert.match(demolition, /bridgeUrl: 'https:\/\/albarich\.com\/pt\/H8FyLRDP2j'/);
  assert.match(demolition, /campaignId: 'albarich_muchon_1001'/);
});
