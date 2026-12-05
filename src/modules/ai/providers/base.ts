import type {
  LLMGenerateRequest,
  LLMGenerateResponse,
  LLMProvider,
  LLMProviderName,
} from "@/modules/ai/types";

export type { LLMProvider, LLMGenerateRequest, LLMGenerateResponse, LLMProviderName };

/**
 * Shared server-side HTTP helper with AbortController timeout and
 * exponential backoff retries for transient 429 / 5xx provider errors.
 */
export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  options?: { timeoutMs?: number; maxRetries?: number }
): Promise<Response> {
  const timeoutMs = options?.timeoutMs ?? Number(process.env.ELEEHIA_AI_TIMEOUT_MS || 15000);
  const maxRetries = options?.maxRetries ?? 1;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.ok) {
        return response;
      }

      // Retry only on rate-limit (429) or transient server errors (5xx)
      if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt)));
        continue;
      }

      return response;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt)));
        continue;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("LLM provider request failed after retries.");
}
