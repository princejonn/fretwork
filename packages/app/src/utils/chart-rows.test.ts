import type { SongChart } from "@fretwork/contract";
import type { Settings } from "@fretwork/platform";
import { describe, expect, it } from "vitest";
import { buildChartRows, downloadCardChart, type InstrumentInfo } from "./chart-rows";

// Only the fields buildChartRows/pickBestChart read matter; cast past the rest of SongChart.
// Instruments default to charting all four difficulty tiers so tests stay terse; pass `difficulties`
// (or `rating`) only when a test cares.
type InstrumentOver = {
  instrument: string;
  rating?: number | null;
  difficulties?: string[];
};
const chart = (
  over: Omit<Partial<SongChart>, "instruments"> & { instruments?: InstrumentOver[] },
): SongChart => {
  const instruments = (over.instruments ?? [{ instrument: "guitar" }]).map((i) => ({
    instrument: i.instrument,
    rating: i.rating ?? 3,
    difficulties: i.difficulties ?? ["easy", "medium", "hard", "expert"],
  }));
  return {
    id: "c",
    authors: ["SomeCharter"],
    variant: "expert",
    official: false,
    source: null,
    issues: [],
    ...over,
    instruments,
  } as unknown as SongChart;
};

const settings = (over: Partial<Settings> = {}): Settings => ({
  instruments: [],
  authorPriority: [],
  showAllInBrowse: false,
  ...over,
});

const instruments = new Map<string, InstrumentInfo>([
  ["guitar", { label: "Guitar", iconUrl: "g.png" }],
  ["bass", { label: "Bass", iconUrl: "b.png" }],
  ["drums", { label: "Drums", iconUrl: "d.png" }],
]);

