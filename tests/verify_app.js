'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const FaNorm = require(path.join(ROOT, 'lib/fa_norm.js'));
const Tax = require(path.join(ROOT, 'lib/banking_taxonomy_v2.js'));
const KB = require(path.join(ROOT, 'lib/banking_knowledge_base.js'));

let passed = 0;
const pendingTests = [];
function test(name, fn){
  const result = fn();
  if(result && typeof result.then === 'function'){
    pendingTests.push(result.then(() => { passed++; console.log('PASS:', name); }));
  }else{
    passed++;
    console.log('PASS:', name);
  }
}

// 1. FaNorm tests
test('FaNorm normalizes digits, Arabic letters, ZWNJ & word boundaries', () => {
  assert.strictEqual(FaNorm.normDigits('۱۴۰۵/۰۹/۲۵ و ٩٨'), '1405/09/25 و 98');
  assert.strictEqual(FaNorm.normalize('پول\u200cشویی و كارت اعتباری يارانه'), 'پول شویی و کارت اعتباری یارانه');
  assert.strictEqual(FaNorm.normNum('۹۹ / ۹۱۳۹۲'), '99/91392');
  assert.strictEqual(FaNorm.hasWord(FaNorm.normalize('بانک مرکزی ایران'), 'بانک مرکزی'), true);
  assert.strictEqual(FaNorm.hasWord(FaNorm.normalize('بانک مرکزیها'), 'بانک مرکزی'), false);
});

// 2. Taxonomy structure tests
test('BankingTaxonomyV2 has 12 domains, 80 subdomains, 34 legacy maps, 60 term maps, 32 branches', () => {
  assert.strictEqual(Tax.DOMAINS.length, 12);
  assert.strictEqual(Tax.totalSubdomains, 80);
  assert.strictEqual(Object.keys(Tax.LEGACY_BT_MAP).length, 34);
  assert.strictEqual(Object.keys(Tax.TERM_TO_DOMAIN).length, 60);
  assert.strictEqual(Tax.BRANCHES.length, 32);
  assert.strictEqual(Object.keys(Tax.FACETS).length, 13);
});

// 3. Real m1 DOC_BASE + KBT classification verification
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const di = html.indexOf('const DOC_BASE=[');
const dj = html.indexOf('];', di);
const DOC_BASE = eval(html.slice(di + 'const DOC_BASE='.length, dj + 1));
const ki = html.indexOf('const KBT={');
const kj = html.indexOf('};\n', ki);
const KBT = JSON.parse(html.slice(ki + 'const KBT='.length, kj + 1));

test('Real m1 DOC_BASE (13) & KBT (12 PDFs / 230 pages / 346,744 chars) loaded cleanly', () => {
  assert.strictEqual(DOC_BASE.length, 13);
  assert.strictEqual(Object.keys(KBT).length, 12);
  let pages = 0, chars = 0;
  for (const v of Object.values(KBT)) { pages += v.p.length; for (const [,t] of v.p) chars += t.length; }
  assert.strictEqual(pages, 230);
  assert.strictEqual(chars, 346744);
});

test('v2 Classifier fixes empirical bugs on d_zav, d_mashaghel, d_staff, d_morv', () => {
  const byId = Object.fromEntries(DOC_BASE.map(d => [d.id, d]));
  const clsZav = Tax.classify(KB.docToText(byId.d_zav, KBT), byId.d_zav.title, { ownNo: byId.d_zav.no });
  const zavIds = new Set([...clsZav.primary, ...clsZav.secondary].map(x => x.id));
  for (const expected of ['D02', 'D03', 'D05', 'D09', 'D11']) {
    assert.ok(zavIds.has(expected), `d_zav missing ${expected}; got ${[...zavIds].join(',')}`);
  }
  assert.ok(clsZav.refs.length >= 20, `expected >=20 refs on d_zav, got ${clsZav.refs.length}`);
  assert.ok(Tax.canonicalCode(clsZav).startsWith('PRI:'));

  const clsMash = Tax.classify(KB.docToText(byId.d_mashaghel, KBT), byId.d_mashaghel.title);
  const mashPri = clsMash.primary.map(x => x.id);
  const mashAll = [...clsMash.primary, ...clsMash.secondary].map(x => x.id);
  assert.ok(mashPri.includes('D11'), `d_mashaghel primary must include D11 (tax); got ${mashPri.join(',')}`);
  assert.ok(!mashAll.includes('D05'), `d_mashaghel must NOT false-positive into D05 (FX); got ${mashAll.join(',')}`);

  const clsStaff = Tax.classify(KB.docToText(byId.d_staff, KBT), byId.d_staff.title);
  const staffAll = [...clsStaff.primary, ...clsStaff.secondary].map(x => x.id);
  assert.ok(staffAll.includes('D12'), `d_staff must include D12 (HR); got ${staffAll.join(',')}`);

  const clsMorv = Tax.classify(KB.docToText(byId.d_morv, KBT), byId.d_morv.title);
  const morvAll = [...clsMorv.primary, ...clsMorv.secondary].map(x => x.id);
  assert.ok(morvAll.includes('D01') && morvAll.includes('D08'), `d_morv must include D01 & D08; got ${morvAll.join(',')}`);

  // Print full 13-doc audit table
  console.log('\n--- Real 13-Doc Classification Summary (v2) ---');
  for (const d of DOC_BASE) {
    const c = Tax.classify(KB.docToText(d, KBT), d.title, { ownNo: d.no });
    console.log(`  ${d.id.padEnd(12)} PRI:[${c.primary.map(x=>x.id).join(',')}] SEC:[${c.secondary.map(x=>x.id).join(',')}] refs:${c.refs.length}`);
  }
  console.log('');
});

test('Application release version is 5.0.0 in metadata and visible startup/about labels', () => {
  assert.ok(html.includes('name="application-version" content="5.0.0"'));
  assert.ok(html.includes('سامانه مشاور اعتباری نسخه ۵٫۰ (نهایی)'));
  assert.ok(html.includes('نسخه ۵٫۰ (نهایی)</div>'));
  assert.ok(html.includes('<span id="sbVer">نسخه ۵٫۰</span>'),'desktop sidebar footer must state version 5.0 directly');
});

// 4. Knowledge Base integrity tests
const Encyclopedia = require(path.join(ROOT, 'lib/banking_encyclopedia.js'));
const AARAG = require(path.join(ROOT, 'lib/advanced_agentic_rag.js'));
const RAGRel = require(path.join(ROOT, 'lib/rag_relationships.js'));
const RAGReason = require(path.join(ROOT, 'lib/rag_reasoning.js'));
const RAGInf = require(path.join(ROOT, 'lib/rag_inference.js'));
const RAGQuality = require(path.join(ROOT, 'lib/rag_quality.js'));
const RAGPipeline = require(path.join(ROOT, 'lib/rag_orchestrator.js'));
const RAGAdvanced = require(path.join(ROOT, 'lib/rag_advanced.js'));
const RAGCognitive = require(path.join(ROOT, 'lib/rag_cognitive.js'));
const RAGComputational = require(path.join(ROOT, 'lib/rag_computational.js'));
const RAGMemory = require(path.join(ROOT, 'lib/rag_memory.js'));
const RAGCausal = require(path.join(ROOT, 'lib/rag_causal.js'));
const RAGTrust = require(path.join(ROOT, 'lib/rag_trust.js'));
const RAGExtensions = require(path.join(ROOT, 'lib/rag_extension_registry.js'));
test('Advanced Agentic Hybrid RAG v1.0.0 combines expansion, hybrid retrieval, reranking, citations, multi-hop & structured directive analysis', () => {
  assert.strictEqual(AARAG.version, '1.0.0');
  const prior = { id:'old', title:'دستورالعمل قبلی', no:'۱۲۳۴۵۶', date:'۱۴۰۴/۰۱/۰۱', status:'active', text:'ماده ۲. سقف تسهیلات سرمایه در گردش حداکثر ۱۰۰ میلیارد ریال است. درخواست باید همراه وثیقه ملکی باشد.' };
  const fresh = { id:'fresh', title:'بخشنامه جدید اعتباری', no:'۷۷۷۰۰۱', date:'۱۴۰۵/۰۱/۲۰', status:'active', text:'فصل اول کلیات\nماده ۱. این بخشنامه از تاریخ ۱۴۰۵/۰۲/۰۱ لازم الاجرا است.\nماده ۲. کلیه شعب موظفند درخواست تسهیلات را بررسی کنند.\nتبصره ۱. مشتریان واجد شرایط از تخفیف کارمزد برخوردار می‌شوند.\nماده ۳. اعطای تسهیلات بیش از ۱۵۰ میلیارد ریال ممنوع است.\nماده ۴. بخشنامه شماره ۱۲۳۴۵۶ در موارد مغایر جایگزین می‌شود.' };
  const docs=[fresh,prior], chunks=AARAG.chunkDocuments(docs,{maxChars:180,overlap:30});
  assert.ok(chunks.length >= 3);
  assert.ok(AARAG.expandQuery('حداکثر مبلغ تسهیلات').expanded.some(x=>x.term==='credit'));
  const hits=AARAG.retrieve('سقف تسهیلات',chunks,{limit:5});
  assert.ok(hits.length && hits[0].chunk.text.includes('تسهیلات'));
  assert.ok(hits[0].signals.lexical >= 0 && hits[0].rerankScore >= hits[0].score);
  const ans=AARAG.answer('بخشنامه جایگزین شده کدام است؟',chunks,docs,{hops:2,limit:5});
  assert.ok(ans.evidence.some(x=>x.citation.documentId==='fresh'));
  assert.ok(ans.evidence.every(x=>x.citation.title && x.citation.quote && (x.citation.page || x.citation.lineStart)));
  const analysis=AARAG.analyzeDocument(fresh,[prior],{maxChars:180,overlap:30});
  assert.ok(analysis.counts.obligations >= 1);
  assert.ok(analysis.counts.prohibitions >= 1);
  assert.ok(analysis.counts.incentives >= 1);
  assert.ok(analysis.effectiveDates.some(x=>x.date==='1405/02/01'));
  assert.ok(analysis.references.some(x=>x.to==='old' && x.relation==='supersedes'));
  assert.ok(analysis.changes.some(x=>x.priorCitation));
  assert.ok(analysis.disclaimer.includes('تأیید'));
  const abstain=AARAG.answer('پرسش بی‌ارتباط ناشناخته',[],[],{});
  assert.strictEqual(abstain.abstained,true);
  const panel=AARAG.uiReview({full:fresh.text,meta:{title:fresh.title,no:fresh.no,date:fresh.date}});
  assert.ok(panel.includes('Advanced Agentic Hybrid RAG') && panel.includes('پرسش از متن سند'));
});

