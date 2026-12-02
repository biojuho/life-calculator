import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function stripVisibleChars(html) {
  let s = html
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return [...s].length;
}

function listSubdirsWithIndex(relDir) {
  const base = path.join(ROOT, relDir);
  return fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(base, d.name, 'index.html')))
    .map((d) => d.name)
    .sort();
}

test('AdSense Preflight: 모든 ko/ 페이지 600자 이상 및 무관 autolease 직링크 0건', () => {
  const koDirs = listSubdirsWithIndex('ko');
  assert.ok(koDirs.length >= 42, `expected >= 42 ko calculators, found ${koDirs.length}`);
  for (const slug of koDirs) {
    const html = fs.readFileSync(path.join(ROOT, 'ko', slug, 'index.html'), 'utf8');
    const chars = stripVisibleChars(html);
    assert.ok(chars >= 600, `ko/${slug} thin content: ${chars} < 600`);
    assert.equal(
      html.includes('joolife-go/go/autolease') && !html.includes('rel="sponsored'),
      false,
      `ko/${slug} contains untagged autolease link`,
    );
  }
});

test('AdSense Preflight: 모든 en/ 페이지 600자 이상 유지', () => {
  const enDirs = listSubdirsWithIndex('en');
  assert.ok(enDirs.length >= 12, `expected >= 12 en calculators, found ${enDirs.length}`);
  for (const slug of enDirs) {
    const html = fs.readFileSync(path.join(ROOT, 'en', slug, 'index.html'), 'utf8');
    const chars = stripVisibleChars(html);
    assert.ok(chars >= 600, `en/${slug} thin content: ${chars} < 600`);
  }
});

test('2026 법정 최저임금 정합: ko/hourly-to-monthly-wage 기본값 10320원', () => {
  const html = fs.readFileSync(path.join(ROOT, 'ko/hourly-to-monthly-wage/index.html'), 'utf8');
  assert.match(html, /value="10320"/);
  assert.doesNotMatch(html, /value="10030"/);
});

test('신규 바이럴 도구 2종(전역일·만나이) 존재 및 sitemap·rss 수록', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const rss = fs.readFileSync(path.join(ROOT, 'rss.xml'), 'utf8');
  for (const slug of ['military-discharge-dday', 'korean-legal-age']) {
    const html = fs.readFileSync(path.join(ROOT, 'ko', slug, 'index.html'), 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://biojuho\\.github\\.io/life-calculator/ko/${slug}/">`));
    assert.ok(sitemap.includes(`/life-calculator/ko/${slug}/`), `${slug} missing from sitemap.xml`);
    assert.ok(rss.includes(`/life-calculator/ko/${slug}/`), `${slug} missing from rss.xml`);
  }
});

test('SEO·RSS·고아페이지 해소: rss.xml 유효 및 index.html 연결', () => {
  const rss = fs.readFileSync(path.join(ROOT, 'rss.xml'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(rss, /<rss version="2\.0"/);
  assert.match(rss, /<item>/);
  assert.match(indexHtml, /application\/rss\+xml/);
  assert.match(indexHtml, /max-image-preview:large/);
  assert.match(indexHtml, /href="ko\/"/);
  assert.match(indexHtml, /href="en\/"/);
});

test('기존 가성비컷 허브 무결성 유지: 최상단 대가성 고지 + 쿠팡 7종 링크', () => {
  const gc = fs.readFileSync(path.join(ROOT, 'gaseongbicut/index.html'), 'utf8');
  assert.match(gc, /이 페이지는 쿠팡 파트너스 활동의 일환으로/);
  for (const code of [
    'jaeQMdUdI4',
    'jaeV7ncfOC',
    'jae2XEGw3w',
    'jae55Rfo2m',
    'jae9RlZyxw',
    'jafcWGHDkO',
    'jaff3Elc4a',
  ]) {
    assert.ok(gc.includes(`https://link.coupang.com/a/${code}`), `missing Coupang link ${code}`);
  }
});
