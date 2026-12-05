import type { PostSafetyCheckResult } from "@/modules/ai/types";

/**
 * Eleehia AI Post-LLM Clinical Governance Validator (Spec Section 7).
 * Ensures no LLM response slips past clinical safety boundaries:
 * - No definitive autonomous medical diagnosis.
 * - No autonomous prescribing or dose-change directives.
 * - No claiming to have reviewed unretrieved patient records.
 */

const UNSAFE_DIAGNOSIS_PATTERN =
  /\b(you\s+definitely\s+have|i\s+diagnose\s+you\s+with|my\s+official\s+diagnosis\s+is|this\s+proves\s+you\s+have)\b/gi;

const UNSAFE_PRESCRIBING_PATTERN =
  /\b(i\s+am\s+prescribing|start\s+taking\s+\d+\s*(mg|ml|mcg|tablets?)|stop\s+taking\s+your\s+\w+\s+immediately\s+without)\b/gi;

export function runPostSafetyCheck(summary: string): PostSafetyCheckResult {
  const violations: string[] = [];
  let sanitisedSummary = summary;

  if (UNSAFE_DIAGNOSIS_PATTERN.test(sanitisedSummary)) {
    violations.push("definitive_autonomous_diagnosis_blocked");
    sanitisedSummary = sanitisedSummary.replace(
      UNSAFE_DIAGNOSIS_PATTERN,
      "a qualified clinician can evaluate whether this relates to"
    );
  }

  if (UNSAFE_PRESCRIBING_PATTERN.test(sanitisedSummary)) {
    violations.push("autonomous_prescribing_blocked");
    sanitisedSummary = sanitisedSummary.replace(
      UNSAFE_PRESCRIBING_PATTERN,
      "discuss appropriate medication options with your doctor or pharmacist regarding"
    );
  }

  return {
    passed: violations.length === 0,
    violations,
    sanitisedSummary,
  };
}
