/* موتور هوش مصنوعی و ابزارهای هوشمند سناریوساز گرافیکی v1.0 — ۱۰۰٪ آفلاین (بدون نیاز به اینترنت) */
(function(root){
  'use strict';

  const toEn = s => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
    .replace(/٬/g, ',').replace(/٫/g, '.');
  const normFa = s => toEn(s).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').replace(/\s+/g,' ').toLowerCase().trim();
  const fa = s => String(s == null ? '' : s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]);
  const num = (x, d = 1) => Number.isFinite(+x) ? fa((+x).toLocaleString('en-US', { maximumFractionDigits: d })) : '—';
  const bn = (x, d = 1) => Number.isFinite(+x) ? num(x, d) + ' م.ر' : '—';
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const rt = s => '\u202B' + esc(s) + '\u202C';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round = (x, d = 2) => { const f = Math.pow(10, d); return Math.round((Number.isFinite(x) ? x : 0) * f) / f; };
  const clone = x => JSON.parse(JSON.stringify(x));

  const getSE = () => root.ScenarioEngine || (typeof require === 'function' ? (() => { try { return require('./scenario_builder.js'); } catch(e){ return null; } })() : null);
  const getPC = () => root.ProBankingCalc || (typeof require === 'function' ? (() => { try { return require('./pro_banking_calc.js'); } catch(e){ return null; } })() : null);
  const getKB = () => root.BankingKB || (typeof require === 'function' ? (() => { try { return require('./banking_knowledge_base.js'); } catch(e){ return null; } })() : null);

  const PD_BY_RATING = { A:0.8, B:1.8, C:3.8, D:7.5, E:15.0 };
  const LGD_BY_COLL = { 1:12, 2:35, 3:62 };
  const NEXT_WORSE_RATING = { A:'B', B:'C', C:'D', D:'E', E:'E' };

  // ---------- ۱. پارسر هوشمند زبان طبیعی فارسی (NLU آفلاین) ----------
  const SERVICE_ALIASES = [
    ['gam',       ['اوراق گام', 'گام', 'gam']],
    ['barat',     ['برات الکترونیک', 'برات الکترونیکی', 'برات', 'barat']],
    ['wc',        ['سرمایه در گردش', 'گردش', 'wc']],
    ['dein',      ['خرید دین', 'دین']],
    ['faalan',    ['فعالان اقتصادی', 'فعالان']],
    ['aghsati',   ['فروش اقساطی', 'اقساطی']],
    ['joaleh',    ['جعاله']],
    ['sakht',     ['مشارکت مدنی', 'ساخت']],
    ['mozarebe',  ['مضاربه']],
    ['guar_t',    ['ضمانت شرکت در مناقصه', 'مناقصه']],
    ['guar_p',    ['حسن انجام تعهدات', 'حسن انجام', 'ضمانتنامه', 'ضمانت‌نامه', 'ضمانت نامه']],
    ['gpay',      ['پیش پرداخت', 'پیش‌پرداخت']],
    ['lc',        ['اعتبار اسنادی', 'lc', 'ال سی']],
    ['morvarid',  ['مروارید شهر', 'مروارید']],
    ['hamdeli',   ['همدلی شهر', 'همدلی']],
    ['staff_pay', ['بسته کارکنان', 'کارکنان سازمان', 'کارکنان', '882343']],
    ['staff_avg', ['معدل آزاد کارکنان', 'کارکنان آزاد']],
    ['khord',     ['تسهیلات خرد', 'خرد']],
    ['nozamen',   ['بی ضامن', 'بی‌ضامن', 'بدون ضامن', 'کسر حقوق']],
    ['factor',    ['فاکتورینگ', 'کارت گام', 'زنجیره']],
    ['iso20022',  ['iso', 'سوئیفت', 'سوییفت', 'ایزو']],
    ['dep_st5',   ['کوتاه مدت 5', 'کوتاه‌مدت ۵', 'سپرده 5']],
    ['dep_cur',   ['سپرده جاری', 'حساب جاری']]
  ];

  function extractAmountNear(normText, patterns){
    for(const pat of patterns){
      const rx = new RegExp(pat + '[^0-9]{0,20}(\\d+(?:\\.\\d+)?)\\s*(همت|هزار میلیارد|میلیارد|م\\.ر|میلیون|تومان)?', 'i');
      const m = normText.match(rx);
      if(m){
        let v = parseFloat(m[1]);
        const unit = (m[2] || '').trim();
        if(unit.includes('همت') || unit.includes('هزار میلیارد')) v *= 1000;
        else if(unit.includes('میلیون')) v /= 1000;
        else if(unit.includes('تومان')) v *= 0.01; // تومان → ریال (تقریبی در واحد م.ر فقط اگر هم‌مقیاس)
        if(Number.isFinite(v) && v >= 0) return round(v, 2);
      }
    }
    return null;
  }

  function parseNaturalCommand(text, currentState){
    const raw = String(text || '').trim();
    const q = normFa(raw);
    const profilePatch = {};
    const addServices = [], removeServices = [];
    const actions = [];
    let layoutMode = null, edgeStyle = null, custName = null;

    // Entity type & sector (Persian-safe matching — JS \b fails on Unicode letters!)
    if(/(?:شهرداری|سازمان عمومی|نهاد عمومی)/.test(q)){ profilePatch.ptype = 'legal'; profilePatch.sector = 'muni'; }
    else if(/(?:شرکت|حقوقی|موسسه|مؤسسه|کارخانه|هلدینگ|صنعتی|بازرگانی|پیمانکار)/.test(q)) profilePatch.ptype = 'legal';
    else if(/(?:حقیقی|شخصی|فروشنده|مغازه|پزشک|کسب و کار کوچک)/.test(q)) profilePatch.ptype = 'real';

    if(/تولیدی|کارخانه|صنعتی|تولید/.test(q)) profilePatch.sector = 'production';
    else if(/بازرگانی|تجاری|واردات|صادرات|پخش/.test(q)) profilePatch.sector = 'trade';
    else if(/پیمانکار|عمرانی|احداث|ساختمان|مناقصه/.test(q)) profilePatch.sector = 'contracting';
    else if(/خدماتی|فناوری|آی تی|پشتیبانی/.test(q)) profilePatch.sector = 'service';

    // Numeric metrics (unit: میلیارد ریال = م.ر)
    const avg = extractAmountNear(q, ['معدل(?:\\s+سپرده)?', 'میانگین(?:\\s+سپرده)?', 'سپرده(?:\\s+نقدی)?']);
    if(avg !== null) profilePatch.avgAmt = avg;
    const sales = extractAmountNear(q, ['فروش(?:\\s+سالانه)?', 'گردش مالی', 'درامد سالانه', 'درآمد سالانه']);
    if(sales !== null) profilePatch.sales = sales;
    const payroll = extractAmountNear(q, ['حقوق(?:\\s+واریزی|\\s+ماهانه)?', 'لیست حقوق', 'دستمزد']);
    if(payroll !== null) profilePatch.payroll = payroll;
    const existWc = extractAmountNear(q, ['مانده گردش', 'تسهیلات قبلی', 'گردش قبلی', 'بدهی فعلی']);
    if(existWc !== null) profilePatch.existingWc = existWc;
    const kMatch = q.match(/(?:دوره|مدت معدل|ماهه معدل|k\s*[=:]?\s*)[^0-9]{0,6}(\d{1,2})\s*(?:ماه)?/);
    if(kMatch && /دوره|معدل|k/.test(kMatch[0])){
      const kv = parseInt(kMatch[1], 10);
      if(kv >= 1 && kv <= 12) profilePatch.avgK = kv;
    }

    // Credit rating, collateral, deposit type, branch
    const ratM = q.match(/رتبه(?:\s+اعتباری)?\s*[:=]?\s*([abcde])(?=$|[\s،,.;])/i);
    if(ratM) profilePatch.rating = ratM[1].toUpperCase();
    const colM = q.match(/وثیقه(?:\s+نوع)?\s*[:=]?\s*([123])/);
    if(colM) profilePatch.coll = parseInt(colM[1], 10);
    if(/کوتاه مدت|کوتاه‌مدت|5%|۵٪/.test(q)) profilePatch.avgDep = 'st5';
    else if(/سپرده جاری|حساب جاری|0%|۰٪/.test(q)) profilePatch.avgDep = 'cur';

    // Risk / compliance flags
    if(/(?:ندارد|بدون|فاقد|صفر)\s*(?:چک برگشتی|برگشتی)/.test(q) || /چک برگشتی\s*(?:ندارد|نیست)/.test(q)) profilePatch.bounced = false;
    else if(/چک برگشتی|برگشتی دارد/.test(q)) profilePatch.bounced = true;

    if(/(?:ندارد|بدون|فاقد)\s*(?:بدهی غیرجاری|غیرجاری|معوق)/.test(q) || /غیرجاری\s*(?:ندارد|نیست)/.test(q)) profilePatch.nonCurrent = false;
    else if(/بدهی غیرجاری|معوق دارد|مشکوک الوصول/.test(q)) profilePatch.nonCurrent = true;

    if(/بدون حسابرسی|فاقد حسابرسی|حسابرسی نشده/.test(q)) profilePatch.audited = false;
    else if(/حسابرسی شده|صورت مالی حسابرسی/.test(q)) profilePatch.audited = true;

    if(/(?:فاقد|ندارد|خارج از)\s*(?:ماده\s*)?141/.test(q)) profilePatch.art141 = false;
    else if(/ماده\s*141|زیان انباشته/.test(q)) profilePatch.art141 = true;

    // Customer name extraction
    const nameM = raw.match(/(?:نام|مشتری|شرکت)\s+([^\d،,.;\n]{2,28})/);
    if(nameM && !/تولیدی|حقوقی|حقیقی|با\s|معدل|فروش|برای|چقدر|بهترین/.test(normFa(nameM[1]))){
      custName = nameM[1].trim();
    }

    // Target loan amount query (for inverse deposit solver)
    const targetAmt = extractAmountNear(q, ['مبلغ هدف', 'وام(?:\\s+مورد نیاز)?', 'تسهیلات(?:\\s+مورد نیاز)?', 'می خواهم', 'میخواهم', 'نیاز به', 'درخواست']);

    // Layout & edge switches
    if(/شعاعی|منظومه|مداری|radial/.test(q)) layoutMode = 'radial';
    else if(/هرمی|درختی|hierarchy/.test(q)) layoutMode = 'hierarchy';
    else if(/فشرده|دو ردیفه|2 ردیفه|compact/.test(q)) layoutMode = 'compact';
    else if(/جریانی|ستونی|flow/.test(q)) layoutMode = 'flow';
    if(/زاویه|مهندسی|ortho/.test(q)) edgeStyle = 'ortho';
    else if(/مستقیم|straight/.test(q)) edgeStyle = 'straight';
    else if(/منحنی|bezier/.test(q)) edgeStyle = 'bezier';

    // Service add / remove extraction
    const isRemove = /حذف|پاک کن|بردار|غیرفعال/.test(q);
    const isAdd = /اضافه|بیفزا|بگذار|فعال کن|بساز|پیشنهاد/.test(q) || !isRemove;
    for(const [sid, aliases] of SERVICE_ALIASES){
      if(aliases.some(a => q.includes(normFa(a)))){
        if(isRemove && !/اضافه/.test(q)) removeServices.push(sid);
        else if(isAdd && /اضافه|بیفزا|بگذار|فعال|بساز|می خواهم|میخواهم|نیاز/.test(q)) addServices.push(sid);
      }
    }

    // High-level intents
    if(/استراتژی|سه پلن|3 پلن|سه گزینه|۳ گزینه|محافظه کار|متعادل|حداکثری/.test(q)) actions.push('strategies');
    if(/تست استرس|آزمایش استرس|شوک|تاب آوری|بحران/.test(q)) actions.push('stress');
    if(/احتمال تایید|امتیاز تایید|شانس تصویب|رادار ریسک|آنومالی|ریسک پرونده|نمره ریسک|ecl|ifrs/.test(q)) actions.push('radar');
    if(/سوال کمیته|پرسش کمیته|اعتراض|دفاعیه|پاسخ مشتری/.test(q)) actions.push('qa');
    if(/هزینه فرصت|بهینه ترین|بهینه سازی|بهینه‌سازی|کاهش معدل|بهبود بده|بهینه‌کن|بهینه کن/.test(q)) actions.push('optimize');
    if(/بهترین سبد|سبد بساز|سناریو بساز|طراحی کن|پیشنهاد هوشمند|پیشنهاد سبد/.test(q)) actions.push('build_optimal');
    if(targetAmt && /چقدر معدل|معدل لازم|محاسبه معدل|نیاز به معدل|چند ماهه|ضریب/.test(q)) actions.push('solve_deposit');
    if(/بخشنامه|ماده\s*186|تبصره|بند\s*24|59251|433200|234794|882343|172582|ضابطه|قانون|مقررات|چرا|توضیح/.test(q)) actions.push('kb_qa');

    const hasProfileChanges = Object.keys(profilePatch).length > 0 || custName !== null;
    if(hasProfileChanges && !actions.includes('build_optimal') && /بساز|تنظیم کن|بچین|ارزیابی کن|تحلیل کن/.test(q)) actions.push('build_optimal');

    return {
      raw, profilePatch, custName,
      addServices: [...new Set(addServices)],
      removeServices: [...new Set(removeServices)],
      layoutMode, edgeStyle, targetAmt,
      actions: [...new Set(actions)],
      hasChanges: hasProfileChanges || addServices.length > 0 || removeServices.length > 0 || !!layoutMode || !!edgeStyle
    };
  }

  // ---------- ۲. امتیاز احتمال تأیید کمیته و برآورد IFRS 9 ECL ----------
  function scoreApproval(ev){
    const p = ev.profile || {}, t = ev.totals || {};
    let score = 58;
    const factors = [];
    const push = (label, delta, detail) => { score += delta; factors.push({ label, delta: round(delta, 1), detail }); };

    if(ev.blockAll){ push('مانع قطعی پرونده', -55, (ev.hardBlockReasons || []).join('، ')); }
    else { push('فاقد موانع قطعی (سمات / چک / ماده ۱۴۱)', +12, 'استعلام پایه پاک'); }

    const rBoost = ({ A:+14, B:+8, C:-4, D:-15, E:-28 })[p.rating || 'B'] ?? 0;
    push(`رتبه اعتباری (${p.rating || 'B'})`, rBoost, rBoost >= 0 ? 'کیفیت اعتباری مطلوب' : 'ریسک نکول بالاتر از استاندارد');

    const cBoost = ({ 1:+12, 2:+4, 3:-12 })[+p.coll || 2] ?? 0;
    push(`پوشش وثیقه نوع ${fa(p.coll || 2)}`, cBoost, +p.coll === 1 ? 'وثیقه نقدی/بانکی درجه‌یک' : +p.coll === 2 ? 'وثیقه ملکی/استاندارد' : 'وثیقه ضعیف / نیاز به بررسی دقیق‌تر');

    if(p.ptype === 'legal'){
      if(ev.needAudit) push('فقدان صورت مالی حسابرسی‌شده (>۱۰۰ م.ر)', -22, `جمع سبد ${bn(t.all)} از ۱۰۰ م.ر گذشته است`);
      else if(p.audited) push('صورت‌های مالی حسابرسی‌شده', +8, 'شفافیت مالی مورد تأیید کمیته');
    }

    if(t.avgTotal > 0){
      if(t.avgPct <= 85) push('تعادل مناسب مصرف معدل سپرده', +6, `مصرف ${fa(t.avgPct)}٪`);
      else if(t.avgPct > 100) push('کمبود / رقابت معدل سپرده', -16, `مصرف ${fa(t.avgPct)}٪ بیشتر از موجودی`);
      else push('فشردگی معدل سپرده', -3, `مصرف ${fa(t.avgPct)}٪ نزدیک به سقف`);
    }

    if(ev.proSnap){
      if(ev.proSnap.raroc >= 25) push('سودآوری RAROC بالاتر از نرخ هدف', +8, `${fa(ev.proSnap.raroc)}٪ ≥ ۲۵٪`);
      else if(ev.proSnap.raroc >= 18) push('سودآوری RAROC متوسط', +1, `${fa(ev.proSnap.raroc)}٪ (نزدیک به ۲۵٪)`);
      else push('سودآوری RAROC کمتر از هزینه سرمایه', -10, `${fa(ev.proSnap.raroc)}٪ < ۲۵٪`);
    }

    const sales = Math.max(0, +p.sales || 0);
    if(sales > 0 && t.monthlyPay > 0){
      const dsRatio = ((t.monthlyPay * 12) / sales) * 100;
      if(dsRatio <= 18) push('نسبت بازپرداخت سالانه به فروش ایمن', +6, `${fa(round(dsRatio,1))}٪`);
      else if(dsRatio <= 32) push('نسبت بازپرداخت به فروش متوسط', 0, `${fa(round(dsRatio,1))}٪`);
      else push('فشار بالای اقساط نسبت به فروش', -14, `${fa(round(dsRatio,1))}٪ (>۳۲٪)`);
    }

    if(ev.redCount > 0) push(`خدمات مسدود / منع ارزی (${fa(ev.redCount)} مورد)`, -Math.min(24, ev.redCount * 9), 'نیاز به حذف یا اصلاح پیش از ارسال به کمیته');
    if(ev.warnCount > 0) push(`هشدارهای ضابطه‌ای (${fa(ev.warnCount)} مورد)`, -Math.min(12, ev.warnCount * 4), 'تکمیل پیش‌شرط‌ها توصیه می‌شود');

    score = clamp(Math.round(score), 4, 98);
    const tier = score >= 80 ? 'عالی (مسیر سریع)' : score >= 62 ? 'مطلوب (قابل دفاع)' : score >= 42 ? 'مرزی (مشروط به اصلاح)' : 'ضعیف (پرریسک)';
    const tierColor = score >= 80 ? '#0E8C6B' : score >= 62 ? '#1D4ED8' : score >= 42 ? '#D97706' : '#DC2626';

    // IFRS 9 ECL rough estimation via real ProBankingCalc engine
    let eclSnap = null;
    const PC = getPC();
    if(PC && PC.calcIFRS9ECL && t.credit > 0){
      const pd = PD_BY_RATING[p.rating || 'B'] || 2.5;
      const lgd = LGD_BY_COLL[+p.coll || 2] || 35;
      eclSnap = PC.calcIFRS9ECL({
        ead: t.credit, lgd, eir: 23,
        origPD12: Math.max(0.5, pd * 0.8), currPD12: pd,
        dpd: p.nonCurrent ? 95 : 0, maturityYears: 3, creditImpaired: !!p.nonCurrent
      });
    }

    // Top fastest lifts
    const lifts = [];
    if(ev.needAudit) lifts.push('افزودن صورت‌های مالی حسابرسی‌شده (جهش +۲۲ تا +۳۰٪ در احتمال تأیید)');
    if(ev.redCount > 0) lifts.push('حذف یا تعدیل خدمات مسدود/منع ارزی برای پاک‌سازی پرونده');
    if(t.avgPct > 99) lifts.push('افزایش دوره k یا انتقال بخش نقدی به اوراق گام/برات بی‌معدل');
    if(+p.coll >= 2 && (!ev.proSnap || ev.proSnap.raroc < 25)) lifts.push('تقویت وثیقه به نوع ۱ برای کاهش ضریب ریسک و افزایش RAROC');
    if(p.avgDep === 'cur' && !ev.nodes.some(n => n.uid === 'lc')) lifts.push('تغییر سپرده به کوتاه‌مدت ۵٪ برای افزایش ضریب و کاهش رقابت معدل');

    return { score, tier, tierColor, factors, eclSnap, lifts: lifts.slice(0, 3) };
  }

  // ---------- ۳. تشخیص هوشمند آنومالی، ریسک و رادار ۶‌محوره ----------
  function detectAnomalies(ev){
    const p = ev.profile || {}, t = ev.totals || {}, nodes = ev.nodes || [];
    const items = [];
    const add = (sev, code, title, detail, fixLabel, fixId) => items.push({ sev, code, title, detail, fixLabel: fixLabel || null, fixId: fixId || null });

    if(ev.blockAll) add('high', 'HARD_BLOCK', 'مانع قطعی اعتباری فعال است', `پرونده به دلیل «${ev.hardBlockReasons.join('، ')}» در کمیته رد خواهد شد.`, null, null);
    if(ev.needAudit) add('high', 'AUDIT_CLIFF', 'آستانه حسابرسی ۱۰۰ م.ر شکسته شده', `جمع سبد ${bn(t.all)} بدون صورت مالی حسابرسی‌شده است.`, 'بررسی استراتژی محافظه‌کار', 'strategies');
    if(t.avgUsed > t.avgTotal + 0.05 && t.avgTotal > 0) add('high', 'AVG_RACE', 'رقابت شدید بر سر معدل سپرده', `مجموع مصرف (${bn(t.avgUsed)}) از معدل (${bn(t.avgTotal)}) بیشتر است.`, 'افزایش دوره k (+۳ ماه)', 'raise_k');

    // Concentration risk
    const maxNode = nodes.reduce((best, n) => (n.amt > (best ? best.amt : 0) ? n : best), null);
    if(maxNode && t.all > 0 && (maxNode.amt / t.all) > 0.65 && nodes.length >= 2){
      add('med', 'CONCENTRATION', 'تمرکز بالای سبد روی یک محصول', `«${maxNode.title}» بیش از ${fa(Math.round(maxNode.amt / t.all * 100))}٪ کل سبد را گرفته است؛ تنوع‌بخشی با زنجیره تأمین توصیه می‌شود.`);
    }
    if(t.annualOppCost > 0 && t.credit > 0 && (t.effectiveAllInPct - 23) >= 4){
      add('med', 'HIGH_ALL_IN', 'نرخ تمام‌شده واقعی بسیار بالا است', `به‌علت هزینه فرصت معدل (${bn(t.annualOppCost)}/سال)، نرخ واقعی مؤثر مشتری به ${fa(t.effectiveAllInPct)}٪ رسیده است.`, 'تبدیل به کوتاه‌مدت ۵٪', p.avgDep === 'cur' ? 'to_st5' : null);
    }
    if(p.sales > 0 && t.monthlyPay > 0 && ((t.monthlyPay * 12) / p.sales) > 0.30){
      add('med', 'DSCR_STRESS', 'فشار بازپرداخت نسبت به فروش', `مجموع اقساط سالانه معادل ${fa(round(t.monthlyPay * 12 / p.sales * 100, 1))}٪ فروش است — ریسک تأخیر وجود دارد.`);
    }
    if(p.ptype === 'legal' && p.sector !== 'muni' && t.avgTotal >= 10 && !nodes.some(n => n.uid === 'morvarid')){
      add('tip', 'FREE_MORV', 'فرصت ازدست‌رفته: تخفیف ۳۰٪ کارمزد مروارید ۳', 'با معدل ≥ ۱۰ م.ر، افزودن مروارید ۳ بدون مصرف معدل کارمزد را کاهش می‌دهد.', 'افزودن مروارید ۳', 'add_morv');
    }
    if(p.ptype === 'legal' && p.sector !== 'muni' && (p.payroll || 0) >= 10 && !nodes.some(n => n.uid === 'staff_pay')){
      add('tip', 'FREE_STAFF', 'فرصت ازدست‌رفته: بسته کارکنان (۸۸۲۳۴۳)', 'بدون درگیری معدل شرکت، ارزش روابط و ماندگاری رسوب را به‌شدت افزایش می‌دهد.', 'افزودن بسته کارکنان', 'add_staff');
    }
    if(p.ptype === 'legal' && p.sector !== 'muni' && (p.sales || 0) >= 50 && !nodes.some(n => n.uid === 'gam')){
      add('tip', 'FREE_GAM', 'فرصت تأمین نقدینگی بی‌معدل با اوراق گام', 'برای شرکت‌های تولیدی/بازرگانی با فروش مناسب، اوراق گام هزینه فرصت سپرده ندارد.', 'افزودن اوراق گام', 'add_gam');
    }
    if(ev.needTax) add('low', 'TAX_186', 'مشمول تبصره ۱ ماده ۱۸۶ مالیاتی', `عبور تسهیلات از آستانه ${num(ev.taxThr,3)} م.ر — گواهی مفاصاحساب پیش‌نیاز پرداخت است.`);

    // 6-axis Radar scores (0..100)
    const appr = scoreApproval(ev);
    const rarocScore = ev.proSnap ? clamp(Math.round((ev.proSnap.raroc / 35) * 100), 10, 100) : (t.credit > 0 ? 55 : 70);
    const liqScore = p.sales > 0 ? clamp(Math.round(Math.min(100, (t.all / Math.max(20, p.sales * 0.9)) * 85)), 15, 100) : clamp(Math.round(t.all > 0 ? 60 : 15), 10, 100);
    const avgEff = t.avgTotal > 0 ? clamp(Math.round(100 - Math.max(0, t.avgPct - 85) * 2.5 - (t.avgPct < 30 && t.supply === 0 ? 18 : 0)), 10, 100) : 75;
    const groupsUsed = new Set(nodes.map(n => n.group)).size;
    const divScore = clamp(Math.round(groupsUsed * 24 + Math.min(28, nodes.length * 4)), 10, 100);
    const resScore = clamp(Math.round(appr.score * 0.55 + ev.health * 0.45 - (ev.redCount * 8)), 8, 100);

    const radar = [
      { key:'compliance', label:'انطباق',      score: ev.health },
      { key:'raroc',      label:'بازده',       score: rarocScore },
      { key:'liquidity',  label:'نقدینگی',     score: liqScore },
      { key:'avgEff',     label:'بهره‌وری معدل', score: avgEff },
      { key:'diversity',  label:'تنوع سبد',    score: divScore },
      { key:'resilience', label:'تاب‌آوری',    score: resScore }
    ];
    return { items, radar, avgQuality: Math.round(radar.reduce((a, r) => a + r.score, 0) / radar.length) };
  }

  // ---------- ۴. تولیدکننده خودکار ۳ استراتژی هوشمند AI ----------
  function synthesizeStrategies(profile, baseState){
    const SE = getSE(); if(!SE) return [];
    const p0 = clone(profile || {});
    const mk = (id, title, tag, color, desc, state) => {
      const ev = SE.evaluateScenario(state);
      const appr = scoreApproval(ev);
      const an = detectAnomalies(ev);
      return { id, title, tag, color, desc, state, ev, appr, quality: an.avgQuality };
    };
    const legal = p0.ptype === 'legal', muni = legal && p0.sector === 'muni';
    const A = Math.max(0, +p0.avgAmt || 0), sales = Math.max(0, +p0.sales || 0);
    const blocked = !!(p0.nonCurrent || p0.bounced || (legal && p0.art141) || p0.fx === 'lt60');

    // Plan A: Conservative (low risk, zero/minimal deposit lock, tries to stay under audit cliff)
    const pA = { ...p0, avgDep: p0.avgDep === 'cur' ? 'cur' : 'st5', avgK: Math.min(12, Math.max(6, +p0.avgK || 3)) };
    let nA = [];
    if(blocked){
      nA = [{ id: pA.avgDep === 'st5' ? 'dep_st5' : 'dep_cur', amt:0, term:12 }];
    } else if(legal && !muni){
      if(sales >= 30) nA.push({ id:'gam', amt:round(Math.min(45, sales * 0.25), 1), term:6 });
      if(sales >= 30) nA.push({ id:'barat', amt:round(Math.min(25, sales * 0.15), 1), term:6 });
      if(p0.payroll >= 10) nA.push({ id:'staff_pay', amt:0, term:36 });
      if(A >= 10) nA.push({ id:'morvarid', amt:0, term:12 });
      nA.push({ id:'guar_t', amt:10, term:6 });
      if(!p0.audited){
        const tot = nA.reduce((s, x) => s + x.amt, 0);
        if(tot > 95) nA = nA.map(x => x.amt > 0 ? { ...x, amt: round(x.amt * (92 / tot), 1) } : x);
      }
    } else if(!legal){
      nA.push({ id:'khord', amt:4, term:36 });
      if(p0.salary) nA.push({ id:'nozamen', amt:3, term:36 });
      if(A >= 2) nA.push({ id:'hamdeli', amt:round(Math.max(1, A * 0.15), 1), term:12 });
    } else {
      nA.push({ id:'guar_p', amt:25, term:12 });
    }
    const sA = { ...(baseState ? clone(baseState) : {}), name: (baseState?.name || 'مشتری') + ' — محافظه‌کار', profile: pA, nodes: nA };

    // Plan B: Balanced AI Optimal
    const pB = { ...p0, avgDep: (legal && !blocked && A >= 2 && p0.avgDep === 'cur') ? 'st5' : p0.avgDep, avgK: Math.max(3, +p0.avgK || 3) };
    let nB = SE.buildOptimalBundle(pB);
    if(legal && !muni && !blocked && pB.avgDep === 'cur') nB = nB.filter(x => x.id !== 'lc');
    const sB = { ...(baseState ? clone(baseState) : {}), name: (baseState?.name || 'مشتری') + ' — متعادل AI', profile: pB, nodes: nB };

    // Plan C: Maximum Growth / Liquidity
    const pC = { ...p0, avgDep: p0.avgDep === 'cur' ? 'cur' : 'st5', avgK: Math.min(12, Math.max(6, (+p0.avgK || 3) + 3)) };
    let nC = [];
    if(blocked){
      nC = [{ id: pC.avgDep === 'st5' ? 'dep_st5' : 'dep_cur', amt:0, term:12 }];
    } else if(legal && !muni){
      const ex = +p0.existingWc || 0;
      const capWc = Math.max(10, round((sales > 0 ? sales * (p0.sector === 'production' ? 0.9 : 0.6) - ex : A * 4) * 0.9, 1));
      if(p0.fx !== '60' && p0.fx !== '70') nC.push({ id:'wc', amt:capWc, term:12 });
      if(sales >= 30) nC.push({ id:'gam', amt:round(Math.max(20, (sales * 2 - ex) * 0.55), 1), term:6 });
      if(sales >= 30) nC.push({ id:'barat', amt:round(Math.max(15, (sales * 0.9 - ex) * 0.8), 1), term:6 });
      nC.push({ id:'guar_p', amt:Math.max(25, round(sales * 0.25 || 40, 1)), term:12 });
      nC.push({ id:'guar_t', amt:Math.max(15, round(sales * 0.15 || 25, 1)), term:6 });
      if(A >= 2 && pC.avgDep === 'cur') nC.push({ id:'lc', amt:round(A / 0.05, 1), term:6 });
      if(A >= 10) nC.push({ id:'morvarid', amt:0, term:12 });
      if(p0.payroll >= 10) nC.push({ id:'staff_pay', amt:0, term:36 });
    } else if(!legal){
      if(p0.fx !== '60' && p0.fx !== '70') nC.push({ id:'faalan', amt:Math.max(10, round(A * 3.5 || 20, 1)), term:36 });
      nC.push({ id:'khord', amt:4, term:36 });
      if(p0.salary) nC.push({ id:'nozamen', amt:3, term:36 });
      if(sales >= 10) nC.push({ id:'factor', amt:5, term:12 });
      if(A >= 1) nC.push({ id:'hamdeli', amt:round(Math.max(1, A * 0.35), 1), term:12 });
    } else {
      nC.push({ id:'guar_p', amt:Math.max(40, round(sales * 0.15 || 60, 1)), term:12 });
      if(A >= 5 && pC.avgDep === 'cur') nC.push({ id:'lc', amt:round(A / 0.05, 1), term:6 });
    }
    let sC = { ...(baseState ? clone(baseState) : {}), name: (baseState?.name || 'مشتری') + ' — رشد حداکثری', profile: pC, nodes: nC };
    sC = SE.applyFix(sC, 'optimize_all');
    // Keep names clean after applyFix
    sA.name = baseState?.name || sA.name; sB.name = baseState?.name || sB.name; sC.name = baseState?.name || sC.name;

    return [
      mk('conservative', 'استراتژی محافظه‌کار', 'کم‌ریسک و بی‌دردسر', '#0E8C6B', 'حداقل درگیری معدل با تکیه بر ابزارهای بی‌معدل و تمرکز بر بیشترین امتیاز انطباق.', sA),
      mk('balanced',     'استراتژی متعادل AI',   'پیشنهاد برتر هوش مصنوعی', '#1D4ED8', 'توازن بهینه میان نقدینگی، نرخ تمام‌شده، سودآوری بانک (RAROC) و احتمال تأیید کمیته.', sB),
      mk('growth',       'استراتژی حداکثر رشد',  'بیشترین نقدینگی مجاز', '#B45309', 'استفاده از حداکثر ظرفیت قانونی ضوابط ۱۴۰۵ و اوراق زنجیره تأمین با رعایت بند ۲۴.', sC)
    ];
  }

  // ---------- ۵. بهینه‌ساز چندهدفه AI (Grid Search روی پارامترها) ----------
  function optimizeForGoal(state, goal){
    const SE = getSE(); if(!SE) return null;
    const g = ['max_cash','min_opp','max_health','max_raroc'].includes(goal) ? goal : 'max_health';
    const baseEv = SE.evaluateScenario(state);
    const hasLc = (state.nodes || []).some(n => n.id === 'lc');
    const deps = hasLc ? ['cur', 'st5'] : ['st5', 'cur'];
    const ks = [3, 6, 9, 12];
    let best = null;

    const evalScore = (ev, appr) => {
      const t = ev.totals;
      if(g === 'max_cash')   return (ev.blockAll ? -9999 : 0) + t.all * 1.0 + (ev.health >= 70 ? 200 : -150) - ev.redCount * 120 - (t.avgPct > 100 ? 180 : 0);
      if(g === 'min_opp')    return (ev.blockAll ? -9999 : 0) - t.annualOppCost * 12 - t.effectiveAllInPct * 15 + t.all * 0.4 + ev.health * 1.5 - ev.redCount * 90;
      if(g === 'max_raroc')  return (ev.blockAll ? -9999 : 0) + (ev.proSnap?.raroc || 0) * 10 + appr.score * 1.2 + ev.health * 0.8 - ev.redCount * 60;
      /* max_health */       return ev.health * 6 + appr.score * 3 + (ev.needAudit ? -80 : 40) - ev.redCount * 50 - ev.warnCount * 20;
    };

    const candidates = [];
    // Include current nodes tuned + AI bundle + conservative
    const strats = synthesizeStrategies(state.profile, state);
    for(const dep of deps){
      for(const k of ks){
        const st1 = clone(state);
        st1.profile.avgDep = dep; st1.profile.avgK = k;
        candidates.push({ src:'اصلاح پارامترهای سبد فعلی', st: SE.applyFix(st1, 'optimize_all') });
      }
    }
    strats.forEach(s => candidates.push({ src: s.title, st: s.state }));

    for(const c of candidates){
      const ev = SE.evaluateScenario(c.st);
      const appr = scoreApproval(ev);
      const sc = evalScore(ev, appr);
      if(!best || sc > best.score){
        best = { score: round(sc, 2), label: c.src, state: c.st, ev, appr };
      }
    }
    const goalLabels = { max_cash:'بیشترین نقدینگی مجاز', min_opp:'کمترین هزینه فرصت معدل', max_health:'بیشترین سلامت و احتمال تأیید', max_raroc:'بیشترین بازده RAROC بانک' };
    return { goal: g, goalLabel: goalLabels[g], baseEv, best, deltaAll: round(best.ev.totals.all - baseEv.totals.all, 1), deltaHealth: best.ev.health - baseEv.health, deltaOpp: round(best.ev.totals.annualOppCost - baseEv.totals.annualOppCost, 2) };
  }

  // ---------- ۶. تست استرس و تاب‌آوری ۵ شوک اقتصادی ----------
  function runStressTest(state){
    const SE = getSE(); if(!SE) return null;
    const baseEv = SE.evaluateScenario(state);
    const shocks = [
      { id:'sales30', label:'افت ۳۰٪ فروش سالانه',       patch: p => ({ ...p, sales: round((+p.sales || 0) * 0.7, 1) }) },
      { id:'dep25',   label:'کاهش ۲۵٪ معدل سپرده',       patch: p => ({ ...p, avgAmt: round((+p.avgAmt || 0) * 0.75, 1) }) },
      { id:'rateDn',  label:'تنزل یک‌پله‌ای رتبه اعتباری', patch: p => ({ ...p, rating: NEXT_WORSE_RATING[p.rating || 'B'] }) },
      { id:'oppUp6',  label:'جهش +۶٪ نرخ هزینه فرصت',     patch: p => ({ ...p, oppRate: (+p.oppRate || 28) + 6 }) },
      { id:'bounce',  label:'شوک چک برگشتی / انطباق',     patch: p => ({ ...p, bounced: true }) }
    ];
    const results = shocks.map(sh => {
      const s2 = clone(state);
      s2.profile = sh.patch(s2.profile || {});
      const ev = SE.evaluateScenario(s2);
      const appr = scoreApproval(ev);
      return {
        id: sh.id, label: sh.label,
        health: ev.health, healthDelta: ev.health - baseEv.health,
        redCount: ev.redCount, apprScore: appr.score,
        allInPct: ev.totals.effectiveAllInPct,
        raroc: ev.proSnap ? ev.proSnap.raroc : null,
        survived: !ev.blockAll && ev.health >= 50 && ev.totals.avgPct <= 105
      };
    });
    const avgHealth4 = results.slice(0, 4).reduce((a, r) => a + r.health, 0) / 4;
    const resilienceScore = clamp(Math.round(avgHealth4 * 0.8 + (results.slice(0, 4).filter(r => r.survived).length * 5)), 5, 100);
    return { baseHealth: baseEv.health, results, resilienceScore };
  }

  // ---------- ۷. شبیه‌ساز پرسش‌های احتمالی کمیته و پاسخ کارشناسی ----------
  function buildCommitteeQA(ev){
    const p = ev.profile || {}, t = ev.totals || {};
    const qas = [];
    if(ev.needAudit){
      qas.push({ q:'چرا سبد بالای ۱۰۰ میلیارد ریال بدون صورت مالی حسابرسی‌شده پیشنهاد شده است؟', a:`جمع ارزش فعلی ${bn(t.all)} است. پیشنهاد می‌شود پیش از ابلاغ نهایی، صورت‌های مالی حسابرسی‌شده معتمد اخذ شود یا سقف سبد در فاز نخست زیر ۹۵ م.ر (از طریق ابزارهای محافظه‌کار) تثبیت گردد.` });
    }
    if(t.credit > 10){
      qas.push({ q:'مستند ضابطه‌ای سقف ضریب بالای ۱۰ م.ر در این پرونده چیست؟', a:'طبق بند ۲۴ بخشنامه ۵۹۲۵۱ بانک شهر، برای مبالغ بیش از ۱۰ میلیارد ریال ضریب مؤثر به سقف ۴× محدود شده است و در محاسبات سناریو این محدودیت به‌طور خودکار اعمال شده است.' });
    }
    if(ev.needTax){
      qas.push({ q:'تکلیف گواهی مالیاتی ماده ۱۸۶ قبل از پرداخت تسهیلات چیست؟', a:`به‌دلیل عبور تسهیلات (${bn(t.credit)}) از آستانه ${num(ev.taxThr,3)} م.ر، اخذ گواهی مفاصاحساب تبصره ۱ ماده ۱۸۶ قانون مالیات‌های مستقیم به‌عنوان شرط پیش از پرداخت ثبت می‌شود.` });
    }
    if(t.annualOppCost > 0){
      qas.push({ q:'چرا مشتری باید سپرده را نزد بانک نگه دارد در حالی که نرخ مؤثر واقعی بالاتر از ۲۳٪ می‌شود؟', a:`هزینه فرصت سالانه معدل ${bn(t.annualOppCost)} و نرخ مؤثر ${fa(t.effectiveAllInPct)}٪ است. ترکیب سپرده با اوراق گام، برات الکترونیکی و بسته کارکنان (۸۸۲۳۴۳) بدون مصرف معدل، هزینه مؤثر کل بسته را کاهش می‌دهد.` });
    }
    if(ev.nodes.some(n => n.uid === 'lc')){
      qas.push({ q:'آیا شرط ۵٪ سپرده نقدی حساب جاری برای LC تأمین شده است؟', a:`معدل سپرده مشتری ${bn(t.avgTotal)} با نوع ${p.avgDep === 'st5' ? 'کوتاه‌مدت ۵٪ (نیاز به تبدیل به جاری دارد!)' : 'جاری (منطبق با ضابطه LC)'} ثبت شده است.` });
    }
    qas.push({ q:'ریسک بازده و سرمایه مصرفی بانک (RAROC / CRE20) این بسته چطور ارزیابی می‌شود؟', a: ev.proSnap ? `برآورد استاندارد CRE20 ضریب ریسک ${fa(ev.proSnap.rwPct)}٪ (RWA=${bn(ev.proSnap.rwa)}) و RAROC برابر ${fa(ev.proSnap.raroc)}٪ را نشان می‌دهد${ev.proSnap.raroc >= 25 ? ' که بالای نرخ هدف ۲۵٪ است.' : ' — با ارتقای وثیقه به نوع ۱ یا افزایش کارمزد تعهدات قابل بهبود است.'}` : 'برای این ترکیب بدون تسهیلات مستقیم، درآمد کارمزدی تعهدات بدون مصرف سرمایه اعتباری سنگین ایجاد می‌شود.' });
    qas.push({ q:'در صورت کاهش ۳۰٪ فروش مشتری چه سپر حفاظتی در نظر گرفته شده است؟', a:`پیشنهاد می‌شود تنوع سبد حفظ شده، دوره بازپرداخت متناسب با جریان نقدی تنظیم شود و وثیقه نوع ${fa(p.coll || 2)} به‌همراه پایش سه‌ماهه گردش حساب در مصوبه درج گردد.` });
    return qas.slice(0, 6);
  }

  // ---------- ۸. پاسخ‌دهنده گفتگوی هوشمند Copilot (متصل به BankingKB واقعی!) ----------
  function copilotRespond(text, currentState, ev){
    const SE = getSE(), KB = getKB();
    const parsed = parseNaturalCommand(text, currentState);
    const lines = [], uiActions = [];
    let citations = [];

    if(parsed.hasChanges){
      const next = clone(currentState);
      if(parsed.custName) next.name = parsed.custName;
      next.profile = { ...next.profile, ...parsed.profilePatch };
      if(parsed.layoutMode) next.layoutMode = parsed.layoutMode;
      if(parsed.edgeStyle) next.edgeStyle = parsed.edgeStyle;
      parsed.removeServices.forEach(id => { next.nodes = next.nodes.filter(x => x.id !== id); });
      if(SE){
        parsed.addServices.forEach(id => {
          if(!next.nodes.some(x => x.id === id)){
            const cat = SE.CATALOG.find(x => x.id === id);
            if(cat) next.nodes.push({ id, amt: cat.defAmt, term: cat.defTerm });
          }
        });
        if(parsed.actions.includes('build_optimal')) next.nodes = SE.buildOptimalBundle(next.profile);
      }
      const nextEv = SE ? SE.evaluateScenario(next) : null;
      lines.push(`مشخصات درخواستی را از متن شما استخراج کردم${parsed.custName ? ` (مشتری: «${parsed.custName}»)` : ''}:`);
      if(Object.keys(parsed.profilePatch).length) lines.push('• پارامترها: ' + Object.entries(parsed.profilePatch).map(([k,v]) => `${k}=${v}`).join('، '));
      if(parsed.addServices.length) lines.push('• خدمات افزودنی: ' + parsed.addServices.join('، '));
      if(parsed.removeServices.length) lines.push('• خدمات حذفی: ' + parsed.removeServices.join('، '));
      if(parsed.layoutMode) lines.push(`• چیدمان پیشنهادی: ${parsed.layoutMode}`);
      if(nextEv) lines.push(`نتیجه پیش‌بینی: جمع سبد ${bn(nextEv.totals.all)} | سلامت ${fa(nextEv.health)}/۱۰۰ | مصرف معدل ${fa(nextEv.totals.avgPct)}٪.`);
      uiActions.push({ kind:'apply_state', label:'اعمال مستقیم روی بوم ✨', state: next });
    }

    if(parsed.actions.includes('solve_deposit') && parsed.targetAmt && SE){
      const rows = SE.solveTargetDeposit(parsed.targetAmt, 'wc', currentState.profile?.avgDep || 'st5', 12);
      lines.push(`برای تأمین ${bn(parsed.targetAmt)} سرمایه در گردش، حداقل معدل سپرده موردنیاز:`);
      rows.forEach(r => lines.push(`• دوره ${fa(r.k)} ماهه (ضریب مؤثر ${fa(r.effCoef)}×): معدل ${bn(r.needAvg)}${r.capped ? ' [بند ۲۴ سقف ۴×]' : ''}`));
      const rec = rows[2];
      const ns = clone(currentState); ns.profile.avgAmt = Math.ceil(rec.needAvg); ns.profile.avgK = rec.k;
      uiActions.push({ kind:'apply_state', label:`تنظیم معدل ${fa(Math.ceil(rec.needAvg))} م.ر (k=۶)`, state: ns });
    }

    if(parsed.actions.includes('optimize')){
      const opt = optimizeForGoal(currentState, /هزینه فرصت|نرخ/.test(normFa(text)) ? 'min_opp' : /raroc|بازده/.test(normFa(text)) ? 'max_raroc' : 'max_health');
      if(opt){
        lines.push(`بهترین نسخه برای هدف «${opt.goalLabel}»: ${opt.best.label} → سلامت ${fa(opt.best.ev.health)}/۱۰۰، ارزش سبد ${bn(opt.best.ev.totals.all)}، هزینه فرصت ${bn(opt.best.ev.totals.annualOppCost)}/سال.`);
        uiActions.push({ kind:'apply_state', label:'اعمال نسخه بهینه AI', state: opt.best.state });
      }
    }

    if(parsed.actions.includes('strategies')) uiActions.push({ kind:'switch_tab', tab:'strategies', label:'بازکردن مقایسه ۳ استراتژی AI' });
    if(parsed.actions.includes('stress'))     uiActions.push({ kind:'switch_tab', tab:'stress',     label:'بازکردن تست استرس ۵ شوک' });
    if(parsed.actions.includes('radar'))      uiActions.push({ kind:'switch_tab', tab:'radar',      label:'بازکردن رادار ریسک و احتمال تأیید' });
    if(parsed.actions.includes('qa'))         uiActions.push({ kind:'switch_tab', tab:'qa',         label:'بازکردن پرسش‌های احتمالی کمیته' });

    // Grounded Regulatory KB Lookup (real BankingKB engine!)
    if(KB && KB.answerQuery && (parsed.actions.includes('kb_qa') || !lines.length)){
      try {
        const res = KB.answerQuery(text);
        if(res && (res.summary || res.text || res.entry)){
          const snippet = res.summary || res.rule || (res.entry ? `${res.entry.title}: ${res.entry.summary || ''}` : '');
          if(snippet) lines.push('📚 پاسخ مستند پایگاه دانش بانک شهر:\n' + String(snippet).slice(0, 460));
          if(Array.isArray(res.sources)) citations = res.sources.slice(0, 4).map(s => (typeof s === 'string' ? s : `${s.id || ''}: ${s.title || ''}`)).filter(Boolean);
        }
      } catch(e){}
    }

    if(!lines.length){
      const an = detectAnomalies(ev);
      const appr = scoreApproval(ev);
      lines.push(`تحلیل سریع پرونده «${ev.custName}»: امتیاز احتمال تأیید کمیته ${fa(appr.score)}٪ (${appr.tier})، کیفیت کل سبد ${fa(an.avgQuality)}/۱۰۰ و ${fa(an.items.length)} نکته کلیدی شناسایی شد.`);
      if(an.items[0]) lines.push(`• مهم‌ترین نکته: ${an.items[0].title} — ${an.items[0].detail}`);
      uiActions.push({ kind:'switch_tab', tab:'strategies', label:'دیدن ۳ استراتژی هوشمند' });
      uiActions.push({ kind:'switch_tab', tab:'radar', label:'بازکردن رادار ریسک ۶‌محوره' });
    }

    const llmReady = !!(root.OC && root.OC.engine);
    return { reply: lines.join('\n'), actions: uiActions, citations, parsed, llmReady };
  }

  // ---------- ۹. نمودارهای برداری زیبای AI (SVG امن با direction:ltr) ----------
  function buildRadarSVG(radar, size){
    const S = size || 260, cx = S / 2, cy = S / 2, R = S * 0.34;
    const n = radar.length;
    const pt = (i, frac) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [round(cx + Math.cos(a) * R * frac, 1), round(cy + Math.sin(a) * R * frac, 1)];
    };
    const rings = [0.25, 0.5, 0.75, 1].map(f => {
      const pts = radar.map((_, i) => pt(i, f).join(',')).join(' ');
      return `<polygon points="${pts}" fill="${f===1?'#f8fafc':'none'}" stroke="#cbd5e1" stroke-width="${f===1?'1.2':'0.8'}"/>`;
    }).join('');
    const axes = radar.map((_, i) => { const [x, y] = pt(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#e2e8f0" stroke-width="0.9"/>`; }).join('');
    const polyPts = radar.map((r, i) => pt(i, clamp(r.score, 5, 100) / 100).join(',')).join(' ');
    const dots = radar.map((r, i) => { const [x, y] = pt(i, clamp(r.score, 5, 100) / 100); return `<circle cx="${x}" cy="${y}" r="3.8" fill="#1D4ED8" stroke="#fff" stroke-width="1.4"/>`; }).join('');
    const labels = radar.map((r, i) => {
      const [x, y] = pt(i, 1.24);
      const col = r.score >= 75 ? '#0E8C6B' : r.score >= 50 ? '#1D4ED8' : '#DC2626';
      return `<text x="${x}" y="${y-2}" font-size="9.5" font-weight="800" fill="#1e293b" text-anchor="middle">${rt(r.label)}</text><text x="${x}" y="${y+10}" font-size="9" font-weight="800" fill="${col}" text-anchor="middle">${rt(fa(r.score)+'٪')}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" style="display:block;margin:0 auto;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">${rings}${axes}<polygon points="${polyPts}" fill="rgba(29,78,216,0.20)" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/>${dots}${labels}</svg>`;
  }

  function buildStressBarSVG(stress){
    if(!stress || !stress.results) return '';
    const W = 540, rowH = 34, H = 26 + stress.results.length * rowH;
    const rows = stress.results.map((r, i) => {
      const y = 18 + i * rowH;
      const bw = Math.max(6, Math.round((r.health / 100) * 260));
      const col = r.health >= 70 ? '#0E8C6B' : r.health >= 45 ? '#D97706' : '#DC2626';
      const baseX = 20 + Math.round((stress.baseHealth / 100) * 260);
      return `<text x="528" y="${y+15}" font-size="10.2" font-weight="700" fill="#1e293b" text-anchor="end">${rt(r.label)}</text>` +
        `<rect x="20" y="${y+4}" width="260" height="16" rx="8" fill="#e2e8f0"/>` +
        `<rect x="20" y="${y+4}" width="${bw}" height="16" rx="8" fill="${col}"/>` +
        `<line x1="${baseX}" y1="${y+1}" x2="${baseX}" y2="${y+23}" stroke="#1B2232" stroke-width="1.6" stroke-dasharray="2 2"/>` +
        `<text x="292" y="${y+16}" font-size="9.8" font-weight="800" fill="${col}" text-anchor="start">${rt(`${fa(r.health)}/۱۰۰ (${r.healthDelta>0?'+':''}${fa(r.healthDelta)})`)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:6px auto;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">${rows}<text x="20" y="${H-4}" font-size="8.5" fill="#64748b" text-anchor="start">${rt('خط‌چین عمودی: امتیاز سلامت پایه سناریو')}</text></svg>`;
  }

  const AI = {
    version: '1.0.0',
    parseNaturalCommand, copilotRespond,
    scoreApproval, detectAnomalies,
    synthesizeStrategies, optimizeForGoal,
    runStressTest, buildCommitteeQA,
    buildRadarSVG, buildStressBarSVG
  };
  root.ScenarioAI = AI;
  if(typeof module !== 'undefined' && module.exports) module.exports = AI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
