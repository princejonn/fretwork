import { useHandler, useSchema } from "@lindorm/pylon";
import { meRequestSchema } from "../../features/auth/schemas/me-request.js";
import { meHandler } from "../../features/auth/handlers/me-handler.js";
import { requireSession } from "../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../types/context.js";

// GET /auth/me — the authenticated user + connected identities (bearer or cookie).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(meRequestSchema),
  requireSession,
  useHandler(meHandler),
];
