/* B2B 자동견적 데모 & 249,000원 도입 ROI 회수기간 계산 모듈 (V3.1 · 2026-12-22) */

export const SAMPLE_PRICE_TABLE = {
  basePerPyeongWon: 16000,
  deepPerPyeongWon: 19500,
  windowExtraWon: 48000,
  maxAutoAreaPyeong: 60,
};

export const REFERENCE_QUOTES_3 = [
  { id: 'REF-01', label: '기존 정상 견적 1 (18평 · 기본 · 추가없음)', input: { areaPyeong: 18, tier: 'basic', extra: 'none' }, expectedWon: 288000 },
  { id: 'REF-02', label: '기존 정상 견적 2 (24평 · 기본 · 추가없음)', input: { areaPyeong: 24, tier: 'basic', extra: 'none' }, expectedWon: 384000 },
  { id: 'REF-03', label: '기존 정상 견적 3 (32평 · 심화 · 유리창추가)', input: { areaPyeong: 32, tier: 'deep', extra: 'window' }, expectedWon: 672000 },
];

export function calcSampleQuote({ areaPyeong = 24, tier = 'basic', extra = 'none' } = {}) {
  const area = Number(areaPyeong);
  if (!Number.isFinite(area) || area <= 0) {
    return { status: 'invalid', reason: '평수는 1 이상 숫자로 입력해 주세요.', totalWon: null };
  }
  if (area > SAMPLE_PRICE_TABLE.maxAutoAreaPyeong || extra === 'special_hazard') {
    return {
      status: 'manual_consult',
      reason: area > SAMPLE_PRICE_TABLE.maxAutoAreaPyeong
        ? '60평 초과 대형 현장은 현장 조건 편차가 커서 담당자 직접 상담으로 분기합니다.'
        : '특수 오염·철거 병행 현장은 사진 확인 후 담당자 직접 상담으로 분기합니다.',
      totalWon: null,
    };
  }
  const unit = tier === 'deep' ? SAMPLE_PRICE_TABLE.deepPerPyeongWon : SAMPLE_PRICE_TABLE.basePerPyeongWon;
  const extraWon = extra === 'window' ? SAMPLE_PRICE_TABLE.windowExtraWon : 0;
  const totalWon = Math.round(area * unit + extraWon);
  return {
    status: 'ok',
    areaPyeong: area,
    unitWon: unit,
    extraWon,
    totalWon,
  };
}

export function verifyReferenceQuotes3() {
  return REFERENCE_QUOTES_3.map((ref) => {
    const actual = calcSampleQuote(ref.input);
    const diffWon = actual.status === 'ok' ? actual.totalWon - ref.expectedWon : null;
    return {
      ...ref,
      actualWon: actual.totalWon,
      diffWon,
      matched: actual.status === 'ok' && diffWon === 0,
    };
  });
}

export function calcQuoteRoi({
  monthlyQuotes = 60,
  minsPerQuote = 15,
  hourlyWageWon = 20000,
  buildCostWon = 249000,
} = {}) {
  const q = Math.max(0, Number(monthlyQuotes) || 0);
  const m = Math.max(0, Number(minsPerQuote) || 0);
  const w = Math.max(0, Number(hourlyWageWon) || 0);
  const cost = Math.max(1, Number(buildCostWon) || 249000);

  const monthlyHours = (q * m) / 60;
  const monthlyLaborLossWon = Math.round(monthlyHours * w);
  const annualLaborLossWon = monthlyLaborLossWon * 12;
  const disqualified = q < 10;
  const paybackMonths = monthlyLaborLossWon > 0 ? Number((cost / monthlyLaborLossWon).toFixed(2)) : null;
  const paybackDays = monthlyLaborLossWon > 0 ? Math.ceil((cost / monthlyLaborLossWon) * 30) : null;
  const netFirstYearSavingWon = annualLaborLossWon - cost;

  return {
    monthlyQuotes: q,
    minsPerQuote: m,
    hourlyWageWon: w,
    buildCostWon: cost,
    monthlyHours: Number(monthlyHours.toFixed(1)),
    monthlyLaborLossWon,
    annualLaborLossWon,
    paybackMonths,
    paybackDays,
    netFirstYearSavingWon,
    disqualified,
    recommendation: disqualified
      ? '월 견적 10건 미만은 엑셀 수작업 유지가 더 유리하므로 자동견적 구축을 권장하지 않습니다.'
      : `현재 수작업 인건비 손실은 월 ${monthlyLaborLossWon.toLocaleString('ko-KR')}원이며, 일회 구축비 ${cost.toLocaleString('ko-KR')}원은 약 ${paybackDays}일(${paybackMonths}개월) 내 회수되는 구조입니다.`,
  };
}
