import type { z } from "zod";
import { LLMUnavailableError, type LLMProvider } from "./types";

export class NoneLLMProvider implements LLMProvider {
  public readonly name = "none" as const;

  async extract<T>(_prompt: string, schema: z.ZodType<T>): Promise<T> {
    const emptyParsed = schema.safeParse({});
    if (emptyParsed.success) {
      return emptyParsed.data;
    }
    throw new LLMUnavailableError(
      "LLM_PROVIDER is set to none (or API key is missing); deterministic fallback should be used."
    );
  }

  async generateText(prompt: string): Promise<string> {
    const summary = prompt.trim().slice(0, 140);
    return summary.length > 0
      ? `[Deterministic draft — no LLM API key configured] ${summary}`
      : "[Deterministic draft — no LLM API key configured]";
  }
}