test('Advanced RAG modular reasoning: multi-step/agents/reflection/CoV, graph, time, conflicts and source validation', () => {
  const prior={id:'old',title:'دستورالعمل قبلی',no:'۱۲۳۴۵۶',date:'۱۴۰۴/۰۱/۰۱',status:'active',text:'ماده ۲. سقف تسهیلات سرمایه در گردش حداکثر ۱۰۰ میلیارد ریال است. درخواست باید همراه وثیقه ملکی باشد.'};
  const fresh={id:'fresh',title:'بخشنامه جدید',no:'۷۷۷۰۰۱',date:'۱۴۰۵/۰۱/۲۰',status:'active',text:'فصل اول کلیات\nماده ۱. این بخشنامه از تاریخ ۱۴۰۵/۰۲/۰۱ لازم الاجرا است.\nماده ۲. کلیه شعب موظفند درخواست تسهیلات را بررسی کنند.\nتبصره ۱. مشتریان واجد شرایط از تخفیف کارمزد برخوردار می‌شوند.\nماده ۳. اعطای تسهیلات بیش از ۱۵۰ میلیارد ریال ممنوع است.\nماده ۴. بخشنامه شماره ۱۲۳۴۵۶ در موارد مغایر جایگزین می‌شود.'};
  const docs=[fresh,prior],chunks=AARAG.chunkDocuments(docs,{maxChars:180,overlap:30}),q='زمان اجرا، الزامات، ممنوعیت و ارتباط بخشنامه جدید چیست؟';
  assert.strictEqual(RAGPipeline.capabilities.length,86);
  assert.strictEqual(RAGAdvanced.capabilities.length,18);
  for (const c of RAGAdvanced.capabilities) assert.ok(c.inputs && c.outputs && c.dependencies && c.qualityMetric, c.id + ' missing operational contract');
  const latent=RAGAdvanced.latentRelationships(chunks,{threshold:0,maxPairs:50});assert.ok(Array.isArray(latent.edges));
  assert.ok(RAGAdvanced.patternMining(chunks).frequentTerms.length>0);
  assert.ok(RAGAdvanced.semanticClusters(chunks).length>0);
  assert.ok(RAGAdvanced.resolveEntities(['بانک شهر','بانک شهر']).some(x=>x.members.length===2));
  assert.ok(RAGAdvanced.knowledgeGaps('سقف یکتای ناشناخته',chunks).missingTerms.includes('ناشناخته'));
  assert.ok(RAGAdvanced.crossReferences(q,chunks,docs).links.length>0);
  assert.strictEqual(RAGAdvanced.multidimensional([{area:'الف',v:2},{area:'الف',v:4}],['area'],'v').groups.area['الف'].mean,3);
  assert.strictEqual(RAGAdvanced.reasonModes([{text:'قاعده نمونه'}],'نتیجه نمونه').deductive.type,'conditional_rule_application');
  assert.ok(RAGAdvanced.analogies(q,chunks,2).length>0);
  assert.ok(RAGAdvanced.adversarial(q,chunks,2).supporting.length>0);
  assert.ok(RAGAdvanced.impactAnalysis(docs,chunks,['fresh']).impacted.length>0);
  assert.strictEqual(RAGAdvanced.route('آمار میانگین نرخ').route,'numeric');
  assert.ok(RAGAdvanced.selectTools('تاریخ اجرای بخشنامه').selected.includes('temporal_scan'));
  assert.strictEqual(RAGAdvanced.domainIntelligence('تسهیلات بانکی').status,'taxonomy_candidate');
  assert.ok(RAGAdvanced.governance({runtimeQuality:{retrievedEvidence:0},confidence:{calibrated:false}}).issues.includes('evidence_below_policy'));
  const bench=RAGAdvanced.benchmark([{id:'ok',input:1,expected:{contains:'ok'}},{id:'throws',input:0}],x=>{if(!x)throw Error('expected');return {answer:'ok'}});assert.strictEqual(bench.summary.cases,2);assert.strictEqual(bench.rows[1].ok,false);
  const pl=RAGReason.plan(q);assert.ok(pl.steps.length>=3);
  const adapt=RAGReason.adaptiveRetrieve(q,chunks,{maxRounds:3,limit:6});assert.ok(adapt.rounds.length>=1);
  const agents=RAGReason.multiAgent(q,chunks);assert.strictEqual(agents.agents.length,5);
  const cov=RAGReason.chainOfVerification(q,chunks);assert.ok(cov.claims.length && cov.claims.some(c=>c.supported));
  const graph=RAGRel.buildGraph(docs,chunks);assert.ok(graph.stats.edges>=1 && RAGRel.traverse(graph,'fresh',2).some(x=>x.to==='old'));
  assert.ok(RAGRel.temporalIndex(docs,chunks).some(x=>x.eventDate==='1405/02/01'));
  assert.ok(RAGRel.detectContradictions(chunks).some(x=>x.status==='candidate_unconfirmed'));
  const cited=AARAG.citation(chunks.find(c=>c.docId==='fresh'&&c.subsection.includes('ماده ۲')));
  assert.strictEqual(RAGRel.verifyCitation(cited.quote,cited,chunks).level,'exactly_cited_claim');
  assert.strictEqual(RAGRel.verifyCitation('ادعای ساختگی بدون شاهد',cited,chunks).valid,false);
  assert.strictEqual(RAGInf.bayesianUpdate(.1,[{label:'مدرک نمونه',likelihoodRatio:4,citation:cited}]).ok,true);
  assert.strictEqual(RAGInf.bayesianUpdate(null,[]).ok,false);
  assert.strictEqual(RAGInf.counterfactual({baseline:100,delta:-20}).result,80);
  assert.strictEqual(RAGInf.scenarioSensitivity({baseline:100,shocks:[{name:'تنش',delta:-15}],threshold:90,direction:'min'}).threshold.breaches.length,1);
  assert.strictEqual(RAGInf.describe([1,2,3]).mean,2);
  assert.strictEqual(RAGInf.predictTrend([1,2,3],2,{citations:[cited]}).forecasts.length,2);
  assert.strictEqual(RAGInf.decisionRank([{name:'الف',scores:{cost:2}}],[{id:'cost',weight:1,direction:'lower'}]).ranking[0].option,'الف');
  assert.ok(RAGInf.causalSignals([{text:'افزایش نرخ باعث کاهش تقاضا شد.',docId:'fresh',title:'بخشنامه'}]).length);
  assert.ok(RAGInf.hypotheses('ممنوعیت تسهیلات',chunks).every(h=>h.status==='untested'));
  assert.ok(RAGInf.rootCauseAnalysis([{symptom:'سقف اعتباری'}],chunks).length);
  assert.strictEqual(RAGInf.causalEffect({treatment:[2,3],control:[1,1],design:'observational',citations:[cited]}).status,'association_only_not_causal');
  assert.strictEqual(RAGInf.testHypothesis({claim:'سقف تسهیلات'},chunks).type,'hypothesis_test_not_fact');
  const qualityCases=[{expectedChunkIds:['a'],retrievedChunkIds:['a'],claims:[{verification:{valid:true,exactQuote:true}}],shouldAbstain:true,abstained:true,calibration:[{confidence:1,correct:true}]}];
  const evalReport=RAGQuality.runEvaluation(qualityCases);assert.strictEqual(evalReport.quality.releaseEligible,true);
  assert.strictEqual(RAGQuality.confidence({coverage:1,citationValidity:1}).calibrated,false);
  const training=Array.from({length:24},(_,i)=>({confidence:.8,correct:i<20}));
  const calibrator=RAGQuality.fitCalibration(training,2);assert.strictEqual(calibrator.ok,true);
  assert.strictEqual(RAGQuality.applyCalibration(.8,calibrator).calibrated,true);
  const proposal=RAGQuality.improvementProposal('synonym',{term:'آزمایشی'});
  assert.strictEqual(RAGQuality.approveImprovement(proposal,evalReport,false).applied,false);
  assert.strictEqual(RAGQuality.approveImprovement(proposal,evalReport,true).applied,false);
  const run=RAGPipeline.run(q,chunks,docs,{limit:8,maxRounds:2});
  assert.ok(run.plan.steps.length>=3 && run.agents.agents.length===5 && run.trace.some(x=>x.step==='multi_step_subqueries'));
  assert.ok(run.runtimeQuality && run.runtimeMs>=0 && typeof run.abstained==='boolean');
  assert.ok(run.advanced.latentRelationships && run.advanced.knowledgeGaps && run.advanced.governance && run.advanced.dynamicRoute);
  assert.strictEqual(run.version,'1.2.0');
  assert.ok(run.cognitiveAnalysis && run.auditRecord && run.capabilityStatus.total===43);
  assert.strictEqual(run.auditRecord.reproducible,true);
  const computed=RAGPipeline.run(q,chunks,docs,{limit:5,maxRounds:1,expression:'x*2+1',variables:{x:4},statisticalSample:[1,2,3,4],seed:77});
  assert.strictEqual(computed.optionalComputations.symbolic.value,9);
  assert.strictEqual(computed.optionalComputations.statisticalInference.seed,77);
  assert.strictEqual(run.advanced.crossReferenceIntelligence.graph.stats.nodes,docs.length);
  const bayesRequest=RAGPipeline.run('احتمال بیزی این وضعیت چقدر است؟',chunks,docs,{limit:5,maxRounds:1});
  assert.strictEqual(bayesRequest.requestedAnalyses.find(x=>x.id==='bayesian').status,'insufficient_input');
});

test('Cognitive/computational/causal/memory/trust modules: unit, integration and analytical checks', () => {
  assert.strictEqual(RAGComputational.evaluateExpression('(x+2)*3-1',{x:2}).value,11);
  assert.throws(()=>RAGComputational.evaluateExpression('x+1',{x:'bad'}),/variable_missing/);
  const optimum=RAGComputational.goldenSection(x=>(x-3.25)**2,-5,10);assert.ok(Math.abs(optimum.x-3.25)<1e-4&&optimum.converged);
  const knap=RAGComputational.knapsack([{id:'a',weight:3,value:4},{id:'b',weight:4,value:5},{id:'c',weight:2,value:3}],6);assert.strictEqual(knap.totalValue,8);
  const constrained=RAGComputational.constraintOptimize([{id:'a',v:4},{id:'b',v:8}],[{id:'vmax',test:x=>x.v<=6}],x=>x.v,'max');assert.strictEqual(constrained.best.candidate.id,'a');
  const boot1=RAGComputational.bootstrapMean([1,2,3,4,5],{iterations:500,seed:123}),boot2=RAGComputational.bootstrapMean([1,2,3,4,5],{iterations:500,seed:123});assert.deepStrictEqual(boot1.interval,boot2.interval);
  const mc1=RAGComputational.monteCarlo(r=>r(),{iterations:5000,seed:42}),mc2=RAGComputational.monteCarlo(r=>r(),{iterations:5000,seed:42});assert.strictEqual(mc1.mean,mc2.mean);assert.ok(Math.abs(mc1.mean-.5)<.03);assert.strictEqual(RAGComputational.monteCarlo(r=>r(),{iterations:100,seed:0}).seed,0);
  const forecast=RAGComputational.timeSeriesForecast([2,4,6,8,10,12],2,{iterations:500,seed:9});assert.strictEqual(forecast.forecasts.length,2);assert.deepStrictEqual(forecast.forecasts,RAGComputational.timeSeriesForecast([2,4,6,8,10,12],2,{iterations:500,seed:9}).forecasts);
  const tree=RAGComputational.scenarioTree({id:'root',children:[{probability:.25,node:{id:'down',value:0}},{probability:.75,node:{id:'up',value:10}}]});assert.strictEqual(tree.expected,7.5);
  assert.strictEqual(RAGComputational.robustOptimize([{id:'a'},{id:'b'}],[{values:{a:5,b:3}},{values:{a:-2,b:2}}]).selected.option.id,'b');
  assert.ok(RAGCognitive.hierarchicalPlan('تحلیل علت و زمان اجرای مقرره').goal.children.length>0);
  assert.ok(RAGCognitive.recursiveSolve('زمان اجرا و علت تعارض اسناد',[],{maxDepth:2,maxNodes:12}).nodes<=12);
  assert.ok(RAGCognitive.cognitiveErrorAudit([{claim:'حد ۱۰۰',citation:{documentId:'x',page:1}}],[{docId:'x',page:1,text:'مقدار مستند ۲۰ است'}])[0].issues.includes('numeric_claim_not_found_in_cited_chunk'));
  const mem=RAGMemory.createSession();assert.strictEqual(mem.remember({content:'روند عملیاتی ثبت پرونده',citation:{documentId:'d1',page:2},kind:'procedure'}).ok,true);assert.strictEqual(mem.remember({content:'محرمانه',sensitive:true,citation:{documentId:'d1'}}).ok,false);assert.ok(mem.search('ثبت پرونده').length);assert.strictEqual(mem.consolidate().groups.length,0);assert.strictEqual(mem.capabilities.persistentLongTermMemory,false);
  const updated=mem.update('memory-1',{content:'روند اصلاح‌شده ثبت پرونده'},{documentId:'d2',page:4});assert.strictEqual(updated.ok,true);assert.strictEqual(mem.list().find(x=>x.id==='memory-1').status,'superseded');
  const scm={nodes:[{id:'Y',parents:['X'],equation:c=>2*c.X}],assumptions:['ساختار خطی ثابت'],citations:[{documentId:'study1'}]};assert.strictEqual(RAGCausal.evaluateSCM(scm,{X:2},{}).values.Y,4);assert.strictEqual(RAGCausal.scmEffect(scm,{X:2},[{}, {X:3}],'Y').difference,2);assert.throws(()=>RAGCausal.evaluateSCM({nodes:[{id:'a',parents:['b'],equation:()=>1},{id:'b',parents:['a'],equation:()=>1}]},{},{}),/cycle/);
  assert.strictEqual(RAGCausal.mediation({a:2,b:3,seA:.1,seB:.2,citations:[{documentId:'d'}]}).indirectEffect,6);assert.strictEqual(RAGCausal.differenceInDifferences({treatedPre:10,treatedPost:14,controlPre:8,controlPost:9,citations:[{documentId:'d'}]}).estimate,3);assert.strictEqual(RAGCausal.causalReadiness([]).status,'causal_identification_not_performed');
  assert.strictEqual(RAGTrust.explainLinear({intercept:1,features:{a:2,b:3},weights:{a:4,b:-1}}).reconstructedScore,6);
  const audit=RAGTrust.auditAnalysis({moduleVersion:'test-1',inputs:{a:1},output:{b:2},sources:[{id:'s'}],assumptions:[],method:'test',deterministic:true,stochastic:false});assert.strictEqual(audit.reproducible,true);assert.strictEqual(audit.inputFingerprint,RAGTrust.auditAnalysis({moduleVersion:'test-1',inputs:{a:1},output:{b:2},sources:[{id:'s'}],assumptions:[],method:'test',deterministic:true,stochastic:false}).inputFingerprint);
  const trail=RAGTrust.createAuditTrail();trail.append({action:'run'});trail.append({action:'review'});assert.strictEqual(trail.verify(),true);
  assert.strictEqual(RAGTrust.dataQuality([{id:1,n:'x',src:null},{id:1,n:2,src:'s'}],{idField:'id',required:['n'],numeric:['n'],sourceField:'src'}).counts.invalidNumeric,1);
  assert.strictEqual(RAGTrust.biasMetrics([{g:'A',p:1},{g:'A',p:0},{g:'B',p:0}],{group:'g',selected:'p',minimumGroupSize:1}).selectionRateGap,.5);
  assert.strictEqual(RAGTrust.fallbackChain([{id:'fails',run(){throw Error('offline')}},{id:'works',run(){return {ok:true,value:7}}}]).selected,'works');
  assert.strictEqual(RAGExtensions.features.length,43);assert.strictEqual(RAGExtensions.toolAssessments.length,8);assert.strictEqual(RAGExtensions.features.find(x=>x.id==='Causal Discovery').status,'not_implemented_by_design');
});

test('Analytical correctness: seeded simulation, forecast intervals and probability trees reproduce exactly', () => {
  const a=RAGComputational.monteCarlo(r=>r()*10,{iterations:1200,seed:2026}),b=RAGComputational.monteCarlo(r=>r()*10,{iterations:1200,seed:2026});
  assert.deepStrictEqual(a,b);
  assert.ok(Math.abs(a.mean-5)<0.25);
  const f1=RAGComputational.timeSeriesForecast([10,12,14,16,18,20],3,{iterations:700,seed:17});
  const f2=RAGComputational.timeSeriesForecast([10,12,14,16,18,20],3,{iterations:700,seed:17});
  assert.deepStrictEqual(f1.forecasts,f2.forecasts);
  assert.ok(f1.forecasts[0].median>20 && f1.forecasts[2].median>f1.forecasts[0].median);
  assert.throws(()=>RAGComputational.scenarioTree({children:[{probability:.4,node:{value:1}}]}),/sum_to_one/);
});

test('Integration/readiness: registry distinguishes local tools from missing model/storage infrastructure', () => {
  assert.strictEqual(RAGExtensions.features.length,43);
  assert.strictEqual(RAGExtensions.summary().implemented,15);
  assert.strictEqual(RAGExtensions.summary().reused,7);
  assert.strictEqual(RAGExtensions.summary().needsInfrastructure,3);
  assert.strictEqual(RAGExtensions.toolAssessments.length,8);
  assert.ok(RAGExtensions.toolAssessments.every(t=>t.decision==='not_added'&&t.reason));
  assert.strictEqual(RAGTrust.capabilityRegistry().learnedModelEnsemble.available,false);
  assert.strictEqual(RAGExtensions.features.find(x=>x.id==='Long-Term Semantic Memory').status,'requires_storage_backend');
  assert.strictEqual(RAGExtensions.features.find(x=>x.id==='Dynamic Model Routing').status,'local_tool_routing_only');
});

test('BankingEncyclopedia v2 has 37 searchable entries, including detailed check-law workflows', () => {
  assert.strictEqual(Encyclopedia.version, '2.0.0');
  assert.strictEqual(Encyclopedia.entries.length, 37);
  assert.ok(Encyclopedia.entries.filter(e => /چک/.test(e.title)).length >= 18);
  for (const q of ['صیاد','انتقال چک','گواهی عدم پرداخت','رفع سوءاثر','چک تضمین‌شده','چک الکترونیکی','خرید دین','AML']) {
    assert.ok(Encyclopedia.search(q).length > 0, `Encyclopedia query missing: ${q}`);
  }
  for (const e of Encyclopedia.entries) {
    for (const k of ['definition','regulations','steps','risks','state','sources']) assert.ok(e[k], `missing ${k}: ${e.title}`);
  }
});

