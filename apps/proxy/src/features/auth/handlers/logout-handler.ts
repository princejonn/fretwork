import { Session } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../session-middleware.js";
import { SESSION_COOKIE } from "../session.js";
import { noInputSchema } from "../schemas/no-input.js";
import type { ServerHandler } from "../../../types/context.js";

/** `POST /auth/logout` — revoke the current session (its bearer token stops working). */
export const logoutHandler: ServerHandler<typeof noInputSchema, { ok: true }> = async (
  ctx,
) => {
  const { session } = getAuth(ctx);
  await ctx.proteus!.repository(Session).delete({ id: session.id });
  ctx.cookies.del(SESSION_COOKIE);
  return { body: { ok: true } };
};
