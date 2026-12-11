import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SITE = 'https://biojuho.github.io/life-calculator';

// 2026-12-11 전환 동선 대상 — '다음 행동' 블록(#nextStep) 또는 공공 안내 CTA(#ctaBridge)가 있는 계산기.
const BLOCK_PAGES = [
  'tools/salary', 'tools/area', 'tools/electricity', 'tools/vat', 'tools/rental',
  'tools/internet', 'tools/internet-contract', 'tools/loan', 'tools/severance',
  'ko/bmi-healthy-weight', 'ko/korean-legal-age', 'ko/military-discharge-dday',
  'ko/real-estate-brokerage-fee', 'ko/internet-tv-net-benefit', 'ko/subscription-audit-annual',
  'ko/salary-after-tax-2026', 'ko/year-end-tax-credit', 'ko/mobile-mvno-savings',
  'ko/jeonse-deposit-safety', 'ko/deposit-vs-monthly-rent', 'ko/unemployment-benefit-est',
  'ko/aircon-electric-bill', 'ko/used-car-tax-total', 'ko/property-holding-tax',
  'ko/capital-gains-tax-est', 'ko/business-days-2026', 'ko/deposit-interest',
];

const TARGETS = [
  'tools/salary', 'tools/area', 'tools/electricity', 'tools/vat', 'tools/rental',
  'tools/internet', 'tools/internet-contract', 'tools/loan', 'tools/severance',
  'tools/moving', 'tools/car-lease', 'tools/demolition', 'tools/debt-relief',
  'tools/taea-insurance', 'tools/water-rental',
  'ko/bmi-healthy-weight', 'ko/korean-legal-age', 'ko/military-discharge-dday',
  'ko/real-estate-brokerage-fee', 'ko/internet-tv-net-benefit', 'ko/subscription-audit-annual',
  'ko/salary-after-tax-2026', 'ko/year-end-tax-credit', 'ko/mobile-mvno-savings',
  'ko/jeonse-deposit-safety', 'ko/deposit-vs-monthly-rent', 'ko/unemployment-benefit-est',
  'ko/aircon-electric-bill', 'ko/used-car-tax-total', 'ko/property-holding-tax',
  'ko/capital-gains-tax-est', 'ko/business-days-2026', 'ko/deposit-interest',
];

// 공공·무료 안내로만 쓰는 도메인(2026-12-11 HTTP 200 실측). 제휴 도메인은 여기 넣지 않는다.
const OFFICIAL = [
  'www.hometax.go.kr', 'www.nts.go.kr', 'www.nhis.or.kr', 'cyber.kepco.co.kr',
  'www.gov.kr', 'www.mma.go.kr', 'www.reb.or.kr', 'www.realtyprice.kr',
  'www.wetax.go.kr', 'www.consumer.go.kr', 'labor.moel.go.kr', 'www.law.go.kr', 'www.kdic.or.kr',
];
const AFFILIATE = ['albarich.com/pt/', 'sens.kr', 'iryan.kr', 'appu.kr'];

const blockOf = (html, id) => {
  const start = html.indexOf(`id="${id}"`);
  if (start < 0) return '';
  const open = html.lastIndexOf('<section', start);
  const end = html.indexOf('</section>', start);
  return open >= 0 && end > start ? html.slice(open, end) : '';
};

