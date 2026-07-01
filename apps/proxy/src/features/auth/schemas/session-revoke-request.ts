import { z } from "zod";

/** `DELETE /auth/sessions/:sessionId` — revoke one of the user's sessions. */
export const sessionRevokeRequestSchema = z.object({
  sessionId: z.string().min(1),
});
export type SessionRevokeRequest = z.infer<typeof sessionRevokeRequestSchema>;
