import { describe, expect, it } from "vitest";
import { songCardChartSchema } from "./song-card-chart.js";

describe("songCardChartSchema", () => {
  it("parses a full narrow chart", () => {
    const parsed = songCardChartSchema.parse({
      instruments: [{ instrument: "guitar" }, { instrument: "drums" }],
      authors: ["Harmonix", "Some Charter"],
      official: true,
      contentKey: "100:5,200:6|213|drums,guitar",
      issues: [{ severity: "warning", count: 3 }],
    });
    expect(parsed.authors[0]).toBe("Harmonix");
    expect(parsed.instruments).toHaveLength(2);
  });

  it("rejects an unknown issue severity", () => {
    expect(
      songCardChartSchema.safeParse({
        instruments: [],
        authors: [],
        official: false,
        issues: [{ severity: "critical", count: 1 }],
      }).success,
    ).toBe(false);
  });

  it("rejects a non-integer issue count", () => {
    expect(
      songCardChartSchema.safeParse({
        instruments: [],
        authors: [],
        official: false,
        issues: [{ severity: "info", count: 1.5 }],
      }).success,
    ).toBe(false);
  });
});
