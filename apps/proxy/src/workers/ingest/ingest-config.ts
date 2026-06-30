import { configuration } from "@lindorm/config";
import { z } from "zod";

/**
 * Self-contained config for the ingest scanner. Deliberately separate from the
 * pylon config (which requires Postgres/Redis/OIDC secrets) so the raw-capture
 * scanner runs standalone — every key has a default, so it loads with no env.
 * Override via INGEST__* env vars (e.g. INGEST__OFFLINE=true).
 */
export const ingestConfig = configuration(
  {
    ingest: z
      .object({
        baseUrl: z.string().default("https://api.enchor.us"),
        rawDir: z.string().default("data/raw"),
        checkpointFile: z.string().default("data/checkpoint.json"),
        offline: z.boolean().default(false),
        perPage: z.number().default(250),
      })
      .prefault({}),
  },
  { scope: import.meta.url },
);
