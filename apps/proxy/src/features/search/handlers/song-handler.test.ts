import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { songHandler } from "./song-handler.js";

const makeCtx = (songKey: string, repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: { songKey }, proteus } as never;
};

describe("songHandler", () => {
  it("throws a NotFoundError (404) when the songKey is unknown", async () => {
    const repo = createMockRepository();
    repo.findOne.mockResolvedValue(null);

    await expect(songHandler(makeCtx("nope", repo))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "song_not_found",
    });
    expect(repo.findOne).toHaveBeenCalledWith({ songKey: "nope" });
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: { songKey: "x" }, proteus: undefined } as never;
    await expect(songHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
