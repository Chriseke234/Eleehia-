import {
  fetchWithTimeoutAndRetry,
  type LLMGenerateRequest,
  type LLMGenerateResponse,
  type LLMProvider,
} from "./base";

/**
 * Server-side OpenAI (and OpenAI-compatible) LLM Adapter.
 * Uses OPENAI_API_KEY strictly on the server (never exposed to browser).
 */
export class OpenAILLMProvider implements LLMProvider {
  readonly name = "openai" as const;
  readonly defaultModel: string;
  private readonly baseUrl: string;

  constructor(model?: string) {
    this.defaultModel = model || process.env.OPENAI_MODEL || "gpt-4o-mini";
    this.baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
      /\/$/,
      ""
    );
  }

  isAvailable(): boolean {
    const key = process.env.OPENAI_API_KEY;
    return Boolean(key && key.trim().length > 10 && !key.includes("your-"));
  }

  async generate(request: LLMGenerateRequest): Promise<LLMGenerateResponse> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured.");
    }

    const startedAt = Date.now();
    const formattedMessages = request.messages.map((m) => {
      if (!m.attachments || m.attachments.length === 0) {
        return { role: m.role, content: m.content };
      }

      const contentParts: Array<Record<string, unknown>> = [
        { type: "text", text: m.content },
      ];

      for (const attachment of m.attachments) {
        if (attachment.mimeType.startsWith("image/")) {
          contentParts.push({
            type: "image_url",
            image_url: {
              url: `data:${attachment.mimeType};base64,${attachment.base64Data}`,
            },
          });
        } else if (attachment.mimeType === "application/pdf") {
          contentParts.push({
            type: "file",
            file: {
              filename: attachment.fileName,
              file_data: `data:application/pdf;base64,${attachment.base64Data}`,
            },
          });
        }
      }

      return { role: m.role, content: contentParts };
    });

    const res = await fetchWithTimeoutAndRetry(
      `${this.baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: this.defaultModel,
          messages: formattedMessages,
          temperature: request.temperature ?? 0.2,
          max_tokens: request.maxTokens ?? 1024,
          ...(request.jsonMode
            ? { response_format: { type: "json_object" } }
            : {}),
        }),
      },
      { timeoutMs: request.timeoutMs }
    );

    if (!res.ok) {
      throw new Error(`OpenAI provider returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) {
      throw new Error("OpenAI provider returned an empty response.");
    }

    return {
      text,
      provider: this.name,
      model: this.defaultModel,
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
      latencyMs: Date.now() - startedAt,
    };
  }
}
