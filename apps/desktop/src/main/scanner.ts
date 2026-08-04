import { chartFingerprint } from "@fretwork/core";
import type { ScannedLibraryChart } from "@fretwork/platform";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { scanChartFolder, type ScannedChart } from "scan-chart";
import { mapPool } from "./map-pool";

const CHART_FILE = /\.(chart|mid)$/i;
// Video backgrounds are large and irrelevant to the fingerprint (contentKey is notes/length/instruments)
// or matching (md5 is dead weight), so we never read them — the big I/O win.
const VIDEO_FILE = /\.(mp4|webm|avi|mpe?g|mkv|ogv|m4v|mov)$/i;

// Bump when the record shape or the fingerprint algorithm changes, to invalidate stale caches.
// 2: records gained `path` + `hasLyrics` (lyrics injection into already-installed charts).
// 3: `instruments` gained per-instrument difficulties ({ instrument, difficulties }[]).
const CACHE_VERSION = 3;

// Canonical easy→expert tier order for a stable `difficulties` array (the /config difficulty keys).
const DIFFICULTY_ORDER = ["easy", "medium", "hard", "expert"];

interface ScanCacheEntry {
  /** Cheap folder fingerprint (per-file name:size:mtime) — unchanged ⇒ reuse `rec` without re-reading. */
  fp: string;
  rec: ScannedLibraryChart;
}
interface ScanCache {
  version: number;
  entries: Record<string, ScanCacheEntry>;
}

export interface ScanOptions {
  /** JSON cache file (userData) — reuse unchanged folders across runs. Omit to disable caching. */
  cachePath?: string;
  /** Reports progress as folders are processed (done / total). */
  onProgress?: (done: number, total: number) => void;
  /** Emits each batch of scanned records (~every 25 folders) so the renderer can resolve + show them
   *  incrementally, rather than waiting for the whole scan. */
  onBatch?: (records: ScannedLibraryChart[]) => void;
}

// A directory is a CHART folder if it holds a song.ini or a .chart/.mid.
const isChartDir = (fileNames: string[]): boolean =>
  fileNames.includes("song.ini") || fileNames.some((f) => CHART_FILE.test(f));

// Collect every chart-folder path under `dir`, recursing into non-chart dirs (packs/categories) but
// never INTO a chart folder.
const collectChartDirs = async (dir: string, acc: string[]): Promise<void> => {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    console.warn(`[library:scan] cannot read ${dir}: ${(err as Error).message}`);
    return;
  }
  if (isChartDir(entries.filter((e) => e.isFile()).map((e) => e.name))) {
    acc.push(dir);
    return;
  }
  for (const entry of entries.filter((e) => e.isDirectory())) {
    await collectChartDirs(join(dir, entry.name), acc);
  }
};

/** A cheap change-fingerprint for a chart folder: each file's `name:size:mtime`, hashed. Uses `stat`
 *  only (no file reads), so it's fast enough to run on every folder every scan; when it matches the
 *  cache we skip the expensive read+parse. */
const folderFingerprint = async (dir: string): Promise<string> => {
  const names = (await readdir(dir)).sort();
  const parts: string[] = [];
  for (const name of names) {
    try {
      const s = await stat(join(dir, name));
      parts.push(`${name}:${s.size}:${Math.round(s.mtimeMs)}`);
    } catch {
      parts.push(`${name}:?`);
    }
  }
  return createHash("md5").update(parts.join("|")).digest("base64url");
};

/**
 * The rename-proof content fingerprint for a scanned chart (`@fretwork/core` `chartFingerprint`): per
 * charted tier (count > 0) the note count + peak NPS, the top-level audio length in whole seconds, and
 * the instrument set. Null when the chart didn't parse (no notesData). Length is `ScannedChart.song_length`
 * (TOP-LEVEL, in ms — notesData carries none). `maxNps` is coerced to 0 to match the proxy.
 */
