/* 생활계산서 고수익 CPA 2단계 사전자격 & 신뢰 배지 위젯 (166개 니치 실측 반영) */
(function(){
  const PREQUAL_CONFIG = {
    'car-lease': {
      title: '내 조건 맞춤 차량 비용 체크 (2단계)',
      q1Label: '이용 목적',
      q1Opts: ['개인 출퇴근', '개인사업자(비용처리)', '법인'],
      q2Label: '예상 연간 주행거리',
      q2Opts: ['1만km 이하', '1~2만km', '2만km 이상'],
      tips: {
        '개인사업자(비용처리)': '사업자 경비 처리(연 1,500만 원 한도)와 부가세 환급(경차·9인승+) 여부를 꼭 함께 비교하세요.',
        '법인': '법인 임직원 전용보험 가입 및 운행일지 기준을 확인하면 절세 폭이 커집니다.',
        'default': '선수금·만기 인수금·보험료를 합산한 36~48개월 총지출 기준으로 비교하는 것이 유리합니다.'
      },
      nextSlug: 'loan',
      nextLabel: '할부 금리·이자 함께 계산하기 →',
      bridgeUrl: 'https://biojuho.github.io/joolife-go/go/autolease/',
      bridgeLabel: '내 조건으로 장기렌트·리스 무료 비교하기 →'
    },
    'internet': {
      title: '인터넷 약정·현금 지원금 10초 체크',
      q1Label: '현재 이용 기간',
      q1Opts: ['3년 약정 만료(또는 임박)', '1~2년 이용 중', '신규 설치'],
      q2Label: '희망 결합',
      q2Opts: ['인터넷 + TV 결합', '인터넷 단독'],
      tips: {
        '3년 약정 만료(또는 임박)': '약정 만료 시 타사 이동이나 재약정 조건에 따라 최대 현금 지원금 차이가 큽니다.',
        'default': '위약금 조회 후 지원금과 차액을 먼저 비교해 보세요.'
      },
      nextSlug: 'internet-contract',
      nextLabel: '해지 위약금 먼저 계산하기 →',
      bridgeUrl: 'https://biojuho.github.io/joolife-go/go/internet/',
      bridgeLabel: '약정 만료 최대 사은품·현금 혜택 확인하기 →'
    },
    'internet-contract': {
      title: '인터넷 갈아타기 실익 10초 체크',
      q1Label: '위약금 vs 지원금',
      q1Opts: ['위약금이 20만 원 이하', '약정 만료 3개월 이내', '잘 모르겠음'],
      q2Label: '희망 상품',
      q2Opts: ['500M + TV', '100M/500M 단독'],
      tips: {
        '약정 만료 3개월 이내': '만료 직전에는 위약금 부담이 작아 순수 지원금 수령액이 크게 늘어납니다.',
        'default': '계산된 위약금보다 사은품 총액이 크면 갈아타기가 유리합니다.'
      },
      nextSlug: 'internet',
      nextLabel: '월 인터넷 요금 비교하기 →',
      bridgeUrl: 'https://biojuho.github.io/joolife-go/go/internet/',
      bridgeLabel: '약정 만료 최대 사은품·현금 혜택 확인하기 →'
    },
    'moving': {
      title: '포장이사 추가요금 방지 10초 체크',
      q1Label: '이사 평수',
      q1Opts: ['20평대 이하', '30평대', '40평대 이상'],
      q2Label: '예상 일정',
      q2Opts: ['손 없는 날·주말', '평일 이사'],
      tips: {
        '손 없는 날·주말': '성수기·주말은 최소 2~3곳 이상 견적을 받아 사다리차·에어컨 탈부착 비용을 먼저 고정하세요.',
        'default': '계약서 내 추가 인건비·폐기물 처리 기준을 미리 체크하면 당일 추가금을 막을 수 있습니다.'
      },
      nextSlug: 'area',
      nextLabel: '평수·제곱미터 환산하기 →',
      bridgeUrl: 'https://biojuho.github.io/joolife-go/go/isabang/',
      bridgeLabel: '포장이사 우수업체 무료 비교 견적 받기 →'
    },
    'salary': {
      title: '연봉·세금 환급 가능성 빠른 체크',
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
    }
  };

  function injectPrequal(){
    const m = location.pathname.match(/\/tools\/([^/]+)\//);
    if(!m) return;
    const slug = m[1];
    const cfg = PREQUAL_CONFIG[slug] || {
      title: '내 조건 10초 자가진단 & 절감 포인트',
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

    const card = document.createElement('section');
    card.className = 'lc-prequal-card';
    card.innerHTML = `
      <div class="lc-trust-badges">
        <span>✓ 2026 공시 요율</span>
        <span>✓ 개인정보 미저장</span>
        <span>✓ 10초 무료 진단</span>
      </div>
      <h3>${cfg.title}</h3>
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
      <div class="lc-prequal-result"></div>
      <div class="lc-prequal-actions">
        ${cfg.bridgeUrl ? `<a class="btn primary" href="${cfg.bridgeUrl}" target="_blank" rel="sponsored nofollow noopener noreferrer" data-cpa-bridge="1">${cfg.bridgeLabel}</a>` : ''}
        <a class="btn" href="../${cfg.nextSlug}/">${cfg.nextLabel}</a>
      </div>
    `;
    const q1 = card.querySelector('.lc-pq-q1');
    const q2 = card.querySelector('.lc-pq-q2');
    const res = card.querySelector('.lc-prequal-result');
    function updateTip(){
      const v1 = q1.value;
      const tip = cfg.tips[v1] || cfg.tips['default'];
      res.textContent = `[${v1} · ${q2.value}] ${tip}`;
    }
    q1.addEventListener('change', updateTip);
    q2.addEventListener('change', updateTip);
    updateTip();
    anchor.insertAdjacentElement('afterend', card);
  }

  document.addEventListener('DOMContentLoaded', injectPrequal);
})();
