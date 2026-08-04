import { albumsResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { albumsRequestSchema } from "../schemas/albums-request.js";
import { albumsHandler } from "./albums-handler.js";

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

const makeCtx = async (
  data: unknown,
  repo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: albumsRequestSchema.parse(data), db: proteus } as never;
};

describe("albumsHandler", () => {
  it("defaults to an unfiltered songCount-DESC query and projects the album DTO", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([
        {
          id: "alb_1",
          name: "Master Of Puppets",
          artistId: "art_1",
          year: "1986",
          artUrl: "https://files.enchor.us/db9197.jpg",
          songCount: 13,
          version: 2,
        },
      ]) as never,
    );
    // The batched artist-name lookup (repo.find on the Artist repository).
    repo.find.mockResolvedValue([
      { id: "art_1", name: "Metallica", version: 1 },
    ] as never);

    const result = await albumsHandler(await makeCtx({}, repo));
    if (!result?.body) throw new Error("handler returned no body");

    // no artistId -> empty criteria
    expect(repo.findPaginated).toHaveBeenCalledWith(
      {},
      { order: { songCount: "DESC", id: "ASC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        id: "alb_1",
        name: "Master Of Puppets",
        artist: "Metallica",
        artistId: "art_1",
        year: "1986",
        artUrl: "https://files.enchor.us/db9197.jpg",
        songCount: 13,
      },
    ]);
    expect(albumsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("narrows to one artist when artistId is present on ctx.data (from the path param)", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(page([]) as never);

    await albumsHandler(await makeCtx({ artistId: "art_42", sort: "year:asc" }, repo));

    expect(repo.findPaginated).toHaveBeenCalledWith(
      { artistId: "art_42" },
      { order: { year: "ASC", id: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("tolerates null year / album art in the projection", async () => {
    const repo = await createMockRepository();
    repo.findPaginated.mockResolvedValue(
      page([
        {
          id: "alb_2",
          name: "Singles Comp",
          artistId: "art_2",
          year: null,
          artUrl: null,
          songCount: 1,
        },
      ]) as never,
    );
    repo.find.mockResolvedValue([] as never); // artist lookup (name unresolved → "")

    const result = await albumsHandler(await makeCtx({}, repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(result.body.data[0]).toMatchObject({ year: null, artUrl: null });
    expect(albumsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: albumsRequestSchema.parse({}), db: undefined } as never;
    await expect(albumsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
