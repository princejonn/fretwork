import type {
  PylonHandler,
  PylonHttpContext,
  PylonHttpMiddleware,
  PylonSocketContext,
  PylonSocketMiddleware,
} from "@lindorm/pylon";
import type { IProteusSession } from "@lindorm/proteus";
import type { z, ZodType } from "zod";
import type { ResponseCache } from "../utils/response-cache.js";

type ExtraSources = {
  redis?: IProteusSession;
  /** Optional best-effort response cache (Redis). Absent in tests → recompute. */
  cache?: ResponseCache;
};

// pylon 0.14's PylonHttpContext doesn't surface koa-router's `params` to the type
// checker, but useSchema() yields the base PylonMiddleware<PylonContext> (which
// requires `params`). Declaring it keeps mixed [useSchema, useHandler] route
// arrays assignable to ServerHttpMiddleware. It's present at runtime via koa-router.
export type ServerHttpContext<Data = any> = PylonHttpContext<Data> &
  ExtraSources & { params: Record<string, string> };

export type ServerSocketContext<Payload = any> = PylonSocketContext<Payload> &
  ExtraSources;

export type ServerHttpMiddleware<C extends ServerHttpContext = ServerHttpContext> =
  PylonHttpMiddleware<C>;

export type ServerSocketMiddleware<C extends ServerSocketContext = ServerSocketContext> =
  PylonSocketMiddleware<C>;

// TODO: extend Data / State / Payload here to match your application's shape.
export type ServerHandler<
  Schema extends ZodType = ZodType<any>,
  Body = any,
> = PylonHandler<ServerHttpContext<z.infer<Schema>>, Body>;

export type ServerSocketHandler<Schema extends ZodType = ZodType<any>> =
  PylonSocketMiddleware<ServerSocketContext<z.infer<Schema>>>;
