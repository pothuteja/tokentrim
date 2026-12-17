import { MODELS, getModelById } from "./models";
import {
  CostReport,
  LineOptimizationResult,
  LLMModel,
  ModelOption,
  QualityRequirement,
  QualityTier,
  WorkloadLine,
} from "./types";

// Assumed constants (explicitly documented in results & ARCHITECTURE.md)
export const ROUTING_EASY_SHARE = 0.7; // 70% of frontier traffic can route to a smaller model
export const CACHE_HIT_EFFICIENCY = 0.9; // 90% effective cache hit rate on repeated prefix
export const METERLINE_COMMITTED_DISCOUNT = 0.2; // Flat 20% off list price

function requiredTier(req: QualityRequirement): QualityTier {
  if (req === "must_stay_frontier") return 3;
  if (req === "good_enough") return 2;
  return 1;
}

export function calculateBaseMonthlyCost(
  model: LLMModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputCost =
    ((requestsPerMonth * avgInputTokens) / 1_000_000) * model.inputPer1M;
  const outputCost =
    ((requestsPerMonth * avgOutputTokens) / 1_000_000) * model.outputPer1M;
  return inputCost + outputCost;
}

function calculateCachingSavingsForModel(
  model: LLMModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixShare: number
): number {
  if (model.cachedInputPer1M === null || repeatedPrefixShare <= 0) return 0;
  const clampedShare = Math.min(1, Math.max(0, repeatedPrefixShare));
  const cachedTokens =
    requestsPerMonth * avgInputTokens * clampedShare * CACHE_HIT_EFFICIENCY;
  const rateDiff = Math.max(0, model.inputPer1M - model.cachedInputPer1M);
  return (cachedTokens / 1_000_000) * rateDiff;
}

