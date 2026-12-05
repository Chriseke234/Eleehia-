import type {
  HybridAITaskType,
  RoutingDecision,
} from "@/modules/ai/types";

/**
 * Eleehia AI Task Router (Engine C Routing Layer — Spec Section 6).
 * Configurable and testable:
 * - Never routes emergency red flags or deterministic lookups to external LLMs.
 * - Uses Hybrid (Engine A + Engine B) when LLM is enabled & available.
 * - Falls back deterministically to Engine A whenever LLM is disabled or unavailable.
 */

export function decideAIRoute(params: {
  taskType: HybridAITaskType;
  redFlagDetected: boolean;
  llmAvailable: boolean;
  forceExistingEngine?: boolean;
}): RoutingDecision {
  const { taskType, redFlagDetected, llmAvailable, forceExistingEngine } = params;

  // Rule 1: Emergency red flags ALWAYS stay on deterministic Engine A immediately
  if (redFlagDetected) {
    return {
      taskType,
      route: "existing_engine",
      reason: "Deterministic emergency red-flag override (zero external LLM delay).",
      allowExternalLLM: false,
    };
  }

  // Rule 2: Explicit deterministic lookups or forced native mode
  if (
    taskType === "deterministic_lookup" ||
    forceExistingEngine ||
    process.env.ELEEHIA_AI_MODE === "native_only"
  ) {
    return {
      taskType,
      route: "existing_engine",
      reason: "Task handled directly by existing Eleehia deterministic engine.",
      allowExternalLLM: false,
    };
  }

  // Rule 3: No external LLM provider configured -> graceful fallback to Engine A
  if (!llmAvailable) {
    return {
      taskType,
      route: "existing_engine",
      reason: "No external LLM provider configured; using existing Eleehia intelligence engine.",
      allowExternalLLM: false,
    };
  }

  // Rule 4: Hospital operational intelligence uses aggregate DB context + LLM explanation
  if (taskType === "hospital_intelligence") {
    return {
      taskType,
      route: "llm_engine",
      reason: "Natural-language operational summary over authorised aggregate hospital metrics.",
      allowExternalLLM: true,
    };
  }

  // Rule 5: Health companion, document reader, PHR summary, and clinician admin assist use Hybrid (Engine A + Engine B)
  return {
    taskType,
    route: "hybrid",
    reason:
      "Hybrid execution: Engine A extracts structured clinical facts & citations, Engine B generates tailored plain-language reasoning.",
    allowExternalLLM: true,
  };
}
