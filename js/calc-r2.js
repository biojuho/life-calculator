/* 생활계산서 r2 신규 계산기 공용 함수. 근거·확인일은 SOURCES 참고. */
(function (root) {
  const CHECKED = '2026-12-05';
  const SOURCES = {
    interestTax: 'https://www.law.go.kr/법령/소득세법/제129조',
    localTax: 'https://www.law.go.kr/법령/지방세법/제103조의13',
    holidaysRule: 'https://www.law.go.kr/법령/관공서의공휴일에관한규정',
    holidays2026: 'https://www.kasa.go.kr/prog/bbsArticle/BBSMSTR_000000000010/view.do?bbsId=B000000000010&nttId=B000000001860Pe2zT3',
    holidayLaborConst: 'https://www.gov.kr/portal/ntnadmNews/4732472',
  };
  // 이자소득세 14% + 지방소득세(소득세의 10%) 1.4% = 15.4%
  const TAX = { normal: 0.14, none: 0 };
  const floor10 = (x) => Math.floor(x / 10) * 10;
  function interestTax(interest, kind) {
    const r = TAX[kind] ?? TAX.normal;
    const nat = floor10(interest * r);
    const local = floor10(nat * 0.1);
    return { nat, local, total: nat + local };
  }
  // 정기적금(매월 같은 날 같은 금액, 단리): 이자 = 월납입액 × 연이율/12 × n(n+1)/2
  function savingsInterest({ monthly, ratePct, months, tax = 'normal' }) {
    const principal = monthly * months;
    const interest = Math.round(monthly * (ratePct / 100) / 12 * months * (months + 1) / 2);
    const t = interestTax(interest, tax);
    return { principal, interest, tax: t.total, taxNat: t.nat, taxLocal: t.local, net: principal + interest - t.total };
  }
  // 정기예금: 단리 P×r×m/12, 월복리 P×((1+r/12)^m − 1)
  function depositInterest({ principal, ratePct, months, compound = 'simple', tax = 'normal' }) {
    const r = ratePct / 100;
    const interest = Math.round(compound === 'monthly' ? principal * (Math.pow(1 + r / 12, months) - 1) : principal * r * months / 12);
    const t = interestTax(interest, tax);
    return { principal, interest, tax: t.total, taxNat: t.nat, taxLocal: t.local, net: principal + interest - t.total };
  }
  // 날짜 유틸(UTC 자정 기준으로 시간대 영향 제거)
  const D = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const S = (dt) => dt.toISOString().slice(0, 10);
  const addDays = (s, n) => { const t = D(s); t.setUTCDate(t.getUTCDate() + n); return S(t); };
  const diffDays = (a, b) => Math.round((D(b) - D(a)) / 86400000);
  function addMonths(s, n) {
    const t = D(s); const day = t.getUTCDate();
    t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() + n);
    const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    t.setUTCDate(Math.min(day, last)); return S(t);
  }
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const weekday = (s) => WD[D(s).getUTCDay()];
  // 2026년 관공서 공휴일 중 평일·토요일에 걸린 날과 대체공휴일(일요일 자체는 주말로 처리)
  const HOLIDAYS_2026 = {
    '2026-01-01': '1월 1일', '2026-02-16': '설날 전날', '2026-02-17': '설날', '2026-02-18': '설날 다음 날',
    '2026-03-01': '3·1절', '2026-03-02': '대체공휴일(3·1절)', '2026-05-01': '노동절', '2026-05-05': '어린이날',
    '2026-05-24': '부처님 오신 날', '2026-05-25': '대체공휴일(부처님 오신 날)', '2026-06-03': '전국동시지방선거일',
    '2026-06-06': '현충일', '2026-07-17': '제헌절', '2026-08-15': '광복절', '2026-08-17': '대체공휴일(광복절)',
    '2026-09-24': '추석 전날', '2026-09-25': '추석', '2026-09-26': '추석 다음 날', '2026-10-03': '개천절',
    '2026-10-05': '대체공휴일(개천절)', '2026-10-09': '한글날', '2026-12-25': '기독탄신일',
  };
  const isBusinessDay = (s) => { const w = D(s).getUTCDay(); return w !== 0 && w !== 6 && !HOLIDAYS_2026[s]; };
  function businessDays(start, end) {
    if (diffDays(start, end) < 0) [start, end] = [end, start];
    let n = 0, hol = []; for (let s = start; diffDays(s, end) >= 0; s = addDays(s, 1)) {
      if (isBusinessDay(s)) n++; else if (HOLIDAYS_2026[s] && ![0, 6].includes(D(s).getUTCDay())) hol.push(s);
    }
    return { days: n, calendar: diffDays(start, end) + 1, holidaysOnWeekdays: hol };
  }
  function addBusinessDays(start, n) { let s = start, k = 0; while (k < n) { s = addDays(s, 1); if (isBusinessDay(s)) k++; } return s; }
  const inRange2026 = (s) => s >= '2026-01-01' && s <= '2026-12-31';
  // 기념일: 시작일을 1일째로 센다(백일 = 시작일 + 99일)
  function anniversaries(start) {
    const out = [100, 200, 300, 500, 1000, 2000, 3000].map((n) => ({ label: `${n}일`, date: addDays(start, n - 1) }));
    [1, 2, 3, 5, 10].forEach((y) => out.push({ label: `${y}주년`, date: addMonths(start, 12 * y) }));
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  // 출산 예정일(네겔레 법칙): 마지막 생리 시작일 + 280일, 주기가 28일보다 길거나 짧으면 그 차이만큼 보정
  function dueDate(lmp, cycle = 28, today) {
    const due = addDays(lmp, 280 + (cycle - 28));
    const out = { due, weekday: weekday(due) };
    if (today) { const g = diffDays(lmp, today) - (cycle - 28); out.weeks = Math.floor(g / 7); out.days = g % 7; out.left = diffDays(today, due); }
    return out;
  }
  // 학점: 학교마다 등급 점수가 다를 수 있어 4.5·4.3 대표 기준만 제공, P/F 과목은 제외
  const SCALES = {
    '4.5': { 'A+': 4.5, 'A0': 4.0, 'B+': 3.5, 'B0': 3.0, 'C+': 2.5, 'C0': 2.0, 'D+': 1.5, 'D0': 1.0, 'F': 0 },
    '4.3': { 'A+': 4.3, 'A0': 4.0, 'A-': 3.7, 'B+': 3.3, 'B0': 3.0, 'B-': 2.7, 'C+': 2.3, 'C0': 2.0, 'C-': 1.7, 'D+': 1.3, 'D0': 1.0, 'D-': 0.7, 'F': 0 },
  };
  function gpa(courses, scale = '4.5') {
    const map = SCALES[scale]; let cr = 0, pts = 0;
    for (const c of courses) { if (!(c.grade in map) || !(c.credit > 0)) continue; cr += c.credit; pts += c.credit * map[c.grade]; }
    const g = cr ? Math.floor((pts / cr) * 100 + 1e-9) / 100 : 0;
    return { credits: cr, gpa: g, points: Math.round(pts * 10) / 10 };
  }
  const api = { CHECKED, SOURCES, interestTax, savingsInterest, depositInterest, addDays, diffDays, addMonths, weekday,
    HOLIDAYS_2026, isBusinessDay, businessDays, addBusinessDays, inRange2026, anniversaries, dueDate, SCALES, gpa };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CALCR2 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
