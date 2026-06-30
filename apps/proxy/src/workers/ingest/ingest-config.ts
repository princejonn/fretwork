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
    // Fortnite Festival feeds (see docs/11): the first-party Epic catalog and the
    // FNFestival community mirror used to derive the daily free rotation. Captured
    // to the same rawDir as enchor (the file-capture middleware namespaces by host).
    festival: z
      .object({
        sparkUrl: z
          .string()
          .default(
            "https://fortnitecontent-website-prod07.ol.epicgames.com/content/api/pages/fortnite-game/spark-tracks",
          ),
        mirrorUrl: z
          .string()
          .default(
            "https://raw.githubusercontent.com/FNFestival/fnfestival.github.io/main/data/tracks.json",
          ),
      })
      .prefault({}),
  },
  { scope: import.meta.url },
);
