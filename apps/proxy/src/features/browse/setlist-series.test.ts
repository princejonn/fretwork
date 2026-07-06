import { describe, expect, it } from "vitest";
import { seriesRank, setlistSeries } from "./setlist-series.js";

describe("setlistSeries", () => {
  it("groups Guitar Hero and mainline Rock Band under their own franchise", () => {
    expect(setlistSeries("game", "Guitar Hero III")).toBe("guitarHero");
    expect(setlistSeries("game", "Guitar Hero: Metallica")).toBe("guitarHero");
    expect(setlistSeries("game", "Rock Band 3")).toBe("rockBand");
    expect(setlistSeries("game", "Rock Band 4")).toBe("rockBand");
  });

  it("drops tie-ins and spin-offs to 'other'", () => {
    for (const name of [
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
