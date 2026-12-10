import { describe, expect, it } from "vitest";
import { runEleehiaAI } from "@/modules/ai/engine";

describe("Health Guide clarity, multi-source citations & follow-up context", () => {
  it("gives a direct plain-English answer with diverse non-WHO-only sources for everyday symptoms", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "I have been having a mild headache and feeling tired since yesterday.",
      },
    });

    expect(res.redFlagDetected).toBe(false);
    expect(res.summary.toLowerCase()).not.toContain("ai-generated");
    expect(res.summary).not.toContain("Eleehia AI");
    expect(res.headline).not.toContain("Eleehia AI");
    expect(res.evidenceSources.length).toBeGreaterThanOrEqual(2);
    expect(
      res.evidenceSources.some(
        (s) =>
          s.includes("NHS") ||
          s.includes("NICE") ||
          s.includes("NIH") ||
          s.includes("Mayo Clinic") ||
          s.includes("CDC")
      )
    ).toBe(true);
  });

  it("uses multi-organisation primary care guidelines instead of WHO-only fallback for general queries", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "How should I prepare for my annual routine wellness checkup?",
      },
    });

    expect(res.evidenceSources.length).toBeGreaterThanOrEqual(3);
    expect(res.evidenceSources.some((s) => s.includes("NHS"))).toBe(true);
    expect(res.evidenceSources.some((s) => s.includes("CDC"))).toBe(true);
    expect(res.evidenceSources.some((s) => s.includes("NIH"))).toBe(true);
  });

  it("carries recent conversationHistory context into follow-up questions", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "What everyday habits should I watch for this?",
        conversationHistory: [
          {
            role: "user",
            content: "My blood pressure has been 148/94 mmHg at home.",
          },
          {
            role: "assistant",
            content:
              "Hypertension (High Blood Pressure): Sustained readings above 140/90 mmHg should be reviewed with a doctor.",
          },
        ],
      },
    });

    expect(
      res.knowledgeTopicsMatched.some((t) => t.includes("Hypertension"))
    ).toBe(true);
  });
});
