import { describe, it, expect } from "vitest";
import {
  parseAndValidateIntakeOutput,
  toWorkloadLines,
} from "./intake-schema";

const VALID_PAYLOAD = {
  lines: [
    {
      label: "Support Bot",
      modelId: "gpt-5.4",
      requestsPerMonth: 40000,
      avgInputTokens: 2500,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.6,
      batchableShare: 0,
      inferredFields: [
        "modelId",
        "avgInputTokens",
        "avgOutputTokens",
        "repeatedPrefixShare",
      ],
    },
    {
      label: "Nightly Ticket Tagging",
      modelId: "gpt-5.4",
      requestsPerMonth: 200000,
      avgInputTokens: 400,
      avgOutputTokens: 40,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.2,
      batchableShare: 1,
      inferredFields: ["modelId", "avgInputTokens", "avgOutputTokens"],
    },
  ],
  assumptions: [
    "Mapped 'GPT-4-class' to gpt-5.4.",
    "Assumed nightly ticket tagging can wait up to 24h for batch pricing.",
  ],
};

describe("LLM Intake Output Validation", () => {
  it("accepts a valid multi-line LLM extraction and attaches IDs", () => {
    const result = parseAndValidateIntakeOutput(JSON.stringify(VALID_PAYLOAD));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(2);
      const converted = toWorkloadLines(result.data.lines);
      expect(converted[0].id).toBeTruthy();
      expect(converted[0].inferredFields).toContain("avgInputTokens");
    }
  });

  it("strips markdown JSON code fences before validating", () => {
    const wrapped = "```json\n" + JSON.stringify(VALID_PAYLOAD) + "\n```";
    const result = parseAndValidateIntakeOutput(wrapped);
    expect(result.ok).toBe(true);
  });

  it("rejects malformed non-JSON text cleanly", () => {
    const result = parseAndValidateIntakeOutput(
      "Sure! Here is your workload: Support Bot uses 40k chats."
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("not valid JSON");
    }
  });

  it("rejects hallucinated model IDs not present in the catalog", () => {
    const badModel = {
      ...VALID_PAYLOAD,
      lines: [
        {
          ...VALID_PAYLOAD.lines[0],
          modelId: "gpt-99-ultra-imaginary",
        },
      ],
    };
    const result = parseAndValidateIntakeOutput(JSON.stringify(badModel));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("schema validation");
    }
  });

  it("rejects out-of-range numeric values like repeatedPrefixShare > 1 or negative tokens", () => {
    const badShare = {
      ...VALID_PAYLOAD,
      lines: [
        {
          ...VALID_PAYLOAD.lines[0],
          repeatedPrefixShare: 1.5,
        },
      ],
    };
    const badTokens = {
      ...VALID_PAYLOAD,
      lines: [
        {
          ...VALID_PAYLOAD.lines[0],
          avgInputTokens: -100,
        },
      ],
    };
    expect(parseAndValidateIntakeOutput(JSON.stringify(badShare)).ok).toBe(false);
    expect(parseAndValidateIntakeOutput(JSON.stringify(badTokens)).ok).toBe(false);
  });
});