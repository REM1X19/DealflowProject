import fs from "node:fs";
import path from "node:path";
import {
  CompanySchema,
  mapSampleCompanyToDomain,
  SampleCompanyInputSchema,
  type CertificationRecord,
  type Company,
  type CompanyNeed,
  type CompanyOffer,
  type CompanyRole,
  type CompanySize,
  type VerificationStatus,
} from "../src/lib/domain";

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  const idx = Math.floor(rng() * items.length);
  return items[idx] ?? items[0]!;
}

function pickInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

const CITY_STATE_PAIRS = [
  { city: "Bhopal", state: "Madhya Pradesh" },
  { city: "Indore", state: "Madhya Pradesh" },
  { city: "Jabalpur", state: "Madhya Pradesh" },
  { city: "Gwalior", state: "Madhya Pradesh" },
  { city: "Ujjain", state: "Madhya Pradesh" },
  { city: "Pune", state: "Maharashtra" },
  { city: "Nagpur", state: "Maharashtra" },
  { city: "Nashik", state: "Maharashtra" },
  { city: "Ahmedabad", state: "Gujarat" },
  { city: "Vadodara", state: "Gujarat" },
  { city: "Surat", state: "Gujarat" },
  { city: "Jaipur", state: "Rajasthan" },
  { city: "Udaipur", state: "Rajasthan" },
  { city: "Hyderabad", state: "Telangana" },
  { city: "Bengaluru", state: "Karnataka" },
  { city: "Chennai", state: "Tamil Nadu" },
  { city: "Coimbatore", state: "Tamil Nadu" },
  { city: "Noida", state: "Uttar Pradesh" },
  { city: "Kanpur", state: "Uttar Pradesh" },
  { city: "Raipur", state: "Chhattisgarh" },
  { city: "Kolkata", state: "West Bengal" },
  { city: "Bhubaneswar", state: "Odisha" },
] as const;

const INDUSTRIES = [
  "Packaging",
  "Food Manufacturing",
  "Logistics",
  "Distribution",
  "Contract Manufacturing",
  "Raw Materials",
] as const;

const NAME_PREFIXES = [
  "Aarav",
  "Central",
  "Indus",
  "Kaveri",
  "Godavari",
  "Vindhyachal",
  "Narmada",
  "Aravalli",
  "Sahyadri",
  "Satpura",
  "Deccan",
  "Western",
  "Meridian",
  "Apex",
  "Pragati",
  "Navratna",
  "Surya",
  "Kalyani",
  "Swastik",
  "Triveni",
  "Bharati",
  "Shakti",
  "Kisan",
  "Zenith",
  "Vanguard",
  "Pioneer",
  "Ujjwal",
  "Mahakoshal",
  "Malwa",
  "Bundel",
] as const;

const NAME_MIDDLES = [
  "Flexi",
  "Agro",
  "Nutri",
  "Poly",
  "Freight",
  "Supply",
  "Craft",
  "Barriers",
  "Pack",
  "Grain",
  "Spice",
  "Transit",
  "Laminate",
  "Extrusion",
  "Shelf",
  "Route",
  "Film",
  "CoPack",
] as const;

const NAME_SUFFIXES = [
  "Industries",
  "Enterprises",
  "Pvt Ltd",
  "Solutions",
  "Works",
  "Logistics",
  "Converpack",
  "Distributors",
  "Polymers",
  "Manufacturing",
] as const;

const TRUST_STATUSES: readonly VerificationStatus[] = [
  "verified",
  "self_reported",
  "unavailable",
];

