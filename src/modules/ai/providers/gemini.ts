import {
  fetchWithTimeoutAndRetry,
  type LLMGenerateRequest,
  type LLMGenerateResponse,
  type LLMProvider,
} from "./base";

/**
 * Server-side Google Gemini LLM Adapter.
 * Uses GEMINI_API_KEY strictly on the server (never exposed to browser).
 */
export class GeminiLLMProvider implements LLMProvider {
  readonly name = "gemini" as const;
  readonly defaultModel: string;

  constructor(model?: string) {
    this.defaultModel = model || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  isAvailable(): boolean {
    const key = process.env.GEMINI_API_KEY;
    return Boolean(key && key.trim().length > 10 && !key.includes("your-"));
  }

  async generate(request: LLMGenerateRequest): Promise<LLMGenerateResponse> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }

    const startedAt = Date.now();
    const systemMessage = request.messages.find((m) => m.role === "system")?.content;
    const contents = request.messages
      .filter((m) => m.role !== "system")
      .map((m) => {
        const parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        > = [{ text: m.content }];

        if (m.attachments && m.attachments.length > 0) {
          for (const attachment of m.attachments) {
            parts.push({
              inlineData: {
                mimeType: attachment.mimeType,
                data: attachment.base64Data,
              },
            });
          }
        }

        return {
          role: m.role === "assistant" ? "model" : "user",
          parts,
        };
      });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.defaultModel
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetchWithTimeoutAndRetry(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(systemMessage
            ? { systemInstruction: { parts: [{ text: systemMessage }] } }
            : {}),
          contents,
          generationConfig: {
            temperature: request.temperature ?? 0.2,
            maxOutputTokens: request.maxTokens ?? 1024,
            ...(request.jsonMode
              ? { responseMimeType: "application/json" }
              : {}),
          },
        }),
      },
      { timeoutMs: request.timeoutMs }
    );

    if (!res.ok) {
      throw new Error(`Gemini provider returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
      };
    };

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";

    if (!text) {
      throw new Error("Gemini provider returned an empty response.");
    }

    return {
      text,
      provider: this.name,
      model: this.defaultModel,
      inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      latencyMs: Date.now() - startedAt,
    };
  }
}
