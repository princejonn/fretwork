import { randomBytes } from "node:crypto";
import { buildAuthorizeUrl, createPkce } from "../oauth.js";
import { getProvider, redirectUriFor } from "../providers/registry.js";
import { secureCookies } from "../session.js";
import { getAuth } from "../session-middleware.js";
import { connectRequestSchema } from "../schemas/connect-request.js";
import { TX_COOKIE } from "./login-handler.js";
import type { ServerHandler } from "../../../types/context.js";

/**
 * `GET /auth/:provider/connect` — start linking another provider to the current
 * user (session required). Same OAuth leg as login, but the transaction carries
 * the user's id + `mode: "connect"`, so the shared callback attaches the identity
 * instead of minting a new account/session.
 */
export const connectHandler: ServerHandler<typeof connectRequestSchema, never> = async (
  ctx,
) => {
  const { user } = getAuth(ctx);
  const { provider: key } = ctx.data;
  const provider = getProvider(key);
  const pkce = createPkce();
  const state = randomBytes(16).toString("base64url");

  await ctx.cookies.set(
    TX_COOKIE,
    JSON.stringify({
      verifier: pkce.verifier,
      state,
      mode: "connect",
      provider: key,
      userId: user.id,
    }),
    {
      encrypted: true,
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookies,
      expiry: "10m",
    },
  );

  return {
    redirect: buildAuthorizeUrl(provider, {
      redirectUri: redirectUriFor(key),
      state,
      codeChallenge: pkce.challenge,
    }),
    status: 302,
  };
};
