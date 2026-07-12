import { chartFingerprint } from "@fretwork/core";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { scanChartFolder, type ScannedChart } from "scan-chart";

const CHART_FILE = /\.(chart|mid)$/i;

/** The installed sets a scan yields — the two keys the client matches a catalog chart against:
 *  the rename-proof content fingerprint (the ~99% path) and the exact scan-chart md5 (fast path). */
export interface InstalledLibrary {
  contentKeys: string[];
  md5s: string[];
}

// A directory is a CHART folder if it holds a song.ini or a .chart/.mid. (`.sng` archives are a
// separate case — deferred; the common CH library is folder-based.)
const isChartDir = (fileNames: string[]): boolean =>
  fileNames.includes("song.ini") || fileNames.some((f) => CHART_FILE.test(f));

// Collect every chart-folder path under `dir`, recursing into non-chart dirs (packs/categories) but
// never INTO a chart folder.
const collectChartDirs = async (dir: string, acc: string[]): Promise<void> => {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return; // unreadable dir — skip
  }
  if (isChartDir(entries.filter((e) => e.isFile()).map((e) => e.name))) {
    acc.push(dir);
    return;
  }
  for (const entry of entries.filter((e) => e.isDirectory())) {
    await collectChartDirs(join(dir, entry.name), acc);
  }
};

/**
 * The rename-proof content fingerprint for a scanned chart, built the SAME way as the proxy
 * (`@fretwork/core` `chartFingerprint` over the proxy's stored facets): per charted tier (count > 0,
 * mirroring ingest) the note count + peak NPS, the top-level audio length in whole seconds, and the
 * instrument set. Null when the chart didn't parse (no notesData → nothing to key on).
 *
 * Gotcha: length is the TOP-LEVEL `ScannedChart.song_length` (ms) — `notesData` carries no length.
 */
const contentKeyOf = (scanned: ScannedChart): string | null => {
  const notes = scanned.notesData;
  if (!notes) return null;
  // Pair each tier's note count with its peak NPS by (instrument, difficulty); `0` when scan-chart
  // recorded no peak for a tier, matching the proxy's `maxNps ?? 0` coercion.
  const npsByTier = new Map(
    notes.maxNps.map((e) => [`${e.instrument}|${e.difficulty}`, e.nps]),
  );
  const tiers = notes.noteCounts
    .filter((nc) => nc.count > 0)
    .map((nc) => ({
      noteCount: nc.count,
      maxNps: npsByTier.get(`${nc.instrument}|${nc.difficulty}`) ?? 0,
    }));
  return chartFingerprint({
    tiers,
    lengthSec:
      typeof scanned.song_length === "number"
        ? Math.round(scanned.song_length / 1000)
        : null,
    instruments: notes.instruments,
  });
};

// Scan one chart folder into its md5 + content key. scan-chart reads every file (incl. audio) to hash,
// so the caller bounds concurrency. Null if the folder can't be scanned (corrupt / not a chart).
const scanDir = async (
  dir: string,
): Promise<{ md5: string | null; contentKey: string | null } | null> => {
  try {
    const names = await readdir(dir);
    const files = await Promise.all(
      names.map(async (fileName) => ({
        fileName,
        data: new Uint8Array(await readFile(join(dir, fileName))),
      })),
    );
    const scanned = scanChartFolder(files);
    return { md5: scanned.md5 ?? null, contentKey: contentKeyOf(scanned) };
  } catch {
    return null;
  }
};

// Run `worker` over `items` with at most `limit` in flight (bounds memory — each chart reads all its
// files, incl. audio, into memory).
const mapPool = async <T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const idx = next++;
        results[idx] = await worker(items[idx]);
      }
    }),
  );
  return results;
};

/**
 * Scan the given library folders and return the installed chart keys — the content fingerprints (the
 * rename-proof ~99% match) plus the exact scan-chart md5s (fast path). The client flags a catalog chart
 * "installed" when its `contentKey` or `md5` is in these sets. Folder charts only for now (`.sng`
 * deferred).
 */
export const scanLibrary = async (folders: string[]): Promise<InstalledLibrary> => {
  const dirs: string[] = [];
  for (const folder of folders) await collectChartDirs(folder, dirs);
  const scanned = await mapPool(dirs, 6, scanDir);
  const contentKeys = new Set<string>();
  const md5s = new Set<string>();
  for (const result of scanned) {
    if (!result) continue;
    if (result.contentKey) contentKeys.add(result.contentKey);
    if (result.md5) md5s.add(result.md5);
  }
  return { contentKeys: [...contentKeys], md5s: [...md5s] };
};
