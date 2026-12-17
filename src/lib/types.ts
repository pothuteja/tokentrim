export type Provider =
  | "OpenAI"
  | "Anthropic"
  | "Google"
  | "Mistral"
  | "DeepSeek"
  | "Groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

// 3 = Frontier, 2 = Mid-tier / Good enough, 1 = Small / Budget
export type QualityTier = 1 | 2 | 3;

export interface LLMModel {
  id: string;
  name: string;
  provider: Provider;
  sizeClass: "flagship" | "mid-tier" | "smallest";
  inputPer1M: number; // USD per 1M input tokens
  outputPer1M: number; // USD per 1M output tokens
  cachedInputPer1M: number | null; // USD per 1M cached input tokens (null if unsupported)
  batchDiscount: number; // e.g., 0.50 for 50% off, 0 if unsupported
  taskTiers: Record<TaskType, QualityTier>;
  tradeOffNote: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number; // 0 to 1 (e.g., 0.6 = 60% of input is repeated system prompt)
  batchableShare: number; // 0 to 1 (e.g., 0.5 = 50% can wait up to 24h)
  inferredFields?: string[]; // tracks fields guessed by the AI intake
}

export interface ModelOption {
  model: LLMModel;
  monthlyCost: number;
  qualityTier: QualityTier;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: LLMModel;
  recommendedModel: LLMModel;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number; // after all 4 technical levers + Meterline 20%
  optimizedBeforeCommitted: number; // after technical levers only
  levers: {
    downgradeSavings: number;
    routingSavings: number;
    cachingSavings: number;
    batchSavings: number;
    committedSavings: number;
  };
  totalMonthlySavings: number;
  reason: string;
  topOptions: ModelOption[];
  routingApplied: boolean;
}

export interface CostReport {
  lines: LineOptimizationResult[];
  totalCurrentMonthly: number;
  totalOptimizedMonthly: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  leverTotals: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    committed: number;
  };
  leverOrderExplanation: string[];
}