test('BankingKB has 12 source categories, 48 sources, zero dangling refs, exact read-level counts', () => {
  assert.strictEqual(KB.SOURCE_CATEGORIES.length, 12);
  assert.strictEqual(KB.SOURCES.length, 48);
  const validCat = new Set(KB.SOURCE_CATEGORIES.map(c => c.id));
  const validRead = new Set(Object.keys(KB.READ_LABELS));
  const validLegal = new Set(Object.keys(KB.LEGAL_LABELS));
  const srcIds = new Set();
  for (const s of KB.SOURCES) {
    assert.ok(!srcIds.has(s.id), 'Duplicate source ID: ' + s.id);
    srcIds.add(s.id);
    assert.ok(validCat.has(s.cat), 'Bad cat on ' + s.id);
    assert.ok(validRead.has(s.read_level), 'Bad read_level on ' + s.id);
    assert.ok(validLegal.has(s.legal_status), 'Bad legal_status on ' + s.id);
    for (const k of ['title','pub_date','effective_date','last_updated','issuer','key_terms','requirements','links','conflicts','storage_target','citation']) {
      assert.ok(s[k] !== undefined && s[k] !== null && (Array.isArray(s[k]) || String(s[k]).length > 0), `Missing field ${k} on ${s.id}`);
    }
  }
  for (const s of KB.SOURCES) {
    for (const lk of s.links) assert.ok(srcIds.has(lk), `Dangling link ${lk} in ${s.id}`);
  }
  const cov = KB.computeCoverage().summary;
  assert.strictEqual(cov.fetched_full_or_summary, 6);
  assert.strictEqual(cov.internal_kbt_ocr, 6);
  assert.strictEqual(cov.verified_search_excerpt, 24);
  assert.strictEqual(cov.catalog_reference_unread, 12);
  assert.strictEqual(cov.fetched_full_or_summary + cov.internal_kbt_ocr + cov.verified_search_excerpt + cov.catalog_reference_unread, 48);
});

test('BankingKB has 32 entries covering B01..B32, all 15 mandatory fields & valid sources', () => {
  assert.strictEqual(KB.ENTRIES.length, 32);
  const srcIds = new Set(KB.SOURCES.map(s => s.id));
  const branches = new Set();
  const fields = ['title','category','definition','theory','laws_iran','intl_standards','methods','formulas','steps','units','errors','risks','cases','sources','last_reviewed'];
  for (const e of KB.ENTRIES) {
    assert.ok(!branches.has(e.branch), 'Duplicate branch ' + e.branch);
    branches.add(e.branch);
    for (const f of fields) {
      assert.ok(e[f] !== undefined && e[f] !== null, `Missing ${f} on ${e.id}`);
      if (typeof e[f] === 'string') assert.ok(e[f].trim().length > 0, `Empty string ${f} on ${e.id}`);
      if (Array.isArray(e[f])) assert.ok(e[f].length > 0, `Empty array ${f} on ${e.id}`);
    }
    for (const sid of e.sources) assert.ok(srcIds.has(sid), `Dangling source ${sid} in ${e.id}`);
  }
  for (const b of Tax.BRANCHES) assert.ok(branches.has(b.id), 'Uncovered branch ' + b.id);
});

test('BankingKB.answerQuery satisfies 10-point standard across critical queries', () => {
  const fx = KB.answerQuery('آیا پیش‌نویس حدود وضعیت باز ارزی بهمن ۱۴۰۴ لازم‌الاجراست؟', { docBase: DOC_BASE, kbt: KBT });
  assert.ok(fx.warnings.some(w => w.includes('پیش‌نویس')), 'FX query must warn draft');
  assert.ok(fx.matched_entries.some(e => e.id === 'E10'));

  const omo = KB.answerQuery('دالان نرخ سود و عملیات بازار باز آبان ۱۴۰۵ چند درصد است؟', { docBase: DOC_BASE, kbt: KBT });
  assert.ok(omo.warnings.some(w => w.includes('نیازمند تأیید نسخه رسمی')), 'OMO query must warn UNK news source');

  const ftp = KB.answerQuery('فرمول FTP و RAROC را محاسبه کن', { docBase: DOC_BASE, kbt: KBT });
  assert.ok(ftp.formulas.some(f => f.text.includes('RAROC')));

  const scf = KB.answerQuery('اوراق گام و برات کارت و استعلام مؤدیان', { docBase: DOC_BASE, kbt: KBT });
  assert.ok(scf.matched_entries.some(e => e.id === 'E25'));
  assert.ok(scf.internal_hits.some(h => h.id === 'd_gamcard' || h.id === 'd_barat'), 'SCF query should retrieve real internal m1 docs');

  const ai = KB.answerQuery('هوش مصنوعی در بانکداری ایران', { docBase: DOC_BASE, kbt: KBT });
  assert.ok(ai.gaps.some(g => g.includes('هوش مصنوعی')), 'AI query must note Iran policy gap');

  const miss = KB.answerQuery('زیگزاگ کوانتومی زحل در آب‌نبات', { docBase: DOC_BASE, kbt: KBT });
  assert.strictEqual(miss.matched_entries.length, 0);
  assert.ok(miss.gaps.some(g => g.includes('یافت نشد')), 'Unknown query must state lack of info');
});

test('BankingKB.importUpdatePack updates sources & logs without mutating baseline check order', () => {
  const beforeLen = KB.SOURCES.length;
  const beforeLog = KB.UPDATE_LOG.length;
  const res = KB.importUpdatePack({
    sources: [{ id:'SRC-TEST-01', cat:'SC01', title:'تست', pub_date:'1405', effective_date:'1405', last_updated:'1405', issuer:'Test', read_level:'fetched_full_or_summary', read_detail:'test', legal_status:'CUR', jurisdiction:'IR', key_terms:['test'], requirements:'test', links:[], conflicts:'none', storage_target:'B01', citation:'test' }]
  });
  assert.strictEqual(res.addedSources, 1);
  assert.strictEqual(KB.SOURCES.length, beforeLen + 1);
  assert.strictEqual(KB.UPDATE_LOG.length, beforeLog + 1);
  // rollback test item
  KB.SOURCES.pop();
  KB.UPDATE_LOG.shift();
});

test('sw.js bumps cache to v39 and precaches modular Advanced RAG engines and DENO NEXUS', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes('shahr-pc-unified-v39'));
  assert.ok(html.indexOf('src="lib/rag_extension_registry.js"')<html.indexOf('src="lib/rag_orchestrator.js"'),'registry must load before orchestrator initialization');
  for (const f of ['advanced_agentic_rag.js','rag_relationships.js','rag_reasoning.js','rag_inference.js','rag_quality.js','rag_orchestrator.js','rag_advanced.js','rag_cognitive.js','rag_computational.js','rag_memory.js','rag_causal.js','rag_trust.js','rag_extension_registry.js','deno_intelligence.js','deno_ui.js']) {
    assert.ok(sw.includes('./lib/' + f), 'sw.js missing ' + f);
    assert.ok(html.includes('src="lib/' + f + '"'), 'index.html missing ' + f);
  }
  for (const f of ['fa_norm.js','banking_taxonomy_v2.js','banking_knowledge_base.js','banking_engine_ui.js','pro_banking_calc.js','pro_banking_ui.js','avg_coef_advisor.js','suite_hub.js','scenario_ai.js','scenario_builder.js','circular_architect.js','circular_ai.js','circular_cof_econ.js','bank_credit_intelligence.js','circular_scenario_bridge.js']) {
    assert.ok(sw.includes('./lib/' + f), 'sw.js missing ' + f);
    assert.ok(html.includes('src="lib/' + f + '"'), 'index.html missing ' + f);
  }
});

// 4b. ProBankingCalc (12 international 2026 banking tools) verification
const Pro = require(path.join(ROOT, 'lib/pro_banking_calc.js'));
test('ProBankingCalc OPE25 SMA, CRE20 & Output Floor match BIS specs', () => {
  // BIS OPE25 footnote 3: BI = 35bn -> BIC = 5.37bn
  const sma = Pro.calcSMA({ intInc: 35, intExp: 0, iea: 0, divInc: 0, feeInc: 0, feeExp: 0, otherOpInc: 0, otherOpExp: 0, tradingPL: 0, bankingPL: 0, regime: 'EU_CRR3_ILM1' });
  assert.strictEqual(sma.bi, 35);
  assert.strictEqual(sma.bic, 5.37);
  assert.strictEqual(sma.ilm, 1);
  assert.strictEqual(sma.rwa, 12.5 * 5.37);

  const smaLoss = Pro.calcSMA({ intInc: 10, intExp: 0, feeInc: 5, regime: 'BCBS', annualLosses: [1,1,1,1,1,1,1,1,1,1] });
  assert.ok(smaLoss.ilm > 1, 'High losses should yield ILM > 1 under BCBS');

  assert.strictEqual(Pro.cre20RiskWeight({ exposureClass: 'res_re', ltv: 75, cfDependent: false, ead: 100 }).rw, 30);
  assert.strictEqual(Pro.cre20RiskWeight({ exposureClass: 'res_re', ltv: 110, cfDependent: true, currencyMismatch: true, ead: 100 }).rw, 150);
  assert.strictEqual(Pro.cre20RiskWeight({ exposureClass: 'unrated_sme', ead: 100 }).rw, 85);

  const of = Pro.calcOutputFloor(120, 200, 'EU_CRR3');
  assert.strictEqual(of.firstBindYear, 2028); // 60%*200=120 equal; 65%*200=130 binds!
  assert.strictEqual(of.rows[of.rows.length - 1].finalRWA, 145); // 72.5%*200
});

test('ProBankingCalc IFRS9 ECL, Liquidity/CAMELS, SRP31 d578, RAROC & FRTB ES', () => {
  const s2 = Pro.calcIFRS9ECL({ ead: 1000, lgd: 45, eir: 20, origPD12: 1.5, currPD12: 4.2, dpd: 35, maturityYears: 5 });
  assert.strictEqual(s2.stage, 2);
  const s3 = Pro.calcIFRS9ECL({ ead: 1000, lgd: 45, eir: 20, dpd: 95, maturityYears: 5 });
  assert.strictEqual(s3.stage, 3);
  assert.ok(s3.interestAccrualBase < 1000, 'Stage 3 interest must accrue on net carrying amount');

  const lq = Pro.calcLiquidityAndCAMELS({ hqlaL1: 110, hqlaL2A: 30, hqlaL2B: 10, outflows30: 150, inflows30: 40, asf: 620, rsf: 510, tier1: 54, totalExposure: 900 });
  assert.ok(lq.lcr.pass && lq.nsfr.pass && lq.leverage.pass);
  assert.ok(lq.camels.composite >= 1 && lq.camels.composite <= 5);

  assert.deepStrictEqual([Pro.SRP31_SHOCKS.USD.p, Pro.SRP31_SHOCKS.USD.s, Pro.SRP31_SHOCKS.USD.l], [200, 300, 225]);
  assert.deepStrictEqual([Pro.SRP31_SHOCKS.EUR.p, Pro.SRP31_SHOCKS.EUR.s, Pro.SRP31_SHOCKS.EUR.l], [225, 350, 200]);
  assert.deepStrictEqual([Pro.SRP31_SHOCKS.GBP.p, Pro.SRP31_SHOCKS.GBP.s, Pro.SRP31_SHOCKS.GBP.l], [275, 425, 250]);
  const ir = Pro.calcIRRBB({ currency: 'USD', tier1: 180 });
  assert.strictEqual(ir.scenarios.length, 6);

  const ra = Pro.calcRAROC({ exposure: 100, ecRatioPct: 10, loanRatePct: 23, baseFtpPct: 16, liqPremPct: 2, feePct: 1, opCostPct: 1.5, pdPct: 2.5, lgdPct: 40, taxPct: 25, hurdlePct: 25 });
  assert.strictEqual(ra.rarocPct, 39.75);
  assert.strictEqual(ra.eva, 1.48); // round(1.475, 2) = 1.48

  const par = Pro.calcBondAndMarketRisk({ face: 1000, couponPct: 20, price: 1000, years: 3, freq: 2, portfolioValue: 1000, dailyVolPct: 1.0, horizonDays: 1 });
  assert.ok(Math.abs(par.ytmPct - 20) < 0.05, 'Par bond YTM must equal coupon rate');
  assert.ok(Math.abs(par.esMult975 - 2.3378) < 0.001);
});

test('ProBankingCalc Altman/Beneish, Benford/AML, MRM, ISO 20022 SR2026 & UCP600/URDG758', () => {
  const cf = Pro.calcCorporateForensics({ ca:420, cl:230, ta:950, re:160, ebit:145, equity:380, tl:570, sales:1100, salesPrev:850, ar:210, arPrev:120, cogs:720, cogsPrev:530, inv:130, ap:95, ni:105, cfo:25, ppe:360, ppePrev:340, caPrev:320, clPrev:180, taPrev:780, dep:30, depPrev:32, sga:110, sgaPrev:85, ltd:240, ltdPrev:190 });
  assert.strictEqual(Math.round((cf.altman.zEM - cf.altman.zNonMfg) * 100) / 100, 3.25);
  assert.strictEqual(cf.beneish.suspicious, true);

  const bf = Pro.calcBenford('۹۸۵۰۰۰۰۰, 97200000, 99100000, 96800000, 95400000, 98900000, 99500000, 97800000, 96200000, 98100000, 99000000, 98000000, 97500000, 96000000, 95500000, 98300000, 97100000, 99200000, 98400000, 97600000, 96500000, 95800000, 98700000, 97300000, 99300000, 98200000, 97900000, 96600000, 95900000, 98600000', 100000000);
  assert.strictEqual(bf.n, 30);
  assert.strictEqual(bf.structuringHits, 30);
  assert.ok(bf.chi2Reject);
  assert.ok(Pro.calcAMLRisk({ customer: 4, geography: 4, product: 4, channel: 4, isPEP: true, sanctionHit: true }).score >= 75);

  const mrm = Pro.calcModelMonitoring([
    { band:'B1', expPct:20, actPct:12, predPD:0.8, obsDR:1.0 },
    { band:'B2', expPct:30, actPct:22, predPD:2.0, obsDR:2.4 },
    { band:'B3', expPct:30, actPct:36, predPD:6.0, obsDR:6.8 },
    { band:'B4', expPct:20, actPct:30, predPD:18.0, obsDR:20.0 }
  ]);
  assert.ok(mrm.psi > 0 && mrm.ks > 0 && mrm.gini > 0 && mrm.brierScore > 0);

  assert.strictEqual(Pro.validateIBAN('DE89370400440532013000').valid, true);
  assert.strictEqual(Pro.validateIBAN('DE89370400440532013001').valid, false);
  assert.strictEqual(Pro.validateLEI('5493006MHB84DD0ZWV18').valid, true);
  assert.strictEqual(Pro.validateBIC('DEUTDEFFXXX').valid, true);
  assert.strictEqual(Pro.validateLuhn('4539148803436467').valid, true);

  const badIso = Pro.buildPacs008({ rail:'CBPR+', chrgBr:'SLEV', dbtrBIC:'DEUTDEFFXXX', cdtrBIC:'BNPAFRPPXXX', dbtrTown:'', dbtrCountry:'', cdtrTown:'Paris', cdtrCountry:'FR' });
  assert.strictEqual(badIso.valid, false);
  const okIso = Pro.buildPacs008({ rail:'CBPR+', chrgBr:'SHAR', dbtrBIC:'DEUTDEFFXXX', cdtrBIC:'BNPAFRPPXXX', dbtrTown:'Frankfurt', dbtrCountry:'DE', cdtrTown:'Paris', cdtrCountry:'FR' });
  assert.strictEqual(okIso.valid, true);
  assert.ok(okIso.xml.includes('<TwnNm>Frankfurt</TwnNm>') && okIso.xml.includes('<UETR>'));

  const tr = Pro.calcTradeDeadlines({ rule:'UCP600', weekendMode:'IR', eventDate:'2026-12-16', shipmentDate:'2026-12-05' });
  assert.strictEqual(tr.items.length, 2);
  assert.strictEqual(Pro.GLOBAL_OSS_BENCHMARK.length, 11);
});

