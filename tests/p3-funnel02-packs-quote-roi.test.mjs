import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { calcSampleQuote, verifyReferenceQuotes3, calcQuoteRoi } from '../js/quote-roi.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

function simulateTrackClicks(pathname, elements) {
  const events = [];
  const abacusHits = [];
  const listeners = {};
  const trackSrc = read('js/track.js');

  const win = {
    location: { hostname: 'biojuho.github.io', pathname, search: '?utm_source=naver_blog', href: `https://biojuho.github.io${pathname}?utm_source=naver_blog` },
    crypto: { getRandomValues: (arr) => arr.fill(3) },
    fetch: (url) => {
      if (String(url).includes('abacus.jasoncameron.dev/hit/joolife.io.kr/')) abacusHits.push(String(url));
      return Promise.resolve();
    },
    addEventListener: () => {},
  };
  const doc = {
    referrer: '',
    visibilityState: 'visible',
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
    querySelectorAll: () => [],
    body: null,
  };
  const storage = new Map();
  const ctx = vm.createContext({
    window: win,
    document: doc,
    navigator: {
      userAgent: 'Mozilla/5.0 (iPhone)',
      sendBeacon: (_url, blob) => {
        events.push(JSON.parse(blob.text));
        return true;
      },
    },
    location: win.location,
    sessionStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
    },
    Blob: class FakeBlob {
      constructor(parts) { this.text = parts.join(''); }
    },
    URL,
    URLSearchParams,
    setTimeout: () => 0,
    MutationObserver: undefined,
  });
  ctx.window.window = win;
  vm.runInContext(trackSrc, ctx);

  const clickResults = {};
  for (const elSpec of elements) {
    const before = events.length;
    const fakeEl = {
      getAttribute: (k) => elSpec.attrs[k] ?? null,
      hasAttribute: (k) => Object.prototype.hasOwnProperty.call(elSpec.attrs, k),
      matches: () => false,
      closest: (sel) => (sel.includes('tel:') ? null : fakeEl),
      textContent: elSpec.text || '',
    };
    for (const fn of (listeners.click || [])) {
      fn({ target: fakeEl, isTrusted: true });
    }
    clickResults[elSpec.id] = events.slice(before);
  }
  return { events, clickResults, abacusHits };
}

test('FUNNEL-02 교정: packs/index.html 연봉계산기 오연결 제거 → quote-demo 연결 + 금지문구 0건', () => {
  const packsHtml = read('packs/index.html');
  const demoHtml = read('packs/quote-demo/index.html');

  assert.match(packsHtml, /<script src="\/life-calculator\/js\/track\.js" defer><\/script>/);
  assert.match(packsHtml, /href="\.\/quote-demo\/" data-track="pack_free_click"/);
  assert.doesNotMatch(packsHtml, /href="\.\.\/tools\/salary\/"/, '연봉 계산기 오연결이 남아 있으면 안 됨');
  assert.match(demoHtml, /<script src="\/life-calculator\/js\/track\.js" defer><\/script>/);
  assert.match(demoHtml, /249,000원/);

  for (const forbidden of [/3초\s*자동견적/, /99,000원/, /50%\s*할인/]) {
    assert.doesNotMatch(packsHtml, forbidden, `packs/index.html 금지문구 위반: ${forbidden}`);
    assert.doesNotMatch(demoHtml, forbidden, `packs/quote-demo/index.html 금지문구 위반: ${forbidden}`);
  }
});

test('FUNNEL-02 계측 실동작: packs/ CTA 1회 클릭 = 정확히 1건 이벤트 발화 (내부 이동 internal_nav / 외부 CTA cta_click 분리)', () => {
  const { clickResults } = simulateTrackClicks('/life-calculator/packs/', [
    { id: 'free', attrs: { href: './quote-demo/', 'data-track': 'pack_free_click' } },
    { id: 'pro', attrs: { href: 'https://kmong.com/gig/897878', 'data-track': 'pack_pro_click', rel: 'noopener noreferrer' } },
    { id: 'littly', attrs: { href: 'https://litt.ly/joolife', 'data-track': 'pack_littly_click', rel: 'noopener noreferrer' } },
  ]);

  assert.equal(clickResults.free.length, 1, 'pack_free_click 1클릭은 정확히 1이벤트여야 함');
  assert.equal(clickResults.free[0].event, 'internal_nav');
  assert.match(clickResults.free[0].target, /pack_free_click@\/life-calculator\/packs\/quote-demo\//);

  assert.equal(clickResults.pro.length, 1, 'pack_pro_click 1클릭은 정확히 1이벤트여야 함');
  assert.equal(clickResults.pro[0].event, 'cta_click');
  assert.match(clickResults.pro[0].target, /pack_pro_click@kmong\.com\/gig\/897878/);

  assert.equal(clickResults.littly.length, 1, 'pack_littly_click 1클릭은 정확히 1이벤트여야 함');
  assert.equal(clickResults.littly[0].event, 'cta_click');
  assert.match(clickResults.littly[0].target, /pack_littly_click@litt\.ly\/joolife/);
});

test('자동견적 데모 & 249,000원 ROI 계산기 로직: 기존 정상 견적 3건 오차 0원 + 예외 분기 + 월10건 미만 비추천', () => {
  const refs = verifyReferenceQuotes3();
  assert.equal(refs.length, 3);
  assert.ok(refs.every((r) => r.matched && r.diffWon === 0), '기존 정상 견적 3건 모두 오차 0원 일치해야 함');

  const excArea = calcSampleQuote({ areaPyeong: 80, tier: 'basic', extra: 'none' });
  assert.equal(excArea.status, 'manual_consult');

  const excHazard = calcSampleQuote({ areaPyeong: 24, tier: 'basic', extra: 'special_hazard' });
  assert.equal(excHazard.status, 'manual_consult');

  const roi60 = calcQuoteRoi({ monthlyQuotes: 60, minsPerQuote: 15, hourlyWageWon: 20000, buildCostWon: 249000 });
  assert.equal(roi60.disqualified, false);
  assert.equal(roi60.monthlyLaborLossWon, 300000);
  assert.equal(roi60.paybackDays, 25);

  const roiLow = calcQuoteRoi({ monthlyQuotes: 8, minsPerQuote: 15, hourlyWageWon: 20000, buildCostWon: 249000 });
  assert.equal(roiLow.disqualified, true);
});

test('P4-003: 견적 데모 하단 버튼은 크몽 #916000 1개이고 1클릭 = 1이벤트', () => {
  const demoHtml = read('packs/quote-demo/index.html');
  const outbound = [...demoHtml.matchAll(/<a class="qd-btn[^"]*" href="([^"]+)"[^>]*data-track="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
  assert.equal(outbound.length, 1);
  const [, href, track, label] = outbound[0];
  assert.equal(href, 'https://kmong.com/gig/916000');
  assert.equal(label, '크몽에서 견적 계산기 제작 상품 보기 →');
  assert.doesNotMatch(demoHtml, /openbot\.site|gig\/897878/);

  const { clickResults } = simulateTrackClicks('/life-calculator/packs/quote-demo/', [
    { id: 'kmong', attrs: { href, 'data-track': track, rel: 'noopener noreferrer' } },
  ]);
  assert.equal(clickResults.kmong.length, 1);
  assert.equal(clickResults.kmong[0].event, 'cta_click');
  assert.match(clickResults.kmong[0].target, /quote_demo_kmong_click@kmong\.com\/gig\/916000/);
});
