import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// DB-backed: exercises the real User/UserIdentity/Session tables (column mapping,
// the enum kinds, the (provider,subject) unique constraint, timestamp TTL). Opt-in
// like the search integration test — enable with DB_TESTS=1 against a synced DB:
//   set -a; . ./.env; set +a; DB_TESTS=1 npx vitest run integration
// The session/user model needs no OAuth, so this is testable without provider creds.
const RUN = !!process.env.DB_TESTS;
const uniq = () => randomBytes(6).toString("hex");

describe.skipIf(!RUN)("auth model [integration]", () => {
  let source: (typeof import("../../proteus/postgres/source.js"))["source"];
  let session: ReturnType<typeof source.session>;
  let sessionFns: typeof import("./session.js");
  let resolveUserFns: typeof import("./resolve-user.js");
  let entities: typeof import("../../proteus/postgres/entities/index.js");

  beforeAll(async () => {
    ({ source } = await import("../../proteus/postgres/source.js"));
    sessionFns = await import("./session.js");
    resolveUserFns = await import("./resolve-user.js");
    entities = await import("../../proteus/postgres/entities/index.js");
    await source.connect();
    session = source.session();
  });
  afterAll(async () => {
    if (source) await source.disconnect();
  });

  it("createSession persists; resolveSession round-trips; wrong/expired/revoked → null", async () => {
    const { Session, SessionKind } = entities;
    const userId = `usr_intg_${uniq()}`;
    const { token, session: row } = await sessionFns.createSession(
      session,
      userId,
      SessionKind.App,
    );

    // round-trips by token; app TTL is far in the future
    const found = await sessionFns.resolveSession(session, token);
    expect(found?.id).toBe(row.id);
    expect(found?.userId).toBe(userId);
    expect(found!.expiresAt.getTime()).toBeGreaterThan(Date.now());

    // wrong token → null
    expect(await sessionFns.resolveSession(session, "not-a-real-token")).toBeNull();

    // revoke → null
    await session.repository(Session).delete({ id: row.id });
    expect(await sessionFns.resolveSession(session, token)).toBeNull();
  });

  it("resolveSession rejects an expired row", async () => {
    const { Session, SessionKind } = entities;
    const repo = session.repository(Session);
    const token = randomBytes(24).toString("base64url");
    const row = await repo.save(
      repo.create({
        userId: `usr_intg_${uniq()}`,
        kind: SessionKind.Web,
        tokenHash: sessionFns.hashToken(token),
        expiresAt: new Date(Date.now() - 60_000),
      }),
    );
    expect(await sessionFns.resolveSession(session, token)).toBeNull();
    await repo.delete({ id: row.id });
  });

  it("resolveUser creates then returns the same user for a repeat login", async () => {
    const { User, UserIdentity, AuthProvider } = entities;
    const profile = {
      subject: `sub_intg_${uniq()}`,
      email: null,
      emailVerified: false,
      handle: "IntegrationTester",
      avatarUrl: null,
    };

    const first = await resolveUserFns.resolveUser(
      session,
      AuthProvider.Discord,
      profile,
    );
    expect(first.displayName).toBe("IntegrationTester");

    const second = await resolveUserFns.resolveUser(
      session,
      AuthProvider.Discord,
      profile,
    );
    expect(second.id).toBe(first.id); // returning identity, not a new account

    const identities = await session.repository(UserIdentity).find({ userId: first.id });
    expect(identities).toHaveLength(1);
    expect(identities[0].provider).toBe(AuthProvider.Discord);

    // cleanup
    await session.repository(UserIdentity).delete({ userId: first.id });
    await session.repository(User).delete({ id: first.id });
  });
});
