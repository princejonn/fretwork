import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findSection, parseChartFile } from "./lyrics/chart-file";
import { buildChart } from "./lyrics/__fixtures__/chart";
import {
  buildMidi,
  buildTrack,
  noteOff,
  noteOn,
  trackName,
  type FixtureEvent,
} from "./lyrics/__fixtures__/midi";
import { PHRASE_NOTE, VOCALS_TRACK_NAME } from "./lyrics/inject-midi";
import { injectLyricsBatch, removeLyricsBatch } from "./lyrics-injector";

/** Invented placeholder lyrics — one line per second. */
const LRC = ["[ar:Fixture Artist]", "[00:01.00]alpha beta", "[00:02.00]gamma"].join("\n");

let root: string;

const chartFolder = async (name: string, file = "notes.chart"): Promise<string> => {
  const dir = join(root, name);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, file), buildChart());
  return dir;
};

const chartEvents = async (dir: string): Promise<string[]> =>
  findSection(parseChartFile(await readFile(join(dir, "notes.chart"), "utf8")), "Events")
    ?.lines ?? [];

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "fretwork-inject-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("injectLyricsBatch", () => {
  it("injects into an installed chart folder", async () => {
    const dir = await chartFolder("One");

    const results = await injectLyricsBatch([{ path: dir, lrc: LRC }]);

    expect(results).toEqual([{ path: dir, injected: true, status: "injected" }]);
    expect(await chartEvents(dir)).toContain('  384 = E "lyric alpha beta"');
  });

  it("returns one result per request, in request order", async () => {
    const dirs = [
      await chartFolder("One"),
      await chartFolder("Two"),
      await chartFolder("Three"),
    ];

    const results = await injectLyricsBatch(dirs.map((path) => ({ path, lrc: LRC })));

    expect(results.map((result) => result.path)).toEqual(dirs);
    expect(results.every((result) => result.injected)).toBe(true);
  });

  it("keeps going when one chart fails — the rest still get their lyrics", async () => {
    const ok = await chartFolder("Ok");
    const missing = join(root, "Gone");
    const empty = join(root, "Empty");
    await mkdir(empty, { recursive: true });

    const results = await injectLyricsBatch([
      { path: missing, lrc: LRC },
      { path: ok, lrc: LRC },
      { path: empty, lrc: LRC },
    ]);

    expect(results[0].injected).toBe(false);
    expect(results[0].status).toBe("failed");
    expect(results[0].message).toMatch(/ENOENT/);
    expect(results[1]).toEqual({ path: ok, injected: true, status: "injected" });
    expect(results[2]).toEqual({
      path: empty,
      injected: false,
      status: "no-chart-file",
      message: undefined,
    });
    expect(await chartEvents(ok)).toContain('  384 = E "lyric alpha beta"');
  });

  it("reports a partial injection (one notes file written, one corrupt) as injected + a message", async () => {
    const dir = await chartFolder("Partial");
    await writeFile(join(dir, "notes.mid"), Buffer.from("MThX definitely not midi"));

    const results = await injectLyricsBatch([{ path: dir, lrc: LRC }]);

    expect(results[0].injected).toBe(true);
    expect(results[0].status).toBe("partial");
    expect(results[0].message).toBe("not a MIDI file (missing MThd header)");
    expect(await chartEvents(dir)).toContain('  384 = E "lyric alpha beta"');
  });

  it("reports no-lyrics for an LRC with no timed lines, writing nothing", async () => {
    const dir = await chartFolder("NoLyrics");
    const original = await readFile(join(dir, "notes.chart"), "utf8");

    const results = await injectLyricsBatch([
      { path: dir, lrc: "[ar:Fixture Artist]\nnot timed\n" },
    ]);

    expect(results[0]).toEqual({
      path: dir,
      injected: false,
      status: "no-lyrics",
      message: undefined,
    });
    expect(await readFile(join(dir, "notes.chart"), "utf8")).toBe(original);
  });

  it("passes offsetMs through to the injection — per chart", async () => {
    const early = await chartFolder("Early");
    const nudged = await chartFolder("Nudged");

    await injectLyricsBatch([
      { path: early, lrc: LRC },
      // +1000 ms at 120 bpm / resolution 192 = 384 ticks later.
      { path: nudged, lrc: LRC, offsetMs: 1_000 },
    ]);

    expect(await chartEvents(early)).toContain('  384 = E "lyric alpha beta"');
    expect(await chartEvents(nudged)).toContain('  768 = E "lyric alpha beta"');
  });

  it("returns no results for an empty batch", async () => {
    expect(await injectLyricsBatch([])).toEqual([]);
  });
});

