import { z } from "zod";
import { AuthProvider } from "../../../proteus/postgres/entities/index.js";

/** `GET /auth/:provider/connect` — link a provider to the current user. */
export const connectRequestSchema = z.object({
  provider: z.enum(AuthProvider),
});
export type ConnectRequest = z.infer<typeof connectRequestSchema>;
