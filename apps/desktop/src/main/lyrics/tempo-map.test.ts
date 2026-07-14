import { describe, expect, it } from "vitest";
import { buildChart } from "./__fixtures__/chart";
import { buildStandardMidi } from "./__fixtures__/midi";
import { parseChartFile } from "./chart-file";
import { parseMidiFile } from "./midi-file";
import {
  chartTempoMap,
  createTempoMap,
  DEFAULT_RESOLUTION,
  DEFAULT_US_PER_QUARTER,
  midiTempoMap,
} from "./tempo-map";

/** What Bridge does: one bpm, one linear formula. Kept here to PROVE the divergence is real. */
const naiveMsToTick = (ms: number, resolution: number, bpm: number): number =>
  Math.round((ms * resolution * bpm) / 60_000);

describe("createTempoMap", () => {
  it("converts at a constant tempo", () => {
    // 120 bpm, 192 ticks per quarter → a quarter note is 500 ms → 0.384 ticks/ms.
    const map = createTempoMap(192, [{ tick: 0, usPerQuarter: 500_000 }]);

    expect(map.msToTick(0)).toBe(0);
    expect(map.msToTick(500)).toBe(192);
    expect(map.msToTick(10_000)).toBe(3_840);
    expect(map.tickToMs(3_840)).toBe(10_000);
  });

  it("walks the segments cumulatively across a mid-song tempo change", () => {
    // 120 bpm until tick 3840 (= 10 s), then 240 bpm.
    const map = createTempoMap(192, [
      { tick: 0, usPerQuarter: 500_000 },
      { tick: 3_840, usPerQuarter: 250_000 },
    ]);

    // Before the change, both models agree.
    expect(map.msToTick(5_000)).toBe(1_920);
    expect(naiveMsToTick(5_000, 192, 120)).toBe(1_920);

    // The change lands exactly on its own tick.
    expect(map.msToTick(10_000)).toBe(3_840);

    // AFTER the change the ticks run twice as fast: 5 s more = 3840 more ticks.
    expect(map.msToTick(15_000)).toBe(7_680);
    // A single-bpm conversion (Bridge) puts that lyric 1920 ticks — 5 s of music — early.
    expect(naiveMsToTick(15_000, 192, 120)).toBe(5_760);

    // …and the error keeps growing with the song.
    expect(map.msToTick(30_000)).toBe(19_200);
    expect(naiveMsToTick(30_000, 192, 120)).toBe(11_520);
  });

  it("handles several tempo changes", () => {
    // 120 bpm for 10 s (3840 ticks) → 60 bpm for 10 s (1920 ticks) → 240 bpm.
    const map = createTempoMap(192, [
      { tick: 0, usPerQuarter: 500_000 },
      { tick: 3_840, usPerQuarter: 1_000_000 },
      { tick: 5_760, usPerQuarter: 250_000 },
    ]);

    expect(map.msToTick(10_000)).toBe(3_840);
    expect(map.msToTick(15_000)).toBe(4_800);
    expect(map.msToTick(20_000)).toBe(5_760);
    // 5 s past the last change at 240 bpm = 3840 ticks.
    expect(map.msToTick(25_000)).toBe(9_600);
    expect(map.tickToMs(9_600)).toBe(25_000);
  });

  it("round-trips ms → tick → ms across changes", () => {
    const map = createTempoMap(480, [
      { tick: 0, usPerQuarter: 500_000 },
      { tick: 9_600, usPerQuarter: 250_000 },
      { tick: 19_200, usPerQuarter: 750_000 },
    ]);

    for (const ms of [0, 1_234, 9_999, 10_000, 12_500, 30_000, 120_000]) {
      expect(map.tickToMs(map.msToTick(ms))).toBeCloseTo(ms, 0);
    }
  });

  it("assumes 120 bpm before the first tempo event when it is not at tick 0", () => {
    const map = createTempoMap(192, [{ tick: 384, usPerQuarter: 250_000 }]);

    expect(map.events[0]).toEqual({ tick: 0, usPerQuarter: DEFAULT_US_PER_QUARTER });
    expect(map.msToTick(1_000)).toBe(384); // 1 s at 120 bpm
    expect(map.msToTick(1_250)).toBe(576); // then 250 ms at 240 bpm
  });

  it("normalizes: sorts, drops nonsense, and lets the last event at a tick win", () => {
    const map = createTempoMap(192, [
      { tick: 3_840, usPerQuarter: 300_000 },
      { tick: 3_840, usPerQuarter: 250_000 },
      { tick: 0, usPerQuarter: 500_000 },
      { tick: -10, usPerQuarter: 100_000 },
      { tick: 100, usPerQuarter: 0 },
    ]);

    expect(map.events).toEqual([
      { tick: 0, usPerQuarter: 500_000 },
      { tick: 3_840, usPerQuarter: 250_000 },
    ]);
  });

  it("clamps a negative time to tick 0", () => {
    const map = createTempoMap(192, []);

    expect(map.msToTick(-500)).toBe(0);
    expect(map.tickToMs(-10)).toBe(0);
  });

  it("rejects a non-positive resolution", () => {
    expect(() => createTempoMap(0, [])).toThrow(RangeError);
    expect(() => createTempoMap(-192, [])).toThrow(RangeError);
  });
});

