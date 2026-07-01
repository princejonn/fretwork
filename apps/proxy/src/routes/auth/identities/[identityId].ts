import { useHandler, useSchema } from "@lindorm/pylon";
import { identityUnlinkRequestSchema } from "../../../features/auth/schemas/identity-unlink-request.js";
import { unlinkIdentityHandler } from "../../../features/auth/handlers/unlink-identity-handler.js";
import { requireSession } from "../../../features/auth/session-middleware.js";
import type { ServerHttpMiddleware } from "../../../types/context.js";

// DELETE /auth/identities/:identityId — unlink a connected provider.
export const DELETE: Array<ServerHttpMiddleware> = [
  useSchema(identityUnlinkRequestSchema),
  requireSession,
  useHandler(unlinkIdentityHandler),
];
