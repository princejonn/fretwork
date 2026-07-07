import { describe, expect, it } from "vitest";
import { ISSUE_CODE_CONFIG, ISSUE_SEVERITIES, ISSUE_SEVERITY_BY_CODE } from "./issues.js";

describe("issue severity", () => {
  it("classifies only genuinely broken/ambiguous charts as error", () => {
    expect(ISSUE_SEVERITY_BY_CODE.invalidChart).toBe("error");
    expect(ISSUE_SEVERITY_BY_CODE.invalidAudio).toBe("error");
    expect(ISSUE_SEVERITY_BY_CODE.multipleChart).toBe("error");
  });

  it("classifies real-but-playable problems as warning", () => {
    expect(ISSUE_SEVERITY_BY_CODE.missingValue).toBe("warning");
    expect(ISSUE_SEVERITY_BY_CODE.noAlbumArt).toBe("warning");
  });

  it("defaults cosmetic + per-note nitpicks to info (not derived from group)", () => {
    // a note nitpick and a folder issue both land on info — proving it's not group-based
    expect(ISSUE_SEVERITY_BY_CODE.badSustainGap).toBe("info");
    expect(ISSUE_SEVERITY_BY_CODE.albumArtSize).toBe("info");
  });

  it("gives every config issue code a known severity", () => {
    for (const entry of ISSUE_CODE_CONFIG) {
      expect(ISSUE_SEVERITIES).toContain(entry.severity);
    }
  });
});