describe("buildChartRows", () => {
  it("drops charts missing a required instrument", () => {
    const { rows } = buildChartRows(
      [
        chart({ id: "has", instruments: [{ instrument: "drums", rating: 1 }] }),
        chart({ id: "lacks", instruments: [{ instrument: "guitar", rating: 1 }] }),
      ],
      settings({ instruments: [{ key: "drums", required: true, difficulties: [] }] }),
      instruments,
    );
    expect(rows.map((r) => r.id)).toEqual(["has"]);
  });

  it("puts filtered-out charts in `hidden` (nothing is lost) and never pins them", () => {
    const { rows, hidden } = buildChartRows(
      [
        chart({ id: "has", instruments: [{ instrument: "drums", rating: 1 }] }),
        chart({ id: "lacks", instruments: [{ instrument: "guitar", rating: 1 }] }),
      ],
      settings({ instruments: [{ key: "drums", required: true, difficulties: [] }] }),
      instruments,
    );
    expect(rows.map((r) => r.id)).toEqual(["has"]);
    expect(hidden.map((r) => r.id)).toEqual(["lacks"]);
    expect(hidden.every((r) => !r.highlighted)).toBe(true);
  });

  it("never pins a hidden chart even when pinning is active (2+ candidates)", () => {
    // `noDrums` is by the top-priority author (would be THE pick if it counted) but lacks the required
    // drums instrument → hidden. Pinning is active (two drums candidates), so this proves the pin is
    // drawn only from candidates, not the vacuous single-candidate path.
    const { rows, hidden } = buildChartRows(
      [
        chart({
          id: "topDrums",
          authors: ["Neversoft"],
          instruments: [{ instrument: "drums", rating: 1 }],
        }),
        chart({
          id: "plainDrums",
          authors: ["Nobody"],
          instruments: [{ instrument: "drums", rating: 1 }],
        }),
        chart({
          id: "noDrums",
          authors: ["Neversoft"],
          instruments: [{ instrument: "guitar", rating: 1 }],
        }),
      ],
      settings({
        instruments: [{ key: "drums", required: true, difficulties: [] }],
        authorPriority: [{ id: "a1", name: "Neversoft" }],
      }),
      instruments,
    );
    expect(rows.filter((r) => r.highlighted).map((r) => r.id)).toEqual(["topDrums"]);
    expect(hidden.map((r) => r.id)).toEqual(["noDrums"]);
    expect(hidden.every((r) => !r.highlighted)).toBe(true);
  });

  it("rings required green (match), merely-wanted purple (preferred), the rest none", () => {
    const {
      rows: [row],
    } = buildChartRows(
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
          { key: "guitar", required: true, difficulties: [] },
          { key: "bass", required: false, difficulties: [] },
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
    const {
      rows: [top],
    } = buildChartRows(
      [chart({ authors: ["Neversoft", "Stranger"] })],
      priority,
      instruments,
    );
    expect(top.authors.find((a) => a.name === "Neversoft")?.highlight).toBe("match");
    expect(top.authors.find((a) => a.name === "Stranger")?.highlight).toBeUndefined();

    // primary = a lower-priority author → purple
    const {
      rows: [lower],
    } = buildChartRows([chart({ authors: ["Helper"] })], priority, instruments);
    expect(lower.authors[0].highlight).toBe("preferred");
  });

  it("does NOT highlight a priority author credited on someone else's chart", () => {
    // "Community, Neversoft" — Neversoft is a secondary credit, not a chart by Neversoft.
    const {
      rows: [row],
    } = buildChartRows(
      [chart({ authors: ["Community", "Neversoft"] })],
      settings({ authorPriority: [{ id: "a1", name: "Neversoft" }] }),
      instruments,
    );
    expect(row.authors.find((a) => a.name === "Neversoft")?.highlight).toBeUndefined();
    expect(row.authors.find((a) => a.name === "Community")?.highlight).toBeUndefined();
  });

  it("carries each chart's source through", () => {
    const { rows } = buildChartRows(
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
    const { rows } = buildChartRows(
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
    const { rows } = buildChartRows(
      [chart({ id: "only", official: true })],
      settings(),
      instruments,
    );
    expect(rows.some((r) => r.highlighted)).toBe(false);
  });
});

describe("downloadCardChart", () => {
  it("returns the picked chart's tiered instruments + difficulty union (canonical order)", () => {
    const { instruments: cardInstruments, difficulty } = downloadCardChart(
      [
        chart({
          instruments: [
            { instrument: "guitar", difficulties: ["hard", "expert"] },
            { instrument: "drums", difficulties: ["easy", "medium"] },
          ],
        }),
      ],
      settings({ instruments: [{ key: "guitar", required: true, difficulties: [] }] }),
      instruments,
    );
    expect(cardInstruments.map((i) => i.key)).toEqual(["guitar", "drums"]);
    expect(cardInstruments.find((i) => i.key === "guitar")?.highlight).toBe("match");
    // per-instrument difficulty + intensity carried through for the popover
    const guitar = cardInstruments.find((i) => i.key === "guitar");
    expect(guitar?.difficulties).toEqual(["hard", "expert"]);
    expect(guitar?.rating).toBe(3); // factory default intensity
    // union across the chart's instruments, ordered easy→expert
    expect(difficulty).toEqual(["easy", "medium", "hard", "expert"]);
  });

  it("is empty when no chart charts the required instrument", () => {
    const res = downloadCardChart(
      [chart({ instruments: [{ instrument: "guitar", difficulties: ["expert"] }] })],
      settings({ instruments: [{ key: "drums", required: true, difficulties: [] }] }), // no chart has drums
      instruments,
    );
    expect(res).toEqual({ instruments: [], difficulty: [] });
  });
});

// The featured-author line only surfaces when the picked chart's PRIMARY author is one of the user's
// preferred authors — otherwise the card stays quiet (undefined).
describe("downloadCardChart — featured author", () => {
  const preferNeversoft = settings({ authorPriority: [{ id: "a1", name: "Neversoft" }] });

  it("surfaces the primary author (+ full credit) when it's a preferred author", () => {
    const { author } = downloadCardChart(
      [chart({ authors: ["Neversoft", "Helper"] })],
      preferNeversoft,
      instruments,
    );
    expect(author).toEqual({ name: "Neversoft", authors: ["Neversoft", "Helper"] });
  });

  it("omits it when the primary author is not preferred", () => {
    const { author } = downloadCardChart(
      [chart({ authors: ["Stranger"] })],
      preferNeversoft,
      instruments,
    );
    expect(author).toBeUndefined();
  });

  it("omits it when a preferred author is only a SECONDARY credit, not the primary", () => {
    const { author } = downloadCardChart(
      [chart({ authors: ["Community", "Neversoft"] })],
      preferNeversoft,
      instruments,
    );
    expect(author).toBeUndefined();
  });

  it("omits it when the user has no preferred authors", () => {
    const { author } = downloadCardChart(
      [chart({ authors: ["Neversoft"] })],
      settings(),
      instruments,
    );
    expect(author).toBeUndefined();
  });
});
