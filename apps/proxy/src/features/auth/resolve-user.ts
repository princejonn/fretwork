import type { IProteusSession } from "@lindorm/proteus";
import { ConflictError } from "@lindorm/errors";
import {
  AuthProvider,
  User,
  UserIdentity,
} from "../../proteus/postgres/entities/index.js";
import type { NormalizedProfile } from "./providers/provider.js";

const displayNameFrom = (profile: NormalizedProfile): string =>
  profile.handle?.trim() || profile.email?.split("@")[0] || "Player";

/** Upsert the per-provider display bits onto an existing identity. */
const refreshIdentity = async (
  proteus: IProteusSession,
  identity: UserIdentity,
  profile: NormalizedProfile,
): Promise<void> => {
  await proteus.repository(UserIdentity).save({
    ...identity,
    handle: profile.handle,
    email: profile.email,
    avatarUrl: profile.avatarUrl,
  });
};

const createIdentity = async (
  proteus: IProteusSession,
  userId: string,
  provider: AuthProvider,
  profile: NormalizedProfile,
): Promise<void> => {
  const repo = proteus.repository(UserIdentity);
  await repo.save(
    repo.create({
      userId,
      provider,
      subject: profile.subject,
      handle: profile.handle,
      email: profile.email,
      avatarUrl: profile.avatarUrl,
    }),
  );
};

/**
 * Resolve the login to a User: (1) a returning identity → its User; (2) else, if
 * the provider gives a *verified* email matching an existing account → auto-link a
 * new identity onto it; (3) else create a fresh User + identity. Display bits are
 * refreshed each login.
 */
export const resolveUser = async (
  proteus: IProteusSession,
  provider: AuthProvider,
  profile: NormalizedProfile,
): Promise<User> => {
  const userRepo = proteus.repository(User);
  const identityRepo = proteus.repository(UserIdentity);

  // 1. Returning identity.
  const existing = await identityRepo.findOne({ provider, subject: profile.subject });
  if (existing) {
    await refreshIdentity(proteus, existing, profile);
    const user = await userRepo.findOne({ id: existing.userId });
    if (user) return user;
    // Orphaned identity (its User is gone): re-point it to a fresh account instead
    // of falling through, which would re-insert the same (provider, subject) and
    // hit the unique constraint.
    const recovered = await createUser(proteus, profile);
    await identityRepo.save({ ...existing, userId: recovered.id });
    return recovered;
  }

  // 2. Auto-link — attach this identity to an account with the same email. We only
  // ever store VERIFIED emails (see createUser), so a match is verified↔verified;
  // an attacker can't pre-create an account under a victim's unverified address.
  if (profile.email && profile.emailVerified) {
    const match = await userRepo.findOne({ email: profile.email });
    if (match) {
      await createIdentity(proteus, match.id, provider, profile);
      return match;
    }
  }

  // 3. New account.
  const user = await createUser(proteus, profile);
  await createIdentity(proteus, user.id, provider, profile);
  return user;
};

/**
 * Create a User from a profile. Only a VERIFIED email is persisted — storing an
 * unverified one would let an attacker pre-create an account under a victim's
 * address and capture the victim's later verified-email auto-link.
 */
const createUser = async (
  proteus: IProteusSession,
  profile: NormalizedProfile,
): Promise<User> => {
  const repo = proteus.repository(User);
  return repo.save(
    repo.create({
      email: profile.emailVerified ? profile.email : null,
      displayName: displayNameFrom(profile),
      avatarUrl: profile.avatarUrl,
      isAdmin: false,
    }),
  );
};

/**
 * Link a provider to an already-authenticated user (the explicit "connect another
 * account" action). Rejects if that provider account is linked elsewhere.
 */
export const linkIdentity = async (
  proteus: IProteusSession,
  userId: string,
  provider: AuthProvider,
  profile: NormalizedProfile,
): Promise<void> => {
  const existing = await proteus
    .repository(UserIdentity)
    .findOne({ provider, subject: profile.subject });
  if (existing && existing.userId !== userId) {
    throw new ConflictError("That account is already linked to another user", {
      code: "identity_already_linked",
      data: { provider },
    });
  }
  if (existing) {
    await refreshIdentity(proteus, existing, profile);
    return;
  }
  await createIdentity(proteus, userId, provider, profile);
};
