/* CPA 매체 적합성 런타임 가드 (허용 목록 기반 SEARCH_ONLY 격리 + 최초 유입원 sessionStorage 유지 + Kill-Switch) */
(function (root) {
  'use strict';

  var BLOCKED_SOURCES = [
    'threads', 'x', 'twitter', 't.co', 'tco', 'ig', 'instagram', 'fb', 'facebook',
    'meta', 'daangn', 'karrot', 'sns', 'kakao', 'kakaotalk', 'band'
  ];
  var BLOCKED_REF_HOSTS = [
    'threads.com', 'threads.net', 'x.com', 'twitter.com', 't.co',
    'instagram.com', 'l.instagram.com', 'facebook.com', 'm.facebook.com',
    'l.facebook.com', 'daangn.com', 'karrotmarket.com', 'band.us', 'story.kakao.com'
  ];
  var YOUTUBE_SOURCES = ['youtube', 'yt', 'yt_shorts', 'youtu'];
  var YOUTUBE_HOSTS = ['youtube.com', 'm.youtube.com', 'youtu.be'];
  var SEARCH_SOURCES = ['naver', 'google', 'daum', 'bing', 'search', 'seo', 'organic', 'blog', 'tistory', 'blogspot'];
  var SEARCH_HOSTS = ['search.naver.com', 'm.search.naver.com', 'blog.naver.com', 'm.blog.naver.com', 'naver.com', 'google.com', 'google.co.kr', 'search.daum.net', 'daum.net', 'bing.com', 'joopark-lab.blogspot.com', 'studyofficer.tistory.com'];
  var STORAGE_KEY = 'lc_first_origin_v1';
  // 정책 JSON(cpa-kill-switch.json)이 유효하고 verified_offers.status가 ACTIVE일 때만 노출하는 오퍼.
  // 확인 전·불러오기 실패·만료·미등록이면 숨긴다(fail-closed).
  var POLICY_REQUIRED_OFFERS = ['dbsense_internet_l7no'];
  var DEFAULT_STALE_HOURS = 48;
  var POLICY_TIMEOUT_MS = 5000;
  var policyState = 'pending'; // pending → ok | failed

  function hostMatches(host, list) {
    var h = String(host || '').toLowerCase();
    for (var i = 0; i < list.length; i++) {
      if (h === list[i] || h.endsWith('.' + list[i])) return list[i];
    }
    return null;
  }

  function tokenIn(val, list) {
    var s = String(val || '').toLowerCase().trim();
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (s === b || s.indexOf(b + '_') === 0 || s.indexOf(b + '-') === 0) {
        return b;
      }
      if (b.length >= 3 && s.indexOf(b) !== -1) {
        return b;
      }
    }
    return null;
  }

  function isPolicyStale(policy, nowMs) {
    var updated = Date.parse((policy && policy.updated_at_kst) || '');
    if (isNaN(updated)) return true;
    var maxHours = Number(policy.stale_after_hours) || DEFAULT_STALE_HOURS;
    return ((nowMs === undefined ? Date.now() : nowMs) - updated) > maxHours * 3600 * 1000;
  }

  /* 정책상 노출하면 안 되는 이유. 노출해도 되면 null */
  function offerPolicyBlock(offerId, options) {
    if (POLICY_REQUIRED_OFFERS.indexOf(offerId) === -1) return null;
    var opts = options || {};
    var policy = opts.killSwitch || root.__lcKillSwitch || null;
    if (!policy) return (opts.policyState || policyState) === 'failed' ? 'policy_unavailable' : 'policy_pending';
    if (policy.global_kill === true) return 'policy_global_kill';
    if (Array.isArray(policy.disabled_offers) && policy.disabled_offers.indexOf(offerId) !== -1) return 'policy_offer_disabled';
    if (isPolicyStale(policy, opts.nowMs)) return 'policy_stale';
    var offer = policy.verified_offers && policy.verified_offers[offerId];
    if (!offer) return 'policy_offer_unverified';
    return offer.status === 'ACTIVE' ? null : 'policy_offer_inactive';
  }

  function policyOfferIdOf(el) {
    var attrs = ['data-offer-id', 'data-campaign', 'data-cta'];
    for (var i = 0; i < attrs.length; i++) {
      var id = el.getAttribute(attrs[i]);
      if (id && POLICY_REQUIRED_OFFERS.indexOf(id) !== -1) return id;
    }
    return null;
  }

  /* 정책 때문에 숨긴 요소만 되돌린다. 유입원·컴플라이언스 차단은 건드리지 않는다. */
  function restorePolicyElement(el) {
    if (String(el.getAttribute('data-guard-blocked') || '').indexOf('policy_') !== 0) return;
    var href = el.getAttribute('data-blocked-href');
    if (href) el.setAttribute('href', href);
    ['hidden', 'data-guard-blocked', 'data-blocked-href', 'aria-disabled', 'tabindex'].forEach(function (name) { el.removeAttribute(name); });
    el.style.display = '';
  }

  function classifyCurrentRequest(search, referrer) {
    var rawSrcList = [];
    var mode = '';
    var med = '';
    try {
      var params = new URLSearchParams(search || '');
      rawSrcList = params.getAll('utm_source').map(function (v) { return String(v).toLowerCase().trim(); });
      med = String(params.get('utm_medium') || '').toLowerCase().trim();
      mode = String(params.get('mode') || '').toLowerCase().trim();
    } catch (e) {}

    if (mode === 'clean') return { kind: 'blocked', reason: 'mode=clean', channel: 'clean' };

    for (var i = 0; i < rawSrcList.length; i++) {
      var bTok = tokenIn(rawSrcList[i], BLOCKED_SOURCES);
      if (bTok) return { kind: 'blocked', reason: 'utm_source=' + rawSrcList[i], channel: bTok };
    }
    if (med === 'sns' || med === 'social' || med === 'social_2hop' || med === 'daangn_ads') {
      return { kind: 'blocked', reason: 'utm_medium=' + med, channel: med };
    }

    var refHost = '';
    if (referrer) {
      try { refHost = new URL(referrer).hostname.toLowerCase(); } catch (e) {}
    }
    var bRef = hostMatches(refHost, BLOCKED_REF_HOSTS);
    if (bRef) return { kind: 'blocked', reason: 'referrer=' + refHost, channel: bRef };

    for (var j = 0; j < rawSrcList.length; j++) {
      var yTok = tokenIn(rawSrcList[j], YOUTUBE_SOURCES);
      if (yTok) return { kind: 'youtube', reason: 'utm_source=' + rawSrcList[j], channel: 'youtube' };
    }
    if (hostMatches(refHost, YOUTUBE_HOSTS)) {
      return { kind: 'youtube', reason: 'referrer=' + refHost, channel: 'youtube' };
    }

    for (var k = 0; k < rawSrcList.length; k++) {
      var sTok = tokenIn(rawSrcList[k], SEARCH_SOURCES);
      if (sTok) return { kind: 'search', reason: 'utm_source=' + rawSrcList[k], channel: sTok };
    }
    if (med === 'search' || med === 'organic' || med === 'blog') {
      return { kind: 'search', reason: 'utm_medium=' + med, channel: med };
    }
    var sRef = hostMatches(refHost, SEARCH_HOSTS);
    if (sRef) return { kind: 'search', reason: 'referrer=' + refHost, channel: sRef };

    return { kind: 'unknown', reason: 'no_verified_search_origin', channel: 'direct_or_stripped' };
  }

  function resolveFirstTouchOrigin(search, referrer, storage) {
    var current = classifyCurrentRequest(search, referrer);
    var saved = null;
    var storageUnavailable = false;
    if (storage && typeof storage.getItem === 'function') {
      try {
        var raw = storage.getItem(STORAGE_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch (e) {
        storageUnavailable = true;
      }
    }

    if (storageUnavailable && current.kind === 'unknown') {
      return { kind: 'blocked', reason: 'storage_fail_closed', channel: 'restricted_webview' };
    }

    // 한 번 SNS(blocked) 또는 YouTube로 진입한 세션은 내부 이동으로도 세탁되지 않음
    if (saved && saved.kind === 'blocked') return saved;
    if (current.kind === 'blocked') {
      if (storage && typeof storage.setItem === 'function') {
        try { storage.setItem(STORAGE_KEY, JSON.stringify(current)); } catch (e) {}
      }
      return current;
    }
    if (saved && (saved.kind === 'youtube' || saved.kind === 'search') && current.kind === 'unknown') {
      return saved;
    }
    if (current.kind !== 'unknown' && storage && typeof storage.setItem === 'function') {
      try { storage.setItem(STORAGE_KEY, JSON.stringify(current)); } catch (e) {}
    }
    return saved && current.kind === 'unknown' ? saved : current;
  }

  function detectBlockedOrigin(search, referrer) {
    var res = classifyCurrentRequest(search, referrer);
    return res.kind === 'blocked' ? res.reason : null;
  }

  function neuterCtaElement(el, reason) {
    el.setAttribute('hidden', '');
    el.style.display = 'none';
    el.setAttribute('data-guard-blocked', reason);
    el.setAttribute('aria-disabled', 'true');
    el.setAttribute('tabindex', '-1');
    if (el.tagName === 'A' && el.getAttribute('href') && el.getAttribute('href') !== '#blocked') {
      el.setAttribute('data-blocked-href', el.getAttribute('href'));
      el.setAttribute('href', '#blocked');
    }
  }

  function applyGuard(doc, loc, options) {
    if (!doc) return { originKind: 'unknown', blockedReason: null, hiddenCount: 0 };
    var opts = options || {};
    var storage = opts.storage !== undefined ? opts.storage : (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    var killSwitch = opts.killSwitch || root.__lcKillSwitch || null;

    var origin = resolveFirstTouchOrigin(loc ? loc.search : '', doc.referrer || '', storage);
    var hiddenCount = 0;

    // 1) HOLD_COMPLIANCE 오퍼 상시 비활성화
    var holds = doc.querySelectorAll('[data-hold-compliance="true"]');
    for (var h = 0; h < holds.length; h++) {
      neuterCtaElement(holds[h], 'hold_compliance');
      hiddenCount++;
    }

    // 1-1) 정책 확인이 필요한 오퍼: 만료·중지·확인 실패 시 숨기고, 유효하면 되돌림
    var managed = doc.querySelectorAll(POLICY_REQUIRED_OFFERS.map(function (id) {
      return '[data-offer-id="' + id + '"], [data-campaign="' + id + '"], [data-cta="' + id + '"]';
    }).join(', '));
    for (var p = 0; p < managed.length; p++) {
      var offerId = policyOfferIdOf(managed[p]);
      if (!offerId) continue;
      var policyReason = offerPolicyBlock(offerId, opts);
      if (!policyReason) {
        restorePolicyElement(managed[p]);
        continue;
      }
      var prior = managed[p].getAttribute('data-guard-blocked');
      if (!prior || prior.indexOf('policy_') === 0) neuterCtaElement(managed[p], policyReason);
      hiddenCount++;
    }

    // 2) Emergency Global / Vertical / Offer Kill-Switch
    if (killSwitch && killSwitch.global_kill === true) {
      var allCtas = doc.querySelectorAll('.cta-box, .cta, .sticky-cta, .js-tracked-cta, [data-cpa-bridge="1"], [data-cpa-route]');
      for (var k = 0; k < allCtas.length; k++) {
        neuterCtaElement(allCtas[k], 'kill_switch');
        hiddenCount++;
      }
      return { originKind: origin.kind, blockedReason: 'kill_switch', hiddenCount: hiddenCount };
    }
    if (killSwitch && (Array.isArray(killSwitch.disabled_verticals) || Array.isArray(killSwitch.disabled_offers))) {
      var dVerts = killSwitch.disabled_verticals || [];
      var dOffers = killSwitch.disabled_offers || [];
      var ksTargets = doc.querySelectorAll('[data-cpa-route], [data-offer-id], [data-cta], [data-campaign]');
      for (var ksIdx = 0; ksIdx < ksTargets.length; ksIdx++) {
        var ksEl = ksTargets[ksIdx];
        var vAttr = ksEl.getAttribute('data-cpa-route') || '';
        var oAttr = ksEl.getAttribute('data-offer-id') || ksEl.getAttribute('data-cta') || ksEl.getAttribute('data-campaign') || '';
        if ((vAttr && dVerts.indexOf(vAttr) !== -1) || (oAttr && dOffers.indexOf(oAttr) !== -1)) {
          neuterCtaElement(ksEl, 'kill_switch_offer_hold');
          hiddenCount++;
        }
      }
    }

    // 3) SEARCH_ONLY_STRICT (법무법인 서앤율 등) — 허용 목록 일치 시에만 노출 (youtube·unknown/direct·SNS 전부 차단)
    if (origin.kind !== 'search') {
      var strictEls = doc.querySelectorAll('[data-search-strict="true"]');
      for (var s = 0; s < strictEls.length; s++) {
        neuterCtaElement(strictEls[s], 'search_strict_' + origin.reason);
        hiddenCount++;
      }
    }

    // 4) SNS·당근·카카오·밴드 유입 시 비허용 CTA 하드블록 (단, data-allowed-origins 명시 허용 시 예외)
    var blockedReason = origin.kind === 'blocked' ? origin.reason : null;
    if (blockedReason) {
      var targets = doc.querySelectorAll('.cta-box, .cta, .sticky-cta, .js-tracked-cta, [data-cpa-bridge="1"], [data-cpa-route], a[href*="albarich.com/pt/"], a[href*="sens.kr"], a[href*="iryan.kr"]');
      for (var i = 0; i < targets.length; i++) {
        var el = targets[i];
        var allowAttr = (el.getAttribute && el.getAttribute('data-allowed-origins')) || '';
        if (allowAttr && allowAttr.toLowerCase().split(',').indexOf(origin.channel) !== -1) {
          continue;
        }
        neuterCtaElement(el, blockedReason);
        hiddenCount++;
      }
      var main = doc.querySelector('main');
      if (main && !doc.getElementById('cleanModeNotice')) {
        var box = doc.createElement('div');
        box.id = 'cleanModeNotice';
        box.style.cssText = 'margin:12px 0;padding:12px 14px;border:1px solid #d6cfc2;border-radius:10px;background:#f7f4ec;font-size:13px;color:#3f3f3b;';
        box.textContent = '생활계산서 무료 계산 모드(' + blockedReason + '): 순수 계산·체크리스트 기능만 제공됩니다.';
        main.appendChild(box);
      }
    }
    return { originKind: origin.kind, blockedReason: blockedReason, hiddenCount: hiddenCount };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      detectBlockedOrigin: detectBlockedOrigin,
      classifyCurrentRequest: classifyCurrentRequest,
      resolveFirstTouchOrigin: resolveFirstTouchOrigin,
      isPolicyStale: isPolicyStale,
      offerPolicyBlock: offerPolicyBlock,
      applyGuard: applyGuard
    };
  }
  root.__lcCpaGuard = {
    detectBlockedOrigin: detectBlockedOrigin,
    classifyCurrentRequest: classifyCurrentRequest,
    resolveFirstTouchOrigin: resolveFirstTouchOrigin,
    offerPolicyBlock: offerPolicyBlock,
    applyGuard: applyGuard
  };

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    var run = function () { applyGuard(document, window.location); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
    window.addEventListener('load', run);
    document.addEventListener('click', function (ev) {
      if (!ev.target || !ev.target.closest) return;
      // 탭을 오래 열어 둔 사이 정책이 만료됐으면 누르는 순간에도 막는다.
      var link = ev.target.closest('a[href]');
      if (link && policyOfferIdOf(link) && offerPolicyBlock(policyOfferIdOf(link))) {
        ev.preventDefault();
        applyGuard(document, window.location);
        return;
      }
      if (ev.target.closest('[data-guard-blocked]')) ev.preventDefault();
    }, true);
    var settlePolicy = function (policy) {
      policyState = policy ? 'ok' : 'failed';
      if (policy) root.__lcKillSwitch = policy;
      applyGuard(document, window.location);
      window.dispatchEvent(new Event('lc:policy'));
    };
    if (typeof fetch === 'function') {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, POLICY_TIMEOUT_MS);
      fetch('/life-calculator/js/cpa-kill-switch.json?t=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) { return res.ok ? res.json() : null; })
        .catch(function () { return null; })
        .then(function (policy) {
          clearTimeout(timer);
          settlePolicy(policy && typeof policy === 'object' ? policy : null);
        });
    } else {
      settlePolicy(null);
    }
    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () { applyGuard(document, window.location); });
      document.addEventListener('DOMContentLoaded', function () {
        if (document.body) obs.observe(document.body, { childList: true, subtree: true });
      });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
