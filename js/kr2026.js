/* 생활계산서 2026년 기준 공용 산식. 수치마다 공식 출처를 함께 적는다.
   확인일: 2026-12-05 (Asia/Seoul). 값이 바뀌면 이 파일과 tests/kr2026.test.mjs를 함께 고친다. */
(function (root) {
  const SOURCES = {
    incomeTax: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7667',
    earned: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7875',
    card: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7794&mi=2304',
    cardLaw: 'https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1033966649',
    social: 'https://www.4insure.or.kr/pbiz/feii/inscIntroView.do',
    health: 'https://edi.nhis.or.kr/portal/images/popup/20251204_pop01longdesc.html',
    unemployment: 'https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=18736',
    acquisition: 'https://www.law.go.kr/LSW/lsLinkProc.do?joNo=001100&lsNm=%EC%A7%80%EB%B0%A9%EC%84%B8%EB%B2%95&mode=11',
  };
  const CHECKED = '2026-12-05';
  const MIN_WAGE_2026 = 10320;
  // 소득세법 제55조 기본세율(2023년 귀속부터 동일): [상한, 세율, 누진공제]
  const BRACKETS = [
    [14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000], [300000000, 0.38, 19940000], [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000], [Infinity, 0.45, 65940000],
  ];
  function incomeTax(base) {
    const b = Math.max(0, base);
    for (const [cap, r, d] of BRACKETS) if (b <= cap) return { tax: Math.max(0, b * r - d), rate: r };
  }
  // 소득세법 제47조 근로소득공제
  function earnedIncomeDeduction(total) {
    const t = Math.max(0, total); let d;
    if (t <= 5e6) d = t * 0.7;
    else if (t <= 15e6) d = 3.5e6 + (t - 5e6) * 0.4;
    else if (t <= 45e6) d = 7.5e6 + (t - 15e6) * 0.15;
    else if (t <= 1e8) d = 12e6 + (t - 45e6) * 0.05;
    else d = 14.75e6 + (t - 1e8) * 0.02;
    return Math.min(d, 20e6, t);
  }
  // 소득세법 제59조 근로소득세액공제와 한도
  function earnedTaxCredit(calcTax, total) {
    const c = calcTax <= 1.3e6 ? calcTax * 0.55 : 715000 + (calcTax - 1.3e6) * 0.3;
    let lim;
    if (total <= 33e6) lim = 740000;
    else if (total <= 70e6) lim = Math.max(660000, 740000 - (total - 33e6) * 0.008);
    else if (total <= 120e6) lim = Math.max(500000, 660000 - (total - 70e6) / 2);
    else lim = Math.max(200000, 500000 - (total - 120e6) / 2);
    return Math.min(c, lim);
  }
  // 2026년 근로자 부담 4대보험(월). 국민연금 기준소득월액 41만~659만원(2026.7.1~), 장기요양 = 건강보험료 × 0.9448/7.19
  function socialInsurance(monthly) {
    const m = Math.max(0, monthly);
    const pensionBase = Math.min(6590000, Math.max(410000, Math.floor(m / 1000) * 1000));
    const pension = m > 0 ? pensionBase * 0.0475 : 0;
    const health = m * 0.03595;
    const care = health * (0.9448 / 7.19);
    const employment = m * 0.009;
    return { pension, health, care, employment, total: pension + health + care + employment };
  }
  // 월 실수령 근사: 연간 결정세액 ÷ 12 (간이세액표와 차이가 날 수 있음)
  function salaryNet(annual, dependants, monthlyNontax) {
    const m = annual / 12, nt = Math.max(0, Math.min(monthlyNontax, m));
    const taxable = m - nt, ins = socialInsurance(taxable), total = taxable * 12;
    const workIncome = total - earnedIncomeDeduction(total);
    const personal = 1.5e6 * Math.max(1, Math.round(dependants));
    const insDeduct = (ins.pension + ins.health + ins.care + ins.employment) * 12;
    const base = Math.max(0, workIncome - personal - insDeduct);
    const calc = incomeTax(base).tax;
    const decided = Math.max(0, calc - earnedTaxCredit(calc, total));
    const incomeTaxMonthly = decided / 12, localTax = incomeTaxMonthly * 0.1;
    return { gross: m, ins, incomeTaxMonthly, localTax, net: m - ins.total - incomeTaxMonthly - localTax, base };
  }
  // 고용보험법 제46조, 시행령 제68조: 2026.1.1 이후 이직자 상한 68,100원, 하한 = 최저임금 × 소정근로시간 × 80%
  function unemploymentDaily(avgMonthlyWage, hoursPerDay) {
    const h = Math.min(8, Math.max(1, hoursPerDay || 8));
    const floor = MIN_WAGE_2026 * h * 0.8;
    const raw = (avgMonthlyWage / 30) * 0.6;
    return { daily: Math.min(68100, Math.max(floor, raw)), floor, cap: 68100 };
  }
  // 조세특례제한법 제126조의2: 총급여 25% 최저사용금액은 신용카드분부터 차감, 신용 15%·체크/현금 30%, 기본한도(자녀 없음)
  function cardDeduction(total, credit, debit) {
    const min = total * 0.25; let c = Math.max(0, credit), d = Math.max(0, debit);
    const fromC = Math.min(c, min); c -= fromC; d = Math.max(0, d - (min - fromC));
    const raw = c * 0.15 + d * 0.3;
    const limit = total <= 70e6 ? 3e6 : 2.5e6;
    return { deduction: Math.min(raw, limit), raw, limit, threshold: min };
  }
  // 월세 세액공제: 총급여 5,500만원 이하 17%, 8,000만원 이하 15%, 연 1,000만원 한도
  function rentCredit(total, rentYear) {
    const r = total <= 55e6 ? 0.17 : (total <= 80e6 ? 0.15 : 0);
    return { credit: Math.round(Math.min(1e7, Math.max(0, rentYear)) * r), rate: r };
  }
  // 지방세법 제11조 주택 유상취득. count>=3 → 12%, count===2 → 8%(조정대상지역 가정)
  function acquisitionTax(price, count, over85) {
    let r;
    if (count >= 3) r = 0.12; else if (count === 2) r = 0.08;
    else if (price <= 6e8) r = 0.01; else if (price <= 9e8) r = Math.round((price * 2 / 3e8 - 3) * 10000) / 1e6; else r = 0.03;
    const heavy = count >= 2;
    const edu = heavy ? 0.004 : r * 0.1;
    const rural = over85 ? (count >= 3 ? 0.01 : (count === 2 ? 0.006 : 0.002)) : 0;
    return { rate: r, edu, rural, total: price * (r + edu + rural) };
  }
  // Mifflin-St Jeor(1990): 남 +5, 여 -161
  function bmr(sex, kg, cm, age) { return 10 * kg + 6.25 * cm - 5 * age + (sex === 2 ? -161 : 5); }
  const api = { SOURCES, CHECKED, MIN_WAGE_2026, BRACKETS, incomeTax, earnedIncomeDeduction, earnedTaxCredit, socialInsurance, salaryNet, unemploymentDaily, cardDeduction, rentCredit, acquisitionTax, bmr };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.KR2026 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
