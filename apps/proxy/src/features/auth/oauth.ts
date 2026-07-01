import { BadGatewayError } from "@lindorm/errors";
import { isString } from "@lindorm/is";
import { createHash, randomBytes } from "node:crypto";
import type { NormalizedProfile } from "./providers/provider.js";
import type { ResolvedProvider } from "./providers/registry.js";

/** A PKCE S256 pair: random verifier + its base64url-sha256 challenge. */
export const createPkce = (): { verifier: string; challenge: string } => {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
};

/** Build the provider's authorize redirect (Auth-Code + PKCE S256). */
export const buildAuthorizeUrl = (
  provider: ResolvedProvider,
  opts: { redirectUri: string; state: string; codeChallenge: string },
): string => {
  const url = new URL(provider.authorizeUrl);
  url.search = new URLSearchParams({
    client_id: provider.clientId,
    redirect_uri: opts.redirectUri,
    response_type: "code",
    scope: provider.scopes.join(" "),
    state: opts.state,
    code_challenge: opts.codeChallenge,
    code_challenge_method: "S256",
  }).toString();
  return url.toString();
};

/**
 * Exchange the authorization code for an access token, then read the provider's
 * profile endpoint and normalize it. We never store the provider token — identity
 * is needed once, at login. Native fetch (no conduit) for explicit form-encoding
 * control on the OAuth token request; these are one-shot calls, no capture/retry.
 */
export const exchangeCodeForProfile = async (
  provider: ResolvedProvider,
  opts: { code: string; redirectUri: string; codeVerifier: string },
): Promise<NormalizedProfile> => {
  const tokenRes = await fetch(provider.tokenUrl, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: opts.code,
      redirect_uri: opts.redirectUri,
      client_id: provider.clientId,
      client_secret: provider.clientSecret,
      code_verifier: opts.codeVerifier,
    }),
  });
  if (!tokenRes.ok) {
    throw new BadGatewayError("OAuth token exchange failed", {
      code: "token_exchange_failed",
      data: { provider: provider.key, status: tokenRes.status },
    });
  }
  const tokenData = (await tokenRes.json()) as Record<string, unknown>;
  if (!isString(tokenData.access_token)) {
    throw new BadGatewayError("OAuth token response missing access_token", {
      code: "access_token_missing",
      data: { provider: provider.key },
    });
  }

  const profileRes = await fetch(provider.profileUrl, {
    headers: {
      authorization: `Bearer ${tokenData.access_token}`,
      accept: "application/json",
    },
  });
  if (!profileRes.ok) {
    throw new BadGatewayError("OAuth profile fetch failed", {
      code: "profile_fetch_failed",
      data: { provider: provider.key, status: profileRes.status },
    });
  }
  const profile = provider.mapProfile(
    (await profileRes.json()) as Record<string, unknown>,
  );
  if (!profile.subject) {
    throw new BadGatewayError("OAuth profile missing subject", {
      code: "profile_missing_subject",
      data: { provider: provider.key },
    });
  }
  return profile;
};
