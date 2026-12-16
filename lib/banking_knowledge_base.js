/* ابر دانشنامه هوشمند علوم بانکی — پایگاه منابع (۴۸ منبع در ۱۲ دسته)، ۳۲ مدخل ۱۵فیلدی، شاخص‌های تسلط دانش و موتور پاسخ‌گویی ۱۰بندی */
(function(root){
  'use strict';
  const N = root.FaNorm || (typeof require === 'function' ? require('./fa_norm.js') : null);
  const T = root.BankingTaxonomyV2 || (typeof require === 'function' ? require('./banking_taxonomy_v2.js') : null);
  if(!N || !T) throw new Error('FaNorm & BankingTaxonomyV2 required before BankingKB');

  const REVIEW_DATE = '۱۴۰۵/۰۹/۲۵ (2026-12-16)';
  const READ_LABELS = {
    fetched_full_or_summary: 'مطالعه‌شده (متن کامل یا خلاصه اجرایی رسمی دریافت‌شده)',
    verified_search_excerpt: 'گزیده تأییدشده جستجو (متن کامل PDF هنوز مطالعه نشده)',
    internal_kbt_ocr: 'متن OCR داخلی در برنامه (بانک شهر / مخزن m1)',
    catalog_reference_unread: 'فهرست‌شده برای مطالعه (متن کامل هنوز بارگذاری نشده)'
  };
  const LEGAL_LABELS = {
    CUR: 'جاری / لازم‌الاجرا',
    AMD: 'اصلاح‌شده',
    DRF: 'پیش‌نویس (غیرلازم‌الاجرا)',
    SUP: 'منسوخ / جایگزین‌شده',
    EDU: 'استاندارد بین‌المللی / علمی (غیرالزام‌آور خودکار در ایران)',
    BNK_INT: 'ضوابط داخلی یک بانک (غیرقابل تعمیم به کل نظام بانکی)',
    UNK: 'نیازمند احراز نسخه رسمی / تنقیح'
  };

  // ۱۲ دسته منابع تخصصی مورد درخواست
  const SOURCE_CATEGORIES = [
    { id:'SC01', title:'بانک‌های مرکزی' },
    { id:'SC02', title:'بانک‌ها و مؤسسات اعتباری' },
    { id:'SC03', title:'نهادهای ناظر و رگولاتور' },
    { id:'SC04', title:'سازمان‌های بین‌المللی پولی و مالی' },
    { id:'SC05', title:'دانشگاه‌ها و مراکز پژوهشی' },
    { id:'SC06', title:'مقالات علمی و پایان‌نامه‌ها' },
    { id:'SC07', title:'کتاب‌های مرجع تخصصی' },
    { id:'SC08', title:'قوانین، آیین‌نامه‌ها و بخشنامه‌ها' },
    { id:'SC09', title:'استانداردهای بین‌المللی بانکی' },
    { id:'SC10', title:'گزارش‌های تحلیلی اقتصادی و مالی' },
    { id:'SC11', title:'منابع فین‌تک و بانکداری دیجیتال' },
    { id:'SC12', title:'منابع بانکداری اسلامی و عقود شرعی' }
  ];

  // هر منبع دارای ۱۰ مؤلفه پردازش سند + سطح واقعی مطالعه (read_level)
  const SOURCES = [
    // === متن‌های دریافت‌شده (fetched_full_or_summary) ===
    { id:'SRC-BIS-AI-2025', cat:'SC04', title:'BIS/FSI Executive Summary: Financial Stability Implications of AI (FSB Nov 2024)', pub_date:'2025-06', effective_date:'— (غیرالزام‌آور)', last_updated:'2025-06', issuer:'BIS / FSI (خلاصه گزارش FSB)', read_level:'fetched_full_or_summary', read_detail:'chunk 0/1 (کامل)', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['تمرکز شخص ثالث AI','همبستگی بازار','مسمومیت داده','مبهم‌بودن مدل','هجوم بانکی اطلاعاتی'], requirements:'پایش تمرکز ارائه‌دهندگان ابری/مدل، حاکمیت مدل و داده، تست نفوذ و تاب‌آوری در برابر تقلب و دیپ‌فیک.', links:['SRC-BCBS-POR','SRC-BIS-CGRM'], conflicts:'ندارد؛ گزارش تحلیلی-سیاستی است.', storage_target:'B27 / B14', citation:'https://www.bis.org/fsi/fsisummaries/exsum_23904.htm' },
    { id:'SRC-BIS-QIS-2026', cat:'SC10', title:'BIS Basel III Monitoring Report (September 2026 — داده‌های پایان دسامبر ۲۰۲۵)', pub_date:'2026-09', effective_date:'— (گزارش پایش)', last_updated:'2026-09', issuer:'Bank for International Settlements (BCBS)', read_level:'fetched_full_or_summary', read_detail:'chunk 0/3 (بخش کلیدی نتایج خوانده شد؛ LCR/NSFR از گزیده جستجو)', legal_status:'EDU', jurisdiction:'بین‌المللی (۱۴۹ بانک)', key_terms:['CET1','Tier 1 MRC','Leverage Ratio','LCR','NSFR','G-SIB'], requirements:'G1 (۱۰۶ بانک شامل ۲۹ G-SIB): CET1 برابر ۱۳.۹٪، اثر خالص بازل ۳ نهایی +۲.۲٪ بر MRC، اهرم ۶.۰٪؛ G2 (۴۳ بانک): اثر +۰.۷٪ با کسری ۱.۴ میلیارد یورو.', links:['SRC-BCBS-BASEL3-FULL'], conflicts:'در ایران این اعداد معیار مقایسه‌ای هستند نه الزام قانونی مستقیم.', storage_target:'B14 / B12 / B13', citation:'https://www.bis.org/publications/202609-qis-basel-iii-monitoring-report' },
    { id:'SRC-BCBS-BCP40', cat:'SC09', title:'BCBS Core Principles for Effective Banking Supervision (BCP40)', pub_date:'2024-04-25', effective_date:'2024-04-25', last_updated:'2024-04-25', issuer:'Basel Committee on Banking Supervision', read_level:'fetched_full_or_summary', read_detail:'chunk 0/30 (فهرست، مقدمه، ساختار ۲۹ اصل و اصل ۱ خوانده شد)', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['CP1-13 اختیارات نظارتی','CP14-29 احتیاطی','CP15 مدیریت ریسک','CP18 مطالبات مسئله‌دار','CP23 IRRBB','CP24 نقدینگی','CP25 تاب‌آوری','CP29 سوءاستفاده مالی'], requirements:'۲۹ اصل پایه برای نظارت بانکی مؤثر شامل استقلال ناظر، ارزیابی ریسک، سرمایه، نقدینگی، حاکمیت شرکتی و مبارزه با جرائم مالی.', links:['SRC-BCBS-POR','SRC-BCBS-CG'], conflicts:'الزام اجرای مستقیم در ایران منوط به تنفیذ/بومی‌سازی در قانون و بخشنامه‌های بانک مرکزی است.', storage_target:'B16 / B14 / B29', citation:'https://www.bis.org/committees/bcbs/basel-framework/standard/bcp/40/inforce/2024-04-25/published/2024-04-25' },
    { id:'SRC-BCBS-POR', cat:'SC09', title:'BCBS Principles for Operational Resilience (FSI Executive Summary)', pub_date:'2021', effective_date:'2021 (رویه مرجع)', last_updated:'2021', issuer:'BCBS / FSI', read_level:'fetched_full_or_summary', read_detail:'chunk 0/2 (هر ۷ اصل خوانده شد)', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['تحمل اختلال','عملیات حیاتی','وابستگی شخص ثالث','ICT و سایبری','مدیریت حادثه'], requirements:'۷ اصل: حاکمیت، مدیریت ریسک عملیاتی، BCP و آزمون، نگاشت وابستگی‌ها، ریسک شخص ثالث، مدیریت حادثه، ICT/سایبری.', links:['SRC-BCBS-BCP40','SRC-BIS-AI-2025'], conflicts:'ندارد؛ تکمیل‌کننده PSMOR است.', storage_target:'B14 / B28', citation:'https://www.bis.org/publications/fsi-summary-principles-operational-resilience-executive-summary.pdf' },
    { id:'SRC-BCBS-CG', cat:'SC09', title:'BCBS Corporate Governance Principles for Banks (FSI Executive Summary)', pub_date:'2015-07', effective_date:'2015-07 (رویه مرجع)', last_updated:'2015-07', issuer:'BCBS / FSI', read_level:'fetched_full_or_summary', read_detail:'chunk 0/2 (اصول ۱ تا ۱۲ خوانده شد؛ اصل ۱۳ نیازمند مرور chunk 1)', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['هیأت‌مدیره','رئیس مستقل','کمیته حسابرسی و ریسک','CRO مستقل','سه خط دفاعی','جبران خدمات'], requirements:'مسئولیت جامع هیأت‌مدیره، وظیفه مراقبت و وفاداری، استقلال کمیته‌های حسابرسی/ریسک/جبران خدمات، واحد انطباق و حسابرسی داخلی مستقل.', links:['SRC-IR-IC-1402','SRC-BCBS-BCP40'], conflicts:'تطبیق با ساختار بانک‌های دولتی و خصوصی ایران نیازمند لحاظ قانون بانک مرکزی و تجارت است.', storage_target:'B29 / B16', citation:'https://www.bis.org/publications/fsi-summary-corporate-governance-principles-banks-executive-summary.pdf' },
    { id:'SRC-IMF-WP15120', cat:'SC12', title:'IMF Working Paper WP/15/120: Islamic Finance — Opportunities, Challenges, and Policy Options', pub_date:'2015-06', effective_date:'— (پژوهش سیاست‌گذاری)', last_updated:'2015-06', issuer:'International Monetary Fund (IMF)', read_level:'fetched_full_or_summary', read_detail:'chunks 0/12 و 10/12 خوانده شد (مبانی، ایران/خرید دین، انگلستان، سیاست پولی/مالیاتی، جمع‌بندی)', legal_status:'EDU', jurisdiction:'بین‌المللی و مقایسه‌ای (شامل ایران)', key_terms:['PLS و غیر-PLS','عدم تقارن مالیاتی و زکات','SLOLR','بیمه سپرده شرعی','AAOIFI/IFSB/IIFM'], requirements:'تبیین الزامات نظارتی، تفاوت نقدینگی و سیاست پولی (شامل خرید دین در ایران) و شکاف‌های بیمه سپرده و آخرین وام‌دهنده شرعی.', links:['SRC-AAOIFI-IFSB','SRC-IR-USURYFREE-1362'], conflicts:'گزارش مربوط به ۲۰۱۵ است؛ تحولات ایران پس از قانون ۱۴۰۲ را پوشش نمی‌دهد.', storage_target:'B03 / B31', citation:'https://www.imf.org/external/pubs/ft/wp/2015/wp15120.pdf' },

    // === گزیده‌های تأییدشده جستجو (verified_search_excerpt) ===
    { id:'SRC-BIAN-14', cat:'SC09', title:'BIAN Service Landscape v14.0 (ISO 20022-Aligned)', pub_date:'2026-02', effective_date:'2026-02', last_updated:'2026-02', issuer:'Banking Industry Architecture Network', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو (صفحه کامل دانلود نشده)', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['5 Business Areas','38 Business Domains','320+ Service Domains','258 OpenAPI/AsyncAPI','Customer Consent'], requirements:'معماری سرویس‌گرا برای طراحی دامنه‌های کسب‌وکار بانک و APIهای هم‌راستا با ISO 20022.', links:['SRC-ISO-20022','SRC-IR-OB-PF-1404'], conflicts:'ندارد؛ مرجع معماری فناوری است.', storage_target:'B24 / B20', citation:'BIAN 14.0 release summary (Feb 2026)' },
    { id:'SRC-EU-CRD6', cat:'SC03', title:'EU CRD IV Annex I & CRD6 Article 21c Core Banking Services', pub_date:'2024', effective_date:'تطبیق تدریجی اروپا تا ۲۰۲۷', last_updated:'2024', issuer:'European Union', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'اتحادیه اروپا', key_terms:['Annex I (15 فعالیت)','سپرده‌پذیری','اعطای اعتبار','ضمانت و تعهدات'], requirements:'دسته‌بندی ۱۵گانه فعالیت‌های بانکی و تفکیک ۳ خدمت هسته‌ای در ماده ۲۱c.', links:['SRC-ISIC-NACE'], conflicts:'صرفاً قانون اتحادیه اروپا است و در ایران الزام حقوقی ندارد.', storage_target:'B32 / B01', citation:'EU Directive CRD IV / CRD6 Art. 21c' },
    { id:'SRC-ISIC-NACE', cat:'SC04', title:'UN ISIC Rev.5 / NACE Rev.2.1 / NAICS 2022 (طبقه‌بندی فعالیت‌های اقتصادی)', pub_date:'2022–2025', effective_date:'NACE 2.1: 2025-01-01', last_updated:'2025', issuer:'UNSD / Eurostat / US Census', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی آماری', key_terms:['Section L','Div 64','6421/6422','6431–6433','6492–6495','NAICS 5221–23'], requirements:'طبقه‌بندی آماری-اقتصادی فعالیت‌های مالی و واسطه‌گری پولی.', links:['SRC-EU-CRD6'], conflicts:'ندارد.', storage_target:'B32', citation:'ISIC Rev.5 / NACE Rev.2.1 / NAICS 2022' },
    { id:'SRC-APQC-PCF', cat:'SC09', title:'APQC Process Classification Framework — Banking v6.1.0', pub_date:'—', effective_date:'—', last_updated:'—', issuer:'APQC', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['۱۲ رده فرایندی','۶ سطح'], requirements:'چارچوب بنچمارکینگ فرایندهای بانکی.', links:['SRC-BIAN-14'], conflicts:'ندارد.', storage_target:'B18 / B29', citation:'APQC Banking PCF v6.1.0' },
    { id:'SRC-ISO-20022', cat:'SC09', title:'ISO 20022 Financial Messaging Standard (CBPR+)', pub_date:'—', effective_date:'مهاجرت جهانی SWIFT 2025', last_updated:'2025', issuer:'ISO', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['pain','pacs','camt','semt','tsmt','fxtr','CBPR+'], requirements:'استاندارد پیام‌رسانی ساختاریافته XML برای پرداخت، خزانه، اوراق و تجارت.', links:['SRC-BIAN-14','SRC-IR-PAY-1405'], conflicts:'در شبکه داخلی ایران عمدتاً پروتکل‌های بومی شتاب/شاپرک/پایا/ساتنا حاکم است.', storage_target:'B22 / B10', citation:'ISO 20022 / CBPR+ message catalog' },
    { id:'SRC-IFRS9', cat:'SC09', title:'IFRS 9 Financial Instruments (با اصلاحات مه ۲۰۲۴ لازم‌الاجرا از ۲۰۲۶/۰۱/۰۱)', pub_date:'2014 (اصلاح 2024-05)', effective_date:'2026-01-01 (اصلاحات)', last_updated:'2024-05', issuer:'IASB / IFRS Foundation', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['SPPI','AC / FVOCI / FVTPL','3-Stage ECL','12-Month vs Lifetime PD'], requirements:'طبقه‌بندی و اندازه‌گیری دارایی‌های مالی و محاسبه زیان اعتباری مورد انتظار سه‌مرحله‌ای.', links:['SRC-AAOIFI-IFSB'], conflicts:'در ایران استانداردهای حسابداری ملی و ضوابط ذخیره‌گیری بانک مرکزی مرجع قانونی گزارشگری هستند.', storage_target:'B17 / B14', citation:'IFRS 9 + May 2024 Amendments' },
    { id:'SRC-FATF-40', cat:'SC04', title:'FATF Recommendations (R.10, R.12, R.13, R.15, R.16)', pub_date:'2012 (اصلاحات مداوم)', effective_date:'استاندارد بین‌المللی', last_updated:'2025', issuer:'Financial Action Task Force', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['CDD/EDD','PEP','کارگزاری R.13','VASP R.15','Travel Rule R.16 (1,000 USD/EUR)'], requirements:'شناسایی مشتری، مالک ذی‌نفع واقعی، مراقبت تشدیدشده، نظارت بر کارگزاری، دارایی مجازی و انتقال اطلاعات حواله.', links:['SRC-IR-AML-1397'], conflicts:'لازم‌الاجراشدن داخلی در ایران صرفاً از طریق قوانین مجلس و مقررات مرکز اطلاعات مالی/بانک مرکزی است.', storage_target:'B15', citation:'FATF Recommendations R.10–R.16' },
    { id:'SRC-AAOIFI-IFSB', cat:'SC12', title:'AAOIFI Shariah/Accounting Standards & IFSB Prudential Standards', pub_date:'—', effective_date:'—', last_updated:'—', issuer:'AAOIFI / IFSB / IIFM / IILM', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی اسلامی', key_terms:['مرابحه','اجاره','صکوک','کفایت سرمایه اسلامی','IFSB'], requirements:'تطبیق شرعی، حسابداری اسلامی و استانداردهای احتیاطی نهادهای مالی اسلامی.', links:['SRC-IMF-WP15120','SRC-IR-USURYFREE-1362'], conflicts:'در ایران فقه/قانون بدون ربا و مصوبات شورای فقهی بانک مرکزی مرجع مستقیم هستند.', storage_target:'B03 / B17', citation:'AAOIFI / IFSB standards index' },
    { id:'SRC-ICC-UCP600', cat:'SC09', title:'ICC UCP 600 (اعتبارات اسنادی) و eUCP', pub_date:'2007', effective_date:'2007-07-01 (قراردادی)', last_updated:'eUCP v2.1', issuer:'International Chamber of Commerce', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'قراردادی بین‌المللی', key_terms:['۳۹ ماده','۵ روز بانکی بررسی','۲۱ روز حمل','استقلال LC'], requirements:'فقط در صورت درج صریح در متن اعتبار اسنادی حاکم می‌شود (قانون آمره نیست).', links:['SRC-ICC-ISP98','SRC-SHAHR-ZAV'], conflicts:'ندارد؛ حاکمیت قراردادی است.', storage_target:'B09', citation:'ICC Publication No. 600 (UCP 600)' },
    { id:'SRC-ICC-URDG758', cat:'SC09', title:'ICC URDG 758 (ضمانت‌نامه‌های عندالمطالبه) و ISDGP 814E', pub_date:'2010', effective_date:'2010-07-01 (قراردادی)', last_updated:'ISDGP 814E', issuer:'International Chamber of Commerce', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'قراردادی بین‌المللی', key_terms:['۳۵ ماده','۵ روز کاری بررسی','تمدید یا پرداخت ۳۰ روزه','استقلال از قرارداد پایه'], requirements:'حاکمیت قراردادی بر ضمانت‌نامه‌های بین‌المللی و متقابل؛ ضمانت‌نامه‌های داخلی ریالی تابع ضوابط بانک مرکزی ایران‌اند.', links:['SRC-SHAHR-GUAR-COURSE','SRC-SHAHR-ZAV'], conflicts:'قواعد تمدید/ابطال داخلی ایران با URDG تفاوت‌هایی دارد.', storage_target:'B08', citation:'ICC Publication No. 758 / ISDGP 814E' },
    { id:'SRC-ICC-ISP98', cat:'SC09', title:'ICC ISP98 (ICC 590 — Standby LCs) & URC 522 (وصولی‌ها)', pub_date:'1998 / 1995', effective_date:'قراردادی', last_updated:'—', issuer:'International Chamber of Commerce', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'قراردادی بین‌المللی', key_terms:['Standby LC','۳ تا ۷ روز کاری','وصولی اسنادی'], requirements:'قواعد انتخابی-قراردادی برای اعتبارات اسنادی تضمینی و وصولی‌های تجاری.', links:['SRC-ICC-UCP600'], conflicts:'ندارد.', storage_target:'B09 / B10', citation:'ICC Pub. 590 (ISP98) & Pub. 522 (URC 522)' },
    { id:'SRC-BIS-CGRM', cat:'SC11', title:'BIS/CGRM GenAI Report (othp90) & BoE/Fed/SARB AI Governance Notes', pub_date:'2025–2026', effective_date:'— (راهنما)', last_updated:'2026-05', issuer:'BIS / BoE / Federal Reserve / SARB', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['۷۵٪ پذیرش AI در بانک‌های انگلستان','تفکیک MRM هوش مولد و عاملی','مدیریت ریسک مدل'], requirements:'ضرورت تفکیک چارچوب اعتبارسنجی مدل‌های سنتی از GenAI/Agentic AI.', links:['SRC-BIS-AI-2025'], conflicts:'ندارد.', storage_target:'B27', citation:'BIS othp90 (Jan 2025) & Fed/BoE/SARB 2025-2026 notes' },
    { id:'SRC-FTP-RAROC', cat:'SC07', title:'FTP, RAROC & EVA Pricing Technical Reference', pub_date:'2026', effective_date:'— (متدولوژی)', last_updated:'2026-12', issuer:'RiskHub / Forvis Mazars / Wolters Kluwer', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'EDU', jurisdiction:'بین‌المللی حرفه‌ای', key_terms:['Matched-Maturity FTP','Liquidity Premium','RAROC','Hurdle Rate','EVA'], requirements:'مدل استاندارد قیمت‌گذاری انتقالی وجوه و سودآوری تعدیل‌شده بر اساس ریسک.', links:['SRC-BIS-QIS-2026'], conflicts:'نرخ‌های بدون ریسک و منحنی بازده در بازار پول ایران نیازمند بومی‌سازی هستند.', storage_target:'B18 / B13', citation:'riskhub.org / forvismazars.us / wolterskluwer.com (2026)' },
    { id:'SRC-IR-CBI-ACT1402', cat:'SC08', title:'قانون بانک مرکزی جمهوری اسلامی ایران', pub_date:'۱۴۰۲', effective_date:'۱۴۰۳ (اجرای تدریجی)', last_updated:'۱۴۰۲', issuer:'مجلس شورای اسلامی', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو؛ متن کامل تمام مواد هنوز در مخزن بارگذاری نشده', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['هیأت عالی بانک مرکزی','شورای فقهی','نظارت بانکی','گزیر','بانک مرکزی'], requirements:'بازآرایی ساختار حاکمیتی و جایگزینی شورای پول و اعتبار با هیأت عالی بانک مرکزی و تشدید اختیارات نظارتی.', links:['SRC-IR-BANK-MONETARY-1351','SRC-IR-PLAN7-TAXON'], conflicts:'تطبیق موارد نسخ‌شده قانون پولی و بانکی ۱۳۵۱ نیازمند مطالعه تنقیحی متن رسمی است.', storage_target:'B30 / B16 / B29 / B32', citation:'قانون بانک مرکزی ج.ا.ایران (مصوب ۱۴۰۲) — نمایه و گزیده جستجو' },
    { id:'SRC-IR-PLAN7-TAXON', cat:'SC08', title:'بند (الف) ماده ۹ برنامه هفتم پیشرفت و مصوبات مرداد ۱۴۰۴ (طبقه‌بندی ۶گانه بانک‌ها)', pub_date:'۱۴۰۳ / مرداد ۱۴۰۴', effective_date:'۱۴۰۴', last_updated:'۱۴۰۴/۰۵', issuer:'مجلس شورای اسلامی / بانک مرکزی', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['جامع ۹۰۰ همت','تجاری ۵۰۰ همت / ۲۱ عملیات','تخصصی','قرض‌الحسنه ۵۰ همت','توسعه‌ای','مسکن'], requirements:'تخصصی‌سازی مؤسسات اعتباری بر اساس سرمایه، ریسک و مجوز عملیات.', links:['SRC-IR-CBI-ACT1402'], conflicts:'سقف‌های عددی ممکن است با مصوبات سالانه هیأت عالی تعدیل شوند.', storage_target:'B32 / B01 / B02', citation:'قانون برنامه هفتم، بند (الف) ماده ۹ و گزارش‌های مرداد ۱۴۰۴' },
    { id:'SRC-IR-IC-1402', cat:'SC01', title:'دستورالعمل کنترل‌های داخلی بانک‌ها و مؤسسات اعتباری', pub_date:'۱۴۰۲/۱۲/۲۷', effective_date:'ابلاغ ۱۴۰۲/۱۲/۲۷ (نیاز به کنترل تاریخ اجرای رسمی متن کامل)', last_updated:'۱۴۰۲/۱۲/۲۷', issuer:'بانک مرکزی ج.ا.ایران', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو (davoudabadi.ir / ibena.ir)', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['۵ مؤلفه COSO','۴ لایه دفاعی','بازنگری حداکثر دوساله','جایگزین مب/۱۱۷۲'], requirements:'جایگزین بخشنامه ۱۳۸۶/۰۳/۳۱ (مب/۱۱۷۲). ۴ لایه دفاعی: ۱) عملیات ۲) نظارت/ریسک/تطبیق/AML ۳) حسابرسی داخلی ۴) بانک مرکزی و حسابرس مستقل.', links:['SRC-BCBS-CG'], conflicts:'نسخه منسوخ: بخشنامه ۱۳۸۶/۰۳/۳۱ مب/۱۱۷۲.', storage_target:'B29 / B17 / B16', citation:'بخشنامه ۱۴۰۲/۱۲/۲۷ بانک مرکزی (گزیده تأییدشده)' },
    { id:'SRC-IR-FX-DRAFT1404', cat:'SC03', title:'پیش‌نویس دستورالعمل حدود وضعیت باز ارزی مؤسسات اعتباری', pub_date:'بهمن ۱۴۰۴ (Feb 2026)', effective_date:'هنوز لازم‌الاجرا نشده (پیش‌نویس)', last_updated:'۱۴۰۴/۱۱', issuer:'بانک مرکزی ج.ا.ایران (پیش‌نویس)', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو (banker.ir / akhbarbank.com)', legal_status:'DRF', jurisdiction:'جمهوری اسلامی ایران', key_terms:['۹ ماده و ۳ تبصره','تک‌ارز ۱۵٪','طلا ۵٪','مجموع ۳۵٪ سرمایه نظارتی','+۵٪ مشروط به مجوز'], requirements:'محاسبه روزانه، گزارش ماهانه تا پانزدهم ماه بعد. توجه جدی: این سند در سطح «پیش‌نویس» است و نباید با بخشنامه نهایی جاری اشتباه گرفته شود.', links:['SRC-IR-CBI-ACT1402'], conflicts:'تعارض احتمالی با حدود جاری پیشین تا زمان تصویب و ابلاغ نسخه نهایی وجود دارد.', storage_target:'B10 / B14 / B12', citation:'پیش‌نویس بهمن ۱۴۰۴ — banker.ir / akhbarbank.com' },
    { id:'SRC-IR-CRISK-1404', cat:'SC03', title:'نمایه بخشنامه ریسک اعتباری (۱۴۰۴/۰۹/۲۵ — ۵۴ ماده)', pub_date:'۱۴۰۴/۰۹/۲۵', effective_date:'نامشخص — متن اصلی مطالعه نشده', last_updated:'۱۴۰۴/۰۹/۲۵', issuer:'بانک مرکزی (نمایه ثانویه irancodify.com)', read_level:'verified_search_excerpt', read_detail:'صرفاً فهرست‌شدن در نمایه ثانویه؛ متن کامل PDF مطالعه نشده است!', legal_status:'UNK', jurisdiction:'جمهوری اسلامی ایران', key_terms:['ریسک اعتباری','۵۴ ماده'], requirements:'هیچ حکم عددی یا ماده خاصی از این سند تا مطالعه متن رسمی نباید نقل شود.', links:['SRC-IR-SUPERVISION-UNREAD'], conflicts:'وضعیت دقیق و متن رسمی نیازمند احراز مستقیم از پورتال cbi.ir است.', storage_target:'B14 / B06', citation:'irancodify.com secondary index (1404/09/25)' },
    { id:'SRC-IR-PAY-1405', cat:'SC01', title:'مصوبه اصلاح سقف انتقال وجه پایا، ساتنا و پل (آبان ۱۴۰۵)', pub_date:'ابلاغ ۱۴۰۵/۰۶/۱۵', effective_date:'آبان ۱۴۰۵', last_updated:'۱۴۰۵/۰۸', issuer:'سیزدهمین کمیسیون/بانک مرکزی ج.ا.ایران', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['ساتنا حداقل ۲ میلیارد ریال','پایا غیرحضوری ۳ و حضوری ۵ میلیارد ریال','۴ چرخه پایا','پل ۲/۳ میلیارد ریال','کارت‌به‌کارت ۱۵ میلیون تومان'], requirements:'افزایش حداقل ساتنا از ۱ به ۲ میلیارد ریال؛ پایا غیرحضوری ۲→۳ و حضوری ۲→۵ میلیارد ریال؛ پل ۱→۲ (غیرحضوری) و ۱→۳ میلیارد ریال (حضوری)، ۵ ورودی/روز، ۲۴/۷.', links:['SRC-IR-OB-PF-1404'], conflicts:'سقف کارت‌به‌کارت در برخی درگاه‌ها و بانک‌ها ممکن است محدودیت‌های داخلی پایین‌تری داشته باشد.', storage_target:'B22 / B21', citation:'مصوبه ۱۵/۰۶/۱۴۰۵ و گزارش اجرای آبان ۱۴۰۵' },
    { id:'SRC-IR-CHECK-1397-1400', cat:'SC08', title:'قانون اصلاح قانون صدور چک (۱۳۹۷ و اصلاح ۱۴۰۰/۰۲/۲۸)', pub_date:'۱۳۹۷ و ۱۴۰۰/۰۲/۲۸', effective_date:'تدریجی پس از ۱۴۰۰', last_updated:'۱۴۰۰', issuer:'مجلس شورای اسلامی', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو', legal_status:'AMD', jurisdiction:'جمهوری اسلامی ایران', key_terms:['صیاد','حذف انقضای ۳ ساله','چک تضمین‌شده','ممنوعیت ظهرنویسی جدید','ابطال یک‌ماهه','محرومیت ۲ تا ۶ ساله جعل'], requirements:'اصلاحیه ۱۴۰۰ محدودیت ۳ ساله اعتبار صیاد در متن ۱۳۹۷ را اصلاح کرد و مقررات چک تضمین‌شده صیادی را برقرار نمود.', links:['SRC-IR-COMMERCE-1311'], conflicts:'نسخه ۱۳۵۵ و بخشی از احکام ۱۳۹۷ اصلاح/نسخ شده‌اند؛ برای پرونده قضایی متن رسمی تنقیح‌شده را بررسی کنید.', storage_target:'B30 / B22 / B01', citation:'قانون اصلاح قانون صدور چک ۱۳۹۷ (۱۱ ماده) و ۱۴۰۰/۰۲/۲۸' },
    { id:'SRC-IR-AML-1397', cat:'SC08', title:'قانون اصلاح قانون مبارزه با پول‌شویی (مصوب ۱۳۹۷ — شماره ۳۴۷/۹۵۸۲۰)', pub_date:'۱۳۹۷', effective_date:'۱۳۹۷/۱۱', last_updated:'۱۳۹۷', issuer:'مجلس شورای اسلامی', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو — متن کامل تمام مواد و آیین‌نامه اجرایی بارگذاری نشده', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['مرکز اطلاعات مالی','شماره ۳۴۷/۹۵۸۲۰','عملیات مشکوک','مبارزه با پول‌شویی'], requirements:'چارچوب قانونی اصلی AML در ایران؛ اجرای جزئیات منوط به آیین‌نامه اجرایی هیأت وزیران و دستورالعمل‌های بانک مرکزی است.', links:['SRC-FATF-40'], conflicts:'نیازمند بررسی آیین‌نامه‌های اصلاحی احتمالی ۱۴۰۲–۱۴۰۵.', storage_target:'B15 / B30', citation:'قانون شماره ۳۴۷/۹۵۸۲۰ مصوب ۱۳۹۷ (گزیده جستجو)' },
    { id:'SRC-IR-OMO-1404-1405', cat:'SC10', title:'گزارش‌های عملیات بازار باز (تابا)، ریپو و دالان نرخ سود ۱۴۰۴–۱۴۰۵', pub_date:'۱۴۰۴–۱۴۰۵/۰۹', effective_date:'هفتگی', last_updated:'۱۴۰۵/۰۹/۱۹', issuer:'منابع خبری اقتصادی (mehrnews / ibena / borna / way2pay)', read_level:'verified_search_excerpt', read_detail:'گزیده خبری تأییدنشده در بولتن رسمی PDF بانک مرکزی!', legal_status:'UNK', jurisdiction:'جمهوری اسلامی ایران', key_terms:['کف ۱۷→۲۶٪','حداقل ریپو ۲۳→۳۲٪','سقف ۲۴→۳۴٪','بین‌بانکی ۱۹ آذر ۱۴۰۵: ۳۳.۹۱٪'], requirements:'گزارش‌های رسانه‌ای از جهش دالان نرخ سود در آبان ۱۴۰۵ خبر می‌دهند؛ پیش از اتکای رسمی یا قیمت‌گذاری FTP باید بخشنامه/اطلاعیه رسمی بانک مرکزی استعلام شود.', links:['SRC-IR-CBI-ACT1402'], conflicts:'گزارش خبری (غیر از اطلاعیه رسمی مستقیم بانک مرکزی) — برچسب «نیازمند راستی‌آزمایی رسمی» خورده است.', storage_target:'B31 / B12 / B11', citation:'mehrnews / ibena / borna.news / way2pay.ir (1404–1405)' },
    { id:'SRC-IR-SCF-1404-1405', cat:'SC01', title:'مصوبه ۴۸ام شورای عالی (۱۴۰۴/۰۸/۲۷) و بخشنامه ۰۵/۱۸۴۴۶۲ (۱۴۰۵/۰۷/۲۱) درباره SCF/گام/برات الکترونیکی', pub_date:'۱۴۰۴/۰۸/۲۷ و ۱۴۰۵/۰۷/۲۱', effective_date:'۱۴۰۴–۱۴۰۵', last_updated:'۱۴۰۵/۰۷/۲۱', issuer:'شورای عالی/هیأت عالی و بانک مرکزی ج.ا.ایران', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو (ipba.ir / avash.ir / ibena.ir / mehrnews)', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['۱۹ ماده/۱۵ تبصره','مجازبودن اشخاص حقیقی','سقف تنزیل ۲۵→۵۰٪','استعلام برخط سامانه مؤدیان','۱۴۳ همت ۱۴۰۴','۲۹۷ همت برات ۷ماهه ۱۴۰۵'], requirements:'بخشنامه ۰۵/۱۸۴۴۶۲ استعلام برخط فاکتور الکترونیکی از سامانه مؤدیان را برای ابزارهای زنجیره تأمین الزامی کرده است.', links:['SRC-SHAHR-GAM'], conflicts:'گزارش آمارهای تجمعی با تاریخ‌های متفاوت نباید مخلوط شوند (FY1404 vs 7M1405).', storage_target:'B25 / B26', citation:'مصوبه ۴۸ام ۱۴۰۴/۰۸/۲۷ و بخشنامه ۰۵/۱۸۴۴۶۲ (۱۴۰۵/۰۷/۲۱)' },
    { id:'SRC-IR-OB-PF-1404', cat:'SC11', title:'ضوابط بانکداری باز ۱۴۰۲، نظارت دوگانه پرداخت‌یارها (۱۴۰۴/۰۶/۰۸) و اطلاعیه پل‌پی (۲۰ آبان ۱۴۰۵)', pub_date:'۱۴۰۲–۱۴۰۵/۰۸', effective_date:'۱۴۰۲–۱۴۰۵', last_updated:'۱۴۰۵/۰۸/۲۰', issuer:'شورای عالی/بانک مرکزی/شاپرک (گزیده منابع تخصصی)', read_level:'verified_search_excerpt', read_detail:'گزیده جستجو (asretarakonesh / paystar / way2pay)', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['ممنوعیت حساب تجمیعی','نظارت دوگانه پرداخت‌یار','سندباکس NIC','پل‌پی'], requirements:'پرداخت‌یارها تحت نظارت دوگانه شاپرک و نظارت مستقیم بانکی قرار گرفته‌اند؛ هنوز چارچوب اجباری هم‌سنگ PSD2 اروپا در کل کشور نهایی نشده است.', links:['SRC-BIAN-14','SRC-IR-PAY-1405'], conflicts:'ابهام اجرایی بین پلتفرم‌های مجاز و ممنوعیت حساب‌های واسط تجمیعی در برخی اصناف وجود دارد.', storage_target:'B24 / B23 / B20', citation:'asretarakonesh.ir / paystar.ir / way2pay.ir (1402–1405)' },

    // === منابع داخلی برنامه m1 (internal_kbt_ocr — منطبق با ۱۳ شناسه واقعی DOC_BASE و ۱۲ PDF داخل KBT / ۲۳۰ صفحه / ۳۴۶٬۷۴۴ کاراکتر) ===
    { id:'SRC-SHAHR-ZAV', cat:'SC02', title:'ضوابط و مقررات اعتباری، حدود اختیارات ارکان و جداول ضرایب بانک شهر (d_zav, d_59251, d_avgtab)', pub_date:'۱۴۰۵/۰۱/۰۱ و ۱۴۰۵/۰۲/۱۴', effective_date:'منوط به تاریخ هر بخشنامه', last_updated:'۱۴۰۵/۰۲/۱۴', issuer:'بانک شهر', read_level:'internal_kbt_ocr', read_detail:'متن OCR داخل برنامه (d_zav، d_59251 در KBT و خلاصه d_avgtab)', legal_status:'BNK_INT', jurisdiction:'داخلی بانک شهر (غیرقابل تعمیم به کل نظام بانکی)', key_terms:['ضوابط اعتباری','وثایق','ارکان اعتباری','اعتبارسنجی','جداول ۸ تا ۲۳'], requirements:'برای مراجعات عملیاتی بانک شهر کاربردی است؛ هرگز نباید با بخشنامه کشوری بانک مرکزی اشتباه گرفته شود.', links:['SRC-IR-CBI-ACT1402'], conflicts:'احتمال خطای OCR در ارقام (مثل «۶۰»)؛ همیشه تصویر PDF اصلی را چک کنید.', storage_target:'B05 / B06 / B08 / B09', citation:'DOC_BASE: d_zav (سال ۱۴۰۵), d_59251 (۱۴۰۵/۰۲/۱۴), d_avgtab' },
    { id:'SRC-SHAHR-GAM', cat:'SC02', title:'دستورالعمل کارت رفاهی متصل به اوراق گام بانک شهر (d_gamcard — ش ۱۷۲۵۸۲)', pub_date:'۱۴۰۵/۰۴/۰۸', effective_date:'۱۴۰۵/۰۴/۰۸ (داخلی)', last_updated:'۱۴۰۵/۰۴/۰۸', issuer:'بانک شهر', read_level:'internal_kbt_ocr', read_detail:'متن OCR داخل برنامه (d_gamcard در KBT)', legal_status:'BNK_INT', jurisdiction:'داخلی بانک شهر', key_terms:['اوراق گام','کارت رفاهی','زنجیره تأمین'], requirements:'ضوابط داخلی کارت رفاهی متصل به اوراق گام در بانک شهر (در کنار مقررات ملی ۱۴۰۴–۱۴۰۵ بانک مرکزی بررسی شود).', links:['SRC-IR-SCF-1404-1405'], conflicts:'بخشنامه ۰۵/۱۸۴۴۶۲ (۱۴۰۵/۰۷/۲۱) درباره استعلام برخط مؤدیان جدیدتر است.', storage_target:'B25 / B01', citation:'DOC_BASE: d_gamcard (ش ۱۷۲۵۸۲، ۱۴۰۵/۰۴/۰۸)' },
    { id:'SRC-SHAHR-BARAT', cat:'SC02', title:'مجموعه دستورالعمل‌ها و فرم توثیق برات‌کارت بانک شهر (d_barat, d_baratpay, d_baratold, d_f780)', pub_date:'۱۳۹۸ تا ۱۴۰۳/۰۷/۰۷', effective_date:'داخلی (برخی نسخه‌ها قدیمی)', last_updated:'۱۴۰۳/۰۷/۰۷', issuer:'بانک شهر', read_level:'internal_kbt_ocr', read_detail:'متن OCR داخل برنامه (۴ سند در KBT)', legal_status:'BNK_INT', jurisdiction:'داخلی بانک شهر', key_terms:['برات‌کارت','تنزیل','توثیق','پرداخت به ذی‌نفعان','تسویه'], requirements:'فرآیند صدور، تنزیل، انتقال، پرداخت و فرم تعهدنامه توثیق برات‌کارت (BR/FRI/780/01)؛ توجه به جایگزینی نسخه‌های ۱۳۹۸/۱۳۹۹ با بخشنامه ۱۴۰۳/۰۷/۰۷.', links:['SRC-IR-SCF-1404-1405'], conflicts:'نسخه‌های d_baratold (۹۸/۴۸۱۲۶۴) و d_baratpay (۹۹/۹۱۳۹۲) نسبت به d_barat (۳۰۳۳۶۴) قدیمی‌ترند.', storage_target:'B25 / B26 / B05', citation:'DOC_BASE: d_barat (۳۰۳۳۶۴), d_baratpay (۹۹/۹۱۳۹۲), d_baratold (۹۸/۴۸۱۲۶۴), d_f780 (BR/FRI/780/01)' },
    { id:'SRC-SHAHR-GUAR-COURSE', cat:'SC02', title:'جزوه آموزشی دوره مجازی ضمانت‌نامه‌های بانکی (d_zcourse)', pub_date:'نامشخص (ثبت ۱۴۰۵/۰۱/۰۱)', effective_date:'آموزشی/غیرلازم‌الاجرا', last_updated:'—', issuer:'جزوه آموزشی (مخزن m1)', read_level:'internal_kbt_ocr', read_detail:'متن OCR داخل برنامه (d_zcourse در KBT)', legal_status:'EDU', jurisdiction:'آموزشی — بانک شهر', key_terms:['ضمانت‌نامه بانکی','آموزش مجازی','ارکان','انواع ضمانت‌نامه'], requirements:'منبع آموزشی داخلی؛ برای احکام لازم‌الاجرا یا اعتبارات اسنادی بین‌المللی باید به بخشنامه‌های رسمی بانک مرکزی و قواعد URDG 758/UCP 600 مراجعه شود.', links:['SRC-ICC-UCP600','SRC-ICC-URDG758'], conflicts:'متن آموزشی است، نه بخشنامه حقوقی لازم‌الاجرا.', storage_target:'B08 / B09', citation:'DOC_BASE: d_zcourse (جزوه آموزشی مخزن آفلاین m1)' },
    { id:'SRC-SHAHR-DEPOSITS', cat:'SC02', title:'طرح‌های منابعی و اعتباری کارکنان بانک شهر (d_hamdeli, d_morv, d_staff)', pub_date:'۱۴۰۱/۱۰/۱۷ تا ۱۴۰۵/۰۷/۲۹', effective_date:'داخلی/دوره‌ای', last_updated:'۱۴۰۵/۰۷/۲۹', issuer:'بانک شهر', read_level:'internal_kbt_ocr', read_detail:'متن OCR داخل برنامه (۳ سند در KBT)', legal_status:'BNK_INT', jurisdiction:'داخلی بانک شهر', key_terms:['همدلی شهر','مروارید شهر ۳','بازاریابی ارجاعی','بسته اعتباری کارکنان','معدل سپرده'], requirements:'طرح‌های محصولی بانک شهر با شماره بخشنامه و تاریخ مشخص؛ پیش از اطلاع‌رسانی به مشتری آخرین وضعیت تمدید بررسی شود.', links:[], conflicts:'عدم تعمیم شرایط یک طرح داخلی/منقضی به سایر بانک‌ها یا طرح‌های جاری.', storage_target:'B04 / B19 / B01', citation:'DOC_BASE: d_hamdeli (۴۳۳۲۰۰), d_morv (۲۳۴۷۹۴), d_staff (۸۸۲۳۴۳)' },
    { id:'SRC-IR-TAX-MASHAGHEL', cat:'SC08', title:'فهرست صاحبان مشاغل و گروه‌های مالیاتی پیوست تبصره ۱ ماده ۱۸۶ (d_mashaghel)', pub_date:'ثبت ۱۴۰۵/۰۱/۰۱', effective_date:'نیاز به بررسی سال عملکرد', last_updated:'—', issuer:'سازمان امور مالیاتی / بازنشر در m1', read_level:'internal_kbt_ocr', read_detail:'متن OCR داخل برنامه (d_mashaghel در KBT)', legal_status:'UNK', jurisdiction:'جمهوری اسلامی ایران', key_terms:['گروه اول','گروه دوم','گروه سوم','صاحبان مشاغل','تبصره ۱ ماده ۱۸۶'], requirements:'جدول طبقه‌بندی مشاغل مالیاتی برای مستندسازی و ارزیابی مؤدی؛ پیش از استناد باید نسخه سال مالیاتی جاری کنترل شود.', links:['SRC-IR-TAX-ACT'], conflicts:'در موتور قدیمی اشتباهاً به ارز و حسابداری برچسب می‌خورد و مالیات را از دست می‌داد (در v2 اصلاح شد).', storage_target:'B30 / B07', citation:'DOC_BASE: d_mashaghel (پیوست تبصره ۱ ماده ۱۸۶)' },

    // === منابع مرجع فهرست‌شده و هنوز مطالعه‌نشده (catalog_reference_unread) ===
    { id:'SRC-IR-USURYFREE-1362', cat:'SC12', title:'قانون عملیات بانکی بدون ربا (بهره) — مصوب ۱۳۶۲ و اصلاحات بعدی', pub_date:'۱۳۶۲/۰۶/۰۸', effective_date:'۱۳۶۳', last_updated:'—', issuer:'مجلس شورای اسلامی', read_level:'catalog_reference_unread', read_detail:'متن کامل مواد هنوز به موتور آفلاین وارد نشده است', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['عقود مبادله‌ای','عقود مشارکتی','سپرده قرض‌الحسنه','سرمایه‌گذاری'], requirements:'ستون اصلی عقود بانکی ایران (همراه با آیین‌نامه‌های اجرایی و بخشنامه‌های جدید شورای فقهی).', links:['SRC-IMF-WP15120','SRC-IR-CBI-ACT1402'], conflicts:'برخی سازوکارهای نظارتی با قانون بانک مرکزی ۱۴۰۲ به‌روز شده‌اند.', storage_target:'B03 / B05 / B30', citation:'قانون عملیات بانکی بدون ربا (۱۳۶۲) — نیازمند ورود متن کامل' },
    { id:'SRC-IR-COMMERCE-1311', cat:'SC08', title:'قانون تجارت ایران (۱۳۱۱) و لایحه قانونی اصلاح قسمتی از آن (۱۳۴۷)', pub_date:'۱۳۱۱ / ۱۳۴۷', effective_date:'۱۳۱۱ / ۱۳۴۷', last_updated:'—', issuer:'مجلس شورای ملی', read_level:'catalog_reference_unread', read_detail:'متن کامل در مخزن نیست', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['اسناد تجاری','برات','سفته','چک','شرکت سهامی','ورشکستگی'], requirements:'مبنای حقوقی اسناد تجاری، شرکت‌ها، مدیران و دعاوی بانکی در ایران.', links:['SRC-IR-CHECK-1397-1400'], conflicts:'بخش چک به‌موجب قوانین صدور چک اصلاح شده است.', storage_target:'B30 / B29', citation:'قانون تجارت (۱۳۱۱/۱۳۴۷) — نیازمند ورود متن کامل' },
    { id:'SRC-IR-TAX-ACT', cat:'SC08', title:'قانون مالیات‌های مستقیم (ماده ۱۸۶ و...) و قانون مالیات بر ارزش افزوده (۱۴۰۰)', pub_date:'۱۳۶۶ (اصلاح ۱۳۹۴) / ۱۴۰۰', effective_date:'جاری', last_updated:'—', issuer:'مجلس شورای اسلامی', read_level:'catalog_reference_unread', read_detail:'متن کامل در مخزن نیست', legal_status:'CUR', jurisdiction:'جمهوری اسلامی ایران', key_terms:['ماده ۱۸۶','مفاصاحساب مالیاتی','سامانه مؤدیان','ارزش افزوده'], requirements:'الزام استعلام مالیاتی در برخی تسهیلات/تعهدات و معافیت یا شمول کارمزدها و سود.', links:['SRC-IR-TAX-MASHAGHEL','SRC-IR-SCF-1404-1405'], conflicts:'بخشنامه‌های سازمان امور مالیاتی به‌طور مستمر حدود نصاب ماده ۱۸۶ را به‌روز می‌کنند.', storage_target:'B30 / B17', citation:'ق.م.م و ق.م.ا.ا (۱۴۰۰) — نیازمند ورود متن کامل' },
    { id:'SRC-IR-BANK-MONETARY-1351', cat:'SC08', title:'قانون پولی و بانکی کشور (۱۳۵۱ — مواد نسخ‌نشده)', pub_date:'۱۳۵۱/۰۴/۱۸', effective_date:'۱۳۵۱', last_updated:'—', issuer:'قانون‌گذار', read_level:'catalog_reference_unread', read_detail:'تنقیح کامل مواد باقی‌مانده نسبت به قانون ۱۴۰۲ انجام نشده', legal_status:'AMD', jurisdiction:'جمهوری اسلامی ایران', key_terms:['واحد پول','وظایف پولی','نسخ جزئی'], requirements:'بررسی هم‌زمان با قانون بانک مرکزی ۱۴۰۲ برای پرهیز از استناد به مواد نسخ‌شده.', links:['SRC-IR-CBI-ACT1402'], conflicts:'بخش بزرگی از ساختار حکمرانی آن با قانون ۱۴۰۲ تغییر یافته است.', storage_target:'B30 / B31', citation:'قانون پولی و بانکی کشور (۱۳۵۱) — نیازمند تنقیح رسمی' },
    { id:'SRC-BCBS-BASEL3-FULL', cat:'SC09', title:'متن کامل Basel Framework (CRE, MAR, OPE25, LCR, NSF, LEV, SRP)', pub_date:'2017–2025', effective_date:'بین‌المللی تدریجی', last_updated:'2025', issuer:'BCBS / BIS', read_level:'catalog_reference_unread', read_detail:'تنها گزارش پایش QIS 2026 و BCP40 بخش اول دریافت شده‌اند', legal_status:'EDU', jurisdiction:'بین‌المللی', key_terms:['CRE','MAR','FRTB','OPE25 SMA','LCR','NSFR'], requirements:'فرمول‌های دقیق وزن ریسک و سرمایه نظارتی؛ باید فصل‌به‌فصل دریافت و نمایه شوند.', links:['SRC-BIS-QIS-2026'], conflicts:'غیرالزام‌آور خودکار در ایران.', storage_target:'B14 / B13 / B12', citation:'bis.org/basel_framework (نیازمند ورود فصول)' },
    { id:'SRC-TEXTBOOK-MISHKIN', cat:'SC07', title:'Frederic S. Mishkin — The Economics of Money, Banking, and Financial Markets', pub_date:'چاپ‌های متعدد', effective_date:'— (کتاب مرجع)', last_updated:'—', issuer:'Pearson', read_level:'catalog_reference_unread', read_detail:'فهرست کتاب‌شناختی', legal_status:'EDU', jurisdiction:'علمی بین‌المللی', key_terms:['سیاست پولی','ساختار نرخ بهره','عدم تقارن اطلاعاتی'], requirements:'مرجع پایه اقتصاد پولی و بانکی و تئوری واسطه‌گری مالی.', links:[], conflicts:'ندارد.', storage_target:'B31 / B04 / B05', citation:'Mishkin, Pearson — فهرست کتاب مرجع' },
    { id:'SRC-TEXTBOOK-HULL', cat:'SC07', title:'John C. Hull — Risk Management and Financial Institutions', pub_date:'چاپ‌های متعدد', effective_date:'— (کتاب مرجع)', last_updated:'—', issuer:'Wiley', read_level:'catalog_reference_unread', read_detail:'فهرست کتاب‌شناختی', legal_status:'EDU', jurisdiction:'علمی بین‌المللی', key_terms:['VaR','ES','PD/LGD/EAD','CVA','Basel'], requirements:'مرجع محاسباتی مدیریت ریسک بازار، اعتباری، عملیاتی و مدل‌های بانکی.', links:[], conflicts:'ندارد.', storage_target:'B14 / B13 / B06', citation:'Hull, Wiley — فهرست کتاب مرجع' },
    { id:'SRC-TEXTBOOK-SAUNDERS', cat:'SC07', title:'Saunders & Cornett — Financial Institutions Management', pub_date:'چاپ‌های متعدد', effective_date:'— (کتاب مرجع)', last_updated:'—', issuer:'McGraw-Hill', read_level:'catalog_reference_unread', read_detail:'فهرست کتاب‌شناختی', legal_status:'EDU', jurisdiction:'علمی بین‌المللی', key_terms:['ALM','Duration Gap','Repricing Gap','RAROC'], requirements:'مرجع مدیریت ترازنامه، ALM و ریسک مؤسسات مالی.', links:[], conflicts:'ندارد.', storage_target:'B13 / B12 / B18', citation:'Saunders & Cornett, McGraw-Hill — فهرست کتاب مرجع' },
    { id:'SRC-IR-SUPERVISION-UNREAD', cat:'SC03', title:'مجموعه آیین‌نامه‌های کفایت سرمایه، طبقه‌بندی دارایی‌ها، ذی‌نفع واحد و اشخاص مرتبط بانک مرکزی ایران', pub_date:'متعدد', effective_date:'جاری/اصلاحی', last_updated:'—', issuer:'بانک مرکزی ج.ا.ایران', read_level:'catalog_reference_unread', read_detail:'نیازمند ورود مستقیم متن رسمی از cbi.ir', legal_status:'UNK', jurisdiction:'جمهوری اسلامی ایران', key_terms:['ذی‌نفع واحد','اشخاص مرتبط','ذخیره مطالبات','کفایت سرمایه ایران'], requirements:'تا بارگذاری متن رسمی، هیچ عدد قطعی درباره سقف یا درصد جدید از این مجموعه نباید حدس زده شود.', links:['SRC-IR-CRISK-1404'], conflicts:'تغییرات دوره‌ای نسبی دارد.', storage_target:'B14 / B16 / B05', citation:'پورتال رسمی مقررات بانک مرکزی cbi.ir (نیازمند ورود)' },
    { id:'SRC-IR-CYBER-UNREAD', cat:'SC03', title:'الزامات امنیت اطلاعات، رمزنگاری و پدافند سایبری نظام بانکی ایران', pub_date:'متعدد', effective_date:'—', last_updated:'—', issuer:'بانک مرکزی / شاپرک / مرکز افتا', read_level:'catalog_reference_unread', read_detail:'نیازمند ورود متن رسمی', legal_status:'UNK', jurisdiction:'جمهوری اسلامی ایران', key_terms:['امنیت سایبری','احراز هویت','تداوم عملیات'], requirements:'تکمیل‌کننده اصول BCBS POR در فضای حقوقی ایران.', links:['SRC-BCBS-POR'], conflicts:'ندارد.', storage_target:'B28', citation:'بخشنامه‌های امنیت فناوری بانک مرکزی/شاپرک (نیازمند ورود)' },
    { id:'SRC-IR-AI-POLICY', cat:'SC11', title:'وضعیت مقررات اختصاصی هوش مصنوعی در بانکداری ایران', pub_date:'—', effective_date:'احرازنشده', last_updated:'۱۴۰۵/۰۹', issuer:'نامشخص', read_level:'catalog_reference_unread', read_detail:'در جستجوهای این نوبت دستورالعمل جامع نهایی اختصاصی بانک مرکزی احراز نشد', legal_status:'UNK', jurisdiction:'جمهوری اسلامی ایران', key_terms:['حکمرانی AI ایران','حریم خصوصی'], requirements:'باید در به‌روزرسانی‌های بعدی پیگیری شود؛ تا آن زمان از اصول BIS/FSB و دستورالعمل کنترل‌های داخلی ۱۴۰۲ به عنوان مرجع احتیاطی بهره ببرید.', links:['SRC-BIS-AI-2025','SRC-IR-IC-1402'], conflicts:'شکاف رگولاتوری/منبعی صریح.', storage_target:'B27', citation:'عدم احراز سند نهایی در نوبت جستجوی ۱۴۰۵/۰۹' },
    { id:'SRC-ACADEMIC-IRAN', cat:'SC06', title:'فصلنامه پژوهش‌های پولی-بانکی و تولیدات پژوهشکده پولی و بانکی (نمایه پژوهشی)', pub_date:'ادواری', effective_date:'— (پژوهشی)', last_updated:'—', issuer:'پژوهشکده پولی و بانکی (SC05/SC06)', read_level:'catalog_reference_unread', read_detail:'نیازمند جستجو و ورود مقالات مرتبط با هر شاخه', legal_status:'EDU', jurisdiction:'ایران — دانشگاهی و پژوهشی', key_terms:['مقاله علمی','پایان‌نامه','سیاست پولی ایران','سلامت بانکی'], requirements:'غنی‌سازی مبانی تجربی اقتصاد بانکی ایران (تأثیر تورم، کنترل ترازنامه، نقدینگی و کفایت سرمایه).', links:['SRC-IR-OMO-1404-1405'], conflicts:'ندارد.', storage_target:'B31 / B14 / B03', citation:'mbri.ac.ir — نمایه جهت ورود مقالات' }
  ];

  // ۳۲ مدخل جامع ۱۵فیلدی — پوشش کامل هر ۳۱ شاخه بانکی + شاخه تخصصی طبقه‌بندی بانک‌های ایران (۱۴۰۴)
  const mk = (id, branch, domains, title, def, theory, laws, intl, methods, formulas, steps, units, errors, risks, cases, srcIds) => ({
    id, branch, domains, title,
    category: { branch_id: branch, domains, primary_domain: domains[0] },
    definition: def,
    theory,
    laws_iran: laws,
    intl_standards: intl,
    methods,
    formulas,
    steps,
    units,
    errors,
    risks,
    cases,
    sources: srcIds,
    last_reviewed: REVIEW_DATE
  });

  const ENTRIES = [
    mk('E01','B01',['D01','D02','D08'],
      'بانکداری خرد و تجاری (Retail & Commercial Banking)',
      'ارائه خدمات استانداردشده سپرده‌گذاری، پرداخت، کارت و تسهیلات کوچک به اشخاص حقیقی/خانوارها (خرد) و تأمین نیازهای عملیاتی، نقدینگی و حساب جاری اصناف و بنگاه‌های کوچک و متوسط (تجاری).',
      'صرفه‌جویی ناشی از مقیاس، قانون اعداد بزرگ در سبد اعتباری خرد، مدیریت ریسک سبدی (Portfolio-based Risk) و کاهش عدم تقارن اطلاعاتی از طریق داده‌های تراکنشی و امتیازدهی.',
      'قانون عملیات بانکی بدون ربا (۱۳۶۲) و قانون بانک مرکزی (۱۴۰۲) [جاری؛ نیازمند ورود متن کامل]. در نظام بانکی ایران ۱۴۰۴، سقف «بانک تجاری» (۵۰۰ همت / ۲۱ نوع عملیات) تحت بند (الف) ماده ۹ برنامه هفتم تفکیک شده است [گزیده جستجو]. طرح‌های داخلی بانک شهر (مثل همدلی/مروارید/کارت مرابحه) صرفاً «داخلی بانک» هستند.',
      'EU CRD IV Annex I (فعالیت‌های ۱، ۲ و ۵)، ISIC Rev.5 گروه ۶۴۱۹ و BIAN 14.0 دامنه‌های Consumer/Business Banking. هیچ‌یک در ایران الزام قانونی مستقیم ندارند.',
      'تحلیل سودآوری مشتری (CLV)، نسبت تسهیلات به سپرده (LDR)، تحلیل ریزش (Churn)، ماتریس ریسک-بازده سبدی و امتیازدهی رفتار بازپرداخت.',
      'LDR = (جمع تسهیلات ÷ جمع سپرده‌ها) × ۱۰۰\nمثال: سپرده ۱٬۲۰۰ میلیارد ریال، تسهیلات ۹۶۰ میلیارد ریال → LDR = ۸۰٪.\nCLV ساده = حاشیه سود سالانه مشتری × (۱ ÷ نرخ ریزش) − هزینه جذب مشتری.\nمثال: حاشیه ۲۰ میلیون ریال، ریزش ۲۰٪ (عمر متوسط ۵ سال)، هزینه جذب ۱۲ میلیون → CLV = ۸۸ میلیون ریال.',
      ['احراز هویت، KYC و تعیین بخش مشتری (حقیقی/تجاری/صنف).','افتتاح حساب مناسب و اتصال ابزار پرداخت (کارت، اینترنت/همراه‌بانک).','سنجش نیاز و امتیازدهی خودکار یا نیمه‌خودکار اعتباری.','عقد قرارداد (مرابحه، قرض‌الحسنه، فروش اقساطی، جعاله) و اخذ تضامین متناسب.','پایش جریان نقدی و بازپرداخت و مدیریت فعال شکایات و نگهداشت.'],
      'خط اول: شعب، بانکداری دیجیتال و بازاریابی؛ خط دوم: ریسک اعتباری خرد، تطبیق و AML؛ خط سوم: بازرسی و حسابرسی داخلی.',
      ['یکی‌گرفتن حساب تجاری با غیرتجاری و نادیده‌گرفتن پیامدهای مالیاتی/پول‌شویی.','تعمیم شرایط یک طرح منقضی داخلی بانک به کل نظام بانکی.','ارزیابی پرونده‌های پرتعداد خرد با فرایند دستی پرهزینه به‌جای مدل امتیازدهی.'],
      'ریسک تمرکز غیرمستقیم شغلی/جغرافیایی، تقلب هویتی، افزایش مطالبات غیرجاری در رکود تورمی، ریسک عدم تطابق با حمایت از مصرف‌کننده.',
      'کارت رفاهی متصل به اوراق گام بانک شهر (d_gamcard، ش ۱۷۲۵۸۲) و طرح‌های همدلی شهر/مروارید شهر ۳ (d_hamdeli, d_morv) به‌عنوان نمونه‌های واقعی داخلی در مخزن آفلاین m1.',
      ['SRC-EU-CRD6','SRC-IR-PLAN7-TAXON','SRC-SHAHR-GAM','SRC-SHAHR-DEPOSITS','SRC-IR-USURYFREE-1362']),

    mk('E02','B02',['D02','D06'],
      'بانکداری شرکتی و اختصاصی (Corporate & Private Banking)',
      'بانکداری شرکتی بر تأمین مالی، مدیریت نقدینگی، تجارت بین‌الملل و خزانه‌داری بنگاه‌های بزرگ متمرکز است؛ بانکداری اختصاصی (Private Banking) خدمات مدیریت ثروت، مشاوره سرمایه‌گذاری و اعتباردهی سفارشی به مشتریان با دارایی خالص بالا (HNW) ارائه می‌دهد.',
      'مدیریت رابطه‌محور (Relationship Banking)، قیمت‌گذاری کل‌نگر رابطه‌ای (Wallet Share)، کاهش هزینه نمایندگی با تعهدات قراردادی (Covenants) و تفکیک کامل ریسک مشاوره از فروش محصول.',
      'تابع قانون بانک مرکزی (۱۴۰۲)، آیین‌نامه‌های تسهیلات کلان، ذی‌نفع واحد و اشخاص مرتبط (متن رسمی نیازمند بارگذاری در m1) و ضوابط داخلی حدود اختیارات بانک (d_zav).',
      'EU CRD IV (فعالیت‌های ۲، ۶، ۷ تا ۱۱)، BCBS Principles on Concentration Risk و اصول Suitability در حمایت از سرمایه‌گذار (غیرالزام‌آور خودکار در ایران).',
      'تحلیل سهم کیف پول (Share of Wallet)، رتبه‌بندی داخلی (PD/LGD)، RAROC رابطه‌ای، کفایت تعهدات مالی (DSCR/ICR) و آزمون ذی‌نفع واحد.',
      'DSCR = جریان نقدی عملیاتی قابل تخصیص به بدهی (CFADS) ÷ (اصل + سود/سودآوری سررسید شده در دوره)\nمثال: CFADS = ۱۵۰ میلیارد ریال، اقساط اصل و سود = ۱۰۰ میلیارد ریال → DSCR = ۱.۵۰ (قابل قبول‌تر از ۱.۰؛ آستانه واقعی وابسته به صنعت).',
      ['شناسایی ساختار گروه شرکتی، سهامداران و مالک ذی‌نفع واقعی (UBO).','تحلیل صورت‌های مالی حسابرسی‌شده، جریان نقدی و ذی‌نفع واحد.','طراحی بسته ترکیبی (سرمایه در گردش + LC + ضمانت‌نامه + مدیریت وجوه).','تصویب در رکن اعتباری متناسب با سقف (در d_zav).','پایش دوره‌ای تعهدات مالی (Covenants) و بازنگری سالانه حد اعتباری.'],
      'خط اول: مدیر ارتباط (RM)، واحد شرکتی و خزانه‌داری فروش؛ خط دوم: ریسک اعتباری کلان، انطباق/UBO و حقوقی؛ خط سوم: حسابرسی داخلی.',
      ['غفلت از پیوند مالکیتی و مدیریتی شرکت‌های زیرمجموعه در محاسبه ذی‌نفع واحد.','تکیه صرف به ارزش وثیقه ملکی به‌جای توان جریان نقدی واقعی شرکت.'],
      'ریسک تمرکز اعتباری شدید، تعارض منافع در مشاوره ثروت، ریسک شهرت و تحریم در زنجیره مالکیتی پیچیده.',
      'بخشنامه‌های ارکان و حدود اختیارات اعتباری در سند داخلی d_zav بانک شهر (برای بانک شهر، نه الگوی ملی).',
      ['SRC-IR-PLAN7-TAXON','SRC-SHAHR-ZAV','SRC-IR-SUPERVISION-UNREAD','SRC-BCBS-BCP40']),

    mk('E03','B03',['D01','D02','D06'],
      'بانکداری اسلامی و عملیات بدون ربا (Islamic & Usury-Free Banking)',
      'نظام واسطه‌گری مالی مبتنی بر دارایی، مشارکت در سود و زیان (PLS) و مبادلات حقیقی (غیر-PLS) که دریافت و پرداخت ربا، غرر فاحش و تأمین مالی فعالیت‌های حرام را ممنوع می‌داند.',
      'مطابق IMF WP/15/120: سه رکن اصلی شامل پیوند به بخش واقعی اقتصاد، عدالت در تقسیم ریسک/بازده و ممنوعیت بهره‌برداری از پول به‌عنوان کالای مستقل. عقود مبادله‌ای (مرابحه، فروش اقساطی، اجاره به شرط تملیک، سلف، استصناع، جعاله، خرید دین) و مشارکتی (مشارکت مدنی، حقوقی، مضاربه، مزارعه، مساقات) و قرض‌الحسنه.',
      'قانون عملیات بانکی بدون ربا (۱۳۶۲) [جاری؛ متن کامل نیازمند ورود] + شورای فقهی بانک مرکزی در قانون ۱۴۰۲ [گزیده جستجو]. تذکر: نرخ‌های سود مصوب هیأت عالی و عقود مجاز فقط بر مبنای قانون ایران و مصوبات شورای فقهی تعیین می‌شود.',
      'استانداردهای شرعی/حسابداری AAOIFI، استانداردهای احتیاطی IFSB و چارچوب IIFM/IILM (مرجع علمی بین‌المللی؛ در ایران خودکار لازم‌الاجرا نیستند).',
      'بازرسی صوری‌نبودن معامله، تفکیک حسابداری عقود PLS از غیر-PLS، تطبیق زکات/مالیات و ارزیابی ریسک تجاری جابه‌جاشده (DCR) در سپرده‌های سرمایه‌گذاری.',
      'مرابحه ساده: قیمت فروش = بهای خرید نقدی × (۱ + نرخ سود × مدت به سال)\nمثال: خرید کالا به بهای ۵۰۰ میلیون ریال با نرخ ۱۸٪ سالانه و سررسید ۱ سال → قیمت فروش مرابحه = ۵۹۰ میلیون ریال (سود: ۹۰ میلیون).\nمشارکت مدنی: سهم سود بانک = سود واقعی طرح × نسبت مشارکت توافقی در سود (نه درصد ثابت تضمینی از اصل سرمایه).',
      ['احراز واقعی‌بودن کالا، پروژه یا دین موضوع عقد (پرهیز از صوری‌سازی).','انتخاب عقد شرعی منطبق با ماهیت نیاز مشتری (نه جایگزینی شکلی).','تنظیم قرارداد منطبق با نمونه مصوب شورای فقهی/بانک مرکزی و اخذ قبض/فاکتور معتبر.','ثبت حسابداری تفکیکی دارایی/سود غیرقطعی در عقود مشارکتی.','نظارت مستمر شرعی (Shariah Audit) و حسابرسی مستقل پس از پرداخت.'],
      'شورای فقهی/کمیته تطبیق شرعی، واحد حقوقی و طراحی محصول، خط اول (شعب)، خط سوم (حسابرسی داخلی و شرعی).',
      ['تعیین سود تضمینی مقطوع در عقود مشارکتی که با ذات PLS ناسازگار است.','پرداخت نقدی بدون خرید واقعی کالا یا ارائه فاکتور صوری در مرابحه و فروش اقساطی.','اعمال جریمه مرکب (سود بر سود) خلاف قواعد قانونی و فقهی.'],
      'ریسک عدم انطباق شرعی (منجر به ابطال قرارداد یا برگشت سود)، ریسک تجاری جابه‌جاشده، نبود پوشش کامل بیمه سپرده شرعی و ابزار آخرین وام‌دهنده شرعی (SLOLR — ذکرشده در IMF WP/15/120).',
      'گزارش IMF WP/15/120: مقایسه استفاده ایران از ابزار خرید دین برای سیاست پولی در مقابل چالش ذخایر/صکوک اجاره ۲۰۰ میلیون پوندی بانک انگلستان (BoE).',
      ['SRC-IMF-WP15120','SRC-AAOIFI-IFSB','SRC-IR-USURYFREE-1362','SRC-IR-CBI-ACT1402']),

    mk('E04','B04',['D01'],
      'سپرده‌ها و تجهیز منابع (Deposits & Funding)',
      'فرایند جذب منابع مالی ارزان‌قیمت و پایدار از خانوارها، بنگاه‌ها و نهادها از طریق حساب‌های قرض‌الحسنه جاری/پس‌انداز، سپرده‌های سرمایه‌گذاری کوتاه/بلندمدت و گواهی سپرده عام/خاص.',
      'تبدیل سررسید و نقدینگی توسط بانک؛ ترکیب منابع (Funding Mix) تعیین‌کننده هزینه تمام‌شده پول (COF)، ریسک برداشت آنی و پایداری ترازنامه (NSFR) است.',
      'قانون عملیات بانکی بدون ربا (۱۳۶۲)، ضوابط بانک مرکزی درباره سپرده قانونی، سقف نرخ سود سپرده‌ها و تفکیک حساب تجاری/غیرتجاری. طرح‌های سپرده‌ای داخل m1 (همدلی، مروارید) صرفاً داخلی بانک شهر هستند.',
      'طبقه‌بندی پایداری سپرده‌ها در بازل ۳ (خرد پایدار vs کمتر پایدار vs عمده‌فروشی) و BIAN 14.0 دامنه‌های Current Account / Term Deposit. غیرالزام‌آور مستقیم در ایران.',
      'تحلیل ترکیب منابع (CASA Ratio)، محاسبه هزینه مؤثر سپرده پس از کسر ذخیره قانونی، تمرکز سپرده‌گذاران بزرگ (Top 20 Depositors) و تحلیل معدل‌گیری.',
      'نرخ تمام‌شده مؤثر سپرده = نرخ سود اسمی ÷ (۱ − نسبت سپرده قانونی)\nمثال: سپرده با سود ۲۰٪ و ذخیره قانونی ۱۲٪ → نرخ مؤثر منبع = ۰.۲۰ ÷ ۰.۸۸ = ۲۲.۷۳٪.\nCASA Ratio = (سپرده‌های جاری + پس‌انداز قرض‌الحسنه) ÷ کل سپرده‌ها × ۱۰۰.',
      ['احراز هویت، استعلام کد ملی/شناسه ملی و تعیین تجاری یا غیرتجاری بودن حساب.','اخذ امضای قرارداد سپرده مطابق فرم مصوب و صدور شناسه شبا (IBAN).','کسر و تودیع ذخیره قانونی لدى بانک مرکزی و ثبت نرخ/سررسید در سامانه متمرکز.','پایش رفتار ماندگاری، تمرکز سپرده‌ها و تراکنش‌های غیرمتعارف.','تسویه سود، رعایت قوانین مالیات سود (در صورت شمول) و مدیریت بستن/راکدشدن حساب.'],
      'خط اول: شعب، دیجیتال و خزانه‌داری؛ خط دوم: ALM/نقدینگی و AML؛ خط سوم: حسابرسی داخلی.',
      ['محاسبه سودآوری طرح منابعی بدون کسر اثر سپرده قانونی و هزینه عملیاتی/کارمزد شبکه.','اعطای امتیاز غیرشفاف یا خارج از سقف مصوب برای جذب سپرده کوتاه‌مدت ناپایدار.'],
      'ریسک نقدینگی (فرار سپرده)، ریسک نرخ سود دفتر بانکی (تجدید قیمت‌گذاری سریع)، ریسک تمرکز چند سپرده‌گذار بزرگ و پول‌شویی از طریق حساب‌های اجاره‌ای.',
      'طرح‌های سپرده‌ای و معدل‌گیری بانک شهر (d_hamdeli, d_morv, d_avgtab) — برای مثال داخلی، همراه با کنترل تاریخ اعتبار.',
      ['SRC-SHAHR-DEPOSITS','SRC-IR-USURYFREE-1362','SRC-BIS-QIS-2026','SRC-TEXTBOOK-SAUNDERS']),

    mk('E05','B05',['D02'],
      'تسهیلات و تخصیص منابع (Lending & Fund Allocation)',
      'تبدیل منابع جذب‌شده به دارایی‌های درآمدزا در قالب عقود بانکی (خرد، مسکن، سرمایه در گردش، سرمایه ثابت، پروژه و تکلیفی) با کنترل ریسک اعتباری، تمرکز و سقف‌های نظارتی.',
      'تخصیص بهینه سرمایه اقتصادی بین بخش‌های مختلف با حداکثرسازی بازده تعدیل‌شده بر ریسک (RAROC) و کنترل رشد ترازنامه در چارچوب سیاست پولی.',
      'قانون عملیات بانکی بدون ربا، ضوابط بانک مرکزی در مورد تسهیلات تکلیفی/کلان/ذی‌نفع واحد (متن رسمی نیازمند ورود) و ضوابط داخلی بانک شهر (d_zav — صرفاً داخلی).',
      'BCBS Credit Risk Principles و BCP17–18 (ارزیابی اعتبار و مطالبات مسئله‌دار) — غیرالزام‌آور مستقیم در ایران.',
      'ارزیابی ظرفیت بازپرداخت، بررسی سقف ذی‌نفع واحد و اشخاص مرتبط، نسبت تسهیلات به وثیقه (LTV)، طبقه‌بندی دارایی (جاری/سررسیدگذشته/معوق/مشکوک‌الوصول) و محاسبه سود مؤثر.',
      'LTV = مبلغ تسهیلات ÷ ارزش کارشناسی وثیقه قابل اتکا × ۱۰۰\nمثال: تسهیلات ۶ میلیارد ریال، ارزش کارشناسی ملک ۱۰ میلیارد ریال → LTV = ۶۰٪.\nقسط ماهانه یکنواخت (Annuitized): PMT = P × [r(1+r)^n] ÷ [(1+r)^n − 1].\nمثال: P=۱٬۰۰۰ میلیون، نرخ سالانه ۲۳٪ (r≈۰.۰۱۹۱۶۷)، n=۳۶ → قسط ≈ ۳۸.۷۱ میلیون ریال.',
      ['دریافت درخواست، استعلام سمات، چک برگشتی، مالیات (ماده ۱۸۶ در صورت شمول) و احراز هویت.','تطبیق با سقف‌ها، ارکان اعتباری و بخشنامه‌های جاری بانک مرکزی و داخلی.','ارزیابی مالی/اهلیت، انتخاب عقد شرعی صحیح و ارزش‌گذاری وثیقه.','تصویب در رکن مجاز، ثبت قرارداد رسمی/تضامین، ترهین و نظارت بر مصرف تسهیلات.','پایش اقساط، هشدار زودهنگام، استمهال قانونی یا انتقال به واحد وصول مطالبات.'],
      'خط اول: کارشناسان اعتبارات شعب/ستاد؛ خط دوم: ریسک اعتباری، حقوقی و تطبیق؛ ارکان اعتباری/هیأت‌مدیره؛ خط سوم: حسابرسی داخلی.',
      ['نادیده‌گرفتن هم‌زمان تعهدات خارج از ترازنامه (ضمانت‌نامه/LC) در محاسبه حد اعتباری.','عدم بررسی ابطال/اصلاح بخشنامه‌های قدیمی در ضوابط داخلی.'],
      'نکول اعتباری، انحراف مصرف تسهیلات، تورم وثیقه (عدم کفایت در رکود) و عدم تطابق با سقف‌های رشد ترازنامه.',
      'سند d_zav بانک شهر (۶۳ ارجاع متقابل داخلی؛ نکته حسابرسی: حدود ۰.۴۵ امتیاز در اپ قدیمی ۱۲ موضوع واقعی آن را حذف می‌کرد که در v2 اصلاح شد).',
      ['SRC-SHAHR-ZAV','SRC-IR-CRISK-1404','SRC-IR-SUPERVISION-UNREAD','SRC-BCBS-BCP40']),

    mk('E06','B06',['D02'],
      'اعتبارسنجی اشخاص حقیقی و حقوقی (Credit Scoring & Internal Rating)',
      'سنجش کمی و کیفی احتمال نکول (PD)، زیان در صورت نکول (LGD) و مانده در معرض نکول (EAD) برای تصمیم‌گیری نظام‌مند اعتباری، تعیین سقف و قیمت‌گذاری متناسب با ریسک.',
      'مدل‌های آماری (رگرسیون لجستیک، Scorecard)، مدل‌های ساختاری (Merton) و رتبه‌بندی داخلی (IRB) با تفکیک داده پیشینی (Application) و رفتاری (Behavioral).',
      'سامانه سمات، چک صیادی و شرکت‌های اعتبارسنجی مجاز تحت نظارت بانک مرکزی؛ بخشنامه ریسک اعتباری ۱۴۰۴/۰۹/۲۵ (فهرست‌شده در نمایه ثانویه؛ متن اصلی مطالعه نشده).',
      'BCBS Basel Framework CRE (IRB/Standardised) و IFRS 9 ECL — در ایران صرفاً چارچوب مرجع علمی/فنی هستند تا زمانی که بانک مرکزی تصویب کند.',
      'تحلیل ۵C (شخصیت، ظرفیت، سرمایه، وثیقه، شرایط)، امتیازدهی رفتاری، محاسبه شاخص تمایز (Gini/AUC/KS) و پایش رانش جمعیت (PSI).',
      'EL = PD × LGD × EAD\nمثال: EAD = ۱۰ میلیارد ریال، PD = ۳٪، LGD = ۴۰٪ → EL = ۰.۰۳ × ۰.۴۰ × ۱۰ = ۰.۱۲ میلیارد ریال (۱۲۰ میلیون ریال).\nPSI = Σ [(Actual% − Expected%) × ln(Actual% / Expected%)] (اگر PSI > ۰.۲۵ معمولاً مدل نیازمند بازنگری است).',
      ['تجمع داده معتبر (سمات، چک، مالیات، تراکنش حساب، صورت‌های مالی).','پاک‌سازی داده و کنترل سوگیری (Bias) و داده‌های پرت.','محاسبه امتیاز/رتبه و تعیین تصمیم (قبول/بررسی انسانی/رد) به همراه حد اعتباری.','مستندسازی دلایل رد برای پاسخ‌گویی به مشتری و ناظر.','اعتبارسنجی مستقل سالانه (Backtesting) و کالیبراسیون مجدد مدل.'],
      'خط اول: اعتبارات و تیم علم داده؛ خط دوم: واحد مستقل اعتبارسنجی مدل و مدیریت ریسک؛ خط سوم: حسابرسی داخلی.',
      ['استفاده از مدل‌های قدیمی بدون آزمون رانش داده (PSI) پس از شوک تورمی.','اتکای کور به یک امتیاز کل بدون لحاظ ریسک گروه ذی‌نفع واحد یا چک‌های برگشتی اخیر.'],
      'ریسک مدل، سوگیری الگوریتمی، کیفیت ناقص داده (خطای ورود یا اقتصاد غیررسمی) و بیش‌برازش (Overfitting).',
      'استفاده از شاخص‌های رفتاری کارت/حساب در کنار استعلام سمات و صیاد برای اعتبارسنجی سریع خرد.',
      ['SRC-IR-CRISK-1404','SRC-TEXTBOOK-HULL','SRC-IFRS9','SRC-BIS-AI-2025']),

    mk('E07','B07',['D11','D02'],
      'تحلیل صورت‌های مالی شرکت‌ها (Corporate Financial Statement Analysis)',
      'بررسی ساختاریافته ترازنامه، صورت سود و زیان، جریان نقدی و یادداشت‌های توضیحی به همراه گزارش حسابرس مستقل برای سنجش نقدینگی، اهرم، کارایی، سودآوری و توان واقعی بازپرداخت بدهی.',
      'کیفیت سود (Accrual vs Cash)، تحلیل دوپونت، چرخه تبدیل نقدینگی (CCC) و تطبیق صورت‌های مالی تاریخی با اثر تورم و فروش‌های وابسته/اشخاص مرتبط.',
      'استانداردهای حسابداری ایران، قانون تجارت و فهرست صاحبان مشاغل/گروه‌های مالیاتی (مرتبط با مستندسازی مالیاتی؛ d_mashaghel).',
      'IFRS/IAS و استانداردهای حسابرسی بین‌المللی (ISA) — در ایران استانداردهای حسابداری ملی مرجع قانونی هستند.',
      'تحلیل افقی/عمودی، نسبت‌های کلیدی، بازسازی جریان نقدی آزاد، کنترل بندهای شرط حسابرس و بررسی معاملات اشخاص مرتبط.',
      'نسبت جاری = دارایی جاری ÷ بدهی جاری\nآنی (Quick) = (دارایی جاری − موجودی کالا) ÷ بدهی جاری\nCCC = DIO + DSO − DPO\nمثال: موجودی ۶۰ روز، وصول مطالبات ۴۵ روز، پرداخت به تأمین‌کننده ۳۰ روز → CCC = ۷۵ روز (نیاز سرمایه در گردش).\nAltman Z\'-score (شرکت‌های خصوصی/غیربورسی): 0.717X₁ + 0.847X₂ + 3.107X₃ + 0.420X₄ + 0.998X₅.',
      ['دریافت صورت‌های مالی ۳ سال اخیر همراه با گزارش حسابرس مستقل و اظهارنامه مالیاتی.','بررسی بندهای محدودیت/عدم اظهارنظر حسابرس و تطبیق با صورت‌حساب بانکی واقعی.','تعدیل اقلام یک‌باره، مطالبات راکد مشکوک‌الوصول و معاملات با اشخاص مرتبط.','محاسبه نسبت‌ها، سرمایه در گردش مورد نیاز و جریان نقدی آتی تحت سناریوی بدبینانه.','نتیجه‌گیری اعتباری و درج تعهدات مالی (Covenants) در مصوبه.'],
      'خط اول: تحلیلگران اعتبارات شرکتی؛ خط دوم: بازبینی مستقل ریسک اعتباری؛ کنترل مالیاتی و حقوقی.',
      ['پذیرش سود حسابداری بالا با جریان نقدی عملیاتی منفی (ریسک مطالبات موهوم).','نادیده‌گرفتن تورم در مقایسه نسبت‌های مالی ۳ ساله یا ارزش دفتری دارایی ثابت.'],
      'آرایش صورت‌های مالی (Window Dressing)، عدم انطباق با گزارش مالیاتی/سامانه مؤدیان و پنهان‌کاری تعهدات خارج از ترازنامه.',
      'تطبیق گردش مالی اظهارشده با اسناد سامانه مؤدیان (الزامی‌شده در SCF طبق بخشنامه ۰۵/۱۸۴۴۶۲ مورخ ۱۴۰۵/۰۷/۲۱).',
      ['SRC-IR-SCF-1404-1405','SRC-IR-TAX-MASHAGHEL','SRC-IFRS9','SRC-IR-TAX-ACT']),

    mk('E08','B08',['D03'],
      'ضمانت‌نامه‌های بانکی (Bank Guarantees)',
      'تعهد کتبی، مستقل و غیرقابل برگشت بانک (ضامن) برای پرداخت مبلغ معینی به ذی‌نفع در صورت ارائه مطالبه مطابق با شرایط متن ضمانت‌نامه، مستقل از اختلافات قرارداد پایه بین ضمانت‌خواه و ذی‌نفع.',
      'اصل استقلال (Independence Principle) و اصل انطباق ظاهری اسناد (Strict Compliance)؛ در بانکداری بدون ربا معمولاً تحت چارچوب ضمانت/کفالت و تعهدات خارج از ترازنامه (CCF در کفایت سرمایه).',
      'بخشنامه‌های بانک مرکزی درباره انواع ضمانت‌نامه ریالی (مناقصه، حسن انجام کار، پیش‌پرداخت، تعهد پرداخت، گمرکی و...) و سپرده نقدی/کارمزد + ضوابط داخلی بانک شهر (d_zav و جزوه آموزشی d_zcourse — داخلی/آموزشی).',
      'ICC URDG 758 (۳۵ ماده، لازم‌الاجرا از ۲۰۱۰/۰۷/۰۱؛ بررسی مطالبه ظرف ۵ روز کاری؛ مهلت تمدید یا پرداخت ۳۰ روزه) و ISDGP 814E — صرفاً با درج صریح در متن ضمانت‌نامه حاکم می‌شوند و در ضمانت‌نامه‌های داخلی ریالی خودکار حاکم نیستند.',
      'وزن‌دهی اعتباری خارج از ترازنامه (CCF × مبلغ ضمانت‌نامه)، کنترل سپرده نقدی/وثیقه و پایش سررسید و ابطال رسمی.',
      'معادل ترازنامه‌ای تعهد (EAD_Guar) = مبلغ ضمانت‌نامه × ضریب تبدیل اعتباری (CCF)\nمثال: ضمانت‌نامه حسن انجام کار به مبلغ ۱۰۰ میلیارد ریال با CCF فرضی ۵۰٪ (بسته به مقررات جاری) → بار تعهدی معادل ۵۰ میلیارد ریال.\nکارمزد = مبلغ × نرخ کارمزد مصوب × (روز ÷ ۳۶۵).',
      ['بررسی موضوع، قرارداد پایه (برای اهلیت/ممنوعیت قانونی) و اعتبارسنجی ضمانت‌خواه.','تنظیم متن دقیق منطبق با فرم مصوب (و کنترل ریسک «اولین مطالبه بدون قیدوشرط» یا شروط غیرمعمول).','اخذ سپرده نقدی، وثیقه معتبر و صدور در سامانه رسمی (مثلاً سامانه سپام در شبکه بانکی).','مدیریت اصلاحیه، تمدید یا تقاضای «تمدید یا پرداخت».','پرداخت قانونی در صورت مطالبه منطبق، یا ابطال رسمی پس از استرداد اصل و رفع تعهد ذی‌نفع.'],
      'خط اول: واحد تعهدات/ضمانت‌نامه و شعب؛ خط دوم: ریسک اعتباری، حقوقی و تحریم/AML؛ خط سوم: حسابرسی داخلی.',
      ['نگه‌داری اشتباه پرونده‌های سررسیدگذشته بدون استعلام ابطال یا ضبط.','خلط قواعد URDG 758 بین‌المللی با متن ضمانت‌نامه‌های ریالی دولتی ایران.','تمدید یا پرداخت بدون بررسی صلاحیت امضاکننده نامه ذی‌نفع.'],
      'پرداخت نقدی ناگهانی (ریسک نقدینگی)، جعل مطالبه، دعاوی قضایی روی دستور موقت/عدم پرداخت، ریسک تحریم در ضمانت‌نامه‌های متقابل ارزی.',
      'جزوه آموزشی ضمانت‌نامه بانکی d_zcourse و فصل‌های ضمانت‌نامه در d_zav بانک شهر (نمونه داخلی/آموزشی؛ نیازمند مقایسه با بخشنامه‌های جاری بانک مرکزی و سامانه سپام).',
      ['SRC-ICC-URDG758','SRC-SHAHR-GUAR-COURSE','SRC-SHAHR-ZAV']),

    mk('E09','B09',['D03'],
      'اعتبارات اسنادی داخلی و بین‌المللی (Domestic & International LCs)',
      'تعهد مشروط و مستقل بانک گشاینده به پرداخت وجه به ذی‌نفع (فروشنده) یا قبول/معامله بروات، در برابر ارائه اسناد منطبق با شرایط اعتبار در مهلت مقرر — هم در تجارت ریالی داخلی و هم در تجارت بین‌الملل.',
      'کاهش هم‌زمان ریسک عدم پرداخت فروشنده و ریسک عدم ارسال کالای خریدار؛ بانک‌ها با «اسناد» سروکار دارند نه خود «کالا، خدمت یا اجرا» (ماده ۵ UCP 600).',
      'ضوابط اعتبار اسنادی داخلی ریالی (مصوبات بانک مرکزی) و مقررات ارزی/ثبت سفارش/بازگشت ارز برای LC خارجی + ضوابط داخلی بانک شهر (d_zav — داخلی).',
      'ICC UCP 600 (۳۹ ماده، ۲۰۰۷/۰۷/۰۱؛ ۵ روز بانکی بررسی اسناد؛ ۲۱ روز مهلت ارائه سند حمل)، eUCP، و ISP98 (ICC 590 — اعتبارات اسنادی تضمینی) و URC 522 (وصولی اسنادی). صرفاً قراردادی.',
      'بررسی مطابقت ظاهری اسناد (Document Checking)، کنترل تحریم و کالاهای دوکاربردی (TBML)، ریسک بانک کارگزار/تأییدکننده و انطباق سررسید پرداخت (دیداری/مدت‌دار/یوزانس).',
      'مجموع کارمزد و پوشش گشایش (ساده): پیش‌پرداخت نقدی = مبلغ LC × درصد پیش‌پرداخت مصوب.\nمثال: LC داخلی ۵۰ میلیارد ریال با پیش‌پرداخت ۱۰٪ → ۵ میلیارد ریال مسدودی نقدی + وثیقه باقیمانده (یا پوشش ۱۰۰٪). ریسک باقی‌مانده بانکی = مبلغ LC − سپرده نقدی مسدودشده.',
      ['دریافت پروفرما/فاکتور، ثبت سفارش (در تجارت خارجی) و بررسی تحریم/کالای دوکاربردی.','اعتبارسنجی متقاضی، تعیین حد اعتباری و اخذ پیش‌پرداخت/وثیقه.','گشایش اعتبار (پیام استاندارد بین‌المللی یا سامانه سپام داخلی) و ابلاغ/تأیید.','بررسی دقیق اسناد حمل/تحویل ظرف ۵ روز بانکی و اعلام مغایرت‌های مشخص (در صورت وجود).','ظهرنویسی اسناد، پرداخت در سررسید (دیداری/مدت‌دار) و پیگیری رفع تعهد ارزی/ترخیص.'],
      'خط اول: شعب ارزی/ریالی و اداره بین‌الملل؛ خط دوم: ریسک اعتباری، انطباق تحریم و TBML، حقوقی؛ خط سوم: حسابرسی داخلی.',
      ['ورود به اختلافات کیفی کالا به‌جای رسیدگی به انطباق ظاهری اسناد.','پذیرش اسناد دارای مغایرت بدون اخذ پذیرش کتبی از متقاضی (Waiver) یا پرداخت پس از مهلت ۲۱ روزه/انقضا.'],
      'پول‌شویی مبتنی بر تجارت (TBML: بیش‌اظهاری/کم‌اظهاری قیمت)، کلاهبرداری بارنامه جعلی، ریسک تحریم/مسدودی کارگزار و جهش نرخ ارز در LC مدت‌دار.',
      'فصل اعتبارات اسنادی در سند داخلی d_zav بانک شهر در مقایسه با متن استاندارد UCP 600 (الزامی‌بودن ارجاع صریح در متن LC بین‌المللی).',
      ['SRC-ICC-UCP600','SRC-ICC-ISP98','SRC-SHAHR-ZAV','SRC-FATF-40']),

    mk('E10','B10',['D05','D03'],
      'حواله‌ها و عملیات ارزی (Remittances & FX Operations)',
      'خرید و فروش نقدی/مدت‌دار ارز، نگهداری حساب‌های نوسترو/وسترو، مدیریت وضعیت باز ارزی (Net Open Position)، حواله‌های ارزی برون‌مرزی و کارگزاری و رفع تعهد ارزی صادرات/واردات.',
      'تعادل نرخ بهره بدون پوشش (UIP)، ریسک تسویه Herstatt (PvP)، ریسک کارگزاری و هم‌ترازی دارایی‌ها و بدهی‌های ارزی بر اساس تک‌ارز و کل.',
      'دستورالعمل‌های ارزی بانک مرکزی و مرکز مبادله ارز و طلا. **هشدار جدی:** سند وضعیت باز ارزی بهمن ۱۴۰۴ (۹ ماده/۳ تبصره: تک‌ارز ۱۵٪، طلا ۵٪، جمع ۳۵٪ سرمایه نظارتی + ۵٪ مشروط) فعلاً **پیش‌نویس** است و نباید به‌عنوان قانون نهایی ابلاغ‌شده نقل شود.',
      'FX Global Code، استاندارد پیام‌رسانی ISO 20022 (fxtr/pacs)، پرسشنامه کارگزاری CBDDQ و FATF R.13/R.16 (Travel Rule ≥ ۱٬۰۰۰ دلار/یورو) — غیرالزام‌آور خودکار در ایران.',
      'محاسبه وضعیت باز هر ارز (Δ دارایی − Δ بدهی ± تعهدات مشتقه)، روش Shorthand بازل، آزمون استرس نرخ ارز و پایش کارگزاران.',
      'NOP_i = (دارایی‌های ارزی_i − بدهی‌های ارزی_i) + (مشتقات خرید_i − مشتقات فروش_i)\nروش Shorthand کل = max(Σ NOP مثبت ، |Σ NOP منفی|) + |NOP طلا|\nمثال (بر اساس پیش‌نویس بهمن ۱۴۰۴ — صرفاً جهت آموزش): اگر سرمایه نظارتی = ۱۰۰ همت، سقف فرضی تک‌ارز ۱۵٪ = ۱۵ همت، طلا ۵٪ = ۵ همت، جمع ۳۵٪ = ۳۵ همت.',
      ['احراز مجوز قانونی معامله/حواله و منبع/مصرف ارز (ضوابط بانک مرکزی).','غربالگری دقیق تحریم، ذی‌نفع و کارگزار (CDD/CBDDQ).','نرخ‌گذاری و تطبیق با سقف وضعیت باز ارزی در میز خزانه‌داری.','ارسال پیام استاندارد و تسویه از طریق حساب‌های نوسترو/وسترو یا کانال مجاز.','ثبت حسابداری تسعیر، محاسبه روزانه وضعیت باز و گزارش ماهانه.'],
      'خط اول: میز ارز/خزانه‌داری و بین‌الملل؛ خط دوم: ریسک بازار، تطبیق تحریم و AML؛ خط سوم: حسابرسی داخلی.',
      ['استناد اشتباه به پیش‌نویس بهمن ۱۴۰۴ به‌عنوان بخشنامه نهایی جاری.','عدم تطبیق موجودی واقعی نوسترو و مغایرت‌گیری روزانه (Reconciliation).'],
      'ریسک نرخ ارز، مسدودی دارایی‌های کارگزاری، تحریم ثانویه، ریسک تسویه (Settlement Risk) و تقلب در دستور پرداخت.',
      'مقایسه حدود پیش‌نویس بهمن ۱۴۰۴ ایران با محدودیت‌های مدیریت ریسک بازار تحت بازل.',
      ['SRC-IR-FX-DRAFT1404','SRC-ISO-20022','SRC-FATF-40','SRC-IR-CBI-ACT1402']),

    mk('E11','B11',['D05','D06'],
      'بازار پول و سرمایه (Money & Capital Markets)',
      'بازار پول محل تأمین مالی کوتاه‌مدت (سررسید زیر ۱ سال: بازار بین‌بانکی، ریپو، اوراق خزانه کوتاه‌مدت، گواهی سپرده) و بازار سرمایه بستر ابزارهای بلندمدت و مالکیتی (سهام، اوراق بدهی، صکوک، صندوق‌ها و پذیره‌نویسی).',
      'منحنی بازده (Yield Curve)، انتقال سیاست پولی از بازار بین‌بانکی به نرخ‌های تسهیلات/سپرده و قیمت‌گذاری بر اساس جریان نقدی تنزیل‌شده و ریسک اعتباری ناشر (Spread).',
      'قانون بانک مرکزی (۱۴۰۲) برای بازار پول/بین‌بانکی و قانون بازار اوراق بهادار (۱۳۸۴) تحت نظارت سازمان بورس و اوراق بهادار برای بازار سرمایه. گزارش‌های رسانه‌ای دالان نرخ سود ۱۴۰۴–۱۴۰۵ (کف ۱۷→۲۶٪، ریپو ۲۳→۳۲٪، سقف ۲۴→۳۴٪) **نیازمند تأیید رسمی بولتن بانک مرکزی** هستند.',
      'استانداردهای IOSCO، ISO 20022 (semt) و طبقه‌بندی IFRS 9 برای پرتفوی بدهی/سهام — غیرالزام‌آور مستقیم در ایران.',
      'محاسبه بازده تا سررسید (YTM)، دیرش مکالی و تعدیل‌شده (Duration)، ارزش‌گذاری صکوک و آزمون ارزش در معرض ریسک (VaR).',
      'نرخ بازده ساده اوراق تنزیلی (مانند اخزا): r_simple = [(ارزش اسمی − قیمت خرید) ÷ قیمت خرید] × (۳۶۵ ÷ روز تا سررسید)\nمثال: ارزش اسمی ۱٬۰۰۰٬۰۰۰ ریال، خرید ۸۵۰٬۰۰۰ ریال، ۱۸۲ روز → r = (۱۵۰٬۰۰۰ ÷ ۸۵۰٬۰۰۰) × (۳۶۵ ÷ ۱۸۲) ≈ ۳۵.۴٪ ساده.',
      ['تفکیک سبد معاملاتی (Trading) از بانکی (Banking Book) و تعیین سقف مجاز.','ارزیابی اعتباری ناشر/ضامن اوراق، نقدشوندگی بازار ثانویه و تطبیق شرعی (صکوک).','اجرای سفارش در بازار بین‌بانکی/تابا یا بورس/فرابورس از طریق کارگزار مجاز.','قیمت‌گذاری روزانه/دوره‌ای (Mark-to-Market) و ثبت وثیقه‌گذاری ریپو.','کنترل سررسید، کوپن و نسبت‌های ریسک/سرمایه.'],
      'خط اول: خزانه‌داری و بانکداری سرمایه‌گذاری؛ خط دوم: ریسک بازار و تطبیق؛ خط سوم: حسابرسی داخلی.',
      ['خلط آمار رسانه‌ای نرخ بین‌بانکی یا دالان سود با بخشنامه قطعی بدون بررسی سایت cbi.ir.','ثبت اوراق بلندمدت با نقدشوندگی پایین به‌عنوان دارایی نقد در کفایت نقدینگی.'],
      'ریسک نرخ سود (کاهش قیمت اوراق با افزایش نرخ)، ریسک اعتباری ناشر، ریسک نقدشوندگی بازار و ریسک تداخل نظارتی بانک مرکزی/بورس.',
      'حراج هفتگی ریپو در بازار باز (تابا) ایران ۱۴۰۴–۱۴۰۵ و آمار ۱۹ آذر ۱۴۰۵ (۳۳.۹۱٪ گزارش‌شده در منابع خبری — برچسب نیاز به راستی‌آزمایی رسمی).',
      ['SRC-IR-OMO-1404-1405','SRC-IFRS9','SRC-IMF-WP15120','SRC-TEXTBOOK-MISHKIN']),

    mk('E12','B12',['D05'],
      'خزانه‌داری و مدیریت نقدینگی (Treasury & Liquidity Management)',
      'تأمین به‌موقع تعهدات نقدی بانک در تمام ارزها و سررسیدها (روزانه، هفتگی و ساختاری) در حداقل هزینه ممکن، شامل مدیریت حساب جاری نزد بانک مرکزی، ذخیره قانونی، ریپو، صندوق شعب و بافر دارایی‌های با کیفیت بالا (HQLA).',
      'پارادوکس نقدینگی-سودآوری: نگه‌داشت نقد زیاد هزینه فرصت دارد و کمبود آن خطر ورشکستگی آنی/هجوم بانکی می‌آفریند. دو معیار مدرن: LCR (تاب‌آوری ۳۰ روزه) و NSFR (ثبات تأمین مالی ۱ ساله).',
      'دستورالعمل‌های سپرده قانونی، عملیات بازار باز (تابا)، اعتبارگیری قاعده‌مند و مدیریت نقدینگی بانک مرکزی ایران. نرخ‌های دالان گزارش‌شده آبان ۱۴۰۵ نیازمند راستی‌آزمایی رسمی‌اند.',
      'BCBS Basel III LCR/NSFR (حداقل ۱۰۰٪؛ گزارش QIS 2026: میانگین LCR گروه ۱ = ۱۳۶.۶٪ و NSFR = ۱۲۳.۳٪ از گزیده جستجو)، BCP24 و Intraday Liquidity Tools — در ایران غیرالزام‌آور مستقیم مگر بومی‌سازی شوند.',
      'جدول شکاف جریان نقدی (Cash Flow Ladder)، پیش‌بینی نقدینگی روزانه، شمارش HQLA (سطح ۱/۲A/۲B) و سناریوهای خروج وجوه.',
      'LCR = HQLA ÷ خالص خروجی نقدی ۳۰ روز آینده در شرایط استرس × ۱۰۰ (آستانه بازل ≥ ۱۰۰٪)\nمثال: HQLA = ۱۲۰ همت، خروجی استرس ۱۰۰ همت − ورودی (حداکثر ۷۵٪) = خالص ۱۰۰ → LCR = ۱۲۰٪.\nNSFR = تأمین مالی پایدار موجود (ASF) ÷ تأمین مالی پایدار مورد نیاز (RSF) × ۱۰۰ (آستانه بازل ≥ ۱۰۰٪).',
      ['تجمیع جریان‌های نقدی ورودی و خروجی صبحگاهی شعب، پایا، ساتنا و شتاب.','مدیریت سپرده قانونی و بافر نزد بانک مرکزی و تأمین نقدینگی از ریپو/بین‌بانکی.','اجرای روزانه و ماهانه شاخص‌های شکاف نقدینگی و LCR/NSFR داخلی.','تهیه طرح تأمین مالی اضطراری (CFP) با منابع وثیقه قابل نقدشدن.','برگزاری تست دوره‌ای توان جذب نقدینگی از بازار (Market Access Testing).'],
      'خط اول: میز نقدینگی و خزانه اسکناس؛ خط دوم: ریسک نقدینگی (مجزا از خزانه‌داری)؛ کمیته ALCO؛ خط سوم: حسابرسی داخلی.',
      ['محاسبه HQLA بدون اعمال تنزیل (Haircut) یا با احتساب وثایق قبلاً ترهین‌شده در ریپو.','اتکا به بازار بین‌بانکی به‌عنوان تنها منبع نقدینگی بدون وثیقه آزاد.'],
      'ریسک نقدینگی بازار و تأمین مالی، هجوم بانکی ناشی از شایعه (حتی با رسانه‌های اجتماعی/AI)، هزینه بالای اضافه‌برداشت از بانک مرکزی.',
      'داده‌های QIS سپتامبر ۲۰۲۶ BIS (LCR/NSFR بانک‌های بین‌المللی) و مقایسه آن با سازوکار ریپو/اعتبارگیری قاعده‌مند در ایران.',
      ['SRC-BIS-QIS-2026','SRC-IR-OMO-1404-1405','SRC-BCBS-BCP40','SRC-TEXTBOOK-SAUNDERS']),

    mk('E13','B13',['D05','D09'],
      'مدیریت دارایی و بدهی (ALM) و ریسک نرخ سود دفتر بانکی (IRRBB)',
      'هماهنگ‌سازی ساختار سررسید، نرخ سود/بازده، ارز و نقدینگی دارایی‌ها و بدهی‌های ترازنامه‌ای و خارج از ترازنامه در راستای حداکثرسازی پایدار حاشیه سود خالص (NII) و ارزش اقتصادی حقوق صاحبان سهام (EVE).',
      'تحلیل شکاف تجدید قیمت‌گذاری (Repricing Gap) برای افق کوتاه‌مدت سود و تحلیل شکاف دیرش (Duration Gap) برای حساسیت ارزش اقتصادی سرمایه در برابر شوک‌های موازی و غیرموازی منحنی بازده.',
      'دستورالعمل‌های نرخ سود مصوب، نسبت‌های ترازنامه‌ای و کنترل‌های داخلی بانک مرکزی ایران (در ایران ریسک سقف نرخ اداری/دستوری بر ساختار ترازنامه اثر خاص دارد).',
      'BCBS BCP23 (IRRBB) و استاندارد SRP31 (شوک‌های ±۲۰۰ واحد پایه و ۶ سناریوی نرخ بهره؛ سقف هشدار ΔEVE ≥ ۱۵٪ از Tier 1). در ایران غیرالزام‌آور مستقیم.',
      'Repricing Gap، Duration Gap، شبیه‌سازی ΔNII و ΔEVE، مدل‌سازی سپرده‌های بدون سررسید قراردادی (NMD) و ریسک پیش‌پرداخت تسهیلات.',
      'ΔNII ≈ Repricing Gap × Δr\nمثال: دارایی حساس به نرخ ۲٬۰۰۰ همت − بدهی حساس ۲٬۶۰۰ همت = شکاف −۶۰۰ همت. اگر نرخ ۲٪ بالا برود → ΔNII ≈ −۱۲ همت (زیان).\nDuration Gap: DG = D_A − (L/A)·D_L؛ تغییر ارزش حقوق صاحبان سهام: ΔE ≈ −DG × A × Δr/(1+r).',
      ['جمع‌آوری داده‌های جزئیات سررسید، تاریخ تجدید قیمت و ارز تمام اقلام بانکی.','مفروض‌سازی علمی برای سپرده‌های بدون سررسید (بخش هسته‌ای/ناپایدار).','اجرای گزارش‌های شکاف و ۶ سناریوی شوک نرخ/بازده و محاسبه ΔNII و ΔEVE.','ارائه پیشنهاد تغییر ترکیب سپرده/تسهیلات یا پوشش ریسک به کمیته ALCO.','پایش مستمر انطباق تصمیمات بازاریابی و نرخ‌گذاری FTP با حدود ریسک.'],
      'کمیته ALCO (ارشد)، واحد ALM/خزانه‌داری، خط دوم ریسک بازار/ترازنامه، واحد مالی/FTP و حسابرسی داخلی.',
      ['فرض سررسید صفر برای کل سپرده‌های قرض‌الحسنه/جاری بدون مدل‌سازی هسته پایدار.','تفکیک‌نکردن اثر نرخ‌های اداری و ریسک تجدید قیمت‌گذاری واقعی در ایران.'],
      'فشرده‌شدن شدید NIM در دوره‌های افزایش نرخ بهره، فرار سپرده‌های نرخ‌ثابت و عدم تعادل ارز/سررسید.',
      'جهش نرخ‌های گزارش‌شده بازار پول ۱۴۰۴–۱۴۰۵ که اهمیت تحلیل حساسیت شکاف تجدید قیمت‌گذاری را در بانک‌های ایرانی دوچندان می‌کند.',
      ['SRC-BCBS-BCP40','SRC-TEXTBOOK-SAUNDERS','SRC-FTP-RAROC','SRC-IR-OMO-1404-1405']),

    mk('E14','B14',['D09'],
      'مدیریت ریسک‌های اعتباری، عملیاتی، بازار و نقدینگی (Enterprise Risk)',
      'چارچوب جامع شناسایی، اندازه‌گیری، کنترل، کاهش و گزارش‌دهی ریسک‌های مالی (اعتباری، بازار، نقدینگی، IRRBB) و غیرمالی (عملیاتی، سایبری، مدل، شهرت، حقوقی، اقلیمی) در چارچوب اشتهای ریسک مصوب هیأت‌مدیره.',
      'سه خط دفاعی (در دستورالعمل ۱۴۰۲ ایران: ۴ لایه دفاعی شامل بازرسی/حسابرسی مستقل و بانک مرکزی)، ادغام مدیریت سرمایه (ICAAP) و نقدینگی (ILAAP) و آزمون بحران معکوس (Reverse Stress Testing).',
      'دستورالعمل کنترل‌های داخلی بانک‌ها (۱۴۰۲/۱۲/۲۷ — جایگزین مب/۱۱۷۲) [جاری، گزیده]؛ بخشنامه ریسک اعتباری ۱۴۰۴/۰۹/۲۵ [نمایه ثانویه، مطالعه نشده]؛ مجموعه کفایت سرمایه/ذی‌نفع واحد [نیازمند ورود متن رسمی].',
      'BCBS Basel III (Monitoring Sept 2026: G1 CET1 ۱۳.۹٪، اهرم ۶.۰٪؛ حداقل‌ها CET1≥۴.۵٪+CCB ۲.۵٪، T1≥۶٪، Total≥۸٪، Lev≥۳٪)، BCP15–25 و BCBS POR (۷ اصل تاب‌آوری عملیاتی، مطالعه کامل خلاصه اجرایی). غیرالزام‌آور مستقیم در ایران.',
      'اعتباری (PD/LGD/EAD، VaR اعتباری)، بازار (VaR/ES، استرس‌تست)، نقدینگی (LCR/NSFR/CFP) و عملیاتی (SMA در بازل ۳، RCSA، KRI، پایگاه داده رویدادهای زیان).',
      'نسبت کفایت سرمایه (CAR) = سرمایه نظارتی ÷ دارایی‌های موزون به ریسک (RWA) × ۱۰۰\nمثال: Tier1+Tier2 = ۲۴ همت، RWA = ۲۰۰ همت → CAR = ۱۲٪.\nVaR پارامتری ۱ روزه ۹۹٪ = ارزش پرتفوی × ۲.۳۲۶ × انحراف معیار روزانه.\nمثال: پرتفوی ۱٬۰۰۰ میلیارد ریال، σ روزانه ۱.۵٪ → VaR ≈ ۳۴.۹ میلیارد ریال.',
      ['تعریف اشتهای ریسک کمی (Risk Appetite Statement) و تصویب توسط هیأت‌مدیره.','ایجاد رجیستر ریسک، کنترل‌های کلیدی (RCSA) و شاخص‌های هشدار زودهنگام (KRI).','محاسبه منظم RWA، CAR، VaR، LCR و ذخیره مطالبات و اجرای آزمون بحران.','گزارش مستقل CRO به کمیته ریسک هیأت‌مدیره و پیگیری اقدامات اصلاحی.','ثبت رویدادهای زیان عملیاتی و بازنگری دوساله کنترل‌ها (طبق دستورالعمل ۱۴۰۲).'],
      'خط اول: مالکان ریسک در کسب‌وکار؛ خط دوم: CRO مستقل و مدیریت ریسک؛ خط سوم: حسابرسی داخلی؛ لایه چهارم: بانک مرکزی و حسابرس مستقل.',
      ['تبعیت مستقیم مدیر ریسک (CRO) از مدیر فروش/اعتبارات که استقلال خط دوم را نقض می‌کند.','تکیه صرف به مدل‌های تاریخی بدون استرس‌تست شوک‌های تورمی و ارزی.'],
      'هم‌زمانی و سرایت ریسک‌ها (Wrong-Way Risk)، کم‌اظهاری RWA، غفلت از ریسک شخص ثالث/IT و نبود داده تمیز زیان عملیاتی.',
      'داده QIS 2026 BIS (۱۴۹ بانک؛ کسری ۱.۴ میلیارد یورویی G2) در کنار دستورالعمل ۴لایه دفاعی ۱۴۰۲ ایران.',
      ['SRC-BIS-QIS-2026','SRC-BCBS-POR','SRC-BCBS-BCP40','SRC-IR-IC-1402','SRC-IR-CRISK-1404']),

    mk('E15','B15',['D10'],
      'مبارزه با پول‌شویی، تأمین مالی تروریسم و سلاح (AML / CFT / CPF)',
      'مجموعه قوانین، کنترل‌ها و پایش‌های مبتنی بر ریسک برای جلوگیری از استفاده از شبکه بانکی در تطهیر عواید مجرمانه (جرم‌زایی، لایه‌بندی، ادغام)، تأمین مالی تروریسم و اشاعه تسلیحات کشتار جمعی.',
      'رویکرد مبتنی بر ریسک (RBA): تطبیق شدت مراقبت (SDD/CDD/EDD) با ریسک مشتری، محصول، کانال و جغرافیا، و اصل کشف مالک ذی‌نفع واقعی (UBO) و افراد سیاسی برجسته (PEP).',
      'قانون اصلاح قانون مبارزه با پول‌شویی مصوب ۱۳۹۷ (شماره ۳۴۷/۹۵۸۲۰) [گزیده جستجو؛ متن کامل تمام مواد و آیین‌نامه نیازمند بارگذاری] و ضوابط مرکز اطلاعات مالی (FIU) و بانک مرکزی.',
      'توصیه‌های FATF (به‌ویژه R.10 KYC/UBO، R.12 PEP، R.13 بانکداری کارگزاری، R.15 دارایی‌های مجازی/VASP و R.16 Travel Rule حداقل ۱٬۰۰۰ دلار/یورو) و BCP29. در ایران اجرای داخلی منوط به قوانین و مقررات ملی است.',
      'رتبه‌بندی ریسک مشتری، پایش سناریومحور تراکنش‌ها (Transaction Monitoring)، غربالگری فهرست‌ها، تحلیل شبکه/گراف و بررسی علت اقتصادی (Purpose of Transaction).',
      'امتیاز ریسک مشتری (مثال آموزشی ساده): R = w₁·Customer + w₂·Geo + w₃·Product + w₄·Channel\nمثال: وزن‌ها (۳۰٪/۲۵٪/۲۵٪/۲۰٪) با نمرات ۱ تا ۵ → اگر امتیاز نهایی ≥ ۳.۸ باشد → سطح ریسک بالا و الزام EDD + تأیید مدیر ارشد.',
      ['شناسایی و احراز هویت مشتری (CDD)، شناسایی UBO (سهامدار/کنترل‌کننده نهایی) و وضعیت PEP.','غربالگری مشتری و طرف معامله در برابر فهرست‌های محدودیت و تحریم داخلی/بین‌المللی.','تعیین ریسک‌پروفایل و سقف تراکنش متناسب با شغل و فعالیت واقعی (حساب تجاری/غیرتجاری).','پایش مستمر و تولید هشدار برای تراکنش‌های غیرعادی (ساختاربندی/Smurfing، حساب اجاره‌ای).','بررسی هشدار، مستندسازی بدون اطلاع‌دادن به مشتری (ممنوعیت Tipping-Off) و ارسال STR به مرجع ذی‌صلاح در مهلت قانونی.'],
      'خط اول: شعب و پذیرش مشتری؛ خط دوم: واحد مستقل مبارزه با پول‌شویی و تطبیق (MLRO)؛ خط سوم: ممیزی مستقل AML.',
      ['افشای موضوع مشکوک‌بودن تراکنش برای مشتری (Tipping-Off).','توقف در احراز هویت حقوقی و عدم پیگیری سهامداران تودرتو برای کشف UBO.','اتکای کور به سقف ثابت و بی‌توجهی به الگوهای خُردسازی (Structuring).'],
      'جریمه‌های سنگین، سلب صلاحیت مدیران، ازدست‌رفتن روابط کارگزاری، ریسک شهرت و سوءاستفاده از پول‌شویی مبتنی بر تجارت/کریپتو.',
      'انطباق شماره شبا/کد ملی، تفکیک حساب تجاری و غیرتجاری و شناسایی الگوهای حساب‌های اجاره‌ای (پدیده رایج فیشینگ/سفته).',
      ['SRC-IR-AML-1397','SRC-FATF-40','SRC-BCBS-BCP40']),

    mk('E16','B16',['D10','D09'],
      'تطبیق و نظارت بانکی (Compliance & Banking Supervision)',
      'واحد تطبیق (Compliance) ریسک عدم رعایت قوانین، مقررات، مصوبات هیأت عالی، استانداردهای اخلاقی و آیین‌نامه‌های داخلی را شناسایی و مدیریت می‌کند؛ نظارت بانکی (Supervision) نیز فرایند مداوم مجوزدهی، بازرسی حضوری/غیرحضوری و اقدام اصلاحی توسط بانک مرکزی است.',
      'تفکیک استقلال خط دوم (تطبیق) از واحدهای درآمدزا، ارتباط ساختاریافته با ناظر، رجیستر تعهدات مقرراتی (Regulatory Obligations Register) و انتقال به موقع تغییرات قانونی به رویه‌ها (Change Management).',
      'قانون بانک مرکزی (۱۴۰۲) [تقویت اختیارات نظارتی و گزیر]، دستورالعمل کنترل‌های داخلی (۱۴۰۲/۱۲/۲۷) — ۴ لایه دفاعی.',
      'BCBS BCP40 (اصول ۱ تا ۱۳ اختیارات نظارتی و استقلال ناظر؛ اصول ۱۴ تا ۲۹ احتیاطی؛ مطالعه بخش اول در این نشست). در ایران صرفاً مرجع علمی/مقایسه‌ای است.',
      'نگاشت مقررات به کنترل (RCM)، برنامه آزمایش تطبیق (Compliance Testing)، ردیابی یافته‌های ناظر تا رفع قطعی (Remediation Tracking) و گزارش‌دهی به کمیته ریسک/حسابرسی.',
      'شاخص سلامت بستن یافته‌های نظارتی = (تعداد یافته‌های بحرانی بسته‌شده در مهلت ÷ کل یافته‌های بحرانی) × ۱۰۰\nمثال: ۱۵ یافته، ۱۲ مورد بسته‌شده → ۸۰٪ (۳ مورد باقی‌مانده نیازمند escalation به هیأت‌مدیره).',
      ['پایش مستمر ابلاغیه‌های رسمی (بانک مرکزی، مجلس، سازمان مالیاتی، مرکز اطلاعات مالی).','تحلیل شکاف (Gap Analysis) بین بخشنامه جدید و رویه‌های جاری/نرم‌افزار.','نسخ‌بندی/بایگانی بخشنامه‌های منسوخ و اطلاع‌رسانی متمرکز به کل شعب.','اجرای آزمون‌های تطبیق دوره‌ای و بررسی شکایات مشتریان برای کشف ریشه نقض.','گزارش مستقل مسئول تطبیق به هیأت‌مدیره و تعامل شفاف با بازرسان ناظر.'],
      'واحد مستقل تطبیق (لایه ۲)، حقوقی، کمیته ریسک/حسابرسی هیأت‌مدیره، حسابرسی داخلی (لایه ۳)، بانک مرکزی (لایه ۴).',
      ['بستن یافته‌های نظارتی روی کاغذ بدون رفع علل ریشه‌ای سیستمی.','اطلاع‌رسانی شفاهی بخشنامه بدون ثبت تاریخ ابلاغ، تاریخ اجرا و شماره بخشنامه ناسخ.'],
      'جریمه نقدی، محدودیت شعب/پرداخت سود، سلب صلاحیت مدیران و تداخل/ابهام بین قوانین جدید و قدیمی تنقیح‌نشده.',
      'مقایسه ۲۹ اصل BCP40 (نسخه ۲۰۲۵/۲۰۲۴) با گذار ایران به قانون جدید بانک مرکزی ۱۴۰۲ و ابزارهای گزیر.',
      ['SRC-BCBS-BCP40','SRC-IR-IC-1402','SRC-IR-CBI-ACT1402']),

    mk('E17','B17',['D11','D12'],
      'حسابداری و حسابرسی بانکی (Bank Accounting & Auditing)',
      'ثبت، طبقه‌بندی، شناسایی درآمد/هزینه، ذخیره‌گیری و ارائه شفاف صورت‌های مالی بانک منطبق با استانداردهای حسابداری و فرمت‌های نظارتی، و ارزیابی مستقل توسط حسابرس داخلی (ارزیابی کنترل) و حسابرس مستقل (اظهارنظر بر صورت‌ها).',
      'حسابداری تعهدی تعدیل‌شده در بانکداری (توقف شناسایی سود تعهدی مطالبات مشکوک‌الوصول/معوق)، آزمون مدل کسب‌وکار و SPPI، و مدل زیان اعتباری مورد انتظار سه‌مرحله‌ای (IFRS 9) در مقابل مدل‌های تاریخی (Incurred Loss).',
      'استانداردهای حسابداری ایران، دستورالعمل صورت‌های مالی نمونه و ذخیره‌گیری مطالبات بانک مرکزی و قانون تجارت (الزام حسابرس مستقل/بازرس قانونی). متن کامل ذخیره‌گیری جاری هنوز بارگذاری نشده است.',
      'IFRS 9 (با اصلاحات مه ۲۰۲۴ لازم‌الاجرا از ۲۰۲۶/۰۱/۰۱)، IFRS 7 (افشای ریسک) و استانداردهای AAOIFI برای عقود اسلامی. در ایران استاندارد ملی و بخشنامه بانک مرکزی حاکم قانونی است.',
      'تطبیق حساب‌های واسط/نوسترو/شاپرک، آزمون سه‌مرحله‌ای ECL (مرحله ۱: ۱۲ماهه، مرحله ۲ و ۳: طول عمر)، محاسبه ذخیره عمومی و اختصاصی و حسابرسی مبتنی بر ریسک.',
      'IFRS 9 ECL: Stage 1 = PD₁₂m × LGD × EAD؛ Stage 2/3 = Σ(PD_t × LGD_t × EAD_t ÷ (1+EIR)^t)\nمثال ذخیره اختصاصی (ساده آموزشی): مانده ۱۰۰ میلیارد ریال، وثیقه قابل کسر ۴۰ میلیارد، نرخ ذخیره فرضی ۵۰٪ → ذخیره = (۱۰۰−۴۰)×۵۰٪ = ۳۰ میلیارد ریال (نرخ دقیق قانونی باید از آخرین بخشنامه بانک مرکزی استخراج شود).',
      ['ثبت روزانه رویدادهای ترازنامه‌ای و خارج از ترازنامه و بستن تراز آزمایشی.','مغایرت‌گیری روزانه/ماهانه حساب‌های بانک مرکزی، شتاب، شاپرک، پایا، ساتنا و نوسترو.','محاسبه ذخیره مطالبات، استهلاک کارمزد به روش نرخ سود مؤثر (EIR) و مالیات.','انجام حسابرسی داخلی (برنامه سالانه مبتنی بر ریسک) و ممیزی حسابرس مستقل.','افشای کامل معاملات با اشخاص مرتبط، وضعیت ارزی و کفایت سرمایه در یادداشت‌های توضیحی.'],
      'خط اول: اداره مالی و حسابداری شعب؛ خط سوم: حسابرسی داخلی (گزارش به کمیته حسابرسی)؛ لایه چهارم: حسابرس مستقل و بازرس قانونی.',
      ['شناسایی سود تعهدی مطالبات غیرجاری به‌عنوان سود قابل تقسیم نقدی (سود موهوم).','عدم مغایرت‌گیری سریع حساب‌های واسط پرداخت و ایجاد زیان‌های عملیاتی انباشته.'],
      'کیفیت پایین سود، ذخیره ناکافی (تضعیف سرمایه واقعی)، خطای تحریر/OCR در اطلاعات مالی و بندهای مشروط/عدم اظهارنظر حسابرس.',
      'تغییر مه ۲۰۲۴ IFRS 9 (از ۲۰۲۶/۰۱/۰۱) برای طبقه‌بندی دارایی‌های مرتبط با ESG و تسویه الکترونیکی بدهی‌ها.',
      ['SRC-IFRS9','SRC-IR-IC-1402','SRC-BCBS-CG','SRC-AAOIFI-IFSB']),

    mk('E18','B18',['D11'],
      'سودآوری، بهای تمام‌شده، FTP و عملکرد شعب (Profitability & Costing)',
      'محاسبه سودآوری واقعی هر محصول، مشتری، واحد کسب‌وکار و شعبه با جداسازی ریسک نرخ سود/نقدینگی در مرکز خزانه‌داری از طریق نرخ‌گذاری انتقالی وجوه (FTP)، تخصیص هزینه‌های عملیاتی (ABC) و اندازه‌گیری بازده تعدیل‌شده بر ریسک (RAROC/EVA).',
      'اصل تطابق سررسید (Matched-Maturity FTP): شعبه منابع‌محور به نرخ FTP فروش اعتبار می‌گیرد و شعبه مصارف‌محور به نرخ FTP متناسب خرید می‌کند؛ سود اعتباری = r − FTP، سود سپرده‌ای = FTP − r_dep، و خزانه‌داری عدم تطابق سررسید را مدیریت می‌کند.',
      'ضوابط کنترل هزینه و بودجه‌بندی داخلی بانک؛ در ایران شفافیت نرخ بدون ریسک و منحنی بازده واقعی نیازمند بومی‌سازی بر مبنای بازار پول/اوراق دولتی است.',
      'متدولوژی حرفه‌ای BCBS/RiskHub/Wolters Kluwer (FTP, RAROC, EVA) — ابزار مدیریت داخلی بدون الزام قانونی مستقیم.',
      'حسابداری بهای تمام‌شده بر مبنای فعالیت (ABC)، FTP تطبیقی به‌علاوه صرف نقدینگی (LP)، تخصیص سرمایه اقتصادی و امتیازدهی متوازن شعب (BSC).',
      'FTP = نرخ پایه سررسید/تجدید قیمت + صرف نقدینگی (LP)\nRAROC = (1 − t) × [(r − f)·E + φ·E + f·C − o·E − PD·LGD·E] ÷ C\nمثال: وام E=۱۰۰ میلیارد، سرمایه اقتصادی C=۱۰ میلیارد (c=۱۰٪)، نرخ وام r=۲۳٪، هزینه FTP f=۱۸٪، کارمزد φ=۱٪، عملیاتی o=۱.۵٪، EL=۱٪، مالیات t=۲۵٪:\nدرآمد قبل مالیات = (۲۳−۱۸) + ۱ + (۰.۱۸×۱۰) − ۱.۵ − ۱ = ۵.۳ میلیارد.\nپس از مالیات = ۳.۹۷۵ میلیارد → RAROC = ۳۹.۷۵٪؛ اگر Hurdle Rate h=۲۵٪ → EVA = (۳۹.۷۵٪−۲۵٪)×۱۰ = +۱.۴۷۵ میلیارد ریال.',
      ['ایجاد منحنی FTP داخلی و به‌روزرسانی ماهانه با نرخ‌های بازار پول/اوراق.','محاسبه هزینه واقعی هر تراکنش و هر شعبه (پرسنل، اجاره، IT، استهلاک) با ABC.','اعمال زیان مورد انتظار (EL) و سرمایه اقتصادی برای هر محصول/مشتری.','تولید داشبورد RAROC و EVA در سطح شعبه/واحد (به‌جای تمرکز صرف روی حجم سپرده).','بازطراحی پاداش شعب بر اساس سودآوری تعدیل‌شده بر ریسک و کیفیت مطالبات.'],
      'واحد کنترل مدیریت/مالی، خزانه‌داری (ALCO)، مدیریت ریسک (تعیین EL و سرمایه اقتصادی) و مدیریت امور شعب.',
      ['پاداش‌دهی به شعب صرفاً بر مبنای مانده سپرده/تسهیلات بدون کسر FTP و ذخیره مطالبات.','استفاده از تک‌نرخ FTP متوسط به‌جای FTP منطبق با سررسید و ویژگی نقدینگی.'],
      'انگیزه معکوس (رشد تسهیلات پرریسک یا جذب سپرده گران زیان‌ده) و عدم دقت داده‌های بهای تمام‌شده شعب.',
      'تأثیر احتمالی نرخ‌های بالای بازار پول ۱۴۰۴–۱۴۰۵ بر مثبت یا منفی شدن سودآوری واقعی شعب مصارف‌محور با نرخ ثابت قدیمی.',
      ['SRC-FTP-RAROC','SRC-APQC-PCF','SRC-TEXTBOOK-SAUNDERS','SRC-IR-OMO-1404-1405']),

    mk('E19','B19',['D08','D01'],
      'بازاریابی بانکی و مدیریت ارتباط با مشتری (Bank Marketing & CRM)',
      'طراحی محصول، بخش‌بندی بازار، قیمت‌گذاری شفاف، کمپین‌های جذب و ارجاعی، مدیریت چرخه عمر مشتری (Onboarding تا Retention) و رسیدگی حرفه‌ای به شکایات با تکیه بر داده و اصول اخلاقی فروش.',
      'بازاریابی رابطه‌ای، بخش‌بندی RFM (تازگی، تکرار، مبلغ)، مدیریت تجربه مشتری (CX/NPS) و جلوگیری از فروش نادرست (Mis-selling).',
      'ضوابط شفافیت نرخ و کارمزد و حمایت از حقوق مشتریان بانک مرکزی ایران + حریم خصوصی داده‌های مشتری. طرح‌های ارجاعی داخلی (d_morv) خاص بانک شهر هستند.',
      'اصول G20/OECD High-Level Principles on Financial Consumer Protection و BIAN 14.0 دامنه‌های Party/Customer Management (غیرالزام‌آور مستقیم در ایران).',
      'بخش‌بندی RFM، شاخص خالص ترویج‌کنندگان (NPS)، قیف تبدیل کمپین (Conversion Funnel)، CLV و نرخ حل‌وفصل شکایت در اولین تماس (FCR).',
      'NPS = ٪ ترویج‌کنندگان (نمره ۹–۱۰) − ٪ مخالفان (نمره ۰–۶)\nمثال: ۶۰٪ ترویج‌کننده، ۲۰٪ خنثی، ۲۰٪ مخالف → NPS = +۴۰.\nنرخ بازگشت کمپین (ROI) = (سود خالص اضافه ایجادشده − هزینه کمپین) ÷ هزینه کمپین × ۱۰۰.',
      ['تحلیل نیاز و بخش‌بندی مشتریان با رعایت حریم خصوصی و رضایت صریح.','طراحی محصول و دریافت تأییدیه حقوقی، شرعی، ریسک و انطباق (Product Approval).','اجرای کمپین چندکاناله (شعبه، موبایل، CRM) با شفافیت کامل نرخ/کارمزد/شروط.','ثبت و پیگیری شکایات با SLA مشخص و تحلیل ریشه مشکلات.','پایش CLV، ریزش و بازدهی واقعی کمپین (پس از کسر FTP و ریسک).'],
      'خط اول: بازاریابی، طراحی محصول، شعب و مرکز تماس؛ خط دوم: انطباق، حقوقی، شرعی و ریسک؛ امنیت داده.',
      ['تبلیغ «نرخ سود پایین» بدون افشای شروط مسدودی/کارمزد/امتیاز سپرده.','ارسال پیامک‌های بازاریابی بدون رضایت و مدیریت ترجیحات ارتباطی مشتری.'],
      'ریسک شهرت، جریمه‌های حمایت از مصرف‌کننده، فروش نادرست محصول پرریسک به مشتری خرد و ریزش مشتریان کلیدی.',
      'طرح‌های منابعی و بازاریابی ارجاعی بانک شهر (d_hamdeli، d_morv) — نکته طراحی: در اپ قدیمی m1 طرح مروارید شهر فاقد برچسب بازاریابی/ارجاعی بود که در v2 اصلاح شد.',
      ['SRC-SHAHR-DEPOSITS','SRC-BIAN-14','SRC-IR-OB-PF-1404']),

    mk('E20','B20',['D07'],
      'بانکداری الکترونیک و دیجیتال (Electronic & Digital Banking)',
      'تحویل یکپارچه و تمام‌وقت خدمات بانکی از طریق کانال‌های غیرحضوری (اینترنت‌بانک، همراه‌بانک، نئوبانک، احراز هویت غیرحضوری، امضای دیجیتال و قراردادهای الکترونیکی) با هدف سرعت، شفافیت، کاهش هزینه و تجربه کاربری مطلوب.',
      'معماری چندکاناله یکپارچه (Omnichannel)، احراز هویت چندعاملی و مبتنی بر ریسک (MFA/RBA)، اصل حداقل اصطکاک مجاز امن و طراحی سرویس‌گرای ابری/میکروسرویس.',
      'قانون تجارت الکترونیک (۱۳۸۲)، ضوابط احراز هویت غیرحضوری و نئوبانک/واحد دیجیتال بانک مرکزی، و محدودیت‌های سقف تراکنش کانال‌های غیرحضوری (مصوبه آبان ۱۴۰۵ برای پایا/پل).',
      'BIAN 14.0 (۲۵۸ OpenAPI/AsyncAPI)، eIDAS (در اروپا صرفاً مقایسه‌ای) و BCBS POR در تاب‌آوری کانال‌های دیجیتال.',
      'نرخ تبدیل افتتاح حساب دیجیتال، نرخ موفقیت تراکنش (TPS/Uptime)، زمان پاسخگویی (Latency)، شاخص تقلب کانال و کاهش هزینه به ازای هر تراکنش.',
      'نرخ کاهش هزینه کانال = [(هزینه شعبه − هزینه دیجیتال) ÷ هزینه شعبه] × ۱۰۰\nدر دسترس‌بودن (Availability SLA) = (کل زمان دوره − زمان قطعی غیرمجاز) ÷ کل زمان دوره × ۱۰۰\nمثال: قطعی ۲۰ دقیقه در ماه ۴۳٬۲۰۰ دقیقه‌ای → ۹۹.۹۵٪ (قابل مقایسه با هدف ≥۹۹.۹۵٪).',
      ['طراحی مسیر کاربر (UX) و کنترل‌های امنیتی-تطبیقی (MFA، ضدربات، KYC زنده).','اتصال به هسته بانکی (Core)، ثبت‌احوال، شاهکار و سامانه امضای دیجیتال.','انجام آزمون‌های بار (Load Test)، نفوذ (PenTest) و بازیابی فاجعه پیش از عرضه.','راه‌اندازی کنترل تقلب بلادرنگ و محدودیت‌های پویا بر تراکنش اول/مبلغ بالا.','پایش ۲۴/۷ SLA، خطاها و رضایت کاربران و به‌روزرسانی مستمر.'],
      'واحد بانکداری دیجیتال/IT، امنیت سایبری، مدیریت تقلب (Fraud)، انطباق/AML و مرکز تماس.',
      ['ساده‌سازی بیش‌ازحد احراز هویت و بازکردن راه سوءاستفاده از سیم‌کارت/هویت سرقتی.','کپی‌کردن ساده فرم کاغذی در اپلیکیشن بدون بازمهندسی فرایند و کاهش اصطکاک.'],
      'فیشینگ/مهندسی اجتماعی، تصاحب حساب (ATO)، قطعی کانال حیاتی، وابستگی بیش‌ازحد به یک پیمانکار فنی.',
      'تأثیر احراز هویت غیرحضوری و امضای دیجیتال بر تسهیلات خرد و تفاوت سقف غیرحضوری/حضوری پایا و پل در آبان ۱۴۰۵.',
      ['SRC-IR-PAY-1405','SRC-BIAN-14','SRC-BCBS-POR','SRC-IR-OB-PF-1404']),

    mk('E21','B21',['D04'],
      'پرداخت‌های الکترونیکی و شبکه شتاب (E-Payments & Shetab)',
      'زیرساخت تبادل، مسیریابی، مجوزدهی و تسویه تراکنش‌های کارتی بین‌بانکی ایران (شتاب) شامل خودپرداز، کارتخوان، درگاه پرداخت، انتقال کارت‌به‌کارت و استانداردهای سوئیچ پرداخت.',
      'مدل چهارطرفه پرداخت (دارنده کارت، بانک صادرکننده، پذیرنده، بانک پذیرنده/PSP)، اقتصاد دوطرفه (Two-Sided Network) و تعادل بین سرعت مجوزدهی و ریسک تسویه.',
      'ضوابط شتاب و مرکز مدیریت شبکه شتاب بانک مرکزی + مصوبه سقف کارت‌به‌کارت (۱۵ میلیون تومان در روز بر اساس گزارش آبان ۱۴۰۵؛ برخی اپلیکیشن‌ها یا بانک‌ها ممکن است محدودیت پایین‌تری داشته باشند).',
      'ISO 8583 (پیام‌رسانی کارتی)، PCI-DSS (امنیت کارت)، EMV و استانداردهای ISO 20022 (نسل جدید پیام‌های پرداخت). در ایران ضوابط بومی شتاب/شاپرک لازم‌الاجراست.',
      'تحلیل نرخ موفقیت تراکنش (Issuer/Acquirer Decline Code)، زمان پاسخگویی سوئیچ، تحلیل مغایرت‌های روزانه (Reconciliation) و پایش تقلب کارتی.',
      'نرخ موفقیت شتابی = (تراکنش‌های موفق ÷ کل تراکنش‌های ارسالی منهای خطای کاربر) × ۱۰۰\nزمان تسویه خالص = (مجموع ورودی − مجموع خروجی) هر بانک در چرخه تسویه پایاپای نزد بانک مرکزی.',
      ['انطباق صدور کارت (نقدی/اعتباری/رفاهی/مجازی) با رمزنگاری امن و رمز پویا.','مدیریت سوئیچ صادرکننده/پذیرنده و پایش لحظه‌ای لینک شتاب.','اجرای رمز دوم پویا (OTP) برای تراکنش‌های بدون حضور کارت (CNP).','انجام مغایرت‌گیری خودکار پایان روز و بازپرداخت سریع تراکنش‌های ناموفق (Chargeback/Auto-reversal).','رسیدگی به اختلافات و تقلب با همکاری شاپرک و پلیس فتا.'],
      'اداره سامانه‌های پرداخت و کارت، مرکز داده/عملیات ۲۴/۷، واحد مغایرت‌ها و واحد مبارزه با تقلب.',
      ['تأخیر در برگشت وجه تراکنش‌های ناموفق که باعث انباشت شکایت و نقض SLA می‌شود.','نادیده‌گرفتن تفکیک خطای بانکی/شبکه‌ای از خطای کاربر (موجودی ناکافی/رمز غلط).'],
      'حملات اسکیمینگ و فیشینگ، قطعی سوئیچ/مرکز داده، ریسک تسویه و مغایرت‌های انباشته.',
      'ارتباط شتاب با شاپرک، الزام رمز دوم پویا و سقف‌های کارت‌به‌کارت گزارش‌شده در آبان ۱۴۰۵.',
      ['SRC-IR-PAY-1405','SRC-ISO-20022','SRC-BCBS-POR']),

    mk('E22','B22',['D04'],
      'پایا، ساتنا، پل و سایر سامانه‌های پرداخت (Payment Rails)',
      'زیست‌بوم انتقال وجه و تسویه بین‌بانکی ایران: ساتنا (تسویه ناخالص آنی برای مبالغ بالا)، پایا (پایاپای دسته‌ای چرخه‌ای برای حقوق/انتقال انبوه)، پل (پرداخت لحظه‌ای ۲۴/۷ خُرد)، چکاوک (چک)، و صیاد (ثبت/استعلام چک).',
      'تضاد بین تسویه آنی ناخالص (RTGS — کاهش ریسک تسویه اما نیاز به نقدینگی درون‌روزی بالا) و تسویه خالص معوق (DNS — صرفه‌جویی در نقدینگی اما وجود ریسک تسویه در چرخه‌ها).',
      'مصوبه اصلاح سقف آبان ۱۴۰۵ (ابلاغ ۱۵/۰۶/۱۴۰۵، گزیده تأییدشده): ساتنا حداقل ۱→۲ میلیارد ریال؛ پایا غیرحضوری ۲→۳ و حضوری ۲→۵ میلیارد ریال (۴ چرخه)؛ پل غیرحضوری ۱→۲ و حضوری ۱→۳ میلیارد ریال (۵ ورودی/روز، ۲۴/۷). به‌علاوه قانون اصلاح چک ۱۳۹۷ و ۱۴۰۰ (حذف انقضای ۳ ساله، چک تضمین‌شده صیادی، ممنوعیت ظهرنویسی جدید).',
      'PFMI (اصول زیرساخت‌های بازار مالی CPMI-IOSCO) و ISO 20022 (pacs/pain/camt) — در ایران استانداردهای بومی بانک مرکزی ملاک قانونی هستند.',
      'مدیریت نقدینگی درون‌روزی (Intraday Liquidity)، پایش چرخه‌های تسویه، مغایرت‌گیری شناسه شبا (IBAN Check-digit) و کنترل برگشت‌خوردن دستورات.',
      'اعتبارسنجی کد شبا (MOD 97-10 / ISO 13616): انتقال ۴ کاراکتر اول (IR+۲ رقم کنترل) به انتها، تبدیل IR→1827 و محاسبه باقیمانده بر ۹۷؛ شبا معتبر است ⇔ باقیمانده = ۱.\nسود نقدینگی RTGS در مقایسه با DNS: کاهش ریسک نکول متقابل در مقابل هزینه وثیقه‌گذاری درون‌روزی.',
      ['دریافت دستور پرداخت، احراز هویت/امضای مجاز و کنترل کفایت موجودی.','انتخاب ریل صحیح متناسب با مبلغ، فوریت و سقف مجاز آبان ۱۴۰۵.','اعتبارسنجی شبا/شناسه پرداخت/بابت (Purpose Code) و کنترل تحریم/AML.','ارسال به سامانه (ساتنا/پایا/پل/چکاوک)، ثبت مرجع رهگیری و اطلاع‌رسانی وضعیت.','تسویه نهایی در حساب بانک مرکزی و رسیدگی به برگشتی‌ها.'],
      'خزانه‌داری (مدیریت نقدینگی درون‌روزی)، اداره عملیات پرداخت/چک، IT و انطباق/AML.',
      ['ارسال مبلغ زیر حداقل ساتنا یا اشتباه در ساعات چرخه پایا و اعتراض مشتری.','استناد به نص منقضی‌شده قانون چک ۱۳۹۷ بدون توجه به اصلاحیه ۱۴۰۰/۰۲/۲۸ (مثلاً انقضای ۳ ساله).'],
      'کمبود نقدینگی درون‌روزی در ساتنا، قفل‌شدن چرخه پایا، جعل چک/کلاهبرداری در صیاد و ثبت بابت‌های خلاف واقع.',
      'تغییر سقف‌های ساتنا/پایا/پل آبان ۱۴۰۵ (مصوبه ۱۵/۰۶/۱۴۰۵) و اطلاعیه پل‌پی ۲۰ آبان ۱۴۰۵.',
      ['SRC-IR-PAY-1405','SRC-IR-CHECK-1397-1400','SRC-IR-OB-PF-1404','SRC-ISO-20022']),

    mk('E23','B23',['D04'],
      'پایانه‌های فروشگاهی، درگاه پرداخت و پذیرندگان (POS, IPG & Acquiring)',
      'زنجیره پذیرندگی پرداخت شامل شرکت‌های PSP، پذیرندگان فروشگاهی (POS) و اینترنتی (IPG)، و پرداخت‌یارها (Payment Facilitators) تحت نظارت شاپرک برای تسویه مطمئن وجوه فروش کالا و خدمات.',
      'مدل اقتصاد پلتفرم پذیرندگی، مدیریت ریسک اعتباری/کلاهبرداری پذیرنده (Chargeback و پول‌شویی پذیرندگان) و جلوگیری از انباشت وجوه غیرمجاز در حساب‌های واسط.',
      'ضوابط شاپرک، اتصال پذیرندگان به پرونده مالیاتی، و مصوبه ۱۴۰۴/۰۶/۰۸ درباره **نظارت دوگانه پرداخت‌یارها** (شاپرک + نظارت مستقیم بانکی) و ممنوعیت حساب‌های تجمیعی غیرمجاز (گزیده جستجو).',
      'PCI-DSS، استانداردهای پایانه EMV و قواعد Chargeback شبکه‌های بین‌المللی — در ایران شاپرک مرجع حاکم است.',
      'پایش پذیرنده (Merchant Risk Monitoring)، نرخ بازگشت تراکنش (Chargeback Ratio)، نرخ خطای POS/IPG، انطباق کد صنفی (MCC) و اتصال به سامانه مالیاتی.',
      'نرخ شارژبک پذیرنده = (تعداد تراکنش‌های مورد اعتراض ثبت‌شده ÷ کل تراکنش‌های دوره) × ۱۰۰\nنرخ خاموشی پایانه = (پایانه‌های بدون تراکنش در دوره مشخص ÷ کل پایانه‌های منصوب) × ۱۰۰ (مبنای بهینه‌سازی هزینه نگهداری POS).',
      ['احراز هویت، استعلام کد صنفی، مجوز کسب و پرونده فعال مالیاتی پذیرنده (اینماد برای IPG).','ارزیابی ریسک پذیرنده (ممنوعیت شرط‌بندی/قمار/فروش کالای ممنوعه).','عقد قرارداد با بانک/PSP/پرداخت‌یار و تنظیم حساب تسویه به نام صاحب امتیاز مجاز.','نصب، کلیدگذاری امن پایانه و پایش برخط تراکنش‌های غیرمتعارف و ساعات عجیب.','تسویه منظم شاپرکی و قطع یا گزارش پذیرنده در صورت تخلف یا عدم انطباق مالیاتی.'],
      'شاپرک، شرکت‌های PSP و پرداخت‌یار، بانک عامل تسویه، واحد انطباق و AML و سازمان امور مالیاتی.',
      ['ایجاد حساب تجمیعی بدون مجوز برای تسویه چند کسب‌وکار مختلف.','عدم تناسب کد صنفی ثبت‌شده (MCC) با تراکنش‌های واقعی (پوشش فعالیت ممنوعه).'],
      'پول‌شویی از طریق پذیرنده جعلی (Transaction Laundering)، دستکاری سخت‌افزاری (Skimming)، تسویه نامتوازن و ریسک مالیاتی.',
      'تشدید نظارت دوگانه پرداخت‌یارها در مصوبه ۱۴۰۴/۰۶/۰۸ و حساسیت بالای بانک مرکزی بر حساب‌های واسط در پلتفرم‌ها.',
      ['SRC-IR-OB-PF-1404','SRC-IR-PAY-1405','SRC-IR-TAX-ACT']),

    mk('E24','B24',['D07'],
      'بانکداری باز و رابط‌های برنامه‌نویسی کاربردی (Open Banking & APIs)',
      'اشتراک‌گذاری امن و مبتنی بر رضایت صریح مشتری (Customer Consent) از داده‌ها و قابلیت‌های آغاز پرداخت بانکی با اشخاص ثالث مجاز (TPPs/فین‌تک‌ها) از طریق APIهای استاندارد.',
      'تفکیک لایه تولید محصول بانکی از لایه توزیع/تجربه کاربری (BaaS و Embedded Finance) با تکیه بر کاهش قدرت انحصاری داده و تقویت رقابت‌پذیری تحت چارچوب امنیت و مسئولیت شفاف.',
      'ضوابط شفافیت و API بانکداری باز ایران (۱۴۰۲)، سندباکس مرکز نوآوری بانک مرکزی (NIC)، مصوبه نظارت دوگانه پرداخت‌یارها (۱۴۰۴/۰۶/۰۸) و اطلاعیه پل‌پی (۲۰ آبان ۱۴۰۵). **نکته:** هنوز قانون/الزام اجباری سراسری هم‌سنگ PSD2 اروپا در ایران نهایی نشده است.',
      'EU PSD2 / پیش‌نویس PSD3-FIDA و BIAN 14.0 (۲۵۸ API هم‌راستا با ISO 20022 و دامنه‌های Consent/Payee Management). در ایران مرجع معماری و مطالعاتی هستند.',
      'سنجش Uptime/Latency درگاه API، مدل‌سازی ریسک شخص ثالث (TPP Due Diligence)، پایش چرخه رضایت مشتری (انقضا/لغو) و درآمدزایی کارمزدی BaaS.',
      'مدل درآمد API / BaaS = تعداد فراخوانی موفق × تعرفه هر فراخوانی + آبونمان ماهیانه − هزینه زیرساخت و امنیت.\nSLA تاخیر P95: حداکثر زمان پاسخگویی ۹۵٪ درخواست‌ها در سقف هدف (مثلاً ≤ ۳۰۰ میلی‌ثانیه).',
      ['احراز صلاحیت و ارزیابی امنیتی/حقوقی فین‌تک/TPP (و حضور در سندباکس در صورت نیاز).','تعریف استاندارد API (OAuth 2.0 / mTLS / امضای پیام) و محدوده دقیق دسترسی (Scope).','طراحی صفحه اخذ رضایت شفاف، قابل ردیابی و قابل لغو آنی توسط مشتری.','راه‌اندازی Rate-Limiting، پایش سوءاستفاده و Kill-Switch برای قطع اضطراری.','تعیین مسئولیت حقوقی خسارت بین بانک، واسط و مشتری و ممیزی ادواری.'],
      'معاونت فناوری/دیجیتال، امنیت سایبری، حقوقی، ریسک شخص ثالث و انطباق/حریم خصوصی.',
      ['استفاده از Screen Scraping و گرفتن رمز اینترنت‌بانک مشتری به‌جای توکن رضایت API.','فقدان قرارداد مسئولیت شفاف در صورت هک‌شدن فین‌تک طرف قرارداد.'],
      'نشت گسترده داده مشتریان، سوءاستفاده از توکن دسترسی، وابستگی زنجیره تأمین API و ابهام مقرراتی در ایران.',
      'سندباکس NIC و گسترش سرویس‌های آغاز پرداخت مثل پل‌پی (۲۰ آبان ۱۴۰۵) همراه با الزام حذف حساب‌های واسط تجمیعی غیرمجاز.',
      ['SRC-IR-OB-PF-1404','SRC-BIAN-14','SRC-BCBS-POR']),

    mk('E25','B25',['D02'],
      'تأمین مالی زنجیره تأمین (Supply Chain Finance — GAM / برات الکترونیکی)',
      'استفاده از ابزارهای مالی و اعتباری غیرتورمی (در ایران عمدتاً اوراق گام/گواهی اعتبار مولد، برات الکترونیکی، برات‌کارت و فاکتورینگ/پذیرش مطالبات قراردادی) برای انتقال اعتبار از بنگاه بزرگ (خریدار محوری) به تأمین‌کنندگان بالادستی با هدف گردش واقعی تولید.',
      'کاهش نیاز به خلق نقدینگی مستقیم، پیوند زدن اعتبار بانکی به فاکتور واقعی و شفاف زنجیره ارزش، و کاهش هزینه تأمین مالی SMEها بر پایه اعتبار خریدار بزرگتر.',
      'مصوبه ۴۸ام شورای عالی/هیأت عالی (۱۴۰۴/۰۸/۲۷، ۱۹ ماده/۱۵ تبصره: مجازبودن اشخاص حقیقی، افزایش سقف تنزیل از ۲۵٪ به ۵۰٪) و بخشنامه ۰۵/۱۸۴۴۶۲ (۱۴۰۵/۰۷/۲۱: **الزام استعلام برخط فاکتور الکترونیکی از سامانه مؤدیان**). آمار گزارشی: سال ۱۴۰۴ بیش از ۱۴۳ همت (گام ۵۲.۹۷ + برات الکترونیکی ۸۵.۷۸ همت)؛ ۷ ماهه ۱۴۰۵: برات الکترونیکی ۲۹۷.۴۷ همت (۱۵ بانک) و گام ۷۰.۶۲ همت [گزیده جستجو]. دستورالعمل‌های داخلی برات‌کارت و کارت رفاهی گام (d_baratold/d_baratpay/d_barat/d_gamcard) قدیمی‌تر از بخشنامه ۰۵/۱۸۴۴۶۲ هستند.',
      'ICC/BAFT Standard Definitions for SCF و ISO 20022 (tsmt) — مرجع بین‌المللی؛ در ایران مقررات بانک مرکزی و سامانه گام/مؤدیان ملاک هستند.',
      'ارزیابی اعتبار خریدار محوری (Anchor Buyer)، تطبیق سه‌جانبه (قرارداد/فاکتور مؤدیان/بارنامه)، کنترل عدم تأمین مالی مضاعف (Double Financing) و تنزیل.',
      'ارزش تنزیل ورقه گام/برات = ارزش اسمی ÷ (۱ + r × t/365)  یا روش کسر ساده: اسمی × (۱ − d × t/365)\nمثال: ورقه ۱۰ میلیارد ریال با سررسید ۱۸۰ روز و نرخ تنزیل ۲۸٪ سالانه → کسر ساده: ۱۰ × (۱ − ۰.۲۸ × ۱۸۰/۳۶۵) ≈ ۸.۶۱۹ میلیارد ریال (هزینه تنزیل: ۱.۳۸۱ میلیارد ریال).',
      ['اعتبارسنجی بنگاه متعهد/خریدار و اختصاص سقف SCF در ارکان اعتباری.','ثبت زنجیره تأمین و **استعلام برخط فاکتور از سامانه مؤدیان** (طبق بخشنامه ۰۵/۱۸۴۴۶۲).','صدور الکترونیکی اوراق گام یا برات الکترونیکی به نام تأمین‌کننده.','انتقال در زنجیره تأمین یا تنزیل در بازار سرمایه/بانک با رعایت سقف‌های مجاز.','تسویه در سررسید از حساب خریدار محوری و کنترل رفع تعهد.'],
      'واحد تأمین مالی زنجیره تأمین/اعتبارات شرکتی، فناوری (اتصال سامانه مؤدیان/برات)، ریسک اعتباری و تطبیق.',
      ['استفاده از نسخه‌های قدیمی داخلی برات‌کارت/گام (d_baratold/d_baratpay/d_gamcard) بدون لحاظ مصوبه ۱۴۰۴/۰۸/۲۷ و بخشنامه ۰۵/۱۸۴۴۶۲.','مخلوط‌کردن آمار سال ۱۴۰۴ با آمار ۷ماهه ۱۴۰۵ هنگام تحلیل رشد بازار.'],
      'تأمین مالی مضاعف یک فاکتور، صدور فاکتور صوری برای تولید نقدینگی، تمرکز شدید روی چند خریدار محوری و ریسک نکول زنجیره‌ای.',
      'رشد چشمگیر برات الکترونیکی (۲۹۷.۴۷ همت در ۷ ماهه ۱۴۰۵ در ۱۵ بانک) پس از الزام استعلام برخط مؤدیان — در کنار اسناد داخلی برات‌کارت و کارت رفاهی گام بانک شهر (d_barat, d_gamcard).',
      ['SRC-IR-SCF-1404-1405','SRC-SHAHR-GAM','SRC-SHAHR-BARAT','SRC-IR-TAX-ACT']),

    mk('E26','B26',['D02','D03'],
      'اعتبار تجاری و تأمین مالی بنگاه‌ها (Trade Credit & Corporate Finance)',
      'ساختاردهی سرمایه در گردش، اعتبارات تجاری، پروژه فاینانس (Project Finance)، سندیکاسیون، لیزینگ و تأمین مالی سرمایه ثابت متناسب با چرخه تبدیل نقدینگی و ریسک صنعت بنگاه.',
      'نظریه سلسله‌مراتب تأمین مالی (Pecking Order)، توازن بین بدهی و حقوق صاحبان سهام (Trade-off) و پیوند بین سررسید دارایی مورد تأمین با سررسید منبع مالی (Asset-Liability Matching).',
      'ضوابط تسهیلات سرمایه در گردش/ثابت بانک مرکزی، قوانین لیزینگ/مشارکت حقوقی و محدودیت‌های سقف ذی‌نفع واحد و اشخاص مرتبط (نیازمند ورود متن رسمی).',
      'استانداردهای سندیکاسیون LMA، Equator Principles (برای پروژه‌های بزرگ محیط‌زیستی) و چارچوب IFRS 9 — مرجع حرفه‌ای.',
      'برآورد نیاز سرمایه در گردش (روش‌های چرخه عملیاتی و درصد از فروش)، مدل‌سازی جریان نقدی پروژه (NPV/IRR/DSCR/LLCR) و تحلیل حساسیت.',
      'سرمایه در گردش مورد نیاز (ساده) = (فروش سالانه ÷ ۳۶۵) × چرخه تبدیل نقدینگی (CCC)\nمثال: فروش ۳۶۵ میلیارد ریال، CCC = ۹۰ روز → سرمایه در گردش مورد نیاز = ۹۰ میلیارد ریال.\nLLCR = ارزش فعلی CFADS تا سررسید وام ÷ مانده فعلی وام (حداقل اطمینان رایج در پروژه‌ها معمولاً > ۱.۲).',
      ['تعیین ماهیت نیاز (موقتی/فصلی، دائمی سرمایه در گردش، یا سرمایه‌ای بلندمدت).','بررسی ساختار سرمایه، بدهی‌های جاری در کل شبکه بانکی (سمات) و نسبت‌های اهرمی.','انتخاب ترکیب مناسب (مرابحه، مشارکت، لیزینگ، SCF، اوراق صکوک یا سندیکاسیون).','درج تعهدات قراردادی، وثایق و کنترل مصرف مرحله‌ای وجوه.','بازنگری دوره‌ای در پایان هر دوره مالی و تعدیل حد اعتباری.'],
      'اعتبارات شرکتی، بانکداری سرمایه‌گذاری (برای سندیکاسیون/صکوک)، ریسک اعتباری، حقوقی و کارشناسی فنی.',
      ['تأمین مالی خرید ماشین‌آلات/زمین بلندمدت با تسهیلات سرمایه در گردش کوتاه‌مدت (عدم تطابق سررسید).','پرداخت کل مبلغ پروژه در یک مرحله به‌جای آزادسازی مرحله‌ای متناسب با پیشرفت فیزیکی.'],
      'خطر توقف پروژه و هزینه‌های بیش‌ازبرآورد (Cost Overrun)، فشار نقدینگی در رکود صنعتی و تمرکز ریسک روی یک گروه تجاری.',
      'مقایسه تأمین مالی از طریق SCF (برات/گام) با اعتبار سرمایه در گردش کلاسیک برای تولیدکنندگان ایران.',
      ['SRC-IR-SCF-1404-1405','SRC-SHAHR-ZAV','SRC-TEXTBOOK-SAUNDERS']),

    mk('E27','B27',['D12','D09'],
      'هوش مصنوعی در بانکداری (Artificial Intelligence in Banking)',
      'به‌کارگیری یادگیری ماشین، هوش مصنوعی مولد (GenAI/LLM) و سامانه‌های عاملی (Agentic AI) در اعتبارسنجی، کشف تقلب/AML، خدمات مشتری، تحلیل اسناد مقرراتی و بهینه‌سازی قیمت‌گذاری با حفظ حکمرانی مدل، شفافیت و کنترل انسانی.',
      'بر اساس گزارش BIS/FSI (ژوئن ۲۰۲۵ — خلاصه کامل خوانده‌شده گزارش FSB نوامبر ۲۰۲۴) پنج آسیب‌پذیری کلیدی وجود دارد: ۱) تمرکز ارائه‌دهندگان شخص ثالث ابری/مدل ۲) همبستگی و رفتار گله‌ای بازار ۳) تهدیدات سایبری و مسمومیت داده ۴) مبهم‌بودن مدل (Black Box) و کمبود داده ۵) تقلب، دیپ‌فیک و هجوم بانکی ناشی از اطلاعات جعلی.',
      '**شکاف مقرراتی صریح:** در جستجوهای این نوبت دستورالعمل اختصاصی نهایی جامع هوش مصنوعی صادرشده از بانک مرکزی ایران احراز نشد (`SRC-IR-AI-POLICY`). در نتیجه تا ابلاغ مقررات ملی، بانک‌ها باید از الزامات حاکمیتی دستورالعمل کنترل‌های داخلی ۱۴۰۲، حریم خصوصی و محرمانگی بانکی تبعیت کنند.',
      'خلاصه اجرایی BIS/FSB (ژوئن ۲۰۲۵؛ مطالعه‌شده کامل)، BIS othp90 (ژانویه ۲۰۲۵)، یادداشت‌های نظارتی BoE (پذیرش ۷۵٪ در بانک‌های انگلستان) و Fed/SARB (مه ۲۰۲۶: تفکیک MRM سنتی از GenAI/Agentic AI)؛ همگی راهنما و غیرالزام‌آور مستقیم در ایران.',
      'چارچوب مدیریت ریسک مدل (MRM)، آزمون توضیح‌پذیری (SHAP/LIME)، تست سوگیری/انصاف، ارزیابی توهم (Hallucination Rate)، RAG مبتنی بر استناد و کنترل Human-in-the-Loop.',
      'نرخ خطای استناد/توهم = (تعداد ادعاهای بی‌سند یا نادرست خروجی ÷ کل ادعاهای کلیدی آزمون) × ۱۰۰\nامتیاز دقت بازیابی در RAG (Recall@k) = تعداد اسناد درست بازیابی‌شده در k نتیجه اول ÷ کل اسناد درست مورد انتظار.',
      ['تعریف دقیق مورد مصرف (Use Case) و طبقه‌بندی سطح ریسک آن (حساسیت مشتری/اعتباری/مالی).','تأمین داده پاک، محرمانه و بدون انتقال داده خام بانکی به APIهای خارجی غیرمجاز.','طراحی معماری مستندمحور (مثل همین دانشنامه آفلاین) با جداسازی فکت از تحلیل.','اعتبارسنجی مستقل پیش از استقرار، آزمون نفوذ پرامپت (Red Teaming) و حفظ کنترل انسانی.','پایش مستمر رانش مدل، لاگ‌برداری کامل و طرح توقف/برگشت به فرایند دستی (Fallback).'],
      'واحد داده و AI، مدیریت ریسک مدل (خط دوم مستقل)، امنیت سایبری، حقوقی/انطباق و کمیته ریسک هیأت‌مدیره.',
      ['اتصال مستقیم مدل‌های LLM خارجی به اسناد محرمانه مشتریان بدون مجوز قانونی و امنیتی.','اجرای تصمیم‌گیری نهایی رد تسهیلات یا ارسال STR بدون نظارت و قابلیت توضیح انسانی.'],
      'تولید متن ساختگی/مواد قانونی جعلی (Hallucination)، مسمومیت داده، نشت حریم خصوصی، تمرکز بر یک پیمانکار مدل و تقلب صوتی/تصویری (Deepfake).',
      'پژوهش این سیستم: پیاده‌سازی موتور آفلاین دانشنامه m1 با برچسب صادقانه `read_level` و منع مطلق حدس‌زدن شماره بخشنامه یا متن قانون.',
      ['SRC-BIS-AI-2025','SRC-BIS-CGRM','SRC-IR-AI-POLICY','SRC-IR-IC-1402']),

    mk('E28','B28',['D12','D09'],
      'امنیت سایبری و فناوری اطلاعات بانکی (Cybersecurity & Banking IT)',
      'محافظت از محرمانگی، یکپارچگی و در دسترس‌بودن زیرساخت‌های هسته بانکی (Core Banking)، سامانه‌های پرداخت، داده مشتریان، محیط‌های ابری و زنجیره تأمین نرم‌افزاری در برابر حملات و اختلالات.',
      'دفاع لایه‌ای (Defense in Depth)، مدل Zero Trust و گذار از تداوم کسب‌وکار سنتی (BCP) به **تاب‌آوری عملیاتی** (Operational Resilience — BCBS POR): فرض این‌که اختلال رخ می‌دهد و تمرکز بر حفظ عملیات حیاتی در حد آستانه تحمل اختلال.',
      'ضوابط امنیت اطلاعات و پدافند سایبری نظام بانکی/شاپرک/مرکز افتا [متن کامل بخشنامه‌ها هنوز بارگذاری نشده: `SRC-IR-CYBER-UNREAD`] و بخش کنترل داخلی IT در دستورالعمل ۱۴۰۲/۱۲/۲۷.',
      'BCBS POR (۷ اصل — خلاصه اجرایی کامل خوانده شد: حاکمیت، ریسک عملیاتی، BCP و آزمون، نگاشت وابستگی‌ها، شخص ثالث، مدیریت حادثه، ICT/سایبری)، NIST CSF و EU DORA (مقایسه‌ای و غیرالزام‌آور مستقیم در ایران).',
      'نگاشت عملیات حیاتی و وابستگی‌های سیستمی، اهداف زمان/داده بازیابی (RTO / RPO)، مدیریت آسیب‌پذیری و آزمون نفوذ، مرکز عملیات امنیت (SOC) و شبیه‌سازی حمله (Tabletop Exercise).',
      'شاخص دسترس‌پذیری/RTO: اگر سقف تحمل اختلال سامانه پرداخت (Impact Tolerance) = ۲ ساعت و RTO عملی آزمون‌شده = ۴.۵ ساعت → شکاف تاب‌آوری = +۲.۵ ساعت (نیازمند اصلاح معماری DR).',
      ['شناسایی و اولویت‌بندی عملیات حیاتی (Core، شتاب، پایا/ساتنا، همراه‌بانک) و نگاشت وابستگی‌های شخص ثالث.','پیاده‌سازی کنترل‌های پایه (Zero Trust، MFA، رمزنگاری، جداسازی شبکه، وصله امنیتی).','راه‌اندازی SOC ۲۴/۷، SIEM و پایش مستمر تهدیدات و باج‌افزار.','برگزاری منظم تست بازیابی مرکز پشتیبان (DR Switchover) و آزمون‌های نفوذ.','مدیریت حادثه، اطلاع‌رسانی به‌موقع به ناظر و اصلاح ریشه‌ای پس از رخداد.'],
      'معاونت IT و CISO (مستقل از عملیات IT در خط دوم)، تیم SOC، مدیریت ریسک عملیاتی، خرید/تدارکات (شخص ثالث) و حسابرسی فناوری.',
      ['نگه‌داشت بکاپ روی همان شبکه متصل به سیستم اصلی (آسیب‌پذیری در برابر باج‌افزار).','آزمون‌نکردن واقعی سوئیچ مرکز داده پشتیبان و صرفاً تکیه به مستندات کاغذی BCP.'],
      'باج‌افزار، حملات زنجیره تأمین پیمانکار نرم‌افزاری، DDoS گسترده، خطای پیکربندی ابری و خروج نیروی متخصص امنیت.',
      '۷ اصل BCBS Operational Resilience (۲۰۲۱) و ارتباط آن با افزایش ریسک حملات سایبری مبتنی بر AI در گزارش BIS/FSB ۲۰۲۵.',
      ['SRC-BCBS-POR','SRC-BIS-AI-2025','SRC-IR-CYBER-UNREAD','SRC-IR-IC-1402']),

    mk('E29','B29',['D12'],
      'حاکمیت شرکتی و مدیریت بانک (Corporate Governance & Bank Management)',
      'سیستم قوانین، ساختارها، روابط و فرایندهایی که از طریق آن هیأت‌مدیره و مدیریت ارشد بانک اهداف راهبردی را تعیین، عملکرد و ریسک را پایش و منافع سپرده‌گذاران، سهامداران، ناظر و جامعه را متوازن می‌کنند.',
      'در بانک‌ها به‌دلیل اهرم بالا، پراکندگی سپرده‌گذاران خرد و ریسک سیستمی، مسئولیت امانی هیأت‌مدیره فراتر از سهامداران بوده و بر سلامت و ثبات مالی بانک (Duty of Care & Loyalty) استوار است.',
      'قانون بانک مرکزی (۱۴۰۲ — تأیید صلاحیت و اختیارات ناظر)، قانون تجارت (۱۳۴۷) و دستورالعمل کنترل‌های داخلی (۱۴۰۲/۱۲/۲۷ — ۴ لایه دفاعی و بازنگری حداکثر دوساله).',
      'BCBS Corporate Governance Principles for Banks (ژوئیه ۲۰۱۵، ۱۳ اصل؛ اصول ۱ تا ۱۲ در خلاصه اجرایی مطالعه شد: مسئولیت و صلاحیت هیأت‌مدیره، رئیس مستقل، کمیته‌های حسابرسی/ریسک/جبران خدمات، CRO مستقل، انطباق و حسابرسی داخلی، نظام پاداش و افشا). غیرالزام‌آور خودکار در ایران.',
      'ارزیابی ترکیب و استقلال هیأت‌مدیره، اثربخشی کمیته‌ها، بررسی صلاحیت مدیران کلیدی (Fit & Proper)، کنترل معاملات با اشخاص مرتبط و پیوند پاداش با ریسک/Clawback.',
      'نسبت استقلال هیأت‌مدیره = (تعداد اعضای غیرموظف مستقل ÷ کل اعضای هیأت‌مدیره) × ۱۰۰.\nشاخص پوشش کمیته‌های کلیدی: حسابرسی + ریسک + انتصابات/جبران خدمات (طبق اصول BCBS).',
      ['تدوین اساسنامه، منشور هیأت‌مدیره، تفکیک وظایف رئیس هیأت‌مدیره و مدیرعامل.','تشکیل کمیته‌های تخصصی مستقل (حسابرسی، ریسک، جبران خدمات، انطباق).','تصویب اشتهای ریسک، راهبرد و ساختار پاداش تعدیل‌شده بر ریسک.','برقراری گزارش‌دهی مستقیم CRO و حسابرسی داخلی به کمیته‌های هیأت‌مدیره (بدون سانسور مدیریت اجرایی).','بازنگری سالانه عملکرد هیأت‌مدیره و افشای شفاف ساختار حاکمیتی.'],
      'مجمع عمومی، هیأت‌مدیره، کمیته‌های تخصصی، مدیرعامل و هیأت عامل، دبیرکل حاکمیت شرکتی، CRO، انطباق و حسابرسی داخلی.',
      ['ادغام عملی نقش مدیرعامل و رئیس هیأت‌مدیره یا انتصاب کمیته ریسک صرفاً تشریفاتی.','تعیین پاداش کلان مدیران بر مبنای سود کوتاه‌مدت حسابداری بدون تعدیل ریسک و دوره‌ای (Deferral/Clawback).'],
      'تعارض منافع سهامداران عمده (تسهیلات به اشخاص مرتبط)، مدیریت ضعیف بحران و کاهش اعتماد عمومی/سپرده‌گذاران.',
      'گذار از بخشنامه قدیمی ۱۳۸۶/۰۳/۳۱ (مب/۱۱۷۲) به دستورالعمل کنترل‌های داخلی ۱۴۰۲/۱۲/۲۷ با ۴ لایه دفاعی در نظام بانکی ایران.',
      ['SRC-BCBS-CG','SRC-IR-IC-1402','SRC-IR-CBI-ACT1402','SRC-IR-COMMERCE-1311']),

    mk('E30','B30',['D12','D11'],
      'قوانین تجارت، مالیات و حقوق بانکی (Commercial, Tax & Banking Law)',
      'چارچوب قانونی حاکم بر عقود و اسناد تجاری (برات، سفته، چک)، شرکت‌های تجاری، ورشکستگی و اجرا، مالیات عملکرد/ارزش افزوده/ماده ۱۸۶، و تنقیح قوانین بانکی (تشخیص جاری، اصلاح‌شده و منسوخ).',
      'اصل سلسله‌مراتب هنجارها (قانون اساسی → قانون مجلس → مصوبه هیأت وزیران → مصوبات هیأت عالی/بخشنامه بانک مرکزی → ضوابط داخلی بانک → قراردادها) و تفکیک تاریخ ابلاغ از تاریخ لازم‌الاجراشدن.',
      'مجموعه کلیدی: قانون بانک مرکزی (۱۴۰۲)، قانون پولی و بانکی (۱۳۵۱ — مواد نسخ‌نشده نیازمند تنقیح)، قانون عملیات بانکی بدون ربا (۱۳۶۲)، قانون تجارت (۱۳۱۱/۱۳۴۷)، قانون صدور چک (۱۳۹۷ و اصلاح ۱۴۰۰/۰۲/۲۸)، قانون AML (۱۳۹۷)، قانون مالیات‌های مستقیم و ارزش افزوده (۱۴۰۰) و فهرست صاحبان مشاغل (d_mashaghel). **یادآوری:** متن کامل اغلب این قوانین هنوز در موتور آفلاین وارد نشده و پیش از نظر حقوقی قطعی باید متن رسمی استعلام شود.',
      'قواعد قراردادی ICC (UCP 600، URDG 758، ISP98) و کنوانسیون‌های بین‌المللی — در ایران فقط در حدود پذیرش قانون/قرارداد مجاز معتبرند.',
      'تحلیل تعارض/نسخ مقررات (Lex Posterior / Lex Specialis)، بررسی صلاحیت امضا و اهلیت، بررسی ثبت رسمی/مفاصاحساب ماده ۱۸۶ و ردیابی تاریخ ابلاغ در برابر تاریخ اجرا.',
      'مالیات بر ارزش افزوده کارمزدهای مشمول (مثال روش محاسبه): مالیات = کارمزد مشمول × نرخ مصوب سال عملکرد (نرخ قانونی سال جاری باید از متن قانون/بخشنامه رسمی چک شود).\nحذف جریمه مضاعف/نرخ مرکب: کنترل قانونی‌بودن بندهای وجه التزام در قرارداد.',
      ['احراز آخرین متن تنقیح‌شده قانون/بخشنامه از روزنامه رسمی یا درگاه رسمی (نه صرفاً نقل‌قول شفاهی).','تفکیک دقیق تاریخ تصویب، تاریخ ابلاغ و تاریخ لازم‌الاجرا شدن.','تشخیص قلمرو (کشوری vs داخلی بانک شهر) و شناسایی مواد منسوخ/اصلاح‌شده.','بررسی تعارضات محتمل و ارجاع صریح ابهام به واحد حقوقی (بدون حدس‌زدن).','مستندسازی شماره ماده/تبصره و نگهداری سابقه نسخه‌ها در پرونده.'],
      'معاونت حقوقی و دعاوی، واحد تطبیق، واحد مالیاتی، ارکان اعتباری و بازرسی.',
      ['استناد به قانون صدور چک ۱۳۹۷ بدون لحاظ اصلاحیه ۱۴۰۰/۰۲/۲۸ یا بخشنامه‌های لغوشده.','اشتباه‌گرفتن بخشنامه داخلی یک بانک یا نظر کارشناسی با قانون لازم‌الاجرای کشوری.'],
      'بطلان قرارداد یا وثیقه در دادگاه، جریمه مالیاتی ماده ۱۸۶/ارزش افزوده و ریسک دعوای خسارت تأخیر/ممنوعیت خسارت بر خسارت.',
      'اصلاح باگ طبقه‌بندی `d_mashaghel` در m1 (که قبلاً اشتباهاً به FX و حسابداری برچسب می‌خورد و مالیات را از دست می‌داد) و تفکیک کامل پیش‌نویس بهمن ۱۴۰۴ از قانون جاری.',
      ['SRC-IR-CBI-ACT1402','SRC-IR-BANK-MONETARY-1351','SRC-IR-COMMERCE-1311','SRC-IR-CHECK-1397-1400','SRC-IR-TAX-ACT','SRC-IR-TAX-MASHAGHEL']),

    mk('E31','B31',['D05','D09'],
      'اقتصاد کلان، سیاست پولی و اعتباری (Macroeconomics & Monetary Policy)',
      'بررسی تعامل نظام بانکی با تورم، رشد اقتصادی، نقدینگی (پایه پولی × ضریب فزاینده)، کسری بودجه دولت، نرخ ارز و ابزارهای سیاست پولی/اعتباری بانک مرکزی (عملیات بازار باز، دالان نرخ سود، ذخیره قانونی و کنترل کمی ترازنامه).',
      'کانال‌های انتقال سیاست پولی (نرخ بهره، نرخ ارز، اعتبار بانکی، قیمت دارایی‌ها و انتظارات تورمی) و تفاوت آن‌ها در اقتصادهای با تورم مزمن و بانک‌محور و محدودیت‌های ابزار اسلامی (IMF WP/15/120).',
      'قانون بانک مرکزی (۱۴۰۲ — هدف ثبات قیمت‌ها و نظارت بانکی) و گزارش‌های بازار باز/دالان ۱۴۰۴–۱۴۰۵ (گزارش جهش آبان ۱۴۰۵: کف ۱۷→۲۶٪، ریپو ۲۳→۳۲٪، سقف ۲۴→۳۴٪ و بین‌بانکی ۱۹ آذر ۱۴۰۵ = ۳۳.۹۱٪؛ **برچسب تأییدنشده در بولتن رسمی**).',
      'تحقیقات IMF (شامل WP/15/120)، BIS Annual Economic Report و فصلنامه پژوهشکده پولی و بانکی (نمایه علمی؛ غیرالزام‌آور حقوقی).',
      'تجزیه رشد نقدینگی (پایه پولی vs ضریب فزاینده)، محاسبه نرخ بهره واقعی (معادله فیشر)، نسبت اعتبار به تولید ناخالص داخلی (Credit-to-GDP Gap) و آزمون حساسیت تورم/ارز بر NPL بانک‌ها.',
      'ضریب فزاینده پولی: m = (c + 1) ÷ (c + rr + er)  ؛  M = m × MB\nمثال: نسبت اسکناس c=۰.۱۰، ذخیره قانونی rr=۰.۱۲، ذخیره اضافی er=۰.۰۳ → m = ۱.۱۰ ÷ ۰.۲۵ = ۴.۴.\nنرخ بهره واقعی (فیشر دقیق): r_real = [(1 + i) ÷ (1 + π)] − 1\nمثال: نرخ اسمی i=۳۲٪، تورم π=۴۰٪ → r_real ≈ −۵.۷٪ (نرخ واقعی منفی که تقاضای اعتبار را بالا می‌برد).',
      ['جمع‌آوری داده‌های رسمی سری زمانی بانک مرکزی و مرکز آمار (نقدینگی، پایه پولی، CPI، FX).','تحلیل موضع سیاست پولی (انقباضی/انبساطی) بر اساس نرخ واقعی و عملیات ریپو.','بررسی اثر محدودیت‌های اعتباری/تسهیلات تکلیفی بر نقدینگی و حاشیه سود بانک.','واردکردن سناریوهای کلان (رکود تورمی، شوک ارزی) در آزمون بحران (Stress Test) و بودجه.','ارائه گزارش کلان فصلی به ALCO و کمیته راهبردی هیأت‌مدیره.'],
      'واحد مطالعات اقتصادی/راهبردی، خزانه‌داری، ALCO، مدیریت ریسک (آزمون بحران کلان) و هیأت‌مدیره.',
      ['برنامه‌ریزی نرخ‌های تسهیلات/سپرده‌ها بر مبنای نرخ اسمی بدون توجه به نرخ واقعی فیشر و انتظارات تورمی.','اتکا به خبر غیررسمی برای پیش‌بینی تصمیمات سیاست پولی بدون پایش بولتن بانک مرکزی.'],
      'سلطه مالی (Fiscal Dominance)، رشد مطالبات غیرجاری در رکود تورمی، بی‌ثباتی نرخ ارز و ریسک توقف رشد دارایی تحت سقف کنترل ترازنامه.',
      'چالش‌های بانکداری اسلامی و سیاست پولی در IMF WP/15/120 و تحول ادعایی دالان نرخ سود ۱۴۰۴–۱۴۰۵ در ایران.',
      ['SRC-IR-OMO-1404-1405','SRC-IMF-WP15120','SRC-TEXTBOOK-MISHKIN','SRC-ACADEMIC-IRAN']),

    mk('E32','B32',['D12','D09'],
      'انواع مؤسسات اعتباری و تخصصی‌شدن بانک‌ها (ایران ۱۴۰۴ / مقایسه بین‌المللی)',
      'دسته‌بندی نهادی و مجوزی بانک‌ها و مؤسسات اعتباری بر اساس دامنه فعالیت، سطح سرمایه، ریسک مجاز و مأموریت اقتصادی در کنار مؤسسات مالی غیربانکی (لیزینگ، صرافی، پرداخت‌یار، شرکت‌های تأمین مالی).',
      'تناسب نظارتی (Proportionality Principle در بازل و BCP): الزامات سرمایه، حاکمیت و گزارشگری باید متناسب با اندازه، پیچیدگی و ریسک سیستمی نهاد (G-SIB vs محلی/قرض‌الحسنه) تنظیم شود.',
      'بند (الف) ماده ۹ قانون برنامه هفتم پیشرفت و مصوبات مرداد ۱۴۰۴ [گزیده جستجو]: **۶ نوع بانک**: ۱) جامع (۹۰۰ همت سرمایه) ۲) تجاری (۵۰۰ همت، ۲۱ نوع عملیات) ۳) تخصصی ۴) قرض‌الحسنه (۵۰ همت) ۵) توسعه‌ای ۶) مسکن. نیازمند پایش آیین‌نامه‌های اصلاحی سالانه.',
      'EU CRD6 Art. 21c (۳ خدمت هسته‌ای)، ISIC Rev.5 (گروه ۶۴ — ۶۴۲۱/۶۴۲۲، ۶۴۳۱–۶۴۳۳، ۶۴۹۲–۶۴۹۵) و NAICS 2022 (۵۲۲۱–۲۳) — مرجع مقایسه‌ای، غیرالزام‌آور در ایران.',
      'تحلیل شکاف سرمایه نسبت به آستانه نوع مجوز، نگاشت مجوز عملیات هر بانک به ۲۱ عملیات/عقود مجاز، و مقایسه نسبت تناسب ریسک (Risk Proportionality).',
      'شکاف سرمایه تطبیق نوع مجوز = حداقل سرمایه مصوب نوع بانک − سرمایه پرداخت‌شده/نظارتی فعلی\nمثال (صرفاً بر مبنای ارقام گزیده مرداد ۱۴۰۴): بانکی با سرمایه ۲۰۰ همت که قصد اخذ/حفظ مجوز تجاری ۵۰۰ همتی دارد → شکاف ۳۰۰ همت (قابل بررسی با آخرین مصوبه رسمی).',
      ['احراز آخرین نوع مجوز بانک نزد بانک مرکزی و سقف‌های سرمایه/عملیات مصوب.','تطبیق سبد محصولات و تعهدات واقعی بانک با محدوده مجوز قانونی (پرهیز از فعالیت فراتر از مجوز).','ارزیابی ریسک نهادهای غیربانکی هم‌گروه (لیزینگ، کارگزاری، صرافی، پرداخت‌یار).','تهیه برنامه افزایش سرمایه یا تغییر نوع مجوز و گزارش به هیأت عالی.','به‌روزرسانی شاخص‌های نظارتی بر اساس دسته نهادی.'],
      'هیأت‌مدیره، راهبردی، مالی/سرمایه، انطباق، مدیریت ریسک تلفیقی گروه و بانک مرکزی.',
      ['انجام فعالیت‌های تخصصی سرمایه‌گذاری/عملیات ارزی پیچیده توسط نهاد فاقد مجوز یا سرمایه کافی.','مخلوط‌کردن مقررات بانک تجاری با مؤسسه قرض‌الحسنه یا شرکت لیزینگ.'],
      'ریسک سلب مجوز یا محدودیت گسترش عملیات، کسر شدید سرمایه در صورت بازطبقه‌بندی و ریسک سرایت از شرکت‌های تابعه.',
      'تطبیق بند (الف) ماده ۹ برنامه هفتم ایران با تفکیک خدمات هسته‌ای ماده ۲۱c دستورالعمل CRD6 اروپا.',
      ['SRC-IR-PLAN7-TAXON','SRC-IR-CBI-ACT1402','SRC-EU-CRD6','SRC-ISIC-NACE'])
  ];

  // گزارش مستند به‌روزرسانی، تغییرات و تعارض‌های احرازشده
  const UPDATE_LOG = [
    { date:'۱۴۰۵/۰۹/۲۵', type:'ساخت پایه موتور دانش', status:'انجام‌شده', summary:'ایجاد ۴۸ منبع در ۱۲ دسته (۶ منبع متن/خلاصه خوانده‌شده، ۲۴ گزیده تأییدشده جستجو، ۶ منبع OCR داخلی m1، ۱۲ منبع فهرست‌شده مطالعه‌نشده) و ۳۲ مدخل ۱۵فیلدی پوشش‌دهنده ۳۱ شاخه + طبقه‌بندی بانک‌های ۱۴۰۴.', refs:['SRC-BIS-AI-2025','SRC-BIS-QIS-2026','SRC-BCBS-BCP40','SRC-BCBS-POR','SRC-BCBS-CG','SRC-IMF-WP15120'] },
    { date:'۱۴۰۵/۰۹/۲۵', type:'ثبت جایگزینی/نسخ', status:'فعال', summary:'دستورالعمل کنترل‌های داخلی بانک‌ها (۱۴۰۲/۱۲/۲۷) جایگزین بخشنامه منسوخ ۱۳۸۶/۰۳/۳۱ (مب/۱۱۷۲) ثبت شد.', refs:['SRC-IR-IC-1402'] },
    { date:'۱۴۰۵/۰۹/۲۵', type:'هشدار پیش‌نویس', status:'پیش‌نویس', summary:'دستورالعمل حدود وضعیت باز ارزی بهمن ۱۴۰۴ (۹ ماده/۳ تبصره) صراحتاً با برچسب DRF ثبت شد و از استناد به‌عنوان قانون جاری منع گردید.', refs:['SRC-IR-FX-DRAFT1404'] },
    { date:'۱۴۰۵/۰۹/۲۵', type:'تعارض/نیازمند تأیید رسمی', status:'باز', summary:'جهش دالان نرخ سود آبان ۱۴۰۵ (کف ۱۷→۲۶٪، ریپو ۲۳→۳۲٪، سقف ۲۴→۳۴٪، بین‌بانکی ۱۹ آذر ۳۳.۹۱٪) فقط از منابع خبری استخراج شده و نیازمند استعلام از بولتن رسمی بانک مرکزی است.', refs:['SRC-IR-OMO-1404-1405'] },
    { date:'۱۴۰۵/۰۹/۲۵', type:'اصلاح قانون', status:'فعال', summary:'تفاوت قانون صدور چک ۱۳۹۷ و اصلاح ۱۴۰۰/۰۲/۲۸ (حذف انقضای ۳ ساله و چک تضمین‌شده صیادی) ثبت شد؛ متن کامل تنقیح‌شده باید وارد شود.', refs:['SRC-IR-CHECK-1397-1400'] },
    { date:'۱۴۰۵/۰۹/۲۵', type:'به‌روزرسانی SCF و پرداخت', status:'فعال', summary:'ثبت بخشنامه ۰۵/۱۸۴۴۶۲ (۱۴۰۵/۰۷/۲۱ — الزام استعلام مؤدیان)، مصوبه ۴۸ام ۱۴۰۴/۰۸/۲۷، سقف‌های آبان ۱۴۰۵ پایا/ساتنا/پل و نظارت دوگانه پرداخت‌یارها ۱۴۰۴/۰۶/۰۸.', refs:['SRC-IR-SCF-1404-1405','SRC-IR-PAY-1405','SRC-IR-OB-PF-1404'] },
    { date:'۱۴۰۵/۰۹/۲۵', type:'شناسایی شکاف دانش', status:'باز', summary:'فقدان متن کامل قوانین پایه ایران (بدون ربا ۱۳۶۲، تجارت، مالیات، تنقیح پولی-بانکی ۱۳۵۱، بخشنامه ریسک اعتباری ۱۴۰۴/۰۹/۲۵، ضوابط امنیت سایبری، سند AI بانک مرکزی ایران) ثبت و اولویت‌بندی شد.', refs:['SRC-IR-USURYFREE-1362','SRC-IR-CRISK-1404','SRC-IR-AI-POLICY','SRC-IR-CYBER-UNREAD'] }
  ];

  // فهرست موضوعات ناقص/اولویت تکمیل برای گزارش‌های پیشرفت
  const KNOWN_GAPS = [
    { id:'G01', branch:'B30', title:'متن کامل و تنقیح‌شده قوانین پایه ایران (بدون ربا ۱۳۶۲، تجارت ۱۳۱۱، مالیات مستقیم/ارزش افزوده، پولی-بانکی ۱۳۵۱، چک ۱۴۰۰، AML ۱۳۹۷)', priority:'بسیار بالا' },
    { id:'G02', branch:'B14', title:'متن رسمی PDF بخشنامه ریسک اعتباری ۱۴۰۴/۰۹/۲۵ (۵۴ ماده) و آیین‌نامه‌های کفایت سرمایه/ذخیره/ذی‌نفع واحد از cbi.ir', priority:'بسیار بالا' },
    { id:'G03', branch:'B31', title:'تأیید رسمی دالان نرخ سود و عملیات بازار باز آبان-آذر ۱۴۰۵ از بولتن رسمی بانک مرکزی', priority:'بالا' },
    { id:'G04', branch:'B10', title:'پیگیری تصویب نهایی پیش‌نویس وضعیت باز ارزی بهمن ۱۴۰۴', priority:'بالا' },
    { id:'G05', branch:'B27', title:'احراز یا انتشار ضوابط رسمی هوش مصنوعی بانک مرکزی ایران و تکمیل چارچوب حاکمیت LLM', priority:'متوسط' },
    { id:'G06', branch:'B28', title:'ورود متن رسمی الزامات امنیت اطلاعات و پدافند سایبری نظام بانکی/شاپرک/افتا', priority:'بالا' },
    { id:'G07', branch:'B14', title:'مطالعه کامل فصول Basel Framework (CRE/MAR/OPE25/LCR/NSF) و باقی‌مانده چانک‌های BCP40 و QIS 2026', priority:'متوسط' },
    { id:'G08', branch:'B03', title:'ورود متن استانداردهای AAOIFI/IFSB و مصوبات جدید شورای فقهی بانک مرکزی', priority:'متوسط' },
    { id:'G09', branch:'B06', title:'مقالات دانشگاهی و کتاب‌های مرجع تخصصی (Mishkin, Hull, Saunders & Cornett, پژوهشکده پولی و بانکی)', priority:'متوسط' }
  ];

  const SRC_BY_ID = Object.fromEntries(SOURCES.map(s => [s.id, s]));
  const ENTRY_BY_BRANCH = Object.fromEntries(ENTRIES.map(e => [e.branch, e]));

  function computeCoverage(){
    const rows = T.BRANCHES.map(b => {
      const entry = ENTRY_BY_BRANCH[b.id];
      const srcIds = entry ? entry.sources : [];
      const srcs = srcIds.map(id => SRC_BY_ID[id]).filter(Boolean);
      const read_sources = srcs.filter(s => s.read_level === 'fetched_full_or_summary' || s.read_level === 'internal_kbt_ocr').length;
      const excerpt_sources = srcs.filter(s => s.read_level === 'verified_search_excerpt').length;
      const unread_sources = srcs.filter(s => s.read_level === 'catalog_reference_unread').length;
      const valid_current = srcs.filter(s => s.legal_status === 'CUR' || s.legal_status === 'AMD' || s.legal_status === 'EDU').length;
      const review_needed = srcs.filter(s => s.legal_status === 'DRF' || s.legal_status === 'UNK' || s.legal_status === 'BNK_INT' || s.read_level === 'catalog_reference_unread' || s.read_level === 'verified_search_excerpt').length;
      const gaps = KNOWN_GAPS.filter(g => g.branch === b.id).map(g => g.title);
      // محاسبه صادقانه سطح اطمینان (فقط بر اساس مطالعه واقعی و وضعیت حقوقی)
      let confidence = 'بسیار پایین';
      let score = 0;
      if(read_sources >= 2) { confidence = 'بالا (نسبی — با لحاظ شکاف متن‌های ایران)'; score = 80; }
      else if(read_sources === 1 && excerpt_sources >= 1) { confidence = 'متوسط'; score = 62; }
      else if(read_sources === 1) { confidence = 'متوسط-پایین'; score = 50; }
      else if(excerpt_sources >= 2) { confidence = 'متوسط-پایین (مبتنی بر گزیده جستجو)'; score = 45; }
      else if(excerpt_sources === 1) { confidence = 'پایین'; score = 30; }
      else { confidence = 'بسیار پایین'; score = 15; }
      // اگر منبع اصلی UNK یا DRF در این شاخه باشد سقف اطمینان را تعدیل می‌کنیم
      if(srcs.some(s => s.legal_status === 'UNK' || s.legal_status === 'DRF')) score = Math.max(15, score - 8);
      return {
        branch_id: b.id, title: b.title, en: b.en,
        has_entry: !!entry,
        fields_complete: entry ? 15 : 0,
        identified_sources: srcs.length,
        read_sources,
        excerpt_sources,
        unread_sources,
        valid_current_sources: valid_current,
        review_needed_sources: review_needed,
        incomplete_topics: gaps,
        confidence,
        confidence_score: score
      };
    });
    const summary = {
      total_branches: rows.length,
      total_entries: ENTRIES.length,
      total_sources: SOURCES.length,
      fetched_full_or_summary: SOURCES.filter(s => s.read_level === 'fetched_full_or_summary').length,
      verified_search_excerpt: SOURCES.filter(s => s.read_level === 'verified_search_excerpt').length,
      internal_kbt_ocr: SOURCES.filter(s => s.read_level === 'internal_kbt_ocr').length,
      catalog_reference_unread: SOURCES.filter(s => s.read_level === 'catalog_reference_unread').length,
      draft_or_unk_sources: SOURCES.filter(s => s.legal_status === 'DRF' || s.legal_status === 'UNK').length,
      avg_confidence_score: Math.round(rows.reduce((a, r) => a + r.confidence_score, 0) / rows.length),
      review_date: REVIEW_DATE
    };
    return { summary, rows, gaps: KNOWN_GAPS };
  }

  function docToText(doc, kbt){
    const parts = [];
    if(doc && doc.summary) parts.push(doc.summary);
    if(doc && Array.isArray(doc.points) && doc.points.length) parts.push(doc.points.join('\n'));
    if(doc && typeof doc.text === 'string' && doc.text.trim()) parts.push(doc.text);
    const kv = kbt && doc && kbt[doc.id];
    if(typeof kv === 'string') parts.push(kv);
    else if(kv && Array.isArray(kv.p)){
      for(const pair of kv.p){
        if(Array.isArray(pair) && pair.length >= 2) parts.push(`----- صفحه ${pair[0]} -----\n${pair[1]}`);
      }
    }
    return parts.join('\n');
  }

  const EXTRA_STOP = new Set(['در','به','از','با','را','که','و','یا','است','نیست','چند','چیست','آیا','چگونه','این','آن','های','ها','برای','تا','بر','یک','هم','شد','شود','باید','مورد','دارد','کن','کنید','بده','چه','درصد','سقف','جدید','پیش','نویس']);
  function scoreTextMatch(queryTokens, haystack){
    const nh = N.normalize(haystack || '');
    if(!nh) return 0;
    let s = 0;
    for(const tk of queryTokens){
      if(tk.length < 2) continue;
      if((N.STOPWORDS && N.STOPWORDS.has(tk)) || EXTRA_STOP.has(tk)) continue;
      if(N.hasWord(nh, tk)) s += 5;
      else if(tk.length >= 4 && nh.includes(tk)) s += 2;
    }
    return s;
  }

  function answerQuery(query, opts){
    opts = opts || {};
    const q = String(query || '').trim();
    if(!q) return { empty: true };
    const qNorm = N.normalize(q);
    const qTokens = N.tokens(q).filter(t => t.length >= 2 && !(N.STOPWORDS && N.STOPWORDS.has(t)) && !EXTRA_STOP.has(t));
    const isCalc = /محاسبه|فرمول|چطور|چگونه\s*محاسب|نسبت|raroc|ftp|lcr|nsfr|var|dscr|ltv|el\b|ecl|قسط|سود\s*مؤثر|کارمزد|مثال\s*عددی|تبدیل|ضریب/.test(qNorm);
    const isExec = /مراحل|فرایند|چگونه|اقدام|اجرا|مدارک|گام\s*ها|رویه|چک\s*لیست|صدور|افتتاح|گشایش|ابطال/.test(qNorm);

    // ۱. طبقه‌بندی سؤال با موتور ۱۲بعدی
    const cls = T.classify(q, q);
    const domIds = new Set([...cls.primary, ...cls.secondary].map(x => x.id));

    // ۲. جستجو در ۳۲ مدخل دانشنامه
    const matchedEntries = ENTRIES.map(e => {
      let sc = 0;
      sc += scoreTextMatch(qTokens, e.title) * 3;
      sc += scoreTextMatch(qTokens, e.definition + ' ' + e.theory + ' ' + e.laws_iran + ' ' + e.formulas + ' ' + e.cases);
      if(e.domains.some(d => domIds.has(d))) sc += 8;
      // تطابق مستقیم عبارات تخصصی رایج
      if(/وضعیت\s*باز\s*ارزی/.test(qNorm) && e.id === 'E10') sc += 30;
      if(/(پایا|ساتنا|\bپل\b|چک|صیاد)/.test(qNorm) && e.id === 'E22') sc += 30;
      if(/(گام|برات|زنجیره\s*تامین|مؤدیان|مودیان|scf)/.test(qNorm) && e.id === 'E25') sc += 30;
      if(/(هوش\s*مصنوعی|ai\b|llm|مدل\s*زبانی)/.test(qNorm) && e.id === 'E27') sc += 30;
      if(/(ftp|raroc|eva|بهای\s*تمام|سودآوری\s*شعب)/.test(qNorm) && e.id === 'E18') sc += 30;
      if(/(کنترل\s*داخلی|حاکمیت\s*شرکتی|هیأت\s*مدیره|هیات\s*مدیره)/.test(qNorm) && e.id === 'E29') sc += 26;
      if(/(دالان|بازار\s*باز|ریپو|تابا|بین\s*بانکی)/.test(qNorm) && e.id === 'E31') sc += 26;
      if(/(پولشویی|پول\s*شویی|aml|cft|fatf|ubo)/.test(qNorm) && e.id === 'E15') sc += 30;
      if(/(ضمانت\s*نامه|urdg)/.test(qNorm) && e.id === 'E08') sc += 28;
      if(/(اعتبار\s*اسنادی|ucp|lc\b)/.test(qNorm) && e.id === 'E09') sc += 28;
      if(/(لوله|بازل|basel|کفایت\s*سرمایه|rwa|cet1|lcr|nsfr)/.test(qNorm) && e.id === 'E14') sc += 22;
      if(/(بانکداری\s*باز|api|پرداخت\s*یار|پل\s*پی)/.test(qNorm) && e.id === 'E24') sc += 28;
      if(/(تاب\s*آوری|سایبری|بخش\s*فناوری|dora)/.test(qNorm) && e.id === 'E28') sc += 28;
      if(/(بانک\s*جامع|بانک\s*تجاری|قرض\s*الحسنه|همت|برنامه\s*هفتم|تخصصی\s*شدن)/.test(qNorm) && e.id === 'E32') sc += 30;
      if(/(اسلامی|بدون\s*ربا|مرابحه|مشارکت|شرعی|aaoifi|ifsb)/.test(qNorm) && e.id === 'E03') sc += 26;
      return { entry: e, score: sc };
    }).filter(x => x.score >= 8).sort((a, b) => b.score - a.score).slice(0, 3);

    // ۳. جستجو در ۴۸ منبع رسمی و داخلی
    const matchedSources = SOURCES.map(s => {
      let sc = scoreTextMatch(qTokens, s.title + ' ' + s.key_terms.join(' ') + ' ' + s.requirements);
      for(const me of matchedEntries) if(me.entry.sources.includes(s.id)) sc += 14;
      return { src: s, score: sc };
    }).filter(x => x.score >= 10).sort((a, b) => b.score - a.score).slice(0, 6);

    // ۴. جستجو در اسناد واقعی OCR داخل برنامه (DOC_BASE + KBT) در صورت وجود در مرورگر
    const internalHits = [];
    const docBase = Array.isArray(opts.docBase) ? opts.docBase : (Array.isArray(root.DOC_BASE) ? root.DOC_BASE : []);
    const kbt = opts.kbt || root.KBT || {};
    if(docBase.length && qTokens.length){
      for(const doc of docBase){
        const txt = docToText(doc, kbt);
        if(!txt) continue;
        const sc = scoreTextMatch(qTokens, (doc.title || '') + ' ' + txt.slice(0, 12000));
        if(sc >= 8){
          const normLines = txt.split('\n');
          const hitLine = normLines.find(l => qTokens.some(tk => tk.length >= 3 && N.hasWord(N.normalize(l), tk))) || '';
          internalHits.push({
            id: doc.id, title: doc.title || doc.id, no: doc.no || '', date: doc.date || '',
            score: sc,
            scope: 'داخلی بانک شهر (DOC_BASE/KBT — قابل تعمیم به کل نظام بانکی نیست)',
            snippet: String(hitLine).replace(/\s+/g, ' ').trim().slice(0, 260)
          });
        }
      }
      internalHits.sort((a, b) => b.score - a.score);
    }

    // ۵. بررسی اعتبار/پیش‌نویس/تعارض/شکاف دانش
    const warnings = [];
    const srcUsed = matchedSources.map(x => x.src);
    if(srcUsed.some(s => s.legal_status === 'DRF')){
      warnings.push('هشدار پیش‌نویس: حداقل یکی از منابع مرتبط (مانند حدود وضعیت باز ارزی بهمن ۱۴۰۴) هنوز در وضعیت «پیش‌نویس» است و نباید به‌عنوان مقررات لازم‌الاجرای نهایی تلقی شود.');
    }
    if(srcUsed.some(s => s.legal_status === 'UNK')){
      warnings.push('هشدار احراز نسخه رسمی: حداقل یک منبع مرتبط دارای برچسب «نیازمند تأیید نسخه رسمی / بولتن بانک مرکزی» است (مانند اخبار دالان ۱۴۰۵ یا نمایه ثانویه بخشنامه ریسک اعتباری).');
    }
    if(srcUsed.some(s => s.legal_status === 'BNK_INT') || internalHits.length){
      warnings.push('تفکیک قلمرو: اسناد مخزن m1 عمدتاً بخشنامه‌های «داخلی بانک شهر» هستند و نباید با قوانین یا بخشنامه‌های کشوری بانک مرکزی اشتباه گرفته شوند.');
    }
    if(srcUsed.some(s => s.legal_status === 'EDU')){
      warnings.push('جایگاه حقوقی استاندارد بین‌المللی: استانداردهای BIS/BCBS/IFRS/FATF/ICC/AAOIFI/IFSB به‌طور خودکار در ایران قانون لازم‌الاجرا نیستند.');
    }
    if(srcUsed.some(s => s.read_level === 'catalog_reference_unread')){
      warnings.push('محدودیت مطالعه: برخی قوانین/کتاب‌های مرجع مرتبط صرفاً در فهرست منابع ثبت شده‌اند و متن کامل آن‌ها هنوز به موتور وارد نشده است؛ از جعل یا حدس‌زدن شماره ماده خودداری می‌شود.');
    }

    // ۶. تفکیک صریح فکت / تحلیل تخصصی / توصیه عملیاتی
    const facts = [];
    const analysis = [];
    const recommendations = [];
    const formulas = [];
    const steps = [];
    const gaps = [];

    if(!matchedEntries.length){
      gaps.push('برای این سؤال دقیق مدخل یا منبع تأییدشده کافی در پایگاه دانش آفلاین یافت نشد. طبق استاندارد ۱۰بندی، این سیستم از ساختن یا حدس‌زدن قانون، شماره بخشنامه یا عدد خودداری می‌کند.');
      recommendations.push('سؤال را با کلیدواژه تخصصی بانکی بازنویسی کنید، یا متن رسمی بخشنامه/PDF مربوطه را در بخش «واردکردن بسته به‌روزرسانی» بارگذاری نمایید.');
    } else {
      for(const { entry: e } of matchedEntries.slice(0, 2)){
        facts.push(`[${e.id} — ${e.title}] تعریف مستند: ${e.definition}`);
        facts.push(`چارچوب ایران (مستند در پایگاه): ${e.laws_iran}`);
        facts.push(`استاندارد بین‌المللی (مقایسه‌ای/غیرالزام‌آور خودکار): ${e.intl_standards}`);
        analysis.push(`مبنای تحلیلی (${e.title}): ${e.theory} | ریسک‌ها و محدودیت‌های کلیدی: ${e.risks}`);
        recommendations.push(`کنترل خطاهای رایج (${e.title}): از این موارد پرهیز کنید ← ${e.errors.join('؛ ')}`);
        if(isCalc || e.formulas) formulas.push({ title: e.title, text: e.formulas });
        if(isExec || e.steps.length) steps.push({ title: e.title, items: e.steps });
        for(const g of KNOWN_GAPS.filter(x => x.branch === e.branch)) gaps.push(`${g.title} [اولویت: ${g.priority}]`);
      }
      if(internalHits.length){
        facts.push(`یافته اسناد داخلی m1: ${internalHits.slice(0, 2).map(h => `${h.title}${h.no ? ' (ش:'+h.no+')' : ''}`).join(' | ')} — صرفاً داخلی بانک شهر.`);
      }
      recommendations.push('پیش از اقدام اجرایی، حقوقی یا پاسخ رسمی به مشتری/ناظر، تاریخ آخرین ابلاغیه و متن تنقیح‌شده رسمی (cbi.ir / روزنامه رسمی) را کنترل کنید.');
    }

    // ارزیابی صادقانه سطح اطمینان پاسخ
    const readCount = srcUsed.filter(s => s.read_level === 'fetched_full_or_summary' || s.read_level === 'internal_kbt_ocr').length;
    const excerptCount = srcUsed.filter(s => s.read_level === 'verified_search_excerpt').length;
    let confidence = 'بسیار پایین (عدم کفایت اطلاعات تأییدشده)';
    if(matchedEntries.length && readCount >= 2) confidence = 'بالای نسبی (مبتنی بر منابع مطالعه‌شده و مشروط به هشدارهای قلمرو)';
    else if(matchedEntries.length && readCount === 1) confidence = 'متوسط (ترکیب منبع مطالعه‌شده و گزیده جستجو)';
    else if(matchedEntries.length && excerptCount >= 1) confidence = 'متوسط-پایین (عمدتاً بر مبنای گزیده جستجو — متن کامل PDF بررسی نشده)';

    return {
      query: q,
      reviewed_at: REVIEW_DATE,
      classification: {
        primary: cls.primary,
        secondary: cls.secondary,
        facets: cls.facets,
        canonical: T.canonicalCode(cls)
      },
      matched_entries: matchedEntries.map(x => x.entry),
      warnings,
      facts,
      analysis,
      recommendations,
      formulas: isCalc ? formulas : formulas.slice(0, 1),
      steps: isExec ? steps : steps.slice(0, 1),
      citations: srcUsed.map(s => ({
        id: s.id, title: s.title, issuer: s.issuer, pub_date: s.pub_date, effective_date: s.effective_date,
        read_level: s.read_level, read_label: READ_LABELS[s.read_level],
        legal_status: s.legal_status, legal_label: LEGAL_LABELS[s.legal_status],
        citation: s.citation
      })),
      internal_hits: internalHits.slice(0, 4),
      gaps: [...new Set(gaps)],
      confidence,
      no_fabrication_note: 'این موتور هیچ شماره بخشنامه، ماده قانونی، تاریخ ابلاغ یا آماری را خارج از منابع ثبت‌شده تولید نمی‌کند.'
    };
  }

  // امکان افزودن بسته دانش (JSON Update Pack) با اعتبارسنجی نسخه و ثبت در لاگ
  function importUpdatePack(pack){
    if(!pack || typeof pack !== 'object') throw new Error('ساختار بسته JSON نامعتبر است.');
    let addedSources = 0, updatedSources = 0, addedEntries = 0, addedLogs = 0;
    const now = new Date().toISOString().slice(0, 10);
    if(Array.isArray(pack.sources)){
      for(const s of pack.sources){
        if(!s || !s.id || !s.title || !s.read_level) continue;
        const idx = SOURCES.findIndex(x => x.id === s.id);
        if(idx >= 0){ SOURCES[idx] = Object.assign({}, SOURCES[idx], s); SRC_BY_ID[s.id] = SOURCES[idx]; updatedSources++; }
        else { SOURCES.push(s); SRC_BY_ID[s.id] = s; addedSources++; }
      }
    }
    if(Array.isArray(pack.entries)){
      for(const e of pack.entries){
        if(!e || !e.id || !e.branch || !e.title) continue;
        const idx = ENTRIES.findIndex(x => x.id === e.id);
        if(idx >= 0){ ENTRIES[idx] = Object.assign({}, ENTRIES[idx], e); ENTRY_BY_BRANCH[e.branch] = ENTRIES[idx]; }
        else { ENTRIES.push(e); ENTRY_BY_BRANCH[e.branch] = e; addedEntries++; }
      }
    }
    if(Array.isArray(pack.logs)){
      for(const l of pack.logs){
        if(l && l.summary){ UPDATE_LOG.unshift(l); addedLogs++; }
      }
    }
    UPDATE_LOG.unshift({
      date: now, type: 'ورود بسته به‌روزرسانی', status: 'ثبت‌شده',
      summary: `ورود بسته JSON: +${addedSources} منبع جدید، ${updatedSources} به‌روزرسانی منبع، +${addedEntries} مدخل، +${addedLogs} رکورد لاگ.`,
      refs: (pack.sources || []).slice(0, 6).map(x => x.id).filter(Boolean)
    });
    return { addedSources, updatedSources, addedEntries, addedLogs };
  }

  const api = {
    version: '1.0.0',
    REVIEW_DATE,
    READ_LABELS,
    LEGAL_LABELS,
    SOURCE_CATEGORIES,
    SOURCES,
    ENTRIES,
    UPDATE_LOG,
    KNOWN_GAPS,
    computeCoverage,
    answerQuery,
    importUpdatePack,
    docToText,
    getSource: id => SRC_BY_ID[id] || null,
    getEntryByBranch: bid => ENTRY_BY_BRANCH[bid] || null
  };

  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BankingKB = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
