import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import {
  Session,
  SessionKind,
  User,
  UserIdentity,
} from "../../proteus/postgres/entities/index.js";
import { logoutHandler } from "./handlers/logout-handler.js";
import { revokeSessionHandler } from "./handlers/revoke-session-handler.js";
import { revokeSessionsHandler } from "./handlers/revoke-sessions-handler.js";
import { sessionsHandler } from "./handlers/sessions-handler.js";
import { unlinkIdentityHandler } from "./handlers/unlink-identity-handler.js";
import { getAuth, requireSession } from "./session-middleware.js";
import { hashToken } from "./session.js";

type Repos = Partial<{
  session: ReturnType<typeof createMockRepository>;
  user: ReturnType<typeof createMockRepository>;
  identity: ReturnType<typeof createMockRepository>;
}>;

const proteusWith = (repos: Repos) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) => {
    if (entity === Session) return repos.session!;
    if (entity === User) return repos.user!;
    if (entity === UserIdentity) return repos.identity!;
    throw new Error("unexpected entity");
  });
  return proteus;
};

const future = () => new Date(Date.now() + 60_000);
const past = () => new Date(Date.now() - 60_000);

const ctxWith = (over: {
  auth?: unknown;
  proteus?: unknown;
  data?: unknown;
  headers?: Record<string, string>;
  cookieDel?: () => unknown;
}) =>
  ({
    state: over.auth ? { auth: over.auth } : {},
    proteus: over.proteus,
    data: over.data ?? {},
    get: (h: string) => over.headers?.[h.toLowerCase()] ?? "",
    cookies: {
      del: over.cookieDel ?? (async () => {}),
      get: async () => null,
      set: async () => {},
    },
  }) as never;

describe("getAuth", () => {
  it("throws if requireSession did not run", () => {
    expect(() => getAuth(ctxWith({}))).toThrow(/middleware not applied/i);
  });
});

