import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildChart } from "./__fixtures__/chart";
import {
  buildMidi,
  buildStandardMidi,
  buildTrack,
  noteOff,
  noteOn,
  trackName,
  type FixtureEvent,
} from "./__fixtures__/midi";
import { CHART_EVENT_LINE, findSection, parseChartFile } from "./chart-file";
import { injectLyrics } from "./inject-lyrics";
import { PHRASE_NOTE, VOCALS_TRACK_NAME } from "./inject-midi";
import { removeLyrics } from "./remove-lyrics";

/** Invented placeholder lyrics — one line per second. */
const LRC = ["[ar:Fixture Artist]", "[00:01.00]alpha beta", "[00:02.00]gamma"].join("\n");

/** 120 bpm at resolution 192 → 384 ticks per second: a +1000 ms offset is +384 ticks. */
const TICKS_PER_SECOND = 384;

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "fretwork-remove-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

const chartEvents = async (name = "notes.chart"): Promise<string[]> =>
  findSection(parseChartFile(await readFile(join(folder, name), "utf8")), "Events")
    ?.lines ?? [];

/** A charter's OWN vocals chart: a real melody (many distinct pitches) under phrase markers. */
const chartedVocalsMidi = (): Buffer => {
  const melody = [62, 64, 65, 67, 69];
  const events: FixtureEvent[] = [
    { delta: 0, bytes: trackName(VOCALS_TRACK_NAME) },
    { delta: 0, bytes: noteOn(PHRASE_NOTE) },
  ];
  for (const pitch of melody) {
    events.push(
      { delta: 0, bytes: noteOn(pitch) },
      { delta: 120, bytes: noteOff(pitch) },
    );
  }
  events.push({ delta: 0, bytes: noteOff(PHRASE_NOTE) });

  return buildMidi({
    tracks: [buildTrack([{ delta: 0, bytes: trackName("tempo") }]), buildTrack(events)],
  });
};

