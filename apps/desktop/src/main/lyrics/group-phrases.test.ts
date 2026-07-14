import { describe, expect, it } from "vitest";
import { groupPhrases, lineEndMs } from "./group-phrases";
import type { LyricLine } from "./parse-lrc";

const lines = (...times: number[]): LyricLine[] =>
  times.map((time, i) => ({ time, text: `line-${i}` }));

describe("groupPhrases", () => {
  it("returns no phrases for no lines", () => {
    expect(groupPhrases([])).toEqual([]);
  });

  it("keeps closely spaced lines in one phrase", () => {
    const phrases = groupPhrases(lines(1_000, 3_000, 5_000));

    expect(phrases).toHaveLength(1);
    expect(phrases[0].lines.map((line) => line.time)).toEqual([1_000, 3_000, 5_000]);
    expect(phrases[0].startMs).toBe(1_000);
    // The last line has no successor, so it holds for the full cap.
    expect(phrases[0].endMs).toBe(8_000);
  });

  it("starts a new phrase after a gap longer than gapMs", () => {
    const phrases = groupPhrases(lines(0, 1_000, 5_000, 6_000));

    expect(phrases).toHaveLength(2);
    expect(phrases[0].lines.map((line) => line.time)).toEqual([0, 1_000]);
    // The first phrase ends when its last line's hold runs out — capped at the 3s gap, not the 4s wait.
    expect(phrases[0].endMs).toBe(4_000);
    expect(phrases[1].startMs).toBe(5_000);
    expect(phrases[1].endMs).toBe(9_000);
  });

  it("honours a custom gap and cap", () => {
    const phrases = groupPhrases(lines(0, 1_500), { gapMs: 1_000, maxLineMs: 500 });

    expect(phrases).toHaveLength(2);
    expect(phrases[0].endMs).toBe(500);
    expect(phrases[1].endMs).toBe(2_000);
  });

  it("never ends a phrase where it starts, even on duplicate timestamps", () => {
    const phrases = groupPhrases([
      { time: 1_000, text: "alpha" },
      { time: 1_000, text: "beta" },
    ]);

    expect(phrases).toHaveLength(1);
    expect(phrases[0].endMs).toBeGreaterThan(phrases[0].startMs);
  });

  it("sorts unsorted input before grouping", () => {
    const phrases = groupPhrases([
      { time: 5_000, text: "second" },
      { time: 1_000, text: "first" },
    ]);

    expect(phrases).toHaveLength(2);
    expect(phrases[0].lines[0].text).toBe("first");
    expect(phrases[1].lines[0].text).toBe("second");
  });
});

describe("lineEndMs", () => {
  it("ends a line at the next line's start, and the last at the phrase end", () => {
    const [phrase] = groupPhrases(lines(1_000, 2_000));

    expect(lineEndMs(phrase, 0)).toBe(2_000);
    expect(lineEndMs(phrase, 1)).toBe(phrase.endMs);
  });
});
