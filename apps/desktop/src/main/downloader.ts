import { createWriteStream } from "node:fs";
import { access, mkdir, rename, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { SngStream } from "parse-sng";
import { injectLyrics } from "./lyrics";

// fetch's `res.body` and parse-sng's file streams are web ReadableStreams typed against lib.dom, which
// TS sees as distinct from Node's `stream/web` type that `Readable.fromWeb` wants — bridge the boundary.
const toNodeStream = (stream: unknown): NodeWebReadableStream<Uint8Array> =>
  stream as NodeWebReadableStream<Uint8Array>;

export interface DownloadChartArgs {
  /** The proxy's `downloadUrl` (`<md5>.sng` / `<md5>_novideo.sng`). */
  url: string;
  /** Absolute library folder to download into. */
  destFolder: string;
  /** Resolved (unsanitized) folder name. */
  name: string;
  /** Synced lyrics (LRC) to inject into the chart's notes file. The RENDERER decides whether to send
   *  any (setting on + the chart has none of its own); we just write what we're given. */
  lyrics?: string | null;
  /** Shift the lyrics by this many ms (positive = later) — the renderer's resolved offset. */
  lyricsOffsetMs?: number;
}

// Replace only the filesystem-reserved chars (keep spaces / hyphens / parens); trim trailing dots +
// spaces (Windows-hostile, harmless on mac). Never empty.
const sanitize = (name: string): string => {
  const cleaned = name
    .split("")
    .map((ch) => ('/\\:*?"<>|'.includes(ch) ? "_" : ch))
    .join("")
    .replace(/[. ]+$/, "")
    .trim();
  return cleaned || "chart";
};

const exists = (path: string): Promise<boolean> =>
  access(path).then(
    () => true,
    () => false,
  );

/**
 * Download one chart into the local library. Fetches enchor's `.sng` and ALWAYS extracts it to a folder
 * (via `parse-sng`, generating `song.ini` as Clone Hero expects). Writes to a temp dir first, then
 * atomically renames into place, so an interrupted download never leaves a half-written chart. Throws
 * `Error("already-exists")` if the target is already there, or `Error("http-<status>")` on a bad
 * response — the renderer maps these to a `DownloadError`.
 *
 * We deliberately never keep the raw `.sng`: it's an opaque archive with no writer, so anything that
 * needs to EXTEND a downloaded chart (lyrics injection today, more later) would be impossible.
 */
export const downloadChart = async (
  args: DownloadChartArgs,
): Promise<{ path: string; lyricsInjected: boolean }> => {
  const base = sanitize(args.name);
  const finalPath = join(args.destFolder, base);
  if (await exists(finalPath)) throw new Error("already-exists");

  const res = await fetch(args.url);
  if (!res.ok || !res.body) throw new Error(`http-${res.status}`);

  // Extract each file from the .sng stream into a temp dir, then move it into place.
  let lyricsInjected = false;
  const tmpDir = join(args.destFolder, `.${base}.part`);
  await rm(tmpDir, { recursive: true, force: true });
  await mkdir(tmpDir, { recursive: true });
  try {
    await new Promise<void>((resolve, reject) => {
      const sng = new SngStream(res.body as ReadableStream<Uint8Array>, {
        generateSongIni: true,
      });
      sng.on("file", (fileName, fileStream, nextFile) => {
        // basename guards against any path traversal in a malformed archive.
        pipeline(
          Readable.fromWeb(toNodeStream(fileStream)),
          createWriteStream(join(tmpDir, basename(fileName))),
        )
          .then(() => (nextFile ? nextFile() : resolve()))
          .catch(reject);
      });
      sng.on("error", reject);
      sng.start();
    });

    // Inject BEFORE the rename, so the chart only lands in the library once it's complete — and a
    // failed injection can never leave a half-written notes file in place. Lyrics are a bonus, not the
    // point: an injection failure is logged and the chart still lands (hence no throw here).
    if (args.lyrics) {
      const result = await injectLyrics({
        folder: tmpDir,
        lrc: args.lyrics,
        offsetMs: args.lyricsOffsetMs,
      });
      lyricsInjected = result.status === "injected" || result.status === "partial";
      if (!lyricsInjected) {
        console.warn(`[download] lyrics not injected (${result.status}) for ${base}`);
      }
      for (const failure of result.failures) {
        console.warn(
          `[download] lyrics injection failed: ${failure.path}: ${failure.message}`,
        );
      }
    }

    await rename(tmpDir, finalPath);
  } catch (err) {
    await rm(tmpDir, { recursive: true, force: true });
    throw err;
  }
  return { path: finalPath, lyricsInjected };
};
