/*! CircularAI v1.0.0 — 100% Offline Quantitative AI & Advisory Engine for Credit Circular Design
 *  Companion to CircularEngine v1.0.0 (lib/circular_architect.js)
 *  Zero external dependencies. Seeded deterministic PRNG for auditable simulations.
 *  Copyright/Context: Bank Shahr Credit Advisory & ALM Suite (Persian RTL)
 */
(function(root){
  'use strict';

  const CE = (typeof module !== 'undefined' && module.exports)
    ? require('./circular_architect.js')
    : root.CircularEngine;
  if(!CE) throw new Error('CircularAI requires CircularEngine (lib/circular_architect.js)');

  // ---------- Helpers: Persian normalization, numbers, PRNG, SVG RTL safety ----------
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const toEnDigits = s => String(s == null ? '' : s)
    .replace(/[۰-۹]/g, d => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)));
  const normFa = s => toEnDigits(s)
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/أ|إ|آ/g, 'ا')
    .replace(/[\u200c\u200d\u200e\u200f]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  const toFa = s => String(s == null ? '' : s).replace(/\d/g, d => FA_DIGITS[+d]);
  const round = (v, d = 2) => { const p = Math.pow(10, d); return Math.round((Number(v) || 0) * p) / p; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (v, d = 1) => toFa(Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const pct = (v, d = 1) => toFa(round(v, d)) + '٪';
  const bn = v => toFa(round(v, 2)) + ' م.ر';
  const rt = s => '\u202B' + String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\u202C';
  const clone = o => JSON.parse(JSON.stringify(o));

  // Deterministic Mulberry32 PRNG (fully reproducible for committee audits & tests)
  function mulberry32(seed){
    let a = (seed >>> 0) || 14050101;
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
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }
  function quantile(sorted, q){
    if(!sorted.length) return 0;
    const pos = (sorted.length - 1) * clamp(q, 0, 1);
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    if(lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }

  // Persian/Unicode-safe boundary helper (never uses JS \b on Persian tokens!)
  function matchNumAfter(text, keywords){
    for(const kw of keywords){
      const re = new RegExp('(?:' + kw + ')\\s*(?:=|به|حدود|تا|روی|در)?\\s*(\\d+(?:[./٫]\\d+)?)', 'i');
      const m = text.match(re);
      if(m) return parseFloat(m[1].replace('٫', '.').replace('/', '.'));
    }
    return null;
  }
  function matchNumBefore(text, units){
    for(const u of units){
      const re = new RegExp('(\\d+(?:[./٫]\\d+)?)\\s*(?:' + u + ')(?=$|[\\s،,.;؛؟!()—-])', 'i');
      const m = text.match(re);
      if(m) return parseFloat(m[1].replace('٫', '.').replace('/', '.'));
    }
    return null;
  }
  function hasAny(text, phrases){
    return phrases.some(p => {
      const re = new RegExp('(?:^|[\\s،,.;؛؟!(])(?:' + p + ')(?=$|[\\s،,.;؛؟!)])', 'i');
      return re.test(text);
    });
  }

  // ==================== ۱. مفسر زبان طبیعی فارسی به پارامتر بخشنامه ====================
  function parseNaturalCircular(query, baseParams){
    const raw = String(query || '').trim();
    const t = normFa(raw);
    const patch = {};
    const explanations = [];
    const actions = [];

    if(!t) return { query: raw, patch, explanations, actions, confidence: 0 };

    // Zero-deposit detection
    if(hasAny(t, ['بدون سپرده', 'بی سپرده', 'بی معدل', 'بدون معدل', 'صفر برابر', '۰ برابر', '0 برابر', '0×', '0x'])){
      patch.multiplier = 0; patch.baseDeposit = 0; patch.holdMonths = 0;
      explanations.push('تشخیص بسته بی‌سپرده / بی‌معدل (ضریب ۰×، دوره انتظار ۰ ماه)');
    } else {
      const mult = matchNumBefore(t, ['برابر', '×', 'x']) ?? matchNumAfter(t, ['ضریب']);
      if(mult !== null && mult >= 0 && mult <= 12){
        patch.multiplier = round(mult, 2);
        if(mult === 0){ patch.baseDeposit = 0; patch.holdMonths = 0; }
        explanations.push(`ضریب تسهیلات: ${toFa(patch.multiplier)}×`);
      }
    }

    // Loan amount (for zero-deposit or deposit sizing — handles both میلیارد and colloquial میلیاردی / همتی)
    const amt = matchNumBefore(t, ['میلیارد\\s*تومانی?', 'میلیارد\\s*ریالی?', 'م\\.ر', 'همتی?', 'میلیاردی?']) ?? matchNumAfter(t, ['سقف\\s*وام', 'مبلغ\\s*وام', 'مبلغ']);
    if(amt !== null && amt > 0){
      const isHemmat = /همت/.test(t);
      const val = isHemmat ? amt * 1000 : amt;
      if(patch.multiplier === 0 || (baseParams && baseParams.multiplier === 0 && !('multiplier' in patch))){
        patch.fixedLoanNoDep = round(val, 1);
        explanations.push(`سقف تسهیلات بی‌معدل: ${bn(patch.fixedLoanNoDep)}`);
      } else {
        patch.baseDeposit = round(val, 1);
        explanations.push(`معدل سپرده مبنا: ${bn(patch.baseDeposit)}`);
      }
    }

    // Deposit hold months
    const holdM = matchNumAfter(t, ['رسوب', 'انتظار', 'خواب\\s*سپرده', 'ماندگاری\\s*اولیه'])
      ?? (function(){ const m = t.match(/(\d+)\s*ماهه?\s*(?:رسوب|انتظار|خواب)/); return m ? +m[1] : null; })();
    if(holdM !== null && holdM >= 0 && holdM <= 36){
      patch.holdMonths = Math.round(holdM);
      explanations.push(`دوره انتظار/رسوب: ${toFa(patch.holdMonths)} ماه`);
    }

    // Grace period
    const graceM = matchNumAfter(t, ['تنفس', 'دوره\\s*تنفس', 'امحال'])
      ?? (function(){ const m = t.match(/(\d+)\s*ماهه?\s*تنفس/); return m ? +m[1] : null; })();
    if(graceM !== null && graceM >= 0 && graceM <= 24){
      patch.graceMonths = Math.round(graceM);
      explanations.push(`دوره تنفس: ${toFa(patch.graceMonths)} ماه`);
    }

    // Repayment term
    let repayM = matchNumAfter(t, ['بازپرداخت', 'اقساط', 'مدت\\s*وام']);
    if(repayM === null){
      const yMatch = t.match(/(\d+)\s*ساله(?=$|[\s،,.;؛؟!])/);
      if(yMatch) repayM = +yMatch[1] * 12;
      else {
        const allM = [...t.matchAll(/(\d+)\s*ماهه?(?=$|[\s،,.;؛؟!])/g)].map(x => +x[1]);
        const cands = allM.filter(x => x !== patch.holdMonths && x !== patch.graceMonths && x >= 3 && x <= 120);
        if(cands.length) repayM = Math.max(...cands);
      }
    }
    if(repayM !== null && repayM >= 1 && repayM <= 120){
      patch.repayMonths = Math.round(repayM);
      explanations.push(`مدت بازپرداخت: ${toFa(patch.repayMonths)} ماه`);
    }

    // Repayment mode
    if(hasAny(t, ['پلکانی', 'تورمی', 'افزایشی', 'گرادیان'])){
      patch.repayMode = 'grad_arith';
      patch.gradStepPct = Math.max(8, patch.gradStepPct || 15);
      explanations.push('الگوی بازپرداخت: پلکانی افزایشی (ضد تورم)');
    } else if(hasAny(t, ['فصلی', 'سه ماهه', '۳ ماهه', '3 ماهه'])){
      patch.repayMode = 'seasonal';
      explanations.push('الگوی بازپرداخت: فصلی (هر ۳ ماه)');
    } else if(hasAny(t, ['یکجا', 'سررسید', 'مضاربه', 'بالنی', 'بلت'])){
      patch.repayMode = 'bullet';
      explanations.push('الگوی بازپرداخت: یکجا در سررسید (مضاربه/بالنی)');
    } else if(hasAny(t, ['مساوی', 'یکنواخت', 'قسط ثابت'])){
      patch.repayMode = 'equal_inst';
      explanations.push('الگوی بازپرداخت: اقساط مساوی (A/P)');
    }

    // Rates & percentages
    const infl = matchNumAfter(t, ['تورم']);
    if(infl !== null && infl >= 0 && infl <= 120){ patch.inflationPct = round(infl, 1); explanations.push(`تورم سالانه: ${pct(patch.inflationPct)}`); }

    const loanR = matchNumAfter(t, ['نرخ\\s*وام', 'نرخ\\s*تسهیلات', 'نرخ\\s*سود\\s*وام', 'نرخ\\s*سود', 'نرخ']);
    if(loanR !== null && loanR >= 0 && loanR <= 60 && loanR !== patch.inflationPct){
      patch.loanRatePct = round(loanR, 2);
      explanations.push(`نرخ سود وام: ${pct(patch.loanRatePct)}`);
    }

    const depR = matchNumAfter(t, ['سود\\s*سپرده', 'نرخ\\s*سپرده']);
    if(depR !== null && depR >= 0 && depR <= 35){ patch.depositRatePct = round(depR, 2); explanations.push(`نرخ سود سپرده: ${pct(patch.depositRatePct)}`); }

    const ftp = matchNumAfter(t, ['ftp', 'اف تی پی', 'هزینه\\s*پول', 'نرخ\\s*انتقال']);
    if(ftp !== null && ftp >= 5 && ftp <= 60){ patch.ftpRatePct = round(ftp, 2); explanations.push(`نرخ FTP بانک: ${pct(patch.ftpRatePct)}`); }

    const feeU = matchNumAfter(t, ['کارمزد\\s*اول', 'کارمزد\\s*افتتاح', 'کارمزد\\s*تخصیص', 'کارمزد']);
    if(feeU !== null && feeU >= 0 && feeU <= 25){ patch.feeUpfrontPct = round(feeU, 2); explanations.push(`کارمزد ابتدای قرارداد: ${pct(patch.feeUpfrontPct)}`); }

    const ret = matchNumAfter(t, ['ماندگاری', 'رسوب\\s*حین', 'نگهداری\\s*سپرده', 'بلوکه']);
    if(ret !== null && ret >= 0 && ret <= 100){ patch.retentionDuringLoanPct = round(ret, 1); explanations.push(`ماندگاری رسوب حین بازپرداخت: ${pct(patch.retentionDuringLoanPct)}`); }

    const hurdle = matchNumAfter(t, ['raroc', 'راروک', 'هدف\\s*سودآوری', 'نرخ\\s*هدف', 'حداقل\\s*بازده']);
    if(hurdle !== null && hurdle >= 5 && hurdle <= 150){ patch.hurdlePct = round(hurdle, 1); explanations.push(`نرخ هدف RAROC: ${pct(patch.hurdlePct)}`); }

    const pd = matchNumAfter(t, ['pd', 'احتمال\\s*نکول', 'نکول']);
    if(pd !== null && pd >= 0 && pd <= 40){ patch.pdPct = round(pd, 2); explanations.push(`احتمال نکول PD: ${pct(patch.pdPct)}`); }

    const rrr = matchNumAfter(t, ['سپرده\\s*قانونی', 'rrr', 'ذخیره\\s*قانونی']);
    if(rrr !== null && rrr >= 0 && rrr <= 40){ patch.rrrPct = round(rrr, 1); explanations.push(`سپرده قانونی RRR: ${pct(patch.rrrPct)}`); }

    // Smart qualitative flags
    if(hasAny(t, ['بند ۲۴', 'بند 24', 'ماده ۲۴', 'سقف ۴ برابر', 'سقف 4 برابر'])){
      patch.clause24Cap = true; explanations.push('فعال‌سازی محدودیت بند ۲۴ (سقف ۴× بالای ۱۰ م.ر)');
    }
    if(hasAny(t, ['زنجیره تامین', 'زنجیره', 'اوراق گام', 'تامین مالی'])){
      patch.title = 'بخشنامه تأمین مالی زنجیره تأمین (طراحی AI)';
      patch.pdPct = patch.pdPct ?? 0.9;
      patch.feeUpfrontPct = patch.feeUpfrontPct ?? 2.5;
      actions.push('apply_supply_chain');
      explanations.push('پیشنهاد ریسک پایین زنجیره تأمین (PD≈۰.۹٪ و کارمزد ۲.۵٪)');
    }
    if(hasAny(t, ['پربازده', 'سودآور', 'حداکثر سود', 'بهینه کن', 'بهینه سازی', 'بهترین بسته'])){
      actions.push('run_evolve');
      explanations.push('پیشنهاد اجرای الگوریتم ژنتیک برای بیشینه‌سازی سودآوری');
    }
    if(hasAny(t, ['استرس', 'تست استرس', 'بحران'])){ actions.push('run_stress'); }
    if(hasAny(t, ['مونت کارلو', 'احتمال', 'ریسک عددی', 'var'])){ actions.push('run_mc'); }

    const keys = Object.keys(patch).length;
    const confidence = keys ? Math.min(98, 42 + keys * 10) : 15;
    return { query: raw, patch, explanations, actions, confidence };
  }

  // ==================== ۲. بهینه‌ساز هدف‌محور چندمعیاره (Goal-Seeking Solver) ====================
  function solveGoalCircular(baseParams, goal, opts){
    const o = Object.assign({ minCust: 45, maxFeeUp: 8, maxRet: 65, cbiLoanCap: 23 }, opts || {});
    const gMode = goal || 'win_win';
    const hurdle = Math.max(5, Number(baseParams.hurdlePct) || 25);

    const mults = gMode === 'zero_dep_profit' ? [0] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6];
    const holds = gMode === 'zero_dep_profit' ? [0] : [0, 3, 6, 9, 12];
    const repays = gMode === 'zero_dep_profit' ? [6, 9, 12, 18, 24, 30, 36] : [6, 12, 18, 24, 36];
    const fees = (gMode === 'zero_dep_profit' ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1.5, 3, 4.5, 6, o.maxFeeUp]).filter((v, i, a) => v <= o.maxFeeUp && a.indexOf(v) === i);
    const feeMs = gMode === 'zero_dep_profit' ? [0, 0.15, 0.3, 0.45] : [Number(baseParams.feeMonthlyPct) || 0];
    const rets = gMode === 'zero_dep_profit' ? [0] : [0, 20, 35, 50].filter(v => v <= o.maxRet);

    const cands = [];
    for(const m of mults){
      for(const k of holds){
        if(m > 0 && k === 0) continue;
        if(m === 0 && k > 0) continue;
        for(const n of repays){
          for(const f of fees){
            for(const fm of feeMs){
              for(const r of rets){
                const p = clone(baseParams);
                p.multiplier = m;
                p.holdMonths = k;
                p.repayMonths = n;
                p.feeUpfrontPct = f;
                p.feeMonthlyPct = fm;
                p.retentionDuringLoanPct = r;
                p.loanRatePct = Math.min(p.loanRatePct, o.cbiLoanCap);
                if(m === 0){ p.baseDeposit = 0; p.fixedLoanNoDep = Math.max(10, baseParams.fixedLoanNoDep || 30); }
                else { p.baseDeposit = Math.max(5, baseParams.baseDeposit || 20); }
                const sim = CE.simulateScheme(p);
                const raroc = sim.bank.raroc;
                const cust = sim.customer.score;
                let feasible = true, score = -1e9;
                if(gMode === 'max_raroc'){
                  feasible = cust >= o.minCust && sim.bank.npv > -0.05;
                  score = feasible ? raroc * 1.15 + sim.bank.eva * 8 + cust * 0.25 : raroc * 0.2 - 500;
                } else if(gMode === 'max_attract'){
                  feasible = raroc >= hurdle && sim.bank.npv >= 0;
                  score = feasible ? cust * 1.4 + raroc * 0.15 : cust * 0.2 - 500;
                } else if(gMode === 'zero_dep_profit'){
                  feasible = raroc >= hurdle && cust >= 40;
                  score = (raroc >= hurdle ? 200 : 0) + raroc * 0.8 + cust * 0.7 + sim.bank.npv * 15;
                } else { // win_win
                  feasible = raroc >= hurdle && cust >= o.minCust;
                  const rNorm = clamp((raroc / Math.max(hurdle, 1)) * 55, -20, 100);
                  score = (feasible ? 180 : 0) + 0.52 * rNorm + 0.48 * cust + (sim.winWin ? 25 : 0);
                }
                cands.push({
                  label: m === 0 ? `بی‌سپرده / ${toFa(n)}م` : `${toFa(m)}× / ${toFa(k)}م / ${toFa(n)}م`,
                  params: p, raroc: sim.bank.raroc, npv: sim.bank.npv, eva: sim.bank.eva,
                  custScore: cust, winWin: sim.winWin, feasible, score: round(score, 2)
                });
              }
            }
          }
        }
      }
    }
    cands.sort((a, b) => b.score - a.score);
    const best = cands[0];
    const diverse = [];
    for(const c of cands){
      if(diverse.length >= 4) break;
      if(!diverse.some(d => d.params.multiplier === c.params.multiplier && d.params.repayMonths === c.params.repayMonths)){
        diverse.push(c);
      }
    }
    return {
      goal: gMode, evaluated: cands.length, best, alternatives: diverse,
      feasibleCount: cands.filter(c => c.feasible).length,
      bindingConstraint: best.feasible ? 'همه قیود رگولاتوری و RAROC رعایت شد' : 'به دلیل محدودیت سقف ۲۳٪ یا FTP بالا، هیچ نقطه همزمان یافت نشد — کارمزد/ماندگاری را بازتر کنید'
    };
  }

  // ==================== ۳. الگوریتم ژنتیک هوشمند (Evolutionary Optimizer) ====================
  function evolveOptimalSchemes(baseParams, opts){
    const o = Object.assign({ popSize: 36, generations: 18, seed: 1405, targetCust: 55, maxLoanRate: 23, allowZeroDep: true }, opts || {});
    const rng = mulberry32(o.seed);
    const hurdle = Math.max(5, Number(baseParams.hurdlePct) || 25);

    const randGene = () => {
      const zero = o.allowZeroDep && rng() < 0.14;
      return {
        multiplier: zero ? 0 : round(0.5 + rng() * 5.5, 2),
        holdMonths: zero ? 0 : Math.round(2 + rng() * 10),
        repayMonths: Math.round(6 + rng() * 36),
        feeUpfrontPct: round(rng() * 6.5, 2),
        feeMonthlyPct: round(rng() * 0.45, 2),
        retentionDuringLoanPct: zero ? 0 : round(rng() * 60, 0),
        depositRatePct: round(rng() * 10, 1),
        graceMonths: Math.round(rng() * 4),
        gradStepPct: round(rng() * 20, 0)
      };
    };

    const toParams = g => {
      const p = clone(baseParams);
      p.multiplier = g.multiplier < 0.25 ? 0 : round(g.multiplier, 2);
      p.holdMonths = p.multiplier === 0 ? 0 : Math.round(clamp(g.holdMonths, 1, 18));
      p.repayMonths = Math.round(clamp(g.repayMonths, 6, 60));
      p.feeUpfrontPct = round(clamp(g.feeUpfrontPct, 0, 8), 2);
      p.feeMonthlyPct = round(clamp(g.feeMonthlyPct, 0, 0.6), 2);
      p.retentionDuringLoanPct = p.multiplier === 0 ? 0 : round(clamp(g.retentionDuringLoanPct, 0, 70), 0);
      p.depositRatePct = round(clamp(g.depositRatePct, 0, 14), 1);
      p.graceMonths = Math.round(clamp(g.graceMonths, 0, 6));
      p.gradStepPct = round(clamp(g.gradStepPct, 0, 25), 0);
      p.repayMode = p.gradStepPct >= 8 ? 'grad_arith' : 'equal_inst';
      p.loanRatePct = Math.min(p.loanRatePct, o.maxLoanRate);
      if(p.multiplier === 0){ p.baseDeposit = 0; p.fixedLoanNoDep = Math.max(15, baseParams.fixedLoanNoDep || 30); }
      else { p.baseDeposit = Math.max(5, baseParams.baseDeposit || 20); }
      return p;
    };

    const evalGenome = g => {
      const p = toParams(g);
      const s = CE.simulateScheme(p);
      const r = s.bank.raroc;
      const c = s.customer.score;
      const npv = s.bank.npv;
      const penR = r < hurdle ? (hurdle - r) * 2.2 : 0;
      const penC = c < o.targetCust ? (o.targetCust - c) * 2.0 : 0;
      const penN = npv < 0 ? Math.abs(npv) * 18 : 0;
      const bonus = s.winWin ? 30 : 0;
      // Diminishing reward on extreme RAROC so optimizer seeks balanced win-win
      const rEff = Math.min(r, hurdle * 2.6);
      const fitness = rEff * 0.95 + c * 0.9 + Math.max(-5, Math.min(5, npv)) * 4 + bonus - penR - penC - penN;
      return { gene: g, params: p, sim: s, fitness: round(fitness, 2), raroc: r, custScore: c, npv, eva: s.bank.eva, winWin: s.winWin };
    };

    const mutate = g => {
      const ng = Object.assign({}, g);
      const keys = Object.keys(ng);
      const k = keys[Math.floor(rng() * keys.length)];
      if(k === 'multiplier') ng[k] = clamp(ng[k] + gaussian(rng) * 0.9, o.allowZeroDep ? 0 : 0.5, 6.5);
      else if(k === 'holdMonths') ng[k] = clamp(ng[k] + gaussian(rng) * 2.2, 0, 18);
      else if(k === 'repayMonths') ng[k] = clamp(ng[k] + gaussian(rng) * 6, 6, 60);
      else if(k === 'feeUpfrontPct') ng[k] = clamp(ng[k] + gaussian(rng) * 1.1, 0, 8);
      else if(k === 'feeMonthlyPct') ng[k] = clamp(ng[k] + gaussian(rng) * 0.1, 0, 0.6);
      else if(k === 'retentionDuringLoanPct') ng[k] = clamp(ng[k] + gaussian(rng) * 12, 0, 70);
      else if(k === 'depositRatePct') ng[k] = clamp(ng[k] + gaussian(rng) * 2.5, 0, 14);
      else if(k === 'graceMonths') ng[k] = clamp(ng[k] + gaussian(rng) * 1.3, 0, 6);
      else if(k === 'gradStepPct') ng[k] = clamp(ng[k] + gaussian(rng) * 5, 0, 25);
      return ng;
    };

    const cross = (a, b) => {
      const child = {};
      for(const k of Object.keys(a)) child[k] = rng() < 0.5 ? a[k] : b[k];
      return child;
    };

    let pop = Array.from({ length: o.popSize }, randGene).map(evalGenome);
    const history = [];
    for(let gen = 0; gen < o.generations; gen++){
      pop.sort((a, b) => b.fitness - a.fitness);
      const best = pop[0];
      const avgFit = pop.reduce((s, x) => s + x.fitness, 0) / pop.length;
      history.push({ gen: gen + 1, bestFit: best.fitness, avgFit: round(avgFit, 2), bestRAROC: best.raroc, bestCust: best.custScore });
      const next = pop.slice(0, 6).map(x => x.gene); // elitism top-6
      while(next.length < o.popSize){
        const p1 = pop[Math.floor(rng() * Math.min(14, pop.length))].gene;
        const p2 = pop[Math.floor(rng() * Math.min(18, pop.length))].gene;
        let ch = cross(p1, p2);
        if(rng() < 0.65) ch = mutate(ch);
        if(rng() < 0.25) ch = mutate(ch);
        next.push(ch);
      }
      pop = next.map(evalGenome);
    }
    pop.sort((a, b) => b.fitness - a.fitness);
    const hall = [];
    for(const item of pop){
      if(hall.length >= 5) break;
      const key = `${Math.round(item.params.multiplier)}_${Math.round(item.params.repayMonths/6)}`;
      if(!hall.some(h => `${Math.round(h.params.multiplier)}_${Math.round(h.params.repayMonths/6)}` === key)){
        hall.push({
          rank: hall.length + 1, fitness: item.fitness, raroc: item.raroc, npv: item.npv, eva: item.eva,
          custScore: item.custScore, winWin: item.winWin, params: item.params,
          label: item.params.multiplier === 0 ? `بی‌سپرده / ${toFa(item.params.repayMonths)}م` : `${toFa(item.params.multiplier)}× / ${toFa(item.params.holdMonths)}م / ${toFa(item.params.repayMonths)}م`
        });
      }
    }
    return { seed: o.seed, generations: o.generations, popSize: o.popSize, champion: hall[0], hallOfFame: hall, history };
  }

  // ==================== ۴. شبیه‌سازی مونت‌کارلو (Monte Carlo Risk Engine) ====================
  function runMonteCarlo(baseParams, opts){
    const o = Object.assign({ trials: 1000, seed: 2026, sdInfl: 6, sdFtp: 3.5, sdPdRel: 0.45, sdLgd: 8, sdRet: 10 }, opts || {});
    const N = clamp(Math.round(o.trials), 200, 5000);
    const rng = mulberry32(o.seed);
    const hurdle = Number(baseParams.hurdlePct) || 25;

    const rarocs = [], npvs = [];
    let okRaroc = 0, okNpv = 0, okWinWin = 0;

    for(let i = 0; i < N; i++){
      const p = clone(baseParams);
      p.inflationPct = clamp(p.inflationPct + gaussian(rng) * o.sdInfl, 5, 110);
      p.ftpRatePct = clamp(p.ftpRatePct + gaussian(rng) * o.sdFtp, 10, 65);
      // Right-skewed PD credit shock
      const pdShock = Math.exp(gaussian(rng) * o.sdPdRel - 0.5 * o.sdPdRel * o.sdPdRel);
      p.pdPct = clamp(Math.max(0.2, p.pdPct) * pdShock, 0.1, 35);
      p.lgdPct = clamp(p.lgdPct + gaussian(rng) * o.sdLgd, 5, 90);
      if(p.retentionDuringLoanPct > 0){
        p.retentionDuringLoanPct = clamp(p.retentionDuringLoanPct + gaussian(rng) * o.sdRet, 0, 95);
      }
      const s = CE.simulateScheme(p);
      rarocs.push(s.bank.raroc);
      npvs.push(s.bank.npv);
      if(s.bank.raroc >= hurdle) okRaroc++;
      if(s.bank.npv >= 0) okNpv++;
      if(s.winWin) okWinWin++;
    }

    const sr = rarocs.slice().sort((a, b) => a - b);
    const sn = npvs.slice().sort((a, b) => a - b);
    const meanR = rarocs.reduce((a, b) => a + b, 0) / N;
    const stdR = Math.sqrt(rarocs.reduce((a, b) => a + Math.pow(b - meanR, 2), 0) / N);
    const var95Idx = Math.max(0, Math.floor(N * 0.05));
    const var95R = sr[var95Idx];
    const cvar95R = sr.slice(0, Math.max(1, var95Idx)).reduce((a, b) => a + b, 0) / Math.max(1, var95Idx);
    const var95Npv = sn[var95Idx];

    // 16-bin histogram of RAROC
    const lo = sr[Math.floor(N * 0.01)], hi = sr[Math.min(N - 1, Math.floor(N * 0.99))];
    const span = Math.max(1, hi - lo);
    const binsN = 16;
    const step = span / binsN;
    const bins = Array.from({ length: binsN }, (_, idx) => ({ lo: round(lo + idx * step, 1), hi: round(lo + (idx + 1) * step, 1), count: 0 }));
    for(const v of rarocs){
      const bi = clamp(Math.floor((v - lo) / step), 0, binsN - 1);
      bins[bi].count++;
    }

    const probHurdle = round((okRaroc / N) * 100, 1);
    return {
      trials: N, seed: o.seed, hurdle,
      probRarocHurdle: probHurdle,
      probNpvPos: round((okNpv / N) * 100, 1),
      probWinWin: round((okWinWin / N) * 100, 1),
      meanRAROC: round(meanR, 2), stdRAROC: round(stdR, 2),
      p5: round(quantile(sr, 0.05), 2), p25: round(quantile(sr, 0.25), 2),
      p50: round(quantile(sr, 0.50), 2), p75: round(quantile(sr, 0.75), 2),
      p95: round(quantile(sr, 0.95), 2),
      var95RAROC: round(var95R, 2), cvar95RAROC: round(cvar95R, 2),
      var95NPV: round(var95Npv, 3),
      riskGrade: probHurdle >= 85 ? 'A+ (مقاوم)' : probHurdle >= 65 ? 'B (متوسط)' : probHurdle >= 45 ? 'C (حساس)' : 'D (پرریسک)',
      bins
    };
  }

  // ==================== ۵. مقایسه موازی ۳ استراتژی و رتبه‌بندی هوشمند ====================
  function compareStrategies(baseParams){
    const cur = clone(baseParams);
    const curSim = CE.simulateScheme(cur);

    const safeP = clone(baseParams);
    safeP.title = 'استراتژی محافظه‌کارانه (حداکثر سود و امنیت)';
    safeP.multiplier = safeP.multiplier === 0 ? 0 : Math.min(2, Math.max(1, safeP.multiplier));
    safeP.holdMonths = safeP.multiplier === 0 ? 0 : Math.max(6, safeP.holdMonths);
    safeP.repayMonths = Math.min(18, safeP.repayMonths);
    safeP.retentionDuringLoanPct = safeP.multiplier === 0 ? 0 : Math.max(40, safeP.retentionDuringLoanPct);
    safeP.feeUpfrontPct = Math.max(3, safeP.feeUpfrontPct);
    safeP.clause24Cap = true;

    const balGoal = solveGoalCircular(baseParams, 'win_win', { minCust: 55 });
    const balP = clone(balGoal.best.params);
    balP.title = 'استراتژی متعادل برد-برد (پیشنهاد AI)';

    const growP = clone(baseParams);
    growP.title = 'استراتژی تهاجمی جذب بازار و مشتری';
    growP.multiplier = growP.multiplier === 0 ? 0 : Math.min(5, Math.max(3, growP.multiplier + 1));
    growP.holdMonths = growP.multiplier === 0 ? 0 : Math.max(2, Math.min(4, growP.holdMonths));
    growP.repayMonths = Math.max(30, growP.repayMonths);
    growP.retentionDuringLoanPct = 0;
    growP.feeUpfrontPct = Math.min(1, growP.feeUpfrontPct);
    growP.repayMode = 'grad_arith';
    growP.gradStepPct = Math.max(12, growP.gradStepPct || 15);

    const pack = (id, name, color, p, simObj) => {
      const s = simObj || CE.simulateScheme(p);
      const rNorm = clamp(((s.bank.raroc + 10) / (Math.max(p.hurdlePct, 20) * 2.2)) * 100, 5, 100);
      const liqNorm = clamp(100 - Math.max(0, p.repayMonths - p.holdMonths) * 1.4 + p.retentionDuringLoanPct * 0.4, 10, 100);
      const riskNorm = clamp(100 - p.pdPct * 12 - (p.graceMonths * 5) + (p.retentionDuringLoanPct * 0.35), 10, 100);
      const inflNorm = clamp(100 - Math.max(0, s.customer.effRealRate + 10) * 1.8 + (p.repayMode === 'grad_arith' ? 15 : 0), 10, 100);
      return {
        id, name, color, params: p,
        raroc: s.bank.raroc, npv: s.bank.npv, npvReal: s.bank.npvReal, eva: s.bank.eva,
        irr: s.bank.irr, mirr: s.bank.mirr, custScore: s.customer.score,
        realCost: s.customer.effRealRate, winWin: s.winWin,
        radar: {
          profit: round(rNorm, 1),
          customer: round(s.customer.score, 1),
          liquidity: round(liqNorm, 1),
          safety: round(riskNorm, 1),
          inflation: round(inflNorm, 1)
        }
      };
    };

    const items = [
      pack('current', 'بسته فعلی', '#475569', cur, curSim),
      pack('safe', 'محافظه‌کارانه (Max RAROC)', '#0E8C6B', safeP),
      pack('balanced', 'متعادل برد-برد (AI)', '#1D4ED8', balP),
      pack('growth', 'تهاجمی جذب منابع', '#C9A24B', growP)
    ];
    return { items, winner: items.slice(1).sort((a, b) => (b.winWin - a.winWin) || (b.radar.profit + b.radar.customer) - (a.radar.profit + a.radar.customer))[0] };
  }

  // ==================== ۶. آزمایش استرس اقتصاد کلان (Macro Stress Suite) ====================
  function runMacroStressSuite(baseParams){
    const hurdle = Number(baseParams.hurdlePct) || 25;
    const scenarios = [
      { id: 'base', name: 'پایه (شرایط فعلی)', apply: p => p },
      { id: 'infl_ftp', name: 'جهش تورم (+۱۵٪) و FTP (+۶٪)', apply: p => { p.inflationPct += 15; p.ftpRatePct += 6; p.custOppRatePct += 8; return p; } },
      { id: 'credit', name: 'رکود و جهش نکول (PD×2.5، LGD+۱۵٪)', apply: p => { p.pdPct = clamp(p.pdPct * 2.5, 1, 35); p.lgdPct = clamp(p.lgdPct + 15, 10, 95); return p; } },
      { id: 'runoff', name: 'ریزش منابع (ماندگاری −۵۰٪، سود سپرده +۴٪)', apply: p => { p.retentionDuringLoanPct *= 0.5; p.depositRatePct += 4; p.rrrPct = Math.min(25, p.rrrPct + 3); return p; } },
      { id: 'stag', name: 'توفان کامل (ترکیبی شدید)', apply: p => { p.inflationPct += 18; p.ftpRatePct += 7; p.pdPct = clamp(p.pdPct * 2.2, 1, 35); p.lgdPct = clamp(p.lgdPct + 12, 10, 95); p.retentionDuringLoanPct *= 0.4; return p; } }
    ];
    const rows = scenarios.map(sc => {
      const p = sc.apply(clone(baseParams));
      const s = CE.simulateScheme(p);
      return {
        id: sc.id, name: sc.name,
        raroc: s.bank.raroc, npv: s.bank.npv, eva: s.bank.eva,
        custScore: s.customer.score, pass: s.bank.raroc >= hurdle * 0.65 && s.bank.npv > -2.5
      };
    });
    const worst = rows.reduce((a, b) => a.raroc < b.raroc ? a : b);
    const passes = rows.filter(r => r.pass).length;
    const grade = passes === 5 && worst.raroc >= hurdle ? 'AAA' : passes >= 4 ? 'AA' : passes === 3 ? 'A' : passes === 2 ? 'BBB' : 'Vulnerable';
    return { hurdle, rows, worst, passes, grade };
  }

  // ==================== ۷. تحلیل نقطه سر‌به‌سر و قیمت‌گذاری معکوس ====================
  function bisectSolve(fn, lo, hi, target){
    let fLo = fn(lo) - target, fHi = fn(hi) - target;
    if(fLo === 0) return round(lo, 2);
    if(fHi === 0) return round(hi, 2);
    if(fLo * fHi > 0) return null;
    for(let i = 0; i < 32; i++){
      const mid = (lo + hi) / 2;
      const fM = fn(mid) - target;
      if(Math.abs(fM) < 0.05) return round(mid, 2);
      if(fLo * fM <= 0){ hi = mid; fHi = fM; } else { lo = mid; fLo = fM; }
    }
    return round((lo + hi) / 2, 2);
  }
  function computeBreakEven(baseParams){
    const hurdle = Number(baseParams.hurdlePct) || 25;
    const rarocWith = (k, v) => { const p = clone(baseParams); p[k] = v; return CE.simulateScheme(p).bank.raroc; };
    const cur = CE.simulateScheme(baseParams).bank.raroc;
    return {
      baseRAROC: cur, hurdle,
      minLoanRate: bisectSolve(v => rarocWith('loanRatePct', v), 0, 55, hurdle),
      minFeeUpfront: bisectSolve(v => rarocWith('feeUpfrontPct', v), 0, 20, hurdle),
      minRetention: baseParams.multiplier > 0 ? bisectSolve(v => rarocWith('retentionDuringLoanPct', v), 0, 100, hurdle) : null,
      maxMultiplier: baseParams.baseDeposit > 0 ? bisectSolve(v => rarocWith('multiplier', v), 0.5, 10, hurdle) : null,
      maxPD: bisectSolve(v => rarocWith('pdPct', v), 0.1, 35, hurdle),
      minHoldMonths: baseParams.multiplier > 0 ? bisectSolve(v => { const p = clone(baseParams); p.holdMonths = Math.round(v); return CE.simulateScheme(p).bank.raroc; }, 1, 24, hurdle) : null
    };
  }

  // ==================== ۸. ممیز هوشمند انطباق و ریسک (۹ کنترل + Auto-Fix) ====================
  function auditCircularCompliance(baseParams){
    const sim = CE.simulateScheme(baseParams);
    const be = computeBreakEven(baseParams);
    const checks = [];
    const add = (id, title, status, detail, fixPatch) => checks.push({ id, title, status, detail, fixPatch: fixPatch || null });

    // 1. CBI interest cap
    add('cbi_rate', 'سقف نرخ سود مصوب شورای پول و اعتبار (۲۳٪)',
      baseParams.loanRatePct <= 23 ? 'pass' : 'fail',
      baseParams.loanRatePct <= 23 ? `نرخ اسمی ${pct(baseParams.loanRatePct)} منطبق با سقف ۲۳٪ است.` : `نرخ اسمی ${pct(baseParams.loanRatePct)} بالاتر از سقف ۲۳٪ است؛ ریسک رد ناظر/بانک مرکزی.`,
      baseParams.loanRatePct > 23 ? { loanRatePct: 23 } : null);

    // 2. Clause 24 Bank Shahr 4x cap
    const rawL = baseParams.baseDeposit * baseParams.multiplier;
    const c24Viol = baseParams.baseDeposit > 0 && baseParams.multiplier > 4 && rawL > 10 && !baseParams.clause24Cap;
    add('clause24', 'محدودیت بند ۲۴ (سقف ۴× برای مبالغ بالای ۱۰ م.ر)',
      c24Viol ? 'warn' : 'pass',
      c24Viol ? `مبلغ خام ${bn(rawL)} و ضریب ${toFa(baseParams.multiplier)}× بدون قفل بند ۲۴ است.` : 'قید بند ۲۴ رعایت شده یا مشمول سقف نمی‌شود.',
      c24Viol ? { clause24Cap: true } : null);

    // 3. RAROC profitability gate
    add('alm_raroc', 'آستانه سودآوری کمیته ALM (RAROC ≥ هدف)',
      sim.bank.raroc >= baseParams.hurdlePct ? 'pass' : (sim.bank.raroc >= baseParams.hurdlePct * 0.7 ? 'warn' : 'fail'),
      `RAROC فعلی ${pct(sim.bank.raroc)} در برابر هدف ${pct(baseParams.hurdlePct)}.${be.minFeeUpfront != null ? ` (کارمزد سر‌به‌سر: ${pct(be.minFeeUpfront)})` : ''}`,
      sim.bank.raroc < baseParams.hurdlePct && be.minFeeUpfront != null && be.minFeeUpfront <= 7 ? { feeUpfrontPct: Math.min(7, round(be.minFeeUpfront + 0.5, 1)) } :
        (sim.bank.raroc < baseParams.hurdlePct && baseParams.multiplier > 0 ? { retentionDuringLoanPct: Math.min(60, Math.max(35, baseParams.retentionDuringLoanPct + 20)) } : null));

    // 4. NPV positive economic value
    add('npv_gate', 'ارزش فعلی خالص اقتصادی (NPV ≥ ۰)',
      sim.bank.npv >= 0 ? 'pass' : 'fail',
      sim.bank.npv >= 0 ? `NPV اسمی مثبت (${bn(sim.bank.npv)}) و ارزش‌آفرین است.` : `NPV منفی (${bn(sim.bank.npv)})؛ طرح در نرخ هدف ارزش می‌سوزاند.`,
      null);

    // 5. Liquidity / Maturity Gap
    const gap = baseParams.repayMonths - baseParams.holdMonths;
    add('liq_gap', 'شکاف سررسید نقدینگی (LCR/NSFR)',
      gap <= 24 ? 'pass' : gap <= 36 ? 'warn' : 'fail',
      `شکاف زمانی بازپرداخت منهای انتظار: ${toFa(gap)} ماه${gap > 36 ? ' (فشار بالا بر نسبت NSFR)' : ''}.`,
      gap > 36 ? { repayMonths: Math.max(18, baseParams.holdMonths + 24) } : null);

    // 6. Fee / APR regulatory fairness
    const feeExcess = baseParams.feeUpfrontPct > 6 || (baseParams.feeMonthlyPct || 0) > 0.5;
    add('apr_fair', 'عدالت کارمزد و ریسک شکایت مشتری',
      !feeExcess ? 'pass' : 'warn',
      !feeExcess ? `کارمزد اول ${pct(baseParams.feeUpfrontPct)} در بازه متعارف است.` : `کارمزد بالا ممکن است باعث افزایش نرخ مؤثر (APR) و واکنش ناظر شود.`,
      feeExcess ? { feeUpfrontPct: 4.5, feeMonthlyPct: 0.25 } : null);

    // 7. Customer attractiveness & Fisher real rate
    add('cust_win', 'جذابیت واقعی مشتری (معادله فیشر)',
      sim.customer.score >= 60 ? 'pass' : sim.customer.score >= 45 ? 'warn' : 'fail',
      `امتیاز مشتری ${toFa(sim.customer.score)}/۱۰۰ | نرخ واقعی فیشر: ${pct(sim.customer.effRealRate)}.`,
      sim.customer.score < 50 ? { repayMode: 'grad_arith', gradStepPct: 12 } : null);

    // 8. Grace period credit risk
    const gRatio = baseParams.graceMonths / Math.max(1, baseParams.repayMonths);
    add('grace_risk', 'نسبت دوره تنفس به کل بازپرداخت',
      gRatio <= 0.2 ? 'pass' : gRatio <= 0.35 ? 'warn' : 'fail',
      `دوره تنفس ${toFa(baseParams.graceMonths)} ماه (${pct(gRatio * 100)} از مدت بازپرداخت).`,
      gRatio > 0.35 ? { graceMonths: Math.max(0, Math.floor(baseParams.repayMonths * 0.15)) } : null);

    // 9. Live link to BankingKB / AvgCoefAdvisor if loaded
    const kb = root.BankingKB || (typeof BankingKB !== 'undefined' ? BankingKB : null);
    let kbNote = 'اتصال آفلاین آماده است؛ در محیط کامل با BankingKB غنی می‌شود.';
    if(kb && typeof kb.answerQuery === 'function'){
      try {
        const res = kb.answerQuery(baseParams.multiplier === 0 ? 'ماده ۲۴ سقف تسهیلات' : 'میانگین حساب ضریب ماده ۲۴');
        const cite = res && res.citations && res.citations[0] ? (res.citations[0].title || res.citations[0].code) : 'اسناد داخلی بانک شهر';
        kbNote = `مرجع متصل BankingKB: «${cite}» (${toFa((res && res.citations ? res.citations.length : 0))} استناد).`;
      } catch(e){}
    }
    add('kb_link', 'ارجاع به پایگاه دانش مقرراتی (BankingKB)', 'pass', kbNote, null);

    const score = Math.round(checks.reduce((s, c) => s + (c.status === 'pass' ? 100 : c.status === 'warn' ? 58 : 15), 0) / checks.length);
    const hasFail = checks.some(c => c.status === 'fail');
    const overall = score >= 82 && !hasFail ? 'تأیید جهت ارائه به کمیته' : score >= 58 ? 'تأیید مشروط (نیاز به اصلاح)' : 'نیاز به بازطراحی اساسی';
    const mergedFix = {};
    checks.forEach(c => { if(c.fixPatch) Object.assign(mergedFix, c.fixPatch); });
    return { score, overall, checks, breakEven: be, mergedFix, hasAutoFix: Object.keys(mergedFix).length > 0 };
  }

  // ==================== ۹. کوپایلوت پرسش‌وپاسخ + پرسش‌های کمیته + مموی اجرایی ====================
  function askCircularCopilot(question, baseParams){
    const q = normFa(question);
    const sim = CE.simulateScheme(baseParams);
    const audit = auditCircularCompliance(baseParams);
    const be = audit.breakEven;
    let answer = '';
    const bullets = [];

    if(hasAny(q, ['چرا raroc', 'چرا سود', 'منفی', 'کم است', 'ضرر', 'بهبود', 'اصلاح'])){
      answer = `تحلیل علت اصلی سودآوری (${pct(sim.bank.raroc)} در برابر هدف ${pct(baseParams.hurdlePct)}):`;
      bullets.push(`شکاف نرخ وام (${pct(baseParams.loanRatePct)}) با نرخ تأمین مالی FTP (${pct(baseParams.ftpRatePct)}) برابر ${pct(baseParams.loanRatePct - baseParams.ftpRatePct)} است.`);
      if(be.minFeeUpfront != null) bullets.push(`حداقل کارمزد اول برای سر‌به‌سر شدن: ${pct(be.minFeeUpfront)}`);
      if(be.minRetention != null) bullets.push(`حداقل ماندگاری رسوب برای سر‌به‌سر شدن: ${pct(be.minRetention)}`);
      if(be.maxMultiplier != null) bullets.push(`حداکثر ضریب مجاز با شرایط فعلی: ${toFa(be.maxMultiplier)}×`);
      bullets.push(`توصیه فوری AI: ${audit.hasAutoFix ? 'با دکمه «اصلاح خودکار انطباق» می‌توانید پارامترها را به محدوده امن منتقل کنید.' : 'وضعیت فعلی در محدوده بهینه قرار دارد.'}`);
    } else if(hasAny(q, ['تورم', 'فیشر', 'واقعی', 'قدرت خرید'])){
      const fReal = CE.fisherRealRate(baseParams.loanRatePct, baseParams.inflationPct);
      answer = `تحلیل تورم (${pct(baseParams.inflationPct)}) و نرخ بهره واقعی (معادله فیشر):`;
      bullets.push(`نرخ واقعی اسمی وام برای مشتری: ${pct(fReal)} | نرخ واقعی مؤثر پس از کارمزد/رسوب: ${pct(sim.customer.effRealRate)}`);
      bullets.push(`NPV واقعی بانک (پس از تورم): ${bn(sim.bank.npvReal)} | NPV اسمی: ${bn(sim.bank.npv)}`);
      bullets.push(`پیشنهاد ضد تورم: استفاده از الگوی پلکانی افزایشی (grad_arith) با رشد سالانه ۱۲–۱۸٪ هم توان پرداخت مشتری و هم پوشش تورمی بانک را بالا می‌برد.`);
    } else if(hasAny(q, ['بی سپرده', 'بدون سپرده', 'صفر برابر', 'معدل صفر'])){
      const z = solveGoalCircular(baseParams, 'zero_dep_profit');
      answer = `امکان‌سنجی بسته بی‌سپرده (۰×) با حفظ RAROC ≥ ${pct(baseParams.hurdlePct)}:`;
      bullets.push(`بهترین طرح یافت‌شده: ${z.best.label} | کارمزد اول: ${pct(z.best.params.feeUpfrontPct)} | RAROC: ${pct(z.best.raroc)} | جذابیت: ${toFa(z.best.custScore)}`);
      bullets.push(`منطق اقتصادی: در غیاب رسوب، سودآوری از محل کارمزد اول، کنترل PD و کوتاه‌کردن مدت بازپرداخت تأمین می‌شود.`);
    } else if(hasAny(q, ['بند ۲۴', 'بند 24', 'ماده ۲۴', 'مقررات', 'مجوز', 'انطباق'])){
      answer = `نتیجه ممیزی انطباق مقرراتی (${toFa(audit.score)}/۱۰۰ — ${audit.overall}):`;
      audit.checks.filter(c => c.status !== 'pass').slice(0, 4).forEach(c => bullets.push(`[${c.status === 'fail' ? 'بحرانی' : 'هشدار'}] ${c.title}: ${c.detail}`));
      if(!bullets.length) bullets.push('تمامی ۹ کنترل مقرراتی و ALM در وضعیت سبز قرار دارند.');
    } else if(hasAny(q, ['سر به سر', 'سربه سر', 'حداقل', 'حداکثر', 'بریک ایون'])){
      answer = `نقاط سر‌به‌سر ریاضی بخشنامه (برای رسیدن به RAROC = ${pct(be.hurdle)}):`;
      bullets.push(`حداقل نرخ وام: ${be.minLoanRate != null ? pct(be.minLoanRate) : 'خارج از بازه'}`);
      bullets.push(`حداقل کارمزد اول: ${be.minFeeUpfront != null ? pct(be.minFeeUpfront) : 'خارج از بازه'}`);
      bullets.push(`حداکثر احتمال نکول قابل‌تحمل (PD): ${be.maxPD != null ? pct(be.maxPD) : 'خارج از بازه'}`);
      if(be.maxMultiplier != null) bullets.push(`حداکثر ضریب مجاز: ${toFa(be.maxMultiplier)}×`);
    } else {
      answer = `خلاصه هوشمند بخشنامه «${baseParams.title}»:`;
      bullets.push(`RAROC بانک: ${pct(sim.bank.raroc)} | NPV: ${bn(sim.bank.npv)} | EVA: ${bn(sim.bank.eva)} | جذابیت مشتری: ${toFa(sim.customer.score)}/۱۰۰`);
      bullets.push(`امتیاز انطباق: ${toFa(audit.score)}/۱۰۰ (${audit.overall})`);
      bullets.push('می‌توانید سؤالاتی درباره «چرا RAROC کم است»، «تورم و فیشر»، «بی‌سپرده»، «بند ۲۴» یا «نقطه سر‌به‌سر» بپرسید.');
    }

    const kb = root.BankingKB || (typeof BankingKB !== 'undefined' ? BankingKB : null);
    let kbRef = null;
    if(kb && typeof kb.answerQuery === 'function'){
      try {
        const res = kb.answerQuery(question);
        if(res && res.summary) kbRef = res.summary.slice(0, 220);
      } catch(e){}
    }
    return { question, answer, bullets, kbRef };
  }

  function buildCommitteeQA(baseParams){
    const sim = CE.simulateScheme(baseParams);
    const be = computeBreakEven(baseParams);
    const st = runMacroStressSuite(baseParams);
    const mc = runMonteCarlo(baseParams, { trials: 400, seed: 2026 });
    return [
      { q: 'آیا این بخشنامه با نرخ فعلی FTP بانک ارزش افزوده اقتصادی ایجاد می‌کند؟',
        a: `خالص NPV اسمی برابر ${bn(sim.bank.npv)}، EVA سالانه ${bn(sim.bank.eva)} و RAROC برابر ${pct(sim.bank.raroc)} (در برابر هدف ${pct(baseParams.hurdlePct)}) است. ${sim.bank.eva >= 0 ? 'طرح کاملاً ارزش‌آفرین است.' : 'توصیه می‌شود کارمزد یا ماندگاری رسوب تعدیل شود.'}` },
      { q: 'در صورت جهش تورم و نرخ تأمین مالی، حاشیه امن بانک چقدر است؟',
        a: `در تست استرس «جهش تورم (+۱۵٪) و FTP (+۶٪)» RAROC به ${pct(st.rows[1].raroc)} می‌رسد. درجه تاب‌آوری کل بخشنامه: ${st.grade}.` },
      { q: 'احتمال دستیابی واقعی به نرخ هدف کمیته ALM در شرایط نامطمئن چقدر است؟',
        a: `شبیه‌سازی مونت‌کارلو (${toFa(mc.trials)} سناریو) احتمال تحقق هدف را ${pct(mc.probRarocHurdle)} و VaR 95% را ${pct(mc.var95RAROC)} برآورد می‌کند.` },
      { q: 'سقف نکول قابل‌تحمل (PD Breakeven) این بسته قبل از افت زیر هدف چقدر است؟',
        a: `احتمال نکول پایه ${pct(baseParams.pdPct)} است و نقطه سر‌به‌سر PD در حدود ${be.maxPD != null ? pct(be.maxPD) : 'خارج از بازه ایمن'} قرار دارد.` },
      { q: 'چرا مشتری این بسته را نسبت به سایر بانک‌ها انتخاب می‌کند؟',
        a: `امتیاز جذابیت مشتری ${toFa(sim.customer.score)} از ۱۰۰ است؛ نرخ واقعی مؤثر مشتری با تعدیل تورم (فیشر) معادل ${pct(sim.customer.effRealRate)} محاسبه شده است.` },
      { q: 'وضعیت انطباق با سقف ۲۳٪ شورای پول و اعتبار و بند ۲۴ چگونه است؟',
        a: `نرخ اسمی ${pct(baseParams.loanRatePct)} (${baseParams.loanRatePct <= 23 ? 'منطبق' : 'فراتر از سقف'}) و بند ۲۴ ${baseParams.clause24Cap ? 'فعال' : 'غیرفعال'} است.` }
    ];
  }

  function buildExecutiveMemo(baseParams, opts){
    const sim = CE.simulateScheme(baseParams);
    const audit = auditCircularCompliance(baseParams);
    const st = (opts && opts.stress) || runMacroStressSuite(baseParams);
    const mc = (opts && opts.mc) || runMonteCarlo(baseParams, { trials: 400, seed: 2026 });
    return [
      `گزارش خلاصه مدیریتی (Executive Memo) — ارائه به کمیته اعتبارات و ALM`,
      `عنوان بخشنامه: ${baseParams.title} | کد: ${baseParams.code || 'DRAFT'}`,
      `────────────────────────────────────────────────────────────────`,
      `۱) حکم نهایی هوش مصنوعی و ممیزی: ${audit.overall} (امتیاز انطباق: ${toFa(audit.score)}/۱۰۰ | گرید استرس: ${st.grade})`,
      `۲) ساختار مالی: سپرده مبنا ${bn(baseParams.baseDeposit)} | ضریب ${toFa(baseParams.multiplier)}× | تسهیلات ${bn(sim.sizing.L)} | انتظار ${toFa(baseParams.holdMonths)}م | بازپرداخت ${toFa(baseParams.repayMonths)}م | ماندگاری ${pct(baseParams.retentionDuringLoanPct)}`,
      `۳) شاخص‌های بانک: NPV اسمی ${bn(sim.bank.npv)} | RAROC ${pct(sim.bank.raroc)} | EVA ${bn(sim.bank.eva)} | IRR ${sim.bank.irr != null ? pct(sim.bank.irr) : '—'} | MIRR ${sim.bank.mirr != null ? pct(sim.bank.mirr) : '—'}`,
      `۴) شاخص‌های مشتری: جذابیت ${toFa(sim.customer.score)}/۱۰۰ | نرخ واقعی فیشر ${pct(sim.customer.effRealRate)} | برد-برد: ${sim.winWin ? 'بله ✓' : 'نیاز به تنظیم'}`,
      `۵) ریسک آماری مونت‌کارلو (${toFa(mc.trials)} سناریو): احتمال موفقیت ${pct(mc.probRarocHurdle)} | VaR 95%: ${pct(mc.var95RAROC)} | CVaR 95%: ${pct(mc.cvar95RAROC)} | رتبه: ${mc.riskGrade}`,
      `۶) تاب‌آوری استرس کلان: بدترین سناریو «${st.worst.name}» با RAROC=${pct(st.worst.raroc)} و NPV=${bn(st.worst.npv)}`,
      `۷) نقاط سر‌به‌سر: حداقل نرخ وام ${audit.breakEven.minLoanRate != null ? pct(audit.breakEven.minLoanRate) : '—'} | حداقل کارمزد ${audit.breakEven.minFeeUpfront != null ? pct(audit.breakEven.minFeeUpfront) : '—'} | حداکثر PD مجاز ${audit.breakEven.maxPD != null ? pct(audit.breakEven.maxPD) : '—'}`,
      `────────────────────────────────────────────────────────────────`,
      `تولیدشده به‌صورت ۱۰۰٪ آفلاین توسط CircularAI v1.0.0 — همراه با ضرایب دقیق اقتصاد مهندسی.`
    ].join('\n');
  }

  // ==================== ۱۰. چهار نمودار SVG پیشرفته (direction:ltr + clipPath + rt) ====================
  function buildMonteCarloSVG(mc){
    const W = 540, H = 250, ml = 42, mr = 20, mt = 34, mb = 44, pw = W - ml - mr, ph = H - mt - mb;
    const maxC = Math.max(1, ...mc.bins.map(b => b.count));
    const lo = mc.bins[0].lo, hi = mc.bins[mc.bins.length - 1].hi;
    const xOf = v => ml + clamp((v - lo) / Math.max(1, hi - lo), 0, 1) * pw;
    const bw = pw / mc.bins.length;
    const bars = mc.bins.map((b, i) => {
      const h = (b.count / maxC) * (ph - 10);
      const mid = (b.lo + b.hi) / 2;
      const col = mid < mc.var95RAROC ? '#DC2626' : mid < mc.hurdle ? '#F59E0B' : '#0E8C6B';
      return `<rect x="${round(ml + i * bw + 1, 1)}" y="${round(mt + ph - h, 1)}" width="${round(Math.max(2, bw - 2), 1)}" height="${round(h, 1)}" rx="3" fill="${col}" opacity="0.86"/>`;
    }).join('');
    const hX = round(xOf(mc.hurdle), 1), vX = round(xOf(mc.var95RAROC), 1), mX = round(xOf(mc.p50), 1);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="caMcClip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`توزیع احتمالی RAROC — مونت‌کارلو (${toFa(mc.trials)} سناریو)`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <g clip-path="url(#caMcClip)">${bars}
        <line x1="${vX}" y1="${mt}" x2="${vX}" y2="${mt + ph}" stroke="#991B1B" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="${hX}" y1="${mt}" x2="${hX}" y2="${mt + ph}" stroke="#1D4ED8" stroke-width="1.8" stroke-dasharray="5 3"/>
        <line x1="${mX}" y1="${mt}" x2="${mX}" y2="${mt + ph}" stroke="#065F46" stroke-width="1.5"/>
      </g>
      <text x="${vX}" y="${mt + ph + 13}" font-size="7.8" font-weight="700" fill="#991B1B" text-anchor="middle">${rt('VaR:' + toFa(Math.round(mc.var95RAROC)) + '٪')}</text>
      <text x="${hX}" y="${mt - 4}" font-size="7.8" font-weight="800" fill="#1D4ED8" text-anchor="middle">${rt('هدف:' + toFa(mc.hurdle) + '٪')}</text>
      <text x="${mX}" y="${mt + ph + 26}" font-size="8" font-weight="700" fill="#065F46" text-anchor="middle">${rt('میانه:' + toFa(round(mc.p50,1)) + '٪')}</text>
      <text x="${W / 2}" y="${H - 5}" font-size="8.6" font-weight="700" fill="#334155" text-anchor="middle">${rt(`بازه: ${pct(lo,0)} تا ${pct(hi,0)} | احتمال تحقق هدف: ${pct(mc.probRarocHurdle)}`)}</text>
    </svg>`;
  }

  function buildConvergenceSVG(evo){
    const W = 520, H = 200, ml = 46, mr = 18, mt = 32, mb = 34, pw = W - ml - mr, ph = H - mt - mb;
    const allV = evo.history.flatMap(h => [h.bestFit, h.avgFit]);
    const lo = Math.min(...allV) - 3, hi = Math.max(...allV) + 3;
    const xOf = i => ml + (i / Math.max(1, evo.history.length - 1)) * pw;
    const yOf = v => mt + ph - ((v - lo) / Math.max(1, hi - lo)) * ph;
    const bestPts = evo.history.map((h, i) => `${round(xOf(i),1)},${round(yOf(h.bestFit),1)}`).join(' ');
    const avgPts = evo.history.map((h, i) => `${round(xOf(i),1)},${round(yOf(h.avgFit),1)}`).join(' ');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="caEvoClip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`منحنی همگرایی الگوریتم ژنتیک (${toFa(evo.generations)} نسل × ${toFa(evo.popSize)} کروموزوم)`)}</text>
      <rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" fill="#f8fafc" stroke="#cbd5e1"/>
      <g clip-path="url(#caEvoClip)">
        <polyline points="${avgPts}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4 3"/>
        <polyline points="${bestPts}" fill="none" stroke="#0E8C6B" stroke-width="2.5"/>
        ${evo.history.map((h, i) => `<circle cx="${round(xOf(i),1)}" cy="${round(yOf(h.bestFit),1)}" r="2.6" fill="#0E8C6B"/>`).join('')}
      </g>
      <text x="${ml + 6}" y="${mt + 13}" font-size="8" font-weight="700" fill="#0E8C6B" text-anchor="start">${rt('بهترین امتیاز: ' + toFa(evo.champion.fitness))}</text>
      <text x="${ml - 6}" y="${mt + 8}" font-size="7.6" fill="#64748b" text-anchor="end">${toFa(round(hi,0))}</text>
      <text x="${ml - 6}" y="${mt + ph}" font-size="7.6" fill="#64748b" text-anchor="end">${toFa(round(lo,0))}</text>
      <text x="${W / 2}" y="${H - 10}" font-size="8.6" font-weight="700" fill="#334155" text-anchor="middle">${rt('نسل تکامل (سبز: قهرمان نسل | خاکستری خط‌چین: میانگین جمعیت)')}</text>
    </svg>`;
  }

  function buildStrategyRadarSVG(cmp){
    const W = 430, H = 300, cx = 215, cy = 154, R = 96;
    const axes = [
      { key: 'profit', label: 'سودآوری RAROC' },
      { key: 'customer', label: 'جذابیت مشتری' },
      { key: 'liquidity', label: 'نقدینگی NSFR' },
      { key: 'safety', label: 'امنیت اعتباری' },
      { key: 'inflation', label: 'مقاومت تورمی' }
    ];
    const pt = (val, idx, rMul = 1) => {
      const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
      const rad = R * (clamp(val, 0, 100) / 100) * rMul;
      return [round(cx + Math.cos(ang) * rad, 1), round(cy + Math.sin(ang) * rad, 1)];
    };
    const rings = [0.25, 0.5, 0.75, 1].map(f =>
      `<polygon points="${axes.map((_, i) => pt(100, i, f).join(',')).join(' ')}" fill="none" stroke="#e2e8f0" stroke-width="1"/>`
    ).join('');
    const spokes = axes.map((a, i) => {
      const [x, y] = pt(100, i, 1);
      const [lx, ly] = pt(100, i, 1.24);
      return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#cbd5e1" stroke-width="1"/>` +
        `<text x="${lx}" y="${ly + 3}" font-size="8.6" font-weight="700" fill="#1e293b" text-anchor="middle">${rt(a.label)}</text>`;
    }).join('');
    const polys = cmp.items.map(it =>
      `<polygon points="${axes.map((a, i) => pt(it.radar[a.key], i).join(',')).join(' ')}" fill="${it.color}" fill-opacity="0.14" stroke="${it.color}" stroke-width="${it.id === 'balanced' ? 2.4 : 1.7}"/>`
    ).join('');
    const leg = cmp.items.map((it, i) =>
      `<rect x="${16 + i * 102}" y="${H - 22}" width="9" height="9" rx="2" fill="${it.color}"/>` +
      `<text x="${29 + i * 102}" y="${H - 14}" font-size="7.4" font-weight="700" fill="#334155" text-anchor="start">${rt(it.id === 'current' ? 'فعلی' : it.id === 'safe' ? 'محافظه‌کار' : it.id === 'balanced' ? 'متعادل AI' : 'تهاجمی')}</text>`
    ).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <defs><clipPath id="caRadClip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
      <text x="${W - 14}" y="20" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt('رادار ۵محوره مقایسه راهبردها')}</text>
      <g clip-path="url(#caRadClip)">${rings}${spokes}${polys}${leg}</g>
    </svg>`;
  }

  function buildStressBarSVG(stress){
    const W = 540, rowH = 34, H = 56 + stress.rows.length * rowH;
    const vals = stress.rows.map(r => r.raroc).concat([stress.hurdle, 0]);
    const lo = Math.min(-20, Math.min(...vals) - 10), hi = Math.max(40, Math.max(...vals) + 12);
    const ml = 28, barW = 280, xOf = v => ml + ((v - lo) / Math.max(1, hi - lo)) * barW;
    const zeroX = xOf(0), hX = xOf(stress.hurdle);
    const bars = stress.rows.map((r, i) => {
      const y = 38 + i * rowH;
      const vx = xOf(r.raroc);
      const x = Math.min(zeroX, vx), w = Math.max(3, Math.abs(vx - zeroX));
      const col = r.raroc >= stress.hurdle ? '#0E8C6B' : r.pass ? '#F59E0B' : '#DC2626';
      return `<text x="${W - 12}" y="${y + 18}" font-size="8.9" font-weight="700" fill="#1e293b" text-anchor="end">${rt(r.name)}</text>` +
        `<rect x="${round(x,1)}" y="${y + 5}" width="${round(w,1)}" height="18" rx="4" fill="${col}" opacity="0.88"/>` +
        `<text x="${round(x + (r.raroc >= 0 ? w + 5 : -5), 1)}" y="${y + 18}" font-size="8.2" font-weight="800" fill="${col}" text-anchor="${r.raroc >= 0 ? 'start' : 'end'}">${rt(pct(r.raroc))}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #cbd5e1;direction:ltr;font-family:Vazirmatn,Tahoma,sans-serif">
      <text x="${W - 12}" y="21" font-size="11" font-weight="800" fill="#1B2232" text-anchor="end">${rt(`آزمایش استرس اقتصاد کلان — درجه تاب‌آوری: ${stress.grade}`)}</text>
      <line x1="${round(zeroX,1)}" y1="32" x2="${round(zeroX,1)}" y2="${H - 12}" stroke="#1B2232" stroke-width="1.3"/>
      <line x1="${round(hX,1)}" y1="32" x2="${round(hX,1)}" y2="${H - 12}" stroke="#1D4ED8" stroke-width="1.4" stroke-dasharray="4 3"/>
      <text x="${round(hX,1)}" y="${H - 3}" font-size="7.6" font-weight="700" fill="#1D4ED8" text-anchor="middle">${rt('هدف ' + pct(stress.hurdle))}</text>
      ${bars}
    </svg>`;
  }

  const AI = {
    version: '1.0.0',
    parseNaturalCircular,
    solveGoalCircular,
    evolveOptimalSchemes,
    runMonteCarlo,
    compareStrategies,
    runMacroStressSuite,
    computeBreakEven,
    auditCircularCompliance,
    askCircularCopilot,
    buildCommitteeQA,
    buildExecutiveMemo,
    buildMonteCarloSVG,
    buildConvergenceSVG,
    buildStrategyRadarSVG,
    buildStressBarSVG
  };

  root.CircularAI = AI;
  if(typeof module !== 'undefined' && module.exports) module.exports = AI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
