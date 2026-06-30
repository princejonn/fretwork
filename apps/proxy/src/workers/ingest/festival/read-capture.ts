import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The single captured response body for a URL. The file-capture middleware writes
 * one `<sha256>.json` per request under `<rawDir>/<host>/<slug>/`; for the Festival
 * feeds there's exactly one capture per URL, so we read whichever file is there.
 * Reads disk only — never the network (run the capture runner first).
 */
export const readCapture = (rawDir: string, url: string): unknown => {
  const u = new URL(url);
  const slug = u.pathname.replace(/^\/+|\/+$/g, "").replaceAll("/", "-") || "root";
  const dir = join(rawDir, u.host, slug);
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  if (!files.length)
    throw new Error(`no capture for ${url} (run run-festival-capture) in ${dir}`);
  const captured = JSON.parse(readFileSync(join(dir, files[0]), "utf8")) as {
    response: { data: unknown };
  };
  return captured.response.data;
};
