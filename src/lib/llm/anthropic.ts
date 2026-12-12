import type { z } from "zod";
import { extractJsonFromText, type LLMProvider } from "./types";

export interface AnthropicOptions {
  apiKey: string;
  model?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

export class AnthropicLLMProvider implements LLMProvider {
  public readonly name = "anthropic" as const;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: AnthropicOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? "claude-3-5-haiku-latest";
    this.fetchFn = options.fetchFn ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 8000;
  }

  async generateText(prompt: string): Promise<string> {
    const res = await this.fetchFn("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!res.ok) {
      throw new Error(`Anthropic API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text =
      data.content
        ?.filter((c) => c.type === "text")
        .map((c) => c.text ?? "")
        .join("")
        .trim() ?? "";

    if (!text) {
      throw new Error("Anthropic API returned an empty response");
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
