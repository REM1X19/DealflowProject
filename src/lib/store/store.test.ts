import { describe, expect, it, vi } from "vitest";
import {
  MemoryStore,
  PostgresStore,
  buildPoolConfig,
  clampPoolMax,
  getStoreType,
  type QueryablePool,
} from "./index";

describe("getStoreType", () => {
  it("returns memory when DATABASE_URL is unset or blank", () => {
    expect(getStoreType({})).toBe("memory");
    expect(getStoreType({ DATABASE_URL: "   " })).toBe("memory");
  });

  it("returns postgres when DATABASE_URL is provided", () => {
    expect(
      getStoreType({ DATABASE_URL: "postgres://user:pass@host:5432/db" })
    ).toBe("postgres");
  });
});

describe("MemoryStore", () => {
  it("seeds companies, needs, offers, deals, requests, and events from data/*.json", async () => {
    const store = new MemoryStore();
    expect(store.kind).toBe("memory");
    expect(await store.ping()).toBe(true);

    const companies = await store.listCompanies();
    expect(companies.length).toBeGreaterThanOrEqual(100);
    expect(companies.some((c) => c.id === "c001")).toBe(true);

    const needs = await store.listNeeds("c001");
    expect(needs.length).toBeGreaterThanOrEqual(1);

    const offers = await store.listOffers("c001");
    expect(offers.length).toBeGreaterThanOrEqual(1);

    const requests = await store.listConnectionRequests("c001");
    expect(requests.length).toBeGreaterThanOrEqual(1);

    const deals = await store.listDeals("c001");
    expect(deals.length).toBeGreaterThanOrEqual(1);

    const events = await store.listEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
  });

  it("supports creating and updating records without mutating fresh instances", async () => {
    const storeA = new MemoryStore();
    const storeB = new MemoryStore();

    await storeA.createCompany({
      id: "comp-test-1",
      name: "Test Co",
      industry: "Packaging",
      city: "Indore",
      state: "Madhya Pradesh",
      size: "small",
      roles: ["seller"],
      offers: [],
      needs: [],
      terms: {
        moq: 1000,
        budgetPerUnit: { min: 2.5, max: 3.5 },
        regionsServed: ["Madhya Pradesh"],
      },
      certifications: [{ name: "FSSAI", status: "self_reported" }],
      capacity: { monthlyCapacity: 10000, committed: 2000, spare: 8000, unit: "pouches" },
      trust: {
        registrationVerified: "self_reported",
        yearsActive: 3,
        profileCompleteness: 75,
        responseRate: 85,
        reviewScore: null,
      },
      contactEmail: "hello@testco.example",
      description: "Test supplier",
      createdAt: "2026-01-20T00:00:00.000Z",
      updatedAt: "2026-01-20T00:00:00.000Z",
    });

    expect(await storeA.getCompanyById("comp-test-1")).not.toBeNull();
    expect(await storeB.getCompanyById("comp-test-1")).toBeNull();

    const deal = await storeA.createDeal({
      id: "deal-test-1",
      title: "Test Deal",
      buyerCompanyId: "c001",
      supplierCompanyIds: ["comp-test-1"],
      stage: "requested",
      isRescued: false,
      createdAt: "2026-01-20T00:00:00.000Z",
      updatedAt: "2026-01-20T00:00:00.000Z",
    });
    expect(deal.stage).toBe("requested");

    const updatedDeal = await storeA.updateDealStage(
      "deal-test-1",
      "in_discussion",
      "Samples requested"
    );
    expect(updatedDeal?.stage).toBe("in_discussion");
    expect(updatedDeal?.notes).toBe("Samples requested");
  });
});

describe("PostgresStore pool configuration & adapter", () => {
  it("clamps pool max between 1 and 5 with default 3", () => {
    expect(clampPoolMax(undefined)).toBe(3);
    expect(clampPoolMax("0")).toBe(1);
    expect(clampPoolMax("-2")).toBe(1);
    expect(clampPoolMax("4")).toBe(4);
    expect(clampPoolMax("20")).toBe(5);
  });

  it("configures pooled connection strings and optional SSL", () => {
    const cfg = buildPoolConfig(
      "postgres://user:pass@pooler.example:6543/app?sslmode=require",
      { PG_POOL_MAX: "5" }
    );
    expect(cfg.max).toBe(5);
    expect(cfg.ssl).toEqual({ rejectUnauthorized: false });
  });

  it("pings and queries via QueryablePool cleanly", async () => {
    const query = vi.fn().mockImplementation(async (sql: string) => {
      if (sql.includes("SELECT 1")) {
        return { rows: [{ "?column?": 1 }], rowCount: 1 };
      }
      if (sql.includes("COUNT(*)")) {
        return { rows: [{ count: "1" }], rowCount: 1 };
      }
      if (sql.includes("FROM df_companies")) {
        return {
          rows: [{ data: { id: "comp-1", name: "Demo Postgres Co" } }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const mockPool: QueryablePool = { query };
    const pgStore = new PostgresStore("postgres://localhost:5432/test", mockPool);

    expect(pgStore.kind).toBe("postgres");
    expect(await pgStore.ping()).toBe(true);
    const companies = await pgStore.listCompanies();
    expect(companies).toHaveLength(1);
    expect(companies[0]?.name).toBe("Demo Postgres Co");
  });
});
