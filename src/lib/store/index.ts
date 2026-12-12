import { MemoryStore } from "./memory";
import { PostgresStore } from "./postgres";
import type { Store, StoreKind } from "./types";

export * from "./types";
export { MemoryStore } from "./memory";
export {
  PostgresStore,
  buildPoolConfig,
  clampPoolMax,
  type QueryablePool,
} from "./postgres";
export { loadSeedDataset } from "./seed";

const globalForStore = globalThis as unknown as {
  __dealflowStore?: Store;
  __dealflowStoreKind?: StoreKind;
};

export function getStoreType(
  env: Record<string, string | undefined> = process.env
): StoreKind {
  return env.DATABASE_URL && env.DATABASE_URL.trim().length > 0
    ? "postgres"
    : "memory";
}

export function createStore(
  env: Record<string, string | undefined> = process.env
): Store {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (databaseUrl) {
    return new PostgresStore(databaseUrl);
  }
  return new MemoryStore();
}

export function getStore(): Store {
  const desiredKind = getStoreType();
  if (!globalForStore.__dealflowStore || globalForStore.__dealflowStoreKind !== desiredKind) {
    globalForStore.__dealflowStore = createStore();
    globalForStore.__dealflowStoreKind = desiredKind;
  }
  return globalForStore.__dealflowStore;
}
