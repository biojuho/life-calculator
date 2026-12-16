/* 생활계산서 고수익 CPA 2단계 사전자격 & 신뢰 배지 위젯 (5x Why-How-What & 1,000+건 실측 반영) */
(function(){
  const PREQUAL_CONFIG = {
    'car-lease': {
      title: '내 조건 맞춤 차량 비용 체크 (2단계)',
      lossBadge: '선수금·보험 미포함 비교 시 연 80~150만 원 손실 주의',
      q1Label: '이용 목적',
      q1Opts: ['개인 출퇴근', '개인사업자(비용처리)', '법인'],
      q2Label: '예상 연간 주행거리',
      q2Opts: ['1만km 이하', '1~2만km', '2만km 이상'],
      tips: {
        '개인사업자(비용처리)': '사업자 경비 처리(연 1,500만 원 한도)와 부가세 환급(경차·9인승+) 여부를 꼭 함께 비교하세요.',
        '법인': '법인 임직원 전용보험 가입 및 운행일지 기준을 확인하면 절세 폭이 커집니다.',
        'default': '선수금·만기 인수금·보험료를 합산한 36~48개월 총지출 기준으로 비교하는 것이 유리합니다.'
      },
      eligibilityNote: '만 21세 이상·신용/소득 기준 충족 시 무보증/저금리 비교 가능(연체·신용불량자 제외).',
      nextSlug: 'loan',
      nextLabel: '할부 금리·이자 함께 계산하기 →',
      bridgeUrl: 'https://albarich.com/pt/X2eOnRWvHu',
      campaignId: 'albarich_carchelin_412',
      bridgeLabel: '카슐랭 장기렌트·리스 조건 비교하기 (광고) →'
    },
    'demolition': {
      title: '상가 철거·원상복구 추가금 방지 체크',
      lossBadge: '폐기물 반출·원상복구 기준 미확인 시 현장 100~170만 원 추가금 위험',
      q1Label: '철거 공간',
      q1Opts: ['상가·카페(20평 이하)', '음식점·사무실(20~40평)', '대형 매장(40평+)'],
      q2Label: '예정 일정',
      q2Opts: ['1개월 이내 시공', '2개월 이내 시공'],
      tips: {
        '1개월 이내 시공': '폐기물 반출 차량 수·바닥 타일/에폭시·주방 닥트 포함 여부를 견적서에 서면 기재하면 추가금 분쟁을 막을 수 있습니다.',
        'default': '만 20세 이상 · 도서/산간 제외(제주 가능) 대상이며, 희망리턴패키지 3.3㎡당 20만(최대 600만) 공고도 함께 확인하세요.'
      },
      eligibilityNote: '만 20세 이상 · 실제 철거 예정자 대상 (도서·산간 제외, 제주 가능).',
      nextSlug: 'area',
      nextLabel: '평수·제곱미터 환산하기 →',
      bridgeUrl: 'https://albarich.com/pt/H8FyLRDP2j',
      campaignId: 'albarich_muchon_1001',
      bridgeLabel: '무촌철거 현장 무료 방문견적 신청 (광고) →'
    },
    'internet': {
      title: '인터넷 약정·지원 조건 10초 체크',
      lossBadge: '약정 만료 방치 시 요금·혜택 비교 기회 손실 주의',
      q1Label: '현재 이용 기간',
      q1Opts: ['3년 약정 만료(또는 임박)', '1~2년 이용 중', '신규 설치'],
      q2Label: '희망 결합',
      q2Opts: ['인터넷 + TV 결합', '인터넷 단독'],
      tips: {
        '3년 약정 만료(또는 임박)': '약정 만료 시 타사 이동이나 재약정 조건에 따라 지원 조건 차이가 큽니다.',
        'default': '위약금 조회 후 지원 조건과 차액을 먼저 비교해 보세요.'
      },
      eligibilityNote: '본인 명의 개통·최근 3개월 내 동일 통신사 해지 이력 없을 시 적용.',
      nextSlug: 'internet-contract',
      nextLabel: '해지 위약금 먼저 계산하기 →',
      bridgeUrl: 'https://l7nopd392j.sens.kr',
      campaignId: 'dbsense_internet_l7no',
      bridgeLabel: '약정 만료 인터넷 조건 비교 확인하기 (광고) →'
    },
    'internet-contract': {
      title: '인터넷 갈아타기 실익 10초 체크',
      lossBadge: '위약금 vs 혜택 차액 미계산 시 역마진 주의',
      q1Label: '위약금 vs 지원금',
      q1Opts: ['위약금이 적은 편', '약정 만료 3개월 이내', '잘 모르겠음'],
      q2Label: '희망 상품',
      q2Opts: ['500M + TV', '100M/500M 단독'],
      tips: {
        '약정 만료 3개월 이내': '만료 직전에는 위약금 부담이 작아 갈아타기 실익이 크게 늘어납니다.',
        'default': '계산된 위약금보다 지원 조건이 유리하면 갈아타기가 유리합니다.'
      },
      eligibilityNote: '연체·미성년자·신용불량자는 신청 불가(상담 후 최종 위약금 기준 결정).',
      nextSlug: 'internet',
      nextLabel: '월 인터넷 요금 비교하기 →',
      bridgeUrl: 'https://l7nopd392j.sens.kr',
      campaignId: 'dbsense_internet_l7no',
      bridgeLabel: '약정 만료 인터넷 조건 비교 확인하기 (광고) →'
    },
    'moving': {
      title: '포장이사 추가요금 방지 10초 체크',
      lossBadge: '사다리차·에어컨·폐기물 조건 미확인 시 현장 추가 비용 발생 주의',
      q1Label: '이사 평수',
      q1Opts: ['투룸·20평대', '30평대', '40평대 이상'],
      q2Label: '예상 일정',
      q2Opts: ['60일 이내 평일·주말', '손 없는 날·미정(대상 제외)'],
      tips: {
        '60일 이내 평일·주말': '최소 2~3곳의 동일 기준(인원·차량·사다리차·에어컨) 견적을 나란히 비교하면 현장 추가금을 줄일 수 있습니다.',
        'default': '계약서 내 추가 인건비·폐기물 처리 기준을 미리 체크하면 당일 추가금을 막을 수 있습니다.'
      },
      eligibilityNote: '60일 이내 확정 · 투룸 이상 가정이사 대상 (원룸·용달·제주·손 없는날 제외).',
      nextSlug: 'area',
      nextLabel: '평수·제곱미터 환산하기 →',
      bridgeUrl: 'https://albarich.com/pt/x7KL8MioHX',
      campaignId: 'albarich_modoo_186',
      bridgeLabel: '포장이사 비교견적 확인하기 (광고 · 모두이사) →'
    },
    'salary': {
      title: '연봉·세금 환급 가능성 빠른 체크',
      lossBadge: '5년 내 미청구 경정청구·공제 누락 시 환급액 소멸 주의',
      q1Label: '근로 형태',
      q1Opts: ['직장인(4대보험)', '프리랜서(3.3%)', '중도퇴사·이직'],
      q2Label: '연말정산·종합소득세',
      q2Opts: ['매년 신고함', '놓친 공제 있을 듯'],
      tips: {
        '프리랜서(3.3%)': '최근 5년 내 3.3% 원천징수 이력이 있다면 종합소득세 경정청구 환급 대상일 수 있습니다.',
        '중도퇴사·이직': '중도퇴사 후 연말정산을 못 챙겼다면 5년 이내 경정청구로 돌려받을 수 있습니다.',
        'default': '신용카드·월세·교육비·의료비 세액공제 한도를 연말 전에 점검하면 실수령 체감액이 늘어납니다.'
      },
      nextSlug: 'severance',
      nextLabel: '내 예상 퇴직금 바로 계산하기 →'
    },
    'loan': {
      title: '대출 이자 절감·대환 체크',
      lossBadge: '고금리 방치 시 연 100만 원+ 초과 이자 지출 주의',
      q1Label: '현재 금리 구간',
      q1Opts: ['연 4% 미만', '연 4~6%', '연 6% 이상'],
      q2Label: '상환 계획',
      q2Opts: ['만기 유지', '중도상환·대환 고려'],
      tips: {
        '연 6% 이상': '중도상환수수료와 대환 후 이자 절감액을 비교해 6개월 내 회수되면 갈아타기가 유리합니다.',
        'default': '원리금균등과 원금균등 총이자 차이를 먼저 확인한 뒤 상환 방식을 고르세요.'
      },
      nextSlug: 'vat',
      nextLabel: '사업자 부가세·세금 계산하기 →'
    },
    'water-rental': {
      title: '정수기 렌탈 의무기간·제휴카드 체크',
      lossBadge: '일시불·렌탈 총액 미비교 시 3년간 30~50만 원 과지출',
      q1Label: '설치 형태',
      q1Opts: ['직수 냉온정수기', '얼음·비데 결합'],
      q2Label: '제휴카드 활용',
      q2Opts: ['전월 실적 30만+ 가능', '카드 미사용'],
      tips: {
        '전월 실적 30만+ 가능': '제휴카드 월 1~1.7만 원 할인 적용 시 36개월 총납입액이 크게 낮아집니다.',
        'default': '의무사용기간(36개월)과 소유권 이전 시점(60개월)의 필터 교체비를 꼭 합산해 보세요.'
      },
      nextSlug: 'electricity',
      nextLabel: '가전 전기요금 함께 계산하기 →'
    },
    'tire-rental': {
      title: '타이어 렌탈·교체 총비용 체크',
      lossBadge: '정기 교체·무상보증 누락 시 돌발 수리비 20~40만 원 발생',
      q1Label: '차종·주행 패턴',
      q1Opts: ['승용(연 1.5만km 이하)', 'SUV·장거리(연 2만km+)'],
      q2Label: '결제 선호',
      q2Opts: ['월 분납(무상보증 포함)', '일시불 할인'],
      tips: {
        'SUV·장거리(연 2만km+)': '고인치 SUV 타이어는 위치교환·얼라인먼트·파손 보증이 포함된 총액으로 비교하면 유리합니다.',
        'default': '장착비·폐타이어 처리비·TPMS 점검 포함 여부를 결제 전에 반드시 확인하세요.'
      },
      nextSlug: 'car-lease',
      nextLabel: '장기렌트·할부 총비용 비교하기 →'
    },
    'severance': {
      title: '퇴직금·세금·건보료 임팩트 체크',
      lossBadge: '퇴직소득세·IRP 과세이연 미확인 시 실수령액 감소 주의',
      q1Label: '수령 방식',
      q1Opts: ['IRP 계좌 수령(과세이연)', '일반 계좌 일시 수령'],
      q2Label: '퇴직 후 계획',
      q2Opts: ['이직·재취업 예정', '휴식·창업·프리랜서'],
      tips: {
        'IRP 계좌 수령(과세이연)': 'IRP 수령 후 연금화하면 퇴직소득세를 30~40% 감면받을 수 있습니다.',
        '휴식·창업·프리랜서': '퇴직 직후 지역가입자 건강보험료가 급증할 수 있어 임의계속가입(36개월)을 비교하세요.'
      },
      nextSlug: 'salary',
      nextLabel: '이직 연봉 실수령액 계산하기 →'
    },
    'vat': {
      title: '부가세 납부·절세 체크',
      lossBadge: '적격증빙 누락 시 매입세액 공제 10% 손실 주의',
      q1Label: '사업자 유형',
      q1Opts: ['일반과세자', '간이과세자', '신규 창업 준비'],
      q2Label: '신고 준비',
      q2Opts: ['세금계산서·카드 정리 완료', '누락 증빙 점검 필요'],
      tips: {
        '일반과세자': '사업용 신용카드·현금영수증(지출증빙) 홈택스 등록 여부를 마감 전 확인하세요.',
        '간이과세자': '연 매출 1억 400만 원 기준과 세금계산서 발급 의무를 먼저 체크하세요.'
      },
      nextSlug: 'loan',
      nextLabel: '사업자금 대출 이자 계산하기 →'
    },
    'electricity': {
      title: '전기요금 누진 구간 돌파 체크',
      lossBadge: '누진 3단계(400kWh+) 진입 시 단가 2배 이상 급등 주의',
      q1Label: '가구 형태',
      q1Opts: ['1~2인 가구', '3~4인 이상 가구', '소형 사무실'],
      q2Label: '절감 포인트',
      q2Opts: ['누진 2~3단계 경계', '한전 복지할인·효율가전'],
      tips: {
        '누진 2~3단계 경계': '월 400kWh 직전에는 대기전력·난방기기 사용을 분산하면 요금 급증을 막을 수 있습니다.',
        'default': '다자녀·출산·대가족·1등급 가전 환급 대상 여부를 함께 확인하세요.'
      },
      nextSlug: 'water-rental',
      nextLabel: '정수기 등 생활 렌탈비 비교하기 →'
    },
    'demolition': {
      title: '철거·원상복구 추가비용 방지 체크',
      lossBadge: '폐기물·보양비 미포함 견적 시 추가금 30%+ 발생 주의',
      q1Label: '공간 유형',
      q1Opts: ['상가·사무실 원상복구', '주거 인테리어 철거'],
      q2Label: '핵심 변수',
      q2Opts: ['폐기물 반출·사다리차', '관리실 보양·야간작업'],
      tips: {
        '상가·사무실 원상복구': '임대차계약서 상 원상복구 범위와 폐기물 처리 확인서 포함 여부를 먼저 고정하세요.',
        'default': '최소 2곳 이상 현장 실측 견적을 비교하면 숨은 추가금을 줄일 수 있습니다.'
      },
      nextSlug: 'moving',
      nextLabel: '이사·운송 비용 함께 계산하기 →'
    },
    'area': {
      title: '평수·전용면적 활용 체크',
      lossBadge: '공급면적·전용면적 혼동 시 이사·인테리어 견적 오차 발생',
      q1Label: '확인 목적',
      q1Opts: ['이사 평수 산정', '도배·장판·인테리어 면적'],
      q2Label: '기준 면적',
      q2Opts: ['전용면적 기준', '공급(계약)면적 기준'],
      tips: {
        '이사 평수 산정': '포장이사는 전용면적(실평수)과 짐량(톤수) 기준으로 견적이 달라집니다.',
        'default': '공급면적과 전용면적 차이를 구분해야 자재·시공비 과다 청구를 막을 수 있습니다.'
      },
      nextSlug: 'moving',
      nextLabel: '평수 기준 포장이사 견적 계산하기 →'
    },
    'tutoring': {
      title: '과외·학습비 시급·월예산 체크',
      lossBadge: '회차·보강 기준 미확정 시 월 수업료 분쟁·과지출 주의',
      q1Label: '수업 형태',
      q1Opts: ['1:1 방문·화상 과외', '그룹·학원 비교'],
      q2Label: '주간 횟수',
      q2Opts: ['주 2회', '주 3회 이상'],
      tips: {
        'default': '월 4주(8회) 기준과 5주차 휴강·보강 규정을 첫 달 전에 확정하면 예산 관리가 정확해집니다.'
      },
      nextSlug: 'salary',
      nextLabel: '월 고정지출 대비 실수령액 보기 →'
    }
  };

  function buildTrackedUrl(rawUrl){
    if(!rawUrl || !location.search) return rawUrl;
    try{
      const src = new URLSearchParams(location.search);
      const keep = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
      const u = new URL(rawUrl, location.href);
      keep.forEach(k => {
        const v = src.get(k);
        if(v && !u.searchParams.has(k)) u.searchParams.set(k, v);
      });
      return u.toString();
    }catch(_){
      return rawUrl;
    }
  }

  function injectPrequal(){
    const m = location.pathname.match(/\/tools\/([^/]+)\//);
    if(!m) return;
    const slug = m[1];
    const cfg = PREQUAL_CONFIG[slug] || {
      title: '내 조건 10초 자가진단 & 절감 포인트',
      lossBadge: '고정비·세금 조건 미확인 시 매달 누수 발생 주의',
      q1Label: '확인 목적',
      q1Opts: ['고정비 절감', '세금·요율 확인'],
      q2Label: '적용 시점',
      q2Opts: ['이번 달 바로', '다음 달 준비'],
      tips: { 'default': '입력한 수치를 기준으로 아래 연관 계산기까지 함께 비교하면 누락되는 고정비를 줄일 수 있습니다.' },
      nextSlug: slug === 'electricity' ? 'vat' : 'salary',
      nextLabel: slug === 'electricity' ? '부가세·사업비 계산기 보기 →' : '연봉 실수령액 계산기 보기 →'
    };

    const panel = document.querySelector('article.panel');
    if(!panel || panel.querySelector('.lc-prequal-card')) return;
    const anchor = panel.querySelector('.out') || panel.querySelector('form#f');
    if(!anchor) return;

    const utmSrc = (() => {
      try { return (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase(); }
      catch (_) { return ''; }
    })();
    const isDaangn = utmSrc.startsWith('daangn');
    if (isDaangn && !window.karrotPixel) {
      (function (w, d) {
        var k = { stub: true, queue: [] };
        k.init = function () { k.queue.push(['init', arguments, Date.now()]); };
        k.track = function () { k.queue.push(['track', arguments, Date.now()]); };
        w.karrotPixel = k;
        var s = d.createElement('script');
        s.async = true;
        s.src = 'https://karrot-pixel.business.daangn.com/karrot-pixel.js';
        var f = d.getElementsByTagName('script')[0];
        f && f.parentNode ? f.parentNode.insertBefore(s, f) : d.head.appendChild(s);
      })(window, document);
      window.karrotPixel.init('1796030731978565001');
      window.karrotPixel.track('ViewPage');
    }

    const blockedOrigin = window.__lcCpaGuard && typeof window.__lcCpaGuard.detectBlockedOrigin === 'function'
      ? window.__lcCpaGuard.detectBlockedOrigin(location.search, document.referrer || '')
      : null;
    const allowBridge = !!(cfg.bridgeUrl && !blockedOrigin);
    const card = document.createElement('section');
    card.className = 'lc-prequal-card';
    card.innerHTML = `
      <div class="lc-trust-badges">
        ${isDaangn ? '<span>✓ 당근 이웃 맞춤 비교</span>' : ''}
        <span>✓ 2026 공시 요율</span>
        <span>✓ 개인정보 미저장</span>
        <span>✓ 10초 진단</span>
      </div>
      <h3>${cfg.title}</h3>
      ${cfg.lossBadge ? `<div class="lc-loss-badge">⚠ ${cfg.lossBadge}</div>` : ''}
      <div class="lc-prequal-grid">
        <div>
          <label>${cfg.q1Label}</label>
          <select class="lc-pq-q1">${cfg.q1Opts.map(o=>`<option value="${o}">${o}</option>`).join('')}</select>
        </div>
        <div>
          <label>${cfg.q2Label}</label>
          <select class="lc-pq-q2">${cfg.q2Opts.map(o=>`<option value="${o}">${o}</option>`).join('')}</select>
        </div>
      </div>
      <div class="lc-prequal-result" aria-live="polite"></div>
      ${cfg.eligibilityNote ? `<div class="lc-prequal-eligibility">기준 안내: ${cfg.eligibilityNote}</div>` : ''}
      <div class="lc-prequal-actions">
        ${allowBridge ? `<a class="btn primary" href="${buildTrackedUrl(cfg.bridgeUrl)}" target="_self" rel="sponsored nofollow noopener noreferrer" data-cpa-bridge="1" data-campaign="${cfg.campaignId || ''}" data-cta="${cfg.campaignId || 'lc_prequal_bridge'}" data-cta-slot="prequal">${cfg.bridgeLabel}</a>` : ''}
        <a class="btn" href="${buildTrackedUrl('../' + cfg.nextSlug + '/')}">${cfg.nextLabel}</a>
        <button type="button" class="lc-copy-btn">진단 결과 복사</button>
        ${navigator.share ? `<button type="button" class="lc-copy-btn lc-share-btn">공유</button>` : ''}
      </div>
    `;
    const q1 = card.querySelector('.lc-pq-q1');
    const q2 = card.querySelector('.lc-pq-q2');
    const res = card.querySelector('.lc-prequal-result');
    const copyBtn = card.querySelector('.lc-copy-btn');
    const shareBtn = card.querySelector('.lc-share-btn');
    const bridgeBtn = card.querySelector('[data-cpa-bridge="1"]');
    if(bridgeBtn){
      bridgeBtn.addEventListener('click', ()=>{
        if(window.karrotPixel){ window.karrotPixel.track('Lead'); }
      });
    }
    function updateTip(){
      const v1 = q1.value;
      const tip = cfg.tips[v1] || cfg.tips['default'];
      res.textContent = `[${v1} · ${q2.value}] ${tip}`;
    }
    q1.addEventListener('change', updateTip);
    q2.addEventListener('change', updateTip);
    copyBtn.addEventListener('click', ()=>{
      const summary = `[생활계산서 ${cfg.title}]\n${res.textContent}\n${location.href}`;
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(summary).then(()=>{
          copyBtn.textContent = '복사 완료 ✓';
          setTimeout(()=>{ copyBtn.textContent = '진단 결과 복사'; }, 1600);
        }).catch(()=>{});
      }
    });
    if(shareBtn){
      shareBtn.addEventListener('click', ()=>{
        navigator.share({title: cfg.title, text: res.textContent, url: location.href}).catch(()=>{});
      });
    }
    updateTip();
    anchor.insertAdjacentElement('afterend', card);
  }

  document.addEventListener('DOMContentLoaded', injectPrequal);
})();
