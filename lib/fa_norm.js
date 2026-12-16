/* ماژول یکپارچه نرمال‌سازی متون فارسی و تطابق مرز کلمه — آفلاین و مستقل */
(function(root){
  'use strict';
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

  function normDigits(s){
    return String(s == null ? '' : s).replace(/[۰-۹٠-٩]/g, ch => {
      const i = FA_DIGITS.indexOf(ch);
      if(i >= 0) return String(i);
      const j = AR_DIGITS.indexOf(ch);
      return j >= 0 ? String(j) : ch;
    });
  }

  function normalize(s, opts){
    opts = opts || {};
    let t = String(s == null ? '' : s);
    if(typeof t.normalize === 'function') t = t.normalize('NFKC');
    if(opts.digits !== false) t = normDigits(t);
    t = t
      .replace(/[يى]/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[أإٱ]/g, 'ا')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ی')
      .replace(/ة/g, 'ه')
      .replace(/[\u064b-\u065f\u0670ـ\u200e\u200f\u202a-\u202e\ufeff]/g, '');
    if(opts.keepZwnj){
      t = t.replace(/[\u200d]/g, '');
    } else {
      t = t.replace(/[\u200c\u200d]/g, ' ');
    }
    if(!opts.keepPunct){
      t = t.replace(/[^\u0600-\u06ffa-zA-Z0-9\s/.\-]/g, ' ');
    }
    t = t.replace(/\s+/g, ' ').trim();
    if(opts.lower !== false) t = t.toLowerCase();
    return t;
  }

  function normCompact(s){
    return normalize(s, { keepPunct: false }).replace(/[\s/.\-]+/g, '');
  }

  function normNum(s){
    return normDigits(String(s || ''))
      .replace(/\s+/g, '')
      .replace(/[٫.]/g, '/')
      .replace(/[–—−]/g, '-')
      .replace(/[^0-9/\-]/g, '')
      .replace(/^[/\-]+|[/\-]+$/g, '');
  }

  function escapeRegex(s){
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  const STOPWORDS = new Set([
    'و','در','به','از','که','این','آن','را','با','برای','است','بود','شد','شود','می','های','ها',
    'یک','یا','تا','بر','نیز','اما','ولی','اگر','چون','هم','همه','هر','هیچ','باید','باشد','گردد',
    'شده','کردن','دارد','دارند','ندارد','بین','روی','پیش','پس','زیر','بدون','مورد','طبق','برخی',
    'آیا','چه','چگونه','چقدر','کدام','چرا','کجا','کی','من','ما','شما','آنها','او','وی','خود','ایشان',
    'بسیار','زیاد','کم','دیگر','همین','همان','مربوط','عنوان','بخش','ماده','تبصره','بند','صفحه'
  ]);

  function tokens(s, dropStop){
    const raw = normalize(s, { keepPunct: false }).replace(/[/.\-]+/g, ' ').split(/\s+/).filter(Boolean);
    return dropStop ? raw.filter(w => w.length >= 2 && !STOPWORDS.has(w)) : raw;
  }

  function buildTermRegex(term){
    const nt = normalize(term, { keepPunct: false }).replace(/[/.\-]+/g, ' ').trim();
    if(!nt) return null;
    const body = escapeRegex(nt).replace(/\s+/g, '\\s+');
    const b = '[\\u0600-\\u06FFa-zA-Z0-9]';
    return new RegExp('(?:^|[^\\u0600-\\u06FFa-zA-Z0-9])(' + body + ')(?!' + b + ')', 'i');
  }

  function hasWord(normalizedText, term, cache){
    if(!term || !normalizedText) return false;
    let re = cache && cache.get(term);
    if(!re){
      re = buildTermRegex(term);
      if(cache && re) cache.set(term, re);
    }
    return re ? re.test(normalizedText) : false;
  }

  function countMatches(normalizedText, term, cache){
    if(!term || !normalizedText) return 0;
    const key = 'g:' + term;
    let re = cache && cache.get(key);
    if(!re){
      const nt = normalize(term, { keepPunct: false }).replace(/[/.\-]+/g, ' ').trim();
      if(!nt) return 0;
      const body = escapeRegex(nt).replace(/\s+/g, '\\s+');
      const b = '[\\u0600-\\u06FFa-zA-Z0-9]';
      re = new RegExp('(?:^|[^\\u0600-\\u06FFa-zA-Z0-9])(?:' + body + ')(?!' + b + ')', 'gi');
      if(cache) cache.set(key, re);
    }
    re.lastIndex = 0;
    let n = 0;
    while(re.exec(normalizedText)){
      n++;
      if(n > 50) break;
    }
    return n;
  }

  const api = {
    version: '1.0.0',
    normDigits,
    normalize,
    normCompact,
    normNum,
    escapeRegex,
    tokens,
    buildTermRegex,
    hasWord,
    countMatches,
    STOPWORDS
  };

  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FaNorm = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
