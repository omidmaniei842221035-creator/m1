/* استودیو فوق‌پیشرفته طراحی بخشنامه‌های اعتباری، اقتصاد مهندسی و TVM v1.0 — ۱۰۰٪ آفلاین */
(function(root){
  'use strict';

  const toEn = s => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
    .replace(/٬/g, ',').replace(/٫/g, '.');
  const toNum = (v, d = 0) => {
    if(v == null || v === '') return d;
    const s = toEn(v).replace(/[,\s]/g, '');
    if(s === '') return d;
    const n = Number(s);
    return Number.isFinite(n) ? n : d;
  };
  const fa = s => String(s == null ? '' : s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
  const num = (x, d = 2) => Number.isFinite(+x) ? fa((+x).toLocaleString('en-US', { maximumFractionDigits: d })) : '—';
  const bn = (x, d = 2) => Number.isFinite(+x) ? num(x, d) + ' م.ر' : '—';
  const pct = (x, d = 1) => Number.isFinite(+x) ? num(x, d) + '٪' : '—';
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const rt = s => '\u202B' + esc(s) + '\u202C';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round = (x, d = 4) => { const f = Math.pow(10, d); return Math.round((Number.isFinite(x) ? x : 0) * f) / f; };
  const clone = x => JSON.parse(JSON.stringify(x));

  // ==================== ۱. هسته ریاضی اقتصاد مهندسی و TVM ====================
  function tvmFactors(iPct, n, gPct){
    const i = toNum(iPct, 10) / 100;
    const N = Math.max(1, Math.round(toNum(n, 12)));
    const g = toNum(gPct, 0) / 100;
    if(Math.abs(i) < 1e-9){
      return {
        iPct: 0, n: N, gPct: round(g * 100, 2),
        F_P: 1, P_F: 1, F_A: N, A_F: 1 / N, P_A: N, A_P: 1 / N,
        P_G: (N * (N - 1)) / 2, A_G: (N - 1) / 2,
        P_geom: Math.abs(g) < 1e-9 ? N : (1 - Math.pow(1 + g, N)) / (-g),
        EAR_monthly: 0, EAR_cont: 0
      };
    }
    const q = Math.pow(1 + i, N);
    const F_P = q;
    const P_F = 1 / q;
    const F_A = (q - 1) / i;
    const A_F = i / (q - 1);
    const P_A = (q - 1) / (i * q);
    const A_P = (i * q) / (q - 1);
    const P_G = ((q - 1) / (i * i * q)) - (N / (i * q));
    const A_G = (1 / i) - (N / (q - 1));
    const P_geom = Math.abs(i - g) < 1e-7
      ? N / (1 + i)
      : (1 - Math.pow((1 + g) / (1 + i), N)) / (i - g);
    return {
      iPct: round(i * 100, 3), n: N, gPct: round(g * 100, 2),
      F_P: round(F_P, 5), P_F: round(P_F, 5),
      F_A: round(F_A, 5), A_F: round(A_F, 5),
      P_A: round(P_A, 5), A_P: round(A_P, 5),
      P_G: round(P_G, 4), A_G: round(A_G, 4),
      P_geom: round(P_geom, 4),
      EAR_monthly: round((Math.pow(1 + i / 12, 12) - 1) * 100, 3),
      EAR_cont: round((Math.exp(i) - 1) * 100, 3)
    };
  }

  function nominalToEAR(nomPct, m){
    const r = toNum(nomPct, 0) / 100;
    if(m === 'cont' || m === Infinity) return round((Math.exp(r) - 1) * 100, 4);
    const freq = Math.max(1, toNum(m, 12));
    return round((Math.pow(1 + r / freq, freq) - 1) * 100, 4);
  }

  function fisherRealRate(nomPct, inflPct){
    const i = toNum(nomPct, 0) / 100;
    const pi = toNum(inflPct, 0) / 100;
    if(1 + pi <= 0.01) return 0;
    return round(((1 + i) / (1 + pi) - 1) * 100, 3);
  }

  function calcNPV(cfs, monthlyRate){
    const r = monthlyRate;
    let s = 0;
    for(let t = 0; t < cfs.length; t++){
      s += cfs[t] / Math.pow(1 + r, t);
    }
    return s;
  }

  // Robust IRR solver (monthly → annualized EAR) using sign-change scan + bisection
  function calcIRRMonthly(cfs){
    const hasPos = cfs.some(x => x > 1e-9), hasNeg = cfs.some(x => x < -1e-9);
    if(!hasPos || !hasNeg) return null;
    let lo = -0.35, hi = 0.50;
    let fLo = calcNPV(cfs, lo);
    if(Math.abs(fLo) < 1e-7) return lo;
    // Scan brackets for cleanest sign change nearest zero
    const pts = [];
    for(let r = -0.15; r <= 0.50; r += 0.005) pts.push([r, calcNPV(cfs, r)]);
    let found = false;
    for(let k = 1; k < pts.length; k++){
      if(pts[k-1][1] * pts[k][1] <= 0){
        lo = pts[k-1][0]; hi = pts[k][0]; fLo = pts[k-1][1]; found = true;
        break;
      }
    }
    if(!found) return null;
    for(let it = 0; it < 64; it++){
      const mid = (lo + hi) / 2;
      const fm = calcNPV(cfs, mid);
      if(Math.abs(fm) < 1e-8) return mid;
      if(fLo * fm <= 0){ hi = mid; } else { lo = mid; fLo = fm; }
    }
    return (lo + hi) / 2;
  }

  function calcMIRRMonthly(cfs, financeRateM, reinvestRateM){
    const n = cfs.length - 1;
    if(n < 1) return null;
    let pvNeg = 0, fvPos = 0;
    for(let t = 0; t <= n; t++){
      if(cfs[t] < 0) pvNeg += (-cfs[t]) / Math.pow(1 + financeRateM, t);
      else if(cfs[t] > 0) fvPos += cfs[t] * Math.pow(1 + reinvestRateM, n - t);
    }
    if(pvNeg <= 1e-9 || fvPos <= 1e-9) return null;
    return Math.pow(fvPos / pvNeg, 1 / n) - 1;
  }

  // ==================== ۲. الگوهای آماده بخشنامه‌های اعتباری ====================
  const PRESETS = {
    classic_avg: {
      title: 'طرح میانگین سپرده کلاسیک (هم‌سبک همدلی ۴×)',
      code: 'SH-1405-AVT-01',
      baseDeposit: 10,         // میلیارد ریال
      multiplier: 4.0,         // ضریب تسهیلات به میانگین (۰ تا ۱۰+)
      fixedLoanNoDep: 20,      // مبلغ تسهیلات وقتی D=0 یا M=0
      holdMonths: 3,           // دوره ماندگاری k (ماه)
      graceMonths: 0,          // دوره تنفس g (ماه)
      repayMonths: 24,         // مدت بازپرداخت n (ماه)
      repayMode: 'equal_inst', // equal_inst | bullet | grad_arith | seasonal
      gradStepPct: 12,         // رشد پلکانی قسط (درصد در سال)
      depositRatePct: 5,       // سود پرداختی به سپرده (سالانه ٪)
      loanRatePct: 23,         // نرخ سود تسهیلات (سالانه ٪)
      feeUpfrontPct: 2.0,      // کارمزد تشکیل/تعهد ابتدایی (٪ مبلغ وام)
      feeMonthlyPct: 0.0,      // کارمزد/بیمه ماهانه (٪ مانده)
      ftpRatePct: 28,          // نرخ بازده سرمایه‌گذاری/تخصیص داخلی FTP بانک (سالانه ٪)
      inflationPct: 35,        // نرخ تورم سالانه مورد انتظار ٪
      custOppRatePct: 30,      // نرخ هزینه فرصت پول مشتری (سالانه ٪)
      rrrPct: 10,              // سپرده قانونی نزد بانک مرکزی (٪)
      pdPct: 2.2,              // احتمال نکول سالانه PD ٪
      lgdPct: 35,              // زیان در صورت نکول LGD ٪
      opCostPct: 1.5,          // هزینه عملیاتی/شعبه سالانه ٪
      ecRatioPct: 8,           // نسبت سرمایه اقتصادی به تسهیلات ٪
      taxPct: 25,              // نرخ مالیات عملکرد بانک ٪
      hurdlePct: 25,           // نرخ هدف RAROC کمیته ALM ٪
      retentionDuringLoanPct: 25, // درصد رسوب ماندگار از سپرده در طول بازپرداخت
      maxRateCapPct: 23,       // سقف اسمی مجاز بانک مرکزی
      clause24Cap: true,       // اعمال محدودیت بند ۲۴ (۴× بالای ۱۰ م.ر)
      notes: 'توازن کلاسیک میان جذابیت ضریب ۴× برای مشتری و سودآوری مطلوب RAROC برای بانک.'
    },
    zero_dep: {
      title: 'طرح بی‌معدل اعتباری / حقوقی (ضریب ۰×)',
      code: 'SH-1405-ZDP-02',
      baseDeposit: 0,
      multiplier: 0,
      fixedLoanNoDep: 30,
      holdMonths: 0,
      graceMonths: 0,
      repayMonths: 18,
      repayMode: 'equal_inst',
      gradStepPct: 0,
      depositRatePct: 0,
      loanRatePct: 23,
      feeUpfrontPct: 4.5,
      feeMonthlyPct: 0.15,
      ftpRatePct: 27,
      inflationPct: 35,
      custOppRatePct: 30,
      rrrPct: 10,
      pdPct: 1.6,
      lgdPct: 25,
      opCostPct: 1.4,
      ecRatioPct: 7,
      taxPct: 25,
      hurdlePct: 25,
      retentionDuringLoanPct: 0,
      maxRateCapPct: 23,
      clause24Cap: false,
      notes: 'مناسب مشتریان بدون سپرده قبلی (کسر از حقوق / کارت گام / زنجیره تأمین) با پوشش ریسک از طریق کارمزد و PD پایین.'
    },
    infl_step: {
      title: 'بسته جذاب پلکانی تورمی با تنفس ۳ ماهه',
      code: 'SH-1405-INF-03',
      baseDeposit: 15,
      multiplier: 3.5,
      fixedLoanNoDep: 25,
      holdMonths: 4,
      graceMonths: 3,
      repayMonths: 36,
      repayMode: 'grad_arith',
      gradStepPct: 20,
      depositRatePct: 5,
      loanRatePct: 23,
      feeUpfrontPct: 3.0,
      feeMonthlyPct: 0.05,
      ftpRatePct: 29,
      inflationPct: 38,
      custOppRatePct: 32,
      rrrPct: 10,
      pdPct: 2.0,
      lgdPct: 30,
      opCostPct: 1.5,
      ecRatioPct: 8,
      taxPct: 25,
      hurdlePct: 25,
      retentionDuringLoanPct: 35,
      maxRateCapPct: 23,
      clause24Cap: true,
      notes: 'اقساط افزایشی هم‌گام با تورم و تنفس سه‌ماهه، فشار نقدینگی سال اول مشتری را کاهش می‌دهد و NPV واقعی بانک را حفظ می‌کند.'
    },
    supply_chain: {
      title: 'بسته شرکتی زنجیره تأمین (اوراق + کارمزد)',
      code: 'SH-1405-SCF-04',
      baseDeposit: 8,
      multiplier: 5.0,
      fixedLoanNoDep: 40,
      holdMonths: 2,
      graceMonths: 0,
      repayMonths: 12,
      repayMode: 'bullet',
      gradStepPct: 0,
      depositRatePct: 0,
      loanRatePct: 21,
      feeUpfrontPct: 4.0,
      feeMonthlyPct: 0.10,
      ftpRatePct: 28,
      inflationPct: 35,
      custOppRatePct: 30,
      rrrPct: 10,
      pdPct: 1.2,
      lgdPct: 20,
      opCostPct: 1.1,
      ecRatioPct: 6,
      taxPct: 25,
      hurdlePct: 25,
      retentionDuringLoanPct: 45,
      maxRateCapPct: 23,
      clause24Cap: false,
      notes: 'گردش سریع ۱۲ماهه با سپرده جاری ۰٪ و رسوب زنجیره‌ای ۴۵٪؛ بازده فوق‌العاده RAROC با کارمزد تعهدی.'
    },
    super_profit: {
      title: 'طرح فوق‌سودآور بانک (مروارید ویژه ALM)',
      code: 'SH-1405-ALM-05',
      baseDeposit: 20,
      multiplier: 2.5,
      fixedLoanNoDep: 20,
      holdMonths: 6,
      graceMonths: 0,
      repayMonths: 24,
      repayMode: 'equal_inst',
      gradStepPct: 0,
      depositRatePct: 2,
      loanRatePct: 23,
      feeUpfrontPct: 3.5,
      feeMonthlyPct: 0.08,
      ftpRatePct: 31,
      inflationPct: 35,
      custOppRatePct: 29,
      rrrPct: 10,
      pdPct: 1.5,
      lgdPct: 22,
      opCostPct: 1.2,
      ecRatioPct: 7,
      taxPct: 25,
      hurdlePct: 25,
      retentionDuringLoanPct: 55,
      maxRateCapPct: 23,
      clause24Cap: true,
      notes: 'طراحی‌شده برای بیشترین حاشیه سود بانک: رسوب طولانی ۶ماهه، نرخ پایین سپرده و ماندگاری ۵۵٪ در طول بازپرداخت.'
    }
  };

  // ==================== ۳. شبیه‌ساز ماه‌به‌ماه بانک و مشتری ====================
  function simulateScheme(raw){
    const s = Object.assign({}, PRESETS.classic_avg, raw || {});
    const D = Math.max(0, toNum(s.baseDeposit, 0));
    const M = Math.max(0, toNum(s.multiplier, 0));
    const k = clamp(Math.round(toNum(s.holdMonths, 0)), 0, 36);
    const g = clamp(Math.round(toNum(s.graceMonths, 0)), 0, 24);
    const n = clamp(Math.round(toNum(s.repayMonths, 12)), 1, 120);
    const rDepM = Math.max(0, toNum(s.depositRatePct, 0)) / 100 / 12;
    const rLoanM = Math.max(0, toNum(s.loanRatePct, 23)) / 100 / 12;
    const rFtpM = Math.max(0.001, toNum(s.ftpRatePct, 28)) / 100 / 12;
    const piM = Math.max(0, toNum(s.inflationPct, 35)) / 100 / 12;
    const rCustM = Math.max(0.001, toNum(s.custOppRatePct, 30)) / 100 / 12;
    const rrr = clamp(toNum(s.rrrPct, 10), 0, 40) / 100;
    const pdM = clamp(toNum(s.pdPct, 2), 0, 50) / 100 / 12;
    const lgd = clamp(toNum(s.lgdPct, 35), 0, 100) / 100;
    const opM = clamp(toNum(s.opCostPct, 1.5), 0, 20) / 100 / 12;
    const ecRatio = clamp(toNum(s.ecRatioPct, 8), 1, 30) / 100;
    const tax = clamp(toNum(s.taxPct, 25), 0, 60) / 100;
    const hurdle = Math.max(1, toNum(s.hurdlePct, 25));
    const feeUpPct = clamp(toNum(s.feeUpfrontPct, 0), 0, 25) / 100;
    const feeMoPct = clamp(toNum(s.feeMonthlyPct, 0), 0, 5) / 100;
    const retain = clamp(toNum(s.retentionDuringLoanPct, 0), 0, 100) / 100;
    const gradAnnual = clamp(toNum(s.gradStepPct, 0), 0, 60) / 100;

    // Loan sizing (supports 0× deposit schemes!)
    const rawL = (D > 0 && M > 0) ? D * M : Math.max(0, toNum(s.fixedLoanNoDep, 0));
    const clause24Capped = !!s.clause24Cap && D > 0 && M > 4 && rawL > 10;
    const L = clause24Capped ? Math.max(10, D * 4) : rawL;
    const feeUp = L * feeUpPct;

    const totalT = k + g + n;
    const bankCF = new Array(totalT + 1).fill(0);
    const bankCFReal = new Array(totalT + 1).fill(0);
    const custCF = new Array(totalT + 1).fill(0);
    const custCFReal = new Array(totalT + 1).fill(0);
    const schedule = [];

    // Economic profit components (exact Matched-Maturity ALM FTP!)
    let sumIntIncome = 0, sumDepInterest = 0, sumFtpBenefit = 0, sumFtpLoanCost = 0, sumFee = feeUp, sumEL = 0, sumOp = 0, sumBal = 0;
    let depBal = 0;

    // Phase 1: Deposit Building (t = 0 .. k-1)
    if(D > 0 && k > 0){
      depBal = D;
      bankCF[0] += D * (1 - rrr);      // Freed investable cash entering bank
      custCF[0] -= D;                  // Customer locks cash
      for(let t = 1; t <= k; t++){
        const ftpGain = D * (1 - rrr) * rFtpM;
        const depInt = D * rDepM;
        const depOp = D * (opM * 0.25);
        // External cash flow only (deposit principal at t=0 and release capture TVM; internal FTP is tracked in ALM RAROC/EVA!)
        bankCF[t] += -depInt - depOp;
        custCF[t] += depInt;
        sumFtpBenefit += ftpGain;
        sumDepInterest += depInt;
        sumOp += depOp;
        schedule.push({ t, phase:'hold', depHeld:round(D,2), loanBal:0, prin:0, int:0, fee:round(-depInt,3), pmt:round(-depInt,3), bankNet:round(ftpGain - depInt - depOp,3) });
      }
    }

    // Disbursement at t = k
    const retainedD = D * retain;
    const releasedD = (D > 0 && k > 0) ? (D - retainedD) : 0;
    bankCF[k] += -(L - feeUp) - releasedD * (1 - rrr);
    custCF[k] += (L - feeUp) + releasedD;

    // Phase 2: Grace / Moratorium (t = k+1 .. k+g)
    let bal = L;
    for(let j = 1; j <= g; j++){
      const t = k + j;
      const interest = bal * rLoanM;
      const ftpRet = retainedD * (1 - rrr) * rFtpM;
      const depInt = retainedD * rDepM;
      const el = bal * pdM * lgd;
      const op = bal * opM;
      const feeM = bal * feeMoPct;
      const ftpLoan = bal * rFtpM;
      bankCF[t] += interest + feeM - depInt - el - op;
      custCF[t] -= (interest + feeM);
      sumIntIncome += interest; sumFee += feeM; sumFtpBenefit += ftpRet; sumFtpLoanCost += ftpLoan; sumDepInterest += depInt; sumEL += el; sumOp += op; sumBal += bal;
      schedule.push({ t, phase:'grace', depHeld:round(retainedD,2), loanBal:round(bal,2), prin:0, int:round(interest,3), fee:round(feeM,3), pmt:round(interest+feeM,3), bankNet:round(interest+feeM+ftpRet-depInt-el-op,3) });
    }

    // Phase 3: Repayment (t = k+g+1 .. k+g+n)
    const pmtBase = rLoanM > 1e-9 ? (L * rLoanM) / (1 - Math.pow(1 + rLoanM, -n)) : L / n;
    let firstPmt = 0, lastPmt = 0;

    // Precompute principal/interest schedule for repayment modes
    const mode = s.repayMode || 'equal_inst';
    for(let j = 1; j <= n; j++){
      const t = k + g + j;
      const interest = bal * rLoanM;
      let prin = 0;
      if(mode === 'bullet'){
        prin = (j === n) ? bal : 0;
      } else if(mode === 'seasonal'){
        if(j % 3 === 0 || j === n){
          const qCount = Math.ceil(n / 3);
          const rq = Math.pow(1 + rLoanM, 3) - 1;
          const qPmt = rq > 1e-9 ? (L * rq) / (1 - Math.pow(1 + rq, -qCount)) : L / qCount;
          prin = (j === n) ? bal : Math.min(bal, Math.max(0, qPmt - interest));
        } else prin = 0;
      } else if(mode === 'grad_arith'){
        // Step up payment yearly by gradAnnual, solve scale so final balance = 0
        if(j === 1){
          let pvFactor = 0;
          for(let u = 1; u <= n; u++){
            const yr = Math.floor((u - 1) / 12);
            pvFactor += Math.pow(1 + gradAnnual, yr) / Math.pow(1 + rLoanM, u);
          }
          s._gPmt0 = L / (pvFactor || n);
        }
        const yr = Math.floor((j - 1) / 12);
        const targetPmt = s._gPmt0 * Math.pow(1 + gradAnnual, yr);
        prin = (j === n) ? bal : Math.min(bal, Math.max(0, targetPmt - interest));
      } else {
        prin = (j === n) ? bal : Math.min(bal, Math.max(0, pmtBase - interest));
      }

      const feeM = bal * feeMoPct;
      const pmt = prin + interest + feeM;
      if(j === 1) firstPmt = pmt;
      if(j === n) lastPmt = pmt;

      const ftpRet = retainedD * (1 - rrr) * rFtpM;
      const depInt = retainedD * rDepM;
      const el = bal * pdM * lgd;
      const op = bal * opM;

      bal = Math.max(0, bal - prin);
      const avgBalM = bal + prin / 2;
      const ftpLoan = avgBalM * rFtpM;
      bankCF[t] += pmt - depInt - el - op;
      custCF[t] -= pmt;

      // Release retained deposit on final maturity
      if(j === n && retainedD > 0){
        bankCF[t] -= retainedD * (1 - rrr);
        custCF[t] += retainedD;
      }

      sumIntIncome += interest; sumFee += feeM; sumFtpBenefit += ftpRet; sumFtpLoanCost += ftpLoan; sumDepInterest += depInt; sumEL += el; sumOp += op; sumBal += avgBalM;
      schedule.push({ t, phase:'repay', depHeld:round(j===n?0:retainedD,2), loanBal:round(bal,2), prin:round(prin,3), int:round(interest,3), fee:round(feeM,3), pmt:round(pmt,3), bankNet:round(pmt+ftpRet-depInt-el-op-(j===n?retainedD*(1-rrr):0),3) });
    }

    // Inflation-adjusted REAL cash flows (base t=0 purchasing power)
    const cumNPVBank = [];
    let runningNPV = 0, dpbp = null;
    for(let t = 0; t <= totalT; t++){
      const defl = Math.pow(1 + piM, t);
      bankCFReal[t] = bankCF[t] / defl;
      custCFReal[t] = custCF[t] / defl;
      runningNPV += bankCF[t] / Math.pow(1 + rFtpM, t);
      cumNPVBank.push(round(runningNPV, 3));
      if(dpbp === null && t > k && runningNPV >= 0) dpbp = t;
    }

    // Bank metrics (discounted at FTP = opportunity cost of bank money; real at Fisher(FTP, inflation))
    const rFtpRealM = Math.max(-0.02, ((1 + rFtpM) / (1 + piM)) - 1);
    const bankNPV = calcNPV(bankCF, rFtpM);
    const bankNPVReal = calcNPV(bankCFReal, rFtpRealM);
    const bankIRRM = calcIRRMonthly(bankCF);
    const bankIRR = bankIRRM != null ? (Math.pow(1 + bankIRRM, 12) - 1) * 100 : null;
    const bankMIRRM = calcMIRRMonthly(bankCF, rFtpM, rFtpM);
    const bankMIRR = bankMIRRM != null ? (Math.pow(1 + bankMIRRM, 12) - 1) * 100 : null;

    // Customer metrics
    const rCustRealM = Math.max(-0.02, ((1 + rCustM) / (1 + piM)) - 1);
    const custNPV = calcNPV(custCF, rCustM);
    const custNPVReal = calcNPV(custCFReal, rCustRealM);
    const custIRRM = calcIRRMonthly(custCF.map(x => -x)); // effective borrowing cost from borrower perspective
    const custEffRate = custIRRM != null ? (Math.pow(1 + custIRRM, 12) - 1) * 100 : toNum(s.loanRatePct, 23);
    const custRealCost = fisherRealRate(custEffRate, s.inflationPct);
    const depPurchasingPowerLoss = D > 0 && k > 0 ? D * (1 - 1 / Math.pow(1 + piM, k)) : 0;

    // Annualized Risk-Adjusted RAROC & EVA (Exact Matched-Maturity ALM Funds Transfer Pricing!)
    const avgLoan = sumBal / Math.max(1, g + n);
    const years = Math.max(0.25, (g + n) / 12);
    const netEconomicSpread = (sumIntIncome - sumFtpLoanCost) + (sumFtpBenefit - sumDepInterest) + sumFee - sumOp - sumEL;
    const annGrossProfit = netEconomicSpread / years;
    const annNetProfit = annGrossProfit * (1 - tax);
    const ec = Math.max(0.2, avgLoan * ecRatio);
    const raroc = ((annNetProfit + ec * (rFtpM * 12) * (1 - tax) * 0.45) / ec) * 100;
    const eva = annNetProfit - ec * (hurdle / 100);
    const roa = avgLoan > 0 ? (annNetProfit / avgLoan) * 100 : 0;

    // B/C Ratio
    const pvIn = bankCF.reduce((a, c, t) => a + (c > 0 ? c / Math.pow(1 + rFtpM, t) : 0), 0);
    const pvOut = bankCF.reduce((a, c, t) => a + (c < 0 ? (-c) / Math.pow(1 + rFtpM, t) : 0), 0);
    const bcRatio = pvOut > 1e-9 ? pvIn / pvOut : 1;

    // Customer Attractiveness Score (0..100) for Pareto Win-Win frontier
    const multScore = D === 0 ? 78 : clamp(M * 14, 10, 62);
    const costScore = clamp((42 - custRealCost) * 1.4, 0, 35);
    const holdPenalty = k * 3.2;
    const graceBonus = g * 3.5 + (mode === 'grad_arith' ? 6 : mode === 'bullet' ? 8 : 0);
    const custScore = clamp(Math.round(multScore + costScore - holdPenalty + graceBonus), 5, 100);
    const winWin = raroc >= hurdle && custScore >= 55;

    return {
      params: s,
      sizing: { D: round(D,2), M: round(M,2), L: round(L,2), rawL: round(rawL,2), clause24Capped, feeUp: round(feeUp,3), k, g, n, totalT, firstPmt: round(firstPmt,3), lastPmt: round(lastPmt,3) },
      bank: {
        npv: round(bankNPV, 3),
        npvReal: round(bankNPVReal, 3),
        irr: bankIRR != null ? round(bankIRR, 2) : null,
        mirr: bankMIRR != null ? round(bankMIRR, 2) : null,
        bcRatio: round(bcRatio, 3),
        dpbp,
        raroc: round(raroc, 2),
        eva: round(eva, 3),
        roa: round(roa, 2),
        realSpread: round(fisherRealRate(s.loanRatePct, s.inflationPct) - fisherRealRate(s.depositRatePct, s.inflationPct), 2),
        totalInterest: round(sumIntIncome, 3),
        totalFee: round(sumFee, 3),
        totalFtpBenefit: round(sumFtpBenefit, 3),
        totalDepInterest: round(sumDepInterest, 3),
        totalEL: round(sumEL, 3),
        totalOp: round(sumOp, 3),
        ec: round(ec, 3)
      },
      customer: {
        npv: round(custNPV, 3),
        npvReal: round(custNPVReal, 3),
        effNominalRate: round(custEffRate, 2),
        effRealRate: round(custRealCost, 2),
        depPurchasingPowerLoss: round(depPurchasingPowerLoss, 3),
        score: custScore
      },
      winWin,
      series: {
        bankCF: bankCF.map(x => round(x, 3)),
        bankCFReal: bankCFReal.map(x => round(x, 3)),
        custCF: custCF.map(x => round(x, 3)),
        cumNPVBank
      },
      schedule
    };
  }

  // ==================== ۴. حل معکوس جدول ضرایب رسمی بخشنامه ====================
  function buildCircularTable(baseParams, kList, nList){
    const ks = kList || [0, 1, 2, 3, 4, 6, 9, 12];
    const ns = nList || [6, 12, 18, 24, 36, 48];
    const targetR = toNum(baseParams.hurdlePct, 25);
    const D = Math.max(1, toNum(baseParams.baseDeposit, 10));
    const rows = ks.map(k => {
      const cells = ns.map(n => {
        if(k === 0){
          const sim0 = simulateScheme({ ...baseParams, baseDeposit:0, multiplier:0, holdMonths:0, repayMonths:n, clause24Cap:false });
          return { k, n, mult:0, raroc:sim0.bank.raroc, npv:sim0.bank.npv, custScore:sim0.customer.score, note:'بی‌معدل', ok:sim0.bank.raroc >= targetR };
        }
        // Binary search / scan highest attractive multiplier M ∈ [0.5 .. 10] keeping Bank RAROC >= targetR
        let bestM = 0.5, bestSim = null, found = false;
        for(let m = 10; m >= 0.5; m -= 0.25){
          const sim = simulateScheme({ ...baseParams, baseDeposit:D, multiplier:m, holdMonths:k, repayMonths:n, clause24Cap:false });
          if(sim.bank.raroc >= targetR && sim.bank.npv >= 0){
            bestM = m; bestSim = sim; found = true; break;
          }
        }
        if(!bestSim) bestSim = simulateScheme({ ...baseParams, baseDeposit:D, multiplier:0.5, holdMonths:k, repayMonths:n, clause24Cap:false });
        return {
          k, n, mult: round(bestM, 2),
          raroc: bestSim.bank.raroc, npv: bestSim.bank.npv,
          custScore: bestSim.customer.score, ok: found
        };
      });
      return { k, cells };
    });
    return { ks, ns, targetRAROC: targetR, rows };
  }

  // ==================== ۵. جبهه پارتو هوشمند (Win-Win بانک ↔ مشتری) ====================
  function computeParetoFrontier(baseParams){
    const points = [];
    const D = Math.max(5, toNum(baseParams.baseDeposit, 10));
    const ms = [0, 1, 2, 3, 4, 5, 6, 8];
    const ks = [0, 2, 3, 4, 6, 9];
    for(const k of ks){
      for(const m of ms){
        if((k === 0 && m > 0) || (k > 0 && m === 0)) continue;
        const sim = simulateScheme({ ...baseParams, baseDeposit: m === 0 ? 0 : D, multiplier: m, holdMonths: k, clause24Cap: false });
        points.push({
          k, m, label: m === 0 ? 'بی‌معدل ۰×' : `${fa(m)}× / ${fa(k)}م`,
          custScore: sim.customer.score,
          raroc: sim.bank.raroc,
          npv: sim.bank.npv,
          winWin: sim.winWin
        });
      }
    }
    // Extract non-dominated Pareto front (maximizing both custScore and raroc)
    const front = points.filter(p => !points.some(q => q !== p && q.custScore >= p.custScore && q.raroc >= p.raroc && (q.custScore > p.custScore || q.raroc > p.raroc)))
      .sort((a, b) => a.custScore - b.custScore);
    const hurdle = toNum(baseParams.hurdlePct, 25);
    const sweetCandidates = front.filter(p => p.raroc >= hurdle);
    const sweet = (sweetCandidates.length ? sweetCandidates : front)
      .reduce((best, cur) => {
        const sc = cur.custScore * 0.55 + clamp(cur.raroc, -20, 60) * 0.85;
        return (!best || sc > best._sc) ? { ...cur, _sc: sc } : best;
      }, null);
    return { points, front, sweet };
  }

  // ==================== ۶. تحلیل حساسیت تورنادو ====================
  function runTornadoSensitivity(baseParams){
    const base = simulateScheme(baseParams);
    const vars = [
      { key:'ftpRatePct',             label:'نرخ FTP / هزینه پول (±۳٪)',        lo:-3,  hi:+3 },
      { key:'loanRatePct',            label:'نرخ سود تسهیلات (±۳٪)',            lo:-3,  hi:+3 },
      { key:'inflationPct',           label:'نرخ تورم سالانه (±۸٪)',            lo:-8,  hi:+8 },
      { key:'pdPct',                  label:'احتمال نکول PD (±۱.۵٪)',           lo:-1.5,hi:+1.5 },
      { key:'depositRatePct',         label:'نرخ سود سپرده (±۳٪)',              lo:-3,  hi:+3 },
      { key:'retentionDuringLoanPct', label:'ماندگاری سپرده در اقساط (±۲۰٪)',  lo:-20, hi:+20 },
      { key:'feeUpfrontPct',          label:'کارمزد ابتدایی (±۱.۵٪)',           lo:-1.5,hi:+1.5 }
    ];
    const items = vars.map(v => {
      const sLo = simulateScheme({ ...baseParams, [v.key]: Math.max(0, toNum(baseParams[v.key], 0) + v.lo) });
      const sHi = simulateScheme({ ...baseParams, [v.key]: Math.max(0, toNum(baseParams[v.key], 0) + v.hi) });
      const dLo = round(sLo.bank.raroc - base.bank.raroc, 2);
      const dHi = round(sHi.bank.raroc - base.bank.raroc, 2);
      return { ...v, rarocLo: sLo.bank.raroc, rarocHi: sHi.bank.raroc, dLo, dHi, span: round(Math.abs(dHi - dLo), 2) };
    }).sort((a, b) => b.span - a.span);
    return { baseRAROC: base.bank.raroc, baseNPV: base.bank.npv, items };
  }

  // ==================== ۷. تولید پیش‌نویس رسمی بخشنامه بانک ====================
  function generateCircularDraft(sim, table){
    const s = sim.params, z = sim.sizing, b = sim.bank, c = sim.customer;
    const modeLbl = { equal_inst:'اقساط مساوی (A/P)', bullet:'یکجا سررسید (مضاربه)', grad_arith:'پلکانی افزایشی (ضد تورم)', seasonal:'فصلی (۳ماهه)' }[s.repayMode] || 'اقساط مساوی';
    const tblTxt = table ? table.rows.map(r => `  k=${fa(r.k)} ماه  →  ` + r.cells.map(cl => `${fa(cl.n)}م: ${cl.k===0?'بی‌معدل':fa(cl.mult)+'×'}`).join(' | ')).join('\n') : '';
    return `بسمه تعالی
بانک شهر — پیش‌نویس بخشنامه اعتباری و طرح تسهیلاتی
شماره پیش‌نویس: ${s.code} | موضوع: ${s.title}
──────────────────────────────────────────────────────────

۱. هدف و خلاصه طرح:
این بخشنامه بر پایه محاسبات اقتصاد مهندسی، ارزش زمانی پول (TVM)، تعدیل تورم (رابطه فیشر) و مدل ریسک‌محور RAROC به‌منظور ایجاد هم‌زمان «جذابیت رقابتی برای مشتری» و «حداکثر سودآوری پایدار برای بانک» تدوین شده است.

۲. پارامترهای کلیدی بسته پایه:
• سپرده مبنا: ${bn(z.D)} (نرخ سود سپرده: ${pct(s.depositRatePct)} | دوره ماندگاری: ${fa(z.k)} ماه)
• ضریب تسهیلات: ${z.M > 0 ? fa(z.M) + '×' : 'بی‌معدل (۰×)'} → مبلغ تسهیلات: ${bn(z.L)}${z.clause24Capped ? ' [محدود به بند ۲۴ بخشنامه ۵۹۲۵۱]' : ''}
• دوره تنفس: ${fa(z.g)} ماه | مدت بازپرداخت: ${fa(z.n)} ماه | الگوی اقساط: ${modeLbl}
• نرخ سود اسمی: ${pct(s.loanRatePct)} | کارمزد ابتدایی: ${pct(s.feeUpfrontPct)} | کارمزد ماهانه: ${pct(s.feeMonthlyPct)}
• ماندگاری رسوب در دوره اقساط: ${pct(s.retentionDuringLoanPct)} | سپرده قانونی نزد بانک مرکزی: ${pct(s.rrrPct)}

۳. شاخص‌های اقتصاد مهندسی و توجیه کمیته ALM:
• ارزش خالص فعلی بانک (اسمی / واقعی): ${bn(b.npv)} / ${bn(b.npvReal)}
• نرخ بازده داخلی بانک (IRR / MIRR): ${b.irr != null ? pct(b.irr) : '—'} / ${b.mirr != null ? pct(b.mirr) : '—'}
• بازده تعدیل‌شده بر مبنای ریسک (RAROC): ${pct(b.raroc)} (نرخ هدف کمیته: ${pct(s.hurdlePct)})
• ارزش افزوده اقتصادی (EVA سالانه): ${bn(b.eva)} | نسبت منفعت به هزینه (B/C): ${num(b.bcRatio,2)}×
• دوره بازگشت سرمایه تنزیل‌شده (DPBP): ${b.dpbp != null ? fa(b.dpbp) + ' ماه' : 'فراتر از افق'}
• نرخ مؤثر مشتری (اسمی / واقعی پس از تورم ${pct(s.inflationPct)}): ${pct(c.effNominalRate)} / ${pct(c.effRealRate)}
• امتیاز جذابیت مشتری: ${fa(c.score)} از ۱۰۰ (${sim.winWin ? 'وضعیت Win-Win تأیید شد ✓' : 'نیازمند بازتنظیم ضریب/کارمزد'})

۴. جدول ضرایب پیشنهادی جهت ابلاغ (ضامن RAROC ≥ ${pct(s.hurdlePct)}):
${tblTxt}

۵. کنترل‌های ضدآربیتراژ و ریسک:
• مفاصاحساب تبصره ۱ ماده ۱۸۶ ق.م.م برای تسهیلات بالای آستانه قانونی الزامی است.
• کنترل استعلام سمات، چک برگشتی و رتبه اعتباری (مبنای محاسبه PD=${pct(s.pdPct)} / LGD=${pct(s.lgdPct)}) پیش از پرداخت.
• در صورت خروج زودهنگام سپرده تعهدشده (رسوب ${pct(s.retentionDuringLoanPct)})، نرخ کارمزد جبرانی مطابق مصوبه ALM تعدیل می‌شود.`;
  }

  // ==================== ۸. نمودارهای برداری فوق‌پیشرفته SVG (direction:ltr امن!) ====================
  // نمودار ۱: خط زمانی جریان نقدی اقتصاد مهندسی (Cash Flow Timeline + Cumulative NPV)
  function buildTimelineSVG(sim){
    const W = 980, H = 310, ml = 62, mr = 32, mt = 46, mb = 56;
    const cfs = sim.series.bankCF, cfReal = sim.series.bankCFReal, cum = sim.series.cumNPVBank;
    const T = Math.max(1, cfs.length - 1);
    const pw = W - ml - mr, ph = H - mt - mb;
    const xOf = t => ml + (t / T) * pw;
    const midY = mt + ph * 0.56;
    const maxAbs = Math.max(1, ...cfs.map(Math.abs), ...cum.map(v => Math.abs(v) * 0.65));
    const yOf = v => midY - (v / maxAbs) * (ph * 0.44);
    const { k, g, n } = sim.sizing;

    // Phase background bands
    const bands = [];
    if(k > 0) bands.push(`<rect x="${xOf(0)}" y="${mt}" width="${xOf(k)-xOf(0)}" height="${ph}" fill="#e0f2fe" opacity="0.55"/><text x="${(xOf(0)+xOf(k))/2}" y="${mt+14}" font-size="9.5" font-weight="800" fill="#0369a1" text-anchor="middle">${rt('۱. دوره سپرده‌گذاری (k)')}</text>`);
    if(g > 0) bands.push(`<rect x="${xOf(k)}" y="${mt}" width="${xOf(k+g)-xOf(k)}" height="${ph}" fill="#fef3c7" opacity="0.55"/><text x="${(xOf(k)+xOf(k+g))/2}" y="${mt+14}" font-size="9.5" font-weight="800" fill="#b45309" text-anchor="middle">${rt('تنفس')}</text>`);
    bands.push(`<rect x="${xOf(k+g)}" y="${mt}" width="${xOf(T)-xOf(k+g)}" height="${ph}" fill="#dcfce7" opacity="0.40"/><text x="${(xOf(k+g)+xOf(T))/2}" y="${mt+14}" font-size="9.5" font-weight="800" fill="#065f46" text-anchor="middle">${rt('دوره بازپرداخت اقساط (n)')}</text>`);

    // Arrows (sample cleanly if T > 42 so bars never crowd)
    const step = T > 48 ? 2 : 1;
    const arrows = [];
    for(let t = 0; t <= T; t += step){
      const v = cfs[t], x = xOf(t), y2 = yOf(v);
      const col = v >= 0 ? '#0E8C6B' : '#DC2626';
      if(Math.abs(v) > 0.02){
        arrows.push(`<line x1="${round(x,1)}" y1="${midY}" x2="${round(x,1)}" y2="${round(y2,1)}" stroke="${col}" stroke-width="${T>36?2.4:3.6}" stroke-linecap="round"/>`);
        const dir = v >= 0 ? 1 : -1;
        arrows.push(`<path d="M${round(x-3.2,1)},${round(y2+dir*4,1)} L${round(x,1)},${round(y2-dir*1.5,1)} L${round(x+3.2,1)},${round(y2+dir*4,1)} Z" fill="${col}"/>`);
      }
    }

    // Real CF dashed polyline & Cumulative NPV curve
    const realPts = cfReal.map((v, t) => `${round(xOf(t),1)},${round(yOf(v),1)}`).join(' ');
    const cumPts = cum.map((v, t) => `${round(xOf(t),1)},${round(yOf(v * 0.65),1)}`).join(' ');
    const dpbpMark = sim.bank.dpbp != null
      ? `<circle cx="${round(xOf(sim.bank.dpbp),1)}" cy="${midY}" r="5.5" fill="#7C3AED" stroke="#fff" stroke-width="1.6"/><text x="${round(xOf(sim.bank.dpbp),1)}" y="${midY-10}" font-size="8.8" font-weight="800" fill="#6D28D9" text-anchor="middle">${rt('سر‌به‌سر DPBP: ماه '+fa(sim.bank.dpbp))}</text>`
      : '';

    // Time ticks
    const tickStep = Math.max(1, Math.ceil(T / 12));
    const ticks = [];
    for(let t = 0; t <= T; t += tickStep){
      ticks.push(`<line x1="${round(xOf(t),1)}" y1="${midY-3}" x2="${round(xOf(t),1)}" y2="${midY+3}" stroke="#475569" stroke-width="1"/><text x="${round(xOf(t),1)}" y="${H-mb+18}" font-size="8.8" fill="#475569" text-anchor="middle">${rt(fa(t))}</text>`);
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W-22}" y="26" font-size="13" font-weight="800" fill="#1B2232" text-anchor="end">${rt('نمودار خط زمانی جریان نقدی بانک (Engineering Economics Cash Flow Diagram)')}</text>
      <text x="22" y="26" font-size="10" font-weight="700" fill="#0E8C6B" text-anchor="start">${rt(`NPV: ${bn(sim.bank.npv)} | IRR: ${sim.bank.irr!=null?pct(sim.bank.irr):'—'} | RAROC: ${pct(sim.bank.raroc)}`)}</text>
      ${bands.join('')}
      <line x1="${ml}" y1="${midY}" x2="${W-mr}" y2="${midY}" stroke="#1B2232" stroke-width="1.8"/>
      <text x="${ml-8}" y="${midY-46}" font-size="8.6" font-weight="700" fill="#0E8C6B" text-anchor="end">${rt('ورودی +')}</text>
      <text x="${ml-8}" y="${midY+52}" font-size="8.6" font-weight="700" fill="#DC2626" text-anchor="end">${rt('خروجی −')}</text>
      <polyline points="${cumPts}" fill="none" stroke="#6D28D9" stroke-width="2.1" opacity="0.88"/>
      <polyline points="${realPts}" fill="none" stroke="#D97706" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.82"/>
      ${arrows.join('')}${dpbpMark}${ticks.join('')}
      <text x="${W/2}" y="${H-16}" font-size="9.5" font-weight="700" fill="#334155" text-anchor="middle">${rt('افق زمانی (ماه) · سبز: دریافتی بانک · قرمز: پرداختی بانک · بنفش: NPV تجمعی · نارنجی خط‌چین: جریان واقعی پس از تورم')}</text>
    </svg>`;
  }

  // نمودار ۲: فلوچارت ارزش و سودآوری بخشنامه (Circular Architecture Flow SVG)
  function buildCircularFlowSVG(sim){
    const W = 980, H = 290;
    const z = sim.sizing, b = sim.bank, c = sim.customer, s = sim.params;
    const card = (x, y, w, h, col, title, line1, line2) =>
      `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="#fff" stroke="${col}" stroke-width="1.6"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="24" rx="11" fill="${col}"/><rect x="${x}" y="${y+12}" width="${w}" height="12" fill="${col}"/>` +
      `<text x="${x+w-10}" y="${y+16}" font-size="9.6" font-weight="800" fill="#fff" text-anchor="end">${rt(title)}</text>` +
      `<text x="${x+w-10}" y="${y+44}" font-size="10.4" font-weight="800" fill="#0f172a" text-anchor="end">${rt(line1)}</text>` +
      `<text x="${x+w-10}" y="${y+61}" font-size="8.7" fill="#475569" text-anchor="end">${rt(line2)}</text></g>`;
    const arr = (x1, y1, x2, y2, col) =>
      `<path d="M${x1},${y1} C${(x1+x2)/2},${y1} ${(x1+x2)/2},${y2} ${x2},${y2}" fill="none" stroke="${col}" stroke-width="2.1" opacity="0.88" marker-end="url(#caArr)"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#f8fafc;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><marker id="caArr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 L2,5 Z" fill="#334155"/></marker></defs>
      <text x="${W-22}" y="24" font-size="12.5" font-weight="800" fill="#1B2232" text-anchor="end">${rt('گراف جریان ارزش، منابع و اقتصاد مهندسی بخشنامه')}</text>
      ${arr(766,82,664,132,'#0E8C6B')}${arr(766,162,664,154,'#1D4ED8')}${arr(766,240,664,176,'#D97706')}
      ${arr(432,144,322,94,'#0E8C6B')}${arr(432,166,322,206,'#A50F1E')}
      ${arr(136,130,136,166,'#6D28D9')}
      ${card(766,44,190,72,'#0E8C6B','۱. سپرده و منابع',`معدل: ${bn(z.D)} · k=${fa(z.k)}م`,`سود سپرده ${pct(s.depositRatePct)} · RRR ${pct(s.rrrPct)}`)}
      ${card(766,126,190,72,'#1D4ED8','۲. درآمدهای بانکی',`سود+کارمزد: ${bn(b.totalInterest+b.totalFee)}`,`FTP بازده داخلی: ${pct(s.ftpRatePct)}`)}
      ${card(766,206,190,70,'#D97706','۳. ریسک و تورم',`تورم: ${pct(s.inflationPct)} · ECL: ${bn(b.totalEL)}`,`PD ${pct(s.pdPct)} × LGD ${pct(s.lgdPct)}`)}
      ${card(432,108,232,94,'#1B2232','موتور TVM و اقتصاد مهندسی',`وام: ${bn(z.L)} (${z.M>0?fa(z.M)+'×':'بی‌معدل'})`,`قسط اول: ${bn(z.firstPmt)} · واقعی: ${pct(b.realSpread)} اسپرد`)}
      ${card(32,56,290,76,b.raroc>=s.hurdlePct?'#0E8C6B':'#DC2626','سودآوری نهایی بانک (ALM)',`RAROC: ${pct(b.raroc)} | EVA: ${bn(b.eva)}`,`NPV: ${bn(b.npv)} · IRR: ${b.irr!=null?pct(b.irr):'—'} · MIRR: ${b.mirr!=null?pct(b.mirr):'—'}`)}
      ${card(32,166,290,78,c.score>=55?'#4F46E5':'#B45309','جذابیت نهایی مشتری',`امتیاز جذابیت: ${fa(c.score)} / ۱۰۰`,`نرخ مؤثر واقعی: ${pct(c.effRealRate)} · کاهش قدرت خرید: ${bn(c.depPurchasingPowerLoss)}`)}
      <text x="${W/2}" y="${H-10}" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">${rt(sim.winWin ? 'نتیجه معادله: هر دو طرف برنده هستند (Win-Win تأیید شده ✓)' : 'پیشنهاد هوش مصنوعی: از تب جبهه پارتو یا طراح جدول برای تعادل بهینه استفاده کنید')}</text>
    </svg>`;
  }

  // نمودار ۳: گراف جبهه پارتو Win-Win (مشتری vs سودآوری بانک)
  function buildParetoSVG(pareto){
    const W = 500, H = 286, ml = 50, mr = 24, mt = 34, mb = 44;
    const pw = W - ml - mr, ph = H - mt - mb;
    const rarocs = pareto.points.map(p => p.raroc);
    const minY = Math.min(0, Math.floor(Math.min(...rarocs) / 10) * 10);
    const maxY = Math.max(40, Math.ceil(Math.max(...rarocs) / 10) * 10);
    const xOf = s => ml + (clamp(s, 0, 100) / 100) * pw;
    const yOf = r => mt + ph - ((clamp(r, minY, maxY) - minY) / Math.max(1, maxY - minY)) * ph;

    const frontPts = pareto.front.map(p => `${round(xOf(p.custScore),1)},${round(yOf(p.raroc),1)}`).join(' ');
    const dots = pareto.points.map(p => {
      const isF = pareto.front.includes(p);
      const isS = pareto.sweet && p.k === pareto.sweet.k && p.m === pareto.sweet.m;
      return `<circle cx="${round(xOf(p.custScore),1)}" cy="${round(yOf(p.raroc),1)}" r="${isS?7:isF?4.5:2.8}" fill="${isS?'#C9A24B':isF?'#1D4ED8':'#94a3b8'}" stroke="${isS?'#1B2232':isF?'#fff':'none'}" stroke-width="1.5" opacity="${isF?1:0.55}"/>`;
    }).join('');
    const hurdleY = yOf(25);
    const sweetLbl = pareto.sweet ? `<text x="${round(xOf(pareto.sweet.custScore),1)}" y="${round(yOf(pareto.sweet.raroc)-11,1)}" font-size="8.8" font-weight="800" fill="#7A0C18" text-anchor="middle">${rt('نقطه طلایی: '+pareto.sweet.label)}</text>` : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W-16}" y="20" font-size="11.2" font-weight="800" fill="#1B2232" text-anchor="end">${rt('گراف جبهه پارتو: جذابیت مشتری ↔ RAROC بانک')}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <line x1="${ml}" y1="${round(hurdleY,1)}" x2="${W-mr}" y2="${round(hurdleY,1)}" stroke="#0E8C6B" stroke-width="1.3" stroke-dasharray="4 3"/>
      <text x="${ml+6}" y="${round(hurdleY-4,1)}" font-size="8" font-weight="700" fill="#0E8C6B" text-anchor="start">${rt('خط هدف RAROC = ۲۵٪')}</text>
      <polyline points="${frontPts}" fill="none" stroke="#1D4ED8" stroke-width="2" opacity="0.8"/>
      ${dots}${sweetLbl}
      <text x="${W/2}" y="${H-12}" font-size="9" font-weight="700" fill="#334155" text-anchor="middle">${rt('امتیاز جذابیت مشتری (۰ تا ۱۰۰)')}</text>
      <text x="16" y="${mt+ph/2}" font-size="9" font-weight="700" fill="#334155" text-anchor="middle" transform="rotate(-90 16 ${mt+ph/2})">${rt('RAROC بانک (٪)')}</text>
    </svg>`;
  }

  // نمودار ۴: نمودار تورنادو تحلیل حساسیت
  function buildTornadoSVG(tornado){
    const W = 540, rowH = 30, H = 50 + tornado.items.length * rowH;
    const cx = 215, maxSpan = Math.max(2, ...tornado.items.map(it => Math.max(Math.abs(it.dLo), Math.abs(it.dHi))));
    const sc = v => (v / maxSpan) * 140;
    const rows = tornado.items.map((it, i) => {
      const y = 34 + i * rowH;
      const drawBar = (d, col) => {
        const w = Math.max(2, Math.abs(sc(d)));
        const x = d >= 0 ? cx : cx - w;
        return `<rect x="${round(x,1)}" y="${y+5}" width="${round(w,1)}" height="14" rx="4" fill="${col}" opacity="0.88"/>`;
      };
      return `<text x="${W-12}" y="${y+16}" font-size="9.4" font-weight="700" fill="#1e293b" text-anchor="end">${rt(it.label)}</text>` +
        drawBar(it.dLo, it.dLo >= 0 ? '#0E8C6B' : '#DC2626') +
        drawBar(it.dHi, it.dHi >= 0 ? '#1D4ED8' : '#F59E0B') +
        `<text x="${cx-144}" y="${y+16}" font-size="8.2" fill="#475569" text-anchor="end">${rt(`${it.dLo>0?'+':''}${fa(it.dLo)} / ${it.dHi>0?'+':''}${fa(it.dHi)}`)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W-12}" y="20" font-size="11.2" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`تحلیل حساسیت تورنادو (تغییر RAROC نسبت به پایه ${pct(tornado.baseRAROC)})`)}</text>
      <line x1="${cx}" y1="30" x2="${cx}" y2="${H-10}" stroke="#1B2232" stroke-width="1.5"/>
      ${rows}
    </svg>`;
  }

  const ENGINE = {
    version: '1.0.0', PRESETS,
    tvmFactors, nominalToEAR, fisherRealRate, calcNPV, calcIRRMonthly, calcMIRRMonthly,
    simulateScheme, buildCircularTable, computeParetoFrontier, runTornadoSensitivity, generateCircularDraft,
    buildTimelineSVG, buildCircularFlowSVG, buildParetoSVG, buildTornadoSVG
  };
  root.CircularEngine = ENGINE;
  if(typeof module !== 'undefined' && module.exports) module.exports = ENGINE;

  // ==================== ۹. رابط کاربری استودیو (در مرورگر) ====================
  if(typeof document === 'undefined' || !document.getElementById) return;
  const screen = document.getElementById('screen');
  if(!screen) return;

  const st = document.createElement('style');
  st.textContent = `
#v-circular{direction:rtl;color:#172233;padding-bottom:18px}
#v-circular *{box-sizing:border-box}
.ca-bar{background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 55%,#0E8C6B 100%);color:#fff;border-radius:14px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;box-shadow:0 6px 20px -8px rgba(15,23,42,.45)}
.ca-bar h2{margin:0;font-size:15.5px;font-weight:800}.ca-bar small{display:block;font-size:10.3px;opacity:.9}
.ca-acts{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.ca-btn{border:0;background:#fff;color:#1B2232;font-family:inherit;font-size:11px;font-weight:700;padding:6px 10px;border-radius:8px;cursor:pointer;white-space:nowrap}
.ca-btn.gold{background:#C9A24B;color:#1B2232}.ca-btn.grn{background:#0E8C6B;color:#fff}.ca-btn.red{background:#A50F1E;color:#fff}.ca-btn.pdf{background:#E11D48;color:#fff}.ca-btn.ghost{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3)}
.ca-sel-bar{font-family:inherit;font-size:11px;border-radius:8px;border:1px solid rgba(255,255,255,.35);padding:5px 8px;background:#fff;color:#1B2232;max-width:210px}
.ca-shell{display:grid;grid-template-columns:284px minmax(0,1fr);gap:10px;align-items:start}
@media (max-width:1100px){.ca-shell{grid-template-columns:1fr}}
.ca-panel{background:#fff;border:1px solid #d7e0ea;border-radius:13px;overflow:hidden}
.ca-phd{padding:8px 11px;background:#f4f7fa;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:800;color:#1B2232;display:flex;justify-content:space-between;align-items:center}
.ca-pbd{padding:10px 11px;max-height:690px;overflow:auto}
.ca-fg{margin-bottom:7px}.ca-fg label{display:flex;justify-content:space-between;font-size:10.4px;font-weight:700;color:#334155;margin-bottom:2px}
.ca-in,.ca-sel{width:100%;font-family:inherit;border:1px solid #c3d0de;border-radius:7px;padding:4px 7px;font-size:11.3px;background:#fff;color:#0f172a}
.ca-r2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.ca-tabs{display:flex;flex-wrap:wrap;gap:4px;background:#eef2f7;padding:5px;border-bottom:1px solid #e2e8f0}
.ca-tab{border:0;background:transparent;font-family:inherit;font-size:11px;font-weight:700;padding:6px 10px;border-radius:8px;cursor:pointer;color:#334155;white-space:nowrap}
.ca-tab.on{background:#1B2232;color:#fff}
.ca-main-bd{padding:11px}
.ca-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:7px;margin-bottom:10px}
.ca-kpi{background:#f8fafc;border:1px solid #dbe4ee;border-radius:10px;padding:7px 9px}
.ca-kpi small{display:block;font-size:9.8px;color:#64748b}.ca-kpi b{font-size:13.5px;color:#0f172a}
.ca-kpi.ok{background:#ecfdf5;border-color:#6ee7b7}.ca-kpi.warn{background:#fffbeb;border-color:#fcd34d}.ca-kpi.bad{background:#fef2f2;border-color:#fca5a5}
.ca-tbl{width:100%;border-collapse:collapse;font-size:10.8px;margin-top:8px}.ca-tbl th,.ca-tbl td{border:1px solid #d7e0ea;padding:5px 7px;text-align:center}.ca-tbl th{background:#1B2232;color:#fff;font-weight:700}
.ca-tbl td.ok{background:#ecfdf5;color:#065f46;font-weight:800}.ca-tbl td.no{background:#fef2f2;color:#991b1b}
.ca-pre{white-space:pre-wrap;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:12px;font-family:inherit;font-size:11.6px;line-height:1.85;max-height:460px;overflow:auto}
.ca-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
@media (max-width:850px){.ca-g2{grid-template-columns:1fr}}
.ca-ai-btn{background:linear-gradient(135deg,#7C3AED,#1D4ED8)!important;color:#fff!important;box-shadow:0 3px 10px -3px rgba(124,58,237,.55)}
.ca-ai-sub{display:flex;flex-wrap:wrap;gap:4px;background:#f1f5f9;border:1px solid #cbd5e1;padding:5px;border-radius:10px;margin-bottom:10px}
.ca-ais{border:0;background:#fff;color:#334155;font-family:inherit;font-size:10.7px;font-weight:700;padding:5px 9px;border-radius:7px;cursor:pointer;border:1px solid #e2e8f0}
.ca-ais.on{background:linear-gradient(135deg,#1e3a5f,#7C3AED);color:#fff;border-color:transparent}
.ca-chip{border:1px solid #cbd5e1;background:#f8fafc;color:#1e293b;font-family:inherit;font-size:10.3px;padding:4px 8px;border-radius:99px;cursor:pointer}
.ca-chip:hover{background:#ede9fe;border-color:#7C3AED}
.ca-audit{display:grid;gap:6px;margin-top:8px}
.ca-chk{border:1px solid #d7e0ea;border-right:4px solid #0E8C6B;border-radius:9px;padding:7px 10px;background:#fff;font-size:11px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.ca-chk.warn{border-right-color:#F59E0B;background:#fffbeb}.ca-chk.fail{border-right-color:#DC2626;background:#fef2f2}
.ca-qa{border:1px solid #d7e0ea;border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#f8fafc;font-size:11.2px}
.ca-qa b{color:#1B2232;display:block;margin-bottom:3px}
#caPrintArea{display:none}
@media print{
  body.ca-printing{background:#fff!important;margin:0!important;padding:0!important}
  body.ca-printing > *:not(#caPrintArea){display:none!important}
  body.ca-printing > #caPrintArea{display:block!important;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif;color:#0f172a}
  #caPrintArea svg{width:100%!important;height:auto!important;margin-bottom:8px;page-break-inside:avoid}
}
`;
  document.head.appendChild(st);

  const sec = document.createElement('section');
  sec.id = 'v-circular'; sec.className = 'view';
  sec.innerHTML = `<div class="ca-bar">
    <div><h2>استودیو هوشمند طراحی بخشنامه‌های اعتباری و اقتصاد مهندسی <small style="display:inline;background:rgba(255,255,255,.2);padding:1px 7px;border-radius:99px;font-size:9.5px">v3.0 CoF+AI</small></h2><small>بهای تمام‌شده پول (CoF/FTP/NMD) • Nelson-Siegel • LCR/NSFR • CAPM/WACC • تقاطع فیشر • MACRS • درخت تصمیم • ژنتیک و مونت‌کارلو</small></div>
    <div class="ca-acts">
      <select id="caPreset" class="ca-sel-bar">${Object.entries(PRESETS).map(([k,v])=>`<option value="${k}">${esc(v.title)}</option>`).join('')}</select>
      <button type="button" class="ca-btn" id="caCofQuickBtn" style="background:linear-gradient(135deg,#0E8C6B,#0284C7);color:#fff">بهای پول و اقتصاد مهندسی 💎</button>
      <button type="button" class="ca-btn ca-ai-btn" id="caAiQuickBtn">استودیو هوشمند AI ✨</button>
      <button type="button" class="ca-btn gold" id="caSweetBtn">نقطه طلایی Win-Win</button>
      <button type="button" class="ca-btn pdf" id="caPrintBtn">چاپ / PDF گزارش</button>
      <button type="button" class="ca-btn ghost" id="caBackSc">بازگشت به سناریوساز</button>
    </div>
  </div>
  <div class="ca-shell">
    <aside class="ca-panel">
      <div class="ca-phd"><span>پارامترهای بخشنامه</span><span id="caWinBadge" style="font-size:10px"></span></div>
      <div class="ca-pbd" id="caInputs"></div>
    </aside>
    <main class="ca-panel">
      <div class="ca-tabs">
        <button type="button" class="ca-tab on" data-cat="timeline">خط زمانی و داشبورد</button>
        <button type="button" class="ca-tab" data-cat="cof" style="color:#0F766E">بهای پول و اقتصاد مهندسی 💎</button>
        <button type="button" class="ca-tab" data-cat="ai" style="color:#6D28D9">هوش مصنوعی و بهینه‌ساز ✨</button>
        <button type="button" class="ca-tab" data-cat="graphs">فلوچارت و جبهه پارتو</button>
        <button type="button" class="ca-tab" data-cat="matrix">جدول ضرایب رسمی</button>
        <button type="button" class="ca-tab" data-cat="tvm">ماشین‌حساب جامع TVM</button>
        <button type="button" class="ca-tab" data-cat="tornado">تحلیل حساسیت تورنادو</button>
        <button type="button" class="ca-tab" data-cat="draft">پیش‌نویس بخشنامه</button>
      </div>
      <div class="ca-main-bd" id="caMain"></div>
    </main>
  </div>`;
  screen.appendChild(sec);

  // Navigation Hooks (sidebar + Alt+C + TOOLS + SM_TOOLS + button inside Scenario Builder)
  if(typeof TITLES !== 'undefined' && TITLES) TITLES.circular = ['بخشنامه‌ساز مهندسی', 'طراحی بخشنامه اعتباری، اقتصاد مهندسی، TVM و بهینه‌سازی RAROC'];
  else if(root.TITLES) root.TITLES.circular = ['بخشنامه‌ساز مهندسی', 'طراحی بخشنامه اعتباری، اقتصاد مهندسی، TVM و بهینه‌سازی RAROC'];
  const goView = (v, push) => { if(typeof show === 'function') show(v, push); else if(typeof root.show === 'function') root.show(v, push); };
  const notify = m => { try { if(typeof toast === 'function') toast(m); } catch(e){} };
  const ic = (name, sz) => { try { return typeof ICON === 'function' ? ICON(name, sz || 18) : ''; } catch(e){ return ''; } };

  const nav = document.querySelector('.nav');
  if(nav && !nav.querySelector('button[data-go="circular"]')){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pcx'; b.dataset.go = 'circular';
    b.innerHTML = ic('calc', 19) + '<span>بخشنامه‌ساز مهندسی</span><i class="kbd">Alt+C</i>';
    b.onclick = () => goView('circular', true);
    const scBtn = nav.querySelector('button[data-go="scenario"]');
    if(scBtn && scBtn.nextSibling) nav.insertBefore(b, scBtn.nextSibling); else nav.appendChild(b);
  }
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){ const c = document.createElement('button'); c.className = 'uni-card'; c.style.borderColor = '#0E8C6B'; c.style.background = '#f0fdf4'; c.innerHTML = '<b>طراحی بخشنامه اعتباری و اقتصاد مهندسی</b><small>TVM، ارزش حال/آتی، تورم فیشر، ضریب ۰× تا ۱۰×، جبهه پارتو و جدول ضرایب رسمی</small>'; c.onclick = () => goView('circular'); uniGrid.prepend(c); }
  const toolArr = (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) ? TOOLS : (Array.isArray(root.TOOLS) ? root.TOOLS : null);
  if(toolArr && !toolArr.some(x => x.id === 'circular')){ toolArr.unshift({ id:'circular', t:'استودیو طراحی بخشنامه‌های اعتباری و اقتصاد مهندسی', d:'TVM، تورم فیشر، IRR/MIRR/NPV/RAROC، ضریب ۰× تا ۱۰×، خط زمانی و جدول ضرایب رسمی', ic:'calc', col:'#0E8C6B' }); if(typeof renderToolList === 'function'){ try { renderToolList(); } catch(e){} } }
  if(typeof openTool === 'function' && !openTool._circHook){ const _prev = openTool; const w = function(id){ if(id === 'circular'){ goView('circular', true); return; } return _prev.apply(this, arguments); }; w._circHook = 1; root.openTool = w; try { openTool = w; } catch(e){} }
  const scActs = document.querySelector('#v-scenario .sc-acts');
  if(scActs && !scActs.querySelector('#scOpenCirc')){
    const cb = document.createElement('button'); cb.type = 'button'; cb.id = 'scOpenCirc'; cb.className = 'sc-btn grn';
    cb.title = 'بازکردن استودیو طراحی بخشنامه اعتباری و اقتصاد مهندسی (Alt+C)'; cb.textContent = 'بخشنامه‌ساز مهندسی ↗';
    cb.onclick = () => goView('circular', true);
    scActs.appendChild(cb);
  }
  document.addEventListener('keydown', e => {
    if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyC' || e.key === 'c' || e.key === 'C')){
      if(e.preventDefault) e.preventDefault(); goView('circular', true);
    } else if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyI' || e.key === 'i' || e.key === 'I')){
      if(e.preventDefault) e.preventDefault(); activeTab = 'ai'; goView('circular', true); renderMain();
    } else if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyM' || e.key === 'm' || e.key === 'M')){
      if(e.preventDefault) e.preventDefault(); activeTab = 'cof'; goView('circular', true); renderMain();
    }
  }, true);

  // ---------- وضعیت و رندرینگ ----------
  let params = clone(PRESETS.classic_avg);
  let activeTab = 'timeline';
  let aiSubTab = 'nlp';
  let cofSubTab = 'waterfall';
  let cofMix = null;
  let nsIn = { beta0: 29.5, beta1: -4.5, beta2: 2.2, tau: 1.5, lcrBufferBps: 85, nsfrAdjBps: 45, optionCostBps: 60 };
  let nmdIn = { totalNMD: 1000, segment: 'retail_trans', coreSharePct: 80, passThroughBeta: 0.12, annualDecayPct: 18 };
  let rbpIn = { rating: 'BB', collateral: 'estate', collateralCoverPct: 120, rfPct: 24, erpPct: 7.5, debtToEquity: 9 };
  let deprIn = { cost: 100, salvage: 10, lifeYears: 5, sectorInflPct: 45 };
  let matVars = { r: 'ftpRatePct', c: 'pdPct' };
  let aiQuery = 'طرح بدون سپرده ۵۰ میلیاردی ۳۶ ماهه پلکانی تورم ۴۰ درصد با کارمزد ۳ درصد و هدف RAROC ۲۸ درصد';
  let aiGoal = 'win_win';
  let aiMcTrials = 1000;
  let aiCopilotQ = 'چرا RAROC فعلی این مقدار است و چگونه بهبودش دهیم؟';
  let aiCopilotOut = null;
  let aiEvoCache = null;
  let aiMcCache = null;
  let tvmIn = { i: 23, n: 24, g: 5, amt: 100, m: 12, pi: 35 };
  const getAI = () => root.CircularAI || (typeof CircularAI !== 'undefined' ? CircularAI : null);
  const getCoF = () => root.CircularCoFEcon || (typeof CircularCoFEcon !== 'undefined' ? CircularCoFEcon : null);

  function renderInputs(){
    const el = sec.querySelector('#caInputs');
    const fld = (id, lbl, val, step = '1', min = '0') => `<div class="ca-fg"><label>${lbl}</label><input id="${id}" class="ca-in" type="number" step="${step}" min="${min}" value="${val}"></div>`;
    el.innerHTML = `<div class="ca-fg"><label>عنوان بخشنامه</label><input id="ciTitle" class="ca-in" value="${esc(params.title)}"></div>
      <div class="ca-r2">${fld('ciD','معدل سپرده (م.ر)',params.baseDeposit,'1')}${fld('ciM','ضریب تسهیلات (۰ تا ۱۰)',params.multiplier,'0.25')}</div>
      <div class="ca-r2">${fld('ciFixL','مبلغ بی‌معدل (اگر ۰×)',params.fixedLoanNoDep,'5')}${fld('ciK','دوره انتظار k (ماه)',params.holdMonths,'1')}</div>
      <div class="ca-r2">${fld('ciG','دوره تنفس g (ماه)',params.graceMonths,'1')}${fld('ciN','بازپرداخت n (ماه)',params.repayMonths,'1','1')}</div>
      <div class="ca-fg"><label>الگوی بازپرداخت</label><select id="ciMode" class="ca-sel">
        <option value="equal_inst"${params.repayMode==='equal_inst'?' selected':''}>اقساط مساوی (A/P)</option>
        <option value="grad_arith"${params.repayMode==='grad_arith'?' selected':''}>پلکانی افزایشی (ضد تورم)</option>
        <option value="seasonal"${params.repayMode==='seasonal'?' selected':''}>فصلی (۳ماهه)</option>
        <option value="bullet"${params.repayMode==='bullet'?' selected':''}>یکجا سررسید (مضاربه)</option>
      </select></div>
      <div class="ca-r2">${fld('ciDepR','سود سپرده (٪)',params.depositRatePct,'0.5')}${fld('ciLoanR','نرخ وام اسمی (٪)',params.loanRatePct,'0.5')}</div>
      <div class="ca-r2">${fld('ciFeeU','کارمزد اول (٪)',params.feeUpfrontPct,'0.25')}${fld('ciFeeM','کارمزد ماهانه (٪)',params.feeMonthlyPct,'0.05')}</div>
      <div class="ca-r2">${fld('ciFtp','نرخ FTP بانک (٪)',params.ftpRatePct,'0.5')}${fld('ciPi','تورم سالانه (٪)',params.inflationPct,'1')}</div>
      <div class="ca-r2">${fld('ciOpp','فرصت مشتری (٪)',params.custOppRatePct,'0.5')}${fld('ciRrr','سپرده قانونی (٪)',params.rrrPct,'0.5')}</div>
      <div class="ca-r2">${fld('ciPd','احتمال نکول PD (٪)',params.pdPct,'0.2')}${fld('ciLgd','زیان نکول LGD (٪)',params.lgdPct,'1')}</div>
      <div class="ca-r2">${fld('ciRet','ماندگاری رسوب (٪)',params.retentionDuringLoanPct,'5')}${fld('ciHur','هدف RAROC (٪)',params.hurdlePct,'1')}</div>
      <div class="ca-r2">${fld('ciGrad','پله رشد سالانه (٪)',params.gradStepPct,'1')}${fld('ciEc','سرمایه EC (٪)',params.ecRatioPct,'0.5')}</div>
      <label style="display:flex;align-items:center;gap:5px;font-size:10.5px;margin-top:4px"><input type="checkbox" id="ciC24"${params.clause24Cap?' checked':''}> اعمال محدودیت بند ۲۴ (۴× بالای ۱۰ م.ر)</label>`;
    const bind = (id, key, isNum = true) => {
      const i = el.querySelector('#' + id); if(!i) return;
      i.oninput = () => { params[key] = isNum ? toNum(i.value, 0) : i.value; renderMain(); };
    };
    bind('ciTitle','title',false); bind('ciD','baseDeposit'); bind('ciM','multiplier'); bind('ciFixL','fixedLoanNoDep');
    bind('ciK','holdMonths'); bind('ciG','graceMonths'); bind('ciN','repayMonths'); bind('ciMode','repayMode',false);
    bind('ciDepR','depositRatePct'); bind('ciLoanR','loanRatePct'); bind('ciFeeU','feeUpfrontPct'); bind('ciFeeM','feeMonthlyPct');
    bind('ciFtp','ftpRatePct'); bind('ciPi','inflationPct'); bind('ciOpp','custOppRatePct'); bind('ciRrr','rrrPct');
    bind('ciPd','pdPct'); bind('ciLgd','lgdPct'); bind('ciRet','retentionDuringLoanPct'); bind('ciHur','hurdlePct');
    bind('ciGrad','gradStepPct'); bind('ciEc','ecRatioPct');
    el.querySelector('#ciC24').onchange = e => { params.clause24Cap = !!e.target.checked; renderMain(); };
  }

  function renderAITab(m){
    const AI = getAI();
    if(!AI){ m.innerHTML = `<div class="ca-kpi bad"><b>ماژول هوش مصنوعی (lib/circular_ai.js) بارگذاری نشده است.</b></div>`; return; }
    const subTabs = [
      ['nlp', 'فرمان طبیعی فارسی'],
      ['evolve', 'ژنتیک و بهینه‌ساز'],
      ['montecarlo', 'مونت‌کارلو VaR'],
      ['compare', 'مقایسه ۳ استراتژی'],
      ['stress', 'استرس اقتصاد کلان'],
      ['audit', 'ممیزی و سر‌به‌سر'],
      ['copilot', 'کوپایلوت و ممو']
    ];
    let bodyHtml = '';

    if(aiSubTab === 'nlp'){
      const parsed = AI.parseNaturalCircular(aiQuery, params);
      const samples = [
        'طرح بدون سپرده ۵۰ میلیاردی ۳۶ ماهه پلکانی تورم ۴۰ درصد کارمزد ۳ درصد',
        'میانگین حساب ۴ برابر با رسوب ۶ ماهه بازپرداخت ۲۴ ماه ماندگاری ۳۰ درصد و تنفس ۳ ماهه',
        'بسته تأمین مالی زنجیره تأمین ۱۲ ماهه نرخ ۲۳ درصد با هدف RAROC ۳۰ درصد',
        'طرح مضاربه یکجا سررسید ۱۲ ماهه کارمزد ۴ درصد با رعایت بند ۲۴'
      ];
      bodyHtml = `<div style="margin-bottom:8px">
        <div style="font-size:11.3px;font-weight:800;margin-bottom:4px">فرمان فارسی خود را بنویسید (۱۰۰٪ آفلاین — بدون نیاز به اینترنت):</div>
        <textarea id="caAiQ" class="ca-in" rows="2" style="resize:vertical">${esc(aiQuery)}</textarea>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">
          <button type="button" class="ca-btn ca-ai-btn" id="caAiParse">تحلیل هوشمند فرمان</button>
          <button type="button" class="ca-btn grn" id="caAiApply">اعمال مستقیم در بخشنامه ⚡</button>
          <button type="button" class="ca-btn gold" id="caAiApplyEvo">اعمال + بهینه‌سازی ژنتیک 🚀</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:7px">${samples.map((s,i)=>`<button type="button" class="ca-chip" data-sc="${i}">${esc(s.slice(0,48))}…</button>`).join('')}</div>
      </div>
      <div class="ca-kpi ${parsed.confidence>=65?'ok':'warn'}" style="margin-bottom:8px">
        <small>اطمینان درک فرمان فارسی: ${fa(parsed.confidence)}٪ | تعداد پارامترهای استخراج‌شده: ${fa(Object.keys(parsed.patch).length)}</small>
        <ul style="margin:6px 0 0;padding-right:18px;font-size:11px;line-height:1.8">${parsed.explanations.length ? parsed.explanations.map(x=>`<li>${esc(x)}</li>`).join('') : '<li>یک فرمان عددی یا ساختار طرح (ضریب، مدت، نرخ، تورم، بی‌سپرده...) بنویسید.</li>'}</ul>
      </div>
      <pre class="ca-pre" style="max-height:170px;font-size:10.5px">${esc(JSON.stringify(parsed.patch, null, 2))}</pre>`;
    } else if(aiSubTab === 'evolve'){
      const goalRes = AI.solveGoalCircular(params, aiGoal);
      if(!aiEvoCache || aiEvoCache._sig !== JSON.stringify([params.hurdlePct, params.ftpRatePct, params.inflationPct, params.pdPct])){
        aiEvoCache = AI.evolveOptimalSchemes(params, { popSize: 36, generations: 18, seed: 1405 });
        aiEvoCache._sig = JSON.stringify([params.hurdlePct, params.ftpRatePct, params.inflationPct, params.pdPct]);
      }
      const evo = aiEvoCache;
      bodyHtml = `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
        <span style="font-size:11px;font-weight:800">هدف بهینه‌ساز:</span>
        <select id="caGoalSel" class="ca-sel" style="width:auto;min-width:210px">
          <option value="win_win"${aiGoal==='win_win'?' selected':''}>بهترین تعادل برد-برد (Win-Win)</option>
          <option value="max_raroc"${aiGoal==='max_raroc'?' selected':''}>حداکثر RAROC بانک</option>
          <option value="max_attract"${aiGoal==='max_attract'?' selected':''}>حداکثر جذابیت مشتری (با شرط هدف)</option>
          <option value="zero_dep_profit"${aiGoal==='zero_dep_profit'?' selected':''}>بهترین بسته بی‌سپرده سودآور (۰×)</option>
        </select>
        <button type="button" class="ca-btn grn" id="caApplyGoal">اعمال جواب بهینه‌ساز هدف</button>
        <button type="button" class="ca-btn ca-ai-btn" id="caRunEvo">اجرای مجدد ژنتیک</button>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi ok"><small>بهترین بسته (${fa(goalRes.evaluated)} حالت)</small><b>${esc(goalRes.best.label)}</b></div>
        <div class="ca-kpi"><small>RAROC / NPV بهینه‌ساز</small><b>${pct(goalRes.best.raroc)} / ${bn(goalRes.best.npv)}</b></div>
        <div class="ca-kpi"><small>جذابیت / حالت‌های ممکن</small><b>${fa(goalRes.best.custScore)} / ${fa(goalRes.feasibleCount)}</b></div>
        <div class="ca-kpi ok"><small>قهرمان ژنتیک (نسل ${fa(evo.generations)})</small><b>${esc(evo.champion.label)} (${pct(evo.champion.raroc)})</b></div>
      </div>
      <p style="font-size:10.5px;color:#475569;margin:0 0 8px">قید فعال: ${esc(goalRes.bindingConstraint)}</p>
      ${AI.buildConvergenceSVG(evo)}
      <div style="font-weight:800;font-size:11.5px;margin:9px 0 4px">تالار مشاهیر الگوریتم ژنتیک (Hall of Fame):</div>
      <table class="ca-tbl"><thead><tr><th>رتبه</th><th>ساختار بسته</th><th>کارمزد / ماندگاری</th><th>RAROC</th><th>NPV</th><th>جذابیت</th><th>عملیات</th></tr></thead><tbody>
      ${evo.hallOfFame.map((h, idx) => `<tr><td>${fa(h.rank)}</td><td><b>${esc(h.label)}</b></td><td>${pct(h.params.feeUpfrontPct)} / ${pct(h.params.retentionDuringLoanPct)}</td><td class="${h.raroc>=params.hurdlePct?'ok':'no'}">${pct(h.raroc)}</td><td>${num(h.npv,2)}</td><td>${fa(h.custScore)}</td><td><button type="button" class="ca-btn grn" data-evo="${idx}" style="padding:3px 7px;font-size:10px">اعمال</button></td></tr>`).join('')}
      </tbody></table>`;
    } else if(aiSubTab === 'montecarlo'){
      if(!aiMcCache || aiMcCache._n !== aiMcTrials || aiMcCache._p !== JSON.stringify(params)){
        aiMcCache = AI.runMonteCarlo(params, { trials: aiMcTrials, seed: 2026 });
        aiMcCache._n = aiMcTrials; aiMcCache._p = JSON.stringify(params);
      }
      const mc = aiMcCache;
      bodyHtml = `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
        <span style="font-size:11px;font-weight:800">تعداد سناریوی تصادفی (Seeded):</span>
        <select id="caMcSel" class="ca-sel" style="width:auto">
          ${[400,1000,2500,5000].map(n=>`<option value="${n}"${aiMcTrials===n?' selected':''}>${fa(n)} سناریو</option>`).join('')}
        </select>
        <button type="button" class="ca-btn ca-ai-btn" id="caMcRun">اجرای مجدد مونت‌کارلو</button>
        <span style="font-size:10.5px;color:#475569">شوک همزمان روی تورم، FTP، نکول (PD چوله)، LGD و ماندگاری رسوب</span>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi ${mc.probRarocHurdle>=70?'ok':mc.probRarocHurdle>=45?'warn':'bad'}"><small>احتمال RAROC ≥ هدف</small><b>${pct(mc.probRarocHurdle)}</b></div>
        <div class="ca-kpi ${mc.probNpvPos>=70?'ok':'warn'}"><small>احتمال NPV مثبت</small><b>${pct(mc.probNpvPos)}</b></div>
        <div class="ca-kpi"><small>احتمال برد-برد (Win-Win)</small><b>${pct(mc.probWinWin)}</b></div>
        <div class="ca-kpi bad"><small>VaR 95% / CVaR 95% (RAROC)</small><b>${pct(mc.var95RAROC)} / ${pct(mc.cvar95RAROC)}</b></div>
        <div class="ca-kpi"><small>میانه P50 / انحراف معیار</small><b>${pct(mc.p50)} / ${pct(mc.stdRAROC)}</b></div>
        <div class="ca-kpi ok"><small>رتبه ریسک بخشنامه</small><b>${esc(mc.riskGrade)}</b></div>
      </div>
      ${AI.buildMonteCarloSVG(mc)}`;
    } else if(aiSubTab === 'compare'){
      const cmp = AI.compareStrategies(params);
      bodyHtml = `<div class="ca-g2">${AI.buildStrategyRadarSVG(cmp)}<div>
        <div class="ca-kpi ok" style="margin-bottom:8px"><small>برنده پیشنهادی هوش مصنوعی</small><b>${esc(cmp.winner.name)} — RAROC ${pct(cmp.winner.raroc)} | جذابیت ${fa(cmp.winner.custScore)}</b></div>
        <table class="ca-tbl"><thead><tr><th>راهبرد</th><th>RAROC</th><th>NPV</th><th>جذابیت</th><th>فیشر</th><th>اعمال</th></tr></thead><tbody>
        ${cmp.items.map((it, idx) => `<tr><td style="text-align:right"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${it.color};margin-left:4px"></span><b>${esc(it.name)}</b></td><td class="${it.raroc>=params.hurdlePct?'ok':'no'}">${pct(it.raroc)}</td><td>${num(it.npv,2)}</td><td>${fa(it.custScore)}</td><td>${pct(it.realCost)}</td><td>${idx===0?'—':`<button type="button" class="ca-btn grn" data-cmp="${idx}" style="padding:3px 7px;font-size:10px">اعمال</button>`}</td></tr>`).join('')}
        </tbody></table></div></div>`;
      m._cmpItems = cmp.items;
    } else if(aiSubTab === 'stress'){
      const stRes = AI.runMacroStressSuite(params);
      bodyHtml = `<div class="ca-kpis">
        <div class="ca-kpi ${stRes.passes>=4?'ok':stRes.passes>=3?'warn':'bad'}"><small>درجه تاب‌آوری استرس</small><b>${esc(stRes.grade)}</b></div>
        <div class="ca-kpi"><small>قبولی در شوک‌های کلان</small><b>${fa(stRes.passes)} از ۵</b></div>
        <div class="ca-kpi bad"><small>بدترین سناریو</small><b>${esc(stRes.worst.name.slice(0,22))}… (${pct(stRes.worst.raroc)})</b></div>
      </div>
      ${AI.buildStressBarSVG(stRes)}
      <table class="ca-tbl" style="margin-top:9px"><thead><tr><th>سناریوی استرس اقتصاد کلان</th><th>RAROC</th><th>NPV</th><th>EVA</th><th>جذابیت</th><th>وضعیت</th></tr></thead><tbody>
      ${stRes.rows.map(r => `<tr><td style="text-align:right"><b>${esc(r.name)}</b></td><td class="${r.pass?'ok':'no'}">${pct(r.raroc)}</td><td>${num(r.npv,2)}</td><td>${num(r.eva,2)}</td><td>${fa(r.custScore)}</td><td class="${r.pass?'ok':'no'}">${r.pass?'تاب‌آور ✓':'شکننده'}</td></tr>`).join('')}
      </tbody></table>`;
    } else if(aiSubTab === 'audit'){
      const aud = AI.auditCircularCompliance(params);
      const be = aud.breakEven;
      bodyHtml = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <div class="ca-kpi ${aud.score>=80?'ok':aud.score>=58?'warn':'bad'}" style="flex:1"><small>امتیاز انطباق و ریسک مقرراتی (۹ کنترل)</small><b>${fa(aud.score)} / ۱۰۰ — ${esc(aud.overall)}</b></div>
        ${aud.hasAutoFix ? `<button type="button" class="ca-btn ca-ai-btn" id="caAutoFix">اصلاح خودکار انطباق (Auto-Fix) ✨</button>` : ''}
      </div>
      <div class="ca-audit">${aud.checks.map(c => `<div class="ca-chk ${c.status==='pass'?'':c.status}"><div><b>${c.status==='pass'?'✓':c.status==='warn'?'!':'✗'} ${esc(c.title)}</b><div style="font-size:10.3px;color:#475569">${esc(c.detail)}</div></div>${c.fixPatch?`<button type="button" class="ca-btn" data-fix="${c.id}" style="border:1px solid #cbd5e1;font-size:10px;padding:3px 8px">اصلاح</button>`:''}</div>`).join('')}</div>
      <div style="font-weight:800;font-size:11.5px;margin:10px 0 4px">نقاط سر‌به‌سر ریاضی (Break-Even برای رسیدن به RAROC = ${pct(be.hurdle)}):</div>
      <div class="ca-kpis">
        <div class="ca-kpi"><small>حداقل نرخ وام</small><b>${be.minLoanRate!=null?pct(be.minLoanRate):'—'}</b></div>
        <div class="ca-kpi"><small>حداقل کارمزد اول</small><b>${be.minFeeUpfront!=null?pct(be.minFeeUpfront):'—'}</b></div>
        <div class="ca-kpi"><small>حداقل ماندگاری</small><b>${be.minRetention!=null?pct(be.minRetention):'—'}</b></div>
        <div class="ca-kpi"><small>حداکثر ضریب مجاز</small><b>${be.maxMultiplier!=null?fa(be.maxMultiplier)+'×':'—'}</b></div>
        <div class="ca-kpi"><small>حداکثر PD قابل‌تحمل</small><b>${be.maxPD!=null?pct(be.maxPD):'—'}</b></div>
        <div class="ca-kpi"><small>حداقل دوره انتظار</small><b>${be.minHoldMonths!=null?fa(be.minHoldMonths)+'م':'—'}</b></div>
      </div>`;
      m._aud = aud;
    } else {
      const cop = aiCopilotOut || AI.askCircularCopilot(aiCopilotQ, params);
      const qas = AI.buildCommitteeQA(params);
      const memo = AI.buildExecutiveMemo(params);
      bodyHtml = `<div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <input id="caCopIn" class="ca-in" style="flex:1;min-width:220px" value="${esc(aiCopilotQ)}" placeholder="سؤال خود را از کوپایلوت بخشنامه‌ساز بپرسید...">
        <button type="button" class="ca-btn ca-ai-btn" id="caCopAsk">پاسخ هوشمند</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px">${['چرا RAROC کم است؟','تأثیر تورم و فیشر چیست؟','بسته بی‌سپرده ممکن است؟','وضعیت بند ۲۴ چیست؟','نقاط سر‌به‌سر کدامند؟'].map(q=>`<button type="button" class="ca-chip" data-cq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="ca-kpi ok" style="margin-bottom:10px"><b>${esc(cop.answer)}</b><ul style="margin:5px 0 0;padding-right:18px;font-size:10.9px;line-height:1.75">${cop.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>${cop.kbRef?`<div style="margin-top:6px;font-size:10px;color:#065f46;border-top:1px dashed #6ee7b7;padding-top:4px"><b>مرجع BankingKB:</b> ${esc(cop.kbRef)}</div>`:''}</div>
      <div style="font-weight:800;font-size:11.5px;margin-bottom:5px">۶ پرسش و پاسخ آماده جلسه کمیته اعتبارات و هیئت‌مدیره:</div>
      ${qas.map(x => `<div class="ca-qa"><b>س: ${esc(x.q)}</b><span>ج: ${esc(x.a)}</span></div>`).join('')}
      <div style="display:flex;justify-content:space-between;align-items:center;margin:9px 0 4px">
        <b style="font-size:11.5px">خلاصه مدیریتی (Executive Memo):</b>
        <button type="button" class="ca-btn grn" id="caCopyMemo" style="padding:4px 9px;font-size:10.3px">کپی ممو</button>
      </div>
      <pre class="ca-pre" style="max-height:220px;font-size:10.6px">${esc(memo)}</pre>`;
      m._memo = memo;
    }

    m.innerHTML = `<div class="ca-ai-sub">${subTabs.map(([k,lbl])=>`<button type="button" class="ca-ais${aiSubTab===k?' on':''}" data-ais="${k}">${lbl}</button>`).join('')}</div>${bodyHtml}`;
    m.querySelectorAll('.ca-ais').forEach(b => { b.onclick = () => { aiSubTab = b.dataset.ais; renderMain(); }; });

    if(aiSubTab === 'nlp'){
      const qEl = m.querySelector('#caAiQ');
      if(qEl) qEl.oninput = () => { aiQuery = qEl.value; };
      const pBtn = m.querySelector('#caAiParse'); if(pBtn) pBtn.onclick = () => { if(qEl) aiQuery = qEl.value; renderMain(); };
      const aBtn = m.querySelector('#caAiApply'); if(aBtn) aBtn.onclick = () => {
        const res = AI.parseNaturalCircular(qEl ? qEl.value : aiQuery, params);
        Object.assign(params, res.patch); renderInputs(); renderMain(); notify(`اعمال شد (${fa(Object.keys(res.patch).length)} پارامتر) ⚡`);
      };
      const aeBtn = m.querySelector('#caAiApplyEvo'); if(aeBtn) aeBtn.onclick = () => {
        const res = AI.parseNaturalCircular(qEl ? qEl.value : aiQuery, params);
        Object.assign(params, res.patch);
        aiEvoCache = AI.evolveOptimalSchemes(params, { popSize: 36, generations: 18, seed: 1405 });
        aiEvoCache._sig = JSON.stringify([params.hurdlePct, params.ftpRatePct, params.inflationPct, params.pdPct]);
        Object.assign(params, aiEvoCache.champion.params);
        aiSubTab = 'evolve'; renderInputs(); renderMain(); notify('فرمان اعمال و بهینه‌سازی ژنتیک انجام شد 🚀');
      };
      const samples = [
        'طرح بدون سپرده ۵۰ میلیاردی ۳۶ ماهه پلکانی تورم ۴۰ درصد کارمزد ۳ درصد',
        'میانگین حساب ۴ برابر با رسوب ۶ ماهه بازپرداخت ۲۴ ماه ماندگاری ۳۰ درصد و تنفس ۳ ماهه',
        'بسته تأمین مالی زنجیره تأمین ۱۲ ماهه نرخ ۲۳ درصد با هدف RAROC ۳۰ درصد',
        'طرح مضاربه یکجا سررسید ۱۲ ماهه کارمزد ۴ درصد با رعایت بند ۲۴'
      ];
      m.querySelectorAll('.ca-chip').forEach(ch => { ch.onclick = () => { aiQuery = samples[+ch.dataset.sc] || aiQuery; renderMain(); }; });
    } else if(aiSubTab === 'evolve'){
      const gs = m.querySelector('#caGoalSel'); if(gs) gs.onchange = () => { aiGoal = gs.value; renderMain(); };
      const ag = m.querySelector('#caApplyGoal'); if(ag) ag.onclick = () => {
        const r = AI.solveGoalCircular(params, aiGoal);
        params = clone(r.best.params); renderInputs(); renderMain(); notify(`طرح بهینه اعمال شد: ${r.best.label}`);
      };
      const re = m.querySelector('#caRunEvo'); if(re) re.onclick = () => {
        aiEvoCache = AI.evolveOptimalSchemes(params, { popSize: 40, generations: 22, seed: Math.floor(Date.now() % 100000) });
        aiEvoCache._sig = JSON.stringify([params.hurdlePct, params.ftpRatePct, params.inflationPct, params.pdPct]);
        renderMain(); notify('نسل‌های جدید تکامل ژنتیک محاسبه شد');
      };
      m.querySelectorAll('[data-evo]').forEach(b => { b.onclick = () => {
        const item = aiEvoCache && aiEvoCache.hallOfFame[+b.dataset.evo];
        if(item){ params = clone(item.params); renderInputs(); renderMain(); notify(`بسته رتبه ${fa(item.rank)} اعمال شد ✓`); }
      }; });
    } else if(aiSubTab === 'montecarlo'){
      const ms = m.querySelector('#caMcSel'); if(ms) ms.onchange = () => { aiMcTrials = +ms.value; aiMcCache = null; renderMain(); };
      const mr = m.querySelector('#caMcRun'); if(mr) mr.onclick = () => { aiMcCache = null; renderMain(); notify('شبیه‌سازی مونت‌کارلو به‌روز شد'); };
    } else if(aiSubTab === 'compare'){
      m.querySelectorAll('[data-cmp]').forEach(b => { b.onclick = () => {
        const it = m._cmpItems && m._cmpItems[+b.dataset.cmp];
        if(it){ params = clone(it.params); renderInputs(); renderMain(); notify(`راهبرد «${it.name}» اعمال شد ✓`); }
      }; });
    } else if(aiSubTab === 'audit'){
      const af = m.querySelector('#caAutoFix'); if(af) af.onclick = () => {
        if(m._aud && m._aud.hasAutoFix){ Object.assign(params, m._aud.mergedFix); renderInputs(); renderMain(); notify('اصلاح خودکار انطباق اعمال شد ✓'); }
      };
      m.querySelectorAll('[data-fix]').forEach(b => { b.onclick = () => {
        const ck = m._aud && m._aud.checks.find(x => x.id === b.dataset.fix);
        if(ck && ck.fixPatch){ Object.assign(params, ck.fixPatch); renderInputs(); renderMain(); notify('اصلاح موردی اعمال شد ✓'); }
      }; });
    } else if(aiSubTab === 'copilot'){
      const ci = m.querySelector('#caCopIn'); if(ci) ci.oninput = () => { aiCopilotQ = ci.value; };
      const ca = m.querySelector('#caCopAsk'); if(ca) ca.onclick = () => { aiCopilotQ = ci ? ci.value : aiCopilotQ; aiCopilotOut = AI.askCircularCopilot(aiCopilotQ, params); renderMain(); };
      m.querySelectorAll('[data-cq]').forEach(b => { b.onclick = () => { aiCopilotQ = b.dataset.cq; aiCopilotOut = AI.askCircularCopilot(aiCopilotQ, params); renderMain(); }; });
      const cm = m.querySelector('#caCopyMemo'); if(cm) cm.onclick = () => { if(navigator.clipboard) navigator.clipboard.writeText(m._memo || '').then(() => notify('مموی اجرایی کپی شد ✓')); };
    }
  }

  function renderCoFTab(m){
    const CF = getCoF();
    if(!CF){ m.innerHTML = `<div class="ca-kpi bad"><b>ماژول بهای تمام‌شده پول و اقتصاد مهندسی (lib/circular_cof_econ.js) بارگذاری نشده است.</b></div>`; return; }
    if(!cofMix) cofMix = clone(CF.DEFAULT_LIABILITY_MIX);
    const subTabs = [
      ['waterfall', 'بهای کل پول و آبشار CoF'],
      ['ftp', 'منحنی بازده و FTP'],
      ['nmd', 'سپرده‌های CASA / NMD'],
      ['rbp', 'RBP، CAPM و LCR/NSFR'],
      ['econ', 'آلترناتیوها و تقاطع فیشر'],
      ['depr', 'استهلاک و تورم دوگانه'],
      ['tree', 'درخت تصمیم و ماتریس ۷×۷']
    ];
    let bodyHtml = '';

    if(cofSubTab === 'waterfall'){
      const cof = CF.calcBankCostOfFunds(cofMix, { taxPct: params.taxPct });
      bodyHtml = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <span style="font-size:11.2px;font-weight:800">محاسبه بهای تمام‌شده واقعی پول بانک (RRR Gross-Up + عملیات + ضمانت سپرده + صرف نقدینگی + Tier 1):</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="ca-btn grn" id="cfApplyFtp">اعمال FTP حاشیه‌ای (${pct(cof.marginalAllInFTP)}) در بخشنامه ⚡</button>
          <button type="button" class="ca-btn" id="cfResetMix" style="border:1px solid #cbd5e1">بازنشانی ترکیب</button>
        </div>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi"><small>میانگین نرخ اسمی سپرده‌ها</small><b>${pct(cof.avgNominalRate)}</b></div>
        <div class="ca-kpi warn"><small>بار ذخیره قانونی/فلو (RRR Drag)</small><b>${pct(cof.rrrDragTotalPct)}</b></div>
        <div class="ca-kpi"><small>بهای موزون بدهی (Debt CoF)</small><b>${pct(cof.avgDebtCoF)}</b></div>
        <div class="ca-kpi bad"><small>بهای کل پول (Blended / Pre-Tax WACC)</small><b>${pct(cof.blendedCoF)}</b></div>
        <div class="ca-kpi ok"><small>WACC پس از مالیات (Tax Shield)</small><b>${pct(cof.afterTaxWacc)}</b></div>
        <div class="ca-kpi"><small>FTP حاشیه‌ای مبنای قیمت‌گذاری</small><b>${pct(cof.marginalAllInFTP)}</b></div>
      </div>
      <div class="ca-g2">${CF.buildCoFWaterfallSVG(cof)}${CF.buildCoFMixDonutSVG(cof)}</div>
      <div style="font-weight:800;font-size:11.2px;margin:9px 0 4px">ویرایش زنده ترکیب منابع و مصارف (درصد سهم و نرخ سود اسمی):</div>
      <table class="ca-tbl"><thead><tr><th>سبد منبع / سرمایه</th><th>سهم (٪)</th><th>نرخ اسمی (٪)</th><th>RRR (٪)</th><th>قابل‌مصرف</th><th>عملیات/ضمانت</th><th>بهای مؤثر واقعی</th></tr></thead><tbody>
      ${cof.rows.map((r, i) => `<tr><td style="text-align:right"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${r.color};margin-left:4px"></span><b>${esc(r.name)}</b></td><td><input class="ca-in" style="width:60px;text-align:center" type="number" step="1" data-cws="${i}" value="${cofMix[i].sharePct}"></td><td><input class="ca-in" style="width:60px;text-align:center" type="number" step="0.5" data-cwr="${i}" value="${cofMix[i].ratePct}"></td><td>${fa(r.rrrPct)}٪</td><td>${fa(r.usablePct)}٪</td><td>${pct(r.opExPct+r.insPct)}</td><td class="${r.allInEffPct>24?'no':'ok'}"><b>${pct(r.allInEffPct)}</b></td></tr>`).join('')}
      </tbody></table>`;
      m._cof = cof;
    } else if(cofSubTab === 'ftp'){
      const ftp = CF.calcMatchedMaturityFTP(Object.assign({}, nsIn, { termMonths: params.repayMonths }));
      bodyHtml = `<div class="ca-kpis">
        <div class="ca-fg"><label>سطح بلندمدت β0 (٪)</label><input id="nsB0" class="ca-in" type="number" step="0.5" value="${nsIn.beta0}"></div>
        <div class="ca-fg"><label>شیب β1 (٪)</label><input id="nsB1" class="ca-in" type="number" step="0.5" value="${nsIn.beta1}"></div>
        <div class="ca-fg"><label>انحنا β2 (٪)</label><input id="nsB2" class="ca-in" type="number" step="0.5" value="${nsIn.beta2}"></div>
        <div class="ca-fg"><label>پارامتر τ (سال)</label><input id="nsTau" class="ca-in" type="number" step="0.1" min="0.2" value="${nsIn.tau}"></div>
        <div class="ca-fg"><label>بافر LCR (bps)</label><input id="nsLcr" class="ca-in" type="number" step="10" value="${nsIn.lcrBufferBps}"></div>
        <div class="ca-fg"><label>تعدیل NSFR (bps)</label><input id="nsNsfr" class="ca-in" type="number" step="10" value="${nsIn.nsfrAdjBps}"></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <div class="ca-kpi ok" style="flex:1"><small>FTP هم‌سررسید ۵جزئی برای مدت ${fa(params.repayMonths)} ماه (${esc(ftp.curveShape)})</small><b>Spot ${pct(ftp.selected.spotPct)} + LTP ${pct(ftp.selected.ltpPct)} + LCR ${pct(ftp.selected.lcrPct)} + NSFR ${pct(ftp.selected.nsfrPct)} + Option ${pct(ftp.selected.optPct)} = All-In FTP ${pct(ftp.selected.allInFTP)}</b></div>
        <button type="button" class="ca-btn grn" id="cfApplyNsFtp">اعمال در بخشنامه ⚡</button>
      </div>
      ${CF.buildYieldCurveSVG(ftp)}
      <table class="ca-tbl" style="margin-top:8px"><thead><tr><th>سررسید</th><th>Spot</th><th>Forward</th><th>LTP</th><th>LCR+NSFR</th><th>اختیار پیش‌پرداخت</th><th>All-In FTP</th><th>قیمت وام هدف</th></tr></thead><tbody>
      ${ftp.curve.map(c => `<tr><th>${fa(c.months)}م</th><td>${pct(c.spotPct)}</td><td>${pct(c.fwdPct)}</td><td>${pct(c.ltpPct)}</td><td>${pct(c.lcrPct+c.nsfrPct)}</td><td>${pct(c.optPct)}</td><td class="ok"><b>${pct(c.ftpPct)}</b></td><td><b>${pct(c.loanPricePct)}</b></td></tr>`).join('')}
      </tbody></table>`;
      m._ftp = ftp;
    } else if(cofSubTab === 'nmd'){
      const nmd = CF.calcNMDCoreModel(Object.assign({}, nmdIn, { depositRatePct: params.depositRatePct, marketRatePct: params.ftpRatePct, rrrPct: params.rrrPct }));
      bodyHtml = `<div class="ca-kpis">
        <div class="ca-fg"><label>کل سپرده CASA (م.ر)</label><input id="nmTot" class="ca-in" type="number" step="100" value="${nmdIn.totalNMD}"></div>
        <div class="ca-fg"><label>بخش مشتری (Basel SRP31)</label><select id="nmSeg" class="ca-sel">
          <option value="retail_trans"${nmdIn.segment==='retail_trans'?' selected':''}>خرد تراکنشی (سقف ۵ سال)</option>
          <option value="retail_non"${nmdIn.segment==='retail_non'?' selected':''}>خرد غیرتراکنشی (۴.۵ سال)</option>
          <option value="wholesale"${nmdIn.segment==='wholesale'?' selected':''}>کلان / حقوقی (۴ سال)</option>
        </select></div>
        <div class="ca-fg"><label>درصد هسته پایدار Core</label><input id="nmCore" class="ca-in" type="number" min="0" max="100" value="${nmdIn.coreSharePct}"></div>
        <div class="ca-fg"><label>بتای انتقال نرخ β</label><input id="nmBeta" class="ca-in" type="number" step="0.05" min="0" max="1" value="${nmdIn.passThroughBeta}"></div>
        <div class="ca-fg"><label>نرخ ریزش سالانه Decay</label><input id="nmDec" class="ca-in" type="number" step="2" min="2" max="70" value="${nmdIn.annualDecayPct}"></div>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi ok"><small>هسته پایدار Core (سقف ${fa(nmd.coreCapPct)}٪)</small><b>${bn(nmd.coreAmt)} (${fa(nmd.coreEffPct)}٪)</b></div>
        <div class="ca-kpi"><small>WAL رفتاری کل / هسته</small><b>${fa(nmd.totalWALYears)} / ${fa(nmd.walCoreYears)} سال</b></div>
        <div class="ca-kpi ok"><small>ارزش اقتصادی افزوده EDV</small><b>${bn(nmd.economicValueAdded)} (${pct(nmd.depositValueRatioPct)})</b></div>
        <div class="ca-kpi"><small>حاشیه فرانشیز سالانه</small><b>${bn(nmd.annualFranchiseMargin)}</b></div>
        <div class="ca-kpi warn"><small>نرخ پرداختی پس از شوک ۲۰۰bps</small><b>${pct(nmd.ratePaidAfter200bpsShockPct)}</b></div>
      </div>
      <table class="ca-tbl"><thead><tr><th>ترانش پرتفوی تکرار</th><th>سهم از هسته</th><th>مبلغ (م.ر)</th><th>بازده منحنی</th><th>PV ارزش افزوده</th></tr></thead><tbody>
      ${nmd.replication.map(tr => `<tr><th>${fa(tr.months)} ماهه</th><td>${fa(tr.shareOfCorePct)}٪</td><td>${num(tr.amount,1)}</td><td>${pct(tr.yieldPct)}</td><td class="${tr.pvSpread>=0?'ok':'no'}">${num(tr.pvSpread,2)}</td></tr>`).join('')}
      </tbody></table>`;
    } else if(cofSubTab === 'rbp'){
      const capm = CF.calcBankCAPM_WACC({ rfPct: rbpIn.rfPct, erpPct: rbpIn.erpPct, debtToEquity: rbpIn.debtToEquity, taxPct: params.taxPct });
      const rbp = CF.calcRiskBasedLoanPricing({ ftpPct: params.ftpRatePct, rating: rbpIn.rating, collateral: rbpIn.collateral, collateralCoverPct: rbpIn.collateralCoverPct, opExPct: params.opCostPct, ecRatioPct: params.ecRatioPct, coEPct: capm.coEPct, rfPct: rbpIn.rfPct, taxPct: params.taxPct, tenorMonths: params.repayMonths });
      const liq = CF.calcLiquidityPricing(params, { marketRatePct: params.ftpRatePct });
      bodyHtml = `<div class="ca-kpis">
        <div class="ca-fg"><label>رتبه اعتباری مشتری</label><select id="rbRat" class="ca-sel">${Object.keys(CF.RATING_PD).map(r=>`<option value="${r}"${rbpIn.rating===r?' selected':''}>${r} (PD=${CF.RATING_PD[r]}٪)</option>`).join('')}</select></div>
        <div class="ca-fg"><label>نوع وثیقه</label><select id="rbCol" class="ca-sel">
          <option value="none"${rbpIn.collateral==='none'?' selected':''}>بدون وثیقه (۰٪)</option>
          <option value="cash"${rbpIn.collateral==='cash'?' selected':''}>سپرده نقدی (۹۵٪)</option>
          <option value="bg"${rbpIn.collateral==='bg'?' selected':''}>ضمانتنامه بانکی (۹۰٪)</option>
          <option value="gold"${rbpIn.collateral==='gold'?' selected':''}>طلا (۸۰٪)</option>
          <option value="estate"${rbpIn.collateral==='estate'?' selected':''}>ملک مسکونی (۶۵٪)</option>
          <option value="check_corp"${rbpIn.collateral==='check_corp'?' selected':''}>چک شرکتی (۴۰٪)</option>
        </select></div>
        <div class="ca-fg"><label>پوشش وثیقه (٪)</label><input id="rbCov" class="ca-in" type="number" step="10" value="${rbpIn.collateralCoverPct}"></div>
        <div class="ca-fg"><label>نرخ بی‌ریسک Rf (٪)</label><input id="rbRf" class="ca-in" type="number" step="0.5" value="${rbpIn.rfPct}"></div>
        <div class="ca-fg"><label>صرف ریسک سهام ERP (٪)</label><input id="rbErp" class="ca-in" type="number" step="0.5" value="${rbpIn.erpPct}"></div>
        <div class="ca-fg"><label>نسبت بدهی به حقوق D/E</label><input id="rbDe" class="ca-in" type="number" step="1" min="1" value="${rbpIn.debtToEquity}"></div>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi"><small>CoE (CAPM) / بتای اهرمی</small><b>${pct(capm.coEPct)} (β=${fa(capm.betaLevered)})</b></div>
        <div class="ca-kpi"><small>WACC پس از مالیات / NIM حداقل</small><b>${pct(capm.afterTaxWACCPct)} / ${pct(capm.minRequiredNIMPct)}</b></div>
        <div class="ca-kpi bad"><small>نرخ سر‌به‌سر RBP / نرخ هدف</small><b>${pct(rbp.breakEvenRatePct)} / ${pct(rbp.targetRatePct)}</b></div>
        <div class="ca-kpi warn"><small>شکاف با سقف ۲۳٪ (کارمزد معادل)</small><b>${pct(rbp.gapVsCapPct)} → ${pct(rbp.requiredUpfrontFeePct)}</b></div>
        <div class="ca-kpi ${liq.nsfrRatioPct>=100?'ok':'warn'}"><small>نسبت NSFR طرح / هزینه نقدینگی</small><b>${fa(liq.nsfrRatioPct)}٪ / ${fa(liq.totalLiquidityBps)} bps</b></div>
        <div class="ca-kpi"><small>طبقه‌بندی IFRS 9 / LGD مؤثر</small><b>${esc(rbp.stageHint)} / ${fa(rbp.lgdEffPct)}٪</b></div>
      </div>
      <table class="ca-tbl"><thead><tr><th>جزء قیمت‌گذاری اعتباری مبتنی بر ریسک (Risk-Based Pricing Stack)</th><th>نرخ / بار (٪)</th></tr></thead><tbody>
      ${rbp.components.map(c => `<tr><td style="text-align:right"><b>${esc(c.label)}</b></td><td>${pct(c.val)}</td></tr>`).join('')}
      <tr><th style="text-align:right">مجموع نرخ هدف مشتری</th><th>${pct(rbp.targetRatePct)}</th></tr>
      </tbody></table>`;
    } else if(cofSubTab === 'econ'){
      const alts = CF.compareEconAlternatives(params, params.hurdlePct);
      bodyHtml = `${CF.buildPWProfileSVG(alts)}
      <div class="ca-kpis" style="margin-top:8px">
        <div class="ca-kpi ok"><small>برنده معیار ارزش حال (PW)</small><b>آلترناتیو ${alts.winnerPW}</b></div>
        <div class="ca-kpi ok"><small>برنده معیار ارزش سالانه (AW/LCM)</small><b>آلترناتیو ${alts.winnerAW}</b></div>
        <div class="ca-kpi"><small>نقاط تقاطع فیشر (Fisher Crossover i*)</small><b>${alts.crossovers.length ? alts.crossovers.map(x=>`${x.pair}: ${pct(x.ratePct,1)}`).join(' | ') : 'بدون تقاطع'}</b></div>
      </div>
      <table class="ca-tbl"><thead><tr><th>آلترناتیو</th><th>افق</th><th>PW (م.ر)</th><th>FW (م.ر)</th><th>AW ماهانه</th><th>نسبت B/C</th><th>IRR / MIRR</th><th>RAROC</th><th>جذابیت</th></tr></thead><tbody>
      ${alts.items.map(it => `<tr><td style="text-align:right"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${it.color};margin-left:4px"></span><b>${esc(it.label)}</b></td><td>${fa(it.horizonMonths)}م</td><td class="${it.pw>=0?'ok':'no'}">${num(it.pw,2)}</td><td>${num(it.fw,2)}</td><td>${num(it.aw,3)}</td><td>${num(it.bc,2)}</td><td>${it.irr!=null?pct(it.irr,1):'—'} / ${it.mirr!=null?pct(it.mirr,1):'—'}</td><td>${pct(it.raroc,1)}</td><td>${fa(it.custScore)}</td></tr>`).join('')}
      </tbody></table>`;
    } else if(cofSubTab === 'depr'){
      const dep = CF.calcDepreciationAndMACRS({ cost: deprIn.cost, salvage: deprIn.salvage, lifeYears: deprIn.lifeYears, taxPct: params.taxPct, discountPct: params.hurdlePct });
      const rn = CF.calcRealVsNominalBridge(params, { generalInflPct: params.inflationPct, sectorInflPct: deprIn.sectorInflPct, years: 5 });
      bodyHtml = `<div class="ca-kpis">
        <div class="ca-fg"><label>بهای دارایی / لیزینگ (م.ر)</label><input id="dpC" class="ca-in" type="number" step="10" value="${deprIn.cost}"></div>
        <div class="ca-fg"><label>ارزش اسقاط (م.ر)</label><input id="dpS" class="ca-in" type="number" step="5" value="${deprIn.salvage}"></div>
        <div class="ca-fg"><label>عمر مفید (سال)</label><input id="dpN" class="ca-in" type="number" min="2" max="15" value="${deprIn.lifeYears}"></div>
        <div class="ca-fg"><label>تورم بخش خاص (٪)</label><input id="dpSec" class="ca-in" type="number" step="1" value="${deprIn.sectorInflPct}"></div>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi ok"><small>بهترین روش سپر مالیاتی</small><b>${esc(dep.bestMethod)}</b></div>
        <div class="ca-kpi"><small>APR با کارمزد / EIR مؤثر</small><b>${pct(rn.aprWithFeesPct)} / ${pct(rn.eirAnnualPct)}</b></div>
        <div class="ca-kpi"><small>نرخ واقعی (تورم عمومی ${pct(params.inflationPct,0)})</small><b>${pct(rn.realGeneralPct)}</b></div>
        <div class="ca-kpi warn"><small>نرخ واقعی (تورم بخش ${pct(deprIn.sectorInflPct,0)})</small><b>${pct(rn.realSectorPct)}</b></div>
      </div>
      <table class="ca-tbl"><thead><tr><th>روش استهلاک (مناسب اجاره به شرط تملیک)</th><th>کل استهلاک</th><th>PV سپر مالیاتی</th><th>برنامه سالانه</th></tr></thead><tbody>
      ${dep.summary.map(s => `<tr><th>${esc(s.method)}</th><td>${num(s.totalDepr,1)}</td><td class="${s.method===dep.bestMethod?'ok':''}"><b>${num(s.pvTaxShield,2)}</b></td><td style="font-size:9.8px">${s.schedule.map(v=>num(v,1)).join(' | ')}</td></tr>`).join('')}
      </tbody></table>
      <table class="ca-tbl" style="margin-top:9px"><thead><tr><th>سال</th><th>ارزش اسمی (مبنای ۱۰۰)</th><th>دلار/ریال ثابت (تورم عمومی)</th><th>دلار/ریال ثابت (تورم بخش خاص)</th></tr></thead><tbody>
      ${rn.rows.map(r => `<tr><th>سال ${fa(r.year)}</th><td>${num(r.nominal,1)}</td><td>${num(r.realGeneral,1)}</td><td>${num(r.realSector,1)}</td></tr>`).join('')}
      </tbody></table>`;
    } else {
      const dt = CF.calcDecisionTreeEMV(params);
      const tw = CF.calcTwoWayMatrix(params, matVars.r, matVars.c);
      const optsLbl = { ftpRatePct:'FTP (٪)', inflationPct:'تورم (٪)', pdPct:'PD (٪)', feeUpfrontPct:'کارمزد (٪)', retentionDuringLoanPct:'ماندگاری (٪)' };
      bodyHtml = `<div style="font-weight:800;font-size:11.3px;margin-bottom:5px">درخت تصمیم و تحلیل ارزش موردانتظار (EMV، EVPI و معادل قطعی نمایی CE):</div>
      <div class="ca-kpis">
        <div class="ca-kpi ok"><small>بهترین تصمیم EMV</small><b>${esc(dt.branches.find(b=>b.id===dt.bestEMV).name)}</b></div>
        <div class="ca-kpi"><small>بهترین تصمیم ریسک‌گریز (CE)</small><b>${esc(dt.branches.find(b=>b.id===dt.bestCE).name)}</b></div>
        <div class="ca-kpi warn"><small>ارزش اطلاعات کامل EVPI</small><b>${bn(dt.evpi)}</b></div>
      </div>
      <table class="ca-tbl"><thead><tr><th>گزینه تصمیم</th>${dt.states.map(st=>`<th>${esc(st.name)} (${fa(Math.round(st.p*100))}٪)</th>`).join('')}<th>EMV</th><th>CE (R=${fa(dt.riskTolR)})</th></tr></thead><tbody>
      ${dt.branches.map(b => `<tr><td style="text-align:right"><b>${esc(b.name)}</b></td>${b.payoffs.map(v=>`<td class="${v>=0?'ok':'no'}">${num(v,2)}</td>`).join('')}<td><b>${num(b.emv,2)}</b></td><td>${num(b.certaintyEq,2)}</td></tr>`).join('')}
      </tbody></table>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0 5px">
        <b style="font-size:11.3px">ماتریس حساسیت دو‌بعدی ۷×۷ (RAROC در برابر هدف ${pct(tw.hurdle,0)}):</b>
        <select id="twR" class="ca-sel" style="width:auto">${Object.entries(optsLbl).map(([k,v])=>`<option value="${k}"${matVars.r===k?' selected':''}>سطر: ${v}</option>`).join('')}</select>
        <select id="twC" class="ca-sel" style="width:auto">${Object.entries(optsLbl).map(([k,v])=>`<option value="${k}"${matVars.c===k?' selected':''}>ستون: ${v}</option>`).join('')}</select>
      </div>
      <table class="ca-tbl"><thead><tr><th>${esc(tw.rowLabel)} \\ ${esc(tw.colLabel)}</th>${tw.colVals.map(v=>`<th>${fa(v)}</th>`).join('')}</tr></thead><tbody>
      ${tw.rows.map(r => `<tr><th>${fa(r.val)}</th>${r.cells.map(c=>`<td class="${c.ok?'ok':'no'}" title="NPV=${c.npv}">${fa(Math.round(c.raroc))}٪</td>`).join('')}</tr>`).join('')}
      </tbody></table>`;
    }

    m.innerHTML = `<div class="ca-ai-sub">${subTabs.map(([k,lbl])=>`<button type="button" class="ca-ais${cofSubTab===k?' on':''}" data-cfs="${k}">${lbl}</button>`).join('')}</div>${bodyHtml}`;
    m.querySelectorAll('.ca-ais').forEach(b => { b.onclick = () => { cofSubTab = b.dataset.cfs; renderMain(); }; });

    if(cofSubTab === 'waterfall'){
      const ap = m.querySelector('#cfApplyFtp'); if(ap) ap.onclick = () => { params.ftpRatePct = round(m._cof.marginalAllInFTP, 2); params.depositRatePct = round(m._cof.avgDepositRateDebtPct, 2); renderInputs(); renderMain(); notify(`FTP حاشیه‌ای ${pct(params.ftpRatePct)} اعمال شد ⚡`); };
      const rs = m.querySelector('#cfResetMix'); if(rs) rs.onclick = () => { cofMix = clone(CF.DEFAULT_LIABILITY_MIX); renderMain(); };
      m.querySelectorAll('[data-cws]').forEach(el => { el.onchange = () => { cofMix[+el.dataset.cws].sharePct = Math.max(0, toNum(el.value, 0)); renderMain(); }; });
      m.querySelectorAll('[data-cwr]').forEach(el => { el.onchange = () => { cofMix[+el.dataset.cwr].ratePct = Math.max(0, toNum(el.value, 0)); renderMain(); }; });
    } else if(cofSubTab === 'ftp'){
      [['nsB0','beta0'],['nsB1','beta1'],['nsB2','beta2'],['nsTau','tau'],['nsLcr','lcrBufferBps'],['nsNsfr','nsfrAdjBps']].forEach(([id,k]) => { const el = m.querySelector('#'+id); if(el) el.onchange = () => { nsIn[k] = toNum(el.value, nsIn[k]); renderMain(); }; });
      const ap = m.querySelector('#cfApplyNsFtp'); if(ap) ap.onclick = () => { params.ftpRatePct = round(m._ftp.selected.allInFTP, 2); renderInputs(); renderMain(); notify(`FTP هم‌سررسید ${pct(params.ftpRatePct)} اعمال شد ⚡`); };
    } else if(cofSubTab === 'nmd'){
      [['nmTot','totalNMD'],['nmCore','coreSharePct'],['nmBeta','passThroughBeta'],['nmDec','annualDecayPct']].forEach(([id,k]) => { const el = m.querySelector('#'+id); if(el) el.onchange = () => { nmdIn[k] = toNum(el.value, nmdIn[k]); renderMain(); }; });
      const sg = m.querySelector('#nmSeg'); if(sg) sg.onchange = () => { nmdIn.segment = sg.value; renderMain(); };
    } else if(cofSubTab === 'rbp'){
      const rr = m.querySelector('#rbRat'); if(rr) rr.onchange = () => { rbpIn.rating = rr.value; renderMain(); };
      const rc = m.querySelector('#rbCol'); if(rc) rc.onchange = () => { rbpIn.collateral = rc.value; renderMain(); };
      [['rbCov','collateralCoverPct'],['rbRf','rfPct'],['rbErp','erpPct'],['rbDe','debtToEquity']].forEach(([id,k]) => { const el = m.querySelector('#'+id); if(el) el.onchange = () => { rbpIn[k] = toNum(el.value, rbpIn[k]); renderMain(); }; });
    } else if(cofSubTab === 'depr'){
      [['dpC','cost'],['dpS','salvage'],['dpN','lifeYears'],['dpSec','sectorInflPct']].forEach(([id,k]) => { const el = m.querySelector('#'+id); if(el) el.onchange = () => { deprIn[k] = toNum(el.value, deprIn[k]); renderMain(); }; });
    } else if(cofSubTab === 'tree'){
      const tr = m.querySelector('#twR'); if(tr) tr.onchange = () => { matVars.r = tr.value; renderMain(); };
      const tc = m.querySelector('#twC'); if(tc) tc.onchange = () => { matVars.c = tc.value; renderMain(); };
    }
  }

  function renderMain(){
    sec.querySelectorAll('.ca-tab').forEach(t => t.classList.toggle('on', t.dataset.cat === activeTab));
    const sim = simulateScheme(params);
    const wb = sec.querySelector('#caWinBadge');
    if(wb){ wb.textContent = sim.winWin ? 'Win-Win ✓' : 'نیاز به تنظیم'; wb.style.color = sim.winWin ? '#0E8C6B' : '#B45309'; }
    const m = sec.querySelector('#caMain');
    if(activeTab === 'cof'){ renderCoFTab(m); return; }
    if(activeTab === 'ai'){ renderAITab(m); return; }
    if(activeTab === 'timeline'){
      const b = sim.bank, c = sim.customer, z = sim.sizing;
      const sample = sim.schedule.slice(0, 12);
      m.innerHTML = `<div class="ca-kpis">
        <div class="ca-kpi ${b.npv>=0?'ok':'bad'}"><small>NPV بانک (اسمی)</small><b>${bn(b.npv)}</b></div>
        <div class="ca-kpi ${b.npvReal>=0?'ok':'warn'}"><small>NPV واقعی (پس از تورم)</small><b>${bn(b.npvReal)}</b></div>
        <div class="ca-kpi ${b.raroc>=params.hurdlePct?'ok':'bad'}"><small>RAROC بانک</small><b>${pct(b.raroc)}</b></div>
        <div class="ca-kpi"><small>IRR / MIRR بانک</small><b>${b.irr!=null?pct(b.irr):'—'} / ${b.mirr!=null?pct(b.mirr):'—'}</b></div>
        <div class="ca-kpi"><small>نرخ واقعی مشتری (فیشر)</small><b>${pct(c.effRealRate)}</b></div>
        <div class="ca-kpi ${c.score>=55?'ok':'warn'}"><small>جذابیت مشتری</small><b>${fa(c.score)} / ۱۰۰</b></div>
        <div class="ca-kpi"><small>ارزش افزوده EVA</small><b>${bn(b.eva)}</b></div>
        <div class="ca-kpi"><small>مبلغ تسهیلات / بازگشت DPBP</small><b>${bn(z.L)} / ${b.dpbp!=null?fa(b.dpbp)+'م':'—'}</b></div>
      </div>
      ${buildTimelineSVG(sim)}
      <div style="font-weight:800;font-size:11.5px;margin:10px 0 4px">نمونه برنامه جریان نقدی ۱۲ ماه اول (از مجموع ${fa(sim.schedule.length)} دوره):</div>
      <table class="ca-tbl"><thead><tr><th>ماه</th><th>فاز</th><th>رسوب</th><th>مانده وام</th><th>اصل</th><th>سود</th><th>قسط</th><th>خالص بانک</th></tr></thead><tbody>
      ${sample.map(r => `<tr><td>${fa(r.t)}</td><td>${r.phase==='hold'?'سپرده':r.phase==='grace'?'تنفس':'اقساط'}</td><td>${num(r.depHeld,1)}</td><td>${num(r.loanBal,1)}</td><td>${num(r.prin,2)}</td><td>${num(r.int,2)}</td><td>${num(r.pmt,2)}</td><td class="${r.bankNet>=0?'ok':'no'}">${num(r.bankNet,2)}</td></tr>`).join('')}
      </tbody></table>`;
    } else if(activeTab === 'graphs'){
      const pareto = computeParetoFrontier(params);
      m.innerHTML = buildCircularFlowSVG(sim) + `<div class="ca-g2" style="margin-top:10px">${buildParetoSVG(pareto)}<div>
        <div style="font-weight:800;font-size:12px;margin-bottom:6px">نقاط جبهه بهینه پارتو (Win-Win):</div>
        ${pareto.sweet ? `<div class="ca-kpi ok" style="margin-bottom:8px"><small>بهترین بسته طلایی پیشنهادی AI</small><b>${esc(pareto.sweet.label)} — جذابیت ${fa(pareto.sweet.custScore)} | RAROC ${pct(pareto.sweet.raroc)}</b></div>` : ''}
        <table class="ca-tbl"><thead><tr><th>بسته</th><th>معدل / ضریب</th><th>جذابیت</th><th>RAROC</th><th>NPV</th></tr></thead><tbody>
        ${pareto.front.map(p => `<tr><td><b>${esc(p.label)}</b></td><td>${fa(p.k)}م / ${fa(p.m)}×</td><td>${fa(p.custScore)}</td><td class="${p.raroc>=params.hurdlePct?'ok':'no'}">${pct(p.raroc)}</td><td>${num(p.npv,2)}</td></tr>`).join('')}
        </tbody></table></div></div>`;
    } else if(activeTab === 'matrix'){
      const tbl = buildCircularTable(params);
      m.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
        <span style="font-size:11.5px">ماتریس خودکار حداکثر ضریب مجاز تضمین‌کننده <b>RAROC ≥ ${pct(tbl.targetRAROC)}</b> (شامل ردیف بی‌معدل <b>k=۰</b>):</span>
        <button type="button" class="ca-btn grn" id="caCopyCsv">کپی CSV جدول</button>
      </div>
      <table class="ca-tbl"><thead><tr><th>دوره k \\ مدت n</th>${tbl.ns.map(n=>`<th>${fa(n)} ماه</th>`).join('')}</tr></thead><tbody>
      ${tbl.rows.map(r => `<tr><th>${r.k===0?'۰ (بی‌معدل)':fa(r.k)+' ماه'}</th>${r.cells.map(cl => `<td class="${cl.ok?'ok':'no'}" title="RAROC=${cl.raroc}% | NPV=${cl.npv}">${cl.k===0?'۰×':fa(cl.mult)+'×'}<br><small>R:${fa(Math.round(cl.raroc))}٪</small></td>`).join('')}</tr>`).join('')}
      </tbody></table>
      <p style="font-size:10.5px;color:#64748b;margin-top:8px">سلول سبز = دستیابی قطعی به نرخ هدف کمیته ALM. سلول قرمز = حتی با ضریب ۰.۵× به هدف نمی‌رسد (کارمزد یا ماندگاری را افزایش دهید).</p>`;
      const csvBtn = m.querySelector('#caCopyCsv');
      if(csvBtn) csvBtn.onclick = () => {
        const csv = ['k\\n,' + tbl.ns.join(',')].concat(tbl.rows.map(r => r.k + ',' + r.cells.map(c => c.mult).join(','))).join('\n');
        if(navigator.clipboard) navigator.clipboard.writeText(csv).then(() => notify('جدول CSV کپی شد ✓'));
      };
    } else if(activeTab === 'tvm'){
      const tf = tvmFactors(tvmIn.i, tvmIn.n, tvmIn.g);
      const ear = nominalToEAR(tvmIn.i, tvmIn.m);
      const earCont = nominalToEAR(tvmIn.i, 'cont');
      const realR = fisherRealRate(tvmIn.i, tvmIn.pi);
      m.innerHTML = `<div class="ca-kpis">
        <div class="ca-fg"><label>نرخ دوره i (٪)</label><input id="tvI" class="ca-in" type="number" step="0.5" value="${tvmIn.i}"></div>
        <div class="ca-fg"><label>تعداد دوره n</label><input id="tvN" class="ca-in" type="number" min="1" value="${tvmIn.n}"></div>
        <div class="ca-fg"><label>رشد هندسی g (٪)</label><input id="tvG" class="ca-in" type="number" step="0.5" value="${tvmIn.g}"></div>
        <div class="ca-fg"><label>مبلغ پایه (م.ر)</label><input id="tvA" class="ca-in" type="number" step="10" value="${tvmIn.amt}"></div>
        <div class="ca-fg"><label>دفعات ترکیب m/سال</label><input id="tvM" class="ca-in" type="number" min="1" value="${tvmIn.m}"></div>
        <div class="ca-fg"><label>تورم سالانه π (٪)</label><input id="tvP" class="ca-in" type="number" step="1" value="${tvmIn.pi}"></div>
      </div>
      <div class="ca-kpis">
        <div class="ca-kpi"><small>نرخ مؤثر سالانه EAR (m=${fa(tvmIn.m)})</small><b>${pct(ear)}</b></div>
        <div class="ca-kpi"><small>ترکیب پیوسته (e^r−1)</small><b>${pct(earCont)}</b></div>
        <div class="ca-kpi ${realR>=0?'ok':'bad'}"><small>نرخ واقعی فیشر (Real)</small><b>${pct(realR)}</b></div>
      </div>
      <table class="ca-tbl"><thead><tr><th>ضریب مهندسی</th><th>نماد</th><th>مقدار ضریب</th><th>مقدار معادل روی ${bn(tvmIn.amt)}</th></tr></thead><tbody>
        <tr><td>ارزش آتی یکجا</td><td>(F/P, i, n)</td><td>${num(tf.F_P,4)}</td><td><b>${bn(tvmIn.amt * tf.F_P)}</b></td></tr>
        <tr><td>ارزش حال یکجا</td><td>(P/F, i, n)</td><td>${num(tf.P_F,4)}</td><td><b>${bn(tvmIn.amt * tf.P_F)}</b></td></tr>
        <tr><td>ارزش آتی سری یکنواخت</td><td>(F/A, i, n)</td><td>${num(tf.F_A,4)}</td><td><b>${bn(tvmIn.amt * tf.F_A)}</b></td></tr>
        <tr><td>صندوق ذخیره (استهلاک)</td><td>(A/F, i, n)</td><td>${num(tf.A_F,4)}</td><td><b>${bn(tvmIn.amt * tf.A_F)}</b></td></tr>
        <tr><td>ارزش حال اقساط</td><td>(P/A, i, n)</td><td>${num(tf.P_A,4)}</td><td><b>${bn(tvmIn.amt * tf.P_A)}</b></td></tr>
        <tr><td>بازیافت سرمایه (قسط PMT)</td><td>(A/P, i, n)</td><td>${num(tf.A_P,4)}</td><td><b>${bn(tvmIn.amt * tf.A_P)}</b></td></tr>
        <tr><td>گرادیان حسابی (ارزش حال)</td><td>(P/G, i, n)</td><td>${num(tf.P_G,3)}</td><td><b>${bn(tvmIn.amt * tf.P_G)}</b></td></tr>
        <tr><td>گرادیان حسابی (یکنواخت)</td><td>(A/G, i, n)</td><td>${num(tf.A_G,3)}</td><td><b>${bn(tvmIn.amt * tf.A_G)}</b></td></tr>
        <tr><td>گرادیان هندسی (ارزش حال)</td><td>(P/A, g, i, n)</td><td>${num(tf.P_geom,3)}</td><td><b>${bn(tvmIn.amt * tf.P_geom)}</b></td></tr>
      </tbody></table>`;
      [['tvI','i'],['tvN','n'],['tvG','g'],['tvA','amt'],['tvM','m'],['tvP','pi']].forEach(([id,k]) => {
        const el = m.querySelector('#'+id); if(el) el.onchange = () => { tvmIn[k] = toNum(el.value, tvmIn[k]); renderMain(); };
      });
    } else if(activeTab === 'tornado'){
      const torn = runTornadoSensitivity(params);
      m.innerHTML = buildTornadoSVG(torn) + `<table class="ca-tbl" style="margin-top:10px"><thead><tr><th>متغیر کلیدی</th><th>RAROC حد پایین</th><th>RAROC حد بالا</th><th>دامنه نوسان</th></tr></thead><tbody>
        ${torn.items.map(it => `<tr><td style="text-align:right"><b>${esc(it.label)}</b></td><td>${pct(it.rarocLo)}</td><td>${pct(it.rarocHi)}</td><td><b>${pct(it.span)}</b></td></tr>`).join('')}
      </tbody></table>`;
    } else {
      const tbl = buildCircularTable(params);
      const draft = generateCircularDraft(sim, tbl);
      m.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button type="button" class="ca-btn grn" id="caCopyDraft">کپی متن بخشنامه</button>
        <button type="button" class="ca-btn gold" id="caDlTxt">دانلود بخشنامه (.txt)</button>
        <button type="button" class="ca-btn" id="caDlJson" style="border:1px solid #cbd5e1">دانلود تنظیمات (.json)</button>
      </div><pre class="ca-pre">${esc(draft)}</pre>`;
      const cp = m.querySelector('#caCopyDraft');
      if(cp) cp.onclick = () => { if(navigator.clipboard) navigator.clipboard.writeText(draft).then(() => notify('پیش‌نویس بخشنامه کپی شد ✓')); };
      const dt = m.querySelector('#caDlTxt');
      if(dt) dt.onclick = () => { const b = new Blob([draft], { type:'text/plain;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${params.code||'circular'}.txt`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250); };
      const dj = m.querySelector('#caDlJson');
      if(dj) dj.onclick = () => { const b = new Blob([JSON.stringify(params, null, 2)], { type:'application/json;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${params.code||'circular'}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250); };
    }
  }

  function printCircularPDF(){
    const sim = simulateScheme(params);
    const tbl = buildCircularTable(params);
    const pareto = computeParetoFrontier(params);
    const torn = runTornadoSensitivity(params);
    const AI = getAI();
    const CF = getCoF();
    const mc = AI ? AI.runMonteCarlo(params, { trials: 600, seed: 2026 }) : null;
    const stress = AI ? AI.runMacroStressSuite(params) : null;
    const cmp = AI ? AI.compareStrategies(params) : null;
    const cof = CF ? CF.calcBankCostOfFunds(cofMix || CF.DEFAULT_LIABILITY_MIX, { taxPct: params.taxPct }) : null;
    const ftp = CF ? CF.calcMatchedMaturityFTP(Object.assign({}, nsIn, { termMonths: params.repayMonths })) : null;
    const alts = CF ? CF.compareEconAlternatives(params, params.hurdlePct) : null;
    let pa = document.getElementById('caPrintArea');
    if(!pa){ pa = document.createElement('div'); pa.id = 'caPrintArea'; document.body.appendChild(pa); }
    pa.innerHTML = `<h2 style="color:#1B2232;border-bottom:2px solid #0E8C6B;padding-bottom:6px;margin:0 0 8px">${esc(params.title)} (${esc(params.code)})</h2>` +
      buildTimelineSVG(sim) + buildCircularFlowSVG(sim) +
      (CF ? `<div style="page-break-before:always">${CF.buildCoFWaterfallSVG(cof)}${CF.buildYieldCurveSVG(ftp)}${CF.buildPWProfileSVG(alts)}</div>` : '') +
      `<div style="page-break-before:always">${buildParetoSVG(pareto)}${buildTornadoSVG(torn)}</div>` +
      (AI ? `<div style="page-break-before:always">${AI.buildMonteCarloSVG(mc)}${AI.buildStressBarSVG(stress)}${AI.buildStrategyRadarSVG(cmp)}<pre style="white-space:pre-wrap;font-size:9.6px;line-height:1.65;border:1px solid #cbd5e1;padding:10px;border-radius:8px;margin-top:8px">${esc(AI.buildExecutiveMemo(params, { mc, stress }))}</pre></div>` : '') +
      `<div style="page-break-before:always"><pre style="white-space:pre-wrap;font-size:10px;line-height:1.7;border:1px solid #cbd5e1;padding:10px;border-radius:8px">${esc(generateCircularDraft(sim, tbl))}</pre></div>`;
    let orient = document.getElementById('caPageOrient');
    if(!orient){ orient = document.createElement('style'); orient.id = 'caPageOrient'; orient.textContent = '@page{size:A4 landscape;margin:8mm}'; document.head.appendChild(orient); }
    document.body.classList.add('ca-printing');
    const clean = () => { document.body.classList.remove('ca-printing'); const o = document.getElementById('caPageOrient'); if(o) o.remove(); window.removeEventListener('afterprint', clean); };
    window.addEventListener('afterprint', clean);
    setTimeout(() => { try { if(typeof window.print === 'function') window.print(); } catch(e){} setTimeout(clean, 15000); }, 80);
  }

  sec.querySelector('#caPreset').onchange = e => { if(PRESETS[e.target.value]){ params = clone(PRESETS[e.target.value]); aiEvoCache = null; aiMcCache = null; renderInputs(); renderMain(); } };
  const cofQBtn = sec.querySelector('#caCofQuickBtn');
  if(cofQBtn) cofQBtn.onclick = () => { activeTab = 'cof'; renderMain(); };
  const aiQBtn = sec.querySelector('#caAiQuickBtn');
  if(aiQBtn) aiQBtn.onclick = () => { activeTab = 'ai'; renderMain(); };
  sec.querySelector('#caSweetBtn').onclick = () => {
    const p = computeParetoFrontier(params);
    if(p.sweet){ params.multiplier = p.sweet.m; params.holdMonths = p.sweet.k; if(p.sweet.m === 0) params.baseDeposit = 0; renderInputs(); renderMain(); notify(`نقطه طلایی اعمال شد: ${p.sweet.label} ✨`); }
  };
  sec.querySelector('#caPrintBtn').onclick = () => printCircularPDF();
  sec.querySelector('#caBackSc').onclick = () => goView('scenario', true);
  sec.querySelectorAll('.ca-tab').forEach(b => { b.onclick = () => { activeTab = b.dataset.cat; renderMain(); }; });

  renderInputs();
  renderMain();

  root.CircularArchitectUI = {
    version: '3.0.0', renderInputs, renderMain, printCircularPDF,
    setTab: t => { activeTab = t; renderMain(); },
    setAiSubTab: t => { activeTab = 'ai'; aiSubTab = t; renderMain(); },
    setCofSubTab: t => { activeTab = 'cof'; cofSubTab = t; renderMain(); },
    setPreset: k => { if(PRESETS[k]){ params = clone(PRESETS[k]); aiEvoCache = null; aiMcCache = null; renderInputs(); renderMain(); } },
    setParams: patch => { if(patch && typeof patch === 'object'){ Object.assign(params, patch); aiEvoCache = null; aiMcCache = null; renderInputs(); renderMain(); } },
    getParams: () => params
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
