/* 결과 직하 '이어서 볼 계산' 블록 — 첫 계산이 끝난 뒤에만 나타난다.
   목적: 수익화 경로가 없는 계산기(연봉·대출·퇴직금)에서 결과를 본 사람을
   다음 판단 계산으로 넘겨 세션을 이어 붙인다. 서버 전송·개인정보 저장 없음. */
(function () {
  'use strict';
  var box = document.getElementById('nextCompare');
  var out = document.getElementById('out');
  if (!box || !out) return;

  var shown = false;

  function reveal() {
    if (shown || out.hidden) return;
    shown = true;
    box.hidden = false;
    box.setAttribute('data-revealed', '1');
    try {
      window.dispatchEvent(new CustomEvent('lc:next_compare_view', {
        detail: { id: box.getAttribute('data-page') || '', rows: box.querySelectorAll('tbody tr').length }
      }));
    } catch (e) { /* CustomEvent 미지원 환경은 무시 */ }
  }

  if (!out.hidden) {
    reveal();
    return;
  }
  if (typeof window.MutationObserver === 'function') {
    var mo = new window.MutationObserver(reveal);
    mo.observe(out, { attributes: true, attributeFilter: ['hidden'] });
  }
  // 결과가 폼 제출로 다시 그려질 때도 한 번만 노출한다.
  var form = document.getElementById('f');
  if (form) form.addEventListener('submit', function () { window.setTimeout(reveal, 0); });
})();
