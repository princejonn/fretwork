import { useHandler, useSchema } from "@lindorm/pylon";
import { connectRequestSchema } from "../../../features/auth/schemas/connect-request.js";
import { connectHandler } from "../../../features/auth/handlers/connect-handler.js";
import { requireSession } from "../../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /auth/:provider/connect — link another provider to the current user.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(connectRequestSchema),
  requireSession,
  useHandler(connectHandler),
];
