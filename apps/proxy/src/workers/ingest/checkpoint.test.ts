import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readCheckpoint, writeCheckpoint } from "./checkpoint.js";

describe("checkpoint", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "fretwork-checkpoint-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("returns a fresh empty checkpoint when the file is missing", async () => {
    const checkpoint = await readCheckpoint(join(dir, "nope.json"));
    expect(checkpoint).toEqual({
      lastChartIdAfter: 0,
      lastModifiedAfter: null,
      lastRunAt: null,
      stats: {},
    });
  });

  it("round-trips and creates the directory", async () => {
    const file = join(dir, "nested", "checkpoint.json");
    await writeCheckpoint(file, {
      lastChartIdAfter: 680000,
      lastModifiedAfter: "2026-06-01T00:00:00.000Z",
      lastRunAt: "2026-06-28T00:00:00.000Z",
      stats: { found: 93229 },
    });

    const read = await readCheckpoint(file);
    expect(read.lastChartIdAfter).toBe(680000);
    expect(read.stats.found).toBe(93229);
  });
});
