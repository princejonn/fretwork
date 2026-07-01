import type { AuthProvider } from "../../../proteus/postgres/entities/index.js";

/** A provider profile normalized to the only fields we keep. */
export type NormalizedProfile = {
  /** The provider's stable account id (Google `sub`, Discord `id`). */
  subject: string;
  email: string | null;
  /** Whether the provider says the email is verified — gates auto-linking. */
  emailVerified: boolean;
  handle: string | null;
  avatarUrl: string | null;
};

/**
 * A provider's static OAuth2 shape. We treat every provider as plain OAuth2 +
 * a one-time profile fetch (no OIDC id_tokens) — Auth-Code + PKCE, then read the
 * profile endpoint with the access token and `mapProfile` it. Credentials are
 * merged in from config at use time (see registry).
 */
export type OAuthProviderDef = {
  key: AuthProvider;
  authorizeUrl: string;
  tokenUrl: string;
  profileUrl: string;
  scopes: string[];
  mapProfile: (raw: Record<string, unknown>) => NormalizedProfile;
};
