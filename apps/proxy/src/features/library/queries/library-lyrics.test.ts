import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import { libraryLyrics } from "./library-lyrics.js";

const row = (over: Record<string, unknown>) => ({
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
  ...over,
});

/** A session whose SongLyrics repo applies the criteria the way proteus's postgres driver does:
 *  scalar equality, `$in` (a batch of ids) and `$neq: null` (compiled to `IS NOT NULL`). So the test
 *  exercises the WHERE the query actually asks for, not a post-filter. */
const sessionWith = async (rows: Array<Record<string, any>>) => {
  const repo = await createMockRepository();
  repo.find.mockImplementation(
    (criteria: any) =>
      rows.filter((r) =>
        Object.entries(criteria ?? {}).every(([key, value]) => {
          if (value !== null && typeof value === "object") {
            const ops = value as Record<string, unknown>;
            if ("$in" in ops && !(ops.$in as unknown[]).includes(r[key])) return false;
            if ("$neq" in ops && ops.$neq === null && r[key] === null) return false;
            return true;
          }
          return r[key] === value;
        }),
      ) as never,
  );
  const session = await createMockProteusSession();
  session.repository.mockReturnValue(repo);
  return { session, repo };
};

describe("libraryLyrics", () => {
  it("serves only the songId + LRC — injection needs nothing else", async () => {
    const { session, repo } = await sessionWith([row({})]);

    await expect(libraryLyrics(session, ["son_1"])).resolves.toEqual([
      { songId: "son_1", syncedLyrics: "[00:17.12] Say your prayers, little one" },
    ]);
    // every "can we inject this?" condition is pushed into the WHERE — no LRC blob is hauled over
    // just to be dropped
    expect(repo.find).toHaveBeenCalledWith({
      songId: { $in: ["son_1"] },
      status: "matched",
      syncedLyrics: { $neq: null },
      instrumental: false,
    });
  });

  it("returns a row per requested song that has lyrics", async () => {
    const { session } = await sessionWith([
      row({ id: "sly_1", songId: "son_1", syncedLyrics: "[00:01.00] one" }),
      row({ id: "sly_2", songId: "son_2", syncedLyrics: "[00:02.00] two" }),
    ]);

    await expect(libraryLyrics(session, ["son_1", "son_2"])).resolves.toEqual([
      { songId: "son_1", syncedLyrics: "[00:01.00] one" },
      { songId: "son_2", syncedLyrics: "[00:02.00] two" },
    ]);
  });

  it("excludes an instrumental match — a real match, but there are no words to inject", async () => {
    const { session } = await sessionWith([
      row({ instrumental: true, syncedLyrics: null, plainLyrics: null }),
    ]);

    await expect(libraryLyrics(session, ["son_1"])).resolves.toEqual([]);
  });

  it("excludes a plain-only match — injection needs timestamps, so unsynced lyrics are useless", async () => {
    const { session } = await sessionWith([row({ syncedLyrics: null })]);

    await expect(libraryLyrics(session, ["son_1"])).resolves.toEqual([]);
  });

  it("excludes the worker's no_match / error cursor rows", async () => {
    // these rows exist only so the worker knows it already tried this song — they carry no lyrics
    const { session } = await sessionWith([
      row({
        id: "sly_1",
        songId: "son_1",
        status: "no_match",
        lrclibId: null,
        syncedLyrics: null,
      }),
      row({
        id: "sly_2",
        songId: "son_2",
        status: "error",
        lrclibId: null,
        syncedLyrics: null,
      }),
    ]);

    await expect(libraryLyrics(session, ["son_1", "son_2"])).resolves.toEqual([]);
  });

  it("omits an unknown / lyric-less song id instead of erroring — absence IS the answer", async () => {
    const { session } = await sessionWith([row({ songId: "son_1" })]);

    // 2 asked, 1 back: the client reads length as "we have lyrics for 1 of them"
    await expect(libraryLyrics(session, ["son_1", "son_unknown"])).resolves.toEqual([
      { songId: "son_1", syncedLyrics: "[00:17.12] Say your prayers, little one" },
    ]);
  });

  it("returns nothing when no requested song has usable lyrics", async () => {
    const { session } = await sessionWith([row({ songId: "son_other" })]);

    await expect(libraryLyrics(session, ["son_1"])).resolves.toEqual([]);
  });
});
