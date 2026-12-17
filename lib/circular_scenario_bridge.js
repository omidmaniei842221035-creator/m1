/*! CircularBridge v1.0.0 & UnifiedStudioUI v1.0.0
 *  100% Offline Bidirectional Bridge uniting:
 *    - Credit Circular Architect (CircularEngine v1.0.0 + CircularAI v1.0.0 + CircularCoFEcon v1.0.0)
 *    - Graphical Scenario Builder (ScenarioBuilderUI v3.0.0 + ScenarioAI v1.0.0)
 *    - Real Bank Shahr & Banking Science DB (DOC_BASE 13 docs + KBT 230p PDFs + BankingKB 48 src/32 entries + TaxonomyV2)
 *    - Bank Credit Intelligence (BankCreditIntel v1.0.0)
 *  Zero external dependencies. RTL Persian UI with direction:ltr Unicode-isolated SVGs.
 */
(function(root){
  'use strict';

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const toEnDigits = s => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, d => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)));
  const normFa = s => toEnDigits(s)
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/أ|إ|آ/g, 'ا')
    .replace(/[\u200c\u200d\u200e\u200f]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const toFa = s => String(s == null ? '' : s).replace(/\d/g, d => FA_DIGITS[+d]);
  const round = (v, d = 2) => { const p = Math.pow(10, d); return Math.round((Number(v) || 0) * p) / p; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pct = (v, d = 1) => toFa(round(v, d)) + '٪';
  const bn = v => toFa(round(v, 2)) + ' م.ر';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const rt = s => '\u202B' + String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\u202C';
  const clone = o => JSON.parse(JSON.stringify(o));

  // Lazy getters so load order in browser OR Node tests always resolves cleanly
  const getCE = () => root.CircularEngine || (typeof module !== 'undefined' && module.exports ? require('./circular_architect.js') : null);
  const getCAI = () => root.CircularAI || (typeof module !== 'undefined' && module.exports ? require('./circular_ai.js') : null);
  const getCF = () => root.CircularCoFEcon || (typeof module !== 'undefined' && module.exports ? require('./circular_cof_econ.js') : null);
  const getBCI = () => root.BankCreditIntel || (typeof module !== 'undefined' && module.exports ? require('./bank_credit_intelligence.js') : null);
  const getKB = () => root.BankingKB || (typeof BankingKB !== 'undefined' ? BankingKB : null);
  const getTax = () => root.BankingTaxonomyV2 || (typeof BankingTaxonomyV2 !== 'undefined' ? BankingTaxonomyV2 : null);
  const getDocs = () => Array.isArray(root.DOC_BASE) ? root.DOC_BASE : (typeof DOC_BASE !== 'undefined' && Array.isArray(DOC_BASE) ? DOC_BASE : []);
  const getKBT = () => (root.KBT && typeof root.KBT === 'object') ? root.KBT : (typeof KBT !== 'undefined' && KBT && typeof KBT === 'object' ? KBT : {});
  const getScUI = () => root.ScenarioBuilderUI || (typeof ScenarioBuilderUI !== 'undefined' ? ScenarioBuilderUI : null);
  const getCaUI = () => root.CircularArchitectUI || (typeof CircularArchitectUI !== 'undefined' ? CircularArchitectUI : null);

  // ==================== ۱. جستجوی یکپارچه در کل دیتابیس واقعی بخشنامه‌ها و علوم بانکی ====================
  const STOP_WORDS = new Set(['در','از','به','با','و','یا','که','را','برای','این','آن','یک','های','ها','شد','است','شود','کرد','باید','بود','هم','تا','بر','نیز','می','شود','روی','آنها','هر','چه','چطور','چگونه','کن','بده','طرح']);

  function extractTokens(q){
    return normFa(q)
      .split(/[\s،,.;؛؟!()\-–—/\\:]+/)
      .filter(w => w.length >= 2 && !STOP_WORDS.has(w))
      .slice(0, 12);
  }

  function queryUnifiedBankDB(query, ctx){
    const q = String(query || '').trim() || 'میانگین حساب ضریب بند ۲۴ نرخ تسهیلات';
    const tokens = extractTokens(q);
    const kb = getKB();
    const docs = getDocs();
    const kbt = getKBT();
    const tax = getTax();

    // 1. Taxonomy classification (12 domains / 80 subdomains)
    let domains = [];
    if(tax && typeof tax.classifyText === 'function'){
      try {
        const cls = tax.classifyText(q);
        if(cls && cls.primary) domains.push(cls.primary);
        if(cls && Array.isArray(cls.secondary)) domains.push(...cls.secondary.slice(0, 2));
      } catch(e){}
    }

    // 2. BankingKB real entries (B01..B32) & answerQuery
    let kbCitations = [];
    let kbSummary = '';
    let kbEntries = [];
    if(kb){
      if(typeof kb.answerQuery === 'function'){
        try {
          const ans = kb.answerQuery(q);
          if(ans){
            kbSummary = String(ans.summary || '').slice(0, 320);
            if(Array.isArray(ans.citations)) kbCitations = ans.citations.slice(0, 6);
          }
        } catch(e){}
      }
      if(Array.isArray(kb.ENTRIES)){
        kbEntries = kb.ENTRIES.map(en => {
          const hay = normFa([en.title, en.summary, en.id, (en.keywords || []).join(' '), en.domain || ''].join(' '));
          const hits = tokens.reduce((s, tk) => s + (hay.includes(tk) ? (tk.length >= 4 ? 2 : 1) : 0), 0);
          return { id: en.id, title: en.title || en.id, branch: en.branch || '', domain: en.domain || '', score: hits, summary: String(en.summary || '').slice(0, 180) };
        }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
      }
    }

    // 3. Real DOC_BASE (13 Bank Shahr circular docs) & KBT (12 PDFs / 230 pages)
    const docHits = [];
    for(const d of docs){
      const dId = d.id || d.code || '';
      const title = d.title || d.t || d.name || dId;
      const meta = normFa([title, d.summary || d.d || '', d.code || '', (d.tags || []).join(' ')].join(' '));
      let score = tokens.reduce((s, tk) => s + (meta.includes(tk) ? 3 : 0), 0);
      let snippet = '';
      let pageNo = null;
      const rawKbt = kbt[dId] || kbt[d.file] || null;
      const pages = Array.isArray(rawKbt) ? rawKbt : (rawKbt && Array.isArray(rawKbt.p) ? rawKbt.p : null);
      if(Array.isArray(pages)){
        for(let pi = 0; pi < pages.length; pi++){
          const item = pages[pi];
          const rawP = typeof item === 'string' ? item : (Array.isArray(item) ? String(item[1] || '') : ((item && (item.text || item.t)) || ''));
          const normP = normFa(rawP);
          const pScore = tokens.reduce((s, tk) => s + (normP.includes(tk) ? 1 : 0), 0);
          if(pScore > 0){
            score += pScore;
            if(!snippet){
              pageNo = (Array.isArray(item) && Number(item[0])) ? Number(item[0]) : (pi + 1);
              const firstTk = tokens.find(tk => normP.includes(tk)) || '';
              const idx = firstTk ? normP.indexOf(firstTk) : 0;
              snippet = rawP.slice(Math.max(0, idx - 45), Math.max(120, idx + 145)).replace(/\s+/g, ' ').trim();
            }
          }
        }
      }
      if(score > 0) docHits.push({ id: dId, title, score, pageNo, snippet: snippet || String(d.summary || d.d || '').slice(0, 160) });
    }
    docHits.sort((a, b) => b.score - a.score);

    // 4. Context-aware stats
    const totalSources = (kb && Array.isArray(kb.SOURCES)) ? kb.SOURCES.length : 0;
    const totalEntries = (kb && Array.isArray(kb.ENTRIES)) ? kb.ENTRIES.length : 0;
    const totalDocs = docs.length;
    const totalPdfPages = Object.values(kbt).reduce((s, v) => s + (Array.isArray(v) ? v.length : (v && Array.isArray(v.p) ? v.p.length : 0)), 0);

    return {
      query: q, tokens, domains,
      kbSummary, kbCitations, kbEntries,
      docHits: docHits.slice(0, 6),
      stats: { totalSources, totalEntries, totalDocs, totalPdfPages, matchedDocs: docHits.length, matchedEntries: kbEntries.length },
      connectedLive: totalDocs > 0 || totalEntries > 0
    };
  }

  // ==================== ۲. تبدیل هوشمند پرونده سناریوساز ↔ پارامتر بخشنامه‌ساز ====================
  const RATING_TO_PD = { A: 0.75, B: 1.8, C: 3.6, D: 6.8, AAA: 0.2, AA: 0.4, BBB: 1.6, BB: 3.2, CCC: 12.0 };
  const SECTOR_MAP = {
    production: { label: 'تولیدی / صنعتی', grace: 3, lgd: 35, feeUp: 2.0 },
    trade:      { label: 'بازرگانی / تجاری', grace: 0, lgd: 40, feeUp: 2.5 },
    service:    { label: 'خدماتی / پیمانکاری', grace: 1, lgd: 42, feeUp: 2.5 },
    muni:       { label: 'شهرداری / پیمانکار شهری', grace: 2, lgd: 25, feeUp: 1.5 },
    export:     { label: 'صادراتی / ارزی', grace: 2, lgd: 30, feeUp: 2.0 },
    retail:     { label: 'خرد / حقیقی', grace: 0, lgd: 45, feeUp: 3.0 }
  };

  function profileToCircularPatch(profile, scName){
    const p = profile || {};
    const sec = SECTOR_MAP[p.sector] || SECTOR_MAP.production;
    const pd = RATING_TO_PD[p.rating] || 2.0;
    const avgAmt = Math.max(0, Number(p.avgAmt) || 0);
    const avgK = clamp(Math.round(Number(p.avgK) || 0), 0, 24);
    const isZero = avgAmt <= 0 || avgK === 0;
    const CF = getCF();
    let liveFtp = 26.5;
    if(CF && typeof CF.calcBankCostOfFunds === 'function'){
      try { liveFtp = round(CF.calcBankCostOfFunds().marginalAllInFTP, 2); } catch(e){}
    }
    return {
      title: `بخشنامه اختصاصی: ${scName || 'پرونده سناریوساز'} (${sec.label})`,
      code: `SH-SC-${toEnDigits(p.branch || '10')}`,
      baseDeposit: isZero ? 0 : round(avgAmt, 1),
      multiplier: isZero ? 0 : (avgK >= 6 ? 2.5 : avgK >= 3 ? 1.5 : 1.0),
      fixedLoanNoDep: isZero ? Math.max(15, round((Number(p.sales) || 120) * 0.15, 0)) : 30,
      holdMonths: isZero ? 0 : avgK,
      graceMonths: sec.grace,
      repayMonths: p.sector === 'production' ? 24 : p.sector === 'trade' ? 12 : 18,
      pdPct: pd,
      lgdPct: sec.lgd,
      feeUpfrontPct: sec.feeUp,
      ftpRatePct: liveFtp,
      loanRatePct: 23,
      clause24Cap: true
    };
  }

  function circularToScenarioNode(params, sim){
    const CE = getCE();
    const s = sim || (CE ? CE.simulateScheme(params) : { sizing: { L: 0, totalT: 24 }, bank: { raroc: 0, npv: 0 }, customer: { score: 0 }, winWin: false });
    const amt = round(Math.max(1, s.sizing.L || params.fixedLoanNoDep || 20), 1);
    return {
      id: 'n_circ_custom',
      type: 'custom_circular',
      service: 'custom_circular',
      kind: 'facility',
      title: `${params.title || 'بخشنامه سفارشی'} (${toFa(params.multiplier)}×)`,
      label: `بخشنامه: ${toFa(amt)} م.ر`,
      amount: amt,
      amt,
      rate: round(params.loanRatePct, 2),
      term: Math.round(params.repayMonths || 24),
      months: Math.round(params.repayMonths || 24),
      holdMonths: Math.round(params.holdMonths || 0),
      feePct: round(params.feeUpfrontPct || 0, 2),
      retentionPct: round(params.retentionDuringLoanPct || 0, 1),
      raroc: round(s.bank.raroc, 2),
      npv: round(s.bank.npv, 3),
      custScore: s.customer.score,
      winWin: !!s.winWin,
      source: 'CircularArchitect',
      note: `تزریق‌شده از بخشنامه‌ساز مهندسی | ضریب ${toFa(params.multiplier)}× | RAROC=${pct(s.bank.raroc)} | جذابیت=${toFa(s.customer.score)}`
    };
  }

  // ==================== ۳. پیشنهاد هوشمند یکپارچه از دیتابیس واقعی + NLP + CoF + بهینه‌ساز ====================
  function recommendCircularFromDB(query, profile, baseParams){
    const CE = getCE(), CAI = getCAI(), CF = getCF();
    const db = queryUnifiedBankDB(query, profile);
    const parsed = CAI ? CAI.parseNaturalCircular(query, baseParams) : { patch: {}, explanations: [], confidence: 40 };
    const profPatch = profile ? profileToCircularPatch(profile, profile.name) : {};
    const cof = CF ? CF.calcBankCostOfFunds() : null;
    const base = Object.assign({}, CE ? CE.PRESETS.classic_avg : {}, baseParams || {}, profPatch, parsed.patch);
    if(cof && !('ftpRatePct' in parsed.patch)) base.ftpRatePct = round(cof.marginalAllInFTP, 2);

    // Optimize for balanced win-win obeying regulatory caps & live CoF
    const solved = CAI ? CAI.solveGoalCircular(base, 'win_win', { minCust: 55 }) : null;
    const bestParams = solved && solved.best ? solved.best.params : base;
    const sim = CE ? CE.simulateScheme(bestParams) : null;
    const rulesApplied = [];
    if(db.docHits.length) rulesApplied.push(`تطبیق با ${toFa(db.docHits.length)} سند واقعی بخشنامه‌های بانک شهر (برترین: ${db.docHits[0].title})`);
    if(db.kbEntries.length) rulesApplied.push(`ارجاع به ${toFa(db.kbEntries.length)} مدخل پایگاه دانش علوم بانکی (${db.kbEntries.map(e=>e.id).join('، ')})`);
    if(cof) rulesApplied.push(`جایگزینی خودکار FTP حاشیه‌ای واقعی از موتور بهای تمام‌شده پول: ${pct(cof.marginalAllInFTP)}`);
    if(solved && solved.best) rulesApplied.push(`بهینه‌سازی هدف‌محور روی ${toFa(solved.evaluated)} ترکیب → ${solved.best.label}`);
    if(bestParams.clause24Cap) rulesApplied.push('اعمال محدودیت بند ۲۴ دستورالعمل بانک شهر (سقف ۴× بالای ۱۰ م.ر)');

    return {
      query: db.query,
      recommendedParams: bestParams,
      sim,
      db,
      parsed,
      cof,
      rulesApplied,
      confidence: clamp(Math.round((parsed.confidence || 50) * 0.45 + (db.connectedLive ? 35 : 15) + (solved && solved.best && solved.best.feasible ? 20 : 8)), 25, 98)
    };
  }

  // ==================== ۴. چهار ابزار گرافیکی فوق‌پیشرفته SVG (direction:ltr + clipPath + rt) ====================

  // نمودار ۱: گراف شبکه ارتباطی یکپارچه کل اکوسیستم (Unified Ecosystem Nexus SVG)
  function buildUnifiedNexusSVG(snap){
    const s = snap || {};
    const W = 680, H = 290;
    const nodes = [
      { id:'db',   x:555, y:62,  w:110, h:52, col:'#0F766E', t:'دیتابیس بانکی', s:`${toFa(s.totalDocs||0)} سند | ${toFa(s.totalEntries||0)} مدخل` },
      { id:'cof',  x:555, y:180, w:110, h:52, col:'#0284C7', t:'بهای پول (CoF)', s:`FTP: ${s.ftp!=null?pct(s.ftp,1):'—'}` },
      { id:'circ', x:340, y:120, w:130, h:60, col:'#1D4ED8', t:'بخشنامه‌ساز + AI', s:`RAROC: ${s.raroc!=null?pct(s.raroc,1):'—'}` },
      { id:'scen', x:125, y:62,  w:122, h:52, col:'#7C3AED', t:'سناریوساز گرافیکی', s:`${toFa(s.scNodes||0)} گره فعال` },
      { id:'bci',  x:125, y:180, w:122, h:52, col:'#4F46E5', t:'اعتبارسنجی (BCI)', s:`DSCR: ${s.dscr!=null?toFa(s.dscr):'—'}` },
      { id:'pdf',  x:340, y:236, w:122, h:40, col:'#A50F1E', t:'مصوبه و گزارش PDF', s:`مشتری: ${s.custScore!=null?toFa(s.custScore)+'/۱۰۰':'—'}` }
    ];
    const by = Object.fromEntries(nodes.map(n => [n.id, n]));
    const edges = [
      ['db','circ','#0F766E','قوانین و بند ۲۴'],
      ['cof','circ','#0284C7','FTP واقعی'],
      ['circ','scen','#7C3AED','⇄ همگام دوطرفه'],
      ['scen','bci','#4F46E5','پرونده مشتری'],
      ['circ','bci','#1D4ED8','نرخ و اقساط'],
      ['circ','pdf','#A50F1E','پیش‌نویس رسمی'],
      ['bci','pdf','#4F46E5','گزارش ۱۵بخشی'],
      ['db','scen','#0F766E','استناد بخشنامه']
    ];
    const edgeSvg = edges.map(([a, b, col, lbl]) => {
      const A = by[a], B = by[b];
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      return `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${col}" stroke-width="2" opacity="0.55" stroke-dasharray="${a==='circ'&&b==='scen'?'':'4 3'}"/>` +
        `<rect x="${round(mx-36,1)}" y="${round(my-8,1)}" width="72" height="15" rx="7" fill="#fff" stroke="${col}" stroke-opacity="0.45"/>` +
        `<text x="${round(mx,1)}" y="${round(my+3,1)}" font-size="6.9" font-weight="700" fill="${col}" text-anchor="middle">${rt(lbl)}</text>`;
    }).join('');
    const nodeSvg = nodes.map(n =>
      `<rect x="${round(n.x-n.w/2,1)}" y="${round(n.y-n.h/2,1)}" width="${n.w}" height="${n.h}" rx="11" fill="#fff" stroke="${n.col}" stroke-width="2.3"/>` +
      `<rect x="${round(n.x-n.w/2,1)}" y="${round(n.y-n.h/2,1)}" width="${n.w}" height="8" rx="4" fill="${n.col}"/>` +
      `<text x="${n.x}" y="${round(n.y+1,1)}" font-size="9.4" font-weight="800" fill="#0f172a" text-anchor="middle">${rt(n.t)}</text>` +
      `<text x="${n.x}" y="${round(n.y+16,1)}" font-size="7.9" font-weight="700" fill="${n.col}" text-anchor="middle">${rt(n.s)}</text>`
    ).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:linear-gradient(180deg,#f8fafc,#eef2f7);border-radius:14px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="nxClip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
      <text x="${W-16}" y="21" font-size="11.2" font-weight="800" fill="#0f172a" text-anchor="end">${rt('گراف شبکه‌ای اکوسیستم یکپارچه بانک شهر (دیتابیس ↔ CoF ↔ بخشنامه‌ساز ↔ سناریوساز ↔ BCI)')}</text>
      <g clip-path="url(#nxClip)">${edgeSvg}${nodeSvg}</g>
    </svg>`;
  }

  // نمودار ۲: نمودار سنکی جریان منابع و مصارف پول (Banking Sankey / Ribbon Flow SVG)
  function buildSankeyCashFlowSVG(sim){
    const W = 640, H = 240;
    const z = (sim && sim.sizing) || { D: 20, L: 40 };
    const b = (sim && sim.bank) || { npv: 0, eva: 0, totalFtpBenefit: 1.8, totalFee: 0.8, totalEL: 0.35, totalOp: 0.68 };
    const rrrAmt = round(z.D * 0.10, 2);
    const freeDep = round(Math.max(0, z.D - rrrAmt), 2);
    const gapFund = round(Math.max(0, z.L - freeDep), 2);
    const grossIn = Math.max(0.5, (b.totalFtpBenefit || 0) + (b.totalFee || 0) + Math.max(0, b.eva || 0) + 1.5);
    const ribbon = (x1, y1, h1, x2, y2, h2, col) => {
      const cx = (x1 + x2) / 2;
      return `<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2} L ${x2} ${y2 + h2} C ${cx} ${y2 + h2}, ${cx} ${y1 + h1}, ${x1} ${y1 + h1} Z" fill="${col}" opacity="0.32"/>`;
    };
    const colBox = (x, y, w, h, col, title, val) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(18, h)}" rx="5" fill="${col}"/>` +
      `<text x="${x + w / 2}" y="${y + Math.max(18, h) / 2 - 2}" font-size="7.5" font-weight="800" fill="#fff" text-anchor="middle">${rt(title)}</text>` +
      `<text x="${x + w / 2}" y="${y + Math.max(18, h) / 2 + 9}" font-size="7.1" fill="#f8fafc" text-anchor="middle">${rt(val)}</text>`;
    const rrrH = clamp(rrrAmt * 2.4, 20, 44);
    const depH = clamp(freeDep * 2.4, 34, 86);
    const gapH = clamp(gapFund * 2.1, 22, 62);
    const loanH = clamp(z.L * 2.1, 60, 128);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="skClip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
      <text x="${W - 14}" y="21" font-size="11" font-weight="800" fill="#0f172a" text-anchor="end">${rt('نمودار سنکی جریان منابع و مصارف طرح (سپرده → RRR / تسهیلات → پوشش ریسک و EVA)')}</text>
      <g clip-path="url(#skClip)">
        ${ribbon(110, 46, rrrH, 230, 42, 26, '#F59E0B')}
        ${ribbon(110, 46 + rrrH + 6, depH, 230, 82, loanH * 0.55, '#0E8C6B')}
        ${ribbon(110, 46 + rrrH + depH + 14, gapH, 230, 82 + loanH * 0.55, loanH * 0.45, '#3B82F6')}
        ${ribbon(340, 82, 34, 495, 44, 32, '#DC2626')}
        ${ribbon(340, 118, 30, 495, 92, 30, '#8B5CF6')}
        ${ribbon(340, 150, 40, 495, 140, 46, (b.eva || 0) >= 0 ? '#0E8C6B' : '#991B1B')}
        ${colBox(20, 46, 90, rrrH, '#F59E0B', 'ذخیره قانونی', bn(rrrAmt))}
        ${colBox(20, 46 + rrrH + 6, 90, depH, '#0E8C6B', 'سپرده آزاد', bn(freeDep))}
        ${colBox(20, 46 + rrrH + depH + 14, 90, gapH, '#3B82F6', 'تأمین بین‌بانکی', bn(gapFund))}
        ${colBox(230, 42, 110, 26, '#B45309', 'بلوکه بانک مرکزی', bn(rrrAmt))}
        ${colBox(230, 82, 110, loanH, '#1D4ED8', 'تسهیلات اعطایی L', bn(z.L))}
        ${colBox(495, 44, 120, 32, '#DC2626', 'زیان اعتباری EL', bn(b.totalEL || 0))}
        ${colBox(495, 92, 120, 30, '#8B5CF6', 'عملیاتی OpEx', bn(b.totalOp || 0))}
        ${colBox(495, 140, 120, 46, (b.eva || 0) >= 0 ? '#059669' : '#991B1B', (b.eva || 0) >= 0 ? 'ارزش افزوده EVA' : 'کسری EVA', bn(b.eva || 0))}
      </g>
      <text x="${W / 2}" y="${H - 10}" font-size="8" font-weight="700" fill="#475569" text-anchor="middle">${rt(`درآمد کارمزد: ${bn(b.totalFee||0)} | سود منابع رسوب: ${bn(b.totalFtpBenefit||0)} | NPV کل: ${bn(b.npv||0)} | حجم بررسی: ${round(grossIn,1)}`)}</text>
    </svg>`;
  }

  // نمودار ۳: نقشه حرارتی ماتریس ضریب / RAROC (Continuous Heat-Map SVG)
  function buildHeatmapSVG(table){
    const t = table || { ns: [6,12,18,24,36,48], rows: [], targetRAROC: 25 };
    const cols = t.ns.length || 6;
    const rows = t.rows.length || 1;
    const cw = 68, ch = 30, ml = 88, mt = 48;
    const W = ml + cols * cw + 20, H = mt + rows * ch + 28;
    const heatColor = (r, ok) => {
      if(!ok) return r < 0 ? '#DC2626' : '#F59E0B';
      if(r >= t.targetRAROC + 30) return '#047857';
      if(r >= t.targetRAROC + 10) return '#0E8C6B';
      return '#10B981';
    };
    const headSvg = t.ns.map((n, j) => `<text x="${ml + j * cw + cw / 2}" y="${mt - 10}" font-size="8.6" font-weight="800" fill="#1e293b" text-anchor="middle">${rt(toFa(n) + ' ماه')}</text>`).join('');
    let cells = '';
    t.rows.forEach((r, i) => {
      const y = mt + i * ch;
      cells += `<text x="${ml - 8}" y="${y + 18}" font-size="8.4" font-weight="800" fill="#1e293b" text-anchor="end">${rt(r.k === 0 ? '۰ (بی‌معدل)' : toFa(r.k) + ' ماه')}</text>`;
      r.cells.forEach((c, j) => {
        const x = ml + j * cw;
        const fill = heatColor(c.raroc, c.ok);
        cells += `<rect x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="${ch - 4}" rx="5" fill="${fill}" opacity="0.9"/>` +
          `<text x="${x + cw / 2}" y="${y + 14}" font-size="8.5" font-weight="800" fill="#fff" text-anchor="middle">${rt(c.k === 0 ? '۰×' : toFa(c.mult) + '×')}</text>` +
          `<text x="${x + cw / 2}" y="${y + 24}" font-size="6.8" fill="#f8fafc" text-anchor="middle">${rt(toFa(Math.round(c.raroc)) + '٪')}</text>`;
      });
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W - 14}" y="21" font-size="11" font-weight="800" fill="#0f172a" text-anchor="end">${rt(`نقشه حرارتی ضرایب مجاز ↔ RAROC (هدف ≥ ${pct(t.targetRAROC,0)})`)}</text>
      ${headSvg}${cells}
      <text x="${W / 2}" y="${H - 8}" font-size="7.8" font-weight="700" fill="#475569" text-anchor="middle">${rt('سبز پررنگ: سودآوری عالی | سبز روشن: مطابق هدف | نارنجی/قرمز: نیازمند کارمزد یا ماندگاری')}</text>
    </svg>`;
  }

  // نمودار ۴: گراف دانش و استنادهای واقعی بخشنامه‌ای (Knowledge Citation Graph SVG)
  function buildKnowledgeGraphSVG(db){
    const W = 560, H = 230, cx = 280, cy = 115;
    const docs = (db && db.docHits ? db.docHits : []).slice(0, 4);
    const ents = (db && db.kbEntries ? db.kbEntries : []).slice(0, 4);
    const items = [
      ...docs.map((d, i) => ({ x: 95, y: 46 + i * 48, col: '#0F766E', t: d.title.slice(0, 22), s: d.pageNo ? `صفحه ${toFa(d.pageNo)}` : 'سند داخلی' })),
      ...ents.map((e, i) => ({ x: 465, y: 46 + i * 48, col: '#4F46E5', t: `${e.id}: ${e.title.slice(0, 18)}`, s: e.domain || 'مدخل علمی' }))
    ];
    const edges = items.map(it => `<line x1="${cx}" y1="${cy}" x2="${it.x}" y2="${it.y}" stroke="${it.col}" stroke-width="1.8" opacity="0.5"/>`).join('');
    const leaves = items.map(it =>
      `<rect x="${it.x - 82}" y="${it.y - 18}" width="164" height="36" rx="8" fill="#fff" stroke="${it.col}" stroke-width="1.6"/>` +
      `<text x="${it.x}" y="${it.y - 2}" font-size="7.8" font-weight="800" fill="#0f172a" text-anchor="middle">${rt(it.t)}</text>` +
      `<text x="${it.x}" y="${it.y + 11}" font-size="6.9" fill="${it.col}" text-anchor="middle">${rt(it.s)}</text>`
    ).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="kgClip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="10.8" font-weight="800" fill="#0f172a" text-anchor="end">${rt('گراف دانش و استنادهای واقعی متصل به پرسش (DOC_BASE ↔ BankingKB)')}</text>
      <g clip-path="url(#kgClip)">${edges}${leaves}
        <circle cx="${cx}" cy="${cy}" r="40" fill="#1D4ED8"/>
        <text x="${cx}" y="${cy - 4}" font-size="8.6" font-weight="800" fill="#fff" text-anchor="middle">${rt('موتور پیشنهاد')}</text>
        <text x="${cx}" y="${cy + 10}" font-size="7.2" fill="#dbeafe" text-anchor="middle">${rt(`${toFa(docs.length)} سند | ${toFa(ents.length)} مدخل`)}</text>
      </g>
    </svg>`;
  }

  const BRIDGE = {
    version: '1.0.0',
    queryUnifiedBankDB,
    profileToCircularPatch,
    circularToScenarioNode,
    recommendCircularFromDB,
    buildUnifiedNexusSVG,
    buildSankeyCashFlowSVG,
    buildHeatmapSVG,
    buildKnowledgeGraphSVG
  };
  root.CircularBridge = BRIDGE;
  if(typeof module !== 'undefined' && module.exports) module.exports = BRIDGE;

  // ==================== ۵. رابط کاربری فوق‌ساده و یکپارچه (#v-studio — Alt+U) + پل‌های دوطرفه ====================
  if(typeof document === 'undefined' || !document.getElementById) return;
  const screen = document.getElementById('screen');
  if(!screen) return;

  const goView = (v, push) => { if(typeof show === 'function') show(v, push); else if(typeof root.show === 'function') root.show(v, push); };
  const notify = m => { try { if(typeof toast === 'function') toast(m); } catch(e){} };
  const ic = (name, sz) => { try { return typeof ICON === 'function' ? ICON(name, sz || 18) : ''; } catch(e){ return ''; } };

  function pushCircularIntoScenario(){
    const scUI = getScUI(), caUI = getCaUI(), CE = getCE();
    if(!scUI || !caUI || !CE){ notify('ابتدا بخشنامه‌ساز و سناریوساز باید بارگذاری شوند.'); return false; }
    const params = caUI.getParams();
    const sim = CE.simulateScheme(params);
    const st = scUI.getState();
    const node = circularToScenarioNode(params, sim);
    if(st && Array.isArray(st.nodes)){
      const idx = st.nodes.findIndex(n => n && n.id === 'n_circ_custom');
      if(idx >= 0) st.nodes[idx] = node; else st.nodes.push(node);
      if(typeof scUI.renderAll === 'function') scUI.renderAll();
      notify(`بخشنامه «${params.title}» (${bn(node.amount)}) به بوم سناریوساز ارسال شد ⇄`);
      goView('scenario', true);
      return true;
    }
    return false;
  }

  function pullScenarioIntoCircular(){
    const scUI = getScUI(), caUI = getCaUI();
    if(!scUI || !caUI){ notify('سناریوساز یا بخشنامه‌ساز در دسترس نیست.'); return false; }
    const st = scUI.getState();
    const patch = profileToCircularPatch(st && st.profile, st && st.name);
    if(typeof caUI.setParams === 'function') caUI.setParams(patch);
    notify(`پرونده «${(st && st.name) || 'مشتری'}» از سناریوساز وارد بخشنامه‌ساز شد ↙`);
    goView('circular', true);
    return true;
  }

  // Inject live bidirectional buttons directly into Circular Architect & Scenario Builder toolbars!
  const caActs = document.querySelector('#v-circular .ca-acts');
  if(caActs && !caActs.querySelector('#caPushSc')){
    const b1 = document.createElement('button'); b1.type = 'button'; b1.id = 'caPushSc'; b1.className = 'ca-btn';
    b1.style.cssText = 'background:#7C3AED;color:#fff'; b1.textContent = 'ارسال به بوم سناریوساز ⇄';
    b1.onclick = pushCircularIntoScenario;
    const b2 = document.createElement('button'); b2.type = 'button'; b2.id = 'caPullSc'; b2.className = 'ca-btn ghost';
    b2.textContent = 'دریافت پرونده از سناریوساز ↙';
    b2.onclick = pullScenarioIntoCircular;
    const b3 = document.createElement('button'); b3.type = 'button'; b3.id = 'caOpenStudio'; b3.className = 'ca-btn gold';
    b3.textContent = 'میز یکپارچه ✨';
    b3.onclick = () => goView('studio', true);
    caActs.appendChild(b1); caActs.appendChild(b2); caActs.appendChild(b3);
  }
  const scActs = document.querySelector('#v-scenario .sc-acts');
  if(scActs && !scActs.querySelector('#scPullCirc')){
    const s1 = document.createElement('button'); s1.type = 'button'; s1.id = 'scPullCirc'; s1.className = 'sc-btn gold';
    s1.textContent = 'ارسال پرونده به بخشنامه‌ساز ↙';
    s1.onclick = pullScenarioIntoCircular;
    const s2 = document.createElement('button'); s2.type = 'button'; s2.id = 'scOpenStudio'; s2.className = 'sc-btn';
    s2.style.cssText = 'background:#0F766E;color:#fff'; s2.textContent = 'میز یکپارچه ✨';
    s2.onclick = () => goView('studio', true);
    scActs.appendChild(s1); scActs.appendChild(s2);
  }

  // Unified Effortless Command Hub View (#v-studio)
  const stEl = document.createElement('style');
  stEl.textContent = `
#v-studio{direction:rtl;color:#172233;padding-bottom:20px}
#v-studio *{box-sizing:border-box}
.us-hero{background:linear-gradient(135deg,#0f172a 0%,#0f766e 48%,#4f46e5 100%);color:#fff;border-radius:16px;padding:15px 18px;margin-bottom:12px;box-shadow:0 10px 26px -10px rgba(15,23,42,.5)}
.us-hero h2{margin:0 0 4px;font-size:17px;font-weight:800}.us-hero p{margin:0;font-size:11.2px;opacity:.92}
.us-wizard{background:#fff;border:1px solid #cbd5e1;border-radius:14px;padding:12px;margin-bottom:12px}
.us-step{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:7px}
.us-badge{width:24px;height:24px;border-radius:99px;background:#0F766E;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;flex-shrink:0}
.us-in{width:100%;font-family:inherit;font-size:12.2px;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px 11px;background:#f8fafc;color:#0f172a}
.us-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.us-btn{border:0;border-radius:10px;padding:8px 13px;font-family:inherit;font-size:11.6px;font-weight:800;cursor:pointer;background:#e2e8f0;color:#0f172a;white-space:nowrap}
.us-btn.pri{background:linear-gradient(135deg,#0F766E,#1D4ED8);color:#fff}
.us-btn.pur{background:#7C3AED;color:#fff}.us-btn.grn{background:#059669;color:#fff}.us-btn.gold{background:#C9A24B;color:#0f172a}
.us-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin:10px 0}
.us-kpi{background:#f8fafc;border:1px solid #dbe4ee;border-radius:12px;padding:9px 11px}
.us-kpi small{display:block;font-size:10px;color:#64748b}.us-kpi b{font-size:14.5px;color:#0f172a}
.us-kpi.ok{background:#ecfdf5;border-color:#6ee7b7}.us-kpi.warn{background:#fffbeb;border-color:#fcd34d}.us-kpi.bad{background:#fef2f2;border-color:#fca5a5}
.us-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
@media (max-width:950px){.us-g2{grid-template-columns:1fr}}
.us-card{background:#fff;border:1px solid #d7e0ea;border-radius:13px;padding:11px}
.us-cite{border-right:3px solid #0F766E;background:#f8fafc;border-radius:7px;padding:6px 9px;margin-bottom:6px;font-size:10.7px}
.us-chip{border:1px solid #cbd5e1;background:#fff;border-radius:99px;padding:4px 10px;font-family:inherit;font-size:10.6px;cursor:pointer;color:#1e293b}
.us-chip:hover{background:#f0fdf4;border-color:#0F766E}
#usPrintArea{display:none}
@media print{
  body.us-printing{background:#fff!important;margin:0!important;padding:0!important}
  body.us-printing > *:not(#usPrintArea){display:none!important}
  body.us-printing > #usPrintArea{display:block!important;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif;color:#0f172a}
  #usPrintArea svg{width:100%!important;height:auto!important;margin-bottom:8px;page-break-inside:avoid}
}
`;
  document.head.appendChild(stEl);

  const sec = document.createElement('section');
  sec.id = 'v-studio'; sec.className = 'view';
  screen.appendChild(sec);

  if(typeof TITLES !== 'undefined' && TITLES) TITLES.studio = ['میز فرمان یکپارچه', 'اتصال زنده بخشنامه‌ساز، سناریوساز، دیتابیس واقعی و هوش اعتباری'];
  else if(root.TITLES) root.TITLES.studio = ['میز فرمان یکپارچه', 'اتصال زنده بخشنامه‌ساز، سناریوساز، دیتابیس واقعی و هوش اعتباری'];

  const nav = document.querySelector('.nav');
  if(nav && !nav.querySelector('button[data-go="studio"]')){
    const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'pcx'; nb.dataset.go = 'studio';
    nb.innerHTML = ic('calc', 19) + '<span>میز فرمان یکپارچه ✨</span><i class="kbd">Alt+U</i>';
    nb.onclick = () => goView('studio', true);
    const scNav = nav.querySelector('button[data-go="scenario"]');
    if(scNav) nav.insertBefore(nb, scNav); else nav.appendChild(nb);
  }
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){ const c = document.createElement('button'); c.className = 'uni-card'; c.style.cssText = 'border-color:#0F766E;background:linear-gradient(135deg,#f0fdf4,#eef2ff)'; c.innerHTML = '<b>میز فرمان یکپارچه (بخشنامه‌ساز ⇄ سناریوساز ⇄ دیتابیس بانکی) ✨</b><small>ویزارد ۳مرحله‌ای فوق‌ساده، گراف شبکه اکوسیستم، نمودار سنکی، نقشه حرارتی و پیشنهاد هوشمند مستند به ۱۳ سند و ۲۳۰ صفحه PDF</small>'; c.onclick = () => goView('studio'); uniGrid.prepend(c); }
  const toolArr = (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) ? TOOLS : (Array.isArray(root.TOOLS) ? root.TOOLS : null);
  if(toolArr && !toolArr.some(x => x.id === 'studio')){ toolArr.unshift({ id:'studio', t:'میز فرمان یکپارچه بخشنامه‌ساز و سناریوساز (متصل به دیتابیس بانکی)', d:'پیشنهاد هوشمند مستند به DOC_BASE + KBT + BankingKB، گراف سنکی، نقشه حرارتی و ارسال یک‌کلیک به سناریوساز', ic:'calc', col:'#0F766E' }); if(typeof renderToolList === 'function'){ try { renderToolList(); } catch(e){} } }
  if(typeof openTool === 'function' && !openTool._usHook){ const _prev = openTool; const w = function(id){ if(id === 'studio'){ goView('studio', true); return; } return _prev.apply(this, arguments); }; w._usHook = 1; root.openTool = w; try { openTool = w; } catch(e){} }

  document.addEventListener('keydown', e => {
    if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyU' || e.key === 'u' || e.key === 'U')){
      if(e.preventDefault) e.preventDefault(); goView('studio', true); renderStudio();
    }
  }, true);

  let studioQuery = 'بهترین بسته میانگین حساب برای شرکت تولیدی با رعایت بند ۲۴ و حداکثر سودآوری بانک';
  let lastRec = null;

  function renderStudio(){
    const scUI = getScUI(), caUI = getCaUI(), CE = getCE(), BCI = getBCI();
    const scState = scUI && scUI.getState ? scUI.getState() : null;
    const activeParams = caUI && caUI.getParams ? caUI.getParams() : (CE ? CE.PRESETS.classic_avg : {});
    if(!lastRec) lastRec = recommendCircularFromDB(studioQuery, scState && scState.profile, activeParams);
    const rec = lastRec;
    const sim = rec.sim || (CE ? CE.simulateScheme(activeParams) : null);
    const tbl = CE ? CE.buildCircularTable(rec.recommendedParams) : null;
    const bciEv = BCI ? BCI.evaluateBorrowerCapacity() : null;
    const snap = {
      totalDocs: rec.db.stats.totalDocs,
      totalEntries: rec.db.stats.totalEntries,
      ftp: rec.cof ? rec.cof.marginalAllInFTP : activeParams.ftpRatePct,
      raroc: sim ? sim.bank.raroc : null,
      custScore: sim ? sim.customer.score : null,
      scNodes: scState && Array.isArray(scState.nodes) ? scState.nodes.length : 0,
      dscr: bciEv && bciEv.ratios ? bciEv.ratios.dscr : null
    };
    const samples = [
      'بهترین بسته میانگین حساب برای شرکت تولیدی با رعایت بند ۲۴',
      'طرح بدون سپرده ۵۰ میلیاردی ۳۶ ماهه پلکانی ضد تورم',
      'تسهیلات زنجیره تأمین با اوراق گام برای پیمانکار شهری',
      'بسته مضاربه کوتاه‌مدت ۱۲ ماهه با کمترین ریسک نکول'
    ];
    sec.innerHTML = `<div class="us-hero">
      <h2>میز فرمان یکپارچه بخشنامه‌ساز ⇄ سناریوساز ⇄ دیتابیس بانکی ✨</h2>
      <p>فقط در ۳ قدم ساده: هدف یا نام مشتری را بنویسید، پیشنهاد مستند به <b>${toFa(rec.db.stats.totalDocs)} سند واقعی</b>، <b>${toFa(rec.db.stats.totalPdfPages)} صفحه PDF</b>، <b>${toFa(rec.db.stats.totalSources)} منبع</b> و <b>${toFa(rec.db.stats.totalEntries)} مدخل علوم بانکی</b> را ببینید و با یک کلیک روی بوم سناریوساز اجرا کنید.</p>
    </div>
    <div class="us-wizard">
      <div class="us-step"><span class="us-badge">۱</span><span>درخواست یا هدف بخشنامه را به فارسی ساده بنویسید (یا از پرونده سناریوساز بخوانید):</span></div>
      <input id="usQ" class="us-in" value="${esc(studioQuery)}" placeholder="مثلاً: بسته میانگین حساب ۴ برابر برای شرکت تولیدی با رعایت بند ۲۴...">
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:7px">${samples.map((s,i)=>`<button type="button" class="us-chip" data-us="${i}">${esc(s)}</button>`).join('')}</div>
      <div class="us-btns">
        <button type="button" class="us-btn pri" id="usRun">تحلیل هوشمند + پیشنهاد از دیتابیس بانک ✨</button>
        <button type="button" class="us-btn pur" id="usApplyBoth">اعمال روی بخشنامه‌ساز + ارسال به سناریوساز 🚀</button>
        <button type="button" class="us-btn gold" id="usPullSc">خواندن پرونده فعلی از سناریوساز ↙</button>
        <button type="button" class="us-btn grn" id="usOpenBci">اعتبارسنجی مشتری (BCI)</button>
        <button type="button" class="us-btn" id="usPrintPdf" style="background:#E11D48;color:#fff">چاپ گزارش تصویری PDF</button>
      </div>
    </div>
    <div class="us-step"><span class="us-badge" style="background:#1D4ED8">۲</span><span>خلاصه نتیجه و شاخص‌های کلیدی (اطمینان هوشمند: ${toFa(rec.confidence)}٪):</span></div>
    <div class="us-kpis">
      <div class="us-kpi ${sim && sim.bank.raroc >= rec.recommendedParams.hurdlePct ? 'ok' : 'warn'}"><small>RAROC پیشنهادی بانک</small><b>${sim ? pct(sim.bank.raroc) : '—'}</b></div>
      <div class="us-kpi ${sim && sim.bank.npv >= 0 ? 'ok' : 'bad'}"><small>NPV / EVA طرح</small><b>${sim ? `${bn(sim.bank.npv)} / ${bn(sim.bank.eva)}` : '—'}</b></div>
      <div class="us-kpi ok"><small>ضریب / مدت بهینه</small><b>${rec.recommendedParams.multiplier === 0 ? 'بی‌سپرده' : toFa(rec.recommendedParams.multiplier)+'× / '+toFa(rec.recommendedParams.holdMonths)+'م'} → ${toFa(rec.recommendedParams.repayMonths)}م</b></div>
      <div class="us-kpi"><small>جذابیت مشتری / وضعیت</small><b>${sim ? `${toFa(sim.customer.score)}/۱۰۰ (${sim.winWin?'برد-برد ✓':'قابل تنظیم'})` : '—'}</b></div>
      <div class="us-kpi"><small>FTP واقعی از CoF</small><b>${rec.cof ? pct(rec.cof.marginalAllInFTP) : pct(rec.recommendedParams.ftpRatePct)}</b></div>
      <div class="us-kpi ok"><small>اسناد و مدخل‌های منطبق</small><b>${toFa(rec.db.stats.matchedDocs)} سند | ${toFa(rec.db.stats.matchedEntries)} مدخل</b></div>
    </div>
    ${buildUnifiedNexusSVG(snap)}
    <div class="us-g2">
      <div class="us-card">${buildSankeyCashFlowSVG(sim)}</div>
      <div class="us-card">${buildHeatmapSVG(tbl)}</div>
    </div>
    <div class="us-g2">
      <div class="us-card">${buildKnowledgeGraphSVG(rec.db)}</div>
      <div class="us-card">
        <div style="font-weight:800;font-size:12px;margin-bottom:6px">قواعد و استنادهای واقعی اعمال‌شده از دیتابیس بانک:</div>
        <ul style="margin:0 0 8px;padding-right:18px;font-size:11px;line-height:1.8">${rec.rulesApplied.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
        ${rec.db.docHits.slice(0,3).map(d=>`<div class="us-cite"><b>${esc(d.title)}</b>${d.pageNo?` <span style="color:#0F766E">(صفحه ${toFa(d.pageNo)})</span>`:''}<div style="color:#475569;margin-top:2px">${esc(d.snippet)}</div></div>`).join('')}
        ${!rec.db.docHits.length && rec.db.kbSummary ? `<div class="us-cite"><b>خلاصه BankingKB:</b> ${esc(rec.db.kbSummary)}</div>` : ''}
      </div>
    </div>`;

    const qIn = sec.querySelector('#usQ');
    if(qIn) qIn.oninput = () => { studioQuery = qIn.value; };
    sec.querySelectorAll('.us-chip').forEach(ch => { ch.onclick = () => { studioQuery = samples[+ch.dataset.us]; lastRec = recommendCircularFromDB(studioQuery, scState && scState.profile, activeParams); renderStudio(); }; });
    const runBtn = sec.querySelector('#usRun');
    if(runBtn) runBtn.onclick = () => { studioQuery = qIn ? qIn.value : studioQuery; lastRec = recommendCircularFromDB(studioQuery, scState && scState.profile, activeParams); renderStudio(); notify('پیشنهاد هوشمند از دیتابیس واقعی به‌روز شد ✨'); };
    const apBtn = sec.querySelector('#usApplyBoth');
    if(apBtn) apBtn.onclick = () => {
      if(caUI && typeof caUI.setParams === 'function') caUI.setParams(rec.recommendedParams);
      pushCircularIntoScenario();
    };
    const plBtn = sec.querySelector('#usPullSc');
    if(plBtn) plBtn.onclick = () => {
      if(scUI && scUI.getState){
        const st = scUI.getState();
        studioQuery = `بسته بهینه برای ${st.name || 'مشتری'} (${st.profile ? st.profile.sector : 'production'})`;
        lastRec = recommendCircularFromDB(studioQuery, st.profile, activeParams);
        renderStudio();
        notify('پرونده از سناریوساز خوانده و تحلیل شد ↙');
      }
    };
    const bcBtn = sec.querySelector('#usOpenBci');
    if(bcBtn) bcBtn.onclick = () => goView('bci', true);
    const prBtn = sec.querySelector('#usPrintPdf');
    if(prBtn) prBtn.onclick = () => printStudioPDF();
  }

  function printStudioPDF(){
    const rec = lastRec || recommendCircularFromDB(studioQuery, null, null);
    const CE = getCE();
    const tbl = CE ? CE.buildCircularTable(rec.recommendedParams) : null;
    const snap = { totalDocs: rec.db.stats.totalDocs, totalEntries: rec.db.stats.totalEntries, ftp: rec.recommendedParams.ftpRatePct, raroc: rec.sim ? rec.sim.bank.raroc : 0, custScore: rec.sim ? rec.sim.customer.score : 0, scNodes: 0, dscr: 1.25 };
    let pa = document.getElementById('usPrintArea');
    if(!pa){ pa = document.createElement('div'); pa.id = 'usPrintArea'; document.body.appendChild(pa); }
    pa.innerHTML = `<h2 style="color:#0f172a;border-bottom:2px solid #0F766E;padding-bottom:6px;margin:0 0 8px">گزارش یکپارچه بخشنامه‌ساز و سناریوساز — ${esc(rec.recommendedParams.title || '')}</h2>` +
      buildUnifiedNexusSVG(snap) + buildSankeyCashFlowSVG(rec.sim) +
      `<div style="page-break-before:always">${buildHeatmapSVG(tbl)}${buildKnowledgeGraphSVG(rec.db)}<pre style="white-space:pre-wrap;font-size:10px;line-height:1.75;border:1px solid #cbd5e1;padding:10px;border-radius:8px">${esc(rec.rulesApplied.join('\n'))}</pre></div>`;
    let orient = document.getElementById('usPageOrient');
    if(!orient){ orient = document.createElement('style'); orient.id = 'usPageOrient'; orient.textContent = '@page{size:A4 landscape;margin:8mm}'; document.head.appendChild(orient); }
    document.body.classList.add('us-printing');
    const clean = () => { document.body.classList.remove('us-printing'); const o = document.getElementById('usPageOrient'); if(o) o.remove(); window.removeEventListener('afterprint', clean); };
    window.addEventListener('afterprint', clean);
    setTimeout(() => { try { if(typeof window.print === 'function') window.print(); } catch(e){} setTimeout(clean, 15000); }, 80);
  }

  document.addEventListener('keydown', e => {
    if(e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyU' || String(e.key || '').toLowerCase() === 'u')){
      e.preventDefault(); goView('studio', true);
    }
  }, true);

  renderStudio();

  root.UnifiedStudioUI = {
    version: '1.0.0', renderStudio, printStudioPDF,
    pushCircularIntoScenario, pullScenarioIntoCircular
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
