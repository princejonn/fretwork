import { browseAlbumSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { albumRequestSchema } from "../schemas/album-request.js";
import { albumHandler } from "./album-handler.js";

const makeCtx = async (
  albumId: string,
  repo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: albumRequestSchema.parse({ albumId }), db: proteus } as never;
};

describe("albumHandler", () => {
  it("looks up by id and projects the album DTO", async () => {
    const repo = await createMockRepository();
    // First findOne = the album; second = its artist (same mock repo backs both entities).
    repo.findOne
      .mockResolvedValueOnce({
        id: "alb_1",
        name: "Master Of Puppets",
        artistId: "art_1",
        year: "1986",
        artUrl: "https://files.enchor.us/db9197.jpg",
        songCount: 13,
        version: 2,
      } as never)
      .mockResolvedValueOnce({ id: "art_1", name: "Metallica", version: 1 } as never);

    const result = await albumHandler(await makeCtx("alb_1", repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findOne).toHaveBeenCalledWith({ id: "alb_1" });
    expect(result.body).toEqual({
      id: "alb_1",
      name: "Master Of Puppets",
      artist: "Metallica",
      artistId: "art_1",
      year: "1986",
      artUrl: "https://files.enchor.us/db9197.jpg",
      songCount: 13,
    });
    expect(browseAlbumSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws a NotFoundError (404) when the album is unknown", async () => {
    const repo = await createMockRepository();
    repo.findOne.mockResolvedValue(null);

    await expect(albumHandler(await makeCtx("nope", repo))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "album_not_found",
    });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { albumId: "alb_1" }, db: undefined } as never;
    await expect(albumHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