// 4c. AvgCoefAdvisor v2.0 tested against REAL AVT / HAMDELI / STAFF from index.html
test('AvgCoefAdvisor evaluates REAL Bank Shahr AVT (7 tables), HAMDELI, STAFF & clause 24 4x cap', () => {
  const vm = require('vm');
  const avtMatch = html.match(/const AVT=(\{[\s\S]*?\});\s*\nconst AV_NO/);
  const hamMatch = html.match(/const HAMDELI=(\{[^;]+\});/);
  const stfMatch = html.match(/const STAFF=(\{[\s\S]*?\n\};)/);
  assert.ok(avtMatch && hamMatch && stfMatch, 'Could not extract AVT/HAMDELI/STAFF from index.html');
  const sb = { console, Math, Date, Number, String, Array, Object, Set, Map, RegExp, JSON, Error, pv: k => ({avgCoefThr:10, avgCoefMax:4, morvAvg:10, lcAvgPct:5})[k] };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(`window.AVT = ${avtMatch[1]}; window.HAMDELI = ${hamMatch[1]}; window.STAFF = ${stfMatch[1]}`, sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/avg_coef_advisor.js'), 'utf8'), sb);
  const A = sb.AvgCoefEngine;

  // Clause 24 (59251): ceiling 4x above 10bn
  assert.strictEqual(A.applyCapRule(1, 6, 10, 4).cap, 6);
  assert.strictEqual(A.applyCapRule(2, 6, 10, 4).cap, 10);
  assert.strictEqual(A.applyCapRule(2, 6, 10, 4).capped, true);
  assert.strictEqual(A.applyCapRule(4, 6, 10, 4).cap, 16);
  assert.strictEqual(A.applyCapRule(4, 6, 10, 4).effCoef, 4);
  assert.strictEqual(A.calcNeedAvg(6, 6, 10, 4), 1);
  assert.strictEqual(A.calcNeedAvg(16, 6, 10, 4), 4);

  // Exact annuity EAR check: 23% nominal monthly -> ~25.59% EAR when k=0, higher when k=3 buildUp
  const cf0 = A.buildOptionCashFlows({ kind:'inst', n:12, k:0, ratePct:23, depRate:0, oppRate:20, loan:100, avgUsed:0, buildUp:false });
  assert.ok(Math.abs(cf0.allInEAR - 25.59) < 0.25, 'Expected EAR ~25.59%, got ' + cf0.allInEAR);
  const cf3 = A.buildOptionCashFlows({ kind:'inst', n:12, k:3, ratePct:23, depRate:0, oppRate:20, loan:100, avgUsed:100, buildUp:true });
  assert.ok(cf3.allInEAR > cf0.allInEAR && cf3.oppCost > 0, 'Build-up holding must raise economic cost');

  // Full grid evaluation across all 7 real tables + Hamdeli
  const ev = A.evaluateAllOptions({ avgAmt:25, targetLoan:60, maxK:6, oppRate:20, buildUp:true, ptype:'legal', sector:'production' });
  assert.ok(ev.totalEvaluated > 200, 'Expected >200 combos evaluated, got ' + ev.totalEvaluated);
  assert.strictEqual(ev.winners.length, 3);
  assert.strictEqual(new Set(ev.winners.map(w => w.opt.code)).size, 3, 'Winners must be 3 distinct strategies');

  // Municipality excludes Hamdeli
  const evMuni = A.evaluateAllOptions({ avgAmt:25, targetLoan:40, maxK:6, ptype:'legal', sector:'muni' });
  assert.ok(!evMuni.all.some(x => x.kind === 'ham'), 'Municipality must exclude Hamdeli');

  // Impossible target triggers rescue guidance
  const evBad = A.evaluateAllOptions({ avgAmt:1, targetLoan:200, maxK:3, maxInstallment:1 });
  assert.strictEqual(evBad.exactMatch, false);
  assert.ok(evBad.rescue.length > 0);

  // Compare strategies: st5 strictly beats cur on both interest & opportunity cost
  const cmp = A.compareDepositStrategies({ loanAmt:20, term:12, k:3, oppRate:20, buildUp:true });
  const cCur = cmp.strategies.find(s => s.id === 'cur');
  const cSt5 = cmp.strategies.find(s => s.id === 'st5');
  assert.ok(cCur && cSt5 && cSt5.econCost < cCur.econCost, 'st5 must strictly beat cur');

  // Build-up simulator unlocks deterministically
  const sim = A.simulateBuildUp({ curBal:10, monthlyAdd:6, targetLoan:30, kind:'inst', dep:'st5', term:12, k:3, horizon:18 });
  assert.ok(sim.ok && sim.unlockMonth >= 3 && sim.unlockMonth <= 18);

  // Split-deposit bundle: exact conservation (no double-counting!) & official 882343 committee benchmark
  const bnd = A.buildBundleStrategy({ totalAvg:25, mainLoan:30, dep:'st5', k:3, term:12, sales:300, payroll:100, staffLvl:2, staffDigi:true, ptype:'legal', sector:'production', cheques:[{amt:10,days:60},{amt:8,days:90}] });
  assert.ok(Math.abs((bnd.mainUsedAvg + bnd.deinUsedAvg + bnd.freeAvg) - 25) < 0.05, 'No double-counting invariant');
  assert.strictEqual(bnd.staffFromPayroll.mr18_36, 18); // circular 882343 official example: 100bn DigiShahr committee = 18bn!
  assert.ok(bnd.nonConsuming.some(x => x.val === 'فعال'));

  // Compliance checks & Advisory pitch
  const cm = A.checkCompliance({ avgAmt:0, targetLoan:120, k:3, dep:'fx', ptype:'legal', sector:'production', nomCoef:6 });
  assert.ok(cm.issues.length >= 4);
  const pt = A.buildAdvisoryPitch({ custName:'شرکت تست', avgAmt:25, targetLoan:60, evalRes:ev });
  assert.ok(pt.whatsapp.includes('شرکت تست') && pt.memo.includes('۵۹۲۵۱') && pt.objections.length === 6);
});

// 4d. ScenarioBuilder Engine tested against REAL AVT, HAMDELI, STAFF, AvgCoefEngine & ProBankingCalc
test('ScenarioEngine evaluates 4 presets, 23 services, hard blocks, muni exclusions, optimize_all & valid SVG', () => {
  const vm = require('vm');
  const avtMatch = html.match(/const AVT=(\{[\s\S]*?\});\s*\nconst AV_NO/);
  const hamMatch = html.match(/const HAMDELI=(\{[^;]+\});/);
  const stfMatch = html.match(/const STAFF=(\{[\s\S]*?\n\};)/);
  const sb = { console, Math, Date, Number, String, Array, Object, Set, Map, RegExp, JSON, Error, pv: k => ({avgCoefThr:10, avgCoefMax:4, morvAvg:10, lcAvgPct:5})[k] };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(`window.AVT = ${avtMatch[1]}; window.HAMDELI = ${hamMatch[1]}; window.STAFF = ${stfMatch[1]}`, sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/pro_banking_calc.js'), 'utf8'), sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/avg_coef_advisor.js'), 'utf8'), sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/scenario_builder.js'), 'utf8'), sb);
  const SE = sb.ScenarioEngine;

  assert.strictEqual(SE.TREE_CATS.length, 4);
  assert.strictEqual(SE.CATALOG.length, 23);
  assert.strictEqual(Object.keys(SE.PRESETS).length, 4);

  // Evaluate all 4 presets cleanly with Basel/RAROC snapshot
  for (const [k, pr] of Object.entries(SE.PRESETS)) {
    const ev = SE.evaluateScenario({ ...pr, custName: pr.name });
    assert.ok(ev.nodes.length === pr.nodes.length, `node count mismatch on ${k}`);
    assert.ok(ev.edges.length === pr.nodes.length, `edge count mismatch on ${k}`);
    assert.ok(ev.totals.all > 0 && ev.health >= 5 && ev.health <= 100);
    assert.ok(ev.proSnap && ev.proSnap.rwa > 0 && Number.isFinite(ev.proSnap.raroc), `missing proSnap on ${k}`);
    const svg = SE.buildFlowSVG({ ...ev, custName: pr.name }, ev.nodes[0].uid, true);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && svg.endsWith('</svg>'));
    assert.ok(!svg.includes('undefined') && !svg.includes('NaN'), `SVG contains undefined/NaN on ${k}`);
    assert.ok(svg.includes('viewBox="0 0 1140 '), `expected compact 1140 width on ${k}`);
    assert.ok(svg.includes('id="scArrAvg"') && svg.includes('id="scSh"') && svg.includes('راهنمای خطوط و وضعیت‌ها'), `missing markers/shadow/legend on ${k}`);
    const fontSizes = [...svg.matchAll(/font-size="([\d.]+)"/g)].map(m => +m[1]);
    assert.ok(Math.min(...fontSizes) >= 8.0, `font size too small (${Math.min(...fontSizes)}) on ${k}`);
  }
  assert.strictEqual(SE.version, '3.1.0');
  const sensitivityInput=JSON.parse(JSON.stringify(SE.PRESETS.corp_prod));
  const sensitivityBefore=JSON.stringify(sensitivityInput);
  const sensitivity=SE.analyzeSensitivity(sensitivityInput,10);
  assert.ok(sensitivity.rows.length>0 && sensitivity.rows.some(r=>r.id==='wc'));
  assert.strictEqual(sensitivity.mutatedInput,false);
  assert.strictEqual(JSON.stringify(sensitivityInput),sensitivityBefore,'sensitivity tool must be read-only');
  assert.strictEqual(SE.analyzeSensitivity(sensitivityInput,40).changePct,25,'sensitivity perturbation must be capped');
  assert.strictEqual(SE.SVG_W, 1140);
  assert.strictEqual(SE.LAYOUT_MODES.length, 4);
  assert.strictEqual(SE.EDGE_STYLES.length, 3);
  // Check all 4 layout modes x 3 edge styles produce clean LTR-anchored SVG with clipPaths and zero NaN/undefined
  const cpEv = SE.evaluateScenario({ ...SE.PRESETS.corp_prod, custName: 'شرکت تولیدی افق & آزمایش' });
  for (const lm of SE.LAYOUT_MODES) {
    // Assert zero overlapping card boxes in default layout across ALL presets!
    for (const pk of Object.keys(SE.PRESETS)) {
      const evP = SE.evaluateScenario(SE.PRESETS[pk]);
      const L = SE.computeLayout(evP, lm.id, {});
      const boxes = [L.custPos, ...Object.values(L.srcPos), ...Object.values(L.svcPos), ...L.outPos];
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          assert.ok(!(overlapX > 2 && overlapY > 2), `Card overlap in ${pk}/${lm.id}: ${a.dkey} vs ${b.dkey} (${overlapX}x${overlapY})`);
        }
      }
    }
    for (const es of SE.EDGE_STYLES) {
      const s = SE.buildFlowSVG(cpEv, null, true, '', { layoutMode: lm.id, edgeStyle: es.id });
      assert.ok(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && s.endsWith('</svg>'));
      assert.ok(!s.includes('direction:rtl'), `SVG must NOT use direction:rtl (breaks text-anchor="end" in Chromium/Firefox) in ${lm.id}/${es.id}`);
      assert.ok(s.includes('direction:ltr') && s.includes('id="scCl_cust"') && s.includes('id="scCl_hdr"'), `Missing LTR anchor or clipPaths in ${lm.id}/${es.id}`);
      assert.ok(!s.includes('undefined') && !s.includes('NaN'), `NaN/undefined in ${lm.id}/${es.id}`);
    }
  }
  // Check manual drag offset dynamically expands export viewBox (no clipping)
  const draggedSvg = SE.buildFlowSVG(cpEv, null, true, '', { layoutMode:'flow', edgeStyle:'ortho', manualOffsets:{ cust:{ dx:220, dy:-60 }, 'svc:wc':{ dx:-120, dy:80 } } });
  const vbDrag = draggedSvg.match(/viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/);
  assert.ok(vbDrag && +vbDrag[3] > 1250, 'Dragged card must expand export viewBox width');
  // Check anti-collision spacing of Corridor B edge label pills on 7-node corp_prod preset
  const cpSvg = SE.buildFlowSVG(cpEv, null, true);
  const pillYs = [...cpSvg.matchAll(/<g filter="url\(#scShPill\)">\s*<rect x="[^"]+" y="([\d.]+)"/g)].map(m => +m[1]).sort((a,b) => a-b);
  assert.ok(pillYs.length >= 5, 'expected >=5 edge label pills');
  for (let i = 1; i < pillYs.length; i++) assert.ok(pillYs[i] - pillYs[i-1] >= 20, `overlapping edge labels: ${pillYs[i-1]} vs ${pillYs[i]}`);

  // Check advisory tools: buildOptimalBundle, solveTargetDeposit, pitch, checklist & compareScenarios
  const optNodes = SE.buildOptimalBundle(SE.PRESETS.corp_prod.profile);
  assert.ok(optNodes.length >= 4 && optNodes.some(n => n.id === 'gam') && optNodes.some(n => n.id === 'staff_pay'));
  assert.strictEqual(SE.buildOptimalBundle({ ...SE.PRESETS.corp_prod.profile, bounced:true }).length, 1);
  const solved = SE.solveTargetDeposit(40, 'inst', 'st5', 12);
  assert.strictEqual(solved.length, 4);
  assert.ok(solved[3].needAvg <= solved[0].needAvg, 'Longer k must require less or equal average deposit');
  assert.ok(solved.some(r => r.k === 12 && r.needAvg >= 10)); // Clause 24 4x cap on 40bn
  const pitch = SE.buildCustomerPitch(cpEv);
  assert.ok(pitch.whatsapp.includes('شرکت تولیدی افق') && pitch.memo.includes('۵۹۲۵۱') && pitch.checklistText.includes('ماده ۱۸۶'));
  const cmp = SE.compareScenarios(cpEv, SE.evaluateScenario(SE.applyFix(SE.PRESETS.corp_prod, 'optimize_all')));
  assert.strictEqual(cmp.rows.length, 10);
  assert.ok(cmp.verdict.length > 10);

  // Hard block: bounced cheque blocks credit/commitment services while allowing deposits
  const blk = JSON.parse(JSON.stringify(SE.PRESETS.corp_prod));
  blk.profile.bounced = true;
  blk.nodes.push({ id:'dep_st5', amt:0, term:12 }, { id:'dep_cur', amt:0, term:12 });
  const evBlk = SE.evaluateScenario(blk);
  assert.strictEqual(evBlk.blockAll, true);
  assert.ok(evBlk.health <= 20);
  assert.strictEqual(evBlk.nodes.find(n => n.uid === 'wc').status, 'red');
  assert.strictEqual(evBlk.nodes.find(n => n.uid === 'dep_st5').status, 'ok');
  assert.strictEqual(evBlk.nodes.find(n => n.uid === 'dep_cur').status, 'warn');

  // Municipality excludes Hamdeli, Morvarid & staff_pay
  const muni = JSON.parse(JSON.stringify(SE.PRESETS.muni_case));
  muni.nodes.push({ id:'hamdeli', amt:2, term:12 }, { id:'morvarid', amt:0, term:12 }, { id:'staff_pay', amt:0, term:36 });
  const evMuni = SE.evaluateScenario(muni);
  for (const id of ['hamdeli', 'morvarid', 'staff_pay']) {
    assert.strictEqual(evMuni.nodes.find(n => n.uid === id).status, 'red', `muni must block ${id}`);
  }

  // FX return 60-69% blocks rial facilities
  const fx = JSON.parse(JSON.stringify(SE.PRESETS.corp_prod));
  fx.profile.fx = '60';
  assert.strictEqual(SE.evaluateScenario(fx).nodes.find(n => n.uid === 'wc').badge, 'منع ارزی');

  // Real customer with corp_prod-like optimization: legal corp on cur gets st5, gam, barat, staff_pay
  const optSrc = JSON.parse(JSON.stringify(SE.PRESETS.corp_prod));
  optSrc.profile.avgDep = 'cur';
  optSrc.profile.avgAmt = 6;
  optSrc.nodes = [{ id:'wc', amt:40, term:12 }];
  const evBefore = SE.evaluateScenario(optSrc);
  const optAfter = SE.applyFix(optSrc, 'optimize_all');
  const evAfter = SE.evaluateScenario(optAfter);
  assert.strictEqual(optAfter.profile.avgDep, 'st5');
  assert.ok(optAfter.profile.avgAmt >= 10);
  assert.ok(optAfter.nodes.some(n => n.id === 'gam'));
  assert.ok(optAfter.nodes.some(n => n.id === 'barat'));
  assert.ok(optAfter.nodes.some(n => n.id === 'staff_pay'));
  assert.ok(evAfter.totals.all >= evBefore.totals.all);
});

