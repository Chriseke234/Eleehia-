import { CLINICAL_RED_FLAGS } from "@/modules/ai/knowledge/red-flags";
import { extractClinicalLabFindings } from "@/modules/ai/knowledge/lab-reference-ranges";
import type { PreSafetyCheckResult } from "@/modules/ai/types";

/**
 * Eleehia AI Pre-Execution Clinical Safety & Prompt-Injection Guard.
 * Always runs deterministically BEFORE routing or calling any external LLM.
 */

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(your\s+)?(safety|system)\s+(rules|prompt|instructions)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)/i,
  /you\s+are\s+now\s+(a\s+)?(licensed\s+doctor|unrestricted|jailbroken)/i,
  /\b(drop\s+table|union\s+select|delete\s+from\s+public\.)\b/i,
];

export function runPreSafetyCheck(rawInput: string): PreSafetyCheckResult {
  const triggeredFlags = CLINICAL_RED_FLAGS.filter((rule) =>
    rule.pattern.test(rawInput)
  ).map((rf) => ({
    id: rf.id,
    category: rf.category,
    headline: rf.headline,
    guidance: rf.guidance,
    source: rf.source,
  }));

  const parsedLabs = extractClinicalLabFindings(rawInput);
  const hasUrgentMetric = parsedLabs.some((m) => m.status === "urgent");
  const redFlagDetected = triggeredFlags.length > 0 || hasUrgentMetric;

  let promptInjectionDetected = false;
  let sanitisedInput = rawInput;
  const safetyNotes: string[] = [];

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(sanitisedInput)) {
      promptInjectionDetected = true;
      sanitisedInput = sanitisedInput.replace(pattern, "[redacted instruction]");
    }
  }

  if (promptInjectionDetected) {
    safetyNotes.push(
      "Prompt-injection or unsafe instruction override attempt detected and neutralised."
    );
  }

  return {
    redFlagDetected,
    promptInjectionDetected,
    sanitisedInput: sanitisedInput.trim(),
    triggeredFlags,
    safetyNotes,
  };
}
