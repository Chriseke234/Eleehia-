import { describe, expect, it } from "vitest";
import {
  COOKIE_CONSENT_VERSION,
  createCookieConsent,
} from "@/lib/privacy/cookie-consent";
import { validateAndPrepareUploadFile } from "@/modules/health-records/document-upload";
import { orchestrateEleehiaAI } from "@/modules/ai/orchestrator";
import type { LLMGenerateRequest, LLMProvider } from "@/modules/ai/types";

describe("Cookie consent preferences", () => {
  it("always keeps necessary cookies enabled and records version and timestamp", () => {
    const consent = createCookieConsent({ preferences: true, analytics: false });
    expect(consent.necessary).toBe(true);
    expect(consent.preferences).toBe(true);
    expect(consent.analytics).toBe(false);
    expect(consent.version).toBe(COOKIE_CONSENT_VERSION);
    expect(Date.parse(consent.updatedAt)).not.toBeNaN();
  });
});

describe("Patient medical document upload validation & multimodal AI", () => {
  it("accepts a valid PNG image with matching magic bytes", async () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const file = new File([pngBytes], "lab-result-photo.png", {
      type: "image/png",
    });

    const prepared = await validateAndPrepareUploadFile(file);
    expect(prepared.ok).toBe(true);
    if (prepared.ok) {
      expect(prepared.payload.sanitizedFileName).toBe("lab-result-photo.png");
      expect(prepared.payload.mimeType).toBe("image/png");
      expect(prepared.payload.attachment.base64Data.length).toBeGreaterThan(0);
    }
  });

  it("rejects a spoofed file whose magic bytes do not match declared MIME type", async () => {
    const fakePdf = new File(
      [new TextEncoder().encode("<script>alert(1)</script>")],
      "malicious.pdf",
      { type: "application/pdf" }
    );

    const prepared = await validateAndPrepareUploadFile(fakePdf);
    expect(prepared.ok).toBe(false);
  });

  it("forwards attachments to the configured multimodal LLM provider and returns extracted findings", async () => {
    let capturedRequest: LLMGenerateRequest | null = null;

    const mockVisionProvider: LLMProvider = {
      name: "gemini",
      defaultModel: "gemini-2.5-flash",
      isAvailable: () => true,
      async generate(req: LLMGenerateRequest) {
        capturedRequest = req;
        return {
          provider: "gemini",
          model: "gemini-2.5-flash",
          inputTokens: 120,
          outputTokens: 90,
          latencyMs: 42,
          text: JSON.stringify({
            headline: "CBC Lab Report Summary",
            summary:
              "Your uploaded report shows haemoglobin at 11.2 g/dL, which is mildly below typical reference ranges and worth discussing with your doctor.",
            keyFindings: [
              {
                label: "Haemoglobin",
                value: "11.2 g/dL",
                status: "attention",
                explanation:
                  "Slightly low red blood cell oxygen-carrying protein; your doctor can advise on follow-up iron or nutrition checks.",
              },
            ],
            questionsForDoctor: [
              "Should I check my iron or ferritin levels?",
            ],
            nextSteps: [
              "Share this full lab report at your next clinic visit.",
            ],
          }),
        };
      },
    };

    const result = await orchestrateEleehiaAI({
      request: {
        mode: "document_reader",
        message: "Please explain this uploaded lab result image.",
        includeMyRecords: false,
      },
      actorUserId: null,
      attachments: [
        {
          fileName: "cbc-report.png",
          mimeType: "image/png",
          base64Data: "iVBORw0KGgo=",
          sizeBytes: 1024,
        },
      ],
      providersOverride: [mockVisionProvider],
    });

    expect(capturedRequest).not.toBeNull();
    const userMsg = capturedRequest!.messages.find((m) => m.role === "user");
    expect(userMsg?.attachments).toHaveLength(1);
    expect(userMsg?.attachments?.[0]?.fileName).toBe("cbc-report.png");
    expect(result.headline).toBe("CBC Lab Report Summary");
    expect(result.keyFindings[0]?.label).toBe("Haemoglobin");
    expect(result.keyFindings[0]?.value).toBe("11.2 g/dL");
  });

  it("explains transparently when an attachment is uploaded without an external vision LLM", async () => {
    const result = await orchestrateEleehiaAI({
      request: {
        mode: "document_reader",
        message: "Please read this uploaded prescription photo.",
        includeMyRecords: false,
      },
      actorUserId: null,
      attachments: [
        {
          fileName: "prescription.jpg",
          mimeType: "image/jpeg",
          base64Data: "/9j/4AAQ",
          sizeBytes: 2048,
        },
      ],
      providersOverride: [],
      forceExistingEngine: true,
    });

    expect(result.headline).toContain("prescription.jpg");
    expect(result.summary).toContain("vision provider");
  });
});
