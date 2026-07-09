import { searchRequestSchema } from "@fretwork/contract";
import { describe, expect, it } from "vitest";
import { buildSongWhere } from "./song-where.js";

const req = (over: Record<string, unknown>) => searchRequestSchema.parse(over);

// Every result starts with this: orphan songs (0 charts) are always excluded.
const notOrphan = { chartCount: { $gt: 0 } };

describe("buildSongWhere", () => {
  it("excludes orphan songs even when nothing else constrains", () => {
    expect(buildSongWhere(req({}))).toEqual({ $and: [notOrphan] });
  });

  it("maps the free-text query to an ILIKE OR across name + artistCredit", () => {
    expect(buildSongWhere(req({ query: "dragonforce" }))).toEqual({
      $and: [
        notOrphan,
        {
          $or: [
            { name: { $ilike: "%dragonforce%" } },
            { artistCredit: { $ilike: "%dragonforce%" } },
          ],
        },
      ],
    });
  });

  it("filters the direct FK columns by id ($in): artist / album / genre", () => {
    expect(
      buildSongWhere(
        req({
          artistIds: ["art_1", "art_2"],
          albumIds: ["alb_1"],
          genreIds: ["gnr_1"],
        }),
      ),
    ).toEqual({
      $and: [
        notOrphan,
        { artistId: { $in: ["art_1", "art_2"] } },
        { albumId: { $in: ["alb_1"] } },
        { genreId: { $in: ["gnr_1"] } },
      ],
    });
  });

  it("query + id filters compose (query OR, then the id filters AND'd on)", () => {
    expect(buildSongWhere(req({ query: "master", artistIds: ["art_1"] }))).toEqual({
      $and: [
        notOrphan,
        {
          $or: [
            { name: { $ilike: "%master%" } },
            { artistCredit: { $ilike: "%master%" } },
          ],
        },
        { artistId: { $in: ["art_1"] } },
      ],
    });
  });
});
