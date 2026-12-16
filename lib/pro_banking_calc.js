/* موتور محاسباتی حرفه‌ای ابزارهای بین‌المللی بانکداری — نسخه ۲۰۲۶ (۱۰۰٪ آفلاین و مستقل) */
(function(root){
  'use strict';

  const toNum = (v, d = 0) => {
    if(v == null || v === '') return d;
    const s = String(v)
      .replace(/[۰-۹]/g, ch => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)))
      .replace(/[٠-٩]/g, ch => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)))
      .replace(/[,٬\s]/g, '').replace(/٫/g, '.');
    if(s === '') return d;
    const n = Number(s);
    return Number.isFinite(n) ? n : d;
  };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round = (x, d = 2) => {
    const f = Math.pow(10, d);
    return Math.round((Number.isFinite(x) ? x : 0) * f) / f;
  };

  // ============== 1. Basel III Finalized: OPE25 SMA + CRE20 + Output Floor ==============
  function calcSMA(p){
    const intInc = toNum(p.intInc), intExp = toNum(p.intExp), iea = Math.max(0, toNum(p.iea));
    const divInc = Math.abs(toNum(p.divInc));
    const otherOpInc = Math.abs(toNum(p.otherOpInc)), otherOpExp = Math.abs(toNum(p.otherOpExp));
    const feeInc = Math.abs(toNum(p.feeInc)), feeExp = Math.abs(toNum(p.feeExp));
    const tradingPL = Math.abs(toNum(p.tradingPL)), bankingPL = Math.abs(toNum(p.bankingPL));
    const scale = Math.max(1e-9, toNum(p.eurBnScale, 1)); // ضریب تبدیل واحد ورودی به میلیارد یورو (پیش‌فرض: ۱ = میلیارد یورو)
    const ildcRaw = Math.abs(intInc - intExp);
    const ildcCapped = iea > 0 ? Math.min(ildcRaw, 0.0225 * iea) : ildcRaw;
    const ildc = ildcCapped + divInc;
    const sc = Math.max(otherOpInc, otherOpExp) + Math.max(feeInc, feeExp);
    const fc = tradingPL + bankingPL;
    const bi = ildc + sc + fc;
    const biEur = bi / scale;
    const b1 = Math.min(biEur, 1);
    const b2 = Math.max(Math.min(biEur, 30) - 1, 0);
    const b3 = Math.max(biEur - 30, 0);
    const bicEur = 0.12 * b1 + 0.15 * b2 + 0.18 * b3;
    const bic = bicEur * scale;
    const losses = Array.isArray(p.annualLosses)
      ? p.annualLosses.map(x => Math.max(0, toNum(x)))
      : String(p.annualLosses || '').split(/[,،;\n\s]+/).filter(Boolean).map(x => Math.max(0, toNum(x)));
    const years = losses.length;
    const avgLoss = years ? losses.reduce((a, b) => a + b, 0) / years : 0;
    const lc = 15 * avgLoss;
    const regime = p.regime || 'BCBS'; // BCBS | EU_CRR3_ILM1 | UK_PRA_ILM1 | US_2026_ILM1
    const bucket = biEur <= 1 ? 1 : (biEur <= 30 ? 2 : 3);
    let ilm = 1;
    let ilmNote = '';
    if(regime !== 'BCBS'){
      ilm = 1;
      ilmNote = `تنظیم حوزه نظارتی (${regime}): ILM برابر ۱ خنثی شده است.`;
    } else if(bucket === 1){
      ilm = 1;
      ilmNote = 'سطح ۱ (BI ≤ ۱ میلیارد یورو): طبق OPE25.11 پیش‌فرض ILM = ۱ است.';
    } else if(years < 5){
      ilm = 1;
      ilmNote = 'سابقه زیان کمتر از ۵ سال: طبق OPE25.10 سرمایه صرفاً بر مبنای BIC محاسبه می‌شود (ILM = ۱).';
    } else if(bic > 0){
      ilm = Math.log(Math.E - 1 + Math.pow(lc / bic, 0.8));
      ilmNote = years >= 10
        ? `مبتنی بر ${years} سال داده زیان واقعی (استاندارد کامل ۱۰ساله).`
        : `دوره گذار با ${years} سال داده زیان (حداقل ۵ سال مجاز است).`;
    }
    const orc = bic * ilm;
    const rwa = 12.5 * orc;
    return {
      ildc: round(ildc, 4), ildcCapApplied: iea > 0 && ildcRaw > 0.0225 * iea,
      sc: round(sc, 4), fc: round(fc, 4), bi: round(bi, 4), biEur: round(biEur, 4),
      bucket, bic: round(bic, 4), avgLoss: round(avgLoss, 4), lossYears: years,
      lc: round(lc, 4), ilm: round(ilm, 4), ilmNote, orc: round(orc, 4), rwa: round(rwa, 4)
    };
  }

  function cre20RiskWeight(exp){
    const cls = exp.exposureClass || 'unrated_corporate';
    const ltv = toNum(exp.ltv, 70);
    const cfDep = !!exp.cfDependent;
    const currencyMismatch = !!exp.currencyMismatch;
    let rw = 100;
    const table = {
      cash_0: 0, sov_aaa_aa: 0, sov_a: 20, sov_bbb: 50, sov_bb_b: 100, sov_below_b: 150, sov_unrated: 100,
      bank_aaa_aa: 20, bank_a: 30, bank_bbb: 50, bank_bb_b: 100, bank_below_b: 150,
      bank_scra_a: 40, bank_scra_b: 75, bank_scra_c: 150,
      corp_aaa_aa: 20, corp_a: 50, corp_bbb: 75, corp_bb: 100, corp_below_bb: 150,
      corp_ig_unrated: 65, unrated_corporate: 100, unrated_sme: 85,
      reg_retail: 75, other_retail: 100, equity_speculative: 400, default_past_due: 150
    };
    if(cls === 'res_re'){
      if(!cfDep){
        rw = ltv <= 50 ? 20 : ltv <= 60 ? 25 : ltv <= 80 ? 30 : ltv <= 90 ? 40 : ltv <= 100 ? 50 : 70;
      } else {
        rw = ltv <= 50 ? 30 : ltv <= 60 ? 35 : ltv <= 80 ? 45 : ltv <= 90 ? 60 : ltv <= 100 ? 75 : 105;
      }
      if(currencyMismatch) rw = Math.min(150, rw * 1.5);
    } else {
      rw = table[cls] != null ? table[cls] : 100;
    }
    const ead = Math.max(0, toNum(exp.ead));
    const ccf = clamp(toNum(exp.ccf, 100), 0, 100) / 100;
    const effEad = ead * ccf;
    const rwa = effEad * (rw / 100);
    const minCap8 = rwa * 0.08;
    return { exposureClass: cls, rw, effEad: round(effEad, 2), rwa: round(rwa, 2), minCap8: round(minCap8, 2), currencyMismatchApplied: cls === 'res_re' && currencyMismatch };
  }

  const OUTPUT_FLOOR_SCHEDULES = {
    EU_CRR3: [
      { year: 2025, pct: 50 }, { year: 2026, pct: 55 }, { year: 2027, pct: 60 },
      { year: 2028, pct: 65 }, { year: 2029, pct: 70 }, { year: 2030, pct: 72.5 }
    ],
    UK_B31: [
      { year: 2027, pct: 60 }, { year: 2028, pct: 65 }, { year: 2029, pct: 70 }, { year: 2030, pct: 72.5 }
    ],
    BCBS_RBC90: [
      { year: 2023, pct: 50 }, { year: 2024, pct: 55 }, { year: 2025, pct: 60 },
      { year: 2026, pct: 65 }, { year: 2027, pct: 70 }, { year: 2028, pct: 72.5 }
    ]
  };

  function calcOutputFloor(modelledRWA, standardisedRWA, scheduleKey){
    const m = Math.max(0, toNum(modelledRWA));
    const s = Math.max(0, toNum(standardisedRWA));
    const sched = OUTPUT_FLOOR_SCHEDULES[scheduleKey] || OUTPUT_FLOOR_SCHEDULES.EU_CRR3;
    const ratio = s > 0 ? (m / s) * 100 : 100;
    const rows = sched.map(r => {
      const floorVal = s * (r.pct / 100);
      const binding = floorVal > m;
      const finalRWA = Math.max(m, floorVal);
      return { year: r.year, pct: r.pct, floorRWA: round(floorVal, 2), finalRWA: round(finalRWA, 2), binding, addOn: round(Math.max(0, floorVal - m), 2) };
    });
    const firstBind = rows.find(r => r.binding) || null;
    return { modelledRWA: round(m, 2), standardisedRWA: round(s, 2), modelToStdPct: round(ratio, 2), schedule: scheduleKey || 'EU_CRR3', rows, firstBindYear: firstBind ? firstBind.year : null };
  }

  // ============== 2. IFRS 9 3-Stage ECL Engine (Marginal Survival) ==============
  function calcIFRS9ECL(p){
    const ead0 = Math.max(0, toNum(p.ead));
    const lgd = clamp(toNum(p.lgd, 45), 0, 100) / 100;
    const eir = toNum(p.eir, 18) / 100;
    const origPD12 = clamp(toNum(p.origPD12, 1.5), 0, 100) / 100;
    const currPD12 = clamp(toNum(p.currPD12, 4.0), 0, 100) / 100;
    const dpd = Math.max(0, toNum(p.dpd, 0));
    const years = clamp(Math.round(toNum(p.maturityYears, 5)), 1, 30);
    const pdRatioTrigger = Math.max(1.1, toNum(p.pdRatioTrigger, 2.0));
    const pdAbsFloor = toNum(p.pdAbsFloor, 0.5) / 100; // واحد درصد
    const sicrWatchlist = !!p.watchlist;
    const stage3Flag = !!p.creditImpaired || dpd > 90;

    let stage = 1, reason = 'عملکرد عادی بدون افزایش معنادار ریسک اعتباری (ECL ۱۲ماهه)';
    if(stage3Flag){
      stage = 3;
      reason = dpd > 90 ? 'بیش از ۹۰ روز تأخیر (پیش‌فرض نکول طبق IFRS 9.B5.5.37 — سود بر مانده خالص)' : 'دارای شواهد عینی نکول / اعتباری مختل‌شده (ECL طول عمر)';
    } else if(dpd > 30 || sicrWatchlist || (origPD12 > 0 && (currPD12 / origPD12) >= pdRatioTrigger && (currPD12 - origPD12) >= pdAbsFloor)){
      stage = 2;
      const why = [];
      if(dpd > 30) why.push('تأخیر بیش از ۳۰ روز (فرض قابل رد SICR)');
      if(sicrWatchlist) why.push('فهرست تحت نظر / امهال / نقض تعهد');
      if(origPD12 > 0 && (currPD12 / origPD12) >= pdRatioTrigger && (currPD12 - origPD12) >= pdAbsFloor) why.push(`رشد PD (${round(currPD12/origPD12, 2)}×)`);
      reason = 'افزایش معنادار ریسک اعتباری (ECL طول عمر): ' + why.join(' + ');
    }

    const horizon = stage === 1 ? 1 : years;
    const scenarios = [
      { key: 'base', label: 'سناریوی پایه', w: toNum(p.wBase, 50) / 100, mult: toNum(p.mBase, 1.0) },
      { key: 'upside', label: 'سناریوی خوش‌بینانه', w: toNum(p.wUp, 25) / 100, mult: toNum(p.mUp, 0.7) },
      { key: 'downside', label: 'سناریوی بدبینانه', w: toNum(p.wDown, 25) / 100, mult: toNum(p.mDown, 1.6) }
    ];
    const wSum = scenarios.reduce((a, s) => a + Math.max(0, s.w), 0) || 1;
    const amort = p.amortizing !== false;

    const scenResults = scenarios.map(sc => {
      const wn = Math.max(0, sc.w) / wSum;
      let surv = 1;
      let ecl = 0;
      const periods = [];
      for(let t = 1; t <= horizon; t++){
        const pd_t = stage === 3 ? (t === 1 ? 1 : 0) : clamp(currPD12 * sc.mult, 0, 0.9999);
        const uncond = stage === 3 ? (t === 1 ? 1 : 0) : surv * pd_t;
        const ead_t = amort ? ead0 * ((years - t + 1) / years) : ead0;
        const df_t = 1 / Math.pow(1 + eir, t);
        const loss_t = uncond * lgd * ead_t * df_t;
        ecl += loss_t;
        periods.push({ t, survPrev: round(surv, 4), pdMarg: round(pd_t, 4), uncondPD: round(uncond, 4), ead: round(ead_t, 2), df: round(df_t, 4), loss: round(loss_t, 2) });
        surv *= (1 - pd_t);
      }
      return { key: sc.key, label: sc.label, weightPct: round(wn * 100, 1), mult: sc.mult, ecl: round(ecl, 2), weightedECL: round(ecl * wn, 2), periods };
    });

    const totalECL = scenResults.reduce((a, s) => a + s.weightedECL, 0);
    const coveragePct = ead0 > 0 ? (totalECL / ead0) * 100 : 0;
    const netCarrying = Math.max(0, ead0 - totalECL);
    const interestBase = stage === 3 ? netCarrying : ead0;
    return {
      stage, reason, horizonYears: horizon, totalECL: round(totalECL, 2),
      coveragePct: round(coveragePct, 2), netCarrying: round(netCarrying, 2),
      interestAccrualBase: round(interestBase, 2),
      interestNote: stage === 3 ? 'IFRS 9.5.4.1(b): سود باید بر «مانده دفتری خالص» شناسایی شود.' : 'سود همچنان بر «مانده دفتری ناخالص» شناسایی می‌شود.',
      scenarios: scenResults
    };
  }

  // ============== 3. LCR / NSFR / Leverage / CAMELS ==============
  function calcLiquidityAndCAMELS(p){
    const l1 = Math.max(0, toNum(p.hqlaL1));
    const l2a = Math.max(0, toNum(p.hqlaL2A)) * 0.85;
    const l2b = Math.max(0, toNum(p.hqlaL2B)) * 0.50;
    const rawHQLA = l1 + l2a + l2b;
    // سقف‌های بازل ۳: Level 2 ≤ ۴۰٪ کل HQLA و Level 2B ≤ ۱۵٪ کل HQLA
    const l2Cap = Math.min(l2a + l2b, l1 * (2 / 3));
    const l2bEff = Math.min(l2b, l1 * (15 / 85));
    const hqla = l1 + Math.min(l2Cap, l2a + l2bEff);
    const outflows = Math.max(0, toNum(p.outflows30));
    const inflowsCapped = Math.min(Math.max(0, toNum(p.inflows30)), outflows * 0.75);
    const netOut = Math.max(0, outflows - inflowsCapped);
    const lcr = netOut > 0 ? (hqla / netOut) * 100 : 0;

    const asf = Math.max(0, toNum(p.asf));
    const rsf = Math.max(0, toNum(p.rsf));
    const nsfr = rsf > 0 ? (asf / rsf) * 100 : 0;

    const tier1 = Math.max(0, toNum(p.tier1));
    const totalExp = Math.max(0, toNum(p.totalExposure));
    const lev = totalExp > 0 ? (tier1 / totalExp) * 100 : 0;

    // CAMELS (استاندارد Masood et al. 2016 / وزن‌های رایج: C 20%, A 20%, M 25%, E 15%, L 10%, S 10%)
    const car = toNum(p.car, 12);
    const npl = toNum(p.npl, 3.0);
    const effRatio = toNum(p.effRatio, 32); // NIE / (OI - LLP)
    const roaa = toNum(p.roaa, 1.3);
    const roace = toNum(p.roace, 18);
    const ldr = toNum(p.ldr, 72);
    const secRatio = toNum(p.secRatio, 20);

    const scoreBand = (v, b) => v > b[0] ? 1 : v >= b[1] ? 2 : v >= b[2] ? 3 : v >= b[3] ? 4 : 5;
    const scoreBandLow = (v, b) => v < b[0] ? 1 : v <= b[1] ? 2 : v <= b[2] ? 3 : v <= b[3] ? 4 : 5;

    const cR = scoreBand(car, [11, 8, 4, 1]);
    const aR = scoreBandLow(npl, [1.5, 3.49, 6.9, 9.5]);
    const mR = scoreBandLow(effRatio, [25.001, 30.9, 38.9, 45.9]);
    const e1 = scoreBand(roaa, [1.5, 1.25, 1.01, 0.75]);
    const e2 = scoreBand(roace, [21.999, 17, 10, 7]);
    const eR = (e1 + e2) / 2;
    const lR = scoreBandLow(ldr, [60, 64.9, 69.9, 80]);
    const sR = scoreBand(secRatio, [80, 71, 65, 60]);
    const composite = 0.20 * cR + 0.20 * aR + 0.25 * mR + 0.15 * eR + 0.10 * lR + 0.10 * sR;
    const rounded = clamp(Math.round(composite), 1, 5);
    const labels = ['', 'بسیار سالم (نگرانی حداقل)', 'اساساً سالم (بهبودهای جزئی)', 'متوسط (نیاز به اقدام اصلاحی)', 'پرریسک (نگرانی جدی نظارتی)', 'بحرانی (مداخله فوری)'];

    return {
      lcr: { hqlaRaw: round(rawHQLA, 2), hqlaCapped: round(hqla, 2), netOutflows: round(netOut, 2), ratio: round(lcr, 2), pass: lcr >= 100 },
      nsfr: { ratio: round(nsfr, 2), pass: nsfr >= 100 },
      leverage: { ratio: round(lev, 2), pass: lev >= 3 },
      camels: {
        components: [
          { code: 'C', name: 'کفایت سرمایه (CAR)', weight: 20, value: car + '%', rating: cR },
          { code: 'A', name: 'کیفیت دارایی (NPL)', weight: 20, value: npl + '%', rating: aR },
          { code: 'M', name: 'مدیریت و کارایی (NIE/NetOI)', weight: 25, value: effRatio + '%', rating: mR },
          { code: 'E', name: 'سودآوری (ROAA / ROACE)', weight: 15, value: `${roaa}% / ${roace}%`, rating: round(eR, 2) },
          { code: 'L', name: 'نقدینگی (LDR)', weight: 10, value: ldr + '%', rating: lR },
          { code: 'S', name: 'حساسیت بازار (اوراق/دارایی)', weight: 10, value: secRatio + '%', rating: sR }
        ],
        composite: round(composite, 2),
        roundedRating: rounded,
        label: labels[rounded]
      }
    };
  }

  // ============== 4. IRRBB BCBS SRP31 / d578 (July 2024 Recalibration, eff. 2026-01-01) ==============
  const SRP31_SHOCKS = {
    USD: { p: 200, s: 300, l: 225, note: 'BCBS d578 (۲۰۲۶) — بلندمدت از ۱۵۰ به ۲۲۵ تغییر یافت' },
    EUR: { p: 225, s: 350, l: 200, note: 'BCBS d578 (۲۰۲۶) — UK PRA از ژوئیه ۲۰۲۶؛ EU 2024/856 هنوز ۲۰۰/۲۵۰/۱۰۰' },
    EUR_EU2024: { p: 200, s: 250, l: 100, note: 'Commission Delegated Reg (EU) 2024/856' },
    GBP: { p: 275, s: 425, l: 250, note: 'BCBS d578 (۲۰۲۶)' },
    JPY: { p: 100, s: 100, l: 100, note: 'BCBS d578 (۲۰۲۶)' },
    CHF: { p: 175, s: 250, l: 200, note: 'BCBS d578 (۲۰۲۶)' },
    CNY: { p: 225, s: 300, l: 150, note: 'BCBS d578 (۲۰۲۶)' },
    CAD: { p: 200, s: 275, l: 175, note: 'BCBS d578 (۲۰۲۶)' },
    AUD: { p: 350, s: 425, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    TRY: { p: 400, s: 500, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    SAR: { p: 275, s: 375, l: 250, note: 'BCBS d578 (۲۰۲۶)' },
    INR: { p: 325, s: 475, l: 225, note: 'BCBS d578 (۲۰۲۶)' },
    HKD: { p: 225, s: 375, l: 200, note: 'BCBS d578 (۲۰۲۶)' },
    SGD: { p: 175, s: 250, l: 225, note: 'BCBS d578 (۲۰۲۶)' },
    KRW: { p: 225, s: 350, l: 225, note: 'BCBS d578 (۲۰۲۶)' },
    SEK: { p: 275, s: 425, l: 200, note: 'BCBS d578 (۲۰۲۶)' },
    BRL: { p: 400, s: 500, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    MXN: { p: 400, s: 500, l: 200, note: 'BCBS d578 (۲۰۲۶)' },
    ZAR: { p: 325, s: 500, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    IDR: { p: 400, s: 500, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    ARS: { p: 400, s: 500, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    RUB: { p: 400, s: 500, l: 300, note: 'BCBS d578 (۲۰۲۶)' },
    IRR_CUSTOM: { p: 400, s: 500, l: 300, note: 'ارز بومی دلخواه (سقف‌های بازل ۴۰۰/۵۰۰/۳۰۰؛ برای ایران قابل تنظیم دستی)' }
  };

  function calcIRRBB(p){
    const ccy = p.currency || 'USD';
    const ref = SRP31_SHOCKS[ccy] || SRP31_SHOCKS.USD;
    const shP = toNum(p.shockParallel, ref.p);
    const shS = toNum(p.shockShort, ref.s);
    const shL = toNum(p.shockLong, ref.l);
    const tier1 = Math.max(1e-6, toNum(p.tier1, 100));
    const buckets = Array.isArray(p.buckets) && p.buckets.length ? p.buckets : [
      { label: '0-3M', t: 0.125, asset: 400, liab: 700 },
      { label: '3-6M', t: 0.375, asset: 250, liab: 300 },
      { label: '6-12M', t: 0.75, asset: 300, liab: 260 },
      { label: '1-2Y', t: 1.5, asset: 350, liab: 180 },
      { label: '2-3Y', t: 2.5, asset: 300, liab: 120 },
      { label: '3-5Y', t: 4.0, asset: 320, liab: 90 },
      { label: '5-7Y', t: 6.0, asset: 180, liab: 40 },
      { label: '7-10Y', t: 8.5, asset: 120, liab: 20 },
      { label: '10Y+', t: 14.0, asset: 80, liab: 10 }
    ];
    const shockAt = (type, t) => {
      const sShort = shS * Math.exp(-t / 4);
      const sLong = shL * (1 - Math.exp(-t / 4));
      if(type === 'parallel_up') return shP;
      if(type === 'parallel_down') return -shP;
      if(type === 'steepener') return -0.65 * sShort + 0.9 * sLong;
      if(type === 'flattener') return 0.8 * sShort - 0.6 * sLong;
      if(type === 'short_up') return sShort;
      return -sShort;
    };
    const scenarioDefs = [
      ['parallel_up', 'موازی صعودی'], ['parallel_down', 'موازی نزولی'],
      ['steepener', 'شیب‌دهنده (Steepener)'], ['flattener', 'تخت‌کننده (Flattener)'],
      ['short_up', 'کوتاه‌مدت صعودی'], ['short_down', 'کوتاه‌مدت نزولی']
    ];
    const baseRate = toNum(p.baseRate, 5) / 100;
    const totalA = buckets.reduce((a, b) => a + toNum(b.asset), 0);
    const totalL = buckets.reduce((a, b) => a + toNum(b.liab), 0);
    const wDA = totalA ? buckets.reduce((a, b) => a + toNum(b.asset) * toNum(b.t), 0) / totalA : 0;
    const wDL = totalL ? buckets.reduce((a, b) => a + toNum(b.liab) * toNum(b.t), 0) / totalL : 0;
    const dGap = wDA - (totalA ? (totalL / totalA) * wDL : 0);

    // محاسبه PV01 و ΔEVE (تنزیل مجدد جریان نقدی - Full Revaluation ساده با فرض کوپن/اصل در نقطه میانی سطل)
    const results = scenarioDefs.map(([key, label]) => {
      let dEVE = 0;
      const curve = [];
      for(const b of buckets){
        const t = Math.max(0.05, toNum(b.t));
        const dsBp = shockAt(key, t);
        const ds = dsBp / 10000;
        const net = toNum(b.asset) - toNum(b.liab);
        const pv0 = net / Math.pow(1 + baseRate, t);
        const pv1 = net / Math.pow(Math.max(0.0001, 1 + baseRate + ds), t);
        dEVE += (pv1 - pv0);
        curve.push({ label: b.label, t, shockBp: round(dsBp, 1) });
      }
      const loss = Math.max(0, -dEVE);
      const lossPctT1 = (loss / tier1) * 100;
      return { key, label, dEVE: round(dEVE, 2), loss: round(loss, 2), lossPctT1: round(lossPctT1, 2), outlierBreach: lossPctT1 > 15, curve };
    });

    const worst = results.reduce((a, b) => b.lossPctT1 > a.lossPctT1 ? b : a, results[0]);
    // ۱-year ΔNII بر اساس شکاف تجدید قیمت‌گذاری سطل‌های <= 1 سال
    const gap1Y = buckets.filter(b => toNum(b.t) <= 1).reduce((a, b) => a + (toNum(b.asset) - toNum(b.liab)) * (1 - toNum(b.t)), 0);
    const dNIIUp = gap1Y * (shP / 10000);
    const dNIIDown = gap1Y * (-shP / 10000);
    const maxNIILossPctT1 = (Math.max(0, -dNIIUp, -dNIIDown) / tier1) * 100;

    return {
      currency: ccy, note: ref.note, shocks: { p: shP, s: shS, l: shL },
      totalAssets: round(totalA, 2), totalLiabs: round(totalL, 2),
      durationA: round(wDA, 2), durationL: round(wDL, 2), durationGap: round(dGap, 2),
      scenarios: results, worstScenario: worst,
      eveOutlierBreach: worst.lossPctT1 > 15,
      nii: { gap1Y: round(gap1Y, 2), dNIIUp: round(dNIIUp, 2), dNIIDown: round(dNIIDown, 2), maxLossPctT1: round(maxNIILossPctT1, 2), euOutlierBreach: maxNIILossPctT1 > 5 }
    };
  }

  // ============== 5. FTP / RAROC / EVA / r_min ==============
  function calcRAROC(p){
    const E = Math.max(1e-6, toNum(p.exposure, 100));
    const c = clamp(toNum(p.ecRatioPct, 10), 0.1, 100) / 100;
    const C = E * c;
    const r = toNum(p.loanRatePct, 23) / 100;
    const baseFTP = toNum(p.baseFtpPct, 16) / 100;
    const lp = toNum(p.liqPremPct, 2) / 100;
    const f = baseFTP + lp;
    const phi = toNum(p.feePct, 1) / 100;
    const o = toNum(p.opCostPct, 1.5) / 100;
    const pd = clamp(toNum(p.pdPct, 2.5), 0, 100) / 100;
    const lgd = clamp(toNum(p.lgdPct, 40), 0, 100) / 100;
    const t = clamp(toNum(p.taxPct, 25), 0, 99) / 100;
    const h = toNum(p.hurdlePct, 25) / 100;
    const el = pd * lgd;
    const spreadIncome = (r - f) * E;
    const feeIncome = phi * E;
    const equityIncome = f * C;
    const opCost = o * E;
    const elCost = el * E;
    const preTax = spreadIncome + feeIncome + equityIncome - opCost - elCost;
    const afterTax = (1 - t) * preTax;
    const raroc = afterTax / C;
    const eva = (raroc - h) * C;
    const rMin = f + o + el - phi + c * (h / (1 - t) - f);
    return {
      exposure: round(E, 2), econCapital: round(C, 2), ftpPct: round(f * 100, 3),
      elPct: round(el * 100, 3), spreadIncome: round(spreadIncome, 2),
      feeIncome: round(feeIncome, 2), equityIncome: round(equityIncome, 2),
      opCost: round(opCost, 2), elCost: round(elCost, 2),
      preTaxProfit: round(preTax, 2), afterTaxProfit: round(afterTax, 2),
      rarocPct: round(raroc * 100, 2), eva: round(eva, 2),
      rMinPct: round(rMin * 100, 2),
      valueCreative: raroc >= h
    };
  }

  // ============== 6. Bond/Sukuk YTM, Duration, Convexity & FRTB 97.5% ES ==============
  function calcBondAndMarketRisk(p){
    const face = Math.max(1e-6, toNum(p.face, 1000));
    const couponRate = toNum(p.couponPct, 20) / 100;
    const price = Math.max(1e-6, toNum(p.price, 920));
    const years = Math.max(0.25, toNum(p.years, 3));
    const freq = Math.max(1, Math.round(toNum(p.freq, 2)));
    const shiftBps = toNum(p.shiftBps, 100);
    const n = Math.max(1, Math.round(years * freq));
    const cpn = face * (couponRate / freq);
    const pvOf = y => {
      let pv = 0;
      for(let i = 1; i <= n; i++){
        const cf = i === n ? cpn + face : cpn;
        pv += cf / Math.pow(1 + y / freq, i);
      }
      return pv;
    };
    // حل‌کننده Newton-Raphson با fallback دوپخشی (Bisection)
    let lo = -0.05, hi = 2.0, ytm = Math.max(0.001, couponRate);
    for(let k = 0; k < 80; k++){
      const mid = (lo + hi) / 2;
      if(pvOf(mid) > price) lo = mid; else hi = mid;
      ytm = mid;
    }
    let macSum = 0, convSum = 0;
    const yPer = ytm / freq;
    for(let i = 1; i <= n; i++){
      const cf = i === n ? cpn + face : cpn;
      const df = Math.pow(1 + yPer, i);
      const pv = cf / df;
      const tYr = i / freq;
      macSum += tYr * pv;
      convSum += pv * i * (i + 1) / (freq * freq * Math.pow(1 + yPer, 2));
    }
    const macDur = macSum / price;
    const modDur = macDur / (1 + yPer);
    const conv = convSum / price;
    const dv01 = modDur * price * 0.0001;
    const dy = shiftBps / 10000;
    const approxPct = (-modDur * dy + 0.5 * conv * dy * dy) * 100;
    const exactShiftPrice = pvOf(ytm + dy);
    // Parametric VaR & FRTB 97.5% Expected Shortfall
    const portVal = Math.max(0, toNum(p.portfolioValue, 1000));
    const dailyVol = Math.max(0, toNum(p.dailyVolPct, 1.5)) / 100;
    const horizonDays = Math.max(1, toNum(p.horizonDays, 10));
    const scaleSig = portVal * dailyVol * Math.sqrt(horizonDays);
    const z95 = 1.64485362695, z975 = 1.95996398454, z99 = 2.32634787404;
    const phi975 = Math.exp(-0.5 * z975 * z975) / Math.sqrt(2 * Math.PI);
    const esMult975 = phi975 / 0.025; // ≈ 2.337803
    return {
      ytmPct: round(ytm * 100, 3), macDur: round(macDur, 3), modDur: round(modDur, 3),
      convexity: round(conv, 3), dv01: round(dv01, 4),
      shiftBps, approxPriceChangePct: round(approxPct, 3),
      exactNewPrice: round(exactShiftPrice, 2), exactChangePct: round(((exactShiftPrice - price) / price) * 100, 3),
      var95: round(scaleSig * z95, 2), var99: round(scaleSig * z99, 2),
      frtbES975: round(scaleSig * esMult975, 2), esMult975: round(esMult975, 4)
    };
  }

  // ============== 7. Altman Z/Z'/Z''/EM + Beneish M-Score + DuPont & CCC ==============
  function calcCorporateForensics(p){
    const ca = toNum(p.ca), cl = toNum(p.cl), ta = Math.max(1e-6, toNum(p.ta));
    const re = toNum(p.re), ebit = toNum(p.ebit), eq = toNum(p.equity), tl = Math.max(1e-6, toNum(p.tl));
    const sales = Math.max(1e-6, toNum(p.sales)), mve = toNum(p.mve, eq);
    const x1 = (ca - cl) / ta, x2 = re / ta, x3 = ebit / ta, x4Mkt = mve / tl, x4Book = eq / tl, x5 = sales / ta;
    const zPub = 1.2 * x1 + 1.4 * x2 + 3.3 * x3 + 0.6 * x4Mkt + 1.0 * x5;
    const zPriv = 0.717 * x1 + 0.847 * x2 + 3.107 * x3 + 0.42 * x4Book + 0.998 * x5;
    const zNonMfg = 6.56 * x1 + 3.26 * x2 + 6.72 * x3 + 1.05 * x4Book;
    const zEM = 3.25 + zNonMfg;
    const zone = (v, lo, hi) => v < lo ? 'منطقه بحران (Distress)' : v <= hi ? 'منطقه خاکستری (Gray)' : 'منطقه امن (Safe)';

    // Beneish M-Score (t vs t-1)
    const ar = toNum(p.ar), ar1 = Math.max(1e-6, toNum(p.arPrev));
    const sales1 = Math.max(1e-6, toNum(p.salesPrev));
    const cogs = toNum(p.cogs), cogs1 = toNum(p.cogsPrev);
    const ca1 = toNum(p.caPrev), ppe = toNum(p.ppe), ppe1 = toNum(p.ppePrev);
    const sec = toNum(p.sec), sec1 = toNum(p.secPrev), ta1 = Math.max(1e-6, toNum(p.taPrev));
    const dep = toNum(p.dep), dep1 = toNum(p.depPrev);
    const sga = toNum(p.sga), sga1 = toNum(p.sgaPrev);
    const ltd = toNum(p.ltd), ltd1 = toNum(p.ltdPrev), cl1 = toNum(p.clPrev);
    const ni = toNum(p.ni), cfo = toNum(p.cfo);

    const dsri = (ar / sales) / (ar1 / sales1);
    const gm = (sales - cogs) / sales;
    const gm1 = (sales1 - cogs1) / sales1;
    const gmi = gm !== 0 ? gm1 / gm : 1;
    const aqDen1 = 1 - (ca1 + ppe1 + sec1) / ta1;
    const aqNum = 1 - (ca + ppe + sec) / ta;
    const aqi = Math.abs(aqDen1) > 1e-6 ? aqNum / aqDen1 : 1;
    const sgi = sales / sales1;
    const depR = (ppe + dep) > 0 ? dep / (ppe + dep) : 0;
    const depR1 = (ppe1 + dep1) > 0 ? dep1 / (ppe1 + dep1) : 0;
    const depi = depR > 0 ? depR1 / depR : 1;
    const sgai = (sga1 / sales1) > 0 ? (sga / sales) / (sga1 / sales1) : 1;
    const lev = (cl + ltd) / ta, lev1 = (cl1 + ltd1) / ta1;
    const lvgi = lev1 > 0 ? lev / lev1 : 1;
    const tata = (ni - cfo) / ta;
    const mScore = -4.84 + 0.92 * dsri + 0.528 * gmi + 0.404 * aqi + 0.892 * sgi + 0.115 * depi - 0.172 * sgai + 4.679 * tata - 0.327 * lvgi;
    const mFlag = mScore > -1.78 ? 'هشدار بالا: احتمال دستکاری سود (M > -1.78)' : mScore < -2.22 ? 'گزارشگری نسبتاً شفاف (M < -2.22)' : 'ناحیه بینابینی (-2.22 تا -1.78 — نیازمند بررسی یادداشت‌ها)';

    // CCC & DuPont
    const inv = toNum(p.inv), ap = toNum(p.ap), intExp = Math.max(1e-6, toNum(p.intExp, 1));
    const dio = cogs > 0 ? (inv / cogs) * 365 : 0;
    const dso = (ar / sales) * 365;
    const dpo = cogs > 0 ? (ap / cogs) * 365 : 0;
    const ccc = dio + dso - dpo;
    const wcNeed = (sales / 365) * Math.max(0, ccc);
    const ebt = toNum(p.ebt, ni > 0 ? ni / 0.75 : ni);
    const taxBurden = Math.abs(ebt) > 1e-6 ? ni / ebt : 1;
    const intBurden = Math.abs(ebit) > 1e-6 ? ebt / ebit : 1;
    const opMargin = ebit / sales;
    const eqMult = eq > 0 ? ta / eq : 0;
    const roeDupont = taxBurden * intBurden * opMargin * x5 * eqMult;
    const icr = ebit / intExp;
    const currRatio = cl > 0 ? ca / cl : 0;
    const quickRatio = cl > 0 ? (ca - inv) / cl : 0;

    return {
      altman: {
        zPub: round(zPub, 2), zPubZone: zone(zPub, 1.81, 2.99),
        zPriv: round(zPriv, 2), zPrivZone: zone(zPriv, 1.23, 2.90),
        zNonMfg: round(zNonMfg, 2), zNonMfgZone: zone(zNonMfg, 1.10, 2.60),
        zEM: round(zEM, 2)
      },
      beneish: {
        indices: { dsri: round(dsri, 3), gmi: round(gmi, 3), aqi: round(aqi, 3), sgi: round(sgi, 3), depi: round(depi, 3), sgai: round(sgai, 3), lvgi: round(lvgi, 3), tata: round(tata, 4) },
        mScore: round(mScore, 3), flag: mFlag, suspicious: mScore > -1.78
      },
      efficiency: { dio: round(dio, 1), dso: round(dso, 1), dpo: round(dpo, 1), ccc: round(ccc, 1), wcNeed: round(wcNeed, 2), icr: round(icr, 2), currRatio: round(currRatio, 2), quickRatio: round(quickRatio, 2) },
      dupont: { taxBurden: round(taxBurden, 3), intBurden: round(intBurden, 3), opMarginPct: round(opMargin * 100, 2), assetTurn: round(x5, 2), eqMult: round(eqMult, 2), roePct: round(roeDupont * 100, 2) }
    };
  }

  // ============== 8. Benford's Law AML Forensic + AML 0–100 Scorer ==============
  function calcBenford(rawText, threshold){
    const nums = String(rawText || '')
      .replace(/[۰-۹]/g, ch => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)))
      .replace(/[٠-٩]/g, ch => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)))
      .replace(/[,٬]/g, '').replace(/٫/g, '.')
      .match(/-?\d+(?:\.\d+)?/g) || [];
    const vals = nums.map(Number).filter(x => Number.isFinite(x) && Math.abs(x) > 0).map(Math.abs);
    const counts = Array(10).fill(0);
    const dupMap = new Map();
    let roundCount = 0, nearThresh = 0;
    const thr = Math.max(0, toNum(threshold, 0));
    for(const v of vals){
      const s = v.toExponential().replace(/^0\./, '');
      const d = Number(s[0]);
      if(d >= 1 && d <= 9) counts[d]++;
      dupMap.set(v, (dupMap.get(v) || 0) + 1);
      if(v >= 100 && Math.abs(v - Math.round(v / 100) * 100) < 1e-6) roundCount++;
      if(thr > 0 && v >= thr * 0.85 && v < thr) nearThresh++;
    }
    const n = vals.length;
    const rows = [];
    let mad = 0, chi2 = 0;
    for(let d = 1; d <= 9; d++){
      const eP = Math.log10(1 + 1 / d);
      const oP = n ? counts[d] / n : 0;
      const diff = oP - eP;
      mad += Math.abs(diff);
      const eC = n * eP;
      if(eC > 0) chi2 += Math.pow(counts[d] - eC, 2) / eC;
      const se = n > 0 ? Math.sqrt(eP * (1 - eP) / n) : 1;
      const z = n > 0 && se > 0 ? (Math.abs(diff) - (1 / (2 * n))) / se : 0;
      rows.push({ digit: d, count: counts[d], obsPct: round(oP * 100, 2), expPct: round(eP * 100, 2), diffPct: round(diff * 100, 2), zStat: round(Math.max(0, z), 2), flag: Math.max(0, z) > 1.96 });
    }
    mad = mad / 9;
    const conformity = n < 30 ? 'حجم نمونه کم (حداقل ۳۰ تا ۱۰۰+ برای اعتبار آماری)' :
      mad < 0.006 ? 'تطابق بسیار نزدیک (Close Conformity)' :
      mad < 0.012 ? 'تطابق قابل قبول (Acceptable)' :
      mad < 0.015 ? 'مرزی (Marginal Conformity)' : 'عدم تطابق (Nonconformity — نیازمند بازرسی تخصصی)';
    const duplicates = [...dupMap.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([val, count]) => ({ val, count }));
    return {
      n, mad: round(mad, 5), chi2: round(chi2, 2), chi2Crit95: 15.51, chi2Reject: n >= 30 && chi2 > 15.51,
      conformity, rows, duplicates,
      roundPct: n ? round((roundCount / n) * 100, 1) : 0,
      structuringHits: nearThresh, threshold: thr
    };
  }

  function calcAMLRisk(p){
    const cust = clamp(toNum(p.customer, 2), 1, 5);
    const geo = clamp(toNum(p.geography, 2), 1, 5);
    const prod = clamp(toNum(p.product, 2), 1, 5);
    const chan = clamp(toNum(p.channel, 2), 1, 5);
    const pep = p.isPEP ? 18 : 0;
    const opaqueUBO = p.opaqueUBO ? 16 : 0;
    const sanctionHit = p.sanctionHit ? 35 : 0;
    const base = ((cust * 0.30 + geo * 0.25 + prod * 0.25 + chan * 0.20) - 1) / 4 * 65;
    const score = clamp(Math.round(base + pep + opaqueUBO + sanctionHit), 0, 100);
    const tier = score >= 75 ? ['بحرانی (Red)', '#9b1c1c', 'توقف فوری تراکنش، مسدودی و ارسال فوری گزارش عملیات مشکوک (STR)']
      : score >= 50 ? ['بالا (Orange)', '#c2410c', 'بررسی اجباری تحلیلگر ارشد AML ظرف ۴۸ ساعت و مراقبت تشدیدشده (EDD)']
      : score >= 25 ? ['متوسط (Amber)', '#a16207', 'کنترل خودکار ثانویه و ممیزی دوره‌ای']
      : ['پایین (Green)', '#0f6d43', 'پردازش عادی (CDD استاندارد)'];
    return { score, tier: tier[0], color: tier[1], action: tier[2] };
  }

  // ============== 9. Model Risk Monitoring (PSI, KS, Gini/AUC, Brier) ==============
  function calcModelMonitoring(bins){
    const rows = (Array.isArray(bins) ? bins : []).map(b => ({
      band: String(b.band || ''),
      exp: Math.max(0.0001, toNum(b.expPct) / 100),
      act: Math.max(0.0001, toNum(b.actPct) / 100),
      predPD: clamp(toNum(b.predPD) / 100, 0, 1),
      obsDR: clamp(toNum(b.obsDR) / 100, 0, 1)
    }));
    const expSum = rows.reduce((a, r) => a + r.exp, 0) || 1;
    const actSum = rows.reduce((a, r) => a + r.act, 0) || 1;
    let psi = 0, totBad = 0, totGood = 0, avgPred = 0, avgObs = 0, brier = 0;
    const detail = rows.map(r => {
      const e = r.exp / expSum, a = r.act / actSum;
      const contrib = (a - e) * Math.log(a / e);
      psi += contrib;
      const bad = a * r.obsDR, good = a * (1 - r.obsDR);
      totBad += bad; totGood += good;
      avgPred += a * r.predPD; avgObs += a * r.obsDR;
      brier += a * (r.obsDR * Math.pow(1 - r.predPD, 2) + (1 - r.obsDR) * Math.pow(r.predPD, 2));
      return { band: r.band, expPct: round(e * 100, 2), actPct: round(a * 100, 2), psiContrib: round(contrib, 4), bad, good, predPDPct: round(r.predPD * 100, 2), obsDRPct: round(r.obsDR * 100, 2) };
    });
    let cumBad = 0, cumGood = 0, prevGood = 0, auc = 0, ks = 0;
    for(const d of detail){
      const sb = totBad > 0 ? d.bad / totBad : 0;
      const sg = totGood > 0 ? d.good / totGood : 0;
      cumBad += sb; cumGood += sg;
      ks = Math.max(ks, Math.abs(cumBad - cumGood));
      auc += (prevGood + cumGood) * 0.5 * sb;
      prevGood = cumGood;
    }
    if(auc < 0.5) auc = 1 - auc;
    const gini = 2 * auc - 1;
    const calGapPP = (avgObs - avgPred) * 100;
    const psiRag = psi < 0.10 ? ['سبز (پایدار)', '#0f6d43'] : psi < 0.25 ? ['نارنجی (تغییر محسوس)', '#b45309'] : ['قرمز (رانش شدید جمعیت)', '#9b1c1c'];
    return {
      psi: round(psi, 4), psiRag: psiRag[0], psiColor: psiRag[1],
      ks: round(ks, 3), auc: round(auc, 3), gini: round(gini, 3),
      avgPredPDPct: round(avgPred * 100, 2), avgObsDRPct: round(avgObs * 100, 2),
      calibrationGapPP: round(calGapPP, 2), calPass: Math.abs(calGapPP) <= 2,
      brierScore: round(brier, 4), detail
    };
  }

  // ============== 10. Payment Identifiers & ISO 20022 pacs.008 SR2026 ==============
  function mod97(numStr){
    let rem = 0;
    for(let i = 0; i < numStr.length; i++){
      const c = numStr.charCodeAt(i);
      if(c >= 48 && c <= 57) rem = (rem * 10 + (c - 48)) % 97;
      else if(c >= 65 && c <= 90){
        const v = c - 55; // A=10..Z=35
        rem = (rem * 100 + v) % 97;
      } else return -1;
    }
    return rem;
  }

  function validateIBAN(raw){
    const s = String(raw || '').replace(/[۰-۹]/g, ch => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch))).replace(/\s+/g, '').toUpperCase();
    if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return { valid: false, iban: s, reason: 'ساختار یا طول شبا/IBAN نامعتبر است.' };
    if(s.startsWith('IR') && s.length !== 26) return { valid: false, iban: s, reason: 'شبا ایران باید دقیقاً ۲۶ کاراکتر باشد.' };
    const rearranged = s.slice(4) + s.slice(0, 4);
    const rem = mod97(rearranged);
    return {
      valid: rem === 1, iban: s, country: s.slice(0, 2), checkDigits: s.slice(2, 4),
      formatted: s.replace(/(.{4})/g, '$1 ').trim(),
      bankCode: s.startsWith('IR') ? s.slice(4, 7) : null,
      mod97: rem,
      reason: rem === 1 ? 'معتبر (MOD 97-10 = 1)' : `نامعتبر (باقیمانده MOD 97 = ${rem})`
    };
  }

  function validateLEI(raw){
    const s = String(raw || '').replace(/\s+/g, '').toUpperCase();
    if(!/^[A-Z0-9]{18}\d{2}$/.test(s)) return { valid: false, lei: s, reason: 'LEI طبق ISO 17442 باید ۲۰ کاراکتر (۱۸ حرف/رقم + ۲ رقم کنترل) باشد.' };
    const rem = mod97(s);
    return { valid: rem === 1, lei: s, lou: s.slice(0, 4), checkDigits: s.slice(18, 20), mod97: rem, reason: rem === 1 ? 'معتبر (ISO 17442 MOD 97-10 = 1)' : `نامعتبر (باقیمانده = ${rem})` };
  }

  function validateBIC(raw){
    const s = String(raw || '').replace(/\s+/g, '').toUpperCase();
    const ok = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(s);
    return { valid: ok, bic: s, length: s.length, country: ok ? s.slice(4, 6) : null, branch: ok ? (s.slice(8, 11) || 'XXX (مرکزی)') : null, reason: ok ? 'ساختار ISO 9362 معتبر است.' : 'BIC باید دقیقاً ۸ یا ۱۱ کاراکتر باشد.' };
  }

  function validateLuhn(raw){
    const s = String(raw || '').replace(/[۰-۹]/g, ch => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(ch))).replace(/[\s\-]/g, '');
    if(!/^\d{12,19}$/.test(s)) return { valid: false, pan: s, reason: 'شماره کارت باید بین ۱۲ تا ۱۹ رقم باشد.' };
    let sum = 0, dbl = false;
    for(let i = s.length - 1; i >= 0; i--){
      let d = s.charCodeAt(i) - 48;
      if(dbl){ d *= 2; if(d > 9) d -= 9; }
      sum += d; dbl = !dbl;
    }
    return { valid: sum % 10 === 0, pan: s, bin: s.slice(0, 6), reason: sum % 10 === 0 ? 'معتبر (الگوریتم Luhn)' : 'نامعتبر (رقم کنترل Luhn مطابقت ندارد)' };
  }

  function genUETR(){
    if(typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID().toLowerCase();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  function xmlEsc(s){
    return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function buildPacs008(p){
    const rail = p.rail === 'SEPA' ? 'SEPA' : 'CBPR+';
    const msgId = String(p.msgId || 'MSG' + Date.now()).slice(0, 35);
    const e2e = String(p.endToEndId || 'NOTPROVIDED').slice(0, 35);
    const uetr = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(p.uetr || '')) ? p.uetr : genUETR();
    const ccy = String(p.ccy || 'EUR').toUpperCase().slice(0, 3);
    const amt = round(Math.max(0.01, toNum(p.amount, 10000)), 2).toFixed(2);
    const chrg = rail === 'SEPA' ? 'SLEV' : (['DEBT','CRED','SHAR'].includes(p.chrgBr) ? p.chrgBr : 'SHAR');
    const dbtrBIC = String(p.dbtrBIC || 'DEUTDEFFXXX').toUpperCase().trim();
    const cdtrBIC = String(p.cdtrBIC || 'BNPAFRPPXXX').toUpperCase().trim();
    const dbtrTwn = String(p.dbtrTown || '').trim(), dbtrCtry = String(p.dbtrCountry || '').toUpperCase().trim();
    const cdtrTwn = String(p.cdtrTown || '').trim(), cdtrCtry = String(p.cdtrCountry || '').toUpperCase().trim();
    const ustrd = String(p.remittance || '').trim().slice(0, 140);
    const creDt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const sttlmDt = String(p.sttlmDt || creDt.slice(0, 10));

    const errors = [];
    if(!validateBIC(dbtrBIC).valid) errors.push('BIC بانک مبدأ (DbtrAgt) نامعتبر است.');
    if(!validateBIC(cdtrBIC).valid) errors.push('BIC بانک مقصد (CdtrAgt) نامعتبر است.');
    if(!/^[A-Z]{3}$/.test(ccy)) errors.push('کد ارز ISO 4217 باید ۳ حرف باشد.');
    if(!dbtrTwn || !/^[A-Z]{2}$/.test(dbtrCtry)) errors.push('قانون CBPR+ SR2026 (از ۱۵ نوامبر ۲۰۲۶): فیلدهای ساختاریافته TwnNm و Ctry برای بدهکار الزامی‌اند.');
    if(!cdtrTwn || !/^[A-Z]{2}$/.test(cdtrCtry)) errors.push('قانون CBPR+ SR2026 (از ۱۵ نوامبر ۲۰۲۶): فیلدهای ساختاریافته TwnNm و Ctry برای ذی‌نفع الزامی‌اند.');
    if(rail === 'CBPR+' && p.chrgBr === 'SLEV') errors.push('SLEV در شبکه CBPR+ رد می‌شود (فقط DEBT/CRED/SHAR مجاز است).');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08">
  <FIToFICstmrCdtTrf>
    <GrpHdr>
      <MsgId>${xmlEsc(msgId)}</MsgId>
      <CreDtTm>${xmlEsc(creDt)}</CreDtTm>
      <NbOfTxs>1</NbOfTxs>
      <SttlmInf><SttlmMtd>INDA</SttlmMtd></SttlmInf>
    </GrpHdr>
    <CdtTrfTxInf>
      <PmtId>
        <EndToEndId>${xmlEsc(e2e)}</EndToEndId>
        <UETR>${xmlEsc(uetr)}</UETR>
      </PmtId>
      <IntrBkSttlmAmt Ccy="${xmlEsc(ccy)}">${amt}</IntrBkSttlmAmt>
      <IntrBkSttlmDt>${xmlEsc(sttlmDt)}</IntrBkSttlmDt>
      <ChrgBr>${chrg}</ChrgBr>
      <Dbtr>
        <Nm>${xmlEsc(p.dbtrName || 'Originator Co')}</Nm>
        <PstlAdr><TwnNm>${xmlEsc(dbtrTwn)}</TwnNm><Ctry>${xmlEsc(dbtrCtry)}</Ctry></PstlAdr>
      </Dbtr>
      <DbtrAgt><FinInstnId><BICFI>${xmlEsc(dbtrBIC)}</BICFI></FinInstnId></DbtrAgt>
      <CdtrAgt><FinInstnId><BICFI>${xmlEsc(cdtrBIC)}</BICFI></FinInstnId></CdtrAgt>
      <Cdtr>
        <Nm>${xmlEsc(p.cdtrName || 'Beneficiary Co')}</Nm>
        <PstlAdr><TwnNm>${xmlEsc(cdtrTwn)}</TwnNm><Ctry>${xmlEsc(cdtrCtry)}</Ctry></PstlAdr>
      </Cdtr>${ustrd ? `\n      <RmtInf><Ustrd>${xmlEsc(ustrd)}</Ustrd></RmtInf>` : ''}
    </CdtTrfTxInf>
  </FIToFICstmrCdtTrf>
</Document>`;
    return { valid: errors.length === 0, rail, uetr, chrgBr: chrg, errors, xml };
  }

  // ============== 11. Trade Finance Deadlines (UCP 600 / URDG 758 / ISP98) ==============
  function addBusinessDays(startISO, days, weekendMode){
    const d = new Date(startISO + 'T12:00:00Z');
    if(isNaN(d.getTime())) return null;
    const isWeekend = dt => {
      const wd = dt.getUTCDay(); // 0=Sun .. 6=Sat
      return weekendMode === 'IR' ? (wd === 4 || wd === 5) : (wd === 0 || wd === 6);
    };
    let added = 0;
    while(added < days){
      d.setUTCDate(d.getUTCDate() + 1);
      if(!isWeekend(d)) added++;
    }
    return d;
  }
  function addCalendarDays(startISO, days){
    const d = new Date(startISO + 'T12:00:00Z');
    if(isNaN(d.getTime())) return null;
    d.setUTCDate(d.getUTCDate() + days);
    return d;
  }
  function fmtDate(d){
    if(!d) return '—';
    const iso = d.toISOString().slice(0, 10);
    let fa = iso;
    try { fa = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year:'numeric', month:'2-digit', day:'2-digit' }).format(d); } catch(e){}
    return `${iso} (${fa})`;
  }
  function calcTradeDeadlines(p){
    const mode = p.weekendMode === 'IR' ? 'IR' : 'INTL';
    const base = String(p.eventDate || new Date().toISOString().slice(0, 10));
    const ship = String(p.shipmentDate || base);
    const rule = p.rule || 'UCP600';
    const out = [];
    if(rule === 'UCP600'){
      out.push({ title: 'مهلت بررسی اسناد توسط بانک (ماده 14(b) UCP 600 — حداکثر ۵ روز بانکی)', date: fmtDate(addBusinessDays(base, 5, mode)) });
      out.push({ title: 'آخرین مهلت ارائه اسناد حمل (ماده 14(c) UCP 600 — ۲۱ روز تقویمی از تاریخ حمل)', date: fmtDate(addCalendarDays(ship, 21)) });
    } else if(rule === 'URDG758'){
      out.push({ title: 'مهلت بررسی مطالبه ضمانت‌نامه (ماده 20(a) URDG 758 — حداکثر ۵ روز کاری)', date: fmtDate(addBusinessDays(base, 5, mode)) });
      out.push({ title: 'حداکثر تعلیق در تقاضای «تمدید یا پرداخت» (ماده 23 URDG 758 — ۳۰ روز تقویمی)', date: fmtDate(addCalendarDays(base, 30)) });
    } else {
      out.push({ title: 'بازه منطقی اعلام مغایرت در Standby LC (ISP98 Rule 5.01 — ۳ روز کاری)', date: fmtDate(addBusinessDays(base, 3, mode)) });
      out.push({ title: 'سقف بررسی در ISP98 (۷ روز کاری)', date: fmtDate(addBusinessDays(base, 7, mode)) });
    }
    return { rule, weekendMode: mode, items: out, legalNote: 'قواعد ICC فقط در صورت درج صریح در متن اعتبار اسنادی یا ضمانت‌نامه حاکم هستند (قانون آمره کشوری نیستند).' };
  }

  // ============== 12. Operational Resilience (BCBS POR / DORA) + Open-Source Stack ==============
  function calcResilienceGap(services){
    return (Array.isArray(services) ? services : []).map(s => {
      const tol = Math.max(0.1, toNum(s.toleranceHrs, 2));
      const rto = Math.max(0, toNum(s.rtoHrs, 3));
      const rpo = Math.max(0, toNum(s.rpoMins, 15));
      const gap = rto - tol;
      return {
        name: String(s.name || ''),
        tier: String(s.tier || 'حیاتی'),
        toleranceHrs: tol, rtoHrs: rto, rpoMins: rpo,
        gapHrs: round(gap, 2),
        pass: gap <= 0,
        status: gap <= 0 ? 'منطبق (درون آستانه تحمل اختلال)' : `شکاف تاب‌آوری (+${round(gap, 2)} ساعت)`
      };
    });
  }

  const GLOBAL_OSS_BENCHMARK = [
    { name:'Apache Fineract 1.16.1', category:'Core Banking', license:'Apache 2.0', release:'2026-10-26', focus:'موتور هسته بانکی REST (وام، سپرده، حسابداری دوبل، چندمستأجری)' },
    { name:'TigerBeetle', category:'Ledger DB', license:'Apache 2.0', release:'جاری', focus:'پایگاه داده تراکنش مالی پرتوان با ثبت بدهکار/بستانکار تغییرناپذیر' },
    { name:'Formance Ledger', category:'Programmable Ledger', license:'MIT/Apache', release:'جاری', focus:'دفترکل دوبل برنامه‌پذیر با PostgreSQL' },
    { name:'Open Bank Project API', category:'Open Banking', license:'AGPL/Enterprise', release:'جاری', focus:'لایه API بانکداری باز (PSD2 / XS2A / Berlin Group)' },
    { name:'QuantLib (C++ / Python)', category:'Quant Pricing', license:'BSD', release:'جاری', focus:'مرجع متن‌باز قیمت‌گذاری اوراق، سوآپ، منحنی بازده و مونت‌کارلو' },
    { name:'OpenGamma Strata', category:'Risk / Rates', license:'Apache 2.0', release:'جاری', focus:'محاسبات نظارتی FRTB، ISDA SIMM، مارجین و نرخ بهره' },
    { name:'ORE (Open Risk Engine)', category:'XVA / Portfolio Risk', license:'Modified BSD', release:'جاری', focus:'موتور CVA/DVA/FVA/KVA و شبیه‌سازی پرتفوی بر پایه QuantLib' },
    { name:'finmath lib (Java)', category:'Derivatives / MC', license:'Apache 2.0', release:'جاری', focus:'مدل‌های نرخ بهره، LMM، مشتقات الگوریتمی و CVA/DVA' },
    { name:'BIAN Service Landscape 14.0', category:'Architecture', license:'Standard', release:'2026-02', focus:'۵ حوزه، ۳۸ دامنه، ۳۲۰+ دامنه سرویس و ۲۵۸ API هم‌راستا با ISO 20022' },
    { name:'lukefreyman-ai/model-risk-monitoring', category:'MRM', license:'GitHub OSS', release:'2026', focus:'پایش PSI، CSI، KS، Gini/AUC و شکاف کالیبراسیون' },
    { name:'AML Forensic Analytics', category:'AML / Forensics', license:'GitHub OSS', release:'2026', focus:'آزمون Benford، کشف الگوی مشکوک و امتیازدهی ۰ تا ۱۰۰' }
  ];

  const api = {
    version: '1.0.0',
    toNum,
    calcSMA,
    cre20RiskWeight,
    OUTPUT_FLOOR_SCHEDULES,
    calcOutputFloor,
    calcIFRS9ECL,
    calcLiquidityAndCAMELS,
    SRP31_SHOCKS,
    calcIRRBB,
    calcRAROC,
    calcBondAndMarketRisk,
    calcCorporateForensics,
    calcBenford,
    calcAMLRisk,
    calcModelMonitoring,
    validateIBAN,
    validateLEI,
    validateBIC,
    validateLuhn,
    genUETR,
    buildPacs008,
    calcTradeDeadlines,
    calcResilienceGap,
    GLOBAL_OSS_BENCHMARK
  };

  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ProBankingCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
