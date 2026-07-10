import type { AuthService } from "@fretwork/platform";

/** Shared anonymous {@link AuthService} — v1 is public, so there's no token. Web + desktop both use
 *  it until Phase 2 (OIDC IdP) supplies a real token source; the api client already calls `token()`
 *  per request, so a null return means anonymous. */
export const anonymousAuthService: AuthService = {
  token: () => Promise.resolve(null),
};
