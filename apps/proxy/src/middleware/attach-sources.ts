import { createAttachProteusSourceMiddleware } from "@lindorm/pylon";
import type { ServerHttpMiddleware } from "../types/context.js";
import { source as redisSource } from "../proteus/redis/source.js";

/**
 * Pylon middleware instances that mount the non-primary Proteus sources on
 * the request context as `ctx.<driver>`. Each entry is produced by the
 * public `createAttachProteusSourceMiddleware` factory from `@lindorm/pylon`.
 *
 * Use via pylon options:
 *
 *     new Pylon({ httpMiddleware: [...attachSourcesMiddlewares] })
 */
export const attachSourcesMiddlewares: Array<ServerHttpMiddleware> = [
  createAttachProteusSourceMiddleware({ key: "redis", source: redisSource }),
];
