import { randomBytes } from "node:crypto";
import { buildAuthorizeUrl, createPkce } from "../oauth.js";
import { getProvider, redirectUriFor } from "../providers/registry.js";
import { secureCookies } from "../session.js";
import { loginRequestSchema } from "../schemas/login-request.js";
import type { ServerHandler } from "../../../types/context.js";

/** Encrypted, short-lived cookie carrying the PKCE verifier + state across the redirect. */
export const TX_COOKIE = "auth_tx";

/**
 * `GET /auth/:provider/login?mode=app|web` — stash the PKCE verifier/state/mode in
 * an encrypted cookie and 302 to the provider's authorize URL.
 */
export const loginHandler: ServerHandler<typeof loginRequestSchema, never> = async (
  ctx,
) => {
  const { provider: key, mode } = ctx.data;
  const provider = getProvider(key);
  const pkce = createPkce();
  const state = randomBytes(16).toString("base64url");

  await ctx.cookies.set(
    TX_COOKIE,
    JSON.stringify({ verifier: pkce.verifier, state, mode, provider: key }),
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
