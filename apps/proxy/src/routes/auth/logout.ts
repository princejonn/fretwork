import { useHandler, useSchema } from "@lindorm/pylon";
import { noInputSchema } from "../../features/auth/schemas/no-input.js";
import { logoutHandler } from "../../features/auth/handlers/logout-handler.js";
import { requireSession } from "../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

// POST /auth/logout — revoke the current session.
export const POST: Array<ServerHttpMiddleware> = [
  useSchema(noInputSchema),
  requireSession,
  useHandler(logoutHandler),
];
