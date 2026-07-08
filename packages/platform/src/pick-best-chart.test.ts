import type { SongChart } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { pickBestChart, satisfiesRequired } from "./pick-best-chart";
import type { Settings } from "./settings-store";

// Instruments default to charting all four difficulty tiers, so tests that don't care about
// difficulty stay terse; a test passes `difficulties` (or `rating`) only when it matters.
type InstrumentOver = {
  instrument: string;
  rating?: number | null;
  difficulties?: string[];
};
type ChartOver = Omit<Partial<SongChart>, "instruments"> & {
  instruments?: InstrumentOver[];
};

const chart = (over: ChartOver = {}): SongChart => {
  const instruments = (over.instruments ?? [{ instrument: "guitar" }]).map((i) => ({
    instrument: i.instrument,
    rating: i.rating ?? 3,
    difficulties: i.difficulties ?? ["easy", "medium", "hard", "expert"],
  }));
  return {
    id: "c",
    authors: [],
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
  requiredDifficulties: [],
  ...over,
});

describe("satisfiesRequired", () => {
  it("needs every required instrument (AND)", () => {
    const s = settings({
      instruments: [
        { key: "guitar", required: true },
        { key: "drums", required: true },
      ],
    });
    expect(
      satisfiesRequired(
        chart({
          instruments: [
            { instrument: "guitar", rating: 1 },
            { instrument: "drums", rating: 1 },
          ],
        }),
        s,
      ),
    ).toBe(true);
    expect(
      satisfiesRequired(chart({ instruments: [{ instrument: "guitar", rating: 1 }] }), s),
    ).toBe(false);
  });

  it("requires each required difficulty on every required instrument", () => {
    const s = settings({
      instruments: [{ key: "guitar", required: true }],
      requiredDifficulties: ["hard"],
    });
    // guitar charts hard → ok
    expect(
      satisfiesRequired(
        chart({
          instruments: [{ instrument: "guitar", difficulties: ["hard", "expert"] }],
        }),
        s,
      ),
    ).toBe(true);
    // guitar is expert-only → the required "hard" isn't reachable → excluded
    expect(
      satisfiesRequired(
        chart({ instruments: [{ instrument: "guitar", difficulties: ["expert"] }] }),
        s,
      ),
    ).toBe(false);
    // guitar only easy/medium → still no hard → excluded
    expect(
      satisfiesRequired(
        chart({
          instruments: [{ instrument: "guitar", difficulties: ["easy", "medium"] }],
        }),
        s,
      ),
    ).toBe(false);
  });

  it("checks the difficulty on the required instrument, not some other instrument", () => {
    const s = settings({
      instruments: [{ key: "guitar", required: true }],
      requiredDifficulties: ["hard"],
    });
    // drums has hard but the required instrument (guitar) is expert-only → excluded
    expect(
      satisfiesRequired(
        chart({
          instruments: [
            { instrument: "guitar", difficulties: ["expert"] },
            { instrument: "drums", difficulties: ["easy", "medium", "hard", "expert"] },
          ],
        }),
        s,
      ),
    ).toBe(false);
  });

  it("is a no-op difficulty filter when no instrument is required", () => {
    const s = settings({ requiredDifficulties: ["hard"] }); // no required instruments
    expect(
      satisfiesRequired(
        chart({ instruments: [{ instrument: "guitar", difficulties: ["expert"] }] }),
        s,
      ),
    ).toBe(true);
  });
});

describe("pickBestChart", () => {
  it("returns null when nothing charts the required instrument", () => {
    expect(
      pickBestChart(
        [chart({ instruments: [{ instrument: "guitar", rating: 1 }] })],
        settings({ instruments: [{ key: "drums", required: true }] }),
      ),
    ).toBeNull();
  });

  it("a required author (ANY) wins over a higher-priority non-required author", () => {
    const best = pickBestChart(
      [
        chart({ id: "priority", authors: ["Neversoft"] }), // higher up the priority list
        chart({ id: "required", authors: ["Harmonix"] }), // required → wins regardless
      ],
      settings({
        authorPriority: [
          { id: "a1", name: "Neversoft" },
          { id: "a2", name: "Harmonix", required: true },
        ],
      }),
    );
    expect(best?.id).toBe("required");
  });

  it("prefers the highest-priority author over an official chart", () => {
    const best = pickBestChart(
      [
        chart({ id: "official", official: true, authors: ["Nobody"] }),
        chart({ id: "top", official: false, authors: ["Neversoft"] }),
      ],
      settings({ authorPriority: [{ id: "a1", name: "Neversoft" }] }),
    );
    expect(best?.id).toBe("top");
  });

  it("only counts a priority author when they are the primary (position 0)", () => {
    const priority = settings({ authorPriority: [{ id: "a1", name: "Neversoft" }] });
    // primary-Neversoft beats a chart that merely credits Neversoft as a secondary author
    const best = pickBestChart(
      [
        chart({ id: "credit", authors: ["Community", "Neversoft"] }),
        chart({ id: "primary", authors: ["Neversoft"] }),
      ],
      priority,
    );
    expect(best?.id).toBe("primary");

    // a secondary community credit gives no author advantage over a plain official chart
    const overOfficial = pickBestChart(
      [
        chart({ id: "credit", authors: ["Community", "Neversoft"], official: false }),
        chart({ id: "official", authors: ["Studio"], official: true }),
      ],
      priority,
    );
    expect(overOfficial?.id).toBe("official");
  });

  it("gives a credited OFFICIAL priority author weight — below the primary author", () => {
    const priority = settings({
      authorPriority: [{ id: "a1", name: "Neversoft", official: true }],
    });
    // a credited official priority author (secondary) edges ahead of an unrelated official chart
    const credited = pickBestChart(
      [
        chart({ id: "unrelated", authors: ["Studio"], official: true }),
        chart({ id: "credit", authors: ["Beenox", "Neversoft"], official: true }),
      ],
      priority,
    );
    expect(credited?.id).toBe("credit");

    // …but it never overrides a chart whose PRIMARY author is that priority author
    const primaryWins = pickBestChart(
      [
        chart({ id: "credit", authors: ["Beenox", "Neversoft"], official: true }),
        chart({ id: "primary", authors: ["Neversoft"], official: true }),
      ],
      priority,
    );
    expect(primaryWins?.id).toBe("primary");
  });

  it("prefers wider coverage of wanted instruments over official", () => {
    const best = pickBestChart(
      [
        chart({
          id: "official",
          official: true,
          instruments: [{ instrument: "guitar", rating: 1 }],
        }),
        chart({
          id: "covers",
          official: false,
          instruments: [
            { instrument: "guitar", rating: 1 },
            { instrument: "bass", rating: 1 },
          ],
        }),
      ],
      settings({
        instruments: [
          { key: "guitar", required: false },
          { key: "bass", required: false },
        ],
      }),
    );
    expect(best?.id).toBe("covers");
  });

  it("falls back to official, then fewest errors", () => {
    const official = pickBestChart(
      [chart({ id: "plain" }), chart({ id: "off", official: true })],
      settings(),
    );
    expect(official?.id).toBe("off");

    const cleanest = pickBestChart(
      [
        chart({
          id: "dirty",
          issues: [
            { code: "x", count: 5, severity: "error", group: "note", sample: null },
          ],
        }),
        chart({ id: "clean", issues: [] }),
      ],
      settings(),
    );
    expect(cleanest?.id).toBe("clean");
  });

  it("keeps the earlier chart on a full tie", () => {
    const best = pickBestChart(
      [chart({ id: "first" }), chart({ id: "second" })],
      settings(),
    );
    expect(best?.id).toBe("first");
  });
});
