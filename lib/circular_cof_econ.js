/*! CircularCoFEcon v1.0.0 — 100% Offline Global Bank Cost-of-Funds, ALM/FTP & Advanced Engineering Economics Engine
 *  Companion to CircularEngine v1.0.0 (lib/circular_architect.js) & CircularAI v1.0.0 (lib/circular_ai.js)
 *  Zero external dependencies. Pure closed-form quantitative banking & engineering economics formulas.
 *  Context: Bank Shahr Credit Advisory & ALM Suite (Persian RTL)
 */
(function(root){
  'use strict';

  const CE = (typeof module !== 'undefined' && module.exports)
    ? require('./circular_architect.js')
    : root.CircularEngine;
  if(!CE) throw new Error('CircularCoFEcon requires CircularEngine (lib/circular_architect.js)');

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const toFa = s => String(s == null ? '' : s).replace(/\d/g, d => FA_DIGITS[+d]);
  const round = (v, d = 2) => { const p = Math.pow(10, d); return Math.round((Number(v) || 0) * p) / p; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (v, d = 2) => toFa(Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const pct = (v, d = 2) => toFa(round(v, d)) + '٪';
  const bn = v => toFa(round(v, 2)) + ' م.ر';
  const rt = s => '\u202B' + String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\u202C';
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- Default Bank Liability Mix (representative Iranian commercial bank structure, editable) ----------
  const DEFAULT_LIABILITY_MIX = [
    { id: 'casa',      name: 'قرض‌الحسنه جاری (CASA)',    sharePct: 26, ratePct: 0.0,  rrrPct: 12, opExPct: 3.1, insPct: 0.35, ltpPct: 0.0,  stablePct: 82, asfPct: 90, runoffPct: 10, color: '#0E8C6B' },
    { id: 'savings',   name: 'قرض‌الحسنه پس‌انداز',       sharePct: 10, ratePct: 0.0,  rrrPct: 10, opExPct: 2.2, insPct: 0.35, ltpPct: 0.4,  stablePct: 85, asfPct: 95, runoffPct: 5,  color: '#14B8A6' },
    { id: 'short',     name: 'کوتاه‌مدت عادی/ویژه',       sharePct: 22, ratePct: 10.5, rrrPct: 10, opExPct: 1.4, insPct: 0.35, ltpPct: 1.1,  stablePct: 60, asfPct: 80, runoffPct: 20, color: '#3B82F6' },
    { id: 'term1y',    name: 'بلندمدت یک‌ساله',           sharePct: 20, ratePct: 20.5, rrrPct: 10, opExPct: 0.8, insPct: 0.35, ltpPct: 2.0,  stablePct: 92, asfPct: 100,runoffPct: 0,  color: '#6366F1' },
    { id: 'term2y',    name: 'بلندمدت دوساله / گواهی',    sharePct: 9,  ratePct: 22.5, rrrPct: 10, opExPct: 0.6, insPct: 0.35, ltpPct: 2.8,  stablePct: 96, asfPct: 100,runoffPct: 0,  color: '#8B5CF6' },
    { id: 'interbank', name: 'بین‌بانکی / اوراق بدهی',    sharePct: 5,  ratePct: 24.0, rrrPct: 0,  opExPct: 0.25,insPct: 0.0,  ltpPct: 3.2,  stablePct: 40, asfPct: 50, runoffPct: 50, color: '#F59E0B' },
    { id: 'equity',    name: 'حقوق صاحبان سهام (Tier 1)', sharePct: 8,  ratePct: 34.0, rrrPct: 0,  opExPct: 0.0, insPct: 0.0,  ltpPct: 0.0,  stablePct: 100,asfPct: 100,runoffPct: 0,  color: '#DC2626', isEquity: true }
  ];

  // ==================== ۱. محاسبه جامع بهای تمام‌شده پول بانک (Global Cost of Funds + RRR Gross-Up) ====================
  function calcBankCostOfFunds(buckets, opts){
    const o = Object.assign({ taxPct: 25, hqlaYieldPct: 19.0, floatBufferPct: 2.0, marginalShiftBps: 250, equityCoE: 34.0, rrrRemunPct: 0.0 }, opts || {});
    const list = (Array.isArray(buckets) && buckets.length ? buckets : DEFAULT_LIABILITY_MIX).map(b => clone(b));
    const totalShare = list.reduce((s, b) => s + Math.max(0, Number(b.sharePct) || 0), 0) || 100;
    const tax = clamp(Number(o.taxPct) || 25, 0, 60) / 100;
    const floatBuf = clamp(Number(o.floatBufferPct) || 0, 0, 12) / 100;
    const rrrRemun = Math.max(0, Number(o.rrrRemunPct) || 0) / 100;

    let nomWeighted = 0, rrrDragWeighted = 0, opExWeighted = 0, insWeighted = 0, ltpWeighted = 0, eqWeighted = 0;
    let debtShare = 0, eqShare = 0, waccAfterTax = 0, avgAsf = 0, avgRunoff = 0;

    const rows = list.map(b => {
      const w = Math.max(0, Number(b.sharePct) || 0) / totalShare;
      const rNom = (b.isEquity ? Number(o.equityCoE || b.ratePct) : Number(b.ratePct) || 0) / 100;
      const rrr = b.isEquity ? 0 : clamp(Number(b.rrrPct) || 0, 0, 40) / 100;
      const op = Math.max(0, Number(b.opExPct) || 0) / 100;
      const ins = b.isEquity ? 0 : Math.max(0, Number(b.insPct) || 0) / 100;
      const ltp = b.isEquity ? 0 : Math.max(0, Number(b.ltpPct) || 0) / 100;
      const fBuf = b.isEquity ? 0 : floatBuf;
      const usable = Math.max(0.45, 1 - rrr - fBuf);

      // Exact Effective Cost with Statutory Reserve Gross-Up (adjusted for any RRR remuneration)
      const baseAllIn = rNom + op + ins + ltp;
      const rrrCredit = rrr * rrrRemun;
      const allInEff = b.isEquity ? rNom : (baseAllIn - rrrCredit) / usable;
      const rrrDrag = b.isEquity ? 0 : Math.max(0, allInEff - baseAllIn);

      if(b.isEquity){ eqShare += w; eqWeighted += w * rNom; waccAfterTax += w * rNom; }
      else {
        debtShare += w;
        nomWeighted += w * rNom;
        opExWeighted += w * op;
        insWeighted += w * ins;
        ltpWeighted += w * ltp;
        rrrDragWeighted += w * rrrDrag;
        waccAfterTax += w * allInEff * (1 - tax);
      }
      avgAsf += w * (Number(b.asfPct) || 0);
      avgRunoff += w * (Number(b.runoffPct) || 0);

      return {
        id: b.id, name: b.name, color: b.color || '#334155', isEquity: !!b.isEquity,
        weightPct: round(w * 100, 1),
        ratePct: round(rNom * 100, 2),
        rrrPct: round(rrr * 100, 1),
        usablePct: round(usable * 100, 1),
        opExPct: round(op * 100, 2),
        insPct: round(ins * 100, 2),
        ltpPct: round(ltp * 100, 2),
        rrrDragPct: round(rrrDrag * 100, 2),
        allInEffPct: round(allInEff * 100, 2),
        contribPct: round(w * allInEff * 100, 2)
      };
    });

    const avgDebtCoF = debtShare > 0 ? ((nomWeighted + opExWeighted + insWeighted + ltpWeighted + rrrDragWeighted) / debtShare) * 100 : 0;
    const totalBlendedCoF = (nomWeighted + opExWeighted + insWeighted + ltpWeighted + rrrDragWeighted + eqWeighted) * 100;
    // Marginal CoF (incremental funding cost — EBA/BIS standard for new credit circular pricing!)
    const margCandidates = rows.filter(r => !r.isEquity && ['short', 'term1y', 'term2y', 'interbank'].includes(r.id));
    const margW = margCandidates.reduce((s, r) => s + r.weightPct, 0) || 1;
    const marginalBase = margCandidates.length
      ? margCandidates.reduce((s, r) => s + r.weightPct * r.allInEffPct, 0) / margW
      : avgDebtCoF;
    const marginalAllInFTP = marginalBase + (Number(o.marginalShiftBps) || 0) / 100;
    const preTaxWacc = totalBlendedCoF;
    const afterTaxWacc = waccAfterTax * 100;
    const casaShare = rows.filter(r => r.id === 'casa' || r.id === 'savings').reduce((s, r) => s + r.weightPct, 0);

    const waterfall = [
      { key: 'nom',  label: 'نرخ سود اسمی',         val: round(nomWeighted * 100, 2), color: '#1D4ED8', kind: 'base' },
      { key: 'rrr',  label: 'بار ذخیره قانونی/فلو', val: round(rrrDragWeighted * 100, 2), color: '#F59E0B', kind: 'add' },
      { key: 'opex', label: 'عملیاتی/شعب/IT',       val: round(opExWeighted * 100, 2), color: '#8B5CF6', kind: 'add' },
      { key: 'ins',  label: 'ضمانت سپرده',          val: round(insWeighted * 100, 2), color: '#06B6D4', kind: 'add' },
      { key: 'ltp',  label: 'صرف نقدینگی LTP',      val: round(ltpWeighted * 100, 2), color: '#EC4899', kind: 'add' },
      { key: 'eq',   label: 'هزینه سرمایه Tier1',   val: round(eqWeighted * 100, 2), color: '#DC2626', kind: 'add' },
      { key: 'tot',  label: 'کل بهای تمام‌شده',     val: round(totalBlendedCoF, 2), color: '#0f172a', kind: 'total' }
    ];

    return {
      rows, waterfall,
      avgNominalRate: round(nomWeighted * 100, 2),
      avgDebtCoF: round(avgDebtCoF, 2),
      blendedCoF: round(totalBlendedCoF, 2),
      preTaxWacc: round(preTaxWacc, 2),
      afterTaxWacc: round(afterTaxWacc, 2),
      marginalBaseCoF: round(marginalBase, 2),
      marginalAllInFTP: round(marginalAllInFTP, 2),
      casaRatioPct: round(casaShare, 1),
      avgAsfPct: round(avgAsf, 1),
      avgRunoffPct: round(avgRunoff, 1),
      rrrDragTotalPct: round(rrrDragWeighted * 100, 2),
      avgDepositRateDebtPct: debtShare > 0 ? round((nomWeighted / debtShare) * 100, 2) : 0
    };
  }

  // ==================== ۲. منحنی بازده Nelson-Siegel و FTP هم‌سررسید ۵جزئی (Basel III / EBA) ====================
  function nelsonSiegelRate(tYears, beta0, beta1, beta2, tau){
    const t = Math.max(0.02, tYears);
    const x = t / Math.max(0.1, tau);
    const f1 = (1 - Math.exp(-x)) / x;
    const f2 = f1 - Math.exp(-x);
    return beta0 + beta1 * f1 + beta2 * f2;
  }

  function calcMatchedMaturityFTP(opts){
    const o = Object.assign({
      beta0: 29.5, beta1: -4.5, beta2: 2.2, tau: 1.5,
      termMonths: 24, ltpScale: 1.0, lcrBufferBps: 85, nsfrAdjBps: 45, optionCostBps: 60,
      creditSpreadBps: 240, opExBps: 140, targetMarginBps: 180
    }, opts || {});
    const tenors = [3, 6, 9, 12, 18, 24, 36, 48, 60];
    const curve = tenors.map(m => {
      const t = m / 12;
      const spot = nelsonSiegelRate(t, o.beta0, o.beta1, o.beta2, o.tau);
      // Instantaneous forward rate f(t) = β0 + β1*e^(-t/τ) + β2*(t/τ)*e^(-t/τ)
      const x = t / Math.max(0.1, o.tau);
      const fwd = o.beta0 + o.beta1 * Math.exp(-x) + o.beta2 * x * Math.exp(-x);
      const ltp = (0.35 + 0.65 * Math.sqrt(t) * 1.15) * o.ltpScale;
      const lcr = o.lcrBufferBps / 100;
      const nsfr = ((m > 12 ? 1 : 0.4) * o.nsfrAdjBps) / 100;
      const opt = ((m >= 18 ? 1 : 0.5) * o.optionCostBps) / 100;
      const ftp = spot + ltp + lcr + nsfr + opt;
      const loanPrice = ftp + (o.creditSpreadBps + o.opExBps + o.targetMarginBps) / 100;
      return {
        months: m, years: round(t, 2),
        spotPct: round(spot, 2), fwdPct: round(fwd, 2),
        ltpPct: round(ltp, 2), lcrPct: round(lcr, 2), nsfrPct: round(nsfr, 2), optPct: round(opt, 2),
        ftpPct: round(ftp, 2), loanPricePct: round(loanPrice, 2)
      };
    });
    // Pick nearest tenor or interpolate exact termMonths
    const tSel = Math.max(0.08, (Number(o.termMonths) || 24) / 12);
    const spotSel = nelsonSiegelRate(tSel, o.beta0, o.beta1, o.beta2, o.tau);
    const ltpSel = (0.35 + 0.65 * Math.sqrt(tSel) * 1.15) * o.ltpScale;
    const lcrSel = o.lcrBufferBps / 100;
    const nsfrSel = ((o.termMonths > 12 ? 1 : 0.4) * o.nsfrAdjBps) / 100;
    const optSel = ((o.termMonths >= 18 ? 1 : 0.5) * o.optionCostBps) / 100;
    const allInFTP = spotSel + ltpSel + lcrSel + nsfrSel + optSel;
    const breakEvenLoan = allInFTP + (o.creditSpreadBps + o.opExBps) / 100;
    const targetLoan = breakEvenLoan + o.targetMarginBps / 100;
    const shape = o.beta1 < -1 ? 'صعودی نرمال (Normal)' : o.beta1 > 1.5 ? 'معکوس / انقباضی (Inverted)' : 'تخت (Flat)';
    return {
      curve, params: o, curveShape: shape,
      selected: {
        termMonths: o.termMonths,
        spotPct: round(spotSel, 2), ltpPct: round(ltpSel, 2), lcrPct: round(lcrSel, 2),
        nsfrPct: round(nsfrSel, 2), optPct: round(optSel, 2),
        allInFTP: round(allInFTP, 2), breakEvenLoan: round(breakEvenLoan, 2), targetLoan: round(targetLoan, 2)
      }
    };
  }

  // ==================== ۳. مدل‌سازی سپرده‌های بدون سررسید NMD / CASA (Basel III SRP31 / IRRBB d578) ====================
  function calcNMDCoreModel(opts){
    const o = Object.assign({
      totalNMD: 1000, segment: 'retail_trans', coreSharePct: 80, passThroughBeta: 0.12,
      depositRatePct: 0.0, marketRatePct: 28.0, annualDecayPct: 18.0, opExPct: 2.8, rrrPct: 12.0
    }, opts || {});
    // Basel SRP31 behavioral maturity caps (in years): retail_trans=5Y, retail_non=4.5Y, wholesale=4Y
    const capY = o.segment === 'retail_trans' ? 5.0 : o.segment === 'retail_non' ? 4.5 : 4.0;
    const coreCapPct = o.segment === 'retail_trans' ? 90 : o.segment === 'retail_non' ? 70 : 50;
    const coreEffPct = Math.min(clamp(o.coreSharePct, 0, 100), coreCapPct);
    const nonCorePct = 100 - coreEffPct;
    const coreAmt = o.totalNMD * (coreEffPct / 100);
    const nonCoreAmt = o.totalNMD * (nonCorePct / 100);

    // Replication portfolio tranches (months) weighted by exponential decay capped at capY
    const tranches = [1, 3, 6, 12, 24, 36, 48, 60].filter(m => m / 12 <= capY + 0.01);
    const decay = clamp(o.annualDecayPct, 2, 80) / 100;
    const rawW = tranches.map((m, i) => {
      const tPrev = i === 0 ? 0 : tranches[i - 1] / 12;
      const tCur = m / 12;
      return Math.exp(-decay * tPrev) - Math.exp(-decay * tCur);
    });
    const tailW = Math.exp(-decay * (tranches[tranches.length - 1] / 12));
    rawW[rawW.length - 1] += tailW;
    const sumW = rawW.reduce((a, b) => a + b, 0) || 1;

    const rMkt = Number(o.marketRatePct) / 100;
    const rDep = Number(o.depositRatePct) / 100;
    const usable = Math.max(0.5, 1 - Number(o.rrrPct) / 100);
    let walCoreY = 0, edvCore = 0, blendedYield = 0;

    const replication = tranches.map((m, i) => {
      const wCore = rawW[i] / sumW;
      const t = m / 12;
      // Upward liquidity curve proxy for tranche yield
      const y = rMkt * (0.94 + 0.03 * Math.sqrt(t));
      const amt = coreAmt * wCore;
      const netSpread = y * usable - rDep - Number(o.opExPct) / 100;
      const pvSpread = amt * netSpread * ((1 - Math.pow(1 + y, -t)) / Math.max(0.001, y));
      walCoreY += wCore * t;
      edvCore += pvSpread;
      blendedYield += wCore * y;
      return { months: m, shareOfCorePct: round(wCore * 100, 1), amount: round(amt, 1), yieldPct: round(y * 100, 2), pvSpread: round(pvSpread, 2) };
    });

    const totalWAL = (coreEffPct / 100) * walCoreY + (nonCorePct / 100) * (1 / 12);
    const shockUp = 200; // +200 bps parallel rate shock (Basel IRRBB)
    const ratePaidAfterShock = Number(o.depositRatePct) + (shockUp / 100) * o.passThroughBeta;
    const annualFranchiseMargin = (blendedYield * usable - rDep - Number(o.opExPct) / 100) * coreAmt;
    const impliedAvgRateAfterRRR = ((rDep + Number(o.opExPct) / 100) / usable) * 100;

    return {
      segment: o.segment, capYears: capY, coreCapPct,
      coreEffPct: round(coreEffPct, 1), nonCorePct: round(nonCorePct, 1),
      coreAmt: round(coreAmt, 1), nonCoreAmt: round(nonCoreAmt, 1),
      walCoreYears: round(walCoreY, 2), totalWALYears: round(totalWAL, 2),
      replication, economicValueAdded: round(edvCore, 2),
      annualFranchiseMargin: round(annualFranchiseMargin, 2),
      impliedEffectiveCostPct: round(impliedAvgRateAfterRRR, 2),
      ratePaidAfter200bpsShockPct: round(ratePaidAfterShock, 2),
      depositValueRatioPct: o.totalNMD > 0 ? round((edvCore / o.totalNMD) * 100, 2) : 0
    };
  }

  // ==================== ۴. CAPM / WACC بانک و نرخ بازده حقوق صاحبان سهام ====================
  function calcBankCAPM_WACC(opts){
    const o = Object.assign({
      rfPct: 24.0, betaUnlevered: 0.45, erpPct: 7.5, countryRiskPct: 3.5, sizePremiumPct: 1.5,
      debtToEquity: 9.0, avgDebtCostPct: 18.5, taxPct: 25.0, payoutRatioPct: 35.0, opExOverAssetsPct: 2.3, creditLossPct: 1.1
    }, opts || {});
    const tax = clamp(o.taxPct, 0, 60) / 100;
    const dE = Math.max(0.5, Number(o.debtToEquity) || 9);
    // Hamada levered beta for financial institution (simplified illustrative gearing adjustment)
    const betaEff = o.betaUnlevered * (1 + (1 - tax) * Math.min(dE, 4) * 0.25);
    const coE = o.rfPct + betaEff * o.erpPct + o.countryRiskPct + o.sizePremiumPct;
    const wD = dE / (1 + dE), wE = 1 / (1 + dE);
    const afterTaxDebt = o.avgDebtCostPct * (1 - tax);
    const afterTaxWACC = wD * afterTaxDebt + wE * coE;
    const preTaxWACC = wD * o.avgDebtCostPct + wE * (coE / Math.max(0.4, 1 - tax));
    const minReqNIM = wE * (coE / Math.max(0.4, 1 - tax)) + o.opExOverAssetsPct + o.creditLossPct;
    const sgr = coE * (1 - clamp(o.payoutRatioPct, 0, 100) / 100);
    return {
      betaLevered: round(betaEff, 2),
      coEPct: round(coE, 2),
      debtWeightPct: round(wD * 100, 1),
      equityWeightPct: round(wE * 100, 1),
      afterTaxDebtPct: round(afterTaxDebt, 2),
      afterTaxWACCPct: round(afterTaxWACC, 2),
      preTaxWACCPct: round(preTaxWACC, 2),
      minRequiredNIMPct: round(minReqNIM, 2),
      sustainableGrowthPct: round(sgr, 2)
    };
  }

  // ==================== ۵. قیمت‌گذاری اعتباری مبتنی بر ریسک (Risk-Based Pricing + Collateral + LCR/NSFR) ====================
  const RATING_PD = { AAA: 0.15, AA: 0.35, A: 0.75, BBB: 1.5, BB: 3.0, B: 6.5, CCC: 12.0 };
  const COLLATERAL_HAIRCUT = { none: 0, cash: 95, gold: 80, bg: 90, estate: 65, check_corp: 40 };

  function calcRiskBasedLoanPricing(opts){
    const o = Object.assign({
      ftpPct: 26.5, rating: 'BB', customPdPct: null, lgdBasePct: 45, collateral: 'estate', collateralCoverPct: 120,
      opExPct: 1.4, ecRatioPct: 8.0, coEPct: 34.0, rfPct: 24.0, taxPct: 25.0,
      lcrCostPct: 0.65, nsfrCostPct: 0.45, targetEvaPct: 1.0, cbiCapPct: 23.0, tenorMonths: 24
    }, opts || {});
    const pd = (o.customPdPct != null ? Number(o.customPdPct) : (RATING_PD[o.rating] || 2.5)) / 100;
    const haircut = (COLLATERAL_HAIRCUT[o.collateral] || 0) / 100;
    const effRecovery = clamp((Number(o.collateralCoverPct) / 100) * haircut, 0, 0.92);
    const lgdEff = clamp((1 - effRecovery) * (Number(o.lgdBasePct) / 100) + effRecovery * 0.08, 0.05, 0.9);
    const elPct = pd * lgdEff * 100;
    const tax = clamp(o.taxPct, 0, 60) / 100;
    const capitalChargePct = (Number(o.ecRatioPct) / 100) * Math.max(0, Number(o.coEPct) - Number(o.rfPct)) / Math.max(0.4, 1 - tax);
    const breakEvenRate = o.ftpPct + elPct + o.opExPct + capitalChargePct + o.lcrCostPct + o.nsfrCostPct;
    const targetRate = breakEvenRate + o.targetEvaPct;
    const gapVsCap = Math.max(0, targetRate - o.cbiCapPct);
    // Approximate upfront fee % needed over tenorMonths to close gap vs 23% statutory cap
    const avgLifeY = Math.max(0.5, (o.tenorMonths + 1) / 24);
    const requiredFeePct = gapVsCap > 0 ? round(gapVsCap * avgLifeY, 2) : 0;
    const requiredZeroDepRatioPct = gapVsCap > 0 ? round(clamp((gapVsCap / Math.max(5, o.ftpPct)) * 100, 0, 85), 1) : 0;
    return {
      rating: o.rating, pdPct: round(pd * 100, 2), lgdEffPct: round(lgdEff * 100, 1),
      elPct: round(elPct, 2), capitalChargePct: round(capitalChargePct, 2),
      liquidityChargePct: round(o.lcrCostPct + o.nsfrCostPct, 2),
      breakEvenRatePct: round(breakEvenRate, 2), targetRatePct: round(targetRate, 2),
      cbiCapPct: o.cbiCapPct, gapVsCapPct: round(gapVsCap, 2),
      requiredUpfrontFeePct: requiredFeePct, requiredDepositRetentionPct: requiredZeroDepRatioPct,
      stageHint: pd < 0.025 ? 'IFRS 9 — Stage 1' : pd < 0.08 ? 'IFRS 9 — Stage 2 (SICR)' : 'IFRS 9 — Stage 3',
      components: [
        { label: 'نرخ پایه FTP', val: round(o.ftpPct, 2) },
        { label: 'زیان موردانتظار EL', val: round(elPct, 2) },
        { label: 'هزینه عملیاتی', val: round(o.opExPct, 2) },
        { label: 'بار سرمایه اقتصادی', val: round(capitalChargePct, 2) },
        { label: 'هزینه نقدینگی LCR/NSFR', val: round(o.lcrCostPct + o.nsfrCostPct, 2) },
        { label: 'حاشیه ارزش افزوده EVA', val: round(o.targetEvaPct, 2) }
      ]
    };
  }

  // ==================== ۶. هزینه واقعی نقدینگی Basel III (LCR / NSFR) برای بخشنامه ====================
  function calcLiquidityPricing(baseParams, opts){
    const o = Object.assign({ hqlaYieldPct: 19.0, marketRatePct: 28.0, retailDep: true }, opts || {});
    const p = baseParams || CE.PRESETS.classic_avg;
    const sim = CE.simulateScheme(p);
    const L = Math.max(1, sim.sizing.L);
    const D = Math.max(0, sim.sizing.D);
    const rrr = clamp(p.rrrPct || 10, 0, 40) / 100;
    const runoff = o.retailDep ? 0.10 : 0.25;
    const ret = clamp(p.retentionDuringLoanPct || 0, 0, 100) / 100;
    const reqHQLA = D * runoff * (1 - rrr);
    const lcrCarryCost = reqHQLA * Math.max(0, o.marketRatePct - o.hqlaYieldPct) / 100;
    const asf = D * (ret > 0 ? 0.90 : 0.50);
    const rsf = L * (p.repayMonths > 12 ? 0.85 : 0.50);
    const nsfrGap = asf - rsf;
    const nsfrRatioPct = rsf > 0 ? (asf / rsf) * 100 : 100;
    const nsfrAnnualCost = nsfrGap < 0 ? Math.abs(nsfrGap) * 0.015 : -nsfrGap * 0.004;
    const totalBps = ((lcrCarryCost + nsfrAnnualCost) / L) * 10000;
    return {
      loanAmt: L, depAmt: D,
      reqHQLA: round(reqHQLA, 2),
      lcrCarryCost: round(lcrCarryCost, 3),
      asf: round(asf, 2), rsf: round(rsf, 2),
      nsfrRatioPct: round(nsfrRatioPct, 1),
      nsfrGap: round(nsfrGap, 2),
      nsfrAnnualCost: round(nsfrAnnualCost, 3),
      totalLiquidityBps: round(totalBps, 0),
      status: nsfrRatioPct >= 100 ? 'خودکفا (NSFR ≥ ۱۰۰٪)' : nsfrRatioPct >= 60 ? 'متوسط (نیاز به منابع مکمل)' : 'فشار نقدینگی بالا'
    };
  }

  // ==================== ۷. اقتصاد مهندسی پیشرفته: مقایسه آلترناتیوها (PW / FW / AW / B/C / ΔIRR / Fisher Crossover) ====================
  function evalCashFlowsAtMARR(cfs, marrPct){
    const r = Math.max(-0.5, Number(marrPct) / 100 / 12);
    let pw = 0, pvBen = 0, pvCost = 0, dpbp = null, cum = 0;
    for(let t = 0; t < cfs.length; t++){
      const df = Math.pow(1 + r, t);
      const pv = cfs[t] / df;
      pw += pv;
      if(cfs[t] >= 0) pvBen += pv; else pvCost += Math.abs(pv);
      cum += pv;
      if(dpbp === null && t > 0 && cum >= 0) dpbp = t;
    }
    const n = Math.max(1, cfs.length - 1);
    const fw = pw * Math.pow(1 + r, n);
    const aw = r > 0 ? pw * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : pw / n;
    const bc = pvCost > 0 ? pvBen / pvCost : 0;
    return { pw: round(pw, 3), fw: round(fw, 3), aw: round(aw, 3), bc: round(bc, 3), pi: round(bc, 3), dpbp };
  }

  function compareEconAlternatives(baseParams, marrPct){
    const marr = Number(marrPct || baseParams.hurdlePct || 28);
    const altA = clone(baseParams); altA.title = 'آلترناتیو A: بسته فعلی';
    const altB = clone(baseParams); altB.title = 'آلترناتیو B: رسوب ۶م / ضریب ۲× / ماندگاری ۳۵٪';
    altB.baseDeposit = Math.max(10, baseParams.baseDeposit || 20); altB.multiplier = 2; altB.holdMonths = 6; altB.repayMonths = 18; altB.retentionDuringLoanPct = 35; altB.feeUpfrontPct = Math.max(2, baseParams.feeUpfrontPct);
    const altC = clone(baseParams); altC.title = 'آلترناتیو C: بی‌سپرده سریع (۱۲م / کارمزد ۵٪)';
    altC.baseDeposit = 0; altC.multiplier = 0; altC.holdMonths = 0; altC.repayMonths = 12; altC.fixedLoanNoDep = Math.max(20, (baseParams.baseDeposit || 20) * Math.max(1, baseParams.multiplier || 1)); altC.feeUpfrontPct = 5.0; altC.retentionDuringLoanPct = 0;

    const specs = [
      { id: 'A', label: 'A (بسته فعلی)', color: '#1D4ED8', p: altA },
      { id: 'B', label: 'B (سپرده + ماندگاری)', color: '#0E8C6B', p: altB },
      { id: 'C', label: 'C (بی‌سپرده سریع)', color: '#C9A24B', p: altC }
    ];
    // Raw bankCF array from CircularEngine simulation
    const rawAlts = specs.map(sp => {
      const sim = CE.simulateScheme(sp.p);
      // Reconstruct bank monthly CF from schedule + sizing? Actually sim.bank exposes scalar metrics — build faithful NPV(i) curve using CE.calcNPV style or simulate with varying hurdle!
      return { sp, sim };
    });

    // Exact NPV(i) using CE.simulateScheme(hurdlePct = i) — guarantees 100% consistency with CircularEngine!
    const rates = [10, 15, 20, 25, 28, 32, 36, 40, 46, 52];
    const items = rawAlts.map(({ sp, sim }) => {
      const m = evalAtRate(sp.p, marr);
      const profile = rates.map(r => ({ r, npv: evalAtRate(sp.p, r).pw }));
      return {
        id: sp.id, label: sp.label, title: sp.p.title, color: sp.color,
        horizonMonths: sim.sizing.totalT,
        pw: m.pw, fw: m.fw, aw: m.aw, bc: m.bc,
        irr: sim.bank.irr, mirr: sim.bank.mirr, raroc: sim.bank.raroc,
        custScore: sim.customer.score, dpbp: sim.bank.dpbp,
        profile
      };
    });

    function evalAtRate(p, ratePct){
      const q = clone(p); q.hurdlePct = ratePct;
      const s = CE.simulateScheme(q);
      const n = Math.max(1, s.sizing.totalT);
      const rM = Math.max(0.0001, ratePct / 100 / 12);
      const pw = s.bank.npv;
      const fw = pw * Math.pow(1 + rM, n);
      const aw = pw * (rM * Math.pow(1 + rM, n)) / (Math.pow(1 + rM, n) - 1);
      // LCM annualized comparison over 12 months equivalent (EUAC/EUAB)
      const awAnnual = aw * 12;
      return { pw: round(pw, 3), fw: round(fw, 3), aw: round(aw, 3), awAnnual: round(awAnnual, 3), bc: s.bank.bc };
    }

    // Find Fisher Crossover Rate between A and B (and A and C)
    const crossovers = [];
    const pairs = [[items[0], items[1], rawAlts[0].sp.p, rawAlts[1].sp.p], [items[0], items[2], rawAlts[0].sp.p, rawAlts[2].sp.p], [items[1], items[2], rawAlts[1].sp.p, rawAlts[2].sp.p]];
    for(const [ia, ib, pa, pb] of pairs){
      let prev = null;
      for(let r = 8; r <= 60; r += 2){
        const diff = evalAtRate(pa, r).pw - evalAtRate(pb, r).pw;
        if(prev !== null && prev.diff * diff <= 0){
          const frac = Math.abs(prev.diff) / (Math.abs(prev.diff) + Math.abs(diff) || 1);
          const xRate = round(prev.r + frac * 2, 1);
          crossovers.push({ pair: `${ia.id} ↔ ${ib.id}`, ratePct: xRate, npv: round(evalAtRate(pa, xRate).pw, 2) });
          break;
        }
        prev = { r, diff };
      }
    }

    const winnerPW = items.slice().sort((a, b) => b.pw - a.pw)[0];
    const winnerAW = items.slice().sort((a, b) => b.aw - a.aw)[0];
    return { marr, rates, items, crossovers, winnerPW: winnerPW.id, winnerAW: winnerAW.id };
  }

  // ==================== ۸. استهلاک مهندسی و سپر مالیاتی (SL / DDB / SYD / MACRS 5Y) ====================
  function calcDepreciationAndMACRS(opts){
    const o = Object.assign({ cost: 100, salvage: 10, lifeYears: 5, taxPct: 25, discountPct: 28 }, opts || {});
    const B = Math.max(1, Number(o.cost) || 100);
    const S = clamp(Number(o.salvage) || 0, 0, B * 0.9);
    const N = clamp(Math.round(Number(o.lifeYears) || 5), 2, 15);
    const tax = clamp(o.taxPct, 0, 60) / 100;
    const r = Math.max(0.01, Number(o.discountPct) / 100);
    const macrs5 = [0.20, 0.32, 0.192, 0.1152, 0.1152, 0.0576];

    const methods = {};
    // Straight-Line
    methods.SL = Array.from({ length: N }, (_, i) => round((B - S) / N, 2));
    // Sum-of-the-Years'-Digits
    const sumY = (N * (N + 1)) / 2;
    methods.SYD = Array.from({ length: N }, (_, i) => round(((N - i) / sumY) * (B - S), 2));
    // Double Declining Balance (with switch to SL / salvage floor)
    let bv = B; const ddb = [];
    for(let i = 0; i < N; i++){
      let d = bv * (2 / N);
      if(bv - d < S) d = bv - S;
      if(i === N - 1) d = bv - S;
      ddb.push(round(Math.max(0, d), 2));
      bv = Math.max(S, bv - d);
    }
    methods.DDB = ddb;
    // MACRS 5Y (half-year convention -> 6 calendar years, ignores salvage)
    methods.MACRS5 = macrs5.map(f => round(B * f, 2));

    const summary = Object.entries(methods).map(([key, arr]) => {
      const pvShield = arr.reduce((s, d, i) => s + (d * tax) / Math.pow(1 + r, i + 1), 0);
      const totalDepr = arr.reduce((a, b) => a + b, 0);
      return { method: key, schedule: arr, totalDepr: round(totalDepr, 2), pvTaxShield: round(pvShield, 3) };
    });
    const best = summary.slice().sort((a, b) => b.pvTaxShield - a.pvTaxShield)[0];
    return { cost: B, salvage: S, lifeYears: N, taxPct: o.taxPct, discountPct: o.discountPct, summary, bestMethod: best.method };
  }

  // ==================== ۹. تورم دوگانه و نرخ مؤثر واقعی مشتری/بانک (APR vs EIR / Differential Inflation) ====================
  function calcRealVsNominalBridge(baseParams, opts){
    const o = Object.assign({ generalInflPct: 35, sectorInflPct: 45, years: 5 }, opts || {});
    const p = baseParams || CE.PRESETS.classic_avg;
    const sim = CE.simulateScheme(p);
    const nomLoan = Number(p.loanRatePct) || 23;
    // Effective Annual Rate from monthly compounding + fee amortization
    const avgLifeY = Math.max(0.5, (p.repayMonths + 1) / 24);
    const aprWithFees = nomLoan + (Number(p.feeUpfrontPct) || 0) / avgLifeY + (Number(p.feeMonthlyPct) || 0) * 12;
    const eirNom = CE.nominalToEAR(aprWithFees, 12);
    const realGeneral = CE.fisherRealRate(eirNom, o.generalInflPct);
    const realSector = CE.fisherRealRate(eirNom, o.sectorInflPct);
    const rows = Array.from({ length: clamp(Math.round(o.years), 1, 10) }, (_, i) => {
      const yr = i + 1;
      const amtNom = 100 * Math.pow(1 + eirNom / 100, yr);
      const constGeneral = amtNom / Math.pow(1 + o.generalInflPct / 100, yr);
      const constSector = amtNom / Math.pow(1 + o.sectorInflPct / 100, yr);
      return { year: yr, nominal: round(amtNom, 1), realGeneral: round(constGeneral, 1), realSector: round(constSector, 1) };
    });
    return {
      nominalRatePct: nomLoan,
      aprWithFeesPct: round(aprWithFees, 2),
      eirAnnualPct: round(eirNom, 2),
      realGeneralPct: round(realGeneral, 2),
      realSectorPct: round(realSector, 2),
      fisherCustEffRealPct: sim.customer.effRealRate,
      rows
    };
  }

  // ==================== ۱۰. درخت تصمیم EMV / EVPI و مطلوبیت نمایی (Certainty Equivalent) ====================
  function calcDecisionTreeEMV(baseParams, opts){
    const o = Object.assign({ pBoom: 0.25, pBase: 0.50, pStag: 0.25, riskTolR: 4.0 }, opts || {});
    const sumP = (o.pBoom + o.pBase + o.pStag) || 1;
    const probs = [o.pBoom / sumP, o.pBase / sumP, o.pStag / sumP];
    const R = Math.max(0.5, Number(o.riskTolR) || 4.0);
    const ceUtil = payoffs => {
      const eu = payoffs.reduce((s, x, i) => s + probs[i] * (1 - Math.exp(-x / R)), 0);
      return eu < 0.999999 ? -R * Math.log(1 - eu) : Math.max(...payoffs);
    };

    const run = (p, dInfl, dFtp, pdMul) => {
      const q = clone(p);
      q.inflationPct = clamp(q.inflationPct + dInfl, 5, 100);
      q.ftpRatePct = clamp(q.ftpRatePct + dFtp, 10, 65);
      q.pdPct = clamp(q.pdPct * pdMul, 0.2, 35);
      return CE.simulateScheme(q).bank.npv;
    };

    const pCur = clone(baseParams);
    const pFix = clone(baseParams);
    pFix.retentionDuringLoanPct = pFix.multiplier > 0 ? Math.max(35, pFix.retentionDuringLoanPct) : 0;
    pFix.feeUpfrontPct = Math.max(3.5, pFix.feeUpfrontPct);
    pFix.repayMonths = Math.min(24, pFix.repayMonths);

    const states = [
      { name: 'رونق اقتصادی', p: round(probs[0], 2), dInfl: -10, dFtp: -4, pdMul: 0.65 },
      { name: 'شرایط پایه',   p: round(probs[1], 2), dInfl: 0,   dFtp: 0,  pdMul: 1.0 },
      { name: 'رکود تورمی',   p: round(probs[2], 2), dInfl: 15,  dFtp: 6,  pdMul: 2.1 }
    ];

    const branches = [
      { id: 'launch', name: 'عرضه بسته فعلی', payoffs: states.map(st => run(pCur, st.dInfl, st.dFtp, st.pdMul)) },
      { id: 'hedged', name: 'اصلاح و عرضه (پوشش ریسک)', payoffs: states.map(st => run(pFix, st.dInfl, st.dFtp, st.pdMul)) },
      { id: 'hold',   name: 'توقف / جایگزینی اوراق', payoffs: [0.35, 0.35, 0.35] }
    ].map(b => {
      const emv = b.payoffs.reduce((s, x, i) => s + probs[i] * x, 0);
      return { id: b.id, name: b.name, payoffs: b.payoffs.map(v => round(v, 3)), emv: round(emv, 3), certaintyEq: round(ceUtil(b.payoffs), 3) };
    });

    const bestEMV = branches.slice().sort((a, b) => b.emv - a.emv)[0];
    const bestCE = branches.slice().sort((a, b) => b.certaintyEq - a.certaintyEq)[0];
    const expPerfect = states.reduce((s, st, i) => s + probs[i] * Math.max(...branches.map(b => b.payoffs[i])), 0);
    const evpi = Math.max(0, expPerfect - bestEMV.emv);
    return { states, branches, bestEMV: bestEMV.id, bestCE: bestCE.id, evpi: round(evpi, 3), expPerfect: round(expPerfect, 3), riskTolR: R };
  }

  // ==================== ۱۱. ماتریس حساسیت دو‌بعدی ۷×۷ (FTP × PD یا Multiplier) ====================
  function calcTwoWayMatrix(baseParams, rowVar, colVar){
    const rv = rowVar || 'ftpRatePct';
    const cv = colVar || 'pdPct';
    const presets = {
      ftpRatePct: { label: 'FTP (٪)', vals: [20, 23, 26, 28, 31, 34, 38] },
      inflationPct: { label: 'تورم (٪)', vals: [20, 25, 30, 35, 40, 45, 55] },
      pdPct: { label: 'PD (٪)', vals: [0.5, 1.0, 1.8, 2.5, 4.0, 6.0, 9.0] },
      feeUpfrontPct: { label: 'کارمزد (٪)', vals: [0, 1, 2, 3, 4, 5, 6] },
      retentionDuringLoanPct: { label: 'ماندگاری (٪)', vals: [0, 10, 20, 30, 40, 50, 60] }
    };
    const rMeta = presets[rv] || presets.ftpRatePct;
    const cMeta = presets[cv] || presets.pdPct;
    const hurdle = Number(baseParams.hurdlePct) || 25;
    const rows = rMeta.vals.map(rVal => ({
      val: rVal,
      cells: cMeta.vals.map(cVal => {
        const p = clone(baseParams);
        p[rv] = rVal; p[cv] = cVal;
        const s = CE.simulateScheme(p);
        return { rVal, cVal, raroc: s.bank.raroc, npv: s.bank.npv, ok: s.bank.raroc >= hurdle };
      })
    }));
    return { rowLabel: rMeta.label, colLabel: cMeta.label, colVals: cMeta.vals, hurdle, rows };
  }

  // ==================== ۱۲. چهار نمودار برداری SVG فوق‌پیشرفته (direction:ltr + clipPath + rt) ====================
  function buildCoFWaterfallSVG(cof){
    const W = 560, H = 250, ml = 46, mr = 18, mt = 34, mb = 52, pw = W - ml - mr, ph = H - mt - mb;
    const maxV = Math.max(20, cof.blendedCoF * 1.18);
    const yOf = v => mt + ph - (clamp(v, 0, maxV) / maxV) * ph;
    const n = cof.waterfall.length;
    const bw = pw / n;
    let running = 0;
    const bars = cof.waterfall.map((w, i) => {
      const x = ml + i * bw + 6;
      const width = Math.max(18, bw - 12);
      const lo = w.kind === 'total' ? 0 : running;
      const hi = w.kind === 'total' ? w.val : running + w.val;
      if(w.kind !== 'total') running = hi;
      const y1 = yOf(hi), y2 = yOf(lo);
      const h = Math.max(2, y2 - y1);
      const conn = (i > 0 && w.kind !== 'total') ? `<line x1="${round(x - 12, 1)}" y1="${round(y2, 1)}" x2="${round(x, 1)}" y2="${round(y2, 1)}" stroke="#94a3b8" stroke-dasharray="2 2"/>` : '';
      return conn + `<rect x="${round(x, 1)}" y="${round(y1, 1)}" width="${round(width, 1)}" height="${round(h, 1)}" rx="4" fill="${w.color}" opacity="0.9"/>` +
        `<text x="${round(x + width / 2, 1)}" y="${round(y1 - 5, 1)}" font-size="8.1" font-weight="800" fill="${w.color}" text-anchor="middle">${rt(toFa(w.val) + '٪')}</text>` +
        `<text x="${round(x + width / 2, 1)}" y="${mt + ph + 14}" font-size="7.4" font-weight="700" fill="#334155" text-anchor="middle">${rt(w.label)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="cfWfClip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`نمودار آبشاری بهای تمام‌شده پول بانک (کل: ${pct(cof.blendedCoF)} | FTP حاشیه‌ای: ${pct(cof.marginalAllInFTP)})`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <line x1="${ml}" y1="${round(yOf(cof.marginalAllInFTP), 1)}" x2="${W - mr}" y2="${round(yOf(cof.marginalAllInFTP), 1)}" stroke="#DC2626" stroke-width="1.3" stroke-dasharray="4 3"/>
      <text x="${ml + 6}" y="${round(yOf(cof.marginalAllInFTP) - 4, 1)}" font-size="7.6" font-weight="700" fill="#DC2626" text-anchor="start">${rt('FTP حاشیه‌ای')}</text>
      ${bars}
    </svg>`;
  }

  function buildYieldCurveSVG(ftp){
    const W = 540, H = 235, ml = 46, mr = 20, mt = 34, mb = 44, pw = W - ml - mr, ph = H - mt - mb;
    const allV = ftp.curve.flatMap(c => [c.spotPct, c.fwdPct, c.ftpPct, c.loanPricePct]);
    const lo = Math.floor(Math.min(...allV) - 2), hi = Math.ceil(Math.max(...allV) + 2);
    const xOf = i => ml + (i / Math.max(1, ftp.curve.length - 1)) * pw;
    const yOf = v => mt + ph - ((v - lo) / Math.max(1, hi - lo)) * ph;
    const poly = (k, col, dash) => `<polyline points="${ftp.curve.map((c, i) => `${round(xOf(i),1)},${round(yOf(c[k]),1)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.2"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    const xLabels = ftp.curve.map((c, i) => `<text x="${round(xOf(i),1)}" y="${mt + ph + 13}" font-size="7.6" font-weight="700" fill="#475569" text-anchor="middle">${rt(toFa(c.months)+'م')}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="cfYcClip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`منحنی بازده Nelson-Siegel، FTP و نرخ هدف وام (${ftp.curveShape})`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <g clip-path="url(#cfYcClip)">
        ${poly('spotPct', '#1D4ED8', '')}
        ${poly('fwdPct', '#6366F1', '4 3')}
        ${poly('ftpPct', '#F59E0B', '')}
        ${poly('loanPricePct', '#0E8C6B', '')}
      </g>
      <text x="${ml - 6}" y="${mt + 9}" font-size="7.6" fill="#64748b" text-anchor="end">${toFa(hi)}٪</text>
      <text x="${ml - 6}" y="${mt + ph}" font-size="7.6" fill="#64748b" text-anchor="end">${toFa(lo)}٪</text>
      ${xLabels}
      <text x="${W / 2}" y="${H - 8}" font-size="8" font-weight="700" fill="#334155" text-anchor="middle">${rt('آبی: Spot | بنفش‌خط‌چین: Forward | نارنجی: All-In FTP | سبز: قیمت وام هدف')}</text>
    </svg>`;
  }

  function buildPWProfileSVG(alts){
    const W = 540, H = 235, ml = 48, mr = 20, mt = 34, mb = 44, pw = W - ml - mr, ph = H - mt - mb;
    const allV = alts.items.flatMap(it => it.profile.map(p => p.npv)).concat([0]);
    const lo = Math.min(...allV) - 0.5, hi = Math.max(...allV) + 0.5;
    const xOf = i => ml + (i / Math.max(1, alts.rates.length - 1)) * pw;
    const yOf = v => mt + ph - ((v - lo) / Math.max(0.5, hi - lo)) * ph;
    const zY = yOf(0);
    const lines = alts.items.map(it =>
      `<polyline points="${it.profile.map((p, i) => `${round(xOf(i),1)},${round(yOf(p.npv),1)}`).join(' ')}" fill="none" stroke="${it.color}" stroke-width="2.3"/>`
    ).join('');
    const xLabels = alts.rates.map((r, i) => `<text x="${round(xOf(i),1)}" y="${mt + ph + 13}" font-size="7.6" fill="#475569" text-anchor="middle">${toFa(r)}٪</text>`).join('');
    const crossTxt = alts.crossovers[0] ? `تقاطع فیشر ${alts.crossovers[0].pair}: ${pct(alts.crossovers[0].ratePct, 1)}` : 'بدون تقاطع در بازه ۸–۶۰٪';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="cfPwClip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`پروفایل ارزش حال NPV(i) و نرخ تقاطع فیشر (${crossTxt})`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <g clip-path="url(#cfPwClip)">
        <line x1="${ml}" y1="${round(zY,1)}" x2="${W - mr}" y2="${round(zY,1)}" stroke="#1B2232" stroke-width="1.2" stroke-dasharray="4 3"/>
        ${lines}
      </g>
      <text x="${ml - 6}" y="${mt + 9}" font-size="7.6" fill="#64748b" text-anchor="end">${toFa(round(hi,1))}</text>
      <text x="${ml - 6}" y="${mt + ph}" font-size="7.6" fill="#64748b" text-anchor="end">${toFa(round(lo,1))}</text>
      ${xLabels}
      <text x="${W / 2}" y="${H - 8}" font-size="8" font-weight="700" fill="#334155" text-anchor="middle">${rt('آبی: فعلی (A) | سبز: سپرده+ماندگاری (B) | طلایی: بی‌سپرده سریع (C)')}</text>
    </svg>`;
  }

  function buildCoFMixDonutSVG(cof){
    const W = 380, H = 225, cx = 105, cy = 118, R = 68, sw = 24;
    const C = 2 * Math.PI * R;
    let offset = 0;
    const segs = cof.rows.map(r => {
      const len = (r.weightPct / 100) * C;
      const el = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${r.color}" stroke-width="${sw}" stroke-dasharray="${round(len, 2)} ${round(C, 2)}" stroke-dashoffset="${round(-offset, 2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += len;
      return el;
    }).join('');
    const leg = cof.rows.map((r, i) => {
      const y = 44 + i * 24;
      return `<rect x="200" y="${y}" width="10" height="10" rx="2" fill="${r.color}"/>` +
        `<text x="215" y="${y + 8.5}" font-size="7.8" font-weight="700" fill="#1e293b" text-anchor="start">${rt(`${r.name.slice(0,18)} (${toFa(r.weightPct)}٪)`)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W - 14}" y="20" font-size="10.8" font-weight="800" fill="#1B2232" text-anchor="end">${rt('ترکیب منابع و بهای پول بانک')}</text>
      ${segs}
      <text x="${cx}" y="${cy - 4}" font-size="13" font-weight="800" fill="#0f172a" text-anchor="middle">${rt(pct(cof.blendedCoF, 1))}</text>
      <text x="${cx}" y="${cy + 12}" font-size="7.8" font-weight="700" fill="#64748b" text-anchor="middle">${rt('بهای کل پول')}</text>
      ${leg}
    </svg>`;
  }

  const API = {
    version: '1.0.0',
    DEFAULT_LIABILITY_MIX, RATING_PD, COLLATERAL_HAIRCUT,
    calcBankCostOfFunds, nelsonSiegelRate, calcMatchedMaturityFTP,
    calcNMDCoreModel, calcBankCAPM_WACC, calcRiskBasedLoanPricing, calcLiquidityPricing,
    compareEconAlternatives, calcDepreciationAndMACRS, calcRealVsNominalBridge,
    calcDecisionTreeEMV, calcTwoWayMatrix,
    buildCoFWaterfallSVG, buildYieldCurveSVG, buildPWProfileSVG, buildCoFMixDonutSVG
  };

  root.CircularCoFEcon = API;
  if(typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
