/* قالب واحد برای امکانات موجود؛ داده‌های محاسباتی هنگام خروج پاک می‌شوند. */
(function(){'use strict';
const screen=document.getElementById('screen');if(!screen)return;
const style=document.createElement('style');style.textContent=`
#caLaunch,#wbLaunch{display:none!important}
#v-unified,#v-advisory,#v-workbench{direction:rtl}
#v-advisory #caOverlay,#v-workbench #wb{position:static;inset:auto;overflow:visible;padding:0;background:transparent}
#v-advisory #caDialog,#v-workbench #wb main{box-sizing:border-box;max-width:none;margin:0;border-radius:12px;padding:16px;box-shadow:none;font-family:inherit}
#v-advisory #caDialog{border:1px solid #d9e4e8}#v-workbench #wb main{border:1px solid #d9e4e8}
#v-unified .uni-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:12px;margin:14px 0}
#v-unified .uni-card{border:1px solid #d9e4e8;background:#fff;border-radius:14px;padding:15px;text-align:right;font-family:inherit;color:#173044;cursor:pointer;min-height:100px}
#v-unified .uni-card b{display:block;color:#155d68;font-size:15px;margin-bottom:5px}#v-unified .uni-card small{line-height:1.7}
#v-unified .uni-warning{background:#fff4d9;border-radius:10px;padding:12px;line-height:1.9}
`;
document.head.appendChild(style);
const hub=document.createElement('section');hub.id='v-unified';hub.className='view';hub.innerHTML=`<div class="sh"><h3>میزکار یکپارچه</h3></div><p class="uni-warning">همه ابزارها در یک برنامه و به‌صورت محلی اجرا می‌شوند. خروجی‌های تحلیلی، OCR و مقرراتی آزمایشی‌اند و باید با اصل سند و ضوابط معتبر بررسی شوند.</p><div class="uni-grid">
<button class="uni-card" data-unigo="workbench"><b>PDF و تحلیل</b><small>مشاهده صفحه، استخراج متن، OCR، نسبت‌های مالی و مقایسه واژگانی مقررات</small></button>
<button class="uni-card" data-unigo="advisory"><b>مشاوره مشتری و دانشنامه</b><small>بودجه خانوار، پوشش بدهی، مقایسه پیشنهادها و شش مدخل پژوهشی</small></button>
<button class="uni-card" data-unigo="financial"><b>تحلیل صورت مالی</b><small>ابزار موجود پردازش و تحلیل صورت مالی؛ ارقام را با اصل تطبیق دهید</small></button>
<button class="uni-card" data-unigo="tools"><b>محاسبه‌گرهای اعتباری</b><small>فهرست ابزارهای محاسباتی و استعلام‌های موجود</small></button>
<button class="uni-card" data-unigo="documents"><b>بخشنامه‌ها و منابع</b><small>مرور و مدیریت اسناد و طبقه‌بندی آنها</small></button>
<button class="uni-card" data-unigo="intelligence"><b>دستیار اسناد و دانش</b><small>پرسش مستند و سایر ابزارهای موجود دانش</small></button>
<button class="uni-card" data-unigo="chat"><b>چت آزاد محلی</b><small>نیازمند فایل مدل GGUF سازگار؛ مدل در بسته نیست</small></button>
</div>`;
const av=document.createElement('section');av.id='v-advisory';av.className='view';av.appendChild(document.getElementById('caOverlay'));
const work=document.createElement('section');work.id='v-workbench';work.className='view';work.appendChild(document.getElementById('wb'));
screen.append(hub,av,work);
TITLES.unified=['میزکار یکپارچه','دسترسی به ابزارهای سامانه'];TITLES.advisory=['مشاوره مشتری و دانشنامه','ابزارهای آزمایشی و قابل بازبینی'];TITLES.workbench=['PDF و تحلیل','پردازش محلی و بازبینی کارشناس'];
let internal=false;const originalShow=show;
show=function(v,push=true,sub){
 if(!internal&&CUR!==v){
   if(CUR==='workbench'&&window.UnifiedWorkbench.isBusy()) {document.getElementById('wbStatus').textContent='پردازش در حال انجام است؛ برای خروج تا پایان آن صبر کنید.';return}
   internal=true;
   if(CUR==='workbench')document.getElementById('wbClose').click();
   if(CUR==='advisory')document.getElementById('caClose').click();
   internal=false;
 }
 originalShow(v,push,sub);
 if(v==='advisory')document.getElementById('caLaunch').click();
 if(v==='workbench')document.getElementById('wbLaunch').click();
};
document.getElementById('caClose').addEventListener('click',()=>{if(!internal&&CUR==='advisory')show('unified',false)});
document.getElementById('wbClose').addEventListener('click',()=>{if(!internal&&CUR==='workbench'&&!window.UnifiedWorkbench.isBusy())show('unified',false)});
hub.addEventListener('click',e=>{const b=e.target.closest('[data-unigo]');if(!b)return;switch(b.dataset.unigo){case 'workbench':show('workbench');break;case 'advisory':show('advisory');break;case 'financial':fsxTool();break;case 'tools':tab('tools');break;case 'documents':show('docs');break;case 'intelligence':aiHub();break;case 'chat':ocShow();break}});
const nav=document.querySelector('.nav');if(nav){const b=document.createElement('button');b.type='button';b.dataset.go='unified';b.textContent='میزکار یکپارچه';b.onclick=()=>{HIST.length=0;show('unified',false)};const after=nav.querySelector('.sb-brand');if(after)after.after(b);else nav.prepend(b)}
})();
