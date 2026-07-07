import { describe, expect, it } from "vitest";
import { pickPreview } from "./pick-preview.js";

const link = (provider: string, previewUrl: string | null) => ({ provider, previewUrl });

describe("pickPreview", () => {
  it("prefers Apple over Deezer", () => {
    expect(pickPreview([link("deezer", "d.mp3"), link("appleMusic", "a.m4a")])).toEqual({
      url: "a.m4a",
      provider: "appleMusic",
    });
  });

  it("falls back to Deezer, then any provider with a preview", () => {
    expect(pickPreview([link("deezer", "d.mp3")])).toEqual({
      url: "d.mp3",
      provider: "deezer",
    });
    expect(pickPreview([link("tidal", "t.mp3")])).toEqual({
      url: "t.mp3",
      provider: "tidal",
    });
  });

  it("ignores links without a preview and returns null when none has one", () => {
    expect(pickPreview([link("spotify", null), link("youtube", null)])).toBeNull();
    expect(pickPreview([])).toBeNull();
  });
});