export function optimizeWorkloadLine(
  line: WorkloadLine
): LineOptimizationResult {
  const currentModel = getModelById(line.modelId);
  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  const minTier = requiredTier(line.qualityRequirement);

  // Rank all qualifying models by monthly base cost
  const qualifyingModels = MODELS.filter(
    (m) => m.taskTiers[line.taskType] >= minTier
  )
    .map((m) => ({
      model: m,
      monthlyCost: calculateBaseMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
      qualityTier: m.taskTiers[line.taskType],
      tradeOff: m.tradeOffNote,
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  const cheapestQualifying = qualifyingModels[0]?.model ?? currentModel;
  const cheapestQualifyingCost =
    qualifyingModels[0]?.monthlyCost ?? currentMonthlyCost;

  // LEVER 1: Model Downgrade
  let activeModel = currentModel;
  let runningCost = currentMonthlyCost;
  let downgradeSavings = 0;

  if (cheapestQualifyingCost < currentMonthlyCost) {
    activeModel = cheapestQualifying;
    downgradeSavings = currentMonthlyCost - cheapestQualifyingCost;
    runningCost = cheapestQualifyingCost;
  }

  // LEVER 2: Smart Routing (70% easy requests -> cheapest Tier 2/1 model, 30% stay on activeModel)
  // Only applied when qualityRequirement is "must_stay_frontier" so we don't double-count with a full downgrade
  let routingSavings = 0;
  let routingApplied = false;
  let routedSmallModel: LLMModel | null = null;

  if (line.qualityRequirement === "must_stay_frontier") {
    const smallCandidates = MODELS.filter(
      (m) => m.taskTiers[line.taskType] >= 2 && m.id !== activeModel.id
    ).sort(
      (a, b) =>
        calculateBaseMonthlyCost(
          a,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        ) -
        calculateBaseMonthlyCost(
          b,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        )
    );

    if (smallCandidates.length > 0) {
      const smallModel = smallCandidates[0];
      const smallCost = calculateBaseMonthlyCost(
        smallModel,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      );
      if (smallCost < runningCost) {
        const blendedCost =
          (1 - ROUTING_EASY_SHARE) * runningCost +
          ROUTING_EASY_SHARE * smallCost;
        routingSavings = runningCost - blendedCost;
        runningCost = blendedCost;
        routingApplied = true;
        routedSmallModel = smallModel;
      }
    }
  }

  // LEVER 3: Prompt Caching (applied strictly to the ACTIVE model(s) after downgrade & routing)
  let cachingSavings = 0;
  if (routingApplied && routedSmallModel) {
    const frontierCacheSave =
      (1 - ROUTING_EASY_SHARE) *
      calculateCachingSavingsForModel(
        activeModel,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.repeatedPrefixShare
      );
    const smallCacheSave =
      ROUTING_EASY_SHARE *
      calculateCachingSavingsForModel(
        routedSmallModel,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.repeatedPrefixShare
      );
    cachingSavings = frontierCacheSave + smallCacheSave;
  } else {
    cachingSavings = calculateCachingSavingsForModel(
      activeModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.repeatedPrefixShare
    );
  }
  cachingSavings = Math.min(cachingSavings, runningCost);
  runningCost -= cachingSavings;

  // LEVER 4: Batch Pricing (applied to the remaining post-cache cost on batchableShare)
  const clampedBatch = Math.min(1, Math.max(0, line.batchableShare));
  const effectiveBatchDiscount =
    routingApplied && routedSmallModel
      ? (1 - ROUTING_EASY_SHARE) * activeModel.batchDiscount +
        ROUTING_EASY_SHARE * routedSmallModel.batchDiscount
      : activeModel.batchDiscount;

  const batchSavings = runningCost * clampedBatch * effectiveBatchDiscount;
  runningCost -= batchSavings;

  const optimizedBeforeCommitted = runningCost;

  // LEVER 5: Meterline Committed Capacity (flat 20% off remaining list price)
  const committedSavings = runningCost * METERLINE_COMMITTED_DISCOUNT;
  runningCost -= committedSavings;

  const totalMonthlySavings = Math.max(0, currentMonthlyCost - runningCost);

  // Build concise 1-sentence reason
  let reason = "";
  if (activeModel.id !== currentModel.id) {
    reason = `Switch from ${currentModel.name} to ${activeModel.name} to meet your ${line.qualityRequirement.replaceAll("_", " ")} bar for ${line.taskType.replaceAll("_", " ")} at a much lower token rate.`;
  } else if (routingApplied && routedSmallModel) {
    reason = `Keep ${activeModel.name} for the hardest 30% of requests and route 70% of routine traffic to ${routedSmallModel.name}.`;
  } else if (cachingSavings > 0 || batchSavings > 0) {
    reason = `${currentModel.name} is already the right model tier; capture savings via prompt caching, batch pricing, and Meterline committed capacity.`;
  } else {
    reason = `${currentModel.name} is already near-optimal for this workload; only Meterline's 20% committed-capacity discount applies.`;
  }

  const topOptions: ModelOption[] = qualifyingModels.slice(0, 3);

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel: activeModel,
    currentMonthlyCost,
    optimizedMonthlyCost: runningCost,
    optimizedBeforeCommitted,
    levers: {
      downgradeSavings,
      routingSavings,
      cachingSavings,
      batchSavings,
      committedSavings,
    },
    totalMonthlySavings,
    reason,
    topOptions,
    routingApplied,
  };
}

export function generateCostReport(lines: WorkloadLine[]): CostReport {
  const results = lines.map(optimizeWorkloadLine);

  const totalCurrentMonthly = results.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0
  );
  const totalOptimizedMonthly = results.reduce(
    (sum, r) => sum + r.optimizedMonthlyCost,
    0
  );
  const totalMonthlySavings = Math.max(
    0,
    totalCurrentMonthly - totalOptimizedMonthly
  );

  const leverTotals = {
    downgrade: results.reduce((s, r) => s + r.levers.downgradeSavings, 0),
    routing: results.reduce((s, r) => s + r.levers.routingSavings, 0),
    caching: results.reduce((s, r) => s + r.levers.cachingSavings, 0),
    batch: results.reduce((s, r) => s + r.levers.batchSavings, 0),
    committed: results.reduce((s, r) => s + r.levers.committedSavings, 0),
  };

  return {
    lines: results,
    totalCurrentMonthly,
    totalOptimizedMonthly,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    leverTotals,
    leverOrderExplanation: [
      "1. Model Downgrade: Switch to the cheapest model meeting your quality tier first.",
      "2. Smart Routing: For frontier-locked workloads, route 70% of routine requests to a smaller Tier-2 model.",
      "3. Prompt Caching: Apply provider cache-read pricing (90% hit rate) only to the post-downgrade/routed model(s).",
      "4. Batch Pricing: Apply provider async batch discounts only to the remaining post-cache cost.",
      "5. Meterline Committed Capacity: Apply a flat 20% committed-use discount to the final list price.",
    ],
  };
}