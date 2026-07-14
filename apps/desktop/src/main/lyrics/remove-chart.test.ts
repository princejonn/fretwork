import { describe, expect, it } from "vitest";
import { buildChart } from "./__fixtures__/chart";
import { findSection, parseChartFile } from "./chart-file";
import { injectChartLyrics } from "./inject-chart";
import { removeChartLyrics } from "./remove-chart";

/** Invented placeholder lyrics. */
const lines = [
  { time: 1_000, text: "alpha beta" },
  { time: 2_000, text: "gamma" },
];

const events = (content: string): string[] =>
  findSection(parseChartFile(content), "Events")?.lines ?? [];

describe("removeChartLyrics", () => {
  it("strips the lyric and phrase events an injection added, restoring the file byte-for-byte", () => {
    // No `[Events]` section at all — the shape injection has to CREATE one for, so the undo has to drop
    // it again to land back on the original file (and its original md5).
    const original = buildChart();
    const injected = injectChartLyrics(original, lines);
    expect(events(injected)).toEqual([
      '  384 = E "phrase_start"',
      '  384 = E "lyric alpha beta"',
      '  768 = E "lyric gamma"',
      '  1920 = E "phrase_end"',
    ]);

    const removal = removeChartLyrics(injected);

    expect(removal.status).toBe("removed");
    if (removal.status !== "removed") throw new Error("unreachable");
    expect(removal.content).toBe(original);
  });

  it("drops an [Events] section the strip leaves empty", () => {
    const removal = removeChartLyrics(
      buildChart({ events: ['  0 = E "phrase_start"', '  0 = E "lyric alpha"'] }),
    );

    if (removal.status !== "removed") throw new Error(`unexpected ${removal.status}`);
    expect(removal.content).not.toContain("[Events]");
    expect(removal.content).toContain("[SyncTrack]");
    expect(removal.content).toContain("[ExpertSingle]");
  });

  it("preserves every other [Events] entry, verbatim", () => {
    const kept = [
      '  0 = E "section Intro"',
      "  192 = E solo",
      "  ; a comment, not an event line",
      '  960 = E "section Chorus"',
    ];

    const removal = removeChartLyrics(
      injectChartLyrics(buildChart({ events: kept }), lines),
    );

    if (removal.status !== "removed") throw new Error(`unexpected ${removal.status}`);
    expect(events(removal.content)).toEqual([
      // The comment is kept above the events (that is where injection parks it) — the events themselves
      // keep their text and their ticks.
      "  ; a comment, not an event line",
      '  0 = E "section Intro"',
      "  192 = E solo",
      '  960 = E "section Chorus"',
    ]);
  });

  it("strips unquoted lyric events too", () => {
    const content = buildChart({
      events: [
        "  0 = E phrase_start",
        "  0 = E lyric alpha",
        '  100 = E "section Intro"',
      ],
    });

    const removal = removeChartLyrics(content);

    if (removal.status !== "removed") throw new Error(`unexpected ${removal.status}`);
    expect(events(removal.content)).toEqual(['  100 = E "section Intro"']);
  });

  it("reports no-lyrics — and rewrites NOTHING — for a chart with no lyric events", () => {
    expect(
      removeChartLyrics(buildChart({ events: ['  0 = E "section Intro"'] })),
    ).toEqual({
      status: "no-lyrics",
    });
  });

  it("reports no-lyrics for a chart with no [Events] section at all", () => {
    expect(removeChartLyrics(buildChart())).toEqual({ status: "no-lyrics" });
  });

  it("is idempotent — removing twice is a no-op", () => {
    const removal = removeChartLyrics(
      injectChartLyrics(buildChart({ events: ['  0 = E "section Intro"'] }), lines),
    );

    if (removal.status !== "removed") throw new Error(`unexpected ${removal.status}`);
    expect(removeChartLyrics(removal.content).status).toBe("no-lyrics");
  });
});
