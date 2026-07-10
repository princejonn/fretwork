import type { AuthService } from "@fretwork/platform";

/** Web {@link AuthService} — v1 is public, so there's no token (anonymous). Phase 2 (OIDC IdP)
 *  replaces this with a real token source; the api client already calls `token()` per request. */
export const browserAuthService: AuthService = {
  token: () => Promise.resolve(null),
};
