import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import {
  AuthProvider,
  User,
  UserIdentity,
} from "../../proteus/postgres/entities/index.js";
import { linkIdentity, resolveUser } from "./resolve-user.js";
import type { NormalizedProfile } from "./providers/provider.js";

const profile = (over: Partial<NormalizedProfile> = {}): NormalizedProfile => ({
  subject: "sub1",
  email: "alice@x.com",
  emailVerified: true,
  handle: "Alice",
  avatarUrl: "https://x/a.png",
  ...over,
});

const setup = () => {
  const users = createMockRepository();
  const identities = createMockRepository();
  // No matches by default (the mock would otherwise echo criteria as a hit).
  // create/save echo by default, so a created user reflects the fields we passed.
  users.findOne.mockResolvedValue(null);
  identities.findOne.mockResolvedValue(null);
  const proteus = createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) =>
    entity === User ? users : identities,
  );
  return { proteus, users, identities };
};

describe("resolveUser", () => {
  it("returns the existing user for a returning identity (and refreshes it)", async () => {
    const { proteus, users, identities } = setup();
    identities.findOne.mockResolvedValue({
      id: "uid1",
      userId: "usr1",
      provider: "google",
      subject: "sub1",
    } as never);
    users.findOne.mockResolvedValue({ id: "usr1", displayName: "Alice" } as never);

    const user = await resolveUser(proteus, AuthProvider.Google, profile());

    expect(user.id).toBe("usr1");
    expect(identities.save).toHaveBeenCalled(); // display bits refreshed
    expect(users.save).not.toHaveBeenCalled();
  });

  it("auto-links a new identity onto an account matched by verified email", async () => {
    const { proteus, users, identities } = setup();
    users.findOne.mockResolvedValue({ id: "usr2", email: "alice@x.com" } as never);

    const user = await resolveUser(proteus, AuthProvider.Discord, profile());

    expect(user.id).toBe("usr2");
    expect(identities.save).toHaveBeenCalled(); // identity linked
    expect(users.save).not.toHaveBeenCalled(); // no new account
  });

  it("does NOT auto-link OR store an unverified email — creates a clean account", async () => {
    const { proteus, users, identities } = setup();

    const user = await resolveUser(
      proteus,
      AuthProvider.Discord,
      profile({ emailVerified: false }),
    );

    expect(user.displayName).toBe("Alice"); // new account from the echoed create
    expect(user.email).toBeNull(); // unverified email is NOT persisted (anti pre-hijack)
    expect(users.findOne).not.toHaveBeenCalled(); // never looked up by email
    expect(users.save).toHaveBeenCalled();
    expect(identities.save).toHaveBeenCalled();
  });

  it("persists a VERIFIED email on a new account", async () => {
    const { proteus } = setup();
    const user = await resolveUser(proteus, AuthProvider.Google, profile());
    expect(user.email).toBe("alice@x.com");
  });

  it("re-points an orphaned identity (its user is gone) to a fresh account", async () => {
    const { proteus, users, identities } = setup();
    identities.findOne.mockResolvedValue({
      id: "uid1",
      userId: "gone",
      provider: "google",
      subject: "sub1",
    } as never);
    users.findOne.mockResolvedValue(null); // orphan: the referenced user is missing

    const user = await resolveUser(proteus, AuthProvider.Google, profile());

    expect(user.displayName).toBe("Alice"); // a fresh account was created
    expect(users.save).toHaveBeenCalled(); // createUser
    expect(identities.save).toHaveBeenCalled(); // identity re-pointed (no re-insert)
  });

  it("creates a new user + identity, deriving displayName (handle → email → Player)", async () => {
    const { proteus, users } = setup();

    const withHandle = await resolveUser(proteus, AuthProvider.Google, profile());
    expect(withHandle.displayName).toBe("Alice");

    const noHandle = await resolveUser(
      proteus,
      AuthProvider.Google,
      profile({ handle: null, email: "charlie@x.com" }),
    );
    expect(noHandle.displayName).toBe("charlie");

    const nothing = await resolveUser(
      proteus,
      AuthProvider.Google,
      profile({ handle: null, email: null, emailVerified: false }),
    );
    expect(nothing.displayName).toBe("Player");
    expect(users.save).toHaveBeenCalledTimes(3);
  });
});

describe("linkIdentity", () => {
  it("rejects when the provider account is linked to a different user", async () => {
    const { proteus, identities } = setup();
    identities.findOne.mockResolvedValue({
      id: "uid9",
      userId: "other",
      provider: "google",
      subject: "sub1",
    } as never);

    await expect(
      linkIdentity(proteus, "usr1", AuthProvider.Google, profile()),
    ).rejects.toMatchObject({ code: "identity_already_linked" });
  });

  it("links a fresh identity to the current user", async () => {
    const { proteus, identities } = setup();
    await linkIdentity(proteus, "usr1", AuthProvider.Discord, profile());
    expect(identities.save).toHaveBeenCalled();
  });
});
