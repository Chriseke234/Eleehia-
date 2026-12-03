import { describe, expect, it } from "vitest";
import { runEleehiaAI } from "@/modules/ai/engine";

describe("Eleehia AI v2 — Researched Medical Knowledge Base", () => {
  it("retrieves Malaria & Typhoid (Widal) guidance with WHO/NCDC citations", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "I have fever and chills — should I do a Malaria RDT or a Widal test for typhoid?",
      },
    });

    expect(res.redFlagDetected).toBe(false);
    expect(res.knowledgeTopicsMatched.some((t) => t.includes("Malaria"))).toBe(true);
    expect(res.knowledgeTopicsMatched.some((t) => t.includes("Typhoid"))).toBe(true);
    expect(res.evidenceSources.some((s) => s.includes("WHO"))).toBe(true);
  });

  it("escalates Sickle Cell emergency symptoms immediately", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "My brother has sickle cell and high fever with chest pain.",
      },
    });

    expect(res.redFlagDetected).toBe(true);
    expect(res.urgencyLevel).toBe("urgent_care_escalation");
    expect(res.evidenceSources.some((s) => s.includes("Sickle Cell"))).toBe(true);
  });

  it("highlights medication safety notes for Lisinopril & NSAIDs in pregnancy", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "companion",
        message: "Is it safe to take Lisinopril and Ibuprofen while pregnant?",
      },
    });

    expect(
      res.keyFindings.some((f) => f.label.includes("ACE Inhibitors") && f.explanation.includes("pregnancy"))
    ).toBe(true);
    expect(
      res.keyFindings.some((f) => f.label.includes("NSAIDs"))
    ).toBe(true);
  });

  it("parses expanded multi-organ lab markers (Hb, Creatinine, eGFR, ALT, TSH, SpO2)", async () => {
    const res = await runEleehiaAI({
      actorUserId: "test-user",
      request: {
        mode: "document_reader",
        message:
          "Haemoglobin: 10.2 g/dL, Creatinine: 1.6 mg/dL, eGFR: 52, ALT: 68 U/L, TSH: 6.4 mIU/L, SpO2: 97%",
      },
    });

    expect(res.keyFindings.some((f) => f.label.includes("Haemoglobin"))).toBe(true);
    expect(res.keyFindings.some((f) => f.label.includes("Creatinine"))).toBe(true);
    expect(res.keyFindings.some((f) => f.label.includes("eGFR"))).toBe(true);
    expect(res.keyFindings.some((f) => f.label.includes("ALT"))).toBe(true);
    expect(res.keyFindings.some((f) => f.label.includes("TSH"))).toBe(true);
    expect(res.keyFindings.some((f) => f.label.includes("Oxygen Saturation"))).toBe(true);
  });
});
