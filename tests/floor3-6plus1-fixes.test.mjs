import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildInternetCtaHtml, buildExpiryIcs } from '../js/cta-internet.js';
import { diagnoseInternet } from '../js/internet-diagnosis.mjs';
import { CTA } from '../js/cta-config.js';
import { EPISODES } from '../js/gaseongbicut-hub.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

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

test('결함 3·4 수정: 최초 유입원(sessionStorage) 보존으로 utm_source=lc 덮어쓰기 방지 + instagram/소재ID 보존', () => {
  const trackJs = read('js/track.js');
  assert.match(trackJs, /lc_first_touch_v1/);
  assert.match(trackJs, /isInternalHop/);
  assert.match(trackJs, /first_source:/);
  assert.match(trackJs, /instagram:\s*1/);
  assert.match(trackJs, /inferSourceFromHost/);
  assert.match(trackJs, /CONT_RE = \/\^\[a-z0-9\]\[a-z0-9_-\]\{0,39\}\$\//);
});

test('결함 5 수정: gaseongbicut-home.mjs가 허브 38편과 동기화되고 7편 하드코딩 제거', () => {
  const homeJs = read('js/gaseongbicut-home.mjs');
  assert.equal(EPISODES.length, 38);
  assert.match(homeJs, /from '\.\/gaseongbicut-hub\.mjs'/);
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
