import { browseArtistSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { artistRequestSchema } from "../schemas/artist-request.js";
import { artistHandler } from "./artist-handler.js";

const makeCtx = async (
  artistId: string,
  repo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: artistRequestSchema.parse({ artistId }), db: proteus } as never;
};

describe("artistHandler", () => {
  it("looks up by id and projects the artist DTO", async () => {
    const repo = await createMockRepository();
    repo.findOne.mockResolvedValue({
      id: "art_1",
      name: "Metallica",
      artistImageUrl: null,
      songCount: 192,
      albumCount: 34,
      version: 1,
    } as never);

    const result = await artistHandler(await makeCtx("art_1", repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findOne).toHaveBeenCalledWith({ id: "art_1" });
    expect(result.body).toEqual({
      id: "art_1",
      name: "Metallica",
      artUrl: null,
      imageUrl: null,
      songCount: 192,
      albumCount: 34,
    });
    expect(browseArtistSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws a NotFoundError (404) when the artist is unknown", async () => {
    const repo = await createMockRepository();
    repo.findOne.mockResolvedValue(null);

    await expect(artistHandler(await makeCtx("nope", repo))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "artist_not_found",
    });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { artistId: "art_1" }, db: undefined } as never;
    await expect(artistHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
