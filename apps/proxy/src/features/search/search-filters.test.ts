import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildSongWhere } from "./search-filters.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

describe("buildSongWhere", () => {
  it("is empty when nothing constrains the songs", () => {
    expect(buildSongWhere(req({}))).toEqual({});
  });

  it("maps an exact name filter to a column equality", () => {
    expect(
      buildSongWhere(
        req({ text: { name: [{ value: "Master of Puppets", match: "exact" }] } }),
      ),
    ).toEqual({
      $and: [{ name: "Master of Puppets" }],
    });
  });

  it("maps a fuzzy artist filter to an ILIKE substring on artistCredit", () => {
    expect(buildSongWhere(req({ text: { artist: [{ value: "metallica" }] } }))).toEqual({
      $and: [{ artistCredit: { $ilike: "%metallica%" } }],
    });
  });

  it("negates with $not", () => {
    expect(
      buildSongWhere(
        req({ text: { name: [{ value: "live", match: "fuzzy", negate: true }] } }),
      ),
    ).toEqual({
      $and: [{ $not: { name: { $ilike: "%live%" } } }],
    });
  });

  it("ANDs multiple filters across fields", () => {
    const where = buildSongWhere(
      req({
        text: { name: [{ value: "puppets" }], year: [{ value: "1986", match: "exact" }] },
      }),
    );
    expect(where).toEqual({
      $and: [{ name: { $ilike: "%puppets%" } }, { year: "1986" }],
    });
  });

  it("maps the free-text query to an ILIKE OR across name + artistCredit", () => {
    expect(buildSongWhere(req({ query: "dragonforce" }))).toEqual({
      $and: [
        {
          $or: [
            { name: { $ilike: "%dragonforce%" } },
            { artistCredit: { $ilike: "%dragonforce%" } },
          ],
        },
      ],
    });
  });
});
