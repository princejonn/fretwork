import { describe, expect, it } from "vitest";
import { seriesRank, setlistSeries } from "./setlist-series.js";

describe("setlistSeries", () => {
  it("groups the mainline Guitar Hero discs and mainline Rock Band under their own franchise", () => {
    for (const name of [
      "Guitar Hero I",
      "Guitar Hero II",
      "Guitar Hero III",
      "Guitar Hero 5",
      "Guitar Hero World Tour",
      "Guitar Hero Live",
      "Guitar Hero: Warriors of Rock",
    ]) {
      expect(setlistSeries("game", name)).toBe("guitarHero");
    }
    expect(setlistSeries("game", "Rock Band 1")).toBe("rockBand");
    expect(setlistSeries("game", "Rock Band 4")).toBe("rockBand");
  });

  it("drops band editions, tie-ins and spin-offs to 'other'", () => {
    for (const name of [
      "Guitar Hero: Metallica", // GH-branded but not mainline
      "Guitar Hero: Aerosmith",
      "Guitar Hero: Smash Hits",
      "Guitar Hero Encore: Rocks the 80s",
      "Guitar Hero On Tour",
      "Band Hero",
      "The Beatles: Rock Band",
      "Green Day: Rock Band",
      "Lego Rock Band",
      "Rock Band Blitz",
      "Rock Band AC/DC Live",
    ]) {
      expect(setlistSeries("game", name)).toBe("other");
    }
  });

  it("maps customs to community and other categories to null", () => {
    expect(setlistSeries("custom", "Custom Songs Central")).toBe("community");
    expect(setlistSeries("festival", "Fortnite Festival")).toBeNull();
  });

  it("ranks sections Guitar Hero → Rock Band → Other → Community → null", () => {
    expect(seriesRank("guitarHero")).toBeLessThan(seriesRank("rockBand"));
    expect(seriesRank("rockBand")).toBeLessThan(seriesRank("other"));
    expect(seriesRank("other")).toBeLessThan(seriesRank("community"));
    expect(seriesRank("community")).toBeLessThan(seriesRank(null));
  });
});
