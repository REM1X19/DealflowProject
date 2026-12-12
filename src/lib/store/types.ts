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

export type StoreKind = "memory" | "postgres";

export interface SeedDataset {
  companies: Company[];
  needs: CompanyNeed[];
  offers: CompanyOffer[];
  connectionRequests: ConnectionRequest[];
  deals: Deal[];
  events: PlatformEvent[];
}

export interface Store {
  readonly kind: StoreKind;
  ping(): Promise<boolean>;

  // Companies
  listCompanies(): Promise<Company[]>;
  getCompanyById(id: string): Promise<Company | null>;
  createCompany(company: Company): Promise<Company>;
  updateCompany(id: string, patch: Partial<Company>): Promise<Company | null>;

  // Needs
  listNeeds(companyId?: string): Promise<CompanyNeed[]>;
  getNeedById(id: string): Promise<CompanyNeed | null>;
  createNeed(need: CompanyNeed): Promise<CompanyNeed>;
  updateNeed(id: string, patch: Partial<CompanyNeed>): Promise<CompanyNeed | null>;

  // Offers
  listOffers(companyId?: string): Promise<CompanyOffer[]>;
  getOfferById(id: string): Promise<CompanyOffer | null>;
  createOffer(offer: CompanyOffer): Promise<CompanyOffer>;
  updateOffer(id: string, patch: Partial<CompanyOffer>): Promise<CompanyOffer | null>;

  // Connection Requests
  listConnectionRequests(companyId?: string): Promise<ConnectionRequest[]>;
  getConnectionRequestById(id: string): Promise<ConnectionRequest | null>;
  createConnectionRequest(request: ConnectionRequest): Promise<ConnectionRequest>;
  updateConnectionRequestStatus(
    id: string,
    status: ConnectionRequestStatus
  ): Promise<ConnectionRequest | null>;

  // Deals
  listDeals(companyId?: string): Promise<Deal[]>;
  getDealById(id: string): Promise<Deal | null>;
  createDeal(deal: Deal): Promise<Deal>;
  updateDealStage(id: string, stage: DealStage, notes?: string): Promise<Deal | null>;

  // Events
  listEvents(limit?: number): Promise<PlatformEvent[]>;
  createEvent(event: PlatformEvent): Promise<PlatformEvent>;
}
