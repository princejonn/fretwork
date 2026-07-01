import type { IProteusSession } from "@lindorm/proteus";
import { createHash, randomBytes } from "node:crypto";
import { config } from "../../pylon/config.js";
import { Session, SessionKind } from "../../proteus/postgres/entities/index.js";

/** Cookie name for the web session token. */
export const SESSION_COOKIE = "fret_session";

/**
 * Whether auth cookies (session + OAuth transaction) must be `Secure`. On outside
 * local dev/test, where the app rides HTTPS — a Secure cookie isn't sent over plain
 * http://localhost, so it stays off there.
 */
export const secureCookies =
  config.nodeEnv === "production" || config.nodeEnv === "staging";

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const TTL_MS: Record<SessionKind, number> = {
  [SessionKind.App]: 99 * YEAR_MS, // ≈ permanent — "log in once"
  [SessionKind.Web]: YEAR_MS,
};

export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

/**
 * Mint a durable session and return the opaque bearer token (shown once; only its
 * hash is stored). App sessions are effectively permanent; web sessions last 1y.
 */
export const createSession = async (
  proteus: IProteusSession,
  userId: string,
  kind: SessionKind,
): Promise<{ token: string; session: Session }> => {
  const token = randomBytes(32).toString("base64url");
  const repo = proteus.repository(Session);
  const session = await repo.save(
    repo.create({
      userId,
      kind,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TTL_MS[kind]),
    }),
  );
  return { token, session };
};

/** Resolve a bearer token to a live (non-expired) session, or null. */
export const resolveSession = async (
  proteus: IProteusSession,
  token: string | null,
): Promise<Session | null> => {
  if (!token) return null;
  const session = await proteus
    .repository(Session)
    .findOne({ tokenHash: hashToken(token) });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return session;
};
