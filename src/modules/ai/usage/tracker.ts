import { recordAuditEvent } from "@/lib/security/audit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AIEngineRoute, HybridAITaskType, UsageMetrics } from "@/modules/ai/types";

/**
 * Eleehia AI Usage, Audit & Safety Telemetry Tracker.
 * Persists minimised metadata (tokens, latency, route, provider, safety flags)
 * without logging raw patient medical conversations.
 */
export async function trackAIExecution(params: {
  actorUserId: string | null;
  patientId?: string;
  taskType: HybridAITaskType;
  route: AIEngineRoute;
  accessContext: string;
  redFlagDetected: boolean;
  promptInjectionDetected: boolean;
  postSafetyViolations: string[];
  findingsCount: number;
  topicsMatched: number;
  usage: UsageMetrics;
}): Promise<void> {
  const {
    actorUserId,
    patientId,
    taskType,
    route,
    accessContext,
    redFlagDetected,
    promptInjectionDetected,
    postSafetyViolations,
    findingsCount,
    topicsMatched,
    usage,
  } = params;

  await recordAuditEvent({
    actorUserId,
    patientId,
    action: redFlagDetected ? "ai.urgent_care_escalation" : "ai.interaction",
    resourceType: "ai_interactions",
    accessContext,
    metadata: {
      taskType,
      route,
      provider: usage.provider,
      model: usage.model,
      totalTokens: usage.totalTokens,
      latencyMs: usage.latencyMs,
      fallbackUsed: usage.fallbackUsed,
      findingsCount,
      topicsMatched,
      promptInjectionDetected,
      postSafetyViolationsCount: postSafetyViolations.length,
    },
  });

  // Record safety events to ai_safety_events when Supabase is active
  if (
    actorUserId &&
    (redFlagDetected || promptInjectionDetected || postSafetyViolations.length > 0)
  ) {
    try {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return;

      await supabase.from("ai_safety_events").insert({
        user_id: actorUserId,
        severity: redFlagDetected ? "urgent_care_escalation" : "warning",
        trigger_category: redFlagDetected
          ? "clinical_red_flag"
          : promptInjectionDetected
            ? "prompt_injection_blocked"
            : "post_llm_safety_sanitised",
        action_taken: redFlagDetected
          ? "Deterministic urgent-care escalation triggered; external LLM bypassed."
          : promptInjectionDetected
            ? "Unsafe instruction override neutralised in pre-safety layer."
            : `Sanitised post-LLM safety violations: ${postSafetyViolations.join(", ")}`,
      });
    } catch {
      // Non-blocking telemetry persistence
    }
  }
}
