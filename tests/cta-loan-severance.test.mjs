import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('대출·퇴직금 계산기에 공공 무료 안내 CTA가 있다(제휴 아님)', () => {
  for (const p of ['tools/loan/index.html', 'tools/severance/index.html']) {
    const h = read(p);
    assert.match(h, /id="ctaBridge"/, `${p}: CTA 블록 없음`);
    assert.match(h, /공공기관 \(광고·제휴 아님\)/, `${p}: 공공 안내 라벨 없음`);
    assert.doesNotMatch(h, /rel="[^"]*sponsored/, `${p}: 제휴(sponsored) 링크가 들어가면 안 됨`);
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
