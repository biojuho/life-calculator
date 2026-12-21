/* 실측 EPC 기반 동적 오퍼 라우터 & Failover(한도 소진/킬스위치/노후화 차단) + SubID v2 */
(function (root) {
  'use strict';

  var OFFER_ROUTING_TABLE = {
    moving: [
      { id: 'albarich_daesa_711', network: 'albarich', name: '다이사', payout: 18000, epc: 696.4, allowMedia: ['search', 'blog'], status: 'PENDING_PT_URL', url: 'https://albarich.com/main/' },
      { id: 'albarich_modoo_186', network: 'albarich', name: '모두이사', payout: 20000, epc: 688.7, allowMedia: ['search', 'blog'], status: 'ACTIVE', url: 'https://albarich.com/pt/x7KL8MioHX' },
      { id: 'albarich_24bunga_671', network: 'albarich', name: '포장이사 24번가', payout: 28000, epc: 525.4, allowMedia: ['search', 'blog'], status: 'ACTIVE', url: 'https://albarich.com/pt/FKNex47fnx' },
      { id: 'tenping_isabang', network: 'tenping', name: '서경석의 이사방', payout: 14520, epc: 308.6, allowMedia: ['search', 'blog', 'kakaotalk', 'twitter'], status: 'ACTIVE', url: 'https://iryan.kr/t8hdfl4lje' }
    ],
    cleaning: [
      { id: 'albarich_cleaning_692', network: 'albarich', name: '24번가 입주청소', payout: 10000, epc: 246.6, allowMedia: ['search', 'blog'], status: 'ACTIVE', url: 'https://albarich.com/pt/O2rhjl4BTq' },
      { id: 'tenping_isabang_clean', network: 'tenping', name: '서경석의 이사방 청소서비스', payout: 8000, epc: 170.0, allowMedia: ['search', 'blog', 'twitter'], status: 'PENDING_PT_URL', url: '' }
    ],
    demolition: [
      { id: 'albarich_muchon_1001', network: 'albarich', name: '무촌철거 1등 철거 플랫폼', payout: 24000, epc: 480.0, allowMedia: ['search', 'blog', 'youtube'], status: 'ACTIVE', url: 'https://albarich.com/pt/H8FyLRDP2j' }
    ],
    'car-lease': [
      { id: 'albarich_carchelin_412', network: 'albarich', name: '카슐랭', payout: 45000, epc: 1615.5, allowMedia: ['search', 'blog', 'youtube'], status: 'HOLD_COMPLIANCE', url: 'https://albarich.com/pt/X2eOnRWvHu' }
    ],
    internet: [
      { id: 'dbsense_internet_l7no', network: 'dbsense', name: '인터넷 비교원', payout: 22000, epc: 440.0, allowMedia: ['search', 'blog'], status: 'ACTIVE', url: 'https://l7nopd392j.sens.kr' },
      { id: 'albarich_internet_283', network: 'albarich', name: '인터넷플러스', payout: 20000, epc: 392.3, allowMedia: ['search', 'blog'], status: 'ACTIVE', url: 'https://albarich.com/pt/vM0b5AW0ex' }
    ],
    'debt-relief': [
      { id: 'albarich_seonyul_394', network: 'albarich', name: '법무법인 서앤율', payout: 70000, epc: 1640.8, allowMedia: ['search', 'blog'], status: 'HOLD_COMPLIANCE', url: 'https://albarich.com/pt/FSwA1tWzve' }
    ],
    'taea-insurance': [
      { id: 'albarich_taea_471', network: 'albarich', name: '태아보험 상담신청', payout: 70000, epc: 5125.5, allowMedia: [], status: 'HOLD_COMPLIANCE', url: 'https://albarich.com/pt/zwFNVlTJjh' }
    ]
  };

  function isLiveOfferUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return url.indexOf('/pt/') !== -1 || url.indexOf('sens.kr') !== -1 || url.indexOf('iryan.kr/') !== -1;
  }

  function isKillSwitchStale(killSwitch, nowMs) {
    if (!killSwitch || !killSwitch.updated_at_kst) return false;
    var parsed = Date.parse(killSwitch.updated_at_kst);
    if (!parsed || isNaN(parsed)) return true;
    var maxHours = Number(killSwitch.stale_after_hours) || 48;
    return ((nowMs || Date.now()) - parsed) > maxHours * 3600 * 1000;
  }

  function selectActiveOffer(vertical, customTable, options) {
    var opts = options || {};
    var ks = opts.killSwitch || root.__lcKillSwitch || null;
    if (ks && ks.global_kill === true) return null;
    if (ks && Array.isArray(ks.disabled_verticals) && ks.disabled_verticals.indexOf(vertical) !== -1) return null;
    var enforceStale = opts.rejectStale !== undefined ? opts.rejectStale : Boolean(ks && ks.updated_at_kst);
    if (enforceStale && isKillSwitchStale(ks, opts.nowMs)) return null;

    var disabledOffers = (ks && Array.isArray(ks.disabled_offers)) ? ks.disabled_offers : [];
    var mediaKind = opts.mediaKind || null;

    var table = customTable || OFFER_ROUTING_TABLE;
    var list = (table[vertical] || []).filter(function (o) {
      if (o.status !== 'ACTIVE' || !isLiveOfferUrl(o.url)) return false;
      if (disabledOffers.indexOf(o.id) !== -1) return false;
      if (mediaKind && Array.isArray(o.allowMedia) && o.allowMedia.indexOf(mediaKind) === -1) return false;
      return true;
    });
    if (!list.length) return null;
    list.sort(function (a, b) { return (b.epc || 0) - (a.epc || 0); });
    return list[0];
  }

  function buildSubId(source, slug, campaign, contentId, landingVersion) {
    var clean = function (s, fallback) {
      return String(s || fallback || 'direct').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 22) || fallback;
    };
    var parts = [
      clean(source, 'direct'),
      clean(slug, 'lc'),
      clean(contentId, 'organic'),
      clean(landingVersion, 'v3'),
      clean(campaign, 'offer')
    ];
    return parts.join('__');
  }

  function applyDomRouting(doc, loc, customTable, options) {
    if (!doc) return 0;
    var src = 'direct';
    var contentId = 'organic';
    var landingVer = 'v3';
    try {
      var params = new URLSearchParams(loc ? loc.search : '');
      src = params.get('utm_source') || 'direct';
      contentId = params.get('utm_content') || params.get('content_id') || 'organic';
      landingVer = params.get('lv') || 'v3';
    } catch (e) {}

    var nodes = doc.querySelectorAll('[data-cpa-route]');
    var updated = 0;
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var vert = node.getAttribute('data-cpa-route');
      var offer = selectActiveOffer(vert, customTable, options);
      if (!offer) {
        node.setAttribute('hidden', '');
        node.style.display = 'none';
        if (node.tagName === 'A') node.setAttribute('href', '#unavailable');
        continue;
      }
      var sub = buildSubId(src, 'lc-' + vert, offer.id, contentId, landingVer);
      if (node.tagName === 'A') {
        node.setAttribute('href', offer.url);
      }
      node.setAttribute('data-campaign', offer.id);
      node.setAttribute('data-subid', sub);
      node.setAttribute('data-epc', String(offer.epc));
      updated++;
    }
    return updated;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      OFFER_ROUTING_TABLE: OFFER_ROUTING_TABLE,
      selectActiveOffer: selectActiveOffer,
      buildSubId: buildSubId,
      applyDomRouting: applyDomRouting,
      isKillSwitchStale: isKillSwitchStale
    };
  }
  root.__lcCpaRouter = {
    selectActiveOffer: selectActiveOffer,
    buildSubId: buildSubId,
    applyDomRouting: applyDomRouting,
    isKillSwitchStale: isKillSwitchStale
  };
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    var bind = function () { applyDomRouting(document, window.location); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();
  }
})(typeof window !== 'undefined' ? window : globalThis);
