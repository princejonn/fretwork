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

  let revoked = 0;
  for (const s of rows) {
    if (s.id === session.id) continue;
    await repo.delete({ id: s.id });
    revoked += 1;
  }
  return { body: { revoked } };
};
