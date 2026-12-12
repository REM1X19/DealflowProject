import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  AnthropicLLMProvider,
  GeminiLLMProvider,
  LLMUnavailableError,
  NoneLLMProvider,
  OpenAILLMProvider,
  extractJsonFromText,
  resolveLLMProvider,
} from "./index";

describe("resolveLLMProvider", () => {
  it("defaults to none when no env vars are set and never crashes", () => {
    const provider = resolveLLMProvider({});
    expect(provider.name).toBe("none");
  });

  it("falls back to none when provider is selected without an API key", () => {
    expect(resolveLLMProvider({ LLM_PROVIDER: "gemini" }).name).toBe("none");
    expect(resolveLLMProvider({ LLM_PROVIDER: "anthropic" }).name).toBe("none");
    expect(resolveLLMProvider({ LLM_PROVIDER: "openai" }).name).toBe("none");
  });

  it("selects matching provider when key is present", () => {
    expect(
      resolveLLMProvider({ LLM_PROVIDER: "gemini", GEMINI_API_KEY: "test-key" })
        .name
    ).toBe("gemini");
    expect(
      resolveLLMProvider({
        LLM_PROVIDER: "anthropic",
        ANTHROPIC_API_KEY: "test-key",
      }).name
    ).toBe("anthropic");
    expect(
      resolveLLMProvider({ LLM_PROVIDER: "openai", OPENAI_API_KEY: "test-key" })
        .name
    ).toBe("openai");
  });
});

describe("NoneLLMProvider", () => {
  it("generates a deterministic fallback string without throwing", async () => {
    const provider = new NoneLLMProvider();
    const text = await provider.generateText("Draft an intro to Malwa FlexiPack");
    expect(text).toContain("Draft an intro");
  });

  it("uses schema defaults on extract or throws typed LLMUnavailableError", async () => {
    const provider = new NoneLLMProvider();
    const withDefaults = z.object({
      product: z.string().default("unknown"),
    });
    expect(await provider.extract("test", withDefaults)).toEqual({
      product: "unknown",
    });

    const strictSchema = z.object({ product: z.string() });
    await expect(provider.extract("test", strictSchema)).rejects.toThrow(
      LLMUnavailableError
    );
  });
});

describe("extractJsonFromText", () => {
  it("parses raw and fenced JSON cleanly", () => {
    expect(extractJsonFromText('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    expect(extractJsonFromText('Here is the result: {"ok": true}')).toEqual({
      ok: true,
    });
  });
});

describe("Provider adapters with mocked fetch", () => {
  const schema = z.object({ product: z.string(), qty: z.number() });

  it("GeminiLLMProvider extracts structured output", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: '```json\n{"product":"pouches","qty":20000}\n```' }],
              },
            },
          ],
        }),
        { status: 200 }
      )
    );

    const provider = new GeminiLLMProvider({ apiKey: "k", fetchFn });
    const result = await provider.extract("Need 20k pouches", schema);
    expect(result).toEqual({ product: "pouches", qty: 20000 });
  });

  it("AnthropicLLMProvider extracts structured output", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [{ type: "text", text: '{"product":"pouches","qty":20000}' }],
        }),
        { status: 200 }
      )
    );

    const provider = new AnthropicLLMProvider({ apiKey: "k", fetchFn });
    const result = await provider.extract("Need 20k pouches", schema);
    expect(result).toEqual({ product: "pouches", qty: 20000 });
  });

  it("OpenAILLMProvider extracts structured output", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"product":"pouches","qty":20000}' } }],
        }),
        { status: 200 }
      )
    );

    const provider = new OpenAILLMProvider({ apiKey: "k", fetchFn });
    const result = await provider.extract("Need 20k pouches", schema);
    expect(result).toEqual({ product: "pouches", qty: 20000 });
  });
});
