import { describe, expect, it } from "vitest";
import { isPlaceholderAlbum } from "./album.js";

describe("isPlaceholderAlbum", () => {
  it("flags empty / junk / unknown placeholders", () => {
    for (const v of [
      "",
      " ",
      "-",
      "n/a",
      "Single",
      "YouTube",
      "Various Albums",
      "Unknown Album",
    ]) {
      expect(isPlaceholderAlbum(v)).toBe(true);
    }
    expect(isPlaceholderAlbum(null)).toBe(true);
  });

  it("keeps real album names", () => {
    expect(isPlaceholderAlbum("Master of Puppets")).toBe(false);
    expect(isPlaceholderAlbum("Inhuman Rampage")).toBe(false);
  });
});
