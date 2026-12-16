/* سناریوساز گرافیکی و فلوچارت تمام‌صفحه — سامانه مشاور اعتباری بانک شهر (۱۰۰٪ آفلاین) */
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
  const num = (x, d = 1) => Number.isFinite(+x) ? fa((+x).toLocaleString('en-US', { maximumFractionDigits: d })) : '—';
  const bn = (x, d = 1) => Number.isFinite(+x) ? num(x, d) + ' م.ر' : '—';
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round = (x, d = 2) => { const f = Math.pow(10, d); return Math.round((Number.isFinite(x) ? x : 0) * f) / f; };

  const getParam = (k, def) => {
    try { if(typeof pv === 'function'){ const v = pv(k); if(Number.isFinite(+v) && +v > 0) return +v; } } catch(e){}
    return def;
  };
  const getAvgEng = () => root.AvgCoefEngine || null;
  const getProCalc = () => root.ProBankingCalc || null;
  const getHAM = () => (typeof HAMDELI !== 'undefined' && HAMDELI) ? HAMDELI : (root.HAMDELI || {6:[2,35],12:[4,20],18:[4,13],24:[4,10],36:[4,7],48:[4,6],60:[4,5]});
  const getSTAFF = () => (typeof STAFF !== 'undefined' && STAFF) ? STAFF : (root.STAFF || null);

  function getAuth(kind, amt, p){
    try {
      if(typeof routeKind === 'function'){
        const r = routeKind(kind, amt, { legal: p.ptype === 'legal', coll: +p.coll || 2, branch: p.branch || '3', tender: kind === 'guarT' }, kind === 'gpay' && (+p.coll || 2) > 1 ? 4 : 1);
        return r && r.first ? r.first.n : 'هیأت عامل';
      }
    } catch(e){}
    const c = +p.coll || 2;
    if(amt <= (c === 1 ? 100 : c === 2 ? 25 : 5)) return 'شعبه';
    if(amt <= (c === 1 ? 300 : c === 2 ? 120 : 25)) return 'منطقه / حوزه';
    if(amt <= (c === 1 ? 800 : c === 2 ? 350 : 80)) return 'کمیته امور اعتبارات';
    return 'کمیته عالی / هیأت عامل';
  }
  function avgCapCalc(A, coef, thr, maxC){
    const AE = getAvgEng();
    if(AE && AE.applyCapRule) return AE.applyCapRule(A, coef, thr, maxC);
    const T = thr != null ? thr : getParam('avgCoefThr', 10), M = maxC != null ? maxC : getParam('avgCoefMax', 4);
    const raw = A * coef;
    if(!(A > 0) || !(coef > 0)) return { raw:0, cap:0, effCoef:0, capped:false };
    if(raw <= T) return { raw, cap:raw, effCoef:coef, capped:false };
    const cap = Math.max(Math.min(raw, T), A * Math.min(coef, M));
    return { raw, cap, effCoef: cap / A, capped: cap + 1e-9 < raw };
  }
  function needAvgCalc(amt, coef, thr, maxC){
    const AE = getAvgEng();
    if(AE && AE.calcNeedAvg) return AE.calcNeedAvg(amt, coef, thr, maxC);
    const T = thr != null ? thr : getParam('avgCoefThr', 10), M = maxC != null ? maxC : getParam('avgCoefMax', 4);
    if(!(amt > 0) || !(coef > 0)) return 0;
    return amt <= T ? amt / coef : amt / Math.min(coef, M);
  }
  function lookupAvgCoef(kind, dep, k, n, opt){
    const AE = getAvgEng();
    if(AE && AE.lookupCoef){ const r = AE.lookupCoef(kind, dep, k, n, opt); if(r) return r; }
    const kk = clamp(Math.round(+k || 3), 1, 12);
    if(kind === 'ham'){ const H = getHAM(); const row = H[n] || H[12]; return { v: row[1] / 100, ratePct: row[0], tno: 824 }; }
    const base = kind === 'wc' ? 0.19 : kind === 'dein' ? 0.49 : kind === 'bul' ? 0.13 : 0.23;
    return { v: round(base * kk * (dep === 'st5' ? 1.09 : 1), 2), ratePct: 23, tno: dep === 'st5' ? 2 : 1 };
  }
  function pmtCalc(L, ratePct, n){
    const AE = getAvgEng();
    if(AE && AE.pmt) return AE.pmt(L, ratePct, n, 12);
    if(!(L > 0) || !(n > 0)) return 0;
    const r = ratePct / 1200;
    return r <= 1e-9 ? L / n : L * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  }

  // ---------- درختواره ۲۲ خدمت بانکی در ۴ دسته ----------
  const TREE_CATS = [
    { id:'fac', title:'تسهیلات و تأمین مالی', color:'#A50F1E', items:[
      { id:'wc',       t:'سرمایه در گردش',          group:'fac', bucket:'credit', usesAvg:true, defAmt:40, defTerm:12, src:'ضوابط ۱۴۰۵ — فصل ۴' },
      { id:'faalan',   t:'فعالان اقتصادی (مرابحه)',   group:'fac', bucket:'credit', usesAvg:true, defAmt:35, defTerm:36, src:'جدول ۷ و ۱۹' },
      { id:'khord',    t:'تسهیلات خرد',              group:'fac', bucket:'credit', usesAvg:false, defAmt:4, defTerm:36, src:'ضوابط ۱۴۰۵ — خرد' },
      { id:'aghsati',  t:'فروش اقساطی ماشین‌آلات',  group:'fac', bucket:'credit', usesAvg:true, defAmt:25, defTerm:36, src:'ضوابط ۱۴۰۵' },
      { id:'joaleh',   t:'جعاله (تعمیر / خدمات)',    group:'fac', bucket:'credit', usesAvg:true, defAmt:10, defTerm:24, src:'ضوابط ۱۴۰۵' },
      { id:'sakht',    t:'مشارکت مدنی ساختمان',      group:'fac', bucket:'credit', usesAvg:true, defAmt:50, defTerm:24, src:'جدول ۴ ضوابط' },
      { id:'dein',     t:'خرید دین چک',              group:'fac', bucket:'supply', usesAvg:true, defAmt:12, defTerm:2,  src:'فصل ۴ بند ۳.۴' },
      { id:'mozarebe', t:'عقد مضاربه بازرگانی',      group:'fac', bucket:'credit', usesAvg:true, defAmt:20, defTerm:6,  src:'ضوابط ۱۴۰۵' },
      { id:'nozamen',  t:'بدون ضامن کارکنان',        group:'fac', bucket:'staff',  usesAvg:false, defAmt:3, defTerm:36, src:'جدول ۲۰ ضوابط' }
    ]},
    { id:'dep', title:'منابع، طرح‌های میانگین و رفاه', color:'#0E8C6B', items:[
      { id:'dep_cur',  t:'سپرده جاری (دسته‌چک/LC)', group:'dep', bucket:'source', usesAvg:false, defAmt:0, defTerm:12, src:'فصل ۳ ضوابط' },
      { id:'dep_st5',  t:'سپرده کوتاه‌مدت ۵٪',        group:'dep', bucket:'source', usesAvg:false, defAmt:0, defTerm:12, src:'جدول ۲/۴/۶' },
      { id:'hamdeli',  t:'همدلی شهر (تایپ ۸۲۴)',      group:'dep', bucket:'credit', usesAvg:true, defAmt:5, defTerm:12, src:'بخشنامه ۴۳۳۲۰۰' },
      { id:'morvarid', t:'مروارید شهر ۳ (تخفیف ۳۰٪)', group:'dep', bucket:'perk',   usesAvg:false, defAmt:0, defTerm:12, src:'بخشنامه ۲۳۴۷۹۴' },
      { id:'staff_pay',t:'بسته کارکنان — حقوق واریزی',group:'dep', bucket:'staff',  usesAvg:false, defAmt:0, defTerm:36, src:'بخشنامه ۸۸۲۳۴۳ (د-۲)' },
      { id:'staff_avg',t:'بسته کارکنان — میانگین ۳ماهه',group:'dep',bucket:'staff', usesAvg:true, defAmt:0, defTerm:36, src:'بخشنامه ۸۸۲۳۴۳ (د-۱)' }
    ]},
    { id:'cmt', title:'تعهدات و زنجیره تأمین', color:'#1F5F8B', items:[
      { id:'guar_t',   t:'ضمانت‌نامه مناقصه / مزایده',group:'cmt', bucket:'commit', usesAvg:false, defAmt:20, defTerm:6,  src:'جدول ۱۳ (سپرده ۲٪)' },
      { id:'guar_p',   t:'ضمانت‌نامه حسن انجام/پیش‌پرداخت',group:'cmt',bucket:'commit',usesAvg:false,defAmt:30,defTerm:12, src:'جدول ۱۳ (سپرده ۱۰٪)' },
      { id:'gpay',     t:'ضمانت‌نامه تعهد پرداخت',    group:'cmt', bucket:'commit', usesAvg:false, defAmt:15, defTerm:12, src:'جدول ۱۴ (سپرده ۲۰٪)' },
      { id:'lc',       t:'اعتبار اسنادی داخلی (LC)',  group:'cmt', bucket:'commit', usesAvg:false, defAmt:40, defTerm:6,  src:'جدول ۱۵/۱۶ (۵٪ جاری)' },
      { id:'gam',      t:'اوراق گام',                 group:'cmt', bucket:'supply', usesAvg:false, defAmt:80, defTerm:6,  src:'۲۰۰٪ فروش' },
      { id:'barat',    t:'برات الکترونیکی',           group:'cmt', bucket:'supply', usesAvg:false, defAmt:45, defTerm:6,  src:'۹۰٪ فروش' },
      { id:'factor',   t:'فاکتورینگ / کارت رفاهی گام',group:'cmt', bucket:'supply', usesAvg:false, defAmt:30, defTerm:12, src:'بخشنامه ۱۷۲۵۸۲' }
    ]},
    { id:'intl', title:'بین‌الملل و پرداخت مدرن', color:'#5B3A8E', items:[
      { id:'iso20022', t:'حواله ISO 20022 (pacs.008)', group:'intl', bucket:'perk', usesAvg:false, defAmt:0, defTerm:1, src:'SWIFT CBPR+ SR2026' }
    ]}
  ];
  const CATALOG = TREE_CATS.flatMap(c => c.items.map(it => ({ ...it, catColor: c.color, catTitle: c.title })));
  const getCat = id => CATALOG.find(x => x.id === id);

  const PRESETS = {
    corp_prod: {
      name: 'شرکت تولیدی افق',
      profile: { ptype:'legal', sector:'production', rating:'B', coll:2, branch:'2', avgAmt:25, avgK:6, avgDep:'st5', sales:300, existingWc:40, payroll:100, audited:true, hist:true, nonCurrent:false, bounced:false, art141:false, fx:'ok', salary:false, staffLvl:1, staffDigi:false, oppRate:20 },
      nodes: [
        { id:'wc', amt:40, term:12 }, { id:'gam', amt:120, term:6 }, { id:'barat', amt:50, term:6 },
        { id:'guar_p', amt:25, term:12 }, { id:'morvarid', amt:0, term:12 }, { id:'staff_pay', amt:0, term:36 }, { id:'lc', amt:80, term:6 }
      ]
    },
    contractor: {
      name: 'پیمانکار عمرانی شهر',
      profile: { ptype:'legal', sector:'contracting', rating:'A', coll:2, branch:'1', avgAmt:15, avgK:3, avgDep:'cur', sales:220, existingWc:0, payroll:60, audited:true, hist:true, nonCurrent:false, bounced:false, art141:false, fx:'ok', salary:false, staffLvl:0, staffDigi:false, oppRate:20 },
      nodes: [
        { id:'guar_t', amt:30, term:6 }, { id:'guar_p', amt:50, term:12 }, { id:'dein', amt:15, term:2 }, { id:'wc', amt:25, term:12 }, { id:'morvarid', amt:0, term:12 }
      ]
    },
    real_biz: {
      name: 'آقای رضایی (کسب‌وکار)',
      profile: { ptype:'real', sector:'trade', rating:'B', coll:2, branch:'3', avgAmt:8, avgK:3, avgDep:'st5', sales:40, existingWc:0, payroll:0, audited:false, hist:true, nonCurrent:false, bounced:false, art141:false, fx:'ok', salary:false, staffLvl:0, staffDigi:false, oppRate:20 },
      nodes: [
        { id:'faalan', amt:12, term:36 }, { id:'hamdeli', amt:2, term:12 }, { id:'khord', amt:4, term:36 }, { id:'dein', amt:5, term:2 }
      ]
    },
    muni_case: {
      name: 'شهرداری نمونه',
      profile: { ptype:'legal', sector:'muni', rating:'B', coll:2, branch:'0', avgAmt:40, avgK:6, avgDep:'cur', sales:800, existingWc:0, payroll:350, audited:true, hist:true, nonCurrent:false, bounced:false, art141:false, fx:'ok', salary:false, staffLvl:2, staffDigi:false, oppRate:20 },
      nodes: [ { id:'wc', amt:60, term:12 }, { id:'guar_p', amt:40, term:12 }, { id:'lc', amt:120, term:6 } ]
    }
  };

  // ---------- موتور ارزیابی سناریو + مشاور هوشمند لحظه‌ای ----------
  function evaluateScenario(state){
    const p = state.profile || {};
    const rawNodes = Array.isArray(state.nodes) ? state.nodes : [];
    const legal = p.ptype === 'legal', muni = legal && p.sector === 'muni', prod = p.sector === 'production';
    const A = Math.max(0, toNum(p.avgAmt, 0));
    const k = clamp(Math.round(toNum(p.avgK, 3)), 1, 12);
    const dep = p.avgDep === 'st5' ? 'st5' : 'cur';
    const sales = Math.max(0, toNum(p.sales, 0)), existWc = Math.max(0, toNum(p.existingWc, 0)), payroll = Math.max(0, toNum(p.payroll, 0));
    const coll = clamp(Math.round(toNum(p.coll, 2)), 1, 3);
    const thr = getParam('avgCoefThr', 10), maxC = getParam('avgCoefMax', 4), morvThr = getParam('morvAvg', 10), lcPct = getParam('lcAvgPct', 5), noAvgMax = 4;

    const hardBlockReasons = [];
    if(p.nonCurrent) hardBlockReasons.push('بدهی غیرجاری');
    if(p.bounced) hardBlockReasons.push('چک برگشتی');
    if(legal && p.art141) hardBlockReasons.push('شمول ماده ۱۴۱ قانون تجارت');
    if(p.fx === 'lt60') hardBlockReasons.push('بازگشت ارز کمتر از ۶۰٪');
    const blockAll = hardBlockReasons.length > 0;
    const fxBlockRial = p.fx === '60' || p.fx === '70';
    const ST = getSTAFF(), dKey = p.staffDigi ? 'd' : 'n', sLvl = clamp(Math.round(toNum(p.staffLvl, 0)), 0, 2);

    let avgUsed = 0, totalCredit = 0, totalCommit = 0, totalSupply = 0, totalStaff = 0, totalMonthlyPay = 0, totalFeeDiscount = false;
    const evaluated = [], edges = [], advice = [];
    const hasLc = rawNodes.some(n => n.id === 'lc');
    const hasStaffAvg = rawNodes.some(n => n.id === 'staff_avg');
    const hasMorv = rawNodes.some(n => n.id === 'morvarid');

    for(const nd of rawNodes){
      const meta = getCat(nd.id); if(!meta) continue;
      const amt = Math.max(0, toNum(nd.amt, meta.defAmt)), term = Math.max(1, Math.round(toNum(nd.term, meta.defTerm)));
      let status = 'ok', cap = null, used = 0, pay = 0, auth = 'طبق ضوابط', badge = 'مجاز', sourceNode = 'avg';
      const notes = [];

      if(blockAll && !['dep_cur','dep_st5','iso20022'].includes(nd.id)){
        status = 'red'; badge = 'مسدود'; notes.push('موانع قطعی: ' + hardBlockReasons.join('، '));
      }
      if(fxBlockRial && ['wc','faalan','aghsati','joaleh','sakht','mozarebe','dein'].includes(nd.id)){
        status = 'red'; badge = 'منع ارزی'; notes.push('بازگشت ارز زیر ۸۰٪ مانع اعطای تسهیلات ریالی است.');
      }

      if(nd.id === 'dep_cur' || nd.id === 'dep_st5'){
        badge = nd.id === 'dep_st5' ? 'سود ۵٪ / ضریب بالا' : 'جاری / مجاز LC';
        if(nd.id === 'dep_cur' && dep === 'st5'){ status = 'warn'; notes.push('پروفایل روی کوتاه‌مدت ۵٪ است.'); }
      } else if(['wc','faalan','aghsati','joaleh','sakht','mozarebe'].includes(nd.id)){
        sourceNode = nd.id === 'wc' && sales > 0 ? 'sales' : 'avg';
        const avKind = nd.id === 'wc' ? 'wc' : (nd.id === 'mozarebe' || nd.id === 'sakht' ? 'bul' : 'inst');
        const avOpt = nd.id === 'wc' ? '3' : (avKind === 'bul' ? 'end' : null);
        const cf = lookupAvgCoef(avKind, dep, k, avKind === 'wc' ? Math.min(12, term) : term, avOpt);
        const cObj = avgCapCalc(A, cf.v, thr, maxC);
        const maxByRule = cObj.cap > 0 ? cObj.cap : (A <= 0 ? noAvgMax : 0);
        if(nd.id === 'wc' && sales > 0){
          const salesCap = Math.max(0, sales * (prod ? 0.9 : 0.6) - existWc);
          cap = Math.min(salesCap, A > 0 ? maxByRule : salesCap);
          if(salesCap < amt){ status = 'red'; badge = 'بیش از فروش'; notes.push(`سقف فروش: ${bn(salesCap)}`); }
          else if(A > 0 && maxByRule < amt && status === 'ok'){ status = 'warn'; badge = 'کسری معدل'; notes.push(`پوشش معدل: ${bn(maxByRule)}`); }
          else if(A <= 0 && amt > noAvgMax && status === 'ok'){ status = 'warn'; badge = 'نیازمند معدل'; }
        } else {
          cap = maxByRule;
          if(A <= 0 && amt > noAvgMax){ status = 'red'; badge = 'بدون میانگین'; notes.push(`سقف بدون میانگین ${fa(noAvgMax)} م.ر است.`); }
          else if(A > 0 && cap < amt && status === 'ok'){ status = 'warn'; badge = 'کسری معدل'; notes.push(`معدل لازم: ${bn(needAvgCalc(amt, cf.v, thr, maxC))}`); }
        }
        if(cObj.capped) notes.push(`برش سقف ۴× بند ۲۴ (مؤثر: ${num(cObj.effCoef,2)})`);
        const need = A > 0 ? needAvgCalc(amt, cf.v, thr, maxC) : 0;
        used = A > 0 ? Math.min(Math.max(0, A - avgUsed), need) : 0;
        if(A > 0 && avgUsed + need > A + 0.05 && status === 'ok'){ status = 'warn'; badge = 'رقابت معدل'; }
        avgUsed += used;
        pay = pmtCalc(amt, 23, term); totalCredit += amt; totalMonthlyPay += pay; auth = getAuth('fac', amt, p);
        if(nd.id === 'faalan' && amt > 75 && coll > 1){ if(status === 'ok') status = 'warn'; notes.push('سقف ماشین‌آلات صنعتی ۷۵ م.ر (دفتر کار ۴۰).'); }
        if(nd.id === 'faalan' && term > 24 && k < 3){ if(status === 'ok') status = 'warn'; notes.push('بالای ۲۴ ماه نیازمند معدل ۳ماهه است.'); }
      } else if(nd.id === 'khord'){
        sourceNode = 'coll'; cap = 4;
        if(legal){ status = 'red'; badge = 'ویژه حقیقی'; }
        else if(amt > 4){ status = 'red'; badge = 'بیش از سقف'; }
        pay = pmtCalc(amt, 23, term); totalCredit += amt; totalMonthlyPay += pay; auth = getAuth('fac', amt, p);
      } else if(nd.id === 'nozamen'){
        sourceNode = 'coll'; cap = 3;
        if(!p.salary){ if(status === 'ok') status = 'warn'; badge = 'شرط حقوق'; }
        if(amt > 3){ status = 'red'; badge = 'سقف ۳ م.ر'; }
        pay = pmtCalc(amt, 23, term); totalStaff += amt; totalMonthlyPay += pay; auth = getAuth('fac', amt, p);
      } else if(nd.id === 'dein'){
        const cf = lookupAvgCoef('dein', dep, k, clamp(term, 1, 12));
        cap = A * cf.v; const need = amt / cf.v;
        used = A > 0 ? Math.min(Math.max(0, A - avgUsed), need) : 0;
        if(A > 0 && avgUsed + need > A + 0.05 && status === 'ok'){ status = 'warn'; badge = 'کسری معدل'; }
        if(term > 3){ if(status === 'ok') status = 'warn'; badge = 'بیش از ۳ ماه'; notes.push('بالای ۳ ماه فقط برای LC مجاز است.'); }
        avgUsed += used; totalSupply += amt; auth = getAuth('fac', amt, p);
      } else if(nd.id === 'hamdeli'){
        if(muni){ status = 'red'; badge = 'خارج از شمول'; }
        const H = getHAM(); const row = H[term] || H[12];
        cap = A * row[1] / 100; const need = amt / (row[1] / 100);
        used = A > 0 ? Math.min(Math.max(0, A - avgUsed), need) : 0;
        if(!muni && cap < amt && status === 'ok'){ status = 'warn'; badge = 'کسری تایپ ۸۲۴'; }
        if(!muni) avgUsed += used;
        pay = pmtCalc(amt, row[0], term); totalCredit += amt; totalMonthlyPay += pay; auth = 'شعب';
      } else if(nd.id === 'morvarid'){
        if(muni){ status = 'red'; badge = 'خارج از شمول'; }
        else if(A >= morvThr){ badge = 'تخفیف ۳۰٪ فعال'; totalFeeDiscount = true; }
        else { if(status === 'ok') status = 'warn'; badge = `کسری ${num(morvThr-A,1)}`; }
      } else if(nd.id === 'staff_pay'){
        sourceNode = 'payroll';
        if(!legal || muni){ status = 'red'; badge = 'غیرمشمول'; }
        else if(payroll <= 0){ if(status === 'ok') status = 'warn'; badge = 'بدون حقوق'; }
        else {
          const mrP = ST ? ST.mr_pay.r[18][36][dKey][sLvl] : [9.3,10,10.7][sLvl];
          const qhP = ST ? ST.qh_pay.t[36][dKey][sLvl] : [2.3,2.5,2.6][sLvl];
          cap = round(payroll * mrP / 100, 1); badge = `مرابحه ${bn(cap)}`;
          notes.push(`بدون مصرف معدل + قرض‌الحسنه تا ${bn(payroll * qhP / 100)}`); totalStaff += cap;
        }
        auth = ['شعب','منطقه/حوزه','کمیته اعتبارات'][sLvl];
      } else if(nd.id === 'staff_avg'){
        if(!legal || muni){ status = 'red'; badge = 'غیرمشمول'; }
        else {
          const freeA = Math.max(0, A - avgUsed);
          const mrP = ST ? ST.mr_avg.r[18][36][dKey][sLvl] : [55.7,60,64.3][sLvl];
          cap = round(freeA * mrP / 100, 1); badge = `مرابحه ${bn(cap)}`; totalStaff += cap;
        }
        auth = ['شعب','منطقه/حوزه','کمیته اعتبارات'][sLvl];
      } else if(nd.id === 'guar_t' || nd.id === 'guar_p' || nd.id === 'gpay'){
        sourceNode = 'coll';
        const depPct = nd.id === 'guar_t' ? 2 : nd.id === 'gpay' ? 20 : 10;
        auth = getAuth(nd.id === 'guar_t' ? 'guarT' : (nd.id === 'gpay' ? 'gpay' : 'guar'), amt, p);
        totalCommit += amt; badge = `سپرده ${fa(depPct)}٪`;
        notes.push(`سپرده نقدی حداقل: ${bn(amt * depPct / 100)}`);
        if(nd.id === 'gpay' && coll > 1 && status === 'ok') status = 'warn';
      } else if(nd.id === 'lc'){
        const need1m = amt * lcPct / 100; cap = A > 0 ? A / (lcPct / 100) : 0;
        auth = getAuth(prod ? 'lcp' : 'lcn', amt, p); totalCommit += amt;
        if(A < need1m && status === 'ok'){ status = 'warn'; badge = `شرط ۵٪: ${bn(need1m)}`; }
        else badge = 'پوشش ۵٪ ✓';
      } else if(nd.id === 'gam' || nd.id === 'barat' || nd.id === 'factor'){
        sourceNode = sales > 0 ? 'sales' : 'coll';
        const mult = nd.id === 'gam' ? 2.0 : nd.id === 'barat' ? 0.9 : (prod ? 0.9 : 0.6);
        cap = (!legal && nd.id === 'factor') ? 5 : (sales > 0 ? Math.max(0, sales * mult - existWc) : 0);
        if(nd.id === 'factor' && !legal) badge = 'کارت گام ۵ م.ر';
        else if(sales <= 0){ if(status === 'ok') status = 'warn'; badge = 'فروش نامشخص'; }
        else if(amt > cap && status === 'ok'){ status = 'warn'; badge = 'بیش از سقف'; }
        else badge = 'بدون معدل ✓';
        totalSupply += amt; auth = getAuth('fac', amt, p);
      } else if(nd.id === 'iso20022'){
        sourceNode = 'legal'; badge = 'SR2026';
      }

      if(blockAll && !['dep_cur','dep_st5','iso20022'].includes(nd.id)){
        status = 'red'; badge = 'مسدود';
      } else if(fxBlockRial && ['wc','faalan','aghsati','joaleh','sakht','mozarebe','dein'].includes(nd.id)){
        status = 'red'; badge = 'منع ارزی';
      }

      evaluated.push({ uid:nd.id, title:meta.t, group:meta.group, bucket:meta.bucket, catColor:meta.catColor, src:meta.src, amt, term, cap:cap!=null?round(cap,1):null, used:round(used,1), pay:round(pay,2), auth, status, badge, notes, sourceNode });
      edges.push({ from:sourceNode, to:nd.id, status, label: nd.id==='gam'?'۲۰۰٪ فروش':nd.id==='barat'?'۹۰٪ فروش':nd.id==='lc'?'۵٪ جاری':nd.id==='staff_pay'?'حقوق د-۲':(used>0?`مصرف ${num(used,1)}`:badge) });
    }

    const totalAll = round(totalCredit + totalCommit + totalSupply, 1);
    const taxThr = legal ? 18.525 : 9.975;
    const needTax = totalCredit >= taxThr;
    const needAudit = legal && totalAll > 100 && !p.audited;
    const freeAvg = Math.max(0, round(A - avgUsed, 1));
    const avgPct = A > 0 ? round(clamp((avgUsed / A) * 100, 0, 100), 1) : 0;
    const redCount = evaluated.filter(x => x.status === 'red').length;
    const warnCount = evaluated.filter(x => x.status === 'warn').length;
    let health = 100 - redCount * 18 - warnCount * 7 - (needAudit ? 15 : 0);
    if(blockAll) health = Math.min(health, 20);
    health = clamp(Math.round(health), 5, 100);

    let proSnap = null;
    const PC = getProCalc();
    if(PC && totalCredit > 0){
      const rw = PC.cre20RiskWeight({ exposureClass: legal ? (prod ? 'unrated_corporate' : 'unrated_sme') : 'reg_retail', ead: totalCredit, ccf: 100 });
      const ra = PC.calcRAROC({ exposure: totalCredit, ecRatioPct: coll === 1 ? 4 : coll === 2 ? 8 : 12, loanRatePct: 23, baseFtpPct: 16, liqPremPct: 2, feePct: 1, opCostPct: 1.2, pdPct: ({A:0.8,B:1.8,C:3.5,D:7,E:15}[p.rating]||2.5), lgdPct: coll === 1 ? 10 : coll === 2 ? 35 : 65, taxPct: 25, hurdlePct: 25 });
      proSnap = { rwa: round(rw.rwa, 1), rwPct: rw.rw, raroc: ra.rarocPct, eva: ra.eva };
    }

    if(blockAll) advice.push({ lv:'red', t:'موانع قطعی پرونده فعال است', d:`تا رفع «${hardBlockReasons.join('، ')}» ارائه خدمات مجاز نیست.` });
    if(needAudit) advice.push({ lv:'red', t:'الزام صورت‌های مالی حسابرسی‌شده', d:`جمع سبد (${bn(totalAll)}) از ۱۰۰ م.ر گذشته است.` });
    if(needTax) advice.push({ lv:'warn', t:'مشمول گواهی تبصره ۱ ماده ۱۸۶', d:`عبور از آستانه ${num(taxThr,3)} م.ر — مفاصاحساب مالیاتی لازم است.` });
    if(dep === 'cur' && !hasLc && !hasStaffAvg && A > 0) advice.push({ lv:'tip', t:'ارتقا به سپرده کوتاه‌مدت ۵٪', d:'بدون نیاز به LC، کوتاه‌مدت ۵٪ ضریب بالاتر و سود سپرده دارد.', fix:{ id:'to_st5', label:'تغییر به کوتاه‌مدت ۵٪' } });
    if(legal && !muni && A >= 5 && A < morvThr) advice.push({ lv:'tip', t:'فاصله کوتاه تا مروارید شهر ۳', d:`با ارتقای معدل به ${fa(morvThr)} م.ر تخفیف ۳۰٪ کارمزد فعال می‌شود.`, fix:{ id:'boost_morv', label:`ارتقای معدل به ${fa(morvThr)}` } });
    if(legal && !muni && sales >= 50 && !rawNodes.some(n => n.id === 'gam')) advice.push({ lv:'tip', t:'افزودن اوراق گام (بدون درگیری معدل)', d:`سقف گام تا ${bn(Math.max(0, sales*2-existWc))}`, fix:{ id:'add_gam', label:'افزودن اوراق گام' } });
    if(legal && !muni && sales >= 50 && !rawNodes.some(n => n.id === 'barat')) advice.push({ lv:'tip', t:'افزودن برات الکترونیکی', d:`سقف برات تا ${bn(Math.max(0, sales*0.9-existWc))}`, fix:{ id:'add_barat', label:'افزودن برات' } });
    if(legal && !muni && payroll >= 10 && !rawNodes.some(n => n.id === 'staff_pay')) advice.push({ lv:'tip', t:'بسته کارکنان سازمان (۸۸۲۳۴۳)', d:'بدون مصرف معدل شرکت فعال می‌شود.', fix:{ id:'add_staff', label:'افزودن بسته کارکنان' } });
    if(legal && !muni && A >= morvThr && !hasMorv) advice.push({ lv:'tip', t:'مشتری واجد شرایط مروارید ۳ است', d:`معدل ≥ ${fa(morvThr)} م.ر.`, fix:{ id:'add_morv', label:'افزودن مروارید ۳' } });
    if(avgUsed > A + 0.05 && A > 0) advice.push({ lv:'warn', t:'رقابت بر سر معدل سپرده', d:`مصرف (${bn(avgUsed)}) از معدل (${bn(A)}) بیشتر است.`, fix:{ id:'raise_k', label:'افزایش دوره k (+۳ ماه)' } });
    if(!redCount && !warnCount && !needAudit && !blockAll) advice.push({ lv:'ok', t:'سناریو کاملاً متعادل و منطبق است', d:'هیچ مغایرت قطعی یا هشداری شناسایی نشد.' });

    return {
      profile: p, blockAll, hardBlockReasons, needAudit, needTax, taxThr,
      nodes: evaluated, edges,
      totals: { credit:round(totalCredit,1), commit:round(totalCommit,1), supply:round(totalSupply,1), staff:round(totalStaff,1), all:totalAll, monthlyPay:round(totalMonthlyPay,2), avgTotal:A, avgUsed:round(avgUsed,1), freeAvg, avgPct },
      health, redCount, warnCount, totalFeeDiscount, proSnap, advice
    };
  }

  function applyFix(state, fixId){
    const s = JSON.parse(JSON.stringify(state));
    const pushIf = (id, amt, term) => { if(!s.nodes.some(n => n.id === id)) s.nodes.push({ id, amt, term }); };
    if(fixId === 'to_st5') s.profile.avgDep = 'st5';
    else if(fixId === 'boost_morv') s.profile.avgAmt = Math.max(toNum(s.profile.avgAmt, 0), getParam('morvAvg', 10));
    else if(fixId === 'add_gam') pushIf('gam', Math.max(10, Math.round(toNum(s.profile.sales, 100) * 0.4)), 6);
    else if(fixId === 'add_barat') pushIf('barat', Math.max(10, Math.round(toNum(s.profile.sales, 100) * 0.25)), 6);
    else if(fixId === 'add_staff') pushIf('staff_pay', 0, 36);
    else if(fixId === 'add_morv') pushIf('morvarid', 0, 12);
    else if(fixId === 'raise_k') s.profile.avgK = Math.min(12, Math.round(toNum(s.profile.avgK, 3)) + 3);
    else if(fixId === 'optimize_all'){
      const ev = evaluateScenario(s);
      for(const a of ev.advice){ if(a.fix){ const nx = applyFix(s, a.fix.id); s.profile = nx.profile; s.nodes = nx.nodes; } }
      const ev2 = evaluateScenario(s);
      for(const nd of s.nodes){
        const e = ev2.nodes.find(x => x.uid === nd.id);
        if(e && e.cap > 0 && nd.amt > e.cap && ['khord','nozamen','wc','gam','barat','dein'].includes(nd.id)) nd.amt = Math.floor(e.cap * 10) / 10;
      }
    }
    return s;
  }

  function buildFlowSVG(ev, selectedId, forExport){
    const W = 1040, nodes = ev.nodes, H = Math.max(540, 110 + Math.max(4, nodes.length) * 92), p = ev.profile;
    const custPos = { x:830, y:Math.round(H/2-84), w:185, h:168 };
    const srcDefs = [
      { id:'avg', title:'میانگین سپرده', sub:`${bn(ev.totals.avgTotal)} | ${p.avgDep==='st5'?'کوتاه ۵٪':'جاری'} | k=${fa(p.avgK||3)}`, foot:`مصرف: ${fa(ev.totals.avgPct)}٪ | آزاد: ${bn(ev.totals.freeAvg)}`, col:'#0E8C6B' },
      { id:'sales', title:'فروش و زنجیره', sub:`فروش سالانه: ${bn(p.sales||0)}`, foot:`مانده گردش: ${bn(p.existingWc||0)}`, col:'#1F5F8B' },
      { id:'coll', title:'وثیقه و اعتبار', sub:`وثیقه نوع ${fa(p.coll||2)} | رتبه ${p.rating||'B'}`, foot:`شعبه ${p.branch==='m'?'مستقل':fa(p.branch||'3')}`, col:'#8A6A1F' },
      { id:'payroll', title:'حقوق و سازمان', sub:`حقوق واریزی: ${bn(p.payroll||0)}`, foot:ev.blockAll?'وضعیت: مسدود!':(ev.needAudit?'نیازمند حسابرسی':'وضعیت مجاز'), col:ev.blockAll?'#B91C1C':'#5B3A8E' }
    ];
    if(nodes.some(n => n.sourceNode === 'legal')) srcDefs.push({ id:'legal', title:'انطباق بین‌المللی', sub:'SWIFT / ISO 20022', foot:'SR2026', col:'#4338CA' });
    const srcGap = (H - 80) / srcDefs.length, srcPos = {};
    srcDefs.forEach((s, i) => { srcPos[s.id] = { x:590, y:Math.round(46+i*srcGap+(srcGap-78)/2), w:185, h:78, ...s }; });
    const svcGap = nodes.length ? (H - 84) / nodes.length : 100, svcPos = {};
    nodes.forEach((n, i) => { svcPos[n.uid] = { x:270, y:Math.round(48+i*svcGap+(svcGap-76)/2), w:235, h:76, ...n }; });
    const outDefs = [
      { id:'o_sum', title:'سبد کل ارزش مشتری', sub:`جمع: ${bn(ev.totals.all)}`, foot:`تسهیلات ${bn(ev.totals.credit)} | تعهد ${bn(ev.totals.commit)}`, col:'#1B2232' },
      { id:'o_avg', title:'تعادل معدل و اقساط', sub:`قسط: ${bn(ev.totals.monthlyPay)}`, foot:`مصرف معدل: ${fa(ev.totals.avgPct)}٪`, col:ev.totals.avgPct>99?'#B45309':'#0E8C6B' },
      { id:'o_hlth', title:'سلامت سناریو', sub:`امتیاز: ${fa(ev.health)} / ۱۰۰`, foot:ev.proSnap?`RAROC ${fa(ev.proSnap.raroc)}٪ | RWA ${bn(ev.proSnap.rwa)}`:(ev.redCount?`${fa(ev.redCount)} مسدود`:'منطبق'), col:ev.health>=80?'#0E8C6B':ev.health>=55?'#B45309':'#B91C1C' }
    ];
    const outGap = (H - 110) / 3, outPos = outDefs.map((o, i) => ({ x:22, y:Math.round(62+i*outGap+(outGap-86)/2), w:190, h:86, ...o }));
    const stCol = s => s === 'red' ? '#DC2626' : s === 'warn' ? '#D97706' : s === 'ok' ? '#0E8C6B' : '#1F5F8B';
    const bez = (x1,y1,x2,y2) => `M${x1},${y1} C${(x1+x2)/2},${y1} ${(x1+x2)/2},${y2} ${x2},${y2}`;
    const P = [`<defs><pattern id="scGrid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#cbd5e1" opacity="0.65"/></pattern></defs><rect width="${W}" height="${H}" fill="#f8fafc"/><rect width="${W}" height="${H}" fill="url(#scGrid)"/>`];
    [[922,'۱. پروفایل مشتری'],[682,'۲. منابع و ضوابط'],[387,'۳. خدمات فعال'],[117,'۴. خلاصه و بهینه‌سازی']].forEach(([x,t]) => P.push(`<text x="${x}" y="26" font-size="11.5" font-weight="800" fill="#475569" text-anchor="middle">${t}</text>`));
    for(const s of Object.values(srcPos)) P.push(`<path d="${bez(custPos.x,custPos.y+custPos.h/2,s.x+s.w,s.y+s.h/2)}" fill="none" stroke="${s.col}" stroke-width="2" opacity="0.55"/>`);
    for(const ed of ev.edges){
      const sp = srcPos[ed.from], tp = svcPos[ed.to]; if(!sp || !tp) continue;
      const dim = selectedId && selectedId !== ed.to && selectedId !== ed.from, col = stCol(ed.status);
      const x1=sp.x, y1=sp.y+sp.h/2, x2=tp.x+tp.w, y2=tp.y+tp.h/2;
      P.push(`<path d="${bez(x1,y1,x2,y2)}" fill="none" stroke="${col}" stroke-width="${dim?1.2:2.3}" stroke-dasharray="${ed.status==='warn'?'5 4':ed.status==='red'?'3 3':'none'}" opacity="${dim?0.16:0.85}"/>`);
      if(!dim && ed.label){ const lx=(x1+x2)/2, ly=(y1+y2)/2; P.push(`<rect x="${lx-34}" y="${ly-9}" width="68" height="16" rx="8" fill="#fff" stroke="${col}" stroke-width="0.9"/><text x="${lx}" y="${ly+3}" font-size="8.6" font-weight="700" fill="${col}" text-anchor="middle">${esc(String(ed.label).slice(0,16))}</text>`); }
    }
    for(const tp of Object.values(svcPos)){
      const o = (tp.bucket==='credit'||tp.bucket==='supply')?outPos[0]:(tp.bucket==='source'||tp.bucket==='staff')?outPos[1]:outPos[2];
      const dim = selectedId && selectedId !== tp.uid;
      P.push(`<path d="${bez(tp.x,tp.y+tp.h/2,o.x+o.w,o.y+o.h/2)}" fill="none" stroke="${stCol(tp.status)}" stroke-width="${dim?1:1.7}" opacity="${dim?0.12:0.5}"/>`);
    }
    P.push(`<g><rect x="${custPos.x}" y="${custPos.y}" width="${custPos.w}" height="${custPos.h}" rx="15" fill="#fff" stroke="#A50F1E" stroke-width="2.2"/><rect x="${custPos.x}" y="${custPos.y}" width="${custPos.w}" height="32" rx="14" fill="#A50F1E"/><text x="${custPos.x+custPos.w-12}" y="${custPos.y+21}" font-size="12" font-weight="800" fill="#fff" text-anchor="end">پروفایل مشتری</text><text x="${custPos.x+custPos.w-12}" y="${custPos.y+56}" font-size="12" font-weight="800" fill="#1B2232" text-anchor="end">${esc((ev.custName||'مشتری جدید').slice(0,22))}</text><text x="${custPos.x+custPos.w-12}" y="${custPos.y+78}" font-size="10.2" fill="#475569" text-anchor="end">${p.ptype==='legal'?(p.sector==='muni'?'شهرداری':'حقوقی'):'حقیقی'} · رتبه ${p.rating||'B'}</text><text x="${custPos.x+custPos.w-12}" y="${custPos.y+98}" font-size="10.2" fill="#475569" text-anchor="end">معدل: ${bn(ev.totals.avgTotal)} (k=${fa(p.avgK||3)})</text><text x="${custPos.x+custPos.w-12}" y="${custPos.y+118}" font-size="10.2" fill="#475569" text-anchor="end">فروش: ${bn(p.sales||0)}</text><text x="${custPos.x+custPos.w-12}" y="${custPos.y+142}" font-size="10" font-weight="700" fill="${ev.blockAll?'#B91C1C':'#0E8C6B'}" text-anchor="end">${ev.blockAll?'مانع قطعی ✗':(p.audited?'حسابرسی‌شده ✓':'بدون حسابرسی')}</text></g>`);
    for(const s of Object.values(srcPos)) P.push(`<g><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="12" fill="#fff" stroke="${s.col}" stroke-width="1.5"/><rect x="${s.x+s.w-6}" y="${s.y}" width="6" height="${s.h}" rx="3" fill="${s.col}"/><text x="${s.x+s.w-13}" y="${s.y+23}" font-size="11.2" font-weight="800" fill="#1B2232" text-anchor="end">${esc(s.title)}</text><text x="${s.x+s.w-13}" y="${s.y+44}" font-size="9.8" fill="#334155" text-anchor="end">${esc(s.sub)}</text><text x="${s.x+s.w-13}" y="${s.y+63}" font-size="9.2" fill="#64748b" text-anchor="end">${esc(s.foot)}</text></g>`);
    for(const n of Object.values(svcPos)){
      const col=stCol(n.status), isSel=selectedId===n.uid;
      P.push(`<g class="sc-node" data-uid="${esc(n.uid)}" style="cursor:pointer"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12" fill="#fff" stroke="${isSel?'#A50F1E':col}" stroke-width="${isSel?2.8:1.6}"/><rect x="${n.x}" y="${n.y}" width="${n.w}" height="24" rx="11" fill="${n.catColor}" opacity="0.11"/><rect x="${n.x+n.w-6}" y="${n.y}" width="6" height="${n.h}" rx="3" fill="${col}"/><text x="${n.x+n.w-12}" y="${n.y+17}" font-size="10.8" font-weight="800" fill="#1B2232" text-anchor="end">${esc(n.title)}</text><rect x="${n.x+7}" y="${n.y+5}" width="76" height="16" rx="8" fill="${col}" opacity="0.15"/><text x="${n.x+45}" y="${n.y+16}" font-size="8.4" font-weight="800" fill="${col}" text-anchor="middle">${esc(n.badge.slice(0,16))}</text><text x="${n.x+n.w-12}" y="${n.y+41}" font-size="10" font-weight="700" fill="#1e293b" text-anchor="end">${n.amt>0?'مبلغ: '+bn(n.amt):(n.cap?'ظرفیت: '+bn(n.cap):'فعال‌سازی مزیت')}${n.term>1?' · '+fa(n.term)+' ماه':''}</text><text x="${n.x+n.w-12}" y="${n.y+60}" font-size="9.1" fill="#64748b" text-anchor="end">${esc(n.auth.slice(0,22))}${n.pay>0?' | قسط '+num(n.pay,1):''}</text></g>`);
    }
    for(const o of outPos) P.push(`<g><rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="13" fill="#fff" stroke="${o.col}" stroke-width="1.8"/><rect x="${o.x}" y="${o.y}" width="${o.w}" height="24" rx="12" fill="${o.col}"/><text x="${o.x+o.w-11}" y="${o.y+17}" font-size="10.5" font-weight="800" fill="#fff" text-anchor="end">${esc(o.title)}</text><text x="${o.x+o.w-11}" y="${o.y+48}" font-size="12.2" font-weight="800" fill="${o.col}" text-anchor="end">${esc(o.sub)}</text><text x="${o.x+o.w-11}" y="${o.y+70}" font-size="9.5" fill="#475569" text-anchor="end">${esc(o.foot)}</text></g>`);
    if(!nodes.length) P.push(`<text x="387" y="${H/2}" font-size="14" font-weight="700" fill="#94a3b8" text-anchor="middle">از درختواره سمت راست خدمات را اضافه کنید</text>`);
    return `<svg${forExport?' xmlns="http://www.w3.org/2000/svg" style="font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl"':''} id="scFlowSvg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${P.join('')}</svg>`;
  }

  const ENGINE = { version:'1.0.0', TREE_CATS, CATALOG, PRESETS, evaluateScenario, applyFix, buildFlowSVG };
  root.ScenarioEngine = ENGINE;
  if(typeof module !== 'undefined' && module.exports) module.exports = ENGINE;

  if(typeof document === 'undefined' || !document.getElementById) return;
  const screen = document.getElementById('screen');
  if(!screen) return;

  const st = document.createElement('style');
  st.textContent = `
#v-scenario{direction:rtl;color:#172233;padding-bottom:20px}
#v-scenario *{box-sizing:border-box}
#v-scenario.sc-full{position:fixed;inset:0;z-index:9990;background:#eef2f7;padding:10px;display:flex!important;flex-direction:column;height:100vh;width:100vw;max-width:none!important;margin:0!important;overflow:hidden}
.sc-bar{background:linear-gradient(135deg,#1B2232 0%,#7A0C18 65%,#A50F1E 100%);color:#fff;border-radius:13px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.sc-bar h2{margin:0;font-size:16px;font-weight:800}.sc-bar small{display:block;font-size:10.5px;opacity:.88}
.sc-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sc-btn{border:0;background:#fff;color:#1B2232;font-family:inherit;font-size:11.5px;font-weight:700;padding:6px 11px;border-radius:8px;cursor:pointer;white-space:nowrap}
.sc-btn.gold{background:#C9A24B}.sc-btn.grn{background:#0E8C6B;color:#fff}.sc-btn.red{background:#A50F1E;color:#fff}
.sc-btn.ghost{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3)}
.sc-sel-bar{font-family:inherit;font-size:11.5px;border-radius:8px;border:1px solid rgba(255,255,255,.35);padding:5px 8px;background:#fff;color:#1B2232}
.sc-studio{display:grid;grid-template-columns:245px minmax(0,1fr) 290px;gap:10px;min-height:600px;align-items:stretch}
#v-scenario.sc-full .sc-studio{flex:1;min-height:0;height:calc(100vh - 88px)}
@media (max-width:1180px){.sc-studio{grid-template-columns:1fr;min-height:auto}}
.sc-col{background:#fff;border:1px solid #d7e0ea;border-radius:13px;display:flex;flex-direction:column;overflow:hidden;min-height:0}
.sc-col-hd{padding:9px 12px;background:#f4f7fa;border-bottom:1px solid #e2e8f0;font-size:12.5px;font-weight:800;color:#1B2232;display:flex;justify-content:space-between;align-items:center}
.sc-scroll{flex:1;overflow:auto;padding:9px 10px}
.sc-cat{margin-bottom:8px;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden}
.sc-cat summary{padding:7px 10px;font-size:11.5px;font-weight:800;cursor:pointer;background:#f8fafc;display:flex;justify-content:space-between}
.sc-item{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 9px;border-top:1px solid #f1f5f9;font-size:11.5px;cursor:pointer}
.sc-item:hover{background:#fdf4f5}.sc-item.on{background:#e7f7ef;font-weight:700;color:#0f6d43}
.sc-plus{border:0;width:21px;height:21px;border-radius:6px;font-weight:800;cursor:pointer;flex:0 0 21px;color:#fff}
.sc-canvas-wrap{flex:1;overflow:auto;background:#f8fafc;display:flex;align-items:flex-start;justify-content:center;padding:8px}
.sc-canvas-inner{transform-origin:top center;transition:transform .12s}
.sc-foot{border-top:1px solid #e2e8f0;background:#fff;padding:8px 12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.sc-kpi-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sc-kp{background:#f5f8fc;border:1px solid #dbe4ee;border-radius:8px;padding:4px 9px;font-size:11px}
.sc-ptabs{display:flex;background:#eef2f6;padding:4px;gap:4px;border-bottom:1px solid #e2e8f0}
.sc-ptab{flex:1;border:0;background:transparent;font-family:inherit;font-size:11px;font-weight:700;padding:6px 4px;border-radius:7px;cursor:pointer;color:#334155}
.sc-ptab.on{background:#fff;color:#A50F1E;box-shadow:0 1px 3px rgba(0,0,0,.09)}
.sc-fg{margin-bottom:7px}.sc-fg label{display:flex;justify-content:space-between;font-size:10.8px;font-weight:700;color:#33465c;margin-bottom:2px}
.sc-in,.sc-sel{width:100%;font-family:inherit;border:1px solid #c3d0de;border-radius:7px;padding:5px 7px;font-size:11.8px;color:#172233;background:#fff}
.sc-row2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.sc-chk{display:flex;align-items:center;gap:5px;font-size:11px;margin:3px 0}
.sc-adv{border-radius:9px;padding:8px 10px;margin-bottom:7px;font-size:11.2px;line-height:1.75;border:1px solid #dbe4ee;background:#f8fafc}
.sc-adv.red{background:#fdecec;border-color:#f0bcbc;color:#8e1919}.sc-adv.warn{background:#fff6df;border-color:#efd28a;color:#734800}
.sc-adv.ok{background:#e7f7ef;border-color:#a9e0c2;color:#0f6d43}.sc-adv.tip{background:#eef5fc;border-color:#bfd9f2;color:#1e3a5f}
.sc-adv b{display:block;font-size:11.5px}.sc-adv button{margin-top:5px;border:0;background:#1B2232;color:#fff;font-family:inherit;font-size:10.8px;font-weight:700;padding:4px 9px;border-radius:6px;cursor:pointer}
.sc-hbar{height:9px;background:#e2e8f0;border-radius:999px;overflow:hidden;min-width:130px}.sc-hbar i{display:block;height:100%;background:#0E8C6B}
.sc-zoom{display:flex;gap:4px;align-items:center}.sc-zoom button{border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:2px 8px;cursor:pointer;font-weight:700;font-size:11.5px}
.sc-appbar-btn{margin-right:auto;border:1px solid rgba(255,255,255,.35);background:linear-gradient(135deg,#C9A24B 0%,#e0be6a 100%);color:#1B2232;font-family:inherit;font-size:11.5px;font-weight:800;padding:7px 11px;border-radius:10px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;box-shadow:0 4px 12px -4px rgba(0,0,0,.35)}
.sc-appbar-btn:hover{filter:brightness(1.06)}
.sc-qa-btn{margin-top:9px;width:100%;border:1px solid #C9A24B;background:linear-gradient(135deg,#fff9e6 0%,#fef3c7 100%);color:#1B2232;font-family:inherit;font-size:12px;font-weight:800;padding:9px 12px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;text-align:right}
.sc-qa-btn span{display:inline-flex;align-items:center;gap:6px}
.sc-qa-btn small{font-weight:600;color:#734800;font-size:10.5px}
@media (max-width:520px){.sc-appbar-btn .sc-ab-long{display:none}}
`;
  document.head.appendChild(st);

  const sec = document.createElement('section');
  sec.id = 'v-scenario'; sec.className = 'view';
  sec.innerHTML = `<div class="sc-bar"><div><h2>سناریوساز گرافیکی و فلوچارت خدمات بانکی</h2><small>مدل‌سازی تمام‌صفحه • درختواره ۲۳ خدمت • ارتباطات گرافیکی ضوابط و مشاوره هوشمند لحظه‌ای</small></div>
  <div class="sc-acts"><select id="scPreset" class="sc-sel-bar"><option value="corp_prod">الگو: تولیدی بزرگ</option><option value="contractor">الگو: پیمانکار عمرانی</option><option value="real_biz">الگو: حقیقی کسب‌وکار</option><option value="muni_case">الگو: شهرداری نمونه</option></select>
  <button type="button" class="sc-btn gold" id="scOptAll">بهینه‌سازی کل سناریو</button><button type="button" class="sc-btn grn" id="scSave">ذخیره</button><button type="button" class="sc-btn ghost" id="scLoad">بارگذاری</button><button type="button" class="sc-btn ghost" id="scExpSvg">دانلود SVG</button><button type="button" class="sc-btn ghost" id="scCopySum">کپی خلاصه</button><button type="button" class="sc-btn" id="scFullBtn">تمام‌صفحه ⛶</button></div></div>
  <div class="sc-studio"><aside class="sc-col"><div class="sc-col-hd"><span>درختواره خدمات بانکی</span><span id="scTreeCnt" style="font-size:10.5px;color:#0E8C6B"></span></div><div class="sc-scroll" id="scTree"></div></aside>
  <main class="sc-col"><div class="sc-col-hd"><span>فلوچارت پویای ارتباطات</span><div class="sc-zoom"><button type="button" id="scZmOut">−</button><span id="scZmLbl" style="font-size:10.5px;min-width:38px;text-align:center">۱۰۰٪</span><button type="button" id="scZmIn">+</button><button type="button" id="scZmFit">تنظیم</button></div></div><div class="sc-canvas-wrap" id="scWrap"><div class="sc-canvas-inner" id="scCanvas"></div></div><div class="sc-foot" id="scFoot"></div></main>
  <aside class="sc-col"><div class="sc-ptabs"><button type="button" class="sc-ptab on" data-sct="cust">مشتری</button><button type="button" class="sc-ptab" data-sct="node">گره انتخابی</button><button type="button" class="sc-ptab" data-sct="adv">مشاور زنده <span id="scAdvCnt"></span></button></div><div class="sc-scroll" id="scRight"></div></aside></div>`;
  screen.appendChild(sec);

  if(typeof TITLES !== 'undefined' && TITLES) TITLES.scenario = ['سناریوساز گرافیکی', 'فلوچارت تمام‌صفحه خدمات بانکی و مشاوره هوشمند'];
  else if(root.TITLES) root.TITLES.scenario = ['سناریوساز گرافیکی', 'فلوچارت تمام‌صفحه خدمات بانکی و مشاوره هوشمند'];
  const goView = (v, push) => { if(typeof show === 'function') show(v, push); else if(typeof root.show === 'function') root.show(v, push); };
  const getHist = () => (typeof HIST !== 'undefined' && Array.isArray(HIST)) ? HIST : (Array.isArray(root.HIST) ? root.HIST : null);
  const ic = (name, sz) => { try { return typeof ICON === 'function' ? ICON(name, sz || 19) : ''; } catch(e){ return ''; } };
  const notify = msg => { try { if(typeof toast === 'function') toast(msg); } catch(e){} };

  const nav = document.querySelector('.nav');
  if(nav && !nav.querySelector('button[data-go="scenario"]')){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pcx'; b.dataset.go = 'scenario';
    b.innerHTML = ic('chart', 19) + '<span>سناریوساز گرافیکی</span><i class="kbd">Alt+S</i>';
    b.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('scenario', false); };
    const proBtn = nav.querySelector('button[data-go="protools"]');
    if(proBtn && proBtn.nextSibling) nav.insertBefore(b, proBtn.nextSibling); else nav.appendChild(b);
  }
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){ const c = document.createElement('button'); c.className = 'uni-card'; c.style.borderColor = '#C9A24B'; c.style.background = '#fffdf4'; c.innerHTML = '<b>سناریوساز گرافیکی (تمام‌صفحه)</b><small>فلوچارت پویا، درختواره ۲۳ خدمت، بهینه‌سازی آنی و مشاور هوشمند لحظه‌ای</small>'; c.onclick = () => goView('scenario'); uniGrid.prepend(c); }
  const proGrid = document.querySelector('#v-home .sh-pro-grid');
  if(proGrid){ const c = document.createElement('button'); c.type = 'button'; c.className = 'sh-pro-card'; c.innerHTML = `<span class="sh-pro-ic" style="background:#C9A24B">${ic('chart',20)}</span><div><b>سناریوساز گرافیکی تمام‌صفحه</b><small>فلوچارت پویا، درختواره خدمات و مشاور زنده</small></div>`; c.onclick = () => goView('scenario'); proGrid.prepend(c); }
  const appbar = document.querySelector('header.appbar');
  if(appbar && !appbar.querySelector('#scAppbarBtn')){
    const ab = document.createElement('button'); ab.type = 'button'; ab.id = 'scAppbarBtn'; ab.className = 'sc-appbar-btn';
    ab.title = 'سناریوساز گرافیکی تمام‌صفحه (Alt+S)';
    ab.innerHTML = ic('chart', 15) + '<span>سناریوساز<span class="sc-ab-long"> گرافیکی</span></span>';
    ab.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('scenario', false); };
    const av = appbar.querySelector('.avatar');
    if(av) appbar.insertBefore(ab, av); else appbar.appendChild(ab);
  }
  const qaCard = document.querySelector('#v-home .qa');
  if(qaCard && !qaCard.querySelector('#scQaBtn')){
    const qb = document.createElement('button'); qb.type = 'button'; qb.id = 'scQaBtn'; qb.className = 'sc-qa-btn';
    qb.innerHTML = `<span>${ic('chart',16)}<b>سناریوساز گرافیکی تمام‌صفحه</b><small>(فلوچارت ۲۳ خدمت و مشاوره زنده)</small></span><b>‹</b>`;
    qb.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('scenario', false); };
    qaCard.appendChild(qb);
  }
  const toolArr = (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) ? TOOLS : (Array.isArray(root.TOOLS) ? root.TOOLS : null);
  if(toolArr && !toolArr.some(x => x.id === 'scenario')){ toolArr.unshift({ id:'scenario', t:'سناریوساز گرافیکی تمام‌صفحه (فلوچارت خدمات)', d:'مدل‌سازی بصری مشتری، درختواره ۲۳ خدمت، گراف ضوابط، بهینه‌سازی کل سناریو و مشاوره زنده', ic:'chart', col:'#C9A24B' }); if(typeof renderToolList === 'function'){ try { renderToolList(); } catch(e){} } }
  if(typeof openTool === 'function' && !openTool._scenarioHook){ const _prev = openTool; const w = function(id){ if(id === 'scenario'){ goView('scenario', true); return; } return _prev.apply(this, arguments); }; w._scenarioHook = 1; root.openTool = w; try { openTool = w; } catch(e){} }
  try { if(typeof SM_TOOLS !== 'undefined' && Array.isArray(SM_TOOLS) && typeof SM_FN !== 'undefined'){ const g = SM_TOOLS.find(x => x.g === 'مجموعه‌های پیشرفته و بین‌المللی'); if(g && !g.items.some(i => i[0] === 'scenario')){ g.items.unshift(['scenario','chart','#C9A24B','سناریوساز گرافیکی تمام‌صفحه','فلوچارت تعاملی ارتباط خدمات، درختواره ۲۳ خدمت و مشاور زنده']); SM_FN.scenario = () => goView('scenario'); } } } catch(e){}
  document.addEventListener('fullscreenchange', () => {
    if(!document.fullscreenElement && sec.classList.contains('sc-full')){
      sec.classList.remove('sc-full');
      const fb = sec.querySelector('#scFullBtn'); if(fb) fb.textContent = 'تمام‌صفحه ⛶';
    }
  });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && sec.classList.contains('sc-full')){
      if(e.preventDefault) e.preventDefault();
      if(e.stopPropagation) e.stopPropagation();
      toggleFull(false); return;
    }
    if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyS' || e.key === 's' || e.key === 'S')){
      if(e.preventDefault) e.preventDefault();
      const h = getHist(); if(h) h.length = 0; goView('scenario', false);
    }
  }, true);

  let state = JSON.parse(JSON.stringify(PRESETS.corp_prod)), selectedUid = 'wc', rightTab = 'cust', zoom = 1, lastEv = null;
  function toggleFull(force){
    const on = force !== undefined ? force : !sec.classList.contains('sc-full');
    sec.classList.toggle('sc-full', on);
    sec.querySelector('#scFullBtn').textContent = on ? 'خروج از تمام‌صفحه ✕' : 'تمام‌صفحه ⛶';
    if(on && sec.requestFullscreen){ try { sec.requestFullscreen().catch(()=>{}); } catch(e){} }
    else if(!on && document.fullscreenElement && document.exitFullscreen){ try { document.exitFullscreen().catch(()=>{}); } catch(e){} }
  }
  function renderTree(){
    const el = sec.querySelector('#scTree'), activeIds = new Set(state.nodes.map(n => n.id));
    sec.querySelector('#scTreeCnt').textContent = fa(activeIds.size) + ' فعال';
    el.innerHTML = TREE_CATS.map(cat => `<details class="sc-cat" open><summary><span style="color:${cat.color}">● ${esc(cat.title)}</span><span>${fa(cat.items.length)}</span></summary>${cat.items.map(it => { const on = activeIds.has(it.id); return `<div class="sc-item${on?' on':''}" data-tid="${it.id}"><span>${esc(it.t)}</span><button type="button" class="sc-plus" style="background:${on?'#dc2626':cat.color}">${on?'−':'+'}</button></div>`; }).join('')}</details>`).join('');
    el.querySelectorAll('.sc-item').forEach(row => { row.onclick = () => { const id = row.dataset.tid, i = state.nodes.findIndex(n => n.id === id); if(i >= 0){ state.nodes.splice(i, 1); if(selectedUid === id) selectedUid = state.nodes[0]?.id || null; } else { const m = getCat(id); state.nodes.push({ id, amt:m.defAmt, term:m.defTerm }); selectedUid = id; rightTab = 'node'; } renderAll(); }; });
  }
  function renderRight(ev){
    sec.querySelectorAll('.sc-ptab').forEach(b => b.classList.toggle('on', b.dataset.sct === rightTab));
    const alerts = ev.advice.filter(a => a.lv !== 'ok').length;
    sec.querySelector('#scAdvCnt').textContent = alerts ? `(${fa(alerts)})` : '✓';
    const box = sec.querySelector('#scRight'), p = state.profile;
    if(rightTab === 'cust'){
      box.innerHTML = `<div class="sc-fg"><label>نام مشتری</label><input id="scpName" class="sc-in" value="${esc(state.name||'')}"></div>
      <div class="sc-row2"><div class="sc-fg"><label>نوع مشتری</label><select id="scpType" class="sc-sel"><option value="legal"${p.ptype==='legal'?' selected':''}>حقوقی</option><option value="real"${p.ptype==='real'?' selected':''}>حقیقی</option></select></div>
      <div class="sc-fg"><label>بخش</label><select id="scpSec" class="sc-sel"><option value="production"${p.sector==='production'?' selected':''}>تولیدی</option><option value="trade"${p.sector==='trade'?' selected':''}>بازرگانی</option><option value="contracting"${p.sector==='contracting'?' selected':''}>پیمانکاری</option><option value="service"${p.sector==='service'?' selected':''}>خدماتی</option><option value="muni"${p.sector==='muni'?' selected':''}>شهرداری</option><option value="other"${p.sector==='other'?' selected':''}>سایر</option></select></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>رتبه اعتباری</label><select id="scpRate" class="sc-sel">${['A','B','C','D','E'].map(r=>`<option value="${r}"${p.rating===r?' selected':''}>${r}</option>`).join('')}</select></div>
      <div class="sc-fg"><label>وثیقه</label><select id="scpColl" class="sc-sel"><option value="1"${+p.coll===1?' selected':''}>نوع ۱</option><option value="2"${+p.coll===2?' selected':''}>نوع ۲</option><option value="3"${+p.coll===3?' selected':''}>نوع ۳</option></select></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>درجه شعبه</label><select id="scpBr" class="sc-sel">${[['4','درجه ۴'],['3','درجه ۳'],['2','درجه ۲'],['1','درجه ۱'],['0','ممتاز'],['m','مستقل']].map(x=>`<option value="${x[0]}"${String(p.branch)===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select></div>
      <div class="sc-fg"><label>سپرده معدل</label><select id="scpDep" class="sc-sel"><option value="st5"${p.avgDep==='st5'?' selected':''}>کوتاه ۵٪</option><option value="cur"${p.avgDep==='cur'?' selected':''}>جاری ۰٪</option></select></div></div>
      <div class="sc-fg"><label><span>معدل سپرده (م.ر)</span><b>${num(p.avgAmt,1)}</b></label><input id="scpAvg" class="sc-in" type="number" step="1" value="${p.avgAmt}"></div>
      <div class="sc-fg"><label><span>دوره معدل‌گیری</span><b>${fa(p.avgK)} ماه</b></label><input id="scpK" type="range" min="1" max="12" value="${p.avgK}" style="width:100%"></div>
      <div class="sc-row2"><div class="sc-fg"><label>فروش سالانه</label><input id="scpSales" class="sc-in" type="number" step="10" value="${p.sales||0}"></div><div class="sc-fg"><label>مانده گردش</label><input id="scpExWc" class="sc-in" type="number" step="5" value="${p.existingWc||0}"></div></div>
      <div class="sc-fg"><label>حقوق واریزی ماهانه</label><input id="scpPay" class="sc-in" type="number" step="5" value="${p.payroll||0}"></div>
      <div class="sc-fg"><label>بازگشت ارز</label><select id="scpFx" class="sc-sel"><option value="ok"${p.fx==='ok'?' selected':''}>مجاز (≥۸۰٪)</option><option value="70"${p.fx==='70'?' selected':''}>۷۰–۷۹٪ (منع ریالی)</option><option value="60"${p.fx==='60'?' selected':''}>۶۰–۶۹٪ (منع ریالی)</option><option value="lt60"${p.fx==='lt60'?' selected':''}>زیر ۶۰٪ (مسدود)</option></select></div>
      <label class="sc-chk"><input type="checkbox" id="scpAud"${p.audited?' checked':''}>صورت مالی حسابرسی‌شده</label><label class="sc-chk"><input type="checkbox" id="scpSal"${p.salary?' checked':''}>واریز حقوق حقیقی</label><label class="sc-chk"><input type="checkbox" id="scpNc"${p.nonCurrent?' checked':''}>بدهی غیرجاری</label><label class="sc-chk"><input type="checkbox" id="scpBn"${p.bounced?' checked':''}>چک برگشتی</label><label class="sc-chk"><input type="checkbox" id="scp141"${p.art141?' checked':''}>ماده ۱۴۱</label>`;
      const bind = (id, fn, evn='input') => { const e = box.querySelector('#'+id); if(e) e.addEventListener(evn, () => { fn(e); renderAll(); }); };
      bind('scpName', e=>state.name=e.value); bind('scpType', e=>p.ptype=e.value,'change'); bind('scpSec', e=>p.sector=e.value,'change'); bind('scpRate', e=>p.rating=e.value,'change'); bind('scpColl', e=>p.coll=+e.value,'change'); bind('scpBr', e=>p.branch=e.value,'change'); bind('scpDep', e=>p.avgDep=e.value,'change'); bind('scpAvg', e=>p.avgAmt=toNum(e.value,0)); bind('scpK', e=>p.avgK=+e.value); bind('scpSales', e=>p.sales=toNum(e.value,0)); bind('scpExWc', e=>p.existingWc=toNum(e.value,0)); bind('scpPay', e=>p.payroll=toNum(e.value,0)); bind('scpFx', e=>p.fx=e.value,'change'); bind('scpAud', e=>p.audited=e.checked,'change'); bind('scpSal', e=>p.salary=e.checked,'change'); bind('scpNc', e=>p.nonCurrent=e.checked,'change'); bind('scpBn', e=>p.bounced=e.checked,'change'); bind('scp141', e=>p.art141=e.checked,'change');
    } else if(rightTab === 'node'){
      const nd = state.nodes.find(n => n.id === selectedUid), evN = ev.nodes.find(n => n.uid === selectedUid);
      if(!nd || !evN){ box.innerHTML = '<div class="sc-adv">روی یکی از جعبه‌های خدمت روی فلوچارت کلیک کنید.</div>'; return; }
      box.innerHTML = `<div class="sc-adv ${evN.status==='red'?'red':evN.status==='warn'?'warn':'ok'}"><b>${esc(evN.title)} — ${esc(evN.badge)}</b>مرجع: ${esc(evN.auth)}<br>مأخذ: ${esc(evN.src)}</div>
      <div class="sc-fg"><label>مبلغ (م.ر)</label><input id="scnAmt" class="sc-in" type="number" value="${nd.amt}"></div><div class="sc-fg"><label>مدت (ماه)</label><input id="scnTerm" class="sc-in" type="number" min="1" max="60" value="${nd.term}"></div>
      ${evN.cap!=null?`<div class="sc-kp" style="margin-bottom:6px">سقف: <b>${bn(evN.cap)}</b></div>`:''}${evN.used>0?`<div class="sc-kp" style="margin-bottom:6px">مصرف معدل: <b>${bn(evN.used)}</b></div>`:''}${evN.pay>0?`<div class="sc-kp" style="margin-bottom:6px">قسط: <b>${bn(evN.pay)}</b></div>`:''}
      ${evN.notes.map(t=>`<div class="sc-adv">${esc(t)}</div>`).join('')}
      <div style="display:flex;gap:6px;margin-top:8px">${evN.cap>0?`<button type="button" class="sc-btn grn" id="scnClamp">روی سقف (${num(evN.cap,1)})</button>`:''}<button type="button" class="sc-btn red" id="scnDel">حذف</button></div>`;
      box.querySelector('#scnAmt').oninput = e => { nd.amt = toNum(e.target.value, 0); renderAll(); };
      box.querySelector('#scnTerm').oninput = e => { nd.term = Math.max(1, Math.round(toNum(e.target.value, 1))); renderAll(); };
      const cl = box.querySelector('#scnClamp'); if(cl) cl.onclick = () => { nd.amt = Math.floor(evN.cap * 10) / 10; renderAll(); };
      box.querySelector('#scnDel').onclick = () => { state.nodes = state.nodes.filter(x => x.id !== nd.id); selectedUid = state.nodes[0]?.id || null; renderAll(); };
    } else {
      box.innerHTML = `<div class="sc-kp" style="margin-bottom:8px;padding:7px 9px">سلامت سناریو: <b style="color:${ev.health>=80?'#0E8C6B':ev.health>=55?'#B45309':'#B91C1C'}">${fa(ev.health)} / ۱۰۰</b></div>` +
        ev.advice.map(a => `<div class="sc-adv ${a.lv}"><b>${esc(a.t)}</b>${esc(a.d)}${a.fix?`<br><button type="button" data-fix="${a.fix.id}">${esc(a.fix.label)} ←</button>`:''}</div>`).join('') +
        (ev.proSnap ? `<div class="sc-adv tip"><b>تحلیل بازل ۴ / RAROC</b>CRE20: ${fa(ev.proSnap.rwPct)}٪ | RWA: ${bn(ev.proSnap.rwa)} | RAROC: ${fa(ev.proSnap.raroc)}٪</div>` : '');
      box.querySelectorAll('[data-fix]').forEach(btn => { btn.onclick = () => { state = applyFix(state, btn.dataset.fix); notify('اصلاح هوشمند اعمال شد ✓'); renderAll(); }; });
    }
  }
  function renderAll(){
    const ev = evaluateScenario({ ...state, custName: state.name }); ev.custName = state.name; lastEv = ev;
    renderTree();
    const canvas = sec.querySelector('#scCanvas'); canvas.innerHTML = buildFlowSVG(ev, selectedUid, false); canvas.style.transform = `scale(${zoom})`;
    canvas.querySelectorAll('g.sc-node').forEach(g => { g.onclick = () => { selectedUid = g.dataset.uid; rightTab = 'node'; renderAll(); }; });
    sec.querySelector('#scZmLbl').textContent = fa(Math.round(zoom * 100)) + '٪';
    sec.querySelector('#scFoot').innerHTML = `<div class="sc-kpi-row"><span class="sc-kp">جمع سبد: <b>${bn(ev.totals.all)}</b></span><span class="sc-kp">تسهیلات: <b>${bn(ev.totals.credit)}</b></span><span class="sc-kp">تعهدات: <b>${bn(ev.totals.commit)}</b></span><span class="sc-kp">زنجیره: <b>${bn(ev.totals.supply)}</b></span><span class="sc-kp">قسط ماهانه: <b>${bn(ev.totals.monthlyPay)}</b></span><span class="sc-kp">سلامت: <b style="color:${ev.health>=80?'#0E8C6B':ev.health>=55?'#B45309':'#B91C1C'}">${fa(ev.health)}٪</b></span></div><div style="display:flex;align-items:center;gap:8px;font-size:11px"><span>مصرف معدل (${fa(ev.totals.avgPct)}٪):</span><div class="sc-hbar"><i style="width:${ev.totals.avgPct}%"></i></div></div>`;
    renderRight(ev);
  }

  sec.querySelector('#scFullBtn').onclick = () => toggleFull();
  sec.querySelector('#scPreset').onchange = e => { if(PRESETS[e.target.value]){ state = JSON.parse(JSON.stringify(PRESETS[e.target.value])); selectedUid = state.nodes[0]?.id || null; renderAll(); } };
  sec.querySelector('#scOptAll').onclick = () => { state = applyFix(state, 'optimize_all'); rightTab = 'adv'; notify('بهینه‌سازی کل سناریو انجام شد ✨'); renderAll(); };
  sec.querySelector('#scSave').onclick = () => { try { localStorage.setItem('shahr_scenario_saved', JSON.stringify(state)); notify('سناریو ذخیره شد ✓'); } catch(e){} };
  sec.querySelector('#scLoad').onclick = () => { try { const r = localStorage.getItem('shahr_scenario_saved'); if(!r){ notify('سناریویی ذخیره نشده'); return; } state = JSON.parse(r); selectedUid = state.nodes[0]?.id || null; renderAll(); notify('بازیابی شد ✓'); } catch(e){} };
  sec.querySelector('#scExpSvg').onclick = () => { if(!lastEv) return; const b = new Blob([buildFlowSVG(lastEv, null, true)], { type:'image/svg+xml;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'shahr_scenario_flowchart.svg'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250); };
  sec.querySelector('#scCopySum').onclick = () => { if(!lastEv) return; const txt = `خلاصه سناریو — ${state.name}\nجمع: ${bn(lastEv.totals.all)} | سلامت: ${fa(lastEv.health)}/۱۰۰\n` + lastEv.nodes.map((n,i)=>`${fa(i+1)}) ${n.title}: ${n.amt?bn(n.amt):n.badge} (${n.auth})`).join('\n'); if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => notify('کپی شد ✓')); };
  sec.querySelector('#scZmIn').onclick = () => { zoom = clamp(zoom + 0.12, 0.55, 1.5); renderAll(); };
  sec.querySelector('#scZmOut').onclick = () => { zoom = clamp(zoom - 0.12, 0.55, 1.5); renderAll(); };
  sec.querySelector('#scZmFit').onclick = () => { const w = sec.querySelector('#scWrap'); zoom = w && w.clientWidth > 200 ? clamp((w.clientWidth - 20) / 1040, 0.55, 1.15) : 1; renderAll(); };
  sec.querySelector('.sc-ptabs').addEventListener('click', e => { const b = e.target.closest('.sc-ptab'); if(!b) return; rightTab = b.dataset.sct; renderRight(lastEv); });

  renderAll();
  root.ScenarioBuilderUI = { version:'1.0.0', renderAll, toggleFull, getState: () => state };
})(typeof globalThis !== 'undefined' ? globalThis : this);
