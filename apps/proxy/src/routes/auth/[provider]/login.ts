import { useHandler, useSchema } from "@lindorm/pylon";
import { loginRequestSchema } from "../../../features/auth/schemas/login-request.js";
import { loginHandler } from "../../../features/auth/handlers/login-handler.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// GET /auth/:provider/login — start an OAuth login (302 to the provider).
export const GET: Array<ServerHttpMiddleware> = [
  useSchema(loginRequestSchema),
  useHandler(loginHandler),
];
