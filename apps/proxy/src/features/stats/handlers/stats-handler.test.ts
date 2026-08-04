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
    // The factory is now async, so the per-entity repos must be built up-front (awaited) and
    // looked up synchronously inside the repository() mock.
    const repos = new Map<unknown, Awaited<ReturnType<typeof createMockRepository>>>();
    for (const entity of [Song, Chart, Author, Artist, Album, Genre, Setlist]) {
      const repo = await createMockRepository();
      // Author is counted twice: total, then { isOfficial: true }.
      repo.count.mockImplementation(async (criteria: unknown) =>
        entity === Author && criteria && (criteria as { isOfficial?: boolean }).isOfficial
          ? 3
          : (counts.get(entity) ?? 0),
      );
      repos.set(entity, repo);
    }
    const emptyRepo = await createMockRepository();
    const proteus = await createMockProteusSession();
    proteus.repository.mockImplementation((e: unknown) => repos.get(e) ?? emptyRepo);

    const result = await statsHandler({ db: proteus } as never);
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
    await expect(statsHandler({ db: undefined } as never)).rejects.toThrow(/proteus/i);
  });
});
