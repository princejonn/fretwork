import { describe, expect, it } from "vitest";
import { primaryArtist } from "./artist.js";

describe("primaryArtist", () => {
  it("takes the primary before an inline feat./ft./featuring", () => {
    expect(primaryArtist("Eminem feat. Rihanna")).toBe("Eminem");
    expect(primaryArtist("ALI feat. AKLO")).toBe("ALI");
    expect(primaryArtist("Aaron Smith ft Luvli")).toBe("Aaron Smith");
    expect(primaryArtist("Someone featuring Another")).toBe("Someone");
  });

  it("strips a (feat. …) parenthetical", () => {
    expect(primaryArtist("Altermind (feat. Lauren Babic)")).toBe("Altermind");
  });

  it("leaves band names with & or , intact", () => {
    expect(primaryArtist("Simon & Garfunkel")).toBe("Simon & Garfunkel");
    expect(primaryArtist("Earth, Wind & Fire")).toBe("Earth, Wind & Fire");
  });

  it("does not match feat/ft inside a word, and is null-safe", () => {
    expect(primaryArtist("Daft Punk")).toBe("Daft Punk");
    expect(primaryArtist("Metallica")).toBe("Metallica");
    expect(primaryArtist(null)).toBe("");
  });

  it("never blanks out a value that starts with feat", () => {
    expect(primaryArtist("feat. Someone")).toBe("feat. Someone");
  });
});
