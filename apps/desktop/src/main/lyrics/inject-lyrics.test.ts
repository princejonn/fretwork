import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildChart } from "./__fixtures__/chart";
import { buildStandardMidi } from "./__fixtures__/midi";
import { findSection, parseChartFile } from "./chart-file";
import { injectLyrics } from "./inject-lyrics";
import { VOCALS_TRACK_NAME } from "./inject-midi";
import { parseMidiFile, readTrackEvents, readTrackName } from "./midi-file";

/** Invented placeholder lyrics — one line per second. */
const LRC = ["[ar:Fixture Artist]", "[00:01.00]alpha beta", "[00:02.00]gamma"].join("\n");

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "fretwork-lyrics-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

const chartEvents = async (name = "notes.chart"): Promise<string[]> =>
  findSection(parseChartFile(await readFile(join(folder, name), "utf8")), "Events")
    ?.lines ?? [];

const hasVocals = async (name = "notes.mid"): Promise<boolean> =>
  parseMidiFile(await readFile(join(folder, name)))
    .chunks.filter((chunk) => chunk.type === "MTrk")
    .some((chunk) => readTrackName(readTrackEvents(chunk.data)) === VOCALS_TRACK_NAME);

describe("injectLyrics", () => {
  it("injects into notes.chart", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result.status).toBe("injected");
    expect(result.lineCount).toBe(2);
    expect(result.injected).toEqual([
      { path: join(folder, "notes.chart"), target: "chart" },
    ]);
    expect(result.failures).toEqual([]);
    expect(await chartEvents()).toEqual([
      '  384 = E "phrase_start"',
      '  384 = E "lyric alpha beta"',
      '  768 = E "lyric gamma"',
      '  1920 = E "phrase_end"',
    ]);
  });

  it("injects into notes.mid when there is no .chart", async () => {
    await writeFile(join(folder, "notes.mid"), buildStandardMidi());

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result.status).toBe("injected");
    expect(result.injected).toEqual([
      { path: join(folder, "notes.mid"), target: "midi" },
    ]);
    expect(await hasVocals()).toBe(true);
  });

  it("injects into BOTH when the folder carries a .chart and a .mid", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());
    await writeFile(join(folder, "notes.mid"), buildStandardMidi());

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result.status).toBe("injected");
    expect(result.injected.map((file) => file.target)).toEqual(["chart", "midi"]);
    expect(await chartEvents()).toContain('  384 = E "lyric alpha beta"');
    expect(await hasVocals()).toBe(true);
  });

  it("matches the chart file case-insensitively", async () => {
    await writeFile(join(folder, "NOTES.CHART"), buildChart());

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result.status).toBe("injected");
    expect(await chartEvents("NOTES.CHART")).toContain('  384 = E "lyric alpha beta"');
  });

  it("applies offsetMs — positive moves the lyrics later", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());

    // +1000 ms at 120 bpm / 192 res = 384 ticks later.
    await injectLyrics({ folder, lrc: LRC, offsetMs: 1_000 });

    expect(await chartEvents()).toContain('  768 = E "lyric alpha beta"');
  });

  it("is idempotent — re-injecting rewrites, never duplicates", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());
    await writeFile(join(folder, "notes.mid"), buildStandardMidi());

    await injectLyrics({ folder, lrc: LRC });
    const chart = await readFile(join(folder, "notes.chart"), "utf8");
    const midi = await readFile(join(folder, "notes.mid"));

    await injectLyrics({ folder, lrc: LRC });

    expect(await readFile(join(folder, "notes.chart"), "utf8")).toBe(chart);
    expect(await readFile(join(folder, "notes.mid"))).toEqual(midi);
  });

  it("reports no-chart-file for a folder with neither, and writes nothing", async () => {
    await writeFile(join(folder, "song.ini"), "[song]\nname = Fixture\n");

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result).toEqual({
      status: "no-chart-file",
      lineCount: 2,
      injected: [],
      failures: [],
    });
    expect(await readdir(folder)).toEqual(["song.ini"]);
  });

  it("reports no-lyrics for an LRC with no timed lines, without touching the chart", async () => {
    const original = buildChart();
    await writeFile(join(folder, "notes.chart"), original);

    const result = await injectLyrics({
      folder,
      lrc: "[ar:Fixture Artist]\nnot timed\n",
    });

    expect(result.status).toBe("no-lyrics");
    expect(result.lineCount).toBe(0);
    expect(await readFile(join(folder, "notes.chart"), "utf8")).toBe(original);
  });

  it("reports failed (never throws) for a missing folder", async () => {
    const missing = join(folder, "does-not-exist");

    const result = await injectLyrics({ folder: missing, lrc: LRC });

    expect(result.status).toBe("failed");
    expect(result.injected).toEqual([]);
    expect(result.failures[0].path).toBe(missing);
    expect(result.failures[0].message).toMatch(/ENOENT/);
  });

  it("reports failed for a corrupt MIDI, leaving no temp file behind", async () => {
    await writeFile(join(folder, "notes.mid"), Buffer.from("MThX definitely not midi"));

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result.status).toBe("failed");
    expect(result.failures).toEqual([
      {
        path: join(folder, "notes.mid"),
        message: "not a MIDI file (missing MThd header)",
      },
    ]);
    expect(await readdir(folder)).toEqual(["notes.mid"]);
  });

  it("reports partial when the chart takes the lyrics but the MIDI is corrupt", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());
    await writeFile(join(folder, "notes.mid"), Buffer.from("MThX definitely not midi"));

    const result = await injectLyrics({ folder, lrc: LRC });

    expect(result.status).toBe("partial");
    expect(result.injected).toEqual([
      { path: join(folder, "notes.chart"), target: "chart" },
    ]);
    expect(result.failures.map((failure) => failure.path)).toEqual([
      join(folder, "notes.mid"),
    ]);
    expect(await chartEvents()).toContain('  384 = E "lyric alpha beta"');
  });
});
