import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findSection, parseChartFile } from "./lyrics/chart-file";
import { buildChart } from "./lyrics/__fixtures__/chart";
import { injectLyricsBatch } from "./lyrics-injector";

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

  it("returns no results for an empty batch", async () => {
    expect(await injectLyricsBatch([])).toEqual([]);
  });
});
