import { ClientError } from "@lindorm/errors";
import { config } from "../../../pylon/config.js";
import { AuthProvider } from "../../../proteus/postgres/entities/index.js";
import { discordProvider } from "./discord.js";
import { googleProvider } from "./google.js";
import type { OAuthProviderDef } from "./provider.js";

const DEFS: Record<AuthProvider, OAuthProviderDef> = {
  [AuthProvider.Google]: googleProvider,
  [AuthProvider.Discord]: discordProvider,
};

export type ResolvedProvider = OAuthProviderDef & {
  clientId: string;
  clientSecret: string;
};

/**
 * A provider definition merged with its configured client id/secret. Throws a 400
 * if the provider hasn't been configured (credentials default to "" so the app
 * boots without them — they're set per provider via AUTH__<PROVIDER>__CLIENT_*).
 */
export const getProvider = (key: AuthProvider): ResolvedProvider => {
  const creds = config.auth[key];
  if (!creds.clientId || !creds.clientSecret) {
    throw new ClientError(`Provider "${key}" is not configured`, {
      code: "provider_not_configured",
      data: { provider: key },
    });
  }
  return { ...DEFS[key], clientId: creds.clientId, clientSecret: creds.clientSecret };
};

/** The provider's redirect_uri, derived from the configured public base URL. */
export const redirectUriFor = (key: AuthProvider): string =>
  `${config.auth.baseUrl}/auth/${key}/callback`;
