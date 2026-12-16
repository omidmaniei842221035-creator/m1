/* تاکسونومی حرفه‌ای ۱۲بُعدی علوم بانکی (D01–D12 / ۸۰ زیرحوزه) و موتور طبقه‌بندی دوآستانه‌ای — آفلاین */
(function(root){
  'use strict';
  const N = root.FaNorm || (typeof require === 'function' ? require('./fa_norm.js') : null);
  if(!N) throw new Error('FaNorm required before BankingTaxonomyV2');
  const RE_CACHE = new Map();

  const DOMAINS = [
    {
      id:'D01', title:'تجهیز منابع و سپرده‌گذاری', en:'Deposits & Funding', color:'#0E7490',
      legacy:['deposit'],
      subdomains:[
        ['D01.01','حساب‌های قرض‌الحسنه جاری و دسته چک'],
        ['D01.02','سپرده‌های پس‌انداز قرض‌الحسنه'],
        ['D01.03','سپرده‌های سرمایه‌گذاری کوتاه‌مدت و بلندمدت'],
        ['D01.04','گواهی سپرده عام و خاص'],
        ['D01.05','حساب‌های تجاری، غیرتجاری و حساب‌های خاص'],
        ['D01.06','طرح‌های منابعی، معدل‌گیری و بازاریابی ارجاعی']
      ],
      terms:['افتتاح حساب','سپرده بانکی','سپرده سرمایه گذاری','سپرده قرض الحسنه','حساب جاری','حساب سپرده','سپرده کوتاه مدت','سپرده بلند مدت','میانگین سپرده','معدل سپرده','گواهی سپرده','حساب تجاری','حساب غیرتجاری','تجهیز منابع','جذب منابع','همدلی شهر','مروارید شهر','بازاریابی ارجاعی','deposit','term deposit','current account'],
      exclude:['فهرست صاحبان مشاغل']
    },
    {
      id:'D02', title:'اعتبارات، تسهیلات و تأمین مالی', en:'Lending & Financing', color:'#A50F1E',
      legacy:['loan','credit','authority','collateral','npl','social','green','gam'],
      subdomains:[
        ['D02.01','تسهیلات خرد و مصرفی'],
        ['D02.02','تسهیلات مسکن و ساختمان'],
        ['D02.03','تسهیلات سرمایه در گردش بنگاه‌ها'],
        ['D02.04','تسهیلات سرمایه ثابت و تأمین مالی پروژه'],
        ['D02.05','تأمین مالی زنجیره تأمین (گام، فاکتورینگ، برات الکترونیکی)'],
        ['D02.06','تنزیل اسناد تجاری و خرید دین'],
        ['D02.07','لیزینگ و اجاره به شرط تملیک'],
        ['D02.08','تسهیلات تکلیفی و حمایتی'],
        ['D02.09','تسهیلات مشارکتی و عقود اسلامی'],
        ['D02.10','اعتبارسنجی، امتیازدهی و رتبه‌بندی داخلی'],
        ['D02.11','حدود اختیارات و ارکان اعتباری و سندیکاسیون'],
        ['D02.12','مدیریت وثایق، تضامین، ضامن و ترهین'],
        ['D02.13','پایش، استمهال، امهال، مطالبات غیرجاری و وصول']
      ],
      terms:['تسهیلات','اعطای تسهیلات','تسهیلات خرد','فروش اقساطی','مرابحه','مشارکت مدنی','مشارکت حقوقی','مضاربه','جعاله','خرید دین','سلف','استصناع','اجاره به شرط تملیک','لیزینگ','قرض الحسنه','سرمایه در گردش','سرمایه ثابت','تامین مالی پروژه','اوراق گام','گواهی اعتبار مولد','فاکتورینگ','پذیرش مطالبات قراردادی','برات الکترونیکی','برات کارت','زنجیره تامین','اعتبارسنجی','امتیاز اعتباری','رتبه اعتباری','ارزندگی مشتری','حدود اختیارات','ارکان اعتباری','رکن اعتباری','کمیته اعتباری','سقف اعتباری','حد اعتباری','وثیقه','وثایق','توثیق','ترهین','تضامین','ضامن','مطالبات غیرجاری','مطالبات معوق','استمهال','امهال','وصول مطالبات','سررسید گذشته','مشکوک الوصول','تسهیلات تکلیفی','وام ازدواج','فرزندآوری','تسهیلات مسکن','وام','بازپرداخت','بسته اعتباری','طرح فعالان اقتصادی','credit','loan','factoring','supply chain finance'],
      exclude:[]
    },
    {
      id:'D03', title:'تعهدات، ضمانت‌نامه‌ها و تأمین مالی تجارت', en:'Commitments & Trade Finance', color:'#5B3A8E',
      legacy:['lc','guarantee','trade'],
      subdomains:[
        ['D03.01','ضمانت‌نامه‌های بانکی ریالی'],
        ['D03.02','ضمانت‌نامه‌های ارزی و متقابل (URDG 758)'],
        ['D03.03','اعتبارات اسنادی داخلی ریالی'],
        ['D03.04','اعتبارات اسنادی بین‌المللی (UCP 600) و Standby LC'],
        ['D03.05','بروات اسنادی و وصولی‌های تجاری (URC 522)'],
        ['D03.06','فاینانس، ریفاینانس، فورفیتینگ و تعهدات صادرات/واردات'],
        ['D03.07','چرخه عمر تعهدات (ابطال، تمدید، انتقال، مطالبه)']
      ],
      terms:['ضمانت نامه','ضمانتنامه','ضمانت خواه','ذی نفع ضمانت نامه','ضمانت نامه تعهد پرداخت','حسن انجام کار','پیش پرداخت','شرکت در مناقصه','ابطال ضمانت نامه','اعتبار اسنادی','اعتبارات اسنادی','گشایش اعتبار اسنادی','برات اسنادی','اسناد حمل','ثبت سفارش','فاینانس','ریفاینانس','فورفیتینگ','تامین مالی تجارت','تامین مالی صادرات','بازگشت ارز','واردات کالا','صادرات کالا','ucp 600','urdg 758','isp98','urc 522','letter of credit','demand guarantee','standby','trade finance'],
      exclude:[]
    },
    {
      id:'D04', title:'پرداخت‌ها، تسویه، کارت و اسناد تجاری', en:'Payments, Cards & Instruments', color:'#C2410C',
      legacy:['check','payments','cards'],
      subdomains:[
        ['D04.01','انتقال وجه و حواله‌های داخلی (پایا، ساتنا، پل)'],
        ['D04.02','تسویه و پایاپای بین‌بانکی و سوئیچ‌ها (شتاب، شاپرک)'],
        ['D04.03','چک، صیاد، چکاوک، چک الکترونیک و چک تضمین‌شده'],
        ['D04.04','صدور و مدیریت کارت (نقدی، اعتباری، رفاهی، شرکتی)'],
        ['D04.05','پذیرندگی، POS، IPG و پرداخت‌یارها'],
        ['D04.06','کیف پول و پول الکترونیکی']
      ],
      terms:['پایا','ساتنا','پل','سحاب','شتاب','شاپرک','شاب','پل پی','انتقال وجه','حواله ریالی','تسویه بین بانکی','تسویه ناخالص آنی','اتاق پایاپای','چک برگشتی','چک صیادی','سامانه صیاد','چکاوک','چک تضمین شده','دسته چک','چک الکترونیک','رفع سوء اثر','کارت بانکی','کارت اعتباری','کارت رفاهی','کارت نقدی','پایانه فروش','کارتخوان','درگاه پرداخت','پذیرنده بانکی','پرداخت یار','کیف پول','پول الکترونیکی','شبا','iban','pos','ipg','card','payment','clearing','settlement'],
      exclude:[]
    },
    {
      id:'D05', title:'خزانه‌داری، بازار پول، ارز و کارگزاری', en:'Treasury, FX & Correspondent Banking', color:'#1D4ED8',
      legacy:['fx','correspondent','treasury','cash'],
      subdomains:[
        ['D05.01','نقدینگی، بازار بین‌بانکی، عملیات بازار باز و ریپو'],
        ['D05.02','مدیریت دارایی و بدهی (ALM)، IRRBB و ذخیره قانونی'],
        ['D05.03','معاملات و عملیات ارزی و وضعیت باز ارزی'],
        ['D05.04','بانکداری کارگزاری برون‌مرزی (نوسترو/وسترو/CBDDQ)'],
        ['D05.05','پیام‌رسانی مالی امن بین‌المللی (SWIFT / ISO 20022)'],
        ['D05.06','خزانه اسکناس، مسکوک، خودپرداز و وجه نقد']
      ],
      terms:['خزانه داری','بازار بین بانکی','بازار پول','عملیات بازار باز','توافق بازخرید','ریپو','دالان نرخ سود','اعتبارگیری قاعده مند','سپرده قانونی','تابا','مدیریت نقدینگی','مدیریت دارایی و بدهی','alm','irrbb','نرخ سود دفتر بانکی','وضعیت باز ارزی','عملیات ارزی','حواله ارزی','سپرده ارزی','تسهیلات ارزی','تامین ارز','رفع تعهد ارزی','نرخ ارز','معاملات ارزی','بانک کارگزار','بانکداری کارگزاری','نوسترو','وسترو','سوئیفت','swift','iso 20022','cbpr','اسکناس','مسکوک','صندوق شعبه','correspondent banking','treasury','repo','foreign exchange'],
      exclude:['صرافی','فهرست صاحبان مشاغل','گروه اول','گروه دوم','گروه سوم']
    },
    {
      id:'D06', title:'بانکداری سرمایه‌گذاری، بازار سرمایه و مدیریت دارایی', en:'Investment Banking & Wealth Management', color:'#7C3AED',
      legacy:['investment'],
      subdomains:[
        ['D06.01','انتشار، پذیره‌نویسی و اوراق بدهی/صکوک'],
        ['D06.02','ضمانت صکوک و خدمات عاملیت و نگهداری (Custody)'],
        ['D06.03','سرمایه‌گذاری مستقیم، شرکت‌داری و مدیریت سهام'],
        ['D06.04','مدیریت پرتفوی، صندوق‌ها و مشاوره ثروت'],
        ['D06.05','بانکداری خصوصی (Private Banking)'],
        ['D06.06','مشاوره مالی شرکتی (M&A / ساختار سرمایه) و کارگزاری']
      ],
      terms:['سرمایه گذاری بانک','اوراق بهادار','اوراق مشارکت','صکوک','ضمانت صکوک','صندوق سرمایه گذاری','پذیره نویسی','تعهد پذیره نویسی','بازار سرمایه','بورس','سند خزانه','مدیریت دارایی','مدیریت پرتفوی','مدیریت ثروت','بانکداری خصوصی','ادغام و تملک','کارگزاری بورس','sukuk','custody','asset management','wealth management','underwriting','private banking','m&a'],
      exclude:[]
    },
    {
      id:'D07', title:'بانکداری دیجیتال، کانال‌ها، بانکداری باز و نوآوری', en:'Digital, Open Banking & FinTech', color:'#0F766E',
      legacy:['digital'],
      subdomains:[
        ['D07.01','اینترنت‌بانک، همراه‌بانک، نئوبانک و واحد دیجیتال'],
        ['D07.02','احراز هویت غیرحضوری، امضای دیجیتال و قرارداد الکترونیکی'],
        ['D07.03','بانکداری باز (Open Banking / API) و رضایت مشتری'],
        ['D07.04','بانکداری به‌عنوان سرویس (BaaS)، فین‌تک و تسهیلات‌یار'],
        ['D07.05','دارایی‌های دیجیتال، توکنایزیشن و CBDC / ریال دیجیتال']
      ],
      terms:['بانکداری الکترونیک','بانکداری دیجیتال','اینترنت بانک','همراه بانک','موبایل بانک','نئوبانک','واحد دیجیتال','بانکداری غیرحضوری','احراز هویت غیرحضوری','امضای دیجیتال','قرارداد الکترونیکی','بانکداری باز','api بانکی','سندباکس','فین تک','تسهیلات یار','baas','embedded finance','open banking','psd2','psd3','cbdc','ریال دیجیتال','توکن','دارایی مجازی','vasp','اپلیکیشن بانکی'],
      exclude:[]
    },
    {
      id:'D08', title:'بازاریابی، خدمات مشتریان، عملیات شعب و امانات', en:'Marketing, Customer & Branch Operations', color:'#B45309',
      legacy:['ops'],
      subdomains:[
        ['D08.01','بازاریابی بانکی، طراحی محصول، کمپین و CRM'],
        ['D08.02','عملیات شعب، افتتاح/بستن حساب و خدمات مشتری'],
        ['D08.03','امور اداری-حقوقی حساب (وکالت، فوت، مسدودی، حساب راکد)'],
        ['D08.04','صندوق امانات و نگهداری اسناد/اشیای ارزشمند'],
        ['D08.05','مدیریت شکایات، حمایت از مصرف‌کننده و شفافیت قیمت']
      ],
      terms:['بازاریابی بانکی','بازاریابی ارجاعی','مدیریت ارتباط با مشتری','crm','تجربه مشتری','طراحی محصول','عملیات شعب','خدمات شعب','خدمات مشتریان','وکالت بانکی','فوت صاحب حساب','حساب راکد','مسدودی حساب','صندوق امانات','شکایات مشتریان','حمایت از مصرف کننده','بخش بندی مشتریان','وفاداری مشتری','safe custody','customer service','branch operations','consumer protection'],
      exclude:[]
    },
    {
      id:'D09', title:'مدیریت ریسک، سرمایه و تاب‌آوری عملیاتی', en:'Enterprise Risk, Capital & Resilience', color:'#B91C1C',
      legacy:['risk','large'],
      subdomains:[
        ['D09.01','حاکمیت ریسک و اشتهای ریسک (Risk Appetite)'],
        ['D09.02','ریسک اعتباری، تمرکز، ذی‌نفع واحد و اشخاص مرتبط'],
        ['D09.03','ریسک بازار، نقدینگی و ریسک کشور/انتقال'],
        ['D09.04','ریسک عملیاتی و پایگاه رویدادهای زیان'],
        ['D09.05','ریسک مدل و اعتبارسنجی مدل‌های کمی و هوش مصنوعی'],
        ['D09.06','کفایت سرمایه، اهرم، ICAAP/ILAAP و آزمون بحران'],
        ['D09.07','تاب‌آوری عملیاتی، تداوم کسب‌وکار (BCP/DR) و ریسک شخص ثالث']
      ],
      terms:['مدیریت ریسک','ریسک اعتباری','ریسک بازار','ریسک نقدینگی','ریسک عملیاتی','ریسک تمرکز','ریسک کشور','ریسک شهرت','ریسک راهبردی','ریسک مدل','اشتهای ریسک','کفایت سرمایه','نسبت کفایت سرمایه','اهرم','دارایی موزون به ریسک','rwa','cet1','lcr','nsfr','آزمون بحران','آزمون تنش','تحلیل سناریو','icaap','ilaap','تسهیلات کلان','تعهدات کلان','ذی نفع واحد','ذینفع واحد','اشخاص مرتبط','تاب آوری عملیاتی','تداوم کسب و کار','بازیابی بحران','شخص ثالث','زیان اعتباری مورد انتظار','var','stress test','operational resilience','basel','bcbs','dora'],
      exclude:[]
    },
    {
      id:'D10', title:'انطباق، جرائم مالی، تحریم و حریم خصوصی', en:'Compliance, Financial Crime & Privacy', color:'#9F1239',
      legacy:['aml','kyc','compliance'],
      subdomains:[
        ['D10.01','شناخت مشتری (KYC/CDD/EDD) و مالک ذی‌نفع واقعی (UBO)'],
        ['D10.02','مبارزه با پول‌شویی، تأمین مالی تروریسم و سلاح (AML/CFT/CPF)'],
        ['D10.03','پایش تراکنش‌ها، گزارش عملیات مشکوک (STR) و Travel Rule'],
        ['D10.04','انطباق با تحریم‌ها و غربالگری فهرست‌های محدودیت'],
        ['D10.05','واحد تطبیق، ریسک عدم انطباق و ارتباط با نهاد ناظر'],
        ['D10.06','محرمانگی بانکی، حریم خصوصی و حفاظت از داده']
      ],
      terms:['مبارزه با پولشویی','پول شویی','پولشویی','تامین مالی تروریسم','گزارش عملیات مشکوک','معامله مشکوک','شناخت مشتری','شناسایی مشتری','احراز هویت مشتری','مالک ذی نفع','مالک ذینفع','ذینفع واقعی','واحد تطبیق','تطبیق قوانین','رعایت قوانین','ریسک عدم انطباق','تحریم','فهرست تحریم','شفاف سازی تراکنش','محرمانگی اطلاعات','حریم خصوصی','pep','aml','cft','kyc','cdd','edd','ubo','fatf','str','travel rule','sanctions','compliance','gdpr'],
      exclude:[]
    },
    {
      id:'D11', title:'مالی، حسابداری، مالیات، بهای تمام‌شده و گزارشگری', en:'Finance, Accounting, Tax & Reporting', color:'#334155',
      legacy:['accounting','tax','fees'],
      subdomains:[
        ['D11.01','حسابداری عمومی و صورت‌های مالی بانکی/شرکتی'],
        ['D11.02','IFRS 9، ذخیره مطالبات، ارزش منصفانه و تطبیق AAOIFI'],
        ['D11.03','مالیات بانکی، ارزش افزوده، سامانه مودیان و ماده ۱۸۶'],
        ['D11.04','تعرفه کارمزد، نرخ‌گذاری داخلی وجوه (FTP) و قیمت‌گذاری'],
        ['D11.05','گزارشگری نظارتی (سمات، FINREP/COREP، افشا و شفافیت)'],
        ['D11.06','سودآوری شعب، بهای تمام‌شده، RAROC و بودجه']
      ],
      terms:['صورت های مالی','صورت مالی','ترازنامه','صورت سود و زیان','جریان نقدی','گزارشگری مالی','استاندارد حسابداری','ذخیره مطالبات','ارزش منصفانه','حسابرسی مستقل','ifrs 9','ifrs','ias','aaoifi','ecl','sppi','fvoci','fvtpl','مالیات','ماده 186','مفاصاحساب مالیاتی','صاحبان مشاغل','گروه مالیاتی','گروه های مالیاتی','ارزش افزوده','سامانه مودیان','مالیات سود سپرده','مالیات عملکرد','کارمزد خدمات بانکی','تعرفه کارمزد','نرخ کارمزد','بهای تمام شده','سودآوری شعب','ftp','raroc','eva','nim','سامانه سمات','گزارشگری نظارتی','finrep','corep','fsi'],
      exclude:['حسابرسی'],
      docTitleBoostTerms:['گروه مالیاتی','گروه های مالیاتی','صاحبان مشاغل','ماده 186','صورت مالی','ترازنامه','کارمزد']
    },
    {
      id:'D12', title:'حاکمیت شرکتی، حقوقی، سرمایه انسانی، فناوری، هوش مصنوعی و پایداری', en:'Governance, Legal, HR, IT/Cyber, AI & ESG', color:'#1E293B',
      legacy:['governance','hr','legal','security'],
      subdomains:[
        ['D12.01','حاکمیت شرکتی، هیأت‌مدیره و کمیته‌های تخصصی'],
        ['D12.02','حسابرسی داخلی، کنترل داخلی و بازرسی شعب'],
        ['D12.03','امور حقوقی، قراردادها، دعاوی، تعهدنامه و نسخ مقررات'],
        ['D12.04','منابع انسانی، آموزش، انگیزش و بسته‌های کارکنان'],
        ['D12.05','فناوری اطلاعات، معماری کلود و امنیت سایبری'],
        ['D12.06','حاکمیت داده، بایگانی، دانش و هوش مصنوعی در بانکداری'],
        ['D12.07','مالی سبز، ریسک اقلیمی و پایداری (ESG)']
      ],
      terms:['حاکمیت شرکتی','هیات مدیره','هیئت مدیره','هیات عامل','هیئت عامل','حسابرسی داخلی','کنترل داخلی','کنترل های داخلی','بازرسی شعب','سه خط دفاعی','لایه های دفاعی','امور حقوقی','دعاوی حقوقی','قرارداد بانکی','تعهدنامه','اجرای احکام','اسناد لازم الاجرا','وکالت نامه','ابلاغ قضایی','نسخ مقررات','قانون تجارت','قانون بانک مرکزی','منابع انسانی','کارگزینی','آموزش کارکنان','کارکنان سازمان','کارکنان بانک','بسته اعتباری کارکنان','پرسنل','امنیت اطلاعات','امنیت سایبری','نفوذ سایبری','رمز پویا','احراز هویت چندعاملی','فناوری اطلاعات','معماری بانکی','هوش مصنوعی','مدل زبانی','حاکمیت داده','مدیریت دانش','مالی سبز','ریسک اقلیمی','پایداری','esg','corporate governance','internal control','internal audit','cybersecurity','artificial intelligence','llm','bian','dora'],
      exclude:[]
    }
  ];

  const LEGACY_BT_MAP = {
    lc:['D03.03','D03.04'], guarantee:['D03.01','D03.02','D03.07'], trade:['D03.05','D03.06'],
    gam:['D02.05'], loan:['D02.01','D02.09'], credit:['D02.10'], authority:['D02.11'],
    collateral:['D02.12'], npl:['D02.13'], social:['D02.08'],
    green:['D02.03','D02.04'], // اصلاح معنایی: در اپ قدیمی green به معنی تأمین مالی کسب‌وکار است نه مالی سبز
    deposit:['D01.01','D01.02','D01.03','D01.05'], check:['D04.03'], payments:['D04.01','D04.02'],
    cards:['D04.04','D04.05'], fx:['D05.03'], correspondent:['D05.04','D05.05'],
    aml:['D10.02','D10.03'], kyc:['D10.01'], compliance:['D10.04','D10.05','D12.02'],
    risk:['D09.01','D09.03','D09.04','D09.06'], large:['D09.02'],
    digital:['D07.01','D07.02','D07.03','D07.04'], security:['D12.05','D10.06'],
    ops:['D08.02','D08.03','D08.05'], cash:['D05.06'],
    treasury:['D05.01','D05.02'], investment:['D06.01','D06.02','D06.03'],
    accounting:['D11.01','D11.02','D11.05'], tax:['D11.03'],
    fees:['D11.04'], governance:['D12.01','D12.02'], hr:['D12.04'], legal:['D12.03']
  };

  const TERM_TO_DOMAIN = {
    risk_credit:'D09.02', credit_score:'D02.10', credit_rating:'D02.10',
    risk_market:'D09.03', risk_liquidity:'D09.03', risk_operational:'D09.04',
    risk_technology:'D12.05', risk_legal:'D12.03', risk_reputation:'D09.01',
    stress_testing:'D09.06', scenario_analysis:'D09.06', business_continuity:'D09.07',
    corporate_governance:'D12.01', internal_controls:'D12.02',
    money_laundering:'D10.02', terrorist_financing:'D10.02',
    single_beneficiary:'D09.02', beneficial_owner:'D10.01',
    bank_guarantee:'D03.01', documentary_credit:'D03.03', samate:'D11.05',
    retail_credit:'D02.01', large_exposure:'D09.02',
    late_payment:'D02.13', compound_interest:'D02.09', multiple_penalty:'D02.13',
    credit_expected_loss:'D11.02', fair_value:'D11.02',
    commercial_account:'D01.05', risk_appetite:'D09.01',
    credit_ceiling:'D02.11', credit_exposure:'D02.11', credit_capability:'D02.10',
    arrears:'D02.13', returned_cheque:'D04.03', clear_cheque:'D04.03',
    guarantor:'D02.12', guarantee_beneficiary:'D03.01', underlying_relationship:'D03.07',
    guarantee_expiry:'D03.07', guarantee_payment:'D03.01',
    deposits:'D01.01', commercial_deposit:'D01.05', noncommercial_account:'D01.05',
    retail_murabaha:'D04.04', credit_card:'D04.04', installment_sale:'D02.01',
    hire_purchase:'D02.07', management_credit_risk:'D09.02', legal_compliance:'D10.05',
    collateral_management:'D02.12', financial_reporting:'D11.01',
    money_market:'D05.01', capital_market:'D06.01', electronic_contract:'D07.02',
    money_laundering_unit:'D10.02', risk_control:'D09.01', guarantee_cancellation:'D03.07',
    regulatory_repeal:'D12.03', central_bank:'D12.01'
  };

  const FACETS = {
    contract:{ label:'عقد شرعی / ساختار حقوقی', values:{ QARD:'قرض‌الحسنه', MUR:'مرابحه', INS:'فروش اقساطی', IJH:'اجاره به شرط تملیک', JUA:'جعاله', SAL:'سلف', IST:'استصناع', DEI:'خرید دین', MSH:'مشارکت مدنی', MSH_EQ:'مشارکت حقوقی', MDH:'مضاربه', MZR:'مزارعه/مساقات', WAK:'وکالت', KAF:'کفالت/ضمانت‌نامه', HAW:'حواله', SRF:'صرف/FX', NA:'پشتیبانی/غیرقراردادی' } },
    segment:{ label:'بخش مشتری', values:{ RET:'حقیقی خرد', HNW:'بانکداری خصوصی', MIC:'خرد/اصناف', SME:'بنگاه کوچک و متوسط', CORP:'شرکتی کلان', GOV:'دولتی/عمومی', MUNI:'شهرداری و نهاد محلی', FI:'بانک/مؤسسه مالی', EMP:'کارکنان و بازنشستگان', INT:'داخلی بانک' } },
    balance_sheet:{ label:'موقعیت ترازنامه‌ای', values:{ 'ON-A':'دارایی ترازنامه‌ای', 'ON-L':'بدهی ترازنامه‌ای', 'OFF-C':'تعهد خارج از ترازنامه', FEE:'کارمزدی/عاملیت' } },
    ifrs9:{ label:'اندازه‌گیری حسابداری', values:{ AC:'بهای مستهلک‌شده (AC)', 'FVOCI-D':'FVOCI بدهی', 'FVOCI-E':'FVOCI سهام', FVTPL:'FVTPL', NA:'غیرمربوط' } },
    risk:{ label:'پروفایل ریسک', values:{ CRD:'اعتباری', CON:'تمرکز/ذی‌نفع واحد', MKT:'بازار', IRR:'نرخ سود دفتر بانکی', LIQ:'نقدینگی', OPS:'عملیاتی', CYB:'سایبری/ICT', LEG:'حقوقی', AML:'پول‌شویی/تحریم', REP:'شهرت', STR:'راهبردی', MOD:'مدل/AI', CLM:'اقلیمی/ESG' } },
    channel:{ label:'کانال و ریل زیرساخت', values:{ BRN:'شعبه', ATM:'خودپرداز', POS:'پایانه فروش', IPG:'درگاه پرداخت', WEB:'اینترنت‌بانک', MOB:'همراه‌بانک', API:'بانکداری باز', '3P':'تسهیلات‌یار/ثالث', PAYA:'پایا', SATNA:'ساتنا', POL:'پل', SHETAB:'شتاب', SHAPARAK:'شاپرک', SAYAD:'صیاد', SAMAT:'سمات', SWIFT:'SWIFT', ISO20022:'ISO 20022' } },
    currency_scope:{ label:'جغرافیا و ارز', values:{ 'DOM-IRR':'داخلی ریالی', 'DOM-FX':'داخلی ارزی', XBORDER:'فرامرزی', MULTI:'چندارزی', FTZ:'مناطق آزاد' } },
    institution_type:{ label:'نوع نهاد بانکی (۱۴۰۴)', values:{ UNI:'جامع', COM:'تجاری', SPC:'تخصصی', DEV:'توسعه‌ای', QAR:'قرض‌الحسنه', HSG:'مسکن', NBF:'غیربانکی/لیزینگ/صرافی/پرداخت‌یار' } },
    lifecycle:{ label:'چرخه عمر', values:{ DES:'طراحی', MKT:'بازاریابی', ONB:'پذیرش/KYC', UW:'اعتبارسنجی/تصویب', DOC:'قرارداد/وثیقه', FUL:'پرداخت/تسویه', MON:'پایش/هشدار', REC:'استمهال/وصول', CLS:'ابطال/خاتمه', ARC:'بایگانی/ممیزی' } },
    three_lines:{ label:'خط دفاعی', values:{ '1L':'خط اول (کسب‌وکار/عملیات)', '2L':'خط دوم (ریسک/انطباق)', '3L':'خط سوم (حسابرسی داخلی)', GOV:'هیأت‌مدیره و ارکان اعتباری' } },
    authority:{ label:'مرجع مقرراتی', values:{ LAW:'قانون مجلس', CAB:'هیأت وزیران', HC:'هیأت عالی بانک مرکزی', CBI:'بخشنامه بانک مرکزی', BNK:'ضوابط داخلی بانک', STD:'استاندارد بین‌المللی غیرالزام‌آور' } },
    legal_status:{ label:'وضعیت اعتبار حقوقی', values:{ CUR:'جاری', AMD:'اصلاح‌شده', DRF:'پیش‌نویس', SUP:'منسوخ', EXP:'منقضی', EDU:'آموزشی/غیرالزام‌آور', UNK:'نامشخص/نیازمند احراز' } },
    emerging:{ label:'محور نوظهور', values:{ AI_GOV:'حکمرانی هوش مصنوعی', ESG_GRN:'مالی سبز و اقلیمی', OPEN_FIN:'بانکداری باز', CBDC_DIG:'ریال دیجیتال/CBDC', CLOUD_3P:'کلود و شخص ثالث', CONS_PROT:'حمایت از مصرف‌کننده' } }
  };

  // فهرست کامل ۳۱ شاخه علوم بانکی مورد درخواست + شاخه تخصصی طبقه‌بندی نهادهای بانکی ایران
  const BRANCHES = [
    { id:'B01', title:'بانکداری خرد و تجاری', en:'Retail & Commercial Banking', domains:['D01','D02','D08'] },
    { id:'B02', title:'بانکداری شرکتی و اختصاصی', en:'Corporate & Private Banking', domains:['D02','D06'] },
    { id:'B03', title:'بانکداری اسلامی و بدون ربا', en:'Islamic & Usury-Free Banking', domains:['D01','D02','D06'] },
    { id:'B04', title:'سپرده‌ها و تجهیز منابع', en:'Deposits & Resource Mobilization', domains:['D01'] },
    { id:'B05', title:'تسهیلات و تخصیص منابع', en:'Lending & Fund Allocation', domains:['D02'] },
    { id:'B06', title:'اعتبارسنجی اشخاص حقیقی و حقوقی', en:'Individual & Corporate Credit Scoring', domains:['D02'] },
    { id:'B07', title:'تحلیل صورت‌های مالی شرکت‌ها', en:'Corporate Financial Statement Analysis', domains:['D11','D02'] },
    { id:'B08', title:'ضمانت‌نامه‌های بانکی', en:'Bank Guarantees', domains:['D03'] },
    { id:'B09', title:'اعتبارات اسنادی داخلی و خارجی', en:'Domestic & International Letters of Credit', domains:['D03'] },
    { id:'B10', title:'حواله‌ها و عملیات ارزی', en:'Remittances & FX Operations', domains:['D05','D03'] },
    { id:'B11', title:'بازار پول و سرمایه', en:'Money & Capital Markets', domains:['D05','D06'] },
    { id:'B12', title:'خزانه‌داری و مدیریت نقدینگی', en:'Treasury & Liquidity Management', domains:['D05'] },
    { id:'B13', title:'مدیریت دارایی و بدهی (ALM)', en:'Asset-Liability Management (ALM)', domains:['D05','D09'] },
    { id:'B14', title:'مدیریت ریسک اعتباری، عملیاتی، بازار و نقدینگی', en:'Enterprise Banking Risk Management', domains:['D09'] },
    { id:'B15', title:'مبارزه با پول‌شویی و تأمین مالی تروریسم', en:'AML / CFT / CPF', domains:['D10'] },
    { id:'B16', title:'تطبیق و نظارت بانکی', en:'Compliance & Banking Supervision', domains:['D10','D09'] },
    { id:'B17', title:'حسابداری و حسابرسی بانکی', en:'Bank Accounting & Auditing', domains:['D11','D12'] },
    { id:'B18', title:'سودآوری، بهای تمام‌شده و عملکرد شعب', en:'FTP, RAROC & Branch Profitability', domains:['D11'] },
    { id:'B19', title:'بازاریابی بانکی و مدیریت مشتریان', en:'Bank Marketing & CRM', domains:['D08','D01'] },
    { id:'B20', title:'بانکداری الکترونیک و دیجیتال', en:'Electronic & Digital Banking', domains:['D07'] },
    { id:'B21', title:'پرداخت‌های الکترونیکی و شبکه شتاب', en:'E-Payments & Shetab Network', domains:['D04'] },
    { id:'B22', title:'پایا، ساتنا و سایر سامانه‌های پرداخت', en:'Paya, Satna, Pol & National Rails', domains:['D04'] },
    { id:'B23', title:'پایانه‌های فروشگاهی و پذیرندگان', en:'POS, IPG & Merchant Acquiring', domains:['D04'] },
    { id:'B24', title:'بانکداری باز و API', en:'Open Banking & APIs', domains:['D07'] },
    { id:'B25', title:'تأمین مالی زنجیره تأمین (SCF)', en:'Supply Chain Finance (GAM / e-Baraat)', domains:['D02'] },
    { id:'B26', title:'اعتبار تجاری و تأمین مالی بنگاه‌ها', en:'Trade Credit & Corporate Financing', domains:['D02','D03'] },
    { id:'B27', title:'هوش مصنوعی در بانکداری', en:'Artificial Intelligence in Banking', domains:['D12','D09'] },
    { id:'B28', title:'امنیت سایبری و فناوری اطلاعات بانکی', en:'Cybersecurity & Banking IT', domains:['D12','D09'] },
    { id:'B29', title:'حاکمیت شرکتی و مدیریت بانک', en:'Corporate Governance & Bank Management', domains:['D12'] },
    { id:'B30', title:'قوانین تجارت، مالیات و حقوق بانکی', en:'Commercial, Tax & Banking Law', domains:['D12','D11'] },
    { id:'B31', title:'اقتصاد کلان، سیاست پولی و اعتباری', en:'Macroeconomics, Monetary & Credit Policy', domains:['D05','D09'] },
    { id:'B32', title:'انواع مؤسسات اعتباری و تخصصی‌شدن بانک‌ها', en:'Bank Charter Taxonomy (Iran 1404)', domains:['D12','D09'] }
  ];

  const FACET_DETECTORS = {
    contract:[
      ['QARD',/قرض\s*الحسنه/],['MUR',/مرابحه|کارت\s*اعتباری/],['INS',/فروش\s*اقساطی/],
      ['IJH',/اجاره\s*به\s*شرط\s*تملیک|لیزینگ|واسپاری/],['JUA',/جعاله/],
      ['SAL',/\bسلف\b|عقد\s*سلف/],['IST',/استصناع/],['DEI',/خرید\s*دین|تنزیل/],
      ['MSH',/مشارکت\s*مدنی/],['MSH_EQ',/مشارکت\s*حقوقی/],['MDH',/مضاربه/],
      ['MZR',/مزارعه|مساقات/],['WAK',/وکالت/],['KAF',/ضمانت\s*نامه|ضمانتنامه|کفالت/],
      ['HAW',/حواله/],['SRF',/عملیات\s*ارزی|صرف\s*ارز/]
    ],
    segment:[
      ['RET',/شخص\s*حقیقی|اشخاص\s*حقیقی|تسهیلات\s*خرد|خانوار/],['HNW',/بانکداری\s*خصوصی/],
      ['MIC',/صاحبان\s*مشاغل|اصناف|کسب\s*و\s*کار\s*خرد/],['SME',/کسب\s*و\s*کار\s*کوچک|sme/],
      ['CORP',/اشخاص\s*حقوقی|بنگاه|شرکتی/],['GOV',/دستگاه\s*اجرایی|دولتی/],
      ['MUNI',/شهرداری/],['FI',/موسسه\s*اعتباری|بین\s*بانکی|بانک\s*کارگزار/],
      ['EMP',/کارکنان|پرسنل|بازنشستگان|حقوق\s*بگیر/]
    ],
    risk:[
      ['CRD',/ریسک\s*اعتباری|نکول|مطالبات\s*غیرجاری/],['CON',/ذی\s*نفع\s*واحد|تسهیلات\s*کلان|اشخاص\s*مرتبط/],
      ['MKT',/ریسک\s*بازار|وضعیت\s*باز\s*ارزی/],['IRR',/نرخ\s*سود\s*دفتر\s*بانکی|irrbb/],
      ['LIQ',/ریسک\s*نقدینگی|lcr|nsfr/],['OPS',/ریسک\s*عملیاتی|تداوم\s*کسب|تاب\s*آوری/],
      ['CYB',/سایبری|امنیت\s*اطلاعات|dora/],['LEG',/ریسک\s*حقوقی|دعاوی|نسخ/],
      ['AML',/پولشویی|پول\s*شویی|تروریسم|تحریم|aml|cft/],['MOD',/ریسک\s*مدل|هوش\s*مصنوعی|الگوریتم/],
      ['CLM',/اقلیمی|مالی\s*سبز|esg/]
    ],
    channel:[
      ['BRN',/شعبه|شعب\b|حضوری/],['ATM',/خودپرداز|atm/],['POS',/پایانه\s*فروش|کارتخوان|pos/],
      ['IPG',/درگاه\s*پرداخت|ipg/],['WEB',/اینترنت\s*بانک/],['MOB',/همراه\s*بانک|موبایل\s*بانک/],
      ['API',/بانکداری\s*باز|api/],['3P',/تسهیلات\s*یار|پرداخت\s*یار/],
      ['PAYA',/پایا/],['SATNA',/ساتنا/],['POL',/\bپل\b|پل\s*پی/],
      ['SHETAB',/شتاب/],['SHAPARAK',/شاپرک/],['SAYAD',/صیاد|چک\s*صیادی/],
      ['SAMAT',/سمات/],['SWIFT',/سوئیفت|swift/],['ISO20022',/iso\s*20022/]
    ],
    emerging:[
      ['AI_GOV',/هوش\s*مصنوعی|مدل\s*زبانی|gen\s*ai|llm/],
      ['ESG_GRN',/مالی\s*سبز|اقلیمی|کربن|esg/],
      ['OPEN_FIN',/بانکداری\s*باز|open\s*banking|baas/],
      ['CBDC_DIG',/ریال\s*دیجیتال|cbdc|دارایی\s*مجازی|vasp/],
      ['CLOUD_3P',/شخص\s*ثالث|رایانش\s*ابری|cloud/],
      ['CONS_PROT',/حمایت\s*از\s*مصرف|شکایات\s*مشتریان/]
    ]
  };

  function splitPages(raw){
    const s = String(raw || '');
    const re = /-----\s*صفحه\s*([0-9۰-۹]+)(?:\s*از\s*[0-9۰-۹]+)?\s*-----/g;
    const marks = [];
    let m;
    while((m = re.exec(s))) marks.push({ pos: m.index, end: m.index + m[0].length, pg: Number(N.normDigits(m[1])) || 1 });
    if(!marks.length) return [[1, s]];
    const out = [];
    for(let i = 0; i < marks.length; i++){
      const start = marks[i].end;
      const end = i + 1 < marks.length ? marks[i + 1].pos : s.length;
      out.push([marks[i].pg, s.slice(start, end)]);
    }
    return out;
  }

  function extractRefs(raw, ownNo){
    const out = [], seen = new Set();
    const ownN = N.normNum(ownNo || '');
    for(const [pg, text] of splitPages(raw)){
      const lines = String(text).split('\n');
      lines.forEach((line, li) => {
        const s = N.normalize(line, { keepPunct: true });
        if(li < 10 && /^\s*شماره\s*[:：]?\s*[0-9/\-]+\s*$/.test(s)) return;
        const re = /(?:بخشنامه|بخش نامه|اطلاعیه|دستورالعمل|نامه|ابلاغیه|مکاتبه|مصوبه)\s*(?:های|ها)?\s*(?:به\s*)?(?:شماره|ش\s*[:：])\s*[:：]?\s*([0-9]+(?:\s*[/\-]\s*[0-9]+)*)/g;
        let m;
        while((m = re.exec(s))){
          const num = N.normNum(m[1]);
          if(num.replace(/\D/g, '').length < 3 || (ownN && num === ownN)) continue;
          if(/^1[34]\d\d\/\d{1,2}\/\d{1,2}$/.test(num)) continue;
          const key = pg + '|' + num;
          if(seen.has(key)) continue;
          seen.add(key);
          const relation = /لغو|نسخ|ابطال|جایگزین/.test(s) ? 'اشاره به لغو/نسخ/جایگزینی'
            : /اصلاح|تغییر|الحاق/.test(s) ? 'اشاره به اصلاح/الحاق'
            : /پیرو|عطف|بازگشت/.test(s) ? 'پیرو یا عطف'
            : 'ارجاع متنی';
          out.push({ no: num, pg, relation, ctx: line.replace(/\s+/g, ' ').trim().slice(0, 260) });
        }
      });
    }
    return out;
  }

  function classify(raw, title, opts){
    opts = opts || {};
    const pages = splitPages(raw);
    const nTitle = N.normalize(title || '');
    const fullNorm = N.normalize(String(title || '') + ' ' + String(raw || ''));
    const isDirectoryDoc = /فهرست\s*صاحبان\s*مشاغل|لیست\s*صاحبان\s*مشاغل|گروه\s*های\s*مالیاتی/.test(nTitle);
    const domainScores = [];

    for(const dom of DOMAINS){
      let score = 0;
      const pageHits = new Set();
      const termHits = new Set();
      const evidence = [];
      let excluded = false;

      if(isDirectoryDoc && (dom.exclude || []).length){
        const hasTitleMatch = (dom.terms || []).some(t => N.hasWord(nTitle, t, RE_CACHE));
        if(!hasTitleMatch) excluded = true;
      }

      if(!excluded){
        if(nTitle){
          for(const term of dom.terms){
            if(N.hasWord(nTitle, term, RE_CACHE)){
              const bonus = term.includes(' ') ? 12 : 9;
              score += bonus;
              termHits.add(term);
              pageHits.add(0);
              if(evidence.length < 5) evidence.push({ term, pg: 0, title: true, text: String(title).slice(0, 200) });
            }
          }
          if(Array.isArray(dom.docTitleBoostTerms)){
            for(const bt of dom.docTitleBoostTerms){
              if(N.hasWord(nTitle, bt, RE_CACHE)){
                score += 14;
                termHits.add(bt);
                pageHits.add(0);
              }
            }
          }
        }
        for(const [pg, text] of pages){
          const np = N.normalize(text);
          if(!np) continue;
          for(const term of dom.terms){
            const c = N.countMatches(np, term, RE_CACHE);
            if(c > 0){
              if((dom.exclude || []).includes(term) && isDirectoryDoc) continue;
              const perHit = term.includes(' ') ? 5 : 3;
              // امتیاز لگاریتمی برای جلوگیری از غلبه غیرمنصفانه یک کلمه پرتکرار
              const termScore = perHit + Math.min(c - 1, 8) * (term.includes(' ') ? 1.5 : 1);
              score += termScore;
              termHits.add(term);
              pageHits.add(pg);
              if(evidence.length < 5){
                const lines = String(text).split('\n');
                const hitLine = lines.find(l => N.hasWord(N.normalize(l), term, RE_CACHE)) || text;
                evidence.push({ term, pg, title: false, text: String(hitLine).replace(/\s+/g, ' ').trim().slice(0, 200) });
              }
            }
          }
        }
      }

      if(score > 0){
        domainScores.push({
          id: dom.id, title: dom.title, en: dom.en, color: dom.color,
          score: Math.round(score * 10) / 10,
          pages: pageHits.size,
          distinct_terms: termHits.size,
          evidence,
          legacy: dom.legacy
        });
      }
    }

    domainScores.sort((a, b) => b.score - a.score || b.pages - a.pages);
    const top = domainScores[0] ? domainScores[0].score : 0;

    // آستانه دوگانه: رفع باگ حذف موضوعات ثانویه در اسناد طولانی (مانند d_zav)
    const primary = domainScores.filter(d => d.score >= Math.max(9, top * 0.50)).slice(0, 3);
    const primaryIds = new Set(primary.map(d => d.id));
    const secondary = domainScores.filter(d =>
      !primaryIds.has(d.id) &&
      (
        (d.score >= 12 && (d.pages >= 2 || d.distinct_terms >= 2)) ||
        (d.pages >= 1 && d.score >= 18)
      )
    );

    const detectedFacets = {};
    for(const [fkey, rules] of Object.entries(FACET_DETECTORS)){
      const found = [];
      for(const [code, rx] of rules){
        if(rx.test(fullNorm)) found.push(code);
      }
      if(found.length) detectedFacets[fkey] = found;
    }

    const pilot = root.BankingTermsPilot || (typeof require === 'function' ? (() => { try { return require('./banking_terms.js'); } catch(e){ return null; } })() : null);
    const concepts = pilot && typeof pilot.concepts === 'function'
      ? pilot.concepts(String(title || '') + ' ' + String(raw || '')).map(c => ({ id: c.id, label: c.label, domain: TERM_TO_DOMAIN[c.id] || null }))
      : [];

    const refs = extractRefs(raw, opts.ownNo);
    const legacy = [...new Set([...primary, ...secondary].flatMap(d => d.legacy || []))];

    return {
      primary,
      secondary,
      all_scored: domainScores,
      facets: detectedFacets,
      concepts,
      refs,
      legacy_bt_cats: legacy,
      is_directory_doc: isDirectoryDoc
    };
  }

  function canonicalCode(cls){
    if(!cls) return '';
    const parts = [];
    if(cls.primary && cls.primary.length) parts.push('PRI:' + cls.primary.map(x => x.id).join(','));
    if(cls.secondary && cls.secondary.length) parts.push('SEC:' + cls.secondary.slice(0, 5).map(x => x.id).join(','));
    const f = cls.facets || {};
    if(f.contract && f.contract.length) parts.push('CTR:' + f.contract.slice(0, 3).join(','));
    if(f.segment && f.segment.length) parts.push('SEG:' + f.segment.slice(0, 3).join(','));
    if(f.risk && f.risk.length) parts.push('RSK:' + f.risk.slice(0, 3).join(','));
    if(f.channel && f.channel.length) parts.push('CHN:' + f.channel.slice(0, 3).join(','));
    if(f.emerging && f.emerging.length) parts.push('EMG:' + f.emerging.slice(0, 2).join(','));
    return parts.join(' | ');
  }

  const api = {
    version: '2.0.0',
    DOMAINS,
    FACETS,
    LEGACY_BT_MAP,
    TERM_TO_DOMAIN,
    BRANCHES,
    splitPages,
    extractRefs,
    classify,
    canonicalCode,
    totalSubdomains: DOMAINS.reduce((n, d) => n + d.subdomains.length, 0)
  };

  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BankingTaxonomyV2 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
