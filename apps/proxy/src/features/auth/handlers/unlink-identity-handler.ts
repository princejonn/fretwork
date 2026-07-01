import { ClientError, NotFoundError } from "@lindorm/errors";
import { UserIdentity } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../session-middleware.js";
import { identityUnlinkRequestSchema } from "../schemas/identity-unlink-request.js";
import type { ServerHandler } from "../../../types/context.js";

/**
 * `DELETE /auth/identities/:identityId` — unlink a connected provider from the
 * user. Refuses to remove the last one (that would orphan the account).
 */
export const unlinkIdentityHandler: ServerHandler<
  typeof identityUnlinkRequestSchema,
  { ok: true }
> = async (ctx) => {
  const { user } = getAuth(ctx);
  const { identityId } = ctx.data;

  const identities = await ctx
    .proteus!.repository(UserIdentity)
    .find({ userId: user.id });
  const target = identities.find((i) => i.id === identityId);
  if (!target) {
    throw new NotFoundError("Identity not found", {
      code: "identity_not_found",
      data: { identityId },
    });
  }
  if (identities.length <= 1) {
    throw new ClientError("Cannot unlink your only sign-in method", {
      code: "cannot_unlink_last_identity",
      status: ClientError.Status.BadRequest,
    });
  }

  await ctx.proteus!.repository(UserIdentity).delete({ id: identityId });
  return { body: { ok: true } };
};