const resolveLink = (fromPage, href) => {
  href = href.split(/[?#]/)[0];
  if (href.startsWith('/life-calculator/')) return href.slice('/life-calculator/'.length).replace(/^\//, '');
  if (href.startsWith('../../')) return href.slice(6);
  if (href.startsWith('../')) {
    const group = fromPage.split('/')[0];
    return `${group}/${href.slice(3)}`;
  }
  return null;
};

test('전환 대상 계산기 27장 모두 다음 행동 블록이 있다', () => {
  for (const p of BLOCK_PAGES) {
    const h = read(`${p}/index.html`);
    assert.ok(
      h.includes('id="nextStep"') || h.includes('id="ctaBridge"'),
      `${p}: #nextStep 또는 #ctaBridge 없음`,
    );
  }
});

test('다음 행동 블록의 내부 링크는 2개 이상이고 실제 페이지가 있다', () => {
  for (const p of BLOCK_PAGES) {
    const h = read(`${p}/index.html`);
    const block = blockOf(h, 'nextStep');
    if (!block) continue;
    const links = [...block.matchAll(/href="([^"]+)"/g)]
      .map((m) => resolveLink(p, m[1]))
      .filter(Boolean);
    const uniq = [...new Set(links)];
    assert.ok(uniq.length >= 2, `${p}: 다음 행동 내부 링크 ${uniq.length}개`);
    for (const l of uniq) {
      assert.ok(fs.existsSync(path.join(ROOT, l, 'index.html')), `${p} → ${l} 없음`);
    }
  }
});

test('공공 안내 링크는 실측 도메인만 쓰고 제휴 표기가 없다', () => {
  let officialCount = 0;
  for (const p of BLOCK_PAGES) {
    const h = read(`${p}/index.html`);
    const block = blockOf(h, 'nextStep');
    if (!block) continue;
    for (const m of block.matchAll(/<a[^>]+href="(https:\/\/[^"]+)"[^>]*>/g)) {
      const tag = m[0];
      const host = m[1].replace(/^https:\/\//, '').split('/')[0];
      if (m[1].includes('sens.kr') || m[1].includes('albarich.com')) continue; // 제휴 링크는 아래 테스트에서 검사
      assert.ok(OFFICIAL.includes(host), `${p}: 공공 목록에 없는 외부 링크 ${host}`);
      assert.match(tag, /rel="noopener noreferrer"/, `${p}: 외부 링크 rel 없음`);
      assert.doesNotMatch(tag, /sponsored/, `${p}: 공공 링크에 sponsored`);
      officialCount++;
    }
  }
  assert.ok(officialCount >= 18, `공공 안내 링크 ${officialCount}개 (기대 18개 이상)`);
});

test('제휴 CTA가 있는 페이지는 가드·고지·sponsored·계측을 모두 갖춘다', () => {
  const pages = [];
  for (const dir of ['tools', 'ko', 'en']) {
    for (const d of fs.readdirSync(path.join(ROOT, dir))) {
      const f = path.join(ROOT, dir, d, 'index.html');
      if (fs.existsSync(f)) pages.push([`${dir}/${d}`, fs.readFileSync(f, 'utf8')]);
    }
  }
  for (const [p, h] of pages) {
    if (!AFFILIATE.some((a) => h.includes(a))) continue;
    assert.match(h, /js\/cpa-source-guard\.js/, `${p}: cpa-source-guard 없음`);
    assert.match(h, /제휴 수수료/, `${p}: 제휴 수수료 고지 없음`);
    assert.match(h, /js\/track\.js/, `${p}: track.js 없음`);
    if (new RegExp(`<a[^>]+href="https://[^"]*(${AFFILIATE.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`).test(h)) {
      assert.match(h, /rel="sponsored/, `${p}: sponsored 표기 없음`);
    }
    assert.match(h, /data-campaign="/, `${p}: data-campaign 없음`);
  }
});

test('약정 만료일 계산기는 제휴 URL 없이 승인된 인터넷 비교 페이지로만 잇는다', () => {
  const h = read('tools/internet-contract/index.html');
  assert.match(h, /id="nextStep"/);
  assert.doesNotMatch(h, /sens\.kr|albarich\.com\/pt/, '제휴 URL은 승인된 인터넷 페이지에만');
  assert.match(h, /data-campaign="internal_internet_contract"/);
  assert.match(h, /data-cta="internal_internet_contract"/);
  assert.match(h, /제휴 수수료를 받습니다/);
  assert.match(h, /이 페이지 자체에는 제휴 링크가 없습니다/);
  assert.match(h, /공공 안내 대안/);
});

test('계산기 페이지마다 data-cta 클릭이 track.js로 계측된다', () => {
  for (const p of TARGETS) {
    const h = read(`${p}/index.html`);
    assert.match(h, /data-cta="|rel="sponsored/, `${p}: data-cta·sponsored 둘 다 없음`);
    assert.match(h, /js\/track\.js/, `${p}: track.js 없음`);
  }
});

test('track.js는 ko·tools·en 계산기 페이지의 카운터 슬러그를 일반 규칙으로 만든다', () => {
  const js = read('js/track.js');
  assert.match(js, /life-calculator\\\/tools\\\/\(\[a-z0-9-\]\+\)/, 'tools 일반 규칙 없음');
  assert.match(js, /life-calculator\\\/\(ko\|en\)\\\/\(\[a-z0-9-\]\+\)/, 'ko·en 일반 규칙 없음');
  assert.match(js, /return 'lc-' \+ mT\[1\]/, 'lc- 접두 규칙 없음');
  assert.match(js, /return mK\[1\] \+ '-' \+ mK\[2\]/, 'ko-/en- 접두 규칙 없음');
});

test('군 전역일 계산기에 FAQPage 구조화 데이터가 있고 본문 질문과 맞는다', () => {
  const h = read('ko/military-discharge-dday/index.html');
  const m = h.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  assert.ok(m, 'JSON-LD 없음');
  const data = JSON.parse(m[1]);
  const nodes = data['@graph'] || [data];
  const faq = nodes.find((n) => n['@type'] === 'FAQPage');
  assert.ok(faq, 'FAQPage 없음');
  assert.ok(faq.mainEntity.length >= 2, '질문 2개 미만');
  for (const q of faq.mainEntity) {
    assert.equal(q['@type'], 'Question');
    assert.ok(q.name.length > 5);
    assert.ok(q.acceptedAnswer.text.length > 10);
    assert.ok(h.includes(q.name), `본문에 없는 질문: ${q.name}`);
  }
});

test('tools 계산기 6장에 BreadcrumbList 구조화 데이터가 있다', () => {
  const pages = {
    'tools/car-lease': '장기렌트 vs 할부 총비용',
    'tools/demolition': '철거 비용 가늠',
    'tools/internet-contract': '인터넷 약정 만료일',
    'tools/rental': '렌탈 vs 구매 총비용',
    'tools/tire-rental': '윈터타이어 렌탈',
    'tools/tutoring': '학원·과외 월 비용',
  };
  for (const [p, name] of Object.entries(pages)) {
    const h = read(`${p}/index.html`);
    const blocks = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    const bc = blocks.find((b) => b['@type'] === 'BreadcrumbList');
    assert.ok(bc, `${p}: BreadcrumbList 없음`);
    assert.equal(bc.itemListElement[1].name, name, `${p}: 2번째 항목 이름`);
    assert.equal(bc.itemListElement[1].item, `${SITE}/${p}/`, `${p}: canonical 불일치`);
  }
});
