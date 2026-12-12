import type { z } from "zod";
import { extractJsonFromText, type LLMProvider } from "./types";

export interface OpenAIOptions {
  apiKey: string;
  model?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export class OpenAILLMProvider implements LLMProvider {
  public readonly name = "openai" as const;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: OpenAIOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? "gpt-4o-mini";
    this.fetchFn = options.fetchFn ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 8000;
  }

  async generateText(prompt: string): Promise<string> {
    const res = await this.fetchFn("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";

    if (!text) {
      throw new Error("OpenAI API returned an empty response");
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
