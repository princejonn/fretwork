import { z } from "zod";

/** `GET /auth/me` — no input; identity comes from the session token. */
export const meRequestSchema = z.object({});
export type MeRequest = z.infer<typeof meRequestSchema>;
