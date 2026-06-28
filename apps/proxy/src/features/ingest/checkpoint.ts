import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/** Resumable scan state, persisted as JSON during the raw-capture phase (no DB yet). */
export type ScanCheckpoint = {
  /** Highest chart id captured so far — the backfill resume cursor. */
  lastChartIdAfter: number;
  /** ISO date used as the next delta's `modifiedAfter`, or null before any delta. */
  lastModifiedAfter: string | null;
  /** ISO timestamp of the last successful run. */
  lastRunAt: string | null;
  /** Free-form run stats for inspection. */
  stats: Record<string, unknown>;
};

const EMPTY: ScanCheckpoint = {
  lastChartIdAfter: 0,
  lastModifiedAfter: null,
  lastRunAt: null,
  stats: {},
};

/** Read the checkpoint, or a fresh empty one if the file doesn't exist yet. */
export const readCheckpoint = async (file: string): Promise<ScanCheckpoint> =>
  readFile(file, "utf8")
    .then((raw) => JSON.parse(raw) as ScanCheckpoint)
    .catch(() => ({ ...EMPTY }));

export const writeCheckpoint = async (
  file: string,
  checkpoint: ScanCheckpoint,
): Promise<void> => {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(checkpoint, null, 2)}\n`);
};
