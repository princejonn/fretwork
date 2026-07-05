/**
 * Auth token access, injected so `api-client` stays auth-agnostic. v1 is public (no token);
 * phase 2 (OIDC IdP) supplies a real implementation. `api-client` calls `token()` per request —
 * a null return means anonymous.
 */
export interface AuthService {
  /** Current access token, or null when anonymous (v1). */
  token(): Promise<string | null>;
}