const contentKeyOf = (scanned: ScannedChart): string | null => {
  const notes = scanned.notesData;
  if (!notes) return null;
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

// The charted instruments with their charted tiers, from `noteCounts` (count > 0). A SEPARATE read of
// the same array `contentKeyOf` uses — it does NOT feed the fingerprint. Grouped by instrument, tiers
// in canonical easy→expert order, instruments alphabetical, so the record is stable across scans.
const instrumentsOf = (
  scanned: ScannedChart,
): { instrument: string; difficulties: string[] }[] => {
  const byInstrument = new Map<string, Set<string>>();
  for (const nc of scanned.notesData?.noteCounts ?? []) {
    if (nc.count <= 0) continue;
    (
      byInstrument.get(nc.instrument) ??
      byInstrument.set(nc.instrument, new Set()).get(nc.instrument)!
    ).add(nc.difficulty);
  }
  return [...byInstrument.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([instrument, tiers]) => ({
      instrument,
      difficulties: DIFFICULTY_ORDER.filter((d) => tiers.has(d)),
    }));
};

// Read + scan one chart folder. Skips video files (huge, irrelevant) and md5 hashing (dead weight —
// contentKey does the matching). Null if the folder can't be scanned.
const scanDir = async (dir: string): Promise<ScannedLibraryChart | null> => {
  try {
    const names = (await readdir(dir)).filter((n) => !VIDEO_FILE.test(n));
    const files = await Promise.all(
      names.map(async (fileName) => ({
        fileName,
        data: new Uint8Array(await readFile(join(dir, fileName))),
      })),
    );
    const scanned = scanChartFolder(files, { includeMd5: false, includeBChart: false });
    return {
      path: dir,
      contentKey: contentKeyOf(scanned),
      md5: "", // not computed (dead weight); contentKey is the match key
      name: scanned.name ?? "",
      artist: scanned.artist ?? "",
      charter: scanned.charter ?? "",
      instruments: instrumentsOf(scanned),
      lengthSec:
        typeof scanned.song_length === "number"
          ? Math.round(scanned.song_length / 1000)
          : null,
      // The chart's own lyric events. False when it didn't parse — we only ever SKIP on true, so an
      // unparsable chart is treated as "no lyrics of its own" (injecting into it fails harmlessly).
      hasLyrics: scanned.notesData?.hasLyrics ?? false,
    };
  } catch (err) {
    console.warn(`[library:scan] scan failed ${dir}: ${(err as Error).message}`);
    return null;
  }
};

const loadCache = async (cachePath?: string): Promise<ScanCache> => {
  if (!cachePath) return { version: CACHE_VERSION, entries: {} };
  try {
    const parsed = JSON.parse(await readFile(cachePath, "utf8")) as ScanCache;
    if (parsed.version === CACHE_VERSION && parsed.entries)
      return { version: CACHE_VERSION, entries: parsed.entries };
  } catch {
    // missing / corrupt / old version → fresh
  }
  return { version: CACHE_VERSION, entries: {} };
};

const saveCache = async (
  cachePath: string | undefined,
  cache: ScanCache,
): Promise<void> => {
  if (!cachePath) return;
  try {
    await mkdir(dirname(cachePath), { recursive: true });
    await writeFile(cachePath, JSON.stringify(cache));
  } catch (err) {
    console.warn(`[library:scan] cache write failed: ${(err as Error).message}`);
  }
};

/**
 * Scan the given library folders and return one record per installed chart. Reuses the on-disk cache for
 * folders whose files haven't changed (fingerprint match) — so the first scan is a full read but every
 * later scan only `stat`s unchanged folders. Skips video files. Reports progress via `onProgress`.
 */
export const scanLibrary = async (
  folders: string[],
  opts: ScanOptions = {},
): Promise<ScannedLibraryChart[]> => {
  const dirs: string[] = [];
  for (const folder of folders) await collectChartDirs(folder, dirs);
  const dirSet = new Set(dirs);

  const cache = await loadCache(opts.cachePath);
  // Start from the existing cache so an interrupted (partial) save never SHRINKS it — folders not yet
  // reached this run keep their cached records, so the next scan resumes instead of starting over.
  // Pruned to the current folder set at the end.
  const nextEntries: Record<string, ScanCacheEntry> = { ...cache.entries };
  let done = 0;
  let reused = 0;

  // Serialized incremental cache writes (every 25 folders) so quitting mid-scan keeps the progress.
  let saveChain = Promise.resolve();
  const persist = (): void => {
    saveChain = saveChain.then(() =>
      saveCache(opts.cachePath, { version: CACHE_VERSION, entries: nextEntries }),
    );
  };
  // Records accumulated since the last batch flush, emitted for incremental resolve + display.
  let batchBuffer: ScannedLibraryChart[] = [];
  const flush = (): void => {
    if (batchBuffer.length > 0) {
      opts.onBatch?.(batchBuffer);
      batchBuffer = [];
    }
    persist();
  };

  const scanned = await mapPool(dirs, 6, async (dir) => {
    const fp = await folderFingerprint(dir);
    const cached = cache.entries[dir];
    let rec: ScannedLibraryChart | null;
    if (cached && cached.fp === fp) {
      rec = cached.rec;
      reused++;
    } else {
      rec = await scanDir(dir);
    }
    if (rec) {
      nextEntries[dir] = { fp, rec };
      batchBuffer.push(rec);
    }
    const d = ++done;
    opts.onProgress?.(d, dirs.length);
    if (d % 25 === 0) flush();
    return rec;
  });

  // Drop folders that no longer exist, then the final batch + save.
  for (const dir of Object.keys(nextEntries))
    if (!dirSet.has(dir)) delete nextEntries[dir];
  flush();
  await saveChain;

  const ok = scanned.filter((r): r is ScannedLibraryChart => r !== null);
  console.log(
    `[library:scan] ${ok.length} charts from ${dirs.length} folders (${reused} cached)`,
  );
  return ok;
};
