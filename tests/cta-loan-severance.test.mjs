import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('대출·퇴직금 계산기에 공공 무료 안내 CTA가 있다(제휴 아님)', () => {
  // 2026-12-19: 페이지 전체가 아니라 공공 안내 블록(#ctaBridge)만 검사한다 —
  // 퇴직금 페이지에는 별도의 결과 직하 제휴 CTA(#resultCta)가 추가되었다.
  const bridgeBlock = (h) => {
    const idx = h.indexOf('id="ctaBridge"');
    if (idx < 0) return '';
    const start = h.lastIndexOf('<section', idx);
    const end = h.indexOf('</section>', idx);
    return start >= 0 && end > idx ? h.slice(start, end) : '';
  };
  for (const p of ['tools/loan/index.html', 'tools/severance/index.html']) {
    const h = read(p);
    const block = bridgeBlock(h);
    assert.ok(block, `${p}: CTA 블록 없음`);
    assert.match(block, /공공기관 \(광고·제휴 아님\)/, `${p}: 공공 안내 라벨 없음`);
    assert.doesNotMatch(block, /rel="[^"]*sponsored/, `${p}: 공공 안내 CTA에 제휴 링크가 들어가면 안 됨`);
  }
});

test('대출 CTA는 공공 채무조정 안내로, 퇴직금 CTA는 고용노동부로 연결된다', () => {
  const loan = read('tools/loan/index.html');
  assert.match(loan, /href="\/joolife-go\/go\/rehab-region\//);
  assert.match(loan, /1600-5500/);
  assert.match(loan, /대출 비교·중개도 하지 않습니다/);

  const sev = read('tools/severance/index.html');
  assert.match(sev, /href="https:\/\/labor\.moel\.go\.kr\/"/);
  assert.match(sev, /1350/);
  assert.match(sev, /지급 여부를 판단하지 않습니다/);
});

test('대출·퇴직금 CTA는 계측용 data-cta 슬롯을 갖는다', () => {
  assert.match(read('tools/loan/index.html'), /data-cta="internal_lc_loan_public"/);
  assert.match(read('tools/severance/index.html'), /data-cta="internal_lc_severance_labor"/);
});