test('ScenarioAI v1.0.0 runs NLU, Copilot+KB, 3 strategies, goal optimizer, stress test, approval+ECL, radar & Q&A', () => {
  const SE = require(path.join(ROOT, 'lib/scenario_builder.js'));
  const SAI = require(path.join(ROOT, 'lib/scenario_ai.js'));
  assert.strictEqual(SAI.version, '1.0.0');

  const parsed = SAI.parseNaturalCommand('شرکت تولیدی با معدل 30 میلیارد، فروش 250 میلیارد، حقوق 60 میلیارد، چک برگشتی ندارد — بهترین سبد را بساز و چیدمان را شعاعی کن', SE.PRESETS.corp_prod);
  assert.strictEqual(parsed.profilePatch.ptype, 'legal');
  assert.strictEqual(parsed.profilePatch.sector, 'production');
  assert.strictEqual(parsed.profilePatch.avgAmt, 30);
  assert.strictEqual(parsed.profilePatch.sales, 250);
  assert.strictEqual(parsed.profilePatch.payroll, 60);
  assert.strictEqual(parsed.profilePatch.bounced, false);
  assert.strictEqual(parsed.layoutMode, 'radial');
  assert.ok(parsed.actions.includes('build_optimal'));

  const ev0 = SE.evaluateScenario(SE.PRESETS.corp_prod);
  const cp1 = SAI.copilotRespond('۵۰ میلیارد سرمایه در گردش می‌خواهم چقدر معدل لازم است؟', SE.PRESETS.corp_prod, ev0);
  assert.ok(cp1.reply.includes('معدل') && cp1.actions.some(a => a.kind === 'apply_state'));

  const cp2 = SAI.copilotRespond('تبصره ۱ ماده ۱۸۶ و بند ۲۴ بخشنامه ۵۹۲۵۱', SE.PRESETS.corp_prod, ev0);
  assert.ok(cp2.reply.length > 20);

  const strats = SAI.synthesizeStrategies(SE.PRESETS.corp_prod.profile, SE.PRESETS.corp_prod);
  assert.strictEqual(strats.length, 3);
  assert.ok(strats[0].id === 'conservative' && strats[1].id === 'balanced' && strats[2].id === 'growth');
  assert.ok(strats[2].ev.totals.all >= strats[0].ev.totals.all);

  for (const g of ['max_health', 'max_cash', 'min_opp', 'max_raroc']) {
    const opt = SAI.optimizeForGoal(SE.PRESETS.corp_prod, g);
    assert.ok(opt && opt.best && opt.best.ev && Number.isFinite(opt.best.score));
  }

  const stress = SAI.runStressTest(SE.PRESETS.corp_prod);
  assert.strictEqual(stress.results.length, 5);
  assert.ok(stress.resilienceScore >= 5 && stress.resilienceScore <= 100);
  assert.ok(stress.results.find(r => r.id === 'bounce').survived === false);

  const appr = SAI.scoreApproval(ev0);
  assert.ok(appr.score >= 4 && appr.score <= 98 && appr.factors.length >= 5);
  assert.ok(appr.eclSnap && appr.eclSnap.totalECL >= 0 && [1,2,3].includes(appr.eclSnap.stage));

  const an = SAI.detectAnomalies(ev0);
  assert.strictEqual(an.radar.length, 6);
  const rSvg = SAI.buildRadarSVG(an.radar, 250);
  const sSvg = SAI.buildStressBarSVG(stress);
  assert.ok(rSvg.includes('direction:ltr') && !rSvg.includes('NaN') && sSvg.includes('direction:ltr') && !sSvg.includes('NaN'));

  const qas = SAI.buildCommitteeQA(ev0);
  assert.ok(qas.length >= 3 && qas.every(q => q.q.length > 10 && q.a.length > 20));
});

test('CircularEngine v1.0.0 verifies TVM identities, Fisher, 5 presets (incl. 0x), matrix, Pareto, tornado & 4 SVGs', () => {
  const CE = require(path.join(ROOT, 'lib/circular_architect.js'));
  assert.strictEqual(CE.version, '1.0.0');

  // Exact Engineering Economics TVM identities
  const tf = CE.tvmFactors(12, 10, 12);
  assert.ok(Math.abs(tf.F_P * tf.P_F - 1) < 1e-4, 'F/P * P/F must equal 1');
  assert.ok(Math.abs(tf.P_A * tf.A_P - 1) < 1e-4, 'P/A * A/P must equal 1');
  assert.ok(Math.abs(tf.F_A * tf.A_F - 1) < 1e-4, 'F/A * A/F must equal 1');
  assert.ok(Math.abs(tf.P_geom - (10 / 1.12)) < 1e-3, 'Geometric gradient i==g L Hospital limit');
  assert.ok(CE.nominalToEAR(12, 'cont') > CE.nominalToEAR(12, 12) && CE.nominalToEAR(12, 12) > 12);
  assert.ok(Math.abs(CE.fisherRealRate(23, 35) - (-8.889)) < 0.01, 'Fisher real rate exact check');

  // Simulate all 5 presets (covering 0x zero-deposit, equal_inst, grad_arith, bullet, grace period)
  assert.strictEqual(Object.keys(CE.PRESETS).length, 5);
  for (const [k, pr] of Object.entries(CE.PRESETS)) {
    const sim = CE.simulateScheme(pr);
    assert.ok(sim.sizing.L > 0, `loan sizing must be positive on ${k}`);
    assert.ok(Number.isFinite(sim.bank.npv) && Number.isFinite(sim.bank.raroc), `finite NPV/RAROC on ${k}`);
    assert.ok(sim.customer.score >= 5 && sim.customer.score <= 100);
    assert.strictEqual(sim.schedule.length, sim.sizing.totalT, `schedule length mismatch on ${k}`);
    const tl = CE.buildTimelineSVG(sim);
    const fl = CE.buildCircularFlowSVG(sim);
    assert.ok(tl.includes('direction:ltr') && !tl.includes('NaN') && fl.includes('direction:ltr') && !fl.includes('NaN'));
  }

  // Zero-deposit scheme check (M=0, k=0)
  const zSim = CE.simulateScheme(CE.PRESETS.zero_dep);
  assert.strictEqual(zSim.sizing.D, 0);
  assert.strictEqual(zSim.sizing.L, 30);

  // Reverse-solved circular multiplier table, Pareto frontier, Tornado & official draft
  const tbl = CE.buildCircularTable(CE.PRESETS.classic_avg);
  assert.strictEqual(tbl.rows.length, 8);
  assert.strictEqual(tbl.rows[0].k, 0);
  assert.strictEqual(tbl.rows[0].cells.length, 6);

  const par = CE.computeParetoFrontier(CE.PRESETS.classic_avg);
  assert.ok(par.front.length >= 2 && par.sweet);
  const pSvg = CE.buildParetoSVG(par);
  assert.ok(pSvg.includes('direction:ltr') && !pSvg.includes('NaN'));

  const torn = CE.runTornadoSensitivity(CE.PRESETS.classic_avg);
  assert.strictEqual(torn.items.length, 7);
  const tSvg = CE.buildTornadoSVG(torn);
  assert.ok(tSvg.includes('direction:ltr') && !tSvg.includes('NaN'));

  const draft = CE.generateCircularDraft(CE.simulateScheme(CE.PRESETS.classic_avg), tbl);
  assert.ok(draft.includes('SH-1405-AVT-01') && draft.includes('RAROC') && draft.includes('ماده ۱۸۶'));
});

test('CircularAI v1.0.0 verifies Persian NLP, goal solver, genetic evo, Monte Carlo, strategies, stress, audit, break-even, copilot & 4 SVGs', () => {
  const CE = require(path.join(ROOT, 'lib/circular_architect.js'));
  const CAI = require(path.join(ROOT, 'lib/circular_ai.js'));
  assert.strictEqual(CAI.version, '1.0.0');

  // 1. Persian NLP parser (no \b failures!)
  const p1 = CAI.parseNaturalCircular('طرح بدون سپرده ۵۰ میلیاردی ۳۶ ماهه پلکانی تورم ۴۰ درصد با کارمزد ۳ درصد و هدف RAROC ۲۸ درصد');
  assert.strictEqual(p1.patch.multiplier, 0);
  assert.strictEqual(p1.patch.baseDeposit, 0);
  assert.strictEqual(p1.patch.fixedLoanNoDep, 50);
  assert.strictEqual(p1.patch.repayMonths, 36);
  assert.strictEqual(p1.patch.repayMode, 'grad_arith');
  assert.strictEqual(p1.patch.inflationPct, 40);
  assert.strictEqual(p1.patch.feeUpfrontPct, 3);
  assert.strictEqual(p1.patch.hurdlePct, 28);
  assert.ok(p1.confidence >= 80);

  const p2 = CAI.parseNaturalCircular('میانگین حساب ۴ برابر با رسوب ۶ ماهه، بازپرداخت ۲۴ ماه، ماندگاری ۳۰ درصد و تنفس ۳ ماهه با رعایت بند ۲۴');
  assert.strictEqual(p2.patch.multiplier, 4);
  assert.strictEqual(p2.patch.holdMonths, 6);
  assert.strictEqual(p2.patch.repayMonths, 24);
  assert.strictEqual(p2.patch.retentionDuringLoanPct, 30);
  assert.strictEqual(p2.patch.graceMonths, 3);
  assert.strictEqual(p2.patch.clause24Cap, true);

  // 2. Goal-seeking solver across all 4 objectives
  for (const g of ['win_win', 'max_raroc', 'max_attract', 'zero_dep_profit']) {
    const gr = CAI.solveGoalCircular(CE.PRESETS.classic_avg, g);
    assert.ok(gr.evaluated > 50 && gr.best && gr.alternatives.length >= 1, `goal solver failed on ${g}`);
  }
  const zg = CAI.solveGoalCircular(CE.PRESETS.classic_avg, 'zero_dep_profit');
  assert.strictEqual(zg.best.params.multiplier, 0);

  // 3. Seeded Genetic Evolution + Convergence SVG
  const evo = CAI.evolveOptimalSchemes(CE.PRESETS.classic_avg, { popSize: 24, generations: 12, seed: 1405 });
  assert.ok(evo.champion && evo.hallOfFame.length >= 2 && evo.history.length === 12);
  assert.ok(evo.history[11].bestFit >= evo.history[0].bestFit, 'GA best fitness must be monotonic non-decreasing');
  const evoSvg = CAI.buildConvergenceSVG(evo);
  assert.ok(evoSvg.includes('direction:ltr') && !evoSvg.includes('NaN'));

  // 4. Monte Carlo Risk Engine (VaR/CVaR) + Histogram SVG
  const mc = CAI.runMonteCarlo(CE.PRESETS.zero_dep, { trials: 500, seed: 2026 });
  assert.strictEqual(mc.trials, 500);
  assert.ok(mc.cvar95RAROC <= mc.var95RAROC + 0.01, 'CVaR must be <= VaR');
  assert.ok(mc.p5 <= mc.p50 && mc.p50 <= mc.p95);
  assert.strictEqual(mc.bins.length, 16);
  const mcSvg = CAI.buildMonteCarloSVG(mc);
  assert.ok(mcSvg.includes('direction:ltr') && !mcSvg.includes('NaN'));

  // 5. Strategy Comparison + Radar SVG
  const cmp = CAI.compareStrategies(CE.PRESETS.classic_avg);
  assert.strictEqual(cmp.items.length, 4);
  assert.ok(cmp.winner && cmp.winner.id !== 'current');
  const radSvg = CAI.buildStrategyRadarSVG(cmp);
  assert.ok(radSvg.includes('direction:ltr') && !radSvg.includes('NaN'));

  // 6. Macro Stress Suite + Stress Bar SVG
  const stress = CAI.runMacroStressSuite(CE.PRESETS.classic_avg);
  assert.strictEqual(stress.rows.length, 5);
  assert.ok(['AAA', 'AA', 'A', 'BBB', 'Vulnerable'].includes(stress.grade));
  const stSvg = CAI.buildStressBarSVG(stress);
  assert.ok(stSvg.includes('direction:ltr') && !stSvg.includes('NaN'));

  // 7. Compliance Audit (9 controls + Auto-Fix) & Break-Even Solver
  const aud = CAI.auditCircularCompliance(CE.PRESETS.classic_avg);
  assert.strictEqual(aud.checks.length, 9);
  assert.ok(aud.score >= 0 && aud.score <= 100 && aud.breakEven.maxPD !== undefined);

  // 8. Copilot, Committee Q&A & Executive Memo
  const cop = CAI.askCircularCopilot('چرا RAROC کم است؟', CE.PRESETS.classic_avg);
  assert.ok(cop.answer.length > 10 && cop.bullets.length >= 2);
  const qas = CAI.buildCommitteeQA(CE.PRESETS.classic_avg);
  assert.strictEqual(qas.length, 6);
  const memo = CAI.buildExecutiveMemo(CE.PRESETS.classic_avg, { mc, stress });
  assert.ok(memo.includes('Executive Memo') && memo.includes('VaR 95%'));
});

