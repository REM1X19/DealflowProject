import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/store";
import { getHealthReport } from "./index";

describe("getHealthReport", () => {
  it("returns ok with memory store and none llm provider when no env vars are set", async () => {
    const store = new MemoryStore();
    const report = await getHealthReport(store, {});

    expect(report.status).toBe("ok");
    expect(report.store).toBe("memory");
    expect(report.llmProvider).toBe("none");
    expect(report.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(Date.parse(report.timestamp)).not.toBeNaN();
  });
});
