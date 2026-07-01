import { InternalServerError, NotFoundError, UnauthorizedError } from "@lindorm/errors";
import { User, UserIdentity } from "../../../proteus/postgres/entities/index.js";
import { readSessionToken } from "../read-token.js";
import { resolveSession } from "../session.js";
import { meRequestSchema } from "../schemas/me-request.js";
import type { ServerHandler } from "../../../types/context.js";

type MeBody = {
  id: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  identities: Array<{
    provider: string;
    handle: string | null;
    email: string | null;
    avatarUrl: string | null;
  }>;
};

/**
 * `GET /auth/me` — the authenticated user + their connected identities, resolved
 * from the bearer token (Authorization header or the web cookie). 401 if no live
 * session. This is the endpoint to test both providers post-login.
 */
export const meHandler: ServerHandler<typeof meRequestSchema, MeBody> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const session = await resolveSession(proteus, await readSessionToken(ctx));
  if (!session)
    throw new UnauthorizedError("Not authenticated", { code: "not_authenticated" });

  const user = await proteus.repository(User).findOne({ id: session.userId });
  if (!user) throw new NotFoundError("User not found", { code: "user_not_found" });

  const identities = await proteus.repository(UserIdentity).find({ userId: user.id });

  return {
    body: {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      isAdmin: user.isAdmin,
      identities: identities.map((i) => ({
        provider: i.provider,
        handle: i.handle,
        email: i.email,
        avatarUrl: i.avatarUrl,
      })),
    },
  };
};
