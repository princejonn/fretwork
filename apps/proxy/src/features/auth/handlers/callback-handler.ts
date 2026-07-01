import { ClientError, InternalServerError } from "@lindorm/errors";
import { AuthProvider, SessionKind } from "../../../proteus/postgres/entities/index.js";
import { exchangeCodeForProfile } from "../oauth.js";
import { getProvider, redirectUriFor } from "../providers/registry.js";
import { linkIdentity, resolveUser } from "../resolve-user.js";
import { createSession, secureCookies, SESSION_COOKIE } from "../session.js";
import { callbackRequestSchema } from "../schemas/callback-request.js";
import { TX_COOKIE } from "./login-handler.js";
import type { ServerHandler } from "../../../types/context.js";

// mode "connect" carries the current user's id (set by the connect handler); "app"/
// "web" are logins that mint a session.
type Tx = {
  verifier: string;
  state: string;
  mode: string;
  provider: string;
  userId?: string;
};

type LoginResult = {
  token: string;
  session: { id: string; kind: SessionKind; expiresAt: Date };
  user: {
    id: string;
    displayName: string;
    email: string | null;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
};
type ConnectResult = { linked: true; provider: AuthProvider };
type CallbackBody = LoginResult | ConnectResult;

/**
 * `GET /auth/:provider/callback` — verify state, exchange the code for the profile,
 * then either LINK it to the current user (connect flow) or resolve the User
 * (returning / auto-link / create) and mint a durable session. Web logins get an
 * httpOnly cookie; the token is also returned in the body so both providers are
 * testable end-to-end without a client (TEMPORARY — trim once the client lands).
 */
export const callbackHandler: ServerHandler<
  typeof callbackRequestSchema,
  CallbackBody
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { provider: key, code, state } = ctx.data;

  const raw = await ctx.cookies.get(TX_COOKIE, { encrypted: true });
  if (!raw)
    throw new ClientError("Missing or expired login transaction", {
      code: "auth_tx_missing",
      status: ClientError.Status.BadRequest,
    });
  ctx.cookies.del(TX_COOKIE);

  let tx: Tx;
  try {
    tx = JSON.parse(raw) as Tx;
  } catch {
    throw new ClientError("Invalid login transaction", {
      code: "auth_tx_invalid",
      status: ClientError.Status.BadRequest,
    });
  }
  if (tx.state !== state || tx.provider !== (key as string))
    throw new ClientError("Login state mismatch", {
      code: "auth_state_mismatch",
      status: ClientError.Status.BadRequest,
    });

  const provider = getProvider(key);
  const profile = await exchangeCodeForProfile(provider, {
    code,
    redirectUri: redirectUriFor(key),
    codeVerifier: tx.verifier,
  });

  // Connect flow: attach this identity to the already-authenticated user.
  if (tx.mode === "connect") {
    if (!tx.userId)
      throw new ClientError("Connect transaction is missing its user", {
        code: "connect_no_user",
        status: ClientError.Status.BadRequest,
      });
    await linkIdentity(proteus, tx.userId, key, profile);
    return { body: { linked: true, provider: key } };
  }

  const user = await resolveUser(proteus, key, profile);

  const kind = tx.mode === "app" ? SessionKind.App : SessionKind.Web;
  const { token, session } = await createSession(proteus, user.id, kind);

  if (kind === SessionKind.Web) {
    await ctx.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookies,
      expiry: "365d",
    });
  }

  return {
    body: {
      token,
      session: { id: session.id, kind: session.kind, expiresAt: session.expiresAt },
      user: {
        id: user.id,
        displayName: user.displayName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        isAdmin: user.isAdmin,
      },
    },
  };
};
