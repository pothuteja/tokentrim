import { describe, it, expect } from "vitest";
import {
  calculateBaseMonthlyCost,
  generateCostReport,
  optimizeWorkloadLine,
} from "./cost-engine";
import { getModelById } from "./models";
import { WorkloadLine } from "./types";

describe("Deterministic Cost Engine", () => {
  it("calculates exact baseline monthly cost from published per-1M token rates", () => {
    const opus = getModelById("claude-opus-5.5"); // $4 in / $20 out
    // 100,000 reqs * 1,000 in = 100M tokens ($400)
    // 100,000 reqs * 500 out = 50M tokens ($1,000)
    const cost = calculateBaseMonthlyCost(opus, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(1400, 2);
  });

  it("never double-counts levers: baseline minus sum of all 5 levers equals optimized cost", () => {
    const line: WorkloadLine = {
      id: "line-1",
      label: "Support Bot",
      modelId: "claude-opus-5.5",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.6,
      batchableShare: 0.4,
    };

    const result = optimizeWorkloadLine(line);
    const sumOfLevers =
      result.levers.downgradeSavings +
      result.levers.routingSavings +
      result.levers.cachingSavings +
      result.levers.batchSavings +
      result.levers.committedSavings;

    expect(result.currentMonthlyCost - sumOfLevers).toBeCloseTo(
      result.optimizedMonthlyCost,
      6
    );
    expect(result.optimizedMonthlyCost).toBeGreaterThan(0);
    // Caching savings must be computed on the cheaper recommended model, NOT Opus
    expect(result.levers.cachingSavings).toBeLessThan(100);
  });

  it("applies smart routing only when qualityRequirement is must_stay_frontier", () => {
    const frontierLine: WorkloadLine = {
      id: "line-2",
      label: "Agentic Coder",
      modelId: "claude-opus-5.5",
      requestsPerMonth: 20_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 1_000,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const result = optimizeWorkloadLine(frontierLine);
    expect(result.routingApplied).toBe(true);
    expect(result.levers.routingSavings).toBeGreaterThan(0);
  });

  it("returns zero caching savings when repeatedPrefixShare is 0", () => {
    const line: WorkloadLine = {
      id: "line-3",
      label: "No Cache Job",
      modelId: "gpt-5.4",
      requestsPerMonth: 10_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "summarisation",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0,
      batchableShare: 0.5,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.levers.cachingSavings).toBe(0);
    expect(result.levers.batchSavings).toBeGreaterThan(0);
  });

  it("does not invent downgrade savings when already on the cheapest model", () => {
    const line: WorkloadLine = {
      id: "line-4",
      label: "Already Cheap Classifier",
      modelId: "llama-3.1-8b-groq",
      requestsPerMonth: 100_000,
      avgInputTokens: 300,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const result = optimizeWorkloadLine(line);
    expect(result.levers.downgradeSavings).toBe(0);
    expect(result.recommendedModel.id).toBe("llama-3.1-8b-groq");
  });

  it("aggregates multi-line workloads accurately into monthly and annual totals", () => {
    const report = generateCostReport([
      {
        id: "a",
        label: "Chat",
        modelId: "gpt-5.4",
        requestsPerMonth: 40_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 400,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.5,
        batchableShare: 0,
      },
      {
        id: "b",
        label: "Nightly Tagging",
        modelId: "claude-sonnet-5.5",
        requestsPerMonth: 200_000,
        avgInputTokens: 500,
        avgOutputTokens: 50,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.2,
        batchableShare: 1.0,
      },
    ]);

    expect(report.lines).toHaveLength(2);
    expect(report.totalAnnualSavings).toBeCloseTo(
      report.totalMonthlySavings * 12,
      4
    );
    expect(report.totalCurrentMonthly).toBeGreaterThan(
      report.totalOptimizedMonthly
    );
  });
});