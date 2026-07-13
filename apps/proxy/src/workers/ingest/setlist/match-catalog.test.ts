import { songKey } from "@fretwork/core";
import type { PoolClient } from "pg";
import { beforeAll, describe, expect, it } from "vitest";
import { buildCatalogIndex, matchSong, type CatalogIndex } from "./match-catalog.js";

type Row = { id: string; song_key: string; artist: string; name: string };

const song = (id: string, artist: string, name: string): Row => ({
  id,
  song_key: songKey(artist, name),
  artist,
  name,
});

// The catalog credits the real primary artist and puts the guest in the NAME; the curated
// tracklists credit the guest as the primary. The Kartikeya row is the trap: a COVER whose
// trailing parenthetical names the original artists — it must never lend them a credit.
const CATALOG: Array<Row> = [
  song("sng_cover", "Kartikeya", "Uptown Funk (Mark Ronson & Bruno Mars Cover)"),
  song("sng_uptown", "Mark Ronson", "Uptown Funk (feat. Bruno Mars)"),
  song("sng_band", "Brad Paisley", "Start a Band (feat. Keith Urban)"),
  song(
    "sng_recession",
    "Jeff Allen",
    "Recession (feat. Noelle LeBlanc and Naoko Takamoto)",
  ),
  song("sng_bracket", "DJ Foo", "Night Drive [ft. Jane Doe]"),
  song("sng_live", "Some Band", "Ballad (Live at Wembley)"),
  song("sng_baba", "The Who", "Baba O'Riley"),
  song("sng_sweet", "Guns N' Roses", "Sweet Child O' Mine"),
];

const client = {
  query: async () => ({ rows: CATALOG }),
} as unknown as PoolClient;

describe("matchSong", () => {
  let index: CatalogIndex;

  beforeAll(async () => {
    index = await buildCatalogIndex(client);
  });

  describe("exact + same-artist fuzzy (unchanged)", () => {
    it("matches on the exact songKey", () => {
      expect(matchSong(index, "The Who", "Baba O'Riley")).toBe("sng_baba");
    });

    it("matches a near-miss name under the same folded artist", () => {
      // "sweetchildofmine" vs "sweetchildomine" — one edit, similarity 0.94
      expect(matchSong(index, "Guns N' Roses", "Sweet Child of Mine")).toBe("sng_sweet");
    });

    it("returns null for a song that simply isn't in the catalog", () => {
      expect(matchSong(index, "Nobody At All", "Never Charted")).toBeNull();
    });
  });

  describe("featured-artist fallback", () => {
    it.each([
      ["Keith Urban", "Start a Band", "sng_band"],
      ["Bruno Mars", "Uptown Funk", "sng_uptown"],
      ["Noelle LeBlanc", "Recession", "sng_recession"],
    ])("resolves the curated (%s, %s) to the feat. song", (artist, name, expected) => {
      expect(matchSong(index, artist, name)).toBe(expected);
    });

    it("credits every artist named in the clause, not just the first", () => {
      expect(matchSong(index, "Naoko Takamoto", "Recession")).toBe("sng_recession");
    });

    it("still prefers the primary artist's own song over a feat. credit", () => {
      expect(matchSong(index, "Mark Ronson", "Uptown Funk")).toBe("sng_uptown");
    });

    it("reads a bracketed [ft. …] clause too", () => {
      expect(matchSong(index, "Jane Doe", "Night Drive")).toBe("sng_bracket");
    });

    it("tolerates a fuzzy base name (similarity >= 0.9)", () => {
      expect(matchSong(index, "Bruno Mars", "Uptown Fnk")).toBe("sng_uptown");
    });
  });

  describe("non-feat parentheticals must not credit anyone", () => {
    it("does NOT match the Kartikeya cover for (Bruno Mars, Uptown Funk)", () => {
      // The cover is listed FIRST in the catalog, so insertion order can't fake the pass:
      // only the explicit `feat.` clause may credit Bruno Mars.
      expect(matchSong(index, "Bruno Mars", "Uptown Funk")).not.toBe("sng_cover");
    });

    it("still matches the cover under its OWN artist", () => {
      expect(matchSong(index, "Kartikeya", "Uptown Funk")).toBe("sng_cover");
    });

    it("does not read artists out of a (Live at …) clause", () => {
      expect(matchSong(index, "Wembley", "Ballad")).toBeNull();
    });
  });
});
