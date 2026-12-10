/**
 * Eleehia Hybrid AI — Standardised Type Definitions (Phase 2 Foundation)
 * Shared across Engine A (Existing), Engine B (LLM), and Engine C (Orchestrator).
 */

export type LLMProviderName = "gemini" | "openai" | "anthropic" | "hosted";

export type HybridAITaskType =
  | "health_companion"
  | "document_explanation"
  | "phr_summary"
  | "clinical_admin_assist"
  | "hospital_intelligence"
  | "deterministic_lookup";

export type AIEngineRoute = "existing_engine" | "llm_engine" | "hybrid";

export interface LLMAttachment {
  fileName: string;
  mimeType: "application/pdf" | "image/jpeg" | "image/png" | "image/webp";
  base64Data: string;
  sizeBytes: number;
}

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
  attachments?: LLMAttachment[];
}

export interface LLMGenerateRequest {
  messages: LLMMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface UsageMetrics {
  provider: LLMProviderName | "existing_engine";
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  fallbackUsed: boolean;
}

export interface LLMGenerateResponse {
  text: string;
  provider: LLMProviderName;
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}

export interface LLMProvider {
  readonly name: LLMProviderName;
  readonly defaultModel: string;
  isAvailable(): boolean;
  generate(request: LLMGenerateRequest): Promise<LLMGenerateResponse>;
}

export interface ProvenanceContextItem {
  sourceType:
    | "verified_medical_knowledge"
    | "platform_documentation"
    | "patient_authorised_record"
    | "professional_info"
    | "hospital_operational_data"
    | "user_provided"
    | "ai_generated";
  label: string;
  content: string;
  citation?: string;
}

export interface PreSafetyCheckResult {
  redFlagDetected: boolean;
  promptInjectionDetected: boolean;
  sanitisedInput: string;
  triggeredFlags: Array<{
    id: string;
    category: string;
    headline: string;
    guidance: string;
    source: string;
  }>;
  safetyNotes: string[];
}

export interface PostSafetyCheckResult {
  passed: boolean;
  violations: string[];
  sanitisedSummary: string;
}

export interface RoutingDecision {
  taskType: HybridAITaskType;
  route: AIEngineRoute;
  reason: string;
  allowExternalLLM: boolean;
}