test('CircularCoFEcon v1.0.0 verifies global CoF, Nelson-Siegel FTP, NMD, CAPM/WACC, RBP, LCR/NSFR, PW/Fisher, MACRS, EMV, 7x7 & 4 SVGs', () => {
  const CE = require(path.join(ROOT, 'lib/circular_architect.js'));
  const CF = require(path.join(ROOT, 'lib/circular_cof_econ.js'));
  assert.strictEqual(CF.version, '1.0.0');

  // 1. Bank Cost of Funds + RRR Gross-Up + Waterfall & Donut SVGs
  const cof = CF.calcBankCostOfFunds();
  assert.strictEqual(cof.rows.length, 7);
  assert.ok(cof.blendedCoF > cof.avgNominalRate && cof.afterTaxWacc < cof.preTaxWacc && cof.marginalAllInFTP > cof.avgDebtCoF);
  const wfSvg = CF.buildCoFWaterfallSVG(cof);
  const dnSvg = CF.buildCoFMixDonutSVG(cof);
  assert.ok(wfSvg.includes('direction:ltr') && !wfSvg.includes('NaN') && dnSvg.includes('direction:ltr') && !dnSvg.includes('NaN'));

  // 2. Nelson-Siegel Yield Curve & 5-component Matched-Maturity FTP + SVG
  const ftp = CF.calcMatchedMaturityFTP({ termMonths: 24 });
  assert.strictEqual(ftp.curve.length, 9);
  assert.ok(ftp.selected.allInFTP > ftp.selected.spotPct && ftp.selected.targetLoan > ftp.selected.breakEvenLoan);
  const ycSvg = CF.buildYieldCurveSVG(ftp);
  assert.ok(ycSvg.includes('direction:ltr') && !ycSvg.includes('NaN'));

  // 3. Basel SRP31 NMD / CASA Core Replication Model
  const nmd = CF.calcNMDCoreModel({ totalNMD: 1000, segment: 'retail_trans', coreSharePct: 95 });
  assert.strictEqual(nmd.coreEffPct, 90, 'Basel retail_trans core cap must clamp at 90%');
  assert.ok(nmd.walCoreYears > 0 && nmd.walCoreYears <= 5.01 && nmd.economicValueAdded > 0);

  // 4. CAPM / WACC + Risk-Based Pricing + LCR/NSFR
  const capm = CF.calcBankCAPM_WACC();
  assert.ok(capm.coEPct > 24 && capm.afterTaxWACCPct < capm.preTaxWACCPct && capm.minRequiredNIMPct > 0);
  const rbp = CF.calcRiskBasedLoanPricing({ rating: 'BB', collateral: 'estate', ftpPct: 26.5 });
  assert.ok(rbp.targetRatePct > rbp.breakEvenRatePct && rbp.gapVsCapPct > 0 && rbp.requiredUpfrontFeePct > 0);
  const liq = CF.calcLiquidityPricing(CE.PRESETS.classic_avg);
  assert.ok(liq.reqHQLA > 0 && Number.isFinite(liq.nsfrRatioPct));

  // 5. Engineering Economics Alternatives (PW/FW/AW/B/C/Fisher Crossover) + SVG
  const alts = CF.compareEconAlternatives(CE.PRESETS.classic_avg, 28);
  assert.strictEqual(alts.items.length, 3);
  assert.ok(['A', 'B', 'C'].includes(alts.winnerPW) && ['A', 'B', 'C'].includes(alts.winnerAW));
  const pwSvg = CF.buildPWProfileSVG(alts);
  assert.ok(pwSvg.includes('direction:ltr') && !pwSvg.includes('NaN'));

  // 6. Depreciation (SL, SYD, DDB, MACRS5) & Dual-Inflation APR/EIR Bridge
  const dep = CF.calcDepreciationAndMACRS({ cost: 100, salvage: 10, lifeYears: 5 });
  assert.strictEqual(dep.summary.length, 4);
  const sl = dep.summary.find(x => x.method === 'SL');
  const macrs = dep.summary.find(x => x.method === 'MACRS5');
  assert.ok(Math.abs(sl.totalDepr - 90) < 0.05 && Math.abs(macrs.totalDepr - 100) < 0.05);
  const rn = CF.calcRealVsNominalBridge(CE.PRESETS.classic_avg);
  assert.ok(rn.eirAnnualPct > rn.nominalRatePct && rn.realSectorPct < rn.realGeneralPct);

  // 7. Decision Tree EMV / EVPI / Certainty Equivalent & 7x7 Two-Way Matrix
  const dt = CF.calcDecisionTreeEMV(CE.PRESETS.classic_avg);
  assert.strictEqual(dt.branches.length, 3);
  assert.ok(dt.evpi >= 0);
  const tw = CF.calcTwoWayMatrix(CE.PRESETS.classic_avg, 'ftpRatePct', 'pdPct');
  assert.strictEqual(tw.rows.length, 7);
  assert.strictEqual(tw.rows[0].cells.length, 7);
});

test('BankCreditIntel v1.0.0 verifies real-rate XIRR, 8 repay methods, 12 ratios + CCC, DSCR capacity, declining EL, project, stress, 20 formulas & 15-section report', () => {
  const BCI = require(path.join(ROOT, 'lib/bank_credit_intelligence.js'));
  assert.strictEqual(BCI.version, '1.0.0');

  // Exact customer real-rate example: 1B nominal, 950M net, 36 x 40M
  const rr = BCI.solveCustomerRealRate({ nominalPrincipal: 1000, netDisbursed: 950, months: 36, monthlyPayment: 40 });
  assert.ok(rr.crossCheckOk && rr.effectiveEARPct > 30 && rr.monthlyIRRPct > 2.3);

  // Exact XIRR (ACT/365) check
  assert.strictEqual(BCI.calcXIRR([{ date: '2026-01-01', amount: -100 }, { date: '2027-01-01', amount: 125 }]), 25);

  // Compare all 8 repayment methods
  const cmp = BCI.compareAllRepayMethods({ principal: 1000, annualRatePct: 23, months: 36 });
  assert.strictEqual(cmp.rows.length, 8);
  const flatR = cmp.rows.find(r => r.method === 'flat');
  const eqR = cmp.rows.find(r => r.method === 'equal_inst');
  assert.ok(flatR.earPct > eqR.earPct, 'Flat rate must produce significantly higher EAR than reducing balance');
  assert.ok(BCI.buildMethodCompareSVG(cmp).includes('direction:ltr') && !BCI.buildMethodCompareSVG(cmp).includes('NaN'));

  // Exact Fisher example: 25% nominal, 30% inflation => -3.85%
  assert.ok(Math.abs(BCI.tvmCore({ ratePct: 25 }).fisherRealPct(30) - (-3.8462)) < 0.01);

  // Exact DSCR example: CFADS 12B / DS 8B = 1.50
  const capEx = BCI.evaluateBorrowerCapacity({ cfads: 12, existingAnnualDebtService: 0, requestedLoan: 8, annualRatePct: 0, termMonths: 12 });
  assert.ok(Math.abs(capEx.ratios.dscr - 1.5) < 0.02);

  // Full borrower evaluation (12 ratios + CCC + capacity)
  const ev = BCI.evaluateBorrowerCapacity();
  for (const k of ['dscr','dtiPct','ltvPct','ltcPct','icr','debtToEbitda','debtToEquity','currentRatio','quickRatio','equityRatioPct','nwc','ccc']) {
    assert.ok(ev.ratios[k] !== undefined && Number.isFinite(ev.ratios[k]), `Missing ratio ${k}`);
  }
  assert.ok(ev.capacity.maxLoanByCF > 0 && ev.capacity.recommendedLoan > 0);

  // Exact Basel EL example: 3% * 40% * 10B = 120M (0.12B), declining balance EL < 3 * simple annual
  const pr = BCI.priceLoanDecliningBalance({ principal: 10, months: 36, pdPct: 3, lgdPct: 40 });
  assert.ok(Math.abs(pr.simpleAnnualEL - 0.12) < 0.001);
  assert.ok(pr.decliningTotalEL > 0 && pr.decliningTotalEL < pr.simpleAnnualEL * 3);
  assert.ok(BCI.buildPricingStackSVG(pr).includes('direction:ltr') && !BCI.buildPricingStackSVG(pr).includes('NaN'));

  // 3-scenario project feasibility & borrower stress/MC
  const pf = BCI.evaluateProjectFeasibility();
  assert.strictEqual(pf.scenarios.length, 3);
  assert.ok(pf.scenarios[0].npv > pf.scenarios[1].npv && pf.scenarios[1].npv > pf.scenarios[2].npv);
  const st = BCI.runBorrowerStressAndMC(BCI.DEFAULT_BORROWER, { trials: 400, seed: 3030 });
  assert.strictEqual(st.shocks.length, 5);
  assert.ok(BCI.buildDscrStressSVG(st).includes('direction:ltr') && BCI.buildBorrowerMcSVG(st).includes('direction:ltr'));

  // 20-formula encyclopedia (all independent cross-checks PASS!) & 15-section report
  const enc = BCI.getFormulaEncyclopedia();
  assert.strictEqual(enc.length, 20);
  assert.ok(enc.every(f => f.check), 'All 20 formula cross-checks must pass: ' + enc.filter(f => !f.check).map(f => f.id).join(','));
  const rep = BCI.generateCreditReport15();
  assert.ok(rep.includes('۱۵)') && rep.includes('۱)') && rep.includes('DSCR') && rep.includes('عقود اسلامی'));
});

test('DENO UI provides scientist-chat plus a dedicated evidence-rerun What-If control', () => {
  const ui=fs.readFileSync(path.join(ROOT,'lib/deno_ui.js'),'utf8');
  assert.ok(ui.includes('function mascot()') && ui.includes('aria-label="ربات هوشمند اعتباری DENO"'));
  assert.ok(ui.includes('class="denoBot"') && ui.includes('viewBox="0 0 80 80"'), 'DENO uses a custom inline robot illustration');
  assert.ok(ui.includes('class="botEye"') && ui.includes('class="botGear"') && ui.includes('@media(prefers-reduced-motion:reduce)'));
  assert.ok(ui.includes('Universal Banking &amp; Credit Intelligence Scientist')===false);
  assert.ok(ui.includes('id="denoMic"') && ui.includes('id="denoSend"'));
  assert.ok(ui.includes("return ['assistant_reply',{query:q,history:session.slice(-5)}]"), 'free-form chat must pass the actual user question to DENO');
  assert.ok(ui.includes("const KEY='deno.chat.v4'"), 'new conversation namespace avoids restoring stale chat UI state');
  assert.ok(!ui.includes('گفت‌وگو با دانشمند کوچولوی DENO'), 'use professional product label');
  assert.ok(ui.includes('webkitSpeechRecognition') && ui.includes('SpeechSynthesisUtterance'));
  assert.ok(!ui.includes('id="denoTools"') && !ui.includes('class="toolbar"') && !ui.includes('id="denoFile"'));
  assert.ok(ui.includes('id="denoLab"') && ui.includes('regulatory_what_if'), 'What-If button calls the real DENO evidence rerun capability');assert.ok(ui.includes('ممیزی NEXUS')&&ui.includes('addFeedback(answerBubble')&&ui.includes('ذخیره محلی اختیاری'), 'UI exposes live audit and review-only, explicitly opt-in local feedback storage');
  assert.ok(ui.includes('متن تشخیص‌یافته را پیش از ارسال بازبینی کنید'));
  assert.ok(html.includes('src="lib/deno_ui.js"'));
});

