import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FTC_DISCLOSURE,
  CHANNEL_URL,
  EPISODES,
  resolveEpisodeFromQuery,
  isGaseongbicutEntry,
} from '../js/gaseongbicut-hub.mjs';
import {
  EPISODES as HOME_EPISODES,
  buildHubUrlWithUtm,
} from '../js/gaseongbicut.mjs';

const read = (relPath) => readFileSync(new URL('../' + relPath, import.meta.url), 'utf8');
const decodeHtml = (html) => html.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');

test('가성비컷 허브: 최상단 1행 공정위 대가성 고지가 header보다 먼저 배치된다', () => {
  const html = read('gaseongbicut/index.html');
  const bodyIdx = html.indexOf('<body>');
  const ftcIdx = html.indexOf(FTC_DISCLOSURE);
  const headerIdx = html.indexOf('<header');
  assert.ok(bodyIdx >= 0, '<body> 누락');
  assert.ok(ftcIdx > bodyIdx, '공정위 대가성 문구 누락');
  assert.ok(ftcIdx < headerIdx, '공정위 문구가 header보다 아래에 있음');
});

test('가성비컷 허브: 전 39편 순서(EP36 최상단)·EP30 제외·체크표·쿠팡 단축링크·고지가 무누락 일치한다', () => {
  const html = read('gaseongbicut/index.html');
  const plain = decodeHtml(html);
  const pageJs = read('js/gaseongbicut-page.mjs');

  assert.match(pageJs, /from '\.\/gaseongbicut-hub\.mjs'/);
  assert.equal(EPISODES.length, 39);
  assert.equal(EPISODES[0].episodeId, 'EP36');
  const ids = EPISODES.map((e) => e.episodeId);
  assert.equal(new Set(ids).size, 39, '중복 회차 존재');
  assert.equal(ids.includes('EP30'), false, '보류 EP30 노출 금지');
  assert.deepEqual(ids.slice(ids.indexOf('EP42'), ids.indexOf('EP42') + 3), ['EP42', 'EP43', 'EP44'], 'EP43 순서 오류');
  assert.match(html, /<article class="gc-card" id="ep43"/);
  for (const required of ['EP36', 'EP40', 'EP39', 'EP38', 'EP37', 'EP41', 'EP42', 'EP44', 'EP45', 'EP13', 'EP04', 'EP05']) {
    assert.ok(ids.includes(required), `필수 회차 누락: ${required}`);
  }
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
    assert.ok(ep.specs.length >= 2, `${ep.episodeId} 규격 요약 2건 미만`);
    for (const spec of ep.specs) {
      assert.ok(plain.includes(spec), `${ep.episodeId} 규격 문구 누락: ${spec}`);
    }
  }

  assert.equal((html.match(/class="gc-price-notice"/g) || []).length, 39, '39편 모두 가격·재고 확인 고지 필요');

  const coupangTags = html.match(/<a class="gc-btn-coupang"[^>]*>/g) || [];
  assert.equal(coupangTags.length, 39);
  for (const tag of coupangTags) {
    assert.match(tag, /rel="sponsored nofollow noopener noreferrer"/);
    assert.match(tag, /target="_blank"/);
    assert.match(tag, /data-cta="coupang"/);
    assert.match(tag, /data-campaign="gaseongbicut_ep\d{2}"/);
  }

  assert.match(html, /js\/track\.js/);
  assert.ok(HOME_EPISODES.length >= 7, '홈 공용 모듈 보존 필요');
});

test('가성비컷 허브·스크립트: 고정 원화 가격, 퍼센트 기호, 금지 과장 표현이 0건이다', () => {
  const files = [
    'gaseongbicut/index.html',
    'js/gaseongbicut.mjs',
    'js/gaseongbicut-hub.mjs',
    'js/gaseongbicut-page.mjs',
    'js/gaseongbicut-home.mjs',
  ];
  for (const f of files) {
    const content = read(f);
    const nonPriceSanitized = content
      .replace(/500원 동전/g, '동전')
      .replace(/EP17 원터치/g, 'EP17 터치');
    assert.doesNotMatch(nonPriceSanitized, /\d[\d,]*\s*원/, `${f}: 고정 원화 가격 금지`);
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
  assert.equal(resolveEpisodeFromQuery('', '#ep36')?.episodeId, 'EP36');
  assert.equal(resolveEpisodeFromQuery('?ep=EP41')?.episodeId, 'EP41');
  assert.equal(resolveEpisodeFromQuery('?utm_campaign=ep04_v7_5')?.episodeId, 'EP04');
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
