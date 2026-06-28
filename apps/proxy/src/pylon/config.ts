import { configuration } from "@lindorm/config";
import { z } from "zod";

// Each leaf is overridable from the environment. The env-var name is
// the schema path with each segment converted to CONSTANT_CASE and
// joined with "__":
//
//   pylon.kek           → PYLON__KEK
//   server.port         → SERVER__PORT
//   nodeEnv             → NODE_ENV (single segment, no separator)
//
// See config/default.yml for non-secret defaults you can edit.
export const config = configuration(
  {
    nodeEnv: z
      .enum(["production", "staging", "development", "test", "unknown"])
      .default("development"),
    pylon: z.object({ kek: z.string() }),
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
    auth: z.object({
      clientId: z.string(),
      clientSecret: z.string(),
      issuer: z.string(),
    }),
  },
  { scope: import.meta.url },
);
