import { describe, expect, it } from "vitest";
import { discordProvider } from "./discord.js";
import { googleProvider } from "./google.js";

describe("googleProvider.mapProfile", () => {
  it("maps the OIDC userinfo claims", () => {
    expect(
      googleProvider.mapProfile({
        sub: "108",
        email: "alice@gmail.com",
        email_verified: true,
        name: "Alice",
        picture: "https://lh3/p.jpg",
      }),
    ).toEqual({
      subject: "108",
      email: "alice@gmail.com",
      emailVerified: true,
      handle: "Alice",
      avatarUrl: "https://lh3/p.jpg",
    });
  });

  it("degrades safely on missing fields", () => {
    expect(googleProvider.mapProfile({})).toEqual({
      subject: "",
      email: null,
      emailVerified: false,
      handle: null,
      avatarUrl: null,
    });
  });
});

describe("discordProvider.mapProfile", () => {
  it("maps /users/@me, prefers global_name, builds the avatar CDN url", () => {
    expect(
      discordProvider.mapProfile({
        id: "42",
        username: "alice_legacy",
        global_name: "Alice",
        email: "alice@discord.com",
        verified: true,
        avatar: "abc123",
      }),
    ).toEqual({
      subject: "42",
      email: "alice@discord.com",
      emailVerified: true,
      handle: "Alice",
      avatarUrl: "https://cdn.discordapp.com/avatars/42/abc123.png",
    });
  });

  it("falls back to username and null avatar", () => {
    const r = discordProvider.mapProfile({ id: "7", username: "bob", verified: false });
    expect(r.handle).toBe("bob");
    expect(r.avatarUrl).toBeNull();
    expect(r.emailVerified).toBe(false);
  });
});
