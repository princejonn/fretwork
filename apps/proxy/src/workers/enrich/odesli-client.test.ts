import { describe, expect, it } from "vitest";
import { parseOdesliLinks, type OdesliResponse } from "./odesli-client.js";

// Modeled on a real /v1-alpha.1/links response: a mix of whitelisted (tidal/spotify/youtube/
// soundcloud) and non-whitelisted (napster/amazon/pandora/anghami/deezer) platforms — napster is
// present in the feed but dropped (the service shut down), like the other non-whitelisted ones.
const response: OdesliResponse = {
  linksByPlatform: {
    deezer: {
      url: "https://www.deezer.com/track/2213095667",
      entityUniqueId: "DEEZER_SONG::2213095667",
    },
    tidal: {
      url: "https://listen.tidal.com/track/285848119",
      entityUniqueId: "TIDAL_SONG::285848119",
    },
    spotify: {
      url: "https://open.spotify.com/track/2xLMifQCjDGFmkHkpNLD9h",
      entityUniqueId: "SPOTIFY_SONG::2xLMifQCjDGFmkHkpNLD9h",
    },
    youtube: {
      url: "https://www.youtube.com/watch?v=0jgcYE5iyRA",
      entityUniqueId: "YOUTUBE_VIDEO::0jgcYE5iyRA",
    },
    napster: {
      url: "https://play.napster.com/track/tra.10514520",
      entityUniqueId: "NAPSTER_SONG::tra.10514520",
    },
    soundcloud: {
      url: "https://soundcloud.com/dragonforce/through-the-fire-and-flames",
      entityUniqueId: "SOUNDCLOUD_SONG::12345",
    },
    amazonMusic: {
      url: "https://music.amazon.com/albums/B0011ZVO58",
      entityUniqueId: "AMAZON_SONG::B0011ZMV0A",
    },
    pandora: {
      url: "https://www.pandora.com/TR:5463437",
      entityUniqueId: "PANDORA_SONG::TR:5463437",
    },
    anghami: {
      url: "https://play.anghami.com/song/1103004593",
      entityUniqueId: "ANGHAMI_SONG::1103004593",
    },
  },
  entitiesByUniqueId: {
    "TIDAL_SONG::285848119": { id: "285848119" },
    "SPOTIFY_SONG::2xLMifQCjDGFmkHkpNLD9h": { id: "2xLMifQCjDGFmkHkpNLD9h" },
    "YOUTUBE_VIDEO::0jgcYE5iyRA": { id: "0jgcYE5iyRA" },
    "NAPSTER_SONG::tra.10514520": { id: "tra.10514520" },
    "SOUNDCLOUD_SONG::12345": { id: "12345" },
    "AMAZON_SONG::B0011ZMV0A": { id: "B0011ZMV0A" },
  },
};

describe("parseOdesliLinks", () => {
  it("keeps only whitelisted providers and resolves each native id", () => {
    const links = parseOdesliLinks(response);

    expect(links.map((l) => l.provider).sort()).toEqual([
      "soundcloud",
      "spotify",
      "tidal",
      "youtube",
    ]);
    // napster (dropped) + deezer/amazon/pandora/anghami are excluded (dead / direct-owned / scope)
    expect(links.some((l) => l.provider === "napster")).toBe(false);
    expect(links.some((l) => l.provider === "deezer")).toBe(false);
    expect(links.some((l) => l.provider === "amazonMusic")).toBe(false);

    const tidal = links.find((l) => l.provider === "tidal");
    expect(tidal).toEqual({
      provider: "tidal",
      url: "https://listen.tidal.com/track/285848119",
      externalId: "285848119",
    });
  });

  it("returns [] when Odesli finds none of our providers", () => {
    expect(
      parseOdesliLinks({
        linksByPlatform: {
          deezer: { url: "https://deezer.com/track/1", entityUniqueId: "DEEZER_SONG::1" },
        },
        entitiesByUniqueId: {},
      }),
    ).toEqual([]);
  });

  it("keeps a link but nulls externalId when the entity is missing", () => {
    const [link] = parseOdesliLinks({
      linksByPlatform: {
        tidal: {
          url: "https://listen.tidal.com/track/9",
          entityUniqueId: "TIDAL_SONG::9",
        },
      },
      entitiesByUniqueId: {},
    });
    expect(link).toEqual({
      provider: "tidal",
      url: "https://listen.tidal.com/track/9",
      externalId: null,
    });
  });

  it("tolerates a malformed response (missing maps, url-less entry)", () => {
    expect(parseOdesliLinks({})).toEqual([]);
    expect(
      parseOdesliLinks({
        linksByPlatform: { tidal: { entityUniqueId: "TIDAL_SONG::9" } },
      }),
    ).toEqual([]);
  });
});
