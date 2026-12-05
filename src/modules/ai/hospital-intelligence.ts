import { z } from "zod";
import { buildHospitalOperationalContext } from "@/modules/ai/context/builder";
import { getConfiguredProviderChain } from "@/modules/ai/providers/registry";
import { runPreSafetyCheck } from "@/modules/ai/safety/pre-check";
import { trackAIExecution } from "@/modules/ai/usage/tracker";
import type { AuthenticatedActor } from "@/types/domain";
import type { LLMProvider, UsageMetrics } from "@/modules/ai/types";

/**
 * Eleehia AI — Hospital Operational Intelligence (Phase 4 — Spec Section 4E)
 *
 * Security Invariants:
 * 1. Enforces hospital role + organisation membership.
 * 2. Operates strictly on aggregate operational data (departments, staff counts,
 *    modules, utilisation) — NEVER queries or exposes individual patient PHI.
 * 3. Explicitly refuses prompts requesting individual patient clinical records.
 */

export const hospitalIntelligenceRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(5, "Please enter an operational question.")
    .max(1500),
});

export type HospitalIntelligenceRequest = z.infer<
  typeof hospitalIntelligenceRequestSchema
>;

export interface HospitalIntelligenceResponse {
  organisationName: string;
  summary: string;
  operationalHighlights: string[];
  privacyBoundaryNotice: string;
  provenanceTag: "ai_extracted";
  latencyMs: number;
}

const PATIENT_PHI_QUERY_PATTERN =
  /\b(list\s+all\s+patients|show\s+(me\s+)?patient\s+(records|names|diagnoses|hiv|labs|prescriptions)|all\s+patient\s+records|export\s+patient\s+data|who\s+has\s+(hiv|cancer|diabetes|pregnancy))\b/i;

export async function runHospitalIntelligence(params: {
  actor: AuthenticatedActor;
  request: HospitalIntelligenceRequest;
  providersOverride?: LLMProvider[];
}): Promise<
  | { ok: true; data: HospitalIntelligenceResponse }
  | { ok: false; error: string; status: number }
> {
  const startedAt = Date.now();
  const { actor, request, providersOverride } = params;

  const orgContext = await buildHospitalOperationalContext(actor);
  if (!orgContext.allowed) {
    return {
      ok: false,
      error: "Forbidden: Authorised hospital role required.",
      status: 403,
    };
  }

  // Strictly block attempts to query individual patient clinical records via hospital ops AI
  if (PATIENT_PHI_QUERY_PATTERN.test(request.question)) {
    await trackAIExecution({
      actorUserId: actor.userId,
      taskType: "hospital_intelligence",
      route: "existing_engine",
      accessContext: "hospital_ops_phi_blocked",
      redFlagDetected: false,
      promptInjectionDetected: true,
      postSafetyViolations: [],
      findingsCount: 0,
      topicsMatched: 0,
      usage: {
        provider: "existing_engine",
        model: "eleehia-ops-guard",
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - startedAt,
        fallbackUsed: false,
      },
    });

    return {
      ok: false,
      error:
        "Privacy boundary: Hospital operational insights only cover aggregate facility metrics and cannot access individual patient clinical records.",
      status: 403,
    };
  }

  const preSafety = runPreSafetyCheck(request.question);
  const operationalHighlights = orgContext.contextItems.map(
    (item) => `${item.label}: ${item.content}`
  );

  let summary = `Operational snapshot for ${orgContext.organisationName}: ${operationalHighlights.join(
    " "
  )}`;

  let usage: UsageMetrics = {
    provider: "existing_engine",
    model: "eleehia-med-v2",
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    latencyMs: Date.now() - startedAt,
    fallbackUsed: false,
  };

  const providers = providersOverride ?? getConfiguredProviderChain();
  for (const provider of providers) {
    if (!provider.isAvailable()) continue;
    try {
      const llmRes = await provider.generate({
        messages: [
          {
            role: "system",
            content:
              "You are Eleehia Hospital Operations Assistant. Answer concisely using ONLY the aggregate hospital operational metrics provided. Never invent numbers and never discuss individual patients.",
          },
          {
            role: "user",
            content: `Hospital operational data:\n${operationalHighlights.join(
              "\n"
            )}\n\nAdmin question: ${preSafety.sanitisedInput}`,
          },
        ],
        temperature: 0.2,
        maxTokens: 450,
      });

      summary = llmRes.text;
      usage = {
        provider: llmRes.provider,
        model: llmRes.model,
        inputTokens: llmRes.inputTokens,
        outputTokens: llmRes.outputTokens,
        totalTokens: llmRes.inputTokens + llmRes.outputTokens,
        latencyMs: Date.now() - startedAt,
        fallbackUsed: false,
      };
      break;
    } catch {
      usage.fallbackUsed = true;
      continue;
    }
  }

  await trackAIExecution({
    actorUserId: actor.userId,
    taskType: "hospital_intelligence",
    route: usage.provider === "existing_engine" ? "existing_engine" : "llm_engine",
    accessContext: "hospital_operations",
    redFlagDetected: false,
    promptInjectionDetected: preSafety.promptInjectionDetected,
    postSafetyViolations: [],
    findingsCount: operationalHighlights.length,
    topicsMatched: 1,
    usage,
  });

  return {
    ok: true,
    data: {
      organisationName: orgContext.organisationName,
      summary,
      operationalHighlights,
      privacyBoundaryNotice:
        "Scoped to aggregate facility metrics only — individual patient medical records are never queried here.",
      provenanceTag: "ai_extracted",
      latencyMs: Date.now() - startedAt,
    },
  };
}
