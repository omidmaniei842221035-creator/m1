/* رابط کاربری ۵تب ابر دانشنامه هوشمند علوم بانکی (#v-kbengine) — آفلاین و امن */
(function(root){
  'use strict';
  const N = root.FaNorm;
  const T = root.BankingTaxonomyV2;
  const KB = root.BankingKB;
  const screen = document.getElementById('screen');
  if(!screen || !N || !T || !KB) return;

  const esc = s => String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');

  const READ_BADGE = {
    fetched_full_or_summary: ['#e6f6ee','#0f6d43','مطالعه‌شده'],
    internal_kbt_ocr: ['#e8f1fb','#194a8b','OCR داخلی m1'],
    verified_search_excerpt: ['#fff5df','#8a5800','گزیده جستجو'],
    catalog_reference_unread: ['#fbeaea','#922020','مطالعه‌نشده']
  };
  const LEGAL_BADGE = {
    CUR: ['#e6f6ee','#0f6d43','جاری'],
    AMD: ['#e8f1fb','#194a8b','اصلاح‌شده'],
    DRF: ['#fde8e8','#9b1c1c','پیش‌نویس'],
    SUP: ['#eee','#555','منسوخ'],
    EDU: ['#eef2ff','#3730a3','غیرالزام‌آور / علمی'],
    BNK_INT: ['#fff3e0','#9a3412','داخلی بانک شهر'],
    UNK: ['#fef3c7','#92400e','نیازمند احراز']
  };
  const badge = (map, key, fallback) => {
    const x = map[key] || ['#f1f5f9','#334155', fallback || key];
    return `<span class="kbe-bdg" style="background:${x[0]};color:${x[1]}">${esc(x[2])}</span>`;
  };

  // تزریق استایل سازگار با پالت فارسی و RTL نرم‌افزار
  const st = document.createElement('style');
  st.textContent = `
#v-kbengine{direction:rtl;color:#173044;padding-bottom:32px}
#v-kbengine *{box-sizing:border-box}
#v-kbengine .kbe-hero{background:linear-gradient(135deg,#0f3c4c 0%,#155d68 62%,#1e4d6b 100%);color:#fff;border-radius:16px;padding:18px 20px;margin-bottom:14px}
#v-kbengine .kbe-hero h2{margin:0 0 6px;font-size:19px;font-weight:800}
#v-kbengine .kbe-hero p{margin:0;font-size:12.5px;line-height:1.85;opacity:.94}
#v-kbengine .kbe-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
#v-kbengine .kbe-pill{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.26);border-radius:999px;padding:3px 10px;font-size:11.5px}
#v-kbengine .kbe-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;background:#eef3f5;padding:6px;border-radius:12px}
#v-kbengine .kbe-tab{border:0;background:transparent;color:#274454;font-family:inherit;font-size:12.5px;font-weight:700;padding:8px 13px;border-radius:9px;cursor:pointer;flex:1 1 130px;text-align:center}
#v-kbengine .kbe-tab.on{background:#fff;color:#0f505a;box-shadow:0 1px 4px rgba(0,0,0,.09)}
#v-kbengine .kbe-panel{display:none}
#v-kbengine .kbe-panel.on{display:block}
#v-kbengine .kbe-card{background:#fff;border:1px solid #d7e2e7;border-radius:13px;padding:14px;margin-bottom:12px}
#v-kbengine .kbe-card h4{margin:0 0 8px;color:#124e58;font-size:14.5px}
#v-kbengine .kbe-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#v-kbengine .kbe-in,#v-kbengine .kbe-sel,#v-kbengine .kbe-ta{font-family:inherit;border:1px solid #c3d3da;border-radius:9px;padding:8px 10px;font-size:13px;color:#173044;background:#fff}
#v-kbengine .kbe-in{flex:1 1 240px}
#v-kbengine .kbe-sel{flex:0 1 200px}
#v-kbengine .kbe-ta{width:100%;min-height:92px;line-height:1.8;resize:vertical}
#v-kbengine .kbe-btn{border:0;background:#155d68;color:#fff;font-family:inherit;font-weight:700;font-size:12.5px;padding:8px 14px;border-radius:9px;cursor:pointer}
#v-kbengine .kbe-btn.sec{background:#edf3f5;color:#173044;border:1px solid #c8d8de}
#v-kbengine .kbe-btn.warn{background:#9b1c1c;color:#fff}
#v-kbengine .kbe-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#v-kbengine .kbe-chip{border:1px solid #c8d8de;background:#f7fafb;color:#1c4957;font-family:inherit;font-size:11.5px;padding:4px 9px;border-radius:999px;cursor:pointer}
#v-kbengine .kbe-bdg{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;margin:2px 2px 2px 0;white-space:nowrap}
#v-kbengine .kbe-warn{background:#fff4d9;border:1px solid #efd28b;color:#6f4500;border-radius:10px;padding:10px 12px;margin:8px 0;font-size:12.5px;line-height:1.85}
#v-kbengine .kbe-alert{background:#fdecec;border:1px solid #f0bcbc;color:#7f1d1d;border-radius:10px;padding:10px 12px;margin:8px 0;font-size:12.5px;line-height:1.85}
#v-kbengine .kbe-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:12px}
#v-kbengine .kbe-kpi{background:#fff;border:1px solid #d7e2e7;border-radius:12px;padding:11px 12px}
#v-kbengine .kbe-kpi b{display:block;font-size:21px;color:#0f505a;margin-bottom:2px}
#v-kbengine .kbe-kpi span{font-size:11.5px;color:#4a606c}
#v-kbengine .kbe-sec-box{border-right:4px solid #155d68;background:#f8fbfc;border-radius:8px;padding:10px 12px;margin:8px 0;line-height:1.9;font-size:12.5px}
#v-kbengine .kbe-sec-box.an{border-right-color:#5b3a8e;background:#faf8ff}
#v-kbengine .kbe-sec-box.rec{border-right-color:#0f6d43;background:#f4fbf7}
#v-kbengine .kbe-sec-box.fm{border-right-color:#b45309;background:#fffaf2;white-space:pre-line;font-family:inherit}
#v-kbengine .kbe-sec-box.gap{border-right-color:#9b1c1c;background:#fff5f5}
#v-kbengine details.kbe-det{background:#fff;border:1px solid #d7e2e7;border-radius:11px;margin-bottom:9px;overflow:hidden}
#v-kbengine details.kbe-det>summary{cursor:pointer;padding:11px 13px;font-weight:700;font-size:13.5px;color:#12424d;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
#v-kbengine details.kbe-det[open]>summary{background:#f1f7f8;border-bottom:1px solid #d7e2e7}
#v-kbengine .kbe-det-body{padding:12px 14px;font-size:12.5px;line-height:1.9}
#v-kbengine .kbe-fld{display:grid;grid-template-columns:170px 1fr;gap:6px 12px;padding:6px 0;border-bottom:1px dashed #e5ecef}
#v-kbengine .kbe-fld:last-child{border-bottom:0}
#v-kbengine .kbe-fld b{color:#1b4d5a;font-size:12px}
#v-kbengine .kbe-pre{white-space:pre-line;margin:0}
#v-kbengine .kbe-tbl-wrap{overflow:auto;border:1px solid #d7e2e7;border-radius:11px;background:#fff}
#v-kbengine table.kbe-tbl{width:100%;border-collapse:collapse;font-size:12px;min-width:760px}
#v-kbengine table.kbe-tbl th,#v-kbengine table.kbe-tbl td{padding:8px 9px;border-bottom:1px solid #e6edf0;text-align:right;vertical-align:top}
#v-kbengine table.kbe-tbl th{background:#eef5f7;color:#12424d;position:sticky;top:0;font-weight:800}
#v-kbengine .kbe-bar{height:8px;background:#e7eff2;border-radius:99px;overflow:hidden;min-width:60px}
#v-kbengine .kbe-bar>i{display:block;height:100%;background:#155d68}
#v-kbengine .kbe-mono{direction:ltr;text-align:left;font-family:ui-monospace,Consolas,monospace;font-size:11.5px;background:#f3f7f9;padding:6px 9px;border-radius:8px;overflow:auto}
#v-kbengine .kbe-muted{color:#5a707c;font-size:11.5px;line-height:1.8}
#v-kbengine .kbe-src-link{border:0;background:transparent;color:#0e5a68;font-family:inherit;font-size:11.5px;text-decoration:underline;cursor:pointer;padding:0 3px}
@media(max-width:720px){#v-kbengine .kbe-fld{grid-template-columns:1fr}}
`;
  document.head.appendChild(st);

  // ساخت صفحه اصلی
  const sec = document.createElement('section');
  sec.id = 'v-kbengine';
  sec.className = 'view';
  sec.innerHTML = `
<div class="kbe-hero">
  <h2>ابر دانشنامه هوشمند علوم بانکی (موتور دانش آفلاین v2)</h2>
  <p>پاسخ‌گویی ساختاریافته ۱۰بندی با تفکیک صریح <b>فکت / تحلیل / توصیه</b>، برچسب صادقانه <b>سطح مطالعه واقعی</b> هر منبع، تفکیک <b>مقررات داخلی بانک شهر</b> از <b>قوانین ملی ایران</b> و <b>استانداردهای بین‌المللی غیرالزام‌آور</b>، و پایش دقیق شکاف‌های دانش.</p>
  <div class="kbe-pills" id="kbeHeroPills"></div>
</div>
<div class="kbe-tabs" role="tablist">
  <button class="kbe-tab on" data-ktab="qa">۱. پاسخ‌گوی ۱۰بندی</button>
  <button class="kbe-tab" data-ktab="encyc">۲. دانشنامه ۳۲ مدخل (۱۵فیلدی)</button>
  <button class="kbe-tab" data-ktab="mastery">۳. داشبورد تسلط دانش</button>
  <button class="kbe-tab" data-ktab="sources">۴. منابع، مقررات و تاریخچه</button>
  <button class="kbe-tab" data-ktab="lab">۵. طبقه‌بند ۱۲بُعدی و به‌روزرسانی</button>
</div>
<div class="kbe-panel on" id="kbe-p-qa"></div>
<div class="kbe-panel" id="kbe-p-encyc"></div>
<div class="kbe-panel" id="kbe-p-mastery"></div>
<div class="kbe-panel" id="kbe-p-sources"></div>
<div class="kbe-panel" id="kbe-p-lab"></div>
`;
  screen.appendChild(sec);

  const getDocBase = () => (typeof DOC_BASE !== 'undefined' && Array.isArray(DOC_BASE)) ? DOC_BASE : (Array.isArray(root.DOC_BASE) ? root.DOC_BASE : []);
  const getKbt = () => (typeof KBT !== 'undefined' && KBT) ? KBT : (root.KBT || {});
  const getHist = () => (typeof HIST !== 'undefined' && Array.isArray(HIST)) ? HIST : (Array.isArray(root.HIST) ? root.HIST : null);
  const goView = (v, push) => {
    if(typeof show === 'function') show(v, push);
    else if(typeof root.show === 'function') root.show(v, push);
  };

  if(typeof TITLES !== 'undefined' && TITLES) TITLES.kbengine = ['موتور دانش علوم بانکی', '۳۲ مدخل ۱۵فیلدی • ۴۸ منبع • طبقه‌بندی ۱۲بُعدی'];
  else if(root.TITLES) root.TITLES.kbengine = ['موتور دانش علوم بانکی', '۳۲ مدخل ۱۵فیلدی • ۴۸ منبع • طبقه‌بندی ۱۲بُعدی'];

  // افزودن دکمه به منوی کناری
  const nav = document.querySelector('.nav');
  if(nav){
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.go = 'kbengine';
    b.textContent = 'موتور دانش بانکی';
    b.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('kbengine', false); };
    const uniBtn = nav.querySelector('button[data-go="unified"]');
    if(uniBtn) uniBtn.after(b);
    else {
      const brand = nav.querySelector('.sb-brand');
      if(brand) brand.after(b); else nav.prepend(b);
    }
  }

  // افزودن کارت به میزکار یکپارچه
  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){
    const card = document.createElement('button');
    card.className = 'uni-card';
    card.style.borderColor = '#155d68';
    card.style.background = '#f2f9fa';
    card.innerHTML = '<b>ابر دانشنامه هوشمند علوم بانکی</b><small>۳۲ مدخل ۱۵فیلدی، ۴۸ منبع در ۱۲ دسته، پاسخ‌گوی ۱۰بندی، تسلط دانش و طبقه‌بند ۱۲بُعدی زنده</small>';
    card.onclick = () => goView('kbengine');
    uniGrid.prepend(card);
  }

  // افزودن لینک مستقیم در پنجره دانشنامه قدیمی (#caDialog)
  const caDialog = document.getElementById('caDialog');
  if(caDialog){
    const linkWrap = document.createElement('div');
    linkWrap.style.cssText = 'background:#e8f5f6;border:1px solid #8cc0c7;border-radius:10px;padding:10px 12px;margin:10px 0;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap';
    linkWrap.innerHTML = '<span><b>نسخه جامع موتور دانش آماده است:</b> ۳۲ مدخل ۱۵فیلدی، ۴۸ منبع با وضعیت مطالعه واقعی و پاسخ‌گوی ۱۰بندی.</span>';
    const goBtn = document.createElement('button');
    goBtn.type = 'button';
    goBtn.textContent = 'ورود به ابر دانشنامه هوشمند';
    goBtn.style.cssText = 'border:0;background:#155d68;color:#fff;font-family:inherit;font-weight:700;padding:7px 12px;border-radius:8px;cursor:pointer';
    goBtn.onclick = () => goView('kbengine');
    linkWrap.appendChild(goBtn);
    const firstDet = caDialog.querySelector('details');
    if(firstDet) caDialog.insertBefore(linkWrap, firstDet);
    else caDialog.appendChild(linkWrap);
  }

  function refreshHero(){
    const cov = KB.computeCoverage().summary;
    const el = sec.querySelector('#kbeHeroPills');
    el.innerHTML = [
      `${cov.total_entries} مدخل ۱۵فیلدی (۳۱ شاخه + بانک‌های ۱۴۰۴)`,
      `${cov.total_sources} منبع در ۱۲ دسته`,
      `${cov.fetched_full_or_summary} متن/خلاصه خوانده‌شده`,
      `${cov.internal_kbt_ocr} منبع OCR داخلی m1`,
      `${cov.verified_search_excerpt} گزیده جستجو`,
      `${cov.catalog_reference_unread} فهرست‌شده مطالعه‌نشده`,
      `۱۲ حوزه / ${T.totalSubdomains} زیرحوزه`
    ].map(x => `<span class="kbe-pill">${esc(x)}</span>`).join('');
  }

  function switchTab(name){
    sec.querySelectorAll('.kbe-tab').forEach(b => b.classList.toggle('on', b.dataset.ktab === name));
    sec.querySelectorAll('.kbe-panel').forEach(p => p.classList.toggle('on', p.id === 'kbe-p-' + name));
  }
  sec.querySelector('.kbe-tabs').addEventListener('click', e => {
    const b = e.target.closest('.kbe-tab');
    if(b) switchTab(b.dataset.ktab);
  });

  function jumpToSource(srcId){
    switchTab('sources');
    const q = sec.querySelector('#kbeSrcQ');
    const cat = sec.querySelector('#kbeSrcCat');
    const rl = sec.querySelector('#kbeSrcRead');
    const ls = sec.querySelector('#kbeSrcLegal');
    if(cat) cat.value = '';
    if(rl) rl.value = '';
    if(ls) ls.value = '';
    if(q){ q.value = srcId; renderSources(); }
  }

  // ============== تب ۱: پاسخ‌گوی ۱۰بندی ==============
  const pQa = sec.querySelector('#kbe-p-qa');
  pQa.innerHTML = `
<div class="kbe-card">
  <h4>پرسش تخصصی بانکی (پاسخ‌گویی ۱۰بندی مستند)</h4>
  <div class="kbe-row">
    <input id="kbeQaInput" class="kbe-in" type="text" placeholder="مثال: وضعیت باز ارزی بهمن ۱۴۰۴ لازم‌الاجراست؟ یا فرمول RAROC و FTP را با مثال بده">
    <button id="kbeQaGo" class="kbe-btn" type="button">تحلیل و پاسخ مستند</button>
    <button id="kbeQaClear" class="kbe-btn sec" type="button">پاک‌کردن</button>
  </div>
  <div class="kbe-chips">
    <button class="kbe-chip" data-q="آیا پیش‌نویس حدود وضعیت باز ارزی بهمن ۱۴۰۴ لازم‌الاجراست؟">وضعیت باز ارزی بهمن ۱۴۰۴</button>
    <button class="kbe-chip" data-q="فرمول FTP و RAROC و EVA را با مثال عددی محاسبه کن">محاسبه FTP و RAROC</button>
    <button class="kbe-chip" data-q="سقف‌های جدید پایا، ساتنا و پل در آبان ۱۴۰۵ و تغییرات چک صیادی چیست؟">سقف پایا/ساتنا/پل ۱۴۰۵ و چک</button>
    <button class="kbe-chip" data-q="مراحل اجرایی اوراق گام و برات الکترونیکی و استعلام سامانه مؤدیان چیست؟">تأمین مالی زنجیره تأمین / گام</button>
    <button class="kbe-chip" data-q="آیا هوش مصنوعی در بانکداری ایران بخشنامه جامع دارد؟ ریسک‌های BIS چیست؟">هوش مصنوعی در بانکداری</button>
    <button class="kbe-chip" data-q="طبقه‌بندی ۶گانه بانک‌ها در برنامه هفتم و حداقل سرمایه جامع و تجاری چیست؟">بانک‌های جامع/تجاری ۱۴۰۴</button>
    <button class="kbe-chip" data-q="تفاوت ضمانت‌نامه داخلی ایران با URDG 758 چیست؟">ضمانت‌نامه و URDG 758</button>
    <button class="kbe-chip" data-q="دالان نرخ سود و عملیات بازار باز آبان ۱۴۰۵ چند درصد است؟">دالان نرخ سود ۱۴۰۵</button>
  </div>
</div>
<div id="kbeQaOut"></div>
`;
  const qaIn = pQa.querySelector('#kbeQaInput');
  const qaOut = pQa.querySelector('#kbeQaOut');
  function runQa(){
    const q = qaIn.value.trim();
    if(!q){ qaOut.innerHTML = '<div class="kbe-warn">یک پرسش بانکی وارد کنید یا یکی از نمونه‌های بالا را بزنید.</div>'; return; }
    const r = KB.answerQuery(q, { docBase: getDocBase(), kbt: getKbt() });
    const pri = (r.classification.primary || []).map(d => `<span class="kbe-bdg" style="background:${d.color};color:#fff">${esc(d.id)} ${esc(d.title)}</span>`).join('');
    const secB = (r.classification.secondary || []).map(d => `<span class="kbe-bdg" style="background:#eef4f6;color:#1b4d5a">${esc(d.id)} ${esc(d.title)}</span>`).join('');
    let h = `<div class="kbe-card">
      <div class="kbe-row" style="justify-content:space-between">
        <h4 style="margin:0">نتیجه تحلیل ۱۰بندی</h4>
        <span class="kbe-bdg" style="background:#e8f1fb;color:#194a8b">اطمینان: ${esc(r.confidence)}</span>
      </div>
      <div style="margin:8px 0"><b>۱. طبقه‌بندی سؤال:</b> ${pri || '<span class="kbe-muted">تطابق دقیق با ۱۲ حوزه یافت نشد</span>'} ${secB}</div>
      ${r.classification.canonical ? `<div class="kbe-mono">${esc(r.classification.canonical)}</div>` : ''}
      ${r.warnings.length ? r.warnings.map(w => `<div class="kbe-warn"><b>کنترل اعتبار/قلمرو:</b> ${esc(w)}</div>`).join('') : ''}
      ${r.facts.length ? `<div class="kbe-sec-box"><b>۲. فکت‌های مستند (Fact):</b><ul style="margin:4px 0 0;padding-right:18px">${r.facts.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.analysis.length ? `<div class="kbe-sec-box an"><b>۳. تحلیل تخصصی (Analysis):</b><ul style="margin:4px 0 0;padding-right:18px">${r.analysis.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.recommendations.length ? `<div class="kbe-sec-box rec"><b>۴. توصیه عملیاتی (Recommendation):</b><ul style="margin:4px 0 0;padding-right:18px">${r.recommendations.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.formulas.length ? r.formulas.map(f => `<div class="kbe-sec-box fm"><b>۵. فرمول و مثال عددی — ${esc(f.title)}:</b>\n${esc(f.text)}</div>`).join('') : ''}
      ${r.steps.length ? r.steps.map(s => `<div class="kbe-sec-box"><b>۶. مراحل اجرایی — ${esc(s.title)}:</b><ol style="margin:4px 0 0;padding-right:18px">${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ol></div>`).join('') : ''}
      ${r.internal_hits.length ? `<div class="kbe-sec-box"><b>۷. اسناد داخلی یافت‌شده در مخزن m1 (DOC_BASE/KBT — داخلی بانک شهر):</b><ul style="margin:4px 0 0;padding-right:18px">${r.internal_hits.map(d => `<li><b>${esc(d.title)}</b>${d.no ? ` (ش: ${esc(d.no)})` : ''}${d.snippet ? ` — ${esc(d.snippet)}` : ''}</li>`).join('')}</ul></div>` : ''}
      <div style="margin-top:10px"><b>۸. استناد به منابع (${r.citations.length}):</b>
        ${r.citations.length ? `<ul style="margin:4px 0 0;padding-right:18px;font-size:12px;line-height:1.9">${r.citations.map(c => `<li><button class="kbe-src-link" data-srcjump="${esc(c.id)}">${esc(c.id)}</button> — <b>${esc(c.title)}</b> (${esc(c.issuer)} | انتشار: ${esc(c.pub_date)} | اجرا: ${esc(c.effective_date)}) ${badge(READ_BADGE, c.read_level)} ${badge(LEGAL_BADGE, c.legal_status)}</li>`).join('')}</ul>` : '<p class="kbe-muted">منبع مستقیمی بازیابی نشد.</p>'}
      </div>
      ${r.gaps.length ? `<div class="kbe-sec-box gap"><b>۹. شکاف‌های دانش و محدودیت‌های شناسایی‌شده:</b><ul style="margin:4px 0 0;padding-right:18px">${r.gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}
      <p class="kbe-muted"><b>۱۰. تعهد عدم جعل:</b> ${esc(r.no_fabrication_note)} | تاریخ بازبینی پایگاه: ${esc(r.reviewed_at)}</p>
    </div>`;
    qaOut.innerHTML = h;
    qaOut.querySelectorAll('[data-srcjump]').forEach(btn => btn.onclick = () => jumpToSource(btn.dataset.srcjump));
  }
  pQa.querySelector('#kbeQaGo').onclick = runQa;
  pQa.querySelector('#kbeQaClear').onclick = () => { qaIn.value = ''; qaOut.innerHTML = ''; };
  qaIn.addEventListener('keydown', e => { if(e.key === 'Enter') runQa(); });
  pQa.querySelectorAll('.kbe-chip').forEach(c => c.onclick = () => { qaIn.value = c.dataset.q; runQa(); });

  // ============== تب ۲: دانشنامه ۳۲ مدخل ۱۵فیلدی ==============
  const pEnc = sec.querySelector('#kbe-p-encyc');
  pEnc.innerHTML = `
<div class="kbe-card">
  <div class="kbe-row">
    <input id="kbeEncQ" class="kbe-in" type="text" placeholder="جستجو در عنوان، تعریف، قوانین، فرمول‌ها یا مطالعات موردی...">
    <select id="kbeEncDom" class="kbe-sel">
      <option value="">همه حوزه‌های ۱۲گانه (D01–D12)</option>
      ${T.DOMAINS.map(d => `<option value="${esc(d.id)}">${esc(d.id)} — ${esc(d.title)}</option>`).join('')}
    </select>
    <span id="kbeEncCount" class="kbe-muted"></span>
  </div>
</div>
<div id="kbeEncList"></div>
`;
  function renderEncyc(){
    const q = N.normalize(pEnc.querySelector('#kbeEncQ').value);
    const dom = pEnc.querySelector('#kbeEncDom').value;
    const toks = q ? N.tokens(q) : [];
    const list = KB.ENTRIES.filter(e => {
      if(dom && !e.domains.includes(dom)) return false;
      if(!toks.length) return true;
      const hay = N.normalize([e.id, e.branch, e.title, e.definition, e.theory, e.laws_iran, e.intl_standards, e.methods, e.formulas, e.steps.join(' '), e.units, e.errors.join(' '), e.risks, e.cases].join(' '));
      return toks.every(t => hay.includes(t));
    });
    pEnc.querySelector('#kbeEncCount').textContent = `${list.length} از ${KB.ENTRIES.length} مدخل (هر مدخل ۱۵ فیلد کامل)`;
    const box = pEnc.querySelector('#kbeEncList');
    box.innerHTML = list.map((e, i) => {
      const br = T.BRANCHES.find(b => b.id === e.branch);
      const srcLinks = e.sources.map(sid => {
        const s = KB.getSource(sid);
        return s ? `<button class="kbe-src-link" data-srcjump="${esc(sid)}">${esc(sid)}</button> ${badge(READ_BADGE, s.read_level)} ${badge(LEGAL_BADGE, s.legal_status)}` : esc(sid);
      }).join('<br>');
      return `<details class="kbe-det"${i === 0 && list.length <= 3 ? ' open' : ''}>
        <summary>
          <span>${esc(e.id)} · ${esc(e.branch)} — ${esc(e.title)}</span>
          <span>${e.domains.map(d => `<span class="kbe-bdg" style="background:#eef4f6;color:#12424d">${esc(d)}</span>`).join('')}</span>
        </summary>
        <div class="kbe-det-body">
          <div class="kbe-fld"><b>۱. عنوان</b><div>${esc(e.title)}</div></div>
          <div class="kbe-fld"><b>۲. دسته‌بندی تخصصی</b><div>شاخه: ${esc(e.branch)} (${esc(br ? br.en : '')}) | حوزه‌ها: ${esc(e.domains.join('، '))}</div></div>
          <div class="kbe-fld"><b>۳. تعریف علمی و بانکی</b><div>${esc(e.definition)}</div></div>
          <div class="kbe-fld"><b>۴. مبانی نظری</b><div>${esc(e.theory)}</div></div>
          <div class="kbe-fld"><b>۵. قوانین و بخشنامه‌های ایران</b><div>${esc(e.laws_iran)}</div></div>
          <div class="kbe-fld"><b>۶. استانداردهای بین‌المللی</b><div>${esc(e.intl_standards)}</div></div>
          <div class="kbe-fld"><b>۷. روش‌های محاسبه و ارزیابی</b><div>${esc(e.methods)}</div></div>
          <div class="kbe-fld"><b>۸. فرمول و مثال عددی</b><div class="kbe-pre">${esc(e.formulas)}</div></div>
          <div class="kbe-fld"><b>۹. مراحل اجرایی در بانک</b><div><ol style="margin:0;padding-right:18px">${e.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div></div>
          <div class="kbe-fld"><b>۱۰. مسئولیت واحدها</b><div>${esc(e.units)}</div></div>
          <div class="kbe-fld"><b>۱۱. خطاهای رایج</b><div><ul style="margin:0;padding-right:18px">${e.errors.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
          <div class="kbe-fld"><b>۱۲. ریسک‌ها و محدودیت‌ها</b><div>${esc(e.risks)}</div></div>
          <div class="kbe-fld"><b>۱۳. مثال واقعی / مطالعه موردی</b><div>${esc(e.cases)}</div></div>
          <div class="kbe-fld"><b>۱۴. منابع و وضعیت مطالعه</b><div>${srcLinks}</div></div>
          <div class="kbe-fld"><b>۱۵. تاریخ آخرین بازبینی</b><div>${esc(e.last_reviewed)}</div></div>
        </div>
      </details>`;
    }).join('');
    box.querySelectorAll('[data-srcjump]').forEach(btn => btn.onclick = () => jumpToSource(btn.dataset.srcjump));
  }
  pEnc.querySelector('#kbeEncQ').addEventListener('input', renderEncyc);
  pEnc.querySelector('#kbeEncDom').addEventListener('change', renderEncyc);

  // ============== تب ۳: داشبورد تسلط دانش ==============
  const pMas = sec.querySelector('#kbe-p-mastery');
  function downloadBlob(name, content, type){
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }
  function renderMastery(){
    const cov = KB.computeCoverage();
    const s = cov.summary;
    pMas.innerHTML = `
<div class="kbe-grid">
  <div class="kbe-kpi"><b>${s.total_branches}</b><span>شاخه تخصصی (۳۱ + بانک‌های ۱۴۰۴)</span></div>
  <div class="kbe-kpi"><b>${s.total_sources}</b><span>کل منابع شناسایی‌شده در ۱۲ دسته</span></div>
  <div class="kbe-kpi"><b style="color:#0f6d43">${s.fetched_full_or_summary + s.internal_kbt_ocr}</b><span>واقعاً مطالعه‌شده (${s.fetched_full_or_summary} وب + ${s.internal_kbt_ocr} OCR)</span></div>
  <div class="kbe-kpi"><b style="color:#8a5800">${s.verified_search_excerpt}</b><span>گزیده جستجو (PDF کامل نخوانده)</span></div>
  <div class="kbe-kpi"><b style="color:#922020">${s.catalog_reference_unread}</b><span>فهرست‌شده مطالعه‌نشده</span></div>
  <div class="kbe-kpi"><b>${s.avg_confidence_score}٪</b><span>میانگین صادقانه اطمینان پایگاه</span></div>
</div>
<div class="kbe-card">
  <div class="kbe-row" style="justify-content:space-between">
    <h4 style="margin:0">گزارش تسلط و پوشش دانش به تفکیک هر شاخه</h4>
    <div class="kbe-row">
      <button id="kbeExpCovJson" class="kbe-btn sec" type="button">خروجی JSON گزارش</button>
      <button id="kbeExpCovCsv" class="kbe-btn sec" type="button">خروجی CSV گزارش</button>
    </div>
  </div>
  <p class="kbe-muted">توجه: تنها منابع «متن/خلاصه دریافت‌شده» و «OCR داخلی m1» به‌عنوان واقعاً مطالعه‌شده شمارش شده‌اند. گزیده‌های جستجو جداگانه نمایش داده می‌شوند تا هرگز ادعای مطالعه کامل واهی ایجاد نشود.</p>
  <div class="kbe-tbl-wrap">
    <table class="kbe-tbl">
      <thead><tr><th>شاخه</th><th>فیلد</th><th>شناسایی</th><th>مطالعه‌شده</th><th>گزیده جستجو</th><th>مطالعه‌نشده</th><th>معتبر/علمی</th><th>نیازمند بازبینی</th><th>سطح اطمینان</th></tr></thead>
      <tbody>${cov.rows.map(r => `<tr>
        <td><b>${esc(r.branch_id)}</b> ${esc(r.title)}</td>
        <td>${r.fields_complete}/15</td>
        <td>${r.identified_sources}</td>
        <td style="color:#0f6d43;font-weight:700">${r.read_sources}</td>
        <td style="color:#8a5800">${r.excerpt_sources}</td>
        <td style="color:#922020">${r.unread_sources}</td>
        <td>${r.valid_current_sources}</td>
        <td>${r.review_needed_sources}</td>
        <td><div class="kbe-bar"><i style="width:${r.confidence_score}%;background:${r.confidence_score>=65?'#0f6d43':r.confidence_score>=45?'#b45309':'#9b1c1c'}"></i></div><small>${r.confidence_score}٪ — ${esc(r.confidence)}</small></td>
      </tr>`).join('')}</tbody>
    </table>
  </div>
</div>
<div class="kbe-card">
  <h4>اولویت‌بندی موضوعات ناقص و شکاف‌های دانش (برای نوبت‌های بعدی به‌روزرسانی)</h4>
  <ul style="margin:0;padding-right:18px;font-size:12.5px;line-height:2">${cov.gaps.map(g => `<li><b>${esc(g.id)} (${esc(g.branch)})</b> <span class="kbe-bdg" style="background:${g.priority==='بسیار بالا'?'#fde8e8':'#fff4d9'};color:${g.priority==='بسیار بالا'?'#9b1c1c':'#8a5800'}">اولویت: ${esc(g.priority)}</span> ${esc(g.title)}</li>`).join('')}</ul>
</div>
`;
    pMas.querySelector('#kbeExpCovJson').onclick = () => downloadBlob('banking_kb_coverage.json', JSON.stringify(cov, null, 2), 'application/json');
    pMas.querySelector('#kbeExpCovCsv').onclick = () => {
      const hdr = ['branch_id','title','fields_complete','identified_sources','read_sources','excerpt_sources','unread_sources','valid_current_sources','review_needed_sources','confidence_score','confidence'];
      const escCsv = v => `"${String(v).replace(/"/g,'""')}"`;
      const body = cov.rows.map(r => hdr.map(k => escCsv(r[k])).join(',')).join('\n');
      downloadBlob('banking_kb_coverage.csv', '\uFEFF' + hdr.join(',') + '\n' + body, 'text/csv;charset=utf-8');
    };
  }

  // ============== تب ۴: رجیستر ۴۸ منبع در ۱۲ دسته + لاگ تغییرات ==============
  const pSrc = sec.querySelector('#kbe-p-sources');
  pSrc.innerHTML = `
<div class="kbe-card">
  <div class="kbe-row">
    <input id="kbeSrcQ" class="kbe-in" type="text" placeholder="جستجو در شناسه، عنوان، مرجع، کلیدواژه، تعارض...">
    <select id="kbeSrcCat" class="kbe-sel">
      <option value="">همه ۱۲ دسته منبع</option>
      ${KB.SOURCE_CATEGORIES.map(c => `<option value="${esc(c.id)}">${esc(c.id)} — ${esc(c.title)}</option>`).join('')}
    </select>
    <select id="kbeSrcRead" class="kbe-sel">
      <option value="">همه سطوح مطالعه</option>
      ${Object.entries(KB.READ_LABELS).map(([k,v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('')}
    </select>
    <select id="kbeSrcLegal" class="kbe-sel">
      <option value="">همه وضعیت‌های حقوقی</option>
      ${Object.entries(KB.LEGAL_LABELS).map(([k,v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('')}
    </select>
  </div>
  <p id="kbeSrcCount" class="kbe-muted" style="margin:8px 0 0"></p>
</div>
<div id="kbeSrcList"></div>
<div class="kbe-card">
  <h4>تاریخچه به‌روزرسانی، نسخ/جایگزینی و تعارض‌های احرازشده</h4>
  <div id="kbeLogList"></div>
</div>
`;
  const CAT_TITLE = Object.fromEntries(KB.SOURCE_CATEGORIES.map(c => [c.id, c.title]));
  function renderSources(){
    const q = N.normalize(pSrc.querySelector('#kbeSrcQ').value);
    const cat = pSrc.querySelector('#kbeSrcCat').value;
    const rl = pSrc.querySelector('#kbeSrcRead').value;
    const ls = pSrc.querySelector('#kbeSrcLegal').value;
    const toks = q ? N.tokens(q) : [];
    const list = KB.SOURCES.filter(s => {
      if(cat && s.cat !== cat) return false;
      if(rl && s.read_level !== rl) return false;
      if(ls && s.legal_status !== ls) return false;
      if(!toks.length) return true;
      const hay = N.normalize([s.id, s.title, s.issuer, s.key_terms.join(' '), s.requirements, s.conflicts, s.citation, s.jurisdiction].join(' '));
      return toks.every(t => hay.includes(t));
    });
    pSrc.querySelector('#kbeSrcCount').textContent = `${list.length} از ${KB.SOURCES.length} منبع نمایش داده شد (۱۰ مؤلفه پردازش سند برای هر منبع).`;
    pSrc.querySelector('#kbeSrcList').innerHTML = list.map(s => `<details class="kbe-det">
      <summary>
        <span>${esc(s.id)} — ${esc(s.title)}</span>
        <span>${badge(READ_BADGE, s.read_level)} ${badge(LEGAL_BADGE, s.legal_status)}</span>
      </summary>
      <div class="kbe-det-body">
        <div class="kbe-fld"><b>۱. عنوان و دسته</b><div>${esc(s.title)} (${esc(s.cat)} — ${esc(CAT_TITLE[s.cat] || '')})</div></div>
        <div class="kbe-fld"><b>۲. تاریخ انتشار / اجرا / بازنگری</b><div>انتشار: ${esc(s.pub_date)} | لازم‌الاجرا: ${esc(s.effective_date)} | آخرین به‌روزرسانی: ${esc(s.last_updated)}</div></div>
        <div class="kbe-fld"><b>۳. مرجع صادرکننده / قلمرو</b><div>${esc(s.issuer)} | قلمرو: ${esc(s.jurisdiction)}</div></div>
        <div class="kbe-fld"><b>۴. سطح مطالعه واقعی</b><div>${badge(READ_BADGE, s.read_level)} ${esc(s.read_detail)}</div></div>
        <div class="kbe-fld"><b>۵. مفاهیم و کلیدواژه‌ها</b><div>${esc(s.key_terms.join('، '))}</div></div>
        <div class="kbe-fld"><b>۶. الزامات و نکات کلیدی</b><div>${esc(s.requirements)}</div></div>
        <div class="kbe-fld"><b>۷. ارتباط با سایر اسناد</b><div>${esc((s.links || []).join('، ') || '—')}</div></div>
        <div class="kbe-fld"><b>۸. تعارض / نسخ / محدودیت</b><div>${esc(s.conflicts)}</div></div>
        <div class="kbe-fld"><b>۹. محل ذخیره در دانشنامه</b><div>${esc(s.storage_target)}</div></div>
        <div class="kbe-fld"><b>۱۰. ارجاع دقیق</b><div class="kbe-mono">${esc(s.citation)}</div></div>
      </div>
    </details>`).join('');
    pSrc.querySelector('#kbeLogList').innerHTML = KB.UPDATE_LOG.map(l => `<div class="kbe-sec-box${l.status==='پیش‌نویس'||l.status==='باز'?' gap':''}">
      <b>${esc(l.date)} — ${esc(l.type)}</b> <span class="kbe-bdg" style="background:#eef4f6;color:#12424d">${esc(l.status)}</span>
      <div>${esc(l.summary)}</div>
    </div>`).join('');
  }
  ['#kbeSrcQ','#kbeSrcCat','#kbeSrcRead','#kbeSrcLegal'].forEach(sel => {
    const el = pSrc.querySelector(sel);
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderSources);
  });

  // ============== تب ۵: طبقه‌بند ۱۲بُعدی زنده + به‌روزرسانی ==============
  const pLab = sec.querySelector('#kbe-p-lab');
  pLab.innerHTML = `
<div class="kbe-card">
  <h4>آزمایشگر زنده طبقه‌بندی ۱۲بُعدی (رفع باگ d_zav و d_mashaghel)</h4>
  <div class="kbe-row" style="margin-bottom:8px">
    <input id="kbeClsTitle" class="kbe-in" type="text" placeholder="عنوان سند / بخشنامه (اختیاری)">
    <select id="kbeClsSample" class="kbe-sel"><option value="">انتخاب نمونه از DOC_BASE داخلی...</option></select>
    <button id="kbeClsRun" class="kbe-btn" type="button">طبقه‌بندی متن</button>
    <button id="kbeAuditAll" class="kbe-btn sec" type="button">ممیزی کل مخزن m1</button>
  </div>
  <textarea id="kbeClsText" class="kbe-ta" placeholder="متن یک بخشنامه، ماده قانونی یا شرح محصول بانکی را اینجا بچسبانید..."></textarea>
  <div id="kbeClsOut" style="margin-top:10px"></div>
</div>
<div class="kbe-card">
  <h4>مکانیزم به‌روزرسانی مستمر پایگاه دانش (Import / Export Update Pack)</h4>
  <p class="kbe-muted">می‌توانید بسته JSON منابع یا مدخل‌های جدید/اصلاح‌شده را وارد کنید (با حفظ تاریخچه در UPDATE_LOG)، یا گزارش کامل فعلی را برای نگهداری نسخه پشتیبان دانلود نمایید. داده‌ها در این نسخه در حافظه نشست اعمال می‌شوند.</p>
  <div class="kbe-row" style="margin-bottom:8px">
    <button id="kbeExpFull" class="kbe-btn sec" type="button">خروجی کامل پایگاه دانش (JSON)</button>
    <button id="kbeExpTpl" class="kbe-btn sec" type="button">دانلود الگوی بسته به‌روزرسانی</button>
    <label class="kbe-btn sec" style="display:inline-block">بارگذاری فایل JSON<input id="kbeImpFile" type="file" accept=".json,application/json" style="display:none"></label>
  </div>
  <textarea id="kbeImpText" class="kbe-ta" placeholder='{"sources":[...],"entries":[...],"logs":[...]}'></textarea>
  <div class="kbe-row" style="margin-top:8px">
    <button id="kbeImpBtn" class="kbe-btn" type="button">اعتبارسنجی و افزودن بسته</button>
    <span id="kbeImpMsg" class="kbe-muted"></span>
  </div>
</div>
`;
  const smpSel = pLab.querySelector('#kbeClsSample');
  getDocBase().forEach(d => {
    const o = document.createElement('option');
    o.value = d.id;
    o.textContent = `${d.id} — ${(d.title || '').slice(0, 50)}`;
    smpSel.appendChild(o);
  });
  smpSel.onchange = () => {
    const id = smpSel.value;
    const db = getDocBase();
    if(!id || !db.length) return;
    const d = db.find(x => x.id === id);
    if(!d) return;
    pLab.querySelector('#kbeClsTitle').value = d.title || '';
    pLab.querySelector('#kbeClsText').value = KB.docToText(d, getKbt());
    runCls();
  };
  function runCls(){
    const title = pLab.querySelector('#kbeClsTitle').value;
    const text = pLab.querySelector('#kbeClsText').value;
    if(!title.trim() && !text.trim()){ pLab.querySelector('#kbeClsOut').innerHTML = '<div class="kbe-warn">عنوان یا متن سند را وارد کنید.</div>'; return; }
    const c = T.classify(text, title);
    const code = T.canonicalCode(c);
    pLab.querySelector('#kbeClsOut').innerHTML = `
      <div class="kbe-sec-box">
        <b>کد متعارف (Canonical Code):</b>
        <div class="kbe-mono" style="margin:6px 0">${esc(code || 'بدون تطابق')}</div>
        <div><b>حوزه‌های اصلی:</b> ${c.primary.map(d => `<span class="kbe-bdg" style="background:${d.color};color:#fff">${esc(d.id)} ${esc(d.title)} (${d.score})</span>`).join('') || '—'}</div>
        <div style="margin-top:4px"><b>حوزه‌های ثانویه (با آستانه دوگانه):</b> ${c.secondary.map(d => `<span class="kbe-bdg" style="background:#eef4f6;color:#12424d">${esc(d.id)} ${esc(d.title)} (${d.score} | ${d.pages}ص)</span>`).join('') || '—'}</div>
        <div style="margin-top:4px"><b>بُعدها (Facets):</b> ${Object.entries(c.facets).map(([k,v]) => `<b>${esc(k)}</b>: ${esc(v.join(', '))}`).join(' | ') || '—'}</div>
        <div style="margin-top:4px"><b>مفاهیم BankingTermsPilot:</b> ${esc(c.concepts.slice(0,12).map(x => x.label).join('، ') || '—')}</div>
        <div style="margin-top:4px"><b>نگاشت BT_CATS قدیمی:</b> ${esc(c.legacy_bt_cats.join(', ') || '—')} | <b>ارجاعات متنی استخراج‌شده:</b> ${c.refs.length}</div>
      </div>`;
  }
  pLab.querySelector('#kbeClsRun').onclick = runCls;
  pLab.querySelector('#kbeAuditAll').onclick = () => {
    const db = getDocBase();
    const kbt = getKbt();
    if(!db.length){ pLab.querySelector('#kbeClsOut').innerHTML = '<div class="kbe-warn">مخزن DOC_BASE در دسترس نیست.</div>'; return; }
    const rows = db.map(d => {
      const txt = KB.docToText(d, kbt);
      const c = T.classify(txt, d.title, { ownNo: d.no });
      return `<tr><td><b>${esc(d.id)}</b></td><td>${esc((d.title||'').slice(0,48))}</td><td>${esc(c.primary.map(x=>x.id).join(', ')||'—')}</td><td>${esc(c.secondary.map(x=>x.id).join(', ')||'—')}</td><td>${c.refs.length}</td><td>${c.concepts.length}</td></tr>`;
    }).join('');
    pLab.querySelector('#kbeClsOut').innerHTML = `<div class="kbe-tbl-wrap"><table class="kbe-tbl"><thead><tr><th>شناسه</th><th>عنوان</th><th>اصلی</th><th>ثانویه</th><th>ارجاع</th><th>مفهوم</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  };
  pLab.querySelector('#kbeExpFull').onclick = () => downloadBlob('banking_knowledge_base_snapshot.json', JSON.stringify({
    exported_at: new Date().toISOString(),
    version: KB.version,
    source_categories: KB.SOURCE_CATEGORIES,
    sources: KB.SOURCES,
    entries: KB.ENTRIES,
    update_log: KB.UPDATE_LOG,
    gaps: KB.KNOWN_GAPS
  }, null, 2), 'application/json');
  pLab.querySelector('#kbeExpTpl').onclick = () => downloadBlob('kb_update_pack_template.json', JSON.stringify({
    sources: [{ id:'SRC-NEW-001', cat:'SC01', title:'عنوان بخشنامه جدید', pub_date:'۱۴۰۵/۱۰/۰۱', effective_date:'۱۴۰۵/۱۰/۱۵', last_updated:'۱۴۰۵/۱۰/۰۱', issuer:'بانک مرکزی ج.ا.ایران', read_level:'fetched_full_or_summary', read_detail:'متن کامل PDF خوانده شد', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['کلیدواژه'], requirements:'خلاصه الزامات واقعی', links:[], conflicts:'ندارد', storage_target:'B05', citation:'شماره رسمی بخشنامه و URL' }],
    entries: [],
    logs: [{ date:'۱۴۰۵/۱۰/۰۱', type:'به‌روزرسانی رسمی', status:'فعال', summary:'افزودن متن کامل بخشنامه جدید', refs:['SRC-NEW-001'] }]
  }, null, 2), 'application/json');
  pLab.querySelector('#kbeImpFile').onchange = async e => {
    const f = e.target.files && e.target.files[0];
    if(!f) return;
    pLab.querySelector('#kbeImpText').value = await f.text();
  };
  pLab.querySelector('#kbeImpBtn').onclick = () => {
    const msg = pLab.querySelector('#kbeImpMsg');
    try {
      const pack = JSON.parse(pLab.querySelector('#kbeImpText').value);
      const res = KB.importUpdatePack(pack);
      msg.style.color = '#0f6d43';
      msg.textContent = `ثبت شد: +${res.addedSources} منبع، ${res.updatedSources} اصلاح، +${res.addedEntries} مدخل، +${res.addedLogs} لاگ.`;
      refreshHero(); renderEncyc(); renderMastery(); renderSources();
    } catch(err){
      msg.style.color = '#9b1c1c';
      msg.textContent = 'خطا در بسته JSON: ' + err.message;
    }
  };

  // رندر اولیه
  refreshHero();
  renderEncyc();
  renderMastery();
  renderSources();
  root.BankingEngineUI = { version:'1.0.0', switchTab, jumpToSource, runQa };
})(typeof globalThis !== 'undefined' ? globalThis : this);
