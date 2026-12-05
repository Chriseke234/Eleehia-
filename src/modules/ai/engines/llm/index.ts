import type {
  LLMGenerateResponse,
  LLMProvider,
  ProvenanceContextItem,
} from "@/modules/ai/types";
import { getConfiguredProviderChain } from "@/modules/ai/providers/registry";
import { runPostSafetyCheck } from "@/modules/ai/safety/post-check";

/**
 * Engine B — Provider-Independent LLM Intelligence Engine.
 * Enhances Engine A's grounded clinical facts with natural-language
 * explanation, conversational nuance, and tailored doctor questions.
 * Never directly accesses the database or bypasses clinical safety rules.
 */

export interface LLMEnhancementOutput {
  headline?: string;
  summary: string;
  questionsForDoctor?: string[];
  nextSteps?: string[];
  providerResponse: LLMGenerateResponse;
  postSafetyViolations: string[];
}

const ELEEHIA_CLINICAL_SYSTEM_PROMPT = `You are Eleehia Health Guide, a calm, plain-English healthcare education assistant for patients in Nigeria and globally.

STRICT CLINICAL SAFETY RULES:
1. Never claim to be a licensed doctor.
2. Never issue a definitive diagnosis (use phrases like "possible factors a doctor may consider").
3. Never prescribe medication or tell a user to start/stop/change doses without a doctor or pharmacist.
4. Never fabricate laboratory reference ranges; rely only on the verified clinical facts provided in context.
5. Never claim to have reviewed medical records that were not explicitly provided in context.
6. Communicate uncertainty clearly and calmly.

Respond ONLY with valid JSON matching this exact shape:
{
  "headline": "Short clear headline",
  "summary": "2-4 sentences of warm, plain-English explanation",
  "questionsForDoctor": ["Up to 4 focused questions"],
  "nextSteps": ["Up to 3 safe, actionable next steps"]
}`;

export async function runLLMEnhancement(params: {
  sanitisedUserInput: string;
  mode: "companion" | "document_reader";
  groundedContext: ProvenanceContextItem[];
  providersOverride?: LLMProvider[];
}): Promise<LLMEnhancementOutput> {
  const providers = params.providersOverride ?? getConfiguredProviderChain();
  if (providers.length === 0) {
    throw new Error("No configured LLM providers available.");
  }

  const contextBlock =
    params.groundedContext.length > 0
      ? params.groundedContext
          .map(
            (item) =>
              `[${item.sourceType}] ${item.label}: ${item.content}${
                item.citation ? ` (Source: ${item.citation})` : ""
              }`
          )
          .join("\n")
      : "No pre-matched structured records provided.";

  const userPrompt = [
    `Mode: ${params.mode}`,
    `User input: ${params.sanitisedUserInput}`,
    "",
    "Verified Grounded Context from Eleehia Engine A:",
    contextBlock,
  ].join("\n");

  let lastError: unknown;

  for (const provider of providers) {
    try {
      const providerResponse = await provider.generate({
        messages: [
          { role: "system", content: ELEEHIA_CLINICAL_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        maxTokens: 700,
        jsonMode: true,
      });

      let parsed: {
        headline?: string;
        summary?: string;
        questionsForDoctor?: string[];
        nextSteps?: string[];
      } = {};

      try {
        parsed = JSON.parse(providerResponse.text) as typeof parsed;
      } catch {
        // If a provider returns plain text instead of JSON, wrap cleanly
        parsed = { summary: providerResponse.text };
      }

      const rawSummary = parsed.summary?.trim() || providerResponse.text.trim();
      const postSafety = runPostSafetyCheck(rawSummary);

      return {
        headline: parsed.headline?.trim(),
        summary: postSafety.sanitisedSummary,
        questionsForDoctor: Array.isArray(parsed.questionsForDoctor)
          ? parsed.questionsForDoctor.filter((q) => typeof q === "string").slice(0, 4)
          : undefined,
        nextSteps: Array.isArray(parsed.nextSteps)
          ? parsed.nextSteps.filter((s) => typeof s === "string").slice(0, 4)
          : undefined,
        providerResponse,
        postSafetyViolations: postSafety.violations,
      };
    } catch (error) {
      lastError = error;
      continue;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All configured LLM providers failed.");
}
