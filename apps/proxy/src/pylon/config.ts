import { configuration } from "@lindorm/config";
import { z } from "zod";

// Each leaf is overridable from the environment. The env-var name is
// the schema path with each segment converted to CONSTANT_CASE and
// joined with "__":
//
//   server.port         → SERVER__PORT
//   postgres.url        → POSTGRES__URL
//   nodeEnv             → NODE_ENV (single segment, no separator)
//
// See config/default.yml for non-secret defaults you can edit.
export const config = configuration(
  {
    nodeEnv: z
      .enum(["production", "staging", "development", "test", "unknown"])
      .default("development"),
    server: z.object({ port: z.number() }),
    logger: z
      .object({
        level: z
          .enum(["error", "warn", "info", "verbose", "debug", "silly"])
          .default("info"),
        readable: z.boolean().default(false),
      })
      .prefault({}),
    postgres: z.object({
      url: z.string(),
      synchronize: z.boolean().default(false),
      migrations: z.boolean().default(false),
    }),
    redis: z.object({
      url: z.string(),
    }),
    // The catalog ingest worker (enchor → Postgres). OFF by default so dev/test
    // never hit enchor; enable in the live service (WORKER__ENABLED=true). Its first
    // run on boot backfills the whole catalog, then it self-updates every `interval`.
    worker: z
      .object({
        enabled: z.boolean().default(false),
        interval: z.string().default("15m"),
      })
      .prefault({}),
  },
  { scope: import.meta.url },
);
