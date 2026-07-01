import { Session } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../session-middleware.js";
import { noInputSchema } from "../schemas/no-input.js";
import type { ServerHandler } from "../../../types/context.js";

/**
 * `DELETE /auth/sessions` — "sign out everywhere": revoke all of the user's
 * sessions except the current one.
 */
export const revokeSessionsHandler: ServerHandler<
  typeof noInputSchema,
  { revoked: number }
> = async (ctx) => {
  const { user, session } = getAuth(ctx);
  const repo = ctx.proteus!.repository(Session);
  const rows = await repo.find({ userId: user.id });

  // Single delete over the others (not the current one). Idempotent — a re-run
  // finds nothing left to revoke.
  const otherIds = rows.filter((s) => s.id !== session.id).map((s) => s.id);
  if (otherIds.length) await repo.delete({ id: { $in: otherIds } });
  return { body: { revoked: otherIds.length } };
};
