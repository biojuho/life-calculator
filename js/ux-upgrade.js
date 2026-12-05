/* 생활계산서 10K+ 트래픽·가독성·전환 UX 통합 업그레이드 모듈 (17종 전수 + 문맥형 추천 + PWA) */
(function(){
  const TOOLS = [
    {slug:'salary', name:'연봉 실수령액', desc:'4대보험·소득세 뺀 월급', cat:'급여·세금'},
    {slug:'loan', name:'대출 이자', desc:'원리금·원금균등 상환 비교', cat:'급여·세금'},
    {slug:'severance', name:'퇴직금 계산기', desc:'평균임금·재직일수 법정 퇴직금', cat:'급여·세금'},
    {slug:'vat', name:'부가세 계산기', desc:'공급가액·부가세 10% 즉시 환산', cat:'급여·세금'},
    {slug:'electricity', name:'전기요금 누진', desc:'주택용 누진 구간·겨울 난방비', cat:'생활비'},
    {slug:'car-lease', name:'장기렌트 vs 할부', desc:'선수금·보험 포함 3~5년 총비용', cat:'생활비'},
    {slug:'internet', name:'인터넷 요금 비교', desc:'위약금 내고 갈아타기 손익', cat:'생활비'},
    {slug:'internet-contract', name:'인터넷 약정 만료일', desc:'만료일·7일 전 캘린더 알림', cat:'생활비'},
    {slug:'water-rental', name:'정수기 렌탈 총비용', desc:'의무기간 전체 납입액 비교', cat:'생활비'},
    {slug:'rental', name:'렌탈 vs 구매 총비용', desc:'관리비 포함 손익분기 개월', cat:'생활비'},
    {slug:'tire-rental', name:'윈터타이어 렌탈', desc:'장착비·카드할인 총비용 계산', cat:'생활비'},
    {slug:'moving', name:'이사 준비·평수', desc:'전용면적 평 환산·견적 합산', cat:'이사·집'},
    {slug:'area', name:'평수 ↔ ㎡ 변환', desc:'1평 = 400/121㎡ 정확한 환산', cat:'이사·집'},
    {slug:'demolition', name:'철거 비용 가늠', desc:'평수·공간별 예상 철거비', cat:'이사·집'},
    {slug:'tutoring', name:'학원·과외 월비용', desc:'주 횟수×4.3주 월 수강료', cat:'교육·생활'},
    {slug:'counter', name:'글자수 세기', desc:'공백 포함·제외·원고지 환산', cat:'교육·생활'},
    {slug:'dday', name:'D-day 계산기', desc:'목표일·기념일 남은 일수', cat:'교육·생활'}
  ];

  const CONTEXT_PAIRS = {
    'salary': ['loan', 'severance', 'vat'],
    'loan': ['salary', 'car-lease', 'moving'],
    'severance': ['salary', 'loan', 'vat'],
    'vat': ['salary', 'severance', 'rental'],
    'electricity': ['water-rental', 'internet', 'area'],
    'car-lease': ['loan', 'tire-rental', 'rental'],
    'internet': ['internet-contract', 'water-rental', 'moving'],
    'internet-contract': ['internet', 'dday', 'water-rental'],
    'water-rental': ['rental', 'internet', 'electricity'],
    'rental': ['water-rental', 'car-lease', 'electricity'],
    'tire-rental': ['car-lease', 'loan', 'rental'],
    'moving': ['area', 'internet', 'water-rental'],
    'area': ['moving', 'demolition', 'electricity'],
    'demolition': ['area', 'moving', 'vat'],
    'tutoring': ['counter', 'dday', 'salary'],
    'counter': ['dday', 'tutoring', 'salary'],
    'dday': ['internet-contract', 'severance', 'counter']
  };

  function initHomeSearchAndChips(){
    const search = document.getElementById('lc-search');
    if(!search) return;
    const cards = Array.from(document.querySelectorAll('a.card'));
    const wrap = search.closest('.lc-search-wrap');
    if(wrap && !wrap.querySelector('.lc-quick-chips')){
      const chips = document.createElement('div');
      chips.className = 'lc-quick-chips';
      ['연봉','대출','장기렌트','전기요금','퇴직금','인터넷','이사'].forEach(kw=>{
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'lc-chip';
        b.textContent = kw;
        b.addEventListener('click', ()=>{
          search.value = kw;
          filterCards(kw);
        });
        chips.appendChild(b);
      });
      wrap.appendChild(chips);
    }
    function filterCards(q){
      const term = (q||'').trim().toLowerCase();
      cards.forEach(c=>{
        const txt = (c.textContent||'').toLowerCase();
        c.style.display = (!term || txt.includes(term)) ? '' : 'none';
      });
    }
    search.addEventListener('input', ()=> filterCards(search.value));
  }

  function pickNextTools(currentSlug){
    const bySlug = Object.fromEntries(TOOLS.map(t=>[t.slug, t]));
    const paired = (CONTEXT_PAIRS[currentSlug] || []).map(s=>bySlug[s]).filter(Boolean);
    if(paired.length >= 3) return paired.slice(0, 3);
    return TOOLS.filter(t=>t.slug !== currentSlug).slice(0, 3);
  }

  function initNextToolsAndStickyBar(){
    const path = location.pathname;
    const m = path.match(/\/tools\/([^/]+)\//);
    if(!m) return;
    const currentSlug = m[1];
    const panel = document.querySelector('article.panel');
    if(panel && !panel.querySelector('.lc-next-tools')){
      const picks = pickNextTools(currentSlug);
      const sec = document.createElement('section');
      sec.className = 'lc-next-tools';
      sec.setAttribute('aria-label','함께 많이 쓰는 계산기');
      sec.innerHTML = '<h2>함께 많이 쓰는 다음 계산기</h2><div class="lc-next-grid">' +
        picks.map(p=>`<a class="lc-next-card" href="../${p.slug}/"><span class="k">${p.cat}</span><strong>${p.name}</strong><small>${p.desc}</small></a>`).join('') +
        '</div>';
      panel.appendChild(sec);
    }
    if(!document.querySelector('.lc-sticky-mobile-bar')){
      const bar = document.createElement('div');
      bar.className = 'lc-sticky-mobile-bar';
      bar.innerHTML = '<button type="button" class="lc-sticky-calc">바로 계산하기</button><a class="lc-sticky-home" href="../../">전체 계산기</a>';
      bar.querySelector('.lc-sticky-calc').addEventListener('click', ()=>{
        const btn = document.querySelector('form#f button[type="submit"]');
        if(btn){ btn.scrollIntoView({behavior:'smooth', block:'center'}); btn.click(); }
      });
      document.body.appendChild(bar);
    }
  }

  function registerServiceWorker(){
    if(!('serviceWorker' in navigator)) return;
    if(location.protocol !== 'https:' && location.hostname !== 'localhost') return;
    const swUrl = /\/tools\//.test(location.pathname) ? '../../sw.js' : './sw.js';
    navigator.serviceWorker.register(swUrl).catch(()=>{});
  }

  // packs/는 noindex이며 계산기 화면에서 링크하지 않습니다. 함수는 호출하지 않습니다.
  function initDigitalPackBanner(){
    if(!/\/tools\//.test(location.pathname)) return;
    if(document.querySelector('.lc-pack-banner')) return;
    const host = document.querySelector('main') || document.body;
    const box = document.createElement('section');
    box.className = 'lc-pack-banner';
    box.style.cssText = 'margin:20px 0;padding:16px 18px;border-radius:12px;background:#f0fdf4;border:1px solid #86efac;';
    box.innerHTML = '<div style="font-weight:700;font-size:15px;color:#0f172a;margin-bottom:6px;">🎁 계산 결과와 함께 쓰는 10% 무료 절약·자동화 팩</div>'
      + '<div style="font-size:13px;color:#334155;margin-bottom:10px;">고정비 TCO 비교표와 100점 자동화 체크리스트 샘플을 바로 확인하세요.</div>'
      + '<a href="../../packs/" style="display:inline-block;padding:8px 14px;border-radius:8px;background:#03c75a;color:#fff;font-weight:700;font-size:13px;text-decoration:none;">무료 스타터 팩 · 풀패키지 보기 →</a>';
    host.appendChild(box);
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    initHomeSearchAndChips();
    initNextToolsAndStickyBar();
    registerServiceWorker();
  });
})();
