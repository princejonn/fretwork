import { useHandler, useSchema } from "@lindorm/pylon";
import { unsubscribeRequestSchema } from "../../../features/subscriptions/schemas/unsubscribe-request.js";
import { unsubscribeHandler } from "../../../features/subscriptions/handlers/unsubscribe-handler.js";
import { requireSession } from "../../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// DELETE /subscriptions/:subjectType/:subjectId — unsubscribe.
export const DELETE: Array<ServerHttpMiddleware> = [
  useSchema(unsubscribeRequestSchema),
  requireSession,
  useHandler(unsubscribeHandler),
];
