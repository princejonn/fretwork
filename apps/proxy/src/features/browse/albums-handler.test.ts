import { albumsRequestSchema, albumsResponseSchema } from "@fretwork/contract";
import { describe, expect, it, vi } from "vitest";
import { albumsHandler } from "./albums-handler.js";

type FindPaginated = ReturnType<typeof vi.fn>;

const makeCtx = (data: unknown, findPaginated: FindPaginated) =>
  ({
    data: albumsRequestSchema.parse(data),
    proteus: { repository: () => ({ findPaginated }) },
  }) as never;

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

describe("albumsHandler", () => {
  it("defaults to an unfiltered songCount-DESC query and projects the album DTO", async () => {
    const findPaginated = vi.fn(async () =>
      page([
        {
          id: "alb_1",
          name: "Master Of Puppets",
          artistId: "art_1",
          year: "1986",
          albumArtMd5: "db9197",
          songCount: 13,
          version: 2,
        },
      ]),
    );

    const result = await albumsHandler(makeCtx({}, findPaginated));
    if (!result) throw new Error("handler returned void");

    // no artistId -> empty criteria
    expect(findPaginated).toHaveBeenCalledWith(
      {},
      { order: { songCount: "DESC" }, page: 1, pageSize: 50 },
    );
    expect(result.body.data).toEqual([
      {
        id: "alb_1",
        name: "Master Of Puppets",
        artistId: "art_1",
        year: "1986",
        albumArtMd5: "db9197",
        songCount: 13,
      },
    ]);
    expect(albumsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("narrows to one artist when artistId is supplied", async () => {
    const findPaginated = vi.fn(async () => page([]));

    await albumsHandler(
      makeCtx({ artistId: "art_42", order: "year", dir: "asc" }, findPaginated),
    );

    expect(findPaginated).toHaveBeenCalledWith(
      { artistId: "art_42" },
      { order: { year: "ASC" }, page: 1, pageSize: 50 },
    );
  });

  it("tolerates null year / album art in the projection", async () => {
    const findPaginated = vi.fn(async () =>
      page([
        {
          id: "alb_2",
          name: "Singles Comp",
          artistId: "art_2",
          year: null,
          albumArtMd5: null,
          songCount: 1,
        },
      ]),
    );

    const result = await albumsHandler(makeCtx({}, findPaginated));
    if (!result) throw new Error("handler returned void");

    expect(result.body.data[0]).toMatchObject({ year: null, albumArtMd5: null });
    expect(albumsResponseSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: albumsRequestSchema.parse({}), proteus: undefined } as never;
    await expect(albumsHandler(ctx)).rejects.toThrow(/proteus/);
  });
});
