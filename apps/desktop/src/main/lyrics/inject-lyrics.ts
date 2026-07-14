import { readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { GroupPhrasesOptions } from "./group-phrases";
import { injectChartLyrics } from "./inject-chart";
import { injectMidiLyrics } from "./inject-midi";
import { parseLrc } from "./parse-lrc";

export type LyricsTarget = "chart" | "midi";

export interface InjectedLyricsFile {
  path: string;
  target: LyricsTarget;
}

export interface LyricsFailure {
  path: string;
  message: string;
}

export type InjectLyricsStatus =
  /** Every chart file in the folder got the lyrics. */
  | "injected"
  /** At least one chart file got them, at least one failed. */
  | "partial"
  /** The LRC carried no timed lines — nothing to inject, nothing written. */
  | "no-lyrics"
  /** The folder holds neither a `.chart` nor a `.mid`. */
  | "no-chart-file"
  /** The folder (or every chart file in it) could not be written. */
  | "failed";

export interface InjectLyricsResult {
  status: InjectLyricsStatus;
  /** Timed lines parsed out of the LRC. */
  lineCount: number;
  injected: InjectedLyricsFile[];
  failures: LyricsFailure[];
}

export interface InjectLyricsArgs extends GroupPhrasesOptions {
  /** Absolute path to the extracted chart FOLDER. */
  folder: string;
  /** The LRC text (e.g. LRCLIB's `syncedLyrics`). */
  lrc: string;
  /** Sync correction, in milliseconds. Positive moves the lyrics later. */
  offsetMs?: number;
}

interface ChartFiles {
  chart: string | null;
  midi: string | null;
}

/** `notes.chart` / `notes.mid` (case-insensitive), falling back to any `.chart` / `.mid` in the folder
 *  — Bridge-renamed libraries do carry the odd `song.chart`. */
const findChartFiles = (names: string[]): ChartFiles => {
  const lower = names.map((name) => name.toLowerCase());
  const pick = (exact: string, ext: string): string | null => {
    const named = lower.indexOf(exact);
    if (named !== -1) return names[named];
    const any = lower.findIndex((name) => name.endsWith(ext));
    return any === -1 ? null : names[any];
  };

  return { chart: pick("notes.chart", ".chart"), midi: pick("notes.mid", ".mid") };
};

const message = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

/** Write via a sibling temp file + rename, so a crash mid-write can never leave a half-written chart. */
const writeAtomic = async (path: string, data: string | Buffer): Promise<void> => {
  const tmp = `${path}.lyrics.tmp`;
  try {
    await writeFile(tmp, data);
    await rename(tmp, path);
  } catch (err) {
    await rm(tmp, { force: true });
    throw err;
  }
};

/**
 * Inject LRC lyrics into a downloaded chart folder. Writes into `notes.chart` and/or `notes.mid` —
 * BOTH when the folder carries both, since Clone Hero picks one and we can't know which.
 *
 * Never throws: a missing chart file, an empty LRC and an unreadable/corrupt chart all come back as a
 * status the caller can act on. Re-running is safe — each injection replaces its own previous output.
 */
export const injectLyrics = async (
  args: InjectLyricsArgs,
): Promise<InjectLyricsResult> => {
  const { folder, lrc, offsetMs, ...phrasing } = args;

  const lines = parseLrc(lrc, { offsetMs });
  const empty = { lineCount: lines.length, injected: [], failures: [] };
  if (lines.length === 0) return { status: "no-lyrics", ...empty };

  let names: string[];
  try {
    names = await readdir(folder);
  } catch (err) {
    return {
      status: "failed",
      lineCount: lines.length,
      injected: [],
      failures: [{ path: folder, message: message(err) }],
    };
  }

  const files = findChartFiles(names);
  if (!files.chart && !files.midi) return { status: "no-chart-file", ...empty };

  const injected: InjectedLyricsFile[] = [];
  const failures: LyricsFailure[] = [];

  if (files.chart) {
    const path = join(folder, files.chart);
    try {
      const content = await readFile(path, "utf8");
      await writeAtomic(path, injectChartLyrics(content, lines, phrasing));
      injected.push({ path, target: "chart" });
    } catch (err) {
      failures.push({ path, message: message(err) });
    }
  }

  if (files.midi) {
    const path = join(folder, files.midi);
    try {
      const buffer = await readFile(path);
      await writeAtomic(path, injectMidiLyrics(buffer, lines, phrasing));
      injected.push({ path, target: "midi" });
    } catch (err) {
      failures.push({ path, message: message(err) });
    }
  }

  const status: InjectLyricsStatus =
    injected.length === 0 ? "failed" : failures.length > 0 ? "partial" : "injected";

  return { status, lineCount: lines.length, injected, failures };
};