describe("removeLyrics", () => {
  it("removes the lyrics we injected — the notes files go back to byte-identical", async () => {
    const chart = buildChart();
    const midi = buildStandardMidi();
    await writeFile(join(folder, "notes.chart"), chart);
    await writeFile(join(folder, "notes.mid"), midi);

    await injectLyrics({ folder, lrc: LRC });
    const result = await removeLyrics({ folder });

    expect(result.status).toBe("removed");
    expect(result.removed.map((file) => file.target)).toEqual(["chart", "midi"]);
    expect(result.failures).toEqual([]);
    expect(await readFile(join(folder, "notes.chart"), "utf8")).toBe(chart);
    expect(await readFile(join(folder, "notes.mid"))).toEqual(midi);
  });

  it("REFUSES a chart whose PART VOCALS is a real melody — the charter's own", async () => {
    const midi = chartedVocalsMidi();
    await writeFile(join(folder, "notes.mid"), midi);

    const result = await removeLyrics({ folder });

    expect(result).toEqual({ status: "not-ours", removed: [], failures: [] });
    expect(await readFile(join(folder, "notes.mid"))).toEqual(midi);
  });

  it("REFUSES the whole folder on a charted melody — the .chart is not touched either", async () => {
    // The `.chart` alone can't tell our lyrics from a charter's, so the strongest evidence in the folder
    // — the MIDI's melodic vocals track — vetoes everything.
    const chart = buildChart({
      events: ['  0 = E "phrase_start"', '  0 = E "lyric alpha"'],
    });
    const midi = chartedVocalsMidi();
    await writeFile(join(folder, "notes.chart"), chart);
    await writeFile(join(folder, "notes.mid"), midi);

    const result = await removeLyrics({ folder });

    expect(result.status).toBe("not-ours");
    expect(result.removed).toEqual([]);
    expect(await readFile(join(folder, "notes.chart"), "utf8")).toBe(chart);
    expect(await readFile(join(folder, "notes.mid"))).toEqual(midi);
    expect(await readdir(folder)).toEqual(["notes.chart", "notes.mid"]);
  });

  it("strips only lyric/phrase events from [Events], preserving the rest", async () => {
    await writeFile(
      join(folder, "notes.chart"),
      buildChart({ events: ['  0 = E "section Intro"', '  960 = E "section Chorus"'] }),
    );

    await injectLyrics({ folder, lrc: LRC });
    expect(await chartEvents()).toContain('  384 = E "lyric alpha beta"');

    const result = await removeLyrics({ folder });

    expect(result.status).toBe("removed");
    expect(await chartEvents()).toEqual([
      '  0 = E "section Intro"',
      '  960 = E "section Chorus"',
    ]);
  });

  it("re-injecting with an offsetMs shifts every lyric by exactly that amount", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());

    await injectLyrics({ folder, lrc: LRC });
    const before = await chartEvents();

    // The fix workflow: undo the misaligned lyrics, then write them again nudged later.
    expect((await removeLyrics({ folder })).status).toBe("removed");
    await injectLyrics({ folder, lrc: LRC, offsetMs: 1_000 });
    const after = await chartEvents();

    const parse = (line: string): { tick: number; body: string } => {
      const match = CHART_EVENT_LINE.exec(line);
      if (!match) throw new Error(`not an event line: ${line}`);
      return { tick: Number(match[1]), body: match[2] };
    };

    expect(after).toHaveLength(before.length);
    expect(after.map(parse)).toEqual(
      before.map(parse).map((event) => ({
        tick: event.tick + TICKS_PER_SECOND,
        body: event.body,
      })),
    );
  });

  it("reports no-lyrics for a chart that carries none, writing nothing", async () => {
    const chart = buildChart();
    const midi = buildStandardMidi();
    await writeFile(join(folder, "notes.chart"), chart);
    await writeFile(join(folder, "notes.mid"), midi);

    const result = await removeLyrics({ folder });

    expect(result).toEqual({ status: "no-lyrics", removed: [], failures: [] });
    expect(await readFile(join(folder, "notes.chart"), "utf8")).toBe(chart);
    expect(await readFile(join(folder, "notes.mid"))).toEqual(midi);
  });

  it("is idempotent — a second removal reports no-lyrics and rewrites nothing", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());
    await injectLyrics({ folder, lrc: LRC });
    await removeLyrics({ folder });
    const cleaned = await readFile(join(folder, "notes.chart"), "utf8");

    const result = await removeLyrics({ folder });

    expect(result.status).toBe("no-lyrics");
    expect(await readFile(join(folder, "notes.chart"), "utf8")).toBe(cleaned);
  });

  it("matches the chart file case-insensitively", async () => {
    await writeFile(join(folder, "NOTES.CHART"), buildChart());

    await injectLyrics({ folder, lrc: LRC });
    const result = await removeLyrics({ folder });

    expect(result.status).toBe("removed");
    expect(result.removed).toEqual([
      { path: join(folder, "NOTES.CHART"), target: "chart" },
    ]);
    expect(await chartEvents("NOTES.CHART")).toEqual([]);
  });

  it("reports no-chart-file for a folder with neither, and writes nothing", async () => {
    await writeFile(join(folder, "song.ini"), "[song]\nname = Fixture\n");

    const result = await removeLyrics({ folder });

    expect(result).toEqual({ status: "no-chart-file", removed: [], failures: [] });
    expect(await readdir(folder)).toEqual(["song.ini"]);
  });

  it("reports failed (never throws) for a missing folder", async () => {
    const missing = join(folder, "does-not-exist");

    const result = await removeLyrics({ folder: missing });

    expect(result.status).toBe("failed");
    expect(result.removed).toEqual([]);
    expect(result.failures[0].path).toBe(missing);
    expect(result.failures[0].message).toMatch(/ENOENT/);
  });

  it("reports failed for a corrupt MIDI, leaving no temp file behind", async () => {
    await writeFile(join(folder, "notes.mid"), Buffer.from("MThX definitely not midi"));

    const result = await removeLyrics({ folder });

    expect(result.status).toBe("failed");
    expect(result.failures).toEqual([
      {
        path: join(folder, "notes.mid"),
        message: "not a MIDI file (missing MThd header)",
      },
    ]);
    expect(await readdir(folder)).toEqual(["notes.mid"]);
  });

  it("reports partial when the chart is cleaned but the MIDI is corrupt", async () => {
    await writeFile(join(folder, "notes.chart"), buildChart());
    await injectLyrics({ folder, lrc: LRC });
    await writeFile(join(folder, "notes.mid"), Buffer.from("MThX definitely not midi"));

    const result = await removeLyrics({ folder });

    expect(result.status).toBe("partial");
    expect(result.removed).toEqual([
      { path: join(folder, "notes.chart"), target: "chart" },
    ]);
    expect(result.failures.map((failure) => failure.path)).toEqual([
      join(folder, "notes.mid"),
    ]);
    expect(await chartEvents()).toEqual([]);
  });
});
