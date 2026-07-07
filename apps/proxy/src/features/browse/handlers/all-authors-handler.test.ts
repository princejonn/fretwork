import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { allAuthorsHandler } from "./all-authors-handler.js";

const makeCtx = (repo: ReturnType<typeof createMockRepository>) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockReturnValue(repo);
  return { data: undefined, proteus } as never;
};

describe("allAuthorsHandler", () => {
  it("returns every author flat, ordered by chartCount", async () => {
    const repo = createMockRepository();
    repo.find.mockResolvedValue([
      { id: "a1", name: "Harmonix", chartCount: 500, isOfficial: true, version: 1 },
      { id: "a2", name: "SomeCharter", chartCount: 12, isOfficial: false, version: 1 },
    ] as never);

    const result = await allAuthorsHandler(makeCtx(repo));
    if (!result?.body) throw new Error("handler returned no body");

    expect(repo.find).toHaveBeenCalledWith(
      { chartCount: { $gte: 10 } },
      { order: { chartCount: "DESC", id: "ASC" } },
    );
    expect(result.body).toEqual([
      { id: "a1", name: "Harmonix", chartCount: 500, isOfficial: true },
      { id: "a2", name: "SomeCharter", chartCount: 12, isOfficial: false },
    ]);
  });

  it("throws when no proteus source is configured", async () => {
    const ctx = { data: undefined, proteus: undefined } as never;
    await expect(allAuthorsHandler(ctx)).rejects.toThrow(/proteus/i);
  });
});
