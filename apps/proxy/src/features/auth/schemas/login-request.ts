import { z } from "zod";
import { AuthProvider } from "../../../proteus/postgres/entities/index.js";

/** `GET /auth/:provider/login?mode=app|web` — start an OAuth login. */
export const loginRequestSchema = z.object({
  provider: z.enum(AuthProvider),
  mode: z.enum(["app", "web"]).default("web"),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;
