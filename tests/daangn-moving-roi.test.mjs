import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('daangn-moving 직통 퍼널: 최상단 FTC 고지·3탭 자격 필터·알바리치 28,000원 링크·3단계 픽셀', () => {
  const html = fs.readFileSync(path.join(ROOT, 'daangn-moving/index.html'), 'utf8');
  const ftcIdx = html.indexOf('수수료를 제공받');
  const hdrIdx = html.indexOf('<header');
  assert.ok(ftcIdx > 0 && hdrIdx > ftcIdx, 'FTC disclosure must appear before <header>');
  assert.match(html, /1796030731978565001/);
  assert.match(html, /ViewPage/);
  assert.match(html, /ViewContent/);
  assert.match(html, /Lead/);
  assert.match(html, /https:\/\/albarich\.com\/pt\/FKNex47fnx/);
  assert.match(html, /rel="sponsored nofollow(?: noopener noreferrer)?"/);
  assert.match(html, /data-campaign="albarich_24bunga_671"/);
  for (const req of ['60일', '원룸', '손 없는날', '제주']) {
    assert.ok(html.includes(req), `missing exclusion guard ${req}`);
  }
  assert.doesNotMatch(html, /\d+(?:,\d+)*\s*(?:만\s*)?원/);
  assert.doesNotMatch(html, /위매치|모두이사|짐싸/);
});

test('tools/moving & cpa-prequal: EPC 1순위 모두이사 오퍼 적용 및 Karrot Pixel Lead 연결', () => {
  const moving = fs.readFileSync(path.join(ROOT, 'tools/moving/index.html'), 'utf8');
  assert.match(moving, /1796030731978565001/);
  assert.match(moving, /ViewContent/);
  assert.match(moving, /Lead/);

  const prequal = fs.readFileSync(path.join(ROOT, 'js/cpa-prequal.js'), 'utf8');
  const movingSlice = prequal.slice(prequal.indexOf("'moving':"), prequal.indexOf("'salary':"));
  assert.match(movingSlice, /https:\/\/albarich\.com\/pt\/x7KL8MioHX/);
  assert.doesNotMatch(prequal, /joolife-go\/go\/isabang/);
  assert.doesNotMatch(movingSlice, /20~40만 원/);
});

test('track.js: biojuho.github.io 실시간 카운터 미러·daangn_ads 정규화·DNT 가드', () => {
  const tr = fs.readFileSync(path.join(ROOT, 'js/track.js'), 'utf8');
  assert.match(tr, /biojuho\.github\.io/);
  assert.match(tr, /lc-daangn-moving/);
  assert.match(tr, /lc-daangn-local/);
  assert.match(tr, /lc-moving/);
  assert.match(tr, /lc-internet/);
  assert.match(tr, /globalPrivacyControl/);
  assert.match(tr, /daangn_ads/);
});

test('광고 랜딩은 noindex이고 sitemap.xml에 없다', () => {
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  assert.equal(sm.includes('https://biojuho.github.io/life-calculator/daangn-moving/'), false);
  assert.equal(sm.includes('https://biojuho.github.io/life-calculator/daangn-local/'), false);
  for (const rel of ['daangn-moving/index.html', 'daangn-local/index.html', 'packs/index.html']) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.match(html, /noindex/, rel);
  }
});
