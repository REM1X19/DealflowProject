import type { z } from "zod";
import { extractJsonFromText, type LLMProvider } from "./types";

export interface GeminiOptions {
  apiKey: string;
  model?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export class GeminiLLMProvider implements LLMProvider {
  public readonly name = "gemini" as const;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: GeminiOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? "gemini-2.0-flash";
    this.fetchFn = options.fetchFn ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 8000;
  }

  async generateText(prompt: string): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const res = await this.fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(`Gemini API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";

    if (!text) {
      throw new Error("Gemini API returned an empty response");
    }
    return text;
  }

  async extract<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
    const jsonPrompt = `${prompt}\n\nReturn ONLY valid JSON matching the requested fields. Do not include markdown fences or commentary.`;
    const raw = await this.generateText(jsonPrompt);
    const parsed = extractJsonFromText(raw);
    return schema.parse(parsed);
  }
}
