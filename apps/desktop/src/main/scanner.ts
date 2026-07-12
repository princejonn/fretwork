import { chartFingerprint } from "@fretwork/core";
import type { ScannedLibraryChart } from "@fretwork/platform";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { scanChartFolder, type ScannedChart } from "scan-chart";

const CHART_FILE = /\.(chart|mid)$/i;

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

// Scan one chart folder into a library record (md5 + content key + song name/artist). scan-chart reads
// every file (incl. audio) to hash, so the caller bounds concurrency. Null if the folder can't be
// scanned (corrupt / not a chart) or produced no md5 (nothing to key on).
const scanDir = async (dir: string): Promise<ScannedLibraryChart | null> => {
  try {
    const names = await readdir(dir);
    const files = await Promise.all(
      names.map(async (fileName) => ({
        fileName,
        data: new Uint8Array(await readFile(join(dir, fileName))),
      })),
    );
    const scanned = scanChartFolder(files);
    if (!scanned.md5) return null;
    return {
      contentKey: contentKeyOf(scanned),
      md5: scanned.md5,
      name: scanned.name ?? "",
      artist: scanned.artist ?? "",
      charter: scanned.charter ?? "",
      instruments: scanned.notesData?.instruments ?? [],
      lengthSec:
        typeof scanned.song_length === "number"
          ? Math.round(scanned.song_length / 1000)
          : null,
    };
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
 * Scan the given library folders and return one record per installed chart (content key + md5 + song
 * name/artist). The renderer builds its inline contentKey/md5 sets AND the `/v1/library/resolve`
 * manifest from these. Folder charts only for now (`.sng` deferred).
 */
export const scanLibrary = async (folders: string[]): Promise<ScannedLibraryChart[]> => {
  const dirs: string[] = [];
  for (const folder of folders) await collectChartDirs(folder, dirs);
  const scanned = await mapPool(dirs, 6, scanDir);
  return scanned.filter((r): r is ScannedLibraryChart => r !== null);
};
