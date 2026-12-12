import type { EleehiaAIRequest, EleehiaAIResponse } from "@/modules/ai/engine";
import type {
  HybridAITaskType,
  LLMAttachment,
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
import { buildPersonalisationPlan } from "@/modules/ai/personalisation/engine";
import { recommendVerifiedFacilities } from "@/modules/ai/recommendations/facility-matcher";
import type { ProgressivePatientProfile } from "@/modules/health-records/patient-profile";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";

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
  patientProfile?: ProgressivePatientProfile | null;
  attachments?: LLMAttachment[];
  providersOverride?: LLMProvider[];
  catalogOverride?: {
    institutions: DiscoveryHospital[];
    doctors: DiscoveryDoctor[];
  };
  forceExistingEngine?: boolean;
}): Promise<EleehiaAIResponse> {
  const startedAt = Date.now();
  const {
    request,
    actorUserId,
    extraContext,
    patientProfile = null,
    attachments,
    providersOverride,
    catalogOverride,
    forceExistingEngine,
  } = params;
  const hasAttachments = Boolean(attachments && attachments.length > 0);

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

  const isEmergency =
    preSafety.redFlagDetected || existingResponse.redFlagDetected;

  // 2b. Progressive Patient Personalisation Plan (Intent + Selective Context + Follow-Ups)
  const personalisation = buildPersonalisationPlan({
    message: preSafety.sanitisedInput || request.message,
    mode: request.mode,
    hasAttachment: hasAttachments,
    isEmergency,
    profile: patientProfile,
  });

  // 2c. Modular Verified Facility Recommendation Engine (when relevant or emergency)
  const facilityResult = personalisation.shouldRecommendFacilities
    ? await recommendVerifiedFacilities({
        message: preSafety.sanitisedInput || request.message,
        isEmergency,
        preferredCity: patientProfile?.preferredCity,
        preferredState: patientProfile?.preferredState,
        budgetPreference: patientProfile?.budgetPreference,
        catalogOverride,
      })
    : null;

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
    redFlagDetected: isEmergency,
    llmAvailable,
    forceExistingEngine,
  });

  // Enrich deterministic Engine A response with personalised profile awareness
  // so two patients with different health profiles always receive tailored context
  let personalisedSummary = existingResponse.summary;
  const personalisedFindings = [...existingResponse.keyFindings];

  if (!isEmergency && personalisation.personalisationNotes.length > 0) {
    const profileLead = personalisation.personalisationNotes.join(" ");
    personalisedSummary = `${existingResponse.summary} ${profileLead}`;
    personalisedFindings.unshift({
      label: "Personalised to Your Health Profile",
      status:
        patientProfile?.pregnancyStatus === "pregnant" ||
        (patientProfile?.allergies.length ?? 0) > 0
          ? "attention"
          : "info",
      explanation: profileLead,
    });
  }

  let finalResponse: EleehiaAIResponse = {
    ...existingResponse,
    summary: personalisedSummary,
    keyFindings: personalisedFindings,
    intent: personalisation.intent,
    personalisationNotes: personalisation.personalisationNotes,
    followUpQuestions: personalisation.followUpQuestions,
    profileUpdateSuggestions: personalisation.profileUpdateSuggestions,
    careLevel: facilityResult?.careLevel,
    recommendedSpecialty: facilityResult?.recommendedSpecialty,
    facilityRecommendations: facilityResult?.recommendations,
    recommendationFallback: facilityResult?.fallbackNotice,
    broadenSearchSuggested: facilityResult?.broadenSearchSuggested,
  };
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
      ...personalisation.contextItems,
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
        conversationHistory: request.conversationHistory,
        attachments,
        providersOverride,
      });

      postSafetyViolations = llmResult.postSafetyViolations;

      // Preserve LLM findings for attachments AND for general text queries where
      // Engine A only produced a generic clarification card.
      const existingIsOnlyGenericFallback =
        existingResponse.keyFindings.length === 1 &&
        (existingResponse.keyFindings[0]?.label ===
          "What Helps Clarify Your Question" ||
          existingResponse.keyFindings[0]?.label ===
            "What We Need to Read Your Report");

      const mergedFindings =
        llmResult.keyFindings &&
        llmResult.keyFindings.length > 0 &&
        (hasAttachments || existingIsOnlyGenericFallback)
          ? llmResult.keyFindings
          : existingResponse.keyFindings;

      const mergedSources = Array.from(
        new Set([
          ...(llmResult.evidenceSources ?? []),
          ...existingResponse.evidenceSources,
        ])
      ).slice(0, 5);

      finalResponse = {
        ...finalResponse,
        headline: llmResult.headline || finalResponse.headline,
        summary: llmResult.summary || finalResponse.summary,
        keyFindings: mergedFindings,
        questionsForDoctor:
          llmResult.questionsForDoctor && llmResult.questionsForDoctor.length > 0
            ? llmResult.questionsForDoctor
            : finalResponse.questionsForDoctor,
        nextSteps:
          llmResult.nextSteps && llmResult.nextSteps.length > 0
            ? llmResult.nextSteps
            : finalResponse.nextSteps,
        evidenceSources: mergedSources,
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

  // If a patient uploaded a file/image while running without an external multimodal LLM,
  // give a transparent, helpful response instead of pretending the image was read.
  if (
    hasAttachments &&
    usage.provider === "existing_engine" &&
    !finalResponse.redFlagDetected
  ) {
    const fileLabel = attachments!.map((a) => a.fileName).join(", ");
    finalResponse = {
      ...finalResponse,
      headline: `File received: ${fileLabel}`,
      summary:
        "Your uploaded file passed Eleehia's security checks, but visual document/image reading requires a configured server-side AI vision provider (Gemini, OpenAI, or Anthropic). You can still paste key lab lines or symptoms in the text box for an instant breakdown from Eleehia's built-in clinical engine.",
      keyFindings: [
        {
          label: "Document Validation",
          value: fileLabel,
          status: "info",
          explanation:
            "File type and signature were verified safely on the server. Add a GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY on the server to enable direct image & PDF reading.",
        },
        ...finalResponse.keyFindings.filter(
          (f) => f.label !== "General Health Guidance"
        ),
      ],
      nextSteps: [
        "Paste key numbers or lines from your report (for example, Haemoglobin or Fasting Glucose) for an instant built-in breakdown.",
        "Share the original report directly with your verified doctor for clinical interpretation.",
      ],
      latencyMs: Date.now() - startedAt,
    };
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
