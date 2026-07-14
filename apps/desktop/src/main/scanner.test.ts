import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildChart } from "./lyrics/__fixtures__/chart";
import { injectLyricsBatch } from "./lyrics-injector";
import { scanLibrary } from "./scanner";

/** Invented placeholder lyrics — one line per second. */
const LRC = ["[ar:Fixture Artist]", "[00:01.00]alpha beta", "[00:02.00]gamma"].join("\n");

/** A chart that already carries the charter's own lyric events. */
const CHARTED_LYRICS = [
  '  384 = E "phrase_start"',
  '  384 = E "lyric charted"',
  '  768 = E "phrase_end"',
];

let root: string;

const chartFolder = async (name: string, chart: string): Promise<string> => {
  const dir = join(root, name);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "notes.chart"), chart);
  await writeFile(
    join(dir, "song.ini"),
    `[song]\nname = ${name}\nartist = Fixture Artist\n`,
  );
  return dir;
};

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "fretwork-scan-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("scanLibrary", () => {
  it("reports each chart's folder path", async () => {
    const dir = await chartFolder("Plain", buildChart());

    const records = await scanLibrary([root]);

    expect(records).toHaveLength(1);
    expect(records[0].path).toBe(dir);
  });

  it("reports hasLyrics per chart — true only for a chart with its own lyric events", async () => {
    await chartFolder("WithLyrics", buildChart({ events: CHARTED_LYRICS }));
    await chartFolder("NoLyrics", buildChart());

    const records = await scanLibrary([root]);

    expect(Object.fromEntries(records.map((rec) => [rec.name, rec.hasLyrics]))).toEqual({
      WithLyrics: true,
      NoLyrics: false,
    });
  });

  it("reports hasLyrics false for a chart that doesn't parse", async () => {
    const dir = join(root, "Corrupt");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "notes.chart"), "definitely not a chart");

    const records = await scanLibrary([root]);

    expect(records).toEqual([
      expect.objectContaining({ path: dir, contentKey: null, hasLyrics: false }),
    ]);
  });

  it("re-scans a folder whose notes file we injected into — hasLyrics flips, even with a warm cache", async () => {
    const dir = await chartFolder("Plain", buildChart());
    const cachePath = join(root, "cache", "scan.json");

    const before = await scanLibrary([root], { cachePath });
    expect(before[0].hasLyrics).toBe(false);

    const [result] = await injectLyricsBatch([{ path: dir, lrc: LRC }]);
    expect(result.injected).toBe(true);

    // The folder fingerprint (name:size:mtime) changed, so the cached record is dropped and re-read.
    const after = await scanLibrary([root], { cachePath });
    expect(after[0].hasLyrics).toBe(true);
    // Lyrics are not part of the fingerprint — the installed match must survive the rewrite.
    expect(after[0].contentKey).toBe(before[0].contentKey);
  });

  it("reuses cached records for unchanged folders, keeping path + hasLyrics", async () => {
    await chartFolder("WithLyrics", buildChart({ events: CHARTED_LYRICS }));
    const cachePath = join(root, "cache", "scan.json");

    const cold = await scanLibrary([root], { cachePath });
    const warm = await scanLibrary([root], { cachePath });

    expect(warm).toEqual(cold);
    expect(warm[0].hasLyrics).toBe(true);
  });
});