describe("chartTempoMap", () => {
  it("reads Resolution from [Song] and every B event from [SyncTrack]", () => {
    const map = chartTempoMap(
      parseChartFile(
        buildChart({
          resolution: 192,
          tempos: [
            [0, 120_000],
            [3_840, 240_000],
          ],
        }),
      ),
    );

    expect(map.resolution).toBe(192);
    expect(map.events).toEqual([
      { tick: 0, usPerQuarter: 500_000 },
      { tick: 3_840, usPerQuarter: 250_000 },
    ]);
    expect(map.msToTick(15_000)).toBe(7_680);
  });

  it("supports a fractional bpm (B stores bpm × 1000)", () => {
    const map = chartTempoMap(parseChartFile(buildChart({ tempos: [[0, 140_500]] })));

    expect(map.events[0].usPerQuarter).toBeCloseTo(60_000_000 / 140.5, 6);
  });

  it("falls back to 192 / 120 bpm when the chart declares neither", () => {
    const map = chartTempoMap(parseChartFile('[Song]\n{\n  Name = "x"\n}\n'));

    expect(map.resolution).toBe(DEFAULT_RESOLUTION);
    expect(map.events).toEqual([{ tick: 0, usPerQuarter: DEFAULT_US_PER_QUARTER }]);
  });

  it("ignores time-signature and anchor events", () => {
    const chart = [
      "[Song]",
      "{",
      "  Resolution = 192",
      "}",
      "[SyncTrack]",
      "{",
      "  0 = TS 4",
      "  0 = B 120000",
      "  1920 = A 1000000",
      "}",
      "",
    ].join("\n");

    expect(chartTempoMap(parseChartFile(chart)).events).toHaveLength(1);
  });
});

describe("midiTempoMap", () => {
  it("reads the division and every FF 51 tempo event", () => {
    const map = midiTempoMap(
      parseMidiFile(
        buildStandardMidi([
          [0, 500_000],
          [9_600, 250_000],
        ]),
      ),
    );

    expect(map.resolution).toBe(480);
    expect(map.events).toEqual([
      { tick: 0, usPerQuarter: 500_000 },
      { tick: 9_600, usPerQuarter: 250_000 },
    ]);
    // 10 s at 120 bpm = 9600 ticks, then 5 s at 240 bpm = 9600 more.
    expect(map.msToTick(15_000)).toBe(19_200);
    expect(naiveMsToTick(15_000, 480, 120)).toBe(14_400);
  });

  it("defaults to 120 bpm when the file carries no tempo event", () => {
    const map = midiTempoMap(parseMidiFile(buildStandardMidi([])));

    expect(map.events).toEqual([{ tick: 0, usPerQuarter: DEFAULT_US_PER_QUARTER }]);
    expect(map.msToTick(1_000)).toBe(960); // 480 ticks/quarter, 2 quarters per second
  });
});
