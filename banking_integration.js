/* لایه آزمایشی بازیابی مفاهیم؛ بدون ایجاد حکم و بدون اتصال اینترنتی */
(function(){
  'use strict';
  if(typeof BankingTermsPilot==='undefined'||typeof AI_PH==='undefined'||typeof aiN!=='function') return;
  const boundary='[\\u0600-\\u06FFa-zA-Z0-9]';
  function escape(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
  BankingTermsPilot.terms.forEach(function(term){
    const forms=[...new Set(term[2].map(x=>aiN(x).trim()).filter(Boolean))];
    const pattern=forms.map(x=>escape(x).replace(/\s+/g,'\\s+')).join('|');
    AI_PH['bank_'+term[0]]=new RegExp('(?:^|[^'+boundary.slice(1,-1)+'])(?:'+pattern+')(?!'+boundary+')','i');
  });
  // رابطه موضوعی نباید به صورت مترادف قطعی به پرسش تزریق شود.
  const unsafe=new Set(['بازپرداخت','مدت','نرخ','کارمزد','رتبه','شرکت','ضمانتنامه','گام','تنزیل','لغو','مشتری','مجاز','مالکانه','مهلت']);
  for(let i=AI_SYN_RAW.length-1;i>=0;i--) if(unsafe.has(AI_SYN_RAW[i][0])) AI_SYN_RAW.splice(i,1);
  AI_SYN=null; AI_IX=null; AI_G=null;
  window.BANK_RESEARCH_PILOT={count:BankingTermsPilot.terms.length,mode:'experimental',scope:'retrieval-only'};
})();
