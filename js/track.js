/* joolife track.js v2 — CPA 랜딩 계측 (2026-11-29)
 * 기존 v1(track.js)의 상위 호환: pageview · cta_click · outbound · share · calc_done · stage 를 그대로 보내고,
 * utm_content · 스크롤 50/90% · 체류 15/60/180초 · 전화 클릭 · 폼 제출을 더한다.
 *
 * 싱크 2곳
 *  1) Supabase Edge Function(lc-track) — 기존과 같은 형식 + utm_content. (원본 기록)
 *  2) Abacus 카운터 — joolife.io.kr/go/ 페이지만. 읽을 수 있는 집계(하루·페이지·이벤트·utm_source).
 *     서버 키·대시보드 없이 숫자를 읽기 위한 미러이며, 실패해도 조용히 넘어간다.
 *
 * 개인정보: 사이트 자체 통계는 쿠키를 쓰지 않고 IP·입력값을 보내지 않음. Google 광고 스크립트는 별도 쿠키를 쓸 수 있음. session_id는 탭을 닫으면 사라지는 무작위 값.
 *          Do Not Track / Global Privacy Control 이 켜져 있으면 아무것도 보내지 않는다.
 */
(function () {
  'use strict';
  var w = window, d = document, n = navigator;
  try {
    if (w.__lcTrack) return;                       // v1이 먼저 떠 있으면 두 번 세지 않는다
    var dnt = n.doNotTrack == '1' || w.doNotTrack == '1' || n.msDoNotTrack == '1' || n.globalPrivacyControl === true;
    if (dnt) return;
    var host = location.hostname;
    var isGh = host === 'biojuho.github.io' || host.endsWith('.biojuho.github.io');
    var isJoo = host === 'joolife.io.kr' || host.endsWith('.joolife.io.kr');
    if (!isGh && !isJoo) return; // 로컬·미리보기 제외
  } catch (e) { return; }

  var SUPABASE = 'https://oeoboplyxfnuiireeoiy.supabase.co/functions/v1/lc-track';
  var MIRROR = 'https://abacus.jasoncameron.dev/hit/joolife.io.kr/';
  var ENABLE_MIRROR = (location.hostname === 'joolife.io.kr' || location.hostname.endsWith('.joolife.io.kr') || location.hostname === 'biojuho.github.io' || location.hostname.endsWith('.biojuho.github.io'));
  var SRC_OK = { naver: 1, daangn: 1, daangn_ads: 1, threads: 1, blogspot: 1, tistory: 1, x: 1, google: 1,
                 kakao: 1, toss: 1, youtube: 1, meta: 1, email: 1, direct: 1, widget: 1, blog: 1, share: 1, other: 1 };
  var SCROLLS = [50, 90], DWELLS = [15, 60, 180];
  var MAX = 40, sent = 0;

  function sid() {
    try {
      var k = 'lc_sid', v = sessionStorage.getItem(k);
      if (!v) {
        var a = new Uint8Array(9); (w.crypto || w.msCrypto).getRandomValues(a);
        v = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) { return null; }
  }
  function device() {
    var ua = n.userAgent || '';
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
    if (/Mobi|iPhone|Android/i.test(ua)) return 'mobile';
    return 'desktop';
  }
  function refHost() {
    try {
      if (!d.referrer) return null;
      var h = new URL(d.referrer).hostname;
      return h === location.hostname ? null : h;
    } catch (e) { return null; }
  }
  function qs(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }
  function clean(v, max) {
    if (!v) return null;
    v = String(v).toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return v ? v.slice(0, max || 40) : null;
  }

  // R15-P05 / R16-P02: 가성비컷 허브(/gaseongbicut) 경로에서만 utm 값을 승인 목록으로 좁힌다. 다른 페이지(salary·internet_contract 등)의 기존 캠페인 이름은 그대로 둔다.
  var GC = location.pathname.indexOf('/gaseongbicut') >= 0;
  var MED_OK = { shorts: 1, short: 1, video: 1, copy: 1, share: 1, social: 1, profile: 1, link: 1, cpc: 1, email: 1, qr: 1, referral: 1, other: 1 };
  var CAMP_RE = /^(gaseongbicut_(bio|desc|pin|comment|share|community|ep\d{2,3})|ep\d{2,3}(_(shorts|desc|pin|comment|share)|_v\d{1,2}(_\d{1,2})?)?)$/;
  var CONT_RE = /^(v\d{1,2}|ab_?[ab12]|hook\d{1,2}|rev\d{1,2}|thumb\d{1,2}|[ab])$/;
  function allow(v, ok, fb) { if (!v) return null; return ok[v] ? v : fb; }
  function pattern(v, re, fb) { if (!v) return null; return re.test(v) ? v : fb; }

  var src = clean(qs('utm_source'), 20);
  if (src && src.indexOf('daangn') === 0) src = 'daangn';
  else if (src && src.indexOf('tistory') === 0) src = 'tistory';
  else if (src && (src.indexOf('blogger') === 0 || src.indexOf('blogspot') === 0)) src = 'blogspot';
  else if (src && src.indexOf('naver') === 0) src = 'naver';
  else if (src && src.indexOf('youtube') === 0) src = 'youtube';
  else if (src && src.indexOf('threads') === 0) src = 'threads';
  else if (src && src.indexOf('blog') === 0) src = 'blog';
  else if (src && src.indexOf('widget') === 0) src = 'widget';
  var hasSrc = !!(qs('utm_source') || '').length;
  if (!src || !SRC_OK[src]) src = hasSrc ? 'other' : (refHost() ? 'other' : 'none');
  var base = {
    path: location.pathname,
    ref_host: refHost(),
    utm_source: GC ? src : qs('utm_source'),
    utm_medium: GC ? allow(clean(qs('utm_medium'), 20), MED_OK, 'other') : qs('utm_medium'),
    utm_campaign: GC ? pattern(clean(qs('utm_campaign'), 40), CAMP_RE, 'other') : qs('utm_campaign'),
    utm_content: GC ? pattern(clean(qs('utm_content'), 40), CONT_RE, null) : qs('utm_content'),
    device: device(),
    session_id: sid()
  };

  /* ---------- 싱크 1: Supabase(원본) ---------- */
  function post(body) {
    try {
      if (n.sendBeacon && n.sendBeacon(SUPABASE, new Blob([body], { type: 'text/plain' }))) return;
      if (w.fetch) w.fetch(SUPABASE, { method: 'POST', body: body, keepalive: true, mode: 'cors',
        credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
    } catch (e) {}
  }

  /* ---------- 싱크 2: Abacus 카운터(읽기용 미러) ---------- */
  function ymd() {
    // 방문자 기기 시간대와 무관하게 한국 시간(KST=UTC+9) 기준 날짜로 센다.
    var t = new Date(Date.now() + 9 * 3600 * 1000), p = function (x) { return (x < 10 ? '0' : '') + x; };
    return '' + t.getUTCFullYear() + p(t.getUTCMonth() + 1) + p(t.getUTCDate());
  }
  function pageSlug() {
    var path = location.pathname;
    if (/\/life-calculator\/daangn-moving\/?$/.test(path)) return 'lc-daangn-moving';
    if (/\/life-calculator\/daangn-local\/?$/.test(path)) return 'lc-daangn-local';
    if (/\/life-calculator\/tools\/moving\/?$/.test(path)) return 'lc-moving';
    if (/\/life-calculator\/tools\/internet\/?$/.test(path)) return 'lc-internet';
    if (/\/life-calculator\/tools\/car-lease\/?$/.test(path)) return 'lc-car-lease';
    if (/\/life-calculator\/tools\/taea-insurance\/?$/.test(path)) return 'lc-taea-insurance';
    if (/\/life-calculator\/tools\/debt-relief\/?$/.test(path)) return 'lc-debt-relief';
    if (/\/life-calculator\/tools\/demolition\/?$/.test(path)) return 'lc-demolition';
    if (/\/life-calculator\/tools\/water-rental\/?$/.test(path)) return 'lc-water-rental';
    if (/\/life-calculator\/gaseongbicut\/?$/.test(path)) return 'lc-gaseongbicut';
    // 2026-12-11: 명시 매핑이 없던 계산기(ko 49장·tools 19장)도 카운터 슬러그가 생기게 일반 규칙을 둔다.
    //   tools/<slug>/ → lc-<slug>   ·   ko/<slug>/ → ko-<slug>   ·   en/<slug>/ → en-<slug>
    //   cpa_report 는 work/cpa-tracking/landings.json 의 slug 로 읽으므로, 새 페이지를 계측에 넣을 때는 그 목록에도 넣는다.
    var mT = /^\/life-calculator\/tools\/([a-z0-9-]+)\/?$/.exec(path);
    if (mT) return 'lc-' + mT[1];
    var mK = /^\/life-calculator\/(ko|en)\/([a-z0-9-]+)\/?$/.exec(path);
    if (mK) return mK[1] + '-' + mK[2];
    var m = /^\/go\/([a-z0-9-]+)\//.exec(path);
    if (m) return m[1];
    return /^\/go\/?$/.test(path) ? 'go-index' : null;   // /go/ 목록은 따로
  }
  function hit(key) {
    if (!ENABLE_MIRROR || !key) return;
    var url = MIRROR + key;
    try {
      if (w.fetch) { w.fetch(url, { mode: 'no-cors', keepalive: true, credentials: 'omit' }).catch(function () {}); return; }
      var im = new Image(1, 1); im.src = url;
    } catch (e) {}
  }
  var EVKEY = { pageview: 'pv', calc_done: 'cd', scroll: 'c', dwell: 'dw', cta_view: 'ctav', cta_click: 'cta', phone_click: 'tel', form_submit: 'sub' };
  function counter(ev, target) {
    var slug = pageSlug(), k0 = EVKEY[ev];
    if (!slug || !k0) return;
    var day = ymd(), ev2 = k0;
    if (ev === 'scroll' || ev === 'dwell') ev2 = k0 + String(target || '');   // c50 · c90 · dw15 · dw60 · dw180
    // pv·cta 는 utm_source 별로, 나머지는 페이지 단위로만 센다(리포트 조회량 억제)
    var withSrc = (ev === 'pageview' || ev === 'cta_click');
    var k = day + '-' + slug + '-' + ev2 + (withSrc ? '-' + src : '');
    if (ev === 'pageview') hit(day + '-' + slug + '-pvtot');   // 소스 무관 합계(리포트 1단계)
    if (ev === 'cta_click') hit(day + '-' + slug + '-ctatot');
    if (ev === 'calc_done') hit(day + '-' + slug + '-cdtot');
    hit(k);
    if (ev === 'cta_click') {
      var c = clean(base.utm_content, 24);
      if (c) hit(k + '-' + c);                                 // 소재(utm_content)별
    }
  }

  function send(event, target) {
    try {
      if (sent++ > MAX) return;
      var p = {}, k;
      for (k in base) p[k] = base[k];
      p.event = event;
      if (target) p.target = String(target).slice(0, 200);
      post(JSON.stringify(p));
      counter(event, target);
    } catch (e) {}
  }
  w.__lcTrack = send;                       // 페이지 스크립트에서 직접 부를 수 있음(v1과 동일)

  /* ---------- 체류·스크롤 ---------- */
  function docHeight() {
    var de = d.documentElement, b = d.body || {};
    return Math.max(de ? de.scrollHeight : 0, b.scrollHeight || 0, de ? de.offsetHeight : 0);
  }
  function runScroll() {
    try {
      var h = docHeight(), vh = w.innerHeight || (d.documentElement && d.documentElement.clientHeight) || 0;
      if (!h || h <= vh + 80) return;                        // 한 화면짜리 페이지는 스크롤 이벤트 없음
      var pct = ((w.pageYOffset || w.scrollY || 0) + vh) / h * 100;
      for (var i = 0; i < SCROLLS.length; i++) {
        var t = SCROLLS[i];
        if (pct >= t && !runScroll['s' + t]) {
          runScroll['s' + t] = 1;
          send('scroll', String(t));
        }
      }
    } catch (e) {}
  }
  if (d.addEventListener) d.addEventListener('scroll', runScroll, { passive: true });
  w.addEventListener && w.addEventListener('scroll', runScroll, { passive: true });

  var dwellSent = {};
  function dwellTick(sec) {
    if (dwellSent[sec]) return;
    if (d.visibilityState === 'hidden') return;
    dwellSent[sec] = 1;
    send('dwell', String(sec));
  }
  for (var i = 0; i < DWELLS.length; i++) {
    (function (sec) { try { setTimeout(function () { dwellTick(sec); }, sec * 1000); } catch (e) {} })(DWELLS[i]);
  }

  /* ---------- 계산 결과(기존 동작 유지) ---------- */
  var RESULT_SEL = '#out,[data-lc-result]';
  var lastCalc = 0, lastUser = 0;
  function markUser(e) { if (e && e.isTrusted !== false) lastUser = Date.now(); }
  ['submit', 'input', 'change', 'click'].forEach(function (t) { d.addEventListener(t, markUser, true); });
  function shown(el) {
    for (var x = el; x && x.nodeType === 1; x = x.parentElement) { if (x.hidden) return false; }
    return !!(el.textContent && el.textContent.trim());
  }
  function resultOf(node) {
    var el = node && (node.nodeType === 1 ? node : node.parentElement);
    return el && el.closest ? el.closest(RESULT_SEL) : null;
  }
  function onResult(el) {
    var t = Date.now();
    if (!el || !shown(el) || t - lastUser > 5000 || t - lastCalc < 2000) return;
    lastCalc = t;
    send('calc_done', el.getAttribute('data-lc-result') || el.id || null);
  }
  try {
    if (w.MutationObserver && d.body) {
      new MutationObserver(function (list) {
        var seen = [];
        for (var i = 0; i < list.length; i++) {
          var r = resultOf(list[i].target);
          if (r && seen.indexOf(r) < 0) { seen.push(r); onResult(r); }
        }
      }).observe(d.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
    }
  } catch (e) {}

  /* ---------- 클릭: CTA / 밖으로 / 전화 / 공유 ---------- */
  var ID_RE = /^[A-Za-z0-9_.:-]{1,60}$/;
  function ctaTarget(el, u) {
    var holder = el.closest ? el.closest('[data-campaign]') : null;
    var cid = holder ? String(holder.getAttribute('data-campaign') || '').trim() : '';
    var b = u.hostname + u.pathname;
    if (cid && ID_RE.test(cid)) return cid + '@' + b;
    var keep = [];
    ['i', 'sid', 'cid', 'c'].forEach(function (k) {
      var v = u.searchParams.get(k); if (v && ID_RE.test(v)) keep.push(k + '=' + v);
    });
    return keep.length ? b + '?' + keep.join('&') : b;
  }
  w.__lcCtaTarget = ctaTarget;

  d.addEventListener('click', function (e) {
    try {
      var t = e.target;
      var tel = t && t.closest ? t.closest('a[href^="tel:"]') : null;
      if (tel) { send('phone_click', String(tel.getAttribute('href')).slice(0, 40)); return; }

      var el = t && t.closest ? t.closest('a,button,[data-share],[data-cta]') : null;
      if (!el) return;
      if (el.matches('[data-share],.share,[class*="share"] button,button[class*="share"],[aria-label*="공유"]')) {
        send('share', el.getAttribute('data-share') || (el.textContent || '').trim().slice(0, 40)); return;
      }
      var href = el.getAttribute('href') || el.getAttribute('data-cta');
      if (!href && !el.hasAttribute('data-cta')) return;
      var u; try { u = new URL(href || '', location.href); } catch (x) { return; }
      var rel = (el.getAttribute('rel') || '').toLowerCase();
      if (/sponsored/.test(rel) || el.hasAttribute('data-cta')) send('cta_click', ctaTarget(el, u));
      else if (/^https?:$/.test(u.protocol) && u.hostname !== location.hostname) send('outbound', u.hostname);
    } catch (x) {}
  }, true);

  /* 폼 제출: 우리 페이지가 직접 받는 폼이 있을 때만(현재 랜딩은 무수집이라 0건) */
  d.addEventListener('submit', function (e) {
    try {
      var f = e.target;
      send('form_submit', (f && (f.id || f.getAttribute && f.getAttribute('name'))) || 'form');
    } catch (x) {}
  }, true);

  /* 공유 시트 */
  try {
    if (n.share) { var orig = n.share.bind(n); n.share = function (data) { send('share', 'native'); return orig(data); }; }
  } catch (e) {}

  /* CTA 가시성(cta_view) — 세션당 1회 계측 */
  try {
    if (w.IntersectionObserver && d.querySelectorAll) {
      var ctaSeen = 0;
      var obs = new w.IntersectionObserver(function (entries) {
        if (ctaSeen) return;
        for (var j = 0; j < entries.length; j++) {
          if (entries[j].isIntersecting) {
            ctaSeen = 1;
            send('cta_view', ctaTarget(entries[j].target, new URL(entries[j].target.getAttribute('href') || location.href, location.href)));
            obs.disconnect();
            break;
          }
        }
      }, { threshold: 0.25 });
      d.querySelectorAll('.cta-go,[data-cta],[data-cpa-bridge]').forEach(function (el) { obs.observe(el); });
    }
  } catch (e) {}

  send('pageview');
})();
