/* استودیو جامع مهندسی و مشاوره ضرایب میانگین بانک شهر (نسخه حرفه‌ای ۲.۰ — ۱۰۰٪ آفلاین)
   مبانی مستند موجود در نرم‌افزار:
   - جداول ضرایب ۱ تا ۷ (پیوست فصل سوم ضوابط اعتباری ۱۴۰۵، ص ۱۲–۱۴) — نرخ سود مبنا ۲۳٪
   - بند ۲۴ بخشنامه ۵۹۲۵۱ (سقف ضریب ۴ برای تسهیلات بالاتر از ۱۰ میلیارد ریال)
   - بخشنامه ۴۳۳۲۰۰ (۱۴۰۵/۰۷/۲۹): طرح منابعی-تسهیلاتی همدلی شهر (سپرده ویژه تایپ ۸۲۴)
   - بخشنامه ۸۸۲۳۴۳: بسته اعتباری کارکنان سازمان‌ها (ج-۱، ج-۲، د-۱، د-۲)
   - بخشنامه ۲۳۴۷۹۴: مروارید شهر ۳ (≥ ۱۰ میلیارد ریال ← تخفیف تا ۳۰٪ کارمزد LC/ضمانت‌نامه/گام)
   - فصل چهارم بند ۳.۴: خرید دین چند چکی (A1 + A2 + ... ≤ معدل)
   - فصل دوازدهم: اعتبار اسنادی (شرط ۵٪ میانگین یک‌ماهه سپرده جاری)
*/
(function(root){
  'use strict';

  // ---------- ابزارهای عددی و فارسی ----------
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
  const num = (x, d = 2) => {
    if(!Number.isFinite(+x)) return '—';
    return fa((+x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
  };
  const bn = (x, d = 2) => Number.isFinite(+x) ? num(x, d) + ' میلیارد ریال' : '—';
  const round = (x, d = 2) => { const f = Math.pow(10, d); return Math.round((Number.isFinite(x) ? x : 0) * f) / f; };
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  // ---------- دسترسی زنده به جداول و پارامترهای index.html (یا fallback داخلی برای Node) ----------
  const getAVT = () => {
    if(typeof AVT !== 'undefined' && AVT) return AVT;
    if(root.AVT) return root.AVT;
    return null;
  };
  const getHAM = () => {
    if(typeof HAMDELI !== 'undefined' && HAMDELI) return HAMDELI;
    if(root.HAMDELI) return root.HAMDELI;
    return {6:[2,35],12:[4,20],18:[4,13],24:[4,10],36:[4,7],48:[4,6],60:[4,5]};
  };
  const getSTAFF = () => {
    if(typeof STAFF !== 'undefined' && STAFF) return STAFF;
    if(root.STAFF) return root.STAFF;
    return null;
  };
  const getParam = (k, def) => {
    try {
      if(typeof pv === 'function'){ const v = pv(k); if(Number.isFinite(+v) && +v > 0) return +v; }
      if(typeof root.pv === 'function'){ const v = root.pv(k); if(Number.isFinite(+v) && +v > 0) return +v; }
    } catch(e){}
    return def;
  };
  const getNoAvgMax = () => {
    try { if(typeof rfNoAvgMax === 'function') return +rfNoAvgMax() || 4; } catch(e){}
    return 4;
  };
  const getScopeOff = id => {
    try { if(typeof scopeOff === 'function') return !!scopeOff(id); } catch(e){}
    return false;
  };

  const DEP_META = {
    cur: { label: 'قرض‌الحسنه جاری', short: 'جاری (۰٪)', defaultRate: 0 },
    st5: { label: 'کوتاه‌مدت (حداکثر ۵٪)', short: 'کوتاه‌مدت ۵٪', defaultRate: 5 },
    h824: { label: 'ویژه همدلی شهر (تایپ ۸۲۴)', short: 'همدلی ۸۲۴', defaultRate: 0 }
  };
  const FR_LABEL = { end:'سود در سررسید', 6:'سود ۶ماهه', 4:'سود ۴ماهه', 3:'سود ۳ماهه', 1:'سود ماهانه' };
  const T_META = {
    inst: { label:'اقساط ماهانه', curNo:1, st5No:2, src:'جدول ۱ / ۲ (فصل سوم ضوابط ۱۴۰۵)' },
    bul:  { label:'بازپرداخت یکجا', curNo:3, st5No:4, src:'جدول ۳ / ۴ (فصل سوم ضوابط ۱۴۰۵)' },
    dein: { label:'خرید دین', curNo:5, st5No:6, src:'جدول ۵ / ۶ (فصل چهارم بند ۳.۴)' },
    wc:   { label:'سرمایه در گردش (دوره‌ای)', curNo:7, st5No:7, src:'جدول ۷ (فصل سوم ضوابط ۱۴۰۵)' },
    ham:  { label:'همدلی شهر (قرض‌الحسنه)', curNo:824, st5No:824, src:'بخشنامه ۴۳۳۲۰۰ (۱۴۰۵/۰۷/۲۹)' }
  };

  // ---------- محاسبات مالی پایه (قسط، سقف با برش ۴×، معکوس معدل لازم، IRR دقیق) ----------
  function pmt(principal, annualRatePct, periods, periodsPerYear = 12){
    const L = Math.max(0, +principal || 0);
    const n = Math.max(1, Math.round(+periods || 1));
    if(L <= 0) return 0;
    const r = (+annualRatePct || 0) / 100 / periodsPerYear;
    if(r <= 1e-12) return L / n;
    const f = Math.pow(1 + r, n);
    return L * r * f / (f - 1);
  }

  function applyCapRule(avg, nominalCoef, thr, maxCoef){
    const T = thr != null ? +thr : getParam('avgCoefThr', 10);
    const M = maxCoef != null ? +maxCoef : getParam('avgCoefMax', 4);
    if(!(avg > 0) || !(nominalCoef > 0)) return { raw:0, cap:0, effCoef:0, capped:false, lost:0, thr:T, maxCoef:M };
    const raw = avg * nominalCoef;
    if(raw <= T) return { raw, cap:raw, effCoef:nominalCoef, capped:false, lost:0, thr:T, maxCoef:M };
    const cap = Math.max(Math.min(raw, T), avg * Math.min(nominalCoef, M));
    const capped = cap + 1e-9 < raw;
    return { raw, cap, effCoef:cap / avg, capped, lost:Math.max(0, raw - cap), thr:T, maxCoef:M };
  }

  function calcNeedAvg(amount, nominalCoef, thr, maxCoef){
    const T = thr != null ? +thr : getParam('avgCoefThr', 10);
    const M = maxCoef != null ? +maxCoef : getParam('avgCoefMax', 4);
    const amt = Math.max(0, +amount || 0);
    if(!(amt > 0) || !(nominalCoef > 0)) return 0;
    if(amt <= T) return amt / nominalCoef;
    return amt / Math.min(nominalCoef, M);
  }

  // محاسبه نرخ تمام‌شده مؤثر سالانه (All-In Effective Annual Rate) با حل دقیق IRR ماهانه
  // cashFlows: آرایه به ازای ماه t = 0 .. totalMonths (منفی = خروج نقد مشتری، مثبت = ورود نقد مشتری)
  function solveMonthlyIRR(cfs){
    const npv = r => {
      let s = 0, d = 1;
      for(let i = 0; i < cfs.length; i++){
        s += cfs[i] / d;
        d *= (1 + r);
      }
      return s;
    };
    let hasPos = false, hasNeg = false;
    for(const c of cfs){ if(c > 1e-9) hasPos = true; if(c < -1e-9) hasNeg = true; }
    if(!hasPos || !hasNeg) return 0;
    let lo = -0.05, hi = 0.50;
    let flo = npv(lo), fhi = npv(hi);
    // اگر در بازه پیش‌فرض ریشه نبود، گسترش بده
    if(flo * fhi > 0){
      hi = 2.0; fhi = npv(hi);
      if(flo * fhi > 0) return 0;
    }
    for(let it = 0; it < 70; it++){
      const mid = (lo + hi) / 2;
      const fm = npv(mid);
      if(Math.abs(fm) < 1e-9) return mid;
      if(flo * fm <= 0){ hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  }

  // ساخت جریان نقدی واقعی اقتصادی وام + هزینه فرصت خواب سپرده
  // نکته دقیق ریاضی مالی: قرار دادن -A و بازگشت +A با سود صفر، نرخ IRR را به‌اشتباه به سمت صفر پایین می‌کشد!
  // بنابراین برای محاسبه «نرخ تمام‌شده واقعی تأمین مالی (All-In EAR)»، هزینه فرصت خالص ماهانه خواب سپرده
  // A × max(0, oppRate − depRate) / 12 به‌عنوان جریان خروجی واقعی در ماه‌های ۱..k لحاظ می‌شود.
  function buildOptionCashFlows(opt){
    const L = +opt.loan || 0;
    const A = +opt.avgUsed || 0;
    const k = opt.buildUp ? Math.max(0, Math.round(+opt.k || 0)) : 0;
    const n = Math.max(1, Math.round(+opt.n || 12));
    const depRate = (+opt.depRate || 0) / 100;
    const oppRate = (+opt.oppRate || 0) / 100;
    const monthlyOppOut = Math.max(0, A * Math.max(0, oppRate - depRate) / 12);
    const cfs = Array(k + n + 1).fill(0);
    if(k > 0){
      for(let m = 1; m <= k; m++) cfs[m] -= monthlyOppOut;
    }
    const start = k;
    if(opt.kind === 'dein'){
      const net = L * (1 - (+opt.ratePct || 23) * n / 1200);
      cfs[start] += net;
      cfs[start + n] -= L;
    } else if(opt.kind === 'bul'){
      const f = opt.opt === 'end' ? n : Math.max(1, +opt.opt || n);
      cfs[start] += L;
      if(opt.opt === 'end'){
        cfs[start + n] -= L * (1 + (+opt.ratePct || 23) * n / 1200);
      } else {
        for(let m = f; m <= n; m += f) cfs[start + m] -= L * (+opt.ratePct || 23) * f / 1200;
        if(n % f !== 0) cfs[start + n] -= L * (+opt.ratePct || 23) * (n % f) / 1200;
        cfs[start + n] -= L;
      }
    } else if(opt.kind === 'wc'){
      const sp = Math.max(1, +opt.opt || 3);
      const cnt = Math.max(1, Math.round(n / sp));
      const pay = pmt(L, +opt.ratePct || 23, cnt, 12 / sp);
      cfs[start] += L;
      for(let j = 1; j <= cnt; j++){
        const idx = Math.min(start + n, start + j * sp);
        cfs[idx] -= pay;
      }
    } else {
      // اقساط ماهانه (inst / ham)
      const pay = pmt(L, +opt.ratePct || 23, n, 12);
      cfs[start] += L;
      for(let m = 1; m <= n; m++) cfs[start + m] -= pay;
    }
    // محاسبه هزینه فرصت خالص در دوره ساخت معدل (در مقایسه با سپرده/سرمایه‌گذاری به نرخ oppRate)
    const oppCost = k > 0 ? Math.max(0, A * Math.max(0, oppRate - depRate) / 12 * k) : 0;
    const totalInterest = (() => {
      if(opt.kind === 'dein') return L * (+opt.ratePct || 23) * n / 1200;
      if(opt.kind === 'bul') return L * (+opt.ratePct || 23) * n / 1200;
      if(opt.kind === 'wc'){
        const sp = Math.max(1, +opt.opt || 3);
        const cnt = Math.max(1, Math.round(n / sp));
        return Math.max(0, pmt(L, +opt.ratePct || 23, cnt, 12 / sp) * cnt - L);
      }
      return Math.max(0, pmt(L, +opt.ratePct || 23, n, 12) * n - L);
    })();
    const monthlyIrr = solveMonthlyIRR(cfs);
    const ear = (Math.pow(1 + monthlyIrr, 12) - 1) * 100;
    const econCost = totalInterest + oppCost;
    // نرخ اقتصادی سالانه تقریبی روی مبلغ وام (برای مقایسه ساده مشتری)
    const avgLifeYr = opt.kind === 'bul' || opt.kind === 'dein' ? n / 12 : (n + 1) / 24;
    const simpleEconApr = L > 0 && avgLifeYr > 0 ? (econCost / (L * avgLifeYr)) * 100 : (+opt.ratePct || 0);
    // زمانی که مشتری معدل از قبل دارد: تفاوت سود ازدست‌رفته در مقایسه با ۵٪ طی دوره نگهداری k
    const holdSpreadCost = A * Math.max(0, oppRate - depRate) / 12 * Math.max(1, +opt.k || 1);
    return {
      cfs, oppCost: round(oppCost, 3), totalInterest: round(totalInterest, 3),
      econCost: round(econCost, 3), holdSpreadCost: round(holdSpreadCost, 3),
      allInEAR: round(Number.isFinite(ear) ? ear : 0, 2),
      simpleEconApr: round(simpleEconApr, 2)
    };
  }

  // ---------- استخراج ضریب از AVT / HAMDELI ----------
  function lookupCoef(kind, dep, k, n, opt){
    const kk = clamp(Math.round(+k || 1), 1, 12);
    if(kind === 'ham'){
      const H = getHAM();
      const row = H[n];
      if(!row) return null;
      // ضریب همدلی شهر برای معدل ماهانه (درصد به عدداعشاری: مثلاً ۳۵٪ -> 0.35)
      // توجه: در بخشنامه ۴۳۳۲۰۰ ضریب نسبت به میانگین ماهانه تعریف شده و با افزایش k ضریب خطی جمع نمی‌شود
      return { v: row[1] / 100, ratePct: row[0], tno: 824, exact: true, dep: 'h824', kind: 'ham', n: +n, k: kk, opt: 'm' };
    }
    const av = getAVT();
    if(!av) return null;
    const d = dep === 'st5' ? 'st5' : 'cur';
    const key = kind === 'wc' ? 't7' : ({ inst:{cur:'t1',st5:'t2'}, bul:{cur:'t3',st5:'t4'}, dein:{cur:'t5',st5:'t6'} }[kind] || {})[d];
    const T = kind === 'wc' ? av.t7[d] : av[key];
    if(!T) return null;
    const ns = Object.keys(T).map(Number).sort((a, b) => a - b);
    const nn = ns.includes(+n) ? +n : ns.find(x => x >= +n);
    if(nn === undefined) return null;
    let row = T[String(nn)];
    let o = opt;
    if(kind === 'bul' || kind === 'wc'){
      o = String(opt || (kind === 'bul' ? 'end' : '3'));
      row = row[o];
      if(!row) return null;
    }
    const v = row[String(kk)];
    if(!v) return null;
    return {
      v, ratePct: 23, tno: T_META[kind][d === 'st5' ? 'st5No' : 'curNo'],
      exact: nn === +n, dep: d, kind, n: nn, k: kk, opt: o ? String(o) : null
    };
  }

  function listAllGridCombos(opts = {}){
    const av = getAVT();
    const combos = [];
    const deps = opts.dep === 'cur' ? ['cur'] : opts.dep === 'st5' ? ['st5'] : ['cur', 'st5'];
    const kinds = Array.isArray(opts.kinds) && opts.kinds.length ? opts.kinds : ['inst', 'bul', 'wc', 'dein'];
    const ks = Array.isArray(opts.ks) && opts.ks.length ? opts.ks : [1,2,3,4,5,6,7,8,9,10,11,12];
    if(av){
      for(const kind of kinds){
        if(kind === 'ham') continue;
        for(const dep of deps){
          const T = kind === 'wc' ? av.t7[dep] : av[({ inst:{cur:'t1',st5:'t2'}, bul:{cur:'t3',st5:'t4'}, dein:{cur:'t5',st5:'t6'} }[kind])[dep]];
          if(!T) continue;
          const ns = Object.keys(T).map(Number).sort((a, b) => a - b);
          for(const n of ns){
            const os = (kind === 'bul' || kind === 'wc') ? Object.keys(T[n]) : [null];
            for(const o of os){
              for(const k of ks){
                const r = lookupCoef(kind, dep, k, n, o);
                if(r) combos.push(r);
              }
            }
          }
        }
      }
    }
    if(opts.includeHamdeli !== false && opts.sector !== 'muni'){
      const H = getHAM();
      for(const n of Object.keys(H).map(Number).sort((a, b) => a - b)){
        // برای همدلی شهر معدل ماهانه است، برای مقایسه عادلانه با k دلخواه نمایش داده می‌شود
        const r = lookupCoef('ham', 'h824', opts.hamK || 1, n, 'm');
        if(r) combos.push(r);
      }
    }
    return combos;
  }

  // ---------- موتور ۱: ارزیابی و بهینه‌سازی جامع همه راه‌حل‌ها ----------
  function evaluateAllOptions(inp = {}){
    const A = Math.max(0, toNum(inp.avgAmt, 0));
    const req = Math.max(0, toNum(inp.targetLoan, 0));
    const maxPay = Math.max(0, toNum(inp.maxInstallment, 0));
    const maxK = clamp(Math.round(toNum(inp.maxK, 12)), 1, 12);
    const minN = Math.max(1, Math.round(toNum(inp.minTerm, 1)));
    const maxN = Math.max(minN, Math.round(toNum(inp.maxTerm, 60)));
    const depFilter = inp.dep || 'any'; // any | cur | st5
    const oppRate = clamp(toNum(inp.oppRate, 20), 0, 60);
    const hamDepRate = clamp(toNum(inp.hamDepRate, 0), 0, 20);
    const buildUp = !!inp.buildUp; // false = مشتری معدل را از قبل دارد؛ true = می‌خواهد تازه بسازد
    const ptype = inp.ptype || 'legal';
    const sector = inp.sector || 'other';
    const includeHam = inp.includeHamdeli !== false && sector !== 'muni';
    const includeDein = inp.includeDein !== false && (ptype === 'legal' && sector !== 'muni' || inp.includeDein === true);
    const kinds = ['inst', 'bul', 'wc'].concat(includeDein ? ['dein'] : []);
    const thr = getParam('avgCoefThr', 10);
    const maxCoef = getParam('avgCoefMax', 4);
    const ks = inp.fixedK ? [clamp(Math.round(+inp.fixedK), 1, 12)] : Array.from({ length: maxK }, (_, i) => i + 1);

    const grid = listAllGridCombos({
      dep: depFilter, kinds, ks, sector, includeHamdeli: includeHam,
      hamK: inp.fixedK ? clamp(Math.round(+inp.fixedK), 1, 12) : 1
    });

    const all = [];
    for(const g of grid){
      if(g.n < minN || g.n > maxN) continue;
      if(g.kind === 'dein' && g.n > 3 && !inp.allowLcDein) continue; // چک عادی تا ۳ ماه؛ LC تا ۱۲ ماه
      const depRate = g.dep === 'st5' ? 5 : (g.dep === 'h824' ? hamDepRate : 0);
      const isHam = g.kind === 'ham';
      const effThr = isHam ? 1e12 : thr;
      const effMax = isHam ? 1e12 : maxCoef;
      const capObj = A > 0 ? applyCapRule(A, g.v, effThr, effMax) : { raw:0, cap:0, effCoef:g.v, capped:false, lost:0, thr:effThr, maxCoef:effMax };
      const needA = req > 0 ? calcNeedAvg(req, g.v, effThr, effMax) : 0;
      const loanAmt = req > 0 ? req : (capObj.cap > 0 ? capObj.cap : 0);
      const avgUsed = req > 0 ? needA : A;

      // قسط/پرداخت دوره‌ای و معادل فشار ماهانه
      let periodicPay = 0, monthlyEqPay = 0, payLabel = '';
      if(g.kind === 'inst' || g.kind === 'ham'){
        periodicPay = pmt(loanAmt, g.ratePct, g.n, 12);
        monthlyEqPay = periodicPay;
        payLabel = `قسط ماهانه ${bn(periodicPay)}`;
      } else if(g.kind === 'wc'){
        const sp = Math.max(1, +g.opt || 3);
        const cnt = Math.max(1, Math.round(g.n / sp));
        periodicPay = pmt(loanAmt, g.ratePct, cnt, 12 / sp);
        monthlyEqPay = periodicPay / sp;
        payLabel = `هر ${fa(sp)} ماه ${bn(periodicPay)}`;
      } else if(g.kind === 'bul'){
        if(g.opt === 'end'){
          periodicPay = loanAmt * (1 + g.ratePct * g.n / 1200);
          monthlyEqPay = periodicPay / g.n;
          payLabel = `یکجا سررسید ${bn(periodicPay)}`;
        } else {
          const f = Math.max(1, +g.opt || 3);
          periodicPay = loanAmt * g.ratePct * f / 1200;
          monthlyEqPay = periodicPay;
          payLabel = `سود هر ${fa(f)} ماه ${bn(periodicPay)} + اصل در سررسید`;
        }
      } else if(g.kind === 'dein'){
        const net = loanAmt * (1 - g.ratePct * g.n / 1200);
        periodicPay = loanAmt;
        monthlyEqPay = loanAmt / g.n;
        payLabel = `خالص نقدی امروز ${bn(net)}`;
      }

      const cf = buildOptionCashFlows({
        kind: g.kind, n: g.n, k: isHam ? 1 : g.k, opt: g.opt,
        ratePct: g.ratePct, depRate, oppRate, loan: loanAmt, avgUsed, buildUp
      });

      const meetsAvg = req > 0 ? (A > 0 ? capObj.cap >= req - 1e-9 : true) : true;
      const meetsPay = maxPay > 0 ? monthlyEqPay <= maxPay + 1e-9 : true;
      const feasible = meetsAvg && meetsPay;

      const label = isHam
        ? `همدلی شهر — ${fa(g.n)} ماه (کارمزد ${fa(g.ratePct)}٪)`
        : `${T_META[g.kind].label} ${fa(g.n)} ماه` + (g.kind === 'bul' ? ` (${FR_LABEL[g.opt] || g.opt})` : g.kind === 'wc' ? ` (فاصله ${fa(g.opt)} ماه)` : '');

      const code = `${g.kind}_${g.dep}_${g.n}_${g.opt || 'x'}_${g.k}`;
      all.push({
        code, kind: g.kind, dep: g.dep, depLabel: DEP_META[g.dep].short,
        tno: g.tno, n: g.n, k: isHam ? 1 : g.k, opt: g.opt, label,
        nomCoef: round(g.v, 3), effCoef: round(capObj.effCoef, 3),
        cappedBy4x: capObj.capped, lostBy4x: round(capObj.lost, 2),
        cap: round(capObj.cap, 3), needAvg: round(needA, 3),
        loanAmt: round(loanAmt, 3), avgUsed: round(avgUsed, 3),
        ratePct: g.ratePct, depRate,
        periodicPay: round(periodicPay, 3), monthlyEqPay: round(monthlyEqPay, 3), payLabel,
        totalInterest: cf.totalInterest, oppCost: cf.oppCost, econCost: cf.econCost,
        allInEAR: cf.allInEAR, simpleEconApr: cf.simpleEconApr,
        holdSpreadCost: cf.holdSpreadCost,
        meetsAvg, meetsPay, feasible,
        avgGap: req > 0 && A > 0 ? round(Math.max(0, needA - A), 2) : 0,
        capGap: req > 0 && A > 0 ? round(Math.max(0, req - capObj.cap), 2) : 0,
        src: T_META[g.kind].src
      });
    }

    const feas = all.filter(x => x.feasible);
    const pool = feas.length ? feas : all;

    // انتخاب ۳ بسته برنده متمایز
    const byEcon = [...pool].sort((a, b) => a.econCost - b.econCost || a.allInEAR - b.allInEAR);
    const byCap = [...pool].sort((a, b) => (req > 0 ? a.needAvg - b.needAvg : b.cap - a.cap) || a.k - b.k);
    const byEase = [...pool].sort((a, b) => a.monthlyEqPay - b.monthlyEqPay || a.k - b.k);
    const byFast = [...pool].sort((a, b) => a.k - b.k || a.econCost - b.econCost);

    const pickUnique = (arr, used) => arr.find(x => !used.has(x.code)) || arr[0] || null;
    const used = new Set();
    const winners = [];
    const wEcon = pickUnique(byEcon, used); if(wEcon){ used.add(wEcon.code); winners.push({ tag:'کم‌هزینه‌ترین اقتصادی', color:'#0E8C6B', why:'کمترین جمع سود + هزینه فرصت خواب سپرده', opt:wEcon }); }
    const wCap = pickUnique(byCap, used); if(wCap){ used.add(wCap.code); winners.push({ tag: req > 0 ? 'کمترین معدل لازم' : 'بیشترین سقف تسهیلات', color:'#A50F1E', why: req > 0 ? 'کمترین سپرده لازم برای رسیدن به مبلغ هدف' : 'حداکثر استفاده از قدرت ضریب جدول', opt:wCap }); }
    const wThird = pickUnique(maxPay > 0 ? byEase : byFast, used); if(wThird){ used.add(wThird.code); winners.push({ tag: maxPay > 0 ? 'سبک‌ترین فشار اقساط' : 'سریع‌ترین دسترسی (حداقل خواب)', color:'#1F5F8B', why: maxPay > 0 ? 'کمترین بار ماهانه روی جریان نقدی' : 'کوتاه‌ترین دوره معدل‌گیری برای دریافت فوری', opt:wThird }); }

    // نزدیک‌ترین راه‌حل‌های اصلاحی در صورت نبود گزینه منطبق
    const rescue = [];
    if(!feas.length && all.length){
      const closest = [...all].sort((a, b) => (a.avgGap - b.avgGap) || (a.monthlyEqPay - b.monthlyEqPay)).slice(0, 3);
      for(const c of closest){
        const fixes = [];
        if(!c.meetsAvg) fixes.push(`افزایش معدل به ${bn(c.needAvg)} (+${bn(c.avgGap)}) یا کاهش وام به ${bn(c.cap)}`);
        if(!c.meetsPay) fixes.push(`افزایش سقف قسط به ${bn(c.monthlyEqPay)} یا انتخاب مدت طولانی‌تر`);
        rescue.push({ opt: c, fixes });
      }
    }

    const goal = inp.goal || 'balanced';
    const sorted = [...all].sort((a, b) => {
      if(a.feasible !== b.feasible) return a.feasible ? -1 : 1;
      if(goal === 'lowest_cost') return a.econCost - b.econCost || a.allInEAR - b.allInEAR;
      if(goal === 'best_cap') return (req > 0 ? a.needAvg - b.needAvg : b.cap - a.cap);
      if(goal === 'lowest_installment') return a.monthlyEqPay - b.monthlyEqPay || a.econCost - b.econCost;
      if(goal === 'fastest_k') return a.k - b.k || b.cap - a.cap;
      // balanced score
      const score = x => (req > 0 ? x.needAvg / Math.max(0.1, req) * 30 : -x.cap * 2) + x.allInEAR * 0.9 + x.k * 1.4 + (x.cappedBy4x ? 3 : 0);
      return score(a) - score(b);
    });

    return {
      totalEvaluated: all.length,
      feasibleCount: feas.length,
      exactMatch: feas.length > 0,
      winners,
      rescue,
      ranked: sorted.slice(0, 40),
      all
    };
  }

  // ---------- موتور ۲: مقایسه مستقیم جبهه هزینه واقعی (جاری vs کوتاه‌مدت ۵٪ vs همدلی شهر vs بدون خواب) ----------
  function compareDepositStrategies(p = {}){
    const L = Math.max(0.1, toNum(p.loanAmt, 20));
    const n = clamp(Math.round(toNum(p.term, 12)), 6, 60);
    const k = clamp(Math.round(toNum(p.k, 3)), 1, 12);
    const oppRate = clamp(toNum(p.oppRate, 20), 0, 60);
    const hamDepRate = clamp(toNum(p.hamDepRate, 0), 0, 20);
    const buildUp = p.buildUp !== false;

    const strategies = [];
    // ۱. جاری (جدول ۱)
    const rCur = lookupCoef('inst', 'cur', k, n);
    if(rCur){
      const avg = calcNeedAvg(L, rCur.v);
      const cf = buildOptionCashFlows({ kind:'inst', n:rCur.n, k, ratePct:23, depRate:0, oppRate, loan:L, avgUsed:avg, buildUp });
      strategies.push({ id:'cur', title:`جاری (جدول ۱ — ${fa(rCur.n)} ماه، معدل ${fa(k)} ماهه)`, color:'#1F5F8B', coef:rCur.v, avg:round(avg,2), ratePct:23, depRate:0, payment:round(pmt(L,23,rCur.n),2), ...cf });
    }
    // ۲. کوتاه‌مدت ۵٪ (جدول ۲)
    const rSt5 = lookupCoef('inst', 'st5', k, n);
    if(rSt5){
      const avg = calcNeedAvg(L, rSt5.v);
      const cf = buildOptionCashFlows({ kind:'inst', n:rSt5.n, k, ratePct:23, depRate:5, oppRate, loan:L, avgUsed:avg, buildUp });
      strategies.push({ id:'st5', title:`کوتاه‌مدت ۵٪ (جدول ۲ — ${fa(rSt5.n)} ماه، معدل ${fa(k)} ماهه)`, color:'#0E8C6B', coef:rSt5.v, avg:round(avg,2), ratePct:23, depRate:5, payment:round(pmt(L,23,rSt5.n),2), ...cf });
    }
    // ۳. همدلی شهر (قرض‌الحسنه ۲٪ / ۴٪) — نزدیک‌ترین مدت ≥ n
    const H = getHAM();
    const hns = Object.keys(H).map(Number).sort((a,b) => a - b);
    const hn = hns.find(x => x >= n) || hns[hns.length - 1];
    const rHam = lookupCoef('ham', 'h824', 1, hn);
    if(rHam){
      const avg = L / rHam.v;
      const cf = buildOptionCashFlows({ kind:'ham', n:hn, k:1, ratePct:rHam.ratePct, depRate:hamDepRate, oppRate, loan:L, avgUsed:avg, buildUp });
      strategies.push({ id:'ham', title:`همدلی شهر (تایپ ۸۲۴ — ${fa(hn)} ماه، کارمزد ${fa(rHam.ratePct)}٪)`, color:'#C9A24B', coef:rHam.v, avg:round(avg,2), ratePct:rHam.ratePct, depRate:hamDepRate, payment:round(pmt(L,rHam.ratePct,hn),2), ...cf });
    }
    // ۴. مقایسه مرجع: تسهیلات ۲۳٪ بدون خواب (در صورتی که از سقف ۴ میلیارد کمتر یا بدون معدل)
    const cfRef = buildOptionCashFlows({ kind:'inst', n:rCur ? rCur.n : n, k:0, ratePct:23, depRate:0, oppRate, loan:L, avgUsed:0, buildUp:false });
    strategies.push({ id:'ref', title:`مرجع: بدون خواب پول (۲۳٪ — ${fa(rCur ? rCur.n : n)} ماه)`, color:'#6B7280', coef:null, avg:0, ratePct:23, depRate:0, payment:round(pmt(L,23,rCur ? rCur.n : n),2), ...cfRef, note: L > getNoAvgMax() ? `نکته: بدون میانگین سقف ${fa(getNoAvgMax())} میلیارد ریال است` : '' });

    const nonRef = strategies.filter(s => s.id !== 'ref');
    const best = nonRef.length ? nonRef.reduce((a,b) => b.econCost < a.econCost ? b : a) : strategies[0];
    // آستانه بی‌تفاوتی نرخ فرصت بین جاری و کوتاه‌مدت ۵٪
    let breakEvenMsg = '';
    if(rCur && rSt5){
      const a1 = calcNeedAvg(L, rCur.v), a2 = calcNeedAvg(L, rSt5.v);
      // هزینه فرصت جاری: a1 * opp * k/12 ; کوتاه‌مدت: a2 * (opp - 0.05) * k/12
      // برابر وقتی (a1 - a2) * opp = -0.05 * a2 => چون a2 < a1 همیشه کوتاه‌مدت ۵٪ به شرط نرخ فرصت مثبت به‌صرفه‌تر است!
      if(a2 < a1){
        breakEvenMsg = `در تمام نرخ‌های فرصت مثبت (حتی ۰٪)، کوتاه‌مدت ۵٪ (جدول ۲) هم ضریب بالاتر (نیاز به ${bn(a1 - a2)} سپرده کمتر) و هم سود ۵٪ دارد؛ جاری فقط زمانی موضوعیت دارد که مشتری به دسته چک / LC (شرط ۵٪ معدل جاری) نیاز داشته باشد.`;
      }
    }
    // مقایسه همدلی شهر با جدول ۲ (نرخ بی‌تفاوتی oppRate)
    let hamNote = '';
    const st = strategies.find(x => x.id === 'st5'), hm = strategies.find(x => x.id === 'ham');
    if(st && hm && buildUp){
      const dInt = st.totalInterest - hm.totalInterest;
      const dKAvg = hm.avg * 1 - st.avg * k; // واحد: میلیارد-ماه
      if(dKAvg > 0 && dInt > 0){
        const beOpp = (dInt / (dKAvg / 12)) * 100 + 5;
        hamNote = `همدلی شهر (۱ ماه خواب) از نظر هزینه اقتصادی تا نرخ فرصت حدود ${num(clamp(beOpp, 0, 120), 1)}٪ به‌صرفه‌تر از جدول ۲ (${fa(k)} ماه خواب) است؛ بالاتر از آن، خواب سنگین سپرده باعث افزایش هزینه واقعی می‌شود.`;
      }
    }
    return { loanAmt: L, term: n, k, oppRate, buildUp, strategies, bestId: best ? best.id : null, breakEvenMsg, hamNote };
  }

  // ---------- موتور ۳: شبیه‌ساز ماه‌به‌ماه ساخت معدل تا رسیدن به وام هدف ----------
  function simulateBuildUp(p = {}){
    const curBal = Math.max(0, toNum(p.curBal, 0));
    const monthlyAdd = Math.max(0, toNum(p.monthlyAdd, 0));
    const targetLoan = Math.max(0, toNum(p.targetLoan, 30));
    const kind = p.kind || 'inst';
    const dep = p.dep === 'st5' ? 'st5' : (p.kind === 'ham' ? 'h824' : 'cur');
    const n = Math.max(1, Math.round(toNum(p.term, 12)));
    const opt = p.opt || (kind === 'bul' ? 'end' : (kind === 'wc' ? '3' : null));
    const k = kind === 'ham' ? 1 : clamp(Math.round(toNum(p.k, 3)), 1, 12);
    const horizon = clamp(Math.round(toNum(p.horizon, 18)), 6, 36);
    const r = lookupCoef(kind, dep, k, n, opt);
    if(!r) return { ok:false, rows:[], unlockMonth:null, coef:null };
    const needA = kind === 'ham' ? targetLoan / r.v : calcNeedAvg(targetLoan, r.v);
    const rows = [];
    const bals = [];
    let unlockMonth = null;
    for(let m = 1; m <= horizon; m++){
      const bal = curBal + monthlyAdd * (m - 1);
      bals.push(bal);
      const win = bals.slice(-k);
      const rollAvg = win.length < k ? win.reduce((a,b) => a + b, 0) / k : win.reduce((a,b) => a + b, 0) / k;
      const capObj = kind === 'ham' ? { cap: rollAvg * r.v, capped:false } : applyCapRule(rollAvg, r.v);
      const ok = targetLoan > 0 ? capObj.cap >= targetLoan - 1e-9 : false;
      if(ok && unlockMonth === null) unlockMonth = m;
      rows.push({
        month: m, balance: round(bal, 2), rollingAvg: round(rollAvg, 2),
        cap: round(capObj.cap, 2), gap: round(Math.max(0, needA - rollAvg), 2),
        unlocked: ok, fullWindow: m >= k
      });
    }
    return { ok:true, coef:r.v, tno:r.tno, k, needAvg:round(needA, 2), unlockMonth, rows };
  }

  // ---------- موتور ۴: تقسیم هوشمند سپرده و بسته‌بندی چندمحصولی (بدون دوبارشماری!) ----------
  function buildBundleStrategy(p = {}){
    const A = Math.max(0, toNum(p.totalAvg, 0));
    const mainLoan = Math.max(0, toNum(p.mainLoan, 0));
    const dep = p.dep === 'st5' ? 'st5' : 'cur';
    const k = clamp(Math.round(toNum(p.k, 3)), 1, 12);
    const n = Math.max(6, Math.round(toNum(p.term, 12)));
    const sales = Math.max(0, toNum(p.sales, 0));
    const payroll = Math.max(0, toNum(p.payroll, 0));
    const staffLvl = clamp(Math.round(toNum(p.staffLvl, 0)), 0, 2); // 0=شعبه، 1=منطقه، 2=کمیته
    const staffDigi = !!p.staffDigi;
    const ptype = p.ptype || 'legal';
    const sector = p.sector || 'other';
    const legal = ptype === 'legal';
    const muni = legal && sector === 'muni';
    const cheques = Array.isArray(p.cheques) ? p.cheques : [];

    // ۱) مصرف معدل برای تسهیلات اصلی
    const rMain = lookupCoef('inst', dep, k, n) || { v: 1, tno: dep === 'st5' ? 2 : 1 };
    const mainCapMax = applyCapRule(A, rMain.v);
    const mainUsed = mainLoan > 0 ? Math.min(A, calcNeedAvg(mainLoan, rMain.v)) : 0;
    const mainActualLoan = mainLoan > 0 ? Math.min(mainLoan, mainCapMax.cap) : 0;
    let rem = Math.max(0, A - mainUsed);

    // ۲) خرید دین چند چکی از محل معدل باقیمانده (جدول ۵/۶)
    const chRows = [];
    let chUsedSum = 0, chFaceSum = 0;
    for(const c of cheques){
      const amt = toNum(c.amt, 0), days = toNum(c.days, 0);
      if(!(amt > 0 && days > 0)) continue;
      const m = Math.max(1, Math.ceil(days / 30));
      const rc = m <= 12 ? lookupCoef('dein', dep, k, m) : null;
      const used = rc ? amt / rc.v : null;
      const ok = used !== null && chUsedSum + used <= rem + 1e-9;
      if(used !== null && ok){ chUsedSum += used; chFaceSum += amt; }
      chRows.push({ amt:round(amt,2), days, m, coef:rc ? rc.v : null, used:used !== null ? round(used,2) : null, ok, longWarn:days > 90 });
    }
    const remAfterDein = Math.max(0, rem - chUsedSum);

    // ۳) بسته کارکنان سازمان (بخشنامه ۸۸۲۳۴۳) — هم از حقوق واریزی (د-۲/ج-۲ بدون مصرف معدل!) و هم از معدل باقیمانده (د-۱/ج-۱)
    const ST = getSTAFF();
    const dKey = staffDigi ? 'd' : 'n';
    const mrPayPct = ST ? ST.mr_pay.r[18][36][dKey][staffLvl] : [9.3,10,10.7][staffLvl];
    const qhPayPct = ST ? ST.qh_pay.t[36][dKey][staffLvl] : [2.3,2.5,2.6][staffLvl];
    const mrAvgPct = ST ? ST.mr_avg.r[18][36][dKey][staffLvl] : [55.7,60,64.3][staffLvl];
    const qhAvgPct = ST ? ST.qh_avg.t[36][dKey][staffLvl] : [13.8,14.8,15.9][staffLvl];
    const staffFromPayroll = (legal && !muni && payroll > 0) ? {
      mr18_36: round(payroll * mrPayPct / 100, 2), mrPct: mrPayPct,
      qh_36: round(payroll * qhPayPct / 100, 2), qhPct: qhPayPct,
      note: 'از محل حقوق واریزی ماهانه (معدل سپرده شرکت را مصرف نمی‌کند!)'
    } : null;
    const staffFromRemAvg = (legal && !muni && remAfterDein > 0) ? {
      mr18_36: round(remAfterDein * mrAvgPct / 100, 2), mrPct: mrAvgPct,
      qh_36: round(remAfterDein * qhAvgPct / 100, 2), qhPct: qhAvgPct,
      note: 'بر مبنای معدل ۳ماهه باقیمانده پس از تسهیلات اصلی و خرید دین'
    } : null;

    // ۴) همدلی شهر از معدل باقیمانده (جایگزین، غیرهم‌زمان با بسته کارکنان روی همان معدل)
    const H = getHAM();
    const hamRem12 = !muni ? round(remAfterDein * H[12][1] / 100, 2) : 0;
    const hamRem6  = !muni ? round(remAfterDein * H[6][1] / 100, 2) : 0;

    // ۵) منافع غیرمصرف‌کننده معدل (مروارید ۳ / LC / گام / برات)
    const morvThr = getParam('morvAvg', 10);
    const nonConsuming = [];
    if(legal && !muni){
      const lcPct = getParam('lcAvgPct', 5) || 5;
      nonConsuming.push({ title:'سقف اعتبار اسنادی (LC) بعدی', val: A > 0 ? round(A / (lcPct / 100), 2) : 0, unit:'میلیارد ریال', desc:`شرط حداقل ${fa(lcPct)}٪ میانگین یک‌ماهه سپرده جاری (در چارچوب حدود جداول ۱۵/۱۶)` });
      if(A >= morvThr){
        nonConsuming.push({ title:'وضعیت مروارید شهر ۳ (مشتری فعال)', val:'فعال ✓', unit:'', desc:`میانگین ≥ ${fa(morvThr)} میلیارد: تا ۳۰٪ تخفیف کارمزد ضمانت‌نامه، LC و اوراق گام + مصوبه مشروط ۱۲ماهه` });
      } else {
        nonConsuming.push({ title:'فاصله تا مروارید شهر ۳', val: round(morvThr - A, 2), unit:'میلیارد ریال کمبود معدل', desc:`با رساندن معدل به ${fa(morvThr)} میلیارد ریال تا ۳۰٪ تخفیف کارمزد تعهدی فعال می‌شود` });
      }
      if(sales > 0){
        nonConsuming.push({ title:'اوراق گام / برات الکترونیکی (بدون درگیری معدل)', val: round(sales * 2, 2), unit:'میلیارد ریال سقف گام', desc:`برات الکترونیکی تا ${bn(sales * 0.9)} و سرمایه در گردش تا ${bn(sales * (sector === 'production' ? 0.9 : 0.6))}` });
      }
    }

    return {
      totalAvg: round(A, 2),
      mainCoef: rMain.v, mainTno: rMain.tno,
      mainActualLoan: round(mainActualLoan, 2),
      mainUsedAvg: round(mainUsed, 2),
      deinUsedAvg: round(chUsedSum, 2),
      deinFaceTotal: round(chFaceSum, 2),
      cheques: chRows,
      freeAvg: round(remAfterDein, 2),
      consumptionPct: A > 0 ? round(clamp(((mainUsed + chUsedSum) / A) * 100, 0, 100), 1) : 0,
      staffFromPayroll, staffFromRemAvg,
      hamRem12, hamRem6,
      nonConsuming
    };
  }

  // ---------- موتور ۵: ممیزی خودکار ضوابط میانگین و انتقال امتیاز ----------
  const TRANSFER_RULES = [
    { id:'real_fam', from:'شخص حقیقی', to:'بستگان درجه یک (همسر، فرزند، والدین، خواهر/برادر)', ok:true, cap:'بدون محدودیت سقف در انتقال قرض‌الحسنه', cond:'معرفی‌نامه، اعتبارسنجی گیرنده و تعهدنامه کتبی عدم ادعا؛ انتقال مجدد ممنوع', src:'بند ۱.۵ و ۱.۱۳ فصل ۳ ص ۱۲–۱۳' },
    { id:'real_other_qh', from:'شخص حقیقی', to:'سایر اشخاص حقیقی (غیروابسته) — قرض‌الحسنه', ok:true, cap:'حداکثر ۱۰ میلیارد ریال در سال', cond:'فقط قرض‌الحسنه؛ انتقال مجدد و استفاده از «میانگین آتی» ممنوع', src:'بند ۱.۱۳ و ۱.۱۴ فصل ۳ ص ۱۳–۱۴' },
    { id:'lic_emp', from:'دارنده مجوز فعالیت با لیست بیمه', to:'کارکنان خود', ok:true, cap:'طبق ضوابط سپرده', cond:'ارائه لیست بیمه معتبر، معرفی‌نامه و تعهدنامه عدم ادعا', src:'بند ۱.۶ فصل ۳' },
    { id:'legal_emp', from:'شخص حقوقی', to:'کارکنان خود', ok:true, cap:'قرض‌الحسنه: دارای حداقل ۳ ماه سابقه بیمه', cond:'معرفی‌نامه رسمی شرکت، لیست بیمه ۳ماهه و اعتبارسنجی پرسنل', src:'بند ۱.۷ و ۱.۱۳ فصل ۳' },
    { id:'mgr_co', from:'مدیران / سهامداران', to:'شرکت متبوع', ok:true, cap:'طبق ضوابط اعتباری', cond:'الزاماً در همان شعبه صاحب سپرده؛ تعهدنامه کتبی عدم ادعا', src:'بند ۱.۸ فصل ۳' },
    { id:'hold_sub', from:'هلدینگ / شرکت مادر', to:'شرکت‌های زیرمجموعه (و بالعکس)', ok:true, cap:'طبق ضوابط گروه', cond:'احراز ساختار مالکیت و اخذ تعهدنامه کتبی؛ پرداخت در شعبه سپرده', src:'بند ۱.۸ فصل ۳' },
    { id:'fx_dep', from:'سپرده ارزی / قرض‌الحسنه پس‌انداز / توثیق‌شده', to:'هر متقاضی', ok:false, cap:'ممنوع', cond:'این نوع سپرده‌ها در معدل‌گیری تسهیلات در قبال میانگین محاسبه نمی‌شوند', src:'بند ۱.۱۰ فصل ۳ ص ۱۳' },
    { id:'other_br', from:'شعبه دیگر', to:'دریافت تسهیلات خارج از شعبه سپرده', ok:false, cap:'ممنوع', cond:'پرداخت از محل میانگین فقط در شعبه صاحب سپرده مجاز است', src:'بند ۱.۹ فصل ۳ ص ۱۳' }
  ];

  function checkCompliance(p = {}){
    const A = toNum(p.avgAmt, 0);
    const L = toNum(p.targetLoan, 0);
    const k = clamp(Math.round(toNum(p.k, 3)), 1, 12);
    const dep = p.dep || 'cur';
    const ptype = p.ptype || 'legal';
    const sector = p.sector || 'other';
    const coef = toNum(p.nomCoef, 0);
    const issues = [];
    const ok = [];
    const thr = getParam('avgCoefThr', 10);
    const maxC = getParam('avgCoefMax', 4);
    const noAvgMax = getNoAvgMax();

    if(A <= 0 && L > noAvgMax){
      issues.push({ lv:'red', title:'عبور از سقف بدون میانگین', text:`بدون میانگین سپرده، سقف مجاز حداکثر ${fa(noAvgMax)} میلیارد ریال است (بخشنامه ۵۹۲۵۱).`, src:'جدول ۱۸ / ۵۹۲۵۱' });
    }
    if(coef > maxC && Math.max(A * coef, L) > thr){
      issues.push({ lv:'orange', title:'اعمال سقف ضریب ۴ برابر (بند ۲۴)', text:`در تسهیلات بالاتر از ${fa(thr)} میلیارد ریال، ضریب مؤثر از ${num(coef,2)} به حداکثر ${fa(maxC)} محدود می‌شود.`, src:'بند ۲۴ بخشنامه ۵۹۲۵۱' });
    }
    if(dep === 'fx'){
      issues.push({ lv:'red', title:'ممنوعیت سپرده ارزی', text:'استفاده از میانگین سپرده‌های ارزی، قرض‌الحسنه پس‌انداز و سپرده‌های توثیق‌شده ممنوع است.', src:'فصل ۳ بند ۱.۱۰' });
    }
    if(ptype === 'legal' && L > 100){
      issues.push({ lv:'orange', title:'الزام صورت‌های مالی حسابرسی‌شده و اعتبارسنجی', text:'برای پرونده‌های بیش از ۱۰۰ میلیارد ریال در سال، صورت مالی حسابرسی‌شده و ارجاع به شرکت توسعه اعتبارسنجی شهر (با وثیقه نوع ۲/۳) الزامی است.', src:'ضوابط ۱۴۰۵' });
    }
    const taxThr = ptype === 'legal' ? 18.525 : 9.975;
    if(L >= taxThr){
      issues.push({ lv:'orange', title:'گواهی تبصره ۱ ماده ۱۸۶ ق.م.م', text:`مجموع تسهیلات سالانه (${bn(L)}) از آستانه ${num(taxThr,3)} میلیارد ریال گذشته است؛ اخذ مفاصاحساب مالیاتی الزامی است (به‌جز مسکن شخصی و کشاورزی حقیقی).`, src:'ضوابط ۱۴۰۵ ص ۸۳' });
    }
    if(k >= 1 && k <= 12){
      const validM = (ptype === 'legal' && sector === 'muni') ? 6 : 3;
      ok.push(`مهلت استفاده از معدل ایجادشده: حداکثر ${fa(validM)} ماه (قابل تمدید یک‌باره ۳ ماهه با موافقت منطقه).`);
    }
    ok.push('تجمیع معدل دو یا چند حساب یک مشتری فقط در صورت یکسان بودن دوره بازپرداخت مجاز است (بند ۱.۲ ص ۱۲).');
    ok.push('با اعطای تسهیلات تا سقف، اولویت آن معدل باطل می‌شود و تمدید مصوبه نیازمند ایجاد میانگین جدید است (بند ۱.۱۱ ص ۱۳).');
    ok.push('پرداخت تسهیلات از محل میانگین صرفاً در شعبه صاحب سپرده مجاز است (بند ۱.۹ ص ۱۳).');
    return { issues, ok };
  }

  // ---------- موتور ۶: تولید متن حرفه‌ای مشاوره مشتری + پاسخ به ۶ اعتراض رایج ----------
  function buildAdvisoryPitch(ctx = {}){
    const name = (ctx.custName || 'مشتری گرامی').trim();
    const A = toNum(ctx.avgAmt, 0);
    const L = toNum(ctx.targetLoan, 0);
    const evalRes = ctx.evalRes || evaluateAllOptions(ctx);
    const top = evalRes.winners.slice(0, 3);
    const ws = top.map((w, i) => {
      const o = w.opt;
      return `${fa(i+1)}) ${w.tag}: «${o.label}» (${o.depLabel})\n   • ضریب مؤثر: ${num(o.effCoef,2)}${o.cappedBy4x ? ' (اعمال سقف ۴×)' : ''} | مبلغ: ${bn(o.loanAmt)} | معدل لازم: ${bn(o.avgUsed)}\n   • ${o.payLabel} | کل سود: ${bn(o.totalInterest)} | نرخ تمام‌شده اقتصادی: ${num(o.allInEAR,1)}٪`;
    }).join('\n');

    const wa = `با سلام و احترام ${name}؛\nبر اساس بررسی تخصصی جداول ضرایب میانگین بانک شهر (جداول ۱ تا ۷ و طرح همدلی شهر)${A > 0 ? ` برای معدل ${bn(A)}` : ''}${L > 0 ? ` با هدف تأمین ${bn(L)}` : ''}، ۳ راهکار بهینه برای شما پیشنهاد می‌شود:\n\n${ws || '• جهت طراحی دقیق، مبلغ هدف یا معدل سپرده را اعلام بفرمایید.'}\n\nنکته کاربردی: انتخاب بین «جاری» و «کوتاه‌مدت ۵٪» علاوه بر ضریب بالاتر کوتاه‌مدت، به نیاز شما به خدمات LC و بسته کارکنان بستگی دارد.\nبرای نهایی‌سازی و ثبت پرونده در خدمت شما هستیم — شعبه بانک شهر`;

    const memo = `گزارش کارشناسی پیشنهاد ساختار میانگین سپرده — ${name}\n` +
      `ورودی: معدل ${bn(A)} | هدف تسهیلات: ${bn(L)} | نرخ فرصت مقایسه: ${fa(toNum(ctx.oppRate, 20))}٪\n` +
      `تعداد حالات بررسی‌شده: ${fa(evalRes.totalEvaluated)} سناریو (${fa(evalRes.feasibleCount)} گزینه منطبق با همه محدودیت‌ها)\n\n` +
      `${ws}\n\n` +
      `مبانی مقرراتی: فصل سوم ضوابط اعتباری ۱۴۰۵ (جداول ۱ تا ۷)، بند ۲۴ بخشنامه ۵۹۲۵۱ (سقف ضریب ۴ برای بالای ۱۰ میلیارد ریال)، بخشنامه ۴۳۳۲۰۰ (همدلی شهر) و بخشنامه ۸۸۲۳۴۳ (بسته کارکنان).\n` +
      `هشدار: نرخ سود تسهیلات مبنای جداول ۱ تا ۷ برابر ۲۳٪ است؛ نرخ تمام‌شده اقتصادی (IRR) با احتساب خواب پول محاسبه شده و صرفاً ابزار تصمیم‌سازی مشاوره‌ای است.`;

    const objections = [
      { q:'چرا برای وام بالای ۱۰ میلیارد ریال ضریب بیشتر از ۴ نمی‌دهید؟',
        a:`طبق بند ۲۴ بخشنامه ۵۹۲۵۱، سقف ضریب برای تسهیلات بالاتر از ${fa(getParam('avgCoefThr',10))} میلیارد ریال حداکثر ${fa(getParam('avgCoefMax',4))} برابر است (مثلاً اگر ضریب اسمی جدول ۶ باشد، مبلغ از ۱۰ میلیارد یا ۴×معدل — هرکدام بزرگ‌تر باشد — فراتر نمی‌رود). راهکار هوشمند: کوتاه‌کردن دوره بازپرداخت برای قسط کمتر یا تقسیم سپرده بین تسهیلات اصلی و خرید دین/بسته کارکنان.` },
      { q:'سپرده جاری (۰٪) بهتر است یا کوتاه‌مدت ۵٪؟',
        a:'در تمام جداول ضرایب، سپرده کوتاه‌مدت ۵٪ (جدول ۲/۴/۶) هم ضریب بالاتری می‌دهد و هم در طول دوره سود ۵٪ پرداخت می‌کند؛ بنابراین اگر صرفاً هدف دریافت تسهیلات است، کوتاه‌مدت ۵٪ همیشه به‌صرفه‌تر است. جاری فقط برای نیاز به دسته‌چک، شرط ۵٪ معدل یک‌ماهه LC یا بسته قرض‌الحسنه کارکنان (ج-۱) انتخاب می‌شود.' },
      { q:'آیا «همدلی شهر» (قرض‌الحسنه ۴٪) واقعاً ارزان‌تر از وام ۲۳٪ است؟',
        a:`در همدلی شهر (بخشنامه ۴۳۳۲۰۰، تایپ ۸۲۴) کارمزد ۶ماهه ۲٪ و ۱۲ تا ۶۰ماهه ۴٪ است، اما ضریب پایین‌تر است (۱۲ ماهه ۲۰٪ = نیاز به ۵ برابر سپرده، ۶۰ ماهه ۵٪ = ۲۰ برابر!). بنابراین قضاوت فقط با نرخ اسمی اشتباه است؛ در تب «خواب پول و IRR» هزینه فرصت خواب سپرده را با نرخ واقعی پول خودتان مقایسه می‌کنیم تا نتیجه قطعی ببینید.` },
      { q:'می‌توانم امتیاز معدلم را به خانواده، شرکت یا کارمندان منتقل کنم؟',
        a:'بله، با ضوابط مشخص: شخص حقیقی به بستگان درجه ۱ بدون سقف (و برای قرض‌الحسنه به سایر اشخاص حقیقی تا ۱۰ میلیارد در سال)؛ شرکت‌ها و دارندگان مجوز با لیست بیمه به کارکنان (قرض‌الحسنه: حداقل ۳ ماه سابقه بیمه)؛ و مدیران/سهامداران به شرکت همان شعبه. انتقال مجدد و استفاده از «میانگین آتی» برای قرض‌الحسنه امتیازی ممنوع است.' },
      { q:'چرا معدل سپرده ارزی یا سپرده وثیقه من محاسبه نمی‌شود؟',
        a:'مطابق بند ۱.۱۰ فصل سوم ضوابط اعتباری ۱۴۰۵، صرفاً سپرده‌های ریالی قرض‌الحسنه جاری و کوتاه‌مدت ۵٪ (و در همدلی شهر تایپ ۸۲۴) وارد معدل‌گیری می‌شوند. سپرده‌های ارزی، قرض‌الحسنه پس‌انداز و سپرده‌های توثیق‌شده مشمول نیستند.' },
      { q:'اگر الان معدلم کافی نیست، سریع‌ترین مسیر چیست؟',
        a:'۱) افزایش دوره معدل‌گیری (مثلاً ۳ تا ۱۲ ماه، چون ضرایب تقریباً متناسب با k رشد می‌کنند)، ۲) استفاده از روش‌های با ضریب بالاتر مثل سرمایه در گردش ۶ ماهه (جدول ۷) یا اقساط کوتاه‌تر، ۳) ترکیب با خرید دین چک (۵/۶) و ابزارهای بدون درگیری معدل مثل اوراق گام و برات الکترونیکی.' }
    ];

    return { whatsapp: wa, memo, objections };
  }

  // ---------- اکسپورت موتور محاسباتی خالص ----------
  const ENGINE = {
    version: '2.0.0',
    DEP_META, FR_LABEL, T_META, TRANSFER_RULES,
    pmt, applyCapRule, calcNeedAvg, solveMonthlyIRR, buildOptionCashFlows,
    lookupCoef, listAllGridCombos,
    evaluateAllOptions, compareDepositStrategies, simulateBuildUp,
    buildBundleStrategy, checkCompliance, buildAdvisoryPitch
  };
  root.AvgCoefEngine = ENGINE;
  if(typeof module !== 'undefined' && module.exports){
    module.exports = ENGINE;
  }

  // اگر محیط مرورگر / DOM کامل نداریم (تست واحد Node)، در همینجا تمام شود
  if(typeof document === 'undefined' || !document.getElementById) return;
  const screen = document.getElementById('screen');
  if(!screen) return;

  // =========================================================================
  // رابط کاربری ۶تب «استودیو جامع مشاوره ضرایب میانگین» (#v-avgpro)
  // =========================================================================
  const goView = (v, push) => {
    if(typeof show === 'function') show(v, push);
    else if(typeof root.show === 'function') root.show(v, push);
  };
  const getHist = () => (typeof HIST !== 'undefined' && Array.isArray(HIST)) ? HIST : (Array.isArray(root.HIST) ? root.HIST : null);
  const copyTxt = txt => {
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(() => { if(typeof toast === 'function') toast('کپی شد ✓'); });
    } else {
      const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); if(typeof toast === 'function') toast('کپی شد ✓'); } catch(e){}
      ta.remove();
    }
  };
  const dlFile = (name, content, mime) => {
    const b = new Blob([content], { type: mime });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
  };

  const st = document.createElement('style');
  st.textContent = `
#v-avgpro{direction:rtl;color:#172233;padding-bottom:44px}
#v-avgpro *{box-sizing:border-box}
#v-avgpro .avp-hero{background:linear-gradient(135deg,#7A0C18 0%,#A50F1E 52%,#1B2232 100%);color:#fff;border-radius:16px;padding:18px 20px;margin-bottom:13px;position:relative;overflow:hidden}
#v-avgpro .avp-hero h2{margin:0 0 6px;font-size:19px;font-weight:800}
#v-avgpro .avp-hero p{margin:0;font-size:12.5px;line-height:1.85;opacity:.95}
#v-avgpro .avp-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
#v-avgpro .avp-chip{border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.16);color:#fff;font-family:inherit;font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:999px;cursor:pointer}
#v-avgpro .avp-chip:hover{background:rgba(255,255,255,.26)}
#v-avgpro .avp-tabs{display:flex;flex-wrap:wrap;gap:5px;background:#eef2f6;padding:5px;border-radius:12px;margin-bottom:13px}
#v-avgpro .avp-tab{flex:1 1 130px;border:0;background:transparent;color:#27384d;font-family:inherit;font-size:12px;font-weight:700;padding:8px 8px;border-radius:8px;cursor:pointer;text-align:center}
#v-avgpro .avp-tab.on{background:#fff;color:#A50F1E;box-shadow:0 1px 4px rgba(0,0,0,.1)}
#v-avgpro .avp-panel{display:none}
#v-avgpro .avp-panel.on{display:block}
#v-avgpro .avp-card{background:#fff;border:1px solid #d7e0ea;border-radius:14px;padding:14px 16px;margin-bottom:13px}
#v-avgpro .avp-card h3{margin:0 0 4px;font-size:14.5px;color:#1B2232;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px}
#v-avgpro .avp-sub{margin:0 0 10px;font-size:11.5px;color:#526477;line-height:1.8}
#v-avgpro .avp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px;margin-bottom:9px}
#v-avgpro .avp-fg label{display:block;font-size:11px;font-weight:700;color:#33465c;margin-bottom:3px}
#v-avgpro .avp-in,#v-avgpro .avp-sel,#v-avgpro .avp-ta{width:100%;font-family:inherit;border:1px solid #c3d0de;border-radius:8px;padding:7px 9px;font-size:12.5px;color:#172233;background:#fff}
#v-avgpro .avp-ta{min-height:140px;line-height:1.85;resize:vertical}
#v-avgpro .avp-chk{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#27384d;margin-top:18px}
#v-avgpro .avp-btn{border:0;background:#A50F1E;color:#fff;font-family:inherit;font-weight:700;font-size:12px;padding:8px 13px;border-radius:8px;cursor:pointer}
#v-avgpro .avp-btn.sec{background:#eef3f8;color:#1B2232;border:1px solid #c7d4e2}
#v-avgpro .avp-btn.grn{background:#0E8C6B}
#v-avgpro .avp-btns{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}
#v-avgpro .avp-win-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:10px;margin:10px 0}
#v-avgpro .avp-win{border:1.5px solid #d7e0ea;border-radius:12px;padding:12px 13px;background:#fafcff}
#v-avgpro .avp-win .avp-wtag{display:inline-block;color:#fff;font-size:10.5px;font-weight:800;padding:2px 9px;border-radius:999px;margin-bottom:6px}
#v-avgpro .avp-win h4{margin:0 0 5px;font-size:13.5px;color:#1B2232}
#v-avgpro .avp-win .avp-wbig{font-size:19px;font-weight:800;color:#A50F1E;margin:3px 0}
#v-avgpro .avp-win small{display:block;font-size:11px;color:#4a5d70;line-height:1.75}
#v-avgpro .avp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin:9px 0}
#v-avgpro .avp-kpi{background:#f5f8fc;border:1px solid #dbe4ee;border-radius:10px;padding:9px 10px}
#v-avgpro .avp-kpi b{display:block;font-size:15.5px;color:#1B2232}
#v-avgpro .avp-kpi span{font-size:10.5px;color:#526477}
#v-avgpro .avp-tbl-wrap{overflow:auto;border:1px solid #dbe4ee;border-radius:10px;margin-top:8px}
#v-avgpro table.avp-tbl{width:100%;border-collapse:collapse;font-size:11.5px;min-width:640px}
#v-avgpro table.avp-tbl th,#v-avgpro table.avp-tbl td{padding:6px 7px;border-bottom:1px solid #e9eff5;text-align:right}
#v-avgpro table.avp-tbl th{background:#f1f5f9;color:#1B2232;font-weight:800;position:sticky;top:0}
#v-avgpro table.avp-tbl tr.avp-ok{background:#f4fbf7}
#v-avgpro table.avp-tbl tr.avp-no{background:#fff6f6;opacity:.85}
#v-avgpro table.avp-hm{min-width:760px;font-size:11px}
#v-avgpro table.avp-hm td.avp-cell{cursor:pointer;text-align:center;border-left:1px solid #fff;font-weight:700;padding:6px 4px;transition:transform .08s}
#v-avgpro table.avp-hm td.avp-cell:hover{outline:2px solid #A50F1E;z-index:2;position:relative}
#v-avgpro .avp-svg{width:100%;height:auto;max-height:250px;display:block;background:#fbfdff;border:1px solid #e1e8f0;border-radius:10px;margin-top:8px}
#v-avgpro .avp-bdg{display:inline-block;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700;white-space:nowrap}
#v-avgpro .avp-note{border-radius:9px;padding:8px 11px;font-size:11.8px;line-height:1.85;margin-top:8px}
#v-avgpro .avp-note.ok{background:#e7f7ef;border:1px solid #a9e0c2;color:#0f6d43}
#v-avgpro .avp-note.warn{background:#fff6df;border:1px solid #efd28a;color:#734800}
#v-avgpro .avp-note.red{background:#fdecec;border:1px solid #f0bcbc;color:#8e1919}
#v-avgpro .avp-bar{height:14px;background:#e8eef4;border-radius:999px;overflow:hidden;display:flex;margin:6px 0}
#v-avgpro .avp-bar i{display:block;height:100%}
#v-avgpro .avp-faq{border:1px solid #dbe4ee;border-radius:10px;padding:9px 11px;margin-bottom:7px;background:#fafcff}
#v-avgpro .avp-faq summary{cursor:pointer;font-weight:800;font-size:12.5px;color:#1B2232}
#v-avgpro .avp-faq p{margin:6px 0 0;font-size:12px;line-height:1.9;color:#33465c}
#v-avgpro .avp-classic-link{font-size:11px;color:#ffe4a1;text-decoration:underline;cursor:pointer;background:0;border:0;font-family:inherit;padding:0;margin-right:6px}
`;
  document.head.appendChild(st);

  const sec = document.createElement('section');
  sec.id = 'v-avgpro';
  sec.className = 'view';
  sec.innerHTML = `
<div class="avp-hero">
  <h2>استودیو جامع مشاوره و مهندسی ضرایب میانگین بانک شهر</h2>
  <p>پاسخ حرفه‌ای، عددی و ۱۰۰٪ مستند به تمام سؤالات مشتری: مقایسه هم‌زمان <b>جداول ۱ تا ۷، همدلی شهر (تایپ ۸۲۴) و بسته کارکنان (۸۸۲۳۴۳)</b>، کشف <b>بهترین استراتژی با نرخ تمام‌شده واقعی (IRR + هزینه فرصت خواب پول)</b>، نقشه حرارتی کلیک‌پذیر، تقسیم هوشمند سپرده بدون دوبارشماری، کنترل خودکار ضوابط (بند ۲۴ سقف ۴× و ماده ۱۸۶) و تولید متن آماده مشاوره.</p>
  <div class="avp-badges">
    <button type="button" class="avp-chip" data-preset="corp">نمونه حقوقی (معدل ۲۵ / هدف ۶۰)</button>
    <button type="button" class="avp-chip" data-preset="real">نمونه حقیقی (معدل ۴ / هدف ۴)</button>
    <button type="button" class="avp-chip" data-preset="ham">نمونه همدلی شهر (معدل ۱۵ / هدف ۵)</button>
    <button type="button" class="avp-chip" data-preset="loadForm">بارگذاری از فرم مشاوره فعال</button>
    <button type="button" class="avp-classic-link" id="avpOpenClassic">باز کردن نسخه ساده قبلی</button>
  </div>
</div>

<div class="avp-card" style="padding:12px 14px">
  <div class="avp-grid">
    <div class="avp-fg"><label>نام مشتری (برای متن مشاوره)</label><input id="avpName" class="avp-in" placeholder="مثلاً شرکت افق نو / آقای رضایی" value="شرکت نمونه افق"></div>
    <div class="avp-fg"><label>نوع مشتری</label><select id="avpPtype" class="avp-sel"><option value="legal">حقوقی (شرکت/سازمان)</option><option value="real">حقیقی</option></select></div>
    <div class="avp-fg"><label>بخش / وضعیت</label><select id="avpSector" class="avp-sel"><option value="production">تولیدی / صنعتی</option><option value="trade">بازرگانی / خدماتی</option><option value="muni">شهرداری / وابسته</option><option value="other">سایر</option></select></div>
    <div class="avp-fg"><label>میانگین موجود/برنامه‌ریزی (میلیارد ریال)</label><input id="avpAvg" class="avp-in" type="number" step="0.5" value="25"></div>
    <div class="avp-fg"><label>مبلغ تسهیلات هدف (۰ = حداکثر سقف)</label><input id="avpLoan" class="avp-in" type="number" step="0.5" value="60"></div>
    <div class="avp-fg"><label>سقف قسط ماهانه (۰ = بدون محدودیت)</label><input id="avpMaxPay" class="avp-in" type="number" step="0.5" value="0"></div>
    <div class="avp-fg"><label>حداکثر دوره معدل‌گیری (k ماه)</label><select id="avpMaxK" class="avp-sel">${[1,2,3,4,5,6,7,8,9,10,11,12].map(x=>`<option value="${x}"${x===6?' selected':''}>تا ${fa(x)} ماه</option>`).join('')}</select></div>
    <div class="avp-fg"><label>نرخ هزینه فرصت پول مشتری (٪ سالانه)</label><input id="avpOpp" class="avp-in" type="number" step="0.5" value="20"></div>
    <div class="avp-fg"><label>نوع سپرده مجاز</label><select id="avpDep" class="avp-sel"><option value="any">همه (جاری + کوتاه‌مدت ۵٪)</option><option value="st5">فقط کوتاه‌مدت ۵٪</option><option value="cur">فقط قرض‌الحسنه جاری</option></select></div>
    <div class="avp-fg"><label>وضعیت خواب معدل</label><select id="avpBuild" class="avp-sel"><option value="0">معدل از قبل موجود است</option><option value="1">مشتری تازه می‌خواهد بسازد (IRR با خواب)</option></select></div>
    <div class="avp-fg"><label>اولویت مشاوره</label><select id="avpGoal" class="avp-sel"><option value="balanced">متوازن (هزینه + سرعت + ضریب)</option><option value="lowest_cost">کمترین هزینه اقتصادی (سود+خواب)</option><option value="best_cap">بیشترین سقف / کمترین معدل لازم</option><option value="lowest_installment">سبک‌ترین فشار اقساط</option><option value="fastest_k">سریع‌ترین دسترسی (حداقل k)</option></select></div>
    <div class="avp-fg"><label>حقوق واریزی ماهانه / فروش سالانه (میلیارد)</label><div style="display:flex;gap:4px"><input id="avpPay" class="avp-in" type="number" step="1" placeholder="حقوق" value="100"><input id="avpSales" class="avp-in" type="number" step="10" placeholder="فروش" value="300"></div></div>
  </div>
</div>

<div class="avp-tabs">
  <button type="button" class="avp-tab on" data-avpt="opt">۱. مشاور هوشمند (۳ پیشنهاد)</button>
  <button type="button" class="avp-tab" data-avpt="hm">۲. نقشه حرارتی ۷ جدول</button>
  <button type="button" class="avp-tab" data-avpt="irr">۳. خواب پول، IRR و برنامه رشد</button>
  <button type="button" class="avp-tab" data-avpt="bnd">۴. تقسیم سپرده و بسته‌بندی</button>
  <button type="button" class="avp-tab" data-avpt="cmp">۵. ضوابط و انتقال امتیاز</button>
  <button type="button" class="avp-tab" data-avpt="msg">۶. متن آماده مشاوره و اعتراض‌ها</button>
</div>

<div class="avp-panel on" id="avp-p-opt"></div>
<div class="avp-panel" id="avp-p-hm"></div>
<div class="avp-panel" id="avp-p-irr"></div>
<div class="avp-panel" id="avp-p-bnd"></div>
<div class="avp-panel" id="avp-p-cmp"></div>
<div class="avp-panel" id="avp-p-msg"></div>
`;
  screen.appendChild(sec);

  if(typeof TITLES !== 'undefined' && TITLES) TITLES.avgpro = ['مشاوره ضرایب میانگین', 'مقایسه هوشمند جداول ۱–۷، همدلی، IRR و بسته‌بندی'];
  else if(root.TITLES) root.TITLES.avgpro = ['مشاوره ضرایب میانگین', 'مقایسه هوشمند جداول ۱–۷، همدلی، IRR و بسته‌بندی'];

  // افزودن به منوی کناری
  const nav = document.querySelector('.nav');
  if(nav){
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.go = 'avgpro'; b.textContent = 'مشاوره ضرایب میانگین';
    b.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('avgpro', false); };
    const pt = nav.querySelector('button[data-go="protools"]');
    if(pt) pt.after(b); else nav.prepend(b);
  }
  // افزودن کارت ویژه در صفحه یکپارچه (#v-unified)
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){
    const card = document.createElement('button');
    card.className = 'uni-card';
    card.style.borderColor = '#A50F1E';
    card.style.background = '#fdf4f5';
    card.innerHTML = '<b>استودیو حرفه‌ای ضرایب میانگین</b><small>مقایسه هوشمند جداول ۱ تا ۷ + همدلی + بسته کارکنان، هزینه فرصت/IRR، نقشه حرارتی، تقسیم سپرده و متن مشاوره مشتری</small>';
    card.onclick = () => goView('avgpro');
    uniGrid.prepend(card);
  }
  // ارتقای خودکار ورودی «ضرایب میانگین» در فهرست TOOLS (با حفظ مسیر نسخه کلاسیک)
  if(typeof openTool === 'function' && !openTool._avgProHook){
    const _origOpenTool = openTool;
    const wrappedOpen = function(id, classicFlag){
      if(id === 'avgtab' && !classicFlag){
        try { loadFromFormIfSet(); } catch(e){}
        goView('avgpro', true);
        return;
      }
      return _origOpenTool.apply(this, arguments);
    };
    wrappedOpen._avgProHook = 1;
    root.openTool = wrappedOpen;
    try { openTool = wrappedOpen; } catch(e){}
    const oldClassicBtn = sec.querySelector('#avpOpenClassic');
    if(oldClassicBtn) oldClassicBtn.onclick = () => _origOpenTool('avgtab');
  }
  // ارتقای توضیح کارت avgtab در فهرست ابزارها
  if(typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)){
    const t = TOOLS.find(x => x.id === 'avgtab');
    if(t){
      t.t = 'استودیو جامع ضرایب میانگین (جداول ۱–۷ + همدلی + IRR)';
      t.d = 'مقایسه هوشمند همه جداول، نرخ تمام‌شده واقعی با خواب پول، نقشه حرارتی، تقسیم سپرده، ضوابط انتقال و متن آماده مشاوره مشتری';
    }
  }

  // ---------- وضعیت مشترک ----------
  let hmKind = 'inst', hmDep = 'cur', hmMode = 'cap', hmOpt = 'end';
  let hmSelected = null;

  function getInp(){
    return {
      custName: sec.querySelector('#avpName').value.trim(),
      ptype: sec.querySelector('#avpPtype').value,
      sector: sec.querySelector('#avpSector').value,
      avgAmt: toNum(sec.querySelector('#avpAvg').value, 0),
      targetLoan: toNum(sec.querySelector('#avpLoan').value, 0),
      maxInstallment: toNum(sec.querySelector('#avpMaxPay').value, 0),
      maxK: toNum(sec.querySelector('#avpMaxK').value, 6),
      oppRate: toNum(sec.querySelector('#avpOpp').value, 20),
      dep: sec.querySelector('#avpDep').value,
      buildUp: sec.querySelector('#avpBuild').value === '1',
      goal: sec.querySelector('#avpGoal').value,
      payroll: toNum(sec.querySelector('#avpPay').value, 0),
      sales: toNum(sec.querySelector('#avpSales').value, 0)
    };
  }
  function loadFromFormIfSet(){
    if(typeof readForm !== 'function') return;
    const f = readForm();
    if(!f) return;
    if(f.cust) sec.querySelector('#avpName').value = f.cust;
    if(f.ptype) sec.querySelector('#avpPtype').value = f.ptype;
    if(f.sector) sec.querySelector('#avpSector').value = f.sector;
    if(f.avgAmt > 0) sec.querySelector('#avpAvg').value = f.avgAmt;
    if(f.amount > 0) sec.querySelector('#avpLoan').value = f.amount;
    if(f.avgK > 0) sec.querySelector('#avpMaxK').value = Math.max(3, f.avgK);
    if(f.payroll > 0) sec.querySelector('#avpPay').value = f.payroll;
    if(f.sales > 0) sec.querySelector('#avpSales').value = f.sales;
  }

  // ---------- تب ۱: مشاور هوشمند (۳ پیشنهاد + نمودار مقایسه + جدول رتبه‌بندی) ----------
  function renderOpt(inp, evalRes){
    const p = sec.querySelector('#avp-p-opt');
    const winHtml = evalRes.winners.map(w => {
      const o = w.opt;
      return `<div class="avp-win" style="border-top:4px solid ${w.color}">
        <span class="avp-wtag" style="background:${w.color}">${esc(w.tag)}</span>
        <h4>${esc(o.label)}</h4>
        <div class="avp-wbig">${inp.targetLoan > 0 ? bn(o.avgUsed) : bn(o.cap)}</div>
        <small><b>${inp.targetLoan > 0 ? 'معدل لازم برای مبلغ هدف' : 'حداکثر سقف تسهیلات'}</b> • ${esc(o.depLabel)} • دوره معدل ${fa(o.k)} ماهه</small>
        <small>ضریب اسمی <b>${num(o.nomCoef,2)}</b> / مؤثر <b>${num(o.effCoef,2)}</b>${o.cappedBy4x ? ' <span class="avp-bdg" style="background:#fdecec;color:#9b1c1c">برش سقف ۴×</span>' : ''}</small>
        <small>${esc(o.payLabel)}</small>
        <small>سود اسمی: ${bn(o.totalInterest)}${inp.buildUp ? ` | هزینه فرصت خواب: ${bn(o.oppCost)}` : ''} | <b>نرخ اقتصادی (IRR): ${num(o.allInEAR,1)}٪</b></small>
        <small style="color:#5c6f82">${esc(w.why)} — ${esc(o.src)}</small>
      </div>`;
    }).join('');

    const rescueHtml = (!evalRes.exactMatch && evalRes.rescue.length)
      ? `<div class="avp-note warn"><b>هیچ گزینه‌ای دقیقاً همه محدودیت‌های شما را هم‌زمان پوشش نداد! نزدیک‌ترین مسیرهای اصلاحی:</b><br>` +
        evalRes.rescue.map(r => `• <b>${esc(r.opt.label)} (${esc(r.opt.depLabel)}، معدل ${fa(r.opt.k)} ماه)</b>: ${r.fixes.map(esc).join('؛ ')}`).join('<br>') + `</div>`
      : '';

    // نمودار SVG مقایسه ۱۰ گزینه برتر: محور X = نرخ تمام‌شده (IRR)، محور Y = معدل لازم یا سقف
    const top10 = evalRes.ranked.slice(0, 10);
    const W = 600, H = 195, pl = 44, pr = 18, pt = 22, pb = 34;
    const maxVal = Math.max(...top10.map(x => inp.targetLoan > 0 ? x.needAvg : x.cap), 1);
    const bw = (W - pl - pr) / Math.max(1, top10.length);
    const bars = top10.map((x, i) => {
      const val = inp.targetLoan > 0 ? x.needAvg : x.cap;
      const bh = (val / maxVal) * (H - pt - pb);
      const col = x.kind === 'ham' ? '#C9A24B' : x.dep === 'st5' ? '#0E8C6B' : '#1F5F8B';
      const xp = pl + i * bw + 4;
      return `<rect x="${xp}" y="${H - pb - bh}" width="${Math.max(8, bw - 8)}" height="${bh}" fill="${col}" rx="4" opacity="${x.feasible?1:.45}"/>
        <text x="${xp + (bw - 8)/2}" y="${H - pb - bh - 4}" font-size="9" text-anchor="middle" fill="#1B2232">${num(val,1)}</text>
        <text x="${xp + (bw - 8)/2}" y="${H - 18}" font-size="8.5" text-anchor="middle" fill="#475569">${x.kind==='ham'?'همدلی':x.kind==='bul'?'یکجا':x.kind==='wc'?'گردش':x.kind==='dein'?'دین':'اقساط'}${x.n}</text>
        <text x="${xp + (bw - 8)/2}" y="${H - 7}" font-size="8" text-anchor="middle" fill="#64748b">k=${x.k}</text>`;
    }).join('');

    p.innerHTML = `
<div class="avp-card">
  <h3><span>بهترین راهکارهای انتخاب‌شده برای ${esc(inp.custName || 'مشتری')}</span>
  <span class="avp-bdg" style="background:#e8f1fb;color:#1B2232">${fa(evalRes.totalEvaluated)} سناریو بررسی شد (${fa(evalRes.feasibleCount)} منطبق)</span></h3>
  ${rescueHtml}
  <div class="avp-win-grid">${winHtml}</div>
  <svg class="avp-svg" viewBox="0 0 ${W} ${H}">
    <text x="${pl}" y="13" font-size="10" fill="#334155">مقایسه ۱۰ گزینه برتر — محور عمودی: ${inp.targetLoan > 0 ? 'معدل لازم (کمتر بهتر)' : 'سقف تسهیلات (بیشتر بهتر)'} | آبی: جاری | سبز: کوتاه‌مدت ۵٪ | طلایی: همدلی شهر</text>
    ${bars}
  </svg>
  <div class="avp-btns">
    <button type="button" class="avp-btn" id="avpApplyTop">اعمال پیشنهاد اول در فرم مشاوره پرونده</button>
    <button type="button" class="avp-btn sec" id="avpExportCsv">دانلود جدول مقایسه (CSV اکسل)</button>
  </div>
</div>
<div class="avp-card">
  <h3><span>جدول رتبه‌بندی کامل گزینه‌ها (${fa(evalRes.ranked.length)} سطر برتر)</span></h3>
  <div class="avp-tbl-wrap"><table class="avp-tbl">
    <thead><tr><th>#</th><th>طرح / روش</th><th>سپرده</th><th>k</th><th>ضریب اسمی / مؤثر</th><th>سقف با معدل فعلی</th><th>معدل لازم</th><th>پرداخت دوره‌ای</th><th>سود کل</th><th>IRR اقتصادی</th><th>وضعیت</th></tr></thead>
    <tbody>${evalRes.ranked.map((o, i) => `<tr class="${o.feasible ? 'avp-ok' : 'avp-no'}">
      <td>${fa(i + 1)}</td>
      <td><b>${esc(o.label)}</b>${o.cappedBy4x ? ' <span class="avp-bdg" style="background:#fdecec;color:#9b1c1c">سقف ۴×</span>' : ''}</td>
      <td>${esc(o.depLabel)}</td><td>${fa(o.k)}</td>
      <td>${num(o.nomCoef,2)} / <b>${num(o.effCoef,2)}</b></td>
      <td>${bn(o.cap)}</td><td>${bn(o.needAvg)}</td><td><small>${esc(o.payLabel)}</small></td>
      <td>${bn(o.totalInterest)}</td><td><b>${num(o.allInEAR,1)}٪</b></td>
      <td>${o.feasible ? '<span class="avp-bdg" style="background:#e6f6ee;color:#0f6d43">منطبق ✓</span>' : `<span class="avp-bdg" style="background:#fdecec;color:#9b1c1c">${o.meetsAvg ? 'فشار قسط' : 'کسری '+num(o.avgGap,1)}</span>`}</td>
    </tr>`).join('')}</tbody>
  </table></div>
</div>`;
    const applyBtn = p.querySelector('#avpApplyTop');
    if(applyBtn) applyBtn.onclick = () => {
      const w = evalRes.winners[0]; if(!w) return;
      if(typeof writeForm === 'function' && typeof readForm === 'function'){
        const f = readForm();
        writeForm(Object.assign(f, {
          avgAmt: w.opt.avgUsed > 0 ? w.opt.avgUsed : inp.avgAmt,
          avgK: w.opt.k, avgDep: w.opt.dep === 'st5' ? 'st5' : 'cur',
          avg: w.opt.k >= 3 ? 'ge3' : 'lt3', prefTerm: w.opt.n,
          amount: inp.targetLoan > 0 ? inp.targetLoan : w.opt.cap
        }));
        if(typeof toast === 'function') toast('پیشنهاد بهینه در فرم مشاوره ثبت شد ✓');
        if(typeof step === 'function'){ goView('consult'); step(2); }
      }
    };
    const csvBtn = p.querySelector('#avpExportCsv');
    if(csvBtn) csvBtn.onclick = () => {
      const hdr = 'Rank,Label,Deposit,k,TermMonths,NominalCoef,EffectiveCoef,Capped4x,CapBn,NeedAvgBn,RatePct,TotalInterestBn,OppCostBn,AllInEARPct,Feasible';
      const rows = evalRes.ranked.map((o, i) => [i+1, `"${o.label}"`, `"${o.depLabel}"`, o.k, o.n, o.nomCoef, o.effCoef, o.cappedBy4x, o.cap, o.needAvg, o.ratePct, o.totalInterest, o.oppCost, o.allInEAR, o.feasible].join(','));
      dlFile('shahr_avg_coef_comparison.csv', '\uFEFF' + [hdr, ...rows].join('\n'), 'text/csv;charset=utf-8');
    };
  }

  // ---------- تب ۲: نقشه حرارتی کلیک‌پذیر ۷ جدول + همدلی شهر ----------
  function renderHeatmap(inp){
    const p = sec.querySelector('#avp-p-hm');
    const av = getAVT();
    const depChoices = hmKind === 'ham' ? [['h824','سپرده ویژه همدلی (۸۲۴)']] : [['cur','قرض‌الحسنه جاری'],['st5','کوتاه‌مدت ۵٪']];
    if(hmKind !== 'ham' && hmDep === 'h824') hmDep = 'cur';
    if(hmKind === 'ham') hmDep = 'h824';
    const dUse = hmKind === 'ham' ? 'h824' : hmDep;
    let ns = [];
    if(hmKind === 'ham') ns = Object.keys(getHAM()).map(Number).sort((a,b)=>a-b);
    else if(av){
      const T = hmKind === 'wc' ? av.t7[dUse] : av[({ inst:{cur:'t1',st5:'t2'}, bul:{cur:'t3',st5:'t4'}, dein:{cur:'t5',st5:'t6'} }[hmKind])[dUse]];
      if(T) ns = Object.keys(T).map(Number).sort((a,b)=>a-b);
    }
    let optOpts = [];
    if(av && (hmKind === 'bul' || hmKind === 'wc')){
      const T = hmKind === 'wc' ? av.t7[dUse] : av[hmKind === 'bul' ? (dUse === 'st5' ? 't4' : 't3') : 't1'];
      if(T && T[ns[0]]) optOpts = Object.keys(T[ns[0]]);
      if(optOpts.length && !optOpts.includes(hmOpt)) hmOpt = optOpts[0];
    }

    const ks = hmKind === 'ham' ? [1] : [1,2,3,4,5,6,7,8,9,10,11,12];
    const vals = [];
    const matrix = ns.map(n => {
      const cells = ks.map(k => {
        const r = ENGINE.lookupCoef(hmKind, dUse, k, n, hmOpt);
        if(!r) return null;
        const capObj = hmKind === 'ham' ? { cap: inp.avgAmt * r.v, effCoef: r.v, capped:false } : ENGINE.applyCapRule(inp.avgAmt || 1, r.v);
        const needA = inp.targetLoan > 0 ? (hmKind === 'ham' ? inp.targetLoan / r.v : ENGINE.calcNeedAvg(inp.targetLoan, r.v)) : 0;
        const metric = hmMode === 'need' ? needA : (hmMode === 'cap' ? capObj.cap : r.v);
        vals.push(metric);
        return { n, k, r, capObj, needA, metric };
      });
      return { n, cells };
    });
    const mn = Math.min(...vals, 0), mx = Math.max(...vals, 1);
    const colorOf = (val, okTarget) => {
      if(hmMode === 'need' && inp.avgAmt > 0){
        return val <= inp.avgAmt + 1e-9 ? '#dcfce7' : val <= inp.avgAmt * 1.4 ? '#fef3c7' : '#fee2e2';
      }
      if(hmMode === 'cap' && inp.targetLoan > 0){
        return okTarget ? '#bbf7d0' : '#fee2e2';
      }
      const t = (val - mn) / Math.max(1e-6, mx - mn);
      const hue = 205 - t * 145;
      return `hsl(${hue.toFixed(0)}, 68%, ${(94 - t * 24).toFixed(0)}%)`;
    };

    const headCols = ks.map(k => `<th>${hmKind === 'ham' ? 'معدل ماهانه' : fa(k) + ' ماهه'}</th>`).join('');
    const bodyRows = matrix.map(row => `<tr><th>${fa(row.n)} ماه${hmKind === 'dein' ? ' سررسید' : ''}</th>` + row.cells.map(c => {
      if(!c) return '<td>—</td>';
      const hit = inp.targetLoan > 0 && c.capObj.cap >= inp.targetLoan - 1e-9;
      const bg = colorOf(c.metric, hit);
      const txt = hmMode === 'coef' ? num(c.r.v, 2) + (c.capObj.capped && inp.avgAmt > 0 ? '*' : '') : num(c.metric, 1);
      return `<td class="avp-cell" style="background:${bg}" data-n="${c.n}" data-k="${c.k}" title="ضریب اسمی ${num(c.r.v,2)} | سقف ${bn(c.capObj.cap)}">${txt}</td>`;
    }).join('') + '</tr>').join('');

    const selHtml = hmSelected ? (() => {
      const r = ENGINE.lookupCoef(hmKind, dUse, hmSelected.k, hmSelected.n, hmOpt);
      if(!r) return '';
      const L = inp.targetLoan > 0 ? inp.targetLoan : (hmKind === 'ham' ? inp.avgAmt * r.v : ENGINE.applyCapRule(inp.avgAmt, r.v).cap);
      const Aused = inp.targetLoan > 0 ? (hmKind === 'ham' ? L / r.v : ENGINE.calcNeedAvg(L, r.v)) : inp.avgAmt;
      const cf = ENGINE.buildOptionCashFlows({ kind: hmKind, n: r.n, k: r.k, opt: hmOpt, ratePct: r.ratePct, depRate: dUse === 'st5' ? 5 : 0, oppRate: inp.oppRate, loan: L, avgUsed: Aused, buildUp: inp.buildUp });
      return `<div class="avp-note ok"><b>سلول انتخاب‌شده:</b> ${esc(T_META[hmKind].label)} ${fa(r.n)} ماهه، معدل ${fa(r.k)} ماهه (${esc(DEP_META[dUse].short)}) — <b>ضریب جدول: ${num(r.v,2)}</b> | مبلغ: <b>${bn(L)}</b> | معدل لازم: <b>${bn(Aused)}</b> | کل سود: <b>${bn(cf.totalInterest)}</b> | نرخ تمام‌شده اقتصادی (IRR): <b>${num(cf.allInEAR,1)}٪</b></div>`;
    })() : `<div class="avp-sub" style="margin-top:8px">برای مشاهده جزئیات کامل، قسط و IRR روی هر خانه جدول کلیک کنید. علامت <b>*</b> یعنی ضریب به دلیل بند ۲۴ (سقف ۴× بالای ۱۰ میلیارد) برش می‌خورد.</div>`;

    p.innerHTML = `<div class="avp-card">
      <h3><span>نقشه حرارتی تعاملی جداول ۱ تا ۷ ضرایب + همدلی شهر</span><span class="avp-bdg" style="background:#f1f5f9;color:#1B2232">جدول ${fa(T_META[hmKind][dUse === 'st5' ? 'st5No' : 'curNo'])}</span></h3>
      <div class="avp-grid">
        <div class="avp-fg"><label>جدول / روش</label><select id="hmKindSel" class="avp-sel">
          <option value="inst"${hmKind==='inst'?' selected':''}>اقساط ماهانه (جدول ۱ و ۲)</option>
          <option value="bul"${hmKind==='bul'?' selected':''}>یکجا در سررسید (جدول ۳ و ۴)</option>
          <option value="wc"${hmKind==='wc'?' selected':''}>سرمایه در گردش دوره‌ای (جدول ۷)</option>
          <option value="dein"${hmKind==='dein'?' selected':''}>خرید دین (جدول ۵ و ۶)</option>
          <option value="ham"${hmKind==='ham'?' selected':''}>همدلی شهر — تایپ ۸۲۴</option>
        </select></div>
        <div class="avp-fg"><label>نوع سپرده</label><select id="hmDepSel" class="avp-sel">${depChoices.map(x=>`<option value="${x[0]}"${x[0]===dUse?' selected':''}>${x[1]}</option>`).join('')}</select></div>
        ${optOpts.length ? `<div class="avp-fg"><label>${hmKind==='bul'?'تناوب سود':'فاصله اقساط'}</label><select id="hmOptSel" class="avp-sel">${optOpts.map(o=>`<option value="${o}"${o===hmOpt?' selected':''}>${hmKind==='bul'?(FR_LABEL[o]||o):'هر '+fa(o)+' ماه'}</option>`).join('')}</select></div>` : ''}
        <div class="avp-fg"><label>مقدار نمایشی در خانه‌ها</label><select id="hmModeSel" class="avp-sel">
          <option value="coef"${hmMode==='coef'?' selected':''}>ضریب جدول (نسبت تسهیلات به معدل)</option>
          <option value="cap"${hmMode==='cap'?' selected':''}>سقف تسهیلات با معدل فعلی (${num(inp.avgAmt,1)})</option>
          <option value="need"${hmMode==='need'?' selected':''}>معدل لازم برای هدف (${num(inp.targetLoan,1)})</option>
        </select></div>
      </div>
      <div class="avp-tbl-wrap"><table class="avp-tbl avp-hm"><thead><tr><th>مدت</th>${headCols}</tr></thead><tbody>${bodyRows}</tbody></table></div>
      ${selHtml}
    </div>`;
    p.querySelector('#hmKindSel').onchange = e => { hmKind = e.target.value; hmSelected = null; renderHeatmap(getInp()); };
    p.querySelector('#hmDepSel').onchange = e => { hmDep = e.target.value; hmSelected = null; renderHeatmap(getInp()); };
    const ho = p.querySelector('#hmOptSel'); if(ho) ho.onchange = e => { hmOpt = e.target.value; hmSelected = null; renderHeatmap(getInp()); };
    p.querySelector('#hmModeSel').onchange = e => { hmMode = e.target.value; renderHeatmap(getInp()); };
    p.querySelectorAll('td.avp-cell').forEach(td => td.onclick = () => { hmSelected = { n:+td.dataset.n, k:+td.dataset.k }; renderHeatmap(getInp()); });
  }

  // ---------- تب ۳: مقایسه هزینه خواب پول/IRR + شبیه‌ساز رشد سپرده تا باز شدن وام ----------
  let bCur = 10, bAdd = 6, bK = 3, bTerm = 12, bKind = 'inst', bDep = 'st5';
  function renderIRR(inp){
    const p = sec.querySelector('#avp-p-irr');
    const L = Math.max(1, inp.targetLoan > 0 ? inp.targetLoan : inp.avgAmt);
    const cmp = ENGINE.compareDepositStrategies({ loanAmt: L, term: bTerm, k: bK, oppRate: inp.oppRate, buildUp: true });
    const sim = ENGINE.simulateBuildUp({ curBal: bCur, monthlyAdd: bAdd, targetLoan: L, kind: bKind, dep: bDep, term: bTerm, k: bK, horizon: 18 });

    // نمودار میله‌ای مقایسه هزینه اقتصادی (سود + هزینه فرصت)
    const W = 580, H = 180, pl = 42, pb = 28;
    const maxC = Math.max(...cmp.strategies.map(s => s.econCost), 1);
    const bw = (W - pl - 20) / cmp.strategies.length;
    const cBars = cmp.strategies.map((s, i) => {
      const x = pl + i * bw + 14;
      const w = Math.max(22, bw - 28);
      const ih = (s.totalInterest / maxC) * (H - pb - 30);
      const oh = (s.oppCost / maxC) * (H - pb - 30);
      return `<rect x="${x}" y="${H - pb - ih}" width="${w}" height="${ih}" fill="${s.color}"/>
        <rect x="${x}" y="${H - pb - ih - oh}" width="${w}" height="${oh}" fill="#e11d48" opacity="0.72"/>
        <text x="${x + w/2}" y="${H - pb - ih - oh - 4}" font-size="9.5" text-anchor="middle" fill="#1B2232">${num(s.econCost,1)}</text>
        <text x="${x + w/2}" y="${H - 10}" font-size="9.5" text-anchor="middle" fill="#334155">${s.id==='cur'?'جاری':s.id==='st5'?'کوتاه ۵٪':s.id==='ham'?'همدلی':'مرجع ۲۳٪'}</text>`;
    }).join('');

    // نمودار منحنی ساخت معدل تا رسیدن به مبلغ هدف
    const W2 = 580, H2 = 185, pl2 = 42, pb2 = 24, pt2 = 18;
    const maxY = Math.max(...sim.rows.map(r => r.cap), L, 1);
    const xOf = i => pl2 + (i / Math.max(1, sim.rows.length - 1)) * (W2 - pl2 - 18);
    const yOf = v => pt2 + (1 - v / maxY) * (H2 - pt2 - pb2);
    const polyCap = sim.rows.map((r, i) => `${xOf(i)},${yOf(r.cap)}`).join(' ');
    const targetY = yOf(L);

    p.innerHTML = `<div class="avp-card">
      <h3><span>مقایسه اقتصادی واقعی (سود اسمی + هزینه فرصت خواب سپرده)</span><span class="avp-bdg" style="background:#fff4d9;color:#734800">هدف: ${bn(L)} | نرخ فرصت ${fa(inp.oppRate)}٪</span></h3>
      <div class="avp-tbl-wrap"><table class="avp-tbl"><thead><tr><th>استراتژی</th><th>سپرده لازم</th><th>قسط ماهانه</th><th>سود/کارمزد</th><th>هزینه فرصت خواب</th><th>هزینه اقتصادی کل</th><th>IRR واقعی</th></tr></thead>
      <tbody>${cmp.strategies.map(s => `<tr class="${s.id===cmp.bestId?'avp-ok':''}"><td><b>${esc(s.title)}</b>${s.id===cmp.bestId?' <span class="avp-bdg" style="background:#0E8C6B;color:#fff">بهترین</span>':''}</td><td>${s.avg?bn(s.avg):'۰'}</td><td>${bn(s.payment)}</td><td>${bn(s.totalInterest)}</td><td>${bn(s.oppCost)}</td><td><b>${bn(s.econCost)}</b></td><td><b>${num(s.allInEAR,1)}٪</b></td></tr>`).join('')}</tbody></table></div>
      <svg class="avp-svg" viewBox="0 0 ${W} ${H}">
        <text x="${pl}" y="13" font-size="10" fill="#334155">ستون رنگی: سود/کارمزد تسهیلات | بخش قرمز: هزینه فرصت خواب پول در دوره معدل‌گیری (میلیارد ریال)</text>${cBars}
      </svg>
      ${cmp.breakEvenMsg ? `<div class="avp-note ok">${esc(cmp.breakEvenMsg)}</div>` : ''}
      ${cmp.hamNote ? `<div class="avp-note warn">${esc(cmp.hamNote)}</div>` : ''}
    </div>

    <div class="avp-card">
      <h3><span>شبیه‌ساز ساخت معدل ماه‌به‌ماه (دقیقاً کی وام هدف باز می‌شود؟)</span></h3>
      <div class="avp-grid">
        <div class="avp-fg"><label>موجودی فعلی ماه ۱ (میلیارد)</label><input id="simCur" class="avp-in" type="number" step="1" value="${bCur}"></div>
        <div class="avp-fg"><label>افزایش موجودی هر ماه</label><input id="simAdd" class="avp-in" type="number" step="0.5" value="${bAdd}"></div>
        <div class="avp-fg"><label>نوع سپرده</label><select id="simDep" class="avp-sel"><option value="st5"${bDep==='st5'?' selected':''}>کوتاه‌مدت ۵٪</option><option value="cur"${bDep==='cur'?' selected':''}>جاری</option></select></div>
        <div class="avp-fg"><label>روش / جدول</label><select id="simKind" class="avp-sel"><option value="inst"${bKind==='inst'?' selected':''}>اقساط ماهانه</option><option value="wc"${bKind==='wc'?' selected':''}>سرمایه در گردش</option><option value="ham"${bKind==='ham'?' selected':''}>همدلی شهر</option></select></div>
        <div class="avp-fg"><label>مدت تسهیلات (ماه)</label><select id="simTerm" class="avp-sel">${[6,12,18,24,36,48].map(x=>`<option value="${x}"${x===bTerm?' selected':''}>${fa(x)} ماه</option>`).join('')}</select></div>
        <div class="avp-fg"><label>دوره معدل‌گیری (k ماه)</label><select id="simK" class="avp-sel">${[1,2,3,4,6,12].map(x=>`<option value="${x}"${x===bK?' selected':''}>${fa(x)} ماه</option>`).join('')}</select></div>
      </div>
      <div class="avp-note ${sim.unlockMonth ? 'ok' : 'warn'}">${sim.unlockMonth ? `<b>زمان دستیابی:</b> با این برنامه واریز، در <b>ماه ${fa(sim.unlockMonth)}</b> سقف تسهیلات به مبلغ هدف (${bn(L)}) می‌رسد (معدل لازم: ${bn(sim.needAvg)} با ضریب ${num(sim.coef,2)}).` : `در افق ۱۸ ماه آینده هنوز به معدل لازم (${bn(sim.needAvg || 0)}) نمی‌رسد؛ موجودی اولیه یا واریز ماهانه را افزایش دهید یا مدت بازپرداخت را تغییر دهید.`}</div>
      <svg class="avp-svg" viewBox="0 0 ${W2} ${H2}">
        <line x1="${pl2}" y1="${targetY}" x2="${W2-18}" y2="${targetY}" stroke="#A50F1E" stroke-dasharray="5 3" stroke-width="1.5"/>
        <text x="${W2-20}" y="${Math.max(12, targetY - 4)}" font-size="9.5" text-anchor="end" fill="#A50F1E">هدف: ${num(L,1)}</text>
        <polyline fill="none" stroke="#0E8C6B" stroke-width="2.5" points="${polyCap}"/>
        ${sim.rows.map((r,i) => `<circle cx="${xOf(i)}" cy="${yOf(r.cap)}" r="${r.unlocked?4:2.5}" fill="${r.unlocked?'#0E8C6B':'#64748b'}"/>${i%2===0?`<text x="${xOf(i)}" y="${H2-7}" font-size="8.5" text-anchor="middle" fill="#475569">م${fa(r.month)}</text>`:''}`).join('')}
      </svg>
    </div>`;

    p.querySelector('#simCur').oninput = e => { bCur = toNum(e.target.value, 0); renderIRR(getInp()); };
    p.querySelector('#simAdd').oninput = e => { bAdd = toNum(e.target.value, 0); renderIRR(getInp()); };
    p.querySelector('#simDep').onchange = e => { bDep = e.target.value; renderIRR(getInp()); };
    p.querySelector('#simKind').onchange = e => { bKind = e.target.value; renderIRR(getInp()); };
    p.querySelector('#simTerm').onchange = e => { bTerm = +e.target.value; renderIRR(getInp()); };
    p.querySelector('#simK').onchange = e => { bK = +e.target.value; renderIRR(getInp()); };
  }

  // ---------- تب ۴: تقسیم هوشمند سپرده و بسته‌بندی چندمحصولی (بدون دوبارشماری) ----------
  let bndMain = 30, bndLvl = 0, bndDigi = false, bndChqTxt = '10,60\n8,90\n5,45';
  function renderBundle(inp){
    const p = sec.querySelector('#avp-p-bnd');
    const cheques = bndChqTxt.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const a = l.split(/[,،\s]+/); return { amt: toNum(a[0], 0), days: toNum(a[1], 0) };
    });
    const b = ENGINE.buildBundleStrategy({
      totalAvg: inp.avgAmt, mainLoan: bndMain, dep: inp.dep === 'cur' ? 'cur' : 'st5',
      k: inp.maxK, term: 12, sales: inp.sales, payroll: inp.payroll,
      staffLvl: bndLvl, staffDigi: bndDigi, ptype: inp.ptype, sector: inp.sector, cheques
    });
    const wMain = b.totalAvg > 0 ? Math.min(100, (b.mainUsedAvg / b.totalAvg) * 100) : 0;
    const wDein = b.totalAvg > 0 ? Math.min(100 - wMain, (b.deinUsedAvg / b.totalAvg) * 100) : 0;
    const wFree = Math.max(0, 100 - wMain - wDein);

    p.innerHTML = `<div class="avp-card">
      <h3><span>تقسیم هوشمند سپرده و بسته‌بندی یکپارچه (بدون دوبارشماری اولویت معدل!)</span><span class="avp-bdg" style="background:#eef2ff;color:#3730a3">کل معدل: ${bn(b.totalAvg)}</span></h3>
      <div class="avp-grid">
        <div class="avp-fg"><label>تسهیلات اصلی تخصیص‌یافته (میلیارد)</label><input id="bndMain" class="avp-in" type="number" step="1" value="${bndMain}"></div>
        <div class="avp-fg"><label>سطح اختیار بسته کارکنان (۸۸۲۳۴۳)</label><select id="bndLvl" class="avp-sel"><option value="0"${bndLvl===0?' selected':''}>شعب</option><option value="1"${bndLvl===1?' selected':''}>مناطق / حوزه / مستقل</option><option value="2"${bndLvl===2?' selected':''}>کمیته امور اعتبارات</option></select></div>
        <div class="avp-fg"><label class="avp-chk"><input id="bndDigi" type="checkbox"${bndDigi?' checked':''}>مصرف در دیجی‌شهر (ضرایب بالاتر)</label></div>
      </div>
      <div class="avp-fg"><label>چک‌های خرید دین (هر سطر: <code>مبلغ_میلیارد, روز_تا_سررسید</code>)</label><textarea id="bndChq" class="avp-ta" style="min-height:68px;direction:ltr;text-align:left;font-family:monospace">${esc(bndChqTxt)}</textarea></div>
      <div style="margin-top:10px">
        <small><b>سهم مصرف‌شده از اولویت معدل:</b> ${fa(b.consumptionPct)}٪ (آبی: تسهیلات اصلی ${bn(b.mainUsedAvg)} | طلایی: خرید دین ${bn(b.deinUsedAvg)} | سبز: آزاد ${bn(b.freeAvg)})</small>
        <div class="avp-bar"><i style="width:${wMain}%;background:#1F5F8B"></i><i style="width:${wDein}%;background:#C9A24B"></i><i style="width:${wFree}%;background:#0E8C6B"></i></div>
      </div>
      <div class="avp-kpis">
        <div class="avp-kpi"><b>${bn(b.mainActualLoan)}</b><span>تسهیلات اصلی (جدول ${fa(b.mainTno)}، ضریب ${num(b.mainCoef,2)})</span></div>
        <div class="avp-kpi"><b>${bn(b.deinFaceTotal)}</b><span>خرید دین پذیرفته‌شده</span></div>
        <div class="avp-kpi"><b>${bn(b.freeAvg)}</b><span>معدل آزاد باقیمانده</span></div>
        <div class="avp-kpi"><b>${bn(b.hamRem12)}</b><span>ظرفیت همدلی ۱۲ماهه روی آزاد</span></div>
      </div>
      ${b.cheques.length ? `<div class="avp-tbl-wrap"><table class="avp-tbl"><thead><tr><th>مبلغ چک</th><th>روز / ماه</th><th>ضریب جدول ۵/۶</th><th>مصرف از معدل</th><th>وضعیت</th></tr></thead>
      <tbody>${b.cheques.map(c=>`<tr class="${c.ok?'avp-ok':'avp-no'}"><td>${bn(c.amt)}</td><td>${fa(c.days)} روز (${fa(c.m)} ماه)${c.longWarn?' ⚠':''}</td><td>${c.coef?num(c.coef,2):'—'}</td><td>${c.used!==null?bn(c.used):'خارج از جدول'}</td><td>${c.ok?'قابل خرید ✓':'کسری معدل/خارج جدول'}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${b.staffFromPayroll ? `<div class="avp-note ok"><b>بسته کارکنان سازمان — از محل حقوق واریزی (بدون مصرف معدل سپرده شرکت!):</b> مرابحه ۱۸٪/۳۶ ماه تا <b>${bn(b.staffFromPayroll.mr18_36)}</b> (${num(b.staffFromPayroll.mrPct,1)}٪) | قرض‌الحسنه ۴٪/۳۶ ماه تا <b>${bn(b.staffFromPayroll.qh_36)}</b> (${num(b.staffFromPayroll.qhPct,1)}٪).</div>` : ''}
      ${b.staffFromRemAvg ? `<div class="avp-note warn"><b>جایگزین روی معدل آزاد باقیمانده (د-۱/ج-۱ — غیرهم‌زمان با همدلی روی همان بخش):</b> مرابحه ۱۸٪/۳۶ ماه تا <b>${bn(b.staffFromRemAvg.mr18_36)}</b> | قرض‌الحسنه تا <b>${bn(b.staffFromRemAvg.qh_36)}</b>.</div>` : ''}
      ${b.nonConsuming.length ? `<h4 style="margin:12px 0 6px;font-size:13px;color:#1B2232">مزایای جانبی غیرمصرف‌کننده معدل (هم‌زمان فعال می‌شوند)</h4>` + b.nonConsuming.map(x=>`<div class="avp-note ok" style="margin-top:5px"><b>${esc(x.title)}:</b> ${typeof x.val === 'number' ? bn(x.val) : esc(x.val)} — ${esc(x.desc)}</div>`).join('') : ''}
    </div>`;
    p.querySelector('#bndMain').oninput = e => { bndMain = toNum(e.target.value, 0); renderBundle(getInp()); };
    p.querySelector('#bndLvl').onchange = e => { bndLvl = +e.target.value; renderBundle(getInp()); };
    p.querySelector('#bndDigi').onchange = e => { bndDigi = e.target.checked; renderBundle(getInp()); };
    p.querySelector('#bndChq').oninput = e => { bndChqTxt = e.target.value; renderBundle(getInp()); };
  }

  // ---------- تب ۵: ممیزی ضوابط و دستیار انتقال امتیاز ----------
  function renderCompliance(inp, evalRes){
    const p = sec.querySelector('#avp-p-cmp');
    const topC = evalRes.winners[0] ? evalRes.winners[0].opt.nomCoef : 0;
    const cm = ENGINE.checkCompliance({ avgAmt: inp.avgAmt, targetLoan: inp.targetLoan, k: inp.maxK, dep: inp.dep, ptype: inp.ptype, sector: inp.sector, nomCoef: topC });
    p.innerHTML = `<div class="avp-card">
      <h3><span>کنترل خودکار ضوابط پرونده فعلی</span></h3>
      ${cm.issues.length ? cm.issues.map(i => `<div class="avp-note ${i.lv === 'red' ? 'red' : 'warn'}"><b>${esc(i.title)}</b> (${esc(i.src)}): ${esc(i.text)}</div>`).join('') : '<div class="avp-note ok">در این سناریو خطای صریح ضوابطی شناسایی نشد.</div>'}
      <div style="margin-top:9px">${cm.ok.map(t => `<div style="font-size:12px;line-height:1.9">✓ ${esc(t)}</div>`).join('')}</div>
    </div>
    <div class="avp-card">
      <h3><span>راهنمای قطعی انتقال اولویت میانگین و ممنوعیت‌ها (ضوابط ۱۴۰۵ — فصل ۳)</span></h3>
      <div class="avp-tbl-wrap"><table class="avp-tbl"><thead><tr><th>مبدأ سپرده</th><th>گیرنده امتیاز</th><th>وضعیت / سقف</th><th>شرایط و مستند</th><th>مأخذ</th></tr></thead>
      <tbody>${ENGINE.TRANSFER_RULES.map(r => `<tr class="${r.ok ? 'avp-ok' : 'avp-no'}"><td><b>${esc(r.from)}</b></td><td>${esc(r.to)}</td><td>${r.ok ? `<span class="avp-bdg" style="background:#e6f6ee;color:#0f6d43">${esc(r.cap)}</span>` : '<span class="avp-bdg" style="background:#fdecec;color:#9b1c1c">ممنوع ✗</span>'}</td><td>${esc(r.cond)}</td><td><small>${esc(r.src)}</small></td></tr>`).join('')}</tbody></table></div>
    </div>`;
  }

  // ---------- تب ۶: متن آماده مشاوره، یادداشت شعبه و پاسخ به اعتراض‌ها ----------
  function renderPitch(inp, evalRes){
    const p = sec.querySelector('#avp-p-msg');
    const pt = ENGINE.buildAdvisoryPitch({ ...inp, evalRes });
    p.innerHTML = `<div class="avp-card">
      <h3><span>پیام آماده ارسال به مشتری (واتساپ / پیام‌رسان)</span></h3>
      <textarea id="avpWaTxt" class="avp-ta">${esc(pt.whatsapp)}</textarea>
      <div class="avp-btns"><button type="button" class="avp-btn grn" id="avpCopyWa">کپی پیام مشتری</button></div>
    </div>
    <div class="avp-card">
      <h3><span>خلاصه رسمی گزارش مشاوره شعبه (درج در پرونده)</span></h3>
      <textarea id="avpMemoTxt" class="avp-ta">${esc(pt.memo)}</textarea>
      <div class="avp-btns">
        <button type="button" class="avp-btn" id="avpCopyMemo">کپی گزارش رسمی</button>
        <button type="button" class="avp-btn sec" id="avpDlJson">دانلود بسته مشاوره (JSON)</button>
      </div>
    </div>
    <div class="avp-card">
      <h3><span>پاسخنامه آماده به ۶ سؤال و اعتراض پرتکرار مشتریان</span></h3>
      ${pt.objections.map(o => `<details class="avp-faq"><summary>${esc(o.q)}</summary><p>${esc(o.a)}</p></details>`).join('')}
    </div>`;
    p.querySelector('#avpCopyWa').onclick = () => copyTxt(p.querySelector('#avpWaTxt').value);
    p.querySelector('#avpCopyMemo').onclick = () => copyTxt(p.querySelector('#avpMemoTxt').value);
    p.querySelector('#avpDlJson').onclick = () => dlFile('shahr_avg_advisory.json', JSON.stringify({ input: inp, winners: evalRes.winners, pitch: pt }, null, 2), 'application/json;charset=utf-8');
  }

  function renderAll(){
    const inp = getInp();
    const evalRes = ENGINE.evaluateAllOptions(inp);
    renderOpt(inp, evalRes);
    renderHeatmap(inp);
    renderIRR(inp);
    renderBundle(inp);
    renderCompliance(inp, evalRes);
    renderPitch(inp, evalRes);
  }

  // تب‌بندی
  sec.querySelector('.avp-tabs').addEventListener('click', e => {
    const b = e.target.closest('.avp-tab'); if(!b) return;
    sec.querySelectorAll('.avp-tab').forEach(x => x.classList.toggle('on', x === b));
    sec.querySelectorAll('.avp-panel').forEach(x => x.classList.toggle('on', x.id === 'avp-p-' + b.dataset.avpt));
  });
  // پریست‌ها
  sec.querySelector('.avp-badges').addEventListener('click', e => {
    const b = e.target.closest('.avp-chip'); if(!b) return;
    const pr = b.dataset.preset;
    if(pr === 'corp'){ sec.querySelector('#avpPtype').value='legal'; sec.querySelector('#avpSector').value='production'; sec.querySelector('#avpAvg').value=25; sec.querySelector('#avpLoan').value=60; sec.querySelector('#avpMaxK').value=6; sec.querySelector('#avpPay').value=100; sec.querySelector('#avpSales').value=300; }
    if(pr === 'real'){ sec.querySelector('#avpPtype').value='real'; sec.querySelector('#avpSector').value='other'; sec.querySelector('#avpAvg').value=4; sec.querySelector('#avpLoan').value=4; sec.querySelector('#avpMaxK').value=3; sec.querySelector('#avpPay').value=0; sec.querySelector('#avpSales').value=0; }
    if(pr === 'ham'){ sec.querySelector('#avpPtype').value='real'; sec.querySelector('#avpSector').value='other'; sec.querySelector('#avpAvg').value=15; sec.querySelector('#avpLoan').value=5; sec.querySelector('#avpMaxK').value=3; sec.querySelector('#avpBuild').value='1'; }
    if(pr === 'loadForm') loadFromFormIfSet();
    renderAll();
  });
  sec.querySelectorAll('#avpName,#avpPtype,#avpSector,#avpAvg,#avpLoan,#avpMaxPay,#avpMaxK,#avpOpp,#avpDep,#avpBuild,#avpGoal,#avpPay,#avpSales')
    .forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', renderAll));

  renderAll();
  root.AvgCoefAdvisorUI = { version: '2.0.0', renderAll, loadFromFormIfSet };
})(typeof globalThis !== 'undefined' ? globalThis : this);
