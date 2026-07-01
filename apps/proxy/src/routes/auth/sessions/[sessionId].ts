import { useHandler, useSchema } from "@lindorm/pylon";
import { sessionRevokeRequestSchema } from "../../../features/auth/schemas/session-revoke-request.js";
import { revokeSessionHandler } from "../../../features/auth/handlers/revoke-session-handler.js";
import { requireSession } from "../../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// DELETE /auth/sessions/:sessionId — revoke one session.
export const DELETE: Array<ServerHttpMiddleware> = [
  useSchema(sessionRevokeRequestSchema),
  requireSession,
  useHandler(revokeSessionHandler),
];
