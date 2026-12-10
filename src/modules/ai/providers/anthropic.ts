import {
  fetchWithTimeoutAndRetry,
  type LLMGenerateRequest,
  type LLMGenerateResponse,
  type LLMProvider,
} from "./base";

/**
 * Server-side Anthropic Claude LLM Adapter.
 * Uses ANTHROPIC_API_KEY strictly on the server (never exposed to browser).
 */
export class AnthropicLLMProvider implements LLMProvider {
  readonly name = "anthropic" as const;
  readonly defaultModel: string;

  constructor(model?: string) {
    this.defaultModel =
      model || process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest";
  }

  isAvailable(): boolean {
    const key = process.env.ANTHROPIC_API_KEY;
    return Boolean(key && key.trim().length > 10 && !key.includes("your-"));
  }

  async generate(request: LLMGenerateRequest): Promise<LLMGenerateResponse> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is not configured.");
    }

    const startedAt = Date.now();
    const systemMessage = request.messages.find((m) => m.role === "system")?.content;
    const messages = request.messages
      .filter((m) => m.role !== "system")
      .map((m) => {
        if (!m.attachments || m.attachments.length === 0) {
          return {
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
          };
        }

        const blocks: Array<Record<string, unknown>> = [];
        for (const attachment of m.attachments) {
          if (attachment.mimeType === "application/pdf") {
            blocks.push({
              type: "document",
              source: {
                type: "base64",
                media_type: "application/pdf",
                data: attachment.base64Data,
              },
            });
          } else {
            blocks.push({
              type: "image",
              source: {
                type: "base64",
                media_type: attachment.mimeType,
                data: attachment.base64Data,
              },
            });
          }
        }
        blocks.push({ type: "text", text: m.content });

        return {
          role: m.role === "assistant" ? "assistant" : "user",
          content: blocks,
        };
      });

    const res = await fetchWithTimeoutAndRetry(
      "https://api.anthropic.com/v1/messages",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: this.defaultModel,
          max_tokens: request.maxTokens ?? 1024,
          temperature: request.temperature ?? 0.2,
          ...(systemMessage ? { system: systemMessage } : {}),
          messages,
        }),
      },
      { timeoutMs: request.timeoutMs }
    );

    if (!res.ok) {
      throw new Error(`Anthropic provider returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };

    const text =
      data.content
        ?.filter((c) => c.type === "text")
        .map((c) => c.text ?? "")
        .join("")
        .trim() ?? "";

    if (!text) {
      throw new Error("Anthropic provider returned an empty response.");
    }

    return {
      text,
      provider: this.name,
      model: this.defaultModel,
      inputTokens: data.usage?.input_tokens ?? 0,
      outputTokens: data.usage?.output_tokens ?? 0,
      latencyMs: Date.now() - startedAt,
    };
  }
}
