import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const widget = require('../widget.js');

function runTrackWithUrl(pathname, search) {
  const hits = [];
  const trackSrc = fs.readFileSync(path.join(ROOT, 'js/track.js'), 'utf8');
  const win = {
    location: { hostname: 'biojuho.github.io', pathname, search, href: `https://biojuho.github.io${pathname}${search}` },
    crypto: { getRandomValues: (arr) => arr.fill(1) },
    fetch: (url) => {
      if (String(url).includes('abacus.jasoncameron.dev/hit/joolife.io.kr/')) hits.push(String(url));
      return Promise.resolve();
    },
    addEventListener: () => {},
  };
  const doc = {
    referrer: '',
    visibilityState: 'visible',
    addEventListener: () => {},
    querySelectorAll: () => [],
    body: null,
  };
  const ctx = vm.createContext({
    window: win,
    document: doc,
    navigator: { userAgent: 'Mozilla/5.0 (iPhone)', sendBeacon: () => true },
    location: win.location,
    sessionStorage: { getItem: () => 'test_sid', setItem: () => {} },
    Blob,
    URL,
    URLSearchParams,
    setTimeout: () => 0,
    MutationObserver: undefined,
  });
  ctx.window.window = win;
  vm.runInContext(trackSrc, ctx);
  return hits;
}

test('track.js: 블로그·위젯 UTM 접두어 정규화 및 고단가 계산기 슬러그 추적', () => {
  const h1 = runTrackWithUrl('/life-calculator/tools/car-lease/', '?utm_source=tistory_car');
  assert.ok(h1.some((u) => u.endsWith('-lc-car-lease-pv-tistory')), `missing tistory car-lease hit: ${h1.join(',')}`);

  const h2 = runTrackWithUrl('/life-calculator/tools/demolition/', '?utm_source=blogger_demo');
  assert.ok(h2.some((u) => u.endsWith('-lc-demolition-pv-blogspot')), `missing blogspot demolition hit: ${h2.join(',')}`);

  const h3 = runTrackWithUrl('/life-calculator/tools/water-rental/', '?utm_source=naver_blog');
  assert.ok(h3.some((u) => u.endsWith('-lc-water-rental-pv-naver_blog')), `missing naver_blog water-rental hit: ${h3.join(',')}`);

  const h3b = runTrackWithUrl('/life-calculator/tools/water-rental/', '?utm_source=naver_search');
  assert.ok(h3b.some((u) => u.endsWith('-lc-water-rental-pv-naver')), `missing naver fallback water-rental hit: ${h3b.join(',')}`);

  const h4 = runTrackWithUrl('/life-calculator/gaseongbicut/', '?utm_source=widget');
  assert.ok(h4.some((u) => u.endsWith('-lc-gaseongbicut-pv-widget')), `missing widget gaseongbicut hit: ${h4.join(',')}`);
});

test('widget.js: 블로그 도메인 자동 감지, 2-Hop 카드 URL 생성, 제휴 직링크 0건', () => {
  assert.equal(widget.detectBlogSource('studyofficer.tistory.com'), 'tistory');
  assert.equal(widget.detectBlogSource('joopark-lab.blogspot.com'), 'blogspot');
  assert.equal(widget.detectBlogSource('blog.naver.com'), 'naver');
  assert.equal(widget.detectBlogSource('example.org'), 'widget');

  const u1 = widget.cardUrl('moving', { hostname: 'studyofficer.tistory.com', campaign: 'post_bottom' });
  assert.equal(u1, 'https://biojuho.github.io/life-calculator/daangn-moving/?utm_source=tistory&utm_medium=blog_card&utm_campaign=post_bottom');

  const u2 = widget.cardUrl('car-lease', { hostname: 'joopark-lab.blogspot.com', campaign: 'side<script>' });
  assert.equal(u2, 'https://biojuho.github.io/life-calculator/tools/car-lease/?utm_source=blogspot&utm_medium=blog_card&utm_campaign=sidescript');

  assert.equal(widget.cardUrl('../evil', {}), null);

  const wSrc = fs.readFileSync(path.join(ROOT, 'widget.js'), 'utf8');
  assert.doesNotMatch(wSrc, /albarich\.com\/pt\/|sens\.kr|dbdbdeep|tenping\.kr|joolife-go\/go\//);
});

test('blog-kit/index.html: noindex, widget.js, 사업자번호, 제휴 직링크 0건', () => {
  const html = fs.readFileSync(path.join(ROOT, 'blog-kit/index.html'), 'utf8');
  assert.match(html, /noindex/);
  assert.match(html, /\.\.\/widget\.js/);
  assert.match(html, /data-lc-card="moving"/);
  assert.match(html, /266-31-02086/);
  assert.doesNotMatch(html, /albarich\.com\/pt\/|sens\.kr|dbdbdeep|tenping\.kr/);
});
