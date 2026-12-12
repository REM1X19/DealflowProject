import { z } from "zod";
import { CompanySchema } from "./schemas";
import type {
  BudgetRange,
  CertificationRecord,
  Company,
  CompanyNeed,
  CompanyOffer,
  CompanyRole,
  CompanySize,
  Period,
  RequirementType,
} from "./types";

export const SampleOfferInputSchema = z
  .object({
    title: z.string(),
    description: z.string(),
    min_order: z.string().optional(),
    price_inr_per_unit: z.tuple([z.number(), z.number()]).optional(),
    price_inr_per_vehicle_per_month: z.tuple([z.number(), z.number()]).optional(),
    regions_served: z.array(z.string()).optional(),
  })
  .passthrough();

export const SampleNeedInputSchema = z
  .object({
    title: z.string(),
    description: z.string(),
    quantity: z.string().optional(),
    budget_inr_per_unit: z.tuple([z.number(), z.number()]).optional(),
    budget_inr_per_month: z.tuple([z.number(), z.number()]).optional(),
    budget_inr: z.tuple([z.number(), z.number()]).optional(),
    required_certifications: z.array(z.string()).optional(),
    delivery_region: z.string().optional(),
  })
  .passthrough();

export const SampleCompanyInputSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    industry: z.string(),
    city: z.string(),
    state: z.string(),
    employees: z.number().optional(),
    years_active: z.number().optional(),
    certifications: z.array(z.string()).default([]),
    offers: z.array(SampleOfferInputSchema).default([]),
    needs: z.array(SampleNeedInputSchema).default([]),
  })
  .passthrough();

export type SampleCompanyInput = z.infer<typeof SampleCompanyInputSchema>;

export function deriveCompanySize(employees?: number | null): CompanySize {
  if (employees == null) return "small";
  if (employees <= 10) return "micro";
  if (employees <= 50) return "small";
  if (employees <= 250) return "medium";
  return "large";
}

export function parseQuantityAndUnit(text: string | undefined): {
  quantity: number | null;
  unit: string;
  period: Period;
} {
  if (!text) return { quantity: null, unit: "units", period: "month" };
  const lower = text.toLowerCase();

  let period: Period = "month";
  if (lower.includes("per quarter") || lower.includes("quarter")) period = "quarter";
  else if (lower.includes("per year") || lower.includes("annual")) period = "year";
  else if (lower.includes("one-time") || lower.includes("one time")) period = "one_time";

  const match = lower.match(/(\d+(?:[.,]\d+)?)\s*(k)?\s*(tonnes?|tons?|kg|units?|pouches?|pallets?|vehicles?)?/i);
  if (!match) return { quantity: null, unit: "units", period };

  let num = Number.parseFloat((match[1] ?? "0").replace(/,/g, ""));
  if (!Number.isFinite(num)) return { quantity: null, unit: "units", period };

  if (match[2]?.toLowerCase() === "k") {
    num *= 1000;
  }

  const rawUnit = (match[3] ?? "units").toLowerCase();
  if (rawUnit.startsWith("ton")) {
    return { quantity: Math.round(num * 1000), unit: "kg", period };
  }
  if (rawUnit.startsWith("kg")) {
    return { quantity: Math.round(num), unit: "kg", period };
  }
  if (rawUnit.startsWith("pouch")) {
    return { quantity: Math.round(num), unit: "pouches", period };
  }
  if (rawUnit.startsWith("pallet")) {
    return { quantity: Math.round(num), unit: "pallets", period };
  }
  return { quantity: Math.round(num), unit: "units", period };
}

export function inferCategory(title: string, description: string, industry: string): string {
  const combined = `${title} ${description} ${industry}`.toLowerCase();
  if (combined.includes("pouch") || combined.includes("laminate") || combined.includes("sachet")) {
    return "Flexible Packaging";
  }
  if (combined.includes("bopp") || combined.includes("pet film") || combined.includes("films")) {
    return "Raw Materials & Films";
  }
  if (combined.includes("contract manufactur") || combined.includes("namkeen")) {
    return "Contract Manufacturing";
  }
  if (combined.includes("freight") || combined.includes("logistics") || combined.includes("truckload")) {
    return "Logistics & Freight";
  }
  if (combined.includes("distribut")) {
    return "FMCG Distribution";
  }
  if (combined.includes("software") || combined.includes("tracking") || combined.includes("saas")) {
    return "Supply Chain Software";
  }
  if (combined.includes("solar")) {
    return "Industrial Energy";
  }
  if (combined.includes("snack") || combined.includes("food")) {
    return "Food & Snacks";
  }
  return industry;
}

