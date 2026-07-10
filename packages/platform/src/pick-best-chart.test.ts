import type { SongChart } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { pickBestChart, satisfiesRequired } from "./pick-best-chart";
import type { InstrumentPref, Settings } from "./settings-store";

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

// Build an InstrumentPref with its nested (ordered) difficulty prefs concisely.
const inst = (
  key: string,
  required = false,
  difficulties: Array<{ key: string; required?: boolean }> = [],
): InstrumentPref => ({
  key,
  required,
  difficulties: difficulties.map((d) => ({ key: d.key, required: d.required ?? false })),
});

const settings = (over: Partial<Settings> = {}): Settings => ({
  instruments: [],
  authorPriority: [],
  showAllInBrowse: false,
  ...over,
});

describe("satisfiesRequired", () => {
  it("needs every required instrument (AND)", () => {
    const s = settings({ instruments: [inst("guitar", true), inst("drums", true)] });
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

  it("does NOT drop a chart for lacking a PREFERRED tier (soft, not a filter)", () => {
    // guitar required; 'hard' is a preferred (non-required) tier under it.
    const s = settings({ instruments: [inst("guitar", true, [{ key: "hard" }])] });
    expect(
      satisfiesRequired(
        chart({ instruments: [{ instrument: "guitar", difficulties: ["expert"] }] }),
        s,
      ),
    ).toBe(true);
  });

  it("DROPS a chart whose required instrument lacks a required tier", () => {
    const s = settings({
      instruments: [inst("guitar", true, [{ key: "hard", required: true }])],
    });
    // guitar charts only expert → no required 'hard' tier → dropped.
    expect(
      satisfiesRequired(
        chart({ instruments: [{ instrument: "guitar", difficulties: ["expert"] }] }),
        s,
      ),
    ).toBe(false);
    // guitar that DOES chart 'hard' qualifies.
    expect(
      satisfiesRequired(
        chart({
          instruments: [{ instrument: "guitar", difficulties: ["hard", "expert"] }],
        }),
        s,
      ),
    ).toBe(true);
  });

  it("required tiers under one instrument are an AND (every one must be charted on it)", () => {
    const s = settings({
      instruments: [
        inst("guitar", true, [
          { key: "hard", required: true },
          { key: "expert", required: true },
        ]),
      ],
    });
    // guitar charts only expert → missing required 'hard' → dropped.
    expect(
      satisfiesRequired(
        chart({ instruments: [{ instrument: "guitar", difficulties: ["expert"] }] }),
        s,
      ),
    ).toBe(false);
    // guitar charts both hard AND expert → qualifies.
    expect(
      satisfiesRequired(
        chart({
          instruments: [{ instrument: "guitar", difficulties: ["hard", "expert"] }],
        }),
        s,
      ),
    ).toBe(true);
  });

  it("a required tier bites only on its OWN instrument", () => {
    // guitar requires expert; drums requires nothing.
    const s = settings({
      instruments: [
        inst("guitar", true, [{ key: "expert", required: true }]),
        inst("drums", true),
      ],
    });
    // guitar=expert, drums=hard → guitar's required tier holds, drums has none → candidate.
    expect(
      satisfiesRequired(
        chart({
          instruments: [
            { instrument: "guitar", difficulties: ["expert"] },
            { instrument: "drums", difficulties: ["hard"] },
          ],
        }),
        s,
      ),
    ).toBe(true);
    // guitar=hard (no expert) → guitar's required tier fails → dropped.
    expect(
      satisfiesRequired(
        chart({
          instruments: [
            { instrument: "guitar", difficulties: ["hard"] },
            { instrument: "drums", difficulties: ["hard"] },
          ],
        }),
        s,
      ),
    ).toBe(false);
  });

  it("a required tier on a NON-required instrument does not gate candidacy", () => {
    // guitar NOT required, but expert is marked required under it — no candidacy effect.
    const s = settings({
      instruments: [inst("guitar", false, [{ key: "expert", required: true }])],
    });
    // A chart without guitar at all is still a candidate (guitar isn't required).
    expect(satisfiesRequired(chart({ instruments: [{ instrument: "drums" }] }), s)).toBe(
      true,
    );
    // A chart whose guitar lacks 'expert' is still a candidate too.
    expect(
      satisfiesRequired(
        chart({ instruments: [{ instrument: "guitar", difficulties: ["hard"] }] }),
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
        settings({ instruments: [inst("drums", true)] }),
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

  it("required author is a HARD filter — null when no chart is by one", () => {
    expect(
      pickBestChart(
        [chart({ authors: ["Stranger"] }), chart({ authors: ["Nobody"] })],
        settings({ authorPriority: [{ id: "a1", name: "Neversoft", required: true }] }),
      ),
    ).toBeNull();
  });

  it("weights coverage heavily — broad coverage beats a higher-priority author (vs the old ladder)", () => {
    // Under the old strict tuple the higher-priority author always won; now the heavy coverage term
    // can overtake a modest author-rank lead.
    const best = pickBestChart(
      [
        chart({
          id: "higherAuthor",
          authors: ["A"],
          instruments: [{ instrument: "guitar" }],
        }),
        chart({
          id: "broaderCover",
          authors: ["B"],
          instruments: [
            { instrument: "guitar" },
            { instrument: "bass" },
            { instrument: "drums" },
          ],
        }),
      ],
      settings({
        authorPriority: [
          { id: "a1", name: "A" },
          { id: "a2", name: "B" },
        ],
        instruments: [inst("guitar"), inst("bass"), inst("drums")],
      }),
    );
    expect(best?.id).toBe("broaderCover");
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

  it("prefers a chart that charts a preferred tier on the required instrument", () => {
    const s = settings({
      instruments: [inst("guitar", true, [{ key: "hard" }])],
    });
    const best = pickBestChart(
      [
        chart({
          id: "expertOnly",
          instruments: [{ instrument: "guitar", difficulties: ["expert"] }],
        }),
        chart({
          id: "hasHard",
          instruments: [{ instrument: "guitar", difficulties: ["hard", "expert"] }],
        }),
      ],
      s,
    );
    expect(best?.id).toBe("hasHard");

    // …but a chart lacking it is still returned when it's the only candidate (soft, not a filter).
    const sole = pickBestChart(
      [
        chart({
          id: "expertOnly",
          instruments: [{ instrument: "guitar", difficulties: ["expert"] }],
        }),
      ],
      s,
    );
    expect(sole?.id).toBe("expertOnly");
  });

  it("averages the preferred-difficulty term across instruments that declare tiers", () => {
    // guitar prefers hard, drums prefers expert. `both` covers each instrument's preferred tier
    // (term = (1+1)/2 = 1); `onlyGuitar` covers guitar's but not drums' ((1+0)/2 = 0.5) → `both` wins.
    const s = settings({
      instruments: [
        inst("guitar", true, [{ key: "hard" }]),
        inst("drums", true, [{ key: "expert" }]),
      ],
    });
    const best = pickBestChart(
      [
        chart({
          id: "both",
          instruments: [
            { instrument: "guitar", difficulties: ["hard"] },
            { instrument: "drums", difficulties: ["expert"] },
          ],
        }),
        chart({
          id: "onlyGuitar",
          instruments: [
            { instrument: "guitar", difficulties: ["hard"] },
            { instrument: "drums", difficulties: ["hard"] },
          ],
        }),
      ],
      s,
    );
    expect(best?.id).toBe("both");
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
      settings({ instruments: [inst("guitar"), inst("bass")] }),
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
