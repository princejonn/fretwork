import { useHandler, useSchema } from "@lindorm/pylon";
import { subscribeRequestSchema } from "../../features/subscriptions/schemas/subscribe-request.js";
import { listSubscriptionsRequestSchema } from "../../features/subscriptions/schemas/list-subscriptions-request.js";
import { subscribeHandler } from "../../features/subscriptions/handlers/subscribe-handler.js";
import { listSubscriptionsHandler } from "../../features/subscriptions/handlers/list-subscriptions-handler.js";
import { requireSession } from "../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

// GET /subscriptions — the user's subscriptions.  POST /subscriptions — subscribe.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(listSubscriptionsRequestSchema),
  requireSession,
  useHandler(listSubscriptionsHandler),
];

export const POST: Array<ServerHttpMiddleware> = [
  useSchema(subscribeRequestSchema),
  requireSession,
  useHandler(subscribeHandler),
];
