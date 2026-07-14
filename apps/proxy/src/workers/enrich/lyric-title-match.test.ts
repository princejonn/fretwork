import { describe, expect, it } from "vitest";
import { lyricTitleMatches } from "./lyric-title-match.js";

describe("lyricTitleMatches", () => {
  it("accepts an exact title", () => {
    expect(lyricTitleMatches("All My Life", "All My Life")).toBe(true);
  });

  it("accepts a diacritics-only difference (same song, same words)", () => {
    expect(lyricTitleMatches("La Feria de Cepillin", "La Feria de Cepillín")).toBe(true);
    expect(
      lyricTitleMatches(
        "voce nao sabe quantas horas eu passei olhando pra voce",
        "Você Não Sabe Quantas Horas Eu Passei Olhando pra Você",
      ),
    ).toBe(true);
  });

  it("accepts differing feat.-credits — a performer, not a different recording", () => {
    expect(
      lyricTitleMatches(
        "Dead Memory (feat. Jake Luhrs)",
        "Dead Memory (feat. Jake Luhrs of August Burns Red)",
      ),
    ).toBe(true);
    expect(lyricTitleMatches("Sidewalks", "Sidewalks (ft. Kendrick Lamar)")).toBe(true);
  });

  // THE case that made this guard exist: a Korean track matched to its Japanese re-recording, which
  // would put Japanese words on a Korean song. Wrong-language lyrics are worse than no lyrics.
  it("REJECTS a different-language version", () => {
    expect(lyricTitleMatches("LATATA", "LATATA (Japanese ver.)")).toBe(false);
    expect(lyricTitleMatches("Gee", "Gee - Japanese Version")).toBe(false);
  });

  it("REJECTS other re-recordings — live, acoustic, remaster, karaoke, sped up", () => {
    expect(lyricTitleMatches("One", "One (Live)")).toBe(false);
    expect(lyricTitleMatches("Creep", "Creep (Acoustic)")).toBe(false);
    expect(lyricTitleMatches("Enter Sandman", "Enter Sandman - 2021 Remaster")).toBe(
      false,
    );
    expect(lyricTitleMatches("Toxicity", "Toxicity (Karaoke Version)")).toBe(false);
    expect(lyricTitleMatches("Sweater Weather", "Sweater Weather (Sped Up)")).toBe(false);
  });

  it("REJECTS in BOTH directions — our live chart must not take the studio words", () => {
    expect(lyricTitleMatches("One (Live)", "One")).toBe(false);
  });

  it("accepts a qualifier both sides share, in either notation", () => {
    expect(
      lyricTitleMatches("SCARLET (Memories Reimagined)", "SCARLET - Memories Reimagined"),
    ).toBe(true);
    expect(lyricTitleMatches("One (Live)", "One (Live)")).toBe(true);
  });

  it("rejects a different song outright", () => {
    expect(lyricTitleMatches("All My Life", "My Hero")).toBe(false);
  });

  it("rejects an empty/unfoldable title rather than matching everything", () => {
    expect(lyricTitleMatches("", "Anything")).toBe(false);
    expect(lyricTitleMatches("(Live)", "Anything")).toBe(false);
  });
});
