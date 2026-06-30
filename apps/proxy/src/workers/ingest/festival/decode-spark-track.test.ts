import { describe, expect, it } from "vitest";
import { decodeSparkTrack } from "./decode-spark-track.js";

const entry = (track: Record<string, unknown>) => ({ track });

describe("decodeSparkTrack", () => {
  it("decodes title + artist from the cryptic keys", () => {
    expect(
      decodeSparkTrack("badguy", entry({ tt: "bad guy", an: "Billie Eilish" })),
    ).toEqual({
      sparkId: "badguy",
      title: "bad guy",
      artist: "Billie Eilish",
      isEpicOriginal: false,
    });
  });

  it("flags Epic originals", () => {
    const r = decodeSparkTrack("epicjam", entry({ tt: "Epic Jam", an: "Epic Games" }));
    expect(r?.isEpicOriginal).toBe(true);
  });

  it("returns null for non-track metadata and entries missing title/artist", () => {
    expect(decodeSparkTrack("_title", "Festival Tracks")).toBeNull();
    expect(decodeSparkTrack("broken", {})).toBeNull();
    expect(decodeSparkTrack("noartist", entry({ tt: "T" }))).toBeNull();
    expect(decodeSparkTrack("notitle", entry({ an: "A" }))).toBeNull();
  });
});
