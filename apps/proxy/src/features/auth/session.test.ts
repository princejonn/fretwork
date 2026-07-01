import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { Session, SessionKind } from "../../proteus/postgres/entities/index.js";
import { createSession, hashToken, resolveSession } from "./session.js";

const withRepo = (repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return proteus;
};

describe("hashToken", () => {
  it("is a deterministic 64-char hex sha256", () => {
    const a = hashToken("token-x");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken("token-x")).toBe(a);
    expect(hashToken("token-y")).not.toBe(a);
  });
});

describe("createSession", () => {
  it("mints an opaque token, stores only its hash, app TTL ≈ 99 years", async () => {
    const repo = createMockRepository(); // create/save echo by default
    const { token, session } = await createSession(
      withRepo(repo),
      "usr1",
      SessionKind.App,
    );

    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(20);
    expect(session.tokenHash).toBe(hashToken(token));
    expect(session.tokenHash).not.toBe(token); // hash stored, not the token
    expect(session.userId).toBe("usr1");
    const years = (session.expiresAt.getTime() - Date.now()) / (365 * 24 * 3600 * 1000);
    expect(years).toBeGreaterThan(90);
  });

  it("web sessions get a ~1 year TTL", async () => {
    const repo = createMockRepository();
    const { session } = await createSession(withRepo(repo), "usr1", SessionKind.Web);
    const days = (session.expiresAt.getTime() - Date.now()) / (24 * 3600 * 1000);
    expect(days).toBeGreaterThan(360);
    expect(days).toBeLessThan(370);
  });
});

describe("resolveSession", () => {
  it("returns null for no token and never hits the repo", async () => {
    const repo = createMockRepository();
    expect(await resolveSession(withRepo(repo), null)).toBeNull();
    expect(repo.findOne).not.toHaveBeenCalled();
  });

  it("returns the session for a live token, looked up by hash", async () => {
    const repo = createMockRepository();
    const future = new Date(Date.now() + 60_000);
    repo.findOne.mockResolvedValue({ id: "ses_1", expiresAt: future } as never);
    const session = await resolveSession(withRepo(repo), "tok");
    expect(session?.id).toBe("ses_1");
    expect(repo.findOne).toHaveBeenCalledWith({ tokenHash: hashToken("tok") });
  });

  it("rejects an expired session", async () => {
    const repo = createMockRepository();
    repo.findOne.mockResolvedValue({
      id: "ses_old",
      expiresAt: new Date(Date.now() - 1000),
    } as never);
    expect(await resolveSession(withRepo(repo), "tok")).toBeNull();
  });
});
