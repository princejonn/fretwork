import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { errorMessage } from "./error-message";
import { findChartFiles } from "./find-chart-files";
import type { LyricsFailure, LyricsTarget } from "./inject-lyrics";
import { removeChartLyrics } from "./remove-chart";
import { removeMidiLyrics } from "./remove-midi";
import { writeAtomic } from "./write-atomic";

export interface RemovedLyricsFile {
  path: string;
  target: LyricsTarget;
}

export type RemoveLyricsStatus =
  /** Every notes file that carried our lyrics is clean again. */
  | "removed"
  /** At least one notes file was cleaned, at least one failed. */
  | "partial"
  /** The chart's `PART VOCALS` is a real charted MELODY — refused, nothing written. */
  | "not-ours"
  /** Nothing of ours to remove (the chart never had our lyrics, or already lost them). */
  | "no-lyrics"
  /** The folder holds neither a `.chart` nor a `.mid`. */
  | "no-chart-file"
  /** The folder (or every notes file in it) could not be read/written. */
  | "failed";

export interface RemoveLyricsResult {
  status: RemoveLyricsStatus;
  /** The notes files actually rewritten — empty for every status but `removed` / `partial`. */
  removed: RemovedLyricsFile[];
  failures: LyricsFailure[];
}

export interface RemoveLyricsArgs {
  /** Absolute path to the installed chart FOLDER. */
  folder: string;
}

interface PendingWrite extends RemovedLyricsFile {
  data: string | Buffer;
}

/**
 * Undo an injection: strip the lyrics WE wrote from a chart folder and leave everything else
 * byte-identical. The inverse of `injectLyrics` — the escape hatch for lyrics that landed out of sync
 * (LRC is timed to the commercial recording, a chart's audio is a different rip), so the user can remove
 * them, or re-inject with a corrected `offsetMs`.
 *
 * ⚠ NEVER removes a charter's own vocals chart. The `.mid` guard (`remove-midi.ts`) demands the
 * `PART VOCALS` track be the flat, synthetic one we generate; a real melody comes back as `not-ours` and
 * NOTHING in the folder is written — not even the `.chart`, whose lyric events carry no such fingerprint
 * (so a folder is judged by the strongest evidence it has).
 *
 * Never throws: a missing folder, a corrupt `.mid` and a chart with no lyrics all come back as a status.
 * Idempotent (a second call reports `no-lyrics`) and atomic per file (temp-file + rename).
 */
export const removeLyrics = async ({
  folder,
}: RemoveLyricsArgs): Promise<RemoveLyricsResult> => {
  let names: string[];
  try {
    names = await readdir(folder);
  } catch (err) {
    return {
      status: "failed",
      removed: [],
      failures: [{ path: folder, message: errorMessage(err) }],
    };
  }

  const files = findChartFiles(names);
  if (!files.chart && !files.midi) {
    return { status: "no-chart-file", removed: [], failures: [] };
  }

  // Read and DECIDE first, write second: the refusal must be able to veto the whole folder, so nothing
  // may be on disk before every notes file has cleared the guard.
  const pending: PendingWrite[] = [];
  const failures: LyricsFailure[] = [];
  let refused = false;

  if (files.chart) {
    const path = join(folder, files.chart);
    try {
      const removal = removeChartLyrics(await readFile(path, "utf8"));
      if (removal.status === "removed") {
        pending.push({ path, target: "chart", data: removal.content });
      }
    } catch (err) {
      failures.push({ path, message: errorMessage(err) });
    }
  }

  if (files.midi) {
    const path = join(folder, files.midi);
    try {
      const removal = removeMidiLyrics(await readFile(path));
      if (removal.status === "not-ours") refused = true;
      else if (removal.status === "removed") {
        pending.push({ path, target: "midi", data: removal.buffer });
      }
    } catch (err) {
      failures.push({ path, message: errorMessage(err) });
    }
  }

  if (refused) return { status: "not-ours", removed: [], failures };

  const removed: RemovedLyricsFile[] = [];
  for (const write of pending) {
    try {
      await writeAtomic(write.path, write.data);
      removed.push({ path: write.path, target: write.target });
    } catch (err) {
      failures.push({ path: write.path, message: errorMessage(err) });
    }
  }

  const status: RemoveLyricsStatus =
    removed.length > 0
      ? failures.length > 0
        ? "partial"
        : "removed"
      : failures.length > 0
        ? "failed"
        : "no-lyrics";

  return { status, removed, failures };
};
