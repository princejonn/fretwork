import { useHandler, useSchema } from "@lindorm/pylon";
import { callbackRequestSchema } from "../../../features/auth/schemas/callback-request.js";
import { callbackHandler } from "../../../features/auth/handlers/callback-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /auth/:provider/callback — provider redirect back; resolves user + session.
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(callbackRequestSchema),
  useHandler(callbackHandler),
];
