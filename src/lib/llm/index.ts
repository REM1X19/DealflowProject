import { AnthropicLLMProvider } from "./anthropic";
import { GeminiLLMProvider } from "./gemini";
import { NoneLLMProvider } from "./none";
import { OpenAILLMProvider } from "./openai";
import type { LLMProvider, LLMProviderName } from "./types";

export * from "./types";
export { AnthropicLLMProvider } from "./anthropic";
export { GeminiLLMProvider } from "./gemini";
export { NoneLLMProvider } from "./none";
export { OpenAILLMProvider } from "./openai";

export function resolveLLMProvider(
  env: Record<string, string | undefined> = process.env
): LLMProvider {
  const requested = (env.LLM_PROVIDER ?? "none").trim().toLowerCase();

  if (requested === "gemini") {
    const apiKey = env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      return new GeminiLLMProvider({
        apiKey,
        model: env.GEMINI_MODEL?.trim() || undefined,
      });
    }
    return new NoneLLMProvider();
  }

  if (requested === "anthropic") {
    const apiKey = env.ANTHROPIC_API_KEY?.trim();
    if (apiKey) {
      return new AnthropicLLMProvider({
        apiKey,
        model: env.ANTHROPIC_MODEL?.trim() || undefined,
      });
    }
    return new NoneLLMProvider();
  }

  if (requested === "openai") {
    const apiKey = env.OPENAI_API_KEY?.trim();
    if (apiKey) {
      return new OpenAILLMProvider({
        apiKey,
        model: env.OPENAI_MODEL?.trim() || undefined,
      });
    }
    return new NoneLLMProvider();
  }

  return new NoneLLMProvider();
}

export function getActiveLLMProviderName(
  env: Record<string, string | undefined> = process.env
): LLMProviderName {
  return resolveLLMProvider(env).name;
}
