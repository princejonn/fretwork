import { describe, expect, it } from "vitest";
import { buildChart } from "./__fixtures__/chart";
import { findSection, parseChartFile } from "./chart-file";
import { injectChartLyrics } from "./inject-chart";
import type { LyricLine } from "./parse-lrc";

const eventsOf = (chart: string): string[] =>
  findSection(parseChartFile(chart), "Events")?.lines ?? [];

const lines: LyricLine[] = [
  { time: 1_000, text: "alpha" },
  { time: 2_000, text: "beta" },
];

describe("injectChartLyrics", () => {
  it("emits phrase_start / lyric / phrase_end into [Events] at the right ticks", () => {
    // 120 bpm, resolution 192 → 0.384 ticks/ms.
    const chart = injectChartLyrics(buildChart({ events: [] }), lines);

    expect(eventsOf(chart)).toEqual([
      '  384 = E "phrase_start"',
      '  384 = E "lyric alpha"',
      '  768 = E "lyric beta"',
      '  1920 = E "phrase_end"', // last line holds 3 s → 5000 ms → 1920 ticks
    ]);
  });

  it("uses the real tempo map, so a lyric after a tempo change lands on the right tick", () => {
    const chart = buildChart({
      tempos: [
        [0, 120_000],
        [3_840, 240_000], // 240 bpm from 10 s in
      ],
    });
    const injected = injectChartLyrics(chart, [{ time: 15_000, text: "alpha" }]);

    // 10 s at 120 bpm = 3840 ticks, then 5 s at 240 bpm = 3840 more. A single-bpm conversion
    // (Bridge's) would emit 5760 — five seconds of music early.
    expect(eventsOf(injected)).toContain('  7680 = E "lyric alpha"');
    expect(eventsOf(injected)).not.toContain('  5760 = E "lyric alpha"');
  });

  it("creates an [Events] section, after [SyncTrack], when the chart has none", () => {
    const injected = injectChartLyrics(buildChart(), lines);
    const names = parseChartFile(injected)
      .blocks.filter((block) => block.kind === "section")
      .map((block) => block.name);

    expect(names).toEqual(["Song", "SyncTrack", "Events", "ExpertSingle"]);
  });

  it("keeps existing non-lyric events and merges the lyrics in tick order", () => {
    const chart = buildChart({
      events: ['  0 = E "section Intro"', '  2000 = E "section Verse"'],
    });

    expect(eventsOf(injectChartLyrics(chart, lines))).toEqual([
      '  0 = E "section Intro"',
      '  384 = E "phrase_start"',
      '  384 = E "lyric alpha"',
      '  768 = E "lyric beta"',
      '  1920 = E "phrase_end"',
      '  2000 = E "section Verse"',
    ]);
  });

  it("replaces pre-existing lyric and phrase events instead of duplicating them", () => {
    const chart = buildChart({
      events: [
        '  0 = E "section Intro"',
        '  100 = E "phrase_start"',
        '  100 = E "lyric stale"',
        '  200 = E "phrase_end"',
      ],
    });
    const injected = eventsOf(injectChartLyrics(chart, lines));

    expect(injected.some((line) => line.includes("stale"))).toBe(false);
    expect(injected.filter((line) => line.includes("phrase_start"))).toHaveLength(1);
    expect(injected).toContain('  0 = E "section Intro"');
  });

  it("is idempotent — injecting twice yields the same file", () => {
    const once = injectChartLyrics(
      buildChart({ events: ['  0 = E "section Intro"'] }),
      lines,
    );

    expect(injectChartLyrics(once, lines)).toBe(once);
  });

  it("preserves every other section, the line endings and a BOM", () => {
    const original = `﻿${buildChart({ eol: "\r\n" })}`;
    const injected = injectChartLyrics(original, lines);

    expect(injected.startsWith("﻿")).toBe(true);
    expect(injected).toContain("\r\n");
    expect(injected).not.toContain("\n\n");
    expect(findSection(parseChartFile(injected), "ExpertSingle")?.lines).toEqual([
      "  0 = N 0 0",
      "  192 = N 1 0",
    ]);
    expect(findSection(parseChartFile(injected), "Song")?.lines).toContain(
      "  Resolution = 192",
    );
  });

  it("swaps the double quotes a .chart event cannot carry", () => {
    const injected = injectChartLyrics(buildChart(), [{ time: 0, text: 'say "hi" now' }]);

    expect(eventsOf(injected)).toContain(`  0 = E "lyric say 'hi' now"`);
  });

  it("writes an empty [Events] section for no lyrics rather than corrupting the chart", () => {
    const injected = injectChartLyrics(
      buildChart({ events: ['  0 = E "section Intro"'] }),
      [],
    );

    expect(eventsOf(injected)).toEqual(['  0 = E "section Intro"']);
  });

  it("splits distant lines into separate phrases", () => {
    const injected = eventsOf(
      injectChartLyrics(buildChart(), [
        { time: 0, text: "alpha" },
        { time: 10_000, text: "beta" },
      ]),
    );

    expect(injected.filter((line) => line.includes("phrase_start"))).toHaveLength(2);
    expect(injected.filter((line) => line.includes("phrase_end"))).toHaveLength(2);
  });

  it("keeps a non-event line in [Events] (a comment) rather than dropping it", () => {
    const injected = eventsOf(
      injectChartLyrics(buildChart({ events: ["  // hand-written"] }), lines),
    );

    expect(injected[0]).toBe("  // hand-written");
  });
});
