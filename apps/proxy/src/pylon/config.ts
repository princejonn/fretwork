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
    // Multi-provider OAuth (Discord + Google), our own flow (not pylon's built-in
    // single-provider OIDC). Credentials default to "" so config loads without them;
    // set per provider via AUTH__GOOGLE__CLIENT_ID / AUTH__GOOGLE__CLIENT_SECRET etc.
    // baseUrl is the public origin used to build each provider's redirect_uri.
    auth: z
      .object({
        baseUrl: z.string().default("http://localhost:53000"),
        google: z
          .object({
            clientId: z.string().default(""),
            clientSecret: z.string().default(""),
          })
          .prefault({}),
        discord: z
          .object({
            clientId: z.string().default(""),
            clientSecret: z.string().default(""),
          })
          .prefault({}),
      })
      .prefault({}),
  },
  { scope: import.meta.url },
);
