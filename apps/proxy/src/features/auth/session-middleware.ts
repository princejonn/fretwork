import { InternalServerError, UnauthorizedError } from "@lindorm/errors";
import { Session, User } from "../../proteus/postgres/entities/index.js";
import { readSessionToken } from "./read-token.js";
import { resolveSession } from "./session.js";
import type { ServerHttpContext, ServerHttpMiddleware } from "../../types/context.js";

export type AuthContext = { user: User; session: Session };

const KEY = "auth";

/**
 * Gate for authenticated routes: resolve the bearer/cookie token to a live
 * session + user and stash them on ctx.state; 401 when there's no valid session.
 * Read the result with `getAuth(ctx)` in the handler.
 */
export const requireSession: ServerHttpMiddleware = async (ctx, next) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const session = await resolveSession(proteus, await readSessionToken(ctx));
  if (!session)
    throw new UnauthorizedError("Not authenticated", { code: "not_authenticated" });

  const user = await proteus.repository(User).findOne({ id: session.userId });
  if (!user)
    throw new UnauthorizedError("Not authenticated", { code: "not_authenticated" });

  (ctx.state as Record<string, unknown>)[KEY] = { user, session } satisfies AuthContext;
  await next();
};

/** The auth context attached by `requireSession` (throws if the gate wasn't applied). */
export const getAuth = (ctx: ServerHttpContext): AuthContext => {
  const auth = (ctx.state as Record<string, unknown>)[KEY] as AuthContext | undefined;
  if (!auth)
    throw new InternalServerError("requireSession middleware not applied", {
      code: "auth_context_missing",
    });
  return auth;
};
