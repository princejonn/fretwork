import { createWriteStream } from "node:fs";
import { access, mkdir, rename, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { SngStream } from "parse-sng";

// fetch's `res.body` and parse-sng's file streams are web ReadableStreams typed against lib.dom, which
// TS sees as distinct from Node's `stream/web` type that `Readable.fromWeb` wants — bridge the boundary.
const toNodeStream = (stream: unknown): NodeWebReadableStream<Uint8Array> =>
  stream as NodeWebReadableStream<Uint8Array>;

export interface DownloadChartArgs {
  /** The proxy's `downloadUrl` (`<md5>.sng` / `<md5>_novideo.sng`). */
  url: string;
  /** Absolute library folder to download into. */
  destFolder: string;
  /** Resolved (unsanitized) folder/file name. */
  name: string;
  /** Single `.sng` file (true) or extracted folder (false). */
  isSng: boolean;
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
 * Download one chart into the local library. Fetches the `.sng` and either writes it as a single file
 * (`isSng`) or extracts it to a folder (via `parse-sng`, generating `song.ini` as Clone Hero expects).
 * Writes to a temp path first, then atomically renames into place, so an interrupted download never
 * leaves a half-written chart. Throws `Error("already-exists")` if the target is already there, or
 * `Error("http-<status>")` on a bad response — the renderer maps these to a `DownloadError`.
 */
export const downloadChart = async (
  args: DownloadChartArgs,
): Promise<{ path: string }> => {
  const base = sanitize(args.name);
  const finalPath = join(args.destFolder, args.isSng ? `${base}.sng` : base);
  if (await exists(finalPath)) throw new Error("already-exists");

  const res = await fetch(args.url);
  if (!res.ok || !res.body) throw new Error(`http-${res.status}`);

  if (args.isSng) {
    const tmp = `${finalPath}.part`;
    try {
      await pipeline(Readable.fromWeb(toNodeStream(res.body)), createWriteStream(tmp));
      await rename(tmp, finalPath);
    } catch (err) {
      await rm(tmp, { force: true });
      throw err;
    }
    return { path: finalPath };
  }

  // Folder mode: extract each file from the .sng stream into a temp dir, then move it into place.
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
    await rename(tmpDir, finalPath);
  } catch (err) {
    await rm(tmpDir, { recursive: true, force: true });
    throw err;
  }
  return { path: finalPath };
};
