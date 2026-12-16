/* رابط کاربری ۴تب / ۱۲ ابزار حرفه‌ای بین‌المللی بانکداری — نسخه ۲۰۲۶ (#v-protools) */
(function(root){
  'use strict';
  const C = root.ProBankingCalc;
  const screen = document.getElementById('screen');
  if(!screen || !C) return;

  const esc = s => String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const fmt = (n, d = 2) => Number.isFinite(+n) ? (+n).toLocaleString('en-US', { maximumFractionDigits: d }) : '—';
  const dl = (name, text, mime) => {
    const b = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  };
  const pill = (ok, txt) => `<span class="pt-bdg" style="background:${ok?'#e6f6ee':'#fdecec'};color:${ok?'#0f6d43':'#9b1c1c'}">${esc(txt)}</span>`;

  const getHist = () => (typeof HIST !== 'undefined' && Array.isArray(HIST)) ? HIST : (Array.isArray(root.HIST) ? root.HIST : null);
  const goView = (v, push) => {
    if(typeof show === 'function') show(v, push);
    else if(typeof root.show === 'function') root.show(v, push);
  };

  const st = document.createElement('style');
  st.textContent = `
#v-protools{direction:rtl;color:#173044;padding-bottom:36px}
#v-protools *{box-sizing:border-box}
#v-protools .pt-hero{background:linear-gradient(135deg,#102542 0%,#1d4e89 55%,#0e7490 100%);color:#fff;border-radius:16px;padding:18px 20px;margin-bottom:14px}
#v-protools .pt-hero h2{margin:0 0 6px;font-size:19px;font-weight:800}
#v-protools .pt-hero p{margin:0;font-size:12.5px;line-height:1.85;opacity:.94}
#v-protools .pt-legal{background:#fff4d9;border:1px solid #efd28b;color:#6f4500;border-radius:10px;padding:9px 12px;margin-bottom:12px;font-size:12px;line-height:1.8}
#v-protools .pt-tabs{display:flex;flex-wrap:wrap;gap:6px;background:#eef3f7;padding:6px;border-radius:12px;margin-bottom:14px}
#v-protools .pt-tab{border:0;background:transparent;color:#203d55;font-family:inherit;font-size:12.5px;font-weight:700;padding:8px 12px;border-radius:9px;cursor:pointer;flex:1 1 150px;text-align:center}
#v-protools .pt-tab.on{background:#fff;color:#103c68;box-shadow:0 1px 4px rgba(0,0,0,.1)}
#v-protools .pt-panel{display:none}
#v-protools .pt-panel.on{display:block}
#v-protools .pt-card{background:#fff;border:1px solid #d5e0e8;border-radius:14px;padding:14px 16px;margin-bottom:14px}
#v-protools .pt-card h3{margin:0 0 4px;font-size:15px;color:#103c68;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
#v-protools .pt-sub{font-size:11.5px;color:#546a7b;margin:0 0 11px;line-height:1.8}
#v-protools .pt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:9px;margin-bottom:10px}
#v-protools .pt-fg label{display:block;font-size:11.5px;font-weight:700;color:#2c4b63;margin-bottom:3px}
#v-protools .pt-in,#v-protools .pt-sel,#v-protools .pt-ta{width:100%;font-family:inherit;border:1px solid #c3d2de;border-radius:8px;padding:7px 9px;font-size:12.5px;color:#173044;background:#fff}
#v-protools .pt-ta{min-height:84px;resize:vertical;direction:ltr;text-align:left;font-family:ui-monospace,Consolas,monospace;font-size:11.5px}
#v-protools .pt-btn{border:0;background:#1d4e89;color:#fff;font-family:inherit;font-weight:700;font-size:12px;padding:8px 13px;border-radius:8px;cursor:pointer}
#v-protools .pt-btn.sec{background:#edf3f8;color:#173044;border:1px solid #c4d3df}
#v-protools .pt-btn-row{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin:8px 0}
#v-protools .pt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px;margin:10px 0}
#v-protools .pt-kpi{background:#f5f9fc;border:1px solid #dce6ee;border-radius:10px;padding:9px 10px}
#v-protools .pt-kpi b{display:block;font-size:17px;color:#103c68;direction:ltr;text-align:right}
#v-protools .pt-kpi span{font-size:11px;color:#4f6677}
#v-protools .pt-bdg{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}
#v-protools .pt-src{font-size:11px;color:#4b6274;background:#f7fafc;border-right:3px solid #0e7490;padding:6px 10px;border-radius:6px;margin-top:9px;line-height:1.75}
#v-protools .pt-tbl-wrap{overflow:auto;border:1px solid #dce6ee;border-radius:10px;margin-top:8px}
#v-protools table.pt-tbl{width:100%;border-collapse:collapse;font-size:12px;min-width:560px}
#v-protools table.pt-tbl th,#v-protools table.pt-tbl td{padding:7px 8px;border-bottom:1px solid #e7eff5;text-align:right}
#v-protools table.pt-tbl th{background:#eef4f8;color:#103c68;font-weight:800}
#v-protools .pt-svg{width:100%;height:auto;max-height:240px;display:block;background:#fbfdff;border:1px solid #e2eaf1;border-radius:10px;margin-top:8px}
#v-protools .pt-code{direction:ltr;text-align:left;font-family:ui-monospace,Consolas,monospace;font-size:11.5px;background:#0f1f33;color:#e4f0fb;padding:10px 12px;border-radius:10px;overflow:auto;white-space:pre;max-height:260px}
#v-protools .pt-chk{display:flex;align-items:center;gap:6px;font-size:12px;color:#203d55;margin-top:18px}
#v-protools .pt-note{background:#fdecec;border:1px solid #f0bcbc;color:#7f1d1d;border-radius:8px;padding:8px 10px;font-size:12px;margin-top:7px}
#v-protools .pt-ok{background:#e6f6ee;border:1px solid #a7dfbe;color:#0f6d43;border-radius:8px;padding:8px 10px;font-size:12px;margin-top:7px}
`;
  document.head.appendChild(st);

  const sec = document.createElement('section');
  sec.id = 'v-protools';
  sec.className = 'view';
  sec.innerHTML = `
<div class="pt-hero">
  <h2>جعبه ابزار بین‌المللی حرفه‌ای علوم بانکی (نسخه ۲۰۲۶ — ۱۲ موتور محاسباتی آفلاین)</h2>
  <p>پیاده‌سازی محلی و بدون وابستگی اینترنتی تازه‌ترین استانداردهای ۲۰۲۵–۲۰۲۶ جهان: <b>بازل ۳ نهایی (OPE25 SMA، CRE20، Output Floor)</b>، <b>IFRS 9 ECL (اصلاحات مه ۲۰۲۴)</b>، <b>CAMELS و LCR/NSFR</b>، <b>BCBS SRP31 / d578 IRRBB (۲۱ ارز)</b>، <b>FTP/RAROC/EVA</b>، <b>FRTB 97.5% ES</b>، <b>Altman Z/EM &amp; Beneish M-Score</b>، <b>Benford's Law AML</b>، <b>MRM (PSI/KS/Gini/Brier)</b>، <b>ISO 20022 pacs.008 SR2026 / IBAN / LEI</b>، <b>UCP 600 / URDG 758</b> و <b>BCBS POR</b>.</p>
</div>
<div class="pt-legal"><b>تذکر حقوقی مهم:</b> تمام ابزارهای این بخش بر اساس استانداردهای و رویه‌های بین‌المللی (BCBS، IASB، ISO، ICC و ادبیات آکادمیک) ساخته شده‌اند و <b>به‌صورت خودکار در جمهوری اسلامی ایران قانون لازم‌الاجرا نیستند</b>. برای تصمیم‌گیری رسمی باید قوانین ملی، بخشنامه‌های جاری بانک مرکزی و مقررات داخلی بانک ملاک قرار گیرند.</div>
<div class="pt-tabs">
  <button class="pt-tab on" data-pttab="cap">۱. سرمایه، بازل ۴، IFRS 9 و CAMELS</button>
  <button class="pt-tab" data-pttab="alm">۲. IRRBB، FTP/RAROC و اوراق/FRTB</button>
  <button class="pt-tab" data-pttab="crd">۳. تحلیل شرکتی، Benford AML و MRM</button>
  <button class="pt-tab" data-pttab="pay">۴. ISO 20022، تجارت و تاب‌آوری</button>
</div>
<div class="pt-panel on" id="pt-p-cap"></div>
<div class="pt-panel" id="pt-p-alm"></div>
<div class="pt-panel" id="pt-p-crd"></div>
<div class="pt-panel" id="pt-p-pay"></div>
`;
  screen.appendChild(sec);

  if(typeof TITLES !== 'undefined' && TITLES) TITLES.protools = ['ابزارهای حرفه‌ای ۲۰۲۶', '۱۲ موتور استاندارد بین‌المللی • ۱۰۰٪ آفلاین'];
  else if(root.TITLES) root.TITLES.protools = ['ابزارهای حرفه‌ای ۲۰۲۶', '۱۲ موتور استاندارد بین‌المللی • ۱۰۰٪ آفلاین'];

  const nav = document.querySelector('.nav');
  if(nav){
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.go = 'protools'; b.textContent = 'ابزارهای حرفه‌ای ۲۰۲۶';
    b.onclick = () => { const h = getHist(); if(h) h.length = 0; goView('protools', false); };
    const kbBtn = nav.querySelector('button[data-go="kbengine"]');
    if(kbBtn) kbBtn.after(b);
    else { const uBtn = nav.querySelector('button[data-go="unified"]'); if(uBtn) uBtn.after(b); else nav.prepend(b); }
  }

  const uniGrid = document.querySelector('#v-unified .uni-grid');
  if(uniGrid){
    const card = document.createElement('button');
    card.className = 'uni-card';
    card.style.borderColor = '#1d4e89';
    card.style.background = '#f0f5fb';
    card.innerHTML = '<b>ابزارهای حرفه‌ای بین‌المللی ۲۰۲۶</b><small>۱۲ موتور تحلیلی: بازل ۴ SMA/Output Floor، IFRS 9 ECL، SRP31 d578، RAROC، Beneish، Benford، PSI، ISO 20022 و UCP 600</small>';
    card.onclick = () => goView('protools');
    uniGrid.prepend(card);
  }

  const kbHero = document.querySelector('#v-kbengine .kbe-hero');
  if(kbHero){
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.textContent = 'ورود به ۱۲ ابزار محاسباتی بین‌المللی ۲۰۲۶ ←';
    jump.style.cssText = 'margin-top:10px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.18);color:#fff;font-family:inherit;font-weight:700;font-size:12px;padding:6px 12px;border-radius:8px;cursor:pointer';
    jump.onclick = () => goView('protools');
    kbHero.appendChild(jump);
  }

  sec.querySelector('.pt-tabs').addEventListener('click', e => {
    const b = e.target.closest('.pt-tab');
    if(!b) return;
    sec.querySelectorAll('.pt-tab').forEach(x => x.classList.toggle('on', x === b));
    sec.querySelectorAll('.pt-panel').forEach(p => p.classList.toggle('on', p.id === 'pt-p-' + b.dataset.pttab));
  });

  // =========================================================================
  // TAB 1: OPE25 SMA + CRE20 + Output Floor | IFRS 9 ECL | LCR/NSFR/CAMELS
  // =========================================================================
  const pCap = sec.querySelector('#pt-p-cap');
  pCap.innerHTML = `
<div class="pt-card">
  <h3><span>۱. ریسک عملیاتی بازل ۴ (OPE25 SMA) + وزن ریسک CRE20 + کف خروجی (Output Floor)</span><span class="pt-bdg" style="background:#e8f1fb;color:#103c68">بازل ۳ نهایی / CRR3</span></h3>
  <p class="pt-sub">محاسبه دقیق BIC در سطل‌های ۱ و ۳۰ میلیارد یورو (۱۲٪/۱۵٪/۱۸٪)، ILM لگاریتمی با کلید خنثی‌سازی (EU CRR3 / UK PRA / پیشنهاد مارس ۲۰۲۶ آمریکا)، محاسبه‌گر سریع CRE20 (شامل LTV مسکن و عدم تطابق ارز) و نمودار Output Floor تا ۷۲.۵٪.</p>
  <div class="pt-grid">
    <div class="pt-fg"><label>درآمد سود/مرابحه (میلیارد یورو)</label><input id="smaIntInc" class="pt-in" type="number" step="0.1" value="42"></div>
    <div class="pt-fg"><label>هزینه سود (میلیارد یورو)</label><input id="smaIntExp" class="pt-in" type="number" step="0.1" value="18"></div>
    <div class="pt-fg"><label>دارایی مولد سود (سقف ۲.۲۵٪)</label><input id="smaIEA" class="pt-in" type="number" step="1" value="900"></div>
    <div class="pt-fg"><label>سود سهام دریافتی</label><input id="smaDiv" class="pt-in" type="number" step="0.1" value="0.5"></div>
    <div class="pt-fg"><label>درآمد کارمزد / هزینه کارمزد (بزرگتر)</label><input id="smaFeeI" class="pt-in" type="number" step="0.1" value="8"></div>
    <div class="pt-fg"><label>هزینه کارمزد</label><input id="smaFeeE" class="pt-in" type="number" step="0.1" value="2.5"></div>
    <div class="pt-fg"><label>سایر درآمد عملیاتی</label><input id="smaOthI" class="pt-in" type="number" step="0.1" value="2.0"></div>
    <div class="pt-fg"><label>سایر هزینه عملیاتی</label><input id="smaOthE" class="pt-in" type="number" step="0.1" value="3.2"></div>
    <div class="pt-fg"><label>|سود/زیان معاملاتی| + |دفتر بانکی|</label><input id="smaTrd" class="pt-in" type="number" step="0.1" value="1.5"></div>
    <div class="pt-fg"><label>خالص P&amp;L دفتر بانکی</label><input id="smaBnk" class="pt-in" type="number" step="0.1" value="0.8"></div>
    <div class="pt-fg"><label>حوزه نظارتی (ILM)</label><select id="smaReg" class="pt-sel">
      <option value="BCBS">BCBS جهانی (با ILM واقعی)</option>
      <option value="EU_CRR3_ILM1">اتحادیه اروپا CRR3 (ILM = 1)</option>
      <option value="UK_PRA_ILM1">انگلستان PRA 2027 (ILM = 1)</option>
      <option value="US_2026_ILM1">پیشنهاد مارس ۲۰۲۶ آمریکا (ILM = 1)</option>
    </select></div>
    <div class="pt-fg"><label>زیان‌های سالانه ۱۰ساله (با کاما)</label><input id="smaLoss" class="pt-in" type="text" value="0.22,0.18,0.41,0.30,0.25,0.52,0.29,0.35,0.28,0.31"></div>
  </div>
  <div id="smaOut"></div>
  <hr style="border:0;border-top:1px dashed #d5e0e8;margin:14px 0">
  <div class="pt-grid">
    <div class="pt-fg"><label>CRE20 طبقه دارایی</label><select id="creCls" class="pt-sel">
      <option value="res_re">مسکن (مبتنی بر LTV)</option>
      <option value="unrated_corporate">شرکتی بدون رتبه (۱۰۰٪)</option>
      <option value="unrated_sme">SME بدون رتبه (۸۵٪)</option>
      <option value="corp_ig_unrated">شرکتی درجه سرمایه‌گذاری (۶۵٪)</option>
      <option value="reg_retail">خرد نظارتی (۷۵٪)</option>
      <option value="bank_a">بانک A+ تا A- (۳۰٪)</option>
      <option value="bank_scra_b">بانک SCRA Grade B (۷۵٪)</option>
      <option value="sov_bb_b">دولت BB+ تا B- (۱۰۰٪)</option>
      <option value="default_past_due">معوق/نکول‌شده (۱۵۰٪)</option>
    </select></div>
    <div class="pt-fg"><label>مبلغ در معرض نکول (EAD)</label><input id="creEad" class="pt-in" type="number" value="500"></div>
    <div class="pt-fg"><label>ضریب تبدیل اعتباری CCF (%)</label><input id="creCcf" class="pt-in" type="number" value="100"></div>
    <div class="pt-fg"><label>نسبت LTV مسکن (%)</label><input id="creLtv" class="pt-in" type="number" value="75"></div>
    <div class="pt-fg"><label class="pt-chk"><input id="creCF" type="checkbox">وابسته به درآمد اجاره</label></div>
    <div class="pt-fg"><label class="pt-chk"><input id="creFX" type="checkbox">عدم تطابق ارزی (×۱.۵)</label></div>
  </div>
  <div id="creOut"></div>
  <hr style="border:0;border-top:1px dashed #d5e0e8;margin:14px 0">
  <div class="pt-grid">
    <div class="pt-fg"><label>RWA مدل داخلی (IRB/IMA)</label><input id="ofMod" class="pt-in" type="number" value="120"></div>
    <div class="pt-fg"><label>RWA روش استاندارد (SA)</label><input id="ofStd" class="pt-in" type="number" value="200"></div>
    <div class="pt-fg"><label>جدول گذار Output Floor</label><select id="ofSch" class="pt-sel">
      <option value="EU_CRR3">اتحادیه اروپا CRR3 (۲۰۲۵–۲۰۳۰)</option>
      <option value="UK_B31">انگلستان Basel 3.1 (۲۰۲۷–۲۰۳۰)</option>
      <option value="BCBS_RBC90">بازل RBC90 (۲۰۲۳–۲۰۲۸)</option>
    </select></div>
  </div>
  <div id="ofOut"></div>
  <div class="pt-src">منابع: <b>BIS OPE25</b> (به‌روزرسانی ۵ ژوئیه ۲۰۲۴)، <b>CRE20</b>، <b>EU CRR3 Art. 92 &amp; 465</b> و <b>ORX / US Mar 2026 Re-proposal</b>. (الزام خودکار در ایران ندارد.)</div>
</div>

<div class="pt-card">
  <h3><span>۲. موتور IFRS 9 — زیان اعتباری مورد انتظار سه‌مرحله‌ای (ECL) و SICR</span><span class="pt-bdg" style="background:#eef2ff;color:#3730a3">IFRS 9 + اصلاحات مه ۲۰۲۴</span></h3>
  <p class="pt-sub">محاسبه دقیق بقای تجمعی <code>Σ S(t-1)×PD(t)×LGD(t)×EAD(t)×DF(t)</code> تحت ۳ سناریوی کلان وزن‌دار با پشتیبان ۳۰/۹۰ روز تأخیر و کنترل پایه شناسایی سود (ناخالص در Stage 1/2، خالص در Stage 3).</p>
  <div class="pt-grid">
    <div class="pt-fg"><label>مانده تسهیلات (EAD)</label><input id="i9Ead" class="pt-in" type="number" value="1000"></div>
    <div class="pt-fg"><label>LGD (%)</label><input id="i9Lgd" class="pt-in" type="number" value="45"></div>
    <div class="pt-fg"><label>نرخ سود مؤثر سالانه EIR (%)</label><input id="i9Eir" class="pt-in" type="number" value="20"></div>
    <div class="pt-fg"><label>سررسید باقیمانده (سال)</label><input id="i9Mat" class="pt-in" type="number" value="5"></div>
    <div class="pt-fg"><label>PD ۱۲ماهه زمان اعطا (%)</label><input id="i9Orig" class="pt-in" type="number" step="0.1" value="1.5"></div>
    <div class="pt-fg"><label>PD ۱۲ماهه فعلی (%)</label><input id="i9Curr" class="pt-in" type="number" step="0.1" value="4.2"></div>
    <div class="pt-fg"><label>روزهای تأخیر (DPD)</label><input id="i9Dpd" class="pt-in" type="number" value="35"></div>
    <div class="pt-fg"><label>وزن سناریوی پایه/خوش/بد (%)</label><input id="i9W" class="pt-in" type="text" value="50,25,25"></div>
    <div class="pt-fg"><label class="pt-chk"><input id="i9Watch" type="checkbox">تحت نظر / امهال (SICR)</label></div>
    <div class="pt-fg"><label class="pt-chk"><input id="i9Def" type="checkbox">شواهد نکول قطعی</label></div>
  </div>
  <div id="i9Out"></div>
  <div class="pt-src">منبع: <b>IFRS 9.5.4–5.5</b> و اصلاحات مه ۲۰۲۴ لازم‌الاجرا از ۱ ژانویه ۲۰۲۶ (تسویه الکترونیکی بدهی و SPPI مرتبط با ESG/غیرقابل رجوع). در ایران استاندارد حسابداری ملی و بخشنامه ذخیره‌گیری بانک مرکزی مرجع قانونی هستند.</div>
</div>

<div class="pt-card">
  <h3><span>۳. داشبورد نقدینگی (LCR / NSFR / Leverage) و رتبه‌بندی سلامت بانک (CAMELS)</span><span class="pt-bdg" style="background:#e6f6ee;color:#0f6d43">بازل ۳ + CAMELS 1–5</span></h3>
  <div class="pt-grid">
    <div class="pt-fg"><label>HQLA سطح ۱</label><input id="lqL1" class="pt-in" type="number" value="110"></div>
    <div class="pt-fg"><label>HQLA سطح ۲A (تنزیل ۱۵٪)</label><input id="lqL2a" class="pt-in" type="number" value="30"></div>
    <div class="pt-fg"><label>HQLA سطح ۲B (تنزیل ۵۰٪)</label><input id="lqL2b" class="pt-in" type="number" value="10"></div>
    <div class="pt-fg"><label>خروجی نقدی استرس ۳۰روزه</label><input id="lqOut" class="pt-in" type="number" value="150"></div>
    <div class="pt-fg"><label>ورودی نقدی ۳۰روزه (سقف ۷۵٪)</label><input id="lqIn" class="pt-in" type="number" value="40"></div>
    <div class="pt-fg"><label>ASF (تأمین مالی پایدار موجود)</label><input id="lqAsf" class="pt-in" type="number" value="620"></div>
    <div class="pt-fg"><label>RSF (مورد نیاز)</label><input id="lqRsf" class="pt-in" type="number" value="510"></div>
    <div class="pt-fg"><label>سرمایه لایه ۱ (Tier 1)</label><input id="lqT1" class="pt-in" type="number" value="54"></div>
    <div class="pt-fg"><label>کل مواجهه اهرمی</label><input id="lqExp" class="pt-in" type="number" value="900"></div>
    <div class="pt-fg"><label>CAR (%) [C:۲۰٪]</label><input id="cmCar" class="pt-in" type="number" step="0.1" value="12.5"></div>
    <div class="pt-fg"><label>NPL (%) [A:۲۰٪]</label><input id="cmNpl" class="pt-in" type="number" step="0.1" value="3.1"></div>
    <div class="pt-fg"><label>نسبت کارایی (%) [M:۲۵٪]</label><input id="cmEff" class="pt-in" type="number" step="0.1" value="34"></div>
    <div class="pt-fg"><label>ROAA (%) [E:۷.۵٪]</label><input id="cmRoa" class="pt-in" type="number" step="0.1" value="1.3"></div>
    <div class="pt-fg"><label>ROACE (%) [E:۷.۵٪]</label><input id="cmRoe" class="pt-in" type="number" step="0.1" value="19"></div>
    <div class="pt-fg"><label>LDR (%) [L:۱۰٪]</label><input id="cmLdr" class="pt-in" type="number" step="0.1" value="68"></div>
    <div class="pt-fg"><label>اوراق/دارایی (%) [S:۱۰٪]</label><input id="cmSec" class="pt-in" type="number" step="0.1" value="66"></div>
  </div>
  <div id="lqOutBox"></div>
  <div class="pt-src">منابع: <b>Basel III LCR/NSFR/Leverage</b> (آستانه‌ها ≥۱۰۰٪ / ≥۳٪) و <b>CAMELS Composite</b> (وزن‌های استاندارد C:۲۰٪ A:۲۰٪ M:۲۵٪ E:۱۵٪ L:۱۰٪ S:۱۰٪).</div>
</div>
`;

  function runCap(){
    const sma = C.calcSMA({
      intInc: pCap.querySelector('#smaIntInc').value, intExp: pCap.querySelector('#smaIntExp').value,
      iea: pCap.querySelector('#smaIEA').value, divInc: pCap.querySelector('#smaDiv').value,
      feeInc: pCap.querySelector('#smaFeeI').value, feeExp: pCap.querySelector('#smaFeeE').value,
      otherOpInc: pCap.querySelector('#smaOthI').value, otherOpExp: pCap.querySelector('#smaOthE').value,
      tradingPL: pCap.querySelector('#smaTrd').value, bankingPL: pCap.querySelector('#smaBnk').value,
      regime: pCap.querySelector('#smaReg').value, annualLosses: pCap.querySelector('#smaLoss').value
    });
    pCap.querySelector('#smaOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${fmt(sma.bi, 3)}</b><span>BI (ILDC:${fmt(sma.ildc,2)} / SC:${fmt(sma.sc,2)} / FC:${fmt(sma.fc,2)})</span></div>
      <div class="pt-kpi"><b>${fmt(sma.bic, 3)}</b><span>BIC (سطل ${sma.bucket})</span></div>
      <div class="pt-kpi"><b>${fmt(sma.ilm, 4)}</b><span>ILM (LC:${fmt(sma.lc,2)})</span></div>
      <div class="pt-kpi"><b>${fmt(sma.orc, 3)}</b><span>سرمایه عملیاتی ORC</span></div>
      <div class="pt-kpi"><b>${fmt(sma.rwa, 2)}</b><span>RWA عملیاتی (۱۲.۵×ORC)</span></div>
    </div><p class="pt-sub" style="margin:0">${esc(sma.ilmNote)}${sma.ildcCapApplied?' • سقف ۲.۲۵٪ دارایی مولد سود اعمال شد.':''}</p>`;

    const cre = C.cre20RiskWeight({
      exposureClass: pCap.querySelector('#creCls').value, ead: pCap.querySelector('#creEad').value,
      ccf: pCap.querySelector('#creCcf').value, ltv: pCap.querySelector('#creLtv').value,
      cfDependent: pCap.querySelector('#creCF').checked, currencyMismatch: pCap.querySelector('#creFX').checked
    });
    pCap.querySelector('#creOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${cre.rw}%</b><span>وزن ریسک CRE20</span></div>
      <div class="pt-kpi"><b>${fmt(cre.effEad, 2)}</b><span>EAD مؤثر پس از CCF</span></div>
      <div class="pt-kpi"><b>${fmt(cre.rwa, 2)}</b><span>RWA اعتباری</span></div>
      <div class="pt-kpi"><b>${fmt(cre.minCap8, 2)}</b><span>حداقل سرمایه پایه ۸٪</span></div>
    </div>`;

    const of = C.calcOutputFloor(pCap.querySelector('#ofMod').value, pCap.querySelector('#ofStd').value, pCap.querySelector('#ofSch').value);
    const maxV = Math.max(...of.rows.map(r => Math.max(r.finalRWA, of.standardisedRWA)), 1);
    const W = 560, H = 165, pad = 34;
    const bw = (W - pad * 2) / of.rows.length;
    const bars = of.rows.map((r, i) => {
      const x = pad + i * bw + 8;
      const fh = (r.floorRWA / maxV) * (H - 46);
      const mh = (of.modelledRWA / maxV) * (H - 46);
      return `<rect x="${x}" y="${H - 26 - mh}" width="${(bw - 18)/2}" height="${mh}" fill="#94a3b8" rx="3"/>
        <rect x="${x + (bw - 18)/2 + 2}" y="${H - 26 - fh}" width="${(bw - 18)/2}" height="${fh}" fill="${r.binding?'#b91c1c':'#0e7490'}" rx="3"/>
        <text x="${x + (bw - 16)/2}" y="${H - 10}" font-size="10" text-anchor="middle" fill="#334155">${r.year} (${r.pct}%)</text>`;
    }).join('');
    pCap.querySelector('#ofOut').innerHTML = `
      <div class="pt-kpis">
        <div class="pt-kpi"><b>${of.modelToStdPct}%</b><span>نسبت RWA مدلی به استاندارد</span></div>
        <div class="pt-kpi"><b>${of.firstBindYear || 'قفل نمی‌شود'}</b><span>اولین سال اثرگذاری کف</span></div>
        <div class="pt-kpi"><b>${fmt(of.rows[of.rows.length - 1].finalRWA, 1)}</b><span>RWA نهایی در ۷۲.۵٪</span></div>
      </div>
      <svg class="pt-svg" viewBox="0 0 ${W} ${H}">${bars}
        <text x="${pad}" y="14" font-size="10" fill="#475569">خاکستری: RWA مدل داخلی | آبی: کف غیرمؤثر | قرمز: کف مؤثر (Bind)</text>
      </svg>`;

    const ws = String(pCap.querySelector('#i9W').value || '50,25,25').split(',').map(Number);
    const i9 = C.calcIFRS9ECL({
      ead: pCap.querySelector('#i9Ead').value, lgd: pCap.querySelector('#i9Lgd').value,
      eir: pCap.querySelector('#i9Eir').value, maturityYears: pCap.querySelector('#i9Mat').value,
      origPD12: pCap.querySelector('#i9Orig').value, currPD12: pCap.querySelector('#i9Curr').value,
      dpd: pCap.querySelector('#i9Dpd').value, watchlist: pCap.querySelector('#i9Watch').checked,
      creditImpaired: pCap.querySelector('#i9Def').checked,
      wBase: ws[0] || 50, wUp: ws[1] || 25, wDown: ws[2] || 25
    });
    pCap.querySelector('#i9Out').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>Stage ${i9.stage}</b><span>مرحله تخصیص‌یافته (${i9.horizonYears} سال)</span></div>
      <div class="pt-kpi"><b>${fmt(i9.totalECL, 2)}</b><span>ECL موزون کل (${i9.coveragePct}%)</span></div>
      <div class="pt-kpi"><b>${fmt(i9.netCarrying, 2)}</b><span>مانده دفتری خالص</span></div>
      <div class="pt-kpi"><b>${fmt(i9.interestAccrualBase, 2)}</b><span>مبنای شناسایی سود</span></div>
    </div><p class="pt-sub" style="margin:0">${esc(i9.reason)} — ${esc(i9.interestNote)}</p>
    <div class="pt-tbl-wrap"><table class="pt-tbl"><thead><tr><th>سناریو</th><th>وزن</th><th>ضریب PD</th><th>ECL سناریو</th><th>سهم موزون</th></tr></thead>
    <tbody>${i9.scenarios.map(s => `<tr><td>${esc(s.label)}</td><td>${s.weightPct}%</td><td>${s.mult}×</td><td>${fmt(s.ecl,2)}</td><td><b>${fmt(s.weightedECL,2)}</b></td></tr>`).join('')}</tbody></table></div>`;

    const lq = C.calcLiquidityAndCAMELS({
      hqlaL1: pCap.querySelector('#lqL1').value, hqlaL2A: pCap.querySelector('#lqL2a').value,
      hqlaL2B: pCap.querySelector('#lqL2b').value, outflows30: pCap.querySelector('#lqOut').value,
      inflows30: pCap.querySelector('#lqIn').value, asf: pCap.querySelector('#lqAsf').value,
      rsf: pCap.querySelector('#lqRsf').value, tier1: pCap.querySelector('#lqT1').value,
      totalExposure: pCap.querySelector('#lqExp').value, car: pCap.querySelector('#cmCar').value,
      npl: pCap.querySelector('#cmNpl').value, effRatio: pCap.querySelector('#cmEff').value,
      roaa: pCap.querySelector('#cmRoa').value, roace: pCap.querySelector('#cmRoe').value,
      ldr: pCap.querySelector('#cmLdr').value, secRatio: pCap.querySelector('#cmSec').value
    });
    pCap.querySelector('#lqOutBox').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${lq.lcr.ratio}%</b><span>LCR ${pill(lq.lcr.pass, lq.lcr.pass?'≥100%':'کسری')}</span></div>
      <div class="pt-kpi"><b>${lq.nsfr.ratio}%</b><span>NSFR ${pill(lq.nsfr.pass, lq.nsfr.pass?'≥100%':'کسری')}</span></div>
      <div class="pt-kpi"><b>${lq.leverage.ratio}%</b><span>اهرم ${pill(lq.leverage.pass, lq.leverage.pass?'≥3%':'کسری')}</span></div>
      <div class="pt-kpi"><b>${lq.camels.composite} / 5</b><span>CAMELS: ${esc(lq.camels.label)}</span></div>
    </div><div class="pt-tbl-wrap"><table class="pt-tbl"><thead><tr><th>مؤلفه</th><th>نام</th><th>وزن</th><th>مقدار</th><th>رتبه (۱=بهترین)</th></tr></thead>
    <tbody>${lq.camels.components.map(x => `<tr><td><b>${x.code}</b></td><td>${esc(x.name)}</td><td>${x.weight}%</td><td>${esc(x.value)}</td><td>${pill(x.rating<=2, String(x.rating))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  pCap.querySelectorAll('input,select').forEach(el => el.addEventListener('input', runCap));

  // =========================================================================
  // TAB 2: SRP31 d578 IRRBB | FTP/RAROC/EVA | Bond YTM + FRTB 97.5% ES
  // =========================================================================
  const pAlm = sec.querySelector('#pt-p-alm');
  pAlm.innerHTML = `
<div class="pt-card">
  <h3><span>۴. موتور ریسک نرخ بهره دفتر بانکی — BCBS SRP31 / d578 (تجدید کالیبراسیون ۲۰۲۶)</span><span class="pt-bdg" style="background:#e8f1fb;color:#103c68">۲۱ ارز + ۶ شوک</span></h3>
  <p class="pt-sub">مجهز به جدول کامل شوک‌های مصوب ژوئیه ۲۰۲۴ کمیته بازل (لازم‌الاجرا از ۱ ژانویه ۲۰۲۶؛ قابل مقایسه با EU 2024/856)، توابع نمایی <code>e<sup>-t/4</sup></code>، نمودار ۶ منحنی شوک و آزمون‌های نظارتی <b>ΔEVE &gt; ۱۵٪ Tier 1</b> و <b>ΔNII &gt; ۵٪ Tier 1</b>.</p>
  <div class="pt-grid">
    <div class="pt-fg"><label>ارز (جدول SRP31 d578)</label><select id="irCcy" class="pt-sel">${Object.keys(C.SRP31_SHOCKS).map(k => `<option value="${k}">${k}</option>`).join('')}</select></div>
    <div class="pt-fg"><label>سرمایه لایه ۱ (Tier 1)</label><input id="irT1" class="pt-in" type="number" value="180"></div>
    <div class="pt-fg"><label>نرخ پایه تنزیل (%)</label><input id="irBase" class="pt-in" type="number" step="0.25" value="5"></div>
    <div class="pt-fg"><label>شوک موازی (bp)</label><input id="irSP" class="pt-in" type="number" value="200"></div>
    <div class="pt-fg"><label>شوک کوتاه‌مدت (bp)</label><input id="irSS" class="pt-in" type="number" value="300"></div>
    <div class="pt-fg"><label>شوک بلندمدت (bp)</label><input id="irSL" class="pt-in" type="number" value="225"></div>
  </div>
  <div id="irOut"></div>
  <div class="pt-src">منابع: <b>BCBS d578 (July 2024 / eff. 2026-01-01)</b>، <b>EU Delegated Reg 2024/856</b> و <b>RiskHub Dec 2026</b>.</div>
</div>

<div class="pt-card">
  <h3><span>۵. بهینه‌ساز قیمت‌گذاری تسهیلات (Matched-Maturity FTP / RAROC / EVA)</span><span class="pt-bdg" style="background:#eef2ff;color:#3730a3">ALM Pricing</span></h3>
  <div class="pt-grid">
    <div class="pt-fg"><label>مبلغ تسهیلات (E)</label><input id="raE" class="pt-in" type="number" value="100"></div>
    <div class="pt-fg"><label>سرمایه اقتصادی (% از E)</label><input id="raC" class="pt-in" type="number" step="0.5" value="10"></div>
    <div class="pt-fg"><label>نرخ پیشنهادی تسهیلات (%)</label><input id="raR" class="pt-in" type="number" step="0.25" value="23"></div>
    <div class="pt-fg"><label>FTP پایه (%)</label><input id="raBase" class="pt-in" type="number" step="0.25" value="16"></div>
    <div class="pt-fg"><label>صرف نقدینگی LP (%)</label><input id="raLp" class="pt-in" type="number" step="0.25" value="2"></div>
    <div class="pt-fg"><label>کارمزد φ (%)</label><input id="raPhi" class="pt-in" type="number" step="0.1" value="1"></div>
    <div class="pt-fg"><label>هزینه عملیاتی o (%)</label><input id="raOp" class="pt-in" type="number" step="0.1" value="1.5"></div>
    <div class="pt-fg"><label>PD (%)</label><input id="raPd" class="pt-in" type="number" step="0.1" value="2.5"></div>
    <div class="pt-fg"><label>LGD (%)</label><input id="raLgd" class="pt-in" type="number" step="1" value="40"></div>
    <div class="pt-fg"><label>مالیات (%)</label><input id="raTax" class="pt-in" type="number" value="25"></div>
    <div class="pt-fg"><label>نرخ هدف Hurdle (%)</label><input id="raH" class="pt-in" type="number" value="25"></div>
  </div>
  <div id="raOut"></div>
  <div class="pt-src">فرمول: <code>RAROC = (1−t)[(r−f)E + φE + fC − oE − PD·LGD·E] / C</code> و نرخ سربه‌سر <code>r_min</code> برای ایجاد ارزش اقتصادی مثبت (EVA ≥ 0).</div>
</div>

<div class="pt-card">
  <h3><span>۶. ارزش‌گذاری اوراق/صکوک (YTM / Duration / Convexity) و ریسک بازار FRTB 97.5% ES</span><span class="pt-bdg" style="background:#e6f6ee;color:#0f6d43">FRTB / Quant</span></h3>
  <div class="pt-grid">
    <div class="pt-fg"><label>ارزش اسمی</label><input id="bdFace" class="pt-in" type="number" value="1000"></div>
    <div class="pt-fg"><label>نرخ کوپن/اجاره (%)</label><input id="bdCpn" class="pt-in" type="number" step="0.5" value="22"></div>
    <div class="pt-fg"><label>قیمت فعلی بازار</label><input id="bdPx" class="pt-in" type="number" value="930"></div>
    <div class="pt-fg"><label>سال تا سررسید</label><input id="bdYr" class="pt-in" type="number" step="0.5" value="3"></div>
    <div class="pt-fg"><label>تعداد پرداخت در سال</label><input id="bdFreq" class="pt-in" type="number" value="2"></div>
    <div class="pt-fg"><label>شوک بازده (bp)</label><input id="bdShift" class="pt-in" type="number" value="100"></div>
    <div class="pt-fg"><label>ارزش سبد معاملاتی</label><input id="mrVal" class="pt-in" type="number" value="1000"></div>
    <div class="pt-fg"><label>نوسان روزانه σ (%)</label><input id="mrVol" class="pt-in" type="number" step="0.1" value="1.5"></div>
    <div class="pt-fg"><label>افق نگهداری (روز)</label><input id="mrDays" class="pt-in" type="number" value="10"></div>
  </div>
  <div id="bdOut"></div>
  <div class="pt-src">منبع: استاندارد <b>FRTB (Expected Shortfall 97.5% ≈ 2.3378×σ)</b> و ریاضیات اوراق بهادار با درآمد ثابت (EU 2026/1221 اجرای FRTB: ژانویه ۲۰۲۷).</div>
</div>
`;
  const irCcyEl = pAlm.querySelector('#irCcy');
  irCcyEl.addEventListener('change', () => {
    const r = C.SRP31_SHOCKS[irCcyEl.value];
    if(r){
      pAlm.querySelector('#irSP').value = r.p;
      pAlm.querySelector('#irSS').value = r.s;
      pAlm.querySelector('#irSL').value = r.l;
      runAlm();
    }
  });
  function runAlm(){
    const ir = C.calcIRRBB({
      currency: irCcyEl.value, tier1: pAlm.querySelector('#irT1').value, baseRate: pAlm.querySelector('#irBase').value,
      shockParallel: pAlm.querySelector('#irSP').value, shockShort: pAlm.querySelector('#irSS').value, shockLong: pAlm.querySelector('#irSL').value
    });
    const colors = ['#b91c1c','#0f6d43','#7c3aed','#0e7490','#d97706','#475569'];
    const allBps = ir.scenarios.flatMap(s => s.curve.map(c => c.shockBp));
    const minY = Math.min(...allBps, -100), maxY = Math.max(...allBps, 100);
    const W = 560, H = 190, pl = 42, pr = 16, pt = 18, pb = 26;
    const xOf = i => pl + (i / (ir.scenarios[0].curve.length - 1)) * (W - pl - pr);
    const yOf = v => pt + (1 - (v - minY) / (maxY - minY || 1)) * (H - pt - pb);
    const zeroY = yOf(0);
    const paths = ir.scenarios.map((s, si) => `<polyline fill="none" stroke="${colors[si]}" stroke-width="2" points="${s.curve.map((c,i) => `${xOf(i)},${yOf(c.shockBp)}`).join(' ')}"/>`).join('');
    const xLabels = ir.scenarios[0].curve.map((c, i) => `<text x="${xOf(i)}" y="${H - 8}" font-size="9.5" text-anchor="middle" fill="#475569">${c.label}</text>`).join('');
    pAlm.querySelector('#irOut').innerHTML = `
      <div class="pt-kpis">
        <div class="pt-kpi"><b>${ir.durationGap} سال</b><span>شکاف دیرش (A:${ir.durationA} / L:${ir.durationL})</span></div>
        <div class="pt-kpi"><b>${ir.worstScenario.lossPctT1}%</b><span>بدترین ΔEVE / T1 ${pill(!ir.eveOutlierBreach, ir.eveOutlierBreach?'عبور از ۱۵٪':'مجاز')}</span></div>
        <div class="pt-kpi"><b>${ir.nii.maxLossPctT1}%</b><span>ΔNII / T1 (EU) ${pill(!ir.nii.euOutlierBreach, ir.nii.euOutlierBreach?'عبور از ۵٪':'مجاز')}</span></div>
        <div class="pt-kpi"><b>${esc(ir.worstScenario.label)}</b><span>سناریوی بحرانی</span></div>
      </div>
      <p class="pt-sub" style="margin:0">${esc(ir.note)}</p>
      <svg class="pt-svg" viewBox="0 0 ${W} ${H}">
        <line x1="${pl}" y1="${zeroY}" x2="${W-pr}" y2="${zeroY}" stroke="#cbd5e1" stroke-dasharray="4 3"/>
        ${paths}${xLabels}
        <text x="6" y="${pt+8}" font-size="9" fill="#475569">+${Math.round(maxY)}bp</text>
        <text x="6" y="${H-pb}" font-size="9" fill="#475569">${Math.round(minY)}bp</text>
      </svg>
      <div class="pt-tbl-wrap"><table class="pt-tbl"><thead><tr><th>سناریو</th><th>ΔEVE</th><th>زیان EVE</th><th>٪ از Tier 1</th><th>وضعیت ۱۵٪</th></tr></thead>
      <tbody>${ir.scenarios.map(s => `<tr><td>${esc(s.label)}</td><td>${fmt(s.dEVE,2)}</td><td>${fmt(s.loss,2)}</td><td>${s.lossPctT1}%</td><td>${pill(!s.outlierBreach, s.outlierBreach?'هشدار':'مجاز')}</td></tr>`).join('')}</tbody></table></div>`;

    const ra = C.calcRAROC({
      exposure: pAlm.querySelector('#raE').value, ecRatioPct: pAlm.querySelector('#raC').value,
      loanRatePct: pAlm.querySelector('#raR').value, baseFtpPct: pAlm.querySelector('#raBase').value,
      liqPremPct: pAlm.querySelector('#raLp').value, feePct: pAlm.querySelector('#raPhi').value,
      opCostPct: pAlm.querySelector('#raOp').value, pdPct: pAlm.querySelector('#raPd').value,
      lgdPct: pAlm.querySelector('#raLgd').value, taxPct: pAlm.querySelector('#raTax').value, hurdlePct: pAlm.querySelector('#raH').value
    });
    pAlm.querySelector('#raOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${ra.ftpPct}%</b><span>نرخ FTP کل</span></div>
      <div class="pt-kpi"><b>${ra.rarocPct}%</b><span>RAROC ${pill(ra.valueCreative, ra.valueCreative?'ارزش‌آفرین':'زیر Hurdle')}</span></div>
      <div class="pt-kpi"><b>${fmt(ra.eva, 2)}</b><span>EVA (ارزش افزوده اقتصادی)</span></div>
      <div class="pt-kpi"><b>${ra.rMinPct}%</b><span>حداقل نرخ سربه‌سر (r_min)</span></div>
      <div class="pt-kpi"><b>${fmt(ra.afterTaxProfit, 2)}</b><span>سود پس از مالیات</span></div>
    </div>`;

    const bd = C.calcBondAndMarketRisk({
      face: pAlm.querySelector('#bdFace').value, couponPct: pAlm.querySelector('#bdCpn').value,
      price: pAlm.querySelector('#bdPx').value, years: pAlm.querySelector('#bdYr').value,
      freq: pAlm.querySelector('#bdFreq').value, shiftBps: pAlm.querySelector('#bdShift').value,
      portfolioValue: pAlm.querySelector('#mrVal').value, dailyVolPct: pAlm.querySelector('#mrVol').value,
      horizonDays: pAlm.querySelector('#mrDays').value
    });
    pAlm.querySelector('#bdOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${bd.ytmPct}%</b><span>بازده تا سررسید (YTM)</span></div>
      <div class="pt-kpi"><b>${bd.modDur}</b><span>دیرش تعدیل‌شده (Mac:${bd.macDur})</span></div>
      <div class="pt-kpi"><b>${bd.convexity}</b><span>تحدب (DV01:${bd.dv01})</span></div>
      <div class="pt-kpi"><b>${bd.exactChangePct}%</b><span>تغییر قیمت دقیق (${bd.shiftBps}bp)</span></div>
      <div class="pt-kpi"><b>${fmt(bd.var99, 2)}</b><span>VaR ۹۹٪ (۹۵٪: ${fmt(bd.var95,1)})</span></div>
      <div class="pt-kpi"><b>${fmt(bd.frtbES975, 2)}</b><span>FRTB ES 97.5%</span></div>
    </div>`;
  }
  pAlm.querySelectorAll('input,select').forEach(el => el.addEventListener('input', runAlm));

  // =========================================================================
  // TAB 3: Altman/Beneish/DuPont | Benford's Law + AML Scorer | MRM PSI/KS/Gini
  // =========================================================================
  const pCrd = sec.querySelector('#pt-p-crd');
  pCrd.innerHTML = `
<div class="pt-card">
  <h3><span>۷. آزمایشگاه شرکتی: Altman Z / Z' / Z'' / EM + Beneish M-Score (۸ متغیره) + DuPont</span><span class="pt-bdg" style="background:#fde8e8;color:#9b1c1c">کشف ورشکستگی و دستکاری سود</span></h3>
  <p class="pt-sub">هشدار علمی: هیچ‌یک از مدل‌های Altman و Beneish برای بانک‌ها و شرکت‌های بیمه طراحی نشده‌اند (صرفاً بنگاه‌های غیرمالی تولیدی/بازرگانی).</p>
  <div class="pt-grid">
    <div class="pt-fg"><label>دارایی جاری (t)</label><input id="cfCa" class="pt-in" type="number" value="420"></div>
    <div class="pt-fg"><label>بدهی جاری (t)</label><input id="cfCl" class="pt-in" type="number" value="230"></div>
    <div class="pt-fg"><label>جمع دارایی (t)</label><input id="cfTa" class="pt-in" type="number" value="950"></div>
    <div class="pt-fg"><label>سود انباشته (t)</label><input id="cfRe" class="pt-in" type="number" value="160"></div>
    <div class="pt-fg"><label>EBIT (t)</label><input id="cfEbit" class="pt-in" type="number" value="145"></div>
    <div class="pt-fg"><label>حقوق صاحبان سهام (t)</label><input id="cfEq" class="pt-in" type="number" value="380"></div>
    <div class="pt-fg"><label>کل بدهی‌ها (t)</label><input id="cfTl" class="pt-in" type="number" value="570"></div>
    <div class="pt-fg"><label>فروش (t)</label><input id="cfSal" class="pt-in" type="number" value="1100"></div>
    <div class="pt-fg"><label>فروش سال قبل (t-1)</label><input id="cfSal1" class="pt-in" type="number" value="850"></div>
    <div class="pt-fg"><label>دریافتنی‌ها (t)</label><input id="cfAr" class="pt-in" type="number" value="210"></div>
    <div class="pt-fg"><label>دریافتنی‌ها (t-1)</label><input id="cfAr1" class="pt-in" type="number" value="120"></div>
    <div class="pt-fg"><label>بهای تمام‌شده (t)</label><input id="cfCogs" class="pt-in" type="number" value="720"></div>
    <div class="pt-fg"><label>بهای تمام‌شده (t-1)</label><input id="cfCogs1" class="pt-in" type="number" value="530"></div>
    <div class="pt-fg"><label>موجودی کالا / پرداختنی</label><input id="cfInv" class="pt-in" type="number" value="130"></div>
    <div class="pt-fg"><label>حساب‌های پرداختنی</label><input id="cfAp" class="pt-in" type="number" value="95"></div>
    <div class="pt-fg"><label>سود خالص (t)</label><input id="cfNi" class="pt-in" type="number" value="105"></div>
    <div class="pt-fg"><label>جریان نقد عملیاتی CFO (t)</label><input id="cfCfo" class="pt-in" type="number" value="25"></div>
    <div class="pt-fg"><label>دارایی ثابت PPE (t / t-1)</label><input id="cfPpe" class="pt-in" type="text" value="360,340"></div>
  </div>
  <div id="cfOut"></div>
  <div class="pt-src">منابع: <b>Altman (1968/1983/1995 EMM)</b> و <b>Beneish (1999)</b> — آستانه M-Score برابر <code>-1.78</code> (بیشتر = احتمال دستکاری سود؛ کمتر از <code>-2.22</code> = شفاف‌تر).</div>
</div>

<div class="pt-card">
  <h3><span>۸. کاشف تقلب و پول‌شویی با قانون بنفورد (Benford's Law) + امتیازدهی ریسک AML (۰ تا ۱۰۰)</span><span class="pt-bdg" style="background:#fff4d9;color:#8a5800">Forensic AML</span></h3>
  <p class="pt-sub">لیست مبالغ تراکنش‌ها یا فاکتورها را بچسبانید (ارقام فارسی و کاما پشتیبانی می‌شود). آزمون‌های <b>MAD</b>، <b>Chi-Square (df=8, crit=15.51)</b>، <b>Z-stat</b>، کشف تکرار، اعداد گرد و ساختاردهی (Structuring زیر آستانه گزارش) اجرا می‌شوند.</p>
  <textarea id="bfTxt" class="pt-ta">12400000, 15800000, 19200000, 10500000, 21300000, 24600000, 18900000, 31200000, 13400000, 11700000,
98500000, 97200000, 99100000, 96800000, 95400000, 98900000, 99500000, 97800000, 96200000, 98100000,
41200000, 52300000, 61900000, 14500000, 27400000, 33800000, 16100000, 22900000, 19800000, 12400000,
99000000, 98000000, 97500000, 10800000, 25600000, 72100000, 83400000, 17900000, 13200000, 14900000</textarea>
  <div class="pt-grid" style="margin-top:8px">
    <div class="pt-fg"><label>آستانه کشف Structuring (مثلاً ۱۰۰٬۰۰۰٬۰۰۰)</label><input id="bfThr" class="pt-in" type="number" value="100000000"></div>
    <div class="pt-fg"><label>ریسک مشتری AML (۱ تا ۵)</label><input id="amC" class="pt-in" type="number" min="1" max="5" value="3"></div>
    <div class="pt-fg"><label>ریسک جغرافیا (۱ تا ۵)</label><input id="amG" class="pt-in" type="number" min="1" max="5" value="4"></div>
    <div class="pt-fg"><label>ریسک محصول (۱ تا ۵)</label><input id="amP" class="pt-in" type="number" min="1" max="5" value="3"></div>
    <div class="pt-fg"><label>ریسک کانال (۱ تا ۵)</label><input id="amCh" class="pt-in" type="number" min="1" max="5" value="4"></div>
    <div class="pt-fg"><label class="pt-chk"><input id="amPep" type="checkbox" checked>شخص سیاسی (PEP)</label></div>
    <div class="pt-fg"><label class="pt-chk"><input id="amUbo" type="checkbox">UBO مبهم</label></div>
    <div class="pt-fg"><label class="pt-chk"><input id="amSnc" type="checkbox">تطابق تحریم</label></div>
  </div>
  <div id="bfOut"></div>
  <div class="pt-src">یادآوری علمی: انحراف از بنفورد به‌تنهایی <b>اثبات تقلب نیست</b> و صرفاً ابزار غربالگری برای بازبینی تکمیلی است (قانونی/محدودیت سقف‌ها هم باعث انحراف می‌شوند).</div>
</div>

<div class="pt-card">
  <h3><span>۹. پایش ریسک مدل‌های اعتباری و هوش مصنوعی (PSI / KS / Gini / AUC / Brier)</span><span class="pt-bdg" style="background:#eef2ff;color:#3730a3">Model Risk Management</span></h3>
  <p class="pt-sub">داده سطل‌های امتیاز مدل را (<code>نام, انتظار٪, واقعی٪, PDپیش‌بینی٪, نکول‌واقعی٪</code>) ویرایش کنید تا پایداری جمعیت (PSI)، قدرت تفکیک (KS / Gini / AUC) و کالیبراسیون (Brier / Gap) محاسبه شود.</p>
  <textarea id="mrmTxt" class="pt-ta">B1_Best,20,12,0.8,1.0
B2_Good,25,18,2.0,2.4
B3_Mid,25,24,5.0,5.6
B4_Sub,20,27,11.0,12.1
B5_Risk,10,19,22.0,24.8</textarea>
  <div id="mrmOut"></div>
  <div class="pt-src">آستانه‌های استاندارد صنعتی: <b>PSI &lt; 0.10</b> پایدار، <b>0.10–0.25</b> هشدار، <b>&gt; 0.25</b> رانش شدید | شکاف کالیبراسیون قابل قبول معمولاً <b>≤ ۲ واحد درصد</b>.</div>
</div>
`;
  function runCrd(){
    const ppeParts = String(pCrd.querySelector('#cfPpe').value || '360,340').split(',').map(Number);
    const cf = C.calcCorporateForensics({
      ca: pCrd.querySelector('#cfCa').value, cl: pCrd.querySelector('#cfCl').value, ta: pCrd.querySelector('#cfTa').value,
      re: pCrd.querySelector('#cfRe').value, ebit: pCrd.querySelector('#cfEbit').value, equity: pCrd.querySelector('#cfEq').value,
      tl: pCrd.querySelector('#cfTl').value, sales: pCrd.querySelector('#cfSal').value, salesPrev: pCrd.querySelector('#cfSal1').value,
      ar: pCrd.querySelector('#cfAr').value, arPrev: pCrd.querySelector('#cfAr1').value,
      cogs: pCrd.querySelector('#cfCogs').value, cogsPrev: pCrd.querySelector('#cfCogs1').value,
      inv: pCrd.querySelector('#cfInv').value, ap: pCrd.querySelector('#cfAp').value,
      ni: pCrd.querySelector('#cfNi').value, cfo: pCrd.querySelector('#cfCfo').value,
      ppe: ppeParts[0] || 360, ppePrev: ppeParts[1] || 340,
      caPrev: 320, clPrev: 180, taPrev: 780, sec: 0, secPrev: 0, dep: 30, depPrev: 32, sga: 110, sgaPrev: 85, ltd: 240, ltdPrev: 190
    });
    const bi = cf.beneish.indices;
    pCrd.querySelector('#cfOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${cf.altman.zPriv}</b><span>Z' خصوصی (${esc(cf.altman.zPrivZone)})</span></div>
      <div class="pt-kpi"><b>${cf.altman.zEM}</b><span>Z''-EM بازار نوظهور (+3.25)</span></div>
      <div class="pt-kpi"><b>${cf.beneish.mScore}</b><span>Beneish M-Score ${pill(!cf.beneish.suspicious, cf.beneish.suspicious?'پرچم قرمز':'عادی')}</span></div>
      <div class="pt-kpi"><b>${cf.efficiency.ccc} روز</b><span>CCC (سرمایه در گردش: ${fmt(cf.efficiency.wcNeed,1)})</span></div>
      <div class="pt-kpi"><b>${cf.dupont.roePct}%</b><span>ROE دوپونت (حاشیه:${cf.dupont.opMarginPct}%)</span></div>
    </div><p class="pt-sub" style="margin:0"><b>${esc(cf.beneish.flag)}</b> | DSRI=${bi.dsri} · GMI=${bi.gmi} · AQI=${bi.aqi} · SGI=${bi.sgi} · DEPI=${bi.depi} · SGAI=${bi.sgai} · LVGI=${bi.lvgi} · TATA=${bi.tata}</p>`;

    const bf = C.calcBenford(pCrd.querySelector('#bfTxt').value, pCrd.querySelector('#bfThr').value);
    const am = C.calcAMLRisk({
      customer: pCrd.querySelector('#amC').value, geography: pCrd.querySelector('#amG').value,
      product: pCrd.querySelector('#amP').value, channel: pCrd.querySelector('#amCh').value,
      isPEP: pCrd.querySelector('#amPep').checked, opaqueUBO: pCrd.querySelector('#amUbo').checked, sanctionHit: pCrd.querySelector('#amSnc').checked
    });
    const W = 560, H = 165, pl = 36, pb = 22;
    const maxP = Math.max(...bf.rows.map(r => Math.max(r.obsPct, r.expPct)), 35);
    const bw = (W - pl - 16) / 9;
    const bBars = bf.rows.map((r, i) => {
      const x = pl + i * bw + 6;
      const oh = (r.obsPct / maxP) * (H - pb - 20);
      const ey = H - pb - (r.expPct / maxP) * (H - pb - 20);
      return `<rect x="${x}" y="${H - pb - oh}" width="${bw - 12}" height="${oh}" fill="${r.flag?'#b91c1c':'#0e7490'}" rx="3"/>
        <circle cx="${x + (bw - 12)/2}" cy="${ey}" r="4" fill="#d97706"/>
        <text x="${x + (bw - 12)/2}" y="${H - 7}" font-size="10.5" text-anchor="middle" fill="#334155">${r.digit}</text>`;
    }).join('');
    pCrd.querySelector('#bfOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${bf.n}</b><span>تعداد مبالغ تحلیل‌شده</span></div>
      <div class="pt-kpi"><b>${bf.mad}</b><span>MAD (${esc(bf.conformity.split(' ')[0])})</span></div>
      <div class="pt-kpi"><b>${bf.chi2}</b><span>Chi² (بحرانی: 15.51) ${pill(!bf.chi2Reject, bf.chi2Reject?'انحراف معنادار':'عادی')}</span></div>
      <div class="pt-kpi"><b>${bf.structuringHits}</b><span>نزدیک آستانه (۸۵–۹۹٪)</span></div>
      <div class="pt-kpi"><b style="color:${am.color}">${am.score} / 100</b><span>AML: ${esc(am.tier)}</span></div>
    </div><p class="pt-sub" style="margin:0">${esc(bf.conformity)} | اقدام AML: <b>${esc(am.action)}</b> | اعداد گرد: ${bf.roundPct}%</p>
    <svg class="pt-svg" viewBox="0 0 ${W} ${H}">${bBars}
      <text x="${pl}" y="13" font-size="10" fill="#475569">ستون: فراوانی واقعی (قرمز: |Z|&gt;1.96) | نقطه نارنجی: منحنی نظری Benford</text>
    </svg>`;

    const bins = pCrd.querySelector('#mrmTxt').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const a = l.split(',');
      return { band: a[0], expPct: a[1], actPct: a[2], predPD: a[3], obsDR: a[4] };
    });
    const mrm = C.calcModelMonitoring(bins);
    pCrd.querySelector('#mrmOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b style="color:${mrm.psiColor}">${mrm.psi}</b><span>PSI — ${esc(mrm.psiRag)}</span></div>
      <div class="pt-kpi"><b>${mrm.ks}</b><span>KS Statistic</span></div>
      <div class="pt-kpi"><b>${mrm.gini}</b><span>Gini (AUC: ${mrm.auc})</span></div>
      <div class="pt-kpi"><b>${mrm.calibrationGapPP} pp</b><span>شکاف کالیبراسیون ${pill(mrm.calPass, mrm.calPass?'≤2pp':'بازنگری')}</span></div>
      <div class="pt-kpi"><b>${mrm.brierScore}</b><span>Brier Score</span></div>
    </div>`;
  }
  pCrd.querySelectorAll('input,textarea').forEach(el => el.addEventListener('input', runCrd));

  // =========================================================================
  // TAB 4: ISO 20022 SR2026 / IBAN / LEI / BIC / Luhn | UCP 600 / URDG 758 | POR & OSS
  // =========================================================================
  const pPay = sec.querySelector('#pt-p-pay');
  pPay.innerHTML = `
<div class="pt-card">
  <h3><span>۱۰. اعتبارسنجی شناسه‌های مالی (IBAN / LEI / BIC / Luhn) و سازنده ISO 20022 pacs.008 (SR2026)</span><span class="pt-bdg" style="background:#e8f1fb;color:#103c68">SR2026 • نوامبر ۲۰۲۶</span></h3>
  <p class="pt-sub">منطبق با الزام جدید <b>۱۵ نوامبر ۲۰۲۶ SWIFT CBPR+</b> (الزام آدرس ساختاریافته/هیبریدی <code>TwnNm + Ctry</code>، <code>UETR</code> نسخه ۴، <code>NbOfTxs=1</code> و کنترل <code>ChrgBr</code>).</p>
  <div class="pt-grid">
    <div class="pt-fg"><label>شبا / IBAN (ISO 13616)</label><input id="idIban" class="pt-in" style="direction:ltr" value="DE89370400440532013000"></div>
    <div class="pt-fg"><label>LEI (ISO 17442 — ۲۰ کاراکتر)</label><input id="idLei" class="pt-in" style="direction:ltr" value="5493006MHB84DD0ZWV18"></div>
    <div class="pt-fg"><label>BIC / SWIFT (ISO 9362)</label><input id="idBic" class="pt-in" style="direction:ltr" value="DEUTDEFFXXX"></div>
    <div class="pt-fg"><label>شماره کارت (آزمون Luhn)</label><input id="idPan" class="pt-in" style="direction:ltr" value="4539148803436467"></div>
  </div>
  <div id="idOut"></div>
  <hr style="border:0;border-top:1px dashed #d5e0e8;margin:12px 0">
  <div class="pt-grid">
    <div class="pt-fg"><label>ریل پیام</label><select id="isoRail" class="pt-sel"><option value="CBPR+">SWIFT CBPR+</option><option value="SEPA">SEPA</option></select></div>
    <div class="pt-fg"><label>ChrgBr</label><select id="isoChg" class="pt-sel"><option value="SHAR">SHAR</option><option value="DEBT">DEBT</option><option value="CRED">CRED</option><option value="SLEV">SLEV (فقط SEPA)</option></select></div>
    <div class="pt-fg"><label>ارز / مبلغ</label><input id="isoCcy" class="pt-in" style="direction:ltr" value="EUR"></div>
    <div class="pt-fg"><label>مبلغ</label><input id="isoAmt" class="pt-in" type="number" value="25000"></div>
    <div class="pt-fg"><label>BIC بانک مبدأ</label><input id="isoDb" class="pt-in" style="direction:ltr" value="DEUTDEFFXXX"></div>
    <div class="pt-fg"><label>BIC بانک مقصد</label><input id="isoCd" class="pt-in" style="direction:ltr" value="BNPAFRPPXXX"></div>
    <div class="pt-fg"><label>شهر/کشور بدهکار (TwnNm,Ctry)</label><input id="isoDT" class="pt-in" style="direction:ltr" value="Frankfurt,DE"></div>
    <div class="pt-fg"><label>شهر/کشور ذی‌نفع (TwnNm,Ctry)</label><input id="isoCT" class="pt-in" style="direction:ltr" value="Paris,FR"></div>
  </div>
  <div class="pt-btn-row">
    <button id="isoNewUetr" class="pt-btn sec" type="button">تولید UETR جدید (UUID v4)</button>
    <button id="isoDlXml" class="pt-btn" type="button">دانلود فایل pacs.008 XML</button>
  </div>
  <div id="isoOut"></div>
  <div class="pt-src">منابع: <b>SWIFT CBPR+ SR2026 (Nov 15, 2026)</b>، <b>ISO 13616</b>، <b>ISO 17442</b>، <b>ISO 9362</b>.</div>
</div>

<div class="pt-card">
  <h3><span>۱۱. محاسبه‌گر مهلت‌های اسناد تجارت بین‌الملل (UCP 600 / URDG 758 / ISP98) + تبدیل شمسی</span><span class="pt-bdg" style="background:#eef2ff;color:#3730a3">ICC Contractual Rules</span></h3>
  <div class="pt-grid">
    <div class="pt-fg"><label>قاعده قراردادی ICC</label><select id="trRule" class="pt-sel"><option value="UCP600">UCP 600 (اعتبار اسنادی)</option><option value="URDG758">URDG 758 (ضمانت‌نامه عندالمطالبه)</option><option value="ISP98">ISP98 (Standby LC)</option></select></div>
    <div class="pt-fg"><label>تعطیلات آخر هفته</label><select id="trWk" class="pt-sel"><option value="INTL">بین‌المللی (شنبه/یکشنبه)</option><option value="IR">ایران (پنجشنبه/جمعه)</option></select></div>
    <div class="pt-fg"><label>تاریخ ارائه اسناد / مطالبه</label><input id="trDt" class="pt-in" type="date" value="2026-12-16"></div>
    <div class="pt-fg"><label>تاریخ بارنامه / حمل</label><input id="trShip" class="pt-in" type="date" value="2026-12-05"></div>
  </div>
  <div id="trOut"></div>
</div>

<div class="pt-card">
  <h3><span>۱۲. تحلیلگر تاب‌آوری عملیاتی (BCBS POR) و ماتریس فناوری‌های متن‌باز جهانی ۲۰۲۶</span><span class="pt-bdg" style="background:#e6f6ee;color:#0f6d43">BCBS POR / DORA</span></h3>
  <textarea id="porTxt" class="pt-ta">Core Banking,2.0,1.5,5
Shetab/Payment Switch,0.5,1.2,1
Internet/Mobile Bank,1.0,1.0,10
SWIFT/ISO20022 Gateway,2.0,3.5,5</textarea>
  <div id="porOut"></div>
  <h4 style="margin:14px 0 6px;color:#103c68;font-size:13.5px">ماتریس مرجع برترین پروژه‌های متن‌باز بانکی و کوانت بین‌المللی (به‌روزرسانی ۲۰۲۶)</h4>
  <div class="pt-tbl-wrap"><table class="pt-tbl"><thead><tr><th>پروژه / استاندارد</th><th>حوزه</th><th>مجوز</th><th>نسخه/تاریخ</th><th>کاربرد اصلی</th></tr></thead>
  <tbody>${C.GLOBAL_OSS_BENCHMARK.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.category)}</td><td>${esc(x.license)}</td><td>${esc(x.release)}</td><td>${esc(x.focus)}</td></tr>`).join('')}</tbody></table></div>
  <div class="pt-src">منابع: <b>Apache Fineract 1.16.1 (Oct 2026)</b>، <b>QuantLib / Strata / ORE / finmath</b>، <b>BIAN 14.0 (Feb 2026)</b> و <b>BCBS POR (2021)</b>.</div>
</div>
`;
  let lastUetr = C.genUETR();
  let lastXml = '';
  pPay.querySelector('#isoNewUetr').onclick = () => { lastUetr = C.genUETR(); runPay(); };
  pPay.querySelector('#isoDlXml').onclick = () => dl('pacs.008.001.08.xml', lastXml, 'application/xml;charset=utf-8');
  function runPay(){
    const ib = C.validateIBAN(pPay.querySelector('#idIban').value);
    const le = C.validateLEI(pPay.querySelector('#idLei').value);
    const bc = C.validateBIC(pPay.querySelector('#idBic').value);
    const pn = C.validateLuhn(pPay.querySelector('#idPan').value);
    pPay.querySelector('#idOut').innerHTML = `<div class="pt-kpis">
      <div class="pt-kpi"><b>${pill(ib.valid, ib.valid?'معتبر':'نامعتبر')}</b><span>IBAN ${esc(ib.bankCode?'بانک '+ib.bankCode:'')} — ${esc(ib.reason)}</span></div>
      <div class="pt-kpi"><b>${pill(le.valid, le.valid?'معتبر':'نامعتبر')}</b><span>LEI — ${esc(le.reason)}</span></div>
      <div class="pt-kpi"><b>${pill(bc.valid, bc.valid?'معتبر':'نامعتبر')}</b><span>BIC — ${esc(bc.branch||bc.reason)}</span></div>
      <div class="pt-kpi"><b>${pill(pn.valid, pn.valid?'معتبر':'نامعتبر')}</b><span>Luhn — ${esc(pn.reason)}</span></div>
    </div>`;
    const dt = String(pPay.querySelector('#isoDT').value || '').split(',');
    const ct = String(pPay.querySelector('#isoCT').value || '').split(',');
    const res = C.buildPacs008({
      rail: pPay.querySelector('#isoRail').value, chrgBr: pPay.querySelector('#isoChg').value,
      ccy: pPay.querySelector('#isoCcy').value, amount: pPay.querySelector('#isoAmt').value,
      dbtrBIC: pPay.querySelector('#isoDb').value, cdtrBIC: pPay.querySelector('#isoCd').value,
      dbtrTown: dt[0] || '', dbtrCountry: dt[1] || '', cdtrTown: ct[0] || '', cdtrCountry: ct[1] || '', uetr: lastUetr
    });
    lastXml = res.xml;
    pPay.querySelector('#isoOut').innerHTML = (res.valid
      ? `<div class="pt-ok">پیام ISO 20022 pacs.008 مطابق قوانین CBPR+ SR2026 / ${esc(res.rail)} معتبر است (UETR: ${esc(res.uetr)}).</div>`
      : `<div class="pt-note"><b>خطاهای اعتبارسنجی:</b> ${res.errors.map(esc).join(' • ')}</div>`)
      + `<pre class="pt-code">${esc(res.xml)}</pre>`;

    const tr = C.calcTradeDeadlines({
      rule: pPay.querySelector('#trRule').value, weekendMode: pPay.querySelector('#trWk').value,
      eventDate: pPay.querySelector('#trDt').value, shipmentDate: pPay.querySelector('#trShip').value
    });
    pPay.querySelector('#trOut').innerHTML = `<div class="pt-tbl-wrap"><table class="pt-tbl"><thead><tr><th>تکلیف / مهلت قراردادی</th><th>تاریخ محاسبه‌شده (میلادی / شمسی)</th></tr></thead>
    <tbody>${tr.items.map(i => `<tr><td>${esc(i.title)}</td><td><b>${esc(i.date)}</b></td></tr>`).join('')}</tbody></table></div><p class="pt-sub" style="margin:6px 0 0">${esc(tr.legalNote)}</p>`;

    const svcs = pPay.querySelector('#porTxt').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const a = l.split(',');
      return { name: a[0], toleranceHrs: a[1], rtoHrs: a[2], rpoMins: a[3] };
    });
    const gaps = C.calcResilienceGap(svcs);
    pPay.querySelector('#porOut').innerHTML = `<div class="pt-tbl-wrap"><table class="pt-tbl"><thead><tr><th>خدمت حیاتی</th><th>آستانه تحمل (ساعت)</th><th>RTO آزمون‌شده</th><th>RPO (دقیقه)</th><th>وضعیت تاب‌آوری</th></tr></thead>
    <tbody>${gaps.map(g => `<tr><td><b>${esc(g.name)}</b></td><td>${g.toleranceHrs}</td><td>${g.rtoHrs}</td><td>${g.rpoMins}</td><td>${pill(g.pass, g.status)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  pPay.querySelectorAll('input,select,textarea').forEach(el => el.addEventListener('input', runPay));

  // اجرای اولیه تمام ۴ تب
  runCap(); runAlm(); runCrd(); runPay();
  root.ProBankingUI = { version: '1.0.0', runCap, runAlm, runCrd, runPay };
})(typeof globalThis !== 'undefined' ? globalThis : this);
