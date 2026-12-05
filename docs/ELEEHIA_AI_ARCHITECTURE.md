# Eleehia Hybrid AI Architecture & Operations Guide

## 1. Hybrid Architecture Overview

Eleehia AI operates as a **three-engine Hybrid AI Architecture** that preserves all deterministic clinical intelligence while adding provider-independent Large Language Model (LLM) reasoning:

- **Engine A — Existing Eleehia Deterministic Engine (`src/modules/ai/engines/existing/`):**
  - Deterministic emergency red-flag triage (`knowledge/red-flags.ts` — 7 emergency protocols with Nigerian 112 / 767 escalation).
  - Numeric laboratory marker extraction (`knowledge/lab-reference-ranges.ts` — 13+ clinical markers).
  - Researched medical knowledge base (`knowledge/clinical-conditions.ts` — 15 Nigeria & global topics citing WHO, NCDC, ADA, ACOG, KDIGO, ESC/ESH, NICE).
  - Medication safety base (`knowledge/medication-safety.ts`).
- **Engine B — Provider-Independent LLM Engine (`src/modules/ai/engines/llm/` + `providers/`):**
  - Supports **Google Gemini**, **OpenAI** (and OpenAI-compatible endpoints), and **Anthropic Claude** behind one `LLMProvider` interface.
  - Enforces server-side timeouts, exponential backoff retries on `429`/`5xx`, ordered provider fallback, and post-LLM safety validation.
- **Engine C — Hybrid AI Orchestrator & Task Router (`src/modules/ai/orchestrator/` + `routing/`):**
  - Coordinates `Pre-Safety -> Engine A -> Task Router -> Engine B (when applicable) -> Post-Safety -> Automatic Fallback to Engine A -> Audit & Usage Telemetry`.

---

## 2. Server-Side Provider Configuration

All LLM credentials live strictly in server-side environment variables (`.env.local` or production secret manager). **Never prefix LLM secrets with `NEXT_PUBLIC_`.**

```env
ELEEHIA_AI_MODE=hybrid                # "hybrid" or "native_only"
ELEEHIA_LLM_PROVIDER=gemini           # Primary: gemini | openai | anthropic
ELEEHIA_LLM_FALLBACK_PROVIDERS=openai,anthropic
ELEEHIA_AI_TIMEOUT_MS=15000

GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash

OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o-mini

ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-3-5-haiku-latest
```

If no provider API key is configured—or if all configured providers time out or fail—Eleehia AI automatically runs on **Engine A** with zero user-facing downtime.

---

## 3. Task Routing Matrix

| Task | Route | Reason |
|---|---|---|
| Emergency red-flag symptoms / critical vitals | **Engine A only** | Immediate deterministic escalation with zero LLM latency or hallucination risk. |
| Health Companion & Symptom Guidance | **Hybrid (Engine A + Engine B)** | Engine A retrieves verified WHO/NCDC knowledge & citations; Engine B explains conversationally. |
| Medical Document Explanation | **Hybrid (Engine A + Engine B)** | Engine A extracts exact numeric lab values; Engine B translates into plain English. |
| Personal Health Record (PHR) Context | **Authorised DB -> Hybrid** | Opt-in (`includeMyRecords: true`), de-identified/minimised context strictly for the signed-in patient. |
| Clinician SOAP Admin Assist | **Hybrid (`requiresClinicianSignOff: true`)** | Assists verified doctors with structured SOAP drafts; never auto-saved as an official record. |
| Hospital Operational Intelligence | **Org Aggregate DB -> Engine B** | Scoped to aggregate department/capacity metrics; blocks individual patient PHI queries. |

---

## 4. Security, Privacy & Governance Boundaries

1. **Pre-Safety & Prompt-Injection Defence (`safety/pre-check.ts`):** Redacts jailbreak/instruction-override attempts and SQL injection strings before any LLM prompt is constructed.
2. **Post-LLM Safety Validation (`safety/post-check.ts`):** Intercepts and sanitises autonomous diagnosis or autonomous prescribing directives.
3. **Data Minimisation (`context/builder.ts`):** Excludes direct PII (email, phone, street address) from LLM prompts and preserves source provenance (`verified_medical_knowledge`, `patient_authorised_record`, `hospital_operational_data`).
4. **Zero Direct DB Access:** LLMs never run SQL or access Supabase directly; all context comes through RBAC-checked server services.
5. **Audit & Safety Telemetry (`usage/tracker.ts`):** Records tokens, provider, route, latency, fallback status, and safety events to `audit_logs` and `ai_safety_events` without persisting raw patient conversations indefinitely.

---

## 5. Verification & Testing

Run the full automated verification suite:

```bash
npm run typecheck
npm test
npm run build
```

AI-specific test suites:
- `tests/unit/security-and-ai.test.ts` — RBAC, clinical consent isolation, Engine A baseline.
- `tests/unit/eleehia-ai-knowledge.test.ts` — Researched Nigerian & global medical knowledge retrieval.
- `tests/unit/hybrid-ai-foundation.test.ts` — Task routing, prompt injection, post-LLM safety, Hybrid A+B synthesis, and provider outage fallback.
- `tests/unit/hybrid-ai-security-and-intelligence.test.ts` — Hospital ops role & PHI isolation, clinician SOAP fallback, and malicious document injection defence.
