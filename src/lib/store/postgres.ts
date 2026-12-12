import { Pool, type PoolConfig, type QueryResultRow } from "pg";
import type {
  Company,
  CompanyNeed,
  CompanyOffer,
  ConnectionRequest,
  ConnectionRequestStatus,
  Deal,
  DealStage,
  PlatformEvent,
} from "@/lib/domain";
import { loadSeedDataset } from "./seed";
import type { Store } from "./types";

export interface QueryablePool {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ): Promise<{ rows: T[]; rowCount: number | null }>;
}

export function clampPoolMax(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? "3", 10);
  if (!Number.isFinite(parsed)) return 3;
  return Math.min(5, Math.max(1, parsed));
}

export function buildPoolConfig(
  connectionString: string,
  env: Record<string, string | undefined> = process.env
): PoolConfig {
  const wantsSsl =
    env.DATABASE_SSL === "true" ||
    connectionString.includes("sslmode=require") ||
    connectionString.includes("sslmode=verify");

  return {
    connectionString,
    max: clampPoolMax(env.PG_POOL_MAX),
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000,
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
  };
}

export class PostgresStore implements Store {
  public readonly kind = "postgres" as const;
  private readonly pool: QueryablePool;
  private initPromise: Promise<void> | null = null;

  constructor(connectionString: string, customPool?: QueryablePool) {
    this.pool = customPool ?? new Pool(buildPoolConfig(connectionString));
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.initializeSchemaAndSeed().catch((err) => {
        this.initPromise = null;
        throw err;
      });
    }
    await this.initPromise;
  }

  private async initializeSchemaAndSeed(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS df_companies (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS df_needs (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS df_offers (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS df_connection_requests (
        id TEXT PRIMARY KEY,
        from_company_id TEXT NOT NULL,
        to_company_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS df_deals (
        id TEXT PRIMARY KEY,
        buyer_company_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS df_events (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const countRes = await this.pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM df_companies"
    );
    const existingCount = Number.parseInt(countRes.rows[0]?.count ?? "0", 10);
    if (existingCount > 0) return;

    const seed = loadSeedDataset();
    for (const c of seed.companies) {
      await this.pool.query(
        "INSERT INTO df_companies (id, data, created_at, updated_at) VALUES ($1, $2::jsonb, $3, $4) ON CONFLICT (id) DO NOTHING",
        [c.id, JSON.stringify(c), c.createdAt, c.updatedAt]
      );
    }
    for (const n of seed.needs) {
      await this.pool.query(
        "INSERT INTO df_needs (id, company_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5) ON CONFLICT (id) DO NOTHING",
        [n.id, n.companyId, JSON.stringify(n), n.createdAt, n.updatedAt]
      );
    }
    for (const o of seed.offers) {
      await this.pool.query(
        "INSERT INTO df_offers (id, company_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5) ON CONFLICT (id) DO NOTHING",
        [o.id, o.companyId, JSON.stringify(o), o.createdAt, o.updatedAt]
      );
    }
    for (const r of seed.connectionRequests) {
      await this.pool.query(
        "INSERT INTO df_connection_requests (id, from_company_id, to_company_id, data, created_at, updated_at) VALUES ($1, $2, $3, $4::jsonb, $5, $6) ON CONFLICT (id) DO NOTHING",
        [
          r.id,
          r.fromCompanyId,
          r.toCompanyId,
          JSON.stringify(r),
          r.createdAt,
          r.updatedAt,
        ]
      );
    }
    for (const d of seed.deals) {
      await this.pool.query(
        "INSERT INTO df_deals (id, buyer_company_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5) ON CONFLICT (id) DO NOTHING",
        [d.id, d.buyerCompanyId, JSON.stringify(d), d.createdAt, d.updatedAt]
      );
    }
    for (const e of seed.events) {
      await this.pool.query(
        "INSERT INTO df_events (id, company_id, data, created_at) VALUES ($1, $2, $3::jsonb, $4) ON CONFLICT (id) DO NOTHING",
        [e.id, e.companyId, JSON.stringify(e), e.createdAt]
      );
    }
  }

  async ping(): Promise<boolean> {
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  async listCompanies(): Promise<Company[]> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: Company }>(
      "SELECT data FROM df_companies ORDER BY created_at ASC"
    );
    return res.rows.map((r) => r.data);
  }

  async getCompanyById(id: string): Promise<Company | null> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: Company }>(
      "SELECT data FROM df_companies WHERE id = $1",
      [id]
    );
    return res.rows[0]?.data ?? null;
  }

  async createCompany(company: Company): Promise<Company> {
    await this.ensureInitialized();
    await this.pool.query(
      "INSERT INTO df_companies (id, data, created_at, updated_at) VALUES ($1, $2::jsonb, $3, $4)",
      [company.id, JSON.stringify(company), company.createdAt, company.updatedAt]
    );
    return company;
  }

  async updateCompany(id: string, patch: Partial<Company>): Promise<Company | null> {
    const existing = await this.getCompanyById(id);
    if (!existing) return null;
    const updated: Company = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    await this.pool.query(
      "UPDATE df_companies SET data = $2::jsonb, updated_at = $3 WHERE id = $1",
      [id, JSON.stringify(updated), updated.updatedAt]
    );
    return updated;
  }

  async listNeeds(companyId?: string): Promise<CompanyNeed[]> {
    await this.ensureInitialized();
    const res = companyId
      ? await this.pool.query<{ data: CompanyNeed }>(
          "SELECT data FROM df_needs WHERE company_id = $1 ORDER BY created_at ASC",
          [companyId]
        )
      : await this.pool.query<{ data: CompanyNeed }>(
          "SELECT data FROM df_needs ORDER BY created_at ASC"
        );
    return res.rows.map((r) => r.data);
  }

  async getNeedById(id: string): Promise<CompanyNeed | null> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: CompanyNeed }>(
      "SELECT data FROM df_needs WHERE id = $1",
      [id]
    );
    return res.rows[0]?.data ?? null;
  }

  async createNeed(need: CompanyNeed): Promise<CompanyNeed> {
    await this.ensureInitialized();
    await this.pool.query(
      "INSERT INTO df_needs (id, company_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5)",
      [need.id, need.companyId, JSON.stringify(need), need.createdAt, need.updatedAt]
    );
    return need;
  }

  async updateNeed(
    id: string,
    patch: Partial<CompanyNeed>
  ): Promise<CompanyNeed | null> {
    const existing = await this.getNeedById(id);
    if (!existing) return null;
    const updated: CompanyNeed = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    await this.pool.query(
      "UPDATE df_needs SET data = $2::jsonb, updated_at = $3 WHERE id = $1",
      [id, JSON.stringify(updated), updated.updatedAt]
    );
    return updated;
  }

  async listOffers(companyId?: string): Promise<CompanyOffer[]> {
    await this.ensureInitialized();
    const res = companyId
      ? await this.pool.query<{ data: CompanyOffer }>(
          "SELECT data FROM df_offers WHERE company_id = $1 ORDER BY created_at ASC",
          [companyId]
        )
      : await this.pool.query<{ data: CompanyOffer }>(
          "SELECT data FROM df_offers ORDER BY created_at ASC"
        );
    return res.rows.map((r) => r.data);
  }

  async getOfferById(id: string): Promise<CompanyOffer | null> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: CompanyOffer }>(
      "SELECT data FROM df_offers WHERE id = $1",
      [id]
    );
    return res.rows[0]?.data ?? null;
  }

  async createOffer(offer: CompanyOffer): Promise<CompanyOffer> {
    await this.ensureInitialized();
    await this.pool.query(
      "INSERT INTO df_offers (id, company_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5)",
      [
        offer.id,
        offer.companyId,
        JSON.stringify(offer),
        offer.createdAt,
        offer.updatedAt,
      ]
    );
    return offer;
  }

  async updateOffer(
    id: string,
    patch: Partial<CompanyOffer>
  ): Promise<CompanyOffer | null> {
    const existing = await this.getOfferById(id);
    if (!existing) return null;
    const updated: CompanyOffer = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    await this.pool.query(
      "UPDATE df_offers SET data = $2::jsonb, updated_at = $3 WHERE id = $1",
      [id, JSON.stringify(updated), updated.updatedAt]
    );
    return updated;
  }

  async listConnectionRequests(companyId?: string): Promise<ConnectionRequest[]> {
    await this.ensureInitialized();
    const res = companyId
      ? await this.pool.query<{ data: ConnectionRequest }>(
          "SELECT data FROM df_connection_requests WHERE from_company_id = $1 OR to_company_id = $1 ORDER BY created_at DESC",
          [companyId]
        )
      : await this.pool.query<{ data: ConnectionRequest }>(
          "SELECT data FROM df_connection_requests ORDER BY created_at DESC"
        );
    return res.rows.map((r) => r.data);
  }

  async getConnectionRequestById(id: string): Promise<ConnectionRequest | null> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: ConnectionRequest }>(
      "SELECT data FROM df_connection_requests WHERE id = $1",
      [id]
    );
    return res.rows[0]?.data ?? null;
  }

  async createConnectionRequest(
    request: ConnectionRequest
  ): Promise<ConnectionRequest> {
    await this.ensureInitialized();
    await this.pool.query(
      "INSERT INTO df_connection_requests (id, from_company_id, to_company_id, data, created_at, updated_at) VALUES ($1, $2, $3, $4::jsonb, $5, $6)",
      [
        request.id,
        request.fromCompanyId,
        request.toCompanyId,
        JSON.stringify(request),
        request.createdAt,
        request.updatedAt,
      ]
    );
    return request;
  }

  async updateConnectionRequestStatus(
    id: string,
    status: ConnectionRequestStatus
  ): Promise<ConnectionRequest | null> {
    const existing = await this.getConnectionRequestById(id);
    if (!existing) return null;
    const updated: ConnectionRequest = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    await this.pool.query(
      "UPDATE df_connection_requests SET data = $2::jsonb, updated_at = $3 WHERE id = $1",
      [id, JSON.stringify(updated), updated.updatedAt]
    );
    return updated;
  }

  async listDeals(companyId?: string): Promise<Deal[]> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: Deal }>(
      "SELECT data FROM df_deals ORDER BY updated_at DESC"
    );
    const deals = res.rows.map((r) => r.data);
    if (!companyId) return deals;
    return deals.filter(
      (d) =>
        d.buyerCompanyId === companyId ||
        d.supplierCompanyIds.includes(companyId) ||
        d.logisticsCompanyId === companyId
    );
  }

  async getDealById(id: string): Promise<Deal | null> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: Deal }>(
      "SELECT data FROM df_deals WHERE id = $1",
      [id]
    );
    return res.rows[0]?.data ?? null;
  }

  async createDeal(deal: Deal): Promise<Deal> {
    await this.ensureInitialized();
    await this.pool.query(
      "INSERT INTO df_deals (id, buyer_company_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5)",
      [
        deal.id,
        deal.buyerCompanyId,
        JSON.stringify(deal),
        deal.createdAt,
        deal.updatedAt,
      ]
    );
    return deal;
  }

  async updateDealStage(
    id: string,
    stage: DealStage,
    notes?: string
  ): Promise<Deal | null> {
    const existing = await this.getDealById(id);
    if (!existing) return null;
    const updated: Deal = {
      ...existing,
      stage,
      notes: notes !== undefined ? notes : existing.notes,
      updatedAt: new Date().toISOString(),
    };
    await this.pool.query(
      "UPDATE df_deals SET data = $2::jsonb, updated_at = $3 WHERE id = $1",
      [id, JSON.stringify(updated), updated.updatedAt]
    );
    return updated;
  }

  async listEvents(limit = 50): Promise<PlatformEvent[]> {
    await this.ensureInitialized();
    const res = await this.pool.query<{ data: PlatformEvent }>(
      "SELECT data FROM df_events ORDER BY created_at DESC LIMIT $1",
      [limit]
    );
    return res.rows.map((r) => r.data);
  }

  async createEvent(event: PlatformEvent): Promise<PlatformEvent> {
    await this.ensureInitialized();
    await this.pool.query(
      "INSERT INTO df_events (id, company_id, data, created_at) VALUES ($1, $2, $3::jsonb, $4)",
      [event.id, event.companyId, JSON.stringify(event), event.createdAt]
    );
    return event;
  }
}
