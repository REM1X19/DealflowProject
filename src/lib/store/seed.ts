import {
  CompanySchema,
  ConnectionRequestSchema,
  DealSchema,
  PlatformEventSchema,
  type Company,
  type CompanyNeed,
  type CompanyOffer,
  type ConnectionRequest,
  type Deal,
  type PlatformEvent,
} from "@/lib/domain";
import type { SeedDataset } from "./types";

import companiesJson from "../../../data/companies.json";
import connectionRequestsJson from "../../../data/connection_requests.json";
import dealsJson from "../../../data/deals.json";
import eventsJson from "../../../data/events.json";

export function loadSeedDataset(): SeedDataset {
  const companies = (companiesJson as unknown[]).map((c) =>
    CompanySchema.parse(c)
  ) as Company[];

  const needs: CompanyNeed[] = companies.flatMap((c) => c.needs);
  const offers: CompanyOffer[] = companies.flatMap((c) => c.offers);

  const connectionRequests = (connectionRequestsJson as unknown[]).map((r) =>
    ConnectionRequestSchema.parse(r)
  ) as ConnectionRequest[];

  const deals = (dealsJson as unknown[]).map((d) =>
    DealSchema.parse(d)
  ) as Deal[];

  const events = (eventsJson as unknown[]).map((e) =>
    PlatformEventSchema.parse(e)
  ) as PlatformEvent[];

  return {
    companies: structuredClone(companies),
    needs: structuredClone(needs),
    offers: structuredClone(offers),
    connectionRequests: structuredClone(connectionRequests),
    deals: structuredClone(deals),
    events: structuredClone(events),
  };
}
