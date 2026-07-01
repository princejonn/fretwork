import { NotFoundError } from "@lindorm/errors";
import { Session } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../session-middleware.js";
import { sessionRevokeRequestSchema } from "../schemas/session-revoke-request.js";
import type { ServerHandler } from "../../../types/context.js";

/** `DELETE /auth/sessions/:sessionId` — revoke one of the user's own sessions. */
export const revokeSessionHandler: ServerHandler<
  typeof sessionRevokeRequestSchema,
  { ok: true }
> = async (ctx) => {
  const { user } = getAuth(ctx);
  const { sessionId } = ctx.data;

  const target = await ctx.proteus!.repository(Session).findOne({ id: sessionId });
  if (!target || target.userId !== user.id) {
    throw new NotFoundError("Session not found", {
      code: "session_not_found",
      data: { sessionId },
    });
  }

  await ctx.proteus!.repository(Session).delete({ id: sessionId });
  return { body: { ok: true } };
};
