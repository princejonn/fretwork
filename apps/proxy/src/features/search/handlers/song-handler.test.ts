import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { songHandler } from "./song-handler.js";

const makeCtx = async (
  songId: string,
  repo: Awaited<ReturnType<typeof createMockRepository>>,
) => {
  const proteus = await createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: { songId }, db: proteus } as never;
};

describe("songHandler", () => {
  it("throws a NotFoundError (404) when the songId is unknown", async () => {
    const repo = await createMockRepository();
    repo.findOne.mockResolvedValue(null);

    await expect(songHandler(await makeCtx("nope", repo))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "song_not_found",
    });
    expect(repo.findOne).toHaveBeenCalledWith({ id: "nope" });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { songId: "x" }, db: undefined } as never;
    await expect(songHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
