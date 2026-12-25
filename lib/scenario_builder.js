/* سناریوساز گرافیکی و فلوچارت تعاملی تمام‌صفحه v2.0 — سامانه مشاور اعتباری بانک شهر (۱۰۰٪ آفلاین) */
(function(root){
  'use strict';

  const toEn = s => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
    .replace(/٬/g, ',').replace(/٫/g, '.');
  const normFa = s => toEn(s).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase().trim();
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
  const estTextWidth = (str, fs = 10, bold = false) => {
    let w = 0;
    const s = String(str || '').replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
    for(const ch of s){
      if(ch === ' ') w += 0.28;
      else if(ch === '\u200c') w += 0.08;
      else if(/[اأإآلإلآ]/.test(ch)) w += 0.30;
      else if(/[iIljtfr.,:;!|()\[\]\/·•]/.test(ch)) w += 0.32;
      else if(/[mwMW@%]/.test(ch)) w += 0.80;
      else if(/[0-9۰-۹٠-٩]/.test(ch)) w += 0.56;
      else if(/[A-Za-z]/.test(ch)) w += 0.56;
      else if(/[شسصضفقغظط]/.test(ch)) w += 0.66;
      else w += 0.53;
    }
    return w * fs * (bold ? 1.07 : 1.0) * 1.06;
  };
  const clipTxt = (str, maxW, fs = 10, bold = false) => {
    const s = String(str == null ? '' : str).replace(/\s+/g, ' ').trim();
    if(!s || estTextWidth(s, fs, bold) <= maxW) return s;
    const ell = '…', ellW = estTextWidth(ell, fs, bold);
    let out = '';
    for(const ch of s){
      if(estTextWidth(out + ch, fs, bold) + ellW > maxW) break;
      out += ch;
    }
    return (out.trim() || s.slice(0, 1)) + ell;
  };
  // Cross-browser SVG RTL fix: keep <svg> in direction="ltr" so text-anchor="end" ALWAYS anchors the visual RIGHT edge,
  // and wrap mixed Persian+number strings in Unicode RLE/PDF so word order stays strictly RTL on Chrome/Edge/Firefox/Safari.
  const rt = (str, maxW, fs = 10, bold = false) => {
    const t = maxW ? clipTxt(str, maxW, fs, bold) : String(str == null ? '' : str);
    return '\u202B' + esc(t) + '\u202C';
  };
  const authShort = a => String(a || '')
    .replace('کمیته عالی / هیأت عامل', 'هیأت عامل')
    .replace('کمیته امور اعتبارات', 'کمیته اعتبارات')
    .replace('منطقه / حوزه', 'منطقه')
    .replace('شعبه مستقل / منطقه', 'مستقل / منطقه');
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

  // ---------- درختواره ۲۳ خدمت بانکی در ۴ دسته ----------
  const TREE_CATS = [
    { id:'fac', title:'تسهیلات و تأمین مالی', color:'#A50F1E', items:[
      { id:'wc',       t:'سرمایه در گردش',             group:'fac', bucket:'credit', usesAvg:true,  defAmt:40, defTerm:12, src:'ضوابط ۱۴۰۵ — فصل ۴' },
      { id:'faalan',   t:'فعالان اقتصادی (مرابحه)',      group:'fac', bucket:'credit', usesAvg:true,  defAmt:35, defTerm:36, src:'جدول ۷ و ۱۹' },
      { id:'khord',    t:'تسهیلات خرد',                 group:'fac', bucket:'credit', usesAvg:false, defAmt:4,  defTerm:36, src:'ضوابط ۱۴۰۵ — خرد' },
      { id:'aghsati',  t:'فروش اقساطی ماشین‌آلات',     group:'fac', bucket:'credit', usesAvg:true,  defAmt:25, defTerm:36, src:'ضوابط ۱۴۰۵' },
      { id:'joaleh',   t:'جعاله (تعمیر / خدمات)',       group:'fac', bucket:'credit', usesAvg:true,  defAmt:10, defTerm:24, src:'ضوابط ۱۴۰۵' },
      { id:'sakht',    t:'مشارکت مدنی ساختمان',         group:'fac', bucket:'credit', usesAvg:true,  defAmt:50, defTerm:24, src:'جدول ۴ ضوابط' },
      { id:'dein',     t:'خرید دین چک',                 group:'fac', bucket:'supply', usesAvg:true,  defAmt:12, defTerm:2,  src:'فصل ۴ بند ۳.۴' },
      { id:'mozarebe', t:'عقد مضاربه بازرگانی',         group:'fac', bucket:'credit', usesAvg:true,  defAmt:20, defTerm:6,  src:'ضوابط ۱۴۰۵' },
      { id:'nozamen',  t:'بدون ضامن کارکنان',           group:'fac', bucket:'staff',  usesAvg:false, defAmt:3,  defTerm:36, src:'جدول ۲۰ ضوابط' }
    ]},
    { id:'dep', title:'منابع، طرح‌های میانگین و رفاه', color:'#0E8C6B', items:[
      { id:'dep_cur',  t:'سپرده جاری (دسته‌چک/LC)',    group:'dep', bucket:'source', usesAvg:false, defAmt:0, defTerm:12, src:'فصل ۳ ضوابط' },
      { id:'dep_st5',  t:'سپرده کوتاه‌مدت ۵٪',           group:'dep', bucket:'source', usesAvg:false, defAmt:0, defTerm:12, src:'جدول ۲/۴/۶' },
      { id:'hamdeli',  t:'همدلی شهر (تایپ ۸۲۴)',         group:'dep', bucket:'credit', usesAvg:true,  defAmt:5, defTerm:12, src:'بخشنامه ۴۳۳۲۰۰' },
      { id:'morvarid', t:'مروارید شهر ۳ (تخفیف ۳۰٪)',    group:'dep', bucket:'perk',   usesAvg:false, defAmt:0, defTerm:12, src:'بخشنامه ۲۳۴۷۹۴' },
      { id:'staff_pay',t:'بسته کارکنان — حقوق واریزی',   group:'dep', bucket:'staff',  usesAvg:false, defAmt:0, defTerm:36, src:'بخشنامه ۸۸۲۳۴۳ (د-۲)' },
      { id:'staff_avg',t:'بسته کارکنان — میانگین ۳ماهه', group:'dep', bucket:'staff',  usesAvg:true,  defAmt:0, defTerm:36, src:'بخشنامه ۸۸۲۳۴۳ (د-۱)' }
    ]},
    { id:'cmt', title:'تعهدات و زنجیره تأمین', color:'#1F5F8B', items:[
      { id:'guar_t',   t:'ضمانت‌نامه مناقصه / مزایده',       group:'cmt', bucket:'commit', usesAvg:false, defAmt:20, defTerm:6,  src:'جدول ۱۳ (سپرده ۲٪)' },
      { id:'guar_p',   t:'ضمانت‌نامه حسن انجام/پیش‌پرداخت',  group:'cmt', bucket:'commit', usesAvg:false, defAmt:30, defTerm:12, src:'جدول ۱۳ (سپرده ۱۰٪)' },
      { id:'gpay',     t:'ضمانت‌نامه تعهد پرداخت',           group:'cmt', bucket:'commit', usesAvg:false, defAmt:15, defTerm:12, src:'جدول ۱۴ (سپرده ۲۰٪)' },
      { id:'lc',       t:'اعتبار اسنادی داخلی (LC)',         group:'cmt', bucket:'commit', usesAvg:false, defAmt:40, defTerm:6,  src:'جدول ۱۵/۱۶ (۵٪ جاری)' },
      { id:'gam',      t:'اوراق گام',                        group:'cmt', bucket:'supply', usesAvg:false, defAmt:80, defTerm:6,  src:'۲۰۰٪ فروش' },
      { id:'barat',    t:'برات الکترونیکی',                  group:'cmt', bucket:'supply', usesAvg:false, defAmt:45, defTerm:6,  src:'۹۰٪ فروش' },
      { id:'factor',   t:'فاکتورینگ / کارت رفاهی گام',       group:'cmt', bucket:'supply', usesAvg:false, defAmt:30, defTerm:12, src:'بخشنامه ۱۷۲۵۸۲' }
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

  const LAYOUT_MODES = [
    { id:'flow',      label:'جریانی (۴ ستونه)' },
    { id:'compact',   label:'فشرده (۲ ردیفه)' },
    { id:'hierarchy', label:'هرمی (بالا به پایین)' },
    { id:'radial',    label:'شعاعی (منظومه‌ای)' }
  ];
  const EDGE_STYLES = [
    { id:'bezier',   label:'منحنی نرم' },
    { id:'ortho',    label:'مهندسی (زاویه‌دار)' },
    { id:'straight', label:'خط مستقیم' }
  ];

  // ---------- موتور ارزیابی سناریو + مشاور هوشمند ----------
  function evaluateScenario(state){
    const p = state.profile || {};
    const rawNodes = Array.isArray(state.nodes) ? state.nodes : [];
    const legal = p.ptype === 'legal', muni = legal && p.sector === 'muni', prod = p.sector === 'production';
    const A = Math.max(0, toNum(p.avgAmt, 0));
    const k = clamp(Math.round(toNum(p.avgK, 3)), 1, 12);
    const dep = p.avgDep === 'st5' ? 'st5' : 'cur';
    const sales = Math.max(0, toNum(p.sales, 0)), existWc = Math.max(0, toNum(p.existingWc, 0)), payroll = Math.max(0, toNum(p.payroll, 0));
    const coll = clamp(Math.round(toNum(p.coll, 2)), 1, 3);
    const oppRate = clamp(toNum(p.oppRate, 20), 5, 50);
    const depRate = dep === 'st5' ? 5 : 0;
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
        if(nd.id === 'dep_cur' && dep === 'st5' && status === 'ok'){ status = 'warn'; notes.push('پروفایل روی کوتاه‌مدت ۵٪ است.'); }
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
        else badge = 'پوشش ۵٪ (منطبق)';
      } else if(nd.id === 'gam' || nd.id === 'barat' || nd.id === 'factor'){
        sourceNode = sales > 0 ? 'sales' : 'coll';
        const mult = nd.id === 'gam' ? 2.0 : nd.id === 'barat' ? 0.9 : (prod ? 0.9 : 0.6);
        cap = (!legal && nd.id === 'factor') ? 5 : (sales > 0 ? Math.max(0, sales * mult - existWc) : 0);
        if(nd.id === 'factor' && !legal) badge = 'کارت گام ۵ م.ر';
        else if(sales <= 0){ if(status === 'ok') status = 'warn'; badge = 'فروش نامشخص'; }
        else if(amt > cap && status === 'ok'){ status = 'warn'; badge = 'بیش از سقف'; }
        else badge = 'بدون معدل (مجاز)';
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
      const edgeLbl = status === 'red'
        ? badge.slice(0, 18)
        : nd.id === 'gam' ? 'فروش ۲۰۰٪ · بی‌معدل'
        : nd.id === 'barat' ? 'فروش ۹۰٪ · بی‌معدل'
        : nd.id === 'factor' ? (!legal ? 'کارت گام ۵ م.ر' : 'زنجیره تأمین')
        : nd.id === 'lc' ? (status === 'warn' ? badge : 'شرط ۵٪ جاری')
        : nd.id === 'staff_pay' ? 'حقوق د-۲ (بی‌معدل)'
        : nd.id === 'staff_avg' ? `معدل آزاد ${num(Math.max(0, A - avgUsed),1)}`
        : nd.id === 'guar_t' ? 'وثیقه ۲٪ نقدی'
        : nd.id === 'guar_p' ? 'وثیقه ۱۰٪ نقدی'
        : nd.id === 'gpay' ? 'وثیقه ۲۰٪ نقدی'
        : nd.id === 'morvarid' ? (status === 'warn' ? badge : 'تخفیف ۳۰٪ کارمزد')
        : nd.id === 'iso20022' ? 'استاندارد SR2026'
        : nd.id === 'khord' ? 'اعتبارسنجی خرد'
        : nd.id === 'nozamen' ? 'ضمانت کسر حقوق'
        : nd.id === 'dep_st5' ? 'سود ۵٪ / ضریب بالا'
        : nd.id === 'dep_cur' ? 'حساب جاری / LC'
        : (used > 0 ? `معدل ${num(used,1)} م.ر` : (status === 'warn' ? badge : (nd.id === 'wc' && sales > 0 ? `فروش ${prod?'۹۰':'۶۰'}٪` : badge)));
      const connType = status === 'red' ? 'red' : (status === 'warn' ? 'warn' : sourceNode);
      edges.push({ from:sourceNode, to:nd.id, status, connType, label:edgeLbl });
    }

    const totalAll = round(totalCredit + totalCommit + totalSupply, 1);
    const taxThr = legal ? 18.525 : 9.975;
    const needTax = totalCredit >= taxThr;
    const needAudit = legal && totalAll > 100 && !p.audited;
    const freeAvg = Math.max(0, round(A - avgUsed, 1));
    const avgPct = A > 0 ? round(clamp((avgUsed / A) * 100, 0, 100), 1) : 0;
    const annualOppCost = round(avgUsed * Math.max(0, oppRate - depRate) / 100, 2);
    const effectiveAllInPct = totalCredit > 0 ? round(23 + (annualOppCost / totalCredit) * 100, 2) : 0;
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
      custName: state.name || 'مشتری جدید',
      profile: p, blockAll, hardBlockReasons, needAudit, needTax, taxThr,
      nodes: evaluated, edges,
      totals: { credit:round(totalCredit,1), commit:round(totalCommit,1), supply:round(totalSupply,1), staff:round(totalStaff,1), all:totalAll, monthlyPay:round(totalMonthlyPay,2), avgTotal:A, avgUsed:round(avgUsed,1), freeAvg, avgPct, annualOppCost, effectiveAllInPct, oppRate, depRate },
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

  // ---------- ابزارهای حرفه‌ای مشاوره اعتباری ----------
  function buildOptimalBundle(profile){
    const p = JSON.parse(JSON.stringify(profile || {}));
    const legal = p.ptype === 'legal', muni = legal && p.sector === 'muni', prod = p.sector === 'production';
    const A = Math.max(0, toNum(p.avgAmt, 0)), k = clamp(Math.round(toNum(p.avgK, 3)), 1, 12);
    const sales = Math.max(0, toNum(p.sales, 0)), existWc = Math.max(0, toNum(p.existingWc, 0)), payroll = Math.max(0, toNum(p.payroll, 0));
    const nodes = [];
    if(p.nonCurrent || p.bounced || (legal && p.art141) || p.fx === 'lt60'){
      nodes.push({ id: p.avgDep === 'st5' ? 'dep_st5' : 'dep_cur', amt:0, term:12 });
      return nodes;
    }
    const cfWc = lookupAvgCoef('wc', p.avgDep === 'st5' ? 'st5' : 'cur', k, 12, '3');
    const maxWcByAvg = avgCapCalc(A, cfWc.v).cap;
    const maxWcBySales = sales > 0 ? Math.max(0, sales * (prod ? 0.9 : 0.6) - existWc) : maxWcByAvg;
    if(sales > 0 || A >= 4){
      const wcAmt = round(Math.max(4, Math.min(maxWcBySales || 12, maxWcByAvg || 12) * 0.75), 1);
      if(wcAmt >= 4 && !(p.fx === '60' || p.fx === '70')) nodes.push({ id:'wc', amt:wcAmt, term:12 });
    }
    if(legal && !muni){
      if(sales >= 40){
        nodes.push({ id:'gam', amt:round(Math.max(10, Math.min(sales * 2 - existWc, sales * 0.5)), 1), term:6 });
        nodes.push({ id:'barat', amt:round(Math.max(10, Math.min(sales * 0.9 - existWc, sales * 0.25)), 1), term:6 });
      }
      if(p.sector === 'contracting'){
        nodes.push({ id:'guar_t', amt:Math.max(10, round(sales * 0.12 || 20, 1)), term:6 });
        nodes.push({ id:'guar_p', amt:Math.max(15, round(sales * 0.20 || 30, 1)), term:12 });
      } else {
        nodes.push({ id:'guar_p', amt:Math.max(10, round(sales * 0.1 || 20, 1)), term:12 });
      }
      if(A >= getParam('morvAvg', 10)) nodes.push({ id:'morvarid', amt:0, term:12 });
      if(payroll >= 10) nodes.push({ id:'staff_pay', amt:0, term:36 });
      if(p.avgDep === 'cur' && A >= 2) nodes.push({ id:'lc', amt:round(Math.min(A / 0.05, Math.max(20, sales * 0.25)), 1), term:6 });
    } else if(!legal){
      if(A >= 2 && !(p.fx === '60' || p.fx === '70')){
        const cfI = lookupAvgCoef('inst', p.avgDep === 'st5' ? 'st5' : 'cur', k, 36);
        const fAmt = round(Math.max(4, Math.min(35, avgCapCalc(A, cfI.v).cap * 0.65)), 1);
        nodes.push({ id:'faalan', amt:fAmt, term:36 });
        nodes.push({ id:'hamdeli', amt:round(Math.max(1, A * 0.18), 1), term:12 });
      }
      nodes.push({ id:'khord', amt:4, term:36 });
      if(p.salary) nodes.push({ id:'nozamen', amt:3, term:36 });
      if(sales >= 20) nodes.push({ id:'factor', amt:5, term:12 });
    } else if(muni){
      nodes.push({ id:'guar_p', amt:Math.max(20, round(sales * 0.08, 1)), term:12 });
      if(p.avgDep === 'cur' && A >= 5) nodes.push({ id:'lc', amt:round(Math.min(A / 0.05, 120), 1), term:6 });
    }
    return nodes;
  }

  function solveTargetDeposit(targetAmt, kind, dep, term){
    const L = Math.max(0.5, toNum(targetAmt, 20));
    const n = clamp(Math.round(toNum(term, 12)), 1, 60);
    const dk = dep === 'st5' ? 'st5' : 'cur';
    const kk = ['inst','wc','bul','ham'].includes(kind) ? kind : 'inst';
    const thr = getParam('avgCoefThr', 10), maxC = getParam('avgCoefMax', 4);
    return [1, 3, 6, 12].map(k => {
      const cf = lookupAvgCoef(kk, dk, k, kk === 'wc' ? Math.min(12, n) : n, kk === 'wc' ? '3' : (kk === 'bul' ? 'end' : null));
      const needA = needAvgCalc(L, cf.v, thr, maxC);
      const capped = L > thr && cf.v > maxC;
      return { k, coef: round(cf.v, 2), effCoef: round(needA > 0 ? L / needA : 0, 2), needAvg: round(needA, 2), capped, ratePct: cf.ratePct || 23, tno: cf.tno || 1 };
    });
  }

  function buildDocumentChecklist(ev){
    const p = ev.profile || {}, ids = new Set(ev.nodes.map(n => n.uid));
    const list = [
      { cat:'هویتی و اعتباری پایه', items:[
        p.ptype === 'legal' ? 'اساسنامه، روزنامه رسمی آخرین تغییرات و مدارک صاحبان امضای مجاز' : 'کارت ملی هوشمند، شناسنامه و مجوز کسب / جواز فعالیت',
        'استعلام سامانه سمات (بدهی غیرجاری)، چک برگشتی و رتبه اعتباری',
        'پرینت گردش حساب ۶ ماه اخیر و تأییدیه معدل سپرده'
      ]}
    ];
    if(ev.needAudit) list.push({ cat:'مالی و حسابرسی (الزام بالای ۱۰۰ م.ر)', items:['صورت‌های مالی حسابرسی‌شده ۳ سال اخیر با مهر حسابرس معتمد سازمان بورس / جامعه حسابداران رسمی','تراز آزمایشی میان‌دوره‌ای و گزارش توجیهی مالی'] });
    else if(p.ptype === 'legal') list.push({ cat:'مالی و مالیاتی', items:['اظهارنامه مالیاتی آخرین سال عملکرد و صورت‌های مالی امضاشده'] });
    if(ev.needTax) list.push({ cat:'انطباق مالیاتی', items:[`گواهی مفاصاحساب تبصره ۱ ماده ۱۸۶ قانون مالیات‌های مستقیم (عبور از آستانه ${num(ev.taxThr,3)} م.ر)`] });
    const svcDocs = [];
    if(ids.has('wc') || ids.has('gam') || ids.has('barat')) svcDocs.push('فاکتورهای خرید/فروش، قراردادهای تأمین‌کنندگان و سامانه مودیان / ارزش افزوده');
    if(ids.has('dein')) svcDocs.push('اصل چک‌های صیادی ثبت‌شده و قرارداد مبنایی خرید دین');
    if(ids.has('guar_t') || ids.has('guar_p') || ids.has('gpay')) svcDocs.push('اسناد مناقصه/قرارداد پیمان و برآورد وثیقه نوع ' + fa(p.coll || 2));
    if(ids.has('lc')) svcDocs.push('پروفرما/پیش‌فاکتور فروشنده، ثبت سفارش/کد رهگیری و تأییدیه سپرده ۵٪ جاری');
    if(ids.has('staff_pay') || ids.has('staff_avg')) svcDocs.push('لیست بیمه و حقوق واریزی کارکنان (بخشنامه ۸۸۲۳۴۳) و تفاهم‌نامه سازمانی');
    if(ids.has('faalan') || ids.has('aghsati')) svcDocs.push('پیش‌فاکتور خرید ماشین‌آلات/تجهیزات و مدارک مالکیت محل فعالیت');
    if(ids.has('iso20022')) svcDocs.push('کد IBAN/BIC، شناسه LEI و نشانی ساخت‌یافته شهر/کشور (SR2026)');
    if(ids.has('nozamen') || p.salary) svcDocs.push('حکم کارگزینی و گواهی کسر از حقوق معتبر');
    if(svcDocs.length) list.push({ cat:'مدارک اختصاصی خدمات سبد', items: svcDocs });
    return list;
  }

  function buildCustomerPitch(ev){
    const p = ev.profile || {}, name = ev.custName || 'مشتری گرامی';
    const secMap = { production:'تولیدی', trade:'بازرگانی', contracting:'پیمانکاری', service:'خدماتی', muni:'شهرداری', other:'سایر' };
    const topLines = ev.nodes.filter(n => n.status !== 'red').map((n, i) => `${fa(i+1)}. ${n.title}: ${n.amt > 0 ? bn(n.amt) : (n.cap ? 'ظرفیت ' + bn(n.cap) : n.badge)}${n.term > 1 ? ' (' + fa(n.term) + ' ماهه)' : ''}`);
    const whatsapp = `سلام و احترام ${name}،\nپیشنهاد سبد اختصاصی بانک شهر بر اساس معدل ${bn(ev.totals.avgTotal)} و فروش ${bn(p.sales || 0)} آماده است:\n\n` +
      (topLines.length ? topLines.join('\n') : '• فعلاً خدمت مجاز در سبد وجود ندارد.') +
      `\n\nجمع ارزش بسته: ${bn(ev.totals.all)}\nبرآورد قسط ماهانه: ${bn(ev.totals.monthlyPay)}\nامتیاز انطباق: ${fa(ev.health)} از ۱۰۰` +
      (ev.totalFeeDiscount ? '\nتخفیف ۳۰٪ کارمزد (مروارید شهر ۳) فعال است.' : '') +
      `\n\nبرای بررسی مدارک و تکمیل پرونده در خدمت شما هستیم.`;
    const memo = `موضوع: پیشنهاد سبد اعتباری و خدمات بانکی — ${name}\n` +
      `مشخصات مشتری: ${p.ptype === 'legal' ? (p.sector === 'muni' ? 'شهرداری' : 'شخص حقوقی') : 'شخص حقیقی'} | بخش: ${secMap[p.sector] || '—'} | رتبه: ${p.rating || 'B'} | وثیقه: نوع ${fa(p.coll || 2)} | شعبه: ${p.branch === 'm' ? 'مستقل' : fa(p.branch || '3')}\n` +
      `منابع و پارامترها: معدل سپرده ${bn(ev.totals.avgTotal)} (${p.avgDep === 'st5' ? 'کوتاه‌مدت ۵٪' : 'جاری'}) با دوره k=${fa(p.avgK || 3)} ماه | فروش سالانه: ${bn(p.sales || 0)} | حقوق واریزی: ${bn(p.payroll || 0)}\n\n` +
      `خلاصه خدمات پیشنهادی:\n` +
      ev.nodes.map((n, i) => `- ${fa(i+1)}) ${n.title} | مبلغ: ${n.amt > 0 ? bn(n.amt) : '—'} | مدت: ${n.term > 1 ? fa(n.term) + ' ماه' : '—'} | سقف: ${n.cap != null ? bn(n.cap) : '—'} | مرجع: ${n.auth} | وضعیت: ${n.badge}`).join('\n') +
      `\n\nجمع کل بسته: ${bn(ev.totals.all)} (تسهیلات: ${bn(ev.totals.credit)} | تعهدات: ${bn(ev.totals.commit)} | زنجیره تأمین: ${bn(ev.totals.supply)})\n` +
      `مصرف معدل: ${bn(ev.totals.avgUsed)} (${fa(ev.totals.avgPct)}٪) | هزینه فرصت سالانه معدل: ${bn(ev.totals.annualOppCost)} | نرخ تمام‌شده مؤثر: ${fa(ev.totals.effectiveAllInPct)}٪\n` +
      (ev.proSnap ? `شاخص بازل ۴ / سودآوری: CRE20=${fa(ev.proSnap.rwPct)}٪ | RWA=${bn(ev.proSnap.rwa)} | RAROC=${fa(ev.proSnap.raroc)}٪ | EVA=${num(ev.proSnap.eva,2)} م.ر\n` : '') +
      `مستندات قانونی و بخشنامه‌ها: ضوابط ۱۴۰۵، بند ۲۴ بخشنامه ۵۹۲۵۱ (سقف ۴× بالای ۱۰ م.ر)، بخشنامه ۴۳۳۲۰۰ (همدلی شهر)، ۲۳۴۷۹۴ (مروارید ۳)، ۸۸۲۳۴۳ (بسته کارکنان)، ۱۷۲۵۸۲ (کارت گام)` +
      (ev.needTax ? '، تبصره ۱ ماده ۱۸۶ ق.م.م.' : '.');
    const cl = buildDocumentChecklist(ev);
    const checklistText = `چک‌لیست مدارک پرونده — ${name}\n\n` + cl.map(g => `■ ${g.cat}\n` + g.items.map(it => `  - [ ] ${it}`).join('\n')).join('\n\n');
    return { whatsapp, memo, checklistText, checklist: cl };
  }

  function compareScenarios(evA, evB){
    const d = (b, a) => round((+b || 0) - (+a || 0), 2);
    const rows = [
      { k:'all',        label:'جمع ارزش سبد (م.ر)',      a:evA.totals.all,        b:evB.totals.all,        delta:d(evB.totals.all, evA.totals.all),        better:'hi' },
      { k:'credit',     label:'تسهیلات مستقیم (م.ر)',    a:evA.totals.credit,     b:evB.totals.credit,     delta:d(evB.totals.credit, evA.totals.credit),  better:'hi' },
      { k:'commit',     label:'تعهدات (م.ر)',            a:evA.totals.commit,     b:evB.totals.commit,     delta:d(evB.totals.commit, evA.totals.commit),  better:'hi' },
      { k:'supply',     label:'زنجیره تأمین (م.ر)',      a:evA.totals.supply,     b:evB.totals.supply,     delta:d(evB.totals.supply, evA.totals.supply),  better:'hi' },
      { k:'monthlyPay', label:'قسط ماهانه (م.ر)',        a:evA.totals.monthlyPay, b:evB.totals.monthlyPay, delta:d(evB.totals.monthlyPay, evA.totals.monthlyPay), better:'lo' },
      { k:'avgPct',     label:'درصد مصرف معدل (٪)',      a:evA.totals.avgPct,     b:evB.totals.avgPct,     delta:d(evB.totals.avgPct, evA.totals.avgPct),  better:'lo' },
      { k:'allIn',      label:'نرخ تمام‌شده مؤثر (٪)',   a:evA.totals.effectiveAllInPct, b:evB.totals.effectiveAllInPct, delta:d(evB.totals.effectiveAllInPct, evA.totals.effectiveAllInPct), better:'lo' },
      { k:'health',     label:'امتیاز سلامت (از ۱۰۰)',   a:evA.health,            b:evB.health,            delta:d(evB.health, evA.health),                better:'hi' },
      { k:'redCount',   label:'تعداد خدمات مسدود',       a:evA.redCount,          b:evB.redCount,          delta:d(evB.redCount, evA.redCount),            better:'lo' },
      { k:'raroc',      label:'بازده RAROC (٪)',         a:evA.proSnap?.raroc||0, b:evB.proSnap?.raroc||0, delta:d(evB.proSnap?.raroc||0, evA.proSnap?.raroc||0), better:'hi' }
    ];
    let score = 0;
    if(evB.health > evA.health) score += 2; else if(evB.health < evA.health) score -= 2;
    if(evB.totals.all > evA.totals.all) score += 2; else if(evB.totals.all < evA.totals.all) score -= 1;
    if(evB.redCount < evA.redCount) score += 2; else if(evB.redCount > evA.redCount) score -= 2;
    if((evB.proSnap?.raroc || 0) > (evA.proSnap?.raroc || 0)) score += 1;
    const verdict = score > 0 ? 'نسخه فعلی (B) از نظر سلامت و ارزش سبد بهتر است.' : score < 0 ? 'نسخه مبنا (A) در تعادل و پوشش ریسک برتر است.' : 'دو نسخه از نظر شاخص‌های کلیدی هم‌ارز هستند.';
    return { rows, verdict, score };
  }

  // ---------- موتور چیدمان چندحالته و فلوچارت SVG تعاملی ----------
  const SVG_W = 1140;
  const CONN_STYLES = {
    avg:     { color:'#0E8C6B', dash:'',          width:2.2, marker:'scArrAvg',   label:'مصرف معدل' },
    sales:   { color:'#1D4ED8', dash:'8 4',       width:2.2, marker:'scArrSales', label:'فروش / تأمین' },
    coll:    { color:'#B45309', dash:'8 3 2 3',   width:2.2, marker:'scArrColl',  label:'وثیقه / تعهد' },
    payroll: { color:'#6D28D9', dash:'',          width:2.2, marker:'scArrPay',   label:'حقوق / کارکنان' },
    legal:   { color:'#4338CA', dash:'5 3',       width:2.1, marker:'scArrLegal', label:'بین‌المللی' },
    warn:    { color:'#D97706', dash:'6 3',       width:2.3, marker:'scArrWarn',  label:'هشدار ضابطه' },
    red:     { color:'#DC2626', dash:'3 3',       width:2.4, marker:'scArrRed',   label:'مسدود / منع' }
  };

  function statusGlyph(s, cx, cy, col){
    if(s === 'red') return `<path d="M${cx-2.6},${cy-2.6} L${cx+2.6},${cy+2.6} M${cx+2.6},${cy-2.6} L${cx-2.6},${cy+2.6}" stroke="${col}" stroke-width="1.5" stroke-linecap="round"/>`;
    if(s === 'warn') return `<path d="M${cx},${cy-3.0} L${cx},${cy+0.6}" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy+2.5}" r="0.9" fill="${col}"/>`;
    return `<path d="M${cx-2.9},${cy+0.1} L${cx-0.8},${cy+2.3} L${cx+2.9},${cy-2.1}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function sourceIcon(id, cx, cy, col){
    if(id === 'avg') return `<rect x="${cx-4.8}" y="${cy-3.5}" width="9.6" height="7" rx="1.6" fill="none" stroke="${col}" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="1.4" fill="${col}"/>`;
    if(id === 'sales') return `<path d="M${cx-4.8},${cy+3.2} L${cx-1.6},${cy} L${cx+1.2},${cy+1.8} L${cx+4.8},${cy-3.0}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if(id === 'coll') return `<path d="M${cx},${cy-4.8} L${cx+4.4},${cy-2.5} V${cy+1.0} C${cx+4.4},${cy+3.3} ${cx+2.4},${cy+4.6} ${cx},${cy+5.4} C${cx-2.4},${cy+4.6} ${cx-4.4},${cy+3.3} ${cx-4.4},${cy+1.0} V${cy-2.5} Z" fill="none" stroke="${col}" stroke-width="1.3" stroke-linejoin="round"/>`;
    if(id === 'payroll') return `<circle cx="${cx}" cy="${cy-1.9}" r="2.1" fill="none" stroke="${col}" stroke-width="1.3"/><path d="M${cx-4.2},${cy+4.4} C${cx-4.0},${cy+1.4} ${cx+4.0},${cy+1.4} ${cx+4.2},${cy+4.4}" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/>`;
    return `<circle cx="${cx}" cy="${cy}" r="4.4" fill="none" stroke="${col}" stroke-width="1.3"/><path d="M${cx-4.4},${cy} H${cx+4.4} M${cx},${cy-4.4} C${cx-1.9},${cy-1.6} ${cx-1.9},${cy+1.6} ${cx},${cy+4.4} M${cx},${cy-4.4} C${cx+1.9},${cy-1.6} ${cx+1.9},${cy+1.6} ${cx},${cy+4.4}" fill="none" stroke="${col}" stroke-width="1"/>`;
  }

  function computeLayout(ev, mode, manualOffsets){
    const m = ['flow','compact','hierarchy','radial'].includes(mode) ? mode : 'flow';
    const off = manualOffsets || {};
    const nodes = ev.nodes || [], p = ev.profile || {};
    const headerH = 62, colHdrY = 84, contentTop = 104, legendH = 56;
    const srcDefs = [
      { id:'avg',     tag:'سپرده',  title:'میانگین سپرده',  sub:`${bn(ev.totals.avgTotal)} · ${p.avgDep==='st5'?'۵٪':'جاری'} · k=${fa(p.avgK||3)}`, foot:`مصرف ${fa(ev.totals.avgPct)}٪ · آزاد ${bn(ev.totals.freeAvg)}`, col:'#0E8C6B' },
      { id:'sales',   tag:'فروش',   title:'فروش و زنجیره',  sub:`فروش: ${bn(p.sales||0)}`, foot:`مانده گردش: ${bn(p.existingWc||0)}`, col:'#1D4ED8' },
      { id:'coll',    tag:'وثیقه',  title:'وثیقه و اعتبار', sub:`نوع ${fa(p.coll||2)} · رتبه ${p.rating||'B'}`, foot:`شعبه: ${p.branch==='m'?'مستقل':fa(p.branch||'3')}`, col:'#B45309' },
      { id:'payroll', tag:'حقوق',   title:'حقوق و سازمان',  sub:`حقوق: ${bn(p.payroll||0)}`, foot:ev.blockAll?'مانع قطعی فعال!':(ev.needAudit?'نیازمند حسابرسی':'پرونده مجاز'), col:ev.blockAll?'#DC2626':'#6D28D9' }
    ];
    if(nodes.some(n => n.sourceNode === 'legal')) srcDefs.push({ id:'legal', tag:'انطباق', title:'بین‌المللی', sub:'SWIFT / ISO 20022', foot:'استاندارد SR2026', col:'#4338CA' });
    const outDefs = [
      { id:'o_sum',  title:'ارزش کل سبد',   sub:bn(ev.totals.all),                  foot:`تسهیلات ${bn(ev.totals.credit)} · تعهد ${bn(ev.totals.commit)}`, foot2:`زنجیره تأمین: ${bn(ev.totals.supply)}`, col:'#1B2232', pct:null },
      { id:'o_avg',  title:'معدل و اقساط',  sub:`قسط: ${bn(ev.totals.monthlyPay)}`, foot:`مصرف: ${fa(ev.totals.avgPct)}٪ (${bn(ev.totals.avgUsed)})`, foot2:`آزاد: ${bn(ev.totals.freeAvg)}`, col:ev.totals.avgPct>99?'#B45309':'#0E8C6B', pct:clamp(ev.totals.avgPct, 0, 100) },
      { id:'o_hlth', title:'سلامت سناریو',  sub:`${fa(ev.health)} از ۱۰۰`,          foot:ev.proSnap?`RAROC ${fa(ev.proSnap.raroc)}٪ · RWA ${bn(ev.proSnap.rwa)}`:(ev.redCount?`${fa(ev.redCount)} مسدود · ${fa(ev.warnCount)} هشدار`:'منطبق با ضوابط'), foot2:ev.needTax?`مالیات ≥ ${num(ev.taxThr,2)}`:(ev.needAudit?'الزام حسابرسی (>۱۰۰)':'بدون خطای ساختاری'), col:ev.health>=80?'#0E8C6B':ev.health>=55?'#B45309':'#DC2626', pct:ev.health }
    ];

    let W = SVG_W, minBodyH = 380, custPos, srcPos = {}, svcPos = {}, outPos = [], colHeaders = [];
    const svcCardH = 72, srcCardH = 68, outH = 84;

    if(m === 'flow'){
      const svcPitch = 84;
      minBodyH = Math.max(380, nodes.length * svcPitch + 20, srcDefs.length * 82 + 20);
      const bodyMid = contentTop + minBodyH / 2;
      custPos = { dkey:'cust', x:938, y:Math.round(bodyMid - 78), w:178, h:156 };
      const srcGap = minBodyH / srcDefs.length;
      srcDefs.forEach((s, i) => { srcPos[s.id] = { dkey:'src:'+s.id, x:712, y:Math.round(contentTop + i * srcGap + (srcGap - srcCardH) / 2), w:180, h:srcCardH, ...s }; });
      const svcGap = nodes.length ? minBodyH / nodes.length : 96;
      nodes.forEach((n, i) => { svcPos[n.uid] = { dkey:'svc:'+n.uid, x:248, y:Math.round(contentTop + i * svcGap + (svcGap - svcCardH) / 2), w:252, h:svcCardH, ...n }; });
      const outGap = minBodyH / 3;
      outPos = outDefs.map((o, i) => ({ dkey:'out:'+o.id, x:24, y:Math.round(contentTop + i * outGap + (outGap - outH) / 2), w:184, h:outH, ...o }));
      colHeaders = [[1027,'۱. پروفایل مشتری','#A50F1E'],[802,'۲. منابع و ضوابط','#1E3A5F'],[374,'۳. خدمات فعال','#1B2232'],[116,'۴. خلاصه و امتیاز','#0E8C6B']];
    } else if(m === 'compact'){
      const cols = 2, rows = Math.max(1, Math.ceil(nodes.length / cols));
      minBodyH = Math.max(360, rows * 84 + 22, srcDefs.length * 80 + 20);
      const bodyMid = contentTop + minBodyH / 2;
      custPos = { dkey:'cust', x:946, y:Math.round(bodyMid - 76), w:172, h:152 };
      const srcGap = minBodyH / srcDefs.length;
      srcDefs.forEach((s, i) => { srcPos[s.id] = { dkey:'src:'+s.id, x:734, y:Math.round(contentTop + i * srcGap + (srcGap - srcCardH) / 2), w:174, h:srcCardH, ...s }; });
      const wSvc = 216, gX = 16, startX = 236;
      nodes.forEach((n, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const y0 = contentTop + 10 + r * 84 + Math.max(0, (minBodyH - rows * 84 - 20) / 2);
        svcPos[n.uid] = { dkey:'svc:'+n.uid, x:startX + (cols - 1 - c) * (wSvc + gX), y:Math.round(y0), w:wSvc, h:svcCardH, ...n };
      });
      const outGap = minBodyH / 3;
      outPos = outDefs.map((o, i) => ({ dkey:'out:'+o.id, x:22, y:Math.round(contentTop + i * outGap + (outGap - outH) / 2), w:178, h:outH, ...o }));
      colHeaders = [[1032,'۱. مشتری','#A50F1E'],[821,'۲. منابع','#1E3A5F'],[460,'۳. خدمات (فشرده)','#1B2232'],[111,'۴. خلاصه','#0E8C6B']];
    } else if(m === 'hierarchy'){
      const svcCols = Math.min(4, Math.max(1, nodes.length)), svcRows = Math.max(1, Math.ceil(nodes.length / svcCols));
      const yCust = contentTop + 2, ySrc = yCust + 162, ySvc0 = ySrc + 106, yOut = ySvc0 + svcRows * 90 + 28;
      minBodyH = (yOut + outH + 16) - contentTop;
      custPos = { dkey:'cust', x:Math.round(W/2 - 118), y:yCust, w:236, h:134 };
      const sW = Math.min(188, Math.floor((W - 76 - (srcDefs.length - 1) * 16) / srcDefs.length));
      const sTotalW = srcDefs.length * sW + (srcDefs.length - 1) * 16;
      srcDefs.forEach((s, i) => { srcPos[s.id] = { dkey:'src:'+s.id, x:Math.round((W + sTotalW) / 2 - (i + 1) * sW - i * 16), y:ySrc, w:sW, h:srcCardH, ...s }; });
      const cW = 240, cGap = 18;
      nodes.forEach((n, i) => {
        const r = Math.floor(i / svcCols), c = i % svcCols;
        const rowCnt = Math.min(svcCols, nodes.length - r * svcCols);
        const rw = rowCnt * cW + (rowCnt - 1) * cGap;
        svcPos[n.uid] = { dkey:'svc:'+n.uid, x:Math.round((W + rw) / 2 - (c + 1) * cW - c * cGap), y:ySvc0 + r * 90, w:cW, h:svcCardH, ...n };
      });
      const oW = 282, oGap = 24, oTot = 3 * oW + 2 * oGap;
      outPos = outDefs.map((o, i) => ({ dkey:'out:'+o.id, x:Math.round((W + oTot) / 2 - (i + 1) * oW - i * oGap), y:yOut, w:oW, h:outH, ...o }));
      colHeaders = [];
    } else {
      // radial / orbital layout — exact non-overlapping two-ring geometry
      W = 1320;
      const cx = W / 2, cy = contentTop + 318;
      minBodyH = 766;
      custPos = { dkey:'cust', x:Math.round(cx - 86), y:Math.round(cy - 68), w:172, h:136 };
      const sRx = 268, sRy = 172;
      srcDefs.forEach((s, i) => {
        const ang = (-Math.PI * 0.75) + (i * 2 * Math.PI) / srcDefs.length;
        srcPos[s.id] = { dkey:'src:'+s.id, x:Math.round(cx + Math.cos(ang) * sRx - 84), y:Math.round(cy + Math.sin(ang) * sRy - 34), w:168, h:srcCardH, ...s };
      });
      const nRx = 522, nRy = 268;
      nodes.forEach((n, i) => {
        const ang = (-Math.PI / 2) + (i * 2 * Math.PI) / Math.max(1, nodes.length);
        svcPos[n.uid] = { dkey:'svc:'+n.uid, x:Math.round(cx + Math.cos(ang) * nRx - 110), y:Math.round(cy + Math.sin(ang) * nRy - 35), w:220, h:70, ...n };
      });
      const oW = 290, oGap = 24, oTot = 3 * oW + 2 * oGap, yOut = contentTop + minBodyH - outH - 8;
      outPos = outDefs.map((o, i) => ({ dkey:'out:'+o.id, x:Math.round((W + oTot) / 2 - (i + 1) * oW - i * oGap), y:yOut, w:oW, h:outH, ...o }));
      colHeaders = [];
    }

    // Apply manual user drag offsets
    const applyOff = box => {
      const d = off[box.dkey];
      if(d && Number.isFinite(+d.dx) && Number.isFinite(+d.dy)){
        box.x = Math.round(box.x + (+d.dx));
        box.y = Math.round(box.y + (+d.dy));
      }
    };
    applyOff(custPos);
    Object.values(srcPos).forEach(applyOff);
    Object.values(svcPos).forEach(applyOff);
    outPos.forEach(applyOff);

    const H = contentTop + minBodyH + legendH;
    return { W, H, headerH, colHdrY, contentTop, minBodyH, legendH, custPos, srcPos, svcPos, outPos, colHeaders, mode: m };
  }

  function pickPorts(a, b, mode){
    const acx = a.x + a.w / 2, acy = a.y + a.h / 2;
    const bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
    const dx = bcx - acx, dy = bcy - acy;
    if(mode === 'hierarchy' && Math.abs(dy) >= Math.abs(dx) * 0.45){
      return dy >= 0 ? { x1:acx, y1:a.y + a.h, x2:bcx, y2:b.y - 3, dir:'v' } : { x1:acx, y1:a.y, x2:bcx, y2:b.y + b.h + 3, dir:'v' };
    }
    if(mode === 'radial' && Math.abs(dy) > Math.abs(dx) * 1.1){
      return dy >= 0 ? { x1:acx, y1:a.y + a.h, x2:bcx, y2:b.y - 3, dir:'v' } : { x1:acx, y1:a.y, x2:bcx, y2:b.y + b.h + 3, dir:'v' };
    }
    if(dx <= 0){
      return { x1:a.x - 1, y1:acy, x2:b.x + b.w + 3, y2:bcy, dir:'h' };
    }
    return { x1:a.x + a.w + 1, y1:acy, x2:b.x - 3, y2:bcy, dir:'h' };
  }

  function routePath(pt, edgeStyle){
    const { x1, y1, x2, y2, dir } = pt;
    const st = edgeStyle || 'bezier';
    if(st === 'straight'){
      return { d:`M${x1},${y1} L${x2},${y2}`, sample: t => ({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t }) };
    }
    if(st === 'ortho'){
      if(dir === 'v'){
        const my = (y1 + y2) / 2;
        return { d:`M${x1},${y1} L${x1},${my} L${x2},${my} L${x2},${y2}`, sample: t => ({ x: t < 0.5 ? x1 + (x2 - x1) * (t * 2) : x2, y: my }) };
      }
      const mx = (x1 + x2) / 2;
      const r = Math.min(10, Math.abs(y2 - y1) / 2, Math.abs(x2 - x1) / 2);
      if(r < 2) return { d:`M${x1},${y1} L${x2},${y2}`, sample: t => ({ x: x1 + (x2 - x1) * t, y: y1 }) };
      const sx = x2 > x1 ? 1 : -1, sy = y2 > y1 ? 1 : -1;
      const d = `M${x1},${y1} L${mx - sx * r},${y1} Q${mx},${y1} ${mx},${y1 + sy * r} L${mx},${y2 - sy * r} Q${mx},${y2} ${mx + sx * r},${y2} L${x2},${y2}`;
      return { d, sample: t => ({ x: mx, y: y1 + (y2 - y1) * t }) };
    }
    if(dir === 'v'){
      const dy = (y2 - y1) * 0.5;
      const cx1 = x1, cy1 = y1 + dy, cx2 = x2, cy2 = y2 - dy;
      return {
        d:`M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`,
        sample: t => { const m = 1 - t; return { x: m*m*m*x1 + 3*m*m*t*cx1 + 3*m*t*t*cx2 + t*t*t*x2, y: m*m*m*y1 + 3*m*m*t*cy1 + 3*m*t*t*cy2 + t*t*t*y2 }; }
      };
    }
    const dx = (x2 - x1) * 0.48;
    const cx1 = x1 + dx, cy1 = y1, cx2 = x2 - dx, cy2 = y2;
    return {
      d:`M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`,
      sample: t => { const m = 1 - t; return { x: m*m*m*x1 + 3*m*m*t*cx1 + 3*m*t*t*cx2 + t*t*t*x2, y: m*m*m*y1 + 3*m*m*t*cy1 + 3*m*t*t*cy2 + t*t*t*y2 }; }
    };
  }

  function buildFlowSVG(ev, selectedId, forExport, extraCSS, opts){
    const o = opts || {};
    const L = computeLayout(ev, o.layoutMode || 'flow', o.manualOffsets || {});
    const { W, H, headerH, colHdrY, contentTop, minBodyH, legendH, custPos, srcPos, svcPos, outPos, colHeaders, mode } = L;
    const edgeStyle = o.edgeStyle || 'bezier';
    const nodes = ev.nodes || [], p = ev.profile || {};
    const stCol = s => s === 'red' ? '#DC2626' : s === 'warn' ? '#D97706' : s === 'ok' ? '#0E8C6B' : '#1D4ED8';

    // Tight export bounds if user dragged cards past default edges
    const allCards = [custPos, ...Object.values(srcPos), ...Object.values(svcPos), ...outPos];
    let bx0 = 0, by0 = 0, bx1 = W, by1 = H;
    if(forExport && allCards.length){
      bx0 = Math.min(0, ...allCards.map(c => c.x - 20));
      by0 = Math.min(0, ...allCards.map(c => c.y - 20));
      bx1 = Math.max(W, ...allCards.map(c => c.x + c.w + 20));
      by1 = Math.max(H, ...allCards.map(c => c.y + c.h + legendH + 16));
    }
    const vw = bx1 - bx0, vh = by1 - by0;

    // Hard clipPaths inside EVERY card border so text can NEVER bleed out on any OS/font
    const clipId = s => 'scCl_' + String(s).replace(/[^A-Za-z0-9_]/g, '_');
    const clipDefs = [
      `<clipPath id="scCl_hdr"><rect x="316" y="6" width="${W-336}" height="${headerH-12}"/></clipPath>`,
      `<clipPath id="${clipId('cust')}"><rect x="${custPos.x+4}" y="${custPos.y+3}" width="${custPos.w-8}" height="${custPos.h-6}" rx="10"/></clipPath>`,
      ...Object.values(srcPos).map(s => `<clipPath id="${clipId(s.dkey)}"><rect x="${s.x+4}" y="${s.y+3}" width="${s.w-8}" height="${s.h-6}" rx="8"/></clipPath>`),
      ...Object.values(svcPos).map(n => `<clipPath id="${clipId(n.dkey)}"><rect x="${n.x+4}" y="${n.y+3}" width="${n.w-8}" height="${n.h-6}" rx="9"/></clipPath>`),
      ...outPos.map(op => `<clipPath id="${clipId(op.dkey)}"><rect x="${op.x+4}" y="${op.y+3}" width="${op.w-8}" height="${op.h-6}" rx="10"/></clipPath>`)
    ].join('');

    const markers = Object.entries(CONN_STYLES).map(([k, v]) =>
      `<marker id="${v.marker}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto"><path d="M0,1.2 L9,5 L0,8.8 L2.2,5 Z" fill="${v.color}"/></marker>`
    ).join('') + Object.values(srcPos).map(s =>
      `<marker id="scArrSrc_${s.id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto"><path d="M0,1.4 L8.8,5 L0,8.6 L2,5 Z" fill="${s.col}"/></marker>`
    ).join('');

    // IMPORTANT: direction:ltr on SVG so text-anchor="end" is strictly visual RIGHT edge across all browsers
    const styleTag = `<style><![CDATA[${extraCSS || ''} text{font-family:Vazirmatn,Tahoma,'Segoe UI',Arial,sans-serif;direction:ltr} .sc-drag{cursor:grab} .sc-drag:active{cursor:grabbing}]]></style>`;
    const defs = `<defs>${styleTag}` +
      `<linearGradient id="scHdrG" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#A50F1E"/><stop offset="52%" stop-color="#7A0C18"/><stop offset="100%" stop-color="#1B2232"/></linearGradient>` +
      `<linearGradient id="scBgG" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#edf2f7"/></linearGradient>` +
      `<pattern id="scGrid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="#cbd5e1" opacity="0.55"/></pattern>` +
      `<filter id="scSh" x="-8%" y="-12%" width="116%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dx="0" dy="1.8" result="off"/><feFlood flood-color="#0f172a" flood-opacity="0.09" result="fl"/><feComposite in="fl" in2="off" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
      `<filter id="scShPill" x="-10%" y="-20%" width="120%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.1"/><feOffset dx="0" dy="0.8" result="off"/><feFlood flood-color="#0f172a" flood-opacity="0.09" result="fl"/><feComposite in="fl" in2="off" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
      clipDefs + markers + `</defs>`;

    const body = [];
    body.push(`<rect x="${bx0}" y="${by0}" width="${vw}" height="${vh}" fill="url(#scBgG)"/><rect x="${bx0}" y="${by0}" width="${vw}" height="${vh}" fill="url(#scGrid)"/>`);

    // Compact Header Banner
    const hlthCol = ev.health >= 80 ? '#10B981' : ev.health >= 55 ? '#F59E0B' : '#EF4444';
    const typeStr = p.ptype === 'legal' ? (p.sector === 'muni' ? 'شهرداری / نهاد عمومی' : 'مشتری حقوقی') : 'مشتری حقیقی';
    const secMap = { production:'تولیدی', trade:'بازرگانی', contracting:'پیمانکاری', service:'خدماتی', muni:'شهرداری', other:'سایر' };
    const hdrTitle = `سناریوی گرافیکی اعتباری — ${ev.custName || 'مشتری جدید'}`;
    const hdrSub = `${typeStr} · بخش ${secMap[p.sector]||'—'} · رتبه ${p.rating||'B'} · وثیقه نوع ${fa(p.coll||2)} · شعبه ${p.branch==='m'?'مستقل':fa(p.branch||'3')} · ${ev.blockAll?'مانع قطعی':(p.audited?'حسابرسی‌شده':'بدون حسابرسی')}`;
    body.push(`<g>
      <rect x="0" y="0" width="${W}" height="${headerH}" fill="url(#scHdrG)"/>
      <rect x="0" y="${headerH-2.5}" width="${W}" height="2.5" fill="#C9A24B"/>
      <g clip-path="url(#scCl_hdr)">
        <text x="${W-22}" y="27" font-size="14.5" font-weight="800" fill="#ffffff" text-anchor="end">${rt(hdrTitle, W-368, 14.5, true)}</text>
        <text x="${W-22}" y="47" font-size="10" font-weight="600" fill="#e2e8f0" text-anchor="end">${rt(hdrSub, W-368, 10, false)}</text>
      </g>
      <rect x="22" y="12" width="124" height="38" rx="9" fill="#ffffff" fill-opacity="0.14" stroke="${hlthCol}" stroke-width="1.4"/>
      <text x="84" y="26" font-size="8.6" font-weight="700" fill="#f1f5f9" text-anchor="middle">${rt('امتیاز سلامت')}</text>
      <text x="84" y="42" font-size="13" font-weight="800" fill="${ev.health>=80?'#6EE7B7':ev.health>=55?'#FDE68A':'#FCA5A5'}" text-anchor="middle">${rt(`${fa(ev.health)} / ۱۰۰`)}</text>
      <rect x="156" y="12" width="146" height="38" rx="9" fill="#ffffff" fill-opacity="0.14" stroke="rgba(255,255,255,0.32)" stroke-width="1.1"/>
      <text x="229" y="26" font-size="8.6" font-weight="700" fill="#f1f5f9" text-anchor="middle">${rt('ارزش کل سبد')}</text>
      <text x="229" y="42" font-size="12.5" font-weight="800" fill="#FDE68A" text-anchor="middle">${rt(bn(ev.totals.all), 132, 12.5, true)}</text>
    </g>`);

    colHeaders.forEach(([cx, t, col]) => {
      const cw = Math.max(122, Math.min(168, estTextWidth(t, 9.6, true) + 26));
      body.push(`<g><rect x="${round(cx-cw/2,1)}" y="${colHdrY-13}" width="${round(cw,1)}" height="20" rx="10" fill="#ffffff" stroke="${col}" stroke-opacity="0.38" stroke-width="1.1"/><text x="${cx}" y="${colHdrY+0.5}" font-size="9.6" font-weight="800" fill="${col}" text-anchor="middle">${rt(t, cw-14, 9.6, true)}</text></g>`);
    });

    // Corridor A: Profile -> Sources
    for(const s of Object.values(srcPos)){
      const pt = pickPorts(custPos, s, mode);
      const rtP = routePath(pt, edgeStyle);
      body.push(`<path d="${rtP.d}" fill="none" stroke="#f1f5f9" stroke-width="4.5" opacity="0.88"/>`);
      body.push(`<path d="${rtP.d}" fill="none" stroke="${s.col}" stroke-width="1.8" opacity="0.78" marker-end="url(#scArrSrc_${s.id})"/>`);
    }

    // Corridor B: Sources -> Services
    const fromCount = {}, fromIdx = {};
    for(const ed of ev.edges){ fromCount[ed.from] = (fromCount[ed.from] || 0) + 1; fromIdx[ed.from] = 0; }
    const edgeLabels = [], pathLayer = [];
    for(const ed of ev.edges){
      const sp = srcPos[ed.from], tp = svcPos[ed.to]; if(!sp || !tp) continue;
      const dim = selectedId && selectedId !== ed.to && selectedId !== ed.from;
      const ct = CONN_STYLES[ed.connType] || CONN_STYLES[ed.from] || CONN_STYLES.avg;
      const pt = pickPorts(sp, tp, mode);
      const rtP = routePath(pt, edgeStyle);
      if(!dim) pathLayer.push(`<path d="${rtP.d}" fill="none" stroke="#f1f5f9" stroke-width="5.2" stroke-linecap="round" opacity="0.92"/>`);
      pathLayer.push(`<path d="${rtP.d}" fill="none" stroke="${ct.color}" stroke-width="${dim?1.1:ct.width}"${ct.dash?` stroke-dasharray="${ct.dash}"`:''} stroke-linecap="round" opacity="${dim?0.15:0.92}" marker-end="url(#${ct.marker})"/>`);
      if(!dim && ed.label){
        const k = fromIdx[ed.from]++, cnt = fromCount[ed.from];
        const tSlots = cnt <= 1 ? [0.5] : cnt === 2 ? [0.35, 0.65] : [0.28, 0.50, 0.72];
        const pos = rtP.sample(tSlots[k % tSlots.length]);
        const lbl = clipTxt(ed.label, 96, 8.6, true);
        const pw = Math.max(58, Math.min(116, estTextWidth(lbl, 8.6, true) + 18));
        const px = mode === 'flow' ? clamp(pos.x, 512 + pw / 2, 700 - pw / 2) : pos.x;
        edgeLabels.push({ x:px, y:pos.y, w:pw, h:17, text:lbl, color:ct.color });
      }
    }
    body.push(pathLayer.join(''));

    // Corridor C: Services -> Outputs
    for(const tp of Object.values(svcPos)){
      const targetOut = (tp.bucket === 'credit' || tp.bucket === 'supply') ? outPos[0] : (tp.bucket === 'source' || tp.bucket === 'staff') ? outPos[1] : outPos[2];
      const dim = selectedId && selectedId !== tp.uid;
      const ck = tp.status === 'red' ? 'red' : tp.status === 'warn' ? 'warn' : (targetOut.id === 'o_avg' ? 'avg' : targetOut.id === 'o_hlth' ? 'legal' : 'sales');
      const ct = CONN_STYLES[ck] || CONN_STYLES.avg;
      const pt = pickPorts(tp, targetOut, mode);
      const rtP = routePath(pt, edgeStyle);
      if(!dim) body.push(`<path d="${rtP.d}" fill="none" stroke="#f1f5f9" stroke-width="4.4" opacity="0.9"/>`);
      body.push(`<path d="${rtP.d}" fill="none" stroke="${stCol(tp.status)}" stroke-width="${dim?1.0:1.7}"${tp.status==='red'?' stroke-dasharray="3 3"':tp.status==='warn'?' stroke-dasharray="5 3"':''} opacity="${dim?0.13:0.74}" marker-end="url(#${ct.marker})"/>`);
    }

    // Node: Customer Profile (compact + clipped + draggable)
    {
      const c = custPos, innerW = c.w - 22, xr = c.x + c.w - 11;
      const pillTxt = ev.blockAll ? 'مانع قطعی فعال است' : (p.audited ? 'حسابرسی‌شده و مجاز' : 'بدون حسابرسی');
      body.push(`<g class="sc-drag" data-dkey="cust" filter="url(#scSh)">
        <rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="12" fill="#ffffff" stroke="#A50F1E" stroke-width="1.8"/>
        <g clip-path="url(#${clipId('cust')})">
          <rect x="${c.x}" y="${c.y}" width="${c.w}" height="31" fill="#A50F1E"/>
          <circle cx="${c.x+18}" cy="${c.y+15.5}" r="8.5" fill="rgba(255,255,255,0.2)"/>
          ${sourceIcon('payroll', c.x+18, c.y+15.5, '#ffffff')}
          <text x="${xr}" y="${c.y+20}" font-size="10.2" font-weight="800" fill="#ffffff" text-anchor="end">${rt('پروفایل مشتری', innerW-26, 10.2, true)}</text>
          <text x="${xr}" y="${c.y+49}" font-size="10.2" font-weight="800" fill="#0f172a" text-anchor="end">${rt(ev.custName||'مشتری جدید', innerW, 10.2, true)}</text>
          <line x1="${c.x+11}" y1="${c.y+57}" x2="${xr}" y2="${c.y+57}" stroke="#e2e8f0" stroke-width="0.9"/>
          <text x="${xr}" y="${c.y+72}" font-size="8.9" fill="#334155" text-anchor="end">${rt(`${p.ptype==='legal'?(p.sector==='muni'?'شهرداری':'حقوقی'):'حقیقی'} · رتبه ${p.rating||'B'}`, innerW, 8.9)}</text>
          <text x="${xr}" y="${c.y+87}" font-size="8.9" fill="#334155" text-anchor="end">${rt(`معدل: ${bn(ev.totals.avgTotal)} (k=${fa(p.avgK||3)})`, innerW, 8.9)}</text>
          <text x="${xr}" y="${c.y+102}" font-size="8.9" fill="#334155" text-anchor="end">${rt(`فروش: ${bn(p.sales||0)}`, innerW, 8.9)}</text>
          ${c.h>=148?`<text x="${xr}" y="${c.y+117}" font-size="8.9" fill="#334155" text-anchor="end">${rt(`حقوق: ${bn(p.payroll||0)}`, innerW, 8.9)}</text>`:''}
          <rect x="${c.x+10}" y="${c.y+c.h-27}" width="${c.w-20}" height="19" rx="6" fill="${ev.blockAll?'#FEE2E2':'#DCFCE7'}" stroke="${ev.blockAll?'#FCA5A5':'#86EFAC'}" stroke-width="0.9"/>
          <text x="${c.x+c.w/2}" y="${c.y+c.h-14.5}" font-size="8.6" font-weight="800" fill="${ev.blockAll?'#B91C1C':'#166534'}" text-anchor="middle">${rt(pillTxt, c.w-28, 8.6, true)}</text>
        </g>
      </g>`);
    }

    // Nodes: Source Cards (compact + clipped + draggable)
    for(const s of Object.values(srcPos)){
      const tagW = Math.max(34, Math.min(48, estTextWidth(s.tag, 8, true) + 12));
      const titleMaxW = s.w - tagW - 44;
      const innerW = s.w - 22;
      body.push(`<g class="sc-drag" data-dkey="${esc(s.dkey)}" filter="url(#scSh)">
        <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="10" fill="#ffffff" stroke="${s.col}" stroke-width="1.4"/>
        <g clip-path="url(#${clipId(s.dkey)})">
          <rect x="${s.x+s.w-6}" y="${s.y+7}" width="4" height="${s.h-14}" rx="2" fill="${s.col}"/>
          <circle cx="${s.x+s.w-21}" cy="${s.y+19}" r="9.5" fill="${s.col}" fill-opacity="0.12"/>
          ${sourceIcon(s.id, s.x+s.w-21, s.y+19, s.col)}
          <rect x="${s.x+8}" y="${s.y+10.5}" width="${round(tagW,1)}" height="16" rx="8" fill="${s.col}" fill-opacity="0.12"/>
          <text x="${round(s.x+8+tagW/2,1)}" y="${s.y+21.5}" font-size="8" font-weight="800" fill="${s.col}" text-anchor="middle">${rt(s.tag, tagW-6, 8, true)}</text>
          <text x="${s.x+s.w-35}" y="${s.y+22.5}" font-size="9.6" font-weight="800" fill="#0f172a" text-anchor="end">${rt(s.title, titleMaxW, 9.6, true)}</text>
          <text x="${s.x+s.w-12}" y="${s.y+42}" font-size="8.9" font-weight="700" fill="#1e293b" text-anchor="end">${rt(s.sub, innerW, 8.9, true)}</text>
          <text x="${s.x+s.w-12}" y="${s.y+57}" font-size="8.3" fill="#64748b" text-anchor="end">${rt(s.foot, innerW, 8.3)}</text>
        </g>
      </g>`);
    }

    // Nodes: Service Cards (compact + clipped + exact badge & row math)
    for(const n of Object.values(svcPos)){
      const col = stCol(n.status), isSel = selectedId === n.uid;
      const stBg = n.status === 'red' ? '#FEE2E2' : n.status === 'warn' ? '#FEF3C7' : '#DCFCE7';
      const stFg = n.status === 'red' ? '#B91C1C' : n.status === 'warn' ? '#92400E' : '#065F46';
      const badgeTxt = clipTxt(String(n.badge || ''), 68, 8.1, true);
      const bw = Math.max(54, Math.min(92, estTextWidth(badgeTxt, 8.1, true) + 21));
      const titleMaxW = n.w - bw - 28;
      const amtLine = n.amt > 0 ? `مبلغ: ${bn(n.amt)}` : (n.cap ? `ظرفیت: ${bn(n.cap)}` : 'فعال‌سازی مزیت');
      const termLine = n.term > 1 ? ` · ${fa(n.term)} ماه` : '';
      const footLeft = n.pay > 0 ? `قسط ${num(n.pay,1)} م.ر` : (n.cap != null ? `سقف ${bn(n.cap)}` : (n.used > 0 ? `معدل ${bn(n.used)}` : ''));
      const leftW = footLeft ? estTextWidth(footLeft, 8.2, true) : 0;
      const authMaxW = Math.max(54, n.w - 24 - (leftW ? leftW + 10 : 0));
      const authLbl = `مرجع: ${authShort(n.auth)}`;
      body.push(`<g class="sc-node sc-drag" data-uid="${esc(n.uid)}" data-dkey="${esc(n.dkey)}" filter="url(#scSh)">
        <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="11" fill="#ffffff" stroke="${isSel?'#A50F1E':col}" stroke-width="${isSel?2.6:1.5}"/>
        <g clip-path="url(#${clipId(n.dkey)})">
          <rect x="${n.x}" y="${n.y}" width="${n.w}" height="27" fill="${n.catColor}" fill-opacity="0.10"/>
          <rect x="${n.x+n.w-6}" y="${n.y+7}" width="4" height="${n.h-14}" rx="2" fill="${col}"/>
          <rect x="${n.x+7}" y="${n.y+6}" width="${round(bw,1)}" height="16" rx="8" fill="${stBg}" stroke="${col}" stroke-opacity="0.42" stroke-width="0.8"/>
          ${statusGlyph(n.status, n.x + 15.5, n.y + 14, stFg)}
          <text x="${round(n.x + 21 + (bw - 24)/2, 1)}" y="${n.y+17}" font-size="8.1" font-weight="800" fill="${stFg}" text-anchor="middle">${rt(badgeTxt, bw-22, 8.1, true)}</text>
          <text x="${n.x+n.w-13}" y="${n.y+18}" font-size="9.5" font-weight="800" fill="#0f172a" text-anchor="end">${rt(n.title, titleMaxW, 9.5, true)}</text>
          <text x="${n.x+n.w-13}" y="${n.y+42}" font-size="9.2" font-weight="700" fill="#1e293b" text-anchor="end">${rt(amtLine + termLine, n.w-24, 9.2, true)}</text>
          <line x1="${n.x+9}" y1="${n.y+49}" x2="${n.x+n.w-11}" y2="${n.y+49}" stroke="#eef2f6" stroke-width="0.9"/>
          <text x="${n.x+n.w-13}" y="${n.y+62}" font-size="8.2" fill="#475569" text-anchor="end">${rt(authLbl, authMaxW, 8.2)}</text>
          ${footLeft?`<text x="${n.x+10}" y="${n.y+62}" font-size="8.2" font-weight="700" fill="${col}" text-anchor="start">${rt(footLeft, n.w-24, 8.2, true)}</text>`:''}
        </g>
      </g>`);
    }

    // Nodes: Output Summary Cards (compact + clipped + draggable)
    for(const op of outPos){
      const barY = op.y + op.h - 12, barW = op.w - 22, innerW = op.w - 20;
      body.push(`<g class="sc-drag" data-dkey="${esc(op.dkey)}" filter="url(#scSh)">
        <rect x="${op.x}" y="${op.y}" width="${op.w}" height="${op.h}" rx="11" fill="#ffffff" stroke="${op.col}" stroke-width="1.5"/>
        <g clip-path="url(#${clipId(op.dkey)})">
          <rect x="${op.x}" y="${op.y}" width="${op.w}" height="24" fill="${op.col}"/>
          <text x="${op.x+op.w-11}" y="${op.y+16}" font-size="9.6" font-weight="800" fill="#ffffff" text-anchor="end">${rt(op.title, innerW, 9.6, true)}</text>
          <text x="${op.x+op.w-11}" y="${op.y+42}" font-size="11.8" font-weight="800" fill="${op.col}" text-anchor="end">${rt(op.sub, innerW, 11.8, true)}</text>
          <text x="${op.x+op.w-11}" y="${op.y+56}" font-size="8.3" fill="#334155" text-anchor="end">${rt(op.foot, innerW, 8.3)}</text>
          <text x="${op.x+op.w-11}" y="${op.y+68}" font-size="8.0" fill="#64748b" text-anchor="end">${rt(op.foot2, innerW, 8.0)}</text>
          ${op.pct != null ? `<rect x="${op.x+11}" y="${barY}" width="${barW}" height="5" rx="2.5" fill="#e2e8f0"/><rect x="${op.x+11}" y="${barY}" width="${Math.max(4, Math.round(barW*op.pct/100))}" height="5" rx="2.5" fill="${op.col}"/>` : ''}
        </g>
      </g>`);
    }

    // Anti-collision Edge Labels Layer
    if(mode === 'flow'){
      edgeLabels.sort((a, b) => a.y - b.y);
      const minY = contentTop + 6, maxY = contentTop + minBodyH - 10, gapY = 22;
      for(let i = 1; i < edgeLabels.length; i++) if(edgeLabels[i].y - edgeLabels[i-1].y < gapY) edgeLabels[i].y = edgeLabels[i-1].y + gapY;
      if(edgeLabels.length && edgeLabels[edgeLabels.length-1].y > maxY){
        edgeLabels[edgeLabels.length-1].y = maxY;
        for(let i = edgeLabels.length - 2; i >= 0; i--) if(edgeLabels[i+1].y - edgeLabels[i].y < gapY) edgeLabels[i].y = Math.max(minY, edgeLabels[i+1].y - gapY);
      }
    }
    for(const lb of edgeLabels){
      body.push(`<g filter="url(#scShPill)">
        <rect x="${round(lb.x - lb.w/2, 1)}" y="${round(lb.y - lb.h/2, 1)}" width="${round(lb.w, 1)}" height="${lb.h}" rx="8.5" fill="#ffffff" stroke="${lb.color}" stroke-width="1.2"/>
        <circle cx="${round(lb.x + lb.w/2 - 7.5, 1)}" cy="${round(lb.y, 1)}" r="2.6" fill="${lb.color}"/>
        <text x="${round(lb.x - 4, 1)}" y="${round(lb.y + 3, 1)}" font-size="8.6" font-weight="800" fill="${lb.color}" text-anchor="middle">${rt(lb.text, lb.w-14, 8.6, true)}</text>
      </g>`);
    }

    if(!nodes.length){
      body.push(`<rect x="${Math.round(W/2-130)}" y="${Math.round(contentTop+minBodyH/2-26)}" width="260" height="52" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-dasharray="5 3"/><text x="${Math.round(W/2)}" y="${Math.round(contentTop+minBodyH/2+4)}" font-size="11.5" font-weight="700" fill="#64748b" text-anchor="middle">${rt('از درختواره سمت راست خدمات را اضافه کنید')}</text>`);
    }

    // Embedded Compact Visual Legend Strip (LTR anchor safe)
    const legY = (forExport ? by1 - legendH : H - legendH) + 6;
    const legX = bx0 + 22, legW = vw - 44;
    const legKeys = ['avg','sales','coll','payroll','legal','warn','red'];
    body.push(`<g>
      <rect x="${legX}" y="${legY}" width="${legW}" height="44" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.1"/>
      <text x="${legX+legW-14}" y="${legY+16.5}" font-size="9.1" font-weight="800" fill="#1B2232" text-anchor="end">${rt('راهنمای خطوط و وضعیت‌ها:')}</text>
      <circle cx="${legX+legW-154}" cy="${legY+13.5}" r="3.6" fill="#0E8C6B"/><text x="${legX+legW-161}" y="${legY+16.5}" font-size="8.6" font-weight="700" fill="#065F46" text-anchor="end">${rt('مجاز')}</text>
      <circle cx="${legX+legW-200}" cy="${legY+13.5}" r="3.6" fill="#D97706"/><text x="${legX+legW-207}" y="${legY+16.5}" font-size="8.6" font-weight="700" fill="#92400E" text-anchor="end">${rt('هشدار')}</text>
      <circle cx="${legX+legW-252}" cy="${legY+13.5}" r="3.6" fill="#DC2626"/><text x="${legX+legW-259}" y="${legY+16.5}" font-size="8.6" font-weight="700" fill="#991B1B" text-anchor="end">${rt('مسدود')}</text>
      <text x="${legX+14}" y="${legY+16.5}" font-size="8.4" fill="#64748b" text-anchor="start">${rt('سامانه مشاور اعتباری بانک شهر • نسخه ۱۴۰۵ • آفلاین')}</text>`);
    const slotW = (legW - 28) / legKeys.length;
    legKeys.forEach((k, i) => {
      const ct = CONN_STYLES[k];
      const rx = legX + legW - 14 - i * slotW, lx1 = rx - 22, lx2 = rx;
      body.push(`<line x1="${lx2}" y1="${legY+32}" x2="${lx1+4}" y2="${legY+32}" stroke="${ct.color}" stroke-width="2.2"${ct.dash?` stroke-dasharray="${ct.dash}"`:''} stroke-linecap="round"/><path d="M${lx1},${legY+32} L${lx1+6},${legY+29} L${lx1+6},${legY+35} Z" fill="${ct.color}"/><text x="${lx1-5}" y="${legY+35}" font-size="8.6" font-weight="700" fill="#334155" text-anchor="end">${rt(ct.label, slotW-34, 8.6, true)}</text>`);
    });
    body.push(`</g>`);

    if(forExport){
      return `<svg xmlns="http://www.w3.org/2000/svg" style="font-family:Vazirmatn,Tahoma,sans-serif;direction:ltr" id="scFlowSvg" viewBox="${bx0} ${by0} ${vw} ${vh}" width="${vw}" height="${vh}">${defs}${body.join('')}</svg>`;
    }
    const tx = o.panX || 0, ty = o.panY || 0, zm = o.zoom || 1;
    const iw = o.viewW || 920, ih = o.viewH || 580;
    return `<svg id="scFlowSvg" viewBox="0 0 ${iw} ${ih}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:100%;direction:ltr">${defs}<g id="scPanZoom" transform="translate(${round(tx,2)} ${round(ty,2)}) scale(${round(zm,4)})">${body.join('')}</g></svg>`;
  }

  function analyzeSensitivity(state, pct){
    const changePct=clamp(Number.isFinite(+pct)?Math.abs(+pct):10,1,25),base=evaluateScenario(state),rows=[];
    for(const node of (state.nodes||[])){
      const amount=Math.max(0,toNum(node.amt,0));if(amount<=0)continue;
      const variant=JSON.parse(JSON.stringify(state));const target=variant.nodes.find(x=>x.id===node.id);if(!target)continue;
      target.amt=round(amount*(1+changePct/100),2);const ev=evaluateScenario(variant),before=base.nodes.find(x=>x.uid===node.id),after=ev.nodes.find(x=>x.uid===node.id);
      rows.push({id:node.id,title:before?before.title:node.id,baseAmount:amount,deltaAmount:round(target.amt-amount,2),deltaPortfolio:round(ev.totals.all-base.totals.all,2),deltaHealth:ev.health-base.health,deltaAnnualOppCost:round(ev.totals.annualOppCost-base.totals.annualOppCost,2),statusBefore:before&&before.status,statusAfter:after&&after.status,warning:after&&after.status==='red'&&(!before||before.status!=='red')?'با افزایش مبلغ، خدمت وارد وضعیت مسدود شد':null});
    }
    rows.sort((a,b)=>Math.abs(b.deltaPortfolio)+Math.abs(b.deltaAnnualOppCost)-Math.abs(a.deltaPortfolio)-Math.abs(a.deltaAnnualOppCost));
    return {method:'one-factor-at-a-time perturbation',changePct,baseline:{portfolio:base.totals.all,health:base.health,annualOppCost:base.totals.annualOppCost,redCount:base.redCount,warnCount:base.warnCount},rows,mutatedInput:false,warning:'تحلیل محلیِ حساسیت با تغییر یک مبلغ در هر نوبت است؛ پیش‌بینی احتمالاتی یا پیشنهاد خودکار نیست.'};
  }

  const ENGINE = {
    version:'3.1.0', SVG_W, CONN_STYLES, LAYOUT_MODES, EDGE_STYLES,
    TREE_CATS, CATALOG, PRESETS,
    evaluateScenario, analyzeSensitivity, applyFix, computeLayout, buildFlowSVG,
    buildOptimalBundle, solveTargetDeposit, buildDocumentChecklist, buildCustomerPitch, compareScenarios,
    estTextWidth, clipTxt
  };
  root.ScenarioEngine = ENGINE;
  if(typeof module !== 'undefined' && module.exports) module.exports = ENGINE;

  if(typeof document === 'undefined' || !document.getElementById) return;
  const screen = document.getElementById('screen');
  if(!screen) return;

  // ---------- استایل‌ها ----------
  const st = document.createElement('style');
  st.textContent = `
#v-scenario{direction:rtl;color:#172233;padding-bottom:16px}
#v-scenario *{box-sizing:border-box}
#v-scenario.sc-full{position:fixed;inset:0;z-index:9990;background:#eef2f7;padding:8px;display:flex!important;flex-direction:column;height:100vh;width:100vw;max-width:none!important;margin:0!important;overflow:hidden}
.sc-bar{background:linear-gradient(135deg,#1B2232 0%,#7A0C18 65%,#A50F1E 100%);color:#fff;border-radius:13px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:7px;margin-bottom:8px;box-shadow:0 4px 16px -6px rgba(27,34,50,.4)}
.sc-bar h2{margin:0;font-size:15px;font-weight:800}.sc-bar small{display:block;font-size:10px;opacity:.88}
.sc-acts{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.sc-btn{border:0;background:#fff;color:#1B2232;font-family:inherit;font-size:11px;font-weight:700;padding:5px 9px;border-radius:8px;cursor:pointer;white-space:nowrap;transition:transform .08s,filter .12s}
.sc-btn:hover{filter:brightness(1.06)}.sc-btn:active{transform:scale(.97)}
.sc-btn.gold{background:#C9A24B;color:#1B2232}.sc-btn.grn{background:#0E8C6B;color:#fff}.sc-btn.red{background:#A50F1E;color:#fff}
.sc-btn.pdf{background:#E11D48;color:#fff}.sc-btn.png{background:#0284C7;color:#fff}.sc-btn.purp{background:#6D28D9;color:#fff}.sc-btn.navy{background:#1B2232;color:#fff}
.sc-btn.ghost{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3)}
.sc-sel-bar{font-family:inherit;font-size:11px;border-radius:8px;border:1px solid rgba(255,255,255,.35);padding:4px 7px;background:#fff;color:#1B2232;max-width:155px}
.sc-exp-grp{display:inline-flex;gap:4px;padding:3px;border-radius:9px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22)}
.sc-studio{display:grid;grid-template-columns:218px minmax(0,1fr) 276px;gap:8px;height:660px;min-height:540px;align-items:stretch}
#v-scenario.sc-full .sc-studio{flex:1;min-height:0;height:calc(100vh - 90px)}
@media (max-width:1180px){.sc-studio{grid-template-columns:1fr;height:auto}}
.sc-col{background:#fff;border:1px solid #d7e0ea;border-radius:13px;display:flex;flex-direction:column;overflow:hidden;min-height:0}
.sc-col-hd{padding:7px 10px;background:#f4f7fa;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:800;color:#1B2232;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.sc-scroll{flex:1;overflow:auto;padding:8px 9px}
.sc-tree-tools{padding:7px 9px;border-bottom:1px solid #e2e8f0;background:#fbfdff}
.sc-tree-chips{display:flex;gap:4px;margin-top:5px;flex-wrap:wrap}
.sc-chip{border:1px solid #cbd5e1;background:#fff;color:#334155;font-family:inherit;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;cursor:pointer}
.sc-chip.on{background:#1B2232;color:#fff;border-color:#1B2232}
.sc-cat{margin-bottom:7px;border:1px solid #e2e8f0;border-radius:9px;overflow:hidden}
.sc-cat summary{padding:6px 9px;font-size:11px;font-weight:800;cursor:pointer;background:#f8fafc;display:flex;justify-content:space-between}
.sc-item{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px 8px;border-top:1px solid #f1f5f9;font-size:11px;cursor:pointer}
.sc-item:hover{background:#fdf4f5}.sc-item.on{background:#e7f7ef;font-weight:700;color:#0f6d43}
.sc-plus{border:0;width:20px;height:20px;border-radius:6px;font-weight:800;cursor:pointer;flex:0 0 20px;color:#fff;line-height:1}
/* Interactive NO-scrollbar, unobstructed canvas! */
.sc-canvas-wrap{flex:1;position:relative;overflow:hidden;background:#edf2f7;touch-action:none;user-select:none;cursor:grab;min-height:460px}
.sc-canvas-wrap.panning{cursor:grabbing}
.sc-dock{background:linear-gradient(180deg,#1f293b 0%,#1B2232 100%);color:#fff;border-top:1px solid #0f172a;padding:5px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.sc-dock-btns{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.sc-dock-hint{font-size:10px;color:#cbd5e1;white-space:nowrap}
@media (max-width:900px){.sc-dock-hint{display:none}}
.sc-dock button{border:0;background:rgba(255,255,255,.12);color:#fff;font-family:inherit;font-size:10.5px;font-weight:700;padding:4px 8px;border-radius:7px;cursor:pointer;white-space:nowrap}
.sc-dock button:hover{background:rgba(255,255,255,.24)}.sc-dock button.on{background:#C9A24B;color:#1B2232}
.sc-dock .sc-zm-lbl{font-size:10.5px;min-width:38px;text-align:center;font-weight:800;color:#FDE68A}
.sc-dock .sc-sep{width:1px;height:16px;background:rgba(255,255,255,.2);margin:0 2px}
.sc-minimap{position:absolute;top:8px;left:8px;width:132px;height:82px;background:rgba(255,255,255,.94);border:1.5px solid #94a3b8;border-radius:9px;box-shadow:0 6px 18px -6px rgba(15,23,42,.28);overflow:hidden;z-index:4;cursor:pointer;opacity:.92;transition:opacity .15s}
.sc-minimap:hover{opacity:1}
.sc-minimap.hide{display:none}
.sc-foot{border-top:1px solid #e2e8f0;background:#fff;padding:7px 10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between}
.sc-kpi-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sc-kp{background:#f5f8fc;border:1px solid #dbe4ee;border-radius:8px;padding:3px 8px;font-size:10.5px}
.sc-ptabs{display:flex;background:#eef2f6;padding:3px;gap:3px;border-bottom:1px solid #e2e8f0}
.sc-ptab{flex:1;border:0;background:transparent;font-family:inherit;font-size:10.5px;font-weight:700;padding:6px 2px;border-radius:7px;cursor:pointer;color:#334155}
.sc-ptab.on{background:#fff;color:#A50F1E;box-shadow:0 1px 3px rgba(0,0,0,.09)}
.sc-fg{margin-bottom:7px}.sc-fg label{display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;color:#33465c;margin-bottom:2px}
.sc-in,.sc-sel{width:100%;font-family:inherit;border:1px solid #c3d0de;border-radius:7px;padding:5px 7px;font-size:11.5px;color:#172233;background:#fff}
.sc-row2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.sc-chk{display:flex;align-items:center;gap:5px;font-size:10.8px;margin:3px 0}
.sc-adv{border-radius:9px;padding:7px 9px;margin-bottom:6px;font-size:10.8px;line-height:1.7;border:1px solid #dbe4ee;background:#f8fafc}
.sc-adv.red{background:#fdecec;border-color:#f0bcbc;color:#8e1919}.sc-adv.warn{background:#fff6df;border-color:#efd28a;color:#734800}
.sc-adv.ok{background:#e7f7ef;border-color:#a9e0c2;color:#0f6d43}.sc-adv.tip{background:#eef5fc;border-color:#bfd9f2;color:#1e3a5f}
.sc-adv b{display:block;font-size:11.2px}.sc-adv button{margin-top:4px;border:0;background:#1B2232;color:#fff;font-family:inherit;font-size:10.5px;font-weight:700;padding:4px 8px;border-radius:6px;cursor:pointer}
.sc-hbar{height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;min-width:110px}.sc-hbar i{display:block;height:100%;background:#0E8C6B}
.sc-modal-bg{position:fixed;inset:0;z-index:10010;background:rgba(15,23,42,.55);display:none;align-items:center;justify-content:center;padding:14px;direction:rtl}
.sc-modal-bg.on{display:flex}
.sc-modal{background:#fff;border-radius:15px;max-width:820px;width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px -12px rgba(0,0,0,.4)}
.sc-modal-hd{background:#1B2232;color:#fff;padding:11px 16px;display:flex;justify-content:space-between;align-items:center}
.sc-modal-hd h3{margin:0;font-size:14.5px}.sc-modal-bd{padding:14px 16px;overflow:auto;flex:1;font-size:12px;line-height:1.8}
.sc-tbl{width:100%;border-collapse:collapse;font-size:11.3px;margin:8px 0}.sc-tbl th,.sc-tbl td{border:1px solid #d7e0ea;padding:6px 8px;text-align:right}.sc-tbl th{background:#f1f5f9;font-weight:800}
.sc-pre{white-space:pre-wrap;background:#f8fafc;border:1px solid #cbd5e1;border-radius:9px;padding:10px 12px;font-family:inherit;font-size:11.8px;line-height:1.85;margin:8px 0}
.sc-appbar-btn{margin-right:auto;border:1px solid rgba(255,255,255,.35);background:linear-gradient(135deg,#C9A24B 0%,#e0be6a 100%);color:#1B2232;font-family:inherit;font-size:11.5px;font-weight:800;padding:7px 11px;border-radius:10px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;box-shadow:0 4px 12px -4px rgba(0,0,0,.35)}
.sc-appbar-btn:hover{filter:brightness(1.06)}
.sc-qa-btn{margin-top:9px;width:100%;border:1px solid #C9A24B;background:linear-gradient(135deg,#fff9e6 0%,#fef3c7 100%);color:#1B2232;font-family:inherit;font-size:12px;font-weight:800;padding:9px 12px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;text-align:right}
.sc-qa-btn span{display:inline-flex;align-items:center;gap:6px}.sc-qa-btn small{font-weight:600;color:#734800;font-size:10.5px}
.sc-slot{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;border:1px solid #d7e0ea;border-radius:8px;margin-bottom:5px;background:#f8fafc}
.sc-solve-row{display:flex;justify-content:space-between;padding:5px 8px;border-bottom:1px solid #e2e8f0;font-size:11px}
.sc-btn.ai{background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 52%,#ec4899 100%);color:#fff;box-shadow:0 3px 12px -3px rgba(139,92,246,.55)}
.sc-btn.ai:hover{filter:brightness(1.08)}
.sc-ai-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px;background:#eef2f7;padding:4px;border-radius:10px}
.sc-ai-tab{flex:1;min-width:96px;border:0;background:transparent;font-family:inherit;font-size:11px;font-weight:700;padding:6px 8px;border-radius:8px;cursor:pointer;color:#334155;white-space:nowrap}
.sc-ai-tab.on{background:linear-gradient(135deg,#1B2232 0%,#4f46e5 100%);color:#fff;box-shadow:0 2px 8px -2px rgba(79,70,229,.45)}
.sc-ai-card{border:1px solid #dbe4ee;border-radius:12px;padding:10px 12px;background:#fff;margin-bottom:8px;box-shadow:0 2px 10px -6px rgba(15,23,42,.12)}
.sc-ai-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
@media (max-width:740px){.sc-ai-grid3{grid-template-columns:1fr}}
.sc-ai-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start}
@media (max-width:700px){.sc-ai-grid2{grid-template-columns:1fr}}
.sc-chat-log{max-height:255px;overflow:auto;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:9px;margin-bottom:8px;display:flex;flex-direction:column;gap:7px}
.sc-msg{padding:7px 10px;border-radius:10px;font-size:11.3px;line-height:1.75;white-space:pre-wrap}
.sc-msg.user{background:#1B2232;color:#fff;align-self:flex-start;max-width:88%}
.sc-msg.ai{background:#fff;border:1px solid #cbd5e1;color:#0f172a;align-self:stretch}
.sc-chips-ai{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}
.sc-chip-ai{border:1px solid #c7d2fe;background:#eef2ff;color:#3730a3;font-family:inherit;font-size:10.3px;font-weight:700;padding:4px 8px;border-radius:999px;cursor:pointer}
.sc-chip-ai:hover{background:#e0e7ff}
.sc-gauge{display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,#f8fafc 0%,#eef2ff 100%);border:1px solid #c7d2fe;border-radius:12px;padding:10px 12px;margin-bottom:10px}
.sc-gauge-num{font-size:28px;font-weight:900;line-height:1}
.sc-ai-mini{border:1px solid #c7d2fe;background:linear-gradient(135deg,#eef2ff 0%,#faf5ff 100%);border-radius:10px;padding:8px 9px;margin-bottom:8px;font-size:10.6px}
.sc-ai-mini-btns{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}
.sc-ai-mini-btns button{border:0;background:#4f46e5;color:#fff;font-family:inherit;font-size:9.8px;font-weight:700;padding:4px 7px;border-radius:6px;cursor:pointer}
@media (max-width:520px){.sc-appbar-btn .sc-ab-long{display:none}}
#scPrintArea{display:none}
@media print{
  body.sc-printing{background:#fff!important;margin:0!important;padding:0!important;height:auto!important;overflow:visible!important}
  body.sc-printing > *:not(#scPrintArea){display:none!important}
  body.sc-printing > #scPrintArea{display:block!important;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif;color:#0f172a;background:#fff;width:100%}
  #scPrintArea svg{width:100%!important;height:auto!important;max-height:185mm;display:block;page-break-inside:avoid;border:1px solid #cbd5e1;border-radius:8px}
  .sc-pr-page2{page-break-before:always;padding-top:2mm}
  .sc-pr-hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #A50F1E;padding-bottom:6px;margin-bottom:10px}
  .sc-pr-hd h3{margin:0;font-size:15px;color:#A50F1E}.sc-pr-hd small{color:#475569;font-size:10.5px}
  .sc-pr-kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:10px}
  .sc-pr-kpi{border:1px solid #cbd5e1;border-radius:7px;padding:6px 8px;text-align:center;background:#f8fafc}
  .sc-pr-kpi small{display:block;font-size:9px;color:#64748b}.sc-pr-kpi b{font-size:11.5px;color:#0f172a}
  .sc-pr-tbl{width:100%;border-collapse:collapse;font-size:10px;margin-bottom:10px}
  .sc-pr-tbl th,.sc-pr-tbl td{border:1px solid #cbd5e1;padding:5px 7px;text-align:right;vertical-align:top}
  .sc-pr-tbl th{background:#1B2232;color:#fff;font-weight:700}
  .sc-pr-adv{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}
  .sc-pr-ac{border:1px solid #cbd5e1;border-radius:6px;padding:5px 8px;font-size:9.8px;line-height:1.6}
  .sc-pr-ac.red{background:#FEF2F2;border-color:#FCA5A5}.sc-pr-ac.warn{background:#FFFBEB;border-color:#FCD34D}.sc-pr-ac.ok{background:#ECFDF5;border-color:#6EE7B7}
}
`;
  document.head.appendChild(st);

  // ---------- ساختار HTML استودیو ----------
  const sec = document.createElement('section');
  sec.id = 'v-scenario'; sec.className = 'view';
  sec.innerHTML = `<div class="sc-bar">
    <div><h2>سناریوساز گرافیکی و استودیوی مشاوره هوشمند v3</h2><small>موتور هوش مصنوعی آفلاین • ۳ استراتژی AI • بهینه‌ساز چندهدفه • تست استرس • رادار ریسک • جابجایی آزاد و خروجی PNG/PDF</small></div>
    <div class="sc-acts">
      <select id="scPreset" class="sc-sel-bar" title="الگوهای آماده"><option value="corp_prod">الگو: تولیدی بزرگ</option><option value="contractor">الگو: پیمانکار عمرانی</option><option value="real_biz">الگو: حقیقی کسب‌وکار</option><option value="muni_case">الگو: شهرداری نمونه</option></select>
      <button type="button" class="sc-btn ai" id="scAiBtn" title="بازکردن استودیوی هوش مصنوعی آفلاین (Ctrl+K)">دستیار هوشمند AI</button>
      <button type="button" class="sc-btn gold" id="scAutoBuild" title="ساخت هوشمند سبد اختصاصی بر اساس مشخصات مشتری">پیشنهاد سبد</button>
      <button type="button" class="sc-btn grn" id="scOptAll">بهینه‌سازی کل</button>
      <button type="button" class="sc-btn purp" id="scCmpBtn">مقایسه A/B</button>
      <button type="button" class="sc-btn navy" id="scPitchBtn">متن مشاوره و مدارک</button>
      <button type="button" class="sc-btn ghost" id="scSave">بایگانی</button>
      <span class="sc-exp-grp"><button type="button" class="sc-btn png" id="scExpPng">PNG</button><button type="button" class="sc-btn pdf" id="scPrintPdf">چاپ / PDF</button><button type="button" class="sc-btn ghost" id="scExpSvg">SVG</button></span>
      <button type="button" class="sc-btn" id="scFullBtn">تمام‌صفحه</button>
    </div>
  </div>
  <div class="sc-studio">
    <aside class="sc-col">
      <div class="sc-col-hd"><span>درختواره ۲۳ خدمت</span><span id="scTreeCnt" style="font-size:10px;color:#0E8C6B"></span></div>
      <div class="sc-tree-tools">
        <input id="scTreeSearch" class="sc-in" placeholder="جستجوی خدمت (مثلاً گام، LC، همدلی)..." style="font-size:11px;padding:4px 7px">
        <div class="sc-tree-chips"><button type="button" class="sc-chip on" data-tflt="all">همه</button><button type="button" class="sc-chip" data-tflt="on">فعال</button><button type="button" class="sc-chip" data-tflt="noavg">بی‌معدل</button></div>
      </div>
      <div class="sc-scroll" id="scTree"></div>
    </aside>
    <main class="sc-col">
      <div class="sc-col-hd">
        <span>بوم گرافیکی تعاملی (جابجایی آزاد با ماوس)</span>
        <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
          <select id="scLayoutSel" class="sc-sel" style="width:auto;padding:2px 6px;font-size:10.5px">${LAYOUT_MODES.map(m=>`<option value="${m.id}">${m.label}</option>`).join('')}</select>
          <select id="scEdgeSel" class="sc-sel" style="width:auto;padding:2px 6px;font-size:10.5px">${EDGE_STYLES.map(m=>`<option value="${m.id}">${m.label}</option>`).join('')}</select>
        </div>
      </div>
      <div class="sc-canvas-wrap" id="scWrap">
        <div id="scCanvas" style="width:100%;height:100%"></div>
        <div class="sc-minimap hide" id="scMiniMap" title="برای پرش به ناحیه کلیک کنید"></div>
      </div>
      <div class="sc-dock">
        <div class="sc-dock-btns">
          <button type="button" id="scUndoBtn" title="واگرد (Ctrl+Z)">↶ واگرد</button>
          <button type="button" id="scRedoBtn" title="از نو (Ctrl+Y)">↷ از نو</button>
          <span class="sc-sep"></span>
          <button type="button" id="scZmOut" title="کوچک‌نمایی">−</button>
          <span class="sc-zm-lbl" id="scZmLbl">۱۰۰٪</span>
          <button type="button" id="scZmIn" title="بزرگ‌نمایی">+</button>
          <button type="button" id="scZmFit" title="تنظیم در قاب با انیمیشن">تنظیم قاب</button>
          <button type="button" id="scResetPos" title="بازنشانی جای کارت‌ها با انیمیشن">چیدمان مجدد</button>
          <span class="sc-sep"></span>
          <button type="button" id="scSnapBtn" class="on" title="چسبیدن به شبکه ۱۴ پیکسل">شبکه</button>
          <button type="button" id="scMapBtn" title="نمایش/مخفی نقشه کوچک">نقشه</button>
        </div>
        <span class="sc-dock-hint">بوم/کارت را بکشید • اسکرول ماوس: بزرگ‌نمایی</span>
      </div>
      <div class="sc-foot" id="scFoot"></div>
    </main>
    <aside class="sc-col">
      <div class="sc-ptabs">
        <button type="button" class="sc-ptab on" data-sct="cust">مشتری</button>
        <button type="button" class="sc-ptab" data-sct="sim">شبیه‌ساز</button>
        <button type="button" class="sc-ptab" data-sct="node">گره</button>
        <button type="button" class="sc-ptab" data-sct="adv">مشاور <span id="scAdvCnt"></span></button>
      </div>
      <div class="sc-scroll" id="scRight"></div>
    </aside>
  </div>`;
  screen.appendChild(sec);

  // مودال عمومی (مقایسه A/B، متن مشاوره و مدارک، مدیریت بایگانی JSON)
  const modalBg = document.createElement('div');
  modalBg.id = 'scModalBg'; modalBg.className = 'sc-modal-bg';
  modalBg.innerHTML = `<div class="sc-modal"><div class="sc-modal-hd"><h3 id="scModalTitle"></h3><button type="button" class="sc-btn ghost" id="scModalClose">بستن بستن</button></div><div class="sc-modal-bd" id="scModalBody"></div></div>`;
  document.body.appendChild(modalBg);
  const openModal = (title, html) => { modalBg.querySelector('#scModalTitle').textContent = title; modalBg.querySelector('#scModalBody').innerHTML = html; modalBg.classList.add('on'); };
  const closeModal = () => modalBg.classList.remove('on');
  modalBg.querySelector('#scModalClose').onclick = closeModal;
  modalBg.onclick = e => { if(e.target === modalBg) closeModal(); };

  // ---------- یکپارچه‌سازی ناوبری و دسترسی سریع ----------
  if(typeof TITLES !== 'undefined' && TITLES) TITLES.scenario = ['سناریوساز گرافیکی', 'استودیو تمام‌صفحه فلوچارت، جابجایی آزاد و مشاوره اعتباری'];
  else if(root.TITLES) root.TITLES.scenario = ['سناریوساز گرافیکی', 'استودیو تمام‌صفحه فلوچارت، جابجایی آزاد و مشاوره اعتباری'];
  const goView = (v, push) => { if(typeof show === 'function') show(v, push); else if(typeof root.show === 'function') root.show(v, push); };
  const getHist = () => (typeof HIST !== 'undefined' && Array.isArray(HIST)) ? HIST : (Array.isArray(root.HIST) ? root.HIST : null);
  const ic = (name, sz) => { try { return typeof ICON === 'function' ? ICON(name, sz || 19) : ''; } catch(e){ return ''; } };
  const notify = msg => { try { if(typeof toast === 'function') toast(msg); } catch(e){} };

  const nav = document.querySelector('.nav');
  if(nav && !nav.querySelector('button[data-go="scenario"]')){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pcx'; b.dataset.go = 'scenario';
    b.innerHTML = ic('chart', 19) + '<span>سناریوساز گرافیکی</span><i class="kbd">Alt+S</i>';
    b.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('scenario', false); setTimeout(() => fitView(true), 80); };
    const proBtn = nav.querySelector('button[data-go="protools"]');
    if(proBtn && proBtn.nextSibling) nav.insertBefore(b, proBtn.nextSibling); else nav.appendChild(b);
  }
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){ const c = document.createElement('button'); c.className = 'uni-card'; c.style.borderColor = '#C9A24B'; c.style.background = '#fffdf4'; c.innerHTML = '<b>سناریوساز گرافیکی v2 (تعاملی)</b><small>جابجایی آزاد با ماوس، ۴ چیدمان متحرک، مقایسه A/B، شبیه‌ساز سریع و خروجی PNG/PDF</small>'; c.onclick = () => { goView('scenario'); setTimeout(() => fitView(true), 80); }; uniGrid.prepend(c); }
  const proGrid = document.querySelector('#v-home .sh-pro-grid');
  if(proGrid){ const c = document.createElement('button'); c.type = 'button'; c.className = 'sh-pro-card'; c.innerHTML = `<span class="sh-pro-ic" style="background:#C9A24B">${ic('chart',20)}</span><div><b>سناریوساز گرافیکی v2</b><small>جابجایی آزاد، مقایسه A/B و خروجی PNG/PDF</small></div>`; c.onclick = () => { goView('scenario'); setTimeout(() => fitView(true), 80); }; proGrid.prepend(c); }
  const appbar = document.querySelector('header.appbar');
  if(appbar && !appbar.querySelector('#scAppbarBtn')){
    const ab = document.createElement('button'); ab.type = 'button'; ab.id = 'scAppbarBtn'; ab.className = 'sc-appbar-btn';
    ab.title = 'سناریوساز گرافیکی تمام‌صفحه (Alt+S)';
    ab.innerHTML = ic('chart', 15) + '<span>سناریوساز<span class="sc-ab-long"> گرافیکی</span></span>';
    ab.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('scenario', false); setTimeout(() => fitView(true), 80); };
    const av = appbar.querySelector('.avatar');
    if(av) appbar.insertBefore(ab, av); else appbar.appendChild(ab);
  }
  const qaCard = document.querySelector('#v-home .qa');
  if(qaCard && !qaCard.querySelector('#scQaBtn')){
    const qb = document.createElement('button'); qb.type = 'button'; qb.id = 'scQaBtn'; qb.className = 'sc-qa-btn';
    qb.innerHTML = `<span>${ic('chart',16)}<b>سناریوساز گرافیکی v2 تمام‌صفحه</b><small>(جابجایی آزاد، مقایسه A/B و PDF)</small></span><b>‹</b>`;
    qb.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('scenario', false); setTimeout(() => fitView(true), 80); };
    qaCard.appendChild(qb);
  }
  const toolArr = (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) ? TOOLS : (Array.isArray(root.TOOLS) ? root.TOOLS : null);
  if(toolArr && !toolArr.some(x => x.id === 'scenario')){ toolArr.unshift({ id:'scenario', t:'سناریوساز گرافیکی تمام‌صفحه v2 (تعاملی)', d:'جابجایی آزاد و متحرک، ۴ چیدمان، مقایسه A/B، شبیه‌ساز سریع، متن مشاوره و خروجی PNG/PDF', ic:'chart', col:'#C9A24B' }); if(typeof renderToolList === 'function'){ try { renderToolList(); } catch(e){} } }
  if(typeof openTool === 'function' && !openTool._scenarioHook){ const _prev = openTool; const w = function(id){ if(id === 'scenario'){ goView('scenario', true); setTimeout(() => fitView(true), 80); return; } return _prev.apply(this, arguments); }; w._scenarioHook = 1; root.openTool = w; try { openTool = w; } catch(e){} }
  try { if(typeof SM_TOOLS !== 'undefined' && Array.isArray(SM_TOOLS) && typeof SM_FN !== 'undefined'){ const g = SM_TOOLS.find(x => x.g === 'مجموعه‌های پیشرفته و بین‌المللی'); if(g && !g.items.some(i => i[0] === 'scenario')){ g.items.unshift(['scenario','chart','#C9A24B','سناریوساز گرافیکی v2 تمام‌صفحه','جابجایی آزاد، ۴ چیدمان متحرک، مقایسه A/B و خروجی PNG/PDF']); SM_FN.scenario = () => { goView('scenario'); setTimeout(() => fitView(true), 80); }; } } } catch(e){}

  // ---------- وضعیت تعاملی، واگرد/از نو، و انیمیشن ----------
  const clone = x => JSON.parse(JSON.stringify(x));
  let state = { ...clone(PRESETS.corp_prod), layoutMode:'flow', edgeStyle:'bezier', layout:{} };
  let selectedUid = 'wc', rightTab = 'cust', treeFilter = 'all', treeQuery = '';
  let snapGrid = true, showMap = false, lastEv = null;
  let baselineState = null; // snapshot A for A/B comparison
  let solverAmt = 50, solverKind = 'inst';
  let panX = 12, panY = 12, zoom = 0.72, animRaf = 0;
  const undoStack = [], redoStack = [];

  function pushUndo(){
    undoStack.push(clone(state));
    if(undoStack.length > 30) undoStack.shift();
    redoStack.length = 0;
  }
  function undo(){
    if(!undoStack.length){ notify('موردی برای واگرد نیست'); return; }
    redoStack.push(clone(state));
    state = undoStack.pop();
    syncSelectors(); renderAll(); notify('واگرد انجام شد ↶');
  }
  function redo(){
    if(!redoStack.length){ notify('موردی برای بازگردانی نیست'); return; }
    undoStack.push(clone(state));
    state = redoStack.pop();
    syncSelectors(); renderAll(); notify('بازگردانی انجام شد ↷');
  }
  function syncSelectors(){
    const ls = sec.querySelector('#scLayoutSel'); if(ls) ls.value = state.layoutMode || 'flow';
    const es = sec.querySelector('#scEdgeSel'); if(es) es.value = state.edgeStyle || 'bezier';
  }
  function getViewBoxSize(){
    const w = sec.querySelector('#scWrap');
    const vw = (w && w.clientWidth > 180) ? w.clientWidth : 920;
    const vh = (w && w.clientHeight > 180) ? w.clientHeight : 580;
    return { vw, vh };
  }
  function animateTo(target, ms){
    if(animRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(animRaf);
    const dur = ms || 300;
    const sPanX = panX, sPanY = panY, sZoom = zoom;
    const sOff = clone(state.layout || {}), tOff = target.layout !== undefined ? clone(target.layout) : clone(state.layout || {});
    if(typeof requestAnimationFrame !== 'function' || dur <= 0){
      if(target.panX !== undefined) panX = target.panX;
      if(target.panY !== undefined) panY = target.panY;
      if(target.zoom !== undefined) zoom = target.zoom;
      if(target.layout !== undefined) state.layout = tOff;
      renderAll(); return;
    }
    const keys = new Set([...Object.keys(sOff), ...Object.keys(tOff)]);
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const tick = now => {
      const p = clamp(((now || Date.now()) - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      if(target.panX !== undefined) panX = sPanX + (target.panX - sPanX) * e;
      if(target.panY !== undefined) panY = sPanY + (target.panY - sPanY) * e;
      if(target.zoom !== undefined) zoom = sZoom + (target.zoom - sZoom) * e;
      if(target.layout !== undefined){
        const cur = {};
        keys.forEach(k => {
          const a = sOff[k] || { dx:0, dy:0 }, b = tOff[k] || { dx:0, dy:0 };
          const dx = a.dx + (b.dx - a.dx) * e, dy = a.dy + (b.dy - a.dy) * e;
          if(Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) cur[k] = { dx: round(dx, 1), dy: round(dy, 1) };
        });
        state.layout = cur;
      }
      renderCanvasOnly();
      if(p < 1) animRaf = requestAnimationFrame(tick);
      else { animRaf = 0; renderAll(); }
    };
    animRaf = requestAnimationFrame(tick);
  }
  function fitView(animate){
    const ev = lastEv || evaluateScenario(state);
    const L = computeLayout(ev, state.layoutMode || 'flow', state.layout || {});
    const { vw, vh } = getViewBoxSize();
    const pad = 12;
    const z = clamp(Math.min((vw - pad * 2) / L.W, (vh - pad * 2) / L.H), 0.35, 1.45);
    const tx = (vw - L.W * z) / 2;
    const ty = Math.max(4, (vh - L.H * z) / 2);
    if(animate) animateTo({ panX: tx, panY: ty, zoom: z }, 260);
    else { panX = tx; panY = ty; zoom = z; renderCanvasOnly(); }
  }

  // ---------- نقشه کوچک ناوبری ----------
  function renderMiniMap(ev, viewW, viewH){
    const mm = sec.querySelector('#scMiniMap'); if(!mm) return;
    mm.classList.toggle('hide', !showMap);
    if(!showMap) return;
    const L = computeLayout(ev, state.layoutMode || 'flow', state.layout || {});
    const rects = [
      { ...L.custPos, col:'#A50F1E' },
      ...Object.values(L.srcPos).map(s => ({ ...s, col:s.col })),
      ...Object.values(L.svcPos).map(n => ({ ...n, col:n.status==='red'?'#DC2626':n.status==='warn'?'#D97706':'#0E8C6B' })),
      ...L.outPos.map(o => ({ ...o, col:o.col }))
    ];
    const vx = -panX / zoom, vy = -panY / zoom, vww = viewW / zoom, vhh = viewH / zoom;
    mm.innerHTML = `<svg viewBox="0 0 ${L.W} ${L.H}" width="132" height="82" style="display:block;background:#f8fafc">
      <rect x="0" y="0" width="${L.W}" height="${L.headerH}" fill="#7A0C18" opacity="0.5"/>
      ${rects.map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" fill="${r.col}" opacity="0.75"/>`).join('')}
      <rect x="${round(vx,1)}" y="${round(vy,1)}" width="${round(vww,1)}" height="${round(vhh,1)}" fill="rgba(165,15,30,0.08)" stroke="#A50F1E" stroke-width="14" stroke-dasharray="22 14"/>
    </svg>`;
  }

  function renderCanvasOnly(){
    if(!lastEv) return;
    const { vw, vh } = getViewBoxSize();
    const canvas = sec.querySelector('#scCanvas');
    canvas.innerHTML = buildFlowSVG(lastEv, selectedUid, false, '', {
      layoutMode: state.layoutMode || 'flow',
      edgeStyle: state.edgeStyle || 'bezier',
      manualOffsets: state.layout || {},
      panX, panY, zoom, viewW: vw, viewH: vh
    });
    const zl = sec.querySelector('#scZmLbl'); if(zl) zl.textContent = fa(Math.round(zoom * 100)) + '٪';
    renderMiniMap(lastEv, vw, vh);
  }

  // ---------- درختواره با جستجو و فیلتر ----------
  function renderTree(){
    const el = sec.querySelector('#scTree'), activeIds = new Set(state.nodes.map(n => n.id));
    sec.querySelector('#scTreeCnt').textContent = fa(activeIds.size) + ' فعال';
    const q = normFa(treeQuery);
    el.innerHTML = TREE_CATS.map(cat => {
      const items = cat.items.filter(it => {
        if(treeFilter === 'on' && !activeIds.has(it.id)) return false;
        if(treeFilter === 'noavg' && it.usesAvg) return false;
        if(q && !normFa(it.t + ' ' + it.src + ' ' + cat.title).includes(q)) return false;
        return true;
      });
      if(!items.length) return '';
      return `<details class="sc-cat" open><summary><span style="color:${cat.color}">● ${esc(cat.title)}</span><span>${fa(items.length)}</span></summary>${items.map(it => { const on = activeIds.has(it.id); return `<div class="sc-item${on?' on':''}" data-tid="${it.id}"><span>${esc(it.t)}</span><button type="button" class="sc-plus" style="background:${on?'#dc2626':cat.color}">${on?'−':'+'}</button></div>`; }).join('')}</details>`;
    }).join('') || '<div class="sc-adv">خدمتی با این فیلتر یافت نشد.</div>';
    el.querySelectorAll('.sc-item').forEach(row => {
      row.onclick = () => {
        pushUndo();
        const id = row.dataset.tid, i = state.nodes.findIndex(n => n.id === id);
        if(i >= 0){ state.nodes.splice(i, 1); if(selectedUid === id) selectedUid = state.nodes[0]?.id || null; }
        else { const m = getCat(id); state.nodes.push({ id, amt:m.defAmt, term:m.defTerm }); selectedUid = id; rightTab = 'node'; }
        renderAll();
      };
    });
  }

  // ---------- پنل چپ (۴ تب: مشتری / شبیه‌ساز سریع / گره انتخابی / مشاور زنده) ----------
  function renderRight(ev){
    sec.querySelectorAll('.sc-ptab').forEach(b => b.classList.toggle('on', b.dataset.sct === rightTab));
    const alerts = ev.advice.filter(a => a.lv !== 'ok').length;
    sec.querySelector('#scAdvCnt').textContent = alerts ? `(${fa(alerts)})` : 'منطبق';
    const box = sec.querySelector('#scRight'), p = state.profile;
    if(rightTab === 'cust'){
      box.innerHTML = `<div class="sc-fg"><label>نام مشتری</label><input id="scpName" class="sc-in" value="${esc(state.name||'')}"></div>
      <div class="sc-row2"><div class="sc-fg"><label>نوع مشتری</label><select id="scpType" class="sc-sel"><option value="legal"${p.ptype==='legal'?' selected':''}>حقوقی</option><option value="real"${p.ptype==='real'?' selected':''}>حقیقی</option></select></div>
      <div class="sc-fg"><label>بخش</label><select id="scpSec" class="sc-sel"><option value="production"${p.sector==='production'?' selected':''}>تولیدی</option><option value="trade"${p.sector==='trade'?' selected':''}>بازرگانی</option><option value="contracting"${p.sector==='contracting'?' selected':''}>پیمانکاری</option><option value="service"${p.sector==='service'?' selected':''}>خدماتی</option><option value="muni"${p.sector==='muni'?' selected':''}>شهرداری</option><option value="other"${p.sector==='other'?' selected':''}>سایر</option></select></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>رتبه اعتباری</label><select id="scpRate" class="sc-sel">${['A','B','C','D','E'].map(r=>`<option value="${r}"${p.rating===r?' selected':''}>${r}</option>`).join('')}</select></div>
      <div class="sc-fg"><label>وثیقه</label><select id="scpColl" class="sc-sel"><option value="1"${+p.coll===1?' selected':''}>نوع ۱</option><option value="2"${+p.coll===2?' selected':''}>نوع ۲</option><option value="3"${+p.coll===3?' selected':''}>نوع ۳</option></select></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>درجه شعبه</label><select id="scpBr" class="sc-sel">${[['4','درجه ۴'],['3','درجه ۳'],['2','درجه ۲'],['1','درجه ۱'],['0','ممتاز'],['m','مستقل']].map(x=>`<option value="${x[0]}"${String(p.branch)===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select></div>
      <div class="sc-fg"><label>سپرده معدل</label><select id="scpDep" class="sc-sel"><option value="st5"${p.avgDep==='st5'?' selected':''}>کوتاه ۵٪</option><option value="cur"${p.avgDep==='cur'?' selected':''}>جاری ۰٪</option></select></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>معدل سپرده (م.ر)</label><input id="scpAvg" class="sc-in" type="number" step="1" value="${p.avgAmt}"></div><div class="sc-fg"><label>دوره معدل k (ماه)</label><input id="scpK" class="sc-in" type="number" min="1" max="12" value="${p.avgK}"></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>فروش سالانه</label><input id="scpSales" class="sc-in" type="number" step="10" value="${p.sales||0}"></div><div class="sc-fg"><label>مانده گردش</label><input id="scpExWc" class="sc-in" type="number" step="5" value="${p.existingWc||0}"></div></div>
      <div class="sc-row2"><div class="sc-fg"><label>حقوق واریزی ماهانه</label><input id="scpPay" class="sc-in" type="number" step="5" value="${p.payroll||0}"></div><div class="sc-fg"><label>سطح اختیار کارکنان</label><select id="scpSLvl" class="sc-sel"><option value="0"${+p.staffLvl===0?' selected':''}>شعبه</option><option value="1"${+p.staffLvl===1?' selected':''}>منطقه</option><option value="2"${+p.staffLvl===2?' selected':''}>کمیته</option></select></div></div>
      <div class="sc-fg"><label>بازگشت ارز</label><select id="scpFx" class="sc-sel"><option value="ok"${p.fx==='ok'?' selected':''}>مجاز (≥۸۰٪)</option><option value="70"${p.fx==='70'?' selected':''}>۷۰–۷۹٪ (منع ریالی)</option><option value="60"${p.fx==='60'?' selected':''}>۶۰–۶۹٪ (منع ریالی)</option><option value="lt60"${p.fx==='lt60'?' selected':''}>زیر ۶۰٪ (مسدود)</option></select></div>
      <label class="sc-chk"><input type="checkbox" id="scpAud"${p.audited?' checked':''}>صورت مالی حسابرسی‌شده</label>
      <label class="sc-chk"><input type="checkbox" id="scpSal"${p.salary?' checked':''}>واریز حقوق حقیقی</label>
      <label class="sc-chk"><input type="checkbox" id="scpDigi"${p.staffDigi?' checked':''}>همراه دیجی‌شهر (ضریب بالاتر کارکنان)</label>
      <label class="sc-chk"><input type="checkbox" id="scpNc"${p.nonCurrent?' checked':''}>بدهی غیرجاری</label>
      <label class="sc-chk"><input type="checkbox" id="scpBn"${p.bounced?' checked':''}>چک برگشتی</label>
      <label class="sc-chk"><input type="checkbox" id="scp141"${p.art141?' checked':''}>ماده ۱۴۱</label>`;
      const bind = (id, fn, evn='input') => { const e = box.querySelector('#'+id); if(e) e.addEventListener(evn, () => { fn(e); renderAll(); }); };
      bind('scpName', e=>state.name=e.value); bind('scpType', e=>p.ptype=e.value,'change'); bind('scpSec', e=>p.sector=e.value,'change'); bind('scpRate', e=>p.rating=e.value,'change'); bind('scpColl', e=>p.coll=+e.value,'change'); bind('scpBr', e=>p.branch=e.value,'change'); bind('scpDep', e=>p.avgDep=e.value,'change'); bind('scpAvg', e=>p.avgAmt=toNum(e.value,0)); bind('scpK', e=>p.avgK=clamp(Math.round(toNum(e.value,3)),1,12)); bind('scpSales', e=>p.sales=toNum(e.value,0)); bind('scpExWc', e=>p.existingWc=toNum(e.value,0)); bind('scpPay', e=>p.payroll=toNum(e.value,0)); bind('scpSLvl', e=>p.staffLvl=+e.value,'change'); bind('scpFx', e=>p.fx=e.value,'change'); bind('scpAud', e=>p.audited=e.checked,'change'); bind('scpSal', e=>p.salary=e.checked,'change'); bind('scpDigi', e=>p.staffDigi=e.checked,'change'); bind('scpNc', e=>p.nonCurrent=e.checked,'change'); bind('scpBn', e=>p.bounced=e.checked,'change'); bind('scp141', e=>p.art141=e.checked,'change');
    } else if(rightTab === 'sim'){
      const solved = solveTargetDeposit(solverAmt, solverKind, p.avgDep, 12);
      box.innerHTML = `<div class="sc-adv tip"><b>شبیه‌ساز زنده «چه می‌شود اگر؟»</b>لغزنده‌ها را جابجا کنید تا نمودار و شاخص‌ها لحظه‌ای تغییر کنند.</div>
        <div class="sc-fg"><label><span>معدل سپرده</span><b>${bn(p.avgAmt)}</b></label><input id="simAvg" type="range" min="0" max="200" step="1" value="${Math.min(200, p.avgAmt||0)}" style="width:100%"></div>
        <div class="sc-fg"><label><span>دوره معدل k</span><b>${fa(p.avgK||3)} ماه</b></label><input id="simK" type="range" min="1" max="12" step="1" value="${p.avgK||3}" style="width:100%"></div>
        <div class="sc-fg"><label><span>فروش سالانه</span><b>${bn(p.sales||0)}</b></label><input id="simSales" type="range" min="0" max="1500" step="10" value="${Math.min(1500, p.sales||0)}" style="width:100%"></div>
        <div class="sc-fg"><label><span>حقوق ماهانه</span><b>${bn(p.payroll||0)}</b></label><input id="simPay" type="range" min="0" max="400" step="5" value="${Math.min(400, p.payroll||0)}" style="width:100%"></div>
        <div class="sc-fg"><label><span>هزینه فرصت پول مشتری</span><b>${fa(p.oppRate||20)}٪</b></label><input id="simOpp" type="range" min="10" max="45" step="1" value="${p.oppRate||20}" style="width:100%"></div>
        <div class="sc-adv"><b>تحلیل اقتصادی سپرده</b>هزینه فرصت سالانه معدل مصرفی: <b>${bn(ev.totals.annualOppCost)}</b><br>نرخ تمام‌شده مؤثر تسهیلات: <b>${fa(ev.totals.effectiveAllInPct)}٪</b></div>
        <div class="sc-adv ok" style="margin-top:8px"><b>حل‌گر معکوس: معدل لازم برای مبلغ هدف</b>
          <div class="sc-row2" style="margin:5px 0"><input id="slvAmt" class="sc-in" type="number" value="${solverAmt}" placeholder="مبلغ هدف"><select id="slvKind" class="sc-sel"><option value="inst"${solverKind==='inst'?' selected':''}>اقساطی</option><option value="wc"${solverKind==='wc'?' selected':''}>گردش</option><option value="bul"${solverKind==='bul'?' selected':''}>مضاربه/یکجا</option><option value="ham"${solverKind==='ham'?' selected':''}>همدلی ۸۲۴</option></select></div>
          ${solved.map(r => `<div class="sc-solve-row"><span>k=${fa(r.k)} ماه (ضریب ${num(r.effCoef,2)}${r.capped?' برش ۴×':''})</span><button type="button" data-slvk="${r.k}" data-slva="${r.needAvg}" style="margin:0;padding:2px 7px;font-size:10px">معدل ${num(r.needAvg,1)} ↵</button></div>`).join('')}
        </div>`;
      const sl = (id, fn) => { const e = box.querySelector('#'+id); if(e) e.oninput = () => { fn(+e.value); renderAll(); }; };
      sl('simAvg', v => p.avgAmt = v); sl('simK', v => p.avgK = v); sl('simSales', v => p.sales = v); sl('simPay', v => p.payroll = v); sl('simOpp', v => p.oppRate = v);
      box.querySelector('#slvAmt').onchange = e => { solverAmt = Math.max(1, toNum(e.target.value, 20)); renderRight(lastEv); };
      box.querySelector('#slvKind').onchange = e => { solverKind = e.target.value; renderRight(lastEv); };
      box.querySelectorAll('[data-slva]').forEach(btn => {
        btn.onclick = () => { pushUndo(); p.avgK = +btn.dataset.slvk; p.avgAmt = Math.ceil(+btn.dataset.slva * 10) / 10; notify(`معدل روی ${num(p.avgAmt,1)} م.ر (k=${fa(p.avgK)}) تنظیم شد`); renderAll(); };
      });
    } else if(rightTab === 'node'){
      const nd = state.nodes.find(n => n.id === selectedUid), evN = ev.nodes.find(n => n.uid === selectedUid);
      if(!nd || !evN){ box.innerHTML = '<div class="sc-adv">روی یکی از جعبه‌های خدمت روی فلوچارت کلیک کنید.</div>'; return; }
      box.innerHTML = `<div class="sc-adv ${evN.status==='red'?'red':evN.status==='warn'?'warn':'ok'}"><b>${esc(evN.title)} — ${esc(evN.badge)}</b>مرجع: ${esc(evN.auth)}<br>مأخذ: ${esc(evN.src)}</div>
      <div class="sc-fg"><label><span>مبلغ (م.ر)</span><b>${num(nd.amt,1)}</b></label><input id="scnAmt" class="sc-in" type="number" step="1" value="${nd.amt}"></div>
      <div class="sc-fg"><label><span>مدت (ماه)</span><b>${fa(nd.term)} ماه</b></label><input id="scnTerm" class="sc-in" type="number" min="1" max="60" value="${nd.term}"></div>
      ${evN.cap!=null?`<div class="sc-kp" style="margin-bottom:5px;display:block">سقف مجاز: <b>${bn(evN.cap)}</b></div>`:''}${evN.used>0?`<div class="sc-kp" style="margin-bottom:5px;display:block">مصرف معدل: <b>${bn(evN.used)}</b></div>`:''}${evN.pay>0?`<div class="sc-kp" style="margin-bottom:5px;display:block">قسط ماهانه: <b>${bn(evN.pay)}</b></div>`:''}
      ${evN.notes.map(t=>`<div class="sc-adv">${esc(t)}</div>`).join('')}
      <div style="display:flex;gap:5px;margin-top:8px;flex-wrap:wrap">${evN.cap>0?`<button type="button" class="sc-btn grn" id="scnClamp">روی سقف (${num(evN.cap,1)})</button>`:''}<button type="button" class="sc-btn red" id="scnDel">حذف گره</button></div>`;
      box.querySelector('#scnAmt').oninput = e => { nd.amt = toNum(e.target.value, 0); renderAll(); };
      box.querySelector('#scnTerm').oninput = e => { nd.term = Math.max(1, Math.round(toNum(e.target.value, 1))); renderAll(); };
      const cl = box.querySelector('#scnClamp'); if(cl) cl.onclick = () => { pushUndo(); nd.amt = Math.floor(evN.cap * 10) / 10; renderAll(); };
      box.querySelector('#scnDel').onclick = () => { pushUndo(); state.nodes = state.nodes.filter(x => x.id !== nd.id); selectedUid = state.nodes[0]?.id || null; renderAll(); };
    } else {
      const AI = root.ScenarioAI || null;
      const appr = AI ? AI.scoreApproval(ev) : null;
      box.innerHTML = (appr ? `<div class="sc-ai-mini"><div style="display:flex;justify-content:space-between;align-items:center"><b>هوش مصنوعی · احتمال تأیید کمیته</b><b style="color:${appr.tierColor};font-size:12.5px">${fa(appr.score)}٪</b></div><small style="color:#475569">${esc(appr.tier)}${appr.eclSnap?` · ECL تقریبی: ${num(appr.eclSnap.totalECL,1)} م.ر (مرحله ${fa(appr.eclSnap.stage)})`:''}</small><div class="sc-ai-mini-btns"><button type="button" data-aiopen="copilot">چت AI</button><button type="button" data-aiopen="strategies">۳ استراتژی</button><button type="button" data-aiopen="stress">استرس</button><button type="button" data-aiopen="radar">رادار</button></div></div>` : '') +
        `<div class="sc-kp" style="margin-bottom:7px;padding:6px 9px;display:flex;justify-content:space-between"><span>سلامت سناریو:</span><b style="color:${ev.health>=80?'#0E8C6B':ev.health>=55?'#B45309':'#B91C1C'}">${fa(ev.health)} / ۱۰۰</b></div>` +
        ev.advice.map(a => `<div class="sc-adv ${a.lv}"><b>${esc(a.t)}</b>${esc(a.d)}${a.fix?`<br><button type="button" data-fix="${a.fix.id}">${esc(a.fix.label)} ←</button>`:''}</div>`).join('') +
        (ev.proSnap ? `<div class="sc-adv tip"><b>تحلیل بازل ۴ / RAROC</b>CRE20: ${fa(ev.proSnap.rwPct)}٪ | RWA: ${bn(ev.proSnap.rwa)} | RAROC: ${fa(ev.proSnap.raroc)}٪</div>` : '');
      box.querySelectorAll('[data-fix]').forEach(btn => { btn.onclick = () => { pushUndo(); state = applyFix(state, btn.dataset.fix); notify('اصلاح هوشمند اعمال شد'); renderAll(); }; });
      box.querySelectorAll('[data-aiopen]').forEach(btn => { btn.onclick = () => openAIModal(btn.dataset.aiopen); });
    }
  }

  function renderAll(){
    const ev = evaluateScenario(state); lastEv = ev;
    const AI = root.ScenarioAI || null;
    const appr = AI ? AI.scoreApproval(ev) : null;
    renderTree();
    renderCanvasOnly();
    sec.querySelector('#scFoot').innerHTML = `<div class="sc-kpi-row">
      <span class="sc-kp">سبد کل: <b>${bn(ev.totals.all)}</b></span>
      <span class="sc-kp">تسهیلات: <b>${bn(ev.totals.credit)}</b></span>
      <span class="sc-kp">تعهدات: <b>${bn(ev.totals.commit)}</b></span>
      <span class="sc-kp">زنجیره: <b>${bn(ev.totals.supply)}</b></span>
      <span class="sc-kp">قسط: <b>${bn(ev.totals.monthlyPay)}</b></span>
      <span class="sc-kp">نرخ مؤثر: <b>${fa(ev.totals.effectiveAllInPct)}٪</b></span>
      <span class="sc-kp">سلامت: <b style="color:${ev.health>=80?'#0E8C6B':ev.health>=55?'#B45309':'#B91C1C'}">${fa(ev.health)}٪</b></span>
      ${appr ? `<span class="sc-kp" style="border-color:#c7d2fe;background:#eef2ff;cursor:pointer" id="scFootAi">احتمال تأیید AI: <b style="color:${appr.tierColor}">${fa(appr.score)}٪</b></span>` : ''}
    </div><div style="display:flex;align-items:center;gap:6px;font-size:10.5px"><span>مصرف معدل (${fa(ev.totals.avgPct)}٪):</span><div class="sc-hbar"><i style="width:${ev.totals.avgPct}%"></i></div></div>`;
    const fai = sec.querySelector('#scFootAi'); if(fai) fai.onclick = () => openAIModal('radar');
    renderRight(ev);
  }

  // ---------- تعامل مستقیم با ماوس / لمس: جابجایی کارت‌ها، پن بوم و زوم چرخ ماوس ----------
  const wrap = sec.querySelector('#scWrap');
  let drag = null;
  function getSvgLocal(clientX, clientY){
    const r = wrap.getBoundingClientRect ? wrap.getBoundingClientRect() : { left:0, top:0 };
    return { x: (clientX - r.left - panX) / zoom, y: (clientY - r.top - panY) / zoom, lx: clientX - r.left, ly: clientY - r.top };
  }
  wrap.addEventListener('pointerdown', e => {
    if(e.target && e.target.closest && (e.target.closest('.sc-dock') || e.target.closest('.sc-minimap'))) return;
    const nodeEl = e.target && e.target.closest ? e.target.closest('.sc-drag') : null;
    if(nodeEl){
      const dkey = nodeEl.dataset.dkey, uid = nodeEl.dataset.uid || null;
      const cur = (state.layout && state.layout[dkey]) || { dx:0, dy:0 };
      drag = { kind:'node', dkey, uid, sx:e.clientX, sy:e.clientY, origDx:cur.dx, origDy:cur.dy, moved:false, snapshot:clone(state) };
    } else {
      drag = { kind:'pan', sx:e.clientX, sy:e.clientY, origPanX:panX, origPanY:panY, moved:false };
      wrap.classList.add('panning');
    }
    try { if(wrap.setPointerCapture && e.pointerId != null) wrap.setPointerCapture(e.pointerId); } catch(err){}
  });
  wrap.addEventListener('pointermove', e => {
    if(!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if(Math.hypot(dx, dy) > 4) drag.moved = true;
    if(drag.kind === 'pan'){
      panX = drag.origPanX + dx; panY = drag.origPanY + dy;
      renderCanvasOnly();
    } else if(drag.kind === 'node' && drag.moved){
      let ndx = drag.origDx + dx / zoom, ndy = drag.origDy + dy / zoom;
      if(snapGrid){ ndx = Math.round(ndx / 14) * 14; ndy = Math.round(ndy / 14) * 14; }
      state.layout = state.layout || {};
      state.layout[drag.dkey] = { dx: round(ndx, 1), dy: round(ndy, 1) };
      renderCanvasOnly();
    }
  });
  const endDrag = () => {
    if(!drag) return;
    wrap.classList.remove('panning');
    if(drag.kind === 'node'){
      if(!drag.moved && drag.uid){ selectedUid = drag.uid; rightTab = 'node'; renderAll(); }
      else if(drag.moved && drag.snapshot){ undoStack.push(drag.snapshot); if(undoStack.length > 30) undoStack.shift(); redoStack.length = 0; }
    }
    drag = null;
  };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);
  wrap.addEventListener('wheel', e => {
    e.preventDefault();
    const pt = getSvgLocal(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nz = clamp(zoom * factor, 0.35, 2.4);
    panX = pt.lx - pt.x * nz;
    panY = pt.ly - pt.y * nz;
    zoom = nz;
    renderCanvasOnly();
  }, { passive: false });

  // کلیک روی نقشه کوچک برای پرش فوری به ناحیه
  sec.querySelector('#scMiniMap').addEventListener('pointerdown', e => {
    if(!lastEv) return;
    const r = e.currentTarget.getBoundingClientRect();
    const L = computeLayout(lastEv, state.layoutMode || 'flow', state.layout || {});
    const { vw, vh } = getViewBoxSize();
    const mx = ((e.clientX - r.left) / r.width) * L.W;
    const my = ((e.clientY - r.top) / r.height) * L.H;
    animateTo({ panX: vw / 2 - mx * zoom, panY: vh / 2 - my * zoom }, 200);
  });

  // ---------- بایگانی چندپرونده‌ای + JSON ----------
  function getLibrary(){
    try { return JSON.parse(localStorage.getItem('shahr_scenarios_v2') || '[]'); } catch(e){ return []; }
  }
  function saveLibrary(arr){
    try { localStorage.setItem('shahr_scenarios_v2', JSON.stringify(arr)); } catch(e){}
  }
  // ---------- استودیوی هوش مصنوعی و ابزارهای هوشمند آفلاین (v3.0) ----------
  let aiChatLog = [
    { role:'ai', text:'سلام! من دستیار هوشمند آفلاین سناریوساز بانک شهر هستم.\nمی‌توانید به زبان ساده فارسی بنویسید (مثلاً مشخصات مشتری، پیام واتساپ، درخواست اوراق گام/معدل، مقایسه استراتژی‌ها یا سؤال درباره بخشنامه‌ها) تا فوراً سناریو را بسازم یا تحلیل مستند بدهم.', actions:[], citations:[] }
  ];
  let aiOptGoal = 'max_health';
  function applyAiState(nextState, msg){
    if(!baselineState) baselineState = clone(state);
    pushUndo();
    state = { layoutMode: state.layoutMode || 'flow', edgeStyle: state.edgeStyle || 'bezier', layout: {}, ...clone(nextState) };
    selectedUid = state.nodes[0]?.id || null;
    syncSelectors(); renderAll(); fitView(true);
    notify(msg || 'سناریوی هوشمند روی بوم اعمال شد');
  }
  function openAIModal(initTab){
    const AI = root.ScenarioAI;
    if(!AI){ notify('ماژول هوش مصنوعی (scenario_ai.js) بارگذاری نشده است'); return; }
    let tab = initTab || 'copilot';
    let sensitivityPct = 10;
    const tabs = [
      ['copilot',    'چت و فرمان AI'],
      ['strategies', '۳ استراتژی AI'],
      ['optimizer',  'بهینه‌ساز هدف‌مند'],
      ['stress',     'تست استرس ۵ شوک'],
      ['sensitivity','اثر حاشیه‌ای خدمات'],
      ['radar',      'رادار ریسک و تأیید'],
      ['qa',         'پرسش‌های کمیته']
    ];
    const renderAI = () => {
      const ev = lastEv || evaluateScenario(state);
      const navHtml = `<div class="sc-ai-tabs">${tabs.map(([id, lbl]) => `<button type="button" class="sc-ai-tab${tab===id?' on':''}" data-ait="${id}">${lbl}</button>`).join('')}</div>`;
      let bodyHtml = '';
      if(tab === 'copilot'){
        const chips = [
          'شرکت تولیدی با معدل ۳۰ میلیارد، فروش ۲۵۰ میلیارد، حقوق ۶۰ میلیارد، چک برگشتی ندارد — بهترین سبد را بساز',
          '۵۰ میلیارد سرمایه در گردش می‌خواهم چقدر معدل لازم است؟',
          'چیدمان را شعاعی کن و اوراق گام و برات را اضافه کن',
          'بهینه‌سازی برای کمترین هزینه فرصت مشتری',
          'تبصره ۱ ماده ۱۸۶ و بند ۲۴ بخشنامه ۵۹۲۵۱ چه اثری دارد؟'
        ];
        bodyHtml = `<div class="sc-chips-ai">${chips.map(c => `<button type="button" class="sc-chip-ai" data-prompt="${esc(c)}">${esc(c.slice(0,42))}${c.length>42?'…':''}</button>`).join('')}</div>
        <div class="sc-chat-log" id="scAiLog">${aiChatLog.map((m, mi) => `<div class="sc-msg ${m.role}">${esc(m.text)}${(m.citations&&m.citations.length)?`<div style="margin-top:5px;font-size:10px;color:#475569"><b>منابع پایگاه دانش:</b> ${m.citations.map(esc).join(' | ')}</div>`:''}${(m.actions&&m.actions.length)?`<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">${m.actions.map((a, ai) => `<button type="button" class="sc-btn ${a.kind==='apply_state'?'grn':'purp'}" data-mi="${mi}" data-ai="${ai}">${esc(a.label)}</button>`).join('')}</div>`:''}</div>`).join('')}</div>
        <div style="display:flex;gap:6px;align-items:stretch">
          <textarea id="scAiInp" class="sc-in" rows="2" placeholder="دستور یا متن خام مشتری (واتساپ/ایمیل/گزارش) را اینجا بنویسید یا بچسبانید..."></textarea>
          <button type="button" class="sc-btn ai" id="scAiSend" style="min-width:96px">ارسال</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:10.3px;color:#64748b;flex-wrap:wrap;gap:6px">
          <span>موتور پردازش: <b>NLU فارسی + BankingKB + ProBankingCalc (۱۰۰٪ آفلاین)</b></span>
          <button type="button" class="sc-btn ghost" id="scAiClr" style="color:#475569;border-color:#cbd5e1;font-size:10px">پاک‌کردن گفتگو</button>
        </div>`;
      } else if(tab === 'strategies'){
        const strats = AI.synthesizeStrategies(state.profile, state);
        bodyHtml = `<p style="margin:0 0 9px;font-size:11.3px;color:#475569">هوش مصنوعی بر اساس مشخصات واقعی «<b>${esc(state.name)}</b>» سه سبد بهینه متمایز محاسبه کرده است:</p>
        <div class="sc-ai-grid3">${strats.map((st, idx) => `<div class="sc-ai-card" style="border-top:4px solid ${st.color}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:5px"><b style="color:${st.color};font-size:12.5px">${esc(st.title)}</b><span style="font-size:9.5px;background:#f1f5f9;padding:2px 6px;border-radius:999px;font-weight:700">${esc(st.tag)}</span></div>
          <p style="font-size:10.5px;color:#475569;margin:5px 0 8px">${esc(st.desc)}</p>
          <div class="sc-solve-row"><span>ارزش کل سبد</span><b>${bn(st.ev.totals.all)}</b></div>
          <div class="sc-solve-row"><span>تسهیلات / زنجیره</span><b>${bn(st.ev.totals.credit)} / ${bn(st.ev.totals.supply)}</b></div>
          <div class="sc-solve-row"><span>مصرف معدل</span><b>${fa(st.ev.totals.avgPct)}٪</b></div>
          <div class="sc-solve-row"><span>هزینه فرصت سالانه</span><b>${bn(st.ev.totals.annualOppCost)}</b></div>
          <div class="sc-solve-row"><span>سلامت / تأیید کمیته</span><b style="color:${st.appr.tierColor}">${fa(st.ev.health)}٪ / ${fa(st.appr.score)}٪</b></div>
          <div class="sc-solve-row"><span>بازده RAROC</span><b>${st.ev.proSnap ? fa(st.ev.proSnap.raroc) + '٪' : '—'}</b></div>
          <button type="button" class="sc-btn grn" style="width:100%;margin-top:8px" data-stidx="${idx}">اعمال روی بوم و مقایسه A/B ←</button>
        </div>`).join('')}</div>`;
      } else if(tab === 'optimizer'){
        const goals = [
          ['max_health', 'بیشترین سلامت و تأیید'],
          ['max_cash',   'بیشترین نقدینگی مجاز'],
          ['min_opp',    'کمترین هزینه فرصت'],
          ['max_raroc',  'بیشترین بازده RAROC']
        ];
        const res = AI.optimizeForGoal(state, aiOptGoal);
        bodyHtml = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${goals.map(([id, lbl]) => `<button type="button" class="sc-btn ${aiOptGoal===id?'ai':'ghost'}" style="${aiOptGoal===id?'':'color:#1B2232;border:1px solid #cbd5e1'}" data-goal="${id}">${lbl}</button>`).join('')}</div>
        <div class="sc-ai-card" style="border-right:4px solid #4f46e5">
          <b style="font-size:13px;color:#312e81">بهترین نسخه یافت‌شده برای «${esc(res.goalLabel)}» (${esc(res.best.label)})</b>
          <div class="sc-ai-grid2" style="margin-top:8px">
            <div>
              <div class="sc-solve-row"><span>نوع سپرده پیشنهادی</span><b>${res.best.state.profile.avgDep==='st5'?'کوتاه‌مدت ۵٪':'جاری ۰٪'}</b></div>
              <div class="sc-solve-row"><span>دوره معدل k</span><b>${fa(res.best.state.profile.avgK)} ماه</b></div>
              <div class="sc-solve-row"><span>تعداد خدمات فعال</span><b>${fa(res.best.state.nodes.length)} خدمت</b></div>
              <div class="sc-solve-row"><span>احتمال تأیید کمیته</span><b style="color:${res.best.appr.tierColor}">${fa(res.best.appr.score)}٪ (${esc(res.best.appr.tier)})</b></div>
            </div>
            <div>
              <div class="sc-solve-row"><span>تغییر ارزش سبد</span><b style="color:${res.deltaAll>=0?'#0E8C6B':'#DC2626'}">${res.deltaAll>0?'+':''}${bn(res.deltaAll)}</b></div>
              <div class="sc-solve-row"><span>تغییر امتیاز سلامت</span><b style="color:${res.deltaHealth>=0?'#0E8C6B':'#DC2626'}">${res.deltaHealth>0?'+':''}${fa(res.deltaHealth)} واحد</b></div>
              <div class="sc-solve-row"><span>تغییر هزینه فرصت</span><b style="color:${res.deltaOpp<=0?'#0E8C6B':'#DC2626'}">${res.deltaOpp>0?'+':''}${bn(res.deltaOpp)}/سال</b></div>
              <div class="sc-solve-row"><span>RAROC جدید</span><b>${res.best.ev.proSnap ? fa(res.best.ev.proSnap.raroc) + '٪' : '—'}</b></div>
            </div>
          </div>
          <button type="button" class="sc-btn grn" id="scAiApplyOpt" style="margin-top:10px;width:100%">اعمال فوری نسخه بهینه روی بوم (با ذخیره مبنا A)</button>
        </div>`;
      } else if(tab === 'stress'){
        const stRes = AI.runStressTest(state);
        bodyHtml = `<div class="sc-gauge"><div class="sc-gauge-num" style="color:${stRes.resilienceScore>=75?'#0E8C6B':stRes.resilienceScore>=50?'#D97706':'#DC2626'}">${fa(stRes.resilienceScore)}</div><div><b style="font-size:13px">امتیاز تاب‌آوری در برابر شوک‌های اقتصادی (از ۱۰۰)</b><br><small style="color:#475569">بررسی هم‌زمان افت فروش، خروج سپرده، افت رتبه اعتباری، جهش نرخ فرصت و شوک چک برگشتی</small></div></div>
        <div class="sc-ai-card">${AI.buildStressBarSVG(stRes)}</div>
        <table class="sc-tbl"><thead><tr><th>شوک شبیه‌سازی‌شده</th><th>سلامت</th><th>تغییر</th><th>تأیید کمیته</th><th>نرخ مؤثر</th><th>وضعیت</th></tr></thead><tbody>
        ${stRes.results.map(r => `<tr><td><b>${esc(r.label)}</b></td><td>${fa(r.health)}</td><td style="color:${r.healthDelta>=0?'#0E8C6B':'#DC2626'};direction:ltr;text-align:center">${r.healthDelta>0?'+':''}${fa(r.healthDelta)}</td><td>${fa(r.apprScore)}٪</td><td>${fa(r.allInPct)}٪</td><td style="color:${r.survived?'#0E8C6B':'#DC2626'};font-weight:800">${r.survived?'پایدار':'آسیب‌پذیر'}</td></tr>`).join('')}
        </tbody></table>`;
      } else if(tab === 'sensitivity'){
        const sens=analyzeSensitivity(state,sensitivityPct),maxAbs=Math.max(1,...sens.rows.map(r=>Math.abs(r.deltaPortfolio)));
        bodyHtml=`<div class="sc-ai-card"><b>تحلیل اثر حاشیه‌ای خدمات روی بوم</b><p style="margin:4px 0;color:#475569">هر بار مبلغ یک خدمت ${fa(sens.changePct)}٪ افزایش داده می‌شود و موتور سناریو دوباره محاسبه می‌شود. وضعیت جاری تغییر نمی‌کند.</p><div style="display:flex;gap:5px;flex-wrap:wrap">${[5,10,15,25].map(v=>`<button type="button" data-senspct="${v}" class="sc-btn ${v===sensitivityPct?'ai':'ghost'}" style="${v===sensitivityPct?'':'color:#1B2232;border:1px solid #cbd5e1'}">افزایش ${fa(v)}٪</button>`).join('')}</div></div>
        <div class="sc-ai-card"><div class="sc-solve-row"><span>ارزش کل فعلی</span><b>${bn(sens.baseline.portfolio)}</b></div><div class="sc-solve-row"><span>سلامت پایه</span><b>${fa(sens.baseline.health)} از ۱۰۰</b></div><div class="sc-solve-row"><span>هزینه فرصت سالانه</span><b>${bn(sens.baseline.annualOppCost)}</b></div></div>
        ${sens.rows.length?sens.rows.map(r=>`<div class="sc-ai-card"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(r.title)}</b><span style="font-size:10px">${r.statusBefore==='red'?'مسدود':r.statusBefore==='warn'?'هشدار':'عادی'}${r.statusAfter&&r.statusAfter!==r.statusBefore?' ← '+(r.statusAfter==='red'?'مسدود':r.statusAfter==='warn'?'هشدار':'عادی'):''}</span></div><div style="height:9px;background:#e2e8f0;border-radius:8px;margin:7px 0;overflow:hidden"><div title="اثر نسبی بر ارزش سبد" style="height:100%;width:${Math.max(2,Math.abs(r.deltaPortfolio)/maxAbs*100)}%;background:${r.deltaPortfolio>=0?'#0E8C6B':'#DC2626'};border-radius:8px"></div></div><div class="sc-solve-row"><span>تغییر ارزش سبد</span><b>${r.deltaPortfolio>0?'+':''}${bn(r.deltaPortfolio)}</b></div><div class="sc-solve-row"><span>تغییر سلامت / هزینه فرصت سالانه</span><b>${r.deltaHealth>0?'+':''}${fa(r.deltaHealth)} / ${r.deltaAnnualOppCost>0?'+':''}${bn(r.deltaAnnualOppCost)}</b></div>${r.warning?`<div class="sc-adv warn">${esc(r.warning)}</div>`:''}</div>`).join(''):'<div class="sc-ai-card">برای سنجش اثر، مبلغ دست‌کم یک خدمت را وارد کنید.</div>'}
        <div class="sc-adv warn">${esc(sens.warning)} مقیاس میله‌ها در همین سناریو نسبی است؛ واحد ارزش، میلیارد ریال است.</div>`;
      } else if(tab === 'radar'){
        const appr = AI.scoreApproval(ev);
        const an = AI.detectAnomalies(ev);
        bodyHtml = `<div class="sc-gauge"><div class="sc-gauge-num" style="color:${appr.tierColor}">${fa(appr.score)}٪</div><div><b style="font-size:13px">احتمال تأیید کمیته اعتباری — ${esc(appr.tier)}</b><br><small style="color:#475569">کیفیت کلی رادار ۶‌محوره: <b>${fa(an.avgQuality)} / ۱۰۰</b>${appr.eclSnap?` · ذخیره زیان مورد انتظار IFRS 9 ECL: <b>${num(appr.eclSnap.totalECL,2)} م.ر</b> (مرحله ${fa(appr.eclSnap.stage)}، پوشش ${fa(appr.eclSnap.coveragePct)}٪)`:''}</small></div></div>
        <div class="sc-ai-grid2">
          <div class="sc-ai-card"><b style="display:block;text-align:center;margin-bottom:4px">رادار کیفیت ۶‌محوره سبد</b>${AI.buildRadarSVG(an.radar, 250)}</div>
          <div class="sc-ai-card"><b>عوامل مؤثر در رأی کمیته (Waterfall):</b>${appr.factors.map(f => `<div class="sc-solve-row"><span>${esc(f.label)}</span><b style="color:${f.delta>0?'#0E8C6B':f.delta<0?'#DC2626':'#64748b'};direction:ltr">${f.delta>0?'+':''}${fa(f.delta)}</b></div>`).join('')}${appr.lifts.length?`<div style="margin-top:8px;font-size:10.5px;color:#312e81"><b>سریع‌ترین راه‌های افزایش امتیاز:</b><br>• ${appr.lifts.map(esc).join('<br>• ')}</div>`:''}</div>
        </div>
        <div style="margin-top:6px"><b>یافته‌ها و فرصت‌های کشف‌شده توسط رادار هوش مصنوعی (${fa(an.items.length)} مورد):</b>
        ${an.items.map(it => `<div class="sc-adv ${it.sev==='high'?'red':it.sev==='med'?'warn':it.sev==='tip'?'tip':'ok'}"><b>${esc(it.title)}</b>${esc(it.detail)}${it.fixId?`<br><button type="button" data-aifix="${it.fixId}">${esc(it.fixLabel)} ←</button>`:''}</div>`).join('') || '<div class="sc-adv ok">هیچ ناهنجاری اعتباری شناسایی نشد.</div>'}</div>`;
      } else {
        const qas = AI.buildCommitteeQA(ev);
        bodyHtml = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><small style="color:#475569">۶ پرسش احتمالی کمیته اعتبارات و دفاعیه مستند مخصوص این پرونده:</small><button type="button" class="sc-btn navy" id="scAiCopyQA">کپی تمام دفاعیه‌ها</button></div>
        ${qas.map((x, i) => `<div class="sc-ai-card"><b style="color:#A50F1E">${fa(i+1)}. ${esc(x.q)}</b><p style="margin:5px 0 0;font-size:11.3px;color:#1e293b;line-height:1.8">${esc(x.a)}</p></div>`).join('')}`;
      }
      openModal('استودیوی هوش مصنوعی و ابزارهای هوشمند مشاوره اعتباری (آفلاین)', navHtml + bodyHtml);
      const bd = modalBg.querySelector('#scModalBody');
      bd.querySelectorAll('[data-ait]').forEach(b => { b.onclick = () => { tab = b.dataset.ait; renderAI(); }; });
      bd.querySelectorAll('[data-senspct]').forEach(b => { b.onclick = () => { sensitivityPct=+b.dataset.senspct||10; renderAI(); }; });
      if(tab === 'copilot'){
        const send = txt => {
          const t = String(txt || '').trim(); if(!t) return;
          aiChatLog.push({ role:'user', text: t });
          const r = AI.copilotRespond(t, state, lastEv || evaluateScenario(state));
          aiChatLog.push({ role:'ai', text: r.reply, actions: r.actions, citations: r.citations });
          renderAI();
        };
        const inp = bd.querySelector('#scAiInp');
        bd.querySelector('#scAiSend').onclick = () => send(inp.value);
        bd.querySelector('#scAiClr').onclick = () => { aiChatLog = aiChatLog.slice(0, 1); renderAI(); };
        bd.querySelectorAll('[data-prompt]').forEach(ch => { ch.onclick = () => send(ch.dataset.prompt); });
        bd.querySelectorAll('[data-mi]').forEach(btn => {
          btn.onclick = () => {
            const act = aiChatLog[+btn.dataset.mi]?.actions?.[+btn.dataset.ai]; if(!act) return;
            if(act.kind === 'apply_state'){ applyAiState(act.state); closeModal(); }
            else if(act.kind === 'switch_tab'){ tab = act.tab; renderAI(); }
          };
        });
      } else if(tab === 'strategies'){
        const strats = AI.synthesizeStrategies(state.profile, state);
        bd.querySelectorAll('[data-stidx]').forEach(btn => {
          btn.onclick = () => { const st = strats[+btn.dataset.stidx]; if(st){ applyAiState(st.state, `${st.title} روی بوم اعمال شد`); closeModal(); } };
        });
      } else if(tab === 'optimizer'){
        const res = AI.optimizeForGoal(state, aiOptGoal);
        bd.querySelectorAll('[data-goal]').forEach(b => { b.onclick = () => { aiOptGoal = b.dataset.goal; renderAI(); }; });
        const ap = bd.querySelector('#scAiApplyOpt'); if(ap) ap.onclick = () => { applyAiState(res.best.state, 'نسخه بهینه AI روی بوم اعمال شد'); closeModal(); };
      } else if(tab === 'radar'){
        bd.querySelectorAll('[data-aifix]').forEach(btn => {
          btn.onclick = () => {
            const fid = btn.dataset.aifix;
            if(fid === 'strategies'){ tab = 'strategies'; renderAI(); return; }
            if(!baselineState) baselineState = clone(state);
            pushUndo(); state = applyFix(state, fid); renderAll(); notify('اصلاح هوشمند اعمال شد'); renderAI();
          };
        });
      } else if(tab === 'qa'){
        const cp = bd.querySelector('#scAiCopyQA');
        if(cp) cp.onclick = () => {
          const txt = AI.buildCommitteeQA(lastEv || evaluateScenario(state)).map((x, i) => `${fa(i+1)}. ${x.q}\nپاسخ: ${x.a}`).join('\n\n');
          if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => notify('دفاعیه‌های کمیته کپی شد'));
          else notify('مرورگر اجازه کپی خودکار نداد');
        };
      }
    };
    renderAI();
  }

  function openSaveModal(){
    const lib = getLibrary();
    openModal('مدیریت بایگانی سناریوها و خروجی JSON', `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        <button type="button" class="sc-btn grn" id="scLibSave">ذخیره سناریوی فعلی («${esc(state.name)}»)</button>
        <button type="button" class="sc-btn navy" id="scJsonExp">دانلود فایل پروژه JSON</button>
        <label class="sc-btn gold" style="display:inline-flex;align-items:center;cursor:pointer">واردکردن فایل JSON<input type="file" id="scJsonImp" accept=".json,application/json" style="display:none"></label>
      </div>
      <div style="font-weight:800;margin-bottom:6px">پرونده‌های ذخیره‌شده در این مرورگر (${fa(lib.length)} مورد):</div>
      ${lib.length ? lib.map((item, idx) => `<div class="sc-slot"><div><b>${esc(item.name)}</b><br><small style="color:#64748b">${fa(item.nodes.length)} خدمت · چیدمان: ${esc(item.layoutMode||'flow')} · ${esc(item.savedAt||'')}</small></div><div style="display:flex;gap:4px"><button type="button" class="sc-btn grn" data-ldidx="${idx}">بازکردن</button><button type="button" class="sc-btn red" data-delidx="${idx}">حذف</button></div></div>`).join('') : '<div class="sc-adv">هنوز سناریویی ذخیره نشده است.</div>'}
    `);
    const bd = modalBg.querySelector('#scModalBody');
    bd.querySelector('#scLibSave').onclick = () => {
      const list = getLibrary();
      const entry = { ...clone(state), savedAt: new Date().toLocaleString('fa-IR') };
      list.unshift(entry); if(list.length > 25) list.pop();
      saveLibrary(list);
      try { localStorage.setItem('shahr_scenario_saved', JSON.stringify(state)); } catch(e){}
      notify('سناریو در بایگانی ذخیره شد'); openSaveModal();
    };
    bd.querySelector('#scJsonExp').onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type:'application/json;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'shahr_scenario.json';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
      notify('فایل پروژه JSON دانلود شد');
    };
    bd.querySelector('#scJsonImp').onchange = e => {
      const f = e.target.files && e.target.files[0]; if(!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const parsed = JSON.parse(String(rd.result || ''));
          if(!parsed || !parsed.profile || !Array.isArray(parsed.nodes)) throw new Error('ساختار فایل نامعتبر است');
          pushUndo();
          state = { layoutMode:'flow', edgeStyle:'bezier', layout:{}, ...parsed };
          selectedUid = state.nodes[0]?.id || null;
          syncSelectors(); renderAll(); fitView(true); closeModal(); notify('پروژه JSON با موفقیت بارگذاری شد');
        } catch(err){ notify('خطا در خواندن فایل JSON: ' + err.message); }
      };
      rd.readAsText(f);
    };
    bd.querySelectorAll('[data-ldidx]').forEach(btn => {
      btn.onclick = () => {
        const it = getLibrary()[+btn.dataset.ldidx]; if(!it) return;
        pushUndo(); state = { layoutMode:'flow', edgeStyle:'bezier', layout:{}, ...clone(it) };
        selectedUid = state.nodes[0]?.id || null;
        syncSelectors(); renderAll(); fitView(true); closeModal(); notify('سناریو بازیابی شد');
      };
    });
    bd.querySelectorAll('[data-delidx]').forEach(btn => {
      btn.onclick = () => {
        const list = getLibrary(); list.splice(+btn.dataset.delidx, 1); saveLibrary(list); openSaveModal();
      };
    });
  }

  function openCompareModal(){
    if(!lastEv) return;
    if(!baselineState){
      baselineState = clone(state);
      notify('نسخه فعلی به‌عنوان مبنا (A) ثبت شد! تغییرات را اعمال کرده و دوباره مقایسه را بزنید.');
      return;
    }
    const evA = evaluateScenario(baselineState);
    const cmp = compareScenarios(evA, lastEv);
    openModal('مقایسه دو سناریو (نسخه مبنا A در برابر وضعیت فعلی B)', `
      <div class="sc-adv ${cmp.score>0?'ok':cmp.score<0?'warn':'tip'}"><b>نتیجه ارزیابی:</b> ${esc(cmp.verdict)}</div>
      <table class="sc-tbl"><thead><tr><th>شاخص</th><th>نسخه مبنا (A)</th><th>نسخه فعلی (B)</th><th>تغییر (Δ)</th></tr></thead><tbody>
      ${cmp.rows.map(r => {
        const good = (r.better === 'hi' && r.delta > 0) || (r.better === 'lo' && r.delta < 0);
        const bad = (r.better === 'hi' && r.delta < 0) || (r.better === 'lo' && r.delta > 0);
        const col = good ? '#0E8C6B' : bad ? '#DC2626' : '#475569';
        return `<tr><td><b>${esc(r.label)}</b></td><td>${num(r.a,1)}</td><td>${num(r.b,1)}</td><td style="color:${col};font-weight:800;direction:ltr;text-align:center">${r.delta>0?'+':''}${num(r.delta,1)}</td></tr>`;
      }).join('')}</tbody></table>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button type="button" class="sc-btn gold" id="scCmpUpdateA">جایگزینی مبنا (A) با نسخه فعلی</button>
        <button type="button" class="sc-btn red" id="scCmpRevertA">بازگشت کامل به مبنا (A)</button>
      </div>`);
    const bd = modalBg.querySelector('#scModalBody');
    bd.querySelector('#scCmpUpdateA').onclick = () => { baselineState = clone(state); notify('مبنا (A) به‌روز شد'); closeModal(); };
    bd.querySelector('#scCmpRevertA').onclick = () => { pushUndo(); state = clone(baselineState); syncSelectors(); renderAll(); closeModal(); notify('به نسخه مبنا (A) بازگردانده شد'); };
  }

  function openPitchModal(){
    if(!lastEv) return;
    const pitch = buildCustomerPitch(lastEv);
    const copy = (txt, msg) => {
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => notify(msg || 'کپی شد'));
      else notify('مرورگر اجازه کپی خودکار نداد');
    };
    openModal('بسته آماده ارائه به مشتری، گزارش کمیته و چک‌لیست مدارک', `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button type="button" class="sc-btn grn" id="scCopyWA">کپی پیام واتساپ / پیامک</button>
        <button type="button" class="sc-btn navy" id="scCopyMemo">کپی گزارش رسمی کمیته</button>
        <button type="button" class="sc-btn gold" id="scCopyCL">کپی چک‌لیست مدارک</button>
        <button type="button" class="sc-btn png" id="scDlTxt">دانلود فایل متنی (.txt)</button>
      </div>
      <b>۱. پیام خلاصه برای مشتری (واتساپ / پیامک):</b><pre class="sc-pre">${esc(pitch.whatsapp)}</pre>
      <b>۲. گزارش کارشناسی کمیته اعتبارات:</b><pre class="sc-pre">${esc(pitch.memo)}</pre>
      <b>۳. چک‌لیست مدارک مورد نیاز پرونده:</b><pre class="sc-pre">${esc(pitch.checklistText)}</pre>
    `);
    const bd = modalBg.querySelector('#scModalBody');
    bd.querySelector('#scCopyWA').onclick = () => copy(pitch.whatsapp, 'پیام مشتری کپی شد');
    bd.querySelector('#scCopyMemo').onclick = () => copy(pitch.memo, 'گزارش کمیته کپی شد');
    bd.querySelector('#scCopyCL').onclick = () => copy(pitch.checklistText, 'چک‌لیست مدارک کپی شد');
    bd.querySelector('#scDlTxt').onclick = () => {
      const full = pitch.whatsapp + '\n\n' + '─'.repeat(40) + '\n\n' + pitch.memo + '\n\n' + '─'.repeat(40) + '\n\n' + pitch.checklistText;
      const b = new Blob([full], { type:'text/plain;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'shahr_advisory_pack.txt';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250);
    };
  }

  // ---------- خروجی تصویر PNG (۲× با فونت درون‌خطی)، SVG مستقل و چاپ / PDF ----------
  function collectInlineFontCSS(){
    try {
      const chunks = [];
      document.querySelectorAll('style').forEach(el => {
        const t = el.textContent || '';
        const m = t.match(/@font-face\{[^}]*Vazirmatn[^}]*data:font\/woff2[^}]*\}/g);
        if(m) chunks.push(...m);
      });
      return chunks.join('\n');
    } catch(e){ return ''; }
  }
  function getExportOpts(){
    return { layoutMode: state.layoutMode || 'flow', edgeStyle: state.edgeStyle || 'bezier', manualOffsets: state.layout || {} };
  }
  function buildPrintHTML(ev){
    const p = ev.profile || {};
    const secMap = { production:'تولیدی', trade:'بازرگانی', contracting:'پیمانکاری', service:'خدماتی', muni:'شهرداری', other:'سایر' };
    const stLbl = s => s === 'red' ? 'مسدود' : s === 'warn' ? 'هشدار' : 'مجاز';
    const dt = new Date();
    const dtStr = fa(`${dt.getFullYear()}/${String(dt.getMonth()+1).padStart(2,'0')}/${String(dt.getDate()).padStart(2,'0')}`);
    const rows = ev.nodes.map((n, i) => `<tr><td>${fa(i+1)}</td><td><b>${esc(n.title)}</b></td><td>${n.amt>0?bn(n.amt):'—'}</td><td>${n.term>1?fa(n.term)+' ماه':'—'}</td><td>${n.cap!=null?bn(n.cap):'—'}</td><td>${n.used>0?bn(n.used):'—'}</td><td>${n.pay>0?bn(n.pay):'—'}</td><td>${esc(n.auth)}</td><td>${stLbl(n.status)} (${esc(n.badge)})</td></tr>`).join('');
    const cl = buildDocumentChecklist(ev);
    return `<div class="sc-pr-page1">${buildFlowSVG(ev, null, true, '', getExportOpts())}</div>
      <div class="sc-pr-page2">
        <div class="sc-pr-hd"><div><h3>گزارش خلاصه سناریوی خدمات بانکی — ${esc(ev.custName||'مشتری جدید')}</h3><small>${p.ptype==='legal'?(p.sector==='muni'?'شهرداری':'حقوقی'):'حقیقی'} · بخش ${esc(secMap[p.sector]||'—')} · رتبه ${esc(p.rating||'B')} · وثیقه نوع ${fa(p.coll||2)} · معدل ${bn(ev.totals.avgTotal)} (k=${fa(p.avgK||3)}) · فروش ${bn(p.sales||0)}</small></div><small>بانک شهر • ${dtStr}</small></div>
        <div class="sc-pr-kpis">
          <div class="sc-pr-kpi"><small>جمع ارزش سبد</small><b>${bn(ev.totals.all)}</b></div>
          <div class="sc-pr-kpi"><small>تسهیلات</small><b>${bn(ev.totals.credit)}</b></div>
          <div class="sc-pr-kpi"><small>تعهدات</small><b>${bn(ev.totals.commit)}</b></div>
          <div class="sc-pr-kpi"><small>زنجیره تأمین</small><b>${bn(ev.totals.supply)}</b></div>
          <div class="sc-pr-kpi"><small>قسط ماهانه</small><b>${bn(ev.totals.monthlyPay)}</b></div>
          <div class="sc-pr-kpi"><small>امتیاز سلامت</small><b>${fa(ev.health)} / ۱۰۰</b></div>
        </div>
        <table class="sc-pr-tbl"><thead><tr><th>ردیف</th><th>خدمت / محصول</th><th>مبلغ</th><th>مدت</th><th>سقف مجاز</th><th>مصرف معدل</th><th>قسط ماهانه</th><th>مرجع تصویب</th><th>وضعیت</th></tr></thead><tbody>${rows || '<tr><td colspan="9" style="text-align:center">خدمتی انتخاب نشده است</td></tr>'}</tbody></table>
        ${ev.proSnap ? `<p style="font-size:10px;margin:4px 0 8px"><b>برآورد بازل ۴ / RAROC:</b> ضریب ریسک CRE20: ${fa(ev.proSnap.rwPct)}٪ | RWA: ${bn(ev.proSnap.rwa)} | RAROC: ${fa(ev.proSnap.raroc)}٪ | EVA: ${num(ev.proSnap.eva,2)} م.ر | هزینه فرصت معدل: ${bn(ev.totals.annualOppCost)} | نرخ تمام‌شده مؤثر: ${fa(ev.totals.effectiveAllInPct)}٪</p>` : ''}
        <div class="sc-pr-adv">${ev.advice.map(a => `<div class="sc-pr-ac ${esc(a.lv)}"><b>${esc(a.t)}</b><br>${esc(a.d)}</div>`).join('')}</div>
        <div style="border:1px solid #cbd5e1;border-radius:7px;padding:6px 9px;font-size:9.3px;line-height:1.65;background:#f8fafc"><b>چک‌لیست مدارک پرونده:</b> ${cl.map(g => `<b>[${esc(g.cat)}]</b> ${g.items.map(esc).join('؛ ')}`).join(' &nbsp;|&nbsp; ')}</div>
      </div>`;
  }
  function exportPNG(){
    if(!lastEv) return;
    const svgStr = buildFlowSVG(lastEv, null, true, collectInlineFontCSS(), getExportOpts());
    const vb = svgStr.match(/viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/);
    const w = vb ? +vb[3] : SVG_W, h = vb ? +vb[4] : 760, scale = 2;
    const blob = new Blob([svgStr], { type:'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
        const ctx = cv.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        const dl = outBlob => {
          const a = document.createElement('a'); a.href = URL.createObjectURL(outBlob); a.download = 'shahr_scenario_flowchart.png';
          document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
          notify('تصویر باکیفیت PNG ذخیره شد');
        };
        if(cv.toBlob) cv.toBlob(b => { if(b) dl(b); else notify('خطا در تولید PNG'); }, 'image/png');
        else { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'shahr_scenario_flowchart.png'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 300); notify('تصویر باکیفیت PNG ذخیره شد'); }
      } catch(e){ notify('مرورگر اجازه تبدیل PNG نداد؛ از SVG یا PDF استفاده کنید.'); }
      finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); notify('خطا در رندر تصویر SVG — از دانلود SVG یا PDF استفاده کنید.'); };
    img.src = url;
  }
  function printPDF(){
    if(!lastEv) return;
    let pa = document.getElementById('scPrintArea');
    if(!pa){ pa = document.createElement('div'); pa.id = 'scPrintArea'; document.body.appendChild(pa); }
    pa.innerHTML = buildPrintHTML(lastEv);
    let orient = document.getElementById('scPageOrient');
    if(!orient){ orient = document.createElement('style'); orient.id = 'scPageOrient'; orient.textContent = '@page{size:A4 landscape;margin:8mm}'; document.head.appendChild(orient); }
    document.body.classList.add('sc-printing');
    const cleanup = () => {
      document.body.classList.remove('sc-printing');
      const o = document.getElementById('scPageOrient'); if(o) o.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    notify('در پنجره چاپ، گزینه Save as PDF را انتخاب کنید.');
    setTimeout(() => { try { if(typeof window.print === 'function') window.print(); } catch(e){} setTimeout(cleanup, 15000); }, 80);
  }

  // ---------- تمام‌صفحه و میان‌برهای صفحه‌کلید ----------
  function toggleFull(force){
    const on = force !== undefined ? force : !sec.classList.contains('sc-full');
    sec.classList.toggle('sc-full', on);
    sec.querySelector('#scFullBtn').textContent = on ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه';
    if(on && sec.requestFullscreen){ try { sec.requestFullscreen().catch(()=>{}); } catch(e){} }
    else if(!on && document.fullscreenElement && document.exitFullscreen){ try { document.exitFullscreen().catch(()=>{}); } catch(e){} }
    setTimeout(() => fitView(true), 80);
  }
  document.addEventListener('fullscreenchange', () => {
    if(!document.fullscreenElement && sec.classList.contains('sc-full')){
      sec.classList.remove('sc-full');
      const fb = sec.querySelector('#scFullBtn'); if(fb) fb.textContent = 'تمام‌صفحه';
      setTimeout(() => fitView(true), 80);
    }
  });
  document.addEventListener('keydown', e => {
    const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
    if(e.key === 'Escape'){
      if(modalBg.classList.contains('on')){ if(e.preventDefault) e.preventDefault(); if(e.stopPropagation) e.stopPropagation(); closeModal(); return; }
      if(sec.classList.contains('sc-full')){ if(e.preventDefault) e.preventDefault(); if(e.stopPropagation) e.stopPropagation(); toggleFull(false); return; }
    }
    if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyS' || e.key === 's' || e.key === 'S')){
      if(e.preventDefault) e.preventDefault();
      const h = getHist(); if(h) h.length = 0; goView('scenario', false); setTimeout(() => fitView(true), 80); return;
    }
    if(sec.classList.contains('active') && !typing){
      if((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')){ e.preventDefault(); openAIModal('copilot'); return; }
      if((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'z' || e.key === 'Z')){ e.preventDefault(); if(e.shiftKey) redo(); else undo(); return; }
      if((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'y' || e.key === 'Y')){ e.preventDefault(); redo(); return; }
      if(e.key === 'Delete' && selectedUid){ pushUndo(); state.nodes = state.nodes.filter(x => x.id !== selectedUid); selectedUid = state.nodes[0]?.id || null; renderAll(); notify('گره حذف شد'); }
    }
  }, true);

  // ---------- اتصال رویدادهای نوار ابزار و داک شناور ----------
  sec.querySelector('#scFullBtn').onclick = () => toggleFull();
  sec.querySelector('#scAiBtn').onclick = () => openAIModal('copilot');
  sec.querySelector('#scPreset').onchange = e => {
    if(PRESETS[e.target.value]){ pushUndo(); state = { ...clone(PRESETS[e.target.value]), layoutMode:state.layoutMode||'flow', edgeStyle:state.edgeStyle||'bezier', layout:{} }; selectedUid = state.nodes[0]?.id || null; renderAll(); fitView(true); }
  };
  sec.querySelector('#scAutoBuild').onclick = () => {
    if(!baselineState) baselineState = clone(state);
    pushUndo(); state.nodes = buildOptimalBundle(state.profile); selectedUid = state.nodes[0]?.id || null; state.layout = {}; rightTab = 'adv'; renderAll(); fitView(true); notify('سبد اختصاصی هوشمند با موفقیت ساخته شد (می‌توانید در مقایسه A/B ببینید)');
  };
  sec.querySelector('#scOptAll').onclick = () => { if(!baselineState) baselineState = clone(state); pushUndo(); state = applyFix(state, 'optimize_all'); rightTab = 'adv'; renderAll(); notify('بهینه‌سازی کل سناریو انجام شد'); };
  sec.querySelector('#scCmpBtn').onclick = () => openCompareModal();
  sec.querySelector('#scPitchBtn').onclick = () => openPitchModal();
  sec.querySelector('#scSave').onclick = () => openSaveModal();
  sec.querySelector('#scExpSvg').onclick = () => {
    if(!lastEv) return;
    const b = new Blob([buildFlowSVG(lastEv, null, true, '', getExportOpts())], { type:'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'shahr_scenario_flowchart.svg';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 250); notify('فایل برداری SVG دانلود شد');
  };
  sec.querySelector('#scExpPng').onclick = () => exportPNG();
  sec.querySelector('#scPrintPdf').onclick = () => printPDF();
  sec.querySelector('#scLayoutSel').onchange = e => { pushUndo(); state.layoutMode = e.target.value; state.layout = {}; renderAll(); fitView(true); };
  sec.querySelector('#scEdgeSel').onchange = e => { state.edgeStyle = e.target.value; renderCanvasOnly(); };
  sec.querySelector('#scUndoBtn').onclick = () => undo();
  sec.querySelector('#scRedoBtn').onclick = () => redo();
  sec.querySelector('#scZmIn').onclick = () => { const { vw, vh } = getViewBoxSize(); const nz = clamp(zoom * 1.18, 0.35, 2.4); const cx = (vw/2 - panX)/zoom, cy = (vh/2 - panY)/zoom; animateTo({ zoom:nz, panX:vw/2 - cx*nz, panY:vh/2 - cy*nz }, 160); };
  sec.querySelector('#scZmOut').onclick = () => { const { vw, vh } = getViewBoxSize(); const nz = clamp(zoom * 0.85, 0.35, 2.4); const cx = (vw/2 - panX)/zoom, cy = (vh/2 - panY)/zoom; animateTo({ zoom:nz, panX:vw/2 - cx*nz, panY:vh/2 - cy*nz }, 160); };
  sec.querySelector('#scZmFit').onclick = () => fitView(true);
  sec.querySelector('#scResetPos').onclick = () => { pushUndo(); animateTo({ layout:{} }, 320); setTimeout(() => fitView(true), 330); notify('چیدمان دستی بازنشانی شد'); };
  sec.querySelector('#scSnapBtn').onclick = e => { snapGrid = !snapGrid; e.currentTarget.classList.toggle('on', snapGrid); notify(snapGrid ? 'چسبیدن به شبکه ۱۴px فعال شد' : 'جابجایی کاملاً آزاد فعال شد'); };
  sec.querySelector('#scMapBtn').onclick = e => { showMap = !showMap; e.currentTarget.classList.toggle('on', showMap); renderCanvasOnly(); };
  sec.querySelector('#scTreeSearch').oninput = e => { treeQuery = e.target.value; renderTree(); };
  sec.querySelectorAll('.sc-chip').forEach(ch => { ch.onclick = () => { treeFilter = ch.dataset.tflt; sec.querySelectorAll('.sc-chip').forEach(x => x.classList.toggle('on', x === ch)); renderTree(); }; });
  sec.querySelector('.sc-ptabs').addEventListener('click', e => { const b = e.target.closest('.sc-ptab'); if(!b) return; rightTab = b.dataset.sct; renderRight(lastEv); });

  renderAll();
  fitView(false);

  root.ScenarioBuilderUI = {
    version:'3.0.0', renderAll, toggleFull, exportPNG, printPDF, buildPrintHTML, fitView,
    setLayoutMode: m => { state.layoutMode = m; state.layout = {}; syncSelectors(); renderAll(); fitView(false); },
    setEdgeStyle: s => { state.edgeStyle = s; syncSelectors(); renderCanvasOnly(); },
    undo, redo,
    captureBaseline: () => { baselineState = clone(state); },
    openCompareModal, openPitchModal, openSaveModal, openAIModal,
    autoBuild: () => { if(!baselineState) baselineState = clone(state); pushUndo(); state.nodes = buildOptimalBundle(state.profile); renderAll(); },
    getState: () => state
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
