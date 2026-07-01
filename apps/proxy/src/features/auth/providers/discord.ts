import { isString } from "@lindorm/is";
import { AuthProvider } from "../../../proteus/postgres/entities/index.js";
import type { OAuthProviderDef } from "./provider.js";

/**
 * Discord — plain OAuth2; profile from `/users/@me` (we deliberately don't rely on
 * Discord's undocumented OIDC id_token). `global_name` is the modern display name,
 * `username` the legacy fallback; the avatar is a hash we expand to a CDN URL.
 */
export const discordProvider: OAuthProviderDef = {
  key: AuthProvider.Discord,
  authorizeUrl: "https://discord.com/api/oauth2/authorize",
  tokenUrl: "https://discord.com/api/oauth2/token",
  profileUrl: "https://discord.com/api/users/@me",
  scopes: ["identify", "email"],
  mapProfile: (raw) => {
    const id = isString(raw.id) ? raw.id : "";
    const avatar = isString(raw.avatar) ? raw.avatar : null;
    return {
      subject: id,
      email: isString(raw.email) ? raw.email : null,
      emailVerified: raw.verified === true,
      handle: isString(raw.global_name)
        ? raw.global_name
        : isString(raw.username)
          ? raw.username
          : null,
      avatarUrl:
        id && avatar ? `https://cdn.discordapp.com/avatars/${id}/${avatar}.png` : null,
    };
  },
};
