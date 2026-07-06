import { describe, expect, it } from "vitest";
import { ODESLI_COOLDOWN_MAX_MS, odesliCooldownMs } from "./odesli-backoff.js";

describe("odesliCooldownMs", () => {
  it("doubles from 15 minutes per consecutive rate-limit", () => {
    expect(odesliCooldownMs(0)).toBe(15 * 60_000);
    expect(odesliCooldownMs(1)).toBe(30 * 60_000);
    expect(odesliCooldownMs(2)).toBe(60 * 60_000);
    expect(odesliCooldownMs(3)).toBe(120 * 60_000);
  });

  it("caps at 6 hours", () => {
    expect(odesliCooldownMs(5)).toBe(ODESLI_COOLDOWN_MAX_MS);
    expect(odesliCooldownMs(20)).toBe(ODESLI_COOLDOWN_MAX_MS);
  });
});
