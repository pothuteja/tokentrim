import { z } from "zod";
import { MODELS } from "./models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./intake-schema";
import { CostReport, WorkloadLine } from "./types";

const ALLOWED_MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

export const SPEND_BANDS = [
  "Under $100/mo",
  "$100 – $500/mo",
  "$500 – $2,000/mo",
  "$2,000 – $10,000/mo",
  "$10,000+/mo",
] as const;

export const WorkloadLineInputSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(80),
  modelId: z.enum(ALLOWED_MODEL_IDS),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const CreateReportRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(100).optional().default(""),
  spendBand: z
    .union([z.enum(SPEND_BANDS), z.literal("")])
    .optional()
    .default(""),
  // Honeypot field for bots (must stay empty)
  website: z.string().max(200).optional().default(""),
  lines: z.array(WorkloadLineInputSchema).min(1).max(10),
});

// Explicitly excludes email, companyName, role, and spendBand for public sharing
export interface PublicReportRecord {
  id: string;
  createdAt: string;
  workloadLines: WorkloadLine[];
  report: CostReport;
  currentMonthly: number;
  optimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
}