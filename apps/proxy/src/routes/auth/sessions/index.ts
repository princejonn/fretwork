import { useHandler, useSchema } from "@lindorm/pylon";
import { noInputSchema } from "../../../features/auth/schemas/no-input.js";
import { sessionsHandler } from "../../../features/auth/handlers/sessions-handler.js";
import { revokeSessionsHandler } from "../../../features/auth/handlers/revoke-sessions-handler.js";
import { requireSession } from "../../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /auth/sessions — list active sessions. DELETE /auth/sessions — sign out everywhere.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(noInputSchema),
  requireSession,
  useHandler(sessionsHandler),
];

export const DELETE: Array<ServerHttpMiddleware> = [
  useSchema(noInputSchema),
  requireSession,
  useHandler(revokeSessionsHandler),
];
