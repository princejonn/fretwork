import { join } from "path";
import { logger } from "../../logger/index.js";
import { amphora } from "../../pylon/amphora.js";
import { config } from "../../pylon/config.js";
import { ProteusSource } from "@lindorm/proteus";

export const source = new ProteusSource({
  driver: "redis",
  logger: logger,
  amphora: amphora,
  naming: "snake",
  entities: [join(import.meta.dirname, "entities")],
  url: config.redis.url,
});
