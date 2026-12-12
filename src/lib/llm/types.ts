import type { z } from "zod";

export type LLMProviderName = "gemini" | "anthropic" | "openai" | "none";

export interface LLMProvider {
  readonly name: LLMProviderName;
  extract<T>(prompt: string, schema: z.ZodType<T>): Promise<T>;
  generateText(prompt: string): Promise<string>;
}

export class LLMUnavailableError extends Error {
  constructor(message = "No LLM provider API key configured") {
    super(message);
    this.name = "LLMUnavailableError";
  }
}

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("LLM response did not contain valid JSON");
  }
}
