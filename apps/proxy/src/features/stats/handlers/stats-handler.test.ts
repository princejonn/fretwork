import { catalogStatsSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import {
  Album,
  Artist,
  Author,
  Chart,
  Genre,
  Setlist,
  Song,
} from "../../../proteus/postgres/entities/index.js";
import { statsHandler } from "./stats-handler.js";

describe("statsHandler", () => {
  it("counts each catalog entity (official = isOfficial filter) and projects the totals", async () => {
    const counts = new Map<unknown, number>([
      [Song, 73543],
      [Chart, 93235],
      [Author, 1883],
      [Artist, 20000],
      [Album, 30000],
      [Genre, 120],
      [Setlist, 100],
    ]);
    const repoFor = (entity: unknown) => {
      const repo = createMockRepository();
      // Author is counted twice: total, then { isOfficial: true }.
      repo.count.mockImplementation(async (criteria: unknown) =>
        entity === Author && criteria && (criteria as { isOfficial?: boolean }).isOfficial
          ? 3
          : (counts.get(entity) ?? 0),
      );
      return repo;
    };
    const proteus = createMockProteusSession();
    proteus.repository.mockImplementation((e: unknown) => repoFor(e));

    const result = await statsHandler({ proteus } as never);
    if (!result?.body) throw new Error("no body");

    expect(result.body).toEqual({
      songs: 73543,
      charts: 93235,
      authors: 1883,
      officialAuthors: 3,
      artists: 20000,
      albums: 30000,
      genres: 120,
      setlists: 100,
    });
    expect(catalogStatsSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    await expect(statsHandler({ proteus: undefined } as never)).rejects.toThrow(
      /proteus/i,
    );
  });
});
