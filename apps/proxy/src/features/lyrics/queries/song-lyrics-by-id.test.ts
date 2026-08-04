import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { songLyricsById } from "./song-lyrics-by-id.js";

const matched = {
  id: "sly_1",
  songId: "son_1",
  lrclibId: 3396226,
  syncedLyrics: "[00:17.12] Say your prayers, little one",
  plainLyrics: "Say your prayers, little one",
  instrumental: false,
  duration: 313,
  matchedArtist: "Metallica",
  matchedTitle: "Enter Sandman",
  source: "get",
  status: "matched",
  attempts: 1,
};

/** A session whose SongLyrics repo serves `rows` through the same scalar-equality matching proteus
 *  would do for a plain criteria object. */
const sessionWith = async (rows: Array<Record<string, unknown>>) => {
  const repo = await createMockRepository();
  repo.findOne.mockImplementation(
    (criteria: any) =>
      (rows.find((row) =>
        Object.entries(criteria ?? {}).every(([key, value]) => row[key] === value),
      ) ?? null) as never,
  );
  const session = await createMockProteusSession();
  session.repository.mockReturnValue(repo);
  return { session, repo };
};

describe("songLyricsById", () => {
  it("projects the matched row to the tight contract shape", async () => {
    const { session, repo } = await sessionWith([matched]);

    await expect(songLyricsById(session, "son_1")).resolves.toEqual({
      lrclibId: 3396226,
      syncedLyrics: "[00:17.12] Say your prayers, little one",
      plainLyrics: "Say your prayers, little one",
      instrumental: false,
      duration: 313,
    });
    // the worker's cursor/provenance columns stay server-side
    expect(repo.findOne).toHaveBeenCalledWith({ songId: "son_1", status: "matched" });
  });

  it("keeps a plain-only match (synced lyrics are not guaranteed)", async () => {
    const { session } = await sessionWith([{ ...matched, syncedLyrics: null }]);

    await expect(songLyricsById(session, "son_1")).resolves.toMatchObject({
      syncedLyrics: null,
      plainLyrics: "Say your prayers, little one",
    });
  });

  it("serves an instrumental match (a real match, just wordless)", async () => {
    const { session } = await sessionWith([
      {
        ...matched,
        instrumental: true,
        syncedLyrics: null,
        plainLyrics: null,
        duration: null,
      },
    ]);

    await expect(songLyricsById(session, "son_1")).resolves.toEqual({
      lrclibId: 3396226,
      syncedLyrics: null,
      plainLyrics: null,
      instrumental: true,
      duration: null,
    });
  });

  it("returns null when the song has no lyrics row at all", async () => {
    const { session } = await sessionWith([]);

    await expect(songLyricsById(session, "son_1")).resolves.toBeNull();
  });

  it("ignores the worker's no_match / error cursor rows", async () => {
    // these rows exist only so the worker knows it already tried — they carry no lyrics
    const { session } = await sessionWith([
      { ...matched, id: "sly_2", status: "no_match", lrclibId: null, syncedLyrics: null },
      { ...matched, id: "sly_3", songId: "son_2", status: "error", lrclibId: null },
    ]);

    await expect(songLyricsById(session, "son_1")).resolves.toBeNull();
  });

  it("treats a matched row with no lrclibId as no lyrics (contract keeps it non-null)", async () => {
    const { session } = await sessionWith([{ ...matched, lrclibId: null }]);

    await expect(songLyricsById(session, "son_1")).resolves.toBeNull();
  });
});