function buildHeroCompanies(): Company[] {
  const ts = "2026-01-15T10:00:00.000Z";

  const supplierB: Company = {
    id: "hero-supplier-b",
    name: "Bhopal Barrier Packs",
    industry: "Packaging",
    city: "Bhopal",
    state: "Madhya Pradesh",
    employees: 52,
    size: "medium",
    roles: ["seller", "buyer"],
    offers: [
      {
        id: "hero-supplier-b-offer-1",
        companyId: "hero-supplier-b",
        title: "Food-grade printed laminated pouches",
        category: "Flexible Packaging",
        description:
          "FSSAI-verified printed multi-layer pouches for snacks and dry foods across Madhya Pradesh.",
        quantity: 8000,
        unit: "pouches",
        period: "month",
        regions: ["Madhya Pradesh", "Chhattisgarh"],
        requiredCertifications: ["FSSAI", "ISO 9001"],
        budget: { min: 2.9, max: 3.8, unit: "INR/unit" },
        timeline: "10 days",
        verificationPolicy: "strict",
        minOrderQty: 2000,
      },
    ],
    needs: [
      {
        id: "hero-supplier-b-need-1",
        companyId: "hero-supplier-b",
        title: "Food-safe rotogravure inks and adhesives",
        category: "Raw Materials & Films",
        description: "Need solvent-free lamination adhesives, 1500 kg/month.",
        quantity: 1500,
        unit: "kg",
        period: "month",
        regions: ["Madhya Pradesh"],
        requiredCertifications: ["ISO 9001"],
        budget: { min: 180, max: 230, unit: "INR/kg" },
        timeline: "14 days",
        verificationPolicy: "standard",
        requirementType: "supplier",
      },
    ],
    terms: {
      moq: 2000,
      budgetPerUnit: { min: 2.9, max: 3.8 },
      regionsServed: ["Madhya Pradesh", "Chhattisgarh"],
    },
    certifications: [
      {
        name: "FSSAI",
        status: "verified",
        evidenceSource: "Simulated FSSAI Packaging Registry",
        expiresOn: "2028-06-30",
      },
      {
        name: "ISO 9001",
        status: "verified",
        evidenceSource: "Simulated ISO Registry",
        expiresOn: "2027-12-31",
      },
    ],
    capacity: {
      monthlyCapacity: 15000,
      committed: 7000,
      spare: 8000,
      unit: "pouches",
    },
    trust: {
      registrationVerified: "verified",
      yearsActive: 8,
      profileCompleteness: 94,
      responseRate: 95,
      reviewScore: 4.7,
    },
    contactEmail: "orders@bhopalbarrier.example",
    description:
      "Packaging Supplier B with 8,000/month spare capacity in Bhopal, FSSAI verified.",
    heroTag: "supplier-b",
    createdAt: ts,
    updatedAt: ts,
  };

  const noFssaiSupplier: Company = {
    id: "hero-no-fssai",
    name: "Betwa Print & Pack",
    industry: "Packaging",
    city: "Indore",
    state: "Madhya Pradesh",
    employees: 95,
    size: "medium",
    roles: ["seller"],
    offers: [
      {
        id: "hero-no-fssai-offer-1",
        companyId: "hero-no-fssai",
        title: "High-volume printed commercial pouches",
        category: "Flexible Packaging",
        description:
          "High-capacity printed pouches in Madhya Pradesh for hardware, retail, and general FMCG. No FSSAI food-contact certification.",
        quantity: 25000,
        unit: "pouches",
        period: "month",
        regions: ["Madhya Pradesh", "Gujarat"],
        requiredCertifications: ["ISO 9001"],
        budget: { min: 2.2, max: 3.2, unit: "INR/unit" },
        timeline: "7 days",
        verificationPolicy: "standard",
        minOrderQty: 5000,
      },
    ],
    needs: [],
    terms: {
      moq: 5000,
      budgetPerUnit: { min: 2.2, max: 3.2 },
      regionsServed: ["Madhya Pradesh", "Gujarat"],
    },
    certifications: [
      {
        name: "ISO 9001",
        status: "verified",
        evidenceSource: "Simulated ISO Registry",
      },
      {
        name: "FSSAI",
        status: "unavailable",
      },
    ],
    capacity: {
      monthlyCapacity: 35000,
      committed: 10000,
      spare: 25000,
      unit: "pouches",
    },
    trust: {
      registrationVerified: "verified",
      yearsActive: 11,
      profileCompleteness: 85,
      responseRate: 89,
      reviewScore: 4.2,
    },
    contactEmail: "sales@betwaprintpack.example",
    description:
      "25,000/month pouch capacity in MP without FSSAI evidence; must fail strict food-grade checks.",
    heroTag: "rejected-no-fssai",
    createdAt: ts,
    updatedAt: ts,
  };

  const nonMpSupplier: Company = {
    id: "hero-non-mp",
    name: "Konkan Food Pouches",
    industry: "Packaging",
    city: "Pune",
    state: "Maharashtra",
    employees: 140,
    size: "medium",
    roles: ["seller"],
    offers: [
      {
        id: "hero-non-mp-offer-1",
        companyId: "hero-non-mp",
        title: "Food-grade printed laminated pouches (West Coast)",
        category: "Flexible Packaging",
        description:
          "FSSAI-verified snack pouches distributed across Maharashtra, Goa, and Karnataka only.",
        quantity: 25000,
        unit: "pouches",
        period: "month",
        regions: ["Maharashtra", "Goa", "Karnataka"],
        requiredCertifications: ["FSSAI", "ISO 22000"],
        budget: { min: 2.6, max: 3.9, unit: "INR/unit" },
        timeline: "10 days",
        verificationPolicy: "strict",
        minOrderQty: 5000,
      },
    ],
    needs: [],
    terms: {
      moq: 5000,
      budgetPerUnit: { min: 2.6, max: 3.9 },
      regionsServed: ["Maharashtra", "Goa", "Karnataka"],
    },
    certifications: [
      {
        name: "FSSAI",
        status: "verified",
        evidenceSource: "Simulated FSSAI Registry",
        expiresOn: "2028-09-30",
      },
      {
        name: "ISO 22000",
        status: "verified",
        evidenceSource: "Simulated ISO Registry",
      },
    ],
    capacity: {
      monthlyCapacity: 40000,
      committed: 15000,
      spare: 25000,
      unit: "pouches",
    },
    trust: {
      registrationVerified: "verified",
      yearsActive: 13,
      profileCompleteness: 92,
      responseRate: 93,
      reviewScore: 4.6,
    },
    contactEmail: "desk@konkanpouches.example",
    description:
      "Compliant 25,000/month supplier that does not serve Madhya Pradesh.",
    heroTag: "rejected-non-mp",
    createdAt: ts,
    updatedAt: ts,
  };

  const backupSupplierD: Company = {
    id: "hero-backup-d",
    name: "Chambal Flexible Packaging",
    industry: "Packaging",
    city: "Gwalior",
    state: "Madhya Pradesh",
    employees: 48,
    size: "small",
    roles: ["seller", "collaborator"],
    offers: [
      {
        id: "hero-backup-d-offer-1",
        companyId: "hero-backup-d",
        title: "Food-grade printed pouches (Reserve Line)",
        category: "Flexible Packaging",
        description:
          "FSSAI-verified printed snack pouches in northern Madhya Pradesh, held with rapid reserve changeover capacity.",
        quantity: 9000,
        unit: "pouches",
        period: "month",
        regions: ["Madhya Pradesh", "Uttar Pradesh"],
        requiredCertifications: ["FSSAI"],
        budget: { min: 3.0, max: 3.9, unit: "INR/unit" },
        timeline: "7 days",
        verificationPolicy: "strict",
        minOrderQty: 2500,
      },
    ],
    needs: [],
    terms: {
      moq: 2500,
      budgetPerUnit: { min: 3.0, max: 3.9 },
      regionsServed: ["Madhya Pradesh", "Uttar Pradesh"],
    },
    certifications: [
      {
        name: "FSSAI",
        status: "verified",
        evidenceSource: "Simulated FSSAI Registry",
        expiresOn: "2028-04-30",
      },
    ],
    capacity: {
      monthlyCapacity: 15000,
      committed: 6000,
      spare: 9000,
      unit: "pouches",
    },
    trust: {
      registrationVerified: "verified",
      yearsActive: 7,
      profileCompleteness: 89,
      responseRate: 96,
      reviewScore: 4.5,
    },
    contactEmail: "reserve@chambalflex.example",
    description:
      "Backup Supplier D with 9,000/month FSSAI-verified capacity in MP, held in reserve for Adaptive Rescue.",
    heroTag: "backup-supplier-d",
    isReserveBackup: true,
    createdAt: ts,
    updatedAt: ts,
  };

  const twoSidedPartner: Company = {
    id: "hero-two-sided",
    name: "Avantika Snacks & Laminates",
    industry: "Packaging",
    city: "Dewas",
    state: "Madhya Pradesh",
    employees: 68,
    size: "medium",
    roles: ["buyer", "seller", "collaborator"],
    offers: [
      {
        id: "hero-two-sided-offer-1",
        companyId: "hero-two-sided",
        title: "Food-grade printed snack pouches",
        category: "Flexible Packaging",
        description:
          "FSSAI-certified printed pouches for namkeen and chips across Madhya Pradesh.",
        quantity: 10000,
        unit: "pouches",
        period: "month",
        regions: ["Madhya Pradesh", "Rajasthan"],
        requiredCertifications: ["FSSAI"],
        budget: { min: 3.0, max: 3.95, unit: "INR/unit" },
        timeline: "12 days",
        verificationPolicy: "strict",
        minOrderQty: 2000,
      },
    ],
    needs: [
      {
        id: "hero-two-sided-need-1",
        companyId: "hero-two-sided",
        title: "Contract manufacturing of namkeen and snacks",
        category: "Contract Manufacturing",
        description:
          "Seeking FSSAI-licensed snack frying & packing partner for 3,000 kg per month in MP.",
        quantity: 3000,
        unit: "kg",
        period: "month",
        regions: ["Madhya Pradesh"],
        requiredCertifications: ["FSSAI"],
        budget: { min: 32, max: 45, unit: "INR/kg" },
        timeline: "15 days",
        verificationPolicy: "strict",
        requirementType: "contract_manufacturing",
      },
    ],
    terms: {
      moq: 2000,
      budgetPerUnit: { min: 3.0, max: 3.95 },
      regionsServed: ["Madhya Pradesh", "Rajasthan"],
    },
    certifications: [
      {
        name: "FSSAI",
        status: "verified",
        evidenceSource: "Simulated FSSAI Registry",
        expiresOn: "2028-01-31",
      },
      {
        name: "ISO 9001",
        status: "self_reported",
      },
    ],
    capacity: {
      monthlyCapacity: 18000,
      committed: 8000,
      spare: 10000,
      unit: "pouches",
    },
    trust: {
      registrationVerified: "verified",
      yearsActive: 10,
      profileCompleteness: 95,
      responseRate: 93,
      reviewScore: 4.6,
    },
    contactEmail: "alliances@avantikalaminates.example",
    description:
      "Two-sided partner offering printed pouches in MP while needing snack contract manufacturing.",
    heroTag: "two-sided-match",
    createdAt: ts,
    updatedAt: ts,
  };

  const mpSingleMatchExtra: Company = {
    id: "hero-mp-satpura",
    name: "Satpura Pouch Converters",
    industry: "Packaging",
    city: "Rewa",
    state: "Madhya Pradesh",
    employees: 38,
    size: "small",
    roles: ["seller"],
    offers: [
      {
        id: "hero-mp-satpura-offer-1",
        companyId: "hero-mp-satpura",
        title: "Printed food-grade barrier pouches",
        category: "Flexible Packaging",
        description:
          "FSSAI-verified printed snack pouches with 10,500/month spare capacity across MP.",
        quantity: 10500,
        unit: "pouches",
        period: "month",
        regions: ["Madhya Pradesh", "Uttar Pradesh"],
        requiredCertifications: ["FSSAI"],
        budget: { min: 2.85, max: 3.9, unit: "INR/unit" },
        timeline: "14 days",
        verificationPolicy: "strict",
        minOrderQty: 3000,
      },
    ],
    needs: [],
    terms: {
      moq: 3000,
      budgetPerUnit: { min: 2.85, max: 3.9 },
      regionsServed: ["Madhya Pradesh", "Uttar Pradesh"],
    },
    certifications: [
      {
        name: "FSSAI",
        status: "verified",
        evidenceSource: "Simulated FSSAI Registry",
      },
    ],
    capacity: {
      monthlyCapacity: 18000,
      committed: 7500,
      spare: 10500,
      unit: "pouches",
    },
    trust: {
      registrationVerified: "self_reported",
      yearsActive: 6,
      profileCompleteness: 82,
      responseRate: 88,
      reviewScore: 4.3,
    },
    contactEmail: "quotes@satpurapouch.example",
    description: "Regional flexible pouch converter in eastern MP.",
    heroTag: "mp-compliant-mid",
    createdAt: ts,
    updatedAt: ts,
  };

  return [
    supplierB,
    noFssaiSupplier,
    nonMpSupplier,
    backupSupplierD,
    twoSidedPartner,
    mpSingleMatchExtra,
  ].map((c) => CompanySchema.parse(c));
}