/** A charter's OWN vocals chart: a real melody, which removal must never delete. */
const chartedVocalsMidi = (): Buffer => {
  const events: FixtureEvent[] = [
    { delta: 0, bytes: trackName(VOCALS_TRACK_NAME) },
    { delta: 0, bytes: noteOn(PHRASE_NOTE) },
  ];
  for (const pitch of [62, 64, 65, 67]) {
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

describe("removeLyricsBatch", () => {
  it("removes the lyrics we injected into an installed chart folder", async () => {
    const dir = await chartFolder("One");
    const original = await readFile(join(dir, "notes.chart"), "utf8");
    await injectLyricsBatch([{ path: dir, lrc: LRC }]);

    const results = await removeLyricsBatch([dir]);

    expect(results).toEqual([{ path: dir, removed: true, status: "removed" }]);
    expect(await readFile(join(dir, "notes.chart"), "utf8")).toBe(original);
  });

  it("returns one result per path, in request order", async () => {
    const dirs = [
      await chartFolder("One"),
      await chartFolder("Two"),
      await chartFolder("Three"),
    ];
    await injectLyricsBatch(dirs.map((path) => ({ path, lrc: LRC })));

    const results = await removeLyricsBatch(dirs);

    expect(results.map((result) => result.path)).toEqual(dirs);
    expect(results.every((result) => result.removed)).toBe(true);
  });

  it("keeps going when one chart fails — the rest still lose their lyrics", async () => {
    const ok = await chartFolder("Ok");
    const missing = join(root, "Gone");
    const empty = join(root, "Empty");
    await mkdir(empty, { recursive: true });
    await injectLyricsBatch([{ path: ok, lrc: LRC }]);

    const results = await removeLyricsBatch([missing, ok, empty]);

    expect(results[0].removed).toBe(false);
    expect(results[0].status).toBe("failed");
    expect(results[0].message).toMatch(/ENOENT/);
    expect(results[1]).toEqual({ path: ok, removed: true, status: "removed" });
    expect(results[2]).toEqual({
      path: empty,
      removed: false,
      status: "no-chart-file",
      message: undefined,
    });
    expect(await chartEvents(ok)).toEqual([]);
  });

  it("REFUSES a charter's own vocals chart (not-ours) without touching the file", async () => {
    const dir = await chartFolder("Charted");
    const midi = chartedVocalsMidi();
    await writeFile(join(dir, "notes.mid"), midi);
    const chart = await readFile(join(dir, "notes.chart"), "utf8");

    const results = await removeLyricsBatch([dir]);

    expect(results).toEqual([
      { path: dir, removed: false, status: "not-ours", message: undefined },
    ]);
    expect(await readFile(join(dir, "notes.mid"))).toEqual(midi);
    expect(await readFile(join(dir, "notes.chart"), "utf8")).toBe(chart);
  });

  it("reports no-lyrics for a chart that carries none", async () => {
    const dir = await chartFolder("Clean");

    const results = await removeLyricsBatch([dir]);

    expect(results[0]).toEqual({
      path: dir,
      removed: false,
      status: "no-lyrics",
      message: undefined,
    });
  });

  it("returns no results for an empty batch", async () => {
    expect(await removeLyricsBatch([])).toEqual([]);
  });
});
