import { z } from "zod";

/** `DELETE /auth/identities/:identityId` — unlink a connected provider. */
export const identityUnlinkRequestSchema = z.object({
  identityId: z.string().min(1),
});
export type IdentityUnlinkRequest = z.infer<typeof identityUnlinkRequestSchema>;
