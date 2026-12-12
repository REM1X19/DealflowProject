import { z } from "zod";

export const VerificationStatusSchema = z.enum([
  "verified",
  "self_reported",
  "unavailable",
]);

export const CompanyRoleSchema = z.enum(["buyer", "seller", "collaborator"]);

export const CompanySizeSchema = z.enum(["micro", "small", "medium", "large"]);

export const PeriodSchema = z.enum(["month", "quarter", "year", "one_time"]);

export const VerificationPolicySchema = z.enum(["standard", "strict"]);

export const RequirementTypeSchema = z.enum([
  "supplier",
  "contract_manufacturing",
  "logistics",
  "distributor",
  "collaborator",
]);

export const BudgetRangeSchema = z.object({
  min: z.number().nullable(),
  max: z.number().nullable(),
  unit: z.string().optional(),
  rawField: z.string().optional(),
});

export const OfferSchema = z.object({
  id: z.string().min(1),
  companyId: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  quantity: z.number().nonnegative().nullable(),
  unit: z.string().min(1),
  period: PeriodSchema.default("month"),
  regions: z.array(z.string().min(1)),
  requiredCertifications: z.array(z.string().min(1)).default([]),
  budget: BudgetRangeSchema.nullable().optional(),
  timeline: z.string().nullable().optional(),
  verificationPolicy: VerificationPolicySchema.default("standard"),
  minOrderQty: z.number().nonnegative().nullable().optional(),
  rawSource: z.record(z.unknown()).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const NeedSchema = z.object({
  id: z.string().min(1),
  companyId: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  quantity: z.number().nonnegative().nullable(),
  unit: z.string().min(1),
  period: PeriodSchema.default("month"),
  regions: z.array(z.string().min(1)),
  requiredCertifications: z.array(z.string().min(1)).default([]),
  budget: BudgetRangeSchema.nullable().optional(),
  timeline: z.string().nullable().optional(),
  verificationPolicy: VerificationPolicySchema.default("standard"),
  requirementType: RequirementTypeSchema.default("supplier"),
  rawText: z.string().optional(),
  rawSource: z.record(z.unknown()).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const CertificationSchema = z.object({
  name: z.string().min(1),
  status: VerificationStatusSchema,
  evidenceSource: z.string().optional(),
  expiresOn: z.string().optional(),
});

export const TermsSchema = z.object({
  moq: z.number().nonnegative().nullable(),
  budgetPerUnit: z.object({
    min: z.number().nullable(),
    max: z.number().nullable(),
  }),
  regionsServed: z.array(z.string().min(1)),
});

export const CapacitySchema = z.object({
  monthlyCapacity: z.number().nonnegative().nullable(),
  committed: z.number().nonnegative().nullable(),
  spare: z.number().nonnegative().nullable(),
  unit: z.string().optional(),
});

export const TrustProfileSchema = z.object({
  registrationVerified: VerificationStatusSchema,
  yearsActive: z.number().nonnegative().nullable(),
  profileCompleteness: z.number().min(0).max(100),
  responseRate: z.number().min(0).max(100).nullable(),
  reviewScore: z.number().min(0).max(5).nullable().optional(),
});

export const CompanySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  industry: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  employees: z.number().int().nonnegative().nullable().optional(),
  size: CompanySizeSchema,
  roles: z.array(CompanyRoleSchema).min(1),
  offers: z.array(OfferSchema),
  needs: z.array(NeedSchema),
  terms: TermsSchema,
  certifications: z.array(CertificationSchema),
  capacity: CapacitySchema,
  trust: TrustProfileSchema,
  contactEmail: z
    .string()
    .email()
    .refine(
      (email) => email.toLowerCase().endsWith(".example"),
      "contactEmail must use a *.example domain"
    ),
  description: z.string().optional(),
  heroTag: z.string().optional(),
  isReserveBackup: z.boolean().optional(),
  rawSource: z.record(z.unknown()).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ConnectionRequestStatusSchema = z.enum([
  "pending",
  "accepted",
  "declined",
]);

export const ConnectionRequestSchema = z.object({
  id: z.string().min(1),
  fromCompanyId: z.string().min(1),
  toCompanyId: z.string().min(1),
  needId: z.string().optional(),
  offerId: z.string().optional(),
  message: z.string().min(1),
  matchScore: z.number().min(0).max(100).optional(),
  matchReasons: z.array(z.string()).optional(),
  status: ConnectionRequestStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const DealStageSchema = z.enum([
  "requested",
  "in_discussion",
  "negotiation",
  "closed",
  "declined",
]);

export const DealSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  buyerCompanyId: z.string().min(1),
  supplierCompanyIds: z.array(z.string().min(1)).min(1),
  logisticsCompanyId: z.string().optional(),
  needId: z.string().optional(),
  stage: DealStageSchema,
  isRescued: z.boolean(),
  estimatedMonthlyQty: z.number().nonnegative().optional(),
  notes: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const EventTypeSchema = z.enum([
  "company_created",
  "need_created",
  "offer_created",
  "connection_requested",
  "deal_stage_changed",
  "radar_alert",
]);

export const PlatformEventSchema = z.object({
  id: z.string().min(1),
  type: EventTypeSchema,
  companyId: z.string().min(1),
  targetCompanyId: z.string().optional(),
  summary: z.string().min(1),
  payload: z.record(z.unknown()).optional(),
  createdAt: z.string(),
});
