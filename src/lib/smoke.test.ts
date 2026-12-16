import { describe, it, expect } from "vitest";

describe("CI smoke test", () => {
  it("runs Vitest successfully", () => {
    expect(1 + 1).toBe(2);
  });
});