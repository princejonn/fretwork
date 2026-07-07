import { songPreviewResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { Song, SongLink } from "../../../proteus/postgres/entities/index.js";
import { songRequestSchema } from "../schemas/song-request.js";
import { songPreviewHandler } from "./song-preview-handler.js";

const makeCtx = (over: { song?: unknown; links?: unknown[]; proteus?: null }) => {
  const songRepo = createMockRepository();
  songRepo.findOne.mockResolvedValue((over.song ?? null) as never);
  const linkRepo = createMockRepository();
  linkRepo.find.mockResolvedValue((over.links ?? []) as never);
  const proteus = createMockProteusSession();
  proteus.repository.mockImplementation((e: unknown) =>
    e === Song ? songRepo : e === SongLink ? linkRepo : songRepo,
  );
  return {
    data: songRequestSchema.parse({ songId: "sng_1" }),
    proteus: over.proteus === null ? undefined : proteus,
  } as never;
};

describe("songPreviewHandler", () => {
  it("returns the lean preview payload (Apple preferred over Deezer)", async () => {
    const result = await songPreviewHandler(
      makeCtx({
        song: {
          name: "One",
          artistCredit: "Metallica",
          artUrl: "https://files.enchor.us/a.jpg",
        },
        links: [
          { provider: "deezer", previewUrl: "https://d/p.mp3" },
          { provider: "appleMusic", previewUrl: "https://a/p.m4a" },
        ],
      }),
    );

    expect(result?.body).toEqual({
      title: "One",
      subtitle: "Metallica",
      imageUrl: "https://files.enchor.us/a.jpg",
      url: "https://a/p.m4a", // Apple wins
      provider: "appleMusic",
    });
    expect(songPreviewResponseSchema.safeParse(result?.body).success).toBe(true);
  });

  it("404s when the song is unknown", async () => {
    await expect(songPreviewHandler(makeCtx({ song: null }))).rejects.toThrow(
      /not found/i,
    );
  });

  it("404s when the song has no playable preview", async () => {
    await expect(
      songPreviewHandler(
        makeCtx({
          song: { name: "One", artistCredit: "Metallica", artUrl: null },
          links: [{ provider: "tidal", url: "https://tidal/x", previewUrl: null }],
        }),
      ),
    ).rejects.toThrow(/not found/i);
  });

  it("throws when no proteus source is configured", async () => {
    await expect(songPreviewHandler(makeCtx({ proteus: null }))).rejects.toThrow(
      /proteus/i,
    );
  });
});
