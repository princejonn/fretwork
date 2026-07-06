import { describe, expect, it } from "vitest";
import { PROVIDER_META, providerMeta } from "./providers";

describe("providerMeta", () => {
  it("returns brand metadata for a known provider", () => {
    expect(providerMeta("spotify")).toBe(PROVIDER_META.spotify);
    expect(providerMeta("appleMusic").label).toBe("Apple Music");
    expect(providerMeta("tidal").color).toBe("#000000");
  });

  it("falls back to a neutral chip for an unknown provider", () => {
    const meta = providerMeta("bandcamp");
    expect(meta.label).toBe("bandcamp");
    expect(meta.path.length).toBeGreaterThan(0);
  });
});
