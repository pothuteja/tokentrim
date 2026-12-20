import {
  Provider,
  QualityRequirement,
  QualityTier,
  TaskType,
  WorkloadLine,
} from "./types";

export const STORAGE_KEY = "tokentrim_workload_lines_v1";

export const PROVIDERS: Provider[] = [
  "OpenAI",
  "Anthropic",
  "Google",
  "Mistral",
  "DeepSeek",
  "Groq",
];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  classification: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

export const QUALITY_LABELS: Record<
  QualityRequirement,
  { label: string; hint: string }
> = {
  must_stay_frontier: {
    label: "Must stay frontier",
    hint: "Tier 3 models only (+ smart routing)",
  },
  good_enough: {
    label: "Good enough is fine",
    hint: "Tier 2 or 3 models",
  },
  cheapest_that_works: {
    label: "Cheapest that works",
    hint: "Any tier meeting task needs",
  },
};

export const TIER_LABELS: Record<QualityTier, string> = {
  3: "Tier 3 · Frontier",
  2: "Tier 2 · Mid-tier",
  1: "Tier 1 · Budget",
};

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "sample-support-bot",
    label: "Customer Support Bot",
    modelId: "gpt-5.4",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_500,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.6,
    batchableShare: 0,
  },
  {
    id: "sample-nightly-tagging",
    label: "Nightly Ticket Tagging",
    modelId: "claude-sonnet-5.5",
    requestsPerMonth: 200_000,
    avgInputTokens: 400,
    avgOutputTokens: 40,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixShare: 0.2,
    batchableShare: 1.0,
  },
];

export const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Our coding agent uses Claude Opus for 15k requests/month (~4k input, 1k output, 50% shared repo context) and must stay frontier quality.",
  "We summarize 30k PDFs every night using Gemini 3.1 Pro (~3k input, 300 output). Latency doesn't matter up to 24 hours.",
];

export function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  if (safe > 0 && safe < 1) {
    return `$${safe.toFixed(2)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: safe >= 100 ? 0 : 2,
  }).format(safe);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatPercent(ratio: number): string {
  return `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`;
}