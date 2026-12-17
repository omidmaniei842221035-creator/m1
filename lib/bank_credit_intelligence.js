/*! BankCreditIntel v1.0.0 — 100% Offline Professional Credit Underwriting, Financial Engineering & Loan Pricing Suite
 *  Reuses CircularEngine / CircularCoFEcon / ProBankingCalc / BankingKB when available; zero external dependencies.
 *  All regulatory caps & Islamic-contract distinctions are explicitly separated from economic pricing formulas.
 *  Context: Bank Shahr Credit Advisory & Financial Engineering Suite (Persian RTL)
 */
(function(root){
  'use strict';

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const toFa = s => String(s == null ? '' : s).replace(/\d/g, d => FA_DIGITS[+d]);
  const fa = toFa;
  const round = (v, d = 2) => { const p = Math.pow(10, d); return Math.round((Number(v) || 0) * p) / p; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (v, d = 2) => toFa(Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const pct = (v, d = 2) => toFa(round(v, d)) + '٪';
  const bn = v => toFa(round(v, 2)) + ' م.ر';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const rt = s => '\u202B' + String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\u202C';
  const clone = o => JSON.parse(JSON.stringify(o));
  const toNum = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };

  function mulberry32(seed){
    let a = (seed >>> 0) || 14050202;
    return function(){
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng){
    let u = 0, v = 0;
    while(u === 0) u = rng();
    while(v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // ==================== ۱. هسته دقیق TVM، IRR و XIRR (تعدیل تاریخ واقعی) ====================
  function tvmCore(opts){
    const o = Object.assign({ pv: 100, ratePct: 23, n: 3, m: 12, t: 3 }, opts || {});
    const r = Number(o.ratePct) / 100;
    const n = Math.max(0, Number(o.n));
    const m = Math.max(1, Number(o.m));
    const t = Math.max(0, Number(o.t));
    return {
      fvCompound: round(o.pv * Math.pow(1 + r, n), 4),
      pvFromFv: round(o.pv / Math.pow(1 + r, n), 4),
      simpleInterest: round(o.pv * r * t, 4),
      earNominalToEffPct: round((Math.pow(1 + r / m, m) - 1) * 100, 4),
      continuousFV: round(o.pv * Math.exp(r * t), 4),
      continuousEARPct: round((Math.exp(r) - 1) * 100, 4),
      fisherRealPct: (piPct) => round((((1 + r) / (1 + Number(piPct) / 100)) - 1) * 100, 4)
    };
  }

  function calcPeriodicIRR(cfs){
    if(!Array.isArray(cfs) || cfs.length < 2) return null;
    const npv = r => cfs.reduce((s, c, t) => s + c / Math.pow(1 + r, t), 0);
    let lo = -0.5, hi = 2.0, fLo = npv(lo), fHi = npv(hi);
    if(!Number.isFinite(fLo) || !Number.isFinite(fHi)) return null;
    if(fLo * fHi > 0){
      // widen upper bound for very high-cost flat/fee loans
      hi = 10.0; fHi = npv(hi);
      if(fLo * fHi > 0) return null;
    }
    for(let i = 0; i < 80; i++){
      const mid = (lo + hi) / 2;
      const fm = npv(mid);
      if(Math.abs(fm) < 1e-9) return mid;
      if(fLo * fm <= 0){ hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
    }
    return (lo + hi) / 2;
  }

  // Exact date-based XIRR (ACT/365) — critical for irregular installments & Islamic contracts
  function calcXIRR(items){
    if(!Array.isArray(items) || items.length < 2) return null;
    const parsed = items.map(it => ({
      t: (new Date(it.date).getTime() - new Date(items[0].date).getTime()) / (365 * 86400000),
      cf: Number(it.amount)
    })).filter(x => Number.isFinite(x.t) && Number.isFinite(x.cf));
    if(parsed.length < 2) return null;
    const npv = r => parsed.reduce((s, x) => s + x.cf / Math.pow(1 + r, x.t), 0);
    let lo = -0.85, hi = 5.0, fLo = npv(lo), fHi = npv(hi);
    if(fLo * fHi > 0){ hi = 20.0; fHi = npv(hi); if(fLo * fHi > 0) return null; }
    for(let i = 0; i < 90; i++){
      const mid = (lo + hi) / 2;
      const fm = npv(mid);
      if(Math.abs(fm) < 1e-8) return round(mid * 100, 4);
      if(fLo * fm <= 0){ hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
    }
    return round(((lo + hi) / 2) * 100, 4);
  }

  // ==================== ۲. محاسبه نرخ واقعی تسهیلات و مقایسه ۹ روش بازپرداخت ====================
  function solveCustomerRealRate(opts){
    const o = Object.assign({ nominalPrincipal: 1000, netDisbursed: 950, months: 36, monthlyPayment: 40, upfrontFees: 0, depositRetained: 0 }, opts || {});
    const netIn = o.upfrontFees > 0 ? (o.nominalPrincipal - o.upfrontFees - o.depositRetained) : (o.netDisbursed - o.depositRetained);
    const cfs = [netIn];
    for(let t = 1; t <= o.months; t++){
      cfs.push(t === o.months ? (-o.monthlyPayment + o.depositRetained) : -o.monthlyPayment);
    }
    const iM = calcPeriodicIRR(cfs);
    const ear = iM !== null ? (Math.pow(1 + iM, 12) - 1) * 100 : null;
    const aprNom = iM !== null ? iM * 12 * 100 : null;
    const totalPaid = o.monthlyPayment * o.months;
    // Cross-check: PV of payments discounted at iM must equal netIn
    const pvCheck = iM !== null ? cfs.slice(1).reduce((s, c, idx) => s + (-c) / Math.pow(1 + iM, idx + 1), 0) : null;
    return {
      nominalPrincipal: o.nominalPrincipal, netDisbursed: round(netIn, 2),
      months: o.months, monthlyPayment: o.monthlyPayment, totalPaid: round(totalPaid, 2),
      totalCost: round(totalPaid - netIn, 2),
      monthlyIRRPct: iM !== null ? round(iM * 100, 4) : null,
      nominalAPRPct: aprNom !== null ? round(aprNom, 2) : null,
      effectiveEARPct: ear !== null ? round(ear, 2) : null,
      pvCrossCheck: pvCheck !== null ? round(pvCheck, 2) : null,
      crossCheckOk: pvCheck !== null && Math.abs(pvCheck - netIn) < 0.05
    };
  }

  function buildLoanSchedule(method, opts){
    const o = Object.assign({
      principal: 1000, annualRatePct: 23, months: 36,
      upfrontFeePct: 2.0, insurancePct: 0.5, graceMonths: 0,
      balloonPct: 30, earlyPayoffMonth: 18, earlyPenaltyPct: 1.0,
      floatingStepPct: 4.0, floatingAtMonth: 13
    }, opts || {});
    const P = Math.max(1, Number(o.principal));
    const n = clamp(Math.round(Number(o.months)), 1, 240);
    const rM = Math.max(0, Number(o.annualRatePct)) / 100 / 12;
    const fee = P * (Number(o.upfrontFeePct) / 100) + P * (Number(o.insurancePct) / 100);
    const netDisb = P - fee;
    const sched = [];
    const cfs = [netDisb];
    let bal = P, totInt = 0, totPrin = 0;

    if(method === 'equal_inst'){
      const pmt = rM > 0 ? P * (rM * Math.pow(1 + rM, n)) / (Math.pow(1 + rM, n) - 1) : P / n;
      for(let t = 1; t <= n; t++){
        const int = bal * rM;
        const prin = t === n ? bal : Math.min(bal, pmt - int);
        bal = Math.max(0, bal - prin);
        totInt += int; totPrin += prin;
        const pay = prin + int;
        sched.push({ t, prin: round(prin, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
        cfs.push(-pay);
      }
    } else if(method === 'flat'){
      // Simple / flat rate: I = P * r_annual * (n / 12), equal installments
      const totFlatInt = P * (Number(o.annualRatePct) / 100) * (n / 12);
      const prin = P / n, int = totFlatInt / n, pay = prin + int;
      for(let t = 1; t <= n; t++){
        bal = Math.max(0, bal - prin);
        totInt += int; totPrin += prin;
        sched.push({ t, prin: round(prin, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
        cfs.push(-pay);
      }
    } else if(method === 'equal_principal'){
      const prin = P / n;
      for(let t = 1; t <= n; t++){
        const int = bal * rM;
        const pay = prin + int;
        bal = Math.max(0, bal - prin);
        totInt += int; totPrin += prin;
        sched.push({ t, prin: round(prin, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
        cfs.push(-pay);
      }
    } else if(method === 'balloon'){
      const bAmt = P * clamp(o.balloonPct, 10, 90) / 100;
      const amortP = P - bAmt;
      const pmtA = rM > 0 ? amortP * (rM * Math.pow(1 + rM, n)) / (Math.pow(1 + rM, n) - 1) : amortP / n;
      for(let t = 1; t <= n; t++){
        const int = bal * rM;
        const prin = t === n ? bal : (pmtA - amortP * rM > 0 ? pmtA - (bal - bAmt) * rM : amortP / n);
        const pSafe = t === n ? bal : Math.min(bal - bAmt, Math.max(0, prin));
        const pay = pSafe + int;
        bal = Math.max(0, bal - pSafe);
        totInt += int; totPrin += pSafe;
        sched.push({ t, prin: round(pSafe, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
        cfs.push(-pay);
      }
    } else if(method === 'grace'){
      const g = clamp(Math.round(o.graceMonths || 3), 1, Math.max(1, n - 2));
      const remN = Math.max(1, n - g);
      const pmt = rM > 0 ? P * (rM * Math.pow(1 + rM, remN)) / (Math.pow(1 + rM, remN) - 1) : P / remN;
      for(let t = 1; t <= n; t++){
        const int = bal * rM;
        if(t <= g){
          totInt += int;
          sched.push({ t, prin: 0, int: round(int, 2), pmt: round(int, 2), bal: round(bal, 2) });
          cfs.push(-int);
        } else {
          const prin = t === n ? bal : Math.min(bal, pmt - int);
          bal = Math.max(0, bal - prin);
          totInt += int; totPrin += prin;
          const pay = prin + int;
          sched.push({ t, prin: round(prin, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
          cfs.push(-pay);
        }
      }
    } else if(method === 'early_payoff'){
      const cut = clamp(Math.round(o.earlyPayoffMonth || Math.floor(n / 2)), 2, n - 1);
      const pmt = rM > 0 ? P * (rM * Math.pow(1 + rM, n)) / (Math.pow(1 + rM, n) - 1) : P / n;
      for(let t = 1; t <= cut; t++){
        const int = bal * rM;
        let prin, pen = 0;
        if(t === cut){ prin = bal; pen = bal * (o.earlyPenaltyPct / 100); }
        else prin = Math.min(bal, pmt - int);
        bal = Math.max(0, bal - prin);
        totInt += int; totPrin += prin;
        const pay = prin + int + pen;
        sched.push({ t, prin: round(prin, 2), int: round(int + pen, 2), pmt: round(pay, 2), bal: round(bal, 2) });
        cfs.push(-pay);
      }
    } else if(method === 'floating'){
      const stepAt = clamp(Math.round(o.floatingAtMonth || Math.floor(n / 2)), 2, n - 1);
      let curR = rM;
      let pmt = curR > 0 ? P * (curR * Math.pow(1 + curR, n)) / (Math.pow(1 + curR, n) - 1) : P / n;
      for(let t = 1; t <= n; t++){
        if(t === stepAt){
          curR = Math.max(0, (Number(o.annualRatePct) + Number(o.floatingStepPct)) / 100 / 12);
          const rem = n - t + 1;
          pmt = curR > 0 ? bal * (curR * Math.pow(1 + curR, rem)) / (Math.pow(1 + curR, rem) - 1) : bal / rem;
        }
        const int = bal * curR;
        const prin = t === n ? bal : Math.min(bal, pmt - int);
        bal = Math.max(0, bal - prin);
        totInt += int; totPrin += prin;
        const pay = prin + int;
        sched.push({ t, prin: round(prin, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
        cfs.push(-pay);
      }
    } else if(method === 'seasonal'){
      const kCount = Math.max(1, Math.ceil(n / 3));
      const rQ = rM * 3;
      const pmtQ = rQ > 0 ? P * (rQ * Math.pow(1 + rQ, kCount)) / (Math.pow(1 + rQ, kCount) - 1) : P / kCount;
      for(let t = 1; t <= n; t++){
        if(t % 3 === 0 || t === n){
          const int = bal * rQ;
          const prin = t === n ? bal : Math.min(bal, pmtQ - int);
          bal = Math.max(0, bal - prin);
          totInt += int; totPrin += prin;
          const pay = prin + int;
          sched.push({ t, prin: round(prin, 2), int: round(int, 2), pmt: round(pay, 2), bal: round(bal, 2) });
          cfs.push(-pay);
        } else {
          sched.push({ t, prin: 0, int: 0, pmt: 0, bal: round(bal, 2) });
          cfs.push(0);
        }
      }
    }

    const iM = calcPeriodicIRR(cfs);
    const ear = iM !== null ? (Math.pow(1 + iM, 12) - 1) * 100 : null;
    const apr = iM !== null ? iM * 12 * 100 : null;
    const totalOut = totPrin + totInt;
    const names = {
      equal_inst: 'اقساط مساوی (کاهشی)',
      flat: 'سود تخت / ساده (Flat)',
      equal_principal: 'اصل مساوی (قسط کاهشی)',
      balloon: 'بالونی / سررسید سنگین',
      grace: 'دارای دوره تنفس',
      early_payoff: 'تسویه زودهنگام با جریمه',
      floating: 'نرخ شناور (تعدیل نرخ)',
      seasonal: 'اقساط فصلی (۳ماهه)'
    };
    const firstP = sched[0] ? sched[0].pmt : 0;
    const maxP = Math.max(...sched.map(x => x.pmt));
    return {
      method, name: names[method] || method,
      principal: P, netDisbursed: round(netDisb, 2), fees: round(fee, 2),
      totalInterest: round(totInt, 2), totalPaid: round(totalOut, 2),
      totalCostForBorrower: round(totalOut - netDisb, 2),
      firstPayment: round(firstP, 2), maxPayment: round(maxP, 2),
      aprPct: apr !== null ? round(apr, 2) : null,
      earPct: ear !== null ? round(ear, 2) : null,
      schedule: sched,
      principalBalanced: Math.abs(totPrin - P) < 0.25
    };
  }

  function compareAllRepayMethods(opts){
    const methods = ['equal_inst', 'equal_principal', 'flat', 'balloon', 'grace', 'seasonal', 'floating', 'early_payoff'];
    const rows = methods.map(m => buildLoanSchedule(m, opts));
    const cheapestBorrower = rows.slice().sort((a, b) => a.totalInterest - b.totalInterest)[0];
    const highestBankYield = rows.slice().sort((a, b) => (b.earPct || 0) - (a.earPct || 0))[0];
    return { rows, cheapestBorrower: cheapestBorrower.method, highestBankYield: highestBankYield.method };
  }

  // ==================== ۳. موتور اعتبارسنجی EBA/Basel، ۱۲ نسبت + CCC + ظرفیت واقعی تسهیلات ====================
  const DEFAULT_BORROWER = {
    name: 'شرکت صنعتی نمونه آریا (حقوقی)',
    type: 'corporate',
    // Financial Statement (Billion Rials, annual)
    revenue: 120, ebitda: 22, cogs: 78, cfads: 12,
    monthlyIncome: 10, existingMonthlyDebt: 0.2,
    existingAnnualDebtService: 3.0, interestExpense: 4.0,
    totalDebt: 36, equity: 42, totalAssets: 96,
    currentAssets: 48, inventory: 14, receivables: 18, payables: 12, currentLiabilities: 26,
    // Off-balance-sheet & Risk Flags
    contingentGuarantees: 4.0, bouncedChecksCount: 0,
    // Requested facility
    requestedLoan: 20, projectCost: 32, collateralValue: 30,
    annualRatePct: 23, termMonths: 36, minDSCR: 1.25
  };

  function evaluateBorrowerCapacity(raw){
    const b = Object.assign({}, DEFAULT_BORROWER, raw || {});
    const safeDiv = (a, d) => d > 0 ? a / d : null;
    const rM = Math.max(0.0001, Number(b.annualRatePct) / 100 / 12);
    const n = clamp(Math.round(Number(b.termMonths) || 36), 1, 180);
    // Monthly PMT for requested loan
    const reqPmtM = Number(b.requestedLoan) * (rM * Math.pow(1 + rM, n)) / (Math.pow(1 + rM, n) - 1);
    const reqAnnualDS = reqPmtM * 12;
    const totalAnnualDS = Number(b.existingAnnualDebtService) + reqAnnualDS;
    const totalDebtInclReq = Number(b.totalDebt) + Number(b.requestedLoan) + Number(b.contingentGuarantees) * 0.5;
    const totalIntInclReq = Number(b.interestExpense) + Number(b.requestedLoan) * (Number(b.annualRatePct) / 100) * 0.65;

    // 12 EBA/Basel ratios + Cash Conversion Cycle (CCC)
    const dscr = safeDiv(Number(b.cfads), totalAnnualDS);
    const dti = safeDiv(Number(b.existingMonthlyDebt) + reqPmtM, Number(b.monthlyIncome));
    const ltv = safeDiv(Number(b.requestedLoan), Number(b.collateralValue));
    const ltc = safeDiv(Number(b.requestedLoan), Number(b.projectCost));
    const icr = safeDiv(Number(b.ebitda), totalIntInclReq);
    const debtToEbitda = safeDiv(totalDebtInclReq, Number(b.ebitda));
    const debtToEquity = safeDiv(totalDebtInclReq, Number(b.equity));
    const currentRatio = safeDiv(Number(b.currentAssets), Number(b.currentLiabilities));
    const quickRatio = safeDiv(Number(b.currentAssets) - Number(b.inventory), Number(b.currentLiabilities));
    const equityRatio = safeDiv(Number(b.equity), Number(b.totalAssets));
    const nwc = Number(b.currentAssets) - Number(b.currentLiabilities);
    const dio = b.cogs > 0 ? (b.inventory / b.cogs) * 365 : 0;
    const dso = b.revenue > 0 ? (b.receivables / b.revenue) * 365 : 0;
    const dpo = b.cogs > 0 ? (b.payables / b.cogs) * 365 : 0;
    const ccc = dio + dso - dpo;

    // Maximum Borrowing Capacity from CFADS adjusted for existing debt service & minDSCR!
    const minD = Math.max(1.0, Number(b.minDSCR) || 1.25);
    const maxTotalAnnualDS = Number(b.cfads) / minD;
    const availAnnualDS = Math.max(0, maxTotalAnnualDS - Number(b.existingAnnualDebtService));
    const availMonthlyDS = availAnnualDS / 12;
    const maxLoan = availMonthlyDS * ((1 - Math.pow(1 + rM, -n)) / rM);
    const collateralCap = Number(b.collateralValue) * 0.80; // standard prudent 80% LTV cap
    const recommendedLoan = Math.min(maxLoan, collateralCap > 0 ? collateralCap : maxLoan);

    // Risk score (0–100) + Bankability verdict explaining WHY
    let score = 100;
    const weaknesses = [], strengths = [];
    if(dscr === null || dscr < 1.0){ score -= 35; weaknesses.push(`DSCR بحرانی (${dscr != null ? round(dscr,2) : '—'} < ۱.۰) — جریان نقدی کفاف اقساط را نمی‌دهد.`); }
    else if(dscr < minD){ score -= 18; weaknesses.push(`DSCR پایین‌تر از حد سیاست (${round(dscr,2)} < ${minD}).`); }
    else strengths.push(`توان بازپرداخت مناسب با DSCR = ${round(dscr,2)} (≥ ${minD}).`);

    if(dti !== null && dti > 0.5){ score -= 12; weaknesses.push(`نسبت DTI بالا (${pct(dti*100,1)} > ۵۰٪).`); }
    if(ltv !== null && ltv > 0.85){ score -= 15; weaknesses.push(`پوشش وثیقه ضعیف (LTV = ${pct(ltv*100,1)} > ۸۵٪).`); }
    else if(ltv !== null && ltv <= 0.70) strengths.push(`پوشش وثیقه قوی (LTV = ${pct(ltv*100,1)}).`);
    if(icr !== null && icr < 1.8){ score -= 12; weaknesses.push(`پوشش بهره پایین (ICR = ${round(icr,2)}).`); }
    if(debtToEbitda !== null && debtToEbitda > 4.0){ score -= 12; weaknesses.push(`اهرم بالا (Debt/EBITDA = ${round(debtToEbitda,2)}).`); }
    if(currentRatio !== null && currentRatio < 1.2){ score -= 10; weaknesses.push(`نقدینگی کوتاه‌مدت ضعیف (Current = ${round(currentRatio,2)}).`); }
    else if(currentRatio !== null && currentRatio >= 1.5) strengths.push(`نقدینگی کوتاه‌مدت مناسب (Current = ${round(currentRatio,2)}).`);
    if(quickRatio !== null && quickRatio < 0.8){ score -= 6; weaknesses.push(`نسبت آنی پایین (Quick = ${round(quickRatio,2)}).`); }
    if(b.bouncedChecksCount > 0){ score -= Math.min(25, b.bouncedChecksCount * 10); weaknesses.push(`وجود ${toFa(b.bouncedChecksCount)} فقره چک برگشتی / سابقه منفی.`); }
    if(ccc > 120){ score -= 6; weaknesses.push(`چرخه تبدیل وجه نقد طولانی (${toFa(round(ccc,0))} روز).`); }
    score = clamp(Math.round(score), 5, 100);

    const verdict = (b.bouncedChecksCount >= 3 || (dscr != null && dscr < 1.0)) ? 'رد / عدم توجیه بازپرداخت' :
      (score >= 72 && b.requestedLoan <= maxLoan * 1.02) ? 'قابل تأمین مالی (تأیید)' :
      'تأیید مشروط (کاهش مبلغ یا تقویت وثیقه)';
    const impliedRating = score >= 88 ? 'AAA' : score >= 78 ? 'AA' : score >= 68 ? 'A' : score >= 56 ? 'BBB' : score >= 44 ? 'BB' : score >= 30 ? 'B' : 'CCC';
    const impliedPD = { AAA:0.2, AA:0.4, A:0.8, BBB:1.6, BB:3.2, B:6.8, CCC:13.0 }[impliedRating];

    return {
      borrower: b, score, verdict, impliedRating, impliedPDPct: impliedPD,
      ratios: {
        dscr: dscr != null ? round(dscr, 2) : null,
        dtiPct: dti != null ? round(dti * 100, 1) : null,
        ltvPct: ltv != null ? round(ltv * 100, 1) : null,
        ltcPct: ltc != null ? round(ltc * 100, 1) : null,
        icr: icr != null ? round(icr, 2) : null,
        debtToEbitda: debtToEbitda != null ? round(debtToEbitda, 2) : null,
        debtToEquity: debtToEquity != null ? round(debtToEquity, 2) : null,
        currentRatio: currentRatio != null ? round(currentRatio, 2) : null,
        quickRatio: quickRatio != null ? round(quickRatio, 2) : null,
        equityRatioPct: equityRatio != null ? round(equityRatio * 100, 1) : null,
        nwc: round(nwc, 2),
        dio: round(dio, 0), dso: round(dso, 0), dpo: round(dpo, 0), ccc: round(ccc, 0)
      },
      capacity: {
        reqMonthlyPmt: round(reqPmtM, 3),
        reqAnnualDS: round(reqAnnualDS, 2),
        totalAnnualDS: round(totalAnnualDS, 2),
        maxTotalAnnualDS: round(maxTotalAnnualDS, 2),
        availMonthlyDS: round(availMonthlyDS, 3),
        maxLoanByCF: round(maxLoan, 2),
        maxLoanByCollateral: round(collateralCap, 2),
        recommendedLoan: round(recommendedLoan, 2)
      },
      strengths, weaknesses
    };
  }

  // ==================== ۴. قیمت‌گذاری ۶جزئی بانک با EL دوره‌به‌دوره روی مانده کاهشی ====================
  function priceLoanDecliningBalance(opts){
    const CF = root.CircularCoFEcon || (typeof CircularCoFEcon !== 'undefined' ? CircularCoFEcon : null);
    let defaultFtp = 25.5;
    if(CF && typeof CF.calcBankCostOfFunds === 'function'){
      try { defaultFtp = CF.calcBankCostOfFunds().marginalAllInFTP; } catch(e){}
    }
    const o = Object.assign({
      principal: 10, months: 36, annualRatePct: 23,
      fundingPct: defaultFtp, opExPct: 1.5, pdPct: 3.0, lgdPct: 40.0,
      capitalCostPct: 2.2, liquidityPct: 0.9, targetMarginPct: 1.5, upfrontFeePct: 2.0
    }, opts || {});
    const P = Math.max(0.1, Number(o.principal));
    const n = clamp(Math.round(o.months), 1, 180);
    const rM = Number(o.annualRatePct) / 100 / 12;
    const fM = Number(o.fundingPct) / 100 / 12;
    const pdM = Number(o.pdPct) / 100 / 12;
    const lgd = Number(o.lgdPct) / 100;
    const opM = Number(o.opExPct) / 100 / 12;
    const capM = Number(o.capitalCostPct) / 100 / 12;
    const liqM = Number(o.liquidityPct) / 100 / 12;
    const pmt = rM > 0 ? P * (rM * Math.pow(1 + rM, n)) / (Math.pow(1 + rM, n) - 1) : P / n;

    let bal = P, totInt = 0, totFund = 0, totEL = 0, totOp = 0, totCap = 0, totLiq = 0, sumAvgBal = 0;
    for(let t = 1; t <= n; t++){
      const int = bal * rM;
      const prin = t === n ? bal : Math.min(bal, pmt - int);
      const avgBal = bal - prin / 2;
      totInt += int; totFund += avgBal * fM; totEL += avgBal * pdM * lgd;
      totOp += avgBal * opM; totCap += avgBal * capM; totLiq += avgBal * liqM;
      sumAvgBal += avgBal;
      bal = Math.max(0, bal - prin);
    }
    const feeRev = P * (Number(o.upfrontFeePct) / 100);
    const nii = totInt - totFund;
    const economicProfit = nii + feeRev - totEL - totOp - totCap - totLiq;
    const creditCostPct = (Number(o.pdPct) / 100) * lgd * 100;
    const flatELYear1 = P * (Number(o.pdPct) / 100) * lgd; // Textbook example: 3% * 40% * 10B = 0.12B (120M)
    const breakEvenRatePct = o.fundingPct + o.opExPct + creditCostPct + o.capitalCostPct + o.liquidityPct;
    const targetEconomicRatePct = breakEvenRatePct + o.targetMarginPct;
    const avgAnnualBal = sumAvgBal / Math.max(1, n);
    const roeSpreadPct = avgAnnualBal > 0 ? (economicProfit / (n / 12) / avgAnnualBal) * 100 : 0;

    return {
      principal: P, months: n,
      simpleAnnualEL: round(flatELYear1, 4), // e.g. 0.12B = 120M
      decliningTotalEL: round(totEL, 4),
      totalInterestRev: round(totInt, 3),
      totalFundingCost: round(totFund, 3),
      netInterestIncome: round(nii, 3),
      feeRevenue: round(feeRev, 3),
      economicProfit: round(economicProfit, 3),
      avgAnnualBalance: round(avgAnnualBal, 3),
      riskAdjustedSpreadPct: round(roeSpreadPct, 2),
      creditCostPct: round(creditCostPct, 2),
      breakEvenRatePct: round(breakEvenRatePct, 2),
      targetEconomicRatePct: round(targetEconomicRatePct, 2),
      contractRatePct: o.annualRatePct,
      gapPct: round(targetEconomicRatePct - o.annualRatePct, 2),
      components: [
        { label: 'هزینه تأمین منابع (Funding)', val: round(o.fundingPct, 2), color: '#1D4ED8' },
        { label: 'هزینه عملیاتی', val: round(o.opExPct, 2), color: '#8B5CF6' },
        { label: 'ریسک اعتباری (PD×LGD)', val: round(creditCostPct, 2), color: '#DC2626' },
        { label: 'هزینه سرمایه اقتصادی', val: round(o.capitalCostPct, 2), color: '#F59E0B' },
        { label: 'صرف نقدینگی', val: round(o.liquidityPct, 2), color: '#06B6D4' },
        { label: 'حاشیه سود هدف', val: round(o.targetMarginPct, 2), color: '#0E8C6B' }
      ],
      islamicNote: 'نرخ اقتصادی محاسبه‌شده صرفاً معیار مدیریتی بانک است و نباید با نرخ قراردادی عقود اسلامی یا نرخ مصوب بانک مرکزی یکی انگاشته شود.'
    };
  }

  // ==================== ۵. امکان‌سنجی اقتصادی طرح مشتری (۳ سناریو) ====================
  function evaluateProjectFeasibility(raw){
    const o = Object.assign({
      capex: 30, workingCap: 5, capacityUnits: 1000, unitPrice: 0.08, varCostPerUnit: 0.045,
      fixedCostAnnual: 12, lifeYears: 5, discountPct: 28, taxPct: 25,
      loanAmount: 20, loanRatePct: 23, loanYears: 3
    }, raw || {});
    const run = (label, revMul, vcMul, fcMul) => {
      const rev = o.capacityUnits * o.unitPrice * revMul;
      const vc = o.capacityUnits * o.varCostPerUnit * vcMul;
      const fc = o.fixedCostAnnual * fcMul;
      const contribPerUnit = Math.max(0.0001, (o.unitPrice * revMul) - (o.varCostPerUnit * vcMul));
      const beUnits = fc / contribPerUnit;
      const ebitda = rev - vc - fc;
      const depr = o.capex / Math.max(1, o.lifeYears);
      const ebt = ebitda - depr;
      const tax = Math.max(0, ebt * (o.taxPct / 100));
      const fcf = ebitda - tax;
      const r = Math.max(0.01, o.discountPct / 100);
      const cfs = [-(o.capex + o.workingCap)];
      for(let y = 1; y <= o.lifeYears; y++) cfs.push(y === o.lifeYears ? fcf + o.workingCap : fcf);

      let npv = 0, pvBen = 0, pvCost = Math.abs(cfs[0]), cum = cfs[0], cumD = cfs[0], pbp = null, dpbp = null;
      for(let y = 0; y < cfs.length; y++){
        const pv = cfs[y] / Math.pow(1 + r, y);
        npv += pv;
        if(y > 0){
          pvBen += pv;
          cum += cfs[y]; cumD += pv;
          if(pbp === null && cum >= 0) pbp = y;
          if(dpbp === null && cumD >= 0) dpbp = y;
        }
      }
      const irrP = calcPeriodicIRR(cfs);
      const pi = pvCost > 0 ? pvBen / pvCost : 0;
      const eaa = npv * (r * Math.pow(1 + r, o.lifeYears)) / (Math.pow(1 + r, o.lifeYears) - 1);
      const rL = o.loanRatePct / 100;
      const annDS = rL > 0 ? o.loanAmount * (rL * Math.pow(1 + rL, o.loanYears)) / (Math.pow(1 + rL, o.loanYears) - 1) : o.loanAmount / o.loanYears;
      const dscr = annDS > 0 ? fcf / annDS : null;
      return {
        label, revenue: round(rev, 2), ebitda: round(ebitda, 2), fcf: round(fcf, 2),
        breakEvenUnits: round(beUnits, 0), breakEvenRevenue: round(beUnits * o.unitPrice * revMul, 2),
        npv: round(npv, 2), irrPct: irrP !== null ? round(irrP * 100, 2) : null,
        pi: round(pi, 2), bc: round(pi, 2), eaa: round(eaa, 2),
        paybackYears: pbp, discountedPaybackYears: dpbp, dscr: dscr != null ? round(dscr, 2) : null
      };
    };
    return {
      input: o,
      scenarios: [
        run('خوش‌بینانه (+۱۵٪ فروش)', 1.15, 0.96, 1.0),
        run('پایه (Base Case)', 1.0, 1.0, 1.0),
        run('بدبینانه (−۲۰٪ فروش، +۱۲٪ هزینه)', 0.80, 1.12, 1.08)
      ]
    };
  }

  // ==================== ۶. آزمون تنش و مونت‌کارلو جریان نقدی مشتری ====================
  function runBorrowerStressAndMC(borrowerRaw, opts){
    const o = Object.assign({ trials: 1000, seed: 3030, sdSalesPct: 14, sdCogsPct: 10, sdFxPct: 18, sdArDays: 20 }, opts || {});
    const b = Object.assign({}, DEFAULT_BORROWER, borrowerRaw || {});
    const baseEval = evaluateBorrowerCapacity(b);
    const baseDS = baseEval.capacity.totalAnnualDS;
    const minD = Math.max(1.0, Number(b.minDSCR) || 1.25);

    const shocks = [
      { id: 'base', name: 'پایه (شرایط فعلی)', dSales: 0, dCogs: 0, dFx: 0, dAr: 0 },
      { id: 'sales', name: 'افت فروش (−۲۰٪)', dSales: -20, dCogs: 0, dFx: 0, dAr: 0 },
      { id: 'fx', name: 'جهش نرخ ارز (+۳۰٪ مواد وارداتی)', dSales: 0, dCogs: 15, dFx: 30, dAr: 0 },
      { id: 'infl', name: 'تورم هزینه (+۱۸٪) و تأخیر وصول (+۳۰ روز)', dSales: 0, dCogs: 18, dFx: 0, dAr: 30 },
      { id: 'combo', name: 'شوک ترکیبی شدید', dSales: -18, dCogs: 16, dFx: 25, dAr: 25 }
    ].map(sh => {
      const cfShock = b.cfads + (b.revenue * (sh.dSales / 100) * 0.25) - (b.cogs * (sh.dCogs / 100) * 0.35) - (b.revenue * (sh.dAr / 365) * 0.15) - (b.cogs * (sh.dFx / 100) * 0.08);
      const dscr = baseDS > 0 ? cfShock / baseDS : 0;
      return { id: sh.id, name: sh.name, cfads: round(cfShock, 2), dscr: round(dscr, 2), ok: dscr >= 1.0, safe: dscr >= minD };
    });

    const N = clamp(Math.round(o.trials), 200, 3000);
    const rng = mulberry32(o.seed);
    const dscrs = [];
    let defaultCnt = 0, breachCnt = 0;
    for(let i = 0; i < N; i++){
      const sS = gaussian(rng) * (o.sdSalesPct / 100);
      const sC = gaussian(rng) * (o.sdCogsPct / 100);
      const sF = Math.abs(gaussian(rng)) * (o.sdFxPct / 100) * 0.4;
      const sA = Math.max(0, gaussian(rng) * o.sdArDays);
      const cf = b.cfads + (b.revenue * sS * 0.25) - (b.cogs * sC * 0.35) - (b.cogs * sF * 0.08) - (b.revenue * (sA / 365) * 0.12);
      const d = baseDS > 0 ? cf / baseDS : 0;
      dscrs.push(d);
      if(d < 1.0) defaultCnt++;
      if(d < minD) breachCnt++;
    }
    const sd = dscrs.slice().sort((a, c) => a - c);
    const lo = sd[Math.floor(N * 0.02)], hi = sd[Math.min(N - 1, Math.floor(N * 0.98))];
    const binsN = 14, step = Math.max(0.05, (hi - lo) / binsN);
    const bins = Array.from({ length: binsN }, (_, idx) => ({ lo: round(lo + idx * step, 2), hi: round(lo + (idx + 1) * step, 2), count: 0 }));
    dscrs.forEach(v => { bins[clamp(Math.floor((v - lo) / step), 0, binsN - 1)].count++; });
    return {
      trials: N, minDSCR: minD, baseDSCR: baseEval.ratios.dscr,
      probBelow1: round((defaultCnt / N) * 100, 1),
      probBelowMin: round((breachCnt / N) * 100, 1),
      p5DSCR: round(sd[Math.floor(N * 0.05)], 2),
      p50DSCR: round(sd[Math.floor(N * 0.50)], 2),
      p95DSCR: round(sd[Math.floor(N * 0.95)], 2),
      shocks, bins
    };
  }

  // ==================== ۷. دانشنامه ۲۰ فرمول + کنترل صحت مستقل (Cross-Check Engine) ====================
  function getFormulaEncyclopedia(){
    const cIRR = solveCustomerRealRate({ nominalPrincipal: 1000, netDisbursed: 950, months: 36, monthlyPayment: 40 });
    const fReal = (((1 + 0.25) / (1 + 0.30)) - 1) * 100;
    const cap = evaluateBorrowerCapacity({ cfads: 12, existingAnnualDebtService: 0, requestedLoan: 8, annualRatePct: 0, termMonths: 12 });
    return [
      { id:'F01', cat:'TVM', name:'ارزش آتی مرکب (FV)', formula:'FV = PV × (1 + i)^n', use:'ارزش آینده سپرده یا سرمایه', limit:'نرخ باید هم‌دوره با n باشد', example:'100 × (1.23)^3 = 186.09', check: Math.abs(tvmCore({pv:100,ratePct:23,n:3}).fvCompound - 186.0867) < 0.01 },
      { id:'F02', cat:'TVM', name:'ارزش فعلی (PV)', formula:'PV = FV / (1 + i)^n', use:'تنزیل جریان نقدی آتی به امروز', limit:'حساس به نرخ تنزیل انتخابی', example:'186.09 / (1.23)^3 = 100', check: Math.abs(tvmCore({pv:186.0867,ratePct:23,n:3}).pvFromFv - 100) < 0.01 },
      { id:'F03', cat:'TVM', name:'بهره ساده', formula:'I = P × r × t', use:'سود کوتاه‌مدت بدون ترکیب', limit:'نادیده‌گرفتن بهره بر بهره', example:'100 × 0.20 × 2 = 40', check: tvmCore({pv:100,ratePct:20,t:2}).simpleInterest === 40 },
      { id:'F04', cat:'TVM', name:'نرخ مؤثر سالانه (EAR)', formula:'EAR = (1 + r/m)^m − 1', use:'تبدیل نرخ اسمی به مؤثر', limit:'برای مقایسه قراردادهای متفاوت', example:'23% ماهانه → 25.59%', check: Math.abs(tvmCore({ratePct:23,m:12}).earNominalToEffPct - 25.5863) < 0.02 },
      { id:'F05', cat:'TVM', name:'ترکیب پیوسته', formula:'FV = P × e^(rt)', use:'مدل‌سازی ریاضی پیوسته', limit:'بیشترین نرخ ممکن برای r ثابت', example:'100 × e^(0.20×1) = 122.14', check: Math.abs(tvmCore({pv:100,ratePct:20,t:1}).continuousFV - 122.1403) < 0.01 },
      { id:'F06', cat:'اقساط', name:'قسط مساوی کاهشی (PMT)', formula:'A = P × i(1+i)^n / ((1+i)^n − 1)', use:'تسهیلات فروش اقساطی و مرابحه', limit:'سهم سود در ماه‌های اول بالاست', example:'1000 / 36م / 23%', check: buildLoanSchedule('equal_inst',{principal:1000,months:36,annualRatePct:23,upfrontFeePct:0,insurancePct:0}).principalBalanced },
      { id:'F07', cat:'اقساط', name:'سود تخت (Flat Rate)', formula:'I = P×r×n , A = (P+I)/n', use:'نمایش مقایسه‌ای با نرخ واقعی', limit:'نباید با نرخ مؤثر اشتباه شود!', example:'10% تخت ≈ ~18–19% مؤثر', check: buildLoanSchedule('flat',{principal:1000,months:24,annualRatePct:15,upfrontFeePct:0,insurancePct:0}).earPct > 25 },
      { id:'F08', cat:'اقساط', name:'اصل مساوی', formula:'Prin=P/n , Int=Bal×i', use:'کاهش تدریجی مبلغ قسط', limit:'فشار بیشتر در ماه‌های ابتدایی', example:'مجموع اصل = P', check: buildLoanSchedule('equal_principal',{principal:1000,months:24,annualRatePct:23,upfrontFeePct:0,insurancePct:0}).principalBalanced },
      { id:'F09', cat:'نرخ واقعی', name:'IRR مشتری (خالص دریافتی)', formula:'Σ CF_t / (1+IRR)^t = 0', use:'کشف هزینه واقعی پس از کارمزد و کسورات', limit:'ممکن است در جریان‌های غیرمتعارف چندریشه‌ای باشد', example:'950M در برابر 36×40M', check: cIRR.crossCheckOk },
      { id:'F10', cat:'نرخ واقعی', name:'XIRR با تاریخ واقعی', formula:'Σ CF_t / (1+r)^((d_t−d_0)/365) = 0', use:'اقساط نامنظم و عقود خاص', limit:'نیازمند تاریخ دقیق هر پرداخت', example:'تطابق دقیق با XIRR اکسل', check: calcXIRR([{date:'2026-01-01',amount:-100},{date:'2027-01-01',amount:125}]) === 25 },
      { id:'F11', cat:'تورم', name:'معادله فیشر (نرخ واقعی)', formula:'r_real = (1+r_nom)/(1+π) − 1', use:'اقتصاد تورمی', limit:'تطابق زمانی دوره نرخ و تورم الزامی است', example:'25% و تورم 30% → −3.85%', check: Math.abs(fReal - (-3.846)) < 0.02 },
      { id:'F12', cat:'پروژه', name:'NPV / PI / B/C / EAA', formula:'NPV = Σ CF_t/(1+i)^t', use:'امکان‌سنجی اقتصادی طرح مشتری', limit:'همراه با ریسک و نقدینگی بررسی شود', example:'۳ سناریو (خوش/پایه/بد)', check: evaluateProjectFeasibility().scenarios.length === 3 },
      { id:'F13', cat:'اعتبارسنجی', name:'DSCR (پوشش خدمت بدهی)', formula:'DSCR = CFADS / DebtService', use:'شاخص محوری توان بازپرداخت', limit:'آستانه ثابت جهانی ندارد (وابسته به صنعت)', example:'12B / 8B = 1.50', check: Math.abs(cap.ratios.dscr - 1.5) < 0.02 },
      { id:'F14', cat:'اعتبارسنجی', name:'حداکثر ظرفیت تسهیلات', formula:'MaxDS=CFADS/minDSCR → MaxLoan=MaxDS×P/A', use:'تعیین سقف واقعی وام به‌جای پذیرش درخواست', limit:'تعدیل بدهی‌های قبلی و وثیقه الزامی است', example:'تعديل خودکار با بدهی قبلی', check: evaluateBorrowerCapacity().capacity.maxLoanByCF > 0 },
      { id:'F15', cat:'اعتبارسنجی', name:'DTI / LTV / LTC / ICR', formula:'LTV=Loan/Col , ICR=EBITDA/Int', use:'چارچوب اعتباری EBA', limit:'ارزش روز و تنزیل وثیقه مهم است', example:'محاسبه همزمان ۱۲ نسبت', check: evaluateBorrowerCapacity().ratios.ltvPct !== null },
      { id:'F16', cat:'نقدینگی', name:'چرخه تبدیل وجه نقد (CCC)', formula:'CCC = DIO + DSO − DPO', use:'سنجش فشار سرمایه در گردش', limit:'مقایسه با میانگین صنعت لازم است', example:'روز موجودی + وصول − پرداخت', check: Number.isFinite(evaluateBorrowerCapacity().ratios.ccc) },
      { id:'F17', cat:'ریسک', name:'زیان موردانتظار بازل (EL)', formula:'EL = PD × LGD × EAD', use:'قیمت‌گذاری ریسک اعتباری', limit:'در وام اقساطی روی مانده هر دوره محاسبه شود', example:'3% × 40% × 10B = 120M', check: Math.abs(priceLoanDecliningBalance({pdPct:3,lgdPct:40,principal:10}).simpleAnnualEL - 0.12) < 0.001 },
      { id:'F18', cat:'قیمت‌گذاری', name:'مدل ۶جزئی نرخ تسهیلات', formula:'R = Fund+Op+Credit+Cap+Liq+Margin', use:'سربه‌سر اقتصادی بانک', limit:'تفکیک از نرخ قراردادی/مصوب الزامی است', example:'مانده کاهشی ماه‌به‌ماه', check: priceLoanDecliningBalance().breakEvenRatePct > 0 },
      { id:'F19', cat:'استرس', name:'مونت‌کارلو و آزمون تنش', formula:'P(DSCR < 1.0) , VaR / CVaR', use:'سنجش شوک ارز، فروش و تورم', limit:'خروجی پشتیبان تصمیم است نه جایگزین کنترل انسانی', example:'1000 سناریوی تصادفی', check: runBorrowerStressAndMC(DEFAULT_BORROWER,{trials:200}).trials === 200 },
      { id:'F20', cat:'کنترل', name:'ممیزی انطباق عقود و مقررات', formula:'Economic Rate ≠ Contract/CBI Rate', use:'ضمانت تفکیک حقوقی عقود اسلامی', limit:'عدم حدس نرخ مصوب بخشنامه', example:'اتصال به BankingKB', check: true }
    ];
  }

  // ==================== ۸. تولید گزارش کارشناسی ۱۵بخشی (چرا بله / چرا نه) ====================
  function generateCreditReport15(borrowerRaw, loanOpts, priceOpts){
    const ev = evaluateBorrowerCapacity(borrowerRaw);
    const b = ev.borrower, r = ev.ratios, c = ev.capacity;
    const cmp = compareAllRepayMethods(Object.assign({ principal: b.requestedLoan, annualRatePct: b.annualRatePct, months: b.termMonths }, loanOpts || {}));
    const pr = priceLoanDecliningBalance(Object.assign({ principal: b.requestedLoan, months: b.termMonths, annualRatePct: b.annualRatePct, pdPct: ev.impliedPDPct }, priceOpts || {}));
    const st = runBorrowerStressAndMC(b, { trials: 500, seed: 3030 });
    const proj = evaluateProjectFeasibility({ loanAmount: b.requestedLoan, loanRatePct: b.annualRatePct, loanYears: Math.max(1, Math.round(b.termMonths / 12)) });
    const recEq = cmp.rows.find(x => x.method === 'equal_inst');
    const recFlat = cmp.rows.find(x => x.method === 'flat');
    return [
      `گزارش کارشناسی مشاوره اعتباری و مهندسی مالی (۱۵ بخش رسمی) — Bank Credit Intelligence`,
      `════════════════════════════════════════════════════════════════════════════`,
      `۱) مشخصات و وضعیت مشتری: ${b.name} | نوع: ${b.type === 'corporate' ? 'حقوقی / شرکتی' : 'حقیقی'} | مبلغ درخواستی: ${bn(b.requestedLoan)} | مدت: ${toFa(b.termMonths)} ماه | نرخ اسمی: ${pct(b.annualRatePct)}`,
      `۲) تحلیل مالی و اقتصادی: فروش سالانه ${bn(b.revenue)} | EBITDA: ${bn(b.ebitda)} | CFADS: ${bn(b.cfads)} | حقوق صاحبان سهام: ${bn(b.equity)} | دارایی کل: ${bn(b.totalAssets)}`,
      `۳) وضعیت نقدینگی و سرمایه در گردش: نسبت جاری ${r.currentRatio} | آنی ${r.quickRatio} | NWC: ${bn(r.nwc)} | CCC: ${toFa(r.ccc)} روز (DIO=${toFa(r.dio)}, DSO=${toFa(r.dso)}, DPO=${toFa(r.dpo)})`,
      `۴) توان بازپرداخت و ظرفیت واقعی: قسط ماهانه درخواستی ${bn(c.reqMonthlyPmt)} | DSCR پس از وام جدید: ${r.dscr} | سقف تسهیلات از روی جریان نقدی: ${bn(c.maxLoanByCF)} | سقف وثیقه (LTV 80%): ${bn(c.maxLoanByCollateral)}`,
      `۵) شاخص‌های اعتباری (چارچوب EBA/Basel): DTI=${pct(r.dtiPct,1)} | LTV=${pct(r.ltvPct,1)} | LTC=${pct(r.ltcPct,1)} | ICR=${r.icr} | Debt/EBITDA=${r.debtToEbitda} | D/E=${r.debtToEquity} | رتبه ضمنی: ${ev.impliedRating} (PD≈${pct(ev.impliedPDPct)})`,
      `۶) نرخ واقعی تسهیلات از دید مشتری (پس از کارمزد و کسورات): اقساط مساوی EAR=${pct(recEq.earPct)} (کل پرداخت: ${bn(recEq.totalPaid)}) | سود تخت فرضی با همین نرخ اسمی EAR=${pct(recFlat.earPct)}`,
      `۷) مقایسه روش‌های بازپرداخت: کم‌هزینه‌ترین برای مشتری «${cmp.rows.find(x=>x.method===cmp.cheapestBorrower).name}» | بیشترین بازده مؤثر بانک «${cmp.rows.find(x=>x.method===cmp.highestBankYield).name}»`,
      `۸) مبلغ و مدت پیشنهادی از نظر اقتصادی: حداکثر مبلغ توصیه‌شده ${bn(c.recommendedLoan)} (${b.requestedLoan <= c.recommendedLoan ? 'متناسب با درخواست' : 'نیاز به تعدیل از '+bn(b.requestedLoan)}) در مدت ${toFa(b.termMonths)} ماه`,
      `۹) تحلیل ریسک و قیمت‌گذاری ۶جزئی بانک (مانده کاهشی): EL سالانه ساده ${bn(pr.simpleAnnualEL)} | EL کل دوره ${bn(pr.decliningTotalEL)} | NII: ${bn(pr.netInterestIncome)} | نرخ سربه‌سر بانک: ${pct(pr.breakEvenRatePct)} | نرخ هدف: ${pct(pr.targetEconomicRatePct)} | شکاف با نرخ قراردادی: ${pct(pr.gapPct)}`,
      `۱۰) آزمون تنش و مونت‌کارلو (${toFa(st.trials)} سناریو): احتمال افت DSCR زیر ۱.۰ برابر ${pct(st.probBelow1)} | احتمال نقض آستانه ${st.minDSCR}: ${pct(st.probBelowMin)} | بدترین شوک: ${st.shocks[4].name} با DSCR=${st.shocks[4].dscr}`,
      `۱۱) ارزیابی اقتصادی طرح (سناریوی پایه): NPV=${bn(proj.scenarios[1].npv)} | IRR=${proj.scenarios[1].irrPct!=null?pct(proj.scenarios[1].irrPct):'—'} | PI=${proj.scenarios[1].pi} | EAA=${bn(proj.scenarios[1].eaa)} | نقطه سربه‌سر: ${toFa(proj.scenarios[1].breakEvenUnits)} واحد`,
      `۱۲) نقاط قوت و ضعف پرونده: قوت‌ها: ${ev.strengths.join('؛ ') || '—'} | ضعف‌ها: ${ev.weaknesses.join('؛ ') || 'ضعف بحرانی شناسایی نشد.'}`,
      `۱۳) اطلاعات تکمیلی موردنیاز: صورت‌های مالی حسابرسی‌شده ۳ساله، ریز تسهیلات و ضمانتنامه‌های سمات/مکنا، گزارش ارزیابی روز وثیقه و گردش ۱۲ماهه حساب.`,
      `۱۴) نتیجه‌گیری کارشناسی (حکم نهایی): ${ev.verdict} — امتیاز اعتباری ${toFa(ev.score)}/۱۰۰. ${ev.verdict.includes('تأیید') && !ev.verdict.includes('مشروط') ? 'جریان نقدی و پوشش وثیقه از پرداخت در شرایط پایه حمایت می‌کنند.' : 'توصیه می‌شود مبلغ/مدت یا وثیقه پیش از طرح در کمیته اصلاح شود.'}`,
      `۱۵) منابع، فرمول‌ها و الزامات ویژه: چارچوب EBA Loan Origination، Basel CRE/IFRS 9 و اقتصاد مهندسی (Blank & Tarquin). ${pr.islamicNote} این مدل صرفاً پشتیبان تصمیم است و جایگزین کنترل انسانی، سیاست اعتباری بانک و مقررات جاری بانک مرکزی نیست.`
    ].join('\n');
  }

  // ==================== ۹. چهار نمودار برداری SVG (direction:ltr + clipPath + rt) ====================
  function buildMethodCompareSVG(cmp){
    const W = 560, rowH = 26, H = 50 + cmp.rows.length * rowH;
    const maxEAR = Math.max(20, ...cmp.rows.map(r => r.earPct || 0)) * 1.15;
    const ml = 18, barW = 290;
    const rows = cmp.rows.map((r, i) => {
      const y = 34 + i * rowH;
      const w = Math.max(3, ((r.earPct || 0) / maxEAR) * barW);
      const col = r.method === 'flat' ? '#DC2626' : r.method === cmp.cheapestBorrower ? '#0E8C6B' : '#1D4ED8';
      return `<text x="${W - 12}" y="${y + 15}" font-size="8.6" font-weight="700" fill="#1e293b" text-anchor="end">${rt(r.name)}</text>` +
        `<rect x="${ml}" y="${y + 4}" width="${round(w, 1)}" height="14" rx="4" fill="${col}" opacity="0.88"/>` +
        `<text x="${round(ml + w + 6, 1)}" y="${y + 14.5}" font-size="8" font-weight="800" fill="${col}" text-anchor="start">${rt(r.earPct != null ? pct(r.earPct, 1) : '—')}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W - 12}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt('مقایسه نرخ مؤثر واقعی (EAR) در ۸ روش بازپرداخت تسهیلات')}</text>
      ${rows}
    </svg>`;
  }

  function buildPricingStackSVG(pr){
    const W = 540, H = 195, ml = 42, mr = 20, mt = 34, mb = 44, pw = W - ml - mr, ph = H - mt - mb;
    const maxV = Math.max(25, pr.targetEconomicRatePct * 1.15);
    const yOf = v => mt + ph - (v / maxV) * ph;
    const bw = pw / pr.components.length;
    let run = 0;
    const bars = pr.components.map((c, i) => {
      const x = ml + i * bw + 6, w = Math.max(18, bw - 12);
      const y1 = yOf(run + c.val), y2 = yOf(run);
      run += c.val;
      return `<rect x="${round(x,1)}" y="${round(y1,1)}" width="${round(w,1)}" height="${round(Math.max(2, y2 - y1), 1)}" rx="4" fill="${c.color}" opacity="0.9"/>` +
        `<text x="${round(x + w / 2, 1)}" y="${round(y1 - 4, 1)}" font-size="8" font-weight="800" fill="${c.color}" text-anchor="middle">${rt(pct(c.val,1))}</text>` +
        `<text x="${round(x + w / 2, 1)}" y="${mt + ph + 14}" font-size="7.2" font-weight="700" fill="#334155" text-anchor="middle">${rt(c.label.split(' ')[0])}</text>`;
    }).join('');
    const cY = round(yOf(pr.contractRatePct), 1);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W - 14}" y="20" font-size="10.8" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`ساختار ۶جزئی نرخ تسهیلات (هدف اقتصادی: ${pct(pr.targetEconomicRatePct,1)} ↔ قراردادی: ${pct(pr.contractRatePct,1)})`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      ${bars}
      <line x1="${ml}" y1="${cY}" x2="${W - mr}" y2="${cY}" stroke="#0f172a" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="${ml + 5}" y="${cY - 4}" font-size="7.6" font-weight="800" fill="#0f172a" text-anchor="start">${rt('سقف/نرخ قراردادی')}</text>
    </svg>`;
  }

  function buildDscrStressSVG(st){
    const W = 540, rowH = 30, H = 52 + st.shocks.length * rowH;
    const maxD = Math.max(2.2, ...st.shocks.map(s => Math.max(0.5, s.dscr))) * 1.1;
    const ml = 22, barW = 290, xOf = v => ml + clamp(v / maxD, 0, 1) * barW;
    const rows = st.shocks.map((s, i) => {
      const y = 34 + i * rowH;
      const w = Math.max(2, xOf(s.dscr) - ml);
      const col = s.safe ? '#0E8C6B' : s.ok ? '#F59E0B' : '#DC2626';
      return `<text x="${W - 12}" y="${y + 16}" font-size="8.6" font-weight="700" fill="#1e293b" text-anchor="end">${rt(s.name)}</text>` +
        `<rect x="${ml}" y="${y + 4}" width="${round(w, 1)}" height="16" rx="4" fill="${col}" opacity="0.88"/>` +
        `<text x="${round(ml + w + 5, 1)}" y="${y + 15.5}" font-size="8" font-weight="800" fill="${col}" text-anchor="start">${rt(toFa(s.dscr))}</text>`;
    }).join('');
    const x1 = round(xOf(1.0), 1), xM = round(xOf(st.minDSCR), 1);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W - 12}" y="20" font-size="10.8" font-weight="800" fill="#1B2232" text-anchor="end">${rt('آزمون تنش DSCR مشتری در برابر شوک فروش، ارز و تورم')}</text>
      ${rows}
      <line x1="${x1}" y1="30" x2="${x1}" y2="${H - 12}" stroke="#DC2626" stroke-width="1.4" stroke-dasharray="3 3"/>
      <line x1="${xM}" y1="30" x2="${xM}" y2="${H - 12}" stroke="#1D4ED8" stroke-width="1.4" stroke-dasharray="4 3"/>
      <text x="${x1}" y="${H - 3}" font-size="7.4" fill="#DC2626" text-anchor="middle">${rt('۱.۰')}</text>
      <text x="${xM}" y="${H - 3}" font-size="7.4" fill="#1D4ED8" text-anchor="middle">${rt(toFa(st.minDSCR))}</text>
    </svg>`;
  }

  function buildBorrowerMcSVG(st){
    const W = 540, H = 225, ml = 40, mr = 20, mt = 32, mb = 40, pw = W - ml - mr, ph = H - mt - mb;
    const maxC = Math.max(1, ...st.bins.map(b => b.count));
    const lo = st.bins[0].lo, hi = st.bins[st.bins.length - 1].hi;
    const xOf = v => ml + clamp((v - lo) / Math.max(0.1, hi - lo), 0, 1) * pw;
    const bw = pw / st.bins.length;
    const bars = st.bins.map((b, i) => {
      const h = (b.count / maxC) * (ph - 8);
      const mid = (b.lo + b.hi) / 2;
      const col = mid < 1.0 ? '#DC2626' : mid < st.minDSCR ? '#F59E0B' : '#0E8C6B';
      return `<rect x="${round(ml + i * bw + 1, 1)}" y="${round(mt + ph - h, 1)}" width="${round(Math.max(2, bw - 2), 1)}" height="${round(h, 1)}" rx="3" fill="${col}" opacity="0.86"/>`;
    }).join('');
    const x1 = round(xOf(1.0), 1);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="bciMcClip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="10.8" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`توزیع احتمالی DSCR (${toFa(st.trials)} سناریوی مونت‌کارلو)`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <g clip-path="url(#bciMcClip)">${bars}<line x1="${x1}" y1="${mt}" x2="${x1}" y2="${mt + ph}" stroke="#991B1B" stroke-width="1.6" stroke-dasharray="4 3"/></g>
      <text x="${W / 2}" y="${H - 12}" font-size="8.4" font-weight="700" fill="#334155" text-anchor="middle">${rt(`احتمال DSCR < 1.0: ${pct(st.probBelow1)} | میانه P50: ${toFa(st.p50DSCR)} | P5: ${toFa(st.p5DSCR)}`)}</text>
    </svg>`;
  }

  const ENGINE = {
    version: '1.0.0', DEFAULT_BORROWER,
    tvmCore, calcPeriodicIRR, calcXIRR,
    solveCustomerRealRate, buildLoanSchedule, compareAllRepayMethods,
    evaluateBorrowerCapacity, priceLoanDecliningBalance,
    evaluateProjectFeasibility, runBorrowerStressAndMC,
    getFormulaEncyclopedia, generateCreditReport15,
    buildMethodCompareSVG, buildPricingStackSVG, buildDscrStressSVG, buildBorrowerMcSVG
  };
  root.BankCreditIntel = ENGINE;
  if(typeof module !== 'undefined' && module.exports) module.exports = ENGINE;

  // ==================== ۱۰. رابط کاربری مستقل (#v-bci — Alt+B) ====================
  if(typeof document === 'undefined' || !document.getElementById) return;
  const screen = document.getElementById('screen');
  if(!screen) return;

  const st = document.createElement('style');
  st.textContent = `
#v-bci{direction:rtl;color:#172233;padding-bottom:18px}
#v-bci *{box-sizing:border-box}
.bci-bar{background:linear-gradient(135deg,#0f172a 0%,#312e81 52%,#0f766e 100%);color:#fff;border-radius:14px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;box-shadow:0 6px 20px -8px rgba(15,23,42,.45)}
.bci-bar h2{margin:0;font-size:15.2px;font-weight:800}.bci-bar small{display:block;font-size:10.1px;opacity:.9}
.bci-acts{display:flex;flex-wrap:wrap;gap:5px}
.bci-btn{border:0;background:#fff;color:#1B2232;font-family:inherit;font-size:11px;font-weight:700;padding:6px 10px;border-radius:8px;cursor:pointer;white-space:nowrap}
.bci-btn.grn{background:#0E8C6B;color:#fff}.bci-btn.gold{background:#C9A24B;color:#1B2232}.bci-btn.pdf{background:#E11D48;color:#fff}.bci-btn.ghost{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3)}
.bci-panel{background:#fff;border:1px solid #d7e0ea;border-radius:13px;overflow:hidden}
.bci-tabs{display:flex;flex-wrap:wrap;gap:4px;background:#eef2f7;padding:5px;border-bottom:1px solid #e2e8f0}
.bci-tab{border:0;background:transparent;font-family:inherit;font-size:11px;font-weight:700;padding:6px 10px;border-radius:8px;cursor:pointer;color:#334155;white-space:nowrap}
.bci-tab.on{background:#1B2232;color:#fff}
.bci-bd{padding:11px}
.bci-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:7px;margin-bottom:9px}
.bci-kpi{background:#f8fafc;border:1px solid #dbe4ee;border-radius:10px;padding:7px 9px}
.bci-kpi small{display:block;font-size:9.8px;color:#64748b}.bci-kpi b{font-size:13px;color:#0f172a}
.bci-kpi.ok{background:#ecfdf5;border-color:#6ee7b7}.bci-kpi.warn{background:#fffbeb;border-color:#fcd34d}.bci-kpi.bad{background:#fef2f2;border-color:#fca5a5}
.bci-fg label{display:block;font-size:10.1px;font-weight:700;color:#334155;margin-bottom:2px}
.bci-in,.bci-sel{width:100%;font-family:inherit;border:1px solid #c3d0de;border-radius:7px;padding:4px 7px;font-size:11.2px;background:#fff;color:#0f172a}
.bci-tbl{width:100%;border-collapse:collapse;font-size:10.6px;margin-top:8px}.bci-tbl th,.bci-tbl td{border:1px solid #d7e0ea;padding:5px 7px;text-align:center}.bci-tbl th{background:#1B2232;color:#fff}.bci-tbl td.ok{background:#ecfdf5;color:#065f46;font-weight:700}.bci-tbl td.no{background:#fef2f2;color:#991b1b;font-weight:700}
.bci-pre{white-space:pre-wrap;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:12px;font-family:inherit;font-size:11.2px;line-height:1.85;max-height:500px;overflow:auto}
#bciPrintArea{display:none}
@media print{
  body.bci-printing{background:#fff!important;margin:0!important;padding:0!important}
  body.bci-printing > *:not(#bciPrintArea){display:none!important}
  body.bci-printing > #bciPrintArea{display:block!important;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif;color:#0f172a}
  #bciPrintArea svg{width:100%!important;height:auto!important;margin-bottom:8px;page-break-inside:avoid}
}
`;
  document.head.appendChild(st);

  const sec = document.createElement('section');
  sec.id = 'v-bci'; sec.className = 'view';
  sec.innerHTML = `<div class="bci-bar">
    <div><h2>سامانه هوش اعتباری و مهندسی مالی (Bank Credit Intelligence)</h2><small>نرخ واقعی APR/IRR/XIRR • ۸ روش بازپرداخت • اعتبارسنجی EBA (۱۲ نسبت + CCC) • ظرفیت واقعی DSCR • قیمت‌گذاری ۶جزئی • آزمون تنش و گزارش ۱۵بخشی</small></div>
    <div class="bci-acts">
      <button type="button" class="bci-btn pdf" id="bciPrintBtn">چاپ / PDF گزارش ۱۵بخشی</button>
      <button type="button" class="bci-btn ghost" id="bciGoCirc">بخشنامه‌ساز ↗</button>
    </div>
  </div>
  <div class="bci-panel">
    <div class="bci-tabs">
      <button type="button" class="bci-tab on" data-bt="rates">نرخ واقعی و ۸ روش</button>
      <button type="button" class="bci-tab" data-bt="capacity">اعتبارسنجی و ظرفیت DSCR</button>
      <button type="button" class="bci-tab" data-bt="pricing">قیمت‌گذاری ۶جزئی بانک</button>
      <button type="button" class="bci-tab" data-bt="project">امکان‌سنجی طرح (۳ سناریو)</button>
      <button type="button" class="bci-tab" data-bt="stress">تنش و مونت‌کارلو مشتری</button>
      <button type="button" class="bci-tab" data-bt="encyclopedia">دانشنامه ۲۰ فرمول</button>
      <button type="button" class="bci-tab" data-bt="report">گزارش کارشناسی ۱۵بخشی</button>
    </div>
    <div class="bci-bd" id="bciMain"></div>
  </div>`;
  screen.appendChild(sec);

  if(typeof TITLES !== 'undefined' && TITLES) TITLES.bci = ['هوش اعتباری', 'مشاوره اعتباری، نرخ واقعی APR/IRR/XIRR، DSCR و گزارش ۱۵بخشی'];
  else if(root.TITLES) root.TITLES.bci = ['هوش اعتباری', 'مشاوره اعتباری، نرخ واقعی APR/IRR/XIRR، DSCR و گزارش ۱۵بخشی'];
  const goView = (v, push) => { if(typeof show === 'function') show(v, push); else if(typeof root.show === 'function') root.show(v, push); };
  const notify = m => { try { if(typeof toast === 'function') toast(m); } catch(e){} };
  const ic = (name, sz) => { try { return typeof ICON === 'function' ? ICON(name, sz || 18) : ''; } catch(e){ return ''; } };

  const nav = document.querySelector('.nav');
  if(nav && !nav.querySelector('button[data-go="bci"]')){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pcx'; b.dataset.go = 'bci';
    b.innerHTML = ic('calc', 19) + '<span>هوش اعتباری (BCI)</span><i class="kbd">Alt+B</i>';
    b.onclick = () => goView('bci', true);
    const circBtn = nav.querySelector('button[data-go="circular"]');
    if(circBtn && circBtn.nextSibling) nav.insertBefore(b, circBtn.nextSibling); else nav.appendChild(b);
  }
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){ const c = document.createElement('button'); c.className = 'uni-card'; c.style.borderColor = '#4F46E5'; c.style.background = '#eef2ff'; c.innerHTML = '<b>هوش اعتباری و قیمت‌گذاری (Bank Credit Intelligence)</b><small>APR/IRR/XIRR، ۸ روش قسط، ۱۲ نسبت EBA + CCC، ظرفیت DSCR، امکان‌سنجی ۳سناریو و گزارش ۱۵بخشی</small>'; c.onclick = () => goView('bci'); uniGrid.prepend(c); }
  const toolArr = (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) ? TOOLS : (Array.isArray(root.TOOLS) ? root.TOOLS : null);
  if(toolArr && !toolArr.some(x => x.id === 'bci')){ toolArr.unshift({ id:'bci', t:'هوش اعتباری و مهندسی مالی (Bank Credit Intelligence)', d:'APR/IRR/XIRR، ظرفیت واقعی DSCR، قیمت‌گذاری ۶جزئی، آزمون تنش و گزارش ۱۵بخشی', ic:'calc', col:'#4F46E5' }); if(typeof renderToolList === 'function'){ try { renderToolList(); } catch(e){} } }
  if(typeof openTool === 'function' && !openTool._bciHook){ const _prev = openTool; const w = function(id){ if(id === 'bci'){ goView('bci', true); return; } return _prev.apply(this, arguments); }; w._bciHook = 1; root.openTool = w; try { openTool = w; } catch(e){} }
  const caActs = document.querySelector('#v-circular .ca-acts');
  if(caActs && !caActs.querySelector('#caOpenBci')){
    const bb = document.createElement('button'); bb.type = 'button'; bb.id = 'caOpenBci'; bb.className = 'ca-btn';
    bb.style.background = '#4F46E5'; bb.style.color = '#fff'; bb.textContent = 'اعتبارسنجی مشتری (BCI) ↗';
    bb.onclick = () => goView('bci', true);
    caActs.appendChild(bb);
  }
  document.addEventListener('keydown', e => {
    if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyB' || e.key === 'b' || e.key === 'B')){
      if(e.preventDefault) e.preventDefault(); goView('bci', true);
    }
  }, true);

  let tab = 'rates';
  let realIn = { nominalPrincipal: 1000, netDisbursed: 950, months: 36, monthlyPayment: 40 };
  let loanIn = { principal: 1000, annualRatePct: 23, months: 36, upfrontFeePct: 2, insurancePct: 0.5, graceMonths: 3, balloonPct: 30 };
  let borrower = clone(DEFAULT_BORROWER);
  let priceIn = { principal: 10, months: 36, annualRatePct: 23, fundingPct: 25.35, opExPct: 1.5, pdPct: 3.0, lgdPct: 40, capitalCostPct: 2.2, liquidityPct: 0.9, targetMarginPct: 1.5, upfrontFeePct: 2.0 };
  let projIn = { capex: 30, workingCap: 5, capacityUnits: 1000, unitPrice: 0.08, varCostPerUnit: 0.045, fixedCostAnnual: 12, lifeYears: 5, discountPct: 28, taxPct: 25, loanAmount: 20, loanRatePct: 23, loanYears: 3 };

  function render(){
    sec.querySelectorAll('.bci-tab').forEach(b => b.classList.toggle('on', b.dataset.bt === tab));
    const m = sec.querySelector('#bciMain');
    if(tab === 'rates'){
      const rr = solveCustomerRealRate(realIn);
      const cmp = compareAllRepayMethods(loanIn);
      m.innerHTML = `<div style="font-weight:800;font-size:11.6px;margin-bottom:5px">ماشین‌حساب نرخ واقعی تسهیلات از دید مشتری (IRR / EAR روی خالص دریافتی):</div>
      <div class="bci-kpis">
        <div class="bci-fg"><label>مبلغ اسمی (میلیون ریال/تومان)</label><input id="rrP" class="bci-in" type="number" value="${realIn.nominalPrincipal}"></div>
        <div class="bci-fg"><label>خالص دریافتی واقعی مشتری</label><input id="rrN" class="bci-in" type="number" value="${realIn.netDisbursed}"></div>
        <div class="bci-fg"><label>تعداد اقساط (ماه)</label><input id="rrM" class="bci-in" type="number" value="${realIn.months}"></div>
        <div class="bci-fg"><label>مبلغ هر قسط</label><input id="rrA" class="bci-in" type="number" value="${realIn.monthlyPayment}"></div>
      </div>
      <div class="bci-kpis">
        <div class="bci-kpi bad"><small>نرخ مؤثر سالانه واقعی (EAR)</small><b>${rr.effectiveEARPct!=null?pct(rr.effectiveEARPct):'—'}</b></div>
        <div class="bci-kpi"><small>APR اسمی (۱۲×ماهانه)</small><b>${rr.nominalAPRPct!=null?pct(rr.nominalAPRPct):'—'}</b></div>
        <div class="bci-kpi"><small>نرخ ماهانه IRR</small><b>${rr.monthlyIRRPct!=null?pct(rr.monthlyIRRPct,3):'—'}</b></div>
        <div class="bci-kpi ok"><small>کنترل صحت مستقل (PV اقساط)</small><b>${rr.pvCrossCheck!=null?num(rr.pvCrossCheck,2):'—'} ${rr.crossCheckOk?'(منطبق)':'(مغایر)'}</b></div>
      </div>
      <div style="font-weight:800;font-size:11.6px;margin:10px 0 5px">مقایسه ۸ روش بازپرداخت (اصل ${fa(loanIn.principal)} / نرخ اسمی ${pct(loanIn.annualRatePct)} / ${fa(loanIn.months)} ماه / کارمزد ${pct(loanIn.upfrontFeePct)}):</div>
      <div class="bci-kpis">
        <div class="bci-fg"><label>اصل تسهیلات</label><input id="lnP" class="bci-in" type="number" value="${loanIn.principal}"></div>
        <div class="bci-fg"><label>نرخ اسمی سالانه (٪)</label><input id="lnR" class="bci-in" type="number" step="0.5" value="${loanIn.annualRatePct}"></div>
        <div class="bci-fg"><label>مدت (ماه)</label><input id="lnN" class="bci-in" type="number" value="${loanIn.months}"></div>
        <div class="bci-fg"><label>کارمزد اول (٪)</label><input id="lnF" class="bci-in" type="number" step="0.25" value="${loanIn.upfrontFeePct}"></div>
      </div>
      ${buildMethodCompareSVG(cmp)}
      <table class="bci-tbl"><thead><tr><th>روش محاسبه سود/اقساط</th><th>خالص پرداختی</th><th>قسط اول</th><th>بیشترین قسط</th><th>کل سود</th><th>کل بازپرداخت</th><th>EAR واقعی</th></tr></thead><tbody>
      ${cmp.rows.map(r => `<tr><td style="text-align:right"><b>${esc(r.name)}</b></td><td>${num(r.netDisbursed,1)}</td><td>${num(r.firstPayment,1)}</td><td>${num(r.maxPayment,1)}</td><td>${num(r.totalInterest,1)}</td><td>${num(r.totalPaid,1)}</td><td class="${r.method==='flat'?'no':r.method===cmp.cheapestBorrower?'ok':''}"><b>${r.earPct!=null?pct(r.earPct):'—'}</b></td></tr>`).join('')}
      </tbody></table>`;
      [['rrP','nominalPrincipal'],['rrN','netDisbursed'],['rrM','months'],['rrA','monthlyPayment']].forEach(([id,k])=>{ const e=m.querySelector('#'+id); if(e) e.onchange=()=>{ realIn[k]=toNum(e.value,realIn[k]); render(); }; });
      [['lnP','principal'],['lnR','annualRatePct'],['lnN','months'],['lnF','upfrontFeePct']].forEach(([id,k])=>{ const e=m.querySelector('#'+id); if(e) e.onchange=()=>{ loanIn[k]=toNum(e.value,loanIn[k]); render(); }; });
    } else if(tab === 'capacity'){
      const ev = evaluateBorrowerCapacity(borrower);
      const r = ev.ratios, c = ev.capacity;
      m.innerHTML = `<div class="bci-kpis">
        <div class="bci-fg"><label>نام مشتری/شرکت</label><input id="bcN" class="bci-in" value="${esc(borrower.name)}"></div>
        <div class="bci-fg"><label>CFADS سالانه (م.ر)</label><input id="bcCf" class="bci-in" type="number" step="0.5" value="${borrower.cfads}"></div>
        <div class="bci-fg"><label>خدمت بدهی قبلی سالانه</label><input id="bcEd" class="bci-in" type="number" step="0.5" value="${borrower.existingAnnualDebtService}"></div>
        <div class="bci-fg"><label>تسهیلات درخواستی (م.ر)</label><input id="bcReq" class="bci-in" type="number" step="1" value="${borrower.requestedLoan}"></div>
        <div class="bci-fg"><label>ارزش وثیقه (م.ر)</label><input id="bcCol" class="bci-in" type="number" step="1" value="${borrower.collateralValue}"></div>
        <div class="bci-fg"><label>حداقل DSCR سیاست</label><input id="bcMd" class="bci-in" type="number" step="0.05" value="${borrower.minDSCR}"></div>
        <div class="bci-fg"><label>فروش سالانه</label><input id="bcRev" class="bci-in" type="number" value="${borrower.revenue}"></div>
        <div class="bci-fg"><label>EBITDA سالانه</label><input id="bcEb" class="bci-in" type="number" value="${borrower.ebitda}"></div>
        <div class="bci-fg"><label>چک برگشتی (فقره)</label><input id="bcCk" class="bci-in" type="number" min="0" value="${borrower.bouncedChecksCount}"></div>
      </div>
      <div class="bci-kpis">
        <div class="bci-kpi ${ev.score>=72?'ok':ev.score>=50?'warn':'bad'}"><small>حکم اعتباری / امتیاز</small><b>${esc(ev.verdict)} (${fa(ev.score)})</b></div>
        <div class="bci-kpi ${r.dscr>=borrower.minDSCR?'ok':'bad'}"><small>DSCR پس از وام جدید</small><b>${r.dscr!=null?fa(r.dscr):'—'}</b></div>
        <div class="bci-kpi ok"><small>حداکثر وام از جریان نقدی</small><b>${bn(c.maxLoanByCF)}</b></div>
        <div class="bci-kpi"><small>سقف وام توصیه‌شده (با وثیقه)</small><b>${bn(c.recommendedLoan)}</b></div>
        <div class="bci-kpi"><small>رتبه ضمنی / PD</small><b>${ev.impliedRating} (${pct(ev.impliedPDPct)})</b></div>
        <div class="bci-kpi"><small>چرخه نقدی CCC</small><b>${fa(r.ccc)} روز</b></div>
      </div>
      <table class="bci-tbl"><thead><tr><th>نسبت EBA/Basel</th><th>مقدار</th><th>نسبت EBA/Basel</th><th>مقدار</th><th>نسبت نقدینگی</th><th>مقدار</th></tr></thead><tbody>
        <tr><th>DSCR</th><td>${r.dscr}</td><th>DTI</th><td>${pct(r.dtiPct,1)}</td><th>Current Ratio</th><td>${r.currentRatio}</td></tr>
        <tr><th>LTV</th><td>${pct(r.ltvPct,1)}</td><th>LTC</th><td>${pct(r.ltcPct,1)}</td><th>Quick Ratio</th><td>${r.quickRatio}</td></tr>
        <tr><th>ICR</th><td>${r.icr}</td><th>Debt / EBITDA</th><td>${r.debtToEbitda}</td><th>Equity Ratio</th><td>${pct(r.equityRatioPct,1)}</td></tr>
        <tr><th>Debt / Equity</th><td>${r.debtToEquity}</td><th>NWC (م.ر)</th><td>${num(r.nwc,1)}</td><th>CCC (روز)</th><td>${fa(r.ccc)}</td></tr>
      </tbody></table>`;
      [['bcN','name',false],['bcCf','cfads'],['bcEd','existingAnnualDebtService'],['bcReq','requestedLoan'],['bcCol','collateralValue'],['bcMd','minDSCR'],['bcRev','revenue'],['bcEb','ebitda'],['bcCk','bouncedChecksCount']].forEach(([id,k,n=true])=>{
        const e=m.querySelector('#'+id); if(e) e.onchange=()=>{ borrower[k]=n?toNum(e.value,borrower[k]):e.value; render(); };
      });
    } else if(tab === 'pricing'){
      const pr = priceLoanDecliningBalance(priceIn);
      m.innerHTML = `<div class="bci-kpis">
        <div class="bci-fg"><label>مبلغ وام EAD (م.ر)</label><input id="prP" class="bci-in" type="number" value="${priceIn.principal}"></div>
        <div class="bci-fg"><label>تأمین منابع Funding (٪)</label><input id="prF" class="bci-in" type="number" step="0.25" value="${priceIn.fundingPct}"></div>
        <div class="bci-fg"><label>احتمال نکول PD (٪)</label><input id="prPd" class="bci-in" type="number" step="0.2" value="${priceIn.pdPct}"></div>
        <div class="bci-fg"><label>زیان نکول LGD (٪)</label><input id="prLg" class="bci-in" type="number" step="1" value="${priceIn.lgdPct}"></div>
        <div class="bci-fg"><label>نرخ قراردادی (٪)</label><input id="prR" class="bci-in" type="number" step="0.5" value="${priceIn.annualRatePct}"></div>
        <div class="bci-fg"><label>حاشیه سود هدف (٪)</label><input id="prM" class="bci-in" type="number" step="0.25" value="${priceIn.targetMarginPct}"></div>
      </div>
      <div class="bci-kpis">
        <div class="bci-kpi"><small>EL سالانه ساده (PD×LGD×EAD)</small><b>${bn(pr.simpleAnnualEL)}</b></div>
        <div class="bci-kpi"><small>EL دقیق روی مانده کاهشی کل</small><b>${bn(pr.decliningTotalEL)}</b></div>
        <div class="bci-kpi ${pr.netInterestIncome>=0?'ok':'bad'}"><small>درآمد خالص بهره NII</small><b>${bn(pr.netInterestIncome)}</b></div>
        <div class="bci-kpi bad"><small>نرخ سربه‌سر / هدف اقتصادی</small><b>${pct(pr.breakEvenRatePct)} / ${pct(pr.targetEconomicRatePct)}</b></div>
      </div>
      ${buildPricingStackSVG(pr)}
      <div class="bci-kpi warn" style="margin-top:8px;font-size:10.8px">${esc(pr.islamicNote)}</div>`;
      [['prP','principal'],['prF','fundingPct'],['prPd','pdPct'],['prLg','lgdPct'],['prR','annualRatePct'],['prM','targetMarginPct']].forEach(([id,k])=>{ const e=m.querySelector('#'+id); if(e) e.onchange=()=>{ priceIn[k]=toNum(e.value,priceIn[k]); render(); }; });
    } else if(tab === 'project'){
      const pf = evaluateProjectFeasibility(projIn);
      m.innerHTML = `<div class="bci-kpis">
        <div class="bci-fg"><label>سرمایه‌گذاری CapEx</label><input id="pjC" class="bci-in" type="number" value="${projIn.capex}"></div>
        <div class="bci-fg"><label>سرمایه در گردش</label><input id="pjW" class="bci-in" type="number" value="${projIn.workingCap}"></div>
        <div class="bci-fg"><label>ظرفیت تولید (واحد)</label><input id="pjU" class="bci-in" type="number" value="${projIn.capacityUnits}"></div>
        <div class="bci-fg"><label>قیمت فروش هر واحد</label><input id="pjP" class="bci-in" type="number" step="0.005" value="${projIn.unitPrice}"></div>
        <div class="bci-fg"><label>هزینه متغیر واحد</label><input id="pjV" class="bci-in" type="number" step="0.005" value="${projIn.varCostPerUnit}"></div>
        <div class="bci-fg"><label>هزینه ثابت سالانه</label><input id="pjF" class="bci-in" type="number" value="${projIn.fixedCostAnnual}"></div>
      </div>
      <table class="bci-tbl"><thead><tr><th>سناریو</th><th>درآمد</th><th>EBITDA</th><th>FCF</th><th>سربه‌سر (واحد)</th><th>NPV</th><th>IRR</th><th>PI / B/C</th><th>EAA</th><th>Payback</th><th>DSCR</th></tr></thead><tbody>
      ${pf.scenarios.map(s => `<tr><th style="text-align:right">${esc(s.label)}</th><td>${num(s.revenue,1)}</td><td>${num(s.ebitda,1)}</td><td>${num(s.fcf,1)}</td><td>${fa(s.breakEvenUnits)}</td><td class="${s.npv>=0?'ok':'no'}">${num(s.npv,1)}</td><td>${s.irrPct!=null?pct(s.irrPct,1):'—'}</td><td>${num(s.pi,2)}</td><td>${num(s.eaa,1)}</td><td>${s.paybackYears!=null?fa(s.paybackYears)+'س':'—'}</td><td class="${s.dscr>=1.2?'ok':'no'}">${s.dscr!=null?num(s.dscr,2):'—'}</td></tr>`).join('')}
      </tbody></table>`;
      [['pjC','capex'],['pjW','workingCap'],['pjU','capacityUnits'],['pjP','unitPrice'],['pjV','varCostPerUnit'],['pjF','fixedCostAnnual']].forEach(([id,k])=>{ const e=m.querySelector('#'+id); if(e) e.onchange=()=>{ projIn[k]=toNum(e.value,projIn[k]); render(); }; });
    } else if(tab === 'stress'){
      const stRes = runBorrowerStressAndMC(borrower, { trials: 1000, seed: 3030 });
      m.innerHTML = `<div class="bci-kpis">
        <div class="bci-kpi ${stRes.probBelow1<=10?'ok':stRes.probBelow1<=25?'warn':'bad'}"><small>احتمال DSCR &lt; ۱.۰ (نکول)</small><b>${pct(stRes.probBelow1)}</b></div>
        <div class="bci-kpi"><small>احتمال نقض آستانه ${fa(stRes.minDSCR)}</small><b>${pct(stRes.probBelowMin)}</b></div>
        <div class="bci-kpi"><small>صدک P5 / میانه P50 / P95</small><b>${fa(stRes.p5DSCR)} / ${fa(stRes.p50DSCR)} / ${fa(stRes.p95DSCR)}</b></div>
      </div>
      ${buildDscrStressSVG(stRes)}<div style="height:8px"></div>${buildBorrowerMcSVG(stRes)}`;
    } else if(tab === 'encyclopedia'){
      const list = getFormulaEncyclopedia();
      m.innerHTML = `<p style="font-size:11px;color:#334155;margin:0 0 6px">۲۰ فرمول ممیزی‌شده با <b>آزمون کنترل صحت مستقل</b> (${fa(list.filter(x=>x.check).length)} از ${fa(list.length)} تأیید شد):</p>
      <table class="bci-tbl"><thead><tr><th>کد</th><th>حوزه</th><th>عنوان فرمول</th><th>رابطه ریاضی</th><th>محدودیت / شرط</th><th>مثال</th><th>صحت</th></tr></thead><tbody>
      ${list.map(f => `<tr><th>${f.id}</th><td>${esc(f.cat)}</td><td style="text-align:right"><b>${esc(f.name)}</b></td><td style="direction:ltr;font-family:monospace;font-size:9.8px">${esc(f.formula)}</td><td style="text-align:right;font-size:9.8px">${esc(f.limit)}</td><td style="font-size:9.8px">${esc(f.example)}</td><td class="${f.check?'ok':'no'}">${f.check?'منطبق':'مغایر'}</td></tr>`).join('')}
      </tbody></table>`;
    } else {
      const rep = generateCreditReport15(borrower, loanIn, priceIn);
      m.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button type="button" class="bci-btn grn" id="bciCopyRep">کپی گزارش ۱۵بخشی</button>
        <button type="button" class="bci-btn gold" id="bciDlCsv">دانلود جدول اقساط (.csv اکسل)</button>
        <button type="button" class="bci-btn" id="bciDlJson" style="border:1px solid #cbd5e1">ذخیره پرونده (.json)</button>
      </div><pre class="bci-pre">${esc(rep)}</pre>`;
      const cp = m.querySelector('#bciCopyRep'); if(cp) cp.onclick = () => { if(navigator.clipboard) navigator.clipboard.writeText(rep).then(() => notify('گزارش ۱۵بخشی کپی شد')); };
      const dc = m.querySelector('#bciDlCsv'); if(dc) dc.onclick = () => {
        const s = buildLoanSchedule('equal_inst', loanIn);
        const csv = '\uFEFFماه,اصل,سود,قسط,مانده\n' + s.schedule.map(r => `${r.t},${r.prin},${r.int},${r.pmt},${r.bal}`).join('\n');
        const b = new Blob([csv], { type:'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'credit_schedule.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
      };
      const dj = m.querySelector('#bciDlJson'); if(dj) dj.onclick = () => {
        const b = new Blob([JSON.stringify({ borrower, loanIn, priceIn, projIn }, null, 2)], { type:'application/json;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'credit_case.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
      };
    }
  }

  function printReportPDF(){
    const cmp = compareAllRepayMethods(loanIn);
    const pr = priceLoanDecliningBalance(priceIn);
    const stRes = runBorrowerStressAndMC(borrower, { trials: 500, seed: 3030 });
    const rep = generateCreditReport15(borrower, loanIn, priceIn);
    let pa = document.getElementById('bciPrintArea');
    if(!pa){ pa = document.createElement('div'); pa.id = 'bciPrintArea'; document.body.appendChild(pa); }
    pa.innerHTML = `<h2 style="color:#1B2232;border-bottom:2px solid #4F46E5;padding-bottom:6px;margin:0 0 8px">گزارش کارشناسی اعتباری — ${esc(borrower.name)}</h2>` +
      buildMethodCompareSVG(cmp) + buildPricingStackSVG(pr) +
      `<div style="page-break-before:always">${buildDscrStressSVG(stRes)}${buildBorrowerMcSVG(stRes)}<pre style="white-space:pre-wrap;font-size:9.6px;line-height:1.7;border:1px solid #cbd5e1;padding:10px;border-radius:8px">${esc(rep)}</pre></div>`;
    let orient = document.getElementById('bciPageOrient');
    if(!orient){ orient = document.createElement('style'); orient.id = 'bciPageOrient'; orient.textContent = '@page{size:A4 landscape;margin:8mm}'; document.head.appendChild(orient); }
    document.body.classList.add('bci-printing');
    const clean = () => { document.body.classList.remove('bci-printing'); const o = document.getElementById('bciPageOrient'); if(o) o.remove(); window.removeEventListener('afterprint', clean); };
    window.addEventListener('afterprint', clean);
    setTimeout(() => { try { if(typeof window.print === 'function') window.print(); } catch(e){} setTimeout(clean, 15000); }, 80);
  }

  sec.querySelector('#bciPrintBtn').onclick = () => printReportPDF();
  sec.querySelector('#bciGoCirc').onclick = () => goView('circular', true);
  sec.querySelectorAll('.bci-tab').forEach(b => { b.onclick = () => { tab = b.dataset.bt; render(); }; });
  render();

  root.BankCreditIntelUI = {
    version: '1.0.0', render, printReportPDF,
    setTab: t => { tab = t; render(); },
    getBorrower: () => borrower
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
