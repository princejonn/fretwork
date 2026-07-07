import type { SongChart } from "@fretwork/contract";
import type { Settings } from "@fretwork/platform";
import { describe, expect, it } from "vitest";
import { buildChartRows, type InstrumentInfo } from "./chart-rows";

// Only the fields buildChartRows/pickBestChart read matter; cast past the rest of SongChart.
const chart = (over: Partial<SongChart>): SongChart =>
  ({
    id: "c",
    authors: ["SomeCharter"],
    variant: "expert",
    official: false,
    instruments: [{ instrument: "guitar", rating: 3 }],
    source: null,
    issues: [],
    ...over,
  }) as unknown as SongChart;

const settings = (over: Partial<Settings> = {}): Settings => ({
  instruments: [],
  authorPriority: [],
  ...over,
});

const instruments = new Map<string, InstrumentInfo>([
  ["guitar", { label: "Guitar", iconUrl: "g.png" }],
  ["bass", { label: "Bass", iconUrl: "b.png" }],
  ["drums", { label: "Drums", iconUrl: "d.png" }],
]);

describe("buildChartRows", () => {
  it("drops charts missing a required instrument", () => {
    const rows = buildChartRows(
      [
        chart({ id: "has", instruments: [{ instrument: "drums", rating: 1 }] }),
        chart({ id: "lacks", instruments: [{ instrument: "guitar", rating: 1 }] }),
      ],
      settings({ instruments: [{ key: "drums", required: true }] }),
      instruments,
    );
    expect(rows.map((r) => r.id)).toEqual(["has"]);
  });

  it("rings required green (match), merely-wanted purple (preferred), the rest none", () => {
    const [row] = buildChartRows(
      [
        chart({
          instruments: [
            { instrument: "guitar", rating: 1 },
            { instrument: "bass", rating: 1 },
            { instrument: "drums", rating: 1 },
          ],
        }),
      ],
      settings({
        instruments: [
          { key: "guitar", required: true },
          { key: "bass", required: false },
        ],
      }),
      instruments,
    );
    expect(row.instruments.find((i) => i.key === "guitar")?.highlight).toBe("match");
    expect(row.instruments.find((i) => i.key === "bass")?.highlight).toBe("preferred");
    expect(row.instruments.find((i) => i.key === "drums")?.highlight).toBeUndefined();
  });

  it("greens the #0 author / purples a lower-priority one — only as the PRIMARY author", () => {
    const priority = settings({
      authorPriority: [
        { id: "a1", name: "Neversoft" },
        { id: "a2", name: "Helper" },
      ],
    });

    // primary = #0 author → green
    const [top] = buildChartRows(
      [chart({ authors: ["Neversoft", "Stranger"] })],
      priority,
      instruments,
    );
    expect(top.authors.find((a) => a.name === "Neversoft")?.highlight).toBe("match");
    expect(top.authors.find((a) => a.name === "Stranger")?.highlight).toBeUndefined();

    // primary = a lower-priority author → purple
    const [lower] = buildChartRows(
      [chart({ authors: ["Helper"] })],
      priority,
      instruments,
    );
    expect(lower.authors[0].highlight).toBe("preferred");
  });

  it("does NOT highlight a priority author credited on someone else's chart", () => {
    // "Community, Neversoft" — Neversoft is a secondary credit, not a chart by Neversoft.
    const [row] = buildChartRows(
      [chart({ authors: ["Community", "Neversoft"] })],
      settings({ authorPriority: [{ id: "a1", name: "Neversoft" }] }),
      instruments,
    );
    expect(row.authors.find((a) => a.name === "Neversoft")?.highlight).toBeUndefined();
    expect(row.authors.find((a) => a.name === "Community")?.highlight).toBeUndefined();
  });

  it("carries each chart's source through", () => {
    const rows = buildChartRows(
      [
        chart({ id: "a", source: "Rock Band 3" }),
        chart({ id: "b", source: "Guitar Hero II" }),
      ],
      settings(),
      instruments,
    );
    expect(rows.map((r) => r.source)).toEqual(["Rock Band 3", "Guitar Hero II"]);
  });

  it("pins exactly one chart (the top-author pick) and keeps API order", () => {
    const rows = buildChartRows(
      [
        chart({ id: "plain", authors: ["Nobody"] }),
        chart({ id: "top", authors: ["Neversoft"] }),
      ],
      settings({ authorPriority: [{ id: "a1", name: "Neversoft" }] }),
      instruments,
    );
    expect(rows.map((r) => r.id)).toEqual(["plain", "top"]); // order preserved
    expect(rows.filter((r) => r.highlighted).map((r) => r.id)).toEqual(["top"]); // one pin
  });

  it("does not pin when there is only one candidate", () => {
    const rows = buildChartRows(
      [chart({ id: "only", official: true })],
      settings(),
      instruments,
    );
    expect(rows.some((r) => r.highlighted)).toBe(false);
  });
});
