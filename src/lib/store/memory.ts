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
import type { SeedDataset, Store } from "./types";

export class MemoryStore implements Store {
  public readonly kind = "memory" as const;

  private companies: Company[];
  private needs: CompanyNeed[];
  private offers: CompanyOffer[];
  private connectionRequests: ConnectionRequest[];
  private deals: Deal[];
  private events: PlatformEvent[];

  constructor(seed?: SeedDataset) {
    const data = seed ? structuredClone(seed) : loadSeedDataset();
    this.companies = data.companies;
    this.needs = data.needs;
    this.offers = data.offers;
    this.connectionRequests = data.connectionRequests;
    this.deals = data.deals;
    this.events = data.events;
  }

  async ping(): Promise<boolean> {
    return true;
  }

  async listCompanies(): Promise<Company[]> {
    return structuredClone(this.companies);
  }

  async getCompanyById(id: string): Promise<Company | null> {
    const found = this.companies.find((c) => c.id === id);
    return found ? structuredClone(found) : null;
  }

  async createCompany(company: Company): Promise<Company> {
    const copy = structuredClone(company);
    this.companies.push(copy);
    return structuredClone(copy);
  }

  async updateCompany(id: string, patch: Partial<Company>): Promise<Company | null> {
    const index = this.companies.findIndex((c) => c.id === id);
    if (index === -1) return null;
    const existing = this.companies[index];
    if (!existing) return null;
    const updated: Company = {
      ...existing,
      ...structuredClone(patch),
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    this.companies[index] = updated;
    return structuredClone(updated);
  }

  async listNeeds(companyId?: string): Promise<CompanyNeed[]> {
    const items = companyId
      ? this.needs.filter((n) => n.companyId === companyId)
      : this.needs;
    return structuredClone(items);
  }

  async getNeedById(id: string): Promise<CompanyNeed | null> {
    const found = this.needs.find((n) => n.id === id);
    return found ? structuredClone(found) : null;
  }

  async createNeed(need: CompanyNeed): Promise<CompanyNeed> {
    const copy = structuredClone(need);
    this.needs.push(copy);
    const parent = this.companies.find((c) => c.id === copy.companyId);
    if (parent && !parent.needs.some((n) => n.id === copy.id)) {
      parent.needs.push(structuredClone(copy));
    }
    return structuredClone(copy);
  }

  async updateNeed(
    id: string,
    patch: Partial<CompanyNeed>
  ): Promise<CompanyNeed | null> {
    const index = this.needs.findIndex((n) => n.id === id);
    if (index === -1) return null;
    const existing = this.needs[index];
    if (!existing) return null;
    const updated: CompanyNeed = {
      ...existing,
      ...structuredClone(patch),
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    this.needs[index] = updated;
    return structuredClone(updated);
  }

  async listOffers(companyId?: string): Promise<CompanyOffer[]> {
    const items = companyId
      ? this.offers.filter((o) => o.companyId === companyId)
      : this.offers;
    return structuredClone(items);
  }

  async getOfferById(id: string): Promise<CompanyOffer | null> {
    const found = this.offers.find((o) => o.id === id);
    return found ? structuredClone(found) : null;
  }

  async createOffer(offer: CompanyOffer): Promise<CompanyOffer> {
    const copy = structuredClone(offer);
    this.offers.push(copy);
    const parent = this.companies.find((c) => c.id === copy.companyId);
    if (parent && !parent.offers.some((o) => o.id === copy.id)) {
      parent.offers.push(structuredClone(copy));
    }
    return structuredClone(copy);
  }

  async updateOffer(
    id: string,
    patch: Partial<CompanyOffer>
  ): Promise<CompanyOffer | null> {
    const index = this.offers.findIndex((o) => o.id === id);
    if (index === -1) return null;
    const existing = this.offers[index];
    if (!existing) return null;
    const updated: CompanyOffer = {
      ...existing,
      ...structuredClone(patch),
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    this.offers[index] = updated;
    return structuredClone(updated);
  }

  async listConnectionRequests(companyId?: string): Promise<ConnectionRequest[]> {
    const items = companyId
      ? this.connectionRequests.filter(
          (r) => r.fromCompanyId === companyId || r.toCompanyId === companyId
        )
      : this.connectionRequests;
    return structuredClone(items).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  async getConnectionRequestById(id: string): Promise<ConnectionRequest | null> {
    const found = this.connectionRequests.find((r) => r.id === id);
    return found ? structuredClone(found) : null;
  }

  async createConnectionRequest(
    request: ConnectionRequest
  ): Promise<ConnectionRequest> {
    const copy = structuredClone(request);
    this.connectionRequests.push(copy);
    return structuredClone(copy);
  }

  async updateConnectionRequestStatus(
    id: string,
    status: ConnectionRequestStatus
  ): Promise<ConnectionRequest | null> {
    const index = this.connectionRequests.findIndex((r) => r.id === id);
    if (index === -1) return null;
    const existing = this.connectionRequests[index];
    if (!existing) return null;
    const updated: ConnectionRequest = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    this.connectionRequests[index] = updated;
    return structuredClone(updated);
  }

  async listDeals(companyId?: string): Promise<Deal[]> {
    const items = companyId
      ? this.deals.filter(
          (d) =>
            d.buyerCompanyId === companyId ||
            d.supplierCompanyIds.includes(companyId) ||
            d.logisticsCompanyId === companyId
        )
      : this.deals;
    return structuredClone(items).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  async getDealById(id: string): Promise<Deal | null> {
    const found = this.deals.find((d) => d.id === id);
    return found ? structuredClone(found) : null;
  }

  async createDeal(deal: Deal): Promise<Deal> {
    const copy = structuredClone(deal);
    this.deals.push(copy);
    return structuredClone(copy);
  }

  async updateDealStage(
    id: string,
    stage: DealStage,
    notes?: string
  ): Promise<Deal | null> {
    const index = this.deals.findIndex((d) => d.id === id);
    if (index === -1) return null;
    const existing = this.deals[index];
    if (!existing) return null;
    const updated: Deal = {
      ...existing,
      stage,
      notes: notes !== undefined ? notes : existing.notes,
      updatedAt: new Date().toISOString(),
    };
    this.deals[index] = updated;
    return structuredClone(updated);
  }

  async listEvents(limit = 50): Promise<PlatformEvent[]> {
    return structuredClone(this.events)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async createEvent(event: PlatformEvent): Promise<PlatformEvent> {
    const copy = structuredClone(event);
    this.events.push(copy);
    return structuredClone(copy);
  }
}
