import { describe, expect, it } from "vitest";
import {
  fold,
  isDegenerateSongKey,
  isSameSong,
  similarity,
  songKey,
} from "./identity.js";

describe("fold", () => {
  it("drops parentheticals so variants collapse together", () => {
    expect(fold("Master of Puppets (Live)")).toBe("masterofpuppets");
    expect(fold("Master of Puppets (S&M)")).toBe("masterofpuppets");
    expect(fold("Master of Puppets")).toBe("masterofpuppets");
  });

  it("strips diacritics, a leading 'the', and non-alphanumerics", () => {
    expect(fold("Blue Öyster Cult")).toBe("blueoystercult");
    expect(fold("The Beatles")).toBe("beatles");
    expect(fold("AC/DC")).toBe("acdc");
  });

  it("normalizes ampersands to 'and'", () => {
    expect(fold("Simon & Garfunkel")).toBe("simonandgarfunkel");
  });

  it("is null-safe", () => {
    expect(fold(null)).toBe("");
    expect(fold(undefined)).toBe("");
  });

  it("keeps non-Latin scripts instead of folding them away (Unicode-aware)", () => {
    // Cyrillic + CJK previously folded to "" and merged into one phantom song.
    expect(fold("Электрофорез")).toBe("электрофорез");
    expect(fold("梅干茶漬け")).toBe("梅干茶漬け");
    expect(songKey("Электрофорез", "Фотограф")).not.toBe(
      songKey("梅干茶漬け", "ひよっ子サンタと雪の街"),
    );
  });
});

describe("isDegenerateSongKey", () => {
  it("flags a key with no identity on either side", () => {
    expect(isDegenerateSongKey(songKey("@@@", "()"))).toBe(true);
    expect(isDegenerateSongKey(songKey("Metallica", "One"))).toBe(false);
  });
});

describe("songKey", () => {
  it("folds artist and name into a grouping identity", () => {
    expect(songKey("Metallica", "Master of Puppets (Live)")).toBe(
      "metallica|masterofpuppets",
    );
  });

  it("collapses parenthetical variants of the same song", () => {
    expect(songKey("Metallica", "Master of Puppets")).toBe(
      songKey("Metallica", "Master of Puppets (S&M)"),
    );
  });
});

describe("similarity / isSameSong", () => {
  it("scores identical strings as 1 and disjoint as low", () => {
    expect(similarity("metallica", "metallica")).toBe(1);
    expect(similarity("metallica", "madonna")).toBeLessThan(0.5);
  });

  it("treats parenthetical variants as the same song (within floors)", () => {
    expect(
      isSameSong(
        { artist: "Metallica", name: "Master of Puppets" },
        { artist: "Metallica", name: "Master of Puppets (Live)" },
      ),
    ).toBe(true);
  });

  it("rejects a different song by the same artist", () => {
    expect(
      isSameSong(
        { artist: "Metallica", name: "Master of Puppets" },
        { artist: "Metallica", name: "Enter Sandman" },
      ),
    ).toBe(false);
  });
});