test('DENO v1.4.0 exposes explicit capability registry, refuses implicit borrower defaults, computes with user data and cites supplied evidence', async () => {
  const BCI = require(path.join(ROOT, 'lib/bank_credit_intelligence.js'));
  const DENO = require(path.join(ROOT, 'lib/deno_intelligence.js'));
  assert.strictEqual(DENO.version, '1.4.0');
  assert.ok(DENO.registry().some(x => x.id === 'regulatory_search' && x.access.includes('محلی مجاز')));
  const missing = await DENO.run('credit_capacity', {});
  assert.strictEqual(missing.ok, false);
  assert.match(missing.error, /داده مالی را صریحاً/);
  const quickDscr=await DENO.run('debt_service_coverage',{values:{cfads:12,existingAnnualDebtService:0,requestedLoan:8,annualRatePct:0,termMonths:12}});
  assert.strictEqual(quickDscr.ok,true);
  assert.ok(Math.abs(quickDscr.result.dscr-1.5)<0.02);
  const computed = await DENO.run('credit_capacity', { borrower: { ...BCI.DEFAULT_BORROWER, cfads: 12, existingAnnualDebtService: 0, requestedLoan: 8, annualRatePct: 0, termMonths: 12 } });
  assert.strictEqual(computed.ok, true);
  assert.ok(Math.abs(computed.result.ratios.dscr - 1.5) < 0.02);
  const partialCredit=await DENO.run('credit_capacity',{borrower:{cfads:12,requestedLoan:8}});
  assert.strictEqual(partialCredit.ok,false);
  assert.match(partialCredit.error,/مقادیر نمونه/);
  const stressMissing=await DENO.run('borrower_stress',{borrower:BCI.DEFAULT_BORROWER,options:{trials:50,seed:19}});
  assert.strictEqual(stressMissing.ok,false);
  const stress1=await DENO.run('borrower_stress',{borrower:BCI.DEFAULT_BORROWER,options:{trials:200,seed:19}});
  const stress2=await DENO.run('borrower_stress',{borrower:BCI.DEFAULT_BORROWER,options:{trials:200,seed:19}});
  assert.strictEqual(stress1.ok,true);
  assert.strictEqual(stress1.result.probBelow1,stress2.result.probBelow1);
  const CoFEcon=require(path.join(ROOT,'lib/circular_cof_econ.js'));
  const cof=await DENO.run('funding_cost',{buckets:[{name:'منبع آزمایشی',sharePct:100,ratePct:20}]});
  assert.strictEqual(cof.ok,true);
  assert.strictEqual(cof.engine,'CircularCoFEcon.calcBankCostOfFunds');
  assert.ok(Number.isFinite(cof.result.blendedCoF));
  const loanMissing=await DENO.run('loan_schedule',{method:'equal_inst'});
  assert.strictEqual(loanMissing.ok,false);
  const loan=await DENO.run('loan_schedule',{method:'equal_inst',options:{principal:1000,annualRatePct:20,months:12}});
  assert.strictEqual(loan.ok,true);
  assert.strictEqual(loan.engine,'BankCreditIntel.buildLoanSchedule');
  const projectMissing=await DENO.run('project_sensitivity',{project:{capex:10}});
  assert.strictEqual(projectMissing.ok,false);
  const project=await DENO.run('project_sensitivity',{project:{capex:30,workingCap:5,capacityUnits:1000,unitPrice:.08,varCostPerUnit:.045,fixedCostAnnual:12,lifeYears:5,discountPct:28,taxPct:25,loanAmount:20,loanRatePct:23,loanYears:3}});
  assert.strictEqual(project.ok,true);
  assert.strictEqual(project.engine,'BankCreditIntel.evaluateProjectFeasibility');
  const Forensics = require(path.join(ROOT, 'lib/pro_banking_calc.js'));
  assert.strictEqual(typeof Forensics.calcCorporateForensics, 'function');
  const forensicMissing = await DENO.run('financial_forensics', { sales: 10 });
  assert.strictEqual(forensicMissing.ok, false);
  const forensic = await DENO.run('financial_forensics', { ca:48,cl:26,ta:96,re:12,ebit:14,equity:42,tl:54,sales:120,mve:42,ar:18,arPrev:15,salesPrev:100,cogs:78,cogsPrev:68,caPrev:44,ppe:25,ppePrev:22,sec:1,secPrev:1,taPrev:88,dep:4,depPrev:3,sga:12,sgaPrev:10,ltd:20,ltdPrev:18,clPrev:24,ni:8,cfo:10,inv:14,ap:12,intExp:4 });
  assert.strictEqual(forensic.ok, true);
  assert.strictEqual(forensic.engine, 'ProBankingCalc.calcCorporateForensics');
  const noDocs = await DENO.run('regulatory_search', { query: 'مهلت چیست؟' });
  assert.strictEqual(noDocs.kind, 'insufficient_evidence');
  const genericNoModel=await DENO.run('assistant_reply',{query:'برای نوشتن نامه رسمی چه نکته‌هایی مهم است؟'});
  assert.strictEqual(genericNoModel.kind,'general_limited');
  const prevOC=globalThis.OC;let modelCalled=0;
  try{
    globalThis.OC={loaded:true,engine:{createChatCompletion:async (messages,options)=>{modelCalled++;assert.ok(messages.some(m=>m.role==='system'));assert.ok(messages.some(m=>m.role==='user'&&m.content.includes('بسته استدلال آفلاین')&&m.content.length<3000));assert.ok(options.nPredict<=300);return 'پاسخ نمونه با مدل محلی'}}};
    const genericModel=await DENO.run('assistant_reply',{query:'برای نوشتن نامه رسمی چه نکته‌هایی مهم است؟'});
    assert.strictEqual(genericModel.kind,'reasoning_answer');
    assert.ok(genericModel.analysis && genericModel.analysis.plan.length>0);
    assert.match(genericModel.answer,/پاسخ نمونه/);
    const prevGrAsk=globalThis.grAsk,prevGrText=globalThis.grText;let scopedMode='';
    try{
      globalThis.grAsk=(q,o)=>{scopedMode=o.mode;return {v:'ok',main:{txt:'ماده ۲: درخواست در مهلت مقرر ارائه شود.',c:{title:'بخشنامه نمونه',pg:2,where:'ماده ۲'}},sup:[]}};
      globalThis.grText=()=> 'پاسخ مستند نمونه با نشانی صفحه ۲';
      const bankWithEvidence=await DENO.run('assistant_reply',{query:'شرایط وام بانکی چیست؟'});
      assert.strictEqual(bankWithEvidence.kind,'reasoning_answer');
      assert.strictEqual(scopedMode,'scope');
      assert.strictEqual(bankWithEvidence.evidence[0].title,'بخشنامه نمونه');
      globalThis.OC.loaded=false;
      const legacyOnly=await DENO.run('assistant_reply',{query:'شرایط وام بانکی چیست؟'});
      assert.strictEqual(legacyOnly.kind,'reasoned_analysis');
      assert.ok(legacyOnly.analysis.evidence.length>0);
      assert.ok(legacyOnly.analysis.interpretations.length>0);
      globalThis.OC.loaded=true;
    }finally{globalThis.grAsk=prevGrAsk;globalThis.grText=prevGrText}
    const bankNoEvidence=await DENO.run('assistant_reply',{query:'شرایط وام بانکی چیست؟'});
    assert.strictEqual(bankNoEvidence.kind,'insufficient_evidence');
    assert.strictEqual(modelCalled,2);
  }finally{globalThis.OC=prevOC}
  const prevD2=globalThis.DOCS2,prevDocText=globalThis.docText,prevDocIn=globalThis.docIn;
  try{
    globalThis.DOCS2=[{id:'allowed-fixture',title:'سند در دامنه',no:'A-1',date:'1405/01/01'},{id:'blocked-fixture',title:'سند خارج دامنه',no:'B-1',date:'1405/01/01'}];
    globalThis.docText=id=>({pages:[[3,id==='allowed-fixture'?'ماده ۳. مهلت ارائه درخواست تا ۲۰ روز کاری است.':'ماده ۹. اطلاعات ممنوعهٔ آزمایشی']]});
    globalThis.docIn=d=>d.id==='allowed-fixture';
    const scoped=await DENO.run('regulatory_search',{query:'مهلت ارائه درخواست چند روز است؟'});
    assert.strictEqual(scoped.ok,true);
    assert.ok(scoped.result.retrieval.evidence.every(e=>e.citation.documentId!=='blocked-fixture'));
    assert.ok(scoped.evidence.some(c=>c.documentId==='allowed-fixture'));
  }finally{globalThis.DOCS2=prevD2;globalThis.docText=prevDocText;globalThis.docIn=prevDocIn}
  const withDoc = await DENO.run('regulatory_search', { query: 'سقف تسهیلات چیست؟', documents: [{ id:'deno-fixture', title:'نمونه آزمایشی', number:'TEST-1', pages:[{ page:2, text:'ماده ۲. سقف تسهیلات سرمایه در گردش ۱۰۰ میلیارد ریال است.' }] }] });
  assert.strictEqual(withDoc.ok, true);
  assert.ok(['evidence_analysis','insufficient_evidence'].includes(withDoc.kind));
  assert.ok(withDoc.result && Array.isArray(withDoc.result.retrieval.evidence));
  if(withDoc.result.retrieval.evidence.length) assert.strictEqual(withDoc.result.retrieval.evidence[0].citation.page, 2);
});

test('PDF upload path falls back to existing Persian OCR engine when PDF.js text extraction is nearly empty', () => {
  assert.ok(html.includes('await circPdf(u)')&&html.includes('await fsrExtract(u,name,m=>circStat(m),{verify:false})'));
  assert.ok(html.includes('CIRC_LAST_OCR={mode:ox.mode')&&html.includes('lowConfidence:ox.stat&&ox.stat.low'));assert.ok(html.includes('function aiAttachRead')&&html.includes('const ox=await fsrExtract(u,name,m=>toast(m),{verify:false})')&&html.includes('ocr:ocrMeta||null'),'DENO document upload runs local OCR fallback and records quality metadata');
});

