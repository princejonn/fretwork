import type { ConduitMiddleware, ConduitResponse } from "@lindorm/conduit";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export type FileCaptureOptions = {
  /** Root directory for captured request/response JSON. */
  dir: string;
  /**
   * When true, never touch the network: a cache miss throws instead of calling
   * `next()`. Used by the offline tuning loop to guarantee zero API calls.
   */
  offline?: boolean;
};

type Captured = {
  fetchedAt: string;
  request: { method: string; url: string; query: unknown; body: unknown };
  response: ConduitResponse;
};

/** Recursively sort object keys so the cache key is order-independent. */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return Object.keys(obj)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = canonical(obj[key]);
        return acc;
      }, {});
  }
  return value ?? null;
};

const fileFor = (
  dir: string,
  method: string,
  url: string,
  query: unknown,
  body: unknown,
): string => {
  const key = createHash("sha256")
    .update(
      `${method} ${url} ${JSON.stringify(canonical(query))} ${JSON.stringify(canonical(body))}`,
    )
    .digest("hex");

  let host = "unknown-host";
  let path = url;
  try {
    const parsed = new URL(url);
    host = parsed.host;
    path = parsed.pathname;
  } catch {
    /* non-absolute url: fall back to the raw string */
  }
  const slug = path.replace(/^\/+|\/+$/g, "").replaceAll("/", "-") || "root";

  return join(dir, host, slug, `${key}.json`);
};

/**
 * Read-through disk cache for conduit. On a hit it serves the captured response
 * and never calls `next()` (no network); on a miss it performs the live request
 * and writes `{ fetchedAt, request, response }` verbatim. This is the raw-capture
 * mechanism for ingest: first run captures every request, later runs replay from
 * disk so the offline-tuning loop never re-hits the API.
 */
export const createFileCaptureMiddleware = ({
  dir,
  offline = false,
}: FileCaptureOptions): ConduitMiddleware =>
  async function conduitFileCaptureMiddleware(ctx, next) {
    const { config, url, body, query } = ctx.req;
    const method = config.method;
    const file = fileFor(dir, method, url, query, body);

    const cached = await readFile(file, "utf8")
      .then((raw) => JSON.parse(raw) as Captured)
      .catch(() => null);

    if (cached) {
      ctx.res = cached.response;
      return;
    }

    if (offline) {
      throw new Error(
        `conduit-file-capture: offline and no capture for ${method} ${url} (${file})`,
      );
    }

    await next();

    if (ctx.res.status >= 200 && ctx.res.status < 300) {
      const entry: Captured = {
        fetchedAt: new Date().toISOString(),
        request: { method, url, query, body },
        response: ctx.res,
      };
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, `${JSON.stringify(entry, null, 2)}\n`);
    }
  };
