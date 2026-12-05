import type { LLMProvider, LLMProviderName } from "./base";
import { GeminiLLMProvider } from "./gemini";
import { OpenAILLMProvider } from "./openai";
import { AnthropicLLMProvider } from "./anthropic";

/**
 * Provider-Independent LLM Registry.
 * Supports switching providers via env vars (`ELEEHIA_LLM_PROVIDER`)
 * and automatic ordered fallback (`ELEEHIA_LLM_FALLBACK_PROVIDERS`)
 * without changing any application or UI code.
 */
export function createProviderInstance(name: LLMProviderName): LLMProvider | null {
  switch (name) {
    case "gemini":
      return new GeminiLLMProvider();
    case "openai":
      return new OpenAILLMProvider();
    case "anthropic":
      return new AnthropicLLMProvider();
    default:
      return null;
  }
}

export function getConfiguredProviderChain(
  overridePrimary?: LLMProviderName
): LLMProvider[] {
  const primary =
    overridePrimary ||
    ((process.env.ELEEHIA_LLM_PROVIDER || "gemini").toLowerCase() as LLMProviderName);

  const fallbackEnv = (process.env.ELEEHIA_LLM_FALLBACK_PROVIDERS || "openai,anthropic")
    .split(",")
    .map((s) => s.trim().toLowerCase() as LLMProviderName)
    .filter(Boolean);

  const orderedNames = Array.from(new Set<LLMProviderName>([primary, ...fallbackEnv]));

  const providers: LLMProvider[] = [];
  for (const name of orderedNames) {
    const instance = createProviderInstance(name);
    if (instance && instance.isAvailable()) {
      providers.push(instance);
    }
  }
  return providers;
}

export function isAnyLLMProviderAvailable(): boolean {
  return getConfiguredProviderChain().length > 0;
}