describe("requireSession", () => {
  it("401s when there is no token", async () => {
    const proteus = proteusWith({ session: createMockRepository() });
    const next = vi.fn();
    await expect(requireSession(ctxWith({ proteus }), next)).rejects.toMatchObject({
      status: 401,
      code: "not_authenticated",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches { user, session } and calls next for a live bearer token", async () => {
    const session = createMockRepository();
    session.findOne.mockResolvedValue({
      id: "ses_1",
      userId: "usr_1",
      expiresAt: future(),
    } as never);
    const user = createMockRepository();
    user.findOne.mockResolvedValue({ id: "usr_1", displayName: "Alice" } as never);
    const proteus = proteusWith({ session, user });
    const ctx = ctxWith({ proteus, headers: { authorization: "Bearer tok" } });
    const next = vi.fn();

    await requireSession(ctx, next);

    expect(session.findOne).toHaveBeenCalledWith({ tokenHash: hashToken("tok") });
    expect(next).toHaveBeenCalled();
    const auth = getAuth(ctx);
    expect(auth.user.id).toBe("usr_1");
    expect(auth.session.id).toBe("ses_1");
  });
});

describe("logoutHandler", () => {
  it("deletes the current session and clears the cookie", async () => {
    const session = createMockRepository();
    const cookieDel = vi.fn();
    const ctx = ctxWith({
      auth: { user: { id: "usr_1" }, session: { id: "ses_1" } },
      proteus: proteusWith({ session }),
      cookieDel,
    });
    const result = await logoutHandler(ctx);
    expect(session.delete).toHaveBeenCalledWith({ id: "ses_1" });
    expect(cookieDel).toHaveBeenCalled();
    expect(result?.body).toEqual({ ok: true });
  });
});

describe("sessionsHandler", () => {
  it("lists active sessions, flags current, hides expired", async () => {
    const session = createMockRepository();
    session.find.mockResolvedValue([
      { id: "ses_1", kind: SessionKind.App, createdAt: new Date(), expiresAt: future() },
      { id: "ses_2", kind: SessionKind.Web, createdAt: new Date(), expiresAt: future() },
      { id: "ses_old", kind: SessionKind.Web, createdAt: new Date(), expiresAt: past() },
    ] as never);
    const ctx = ctxWith({
      auth: { user: { id: "usr_1" }, session: { id: "ses_1" } },
      proteus: proteusWith({ session }),
    });

    const result = await sessionsHandler(ctx);
    const data = result!.body!.data;
    expect(data.map((s) => s.id)).toEqual(["ses_1", "ses_2"]); // expired hidden
    expect(data.find((s) => s.id === "ses_1")!.current).toBe(true);
    expect(data.find((s) => s.id === "ses_2")!.current).toBe(false);
  });
});

describe("revokeSessionHandler", () => {
  const ctxFor = (found: unknown, session = createMockRepository()) => {
    session.findOne.mockResolvedValue(found as never);
    return {
      ctx: ctxWith({
        auth: { user: { id: "usr_1" }, session: { id: "ses_cur" } },
        proteus: proteusWith({ session }),
        data: { sessionId: "ses_x" },
      }),
      session,
    };
  };

  it("revokes a session the user owns", async () => {
    const { ctx, session } = ctxFor({ id: "ses_x", userId: "usr_1" });
    await revokeSessionHandler(ctx);
    expect(session.delete).toHaveBeenCalledWith({ id: "ses_x" });
  });

  it("404s for another user's session", async () => {
    const { ctx, session } = ctxFor({ id: "ses_x", userId: "someone_else" });
    await expect(revokeSessionHandler(ctx)).rejects.toMatchObject({
      code: "session_not_found",
    });
    expect(session.delete).not.toHaveBeenCalled();
  });

  it("404s when the session does not exist", async () => {
    const { ctx } = ctxFor(null);
    await expect(revokeSessionHandler(ctx)).rejects.toMatchObject({
      code: "session_not_found",
    });
  });
});

describe("revokeSessionsHandler", () => {
  it("revokes every session except the current one", async () => {
    const session = createMockRepository();
    session.find.mockResolvedValue([
      { id: "ses_cur" },
      { id: "ses_a" },
      { id: "ses_b" },
    ] as never);
    const ctx = ctxWith({
      auth: { user: { id: "usr_1" }, session: { id: "ses_cur" } },
      proteus: proteusWith({ session }),
    });

    const result = await revokeSessionsHandler(ctx);
    expect(result?.body).toEqual({ revoked: 2 });
    // one delete over the others (not the current one)
    expect(session.delete).toHaveBeenCalledTimes(1);
    expect(session.delete).toHaveBeenCalledWith({ id: { $in: ["ses_a", "ses_b"] } });
  });

  it("revokes nothing (idempotent) when only the current session exists", async () => {
    const session = createMockRepository();
    session.find.mockResolvedValue([{ id: "ses_cur" }] as never);
    const ctx = ctxWith({
      auth: { user: { id: "usr_1" }, session: { id: "ses_cur" } },
      proteus: proteusWith({ session }),
    });

    const result = await revokeSessionsHandler(ctx);
    expect(result?.body).toEqual({ revoked: 0 });
    expect(session.delete).not.toHaveBeenCalled();
  });
});

describe("unlinkIdentityHandler", () => {
  const ctxFor = (identities: unknown[]) => {
    const identity = createMockRepository();
    identity.find.mockResolvedValue(identities as never);
    return {
      identity,
      ctx: ctxWith({
        auth: { user: { id: "usr_1" }, session: { id: "ses_1" } },
        proteus: proteusWith({ identity }),
        data: { identityId: "uid_1" },
      }),
    };
  };

  it("unlinks when more than one identity remains", async () => {
    const { ctx, identity } = ctxFor([{ id: "uid_1" }, { id: "uid_2" }]);
    await unlinkIdentityHandler(ctx);
    expect(identity.delete).toHaveBeenCalledWith({ id: "uid_1" });
  });

  it("refuses to unlink the only identity", async () => {
    const { ctx, identity } = ctxFor([{ id: "uid_1" }]);
    await expect(unlinkIdentityHandler(ctx)).rejects.toMatchObject({
      code: "cannot_unlink_last_identity",
    });
    expect(identity.delete).not.toHaveBeenCalled();
  });

  it("404s when the identity is not the user's", async () => {
    const { ctx } = ctxFor([{ id: "uid_2" }, { id: "uid_3" }]);
    await expect(unlinkIdentityHandler(ctx)).rejects.toMatchObject({
      code: "identity_not_found",
    });
  });
});
