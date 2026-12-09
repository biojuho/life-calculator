import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FTC_DISCLOSURE,
  PRICE_NOTICE,
  CHANNEL_URL,
  EPISODES,
  resolveEpisodeFromQuery,
  isGaseongbicutEntry,
  buildHubUrlWithUtm,
} from '../js/gaseongbicut.mjs';

const read = (relPath) => readFileSync(new URL('../' + relPath, import.meta.url), 'utf8');
const decodeHtml = (html) => html.replace(/&amp;/g, '&');

test('가성비컷 허브: 최상단 1행 공정위 대가성 고지가 header보다 먼저 배치된다', () => {
  const html = read('gaseongbicut/index.html');
  const bodyIdx = html.indexOf('<body>');
  const ftcIdx = html.indexOf(FTC_DISCLOSURE);
  const headerIdx = html.indexOf('<header');
  assert.ok(bodyIdx >= 0, '<body> 누락');
  assert.ok(ftcIdx > bodyIdx, '공정위 대가성 문구 누락');
  assert.ok(ftcIdx < headerIdx, '공정위 문구가 header보다 아래에 있음');
});

test('가성비컷 허브: 전 8편 순서·확정 ID·체크표·쿠팡 단축링크·쇼츠 링크·가격 고지가 무누락 일치한다', () => {
  const html = read('gaseongbicut/index.html');
  const plain = decodeHtml(html);

  assert.equal(EPISODES.length, 8);
  assert.deepEqual(
    EPISODES.map((e) => e.episodeId),
    ['EP30', 'EP04', 'EP08', 'EP07', 'EP03', 'EP06', 'EP09', 'EP05'],
  );
  assert.ok(html.includes(CHANNEL_URL), '채널 URL 누락');

  let prevOffset = -1;
  for (const ep of EPISODES) {
    const marker = `data-episode="${ep.episodeId}"`;
    const offset = html.indexOf(marker);
    assert.ok(offset > prevOffset, `${ep.episodeId} 순서 오류`);
    prevOffset = offset;

    assert.ok(html.includes(`data-utm="${ep.utmCampaign}"`), `${ep.episodeId} data-utm 누락`);
    assert.ok(html.includes(`data-product-id="${ep.productId}"`), `${ep.episodeId} product_id 누락`);
    assert.ok(html.includes(`data-item-id="${ep.itemId}"`), `${ep.episodeId} item_id 누락`);
    assert.ok(html.includes(`data-vendor-item-id="${ep.vendorItemId}"`), `${ep.episodeId} vendor_item_id 누락`);
    assert.ok(plain.includes(ep.coupangProductName), `${ep.episodeId} 상품명 누락`);
    assert.ok(plain.includes(ep.title), `${ep.episodeId} 영상 제목 누락`);
    assert.ok(html.includes(`href="${ep.shortUrl}"`), `${ep.episodeId} 쿠팡 단축링크 누락`);
    if (ep.youtubeShortsUrl) {
      assert.ok(html.includes(`href="${ep.youtubeShortsUrl}"`), `${ep.episodeId} 유튜브 쇼츠 링크 누락`);
    }

    assert.equal(ep.checklist.length, 3, `${ep.episodeId} 체크표 3단계 아님`);
    for (const step of ep.checklist) {
      assert.ok(plain.includes(step), `${ep.episodeId} 체크 단계 누락: ${step}`);
    }
    assert.equal(ep.specs.length, 3, `${ep.episodeId} 규격 요약 3건 아님`);
    for (const spec of ep.specs) {
      assert.ok(plain.includes(spec), `${ep.episodeId} 규격 문구 누락: ${spec}`);
    }
  }

  const noticeMatches = html.match(new RegExp(PRICE_NOTICE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || [];
  assert.equal(noticeMatches.length, 7, '기존 7편 실시간 가격 변동 고지 필요');
  assert.equal((html.match(/class="gc-price-notice"/g) || []).length, 8, '8편 모두 가격·재고 확인 고지 필요');

  const coupangTags = html.match(/<a class="gc-btn-coupang"[^>]*>/g) || [];
  assert.equal(coupangTags.length, 8);
  for (const tag of coupangTags) {
    assert.match(tag, /rel="sponsored nofollow noopener noreferrer"/);
    assert.match(tag, /target="_blank"/);
    assert.match(tag, /data-cta="coupang"/);
    assert.match(tag, /data-campaign="gaseongbicut_ep(0[3-9]|30)"/);
  }

  assert.match(html, /js\/track\.js/);
});

test('가성비컷 허브·스크립트: 고정 원화 가격, 퍼센트 기호, 금지 과장 표현이 0건이다', () => {
  const files = [
    'gaseongbicut/index.html',
    'js/gaseongbicut.mjs',
    'js/gaseongbicut-page.mjs',
    'js/gaseongbicut-home.mjs',
  ];
  for (const f of files) {
    const content = read(f);
    assert.doesNotMatch(content, /\d[\d,]*\s*원/, `${f}: 고정 원화 가격 금지`);
    assert.doesNotMatch(content, /%/, `${f}: 퍼센트 기호 금지`);
    assert.doesNotMatch(content, /최저가|무조건|100%\s*보장/, `${f}: 금지 표현 포함`);
  }
});

test('UTM 매칭: 회차별 utm_campaign·gaseongbicut_bio·해시·쿼리 전달이 정확하다', () => {
  for (const ep of EPISODES) {
    const matched = resolveEpisodeFromQuery(`?utm_source=youtube&utm_medium=shorts&utm_campaign=${ep.utmCampaign}`);
    assert.equal(matched?.episodeId, ep.episodeId);
    assert.equal(isGaseongbicutEntry(`?utm_campaign=${ep.utmCampaign}`), true);
  }
  assert.equal(resolveEpisodeFromQuery('?utm_campaign=gaseongbicut_bio'), null);
  assert.equal(isGaseongbicutEntry('?utm_source=youtube&utm_medium=shorts&utm_campaign=gaseongbicut_bio'), true);
  assert.equal(resolveEpisodeFromQuery('', '#ep07')?.episodeId, 'EP07');
  assert.equal(resolveEpisodeFromQuery('?ep=EP04')?.episodeId, 'EP04');
  assert.equal(resolveEpisodeFromQuery('?utm_campaign=other'), null);
  assert.equal(isGaseongbicutEntry('?utm_source=naver&utm_campaign=salary'), false);

  assert.equal(
    buildHubUrlWithUtm('gaseongbicut/', '?utm_source=youtube&utm_medium=shorts&utm_campaign=ep04_v7_5', 'EP04'),
    'gaseongbicut/?utm_source=youtube&utm_medium=shorts&utm_campaign=ep04_v7_5#ep04',
  );
  assert.equal(
    buildHubUrlWithUtm('gaseongbicut/', '?utm_source=youtube&utm_medium=shorts&utm_campaign=gaseongbicut_bio', ''),
    'gaseongbicut/?utm_source=youtube&utm_medium=shorts&utm_campaign=gaseongbicut_bio',
  );
});

test('메인 홈·sitemap: 가성비컷 유입 배너 및 기존 스크립트·허브 페이지 무손상 유지', () => {
  const home = read('index.html');
  assert.match(home, /id="gc-home-banner"/);
  assert.match(home, /href="gaseongbicut\/"/);
  assert.match(home, /js\/gaseongbicut-home\.mjs/);
  assert.match(home, /css\/gaseongbicut\.css/);
  assert.match(home, /js\/track\.js/);
  assert.match(home, /js\/share\.js/);
  assert.match(home, /js\/ux-upgrade\.js/);
  assert.match(home, /js\/cpa-prequal\.js/);
  assert.match(home, /adsbygoogle\.js/);

  const bannerOnly = home.slice(home.indexOf('id="gc-home-banner"'), home.indexOf('<section class="hero">'));
  assert.doesNotMatch(bannerOnly, /\d[\d,]*\s*원|%|최저가|무조건|100%\s*보장/);

  const map = read('sitemap.xml');
  assert.match(map, /https:\/\/biojuho\.github\.io\/life-calculator\/gaseongbicut\//);
});
