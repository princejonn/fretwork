import { isString } from "@lindorm/is";
import { AuthProvider } from "../../../proteus/postgres/entities/index.js";
import type { OAuthProviderDef } from "./provider.js";

/** Google — OIDC userinfo endpoint read as a plain profile with the access token. */
export const googleProvider: OAuthProviderDef = {
  key: AuthProvider.Google,
  authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenUrl: "https://oauth2.googleapis.com/token",
  profileUrl: "https://openidconnect.googleapis.com/v1/userinfo",
  scopes: ["openid", "email", "profile"],
  mapProfile: (raw) => ({
    subject: isString(raw.sub) ? raw.sub : "",
    email: isString(raw.email) ? raw.email : null,
    emailVerified: raw.email_verified === true,
    handle: isString(raw.name) ? raw.name : null,
    avatarUrl: isString(raw.picture) ? raw.picture : null,
  }),
};
