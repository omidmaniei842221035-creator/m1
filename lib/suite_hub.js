/* یکپارچه‌ساز نهایی سامانه مشاور اعتباری بانک شهر:
   - سازمان‌دهی نوار کناری رایانه (حذف دکمه تکراری ضرایب میانگین، افزودن آیکن + class="pcx" برای موبایل)
   - نمایش همه ابزارهای جدید در داشبورد (#v-home)، فهرست محاسبه‌گرها (#v-tools) و ابزارهای هوشمند (SM_TOOLS)
   - افزودن میان‌برهای صفحه‌کلید Alt+8 / Alt+9 / Alt+0 و پیوند میان‌ابزاری از تحلیل معدل (acTool) و گزارش (#v-report)
*/
(function(root){
  'use strict';
  if(typeof document === 'undefined' || !document.getElementById) return;

  const goView = (v, push) => {
    if(typeof show === 'function') show(v, push);
    else if(typeof root.show === 'function') root.show(v, push);
  };
  const getHist = () => (typeof HIST !== 'undefined' && Array.isArray(HIST)) ? HIST : (Array.isArray(root.HIST) ? root.HIST : null);
  const ic = (name, sz) => {
    try { return typeof ICON === 'function' ? ICON(name, sz || 19) : ''; } catch(e){ return ''; }
  };

  // ---------- ۱. استایل نوار معرفی مجموعه‌ها در داشبورد (#v-home) ----------
  const st = document.createElement('style');
  st.textContent = `
@media (min-width:900px){
  body.pc #v-home.active{
    grid-template-areas:
      "id qa" "sh1 sh1" "tiles tiles" "sh2 sh4" "scen docs" "sh3 sh3" "kpi kpi" "pro pro" "fine fine" !important;
  }
  body.pc #v-home>.sh-pro-wrap{grid-area:pro;margin-top:20px}
}
.sh-pro-wrap{margin-top:16px;direction:rtl}
.sh-pro-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:10px;margin-top:8px}
.sh-pro-card{border:1px solid #d7e0ea;background:#fff;border-radius:13px;padding:12px 13px;text-align:right;cursor:pointer;display:flex;align-items:flex-start;gap:10px;font-family:inherit;color:#1B2232;transition:transform .12s,box-shadow .12s}
.sh-pro-card:hover{transform:translateY(-1px);box-shadow:0 8px 20px -12px rgba(16,24,40,.35)}
.sh-pro-ic{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;color:#fff;flex:0 0 38px}
.sh-pro-card b{display:block;font-size:13px;font-weight:800;margin-bottom:2px}
.sh-pro-card small{display:block;font-size:11px;color:#526477;line-height:1.65}
.ac-pro-jump{margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#fdf4f5;border:1px solid #e7b8be;color:#7a0c18;border-radius:11px;padding:9px 12px;font-size:12px}
.ac-pro-jump button{border:0;background:#A50F1E;color:#fff;font-family:inherit;font-weight:700;font-size:11.5px;padding:6px 11px;border-radius:8px;cursor:pointer}
`;
  document.head.appendChild(st);

  // ---------- ۲. پاک‌سازی و استانداردسازی نوار کناری (.nav) ----------
  const nav = document.querySelector('.nav');
  if(nav){
    // حذف ۴ دکمه بدون آیکن/بدون کلاس pcx تزریق‌شده توسط اسکریپت‌های قبلی
    ['unified', 'kbengine', 'protools', 'avgpro'].forEach(go => {
      nav.querySelectorAll(`button[data-go="${go}"]`).forEach(el => el.remove());
    });

    // ارتقای دکمه اصلی «ضرایب میانگین» در بخش «ابزارهای تخصصی» برای هایلایت دقیق روی avgpro (بدون دکمه تکراری!)
    const allBtns = Array.from(nav.querySelectorAll('button'));
    const avgOrig = allBtns.find(b => /ضرایب میانگین/.test(b.textContent || ''));
    if(avgOrig){
      avgOrig.dataset.go = 'avgpro';
      avgOrig.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('avgpro', false); };
      const sp = avgOrig.querySelector('span');
      if(sp) sp.textContent = 'ضرایب میانگین (استودیو)';
    }

    // ساخت بخش «مجموعه‌های جامع» با آیکن رسمی بانک شهر + class="pcx" (مخفی در نوار موبایل زیر ۹۰۰px)
    const secTitle = document.createElement('div');
    secTitle.className = 'sb-sec';
    secTitle.textContent = 'مجموعه‌های جامع';
    const mkBtn = (go, iconName, label, kbd) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pcx';
      b.dataset.go = go;
      b.innerHTML = ic(iconName, 19) + '<span>' + label + '</span>' + (kbd ? '<i class="kbd">' + kbd + '</i>' : '');
      b.onclick = () => { const h = getHist(); if(h) h.length = 0; goView(go, false); };
      return b;
    };
    const bUni = mkBtn('unified', 'layers', 'میزکار یکپارچه', 'Alt+8');
    const bKb  = mkBtn('kbengine', 'doc', 'ابر دانشنامه علوم بانکی', 'Alt+9');
    const bPro = mkBtn('protools', 'globe', 'ابزارهای حرفه‌ای ۲۰۲۶', 'Alt+0');

    // درج تمیز قبل از بخش «ابزارهای تخصصی» (یا در انتها اگر نبود)
    const sbSecs = Array.from(nav.querySelectorAll('.sb-sec'));
    const specSec = sbSecs.find(s => /ابزارهای تخصصی/.test(s.textContent || ''));
    if(specSec && specSec.parentNode === nav){
      nav.insertBefore(secTitle, specSec);
      nav.insertBefore(bUni, specSec);
      nav.insertBefore(bKb, specSec);
      nav.insertBefore(bPro, specSec);
    } else {
      nav.append(secTitle, bUni, bKb, bPro);
    }

    // به‌روزرسانی وضعیت فعال دکمه‌ها با نمای جاری
    const curV = (typeof CUR !== 'undefined' && CUR) || (root.CUR || 'home');
    nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.go === curV));
    if(typeof hydrateIcons === 'function') { try { hydrateIcons(nav); } catch(e){} }
  }

  // ---------- ۳. افزودن ۳ مجموعه جدید به فهرست TOOLS (#v-tools) و بازرندر ----------
  const newTools = [
    { id:'protools', t:'ابزارهای حرفه‌ای بین‌المللی ۲۰۲۶', d:'۱۲ موتور آفلاین: بازل ۴ SMA/Output Floor، IFRS 9 ECL، SRP31 d578، RAROC، FRTB، Altman/Beneish، Benford، PSI، ISO 20022 و UCP 600', ic:'globe', col:'#0E7490' },
    { id:'kbengine', t:'ابر دانشنامه هوشمند علوم بانکی', d:'۳۲ مدخل ۱۵فیلدی، ۴۸ منبع، طبقه‌بندی ۱۲بُعدی / ۸۰ زیرحوزه، پرسش‌وپاسخ ۱۰مرحله‌ای و واردکردن بسته به‌روزرسانی JSON', ic:'doc', col:'#155D68' },
    { id:'unified',  t:'میزکار یکپارچه (PDF/OCR، مشاوره و چت)', d:'مشاهده و تحلیل PDF/OCR، بودجه و مقایسه پیشنهادها، چت آزاد محلی و دسترسی متمرکز به همه ابزارها', ic:'layers', col:'#1B2232' }
  ];
  const toolArr = (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) ? TOOLS : (Array.isArray(root.TOOLS) ? root.TOOLS : null);
  if(toolArr){
    for(let i = newTools.length - 1; i >= 0; i--){
      if(!toolArr.some(x => x.id === newTools[i].id)) toolArr.unshift(newTools[i]);
    }
    if(typeof renderToolList === 'function') { try { renderToolList(); } catch(e){} }
  }
  if(typeof openTool === 'function' && !openTool._suiteHubHook){
    const _prevOpen = openTool;
    const wrapped = function(id){
      if(id === 'protools' || id === 'kbengine' || id === 'unified'){
        goView(id, true);
        return;
      }
      return _prevOpen.apply(this, arguments);
    };
    wrapped._suiteHubHook = 1;
    root.openTool = wrapped;
    try { openTool = wrapped; } catch(e){}
  }

  // ---------- ۴. افزودن نوار دسترسی سریع ۴ مجموعه در داشبورد (#v-home) ----------
  const home = document.getElementById('v-home');
  if(home && !home.querySelector('.sh-pro-wrap')){
    const wrap = document.createElement('div');
    wrap.className = 'sh-pro-wrap';
    wrap.innerHTML = `<div class="sh"><h3>ابزارهای تخصصی و مجموعه‌های جدید سامانه</h3><a id="shProToUni">همه ابزارها ‹</a></div>
      <div class="sh-pro-grid">
        <button type="button" class="sh-pro-card" data-shgo="avgpro">
          <span class="sh-pro-ic" style="background:#A50F1E">${ic('wallet',20)}</span>
          <div><b>استودیو ضرایب میانگین</b><small>مقایسه جداول ۱–۷ + همدلی + IRR، نقشه حرارتی، تقسیم سپرده و متن آماده مشتری</small></div>
        </button>
        <button type="button" class="sh-pro-card" data-shgo="protools">
          <span class="sh-pro-ic" style="background:#0E7490">${ic('globe',20)}</span>
          <div><b>ابزارهای حرفه‌ای ۲۰۲۶</b><small>۱۲ موتور بین‌المللی: بازل ۴، IFRS 9، SRP31 d578، RAROC، بنفورد، MRM و ISO 20022</small></div>
        </button>
        <button type="button" class="sh-pro-card" data-shgo="kbengine">
          <span class="sh-pro-ic" style="background:#155D68">${ic('doc',20)}</span>
          <div><b>ابر دانشنامه علوم بانکی</b><small>۳۲ مدخل جامع، ۴۸ منبع، ممیزی اسناد با طبقه‌بندی ۸۰زیرحوزه‌ای و پرسش‌وپاسخ</small></div>
        </button>
        <button type="button" class="sh-pro-card" data-shgo="unified">
          <span class="sh-pro-ic" style="background:#1B2232">${ic('layers',20)}</span>
          <div><b>میزکار یکپارچه</b><small>PDF/OCR، مشاوره مشتری و دانشنامه، تحلیل صورت مالی و چت محلی</small></div>
        </button>
      </div>`;
    home.appendChild(wrap);
    wrap.querySelector('#shProToUni').onclick = () => goView('unified');
    wrap.querySelectorAll('[data-shgo]').forEach(btn => {
      btn.onclick = () => goView(btn.dataset.shgo);
    });
  }

  // ---------- ۵. افزودن ۳ ابزار جدید به فهرست ابزارهای هوشمند (SM_TOOLS) ----------
  try {
    if(typeof SM_TOOLS !== 'undefined' && Array.isArray(SM_TOOLS) && typeof SM_FN !== 'undefined'){
      if(!SM_TOOLS.some(g => g.g === 'مجموعه‌های پیشرفته و بین‌المللی')){
        SM_TOOLS.push({
          g: 'مجموعه‌های پیشرفته و بین‌المللی',
          items: [
            ['avgpro',   'wallet', '#A50F1E', 'استودیو جامع ضرایب میانگین', 'مقایسه هوشمند جداول ۱–۷ + همدلی شهر، هزینه فرصت/IRR، نقشه حرارتی و متن مشاوره مشتری'],
            ['protools', 'globe',  '#0E7490', 'ابزارهای حرفه‌ای بین‌المللی ۲۰۲۶', 'بازل ۴ SMA/CRE20، IFRS 9، SRP31 d578، RAROC، FRTB، Altman/Beneish، Benford، PSI و ISO 20022'],
            ['kbengine', 'doc',    '#155D68', 'ابر دانشنامه هوشمند علوم بانکی', '۳۲ مدخل ۱۵فیلدی، ۴۸ منبع، طبقه‌بندی ۱۲بُعدی و پرسش‌وپاسخ ۱۰مرحله‌ای']
          ]
        });
        SM_FN.avgpro   = () => goView('avgpro');
        SM_FN.protools = () => goView('protools');
        SM_FN.kbengine = () => goView('kbengine');
      }
    }
  } catch(e){}

  // ---------- ۶. پیوند مستقیم از «تحلیل گردش و معدل حساب» (acTool) به استودیو ضرایب میانگین ----------
  try {
    if(typeof acTool === 'function' && !acTool._avgProLink){
      const _origAc = acTool;
      const wrappedAc = function(){
        const r = _origAc.apply(this, arguments);
        const tb = document.getElementById('toolBody');
        if(tb && !tb.querySelector('.ac-pro-jump')){
          const bar = document.createElement('div');
          bar.className = 'ac-pro-jump';
          bar.innerHTML = '<span><b>برای مشاوره کامل مشتری:</b> مقایسه هم‌زمان جداول ۱–۷ و همدلی، نرخ تمام‌شده واقعی (IRR)، تقسیم سپرده و متن آماده مشاوره</span><button type="button">ورود به استودیو ضرایب میانگین ←</button>';
          bar.querySelector('button').onclick = () => {
            try { if(root.AvgCoefAdvisorUI && root.AvgCoefAdvisorUI.loadFromFormIfSet) root.AvgCoefAdvisorUI.loadFromFormIfSet(); } catch(e){}
            goView('avgpro');
          };
          tb.prepend(bar);
        }
        return r;
      };
      wrappedAc._avgProLink = 1;
      root.acTool = wrappedAc;
      try { acTool = wrappedAc; } catch(e){}
    }
  } catch(e){}

  // ---------- ۷. میان‌برهای صفحه‌کلید Alt+8 / Alt+9 / Alt+0 ----------
  document.addEventListener('keydown', e => {
    if(!e.altKey || e.ctrlKey || e.metaKey) return;
    const map = { '8': 'unified', '9': 'kbengine', '0': 'protools' };
    const d = e.code && e.code.startsWith('Digit') ? e.code.slice(5) : e.key;
    if(map[d]){
      e.preventDefault();
      const h = getHist(); if(h) h.length = 0;
      goView(map[d], false);
    }
  });

  root.SuiteHub = { version: '1.0.0', newTools: newTools.map(x => x.id) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