function generateSyntheticCompany(
  index: number,
  rng: () => number,
  usedNames: Set<string>
): Company {
  const id = `syn-${String(index + 1).padStart(3, "0")}`;
  let name = "";
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `${pick(rng, NAME_PREFIXES)} ${pick(rng, NAME_MIDDLES)} ${pick(
      rng,
      NAME_SUFFIXES
    )}`;
    if (!usedNames.has(candidate)) {
      name = candidate;
      usedNames.add(candidate);
      break;
    }
  }
  if (!name) {
    name = `Central Trade Corp ${index + 1}`;
    usedNames.add(name);
  }

  const location = pick(rng, CITY_STATE_PAIRS);
  const industry = INDUSTRIES[index % INDUSTRIES.length]!;
  const employees = pickInt(rng, 8, 320);
  const size: CompanySize =
    employees <= 10
      ? "micro"
      : employees <= 50
      ? "small"
      : employees <= 250
      ? "medium"
      : "large";
  const yearsActive = pickInt(rng, 1, 24);
  const regStatus = pick(rng, TRUST_STATUSES);

  const isMp = location.state === "Madhya Pradesh";
  const servesMp = isMp ? true : rng() < 0.28;
  const extraState = pick(rng, CITY_STATE_PAIRS).state;
  const regionsServed = Array.from(
    new Set(
      [
        location.state,
        ...(servesMp ? ["Madhya Pradesh"] : []),
        ...(servesMp || extraState !== "Madhya Pradesh" ? [extraState] : []),
      ].slice(0, 3)
    )
  );
  const actuallyServesMp = regionsServed.includes("Madhya Pradesh");

  // Build industry-aligned offers & needs.
  // CRITICAL DEMO INVARIANT:
  // Any Packaging company serving MP with FSSAI must stay <= 11,000 spare pouches/mo
  // so that NO single compliant MP supplier can meet Sharma Foods' 20,000/mo query.
  const hasFssai =
    industry === "Food Manufacturing" ||
    industry === "Contract Manufacturing" ||
    (industry === "Packaging" && rng() < 0.65);

  const fssaiStatus: VerificationStatus = hasFssai
    ? pick(rng, ["verified", "self_reported"] as const)
    : "unavailable";

  const certifications: CertificationRecord[] = [];
  if (hasFssai) {
    certifications.push({
      name: "FSSAI",
      status: fssaiStatus,
      evidenceSource:
        fssaiStatus === "verified" ? "Simulated FSSAI Registry" : undefined,
      expiresOn: "2028-03-31",
    });
  } else if (industry === "Packaging") {
    certifications.push({ name: "FSSAI", status: "unavailable" });
  }
  if (rng() < 0.65) {
    const isoStatus = pick(rng, TRUST_STATUSES);
    certifications.push({
      name: "ISO 9001",
      status: isoStatus,
      evidenceSource:
        isoStatus === "verified" ? "Simulated ISO Registry" : undefined,
    });
  }

  const offers: CompanyOffer[] = [];
  const needs: CompanyNeed[] = [];

  const ts = `2026-01-${String((index % 20) + 1).padStart(2, "0")}T10:${String(
    index % 59
  ).padStart(2, "0")}:00.000Z`;

  let monthlyCapacity = pickInt(rng, 10000, 40000);
  let committed = Math.round(monthlyCapacity * (0.4 + rng() * 0.3));
  let spare = Math.max(1500, monthlyCapacity - committed);
  let unit = "units";
  let moq = pickInt(rng, 1500, 6000);
  let priceMin = Number((2.2 + rng() * 1.1).toFixed(2));
  let priceMax = Number((priceMin + 0.6 + rng() * 1.2).toFixed(2));

  if (industry === "Packaging") {
    unit = "pouches";
    if (actuallyServesMp && hasFssai) {
      spare = pickInt(rng, 3500, 10500);
      committed = pickInt(rng, 4000, 12000);
      monthlyCapacity = committed + spare;
      moq = pickInt(rng, 1500, 4500);
    } else {
      spare = pickInt(rng, 8000, 30000);
      committed = pickInt(rng, 5000, 15000);
      monthlyCapacity = committed + spare;
      moq = pickInt(rng, 4000, 15000);
    }

    offers.push({
      id: `${id}-offer-1`,
      companyId: id,
      title: hasFssai
        ? "Printed food-grade flexible pouches"
        : "Commercial printed poly pouches",
      category: "Flexible Packaging",
      description: hasFssai
        ? "Multi-layer food-safe laminate pouches for snacks and dry goods."
        : "General commercial printed pouches without food-contact certification.",
      quantity: spare,
      unit: "pouches",
      period: "month",
      regions: regionsServed,
      requiredCertifications: certifications
        .filter((c) => c.status !== "unavailable")
        .map((c) => c.name),
      budget: { min: priceMin, max: priceMax, unit: "INR/unit" },
      timeline: "14 days",
      verificationPolicy: hasFssai ? "strict" : "standard",
      minOrderQty: moq,
    });

    if (rng() < 0.7) {
      needs.push({
        id: `${id}-need-1`,
        companyId: id,
        title: "BOPP and PET packaging films",
        category: "Raw Materials & Films",
        description: "Monthly supply of virgin BOPP/PET barrier film rolls.",
        quantity: pickInt(rng, 2000, 8000),
        unit: "kg",
        period: "month",
        regions: [location.state],
        requiredCertifications: ["ISO 9001"],
        budget: { min: 130, max: 175, unit: "INR/kg" },
        timeline: "15 days",
        verificationPolicy: "standard",
        requirementType: "supplier",
      });
    }
  } else if (industry === "Food Manufacturing") {
    unit = "kg";
    spare = pickInt(rng, 2000, 9000);
    committed = pickInt(rng, 4000, 12000);
    monthlyCapacity = committed + spare;
    moq = pickInt(rng, 500, 2000);
    priceMin = Number((30 + rng() * 10).toFixed(2));
    priceMax = Number((priceMin + 12).toFixed(2));

    offers.push({
      id: `${id}-offer-1`,
      companyId: id,
      title: "Regional snack & dry food production",
      category: "Contract Manufacturing",
      description: "Extruded, roasted, and packaged savory food production capacity.",
      quantity: spare,
      unit: "kg",
      period: "month",
      regions: regionsServed,
      requiredCertifications: hasFssai ? ["FSSAI"] : [],
      budget: { min: priceMin, max: priceMax, unit: "INR/kg" },
      timeline: "14 days",
      verificationPolicy: "strict",
      minOrderQty: moq,
    });

    needs.push({
      id: `${id}-need-1`,
      companyId: id,
      title: "Food-grade printed snack pouches",
      category: "Flexible Packaging",
      description: "Need printed laminated food pouches delivered monthly.",
      quantity: pickInt(rng, 5000, 18000),
      unit: "pouches",
      period: "month",
      regions: [location.state],
      requiredCertifications: ["FSSAI"],
      budget: { min: 2.5, max: 4.1, unit: "INR/unit" },
      timeline: "14 days",
      verificationPolicy: "strict",
      requirementType: "supplier",
    });
  } else if (industry === "Logistics") {
    unit = "kg";
    spare = pickInt(rng, 10000, 60000);
    committed = pickInt(rng, 20000, 80000);
    monthlyCapacity = committed + spare;
    moq = pickInt(rng, 100, 500);
    priceMin = Number((3 + rng() * 2).toFixed(2));
    priceMax = Number((priceMin + 3).toFixed(2));

    offers.push({
      id: `${id}-offer-1`,
      companyId: id,
      title: "B2B part-truckload & palletized freight",
      category: "Logistics & Freight",
      description: `Scheduled commercial cargo corridors from ${location.city} across ${regionsServed.join(
        ", "
      )}.`,
      quantity: spare,
      unit: "kg",
      period: "month",
      regions: regionsServed,
      requiredCertifications: ["ISO 9001"],
      budget: { min: priceMin, max: priceMax, unit: "INR/kg" },
      timeline: "3 days",
      verificationPolicy: "standard",
      minOrderQty: moq,
    });

    if (rng() < 0.6) {
      needs.push({
        id: `${id}-need-1`,
        companyId: id,
        title: "Fleet GPS & dispatch tracking software",
        category: "Supply Chain Software",
        description: "SaaS route optimization and driver tracking platform.",
        quantity: pickInt(rng, 20, 80),
        unit: "vehicles",
        period: "month",
        regions: [location.state],
        requiredCertifications: [],
        budget: { min: 500, max: 1100, unit: "INR/vehicle/month" },
        timeline: "30 days",
        verificationPolicy: "standard",
        requirementType: "supplier",
      });
    }
  } else if (industry === "Distribution") {
    unit = "outlets";
    spare = pickInt(rng, 400, 3000);
    committed = pickInt(rng, 800, 4000);
    monthlyCapacity = committed + spare;
    moq = 200;
    priceMin = 8;
    priceMax = 15;

    offers.push({
      id: `${id}-offer-1`,
      companyId: id,
      title: "General trade FMCG retail distribution",
      category: "FMCG Distribution",
      description: `Distribution network covering retail stores across ${regionsServed.join(
        ", "
      )}.`,
      quantity: spare,
      unit: "outlets",
      period: "month",
      regions: regionsServed,
      requiredCertifications: [],
      budget: { min: priceMin, max: priceMax, unit: "% margin" },
      timeline: "14 days",
      verificationPolicy: "standard",
      minOrderQty: moq,
    });

    needs.push({
      id: `${id}-need-1`,
      companyId: id,
      title: "Packaged regional snack & beverage SKUs",
      category: "Food & Snacks",
      description: "Looking for FSSAI-licensed packaged snack brands for retail distribution.",
      quantity: pickInt(rng, 2000, 10000),
      unit: "units",
      period: "month",
      regions: [location.state],
      requiredCertifications: ["FSSAI"],
      budget: { min: 12, max: 35, unit: "INR/unit" },
      timeline: "21 days",
      verificationPolicy: "strict",
      requirementType: "supplier",
    });
  } else if (industry === "Contract Manufacturing") {
    unit = "kg";
    spare = pickInt(rng, 2500, 10000);
    committed = pickInt(rng, 5000, 15000);
    monthlyCapacity = committed + spare;
    moq = pickInt(rng, 500, 1500);
    priceMin = Number((33 + rng() * 8).toFixed(2));
    priceMax = Number((priceMin + 10).toFixed(2));

    offers.push({
      id: `${id}-offer-1`,
      companyId: id,
      title: "Contract snack & food co-packing",
      category: "Contract Manufacturing",
      description: "Private-label frying, seasoning, and nitrogen-flushed packing capacity.",
      quantity: spare,
      unit: "kg",
      period: "month",
      regions: regionsServed,
      requiredCertifications: hasFssai ? ["FSSAI"] : [],
      budget: { min: priceMin, max: priceMax, unit: "INR/kg" },
      timeline: "15 days",
      verificationPolicy: "strict",
      minOrderQty: moq,
    });

    if (rng() < 0.65) {
      needs.push({
        id: `${id}-need-1`,
        companyId: id,
        title: "Printed barrier laminate pouches",
        category: "Flexible Packaging",
        description: "Food-grade printed pouches for co-packed snack SKUs.",
        quantity: pickInt(rng, 6000, 14000),
        unit: "pouches",
        period: "month",
        regions: [location.state],
        requiredCertifications: ["FSSAI"],
        budget: { min: 2.6, max: 4.0, unit: "INR/unit" },
        timeline: "14 days",
        verificationPolicy: "strict",
        requirementType: "supplier",
      });
    }
  } else {
    // Raw Materials
    unit = "kg";
    spare = pickInt(rng, 5000, 40000);
    committed = pickInt(rng, 15000, 60000);
    monthlyCapacity = committed + spare;
    moq = pickInt(rng, 500, 2000);
    priceMin = Number((120 + rng() * 40).toFixed(2));
    priceMax = Number((priceMin + 35).toFixed(2));

    offers.push({
      id: `${id}-offer-1`,
      companyId: id,
      title: "BOPP, CPP, and metalized barrier films",
      category: "Raw Materials & Films",
      description: "Industrial packaging film rolls and food-grade polymers.",
      quantity: spare,
      unit: "kg",
      period: "month",
      regions: regionsServed,
      requiredCertifications: ["ISO 9001"],
      budget: { min: priceMin, max: priceMax, unit: "INR/kg" },
      timeline: "10 days",
      verificationPolicy: "standard",
      minOrderQty: moq,
    });

    if (rng() < 0.5) {
      needs.push({
        id: `${id}-need-1`,
        companyId: id,
        title: "Part-truckload regional freight",
        category: "Logistics & Freight",
        description: "Regular dispatch of palletized film rolls across regional hubs.",
        quantity: pickInt(rng, 5000, 20000),
        unit: "kg",
        period: "month",
        regions: regionsServed,
        requiredCertifications: [],
        budget: { min: 3, max: 7, unit: "INR/kg" },
        timeline: "7 days",
        verificationPolicy: "standard",
        requirementType: "logistics",
      });
    }
  }

  const roles: CompanyRole[] = [];
  if (offers.length > 0) roles.push("seller");
  if (needs.length > 0) roles.push("buyer");
  if (
    industry === "Logistics" ||
    industry === "Distribution" ||
    industry === "Contract Manufacturing" ||
    rng() < 0.25
  ) {
    roles.push("collaborator");
  }

  const responseRate =
    regStatus === "unavailable" && rng() < 0.5 ? null : pickInt(rng, 68, 98);
  const reviewScore =
    regStatus === "unavailable"
      ? null
      : Number((3.6 + rng() * 1.3).toFixed(1));

  const emailSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);

  return CompanySchema.parse({
    id,
    name,
    industry,
    city: location.city,
    state: location.state,
    employees,
    size,
    roles,
    offers,
    needs,
    terms: {
      moq,
      budgetPerUnit: { min: priceMin, max: priceMax },
      regionsServed,
    },
    certifications,
    capacity: {
      monthlyCapacity,
      committed,
      spare,
      unit,
    },
    trust: {
      registrationVerified: regStatus,
      yearsActive,
      profileCompleteness: pickInt(rng, 62, 98),
      responseRate,
      reviewScore,
    },
    contactEmail: `contact@${emailSlug}.example`,
    description: `${name} is a ${size} ${industry.toLowerCase()} enterprise in ${location.city}, ${location.state}.`,
    createdAt: ts,
    updatedAt: ts,
  });
}

