import { describe, expect, it } from "vitest";
import { iconToSlug, setlistSeeds } from "./sources.js";

describe("setlistSeeds", () => {
  it("splits on-disc vs dlc icons and slugs by the first on-disc icon", () => {
    const rb3 = setlistSeeds().find((s) => s.name === "Rock Band 3");
    expect(rb3).toEqual({
      slug: "rb3",
      name: "Rock Band 3",
      officialIcons: ["rb3"],
      dlcIcons: ["rb3dlc"],
    });
  });

  it("treats non-dlc icons as on-disc (e.g. gdrbold)", () => {
    const gd = setlistSeeds().find((s) => s.name === "Green Day: Rock Band");
    expect(gd?.officialIcons).toEqual(["gdrb", "gdrbold"]);
    expect(gd?.dlcIcons).toEqual([]);
  });
});

describe("iconToSlug", () => {
  it("maps every icon (official + dlc) to its setlist slug", () => {
    const map = iconToSlug();
    expect(map.get("rb3")).toBe("rb3");
    expect(map.get("rb3dlc")).toBe("rb3");
    expect(map.get("ghwtdlc")).toBe("ghwt");
    expect(map.get("nope")).toBeUndefined();
  });
});
