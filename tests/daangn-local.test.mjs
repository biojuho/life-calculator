import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('daangn-local hub page exists and enforces compliance & UTM passthrough', () => {
  const htmlPath = path.join(ROOT, 'daangn-local/index.html');
  assert.equal(fs.existsSync(htmlPath), true, 'daangn-local/index.html must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /track\.js/);
  assert.match(html, /\.\.\/tools\/moving\//);
  assert.match(html, /\.\.\/tools\/internet-contract\//);
  assert.match(html, /\.\.\/tools\/water-rental\//);
  assert.match(html, /utm_source/);
  // Must not include prohibited tire/personal-rehab direct ad copy
  assert.doesNotMatch(html, /넥센타이어|개인회생|100%\s*무조건/);
});

test('cpa-prequal.js supports daangn utm_source trust badge & buildTrackedUrl', () => {
  const jsPath = path.join(ROOT, 'js/cpa-prequal.js');
  const js = fs.readFileSync(jsPath, 'utf8');
  assert.match(js, /isDaangn/);
  assert.match(js, /당근 이웃 맞춤 비교/);
  assert.match(js, /buildTrackedUrl/);
  assert.match(js, /rel="sponsored nofollow noopener noreferrer"/);
});
