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
  var SRC_OK = { naver: 1, naver_blog: 1, naver_clip: 1, naver_cafe: 1, daangn: 1, daangn_ads: 1, threads: 1, blogspot: 1, tistory: 1, x: 1, google: 1,
                 kakao: 1, toss: 1, youtube: 1, instagram: 1, meta: 1, email: 1, direct: 1, widget: 1, blog: 1, share: 1, other: 1 };
  var FIRST_TOUCH_KEY = 'lc_first_utm';
  var LEGACY_FIRST_TOUCH_KEY = 'lc_first_touch_v1';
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
  var MED_OK = { shorts: 1, short: 1, video: 1, reels: 1, reel: 1, ig_reel: 1, reels_dm: 1, clip: 1, blog: 1, dm: 1, copy: 1, share: 1, social: 1, profile: 1, link: 1, cpc: 1, email: 1, qr: 1, referral: 1, other: 1 };
  var CAMP_RE = /^(gaseongbicut_(bio|desc|pin|comment|share|community|ep\d{2,3})|ep\d{2,3}(_(shorts|reels|dm|desc|pin|comment|share)|_v\d{1,2}(_\d{1,2})?)?|(floor10k|seo_geo|reels|clip)_[a-z0-9_-]{1,30})$/;
  var CONT_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;
  function allow(v, ok, fb) { if (!v) return null; return ok[v] ? v : fb; }
  function pattern(v, re, fb) { if (!v) return null; return re.test(v) ? v : fb; }

  function inferSourceFromHost(h) {
    if (!h) return null;
    h = String(h).toLowerCase();
    if (h === 'instagram.com' || h.endsWith('.instagram.com')) return 'instagram';
    if (h === 'naver.com' || h.endsWith('.naver.com')) return 'naver';
    if (h === 'youtube.com' || h.endsWith('.youtube.com') || h === 'youtu.be') return 'youtube';
    if (h === 'threads.net' || h === 'threads.com' || h.endsWith('.threads.net') || h.endsWith('.threads.com')) return 'threads';
    if (h === 'x.com' || h === 'twitter.com' || h === 't.co') return 'x';
    if (h === 'google.com' || h === 'google.co.kr' || h.indexOf('.google.') !== -1) return 'google';
    if (h.endsWith('.blogspot.com')) return 'blogspot';
    if (h.endsWith('.tistory.com')) return 'tistory';
    return null;
  }

  function normalizeSource(rawUtm, rHost) {
    var s = clean(rawUtm, 20);
    if (s && s.indexOf('daangn') === 0) s = 'daangn';
    else if (s && s.indexOf('tistory') === 0) s = 'tistory';
    else if (s && (s.indexOf('blogger') === 0 || s.indexOf('blogspot') === 0)) s = 'blogspot';
    else if (s && (s === 'naver_blog' || s === 'naver_clip' || s === 'naver_cafe')) s = s;
    else if (s && s.indexOf('naver') === 0) s = 'naver';
    else if (s && s.indexOf('youtube') === 0) s = 'youtube';
    else if (s && (s === 'ig' || s.indexOf('ig_') === 0 || s.indexOf('ig-') === 0 || s.indexOf('insta') === 0)) s = 'instagram';
    else if (s && s.indexOf('threads') === 0) s = 'threads';
    else if (s && s.indexOf('blog') === 0) s = 'blog';
    else if (s && s.indexOf('widget') === 0) s = 'widget';
    if (s && SRC_OK[s]) return s;
    var byHost = inferSourceFromHost(rHost);
    if (byHost) return byHost;
    if (rawUtm && String(rawUtm).length) return 'other';
    return rHost ? 'other' : 'none';
  }

  var rawUtmSrc = qs('utm_source');
  var rawUtmMed = qs('utm_medium');
  var rHost = refHost();
  var isInternalHop = clean(rawUtmSrc, 20) === 'lc' || clean(rawUtmMed, 20) === 'internal';
  var savedFirst = null;
  try {
    var ftRaw = sessionStorage.getItem(FIRST_TOUCH_KEY) || sessionStorage.getItem(LEGACY_FIRST_TOUCH_KEY);
    if (ftRaw) savedFirst = JSON.parse(ftRaw);
  } catch (e) {}

  var curSrc = isInternalHop ? null : normalizeSource(rawUtmSrc, rHost);
  if (!savedFirst && curSrc && curSrc !== 'none') {
    savedFirst = {
      src: curSrc,
      utm_source: rawUtmSrc || curSrc,
      utm_medium: rawUtmMed || (rHost ? 'referral' : null),
      utm_campaign: qs('utm_campaign'),
      utm_content: qs('utm_content'),
      ref_host: rHost
    };
    try {
      var serializedFirst = JSON.stringify(savedFirst);
      sessionStorage.setItem(FIRST_TOUCH_KEY, serializedFirst);
      sessionStorage.setItem(LEGACY_FIRST_TOUCH_KEY, serializedFirst);
    } catch (e) {}
  }

  var src = (isInternalHop && savedFirst && savedFirst.src)
    ? savedFirst.src
    : ((curSrc && curSrc !== 'none') ? curSrc : ((savedFirst && savedFirst.src) ? savedFirst.src : 'none'));
  var effectiveUtmSrc = isInternalHop
    ? ((savedFirst && savedFirst.utm_source) || src)
    : (rawUtmSrc || (src !== 'none' ? src : null));
  var effectiveUtmMed = isInternalHop
    ? ((savedFirst && savedFirst.utm_medium) || rawUtmMed)
    : rawUtmMed;
  var effectiveUtmCamp = isInternalHop
    ? ((savedFirst && savedFirst.utm_campaign) || qs('utm_campaign'))
    : qs('utm_campaign');
  var effectiveUtmCont = isInternalHop
    ? ((savedFirst && savedFirst.utm_content) || qs('utm_content'))
    : qs('utm_content');

  var base = {
    path: location.pathname,
    ref_host: rHost || (savedFirst && savedFirst.ref_host) || null,
    first_source: (savedFirst && savedFirst.src) || src,
    first_campaign: (savedFirst && savedFirst.utm_campaign) || effectiveUtmCamp || null,
    first_content: (savedFirst && savedFirst.utm_content) || effectiveUtmCont || null,
    utm_source: GC ? src : effectiveUtmSrc,
    utm_medium: GC ? allow(clean(effectiveUtmMed, 20), MED_OK, 'other') : effectiveUtmMed,
    utm_campaign: GC ? pattern(clean(effectiveUtmCamp, 40), CAMP_RE, 'other') : effectiveUtmCamp,
    utm_content: GC ? pattern(clean(effectiveUtmCont, 40), CONT_RE, null) : effectiveUtmCont,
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
    if (/\/life-calculator\/packs\/quote-demo\/?$/.test(path)) return 'lc-quote-demo';
    if (/\/life-calculator\/packs\/?$/.test(path)) return 'lc-packs';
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
  var EVKEY = { pageview: 'pv', calc_done: 'cd', scroll: 'c', dwell: 'dw', cta_view: 'ctav', cta_click: 'cta', internal_nav: 'inav', phone_click: 'tel', form_submit: 'sub' };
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
      if (typeof w.gtag === 'function') {
        w.gtag('event', 'lc_' + event, {
          page_path: p.path,
          first_source: p.first_source,
          utm_source: p.utm_source || '',
          utm_campaign: p.utm_campaign || '',
          utm_content: p.utm_content || '',
          target: p.target || ''
        });
      }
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
    var ctype = String((el.getAttribute && el.getAttribute('data-cta-type')) || '').trim();
    var tpre = ctype && ID_RE.test(ctype) ? ctype + ':' : '';
    var holder = el.closest ? el.closest('[data-campaign]') : null;
    var cid = holder ? String(holder.getAttribute('data-campaign') || '').trim() : '';
    var b = u.hostname + u.pathname;
    if (cid && ID_RE.test(cid)) return tpre + cid + '@' + b;
    var keep = [];
    ['i', 'sid', 'cid', 'c'].forEach(function (k) {
      var v = u.searchParams.get(k); if (v && ID_RE.test(v)) keep.push(k + '=' + v);
    });
    return tpre + (keep.length ? b + '?' + keep.join('&') : b);
  }
  w.__lcCtaTarget = ctaTarget;

  function isInternalLink(el, u) {
    var rel = (el.getAttribute('rel') || '').toLowerCase();
    if (/sponsored/.test(rel)) return false;
    var ctaAttr = String(el.getAttribute('data-cta') || '');
    if (ctaAttr.indexOf('internal_') === 0 || el.hasAttribute('data-internal-nav')) return true;
    if (el.getAttribute('data-cta-type') === 'b2b_widget') return false; // B2B 위젯 문의는 내부 링크여도 cta_click으로 집계
    var isBridgePath = /^\/(joolife-go\/)?go\//.test(u.pathname || '');
    return u.hostname === location.hostname && !isBridgePath;
  }

  d.addEventListener('click', function (e) {
    try {
      var t = e.target;
      var tel = t && t.closest ? t.closest('a[href^="tel:"]') : null;
      if (tel) { send('phone_click', String(tel.getAttribute('href')).slice(0, 40)); return; }

      var el = t && t.closest ? t.closest('a,button,[data-share],[data-cta],[data-track],[data-internal-nav]') : null;
      if (!el) return;
      if (el.matches('[data-share],.share,[class*="share"] button,button[class*="share"],[aria-label*="공유"]')) {
        send('share', el.getAttribute('data-share') || (el.textContent || '').trim().slice(0, 40)); return;
      }
      var dataTrack = el.getAttribute('data-track');
      var href = el.getAttribute('href') || el.getAttribute('data-cta');
      if (!href && !el.hasAttribute('data-cta') && !dataTrack && !el.hasAttribute('data-internal-nav')) return;
      var u; try { u = new URL(href || '', location.href); } catch (x) { return; }
      var rel = (el.getAttribute('rel') || '').toLowerCase();
      var internal = isInternalLink(el, u);
      if (internal && (el.hasAttribute('data-cta') || dataTrack || el.hasAttribute('data-internal-nav'))) {
        var inavId = dataTrack || el.getAttribute('data-internal-nav') || el.getAttribute('data-cta') || '';
        send('internal_nav', (inavId ? inavId + '@' : '') + u.pathname);
        return;
      }
      if (/sponsored/.test(rel) || el.hasAttribute('data-cta') || dataTrack) {
        var target = dataTrack ? (dataTrack + '@' + u.hostname + u.pathname) : ctaTarget(el, u);
        send('cta_click', target);
      } else if (/^https?:$/.test(u.protocol) && u.hostname !== location.hostname) {
        send('outbound', u.hostname);
      }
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
      d.querySelectorAll('.cta-go,[data-cta],[data-cpa-bridge],[data-track]').forEach(function (el) {
        var href = el.getAttribute('href') || '';
        try {
          var u = new URL(href || location.href, location.href);
          if (isInternalLink(el, u)) return;
        } catch (x) {}
        obs.observe(el);
      });
    }
  } catch (e) {}

  send('pageview');
})();
