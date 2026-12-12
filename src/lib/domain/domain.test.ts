import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CompanySchema, mapSampleCompanyToDomain } from "./index";
import { buildSeedCompanies } from "../../../scripts/seed";
import companiesData from "../../../data/companies.json";
import sampleCompaniesData from "../../../sample-data/dealflow/companies.json";

describe("Sample data mapper", () => {
  it("maps all sample-data/dealflow/companies.json entries without discarding raw fields", () => {
    expect(sampleCompaniesData.length).toBe(8);
    const mapped = sampleCompaniesData.map((entry, idx) =>
      mapSampleCompanyToDomain(entry, idx)
    );

    const sharma = mapped.find((c) => c.id === "c001");
    expect(sharma).toBeDefined();
    expect(sharma?.city).toBe("Bhopal");
    expect(sharma?.needs[0]?.quantity).toBe(20000);
    expect(sharma?.needs[0]?.regions).toContain("Madhya Pradesh");
    expect(sharma?.needs[0]?.requiredCertifications).toContain("FSSAI");
    expect(sharma?.rawSource).toHaveProperty("employees", 45);
    expect(sharma?.offers[0]?.rawSource).toHaveProperty("min_order", "500 kg");

    const polyfilm = mapped.find((c) => c.id === "c008");
    expect(polyfilm?.needs[0]?.rawSource).toHaveProperty("budget_inr");
  });
});

describe("Generated seed dataset (data/companies.json)", () => {
  it("contains at least 100 valid companies and matches deterministic seed output", () => {
    expect(companiesData.length).toBeGreaterThanOrEqual(100);
    expect(companiesData.length).toBe(150);

    const validated = companiesData.map((c) => CompanySchema.parse(c));
    const regenerated = buildSeedCompanies();
    expect(JSON.stringify(validated)).toBe(JSON.stringify(regenerated));
  });

  it("includes every required hero record and supports both 8k and 20k demo queries", () => {
    const companies = companiesData.map((c) => CompanySchema.parse(c));
    const byId = new Map(companies.map((c) => [c.id, c]));

    // Hero 1: Sharma Foods (Bhopal)
    const sharma = byId.get("c001");
    expect(sharma?.name).toBe("Sharma Foods");
    expect(sharma?.city).toBe("Bhopal");
    expect(sharma?.needs[0]?.quantity).toBe(20000);
    expect(sharma?.capacity.spare).toBe(8000);

    // Hero 2: Packaging Supplier A (12k spare, FSSAI verified, serves MP)
    const supplierA = byId.get("c002");
    expect(supplierA?.capacity.spare).toBe(12000);
    expect(supplierA?.terms.regionsServed).toContain("Madhya Pradesh");
    expect(
      supplierA?.certifications.some(
        (c) => c.name === "FSSAI" && c.status === "verified"
      )
    ).toBe(true);

    // Hero 3: Packaging Supplier B (8k spare, FSSAI verified, serves MP)
    const supplierB = byId.get("hero-supplier-b");
    expect(supplierB?.capacity.spare).toBe(8000);
    expect(supplierB?.terms.regionsServed).toContain("Madhya Pradesh");
    expect(
      supplierB?.certifications.some(
        (c) => c.name === "FSSAI" && c.status === "verified"
      )
    ).toBe(true);

    // Hero 4: 25k capacity with NO FSSAI evidence (must be rejected)
    const noFssai = byId.get("hero-no-fssai");
    expect(noFssai?.capacity.spare).toBe(25000);
    const fssaiCert = noFssai?.certifications.find((c) => c.name === "FSSAI");
    expect(!fssaiCert || fssaiCert.status === "unavailable").toBe(true);

    // Hero 5: Compliant 25k supplier that does NOT serve MP (must be rejected)
    const nonMp = byId.get("hero-non-mp");
    expect(nonMp?.capacity.spare).toBe(25000);
    expect(nonMp?.terms.regionsServed).not.toContain("Madhya Pradesh");

    // Hero 6: Backup Supplier D (9k, compliant, serves MP, reserve)
    const backupD = byId.get("hero-backup-d");
    expect(backupD?.capacity.spare).toBe(9000);
    expect(backupD?.isReserveBackup).toBe(true);
    expect(backupD?.terms.regionsServed).toContain("Madhya Pradesh");

    // Hero 7: Logistics Partner C covering MP
    const logisticsC = byId.get("c005");
    expect(logisticsC?.industry).toBe("Logistics");
    expect(logisticsC?.terms.regionsServed).toContain("Madhya Pradesh");

    // Hero 8: Company needing contract manufacturing
    const contractMfgSeeker = byId.get("c004");
    expect(contractMfgSeeker?.needs[0]?.requirementType).toBe(
      "contract_manufacturing"
    );

    // Hero 9: Two-sided match (offers pouches AND needs contract manufacturing)
    const twoSided = byId.get("hero-two-sided");
    expect(twoSided?.offers[0]?.category).toBe("Flexible Packaging");
    expect(twoSided?.needs[0]?.requirementType).toBe("contract_manufacturing");

    // Demo query check:
    // 1) At 8,000/mo in MP with FSSAI: multiple single-supplier matches exist
    const singleAt8k = companies.filter(
      (c) =>
        c.id !== "c001" &&
        c.offers.some((o) => o.category === "Flexible Packaging") &&
        c.terms.regionsServed.includes("Madhya Pradesh") &&
        c.certifications.some(
          (cert) => cert.name === "FSSAI" && cert.status !== "unavailable"
        ) &&
        (c.capacity.spare ?? 0) >= 8000 &&
        (c.terms.moq ?? 0) <= 8000
    );
    expect(singleAt8k.length).toBeGreaterThanOrEqual(3);

    // 2) At 20,000/mo in MP with FSSAI: ZERO single compliant suppliers in MP can fulfill 20k
    const singleAt20k = companies.filter(
      (c) =>
        c.id !== "c001" &&
        c.offers.some((o) => o.category === "Flexible Packaging") &&
        c.terms.regionsServed.includes("Madhya Pradesh") &&
        c.certifications.some(
          (cert) => cert.name === "FSSAI" && cert.status !== "unavailable"
        ) &&
        (c.capacity.spare ?? 0) >= 20000
    );
    expect(singleAt20k).toHaveLength(0);
  });

  it("mixes verified, self_reported, and unavailable trust evidence and has no real contacts", () => {
    const companies = companiesData.map((c) => CompanySchema.parse(c));
    const regStatuses = new Set(companies.map((c) => c.trust.registrationVerified));
    expect(regStatuses.has("verified")).toBe(true);
    expect(regStatuses.has("self_reported")).toBe(true);
    expect(regStatuses.has("unavailable")).toBe(true);

    const rawText = fs.readFileSync(
      path.join(process.cwd(), "data", "companies.json"),
      "utf8"
    );
    // All emails must end in .example and no Indian phone patterns (+91 or 10-digit mobile numbers)
    for (const company of companies) {
      expect(company.contactEmail.endsWith(".example")).toBe(true);
    }
    expect(rawText).not.toMatch(/\+91[\s-]?\d{10}/);
  });
});
