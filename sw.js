const C='shahr-pc-unified-v30';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg','./lib/pdf.min.js','./lib/pdf.worker.min.js','./lib/ocr-core.js','./lib/ocr-fas.js','./lib/wllama/runtime.js','./lib/openchat.js','./lib/banking_terms.js','./lib/banking_integration.js','./lib/customer_advisor.js','./lib/banking_encyclopedia.js','./lib/workbench.js','./lib/unified_shell.js','./lib/fa_norm.js','./lib/banking_taxonomy_v2.js','./lib/banking_knowledge_base.js','./lib/banking_engine_ui.js','./lib/pro_banking_calc.js','./lib/pro_banking_ui.js','./lib/avg_coef_advisor.js','./lib/suite_hub.js','./lib/scenario_ai.js','./lib/scenario_builder.js','./lib/circular_architect.js','./lib/circular_ai.js','./lib/circular_cof_econ.js','./lib/bank_credit_intelligence.js','./lib/circular_scenario_bridge.js','./lib/advanced_agentic_rag.js','./lib/rag_relationships.js','./lib/rag_reasoning.js','./lib/rag_inference.js','./lib/rag_quality.js','./lib/rag_orchestrator.js','./lib/rag_advanced.js','./lib/rag_cognitive.js','./lib/rag_computational.js','./lib/rag_memory.js','./lib/rag_causal.js','./lib/rag_trust.js','./lib/rag_extension_registry.js','./lib/deno_intelligence.js','./lib/deno_ui.js','./assets/deno-professional-avatar.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  const isCode=req.mode==='navigate'||url.pathname==='/'||url.pathname.endsWith('.html')||url.pathname.endsWith('.js');
  if(isCode){
    e.respondWith(fetch(req).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(req,cp)).catch(()=>{})}return res}).catch(()=>caches.match(req)));
  }else{
    e.respondWith(caches.match(req).then(r=>r||fetch(req)));
  }
});