test('DENO NEXUS audits available infrastructure, ingests cited document candidates, plans retrieval and records review-only feedback', async () => {
  const Nexus=require(path.join(ROOT,'lib/deno_nexus.js'));
  const audit=Nexus.audit();assert.strictEqual(audit.name,'DENO NEXUS');assert.ok(audit.components.retrieval.status==='available');assert.strictEqual(audit.components.vectorStore.status,'not_implemented');assert.strictEqual(audit.components.feedback.automaticKnowledgeMutation,false);
  const doc={id:'nexus-fixture',title:'آزمایش NEXUS',pages:[{page:2,text:'ماده ۲. در صورت تکمیل مدارک، بررسی درخواست الزامی است. سقف تسهیلات ۱۰۰ میلیون ریال است.'}]};
  const ingested=Nexus.ingest(doc,[]);assert.strictEqual(ingested.ok,true);assert.ok(ingested.chunks>0);assert.ok(ingested.analysis.clauses.length>0);assert.ok(ingested.amountCandidates.some(x=>x.page===2));assert.ok(ingested.graph.nodes.some(x=>x.type==='clause_candidate'&&x.citation.page===2));assert.ok(Nexus.getKnowledgeGraph().documents.some(x=>x.id==='nexus-fixture'));
  let retrievals=0;const coordinated=await Nexus.analyze({query:'شرط و سقف تسهیلات چیست؟',documents:[doc],retrieve(q){retrievals++;return {retrieval:{evidence:[{text:doc.pages[0].text,citation:{documentId:doc.id,title:doc.title,page:2}}],reflection:{coverage:1}},confidence:{band:'medium'},trace:[]}},reason(q,rag,docs){return {summary:'تحلیل نمونه',evidence:rag.retrieval.evidence,interpretations:[],quality:{retrievalCoverage:1},uncertainty:[]}}});
  assert.strictEqual(coordinated.ok,true);assert.ok(retrievals>=1);assert.ok(coordinated.orchestrationTrace.some(x=>x.step==='query_understanding'));
  const Rvec=require(path.join(ROOT,'lib/advanced_agentic_rag.js'));const encode=t=>{const v=Array(48).fill(0);for(const w of Rvec.tokens(t)){let h=0;for(const ch of w)h=(h*31+ch.codePointAt(0))>>>0;v[h%v.length]++}return v};
  assert.strictEqual(Nexus.registerAdapter('embedding',{embedBatch:async texts=>texts.map(encode)}).ok,true);assert.strictEqual(Nexus.registerAdapter('cross_encoder',{score:async(q,items)=>items.map(x=>Rvec.tokens(q).filter(t=>Rvec.tokens(x.text).includes(t)).length)}).ok,true);
  const vectorRun=await Nexus.analyze({query:'وثیقه و مدارک',documents:[{id:'vector-fixture',title:'مستند وثیقه',pages:[{page:4,text:'ارائه مدارک و وثیقه ملکی برای درخواست ضروری است.'}]}],retrieve(){return {retrieval:{evidence:[]}}},reason(q,rag){return {summary:'candidate evidence only',evidence:rag.retrieval.evidence,interpretations:[],quality:{},uncertainty:[]}}});assert.ok(vectorRun.semanticRetrieval.vectorEvidence>0);assert.strictEqual(vectorRun.semanticRetrieval.crossEncoderReranked,true);assert.ok(vectorRun.rag.retrieval.evidence.every(e=>e.citation&&e.citation.page===4));Nexus.unregisterAdapter('cross_encoder');Nexus.unregisterAdapter('embedding');
  const f=Nexus.recordFeedback({rating:'not_helpful',query:'سوال آزمایشی',citations:[{documentId:doc.id,page:2}]});assert.strictEqual(f.ok,true);assert.strictEqual(f.automaticLearning,false);assert.ok(f.record.status.includes('unreviewed'));assert.ok(Nexus.feedbackCases().length>0);const oldStorage=globalThis.localStorage;const mem={};globalThis.localStorage={getItem:k=>mem[k]||null,setItem:(k,v)=>{mem[k]=v},removeItem:k=>delete mem[k]};assert.strictEqual(Nexus.persistFeedback(f.record.id).ok,true);assert.ok(Nexus.feedbackCases().length>0);globalThis.localStorage.removeItem('deno.nexus.feedback.v1');if(oldStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=oldStorage;Nexus.clearFeedback();
  assert.ok(html.includes('src="lib/deno_nexus.js"'));
  assert.ok(fs.readFileSync(path.join(ROOT,'lib/deno_ui.js'),'utf8').includes('addFeedback(answerBubble'), 'UI collects review-only feedback');
  const tool=await Nexus.runTool('inventory',{});assert.strictEqual(tool.ok,true);assert.ok(Array.isArray(tool.capabilities));const auditTool=await Nexus.runTool('nexus_audit',{});assert.strictEqual(auditTool.kind,'nexus_audit');
});

test('DENO Intelligence Suite exposes structured document profiling and evidence-rerun What-If Lab', async () => {
  const DENO=require(path.join(ROOT,'lib/deno_intelligence.js'));
  assert.strictEqual(DENO.version,'1.4.0');
  for(const id of ['document_profile','regulatory_what_if'])assert.ok(DENO.get(id),id+' must be registered');
  const docs=[{id:'lab-fixture',title:'سند آزمایشگاه',pages:[{page:1,text:'ماده ۱. در صورت تکمیل مدارک، درخواست بررسی می‌شود.\nجدول ۱ | سقف | ۱۰۰ ریال'}]}];
  const profile=await DENO.run('document_profile',{documents:docs});
  assert.strictEqual(profile.kind,'document_profile');assert.strictEqual(profile.profiles[0].pages,1);assert.ok(profile.profiles[0].characters>20);assert.ok(profile.limitations.includes('OCR'));
  const lab=await DENO.run('regulatory_what_if',{query:'اثر وضعیت مدارک چیست؟',scenarios:['اگر مدارک تکمیل باشد','اگر مدارک ناقص باشد'],documents:docs});
  assert.strictEqual(lab.kind,'what_if');assert.strictEqual(lab.scenarios.length,2);assert.ok(lab.scenarios.every(x=>x.assumption&&x.status&&x.quality.confidenceCalibrated===false));assert.ok(lab.scenarios.every(x=>x.status==='insufficient_evidence'||x.evidence.every(e=>e.citation&&e.citation.page===1)));
  const ui=fs.readFileSync(path.join(ROOT,'lib/deno_ui.js'),'utf8');assert.ok(ui.includes('آزمایشگاه Regulatory What-If')&&ui.includes('آزمایش سناریو'));
});

test('DENO synthesizes multi-page conditional evidence and distinguishes explicit negative exception statements', () => {
  const DENO=require(path.join(ROOT,'lib/deno_intelligence.js'));
  const docs=[{id:'p1',title:'سند آزمایشی',pages:[{page:1,text:'در صورت نقص مدارک، بررسی درخواست متوقف می‌شود.'},{page:2,text:'در صورت عدم امکان تکمیل مدارک، پرونده از مسیر ارجاع به واحد ناظر پیگیری می‌شود. در این بند هیچ استثنایی پیش‌بینی نشده است.'}]}];
  const ev=docs[0].pages.map(p=>({text:p.text,citation:{documentId:'p1',title:docs[0].title,page:p.page}}));
  const a=DENO.reasonOverEvidence('در صورت نقص مدارک چه باید کرد و آیا استثنا یا مسیر جایگزین وجود دارد؟',{retrieval:{evidence:ev,reflection:{coverage:1}}},docs,null);
  assert.ok(a.rules.some(x=>x.conditional&&x.citation.page===1));
  assert.ok(a.rules.some(x=>x.conditional&&x.citation.page===2));
  assert.ok(a.summary.includes('بررسی درخواست متوقف می‌شود')&&a.summary.includes('مسیر ارجاع'));
  assert.ok(a.scenarios.some(x=>x.label==='شرط مندرج احراز شود'&&x.citation.page===2&&x.outcome.includes('مسیر ارجاع')));
  assert.ok(a.interpretations.some(x=>x.includes('صریحاً نبود/عدم پیش‌بینی استثنا')));
  assert.ok(!a.interpretations.some(x=>x.includes('نشانگر استثنای مثبت')));
  const positive=DENO.reasonOverEvidence('استثنا چیست؟',{retrieval:{evidence:[{text:'به استثنای پرونده‌های اضطراری، بررسی مدارک الزامی است.',citation:{documentId:'p1',page:3}}]}},docs,null);
  assert.ok(positive.interpretations.some(x=>x.includes('استثنای مثبت')));
});

test('DENO analysis suite: ten regulatory question intents on real Persian PDF-extracted evidence', async () => {
  const DENO=require(path.join(ROOT,'lib/deno_intelligence.js'));
  const selected=['d_59251','d_gamcard','d_barat','d_baratpay'];
  const docs=selected.map(id=>{const meta=DOC_BASE.find(d=>d.id===id),pdf=KBT[id];return {id,title:meta&&meta.title||id,no:meta&&meta.no||id,date:meta&&meta.date||'',status:'unknown',kind:'circular',pages:pdf.p.map(([page,text])=>({page,text}))}}).filter(d=>KBT[d.id]);
  assert.ok(docs.length>=3 && docs.reduce((n,d)=>n+d.pages.length,0)>20,'use actual Persian text extracted page-by-page from bundled circular PDFs');
  const realIngest=require(path.join(ROOT,'lib/deno_nexus.js')).ingest(docs[0],docs.slice(1));assert.strictEqual(realIngest.ok,true);assert.strictEqual(realIngest.document.pageCount,docs[0].pages.length);assert.ok(realIngest.chunks>0&&realIngest.analysis.document.title);
  const initial=await DENO.run('assistant_reply',{query:'اگر یکی از شروط اعتباری برقرار نباشد، چه اثری دارد؟ استثنا، تفاوت اسناد و مسیر اجرایی را با مستندات بررسی کن.',documents:docs});
  assert.strictEqual(initial.kind,'reasoned_analysis');
  assert.ok(initial.analysis.nexus&&initial.analysis.nexus.version==='1.3.0'&&initial.analysis.nexus.semanticRetrieval,'assistant path is orchestrated through DENO NEXUS and reports optional vector adapter status');
  assert.ok(initial.analysis.executionTrace.some(x=>x.step==='independent_agents')&&initial.analysis.executionTrace.some(x=>x.step==='chain_of_verification'));
  assert.ok(initial.analysis.multiHop&&Array.isArray(initial.analysis.multiHop.hops));
  const cases=[
    ['این بند چه مفهومی دارد؟','interpretations'],
    ['چه الزامات اجرایی ایجاد می‌کند؟','rules'],
    ['اگر یکی از شروط برقرار نباشد چه می‌شود؟','scenarios'],
    ['آیا در بخشنامه دیگری استثنا وجود دارد؟','interpretations'],
    ['دو سند چه تفاوتی با یکدیگر دارند؟','sourceMeta'],
    ['اگر شرایط پرونده تغییر کند نتیجه چه می‌شود؟','scenarios'],
    ['چه اطلاعاتی برای تصمیم‌گیری هنوز کم است؟','uncertainty'],
    ['بهترین مسیر اجرایی مستند چیست؟','evidence'],
    ['چه ریسک‌هایی در اجرا وجود دارد؟','uncertainty'],
    ['نتیجه را برای مدیر شعبه خلاصه کن.','summary']
  ];
  const scored=cases.map(([query,metric])=>{const a=DENO.reasonOverEvidence(query,initial.analysis?{retrieval:{evidence:initial.analysis.evidence.map(e=>({text:e.text,citation:e.citation})),reflection:{coverage:initial.analysis.quality.retrievalCoverage}},confidence:initial.analysis.confidence,contradictionCandidates:initial.analysis.contradictionCandidates,verification:{quality:{supported:initial.analysis.quality.verifiedClaimCount,total:initial.analysis.quality.claimCount}}}:null,docs,null);const value=metric==='summary'?a.summary:a[metric];const ok=metric==='scenarios'?Array.isArray(value)&&value.length>0:metric==='rules'?Array.isArray(value)&&a.interpretations.length>0:metric==='evidence'?Array.isArray(value)&&value.every(e=>e.citation&&e.text):metric==='sourceMeta'?Array.isArray(value)&&value.length>0:metric==='uncertainty'?Array.isArray(value):metric==='summary'?typeof value==='string'&&value.length>30:Array.isArray(value)&&value.length>0;return {query,metric,ok,citations:a.evidence.filter(e=>e.citation&&e.citation.documentId).length}});
  assert.ok(scored.every(x=>x.ok),JSON.stringify(scored));
  assert.ok(scored.every(x=>x.citations>0),'each response remains connected to retrieved source citations');
  const rubric={reasoningCoverage:scored.filter(x=>x.ok).length/scored.length,citationCoverage:scored.filter(x=>x.citations>0).length/scored.length,structuralCompleteness:scored.filter(x=>x.ok&&initial.analysis.plan.length&&initial.analysis.interpretations.length&&initial.analysis.sourceMeta.length).length/scored.length,semanticLegalAccuracy:'not machine-certifiable; no legal gold labels were supplied'};
  assert.strictEqual(rubric.reasoningCoverage,1);
  assert.strictEqual(rubric.citationCoverage,1);
  assert.strictEqual(rubric.structuralCompleteness,1);
  assert.ok(initial.answer&&!initial.answer.includes(initial.analysis.evidence[0].text.slice(0,80)),'primary answer must synthesize rather than dump the retrieved passage');
  assert.ok(fs.readFileSync(path.join(ROOT,'lib/deno_ui.js'),'utf8').includes('مشاهده متن مستند و جزئیات'),'raw source is secondary/collapsible in the chat UI');
  assert.ok(rubric.semanticLegalAccuracy.includes('not machine-certifiable'));
  assert.ok(initial.analysis.scenarios.every(x=>x.kind.includes('فرض')||x.citation),'hypothetical outcomes must not be asserted as law without an evidence citation');
  assert.ok(initial.analysis.scenarios.some(x=>x.label==='شرط مندرج احراز شود'&&x.outcome.length>40),'when available, a condition is paired with its extracted documentary consequence');
  assert.ok(initial.analysis.quality.confidenceCalibrated===false,'confidence must not be overstated as calibrated');
  console.log('  DENO question rubric:',JSON.stringify({cases:scored.length,passed:scored.filter(x=>x.ok).length,evidenceLinked:scored.filter(x=>x.citations>0).length,realExtractedPages:docs.reduce((n,d)=>n+d.pages.length,0)}));
});

test('CircularBridge v1.0.0 links CircularArchitect, ScenarioBuilder, REAL DOC_BASE/KBT/BankingKB, CoF & 4 SVGs', () => {
  const CE = require(path.join(ROOT, 'lib/circular_architect.js'));
  const CB = require(path.join(ROOT, 'lib/circular_scenario_bridge.js'));
  assert.strictEqual(CB.version, '1.0.0');

  // Inject real globals temporarily to test live DB connection (mirroring browser)
  const prevDocs = globalThis.DOC_BASE, prevKbt = globalThis.KBT, prevKB = globalThis.BankingKB, prevTax = globalThis.BankingTaxonomyV2;
  globalThis.DOC_BASE = DOC_BASE;
  globalThis.KBT = KBT;
  globalThis.BankingKB = require(path.join(ROOT, 'lib/banking_knowledge_base.js'));
  globalThis.BankingTaxonomyV2 = Tax;
  try {
    const db = CB.queryUnifiedBankDB('میانگین حساب ضریب بند ۲۴ شرکت تولیدی');
    assert.ok(db.connectedLive && db.stats.totalDocs === 13 && db.stats.totalPdfPages === 230 && db.stats.totalEntries === 32 && db.stats.totalSources === 48);
    assert.ok(db.docHits.length >= 1 && db.docHits.some(h => h.pageNo >= 1) && db.kbEntries.length >= 1, 'Expected real DOC_BASE, KBT page & BankingKB matches');

    const patch = CB.profileToCircularPatch({ sector: 'production', rating: 'B', avgAmt: 25, avgK: 6, branch: '2', sales: 300 }, 'شرکت تولیدی افق');
    assert.strictEqual(patch.baseDeposit, 25);
    assert.strictEqual(patch.holdMonths, 6);
    assert.strictEqual(patch.clause24Cap, true);

    const sim = CE.simulateScheme(patch);
    const node = CB.circularToScenarioNode(patch, sim);
    assert.strictEqual(node.id, 'n_circ_custom');
    assert.ok(node.amount > 0 && node.source === 'CircularArchitect');

    const rec = CB.recommendCircularFromDB('بهترین بسته میانگین حساب برای شرکت تولیدی با رعایت بند ۲۴', { sector: 'production', rating: 'B', avgAmt: 25, avgK: 6, sales: 300 }, CE.PRESETS.classic_avg);
    assert.ok(rec.recommendedParams && rec.sim && rec.rulesApplied.length >= 3 && rec.confidence >= 60);

    // All 4 advanced graphical SVGs
    const nx = CB.buildUnifiedNexusSVG({ totalDocs: 13, totalEntries: 32, ftp: 25.35, raroc: rec.sim.bank.raroc, custScore: rec.sim.customer.score, scNodes: 5, dscr: 1.5 });
    const sk = CB.buildSankeyCashFlowSVG(rec.sim);
    const hm = CB.buildHeatmapSVG(CE.buildCircularTable(rec.recommendedParams));
    const kg = CB.buildKnowledgeGraphSVG(db);
    for (const [n, svg] of [['nexus', nx], ['sankey', sk], ['heatmap', hm], ['kgraph', kg]]) {
      assert.ok(svg.includes('direction:ltr') && !svg.includes('NaN'), `SVG invalid: ${n}`);
    }
  } finally {
    globalThis.DOC_BASE = prevDocs; globalThis.KBT = prevKbt; globalThis.BankingKB = prevKB; globalThis.BankingTaxonomyV2 = prevTax;
  }
});

// 5. HTTP 200 smoke test against running preview server (port 18976)
function httpHead(p){
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: 18976, path: p, method: 'GET' }, res => {
      res.resume();
      res.on('end', () => resolve({ path: p, status: res.statusCode, type: res.headers['content-type'] || '' }));
    });
    req.on('error', reject);
    req.setTimeout(5000, () => req.destroy(new Error('timeout')));
    req.end();
  });
}

(async () => {
  await Promise.all(pendingTests);
  const files = [
    '/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/sw.js',
    '/lib/pdf.min.js', '/lib/pdf.worker.min.js', '/lib/ocr-core.js', '/lib/ocr-fas.js',
    '/lib/wllama/runtime.js', '/lib/wllama/single.wasm', '/lib/wllama/multi.wasm',
    '/lib/openchat.js', '/lib/deno_nexus.js', '/lib/banking_terms.js', '/lib/banking_integration.js',
    '/lib/customer_advisor.js', '/lib/banking_encyclopedia.js', '/lib/workbench.js',
    '/lib/unified_shell.js', '/lib/fa_norm.js', '/lib/banking_taxonomy_v2.js',
    '/lib/banking_knowledge_base.js', '/lib/banking_engine_ui.js',
    '/lib/pro_banking_calc.js', '/lib/pro_banking_ui.js', '/lib/avg_coef_advisor.js',
    '/lib/suite_hub.js', '/lib/scenario_ai.js', '/lib/scenario_builder.js', '/lib/circular_architect.js', '/lib/circular_ai.js', '/lib/circular_cof_econ.js', '/lib/bank_credit_intelligence.js', '/lib/circular_scenario_bridge.js', '/lib/advanced_agentic_rag.js', '/lib/rag_relationships.js', '/lib/rag_reasoning.js', '/lib/rag_inference.js', '/lib/rag_quality.js', '/lib/rag_orchestrator.js', '/lib/rag_advanced.js', '/lib/rag_cognitive.js', '/lib/rag_computational.js', '/lib/rag_memory.js', '/lib/rag_causal.js', '/lib/rag_trust.js', '/lib/rag_extension_registry.js', '/lib/deno_intelligence.js', '/lib/deno_ui.js'
  ];
  let ok = 0;
  for (const f of files) {
    const r = await httpHead(f);
    assert.strictEqual(r.status, 200, `HTTP ${r.status} for ${f}`);
    ok++;
  }
  console.log(`PASS: HTTP 200 check (${ok}/${files.length} resources)`);
  console.log(`\nALL TESTS PASSED (${passed + 1}/${passed + 1}).`);
})().catch(err => {
  console.error('FAIL:', err.message);
  process.exit(1);
});
