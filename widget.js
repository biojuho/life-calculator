/* 생활계산서 계산기 · 2-Hop 블로그 카드 위젯 로더
 * 1) 계산기 iframe 삽입: <div data-lc-tool="rental" data-lc-partner="업체코드"></div>
 * 2) 블로그 2-Hop 카드: <div data-lc-card="moving" data-lc-campaign="tistory_post"></div>
 *    <script src="https://biojuho.github.io/life-calculator/widget.js" async></script>
 * 허용된 계산기·카드만 연결하며 직접 제휴(CPA) 링크는 포함하지 않습니다.
 */
(function () {
  'use strict';
  var ROOT_BASE = 'https://biojuho.github.io/life-calculator/';
  var BASE = ROOT_BASE + 'tools/';
  var TOOLS = ['salary', 'loan', 'severance', 'vat', 'electricity', 'area', 'moving', 'dday', 'internet', 'internet-contract', 'rental', 'water-rental', 'counter', 'car-lease', 'tutoring', 'demolition', 'tire-rental', 'taea-insurance', 'debt-relief'];
  var CARDS = {
    moving: {
      path: 'daangn-moving/',
      badge: '포장이사 체크',
      title: '포장이사 추가금 5가지 체크 & 5줄 질문지 복사',
      desc: '사다리차·가전 분해·특약 5줄을 복사해 견적 전 확인하세요.',
      cta: '질문지·계산기 열기 →',
    },
    'car-lease': {
      path: 'tools/car-lease/',
      badge: '장기렌트·할부',
      title: '장기렌트 vs 할부 36개월 총비용 비교 계산기',
      desc: '취등록세·자동차세·보험료·선납금 조건까지 총지출 차이를 바로 계산하세요.',
      cta: '총비용 비교하기 →',
    },
    demolition: {
      path: 'tools/demolition/',
      badge: '상가 철거',
      title: '상가 원상복구 철거 비용·±20% 범위 가늠 계산기',
      desc: '평당 단가 외 폐기물·작업 시간 변수까지 ±20% 범위를 확인하세요.',
      cta: '철거 비용 가늠하기 →',
    },
    internet: {
      path: 'tools/internet/',
      badge: '인터넷 약정',
      title: '인터넷 3년 총비용·약정 만료 비교 계산기',
      desc: '36개월 총납입금과 약정 만료 전후 손익을 숫자로 비교해 보세요.',
      cta: '총비용 계산하기 →',
    },
    'water-rental': {
      path: 'tools/water-rental/',
      badge: '정수기 렌탈',
      title: '정수기 렌탈 vs 구매 총비용 비교 계산기',
      desc: '약정 기간 총납입액과 해지 위약금 조건을 한 번에 계산하세요.',
      cta: '렌탈 총액 비교하기 →',
    },
    salary: {
      path: 'tools/salary/',
      badge: '2026 연봉',
      title: '2026 연봉 실수령액·4대보험 계산기',
      desc: '2026년 최신 요율 기준 세전·세후 월 실수령액을 즉시 확인하세요.',
      cta: '실수령액 계산하기 →',
    },
    gaseongbicut: {
      path: 'gaseongbicut/',
      badge: '가성비컷 허브',
      title: '가성비컷 구매 전 3단계 체크표 허브',
      desc: '영상 회차별 3단계 점검 기준과 핵심 체크리스트를 바로 확인하세요.',
      cta: '체크표 허브 열기 →',
    },
  };

  function cleanToken(val, maxLen, fallback) {
    var s = String(val || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen || 40);
    return s || fallback;
  }

  function detectBlogSource(hostname) {
    var h = String(hostname || '').toLowerCase();
    if (h.indexOf('tistory.com') >= 0) return 'tistory';
    if (h.indexOf('blogspot.com') >= 0 || h.indexOf('blogger.com') >= 0) return 'blogspot';
    if (h.indexOf('blog.naver.com') >= 0 || h.indexOf('naver.com') >= 0) return 'naver';
    return 'widget';
  }

  function src(tool, partner) {
    if (TOOLS.indexOf(tool) < 0) return null;
    var p = cleanToken(partner, 40, 'unknown');
    return BASE + tool + '/?embed=1&utm_source=widget&utm_medium=embed&utm_campaign=' + p;
  }

  function cardUrl(key, opts) {
    var meta = Object.prototype.hasOwnProperty.call(CARDS, key) ? CARDS[key] : null;
    if (!meta) return null;
    var o = opts || {};
    var host = o.hostname || (typeof location !== 'undefined' ? location.hostname : '');
    var sourceName = cleanToken(String(o.source || detectBlogSource(host)).toLowerCase(), 24, 'widget');
    var campaign = cleanToken(o.campaign, 40, 'blog_2hop');
    return ROOT_BASE + meta.path + '?utm_source=' + sourceName + '&utm_medium=blog_card&utm_campaign=' + campaign;
  }

  function mountTool(el) {
    if (el.getAttribute('data-lc-mounted')) return;
    var u = src(el.getAttribute('data-lc-tool'), el.getAttribute('data-lc-partner'));
    if (!u) return;
    var f = document.createElement('iframe');
    f.src = u;
    f.title = '생활계산서 계산기';
    f.loading = 'lazy';
    f.style.cssText = 'width:100%;border:0;min-height:420px;display:block';
    el.appendChild(f);
    el.setAttribute('data-lc-mounted', '1');
    window.addEventListener('message', function (e) {
      if (e.source !== f.contentWindow) return;
      if (e.origin !== 'https://biojuho.github.io') return;
      var d = e.data;
      if (d && d.type === 'lc-embed-height' && typeof d.height === 'number' && d.height > 100 && d.height < 6000) f.style.height = d.height + 'px';
    });
  }

  function mountCard(el) {
    if (el.getAttribute('data-lc-card-mounted')) return;
    var key = el.getAttribute('data-lc-card');
    var meta = Object.prototype.hasOwnProperty.call(CARDS, key) ? CARDS[key] : null;
    var href = cardUrl(key, {
      source: el.getAttribute('data-lc-source'),
      campaign: el.getAttribute('data-lc-campaign'),
    });
    if (!meta || !href) return;

    var box = document.createElement('aside');
    box.style.cssText = 'margin:22px 0;padding:18px 20px;border:1px solid #d1d6db;border-radius:16px;background:#f8fafc;color:#191f28;font-family:Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;line-height:1.55;box-sizing:border-box';

    var badge = document.createElement('span');
    badge.textContent = meta.badge;
    badge.style.cssText = 'display:inline-block;padding:3px 9px;border-radius:999px;background:#e8f3ff;color:#1b64da;font-size:12px;font-weight:700;margin-bottom:8px';

    var title = document.createElement('p');
    title.textContent = meta.title;
    title.style.cssText = 'margin:0 0 6px;font-size:17px;font-weight:700;color:#191f28';

    var desc = document.createElement('p');
    desc.textContent = meta.desc;
    desc.style.cssText = 'margin:0 0 14px;font-size:14px;color:#4e5968';

    var btn = document.createElement('a');
    btn.href = href;
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
    btn.textContent = meta.cta;
    btn.style.cssText = 'display:inline-block;padding:10px 16px;border-radius:10px;background:#3182f6;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none';

    var note = document.createElement('p');
    note.textContent = '생활계산서 계산 도구 · 제휴 상담은 선택 시 안내 페이지에서 고지';
    note.style.cssText = 'margin:10px 0 0;font-size:12px;color:#6b7684';

    box.appendChild(badge);
    box.appendChild(title);
    box.appendChild(desc);
    box.appendChild(btn);
    box.appendChild(note);
    el.appendChild(box);
    el.setAttribute('data-lc-card-mounted', '1');
  }

  function run() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-lc-tool]'), mountTool);
    Array.prototype.forEach.call(document.querySelectorAll('[data-lc-card]'), mountCard);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { src: src, TOOLS: TOOLS, CARDS: CARDS, cardUrl: cardUrl, detectBlogSource: detectBlogSource };
    return;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