export function inferRequirementType(title: string, description: string): RequirementType {
  const combined = `${title} ${description}`.toLowerCase();
  if (combined.includes("contract manufactur")) return "contract_manufacturing";
  if (combined.includes("distribut")) return "distributor";
  if (combined.includes("freight") || combined.includes("logistics")) return "logistics";
  if (combined.includes("reseller") || combined.includes("partner") || combined.includes("co-brand")) {
    return "collaborator";
  }
  return "supplier";
}

function slugEmail(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
  return `contact@${slug || "company"}.example`;
}

function extractSampleOfferBudget(
  offer: z.infer<typeof SampleOfferInputSchema>
): BudgetRange | null {
  if (offer.price_inr_per_unit) {
    return {
      min: offer.price_inr_per_unit[0],
      max: offer.price_inr_per_unit[1],
      unit: "INR/unit",
      rawField: "price_inr_per_unit",
    };
  }
  if (offer.price_inr_per_vehicle_per_month) {
    return {
      min: offer.price_inr_per_vehicle_per_month[0],
      max: offer.price_inr_per_vehicle_per_month[1],
      unit: "INR/vehicle/month",
      rawField: "price_inr_per_vehicle_per_month",
    };
  }
  return null;
}

function extractSampleNeedBudget(
  need: z.infer<typeof SampleNeedInputSchema>
): BudgetRange | null {
  if (need.budget_inr_per_unit) {
    return {
      min: need.budget_inr_per_unit[0],
      max: need.budget_inr_per_unit[1],
      unit: "INR/unit",
      rawField: "budget_inr_per_unit",
    };
  }
  if (need.budget_inr_per_month) {
    return {
      min: need.budget_inr_per_month[0],
      max: need.budget_inr_per_month[1],
      unit: "INR/month",
      rawField: "budget_inr_per_month",
    };
  }
  if (need.budget_inr) {
    return {
      min: need.budget_inr[0],
      max: need.budget_inr[1],
      unit: "INR",
      rawField: "budget_inr",
    };
  }
  return null;
}

const SAMPLE_CAPACITY_OVERRIDES: Record<
  string,
  {
    monthlyCapacity: number;
    committed: number;
    spare: number;
    unit: string;
    heroTag?: string;
  }
> = {
  c001: {
    monthlyCapacity: 14000,
    committed: 6000,
    spare: 8000,
    unit: "kg",
    heroTag: "sharma-foods",
  },
  c002: {
    monthlyCapacity: 22000,
    committed: 10000,
    spare: 12000,
    unit: "units",
    heroTag: "supplier-a",
  },
  c003: {
    monthlyCapacity: 80000,
    committed: 30000,
    spare: 50000,
    unit: "units",
  },
  c004: {
    monthlyCapacity: 30000,
    committed: 24000,
    spare: 6000,
    unit: "orders",
    heroTag: "contract-mfg-seeker",
  },
  c005: {
    monthlyCapacity: 50000,
    committed: 32000,
    spare: 18000,
    unit: "kg",
    heroTag: "logistics-partner-c",
  },
  c008: {
    monthlyCapacity: 400000,
    committed: 310000,
    spare: 90000,
    unit: "kg",
  },
};

