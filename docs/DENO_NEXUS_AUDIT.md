# DENO NEXUS architecture audit and delivery status

## Audit before this change

| Area | Existing implementation | Gap / status |
|---|---|---|
| PDF extraction | `index.html` uses local PDF.js in `circPdf` and a page-ordered text layer. Uploaded text is stored by the app and exposed as page-indexed `docText`/`DOCS2` content. | Layout-aware table extraction is a separate specialized flow; extracted text still requires checking against the original PDF. |
| OCR | `ocr-core.js` and Persian `ocr-fas.js` support the local FSR scanned-table/numeric workflow (`fsrOcrInit` and related functions). | OCR is not a general fallback in every DENO chat ingestion path; the circular-analysis PDF upload now invokes the existing Persian OCR pipeline when PDF.js extracts almost no text. OCR numbers/labels have quality gates but require human review. |
| Language model | `openchat.js` with user-selected local GGUF via wllama; DENO calls the model only when `OC.loaded`. | No default bundled model, no required paid API, and no model if the user has not loaded one. |
| Retrieval | `advanced_agentic_rag.js`: section/page-aware chunking, BM25/keyword expansion, character n-gram similarity, lexical/character hybrid score, handcrafted reranking and multi-hop reference retrieval. | Character n-gram similarity is not a neural embedding. No embedding model, vector index or cross-encoder was found. NEXUS now accepts optional local `embedBatch(texts)` and `score(query,candidates)` adapters and can use them for in-memory vector candidate retrieval/reranking when an integrator supplies a real model; no such adapter/model is bundled or active by default. |
| RAG / storage | `rag_orchestrator.js`, `rag_reasoning.js`, `rag_relationships.js`, `rag_quality.js`, and other `rag_*` modules compose retrieval, planning, graph, verification, quality and scenario tools. App document text is stored in its existing local context store; chunks/indexes are rebuilt in memory. | No persistent vector database or durable NEXUS graph; the new graph is built from cited clause/number/reference candidates and retained only in the current page session. |
| Reasoning / answer | `deno_intelligence.js` retrieves evidence, decomposes queries, reasons over evidence and optionally provides the evidence packet to a local model. `deno_ui.js` displays analysis and collapsible citations. | Semantic/legal correctness is not mechanically proven; model citation references and heuristic labels still need review. |
| Tables / numbers | PDF text extraction and the FSR visual numeric/table analysis exist; `advanced_agentic_rag.js` finds clauses, dates and references; `deno_nexus.js` records table/number candidates. | General document vision for diagrams/forms and reliable arbitrary multi-page table reconstruction are not available in the DENO chat path. |
| Memory / feedback | `rag_memory.js` offers cited, volatile session memory with sensitive-data rejection. `rag_quality.js` supports evaluation and human-gated improvement proposals. | No automatic model training or feedback-driven ranking mutation. DENO feedback is collected for review only; it can remain session-only or be explicitly saved to this device. |

## NEXUS integration added

`lib/deno_nexus.js` is the central adapter and is loaded before `deno_intelligence.js`. DENO's assistant path now delegates query planning, primary and planned subquery retrieval, evidence reasoning, cross-document link discovery, candidate contradiction checks and orchestration trace through NEXUS, reusing current modules rather than duplicating them. It also exposes `ingest`, `audit`, `registerTool`/`runTool`, feedback capture and existing evaluation integration.

`deno_nexus.js` deliberately marks absent neural embeddings, persistent vector storage, always-on OCR and calibrated accuracy as absent/optional. It now builds a page-session knowledge graph from cited document/clause/number/date/entity candidates and explicit references; lexical cross-document links and numeric conflicts remain unverified candidates. The graph is not durable across reloads. Feedback is session-only unless the user checks the explicit local-save option; it is not automatically promoted to knowledge or used to train/tune the system.

## Verification limits

Regression tests can verify data shapes, citations, deterministic workflow and module wiring, not legal semantics or OCR accuracy. This delivery should be tested against an adjudicated Persian PDF benchmark before claims about quality improvement; no reliable before/after accuracy report can be produced without the same human-labeled questions and source PDFs evaluated in both versions. Local model quality depends on the user-loaded model and hardware.
