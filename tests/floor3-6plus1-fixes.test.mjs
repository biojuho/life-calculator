import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildInternetCtaHtml, buildExpiryIcs } from '../js/cta-internet.js';
import { diagnoseInternet } from '../js/internet-diagnosis.mjs';
import { CTA } from '../js/cta-config.js';
import { EPISODES } from '../js/gaseongbicut-hub.mjs';
import { EPISODES as SHARED_EPISODES } from '../js/gaseongbicut.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

function runTrackVm(pathname, search, { storage = new Map(), gtagCalls = null } = {}) {
  const beacons = [];
  const hits = [];
  const trackSrc = read('js/track.js');
  const win = {
    location: { hostname: 'biojuho.github.io', pathname, search, href: `https://biojuho.github.io${pathname}${search}` },
    crypto: { getRandomValues: (arr) => arr.fill(2) },
    fetch: (url) => {
      if (String(url).includes('abacus.jasoncameron.dev/hit/joolife.io.kr/')) hits.push(String(url));
      return Promise.resolve();
    },
    addEventListener: () => {},
  };
  if (gtagCalls) win.gtag = (...args) => gtagCalls.push(args);
  const doc = {
    referrer: '',
    visibilityState: 'visible',
    addEventListener: () => {},
    querySelectorAll: () => [],
    body: null,
  };
  const sessionStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(k, String(v)); },
  };
  const ctx = vm.createContext({
    window: win,
    document: doc,
    navigator: {
      userAgent: 'Mozilla/5.0 (iPhone)',
      sendBeacon: (_url, blob) => {
        beacons.push(blob);
        return true;
      },
    },
    location: win.location,
    sessionStorage,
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
  const payloads = beacons.map((b) => JSON.parse(b.text));
  return { payloads, hits, storage };
}

test('결함 1 수정: packs/index.html에 track.js 로드 + track.js에 lc-packs 슬러그 및 data-track 계측 지원', () => {
  const packsHtml = read('packs/index.html');
  const trackJs = read('js/track.js');
  assert.match(packsHtml, /<script src="\/life-calculator\/js\/track\.js" defer><\/script>/);
  assert.match(packsHtml, /data-track="pack_pro_click"/);
  assert.match(trackJs, /return 'lc-packs';/);
  assert.match(trackJs, /data-track/);
});

test('결함 2 수정: 내부 계산기 이동은 internal_nav로 분리되고 제휴 cta_click과 혼선되지 않음', () => {
  const trackJs = read('js/track.js');
  assert.match(trackJs, /function isInternalLink/);
  assert.match(trackJs, /send\('internal_nav'/);
  assert.match(trackJs, /internal_nav:\s*'inav'/);
});

test('결함 3·4 수정: 최초 유입원(sessionStorage lc_first_utm) 보존 + instagram/naver_blog/naver_clip/naver_cafe 및 /gaseongbicut 소재ID 보존', () => {
  const trackJs = read('js/track.js');
  assert.match(trackJs, /lc_first_utm/);
  assert.match(trackJs, /isInternalHop/);
  assert.match(trackJs, /first_source:/);
  assert.match(trackJs, /instagram:\s*1/);
  assert.match(trackJs, /naver_blog:\s*1/);
  assert.match(trackJs, /naver_clip:\s*1/);
  assert.match(trackJs, /naver_cafe:\s*1/);
  assert.match(trackJs, /inferSourceFromHost/);
  assert.match(trackJs, /CONT_RE = \/\^\[a-z0-9\]\[a-z0-9_-\]\{0,39\}\$\//);

  // 실동작 1: /gaseongbicut 경로에서 instagram/ig/insta 정규화 및 reels_dm·floor10k·소재ID 보존
  const r1 = runTrackVm('/life-calculator/gaseongbicut/', '?utm_source=ig&utm_medium=reels_dm&utm_campaign=floor10k_20261226&utm_content=reels_ep20');
  assert.equal(r1.payloads[0].utm_source, 'instagram');
  assert.equal(r1.payloads[0].first_source, 'instagram');
  assert.equal(r1.payloads[0].utm_medium, 'reels_dm');
  assert.equal(r1.payloads[0].utm_campaign, 'floor10k_20261226');
  assert.equal(r1.payloads[0].utm_content, 'reels_ep20');

  const r1b = runTrackVm('/life-calculator/gaseongbicut/', '?utm_source=insta_bio&utm_medium=reels&utm_campaign=reels_winter&utm_content=ig_winter_tape');
  assert.equal(r1b.payloads[0].utm_source, 'instagram');
  assert.equal(r1b.payloads[0].utm_campaign, 'reels_winter');
  assert.equal(r1b.payloads[0].utm_content, 'ig_winter_tape');

  // 실동작 2: naver_blog / naver_clip / naver_cafe 각각 구분 보존
  for (const ch of ['naver_blog', 'naver_clip', 'naver_cafe']) {
    const r = runTrackVm('/life-calculator/gaseongbicut/', `?utm_source=${ch}&utm_medium=clip&utm_campaign=seo_geo_1226&utm_content=threads_p1_supplement`);
    assert.equal(r.payloads[0].utm_source, ch);
    assert.equal(r.payloads[0].utm_medium, 'clip');
    assert.equal(r.payloads[0].utm_campaign, 'seo_geo_1226');
    assert.equal(r.payloads[0].utm_content, 'threads_p1_supplement');
  }

  // 실동작 3: 최초 유입 후 내부 이동(?utm_source=lc&utm_medium=internal) 시 lc_first_utm 보존(덮어쓰기 차단)
  const sharedStorage = new Map();
  const gtagCalls = [];
  const step1 = runTrackVm('/life-calculator/tools/internet-contract/', '?utm_source=naver_blog&utm_medium=blog&utm_campaign=floor10k_20261226&utm_content=s1_grant_jan', { storage: sharedStorage, gtagCalls });
  assert.equal(step1.payloads[0].first_source, 'naver_blog');
  assert.ok(sharedStorage.has('lc_first_utm'), 'lc_first_utm 저장 누락');
  assert.equal(gtagCalls.length, 1);
  assert.equal(gtagCalls[0][1], 'lc_pageview');

  const step2 = runTrackVm('/life-calculator/tools/internet/', '?utm_source=lc&utm_medium=internal', { storage: sharedStorage });
  assert.equal(step2.payloads[0].first_source, 'naver_blog');
  assert.equal(step2.payloads[0].utm_source, 'naver_blog');
  assert.equal(step2.payloads[0].first_campaign, 'floor10k_20261226');
  assert.equal(step2.payloads[0].first_content, 's1_grant_jan');
});

test('결함 5 수정: 단일 원본 38편 JSON + gaseongbicut.mjs/hub/home 3자 동기화 및 7편·EP30 불일치 해소', () => {
  const homeJs = read('js/gaseongbicut-home.mjs');
  const sharedJs = read('js/gaseongbicut.mjs');
  const jsonSource = JSON.parse(read('data/gaseongbicut-episodes.json'));
  assert.equal(jsonSource.count, 38);
  assert.equal(jsonSource.episodes.length, 38);
  assert.equal(EPISODES.length, 38);
  assert.equal(SHARED_EPISODES.length, 38);
  assert.deepEqual(SHARED_EPISODES, EPISODES);
  assert.deepEqual(jsonSource.episodes, EPISODES);
  assert.equal(SHARED_EPISODES.some((ep) => ep.episodeId === 'EP30' || ep.episodeId === 'EP43'), false);
  assert.match(homeJs, /from '\.\/gaseongbicut-hub\.mjs'/);
  assert.match(sharedJs, /from '\.\/gaseongbicut-hub\.mjs'/);
  assert.doesNotMatch(homeJs, /7편/);
});

test('결함 6 수정: cpa-kill-switch.json 2026-12-21 최신화 및 유효기간 내 통과 + cpa-router 기본 stale 차단', () => {
  const ks = JSON.parse(read('js/cpa-kill-switch.json'));
  const updatedMs = Date.parse(ks.updated_at_kst);
  assert.ok(!Number.isNaN(updatedMs), 'updated_at_kst 파싱 실패');
  assert.ok(updatedMs >= Date.parse('2026-12-21T00:00:00+09:00'), '정책 갱신일이 2026-12-21 이전임');
  assert.equal(ks.verified_offers.dbsense_internet_l7no.payout_krw, 22000);
  const routerJs = read('js/cpa-router.js');
  assert.match(routerJs, /enforceStale/);
});

test('결함 7(치명) 수정: 인터넷 위약금 30만원(손해) 시 제휴 상담 URL 완전 차단 및 실제 .ics 달력 제공', () => {
  const lossDiag = diagnoseInternet({
    remainingMonths: 10,
    stayTotal: 900_000,
    switchNowTotal: 1_200_000,
    penalty: 300_000,
    term: 36,
    savingsNow: -300_000,
  });
  assert.equal(lossDiag.warnLoss, true);

  const lossHtml = buildInternetCtaHtml({
    cta: { ...CTA.internet, enabled: true, url: 'https://l7nopd392j.sens.kr' },
    live: true,
    diagnosis: lossDiag,
    remainingMonths: 10,
  });
  assert.match(lossHtml, /만료 달력만 받아 두기/);
  assert.match(lossHtml, /data-calendar-download="1"/);
  assert.match(lossHtml, /\.\.\/internet-contract\//);
  assert.ok(!lossHtml.includes('sens.kr'), '손해 결과에 제휴 상담 URL(sens.kr)이 들어가면 안 됨');
  assert.ok(!lossHtml.includes('sponsored'), '손해 결과에 sponsored 제휴 버튼이 있으면 안 됨');

  const ics = buildExpiryIcs(10, new Date('2026-12-21T00:00:00+09:00'));
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /SUMMARY:인터넷 약정 만료 60일 전 요금 재비교/);
  assert.match(ics, /END:VCALENDAR/);

  // 반대로 지금 변경 유리(절약액 > 0)인 경우에만 제휴 상담 URL 노출
  const winDiag = diagnoseInternet({
    remainingMonths: 0,
    stayTotal: 1_386_000,
    switchNowTotal: 1_146_000,
    penalty: 0,
    term: 36,
    savingsNow: 240_000,
  });
  const winHtml = buildInternetCtaHtml({
    cta: { ...CTA.internet, enabled: true, url: 'https://l7nopd392j.sens.kr' },
    live: true,
    diagnosis: winDiag,
    remainingMonths: 0,
  });
  assert.match(winHtml, /href="https:\/\/l7nopd392j\.sens\.kr"/);
  assert.match(winHtml, /rel="sponsored nofollow noopener"/);
});