export function buildSeedCompanies(rootDir = process.cwd()): Company[] {
  const samplePath = path.join(
    rootDir,
    "sample-data",
    "dealflow",
    "companies.json"
  );

  const sampleCompanies: Company[] = [];
  if (fs.existsSync(samplePath)) {
    const rawJson = JSON.parse(fs.readFileSync(samplePath, "utf8")) as unknown[];
    rawJson.forEach((entry, idx) => {
      const parsed = SampleCompanyInputSchema.parse(entry);
      sampleCompanies.push(mapSampleCompanyToDomain(parsed, idx));
    });
  }

  const heroCompanies = buildHeroCompanies();
  const baseCompanies = [...sampleCompanies, ...heroCompanies];
  const usedNames = new Set(baseCompanies.map((c) => c.name));

  const rng = mulberry32(20261212);
  const targetTotal = 150;
  const syntheticCount = Math.max(0, targetTotal - baseCompanies.length);

  const synthetic: Company[] = [];
  for (let i = 0; i < syntheticCount; i++) {
    synthetic.push(generateSyntheticCompany(i, rng, usedNames));
  }

  return [...baseCompanies, ...synthetic].map((c) => CompanySchema.parse(c));
}

function main() {
  const companies = buildSeedCompanies();
  const outPath = path.join(process.cwd(), "data", "companies.json");
  fs.writeFileSync(outPath, JSON.stringify(companies, null, 2) + "\n", "utf8");
  console.log(
    `Generated ${companies.length} validated companies into ${outPath}`
  );
}

if (process.argv[1]?.endsWith("seed.ts")) {
  main();
}
