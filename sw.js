const C='shahr-pc-unified-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg','./lib/pdf.min.js','./lib/pdf.worker.min.js','./lib/ocr-core.js','./lib/ocr-fas.js','./lib/banking_terms.js','./lib/banking_integration.js','./lib/customer_advisor.js','./lib/banking_encyclopedia.js','./lib/workbench.js','./lib/unified_shell.js'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
