import { Session, SessionKind } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../session-middleware.js";
import { noInputSchema } from "../schemas/no-input.js";
import type { ServerHandler } from "../../../types/context.js";

type SessionInfo = {
  id: string;
  kind: SessionKind;
  createdAt: Date;
  expiresAt: Date;
  current: boolean;
};

/**
 * `GET /auth/sessions` — the user's active (non-expired) sessions, with the
 * request's own session flagged `current`. Never exposes the token/hash. Lets a
 * user see + revoke logins from other devices.
 */
export const sessionsHandler: ServerHandler<
  typeof noInputSchema,
  { data: SessionInfo[] }
> = async (ctx) => {
  const { user, session } = getAuth(ctx);
  const now = Date.now();
  const rows = await ctx.proteus!.repository(Session).find({ userId: user.id });

  return {
    body: {
      data: rows
        .filter((s) => s.expiresAt.getTime() >= now)
        .map((s) => ({
          id: s.id,
          kind: s.kind,
          createdAt: s.createdAt,
          expiresAt: s.expiresAt,
          current: s.id === session.id,
        })),
    },
  };
};
