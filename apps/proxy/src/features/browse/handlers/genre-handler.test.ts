import { browseGenreSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { genreRequestSchema } from "../schemas/genre-request.js";
import { genreHandler } from "./genre-handler.js";

const makeCtx = (genreId: string, repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: genreRequestSchema.parse({ genreId }), proteus } as never;
};

describe("genreHandler", () => {
  it("looks up by id and projects the genre DTO", async () => {
    const repo = createMockRepository();
    repo.findOne.mockResolvedValue({
      id: "gnr_1",
      name: "Metal",
      songCount: 4366,
      chartCount: 6143,
      version: 1,
    } as never);

    const result = await genreHandler(makeCtx("gnr_1", repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.findOne).toHaveBeenCalledWith({ id: "gnr_1" });
    expect(result.body).toEqual({
      id: "gnr_1",
      name: "Metal",
      artUrl: null,
      songCount: 4366,
      chartCount: 6143,
    });
    expect(browseGenreSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws a NotFoundError (404) when the genre is unknown", async () => {
    const repo = createMockRepository();
    repo.findOne.mockResolvedValue(null);

    await expect(genreHandler(makeCtx("nope", repo))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "genre_not_found",
    });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { genreId: "gnr_1" }, proteus: undefined } as never;
    await expect(genreHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
