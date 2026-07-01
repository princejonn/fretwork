import { UserIdentity } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../session-middleware.js";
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
 * `GET /auth/me` — the authenticated user + their connected identities. Gated by
 * `requireSession` (like every other authenticated route), so `getAuth` yields the
 * resolved user; 401 when there's no live session.
 */
export const meHandler: ServerHandler<typeof meRequestSchema, MeBody> = async (ctx) => {
  const { user } = getAuth(ctx);

  const identities = await ctx
    .proteus!.repository(UserIdentity)
    .find({ userId: user.id });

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
