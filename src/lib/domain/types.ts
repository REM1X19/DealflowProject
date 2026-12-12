import type { z } from "zod";
import type {
  BudgetRangeSchema,
  CapacitySchema,
  CertificationSchema,
  CompanyRoleSchema,
  CompanySchema,
  CompanySizeSchema,
  ConnectionRequestSchema,
  ConnectionRequestStatusSchema,
  DealSchema,
  DealStageSchema,
  EventTypeSchema,
  NeedSchema,
  OfferSchema,
  PeriodSchema,
  PlatformEventSchema,
  RequirementTypeSchema,
  TermsSchema,
  TrustProfileSchema,
  VerificationPolicySchema,
  VerificationStatusSchema,
} from "./schemas";

export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type CompanyRole = z.infer<typeof CompanyRoleSchema>;
export type CompanySize = z.infer<typeof CompanySizeSchema>;
export type Period = z.infer<typeof PeriodSchema>;
export type VerificationPolicy = z.infer<typeof VerificationPolicySchema>;
export type RequirementType = z.infer<typeof RequirementTypeSchema>;
export type BudgetRange = z.infer<typeof BudgetRangeSchema>;
export type CompanyOffer = z.infer<typeof OfferSchema>;
export type CompanyNeed = z.infer<typeof NeedSchema>;
export type CertificationRecord = z.infer<typeof CertificationSchema>;
export type CompanyTerms = z.infer<typeof TermsSchema>;
export type CompanyCapacity = z.infer<typeof CapacitySchema>;
export type TrustProfile = z.infer<typeof TrustProfileSchema>;
export type Company = z.infer<typeof CompanySchema>;
export type ConnectionRequestStatus = z.infer<
  typeof ConnectionRequestStatusSchema
>;
export type ConnectionRequest = z.infer<typeof ConnectionRequestSchema>;
export type DealStage = z.infer<typeof DealStageSchema>;
export type Deal = z.infer<typeof DealSchema>;
export type EventType = z.infer<typeof EventTypeSchema>;
export type PlatformEvent = z.infer<typeof PlatformEventSchema>;
