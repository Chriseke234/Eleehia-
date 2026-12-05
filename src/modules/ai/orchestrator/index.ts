import type { EleehiaAIRequest, EleehiaAIResponse } from "@/modules/ai/engine";
import type {
  HybridAITaskType,
  LLMProvider,
  ProvenanceContextItem,
  UsageMetrics,
} from "@/modules/ai/types";
import { runPreSafetyCheck } from "@/modules/ai/safety/pre-check";
import { decideAIRoute } from "@/modules/ai/routing/router";
import { isAnyLLMProviderAvailable } from "@/modules/ai/providers/registry";
import { runExistingEleehiaEngine } from "@/modules/ai/engines/existing";
import { runLLMEnhancement } from "@/modules/ai/engines/llm";
import { trackAIExecution } from "@/modules/ai/usage/tracker";

/**
 * Engine C — Eleehia Hybrid AI Orchestrator (Phase 2 Foundation).
 * Coordinates:
 * 1. Deterministic Pre-Safety (red flags + prompt-injection sanitisation)
 * 2. Engine A (Existing Eleehia deterministic knowledge & lab extraction)
 * 3. Configurable Task Router (decides existing_engine vs hybrid vs llm_engine)
 * 4. Engine B (Provider-independent LLM enhancement when routed & available)
 * 5. Automatic Fallback to Engine A if any external LLM fails or times out
 * 6. Usage, Safety & Audit Telemetry
 */
export async function orchestrateEleehiaAI(params: {
  request: Omit<EleehiaAIRequest, "includeMyRecords"> & {
    includeMyRecords?: boolean;
  };
  actorUserId: string | null;
  extraContext?: ProvenanceContextItem[];
  providersOverride?: LLMProvider[];
  forceExistingEngine?: boolean;
}): Promise<EleehiaAIResponse> {
  const startedAt = Date.now();
  const { request, actorUserId, extraContext, providersOverride, forceExistingEngine } =
    params;

  // 1. Pre-Safety & Prompt-Injection Guard
  const preSafety = runPreSafetyCheck(request.message);

  // 2. Always run Engine A for deterministic lab extraction, red flags, citations, and guaranteed fallback
  const { response: existingResponse, matchedConditions } =
    runExistingEleehiaEngine({
      request: {
        ...request,
        includeMyRecords: request.includeMyRecords ?? false,
        message: preSafety.sanitisedInput || request.message,
      },
      startedAt,
    });

  const taskType: HybridAITaskType =
    request.mode === "document_reader"
      ? "document_explanation"
      : "health_companion";

  const llmAvailable = providersOverride
    ? providersOverride.some((p) => p.isAvailable())
    : isAnyLLMProviderAvailable();

  // 3. Task Routing Decision
  const routing = decideAIRoute({
    taskType,
    redFlagDetected: preSafety.redFlagDetected || existingResponse.redFlagDetected,
    llmAvailable,
    forceExistingEngine,
  });

  let finalResponse: EleehiaAIResponse = existingResponse;
  let postSafetyViolations: string[] = [];
  let usage: UsageMetrics = {
    provider: "existing_engine",
    model: existingResponse.engineVersion,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    latencyMs: Date.now() - startedAt,
    fallbackUsed: false,
  };

  // 4. Hybrid / LLM Execution with Guaranteed Fallback to Engine A
  if (routing.allowExternalLLM) {
    const groundedContext: ProvenanceContextItem[] = [
      ...matchedConditions.map((c) => ({
        sourceType: "verified_medical_knowledge" as const,
        label: c.topic,
        content: `${c.summary} Key facts: ${c.keyFacts.join(" ")}`,
        citation: c.evidenceSource,
      })),
      ...existingResponse.keyFindings.map((f) => ({
        sourceType: "verified_medical_knowledge" as const,
        label: f.label,
        content: `${f.value ? `${f.value} — ` : ""}${f.explanation}`,
      })),
      ...(extraContext ?? []),
    ];

    try {
      const llmResult = await runLLMEnhancement({
        sanitisedUserInput: preSafety.sanitisedInput || request.message,
        mode: request.mode,
        groundedContext,
        providersOverride,
      });

      postSafetyViolations = llmResult.postSafetyViolations;

      // Combine Engine A's verified structured findings/citations with Engine B's conversational clarity
      finalResponse = {
        ...existingResponse,
        headline: llmResult.headline || existingResponse.headline,
        summary: llmResult.summary || existingResponse.summary,
        questionsForDoctor:
          llmResult.questionsForDoctor && llmResult.questionsForDoctor.length > 0
            ? llmResult.questionsForDoctor
            : existingResponse.questionsForDoctor,
        nextSteps:
          llmResult.nextSteps && llmResult.nextSteps.length > 0
            ? llmResult.nextSteps
            : existingResponse.nextSteps,
        latencyMs: Date.now() - startedAt,
      };

      usage = {
        provider: llmResult.providerResponse.provider,
        model: llmResult.providerResponse.model,
        inputTokens: llmResult.providerResponse.inputTokens,
        outputTokens: llmResult.providerResponse.outputTokens,
        totalTokens:
          llmResult.providerResponse.inputTokens +
          llmResult.providerResponse.outputTokens,
        latencyMs: Date.now() - startedAt,
        fallbackUsed: false,
      };
    } catch {
      // Provider failure MUST NEVER disable Eleehia AI — fall back seamlessly to Engine A
      usage = {
        provider: "existing_engine",
        model: existingResponse.engineVersion,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startedAt,
        fallbackUsed: true,
      };
    }
  }

  // 5. Usage, Safety & Audit Telemetry
  await trackAIExecution({
    actorUserId,
    taskType,
    route: routing.route,
    accessContext: request.mode,
    redFlagDetected: finalResponse.redFlagDetected,
    promptInjectionDetected: preSafety.promptInjectionDetected,
    postSafetyViolations,
    findingsCount: finalResponse.keyFindings.length,
    topicsMatched: finalResponse.knowledgeTopicsMatched.length,
    usage,
  });

  return finalResponse;
}
