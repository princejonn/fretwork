import { z } from "zod";
import { AuthProvider } from "../../../proteus/postgres/entities/index.js";

/** `GET /auth/:provider/callback?code&state` — the provider redirect back. */
export const callbackRequestSchema = z.object({
  provider: z.enum(AuthProvider),
  code: z.string().min(1),
  state: z.string().min(1),
});
export type CallbackRequest = z.infer<typeof callbackRequestSchema>;
