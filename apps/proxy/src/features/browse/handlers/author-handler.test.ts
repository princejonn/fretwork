import { browseAuthorSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { authorRequestSchema } from "../schemas/author-request.js";
import { authorHandler } from "./author-handler.js";

const makeCtx = (authorId: string, repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: authorRequestSchema.parse({ authorId }), db: proteus } as never;
};

describe("authorHandler", () => {
  it("looks up by id and projects the author DTO", async () => {
    const repo = createMockRepository();
    repo.findOne.mockResolvedValue({
      id: "aut_1",
      name: "Neversoft",
      chartCount: 1200,
      isOfficial: true,
      version: 1,
    } as never);

    const result = await authorHandler(makeCtx("aut_1", repo));
    if (!result?.body) throw new Error("no body");

    expect(repo.findOne).toHaveBeenCalledWith({ id: "aut_1" });
    expect(result.body).toEqual({
      id: "aut_1",
      name: "Neversoft",
      chartCount: 1200,
      isOfficial: true,
    });
    expect(browseAuthorSchema.safeParse(result.body).success).toBe(true);
  });

  it("throws a NotFoundError (404) when the author is unknown", async () => {
    const repo = createMockRepository();
    repo.findOne.mockResolvedValue(null);
    await expect(authorHandler(makeCtx("nope", repo))).rejects.toMatchObject({
      name: "NotFoundError",
      status: 404,
      code: "author_not_found",
    });
  });
});