export function mapSampleCompanyToDomain(
  raw: unknown,
  index: number
): Company {
  const sample = SampleCompanyInputSchema.parse(raw);
  const timestamp = `2026-01-${String(10 + index).padStart(2, "0")}T09:00:00.000Z`;
  const capOverride = SAMPLE_CAPACITY_OVERRIDES[sample.id];

  const certifications: CertificationRecord[] = sample.certifications.map(
    (name, idx) => ({
      name,
      status: idx === 0 && sample.years_active && sample.years_active >= 5
        ? "verified"
        : "self_reported",
      evidenceSource:
        idx === 0 && sample.years_active && sample.years_active >= 5
          ? `Simulated ${name} Registry Check`
          : undefined,
      expiresOn: name === "FSSAI" ? "2028-03-31" : undefined,
    })
  );

  const offers: CompanyOffer[] = sample.offers.map((offer, idx) => {
    const minOrderParsed = parseQuantityAndUnit(offer.min_order);
    const descQtyParsed = parseQuantityAndUnit(offer.description);
    const quantity =
      capOverride?.spare ??
      (descQtyParsed.quantity !== null ? descQtyParsed.quantity : null);
    const unit =
      capOverride?.unit ??
      (minOrderParsed.quantity !== null ? minOrderParsed.unit : descQtyParsed.unit);

    return {
      id: `${sample.id}-offer-${idx + 1}`,
      companyId: sample.id,
      title: offer.title,
      category: inferCategory(offer.title, offer.description, sample.industry),
      description: offer.description,
      quantity,
      unit,
      period: descQtyParsed.period,
      regions: offer.regions_served ?? [sample.state],
      requiredCertifications: sample.certifications,
      budget: extractSampleOfferBudget(offer),
      timeline: "14 days",
      verificationPolicy: sample.certifications.length > 0 ? "strict" : "standard",
      minOrderQty: minOrderParsed.quantity,
      rawSource: offer as Record<string, unknown>,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });

  const needs: CompanyNeed[] = sample.needs.map((need, idx) => {
    const qtyParsed = parseQuantityAndUnit(need.quantity);
    const unit =
      need.title.toLowerCase().includes("pouch") && qtyParsed.unit === "units"
        ? "pouches"
        : qtyParsed.unit;
    const reqCerts = need.required_certifications ?? [];

    return {
      id: `${sample.id}-need-${idx + 1}`,
      companyId: sample.id,
      title: need.title,
      category: inferCategory(need.title, need.description, sample.industry),
      description: need.description,
      quantity: qtyParsed.quantity,
      unit,
      period: qtyParsed.period,
      regions: need.delivery_region ? [need.delivery_region] : [sample.state],
      requiredCertifications: reqCerts,
      budget: extractSampleNeedBudget(need),
      timeline: "14 days",
      verificationPolicy: reqCerts.length > 0 ? "strict" : "standard",
      requirementType: inferRequirementType(need.title, need.description),
      rawText: need.description,
      rawSource: need as Record<string, unknown>,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });

  const rolesSet = new Set<CompanyRole>();
  if (offers.length > 0) rolesSet.add("seller");
  if (needs.length > 0) rolesSet.add("buyer");
  if (
    offers.some((o) =>
      ["Contract Manufacturing", "Logistics & Freight", "FMCG Distribution"].includes(
        o.category
      )
    ) ||
    needs.some((n) => n.requirementType === "collaborator")
  ) {
    rolesSet.add("collaborator");
  }
  if (rolesSet.size === 0) rolesSet.add("collaborator");

  const firstOfferMoq = offers[0]?.minOrderQty ?? null;
  const firstOfferBudget = offers[0]?.budget ?? null;
  const regionsServed = Array.from(
    new Set(offers.flatMap((o) => o.regions).concat([sample.state]))
  );

  const registrationVerified =
    (sample.years_active ?? 0) >= 8
      ? "verified"
      : (sample.years_active ?? 0) >= 3
      ? "self_reported"
      : "unavailable";

  const company: Company = {
    id: sample.id,
    name: sample.name,
    industry: sample.industry,
    city: sample.city,
    state: sample.state,
    employees: sample.employees ?? null,
    size: deriveCompanySize(sample.employees),
    roles: Array.from(rolesSet),
    offers,
    needs,
    terms: {
      moq: firstOfferMoq,
      budgetPerUnit: {
        min: firstOfferBudget?.min ?? null,
        max: firstOfferBudget?.max ?? null,
      },
      regionsServed,
    },
    certifications,
    capacity: {
      monthlyCapacity: capOverride?.monthlyCapacity ?? null,
      committed: capOverride?.committed ?? null,
      spare: capOverride?.spare ?? null,
      unit: capOverride?.unit,
    },
    trust: {
      registrationVerified,
      yearsActive: sample.years_active ?? null,
      profileCompleteness: offers.length > 0 && needs.length > 0 ? 90 : 75,
      responseRate: registrationVerified === "verified" ? 92 : 82,
      reviewScore: registrationVerified === "verified" ? 4.5 : null,
    },
    contactEmail: slugEmail(sample.name),
    description: offers[0]?.description ?? needs[0]?.description ?? sample.industry,
    heroTag: capOverride?.heroTag,
    rawSource: sample as Record<string, unknown>,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return CompanySchema.parse(company);
}
