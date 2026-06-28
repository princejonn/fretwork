import { join } from "path";
import { logger } from "../../logger/index.js";
import { amphora } from "../../pylon/amphora.js";
import { config } from "../../pylon/config.js";
import { ProteusSource, RedisCacheAdapter } from "@lindorm/proteus";

export const source = new ProteusSource({
  driver: "postgres",
  logger: logger,
  amphora: amphora,
  naming: "snake",
  entities: [join(import.meta.dirname, "entities")],
  migrations: [join(import.meta.dirname, "migrations")],
  synchronize: config.postgres.synchronize,
  runMigrations: config.postgres.migrations,
  url: config.postgres.url,
  cache: {
    adapter: new RedisCacheAdapter({
      url: config.redis.url,
      keyPrefix: "postgres:cache:",
    }),
    ttl: "1m",
  },
});
