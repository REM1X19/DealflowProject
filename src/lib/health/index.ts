import { getActiveLLMProviderName, type LLMProviderName } from "@/lib/llm";
import { getStore, type Store, type StoreKind } from "@/lib/store";
import pkg from "../../../package.json";

export interface HealthReport {
  status: "ok" | "degraded";
  version: string;
  store: StoreKind;
  llmProvider: LLMProviderName;
  timestamp: string;
}

export async function getHealthReport(
  store: Store = getStore(),
  env: Record<string, string | undefined> = process.env
): Promise<HealthReport> {
  const storeOk = await store.ping();
  return {
    status: storeOk ? "ok" : "degraded",
    version: pkg.version,
    store: store.kind,
    llmProvider: getActiveLLMProviderName(env),
    timestamp: new Date().toISOString(),
  };
}
